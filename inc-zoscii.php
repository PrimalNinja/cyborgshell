<?php
// inc-zoscii.php - the UNINTELLIGENCE codecs CyborgShell needs for ZWT, ported from the CyborgUnicorn.UNINTELLIGENCE
// nuget (ZRollingHash.cs, Scheme.cs, Brics.cs, MicroUnsignal.cs, ZRng.cs, ZOSCII.cs) and kept to what a scheme on a web
// host runs: the rolling hash, CRC32, BRICS (16-bit / byte, multi-block), microBRICS (8-bit / nibble, multi-block),
// the NONE step (the integrity framing alone) and the scheme runner that applies steps inner to outer. ZOSCII,
// UNSIGNAL and the other micro encodings are not here; a scheme naming them is refused by zschemeValidate.
// Bytes are PHP binary strings; ROMs are the raw bytes of any file (a JPEG, say), the first 128 KB of a byte ROM and
// the first 512 nibbles of a micro ROM (microBRICS2: up to 65,536 nibbles of the key file at the message's position),
// as the nuget takes them. The wire formats are the nuget's byte for byte, so
// what this encodes the nuget decodes and the other way round.
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd - UNINTELLIGENCE SOFTWARE LICENSE v1.2

define("ZBRICS2_POSITION_HIGH", 90);		// the encoder's range when the step gives none: 10..90 of the way through the key file
define("ZBRICS2_POSITION_LOW", 10);
define("ZBRICS2_POSITION_MAX", 100);		// what an encoder draws from: 0..100 (a decoder uses whatever position it reads)
define("ZMBRICS2_OFFSET_TRIES", 64);		// microBRICS2: how many offsets the encoder draws for a block before giving the ROM up
define("ZMBRICS2_ROM_BYTES", 32768);		// microBRICS2's positioned ROM: up to 32 KB of the key file = 65,536 nibbles, what a 16-bit block offset reaches
define("ZSCHEME_ENCODING_BRICS", "BRICS");
define("ZSCHEME_ENCODING_BRICS2", "BRICS2");
define("ZSCHEME_ENCODING_MICROBRICS", "MICROBRICS");
define("ZSCHEME_ENCODING_MICROBRICS2", "MICROBRICS2");
define("ZSCHEME_ENCODING_NONE", "NONE");
define("ZSCHEME_INTEGRITY_NONE", "NONE");
define("ZSCHEME_INTEGRITY_ROLLINGHASH", "ROLLINGHASH");
define("ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32", "ROLLINGHASH+CRC32");

$g_strZSchemeError = "";		// why the last zschemeEncode / zschemeDecode gave null
$g_objZRng = null;				// the generator, made on first use (zrngGet)
$g_arrZRngMaterial = array();	// material handed in before the first use (zrngAddMaterial)

// ---------------------------------------------------------------------------------------------------------------------
// ZRollingHash - BRAINLESS rolling hash, 4-pass XOR chain, 32-bit; the reverse form (the nuget's default)
// ---------------------------------------------------------------------------------------------------------------------

// the 4-byte hash of a binary string (reverse BRAINLESS); null for an empty input
function zhashBytes($strInput_a)
{
	$strResult = null;
	$intLength = strlen($strInput_a);
	if ($intLength > 0)
	{
		$arrHash = array(0, 0, 0, 0);
		for ($intPass = 0; $intPass < 4; $intPass++)
		{
			$intLast = $intLength - 1;
			while (($intLast >= 0) && (($intLast % 4) != $intPass))
			{
				$intLast--;
			}
			if ($intLast >= 0)
			{
				$intState = ord($strInput_a[$intLast]);
				$intSeed = $intState;
				for ($intI = $intLast - 4; $intI >= 0; $intI -= 4)
				{
					$intState = $intState ^ ord($strInput_a[$intI]);
				}
				$arrHash[$intPass] = ($intSeed ^ $intState) & 0xFF;
			}
		}
		$strResult = chr($arrHash[0]) . chr($arrHash[1]) . chr($arrHash[2]) . chr($arrHash[3]);
	}
	return $strResult;
}

function zhashVerify($strInput_a, $strHash_a)
{
	$blnResult = false;
	if ((strlen($strHash_a) == 4) && (strlen($strInput_a) > 0))
	{
		$strWanted = zhashBytes($strInput_a);
		$intDiff = 0;
		for ($intI = 0; $intI < 4; $intI++)
		{
			$intDiff = $intDiff | (ord($strWanted[$intI]) ^ ord($strHash_a[$intI]));
		}
		$blnResult = ($intDiff == 0);
	}
	return $blnResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// ZCRC32 - standard CRC-32 (IEEE 802.3), 4 bytes little-endian
// ---------------------------------------------------------------------------------------------------------------------

function zcrc32Bytes($strInput_a)
{
	$intCrc = crc32($strInput_a) & 0xFFFFFFFF;
	return chr($intCrc & 0xFF) . chr(($intCrc >> 8) & 0xFF) . chr(($intCrc >> 16) & 0xFF) . chr(($intCrc >> 24) & 0xFF);
}

function zcrc32Verify($strInput_a, $strCrc_a)
{
	return (strlen($strCrc_a) == 4) && (zcrc32Bytes($strInput_a) === $strCrc_a);
}

// ---------------------------------------------------------------------------------------------------------------------
// ZRng - the nuget's generator: the system's bytes XOR a 64-bit add-rotate-xor pool XOR five readers over material
// (here the ROM files and this script's own files); nothing made uniform - a pick is the byte wrapped to the range
// ---------------------------------------------------------------------------------------------------------------------

function zrngAddMaterial($strBytes_a)
{
	global $g_arrZRngMaterial;
	global $g_objZRng;
	if (strlen($strBytes_a) > 0)
	{
		$g_arrZRngMaterial[] = $strBytes_a;
		$g_objZRng = null;		// built again with it at the next use
	}
}

// the generator: made over the material added so far plus this script's own files (at least 5 KB)
function zrngGet()
{
	global $g_objZRng;
	global $g_arrZRngMaterial;
	if ($g_objZRng === null)
	{
		$strMaterial = implode('', $g_arrZRngMaterial);
		$arrOwn = array(__FILE__, __DIR__ . '/inc-zwt.php', __DIR__ . '/inc-commands.php', __DIR__ . '/inc-utils.php');
		for ($intI = 0; ($intI < count($arrOwn)) && (strlen($strMaterial) < 16 * 1024 * 1024); $intI++)
		{
			if (file_exists($arrOwn[$intI]))
			{
				$strMaterial .= file_get_contents($arrOwn[$intI]);
			}
		}
		$g_objZRng = zrngCreate($strMaterial);
	}
	return $g_objZRng;
}

function zrngCreate($strMaterial_a)
{
	$objRng = array();
	if (strlen($strMaterial_a) < 1024 * 5)
	{
		throw new Exception("ZRng: not enough material (" . strlen($strMaterial_a) . " bytes, need 5120)");
	}
	$objRng['material'] = $strMaterial_a;
	$objRng['chunks'] = (int)(strlen($strMaterial_a) / 1024);
	$objRng['order'] = array();
	$objRng['place'] = array(0, 0, 0, 0, 0);
	$objRng['offset'] = array(0, 0, 0, 0, 0);
	$objRng['stepa'] = array(0, 0, 0, 0, 0);
	$objRng['stepb'] = array(0, 0, 0, 0, 0);
	$objRng['useb'] = array(false, false, false, false, false);
	$objRng['system'] = '';
	$objRng['systemat'] = 0;
	$objRng['frompool'] = false;
	$objRng['p'] = array(3141, 5926, 5358, 9793);
	$arrTime = explode(' ', microtime());
	zrngMix($objRng, ((int)($arrTime[0] * 1000000)) & 0xFFFF);
	zrngMix($objRng, ((int)$arrTime[1]) & 0xFFFF);
	zrngMix($objRng, (((int)$arrTime[1]) >> 16) & 0xFFFF);
	zrngMix($objRng, getmypid() & 0xFFFF);
	zrngReseed($objRng);
	return $objRng;
}

function zrngRol($intV_a, $intN_a)
{
	return (($intV_a << $intN_a) | ($intV_a >> (16 - $intN_a))) & 0xFFFF;
}

function zrngSwap($intV_a)
{
	return (($intV_a << 8) | ($intV_a >> 8)) & 0xFFFF;
}

// one round of the 4 x 16 bit add-rotate-xor mix on the pool
function zrngRound(&$objRng_a)
{
	$arrP = $objRng_a['p'];
	$arrP[0] = ($arrP[0] + $arrP[1]) & 0xFFFF; $arrP[1] = zrngRol($arrP[1], 5) ^ $arrP[0]; $arrP[0] = zrngSwap($arrP[0]);
	$arrP[2] = ($arrP[2] + $arrP[3]) & 0xFFFF; $arrP[3] = zrngRol($arrP[3], 4) ^ $arrP[2];
	$arrP[0] = ($arrP[0] + $arrP[3]) & 0xFFFF; $arrP[3] = zrngRol($arrP[3], 3) ^ $arrP[0];
	$arrP[2] = ($arrP[2] + $arrP[1]) & 0xFFFF; $arrP[1] = zrngRol($arrP[1], 7) ^ $arrP[2]; $arrP[2] = zrngSwap($arrP[2]);
	$objRng_a['p'] = $arrP;
}

// an event goes into the pool
function zrngMix(&$objRng_a, $intV_a)
{
	$objRng_a['p'][0] = $objRng_a['p'][0] ^ ($intV_a & 0xFFFF);
	zrngRound($objRng_a);
	zrngRound($objRng_a);
}

// a 16 bit value from the pool
function zrngPw(&$objRng_a)
{
	zrngRound($objRng_a);
	return ($objRng_a['p'][0] ^ $objRng_a['p'][1] ^ $objRng_a['p'][2] ^ $objRng_a['p'][3]) & 0xFFFF;
}

// the clock into the pool, the chunks in a new order, the five readers placed
function zrngReseed(&$objRng_a)
{
	$arrTime = explode(' ', microtime());
	$objRng_a['p'][0] = $objRng_a['p'][0] ^ (((int)($arrTime[0] * 1000000)) & 0xFFFF);
	zrngRound($objRng_a);
	zrngRound($objRng_a);
	$objRng_a['frompool'] = true;
	$intChunks = $objRng_a['chunks'];
	$arrOrder = array();
	for ($intI = 0; $intI < $intChunks; $intI++)
	{
		$arrOrder[$intI] = $intI;
	}
	for ($intI = $intChunks - 1; $intI >= 1; $intI--)
	{
		$intJ = zrngPick($objRng_a, $intI + 1);
		$intT = $arrOrder[$intI]; $arrOrder[$intI] = $arrOrder[$intJ]; $arrOrder[$intJ] = $intT;
	}
	$objRng_a['order'] = $arrOrder;
	for ($intR = 0; $intR < 5; $intR++)
	{
		$intDir = zrngPick($objRng_a, 2) * 2 - 1;
		$objRng_a['place'][$intR] = zrngPick($objRng_a, $intChunks);
		$objRng_a['offset'][$intR] = zrngPick($objRng_a, 1024);
		$objRng_a['stepa'][$intR] = $intDir * (2 + zrngPick($objRng_a, 99));
		$objRng_a['stepb'][$intR] = $intDir * (2 + zrngPick($objRng_a, 99));
		$objRng_a['useb'][$intR] = false;
	}
	$objRng_a['frompool'] = false;
}

// the byte under reader r, then the reader moves on
function zrngRead(&$objRng_a, $intR_a)
{
	$intChunk = $objRng_a['order'][$objRng_a['place'][$intR_a]];
	$intByte = ord($objRng_a['material'][$intChunk * 1024 + $objRng_a['offset'][$intR_a]]);
	$intStep = $objRng_a['useb'][$intR_a] ? $objRng_a['stepb'][$intR_a] : $objRng_a['stepa'][$intR_a];
	$objRng_a['useb'][$intR_a] = !$objRng_a['useb'][$intR_a];
	$intPos = $objRng_a['offset'][$intR_a] + $intStep;
	if ($intPos >= 1024)
	{
		$intPos -= 1024;
		$objRng_a['place'][$intR_a] = ($objRng_a['place'][$intR_a] + 1) % $objRng_a['chunks'];
	}
	else if ($intPos < 0)
	{
		$intPos += 1024;
		$objRng_a['place'][$intR_a] = ($objRng_a['place'][$intR_a] + $objRng_a['chunks'] - 1) % $objRng_a['chunks'];
	}
	$objRng_a['offset'][$intR_a] = $intPos;
	return $intByte;
}

// 512 bytes from whatever the system gives
function zrngSystemBytes()
{
	$strResult = '';
	if (function_exists('random_bytes'))
	{
		$strResult = random_bytes(512);
	}
	else if (function_exists('openssl_random_pseudo_bytes'))
	{
		$strResult = openssl_random_pseudo_bytes(512);
	}
	if (strlen($strResult) != 512)
	{
		$strResult = '';
		for ($intI = 0; $intI < 512; $intI++)
		{
			$strResult .= chr(mt_rand(0, 255));
		}
	}
	return $strResult;
}

// a random byte: the system's, XOR a byte of the pool, XOR the five readers
function zrngRb(&$objRng_a)
{
	if ($objRng_a['systemat'] >= strlen($objRng_a['system']))
	{
		$objRng_a['system'] = zrngSystemBytes();
		$objRng_a['systemat'] = 0;
	}
	$intV = ord($objRng_a['system'][$objRng_a['systemat']]);
	$objRng_a['systemat']++;
	zrngRound($objRng_a);
	$intV = $intV ^ ($objRng_a['p'][0] ^ $objRng_a['p'][1] ^ $objRng_a['p'][2] ^ $objRng_a['p'][3]);
	for ($intR = 0; $intR < 5; $intR++)
	{
		$intV = $intV ^ zrngRead($objRng_a, $intR);
	}
	return $intV & 0xFF;
}

// 0 to n-1 (0 below 2): the material as it comes, wrapped to the range; no retry, nothing made even
function zrngPick(&$objRng_a, $intN_a)
{
	$intResult = 0;
	if ($intN_a > 1)
	{
		if ($objRng_a['frompool'])
		{
			$intV = zrngPw($objRng_a);
			if ($intN_a > 65536)
			{
				$intV = ($intV << 16) | zrngPw($objRng_a);
			}
		}
		else if ($intN_a <= 256)
		{
			$intV = zrngRb($objRng_a);
		}
		else if ($intN_a <= 65536)
		{
			$intV = (zrngRb($objRng_a) << 8) | zrngRb($objRng_a);
		}
		else
		{
			$intV = (zrngRb($objRng_a) << 24) | (zrngRb($objRng_a) << 16) | (zrngRb($objRng_a) << 8) | zrngRb($objRng_a);
		}
		$intResult = $intV % $intN_a;
	}
	return $intResult;
}

function zrngBytes(&$objRng_a, $intCount_a)
{
	$strResult = '';
	for ($intI = 0; $intI < $intCount_a; $intI++)
	{
		$strResult .= chr(zrngRb($objRng_a));
	}
	return $strResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// byte ROMs (BRICS): the first 128 KB of the bytes; the positions of every value over the whole loaded ROM
// ---------------------------------------------------------------------------------------------------------------------

// the ROM a key file gives at a position (a scheme step's POSITIONS, one per ROM, 0 when absent): the offset into the
// file is (its size / 100, rounded down) * position bytes, position 0..100 - always a whole byte, for nibble ROMs too;
// $intLength_a bytes are read from there, carrying on from byte 0 at the end of the file; a file shorter than
// $intLength_a gives all of itself, from the offset round. Position 0 is the start of the file. The division comes
// first so the sum stays inside 32 bits for any file a 32-bit machine can hold (every port does it this way).
// An encoder draws its positions from 0..100. A decoder uses whatever position it reads: one above 100 runs past the
// end of the file and goes round it like any other (decodes never refuse; inside 32 bits for a file up to 800 MB)
function zromAt($strFile_a, $intPosition_a, $intLength_a)
{
	$intSize = strlen($strFile_a);
	$intLength = ($intSize < $intLength_a) ? $intSize : $intLength_a;
	$intOffset = ($intSize > 0) ? ((((int)($intSize / 100)) * $intPosition_a) % $intSize) : 0;
	$strResult = (string)substr($strFile_a, $intOffset, $intLength);
	if (strlen($strResult) < $intLength)
	{
		$strResult .= substr($strFile_a, 0, $intLength - strlen($strResult));
	}
	return $strResult;
}

function zromLoad($strBytes_a)
{
	$objRom = array();
	$strData = substr($strBytes_a, 0, 131072);
	$objRom['data'] = $strData;
	$objRom['size'] = strlen($strData);
	$arrFull = array();
	for ($intI = 0; $intI < 256; $intI++)
	{
		$arrFull[$intI] = array();
	}
	$intSize = strlen($strData);
	for ($intI = 0; $intI < $intSize; $intI++)
	{
		$arrFull[ord($strData[$intI])][] = $intI;
	}
	$objRom['full'] = $arrFull;
	return $objRom;
}

// ---------------------------------------------------------------------------------------------------------------------
// BRICS (16-bit / byte): [FH1..FH6][prefix][ [BH1..BH4][block data] ... ][suffix], addresses 2 bytes little-endian;
// blocks of 128..512 elements, each re-offset into the ROM's sliding window
// ---------------------------------------------------------------------------------------------------------------------

function zbricsPct2($intRomSize_a)
{
	return (int)(($intRomSize_a * 2) / 100);
}

function zbricsEffectiveSize($intRomSize_a)
{
	return ($intRomSize_a < 66846) ? ($intRomSize_a - zbricsPct2($intRomSize_a)) : 65536;
}

function zbricsSlidingWindow($intRomSize_a)
{
	$intResult = 0;
	if ($intRomSize_a < 66846)
	{
		$intResult = zbricsPct2($intRomSize_a);
	}
	else if ($intRomSize_a < 131072)
	{
		$intResult = 131072 - $intRomSize_a - zbricsPct2($intRomSize_a);
	}
	else
	{
		$intResult = 65536;
	}
	return $intResult;
}

function zbricsFoldOffset($intRaw_a, $intRomSize_a)
{
	$intResult = 0;
	$intMax = zbricsSlidingWindow($intRomSize_a);
	if ($intMax > 0)
	{
		$intResult = $intRaw_a % ($intMax + 1);
	}
	return $intResult;
}

// a global address (a header value): any place in the first 64 KB holding the byte; -1 when there is none
function zbricsGlobalAddress($objRom_a, $intValue_a, &$objRng_a)
{
	$intResult = -1;
	$arrPlaces = $objRom_a['full'][$intValue_a];
	$intLast = zbricsLowerBound($arrPlaces, 65536);
	if ($intLast > 0)
	{
		$intResult = $arrPlaces[zrngPick($objRng_a, $intLast)];
	}
	return $intResult;
}

// a window address: a in [0, effective) with ROM[offset + a] == value; -1 when there is none
function zbricsWindowAddress($objRom_a, $intOffset_a, $intEffective_a, $intValue_a, &$objRng_a)
{
	$intResult = -1;
	$arrPlaces = $objRom_a['full'][$intValue_a];
	if (count($arrPlaces) > 0)
	{
		$intFirst = zbricsLowerBound($arrPlaces, $intOffset_a);
		$intLast = zbricsLowerBound($arrPlaces, $intOffset_a + $intEffective_a);
		if ($intLast > $intFirst)
		{
			$intPick = $intFirst + zrngPick($objRng_a, $intLast - $intFirst);
			$intResult = $arrPlaces[$intPick] - $intOffset_a;
		}
	}
	return $intResult;
}

function zbricsLowerBound($arrSorted_a, $intValue_a)
{
	$intLo = 0;
	$intHi = count($arrSorted_a);
	while ($intLo < $intHi)
	{
		$intMid = (int)(($intLo + $intHi) / 2);
		if ($arrSorted_a[$intMid] < $intValue_a)
		{
			$intLo = $intMid + 1;
		}
		else
		{
			$intHi = $intMid;
		}
	}
	return $intLo;
}

function zbricsAddr($intAddr_a)
{
	return chr($intAddr_a & 0xFF) . chr(($intAddr_a >> 8) & 0xFF);
}

// BRICS over one ROM; null when the ROM lacks a value the input needs
function zbricsEncode($objRom_a, $strInput_a)
{
	$strResult = null;
	$intRomSize = $objRom_a['size'];
	$intEffective = zbricsEffectiveSize($intRomSize);
	zrngGet();
	$objRng = &$GLOBALS['g_objZRng'];
	zrngReseed($objRng);
	$intLength = strlen($strInput_a);

	$arrSize = array();
	$intPos = 0;
	while ($intPos < $intLength)
	{
		$intSize = 128 + zrngPick($objRng, 512 - 128 + 1);
		if ($intPos + $intSize > $intLength)
		{
			$intSize = $intLength - $intPos;
		}
		$arrSize[] = $intSize;
		$intPos += $intSize;
	}
	if (count($arrSize) == 0)
	{
		$arrSize[] = 0;
	}
	$intBlockCount = count($arrSize);
	$arrSize[] = 128 + zrngPick($objRng, 512 - 128 + 1);
	$arrOffset = array();
	for ($intB = 0; $intB <= $intBlockCount; $intB++)
	{
		$arrOffset[$intB] = zbricsFoldOffset(zrngPick($objRng, 65536), $intRomSize);
	}
	$intPrefixLen = zrngPick($objRng, 246) + 10;
	$intSuffixLen = zrngPick($objRng, 246) + 10;

	$arrFH = array();
	$arrFH[0] = zbricsGlobalAddress($objRom_a, $arrOffset[0] & 0xFF, $objRng);
	$arrFH[1] = zbricsGlobalAddress($objRom_a, ($arrOffset[0] >> 8) & 0xFF, $objRng);
	$arrFH[2] = zbricsGlobalAddress($objRom_a, $arrSize[0] & 0xFF, $objRng);
	$arrFH[3] = zbricsGlobalAddress($objRom_a, ($arrSize[0] >> 8) & 0xFF, $objRng);
	$arrFH[4] = zbricsGlobalAddress($objRom_a, $intPrefixLen, $objRng);
	$arrFH[5] = zbricsGlobalAddress($objRom_a, $intSuffixLen, $objRng);
	$blnOk = ($arrFH[0] >= 0) && ($arrFH[1] >= 0) && ($arrFH[2] >= 0) && ($arrFH[3] >= 0) && ($arrFH[4] >= 0) && ($arrFH[5] >= 0);

	if ($blnOk)
	{
		$strOut = '';
		for ($intI = 0; $intI < 6; $intI++)
		{
			$strOut .= zbricsAddr($arrFH[$intI]);
		}
		$strOut .= zrngBytes($objRng, $intPrefixLen);
		$intPos = 0;
		for ($intB = 0; ($intB < $intBlockCount) && $blnOk; $intB++)
		{
			$arrBH = array();
			$arrBH[0] = zbricsGlobalAddress($objRom_a, $arrOffset[$intB + 1] & 0xFF, $objRng);
			$arrBH[1] = zbricsGlobalAddress($objRom_a, ($arrOffset[$intB + 1] >> 8) & 0xFF, $objRng);
			$arrBH[2] = zbricsGlobalAddress($objRom_a, $arrSize[$intB + 1] & 0xFF, $objRng);
			$arrBH[3] = zbricsGlobalAddress($objRom_a, ($arrSize[$intB + 1] >> 8) & 0xFF, $objRng);
			$blnOk = ($arrBH[0] >= 0) && ($arrBH[1] >= 0) && ($arrBH[2] >= 0) && ($arrBH[3] >= 0);
			if ($blnOk)
			{
				for ($intI = 0; $intI < 4; $intI++)
				{
					$strOut .= zbricsAddr($arrBH[$intI]);
				}
				for ($intI = 0; ($intI < $arrSize[$intB]) && $blnOk; $intI++)
				{
					$intAddr = zbricsWindowAddress($objRom_a, $arrOffset[$intB], $intEffective, ord($strInput_a[$intPos + $intI]), $objRng);
					if ($intAddr < 0)
					{
						$blnOk = false;
					}
					else
					{
						$strOut .= zbricsAddr($intAddr);
					}
				}
				$intPos += $arrSize[$intB];
			}
		}
		if ($blnOk)
		{
			$strOut .= zrngBytes($objRng, $intSuffixLen);
			$strResult = $strOut;
		}
	}
	return $strResult;
}

// A decode never refuses. Every address is used as read - one past the end of the ROM goes round it - and a block takes
// the elements its size says, or as many as the input still holds when it says more; the walk ends at the block that
// does not fit. Whether what comes out is right is not the decoder's to say: that is what a hash is for. null only
// when there is no ROM to read.
function zbricsDecode($objRom_a, $strInput_a)
{
	$strResult = null;
	$strData = $objRom_a['data'];
	$intRomSize = $objRom_a['size'];
	$intTotal = strlen($strInput_a);
	if ($intRomSize > 0)
	{
		$strResult = '';
		if ($intTotal >= 12)
		{
			$intEffective = max(1, zbricsEffectiveSize($intRomSize));
			$arrFH = array();
			for ($intI = 0; $intI < 6; $intI++)
			{
				$arrFH[$intI] = (ord($strInput_a[$intI * 2]) | (ord($strInput_a[$intI * 2 + 1]) << 8)) % $intRomSize;
			}
			$intOffset = zbricsFoldOffset(ord($strData[$arrFH[0]]) | (ord($strData[$arrFH[1]]) << 8), $intRomSize);
			$intSize = ord($strData[$arrFH[2]]) | (ord($strData[$arrFH[3]]) << 8);
			$intPrefixLen = ord($strData[$arrFH[4]]);
			$intSuffixLen = ord($strData[$arrFH[5]]);
			$intRemaining = $intTotal - 12 - $intPrefixLen - $intSuffixLen;
			$intPos = 12 + $intPrefixLen;
			$blnMore = ($intRemaining >= 8);
			while ($blnMore)
			{
				$arrBH = array();
				for ($intI = 0; $intI < 4; $intI++)
				{
					$arrBH[$intI] = (ord($strInput_a[$intPos]) | (ord($strInput_a[$intPos + 1]) << 8)) % $intRomSize;
					$intPos += 2;
				}
				// the elements this block takes: what its size says, or what is left before the suffix
				$intCount = min($intSize, ($intRemaining - 8) >> 1);
				for ($intI = 0; $intI < $intCount; $intI++)
				{
					$intAddr = ord($strInput_a[$intPos]) | (ord($strInput_a[$intPos + 1]) << 8);
					$intPos += 2;
					$strResult .= $strData[($intOffset + ($intAddr % $intEffective)) % $intRomSize];
				}
				$intRemaining -= (4 + $intCount) * 2;
				$blnMore = ($intCount == $intSize) && ($intRemaining >= 8);
				$intOffset = zbricsFoldOffset(ord($strData[$arrBH[0]]) | (ord($strData[$arrBH[1]]) << 8), $intRomSize);
				$intSize = ord($strData[$arrBH[2]]) | (ord($strData[$arrBH[3]]) << 8);
			}
		}
	}
	return $strResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// micro ROMs and microBRICS (8-bit / nibble): the first 512 nibbles of the bytes (high then low); each byte two 1-byte
// addresses, low nibble then high; [FH1..FH6][prefix][ [BH1..BH4][block data] ... ][suffix]; blocks of 64..255
// ---------------------------------------------------------------------------------------------------------------------

function zmicroRomLoad($strBytes_a, $intMaxNibbles_a)
{
	$objRom = array();
	$intMax = min(max(1, $intMaxNibbles_a), 512);
	$intLen = min(strlen($strBytes_a) * 2, $intMax);
	$arrNibbles = array();
	$arrPositions = array();
	for ($intI = 0; $intI < 16; $intI++)
	{
		$arrPositions[$intI] = array();
	}
	for ($intI = 0; $intI < $intLen; $intI++)
	{
		$intByte = ord($strBytes_a[(int)($intI / 2)]);
		$arrNibbles[$intI] = (($intI % 2) == 0) ? (($intByte >> 4) & 0x0F) : ($intByte & 0x0F);
		$arrPositions[$arrNibbles[$intI]][] = $intI;
	}
	$objRom['nibbles'] = $arrNibbles;
	$objRom['length'] = $intLen;
	$objRom['positions'] = $arrPositions;
	return $objRom;
}

function zmicroPct2($intX_a)
{
	return (int)(($intX_a * 2) / 100);
}

function zmicroEffectiveSize($intX_a)
{
	$intResult = ($intX_a < 261) ? ($intX_a - zmicroPct2($intX_a)) : 256;
	if ($intResult < 1)
	{
		$intResult = $intX_a;
	}
	return $intResult;
}

function zmicroSlidingWindow($intX_a)
{
	$intResult = 0;
	if ($intX_a < 261)
	{
		$intResult = zmicroPct2($intX_a);
	}
	else if ($intX_a < 512)
	{
		$intResult = 512 - $intX_a - zmicroPct2($intX_a);
	}
	else
	{
		$intResult = 256;
	}
	if ($intResult < 0)
	{
		$intResult = 0;
	}
	return $intResult;
}

function zmicroFoldOffset($intRaw_a, $intX_a)
{
	$intResult = 0;
	$intMax = zmicroSlidingWindow($intX_a);
	if ($intMax > 0)
	{
		$intResult = $intRaw_a % ($intMax + 1);
	}
	return $intResult;
}

// a header address: any position in 0..255 holding the nibble; -1 when none
function zmicroGlobalAddress($objRom_a, $intNibble_a, &$objRng_a)
{
	$intResult = -1;
	$arrPos = $objRom_a['positions'][$intNibble_a & 0x0F];
	$arrUsable = array();
	for ($intI = 0; $intI < count($arrPos); $intI++)
	{
		if ($arrPos[$intI] < 256)
		{
			$arrUsable[] = $arrPos[$intI];
		}
	}
	if (count($arrUsable) > 0)
	{
		$intResult = $arrUsable[zrngPick($objRng_a, count($arrUsable))];
	}
	return $intResult;
}

// a window address: a in [0, effective) with ROM[offset + a] == nibble; -1 when none
function zmicroWindowAddress($objRom_a, $intOffset_a, $intEffective_a, $intNibble_a, &$objRng_a)
{
	$intResult = -1;
	$arrPos = $objRom_a['positions'][$intNibble_a & 0x0F];
	$arrUsable = array();
	for ($intI = 0; $intI < count($arrPos); $intI++)
	{
		$intRel = $arrPos[$intI] - $intOffset_a;
		if (($intRel >= 0) && ($intRel < $intEffective_a) && ($intRel < 256))
		{
			$arrUsable[] = $intRel;
		}
	}
	if (count($arrUsable) > 0)
	{
		$intResult = $arrUsable[zrngPick($objRng_a, count($arrUsable))];
	}
	return $intResult;
}

// the nibble a header address points at; an address past the end of the ROM goes round it
function zmicroDeref($objRom_a, $intAddr_a)
{
	return $objRom_a['nibbles'][$intAddr_a % $objRom_a['length']];
}

// the nibble a data address points at in the block's window; a place past the end of the ROM goes round it
function zmicroDerefWindow($objRom_a, $intOffset_a, $intEffective_a, $intAddr_a)
{
	return $objRom_a['nibbles'][($intOffset_a + ($intAddr_a % $intEffective_a)) % $objRom_a['length']];
}

function zmbricsEncode($objRom_a, $strInput_a)
{
	$strResult = null;
	$intX = $objRom_a['length'];
	$intEff = zmicroEffectiveSize($intX);
	zrngGet();
	$objRng = &$GLOBALS['g_objZRng'];
	zrngReseed($objRng);
	$intLength = strlen($strInput_a);

	$arrSize = array();
	$intPos = 0;
	while ($intPos < $intLength)
	{
		$intSize = 64 + zrngPick($objRng, 255 - 64 + 1);
		if ($intPos + $intSize > $intLength)
		{
			$intSize = $intLength - $intPos;
		}
		$arrSize[] = $intSize;
		$intPos += $intSize;
	}
	if (count($arrSize) == 0)
	{
		$arrSize[] = 0;
	}
	$intBlockCount = count($arrSize);
	$arrSize[] = 64 + zrngPick($objRng, 255 - 64 + 1);
	$arrRawOffset = array();
	$arrOffset = array();
	for ($intB = 0; $intB <= $intBlockCount; $intB++)
	{
		$arrRawOffset[$intB] = zrngPick($objRng, 256);
		$arrOffset[$intB] = zmicroFoldOffset($arrRawOffset[$intB], $intX);
	}
	$intPrefixLen = 10 + zrngPick($objRng, 6);
	$intSuffixLen = 10 + zrngPick($objRng, 6);

	$arrFH = array();
	$arrFH[0] = zmicroGlobalAddress($objRom_a, $arrRawOffset[0] & 0x0F, $objRng);
	$arrFH[1] = zmicroGlobalAddress($objRom_a, ($arrRawOffset[0] >> 4) & 0x0F, $objRng);
	$arrFH[2] = zmicroGlobalAddress($objRom_a, $arrSize[0] & 0x0F, $objRng);
	$arrFH[3] = zmicroGlobalAddress($objRom_a, ($arrSize[0] >> 4) & 0x0F, $objRng);
	$arrFH[4] = zmicroGlobalAddress($objRom_a, $intPrefixLen, $objRng);
	$arrFH[5] = zmicroGlobalAddress($objRom_a, $intSuffixLen, $objRng);
	$blnOk = ($arrFH[0] >= 0) && ($arrFH[1] >= 0) && ($arrFH[2] >= 0) && ($arrFH[3] >= 0) && ($arrFH[4] >= 0) && ($arrFH[5] >= 0);

	if ($blnOk)
	{
		$strOut = '';
		for ($intI = 0; $intI < 6; $intI++)
		{
			$strOut .= chr($arrFH[$intI]);
		}
		$strOut .= zrngBytes($objRng, $intPrefixLen);
		$intPos = 0;
		for ($intB = 0; ($intB < $intBlockCount) && $blnOk; $intB++)
		{
			$arrBH = array();
			$arrBH[0] = zmicroGlobalAddress($objRom_a, $arrRawOffset[$intB + 1] & 0x0F, $objRng);
			$arrBH[1] = zmicroGlobalAddress($objRom_a, ($arrRawOffset[$intB + 1] >> 4) & 0x0F, $objRng);
			$arrBH[2] = zmicroGlobalAddress($objRom_a, $arrSize[$intB + 1] & 0x0F, $objRng);
			$arrBH[3] = zmicroGlobalAddress($objRom_a, ($arrSize[$intB + 1] >> 4) & 0x0F, $objRng);
			$blnOk = ($arrBH[0] >= 0) && ($arrBH[1] >= 0) && ($arrBH[2] >= 0) && ($arrBH[3] >= 0);
			if ($blnOk)
			{
				for ($intI = 0; $intI < 4; $intI++)
				{
					$strOut .= chr($arrBH[$intI]);
				}
				for ($intI = 0; ($intI < $arrSize[$intB]) && $blnOk; $intI++)
				{
					$intByte = ord($strInput_a[$intPos + $intI]);
					$intLo = zmicroWindowAddress($objRom_a, $arrOffset[$intB], $intEff, $intByte & 0x0F, $objRng);
					$intHi = zmicroWindowAddress($objRom_a, $arrOffset[$intB], $intEff, ($intByte >> 4) & 0x0F, $objRng);
					if (($intLo < 0) || ($intHi < 0))
					{
						$blnOk = false;
					}
					else
					{
						$strOut .= chr($intLo) . chr($intHi);
					}
				}
				$intPos += $arrSize[$intB];
			}
		}
		if ($blnOk)
		{
			$strOut .= zrngBytes($objRng, $intSuffixLen);
			$strResult = $strOut;
		}
	}
	return $strResult;
}

// a decode never refuses (see zbricsDecode); null only when there is no ROM to read
function zmbricsDecode($objRom_a, $strInput_a)
{
	$strResult = null;
	$intTotal = strlen($strInput_a);
	$intX = $objRom_a['length'];
	if ($intX > 0)
	{
		$strResult = '';
		if ($intTotal >= 6)
		{
			$intEff = zmicroEffectiveSize($intX);
			$arrV = array();
			for ($intI = 0; $intI < 6; $intI++)
			{
				$arrV[$intI] = zmicroDeref($objRom_a, ord($strInput_a[$intI]));
			}
			$intOffset = zmicroFoldOffset(($arrV[1] << 4) | $arrV[0], $intX);
			$intSize = ($arrV[3] << 4) | $arrV[2];
			$intRemaining = $intTotal - 6 - $arrV[4] - $arrV[5];
			$intPos = 6 + $arrV[4];
			$blnMore = ($intRemaining >= 4);
			while ($blnMore)
			{
				$arrB = array();
				for ($intI = 0; $intI < 4; $intI++)
				{
					$arrB[$intI] = zmicroDeref($objRom_a, ord($strInput_a[$intPos + $intI]));
				}
				$intPos += 4;
				// the bytes this block takes: what its size says, or what is left before the suffix
				$intCount = min($intSize, ($intRemaining - 4) >> 1);
				for ($intI = 0; $intI < $intCount; $intI++)
				{
					$intL = zmicroDerefWindow($objRom_a, $intOffset, $intEff, ord($strInput_a[$intPos]));
					$intH = zmicroDerefWindow($objRom_a, $intOffset, $intEff, ord($strInput_a[$intPos + 1]));
					$strResult .= chr(($intH << 4) | $intL);
					$intPos += 2;
				}
				$intRemaining -= 4 + $intCount * 2;
				$blnMore = ($intCount == $intSize) && ($intRemaining >= 4);
				$intOffset = zmicroFoldOffset(($arrB[1] << 4) | $arrB[0], $intX);
				$intSize = ($arrB[3] << 4) | $arrB[2];
			}
		}
	}
	return $strResult;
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
// A key is array('file' => the key file's bytes, 'base' => the base ROM's bytes).
// ---------------------------------------------------------------------------------------------------------------------

// an address in 0..$intLimit_a-1 of the base ROM whose byte is $intValue_a, from a random start forward; -1 when none
function zbrics2Address($strBase_a, $intLimit_a, $intValue_a, &$objRng_a)
{
	$intResult = -1;
	$intStart = zrngPick($objRng_a, $intLimit_a);
	for ($intI = 0; ($intResult < 0) && ($intI < $intLimit_a); $intI++)
	{
		if (ord($strBase_a[($intStart + $intI) % $intLimit_a]) == $intValue_a)
		{
			$intResult = ($intStart + $intI) % $intLimit_a;
		}
	}
	return $intResult;
}

// a decode never refuses: the position is used as PH gives it, whatever it is (zromAt), and an address past the base ROM
// goes round it; null only when there is no key file or base ROM to read
function zbrics2Decode($arrKey_a, $strInput_a)
{
	$strResult = null;
	$intLimit = min(strlen($arrKey_a['base']), 65536);
	if (($intLimit > 0) && (strlen($arrKey_a['file']) > 0))
	{
		$strResult = '';
		if (strlen($strInput_a) >= 2)
		{
			$intAddress = (ord($strInput_a[0]) | (ord($strInput_a[1]) << 8)) % $intLimit;
			// decoding only reads the ROM: its bytes are enough, no index of where each value sits
			$strRom = zromAt($arrKey_a['file'], ord($arrKey_a['base'][$intAddress]), 131072);
			$strResult = zbricsDecode(array('data' => $strRom, 'size' => strlen($strRom)), (string)substr($strInput_a, 2));
		}
	}
	return $strResult;
}

function zbrics2Encode($arrKey_a, $strInput_a, $intLow_a, $intHigh_a)
{
	$strResult = null;
	zrngGet();
	$objRng = &$GLOBALS['g_objZRng'];
	zrngReseed($objRng);
	$intLimit = min(strlen($arrKey_a['base']), 65536);
	$intPosition = $intLow_a + zrngPick($objRng, $intHigh_a - $intLow_a + 1);
	$intAddress = zbrics2Address($arrKey_a['base'], $intLimit, $intPosition, $objRng);
	if ($intAddress >= 0)
	{
		$strBody = zbricsEncode(zromLoad(zromAt($arrKey_a['file'], $intPosition, 131072)), $strInput_a);
		if ($strBody !== null)
		{
			$strResult = chr($intAddress & 0xFF) . chr(($intAddress >> 8) & 0xFF) . $strBody;
		}
	}
	return $strResult;
}

// an address in 0..$intLimit_a-1 of the base ROM's nibbles (high nibble of each byte first) whose nibble is
// $intValue_a, from a random start forward; -1 when none
function zmbrics2Address($strBase_a, $intLimit_a, $intValue_a, &$objRng_a)
{
	$intResult = -1;
	$intStart = zrngPick($objRng_a, $intLimit_a);
	for ($intI = 0; ($intResult < 0) && ($intI < $intLimit_a); $intI++)
	{
		$intAt = ($intStart + $intI) % $intLimit_a;
		if (zmbrics2Nibble($strBase_a, $intAt) == $intValue_a)
		{
			$intResult = $intAt;
		}
	}
	return $intResult;
}

// a raw 16-bit offset for a block: drawn again (ZMBRICS2_OFFSET_TRIES times at most) until the 256 nibbles it lands on
// hold every nibble value the block's bytes need - a dull stretch of a real file is stepped over this way
function zmbrics2BlockOffset($objRom_a, $intEffective_a, $strInput_a, $intPos_a, $intSize_a, &$objRng_a)
{
	$intResult = 0;
	$intNeeded = 0;
	$intTry = 0;
	$intI = 0;
	$intByte = 0;
	$blnFound = false;

	for ($intI = 0; $intI < $intSize_a; $intI++)
	{
		$intByte = ord($strInput_a[$intPos_a + $intI]);
		$intNeeded = $intNeeded | (1 << ($intByte & 0x0F)) | (1 << (($intByte >> 4) & 0x0F));
	}
	for ($intTry = 0; !$blnFound && ($intTry < ZMBRICS2_OFFSET_TRIES); $intTry++)
	{
		$intResult = zrngPick($objRng_a, 65536);
		$blnFound = zmbrics2WindowHolds($objRom_a, zmbrics2FoldOffset($intResult, $objRom_a['length']), $intEffective_a, $intNeeded);
	}
	return $intResult;
}

// microBRICS2's body against the positioned ROM. A decode never refuses (see zbricsDecode): every address is used as
// read, one past the end of the ROM going round it; a block takes the bytes its size says or as many as the input still
// holds; the walk ends at the block that does not fit. null only when there is no ROM to read.
function zmbrics2BodyDecode($strRom_a, $strInput_a)
{
	$strResult = null;
	$intTotal = strlen($strInput_a);
	$intX = min(strlen($strRom_a) * 2, 65536);
	$intEff = zmicroEffectiveSize($intX);
	$intLimit = min($intX, 256);
	$arrV = array();
	$blnMore = false;
	$intI = 0;
	$intOffset = 0;
	$intSize = 0;
	$intRemaining = 0;
	$intPos = 0;
	$intCount = 0;
	$intAtL = 0;
	$intAtH = 0;

	if ($intX > 0)
	{
		$strResult = '';
		if ($intTotal >= 8)
		{
			for ($intI = 0; $intI < 8; $intI++)
			{
				$arrV[$intI] = zmbrics2Nibble($strRom_a, ord($strInput_a[$intI]) % $intLimit);
			}
			$intOffset = zmbrics2FoldOffset($arrV[0] | ($arrV[1] << 4) | ($arrV[2] << 8) | ($arrV[3] << 12), $intX);
			$intSize = $arrV[4] | ($arrV[5] << 4);
			$intRemaining = $intTotal - 8 - $arrV[6] - $arrV[7];
			$intPos = 8 + $arrV[6];
			$blnMore = ($intRemaining >= 6);
		}
		while ($blnMore)
		{
			for ($intI = 0; $intI < 6; $intI++)
			{
				$arrV[$intI] = zmbrics2Nibble($strRom_a, ord($strInput_a[$intPos + $intI]) % $intLimit);
			}
			$intPos += 6;
			// the bytes this block takes: what its size says, or what is left before the suffix
			$intCount = min($intSize, ($intRemaining - 6) >> 1);
			for ($intI = 0; $intI < $intCount; $intI++)
			{
				$intAtL = ($intOffset + (ord($strInput_a[$intPos]) % $intEff)) % $intX;
				$intAtH = ($intOffset + (ord($strInput_a[$intPos + 1]) % $intEff)) % $intX;
				$strResult .= chr((zmbrics2Nibble($strRom_a, $intAtH) << 4) | zmbrics2Nibble($strRom_a, $intAtL));
				$intPos += 2;
			}
			$intRemaining -= 6 + $intCount * 2;
			$blnMore = ($intCount == $intSize) && ($intRemaining >= 6);
			$intOffset = zmbrics2FoldOffset($arrV[0] | ($arrV[1] << 4) | ($arrV[2] << 8) | ($arrV[3] << 12), $intX);
			$intSize = $arrV[4] | ($arrV[5] << 4);
		}
	}
	return $strResult;
}

// microBRICS2's body against the positioned ROM; null when the ROM lacks a value the input or a header needs
function zmbrics2BodyEncode($strRom_a, $strInput_a)
{
	$strResult = null;
	$objRom = zmbrics2RomLoad($strRom_a);
	$intX = $objRom['length'];
	$intEff = zmicroEffectiveSize($intX);
	zrngGet();
	$objRng = &$GLOBALS['g_objZRng'];
	zrngReseed($objRng);
	$intLength = strlen($strInput_a);
	$arrSize = array();
	$arrRaw = array();
	$arrHeader = array();
	$intPos = 0;
	$intSize = 0;
	$intBlockCount = 0;
	$intB = 0;
	$intI = 0;
	$intByte = 0;
	$intLo = 0;
	$intHi = 0;
	$intPrefixLen = 0;
	$intSuffixLen = 0;
	$strOut = '';
	$blnOk = ($intX > 0);

	while ($intPos < $intLength)
	{
		$intSize = 64 + zrngPick($objRng, 255 - 64 + 1);
		if ($intPos + $intSize > $intLength)
		{
			$intSize = $intLength - $intPos;
		}
		$arrSize[] = $intSize;
		$intPos += $intSize;
	}
	if (count($arrSize) == 0)
	{
		$arrSize[] = 0;
	}
	$intBlockCount = count($arrSize);
	$arrSize[] = 64 + zrngPick($objRng, 255 - 64 + 1);
	$intPos = 0;
	for ($intB = 0; $blnOk && ($intB < $intBlockCount); $intB++)
	{
		$arrRaw[$intB] = zmbrics2BlockOffset($objRom, $intEff, $strInput_a, $intPos, $arrSize[$intB], $objRng);
		$intPos += $arrSize[$intB];
	}
	$arrRaw[$intBlockCount] = zrngPick($objRng, 65536);
	$intPrefixLen = 10 + zrngPick($objRng, 6);
	$intSuffixLen = 10 + zrngPick($objRng, 6);

	if ($blnOk)
	{
		$arrHeader = zmbrics2Header($objRom, $arrRaw[0], $arrSize[0], $objRng);
		$arrHeader[] = zmbrics2GlobalAddress($objRom, $intPrefixLen, $objRng);
		$arrHeader[] = zmbrics2GlobalAddress($objRom, $intSuffixLen, $objRng);
		for ($intI = 0; $intI < 8; $intI++)
		{
			$blnOk = $blnOk && ($arrHeader[$intI] >= 0);
		}
	}
	if ($blnOk)
	{
		for ($intI = 0; $intI < 8; $intI++)
		{
			$strOut .= chr($arrHeader[$intI]);
		}
		$strOut .= zrngBytes($objRng, $intPrefixLen);
		$intPos = 0;
		for ($intB = 0; ($intB < $intBlockCount) && $blnOk; $intB++)
		{
			$arrHeader = zmbrics2Header($objRom, $arrRaw[$intB + 1], $arrSize[$intB + 1], $objRng);
			for ($intI = 0; $intI < 6; $intI++)
			{
				$blnOk = $blnOk && ($arrHeader[$intI] >= 0);
			}
			if ($blnOk)
			{
				for ($intI = 0; $intI < 6; $intI++)
				{
					$strOut .= chr($arrHeader[$intI]);
				}
				for ($intI = 0; ($intI < $arrSize[$intB]) && $blnOk; $intI++)
				{
					$intByte = ord($strInput_a[$intPos + $intI]);
					$intLo = zmbrics2WindowAddress($objRom, zmbrics2FoldOffset($arrRaw[$intB], $intX), $intEff, $intByte & 0x0F, $objRng);
					$intHi = zmbrics2WindowAddress($objRom, zmbrics2FoldOffset($arrRaw[$intB], $intX), $intEff, ($intByte >> 4) & 0x0F, $objRng);
					if (($intLo < 0) || ($intHi < 0))
					{
						$blnOk = false;
					}
					else
					{
						$strOut .= chr($intLo) . chr($intHi);
					}
				}
				$intPos += $arrSize[$intB];
			}
		}
	}
	if ($blnOk)
	{
		$strOut .= zrngBytes($objRng, $intSuffixLen);
		$strResult = $strOut;
	}
	return $strResult;
}

// as zbrics2Decode: the position is used as PH gives it; null only when there is no key file or base ROM to read
function zmbrics2Decode($arrKey_a, $strInput_a)
{
	$strResult = null;
	$intLimit = min(strlen($arrKey_a['base']) * 2, 256);
	if (($intLimit > 0) && (strlen($arrKey_a['file']) > 0))
	{
		$strResult = '';
		if (strlen($strInput_a) >= 2)
		{
			$intPosition = zmbrics2Nibble($arrKey_a['base'], ord($strInput_a[0]) % $intLimit) | (zmbrics2Nibble($arrKey_a['base'], ord($strInput_a[1]) % $intLimit) << 4);
			$strResult = zmbrics2BodyDecode(zromAt($arrKey_a['file'], $intPosition, ZMBRICS2_ROM_BYTES), (string)substr($strInput_a, 2));
		}
	}
	return $strResult;
}

function zmbrics2Encode($arrKey_a, $strInput_a, $intLow_a, $intHigh_a)
{
	$strResult = null;
	zrngGet();
	$objRng = &$GLOBALS['g_objZRng'];
	zrngReseed($objRng);
	$intLimit = min(strlen($arrKey_a['base']) * 2, 256);
	$intPosition = $intLow_a + zrngPick($objRng, $intHigh_a - $intLow_a + 1);
	$intLowAddress = zmbrics2Address($arrKey_a['base'], $intLimit, $intPosition & 0x0F, $objRng);
	$intHighAddress = zmbrics2Address($arrKey_a['base'], $intLimit, ($intPosition >> 4) & 0x0F, $objRng);
	if (($intLowAddress >= 0) && ($intHighAddress >= 0))
	{
		$strBody = zmbrics2BodyEncode(zromAt($arrKey_a['file'], $intPosition, ZMBRICS2_ROM_BYTES), $strInput_a);
		if ($strBody !== null)
		{
			$strResult = chr($intLowAddress) . chr($intHighAddress) . $strBody;
		}
	}
	return $strResult;
}

// a raw 16-bit offset folded onto the sliding window of a ROM of $intX_a nibbles
function zmbrics2FoldOffset($intRaw_a, $intX_a)
{
	$intResult = 0;
	$intMax = zmbrics2SlidingWindow($intX_a);
	if ($intMax > 0)
	{
		$intResult = $intRaw_a % ($intMax + 1);
	}
	return $intResult;
}

// a header address: any place in the ROM's first 256 nibbles holding the nibble; -1 when there is none
function zmbrics2GlobalAddress($objRom_a, $intNibble_a, &$objRng_a)
{
	$intResult = -1;
	$arrPlaces = $objRom_a['positions'][$intNibble_a & 0x0F];
	$intLast = zbricsLowerBound($arrPlaces, 256);
	if ($intLast > 0)
	{
		$intResult = $arrPlaces[zrngPick($objRng_a, $intLast)];
	}
	return $intResult;
}

// the six addresses that carry a block's raw offset (four nibbles, lowest first) and its size (two nibbles, low first)
function zmbrics2Header($objRom_a, $intRawOffset_a, $intSize_a, &$objRng_a)
{
	$arrResult = array();
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, $intRawOffset_a & 0x0F, $objRng_a);
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, ($intRawOffset_a >> 4) & 0x0F, $objRng_a);
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, ($intRawOffset_a >> 8) & 0x0F, $objRng_a);
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, ($intRawOffset_a >> 12) & 0x0F, $objRng_a);
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, $intSize_a & 0x0F, $objRng_a);
	$arrResult[] = zmbrics2GlobalAddress($objRom_a, ($intSize_a >> 4) & 0x0F, $objRng_a);
	return $arrResult;
}

// nibble $intIndex_a of the bytes: the high nibble of each byte first, as a micro ROM is loaded
function zmbrics2Nibble($strBytes_a, $intIndex_a)
{
	$intByte = ord($strBytes_a[$intIndex_a >> 1]);
	return (($intIndex_a % 2) == 0) ? (($intByte >> 4) & 0x0F) : ($intByte & 0x0F);
}

// microBRICS2's positioned ROM for encoding: its length in nibbles (65,536 at most) and, for each nibble value, the
// places holding it in rising order
function zmbrics2RomLoad($strBytes_a)
{
	$objRom = array();
	$intLength = min(strlen($strBytes_a) * 2, 65536);
	$arrPositions = array();
	$intByte = 0;
	$intI = 0;

	for ($intI = 0; $intI < 16; $intI++)
	{
		$arrPositions[$intI] = array();
	}
	for ($intI = 0; $intI < $intLength; $intI += 2)
	{
		$intByte = ord($strBytes_a[$intI >> 1]);
		$arrPositions[($intByte >> 4) & 0x0F][] = $intI;
		$arrPositions[$intByte & 0x0F][] = $intI + 1;
	}
	$objRom['length'] = $intLength;
	$objRom['positions'] = $arrPositions;
	return $objRom;
}

// the highest offset a block may take in a ROM of $intX_a nibbles: microBRICS's own rule below 512 nibbles, and from
// 512 up the ROM's length less the 256 nibbles a block addresses
function zmbrics2SlidingWindow($intX_a)
{
	return ($intX_a < 512) ? zmicroSlidingWindow($intX_a) : ($intX_a - 256);
}

// a window address: a in [0, effective) with ROM[offset + a] == nibble; -1 when there is none
function zmbrics2WindowAddress($objRom_a, $intOffset_a, $intEffective_a, $intNibble_a, &$objRng_a)
{
	$intResult = -1;
	$arrPlaces = $objRom_a['positions'][$intNibble_a & 0x0F];
	$intFirst = zbricsLowerBound($arrPlaces, $intOffset_a);
	$intLast = zbricsLowerBound($arrPlaces, $intOffset_a + $intEffective_a);
	if ($intLast > $intFirst)
	{
		$intResult = $arrPlaces[$intFirst + zrngPick($objRng_a, $intLast - $intFirst)] - $intOffset_a;
	}
	return $intResult;
}

// true when the window at the offset holds every nibble value in the mask (bit n set = value n wanted)
function zmbrics2WindowHolds($objRom_a, $intOffset_a, $intEffective_a, $intNeeded_a)
{
	$blnResult = true;
	$intV = 0;

	for ($intV = 0; $blnResult && ($intV < 16); $intV++)
	{
		if (($intNeeded_a & (1 << $intV)) != 0)
		{
			$blnResult = (zbricsLowerBound($objRom_a['positions'][$intV], $intOffset_a + $intEffective_a) > zbricsLowerBound($objRom_a['positions'][$intV], $intOffset_a));
		}
	}
	return $blnResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// schemes: { SCHEMEDETAILS__GUID, SCHEMEDETAILS__NAME, STEPS: [{ ENCODING, ROMS: [ids], TANGO, INTEGRITY }] } as Saturn
// publishes them; steps run first to last on encode (inner to outer) and last to first on decode; a step's integrity
// framing ([rolling hash 4][crc32 4]? + payload + [tail 4]) goes on before its encoding and is checked after its decoding. ROM
// ids resolve through $fnRoms_a(id) -> bytes or null.
// ---------------------------------------------------------------------------------------------------------------------

// null when the scheme runs here, else the first problem
function zschemeValidate($objScheme_a)
{
	$strResult = null;
	$arrSteps = (is_array($objScheme_a) && isset($objScheme_a['STEPS']) && is_array($objScheme_a['STEPS'])) ? $objScheme_a['STEPS'] : array();
	if (count($arrSteps) == 0)
	{
		$strResult = "a scheme needs at least one step";
	}
	for ($intS = 0; ($strResult === null) && ($intS < count($arrSteps)); $intS++)
	{
		$objStep = $arrSteps[$intS];
		$strEncoding = isset($objStep['ENCODING']) ? $objStep['ENCODING'] : '';
		$strIntegrity = isset($objStep['INTEGRITY']) ? $objStep['INTEGRITY'] : ZSCHEME_INTEGRITY_NONE;
		$arrRoms = (isset($objStep['ROMS']) && is_array($objStep['ROMS'])) ? $objStep['ROMS'] : array();
		$blnTango = isset($objStep['TANGO']) && ($objStep['TANGO'] === true);
		if (!in_array($strEncoding, array(ZSCHEME_ENCODING_NONE, ZSCHEME_ENCODING_MICROBRICS, ZSCHEME_ENCODING_BRICS, ZSCHEME_ENCODING_MICROBRICS2, ZSCHEME_ENCODING_BRICS2)))
		{
			$strResult = "step " . ($intS + 1) . ": encoding " . $strEncoding . " is not available on this host (NONE, MICROBRICS, BRICS, MICROBRICS2 and BRICS2 are)";
		}
		else if (($strEncoding == ZSCHEME_ENCODING_NONE) && ($strIntegrity == ZSCHEME_INTEGRITY_NONE))
		{
			$strResult = "step " . ($intS + 1) . ": a step with no encoding needs an integrity check";
		}
		else if (($strEncoding == ZSCHEME_ENCODING_NONE) && (count($arrRoms) > 0))
		{
			$strResult = "step " . ($intS + 1) . ": a step with no encoding takes no ROMs";
		}
		else if (($strEncoding != ZSCHEME_ENCODING_NONE) && ((count($arrRoms) < 1) || (count($arrRoms) > 3)))
		{
			$strResult = "step " . ($intS + 1) . ": 1 to 3 ROMs";
		}
		else if ($blnTango)
		{
			$strResult = "step " . ($intS + 1) . ": Tango needs ZOSCII or UNSIGNAL with 2 or 3 ROMs";
		}
		else if (!in_array($strIntegrity, array(ZSCHEME_INTEGRITY_NONE, ZSCHEME_INTEGRITY_ROLLINGHASH, ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32)))
		{
			$strResult = "step " . ($intS + 1) . ": unknown integrity " . $strIntegrity;
		}
		else if (isset($objStep['RANGE']) && (!is_array($objStep['RANGE']) || (count($objStep['RANGE']) != 2) || !isset($objStep['RANGE'][0]) || !isset($objStep['RANGE'][1]) || !zschemePosition($objStep['RANGE'][0]) || !zschemePosition($objStep['RANGE'][1]) || ($objStep['RANGE'][0] > $objStep['RANGE'][1])))
		{
			$strResult = "step " . ($intS + 1) . ": RANGE is two positions, low then high, each a whole number from 0 to 100";
		}
		else if (isset($objStep['POSITIONS']))
		{
			// one position per ROM, each a whole number 0..100
			if (!is_array($objStep['POSITIONS']) || (count($objStep['POSITIONS']) != count($arrRoms)))
			{
				$strResult = "step " . ($intS + 1) . ": POSITIONS needs one position per ROM";
			}
			else
			{
				foreach ($objStep['POSITIONS'] as $varPosition)
				{
					if (!zschemePosition($varPosition))
					{
						$strResult = "step " . ($intS + 1) . ": a position is a whole number from 0 to 100";
					}
				}
			}
		}
	}
	return $strResult;
}

// The integrity framing of a step, put on before its encoding: [rolling hash 4][crc32 4]? + payload + [tail 4].
// The rolling hash does not count the last byte of each of its four strides - the last four bytes of what it is given
// - so the payload is given four bytes to lose: the tail. The hash (and the CRC32) are taken over payload + tail, so
// every byte of the payload is counted. The tail is a copy of the hash, which lets the decoder check it too.
function zschemeWrapIntegrity($strPayload_a, $strIntegrity_a)
{
	$strResult = $strPayload_a;
	$strHash = '';
	$strCrc = '';

	if (($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH) || ($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32))
	{
		// the hash never depends on the tail's own bytes, so it is taken with any four in place and then becomes the tail
		$strHash = zhashBytes($strPayload_a . "\0\0\0\0");
		$strCrc = ($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32) ? zcrc32Bytes($strPayload_a . $strHash) : '';
		$strResult = $strHash . $strCrc . $strPayload_a . $strHash;
	}
	return $strResult;
}

// the framing checked and taken off after a step's decoding: the payload, or null (and $g_strZSchemeError)
function zschemeUnwrapIntegrity($strBlock_a, $strIntegrity_a, $intStep_a)
{
	global $g_strZSchemeError;
	$strResult = $strBlock_a;
	$intHead = 0;
	$strHash = '';
	$strBody = '';
	$blnOk = false;

	if (($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH) || ($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32))
	{
		$intHead = ($strIntegrity_a == ZSCHEME_INTEGRITY_ROLLINGHASH_CRC32) ? 8 : 4;
		$strResult = null;
		if (strlen($strBlock_a) >= $intHead + 4)
		{
			$strHash = substr($strBlock_a, 0, 4);
			$strBody = (string)substr($strBlock_a, $intHead);
			$blnOk = zhashVerify($strBody, $strHash);
			if ($blnOk && ($intHead == 8))
			{
				$blnOk = zcrc32Verify($strBody, substr($strBlock_a, 4, 4));
			}
			if (!$blnOk)
			{
				$g_strZSchemeError = "step " . $intStep_a . ": integrity check failed";
			}
			else if (substr($strBody, -4) !== $strHash)
			{
				// the hash agrees but the four closing bytes are not the hash: changed on the way, or made before the tail existed
				$g_strZSchemeError = "step " . $intStep_a . ": integrity check failed (the four closing bytes are not the hash)";
			}
			else
			{
				$strResult = (string)substr($strBody, 0, strlen($strBody) - 4);
			}
		}
		else
		{
			$g_strZSchemeError = "step " . $intStep_a . ": too short for the integrity header and tail";
		}
	}
	return $strResult;
}

// true for a position: a whole number 0..100
function zschemePosition($varValue_a)
{
	return (is_int($varValue_a) && ($varValue_a >= 0) && ($varValue_a <= ZBRICS2_POSITION_MAX));
}

// one ROM's decoding in a step, by the step's encoding
function zschemeStepDecode($objStep_a, $objRom_a, $strInput_a)
{
	$strResult = null;
	if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_MICROBRICS)
	{
		$strResult = zmbricsDecode($objRom_a, $strInput_a);
	}
	else if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_MICROBRICS2)
	{
		$strResult = zmbrics2Decode($objRom_a, $strInput_a);
	}
	else if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_BRICS2)
	{
		$strResult = zbrics2Decode($objRom_a, $strInput_a);
	}
	else
	{
		$strResult = zbricsDecode($objRom_a, $strInput_a);
	}
	return $strResult;
}

// one ROM's encoding in a step, by the step's encoding; the version 2 encodings draw their position from the step's RANGE
function zschemeStepEncode($objStep_a, $objRom_a, $strInput_a)
{
	$strResult = null;
	$intLow = isset($objStep_a['RANGE']) ? $objStep_a['RANGE'][0] : ZBRICS2_POSITION_LOW;
	$intHigh = isset($objStep_a['RANGE']) ? $objStep_a['RANGE'][1] : ZBRICS2_POSITION_HIGH;
	if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_MICROBRICS)
	{
		$strResult = zmbricsEncode($objRom_a, $strInput_a);
	}
	else if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_MICROBRICS2)
	{
		$strResult = zmbrics2Encode($objRom_a, $strInput_a, $intLow, $intHigh);
	}
	else if ($objStep_a['ENCODING'] == ZSCHEME_ENCODING_BRICS2)
	{
		$strResult = zbrics2Encode($objRom_a, $strInput_a, $intLow, $intHigh);
	}
	else
	{
		$strResult = zbricsEncode($objRom_a, $strInput_a);
	}
	return $strResult;
}

// the step's ROMs loaded through the resolver: byte ROMs for BRICS, nibble ROMs for microBRICS; null when one is missing
function zschemeLoadRoms($objStep_a, $fnRoms_a, $intStep_a)
{
	global $g_strZSchemeError;
	$arrResult = array();
	$arrIds = (isset($objStep_a['ROMS']) && is_array($objStep_a['ROMS'])) ? $objStep_a['ROMS'] : array();
	$blnMicro = in_array($objStep_a['ENCODING'], array(ZSCHEME_ENCODING_MICROBRICS, ZSCHEME_ENCODING_MICROBRICS2));
	$blnKeys = in_array($objStep_a['ENCODING'], array(ZSCHEME_ENCODING_BRICS2, ZSCHEME_ENCODING_MICROBRICS2));
	for ($intR = 0; ($arrResult !== null) && ($intR < count($arrIds)); $intR++)
	{
		$strBytes = call_user_func($fnRoms_a, $arrIds[$intR]);
		if (($strBytes === null) || (strlen($strBytes) == 0))
		{
			$g_strZSchemeError = "step " . $intStep_a . ": ROM " . $arrIds[$intR] . " not available";
			$arrResult = null;
		}
		else
		{
			// position 0 is the start of the file, which is where the loaders read from anyway
			$intPosition = (isset($objStep_a['POSITIONS']) && is_array($objStep_a['POSITIONS']) && isset($objStep_a['POSITIONS'][$intR])) ? (int)$objStep_a['POSITIONS'][$intR] : 0;
			if ($blnKeys)
			{
				// the version 2 encodings take their ROM from the key file per message: the file, and the base ROM its position header is read in
				$arrResult[] = array('file' => $strBytes, 'base' => ($intPosition > 0) ? zromAt($strBytes, $intPosition, $blnMicro ? 256 : 131072) : $strBytes);
			}
			else
			{
				if ($intPosition > 0)
				{
					$strBytes = zromAt($strBytes, $intPosition, $blnMicro ? 256 : 131072);
				}
				$arrResult[] = $blnMicro ? zmicroRomLoad($strBytes, 512) : zromLoad($strBytes);
			}
		}
	}
	return $arrResult;
}

// the scheme applied, inner to outer; null (and $g_strZSchemeError) when it cannot be
function zschemeEncode($strInput_a, $objScheme_a, $fnRoms_a)
{
	global $g_strZSchemeError;
	$g_strZSchemeError = "";
	$strResult = null;
	$strProblem = zschemeValidate($objScheme_a);
	if ($strProblem !== null)
	{
		$g_strZSchemeError = $strProblem;
	}
	else
	{
		$strResult = $strInput_a;
		$arrSteps = $objScheme_a['STEPS'];
		for ($intS = 0; ($strResult !== null) && ($intS < count($arrSteps)); $intS++)
		{
			$objStep = $arrSteps[$intS];
			$strIntegrity = isset($objStep['INTEGRITY']) ? $objStep['INTEGRITY'] : ZSCHEME_INTEGRITY_NONE;
			$strBlock = zschemeWrapIntegrity($strResult, $strIntegrity);
			$strResult = null;
			if ($objStep['ENCODING'] == ZSCHEME_ENCODING_NONE)
			{
				$strResult = $strBlock;
			}
			else
			{
				$arrRoms = zschemeLoadRoms($objStep, $fnRoms_a, $intS + 1);
				if ($arrRoms !== null)
				{
					$strResult = $strBlock;
					for ($intR = 0; ($strResult !== null) && ($intR < count($arrRoms)); $intR++)
					{
						$strResult = zschemeStepEncode($objStep, $arrRoms[$intR], $strResult);
					}
				}
			}
			if (($strResult === null) && (strlen($g_strZSchemeError) == 0))
			{
				$g_strZSchemeError = "step " . ($intS + 1) . ": encode failed (ROM lacks a required value?)";
			}
		}
	}
	return $strResult;
}

// the scheme undone, outer to inner; null (and $g_strZSchemeError) when the bytes are not under it
function zschemeDecode($strInput_a, $objScheme_a, $fnRoms_a)
{
	global $g_strZSchemeError;
	$g_strZSchemeError = "";
	$strResult = null;
	$strProblem = zschemeValidate($objScheme_a);
	if ($strProblem !== null)
	{
		$g_strZSchemeError = $strProblem;
	}
	else
	{
		$strResult = $strInput_a;
		$arrSteps = $objScheme_a['STEPS'];
		for ($intS = count($arrSteps) - 1; ($strResult !== null) && ($intS >= 0); $intS--)
		{
			$objStep = $arrSteps[$intS];
			$strIntegrity = isset($objStep['INTEGRITY']) ? $objStep['INTEGRITY'] : ZSCHEME_INTEGRITY_NONE;
			$strBlock = null;
			if ($objStep['ENCODING'] == ZSCHEME_ENCODING_NONE)
			{
				$strBlock = $strResult;
			}
			else
			{
				$arrRoms = zschemeLoadRoms($objStep, $fnRoms_a, $intS + 1);
				if ($arrRoms !== null)
				{
					$strBlock = $strResult;
					for ($intR = count($arrRoms) - 1; ($strBlock !== null) && ($intR >= 0); $intR--)
					{
						$strBlock = zschemeStepDecode($objStep, $arrRoms[$intR], $strBlock);
					}
				}
			}
			if ($strBlock === null)
			{
				$strResult = null;
				if (strlen($g_strZSchemeError) == 0)
				{
					$g_strZSchemeError = "step " . ($intS + 1) . ": decode failed";
				}
			}
			else
			{
				$strResult = zschemeUnwrapIntegrity($strBlock, $strIntegrity, $intS + 1);
			}
		}
	}
	return $strResult;
}

// the outermost step's first ROM as a byte ROM (what a ZWT's length header is concealed with); null when the scheme's
// last step has no byte ROM
function zschemeOuterRom($objScheme_a, $fnRoms_a)
{
	$objResult = null;
	$arrSteps = (is_array($objScheme_a) && isset($objScheme_a['STEPS']) && is_array($objScheme_a['STEPS'])) ? $objScheme_a['STEPS'] : array();
	if (count($arrSteps) > 0)
	{
		$objStep = $arrSteps[count($arrSteps) - 1];
		if (($objStep['ENCODING'] == ZSCHEME_ENCODING_BRICS) && isset($objStep['ROMS']) && is_array($objStep['ROMS']) && (count($objStep['ROMS']) > 0))
		{
			$strBytes = call_user_func($fnRoms_a, $objStep['ROMS'][0]);
			if (($strBytes !== null) && (strlen($strBytes) > 0))
			{
				if (isset($objStep['POSITIONS']) && is_array($objStep['POSITIONS']) && isset($objStep['POSITIONS'][0]) && ((int)$objStep['POSITIONS'][0] > 0))
				{
					$strBytes = zromAt($strBytes, (int)$objStep['POSITIONS'][0], 131072);
				}
				$objResult = zromLoad($strBytes);
			}
		}
	}
	return $objResult;
}

?>
