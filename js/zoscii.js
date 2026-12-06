// zoscii.js - the UNINTELLIGENCE codecs the page needs for jsconnect (jsconnect.js), ported from inc-zoscii.php and so
// from the CyborgUnicorn.UNINTELLIGENCE nuget: the BRAINLESS rolling hash, CRC32, BRICS (16-bit address per byte,
// multi-block, a ROM of up to 128 KB), microBRICS (8-bit address per nibble, a ROM of 512 nibbles; microBRICS2 a ROM
// of up to 65,536 nibbles of the key file at the message's position) and the scheme
// runner that applies steps inner to outer. The wire formats are the nuget's byte for byte: what this encodes
// inc-zoscii.php decodes and the other way round.
// Bytes are arrays of 0..255 (Uint8Array where the browser has it); ROMs are the raw bytes of anything.
// ES5, no dependencies. (c) 2026 Cyborg Unicorn Pty Ltd - UNINTELLIGENCE SOFTWARE LICENSE v1.2

var ZBRICS2_POSITION_HIGH = 90;				// the encoder's range when the step gives none: 10..90 of the way through the key file
var ZBRICS2_POSITION_LOW = 10;
var ZBRICS2_POSITION_MAX = 100;				// what an encoder draws from: 0..100 (a decoder uses whatever position it reads)
var ZMBRICS2_OFFSET_TRIES = 64;				// microBRICS2: how many offsets the encoder draws for a block before giving the ROM up
var ZMBRICS2_ROM_BYTES = 32768;				// microBRICS2's positioned ROM: up to 32 KB of the key file = 65,536 nibbles, what a 16-bit block offset reaches
var ZSCHEME_ENCODING_BRICS = 'BRICS';
var ZSCHEME_ENCODING_BRICS2 = 'BRICS2';
var ZSCHEME_ENCODING_MICROBRICS = 'MICROBRICS';
var ZSCHEME_ENCODING_MICROBRICS2 = 'MICROBRICS2';
var ZSCHEME_ENCODING_NONE = 'NONE';
var ZSCHEME_INTEGRITY_NONE = 'NONE';
var ZSCHEME_INTEGRITY_ROLLINGHASH = 'ROLLINGHASH';
var ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32 = 'ROLLINGHASH+CRC32';

var g_strZSchemeError = '';		// why the last zschemeEncode / zschemeDecode gave null
var g_arrZCrcTable = null;		// the CRC-32 table, made on first use
var g_arrZRngPool = null;		// random bytes from the browser, taken as needed (zrngByte)
var g_intZRngAt = 0;

// ---------------------------------------------------------------------------------------------------------------------
// bytes: arrays or typed arrays; a few helpers the codecs share
// ---------------------------------------------------------------------------------------------------------------------

// a new byte buffer of a size (typed where the browser has it)
function zbytesAlloc(intSize_a)
{
	var arrResult = null;
	var intI = 0;

	if (typeof Uint8Array === 'function')
	{
		arrResult = new Uint8Array(intSize_a);
	}
	else
	{
		arrResult = [];
		for (intI = 0; intI < intSize_a; intI++) { arrResult.push(0); }
	}

	return arrResult;
}

// the bytes of several buffers, one after the other
function zbytesConcat(arrParts_a)
{
	var intTotal = 0;
	var intI = 0;
	var intJ = 0;
	var intAt = 0;
	var arrResult = null;

	for (intI = 0; intI < arrParts_a.length; intI++) { intTotal += arrParts_a[intI].length; }
	arrResult = zbytesAlloc(intTotal);
	for (intI = 0; intI < arrParts_a.length; intI++)
	{
		for (intJ = 0; intJ < arrParts_a[intI].length; intJ++)
		{
			arrResult[intAt] = arrParts_a[intI][intJ];
			intAt++;
		}
	}

	return arrResult;
}

// true when two buffers hold the same bytes (every byte looked at, whatever the first difference)
function zbytesEqual(arrA_a, arrB_a)
{
	var intDiff = (arrA_a.length === arrB_a.length) ? 0 : 1;
	var intI = 0;

	for (intI = 0; (intI < arrA_a.length) && (intI < arrB_a.length); intI++)
	{
		intDiff = intDiff | (arrA_a[intI] ^ arrB_a[intI]);
	}

	return (intDiff === 0);
}

// bytes from base64
function zbytesFromBase64(strText_a)
{
	var strBinary = window.atob(strText_a);
	var arrResult = zbytesAlloc(strBinary.length);
	var intI = 0;

	for (intI = 0; intI < strBinary.length; intI++) { arrResult[intI] = strBinary.charCodeAt(intI) & 0xFF; }

	return arrResult;
}

// bytes from a hex string
function zbytesFromHex(strHex_a)
{
	var arrResult = zbytesAlloc(strHex_a.length >> 1);
	var intI = 0;

	for (intI = 0; intI < arrResult.length; intI++) { arrResult[intI] = parseInt(strHex_a.substr(intI * 2, 2), 16); }

	return arrResult;
}

// the UTF-8 bytes of a string
function zbytesFromString(strText_a)
{
	var strEncoded = unescape(encodeURIComponent(strText_a));
	var arrResult = zbytesAlloc(strEncoded.length);
	var intI = 0;

	for (intI = 0; intI < strEncoded.length; intI++) { arrResult[intI] = strEncoded.charCodeAt(intI) & 0xFF; }

	return arrResult;
}

// a slice of a buffer (start inclusive, end exclusive)
function zbytesSlice(arrBytes_a, intStart_a, intEnd_a)
{
	var intEnd = (intEnd_a === undefined) ? arrBytes_a.length : intEnd_a;
	var arrResult = zbytesAlloc((intEnd > intStart_a) ? (intEnd - intStart_a) : 0);
	var intI = 0;

	for (intI = 0; intI < arrResult.length; intI++) { arrResult[intI] = arrBytes_a[intStart_a + intI]; }

	return arrResult;
}

// base64 of bytes
function zbytesToBase64(arrBytes_a)
{
	var arrChunks = [];
	var intI = 0;
	var intJ = 0;
	var strChunk = '';

	// String.fromCharCode in chunks: a whole 256 KB buffer as arguments overflows the stack
	for (intI = 0; intI < arrBytes_a.length; intI += 8192)
	{
		strChunk = '';
		for (intJ = intI; (intJ < intI + 8192) && (intJ < arrBytes_a.length); intJ++) { strChunk += String.fromCharCode(arrBytes_a[intJ]); }
		arrChunks.push(strChunk);
	}

	return window.btoa(arrChunks.join(''));
}

// hex of bytes
function zbytesToHex(arrBytes_a)
{
	var arrHex = [];
	var intI = 0;

	for (intI = 0; intI < arrBytes_a.length; intI++) { arrHex.push((arrBytes_a[intI] < 16 ? '0' : '') + arrBytes_a[intI].toString(16)); }

	return arrHex.join('');
}

// the string of UTF-8 bytes
function zbytesToString(arrBytes_a)
{
	var arrChunks = [];
	var intI = 0;
	var intJ = 0;
	var strChunk = '';

	for (intI = 0; intI < arrBytes_a.length; intI += 8192)
	{
		strChunk = '';
		for (intJ = intI; (intJ < intI + 8192) && (intJ < arrBytes_a.length); intJ++) { strChunk += String.fromCharCode(arrBytes_a[intJ]); }
		arrChunks.push(strChunk);
	}

	return decodeURIComponent(escape(arrChunks.join('')));
}

// ---------------------------------------------------------------------------------------------------------------------
// ZCRC32 - standard CRC-32 (IEEE 802.3), 4 bytes little-endian
// ---------------------------------------------------------------------------------------------------------------------

function zcrc32Bytes(arrInput_a)
{
	var intCrc = 0xFFFFFFFF;
	var intI = 0;
	var arrResult = zbytesAlloc(4);

	zcrc32Table();
	for (intI = 0; intI < arrInput_a.length; intI++)
	{
		intCrc = g_arrZCrcTable[(intCrc ^ arrInput_a[intI]) & 0xFF] ^ (intCrc >>> 8);
	}
	intCrc = (intCrc ^ 0xFFFFFFFF) >>> 0;
	arrResult[0] = intCrc & 0xFF;
	arrResult[1] = (intCrc >>> 8) & 0xFF;
	arrResult[2] = (intCrc >>> 16) & 0xFF;
	arrResult[3] = (intCrc >>> 24) & 0xFF;

	return arrResult;
}

function zcrc32Table()
{
	var intI = 0;
	var intJ = 0;
	var intC = 0;

	if (g_arrZCrcTable === null)
	{
		g_arrZCrcTable = [];
		for (intI = 0; intI < 256; intI++)
		{
			intC = intI;
			for (intJ = 0; intJ < 8; intJ++)
			{
				intC = (intC & 1) ? (0xEDB88320 ^ (intC >>> 1)) : (intC >>> 1);
			}
			g_arrZCrcTable.push(intC >>> 0);
		}
	}
}

function zcrc32Verify(arrInput_a, arrCrc_a)
{
	return (arrCrc_a.length === 4) && zbytesEqual(zcrc32Bytes(arrInput_a), arrCrc_a);
}

// ---------------------------------------------------------------------------------------------------------------------
// ZRollingHash - BRAINLESS rolling hash, 4-pass XOR chain, 32-bit; the reverse form (the nuget's default)
// ---------------------------------------------------------------------------------------------------------------------

// the 4-byte hash of bytes (reverse BRAINLESS); null for an empty input
function zhashBytes(arrInput_a)
{
	var arrResult = null;
	var intLength = arrInput_a.length;
	var intPass = 0;
	var intLast = 0;
	var intState = 0;
	var intSeed = 0;
	var intI = 0;

	if (intLength > 0)
	{
		arrResult = zbytesAlloc(4);
		for (intPass = 0; intPass < 4; intPass++)
		{
			intLast = intLength - 1;
			while ((intLast >= 0) && ((intLast % 4) !== intPass)) { intLast--; }
			if (intLast >= 0)
			{
				intState = arrInput_a[intLast];
				intSeed = intState;
				for (intI = intLast - 4; intI >= 0; intI -= 4) { intState = intState ^ arrInput_a[intI]; }
				arrResult[intPass] = (intSeed ^ intState) & 0xFF;
			}
		}
	}

	return arrResult;
}

function zhashVerify(arrInput_a, arrHash_a)
{
	return (arrHash_a.length === 4) && (arrInput_a.length > 0) && zbytesEqual(zhashBytes(arrInput_a), arrHash_a);
}

// ---------------------------------------------------------------------------------------------------------------------
// random bytes: the browser's generator (crypto.getRandomValues), Math.random where a browser has none (then the
// page is old enough that nothing here is its weakest point)
// ---------------------------------------------------------------------------------------------------------------------

function zrngByte()
{
	var intI = 0;
	var objCrypto = window.crypto || window.msCrypto;

	if ((g_arrZRngPool === null) || (g_intZRngAt >= g_arrZRngPool.length))
	{
		g_arrZRngPool = zbytesAlloc(4096);
		if (objCrypto && objCrypto.getRandomValues && (typeof Uint8Array === 'function'))
		{
			objCrypto.getRandomValues(g_arrZRngPool);
		}
		else
		{
			for (intI = 0; intI < g_arrZRngPool.length; intI++) { g_arrZRngPool[intI] = Math.floor(Math.random() * 256) & 0xFF; }
		}
		g_intZRngAt = 0;
	}
	g_intZRngAt++;

	return g_arrZRngPool[g_intZRngAt - 1];
}

function zrngBytes(intCount_a)
{
	var arrResult = zbytesAlloc(intCount_a);
	var intI = 0;

	for (intI = 0; intI < intCount_a; intI++) { arrResult[intI] = zrngByte(); }

	return arrResult;
}

// 0 to n-1 (0 below 2), every value as likely as every other
function zrngPick(intN_a)
{
	var intResult = 0;
	var intBytes = 1;
	var intSpan = 256;
	var intLimit = 0;
	var intV = 0;
	var intI = 0;

	if (intN_a > 1)
	{
		while (intSpan < intN_a) { intSpan *= 256; intBytes++; }
		intLimit = intSpan - (intSpan % intN_a);
		intV = intLimit;
		while (intV >= intLimit)
		{
			intV = 0;
			for (intI = 0; intI < intBytes; intI++) { intV = intV * 256 + zrngByte(); }
		}
		intResult = intV % intN_a;
	}

	return intResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// byte ROMs (BRICS): the first 128 KB of the bytes; the positions of every value over the whole loaded ROM
// ---------------------------------------------------------------------------------------------------------------------

// the ROM a key file gives at a position (a scheme step's POSITIONS, one per ROM, 0 when absent): the offset into the
// file is (its size / 100, rounded down) * position bytes, position 0..100 - always a whole byte, for nibble ROMs too;
// intLength_a bytes are read from there, carrying on from byte 0 at the end of the file; a file shorter than
// intLength_a gives all of itself, from the offset round. Position 0 is the start of the file. The division comes
// first so the sum stays inside 32 bits for any file a 32-bit machine can hold (every port does it this way).
// An encoder draws its positions from 0..100. A decoder uses whatever position it reads: one above 100 runs past the
// end of the file and goes round it like any other (decodes never refuse)
function zromAt(arrFile_a, intPosition_a, intLength_a)
{
	var intSize = arrFile_a.length;
	var intLength = (intSize < intLength_a) ? intSize : intLength_a;
	var intOffset = Math.floor(intSize / 100) * intPosition_a;
	var arrResult = zbytesAlloc(intLength);
	var intI = 0;

	for (intI = 0; intI < intLength; intI++)
	{
		arrResult[intI] = arrFile_a[(intOffset + intI) % intSize];
	}

	return arrResult;
}

function zromLoad(arrBytes_a)
{
	var objRom = {};
	var intSize = (arrBytes_a.length < 131072) ? arrBytes_a.length : 131072;
	var intI = 0;
	var arrFull = [];

	objRom.data = zbytesSlice(arrBytes_a, 0, intSize);
	objRom.size = intSize;
	for (intI = 0; intI < 256; intI++) { arrFull.push([]); }
	for (intI = 0; intI < intSize; intI++) { arrFull[objRom.data[intI]].push(intI); }
	objRom.full = arrFull;

	return objRom;
}

// ---------------------------------------------------------------------------------------------------------------------
// BRICS (16-bit / byte): [FH1..FH6][prefix][ [BH1..BH4][block data] ... ][suffix], addresses 2 bytes little-endian;
// blocks of 128..512 elements, each re-offset into the ROM's sliding window
// ---------------------------------------------------------------------------------------------------------------------

// BRICS over one ROM; null when the ROM lacks a value the input needs
function zbricsEncode(objRom_a, arrInput_a)
{
	var arrResult = null;
	var intRomSize = objRom_a.size;
	var intEffective = zbricsEffectiveSize(intRomSize);
	var intLength = arrInput_a.length;
	var arrSize = [];
	var arrOffset = [];
	var arrFH = [];
	var arrBH = [];
	var arrOut = [];
	var intPos = 0;
	var intSize = 0;
	var intBlockCount = 0;
	var intPrefixLen = 0;
	var intSuffixLen = 0;
	var intB = 0;
	var intI = 0;
	var intAddr = 0;
	var blnOk = true;

	while (intPos < intLength)
	{
		intSize = 128 + zrngPick(512 - 128 + 1);
		if (intPos + intSize > intLength) { intSize = intLength - intPos; }
		arrSize.push(intSize);
		intPos += intSize;
	}
	if (arrSize.length === 0) { arrSize.push(0); }
	intBlockCount = arrSize.length;
	arrSize.push(128 + zrngPick(512 - 128 + 1));
	for (intB = 0; intB <= intBlockCount; intB++) { arrOffset.push(zbricsFoldOffset(zrngPick(65536), intRomSize)); }
	intPrefixLen = zrngPick(246) + 10;
	intSuffixLen = zrngPick(246) + 10;

	arrFH.push(zbricsGlobalAddress(objRom_a, arrOffset[0] & 0xFF));
	arrFH.push(zbricsGlobalAddress(objRom_a, (arrOffset[0] >> 8) & 0xFF));
	arrFH.push(zbricsGlobalAddress(objRom_a, arrSize[0] & 0xFF));
	arrFH.push(zbricsGlobalAddress(objRom_a, (arrSize[0] >> 8) & 0xFF));
	arrFH.push(zbricsGlobalAddress(objRom_a, intPrefixLen));
	arrFH.push(zbricsGlobalAddress(objRom_a, intSuffixLen));
	for (intI = 0; intI < 6; intI++) { blnOk = blnOk && (arrFH[intI] >= 0); }

	if (blnOk)
	{
		for (intI = 0; intI < 6; intI++) { arrOut.push(arrFH[intI] & 0xFF, (arrFH[intI] >> 8) & 0xFF); }
		arrOut.push(zrngBytes(intPrefixLen));
		intPos = 0;
		for (intB = 0; (intB < intBlockCount) && blnOk; intB++)
		{
			arrBH = [];
			arrBH.push(zbricsGlobalAddress(objRom_a, arrOffset[intB + 1] & 0xFF));
			arrBH.push(zbricsGlobalAddress(objRom_a, (arrOffset[intB + 1] >> 8) & 0xFF));
			arrBH.push(zbricsGlobalAddress(objRom_a, arrSize[intB + 1] & 0xFF));
			arrBH.push(zbricsGlobalAddress(objRom_a, (arrSize[intB + 1] >> 8) & 0xFF));
			blnOk = (arrBH[0] >= 0) && (arrBH[1] >= 0) && (arrBH[2] >= 0) && (arrBH[3] >= 0);
			if (blnOk)
			{
				for (intI = 0; intI < 4; intI++) { arrOut.push(arrBH[intI] & 0xFF, (arrBH[intI] >> 8) & 0xFF); }
				for (intI = 0; (intI < arrSize[intB]) && blnOk; intI++)
				{
					intAddr = zbricsWindowAddress(objRom_a, arrOffset[intB], intEffective, arrInput_a[intPos + intI]);
					if (intAddr < 0) { blnOk = false; } else { arrOut.push(intAddr & 0xFF, (intAddr >> 8) & 0xFF); }
				}
				intPos += arrSize[intB];
			}
		}
		if (blnOk)
		{
			arrOut.push(zrngBytes(intSuffixLen));
			arrResult = zbricsFlatten(arrOut);
		}
	}

	return arrResult;
}

// A decode never refuses. Every address is used as read - one past the end of the ROM goes round it - and a block takes
// the elements its size says, or as many as the input still holds when it says more; the walk ends at the block that
// does not fit. Whether what comes out is right is not the decoder's to say: that is what a hash is for. null only
// when there is no ROM to read.
function zbricsDecode(objRom_a, arrInput_a)
{
	var arrResult = null;
	var arrData = objRom_a.data;
	var intRomSize = objRom_a.size;
	var intEffective = zbricsEffectiveSize(intRomSize);
	var intTotal = arrInput_a.length;
	var blnMore = false;
	var arrFH = [];
	var arrBH = [];
	var arrOut = [];
	var intI = 0;
	var intOffset = 0;
	var intSize = 0;
	var intRemaining = 0;
	var intPos = 0;
	var intCount = 0;
	var intAddr = 0;

	if (intRomSize > 0)
	{
		if (intEffective < 1)
		{
			intEffective = 1;
		}
		if (intTotal >= 12)
		{
			for (intI = 0; intI < 6; intI++)
			{
				arrFH.push((arrInput_a[intI * 2] | (arrInput_a[intI * 2 + 1] << 8)) % intRomSize);
			}
			intOffset = zbricsFoldOffset(arrData[arrFH[0]] | (arrData[arrFH[1]] << 8), intRomSize);
			intSize = arrData[arrFH[2]] | (arrData[arrFH[3]] << 8);
			intRemaining = intTotal - 12 - arrData[arrFH[4]] - arrData[arrFH[5]];
			intPos = 12 + arrData[arrFH[4]];
			blnMore = (intRemaining >= 8);
		}
		while (blnMore)
		{
			arrBH = [];
			for (intI = 0; intI < 4; intI++)
			{
				arrBH.push((arrInput_a[intPos] | (arrInput_a[intPos + 1] << 8)) % intRomSize);
				intPos += 2;
			}
			// the elements this block takes: what its size says, or what is left before the suffix
			intCount = Math.min(intSize, (intRemaining - 8) >> 1);
			for (intI = 0; intI < intCount; intI++)
			{
				intAddr = arrInput_a[intPos] | (arrInput_a[intPos + 1] << 8);
				intPos += 2;
				arrOut.push(arrData[(intOffset + (intAddr % intEffective)) % intRomSize]);
			}
			intRemaining -= (4 + intCount) * 2;
			blnMore = (intCount === intSize) && (intRemaining >= 8);
			intOffset = zbricsFoldOffset(arrData[arrBH[0]] | (arrData[arrBH[1]] << 8), intRomSize);
			intSize = arrData[arrBH[2]] | (arrData[arrBH[3]] << 8);
		}
		arrResult = zbricsFlatten(arrOut);
	}

	return arrResult;
}

function zbricsEffectiveSize(intRomSize_a)
{
	return (intRomSize_a < 66846) ? (intRomSize_a - zbricsPct2(intRomSize_a)) : 65536;
}

// an output list of numbers and byte buffers as one buffer
function zbricsFlatten(arrOut_a)
{
	var intTotal = 0;
	var intI = 0;
	var intJ = 0;
	var intAt = 0;
	var arrResult = null;

	for (intI = 0; intI < arrOut_a.length; intI++) { intTotal += (typeof arrOut_a[intI] === 'number') ? 1 : arrOut_a[intI].length; }
	arrResult = zbytesAlloc(intTotal);
	for (intI = 0; intI < arrOut_a.length; intI++)
	{
		if (typeof arrOut_a[intI] === 'number')
		{
			arrResult[intAt] = arrOut_a[intI];
			intAt++;
		}
		else
		{
			for (intJ = 0; intJ < arrOut_a[intI].length; intJ++)
			{
				arrResult[intAt] = arrOut_a[intI][intJ];
				intAt++;
			}
		}
	}

	return arrResult;
}

function zbricsFoldOffset(intRaw_a, intRomSize_a)
{
	var intResult = 0;
	var intMax = zbricsSlidingWindow(intRomSize_a);

	if (intMax > 0) { intResult = intRaw_a % (intMax + 1); }

	return intResult;
}

// a global address (a header value): any place in the first 64 KB holding the byte; -1 when there is none
function zbricsGlobalAddress(objRom_a, intValue_a)
{
	var intResult = -1;
	var arrPlaces = objRom_a.full[intValue_a];
	var intLast = zbricsLowerBound(arrPlaces, 65536);

	if (intLast > 0) { intResult = arrPlaces[zrngPick(intLast)]; }

	return intResult;
}

function zbricsLowerBound(arrSorted_a, intValue_a)
{
	var intLo = 0;
	var intHi = arrSorted_a.length;
	var intMid = 0;

	while (intLo < intHi)
	{
		intMid = (intLo + intHi) >> 1;
		if (arrSorted_a[intMid] < intValue_a) { intLo = intMid + 1; } else { intHi = intMid; }
	}

	return intLo;
}

function zbricsPct2(intRomSize_a)
{
	return Math.floor((intRomSize_a * 2) / 100);
}

function zbricsSlidingWindow(intRomSize_a)
{
	var intResult = 0;

	if (intRomSize_a < 66846)
	{
		intResult = zbricsPct2(intRomSize_a);
	}
	else if (intRomSize_a < 131072)
	{
		intResult = 131072 - intRomSize_a - zbricsPct2(intRomSize_a);
	}
	else
	{
		intResult = 65536;
	}

	return intResult;
}

// a window address: a in [0, effective) with ROM[offset + a] == value; -1 when there is none
function zbricsWindowAddress(objRom_a, intOffset_a, intEffective_a, intValue_a)
{
	var intResult = -1;
	var arrPlaces = objRom_a.full[intValue_a];
	var intFirst = 0;
	var intLast = 0;

	if (arrPlaces.length > 0)
	{
		intFirst = zbricsLowerBound(arrPlaces, intOffset_a);
		intLast = zbricsLowerBound(arrPlaces, intOffset_a + intEffective_a);
		if (intLast > intFirst) { intResult = arrPlaces[intFirst + zrngPick(intLast - intFirst)] - intOffset_a; }
	}

	return intResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// micro ROMs and microBRICS (8-bit / nibble): the first 512 nibbles of the bytes (high then low); each byte two 1-byte
// addresses, low nibble then high; [FH1..FH6][prefix][ [BH1..BH4][block data] ... ][suffix]; blocks of 64..255
// ---------------------------------------------------------------------------------------------------------------------

// the nibble a header address points at; an address past the end of the ROM goes round it
function zmicroDeref(objRom_a, intAddr_a)
{
	return objRom_a.nibbles[intAddr_a % objRom_a.length];
}

// the nibble a data address points at in the block's window; a place past the end of the ROM goes round it
function zmicroDerefWindow(objRom_a, intOffset_a, intEffective_a, intAddr_a)
{
	return objRom_a.nibbles[(intOffset_a + (intAddr_a % intEffective_a)) % objRom_a.length];
}

function zmicroEffectiveSize(intX_a)
{
	var intResult = (intX_a < 261) ? (intX_a - zmicroPct2(intX_a)) : 256;

	if (intResult < 1) { intResult = intX_a; }

	return intResult;
}

function zmicroFoldOffset(intRaw_a, intX_a)
{
	var intResult = 0;
	var intMax = zmicroSlidingWindow(intX_a);

	if (intMax > 0) { intResult = intRaw_a % (intMax + 1); }

	return intResult;
}

// a header address: any position in 0..255 holding the nibble; -1 when none
function zmicroGlobalAddress(objRom_a, intNibble_a)
{
	var intResult = -1;
	var arrPos = objRom_a.positions[intNibble_a & 0x0F];
	var arrUsable = [];
	var intI = 0;

	for (intI = 0; intI < arrPos.length; intI++)
	{
		if (arrPos[intI] < 256) { arrUsable.push(arrPos[intI]); }
	}
	if (arrUsable.length > 0) { intResult = arrUsable[zrngPick(arrUsable.length)]; }

	return intResult;
}

function zmicroPct2(intX_a)
{
	return Math.floor((intX_a * 2) / 100);
}

function zmicroRomLoad(arrBytes_a, intMaxNibbles_a)
{
	var objRom = {};
	var intMax = Math.min(Math.max(1, intMaxNibbles_a), 512);
	var intLen = Math.min(arrBytes_a.length * 2, intMax);
	var arrNibbles = [];
	var arrPositions = [];
	var intI = 0;
	var intByte = 0;

	for (intI = 0; intI < 16; intI++) { arrPositions.push([]); }
	for (intI = 0; intI < intLen; intI++)
	{
		intByte = arrBytes_a[intI >> 1];
		arrNibbles.push(((intI % 2) === 0) ? ((intByte >> 4) & 0x0F) : (intByte & 0x0F));
		arrPositions[arrNibbles[intI]].push(intI);
	}
	objRom.nibbles = arrNibbles;
	objRom.length = intLen;
	objRom.positions = arrPositions;

	return objRom;
}

function zmicroSlidingWindow(intX_a)
{
	var intResult = 0;

	if (intX_a < 261)
	{
		intResult = zmicroPct2(intX_a);
	}
	else if (intX_a < 512)
	{
		intResult = 512 - intX_a - zmicroPct2(intX_a);
	}
	else
	{
		intResult = 256;
	}
	if (intResult < 0) { intResult = 0; }

	return intResult;
}

// a window address: a in [0, effective) with ROM[offset + a] == nibble; -1 when none
function zmicroWindowAddress(objRom_a, intOffset_a, intEffective_a, intNibble_a)
{
	var intResult = -1;
	var arrPos = objRom_a.positions[intNibble_a & 0x0F];
	var arrUsable = [];
	var intI = 0;
	var intRel = 0;

	for (intI = 0; intI < arrPos.length; intI++)
	{
		intRel = arrPos[intI] - intOffset_a;
		if ((intRel >= 0) && (intRel < intEffective_a) && (intRel < 256)) { arrUsable.push(intRel); }
	}
	if (arrUsable.length > 0) { intResult = arrUsable[zrngPick(arrUsable.length)]; }

	return intResult;
}

function zmbricsEncode(objRom_a, arrInput_a)
{
	var arrResult = null;
	var intX = objRom_a.length;
	var intEff = zmicroEffectiveSize(intX);
	var intLength = arrInput_a.length;
	var arrSize = [];
	var arrRawOffset = [];
	var arrOffset = [];
	var arrFH = [];
	var arrBH = [];
	var arrOut = [];
	var intPos = 0;
	var intSize = 0;
	var intBlockCount = 0;
	var intPrefixLen = 0;
	var intSuffixLen = 0;
	var intB = 0;
	var intI = 0;
	var intByte = 0;
	var intLo = 0;
	var intHi = 0;
	var blnOk = true;

	while (intPos < intLength)
	{
		intSize = 64 + zrngPick(255 - 64 + 1);
		if (intPos + intSize > intLength) { intSize = intLength - intPos; }
		arrSize.push(intSize);
		intPos += intSize;
	}
	if (arrSize.length === 0) { arrSize.push(0); }
	intBlockCount = arrSize.length;
	arrSize.push(64 + zrngPick(255 - 64 + 1));
	for (intB = 0; intB <= intBlockCount; intB++)
	{
		arrRawOffset.push(zrngPick(256));
		arrOffset.push(zmicroFoldOffset(arrRawOffset[intB], intX));
	}
	intPrefixLen = 10 + zrngPick(6);
	intSuffixLen = 10 + zrngPick(6);

	arrFH.push(zmicroGlobalAddress(objRom_a, arrRawOffset[0] & 0x0F));
	arrFH.push(zmicroGlobalAddress(objRom_a, (arrRawOffset[0] >> 4) & 0x0F));
	arrFH.push(zmicroGlobalAddress(objRom_a, arrSize[0] & 0x0F));
	arrFH.push(zmicroGlobalAddress(objRom_a, (arrSize[0] >> 4) & 0x0F));
	arrFH.push(zmicroGlobalAddress(objRom_a, intPrefixLen));
	arrFH.push(zmicroGlobalAddress(objRom_a, intSuffixLen));
	for (intI = 0; intI < 6; intI++) { blnOk = blnOk && (arrFH[intI] >= 0); }

	if (blnOk)
	{
		for (intI = 0; intI < 6; intI++) { arrOut.push(arrFH[intI]); }
		arrOut.push(zrngBytes(intPrefixLen));
		intPos = 0;
		for (intB = 0; (intB < intBlockCount) && blnOk; intB++)
		{
			arrBH = [];
			arrBH.push(zmicroGlobalAddress(objRom_a, arrRawOffset[intB + 1] & 0x0F));
			arrBH.push(zmicroGlobalAddress(objRom_a, (arrRawOffset[intB + 1] >> 4) & 0x0F));
			arrBH.push(zmicroGlobalAddress(objRom_a, arrSize[intB + 1] & 0x0F));
			arrBH.push(zmicroGlobalAddress(objRom_a, (arrSize[intB + 1] >> 4) & 0x0F));
			blnOk = (arrBH[0] >= 0) && (arrBH[1] >= 0) && (arrBH[2] >= 0) && (arrBH[3] >= 0);
			if (blnOk)
			{
				for (intI = 0; intI < 4; intI++) { arrOut.push(arrBH[intI]); }
				for (intI = 0; (intI < arrSize[intB]) && blnOk; intI++)
				{
					intByte = arrInput_a[intPos + intI];
					intLo = zmicroWindowAddress(objRom_a, arrOffset[intB], intEff, intByte & 0x0F);
					intHi = zmicroWindowAddress(objRom_a, arrOffset[intB], intEff, (intByte >> 4) & 0x0F);
					if ((intLo < 0) || (intHi < 0)) { blnOk = false; } else { arrOut.push(intLo, intHi); }
				}
				intPos += arrSize[intB];
			}
		}
		if (blnOk)
		{
			arrOut.push(zrngBytes(intSuffixLen));
			arrResult = zbricsFlatten(arrOut);
		}
	}

	return arrResult;
}

// a decode never refuses (see zbricsDecode); null only when there is no ROM to read
function zmbricsDecode(objRom_a, arrInput_a)
{
	var arrResult = null;
	var intTotal = arrInput_a.length;
	var intX = objRom_a.length;
	var intEff = zmicroEffectiveSize(intX);
	var arrV = [];
	var arrB = [];
	var arrOut = [];
	var blnMore = false;
	var intI = 0;
	var intOffset = 0;
	var intSize = 0;
	var intRemaining = 0;
	var intPos = 0;
	var intCount = 0;
	var intL = 0;
	var intH = 0;

	if (intX > 0)
	{
		if (intTotal >= 6)
		{
			for (intI = 0; intI < 6; intI++)
			{
				arrV.push(zmicroDeref(objRom_a, arrInput_a[intI]));
			}
			intOffset = zmicroFoldOffset((arrV[1] << 4) | arrV[0], intX);
			intSize = (arrV[3] << 4) | arrV[2];
			intRemaining = intTotal - 6 - arrV[4] - arrV[5];
			intPos = 6 + arrV[4];
			blnMore = (intRemaining >= 4);
		}
		while (blnMore)
		{
			arrB = [];
			for (intI = 0; intI < 4; intI++)
			{
				arrB.push(zmicroDeref(objRom_a, arrInput_a[intPos + intI]));
			}
			intPos += 4;
			// the bytes this block takes: what its size says, or what is left before the suffix
			intCount = Math.min(intSize, (intRemaining - 4) >> 1);
			for (intI = 0; intI < intCount; intI++)
			{
				intL = zmicroDerefWindow(objRom_a, intOffset, intEff, arrInput_a[intPos]);
				intH = zmicroDerefWindow(objRom_a, intOffset, intEff, arrInput_a[intPos + 1]);
				arrOut.push((intH << 4) | intL);
				intPos += 2;
			}
			intRemaining -= 4 + intCount * 2;
			blnMore = (intCount === intSize) && (intRemaining >= 4);
			intOffset = zmicroFoldOffset((arrB[1] << 4) | arrB[0], intX);
			intSize = (arrB[3] << 4) | arrB[2];
		}
		arrResult = zbricsFlatten(arrOut);
	}

	return arrResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// BRICS2 and microBRICS2: BRICS / microBRICS against a ROM taken from the key file at a position chosen per message.
// On the wire: [PH (2 bytes)][an ordinary BRICS or microBRICS encoding]. PH is the position header: dereferenced
// in the BASE ROM (the key file from its start, or from the scheme's POSITIONS) it gives the position (0..100 from an encoder; a decoder uses whatever it reads); the ROM
// for everything after PH is the key file at that position (zromAt: 128 KB for BRICS2, 32 KB for microBRICS2).
// BRICS2: PH is one address, 2 bytes little-endian, into the base ROM's first 64 KB; the byte there is the position.
// microBRICS2: PH is two 1-byte addresses into the base ROM's first 256 nibbles, low nibble then high.
// microBRICS2 (spec version 4): what follows PH is microBRICS with a 16-bit block offset. The positioned ROM is up to
// 65,536 nibbles; a block's offset is four nibbles (four 1-byte addresses, lowest nibble first) in place of two, so the
// file header is 8 addresses and a block header 6; the offset is folded onto the sliding window, which for a ROM of 512
// nibbles or more is its length less 256. Data addresses stay 1 byte, into the 256 nibbles from the block's offset; all
// header addresses stay in the positioned ROM's first 256 nibbles. A ROM of 512 nibbles behaves as it did.
// The encoder draws the position at random from its range (the step's RANGE, 10..90 unless it says otherwise - the
// format allows 0..100) and takes for each address a random place holding the value: a random start, then forward,
// round the end, until the value is met; back at the start, the ROM has no such value and cannot be used.
// A key is { file: the key file's bytes, base: the base ROM's bytes }.
// ---------------------------------------------------------------------------------------------------------------------

// an address in 0..intLimit_a-1 of the base ROM whose byte is intValue_a, from a random start forward; -1 when none
function zbrics2Address(arrBase_a, intLimit_a, intValue_a)
{
	var intResult = -1;
	var intStart = zrngPick(intLimit_a);
	var intI = 0;

	for (intI = 0; (intResult < 0) && (intI < intLimit_a); intI++)
	{
		if (arrBase_a[(intStart + intI) % intLimit_a] === intValue_a) { intResult = (intStart + intI) % intLimit_a; }
	}

	return intResult;
}

// a decode never refuses: the position is used as PH gives it, whatever it is (zromAt), and an address past the base ROM
// goes round it; null only when there is no key file or base ROM to read
function zbrics2Decode(objKey_a, arrInput_a)
{
	var arrResult = null;
	var arrRom = null;
	var intLimit = (objKey_a.base.length < 65536) ? objKey_a.base.length : 65536;
	var intAddress = 0;

	if ((intLimit > 0) && (objKey_a.file.length > 0))
	{
		arrResult = zbytesAlloc(0);
		if (arrInput_a.length >= 2)
		{
			intAddress = (arrInput_a[0] | (arrInput_a[1] << 8)) % intLimit;
			// decoding only reads the ROM: its bytes are enough, no index of where each value sits
			arrRom = zromAt(objKey_a.file, objKey_a.base[intAddress], 131072);
			arrResult = zbricsDecode({ data: arrRom, size: arrRom.length }, zbytesSlice(arrInput_a, 2));
		}
	}

	return arrResult;
}

function zbrics2Encode(objKey_a, arrInput_a, intLow_a, intHigh_a)
{
	var arrResult = null;
	var arrBody = null;
	var intLimit = (objKey_a.base.length < 65536) ? objKey_a.base.length : 65536;
	var intPosition = intLow_a + zrngPick(intHigh_a - intLow_a + 1);
	var intAddress = zbrics2Address(objKey_a.base, intLimit, intPosition);
	var arrHeader = zbytesAlloc(2);

	if (intAddress >= 0)
	{
		arrBody = zbricsEncode(zromLoad(zromAt(objKey_a.file, intPosition, 131072)), arrInput_a);
		if (arrBody !== null)
		{
			arrHeader[0] = intAddress & 0xFF;
			arrHeader[1] = (intAddress >> 8) & 0xFF;
			arrResult = zbytesConcat([arrHeader, arrBody]);
		}
	}

	return arrResult;
}

// an address in 0..intLimit_a-1 of the base ROM's nibbles (high nibble of each byte first) whose nibble is
// intValue_a, from a random start forward; -1 when none
function zmbrics2Address(arrBase_a, intLimit_a, intValue_a)
{
	var intResult = -1;
	var intStart = zrngPick(intLimit_a);
	var intAt = 0;
	var intI = 0;

	for (intI = 0; (intResult < 0) && (intI < intLimit_a); intI++)
	{
		intAt = (intStart + intI) % intLimit_a;
		if (zmbrics2Nibble(arrBase_a, intAt) === intValue_a) { intResult = intAt; }
	}

	return intResult;
}

// a raw 16-bit offset for a block: drawn again (ZMBRICS2_OFFSET_TRIES times at most) until the 256 nibbles it lands on
// hold every nibble value the block's bytes need - a dull stretch of a real file is stepped over this way
function zmbrics2BlockOffset(objRom_a, intEffective_a, arrInput_a, intPos_a, intSize_a)
{
	var intResult = 0;
	var intNeeded = 0;
	var intTry = 0;
	var intI = 0;
	var intByte = 0;
	var blnFound = false;

	for (intI = 0; intI < intSize_a; intI++)
	{
		intByte = arrInput_a[intPos_a + intI];
		intNeeded = intNeeded | (1 << (intByte & 0x0F)) | (1 << ((intByte >> 4) & 0x0F));
	}
	for (intTry = 0; !blnFound && (intTry < ZMBRICS2_OFFSET_TRIES); intTry++)
	{
		intResult = zrngPick(65536);
		blnFound = zmbrics2WindowHolds(objRom_a, zmbrics2FoldOffset(intResult, objRom_a.length), intEffective_a, intNeeded);
	}

	return intResult;
}

// microBRICS2's body against the positioned ROM. A decode never refuses (see zbricsDecode): every address is used as
// read, one past the end of the ROM going round it; a block takes the bytes its size says or as many as the input still
// holds; the walk ends at the block that does not fit. null only when there is no ROM to read.
function zmbrics2BodyDecode(arrRom_a, arrInput_a)
{
	var arrResult = null;
	var intTotal = arrInput_a.length;
	var intX = (arrRom_a.length * 2 < 65536) ? (arrRom_a.length * 2) : 65536;
	var intEff = zmicroEffectiveSize(intX);
	var intLimit = (intX < 256) ? intX : 256;
	var arrV = [0, 0, 0, 0, 0, 0, 0, 0];
	var arrOut = [];
	var blnMore = false;
	var intI = 0;
	var intOffset = 0;
	var intSize = 0;
	var intRemaining = 0;
	var intPos = 0;
	var intCount = 0;
	var intAtL = 0;
	var intAtH = 0;

	if (intX > 0)
	{
		if (intTotal >= 8)
		{
			for (intI = 0; intI < 8; intI++)
			{
				arrV[intI] = zmbrics2Nibble(arrRom_a, arrInput_a[intI] % intLimit);
			}
			intOffset = zmbrics2FoldOffset(arrV[0] | (arrV[1] << 4) | (arrV[2] << 8) | (arrV[3] << 12), intX);
			intSize = arrV[4] | (arrV[5] << 4);
			intRemaining = intTotal - 8 - arrV[6] - arrV[7];
			intPos = 8 + arrV[6];
			blnMore = (intRemaining >= 6);
		}
		while (blnMore)
		{
			for (intI = 0; intI < 6; intI++)
			{
				arrV[intI] = zmbrics2Nibble(arrRom_a, arrInput_a[intPos + intI] % intLimit);
			}
			intPos += 6;
			// the bytes this block takes: what its size says, or what is left before the suffix
			intCount = Math.min(intSize, (intRemaining - 6) >> 1);
			for (intI = 0; intI < intCount; intI++)
			{
				intAtL = (intOffset + (arrInput_a[intPos] % intEff)) % intX;
				intAtH = (intOffset + (arrInput_a[intPos + 1] % intEff)) % intX;
				arrOut.push((zmbrics2Nibble(arrRom_a, intAtH) << 4) | zmbrics2Nibble(arrRom_a, intAtL));
				intPos += 2;
			}
			intRemaining -= 6 + intCount * 2;
			blnMore = (intCount === intSize) && (intRemaining >= 6);
			intOffset = zmbrics2FoldOffset(arrV[0] | (arrV[1] << 4) | (arrV[2] << 8) | (arrV[3] << 12), intX);
			intSize = arrV[4] | (arrV[5] << 4);
		}
		arrResult = zbricsFlatten(arrOut);
	}

	return arrResult;
}

// microBRICS2's body against the positioned ROM; null when the ROM lacks a value the input or a header needs
function zmbrics2BodyEncode(arrRom_a, arrInput_a)
{
	var arrResult = null;
	var objRom = zmbrics2RomLoad(arrRom_a);
	var intX = objRom.length;
	var intEff = zmicroEffectiveSize(intX);
	var intLength = arrInput_a.length;
	var arrSize = [];
	var arrRaw = [];
	var arrHeader = [];
	var arrOut = [];
	var intPos = 0;
	var intSize = 0;
	var intBlockCount = 0;
	var intB = 0;
	var intI = 0;
	var intByte = 0;
	var intLo = 0;
	var intHi = 0;
	var intOffset = 0;
	var intPrefixLen = 0;
	var intSuffixLen = 0;
	var blnOk = (intX > 0);

	while (intPos < intLength)
	{
		intSize = 64 + zrngPick(255 - 64 + 1);
		if (intPos + intSize > intLength)
		{
			intSize = intLength - intPos;
		}
		arrSize.push(intSize);
		intPos += intSize;
	}
	if (arrSize.length === 0)
	{
		arrSize.push(0);
	}
	intBlockCount = arrSize.length;
	arrSize.push(64 + zrngPick(255 - 64 + 1));
	intPos = 0;
	for (intB = 0; blnOk && (intB < intBlockCount); intB++)
	{
		arrRaw.push(zmbrics2BlockOffset(objRom, intEff, arrInput_a, intPos, arrSize[intB]));
		intPos += arrSize[intB];
	}
	arrRaw.push(zrngPick(65536));
	intPrefixLen = 10 + zrngPick(6);
	intSuffixLen = 10 + zrngPick(6);

	if (blnOk)
	{
		arrHeader = zmbrics2Header(objRom, arrRaw[0], arrSize[0]);
		arrHeader.push(zmbrics2GlobalAddress(objRom, intPrefixLen));
		arrHeader.push(zmbrics2GlobalAddress(objRom, intSuffixLen));
		for (intI = 0; intI < 8; intI++)
		{
			blnOk = blnOk && (arrHeader[intI] >= 0);
		}
	}
	if (blnOk)
	{
		for (intI = 0; intI < 8; intI++)
		{
			arrOut.push(arrHeader[intI]);
		}
		arrOut.push(zrngBytes(intPrefixLen));
		intPos = 0;
		for (intB = 0; (intB < intBlockCount) && blnOk; intB++)
		{
			arrHeader = zmbrics2Header(objRom, arrRaw[intB + 1], arrSize[intB + 1]);
			for (intI = 0; intI < 6; intI++)
			{
				blnOk = blnOk && (arrHeader[intI] >= 0);
			}
			if (blnOk)
			{
				for (intI = 0; intI < 6; intI++)
				{
					arrOut.push(arrHeader[intI]);
				}
				intOffset = zmbrics2FoldOffset(arrRaw[intB], intX);
				for (intI = 0; (intI < arrSize[intB]) && blnOk; intI++)
				{
					intByte = arrInput_a[intPos + intI];
					intLo = zmbrics2WindowAddress(objRom, intOffset, intEff, intByte & 0x0F);
					intHi = zmbrics2WindowAddress(objRom, intOffset, intEff, (intByte >> 4) & 0x0F);
					if ((intLo < 0) || (intHi < 0))
					{
						blnOk = false;
					}
					else
					{
						arrOut.push(intLo, intHi);
					}
				}
				intPos += arrSize[intB];
			}
		}
	}
	if (blnOk)
	{
		arrOut.push(zrngBytes(intSuffixLen));
		arrResult = zbricsFlatten(arrOut);
	}

	return arrResult;
}

// as zbrics2Decode: the position is used as PH gives it; null only when there is no key file or base ROM to read
function zmbrics2Decode(objKey_a, arrInput_a)
{
	var arrResult = null;
	var intLimit = (objKey_a.base.length * 2 < 256) ? (objKey_a.base.length * 2) : 256;
	var intPosition = 0;

	if ((intLimit > 0) && (objKey_a.file.length > 0))
	{
		arrResult = zbytesAlloc(0);
		if (arrInput_a.length >= 2)
		{
			intPosition = zmbrics2Nibble(objKey_a.base, arrInput_a[0] % intLimit) | (zmbrics2Nibble(objKey_a.base, arrInput_a[1] % intLimit) << 4);
			arrResult = zmbrics2BodyDecode(zromAt(objKey_a.file, intPosition, ZMBRICS2_ROM_BYTES), zbytesSlice(arrInput_a, 2));
		}
	}

	return arrResult;
}

function zmbrics2Encode(objKey_a, arrInput_a, intLow_a, intHigh_a)
{
	var arrResult = null;
	var arrBody = null;
	var intLimit = (objKey_a.base.length * 2 < 256) ? (objKey_a.base.length * 2) : 256;
	var intPosition = intLow_a + zrngPick(intHigh_a - intLow_a + 1);
	var intLowAddress = zmbrics2Address(objKey_a.base, intLimit, intPosition & 0x0F);
	var intHighAddress = zmbrics2Address(objKey_a.base, intLimit, (intPosition >> 4) & 0x0F);
	var arrHeader = zbytesAlloc(2);

	if ((intLowAddress >= 0) && (intHighAddress >= 0))
	{
		arrBody = zmbrics2BodyEncode(zromAt(objKey_a.file, intPosition, ZMBRICS2_ROM_BYTES), arrInput_a);
		if (arrBody !== null)
		{
			arrHeader[0] = intLowAddress;
			arrHeader[1] = intHighAddress;
			arrResult = zbytesConcat([arrHeader, arrBody]);
		}
	}

	return arrResult;
}

// a raw 16-bit offset folded onto the sliding window of a ROM of intX_a nibbles
function zmbrics2FoldOffset(intRaw_a, intX_a)
{
	var intResult = 0;
	var intMax = zmbrics2SlidingWindow(intX_a);

	if (intMax > 0)
	{
		intResult = intRaw_a % (intMax + 1);
	}

	return intResult;
}

// a header address: any place in the ROM's first 256 nibbles holding the nibble; -1 when there is none
function zmbrics2GlobalAddress(objRom_a, intNibble_a)
{
	var intResult = -1;
	var arrPlaces = objRom_a.positions[intNibble_a & 0x0F];
	var intLast = zbricsLowerBound(arrPlaces, 256);

	if (intLast > 0)
	{
		intResult = arrPlaces[zrngPick(intLast)];
	}

	return intResult;
}

// the six addresses that carry a block's raw offset (four nibbles, lowest first) and its size (two nibbles, low first)
function zmbrics2Header(objRom_a, intRawOffset_a, intSize_a)
{
	var arrResult = [];

	arrResult.push(zmbrics2GlobalAddress(objRom_a, intRawOffset_a & 0x0F));
	arrResult.push(zmbrics2GlobalAddress(objRom_a, (intRawOffset_a >> 4) & 0x0F));
	arrResult.push(zmbrics2GlobalAddress(objRom_a, (intRawOffset_a >> 8) & 0x0F));
	arrResult.push(zmbrics2GlobalAddress(objRom_a, (intRawOffset_a >> 12) & 0x0F));
	arrResult.push(zmbrics2GlobalAddress(objRom_a, intSize_a & 0x0F));
	arrResult.push(zmbrics2GlobalAddress(objRom_a, (intSize_a >> 4) & 0x0F));

	return arrResult;
}

// nibble intIndex_a of the bytes: the high nibble of each byte first, as a micro ROM is loaded
function zmbrics2Nibble(arrBytes_a, intIndex_a)
{
	var intByte = arrBytes_a[intIndex_a >> 1];

	return ((intIndex_a % 2) === 0) ? ((intByte >> 4) & 0x0F) : (intByte & 0x0F);
}

// microBRICS2's positioned ROM for encoding: its length in nibbles (65,536 at most) and, for each nibble value, the
// places holding it in rising order
function zmbrics2RomLoad(arrBytes_a)
{
	var objRom = { length: 0, positions: [] };
	var intLength = (arrBytes_a.length * 2 < 65536) ? (arrBytes_a.length * 2) : 65536;
	var intByte = 0;
	var intI = 0;

	for (intI = 0; intI < 16; intI++)
	{
		objRom.positions.push([]);
	}
	for (intI = 0; intI < intLength; intI += 2)
	{
		intByte = arrBytes_a[intI >> 1];
		objRom.positions[(intByte >> 4) & 0x0F].push(intI);
		objRom.positions[intByte & 0x0F].push(intI + 1);
	}
	objRom.length = intLength;

	return objRom;
}

// the highest offset a block may take in a ROM of intX_a nibbles: microBRICS's own rule below 512 nibbles, and from
// 512 up the ROM's length less the 256 nibbles a block addresses
function zmbrics2SlidingWindow(intX_a)
{
	return (intX_a < 512) ? zmicroSlidingWindow(intX_a) : (intX_a - 256);
}

// a window address: a in [0, effective) with ROM[offset + a] == nibble; -1 when there is none
function zmbrics2WindowAddress(objRom_a, intOffset_a, intEffective_a, intNibble_a)
{
	var intResult = -1;
	var arrPlaces = objRom_a.positions[intNibble_a & 0x0F];
	var intFirst = zbricsLowerBound(arrPlaces, intOffset_a);
	var intLast = zbricsLowerBound(arrPlaces, intOffset_a + intEffective_a);

	if (intLast > intFirst)
	{
		intResult = arrPlaces[intFirst + zrngPick(intLast - intFirst)] - intOffset_a;
	}

	return intResult;
}

// true when the window at the offset holds every nibble value in the mask (bit n set = value n wanted)
function zmbrics2WindowHolds(objRom_a, intOffset_a, intEffective_a, intNeeded_a)
{
	var blnResult = true;
	var intV = 0;

	for (intV = 0; blnResult && (intV < 16); intV++)
	{
		if ((intNeeded_a & (1 << intV)) !== 0)
		{
			blnResult = (zbricsLowerBound(objRom_a.positions[intV], intOffset_a + intEffective_a) > zbricsLowerBound(objRom_a.positions[intV], intOffset_a));
		}
	}

	return blnResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// schemes: { STEPS: [{ ENCODING, ROMS: [ids], INTEGRITY }] }; steps run first to last on encode (inner to outer) and
// last to first on decode; a step's integrity framing ([rolling hash 4][crc32 4]? + payload) goes on before its
// encoding and is checked after its decoding. ROM ids resolve through fnRoms_a(id) -> bytes or null.
// ---------------------------------------------------------------------------------------------------------------------

// the scheme undone, outer to inner; null (and g_strZSchemeError) when the bytes are not under it
function zschemeDecode(arrInput_a, objScheme_a, fnRoms_a)
{
	var arrResult = null;
	var strProblem = zschemeValidate(objScheme_a);
	var arrSteps = [];
	var objStep = null;
	var strIntegrity = '';
	var arrBlock = null;
	var arrRoms = null;
	var intS = 0;
	var intR = 0;

	g_strZSchemeError = '';
	if (strProblem !== null)
	{
		g_strZSchemeError = strProblem;
	}
	else
	{
		arrResult = arrInput_a;
		arrSteps = objScheme_a.STEPS;
		for (intS = arrSteps.length - 1; (arrResult !== null) && (intS >= 0); intS--)
		{
			objStep = arrSteps[intS];
			strIntegrity = objStep.INTEGRITY || ZSCHEME_INTEGRITY_NONE;
			arrBlock = null;
			if (objStep.ENCODING === ZSCHEME_ENCODING_NONE)
			{
				arrBlock = arrResult;
			}
			else
			{
				arrRoms = zschemeLoadRoms(objStep, fnRoms_a, intS + 1);
				if (arrRoms !== null)
				{
					arrBlock = arrResult;
					for (intR = arrRoms.length - 1; (arrBlock !== null) && (intR >= 0); intR--)
					{
						arrBlock = zschemeStepDecode(objStep, arrRoms[intR], arrBlock);
					}
				}
			}
			if (arrBlock === null)
			{
				arrResult = null;
				if (g_strZSchemeError.length === 0) { g_strZSchemeError = 'step ' + (intS + 1) + ': decode failed'; }
			}
			else
			{
				arrResult = zschemeUnwrapIntegrity(arrBlock, strIntegrity, intS + 1);
			}
		}
	}

	return arrResult;
}

// the scheme applied, inner to outer; null (and g_strZSchemeError) when it cannot be
function zschemeEncode(arrInput_a, objScheme_a, fnRoms_a)
{
	var arrResult = null;
	var strProblem = zschemeValidate(objScheme_a);
	var arrSteps = [];
	var objStep = null;
	var strIntegrity = '';
	var arrBlock = null;
	var arrRoms = null;
	var intS = 0;
	var intR = 0;

	g_strZSchemeError = '';
	if (strProblem !== null)
	{
		g_strZSchemeError = strProblem;
	}
	else
	{
		arrResult = arrInput_a;
		arrSteps = objScheme_a.STEPS;
		for (intS = 0; (arrResult !== null) && (intS < arrSteps.length); intS++)
		{
			objStep = arrSteps[intS];
			strIntegrity = objStep.INTEGRITY || ZSCHEME_INTEGRITY_NONE;
			arrBlock = zschemeWrapIntegrity(arrResult, strIntegrity);
			arrResult = null;
			if (objStep.ENCODING === ZSCHEME_ENCODING_NONE)
			{
				arrResult = arrBlock;
			}
			else
			{
				arrRoms = zschemeLoadRoms(objStep, fnRoms_a, intS + 1);
				if (arrRoms !== null)
				{
					arrResult = arrBlock;
					for (intR = 0; (arrResult !== null) && (intR < arrRoms.length); intR++)
					{
						arrResult = zschemeStepEncode(objStep, arrRoms[intR], arrResult);
					}
				}
			}
			if ((arrResult === null) && (g_strZSchemeError.length === 0))
			{
				g_strZSchemeError = 'step ' + (intS + 1) + ': encode failed (ROM lacks a required value?)';
			}
		}
	}

	return arrResult;
}

// the step's ROMs loaded through the resolver: byte ROMs for BRICS, nibble ROMs for microBRICS; null when one is missing
function zschemeLoadRoms(objStep_a, fnRoms_a, intStep_a)
{
	var arrResult = [];
	var arrIds = objStep_a.ROMS || [];
	var blnMicro = (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS) || (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS2);
	var blnKeys = (objStep_a.ENCODING === ZSCHEME_ENCODING_BRICS2) || (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS2);
	var arrBytes = null;
	var intPosition = 0;
	var intR = 0;

	for (intR = 0; (arrResult !== null) && (intR < arrIds.length); intR++)
	{
		arrBytes = fnRoms_a(arrIds[intR]);
		intPosition = (objStep_a.POSITIONS && (objStep_a.POSITIONS.length > intR)) ? objStep_a.POSITIONS[intR] : 0;
		if ((arrBytes === null) || (arrBytes === undefined) || (arrBytes.length === 0))
		{
			g_strZSchemeError = 'step ' + intStep_a + ': ROM ' + arrIds[intR] + ' not available';
			arrResult = null;
		}
		else
		{
			if (blnKeys)
			{
				// the version 2 encodings take their ROM from the key file per message: the file, and the base ROM its position header is read in
				arrResult.push({ file: arrBytes, base: (intPosition > 0) ? zromAt(arrBytes, intPosition, blnMicro ? 256 : 131072) : arrBytes });
			}
			else
			{
				// position 0 is the start of the file, which is where the loaders read from anyway
				if (intPosition > 0) { arrBytes = zromAt(arrBytes, intPosition, blnMicro ? 256 : 131072); }
				arrResult.push(blnMicro ? zmicroRomLoad(arrBytes, 512) : zromLoad(arrBytes));
			}
		}
	}

	return arrResult;
}

// true for a position: a whole number 0..100
function zschemePosition(varValue_a)
{
	return (typeof varValue_a === 'number') && (Math.floor(varValue_a) === varValue_a) && (varValue_a >= 0) && (varValue_a <= ZBRICS2_POSITION_MAX);
}

// one ROM's decoding in a step, by the step's encoding
function zschemeStepDecode(objStep_a, objRom_a, arrInput_a)
{
	var arrResult = null;

	if (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS) { arrResult = zmbricsDecode(objRom_a, arrInput_a); }
	else if (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS2) { arrResult = zmbrics2Decode(objRom_a, arrInput_a); }
	else if (objStep_a.ENCODING === ZSCHEME_ENCODING_BRICS2) { arrResult = zbrics2Decode(objRom_a, arrInput_a); }
	else { arrResult = zbricsDecode(objRom_a, arrInput_a); }

	return arrResult;
}

// one ROM's encoding in a step, by the step's encoding; the version 2 encodings draw their position from the step's RANGE
function zschemeStepEncode(objStep_a, objRom_a, arrInput_a)
{
	var arrResult = null;
	var intLow = objStep_a.RANGE ? objStep_a.RANGE[0] : ZBRICS2_POSITION_LOW;
	var intHigh = objStep_a.RANGE ? objStep_a.RANGE[1] : ZBRICS2_POSITION_HIGH;

	if (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS) { arrResult = zmbricsEncode(objRom_a, arrInput_a); }
	else if (objStep_a.ENCODING === ZSCHEME_ENCODING_MICROBRICS2) { arrResult = zmbrics2Encode(objRom_a, arrInput_a, intLow, intHigh); }
	else if (objStep_a.ENCODING === ZSCHEME_ENCODING_BRICS2) { arrResult = zbrics2Encode(objRom_a, arrInput_a, intLow, intHigh); }
	else { arrResult = zbricsEncode(objRom_a, arrInput_a); }

	return arrResult;
}

// the framing checked and taken off after a step's decoding: the payload, or null (and g_strZSchemeError). See
// zschemeWrapIntegrity for the layout: [rolling hash 4][crc32 4]? + payload + [tail 4], the tail a copy of the hash
function zschemeUnwrapIntegrity(arrBlock_a, strIntegrity_a, intStep_a)
{
	var arrResult = arrBlock_a;
	var intHead = 0;
	var arrHash = null;
	var arrBody = null;
	var blnOk = false;

	if ((strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH) || (strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32))
	{
		intHead = (strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32) ? 8 : 4;
		arrResult = null;
		if (arrBlock_a.length >= intHead + 4)
		{
			arrHash = zbytesSlice(arrBlock_a, 0, 4);
			arrBody = zbytesSlice(arrBlock_a, intHead);
			blnOk = zhashVerify(arrBody, arrHash);
			if (blnOk && (intHead === 8))
			{
				blnOk = zcrc32Verify(arrBody, zbytesSlice(arrBlock_a, 4, 8));
			}
			if (!blnOk)
			{
				g_strZSchemeError = 'step ' + intStep_a + ': integrity check failed';
			}
			else if (!zbytesEqual(zbytesSlice(arrBody, arrBody.length - 4), arrHash))
			{
				// the hash agrees but the four closing bytes are not the hash: changed on the way, or made before the tail existed
				g_strZSchemeError = 'step ' + intStep_a + ': integrity check failed (the four closing bytes are not the hash)';
			}
			else
			{
				arrResult = zbytesSlice(arrBody, 0, arrBody.length - 4);
			}
		}
		else
		{
			g_strZSchemeError = 'step ' + intStep_a + ': too short for the integrity header and tail';
		}
	}

	return arrResult;
}

// null when the scheme runs here, else the first problem
function zschemeValidate(objScheme_a)
{
	var strResult = null;
	var arrSteps = (objScheme_a && objScheme_a.STEPS && objScheme_a.STEPS.length !== undefined) ? objScheme_a.STEPS : [];
	var objStep = null;
	var strEncoding = '';
	var strIntegrity = '';
	var arrRoms = [];
	var intP = 0;
	var intS = 0;

	if (arrSteps.length === 0) { strResult = 'a scheme needs at least one step'; }
	for (intS = 0; (strResult === null) && (intS < arrSteps.length); intS++)
	{
		objStep = arrSteps[intS];
		strEncoding = objStep.ENCODING || '';
		strIntegrity = objStep.INTEGRITY || ZSCHEME_INTEGRITY_NONE;
		arrRoms = objStep.ROMS || [];
		if ((strEncoding !== ZSCHEME_ENCODING_NONE) && (strEncoding !== ZSCHEME_ENCODING_MICROBRICS) && (strEncoding !== ZSCHEME_ENCODING_BRICS) && (strEncoding !== ZSCHEME_ENCODING_MICROBRICS2) && (strEncoding !== ZSCHEME_ENCODING_BRICS2))
		{
			strResult = 'step ' + (intS + 1) + ': encoding ' + strEncoding + ' is not available here (NONE, MICROBRICS, BRICS, MICROBRICS2 and BRICS2 are)';
		}
		else if ((strEncoding === ZSCHEME_ENCODING_NONE) && (strIntegrity === ZSCHEME_INTEGRITY_NONE))
		{
			strResult = 'step ' + (intS + 1) + ': a step with no encoding needs an integrity check';
		}
		else if ((strEncoding === ZSCHEME_ENCODING_NONE) && (arrRoms.length > 0))
		{
			strResult = 'step ' + (intS + 1) + ': a step with no encoding takes no ROMs';
		}
		else if ((strEncoding !== ZSCHEME_ENCODING_NONE) && ((arrRoms.length < 1) || (arrRoms.length > 3)))
		{
			strResult = 'step ' + (intS + 1) + ': 1 to 3 ROMs';
		}
		else if (objStep.TANGO === true)
		{
			strResult = 'step ' + (intS + 1) + ': Tango needs ZOSCII or UNSIGNAL with 2 or 3 ROMs';
		}
		else if ((strIntegrity !== ZSCHEME_INTEGRITY_NONE) && (strIntegrity !== ZSCHEME_INTEGRITY_ROLLINGHASH) && (strIntegrity !== ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32))
		{
			strResult = 'step ' + (intS + 1) + ': unknown integrity ' + strIntegrity;
		}
		else if ((objStep.RANGE !== undefined) && (!objStep.RANGE || (objStep.RANGE.length !== 2) || !zschemePosition(objStep.RANGE[0]) || !zschemePosition(objStep.RANGE[1]) || (objStep.RANGE[0] > objStep.RANGE[1])))
		{
			strResult = 'step ' + (intS + 1) + ': RANGE is two positions, low then high, each a whole number from 0 to 100';
		}
		else if (objStep.POSITIONS !== undefined)
		{
			// one position per ROM, each a whole number 0..100
			if (!objStep.POSITIONS || (objStep.POSITIONS.length !== arrRoms.length))
			{
				strResult = 'step ' + (intS + 1) + ': POSITIONS needs one position per ROM';
			}
			else
			{
				for (intP = 0; intP < objStep.POSITIONS.length; intP++)
				{
					if (!zschemePosition(objStep.POSITIONS[intP]))
					{
						strResult = 'step ' + (intS + 1) + ': a position is a whole number from 0 to 100';
					}
				}
			}
		}
	}

	return strResult;
}

// The integrity framing of a step, put on before its encoding: [rolling hash 4][crc32 4]? + payload + [tail 4].
// The rolling hash does not count the last byte of each of its four strides - the last four bytes of what it is given
// - so the payload is given four bytes to lose: the tail. The hash (and the CRC32) are taken over payload + tail, so
// every byte of the payload is counted. The tail is a copy of the hash, which lets the decoder check it too.
function zschemeWrapIntegrity(arrPayload_a, strIntegrity_a)
{
	var arrResult = arrPayload_a;
	var arrHash = null;
	var arrCrc = [];

	if ((strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH) || (strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32))
	{
		// the hash never depends on the tail's own bytes, so it is taken with any four in place and then becomes the tail
		arrHash = zhashBytes(zbytesConcat([arrPayload_a, [0, 0, 0, 0]]));
		arrCrc = (strIntegrity_a === ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32) ? zcrc32Bytes(zbytesConcat([arrPayload_a, arrHash])) : [];
		arrResult = zbytesConcat([arrHash, arrCrc, arrPayload_a, arrHash]);
	}

	return arrResult;
}
