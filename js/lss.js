// lss.js - the local security scheme of the key login (inc-keylogin.php; the gate in cyborgShell.js): what a browser
// keeps of a member - the login name and the signature they log in with - kept under two pictures of the member's own.
// The scheme is rolling hash + microBRICS (picture 1) + BRICS (picture 2), the codecs of js/zoscii.js. Without the two
// pictures, byte for byte as they were, what the browser holds is an address list.
// The pictures never leave the browser. The signature is made here, from the scheme itself: random bytes encoded
// under the two pictures, and a piece of that encoding cut out. It is the only thing the server is ever sent.
// The scheme is the version 2 encodings (microBRICS2 under picture 1, BRICS2 under picture 2 - js/zoscii.js): each
// thing encoded takes its ROM from a position in the picture drawn for it, 10 to 90 of the way through the file - 256
// bytes of picture 1, 128 KB of picture 2 - so a picture's header, which pictures from one camera share, is never the key.
// ES5; needs js/zoscii.js loaded first. (c) 2026 Cyborg Unicorn Pty Ltd.

var LSS_STORAGEKEY = 'cyborgshell.lss';		// localStorage: a JSON array of base64 records, one per login kept on this browser
var LSS_PICTURE_MINBYTES = 8192;			// a picture smaller than this is refused
var LSS_SIGNATURE_TRIES = 400;				// signatures drawn until one holds every byte value (the key store encodes it against itself)

// what was encoded under the two pictures, or null when these are not the pictures (or not that order)
function lssDecode(arrBytes_a, objRoms_a)
{
	return zschemeDecode(arrBytes_a, lssScheme(), function(strId_a) { return (strId_a === 'picture1') ? objRoms_a.micro : objRoms_a.rom; });
}

// bytes encoded under the two pictures, or null when a picture lacks a value the encoding needs
function lssEncode(arrBytes_a, objRoms_a)
{
	return zschemeEncode(arrBytes_a, lssScheme(), function(strId_a) { return (strId_a === 'picture1') ? objRoms_a.micro : objRoms_a.rom; });
}

// the two pictures opened: { roms, record, error }. roms are the pictures' ROMs in the order that opens a record kept
// on this browser (either order is tried), else in the order given; record is { username, signature } or null; error
// says why the pictures cannot be used ('' when they can)
function lssOpen(arrPicture1_a, arrPicture2_a)
{
	var objResult = { roms: null, record: null, error: '' };
	var objRoms = lssRoms(arrPicture1_a, arrPicture2_a);
	var objSwapped = lssRoms(arrPicture2_a, arrPicture1_a);
	var arrProbe = null;
	var arrBack = null;

	if ((arrPicture1_a.length < LSS_PICTURE_MINBYTES) || (arrPicture2_a.length < LSS_PICTURE_MINBYTES))
	{
		objResult.error = 'A picture is too small to be a key (under ' + Math.floor(LSS_PICTURE_MINBYTES / 1024) + ' KB). Choose another.';
	}
	else if (zbytesEqual(arrPicture1_a, arrPicture2_a))
	{
		objResult.error = 'Two different pictures, please.';
	}
	else
	{
		objResult.record = lssRecordFind(objRoms);
		objResult.roms = objRoms;
		if (objResult.record === null)
		{
			objResult.record = lssRecordFind(objSwapped);
			if (objResult.record !== null) { objResult.roms = objSwapped; }
		}
		if (objResult.record === null)
		{
			// new to this browser: the pictures must be able to carry an encoding at all
			arrProbe = zrngBytes(64);
			arrBack = lssEncode(arrProbe, objRoms);
			arrBack = (arrBack !== null) ? lssDecode(arrBack, objRoms) : null;
			if ((arrBack === null) || !zbytesEqual(arrBack, arrProbe))
			{
				objResult.roms = null;
				objResult.error = 'These pictures cannot be used as keys (too plain). Choose others.';
			}
		}
	}

	return objResult;
}

// the record kept on this browser that these pictures open: { username, signature (bytes) }, or null
function lssRecordFind(objRoms_a)
{
	var objResult = null;
	var arrRecords = lssRecordsRead();
	var arrPlain = null;
	var objRecord = null;
	var intI = 0;

	for (intI = 0; (objResult === null) && (intI < arrRecords.length); intI++)
	{
		arrPlain = null;
		try { arrPlain = lssDecode(zbytesFromBase64(arrRecords[intI]), objRoms_a); } catch (objError) { arrPlain = null; }
		if (arrPlain !== null)
		{
			try { objRecord = JSON.parse(zbytesToString(arrPlain)); } catch (objError2) { objRecord = null; }
			if ((objRecord !== null) && (typeof objRecord.username === 'string') && (typeof objRecord.signature === 'string'))
			{
				objResult = { username: objRecord.username, signature: zbytesFromBase64(objRecord.signature) };
			}
		}
	}

	return objResult;
}

// a login kept on this browser under the pictures (a record for the same login name under the same pictures is
// replaced); false when the pictures cannot carry it or the browser keeps nothing
function lssRecordSave(strUsername_a, arrSignature_a, objRoms_a)
{
	var blnResult = false;
	var arrRecords = lssRecordsRead();
	var arrKept = [];
	var arrPlain = null;
	var objRecord = null;
	var arrSealed = lssEncode(zbytesFromString(JSON.stringify({ username: strUsername_a, signature: zbytesToBase64(arrSignature_a) })), objRoms_a);
	var intI = 0;

	if (arrSealed !== null)
	{
		for (intI = 0; intI < arrRecords.length; intI++)
		{
			arrPlain = null;
			objRecord = null;
			try { arrPlain = lssDecode(zbytesFromBase64(arrRecords[intI]), objRoms_a); } catch (objError) { arrPlain = null; }
			if (arrPlain !== null)
			{
				try { objRecord = JSON.parse(zbytesToString(arrPlain)); } catch (objError2) { objRecord = null; }
			}
			if ((objRecord === null) || (objRecord.username !== strUsername_a)) { arrKept.push(arrRecords[intI]); }
		}
		arrKept.push(zbytesToBase64(arrSealed));
		try
		{
			window.localStorage.setItem(LSS_STORAGEKEY, JSON.stringify(arrKept));
			blnResult = true;
		}
		catch (objError3) { blnResult = false; }
	}

	return blnResult;
}

// the records this browser keeps (base64 each); [] when there are none or the browser keeps nothing
function lssRecordsRead()
{
	var arrResult = [];
	var strStored = null;
	var arrRead = null;
	var intI = 0;

	try { strStored = window.localStorage.getItem(LSS_STORAGEKEY); } catch (objError) { strStored = null; }
	try { arrRead = (strStored !== null) ? JSON.parse(strStored) : null; } catch (objError2) { arrRead = null; }
	if (arrRead && (arrRead.length !== undefined))
	{
		for (intI = 0; intI < arrRead.length; intI++)
		{
			if (typeof arrRead[intI] === 'string') { arrResult.push(arrRead[intI]); }
		}
	}

	return arrResult;
}

// the two pictures as the scheme's key files, whole: each encoding takes its ROM from a position in the file
function lssRoms(arrPicture1_a, arrPicture2_a)
{
	return { micro: arrPicture1_a, rom: arrPicture2_a };
}

function lssScheme()
{
	return { STEPS: [
		{ ENCODING: ZSCHEME_ENCODING_MICROBRICS2, ROMS: ['picture1'], INTEGRITY: ZSCHEME_INTEGRITY_ROLLINGHASH },
		{ ENCODING: ZSCHEME_ENCODING_BRICS2, ROMS: ['picture2'], INTEGRITY: ZSCHEME_INTEGRITY_NONE }
	] };
}

// a new signature of so many bytes, made from the scheme itself: random bytes encoded under the two pictures and a
// piece cut from the middle of that encoding; drawn again until it holds every byte value (so it can be encoded
// against itself, which is how the key store keeps it). null when the pictures never give one
function lssSignatureCreate(objRoms_a, intBytes_a)
{
	var arrResult = null;
	var arrEncoded = null;
	var arrPiece = null;
	var arrSeen = [];
	var intStart = 0;
	var intDistinct = 0;
	var intTry = 0;
	var intI = 0;

	for (intTry = 0; (arrResult === null) && (intTry < LSS_SIGNATURE_TRIES); intTry++)
	{
		arrEncoded = lssEncode(zrngBytes(intBytes_a), objRoms_a);
		if ((arrEncoded !== null) && (arrEncoded.length >= intBytes_a))
		{
			intStart = Math.floor((arrEncoded.length - intBytes_a) / 2);
			arrPiece = zbytesSlice(arrEncoded, intStart, intStart + intBytes_a);
			arrSeen = [];
			intDistinct = 0;
			for (intI = 0; intI < arrPiece.length; intI++)
			{
				if (arrSeen[arrPiece[intI]] !== true)
				{
					arrSeen[arrPiece[intI]] = true;
					intDistinct++;
				}
			}
			if (intDistinct === 256) { arrResult = arrPiece; }
		}
	}

	return arrResult;
}
