// test-keylogin.js - the key login end to end: the page's own scripts (js/zoscii.js, js/lss.js) run in node against a
// copy of the site under php -S with system/keylogin.json on. Checks: the local security scheme (two pictures open
// the login a browser keeps, in either order, and nothing else does; what the browser holds shows neither the name
// nor the signature); a signature made from the scheme; keyregister, keylogin and keyverify; what the key store
// keeps (never the signature); what is refused (a changed signature, a taken name, a signature already someone's,
// the wrong size, register by password); passwordlogin on and off; the feature off.
// usage: node tests/test-keylogin.js <root dir>     (starts its own php -S on CS_KEYLOGIN_PORT or 8775)

var fs = require('fs');
var path = require('path');
var os = require('os');
var http = require('http');
var vm = require('vm');
var crypto = require('crypto');
var childProcess = require('child_process');

var g_strRoot = process.argv[2] || path.join(__dirname, '..');
var g_intPort = parseInt(process.env.CS_KEYLOGIN_PORT || '8775', 10);
var g_strSite = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-keylogin-'));
var g_objServer = null;
var g_intFailed = 0;
var g_intPassed = 0;
var g_strCookie = '';
var g_objStorage = {};

function check(blnOk_a, strWhat_a, strDetail_a)
{
	if (blnOk_a) { g_intPassed++; console.log('  ok   ' + strWhat_a); }
	else { g_intFailed++; console.log('  FAIL ' + strWhat_a + (strDetail_a ? ' - ' + strDetail_a : '')); }
}

// a switch of the copy's inc-env.php set: define("NAME", "VALUE")
function envSet(strSite_a, strName_a, strValue_a)
{
	var strFile = path.join(strSite_a, 'inc-env.php');
	var strText = fs.readFileSync(strFile, 'utf8');
	var objPattern = new RegExp('define\\("' + strName_a + '", "[^"]*"\\)');

	if (!objPattern.test(strText)) { throw new Error('inc-env.php has no ' + strName_a); }
	fs.writeFileSync(strFile, strText.replace(objPattern, 'define("' + strName_a + '", "' + strValue_a + '")'));
}

// the key login's switch (KEYLOGIN in inc-env.php) and its details (system/keylogin.json); null = off
function config(objConfig_a)
{
	var strFile = path.join(g_strSite, 'system', 'keylogin.json');

	envSet(g_strSite, 'KEYLOGIN', (objConfig_a === null) ? 'FALSE' : 'TRUE');
	if (objConfig_a !== null) { fs.writeFileSync(strFile, JSON.stringify({ signaturebytes: objConfig_a.signaturebytes, passwordlogin: objConfig_a.passwordlogin })); }
}

function copySite()
{
	childProcess.execSync('cp -r "' + g_strRoot + '/." "' + g_strSite + '" && rm -rf "' + g_strSite + '/tests"');
	// the feature alone: no sealed connection, no lockdown in the copy
	if (fs.existsSync(path.join(g_strSite, 'system', 'lockdown.json'))) { fs.unlinkSync(path.join(g_strSite, 'system', 'lockdown.json')); }
	envSet(g_strSite, 'JSCONNECT', 'FALSE');
	envSet(g_strSite, 'BUNDLED', 'FALSE');
	config({ enabled: true, signaturebytes: 2048, passwordlogin: true });
}

function loadPage()
{
	global.window = {
		atob: function(strText_a) { return Buffer.from(strText_a, 'base64').toString('binary'); },
		btoa: function(strText_a) { return Buffer.from(strText_a, 'binary').toString('base64'); },
		crypto: { getRandomValues: function(arrBuffer_a) { crypto.randomFillSync(arrBuffer_a); return arrBuffer_a; } },
		localStorage: { getItem: function(strKey_a) { return g_objStorage.hasOwnProperty(strKey_a) ? g_objStorage[strKey_a] : null; }, setItem: function(strKey_a, strValue_a) { g_objStorage[strKey_a] = String(strValue_a); } }
	};
	['zoscii.js', 'lss.js'].forEach(function(strFile_a)
	{
		vm.runInThisContext(fs.readFileSync(path.join(g_strRoot, 'js', strFile_a), 'utf8'), { filename: strFile_a });
	});

	return global;
}

// one command as the page posts it; the reply flattened as the page flattens it
function send(strCommand_a, objParameters_a, cb_a)
{
	var arrParameters = [];
	var strName = '';
	var objRequest = null;
	var strBody = '';

	for (strName in objParameters_a) { if (objParameters_a.hasOwnProperty(strName)) { arrParameters.push({ name: strName, value: objParameters_a[strName] }); } }
	strBody = JSON.stringify({ metadata: [], command: strCommand_a, parameters: arrParameters });
	objRequest = http.request({ host: '127.0.0.1', port: g_intPort, path: '/index.php', method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cookie': g_strCookie } }, function(objResponse_a)
	{
		var arrChunks = [];
		if (objResponse_a.headers['set-cookie']) { g_strCookie = objResponse_a.headers['set-cookie'][0].split(';')[0]; }
		objResponse_a.on('data', function(objChunk_a) { arrChunks.push(objChunk_a); });
		objResponse_a.on('end', function()
		{
			var objReply = JSON.parse(Buffer.concat(arrChunks).toString('utf8'));
			var objFlat = { result: objReply.result, message: objReply.message, content: (objReply.results && objReply.results.length) ? objReply.results[0] : '', actions: [] };
			var intI = 0;
			for (intI = 0; intI < (objReply.metadata || []).length; intI++) { objFlat[objReply.metadata[intI].name] = objReply.metadata[intI].value; }
			cb_a(objFlat);
		});
	});
	objRequest.end(strBody);
}

function get(strPath_a, cb_a)
{
	http.get({ host: '127.0.0.1', port: g_intPort, path: strPath_a }, function(objResponse_a)
	{
		var arrChunks = [];
		objResponse_a.on('data', function(objChunk_a) { arrChunks.push(objChunk_a); });
		objResponse_a.on('end', function() { cb_a(Buffer.concat(arrChunks).toString('utf8')); });
	});
}

// the version 2 encodings (BRICS2, microBRICS2): the position header, the range, the page and the server agreeing
function v2Checks(objPage_a, arrPicture1_a, arrPicture2_a)
{
	var objBoth = { STEPS: [{ ENCODING: 'MICROBRICS2', ROMS: ['a'], INTEGRITY: 'ROLLINGHASH' }, { ENCODING: 'BRICS2', ROMS: ['b'], INTEGRITY: 'NONE' }] };
	var objBrics = { STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], INTEGRITY: 'ROLLINGHASH' }] };
	var objMicro = { STEPS: [{ ENCODING: 'MICROBRICS2', ROMS: ['a'], INTEGRITY: 'ROLLINGHASH' }] };
	var fnRoms = function(strId_a) { return (strId_a === 'a') ? arrPicture1_a : arrPicture2_a; };
	var arrText = objPage_a.zbytesFromString('the position travels in the message');
	var arrEncoded = null;
	var arrOld = null;
	var arrSeen = [];
	var intSeen = 0;
	var intOut = 0;
	var intPosition = 0;
	var intI = 0;
	var arrParts = null;
	var strPhp = '';

	console.log('BRICS2 and microBRICS2');
	for (intI = 0; intI < 60; intI++)
	{
		arrEncoded = objPage_a.zschemeEncode(arrText, objBrics, fnRoms);
		intPosition = arrPicture2_a[arrEncoded[0] | (arrEncoded[1] << 8)];
		if ((intPosition < 10) || (intPosition > 90)) { intOut++; }
		if (arrSeen[intPosition] !== true) { arrSeen[intPosition] = true; intSeen++; }
	}
	check((intOut === 0) && (intSeen > 20), 'BRICS2: the first 2 bytes are an address in the key file\'s first 64 KB whose byte is the position; 60 encodings drew 10..90 and many different ones', intOut + ' out of range, ' + intSeen + ' different');
	arrOld = objPage_a.zromAt(arrPicture2_a, intPosition, 131072);
	check(objPage_a.zbytesToString(objPage_a.zbricsDecode(objPage_a.zromLoad(arrOld), arrEncoded.subarray(2)) || []).indexOf('the position travels in the message') >= 0, 'what follows the 2 bytes is an ordinary BRICS encoding against the key file at that position', '');
	check(objPage_a.zbytesToString(objPage_a.zschemeDecode(arrEncoded, objBrics, fnRoms)) === 'the position travels in the message', 'BRICS2 decodes with the key file alone: nothing to agree beforehand', '');
	arrEncoded = objPage_a.zschemeEncode(arrText, objMicro, fnRoms);
	intPosition = objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[0]) | (objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[1]) << 4);
	check((intPosition >= 10) && (intPosition <= 90) && (objPage_a.zbytesToString(objPage_a.zschemeDecode(arrEncoded, objMicro, fnRoms)) === 'the position travels in the message'), 'microBRICS2: the first 2 bytes are two nibble addresses, low then high, giving the position; it decodes', String(intPosition));
	// microBRICS2, spec version 4 (6 Dec 2026): a 16-bit block offset, the positioned ROM up to 65,536 nibbles
	check(objPage_a.zbytesToString(objPage_a.zmbrics2BodyDecode(objPage_a.zromAt(arrPicture1_a, intPosition, 32768), arrEncoded.subarray(2)) || []).indexOf('the position travels in the message') >= 0, 'and what follows is microBRICS2\'s body against up to 32 KB of the key file at that position', '');
	arrOld = objPage_a.zmbricsDecode(objPage_a.zmicroRomLoad(objPage_a.zromAt(arrPicture1_a, intPosition, 256), 512), arrEncoded.subarray(2));
	check((arrOld !== null) && (Buffer.from(arrOld).toString('latin1').indexOf('the position travels in the message') < 0), 'it is no longer an ordinary microBRICS encoding against the 256 bytes there (the block offset is 16-bit now): that decode gives bytes, as every decode does, and they are not the message', '');
	arrOld = objPage_a.zschemeEncode(objPage_a.zbytesFromString(''), { STEPS: [{ ENCODING: 'MICROBRICS2', ROMS: ['a'], INTEGRITY: 'NONE' }] }, fnRoms);
	check((arrOld !== null) && (arrOld.length >= 2 + 8 + 10 + 6 + 10) && (arrOld.length <= 2 + 8 + 15 + 6 + 15), 'nothing encoded is the position header (2), the file header (8 addresses), a prefix, one block header (6 addresses) and a suffix', String(arrOld === null ? -1 : arrOld.length));
	check((objPage_a.zmbrics2SlidingWindow(512) === 256) && (objPage_a.zmbrics2SlidingWindow(65536) === 65280) && (objPage_a.zmbrics2SlidingWindow(300) === objPage_a.zmicroSlidingWindow(300)) && (objPage_a.zmbrics2FoldOffset(65535, 512) === 65535 % 257) && (objPage_a.zmbrics2FoldOffset(65535, 65536) === 65535 % 65281), 'the sliding window: microBRICS\'s own below 512 nibbles, the ROM\'s length less 256 from there up; a raw offset is folded onto it', '');
	v2LongMessage(objPage_a, arrPicture1_a, objMicro, fnRoms);
	v2HashFrame(objPage_a);
	arrEncoded = objPage_a.zschemeEncode(arrText, objBoth, fnRoms);
	check((arrEncoded !== null) && (objPage_a.zbytesToString(objPage_a.zschemeDecode(arrEncoded, objBoth, fnRoms)) === 'the position travels in the message') && (objPage_a.zschemeDecode(arrEncoded, objBoth, function(strId_a) { return (strId_a === 'a') ? arrPicture2_a : arrPicture1_a; }) === null), 'the two together round trip, and the pictures the other way round open nothing', '');
	arrEncoded = objPage_a.zschemeEncode(arrText, { STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], RANGE: [0, 0], INTEGRITY: 'ROLLINGHASH' }] }, fnRoms);
	check((arrPicture2_a[arrEncoded[0] | (arrEncoded[1] << 8)] === 0) && (objPage_a.zbytesToString(objPage_a.zschemeDecode(arrEncoded, objBrics, fnRoms)) === 'the position travels in the message'), 'the range is the encoder\'s (RANGE on the step): 0..0 encodes at the start of the file, and any decoder reads it', '');
	arrEncoded = objPage_a.zschemeEncode(arrText, { STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], RANGE: [100, 100], INTEGRITY: 'ROLLINGHASH' }] }, fnRoms);
	check((arrEncoded !== null) && (objPage_a.zbytesToString(objPage_a.zschemeDecode(arrEncoded, objBrics, fnRoms)) === 'the position travels in the message'), 'position 100 is in the format (it wraps into the start) and decodes', '');
	check((objPage_a.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], RANGE: [90, 10], INTEGRITY: 'NONE' }] }) !== null) && (objPage_a.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], RANGE: [0, 101], INTEGRITY: 'NONE' }] }) !== null), 'a RANGE that is backwards or past 100 is refused', '');
	arrEncoded = objPage_a.zschemeEncode(arrText, objBrics, fnRoms);
	arrOld = new Uint8Array(arrEncoded);
	intI = 0;
	while (arrPicture2_a[intI] <= 100) { intI++; }
	arrOld[0] = intI & 0xFF;
	arrOld[1] = (intI >> 8) & 0xFF;
	check(objPage_a.zschemeDecode(arrOld, objBrics, fnRoms) === null, 'a position header changed to read past 100 does not open under a hash step - refused by the hash, not by the decoder', '');
	v2NeverRefuses(objPage_a, arrPicture1_a, arrPicture2_a, fnRoms);
	check(objPage_a.zschemeDecode(objPage_a.zschemeEncode(arrText, { STEPS: [{ ENCODING: 'BRICS', ROMS: ['b'], INTEGRITY: 'ROLLINGHASH' }] }, fnRoms), { STEPS: [{ ENCODING: 'BRICS', ROMS: ['b'], INTEGRITY: 'ROLLINGHASH' }] }, fnRoms) !== null, 'BRICS and microBRICS as they were still encode and decode', '');
	// the server: its encodings open on the page and the page's on the server
	arrEncoded = objPage_a.zschemeEncode(arrText, objBoth, fnRoms);
	strPhp = childProcess.execFileSync('php', ['-r', 'require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; $in = file_get_contents("php://stdin"); $n1 = ' + arrPicture1_a.length + '; $n2 = ' + arrPicture2_a.length + '; $GLOBALS["a"] = substr($in, 0, $n1); $GLOBALS["b"] = substr($in, $n1, $n2); $e = substr($in, $n1 + $n2); function rk($id) { return $GLOBALS[$id]; } $s = array("STEPS" => array(array("ENCODING" => "MICROBRICS2", "ROMS" => array("a"), "INTEGRITY" => "ROLLINGHASH"), array("ENCODING" => "BRICS2", "ROMS" => array("b"), "INTEGRITY" => "NONE"))); echo zschemeDecode($e, $s, "rk") . "|" . base64_encode(zschemeEncode("from the server, version 2", $s, "rk"));'], { input: Buffer.concat([Buffer.from(arrPicture1_a), Buffer.from(arrPicture2_a), Buffer.from(arrEncoded)]), maxBuffer: 64 * 1024 * 1024 }).toString();
	arrParts = strPhp.split('|');
	check(arrParts[0] === 'the position travels in the message', 'the server decodes what the page encoded under both', arrParts[0].slice(0, 40));
	check(objPage_a.zbytesToString(objPage_a.zschemeDecode(objPage_a.zbytesFromBase64(arrParts[1] || ''), objBoth, fnRoms) || []) === 'from the server, version 2', 'and the page decodes what the server encoded', '');
}

// the integrity framing (6 Dec 2026): [hash 4] + payload + [4 closing bytes, the hash again]. The rolling hash does not
// count the last four bytes of what it is given, so the payload is given four to lose and every byte of it is counted
function v2HashFrame(objPage_a)
{
	var objHashOnly = { STEPS: [{ ENCODING: 'NONE', INTEGRITY: 'ROLLINGHASH' }] };
	var fnNone = function() { return null; };
	var arrPayload = objPage_a.zbytesFromString('PAY 100.00 TO ACCOUNT 12345678');
	var arrFramed = objPage_a.zschemeEncode(arrPayload, objHashOnly, fnNone);
	var arrChanged = null;
	var arrOld = null;
	var intMissed = 0;
	var intI = 0;
	var blnLayout = (arrFramed !== null) && (arrFramed.length === arrPayload.length + 8);
	var strPhp = '';

	console.log('the integrity framing');
	for (intI = 0; blnLayout && (intI < arrPayload.length); intI++)
	{
		blnLayout = (arrFramed[4 + intI] === arrPayload[intI]);
	}
	for (intI = 0; blnLayout && (intI < 4); intI++)
	{
		blnLayout = (arrFramed[arrFramed.length - 4 + intI] === arrFramed[intI]);
	}
	check(blnLayout, 'a hashed step frames its payload as 4 bytes of hash, the payload, and 4 closing bytes that are the hash again', '');
	check(objPage_a.zbytesEqual(objPage_a.zschemeDecode(arrFramed, objHashOnly, fnNone), arrPayload), 'and decoding hands back the payload alone', '');
	for (intI = 4; intI < arrFramed.length; intI++)
	{
		arrChanged = new Uint8Array(arrFramed);
		arrChanged[intI] ^= 0x5A;
		if (objPage_a.zschemeDecode(arrChanged, objHashOnly, fnNone) !== null)
		{
			intMissed++;
		}
	}
	check(intMissed === 0, 'any one byte of the payload changed - the last four included - fails the hash, and so does any closing byte', intMissed + ' got through');
	arrOld = objPage_a.zbytesConcat([objPage_a.zhashBytes(arrPayload), arrPayload]);
	check(objPage_a.zschemeDecode(arrOld, objHashOnly, fnNone) === null, 'data framed the old way (hash + payload, no closing bytes) is refused, not handed back four bytes short', '');
	strPhp = childProcess.execFileSync('php', ['-r', 'require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; $s = array("STEPS" => array(array("ENCODING" => "NONE", "INTEGRITY" => "ROLLINGHASH"))); $d = zschemeDecode(base64_decode($argv[1]), $s, null); echo (($d === null) ? "NULL" : $d) . "|" . base64_encode(zschemeEncode("from the server", $s, null));', Buffer.from(arrFramed).toString('base64')]).toString();
	check((strPhp.split('|')[0] === 'PAY 100.00 TO ACCOUNT 12345678') && (objPage_a.zbytesToString(objPage_a.zschemeDecode(objPage_a.zbytesFromBase64(strPhp.split('|')[1] || ''), objHashOnly, fnNone) || []) === 'from the server'), 'the server frames and checks the same way: each opens the other\'s', strPhp.slice(0, 40));
}

// microBRICS2 uses the key file beyond the first 256 bytes at its position (spec version 4)
function v2LongMessage(objPage_a, arrPicture1_a, objMicro_a, fnRoms_a)
{
	var arrLong = new Uint8Array(20000);
	var arrChanged = new Uint8Array(arrPicture1_a);
	var arrLongEncoded = null;
	var intAt = 0;
	var intJ = 0;

	for (intJ = 0; intJ < arrLong.length; intJ++)
	{
		arrLong[intJ] = (intJ * 31 + 7) & 0xFF;
	}
	arrLongEncoded = objPage_a.zschemeEncode(arrLong, objMicro_a, fnRoms_a);
	intAt = Math.floor(arrPicture1_a.length / 100) * (objPage_a.zmbrics2Nibble(arrPicture1_a, arrLongEncoded[0]) | (objPage_a.zmbrics2Nibble(arrPicture1_a, arrLongEncoded[1]) << 4));
	for (intJ = 2000; intJ < 30000; intJ++)
	{
		arrChanged[(intAt + intJ) % arrChanged.length] ^= 0x5A;
	}
	check((arrLongEncoded !== null) && objPage_a.zbytesEqual(objPage_a.zschemeDecode(arrLongEncoded, objMicro_a, fnRoms_a), arrLong) && (objPage_a.zschemeDecode(arrLongEncoded, objMicro_a, function() { return arrChanged; }) === null), 'a long message draws on the key file well past the first 256 bytes at its position: change those and it no longer opens', '');
}

// a decode never refuses: without a hash step every input gives bytes - the message from the genuine bytes, something
// from anything else - and the page and the server give the same bytes from the same damaged input
function v2NeverRefuses(objPage_a, arrPicture1_a, arrPicture2_a, fnRoms_a)
{
	var arrEncodings = ['BRICS', 'MICROBRICS', 'BRICS2', 'MICROBRICS2'];
	var arrMessage = new Uint8Array(3000);
	var arrSixty = new Uint8Array(60);		// under the smallest block (64), so always one block
	var arrEncoded = null;
	var arrCopy = null;
	var arrRom = null;
	var arrGot = null;
	var objScheme = null;
	var blnOk = true;
	var blnSame = true;
	var intE = 0;
	var intI = 0;
	var intAt = 0;
	var intWas = 0;
	var intFifteen = -1;
	var intHigh = 0;
	var strPhp = '';

	for (intI = 0; intI < arrMessage.length; intI++)
	{
		arrMessage[intI] = (intI * 13 + 5) & 0xFF;
	}
	for (intI = 0; intI < arrSixty.length; intI++)
	{
		arrSixty[intI] = (intI * 29 + 3) & 0xFF;
	}

	for (intE = 0; intE < arrEncodings.length; intE++)
	{
		objScheme = { STEPS: [{ ENCODING: arrEncodings[intE], ROMS: [(arrEncodings[intE].indexOf('MICRO') === 0) ? 'a' : 'b'], INTEGRITY: 'NONE' }] };
		arrEncoded = objPage_a.zschemeEncode(arrMessage, objScheme, fnRoms_a);
		blnOk = (arrEncoded !== null) && objPage_a.zbytesEqual(objPage_a.zschemeDecode(arrEncoded, objScheme, fnRoms_a), arrMessage);
		for (intI = 0; blnOk && (intI < 300); intI++)
		{
			// one byte changed: each of the first 60 in turn (the headers), then anywhere
			arrCopy = new Uint8Array(arrEncoded);
			intAt = (intI < 60) ? intI : crypto.randomInt(arrCopy.length);
			arrCopy[intAt] ^= 1 + crypto.randomInt(255);
			blnOk = (objPage_a.zschemeDecode(arrCopy, objScheme, fnRoms_a) !== null);
		}
		for (intI = 0; blnOk && (intI <= 80); intI++)
		{
			// cut short at every length to 80, then noise of that length
			blnOk = (objPage_a.zschemeDecode(arrEncoded.subarray(0, intI), objScheme, fnRoms_a) !== null) && (objPage_a.zschemeDecode(new Uint8Array(crypto.randomBytes(intI * 30)), objScheme, fnRoms_a) !== null);
		}
		blnOk = blnOk && (objPage_a.zschemeDecode(arrEncoded, objScheme, function() { return (arrEncodings[intE].indexOf('MICRO') === 0) ? arrPicture2_a : arrPicture1_a; }) !== null);
		check(blnOk, arrEncodings[intE] + ' without a hash step: the genuine bytes give the message; changed, cut short, noise and the wrong key file all still decode to bytes', '');

		// the server gives the same bytes from the same damaged input
		arrCopy = new Uint8Array(arrEncoded);
		for (intI = 0; intI < 12; intI++)
		{
			arrCopy[crypto.randomInt(arrCopy.length)] ^= 1 + crypto.randomInt(255);
		}
		arrCopy = arrCopy.subarray(0, arrCopy.length - crypto.randomInt(200));
		arrGot = objPage_a.zschemeDecode(arrCopy, objScheme, fnRoms_a);
		strPhp = childProcess.execFileSync('php', ['-r', 'require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; $i = json_decode(file_get_contents("php://stdin"), true); $k = base64_decode($i["k"]); $d = zschemeDecode(base64_decode($i["d"]), array("STEPS" => array(array("ENCODING" => $i["e"], "ROMS" => array("k"), "INTEGRITY" => "NONE"))), function($strId_a) use ($k) { return $k; }); echo ($d === null) ? "refused" : base64_encode($d);'], { input: JSON.stringify({ e: arrEncodings[intE], d: Buffer.from(arrCopy).toString('base64'), k: Buffer.from((arrEncodings[intE].indexOf('MICRO') === 0) ? arrPicture1_a : arrPicture2_a).toString('base64') }), maxBuffer: 1 << 26 }).toString();
		check((arrGot !== null) && (strPhp === Buffer.from(arrGot).toString('base64')), arrEncodings[intE] + ': the server decodes a damaged input to the same bytes as the page', '');
	}

	// a position above 100 is used as it is read: the key file from (size / 100) * position, round its end
	objScheme = { STEPS: [{ ENCODING: 'BRICS2', ROMS: ['b'], INTEGRITY: 'NONE' }] };
	arrEncoded = objPage_a.zschemeEncode(arrMessage, objScheme, fnRoms_a);
	while (arrPicture2_a[intHigh] <= 200)
	{
		intHigh++;
	}
	arrEncoded[0] = intHigh & 0xFF;
	arrEncoded[1] = (intHigh >> 8) & 0xFF;
	arrRom = objPage_a.zromAt(arrPicture2_a, arrPicture2_a[intHigh], 131072);
	arrGot = objPage_a.zschemeDecode(arrEncoded, objScheme, fnRoms_a);
	check((arrRom[0] === arrPicture2_a[(Math.floor(arrPicture2_a.length / 100) * arrPicture2_a[intHigh]) % arrPicture2_a.length]) && (arrGot !== null) && objPage_a.zbytesEqual(arrGot, objPage_a.zbricsDecode({ data: arrRom, size: arrRom.length }, arrEncoded.subarray(2))), 'BRICS2: a position header that reads above 100 is used as read - the key file from (size / 100) * position, round its end', '');

	// a block whose size says more than the input holds takes what is there
	objScheme = { STEPS: [{ ENCODING: 'MICROBRICS2', ROMS: ['a'], INTEGRITY: 'NONE' }] };
	arrEncoded = objPage_a.zschemeEncode(arrSixty, objScheme, fnRoms_a);
	arrRom = objPage_a.zromAt(arrPicture1_a, objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[0]) | (objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[1]) << 4), 32768);
	for (intI = 0; (intFifteen < 0) && (intI < 256); intI++)
	{
		if (objPage_a.zmbrics2Nibble(arrRom, intI) === 15)
		{
			intFifteen = intI;
		}
	}
	intWas = objPage_a.zmbrics2Nibble(arrRom, arrEncoded[6]) | (objPage_a.zmbrics2Nibble(arrRom, arrEncoded[7]) << 4);
	arrEncoded[6] = intFifteen;
	arrEncoded[7] = intFifteen;
	check((intWas === 60) && objPage_a.zbytesEqual(objPage_a.zschemeDecode(arrEncoded, objScheme, fnRoms_a), arrSixty), 'microBRICS2: a block size made to say 255 where 60 bytes are held takes the 60 - the message comes back', String(intWas));

	// a block size made too small: what was decoded before the walk went wrong is still the message's
	arrEncoded = objPage_a.zschemeEncode(arrMessage, objScheme, fnRoms_a);
	arrRom = objPage_a.zromAt(arrPicture1_a, objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[0]) | (objPage_a.zmbrics2Nibble(arrPicture1_a, arrEncoded[1]) << 4), 32768);
	intAt = -1;
	for (intI = 0; (intAt < 0) && (intI < 256); intI++)
	{
		if (objPage_a.zmbrics2Nibble(arrRom, intI) === 0)
		{
			intAt = intI;
		}
	}
	arrEncoded[7] = intAt;		// the high nibble of the first block's size: 64..255 becomes 0..15
	intWas = objPage_a.zmbrics2Nibble(arrRom, arrEncoded[6]);
	arrGot = objPage_a.zschemeDecode(arrEncoded, objScheme, fnRoms_a);
	blnSame = (arrGot !== null) && (arrGot.length >= intWas);
	for (intI = 0; blnSame && (intI < intWas); intI++)
	{
		blnSame = (arrGot[intI] === arrMessage[intI]);
	}
	check(blnSame && !objPage_a.zbytesEqual(arrGot, arrMessage), 'microBRICS2: a first block size made too small still decodes - the bytes before the walk goes wrong are the message\'s', '');
	arrGot = objPage_a.zschemeDecode(new Uint8Array(0), objScheme, fnRoms_a);
	check((arrGot !== null) && (arrGot.length === 0), 'nothing at all decodes to nothing at all', '');
}

function picture(intBytes_a)
{
	return new Uint8Array(crypto.randomBytes(intBytes_a));
}

function main()
{
	var objPage = null;
	var arrPicture1 = picture(90000);
	var arrPicture2 = picture(200000);
	var arrPicture3 = picture(60000);
	var strUser = 'key' + crypto.randomBytes(3).toString('hex');
	var objOpened = null;
	var objAgain = null;
	var arrSignature = null;
	var arrChanged = null;
	var arrFile = null;
	var arrAt = null;
	var strPhp = null;
	var objPlain = null;
	var objPlaced = null;
	var arrEncodedAt = null;
	var arrHeader = null;
	var arrOther = null;
	var strSignature64 = '';
	var arrSeen = {};
	var intDistinct = 0;
	var intI = 0;
	var strStoreDir = path.join(g_strSite, 'system', 'keystore');
	var arrStore = [];
	var strStoreFile = '';
	var strUsers = '';

	copySite();
	g_objServer = childProcess.spawn('php', ['-d', 'opcache.enable=0', '-S', '127.0.0.1:' + g_intPort, '-t', g_strSite], { stdio: 'ignore' });
	setTimeout(function()
	{
		objPage = loadPage();

		console.log('the local security scheme');
		objOpened = objPage.lssOpen(arrPicture1, arrPicture2);
		check(objOpened.error === '' && objOpened.record === null && objOpened.roms !== null, 'two pictures new to the browser open with no login kept and no error', objOpened.error);
		// where a ROM is taken from its file: the position rule (zromAt), the same on the page and the server
		arrFile = new Uint8Array(1000);
		for (intI = 0; intI < 1000; intI++) { arrFile[intI] = (intI * 7 + 3) % 256; }
		check(objPage.zbytesEqual(objPage.zromAt(arrFile, 0, 256), arrFile.subarray(0, 256)) && objPage.zbytesEqual(objPage.zromAt(arrFile, 50, 256), arrFile.subarray(500, 756)), 'position 0 is the start of the file; position 50 starts (size / 100, rounded down) * 50 bytes in', '');
		arrAt = objPage.zromAt(arrFile, 99, 256);
		check((arrAt.length === 256) && objPage.zbytesEqual(arrAt.subarray(0, 10), arrFile.subarray(990, 1000)) && objPage.zbytesEqual(arrAt.subarray(10), arrFile.subarray(0, 246)), 'a ROM that reaches the end of the file carries on from byte 0', '');
		arrAt = objPage.zromAt(arrFile.subarray(0, 150), 40, 256);
		check((arrAt.length === 150) && (arrAt[0] === arrFile[40]) && (arrAt[149] === arrFile[39]), 'a file shorter than the ROM gives all of itself, from the offset round (1.5 hundreds = 1: the division comes first)', String(arrAt.length));
		strPhp = childProcess.execFileSync('php', ['-r', 'require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; $f = ""; for ($i = 0; $i < 1000; $i++) { $f .= chr(($i * 7 + 3) % 256); } echo bin2hex(zromAt($f, 0, 256)) . "," . bin2hex(zromAt($f, 50, 256)) . "," . bin2hex(zromAt($f, 99, 256)) . "," . bin2hex(zromAt(substr($f, 0, 150), 40, 256));']).toString();
		check(strPhp === [objPage.zbytesToHex(objPage.zromAt(arrFile, 0, 256)), objPage.zbytesToHex(objPage.zromAt(arrFile, 50, 256)), objPage.zbytesToHex(objPage.zromAt(arrFile, 99, 256)), objPage.zbytesToHex(objPage.zromAt(arrFile.subarray(0, 150), 40, 256))].join(','), 'the server cuts the same bytes for the same file and position', strPhp.slice(0, 60));
		objPlain = { STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], INTEGRITY: 'ROLLINGHASH' }] };
		objPlaced = { STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [37], INTEGRITY: 'ROLLINGHASH' }] };
		arrEncodedAt = objPage.zschemeEncode(objPage.zbytesFromString('a position is part of the scheme'), objPlaced, function() { return arrPicture2; });
		check((arrEncodedAt !== null) && (objPage.zbytesToString(objPage.zschemeDecode(arrEncodedAt, objPlaced, function() { return arrPicture2; })) === 'a position is part of the scheme'), 'a scheme with a position encodes and decodes under the same key file', '');
		check(objPage.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [100], INTEGRITY: 'ROLLINGHASH' }] }) === null, 'position 100 is allowed (it wraps into the start)', '');
		check((objPage.zschemeDecode(arrEncodedAt, objPlain, function() { return arrPicture2; }) === null) && (objPage.zschemeDecode(arrEncodedAt, { STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [38], INTEGRITY: 'ROLLINGHASH' }] }, function() { return arrPicture2; }) === null), 'the same file at another position (or none) does not open it', '');
		check(objPage.zbytesToString(objPage.zschemeDecode(objPage.zschemeEncode(objPage.zbytesFromString('as before'), objPlain, function() { return arrPicture2; }), { STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [0], INTEGRITY: 'ROLLINGHASH' }] }, function() { return arrPicture2; })) === 'as before', 'no position and position 0 are the same thing: nothing that exists changes', '');
		check((objPage.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [101], INTEGRITY: 'ROLLINGHASH' }] }) !== null) && (objPage.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [1.5], INTEGRITY: 'ROLLINGHASH' }] }) !== null) && (objPage.zschemeValidate({ STEPS: [{ ENCODING: 'BRICS', ROMS: ['k'], POSITIONS: [1, 2], INTEGRITY: 'ROLLINGHASH' }] }) !== null) && (objPage.zschemeValidate(objPlaced) === null), 'a position is a whole number 0 to 100, one per ROM; anything else is refused', '');
		strPhp = childProcess.execFileSync('php', ['-r', 'require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; $k = file_get_contents("php://stdin"); $s = array("STEPS" => array(array("ENCODING" => "BRICS", "ROMS" => array("k"), "POSITIONS" => array(37), "INTEGRITY" => "ROLLINGHASH"))); $GLOBALS["k"] = $k; function rk($id) { return $GLOBALS["k"]; } $e = zschemeEncode("from the server", $s, "rk"); echo base64_encode($e) . "," . (zschemeValidate(array("STEPS" => array(array("ENCODING" => "BRICS", "ROMS" => array("k"), "POSITIONS" => array(101), "INTEGRITY" => "ROLLINGHASH")))) === null ? "accepted" : "refused");'], { input: Buffer.from(arrPicture2) }).toString().split(',');
		check((objPage.zbytesToString(objPage.zschemeDecode(objPage.zbytesFromBase64(strPhp[0]), objPlaced, function() { return arrPicture2; }) || []) === 'from the server') && (strPhp[1] === 'refused'), 'what the server encodes at a position the page decodes at it, and the server refuses a bad position too', String(strPhp[1]));
		check((objOpened.roms.micro === arrPicture1) && (objOpened.roms.rom === arrPicture2) && (objPage.lssScheme().STEPS[0].ENCODING === 'MICROBRICS2') && (objPage.lssScheme().STEPS[1].ENCODING === 'BRICS2') && (objPage.lssScheme().STEPS[0].POSITIONS === undefined), 'the login scheme is the version 2 encodings: microBRICS2 under picture 1, BRICS2 under picture 2, the pictures whole', '');
		v2Checks(objPage, arrPicture1, arrPicture2);
		arrSignature = objPage.lssSignatureCreate(objOpened.roms, 2048);
		for (intI = 0; arrSignature && (intI < arrSignature.length); intI++) { if (!arrSeen[arrSignature[intI]]) { arrSeen[arrSignature[intI]] = true; intDistinct++; } }
		check(arrSignature !== null && arrSignature.length === 2048, 'a signature of the configured size is made from the scheme', '');
		check(intDistinct === 256, 'it holds every byte value (so it encodes against itself)', intDistinct + ' distinct');
		arrOther = objPage.lssSignatureCreate(objOpened.roms, 2048);
		check(arrOther !== null && !objPage.zbytesEqual(arrOther, arrSignature), 'the same pictures give a different signature each time (the pictures alone are not the login)', '');
		strSignature64 = objPage.zbytesToBase64(arrSignature);
		check(objPage.lssRecordSave(strUser, arrSignature, objOpened.roms), 'the login is kept on the browser under the pictures', '');
		check(g_objStorage['cyborgshell.lss'].indexOf(strUser) < 0 && g_objStorage['cyborgshell.lss'].indexOf(strSignature64.slice(0, 40)) < 0, 'what the browser holds shows neither the name nor the signature', '');
		objAgain = objPage.lssOpen(arrPicture1, arrPicture2);
		check(objAgain.record !== null && objAgain.record.username === strUser && objPage.zbytesEqual(objAgain.record.signature, arrSignature), 'the two pictures open it again: the name and the signature', '');
		objAgain = objPage.lssOpen(arrPicture2, arrPicture1);
		check(objAgain.record !== null && objAgain.record.username === strUser, 'in either order', '');
		objAgain = objPage.lssOpen(arrPicture1, arrPicture3);
		check(objAgain.record === null && objAgain.error === '', 'a different picture opens nothing (and is offered as a new pair)', objAgain.error);
		// the same picture re-saved: its data differs (here everything past the first 5% of picture 1)
		arrChanged = new Uint8Array(arrPicture1);
		for (intI = Math.floor(arrChanged.length / 20); intI < arrChanged.length; intI++) { arrChanged[intI] = arrChanged[intI] ^ 0x5A; }
		objAgain = objPage.lssOpen(arrChanged, arrPicture2);
		check(objAgain.record === null, 'a picture whose data has changed (re-saved, re-compressed) opens nothing', '');
		check(objPage.lssOpen(picture(2000), arrPicture2).error.length > 0, 'a picture under 8 KB is refused', '');
		check(objPage.lssOpen(arrPicture1, arrPicture1).error.length > 0, 'the same picture twice is refused', '');
		check(objPage.lssRecordSave('second', arrOther, objPage.lssOpen(arrPicture1, arrPicture3).roms) && objPage.lssOpen(arrPicture1, arrPicture3).record.username === 'second' && objPage.lssOpen(arrPicture1, arrPicture2).record.username === strUser, 'a browser keeps several logins, each under its own pictures', '');

		console.log('the page gets the feature');
		get('/inc-jsconfig.php', function(strConfig_a)
		{
			check(/"keylogin":\{"enabled":true,"signaturebytes":2048,"passwordlogin":true\}/.test(strConfig_a.replace(/\s/g, '')), 'the page config carries keylogin (enabled, signaturebytes, passwordlogin)', strConfig_a.slice(0, 300));
			send('fetchassets', {}, function(objAssets_a)
			{
				var strHtml_a = JSON.stringify(objAssets_a).replace(/\\+\//g, '/');
				check(strHtml_a.indexOf('js/zoscii.js') > 0 && strHtml_a.indexOf('js/lss.js') > 0 && strHtml_a.indexOf('js/trits.js') < 0, 'the page\'s asset list has zoscii.js and lss.js (and not the sealed connection\'s trits.js, which is off here)', strHtml_a.slice(0, 200));

				console.log('register, log in, verify');
				send('keyregister', { p1: strUser, content: strSignature64 }, function(objReply_a)
				{
					check(objReply_a.result === 0 && objReply_a.username === strUser, 'keyregister makes the account and answers its name', JSON.stringify(objReply_a).slice(0, 200));
					arrStore = fs.existsSync(strStoreDir) ? fs.readdirSync(strStoreDir) : [];
					strStoreFile = arrStore.length ? fs.readFileSync(path.join(strStoreDir, arrStore[0]), 'utf8') : '';
					strUsers = fs.readdirSync(path.join(g_strSite, 'users')).map(function(strFile_a) { return fs.readFileSync(path.join(g_strSite, 'users', strFile_a), 'utf8'); }).join('\n');
					check(arrStore.length === 1 && arrStore[0].indexOf(objPage.zbytesToHex(objPage.zhashBytes(arrSignature)) + '-') === 0, 'the key store keeps one file, named by the signature\'s rolling hash and the user key', arrStore.join(','));
					check(strStoreFile.length > 0 && strStoreFile.indexOf(strSignature64) < 0 && strStoreFile.indexOf(strSignature64.slice(0, 24)) < 0, 'the file does not hold the signature', '');
					check(strUsers.indexOf(strSignature64.slice(0, 24)) < 0, 'nor does the account', '');
					send('keylogin', { content: strSignature64 }, function(objReply_a)
					{
						check(objReply_a.result === 0 && objReply_a.username === strUser && String(objReply_a.devicekey || '').length > 0, 'keylogin with the signature alone logs that account in (name and device key back)', JSON.stringify(objReply_a).slice(0, 200));
						send('validatecookie', { p1: objReply_a.devicekey }, function(objReply_a)
						{
							send('about', {}, function(objReply_a)
							{
								check(objReply_a.result === 0, 'and the session is that member\'s (about answers)', objReply_a.error);
								send('keyverify', { content: strSignature64 }, function(objReply_a)
								{
									check(objReply_a.result === 0 && objReply_a.username === strUser && !objReply_a.devicekey, 'keyverify says whose signature it is without logging in', JSON.stringify(objReply_a).slice(0, 200));

									console.log('refusals');
									arrChanged = new Uint8Array(arrSignature);
									arrChanged[700] = arrChanged[700] ^ 1;
									send('keylogin', { content: objPage.zbytesToBase64(arrChanged) }, function(objReply_a)
									{
										check(objReply_a.result !== 0 && /not recognised/.test(objReply_a.error) && !objReply_a.devicekey, 'a signature one bit off is not recognised', objReply_a.error);
										send('keyverify', { content: objPage.zbytesToBase64(arrOther) }, function(objReply_a)
										{
											check(objReply_a.result === 1 && /not recognised/.test(objReply_a.error), 'nor is a signature nobody registered', objReply_a.error);
											send('keyregister', { p1: strUser, content: objPage.zbytesToBase64(arrOther) }, function(objReply_a)
											{
												check(objReply_a.result === 1 && /unavailable/i.test(objReply_a.error), 'a taken login name is refused', objReply_a.error);
												send('keyregister', { p1: strUser + 'b', content: strSignature64 }, function(objReply_a)
												{
													check(objReply_a.result === 1 && /not usable/.test(objReply_a.error) && fs.readdirSync(strStoreDir).length === 1, 'a signature that is someone\'s already is refused, and no account is made', objReply_a.error);
													send('keylogin', { content: objPage.zbytesToBase64(arrSignature.subarray(0, 1000)) }, function(objReply_a)
													{
														check(objReply_a.result === 1 && /not usable/.test(objReply_a.error), 'a signature of the wrong size is refused', objReply_a.error);
														send('register', { p1: strUser + 'c', p2: 'Password123', p3: 'x' }, function(objReply_a)
														{
															check(objReply_a.result === 1 && /not available/.test(objReply_a.error), 'register by password is refused while the key login is on', objReply_a.error);
															send('login', { p1: 'nosuchmember', p2: 'Password123' }, function(objReply_a)
															{
																check(objReply_a.result !== 0 && /Invalid login/.test(objReply_a.error), 'passwordlogin on: the login command is still served (and judges the password)', objReply_a.error);
																config({ enabled: true, signaturebytes: 2048, passwordlogin: false });
																send('login', { p1: 'nosuchmember', p2: 'Password123' }, function(objReply_a)
																{
																	check(objReply_a.result === 1 && /not available/.test(objReply_a.error), 'passwordlogin off: the login command is refused', objReply_a.error);
																	config(null);
																	send('keylogin', { content: strSignature64 }, function(objReply_a)
																	{
																		check(objReply_a.result === 1 && /not available/.test(objReply_a.error), 'KEYLOGIN off: the key commands are refused (the shell as it always was)', objReply_a.error);
																		finish();
																	});
																});
															});
														});
													});
												});
											});
										});
									});
								});
							});
						});
					});
				});
			});
		});
	}, 1500);
}

function finish()
{
	console.log('');
	console.log('keylogin: ' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	if (g_objServer) { g_objServer.kill(); }
	try { childProcess.execSync('rm -rf "' + g_strSite + '"'); } catch (objError) { }
	process.exit(g_intFailed > 0 ? 1 : 0);
}

process.on('uncaughtException', function(objError_a)
{
	console.log('  FAIL uncaught: ' + (objError_a.stack || objError_a));
	g_intFailed++;
	finish();
});

main();
