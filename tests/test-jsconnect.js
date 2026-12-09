// test-jsconnect.js - jsconnect end to end: the page's own scripts (js/trits.js, js/zoscii.js, js/jsconnect.js) run
// in node against a copy of the site under php -S with system/jsconnect.json on and required, every byte that
// crosses the wire recorded. Checks: the trit arithmetic against BigInt; the handshake; a sealed register, login and
// a command with content; the replies open; the password, the user name and the content never appear on the wire in
// the clear; a replayed request is refused; a plain command is refused when sealing is required; a session the server
// has forgotten makes the page handshake again; neither side's jsconnect uses CRC32; the page keeps the session in
// memory only (nothing in sessionStorage, and a session an earlier version left there is taken out). The pre-shared
// key (9 Dec 2026): the base-62 strings read as the nuget reads them, on the page and the server alike; the key in
// place of the Diffie-Hellman; the key never on the wire; the session and a login recorded as psk; another key does
// not open the session ROM; each method refused when inc-env.php turns it off; the page told which.
// usage: node tests/test-jsconnect.js <root dir>     (starts its own php -S on CS_JSCONNECT_PORT or 8773)

var fs = require('fs');
var path = require('path');
var os = require('os');
var http = require('http');
var vm = require('vm');
var crypto = require('crypto');
var childProcess = require('child_process');

var g_strRoot = process.argv[2] || path.join(__dirname, '..');
var g_intPort = parseInt(process.env.CS_JSCONNECT_PORT || '8773', 10);
var g_strBase = 'http://127.0.0.1:' + g_intPort + '/';
var g_strSite = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-jsconnect-'));
var g_objServer = null;
var g_intFailed = 0;
var g_intPassed = 0;
var g_arrWire = [];			// every request and response body, as sent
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

// the site copied (no tests folder), jsconnect switched on (inc-env.php) and required
function copySite()
{
	childProcess.execSync('cp -r "' + g_strRoot + '/." "' + g_strSite + '" && rm -rf "' + g_strSite + '/tests"');
	fs.mkdirSync(path.join(g_strSite, 'system', 'jsconnect', 'material'), { recursive: true });
	fs.writeFileSync(path.join(g_strSite, 'system', 'jsconnect', 'material', 'noise.bin'), crypto.randomBytes(300000));
	fs.writeFileSync(path.join(g_strSite, 'system', 'jsconnect.json'), JSON.stringify({ material: 'system/jsconnect/material', exchanges: 4, ttl: 3600 }));
	envSet(g_strSite, 'JSCONNECT', 'TRUE');
	envSet(g_strSite, 'JSCONNECTREQUIRED', 'TRUE');
}

// the page's environment: window with sessionStorage, atob/btoa, crypto, an XMLHttpRequest over node http that records the wire
function makeWindow()
{
	function XHR()
	{
		var objThis = this;
		this.open = function(strMethod_a, strPath_a) { objThis.path = strPath_a; };
		this.setRequestHeader = function() { };
		this.send = function(strBody_a)
		{
			var objRequest = http.request({ host: '127.0.0.1', port: g_intPort, path: '/index.php', method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cookie': g_strCookie } }, function(objResponse_a)
			{
				var arrChunks = [];
				if (objResponse_a.headers['set-cookie']) { g_strCookie = objResponse_a.headers['set-cookie'][0].split(';')[0]; }
				objResponse_a.on('data', function(objChunk_a) { arrChunks.push(objChunk_a); });
				objResponse_a.on('end', function()
				{
					objThis.status = objResponse_a.statusCode;
					objThis.responseText = Buffer.concat(arrChunks).toString('utf8');
					g_arrWire.push(objThis.responseText);
					objThis.onload();
				});
			});
			objRequest.on('error', function() { objThis.onerror(); });
			g_arrWire.push(strBody_a);
			objRequest.end(strBody_a);
		};
	}

	return {
		atob: function(strText_a) { return Buffer.from(strText_a, 'base64').toString('binary'); },
		btoa: function(strText_a) { return Buffer.from(strText_a, 'binary').toString('base64'); },
		crypto: { getRandomValues: function(arrBuffer_a) { crypto.randomFillSync(arrBuffer_a); return arrBuffer_a; } },
		sessionStorage: { getItem: function(strKey_a) { return g_objStorage.hasOwnProperty(strKey_a) ? g_objStorage[strKey_a] : null; }, setItem: function(strKey_a, strValue_a) { g_objStorage[strKey_a] = String(strValue_a); }, removeItem: function(strKey_a) { delete g_objStorage[strKey_a]; } },
		location: { pathname: '/index.php' },
		setTimeout: setTimeout,
		XMLHttpRequest: XHR,
		g_objCyborgShellConfig: { jsconnect: { enabled: true, exchanges: 4 } }
	};
}

function loadPage()
{
	var objWindow = makeWindow();
	var arrFiles = ['trits.js', 'zoscii.js', 'jsconnect.js'];
	var intI = 0;

	// in this context, not a new one: a vm context of its own runs the arithmetic many times slower
	global.window = objWindow;
	global.XMLHttpRequest = objWindow.XMLHttpRequest;
	for (intI = 0; intI < arrFiles.length; intI++)
	{
		vm.runInThisContext(fs.readFileSync(path.join(g_strRoot, 'js', arrFiles[intI]), 'utf8'), { filename: arrFiles[intI] });
	}

	return global;
}

// the page's postJSONSend in miniature: sealed when active, the reply opened
function send(objPage_a, strCommand_a, arrParameters_a, cb_a)
{
	var objRequest = { metadata: [], command: strCommand_a, parameters: arrParameters_a };
	var objSend = objPage_a.jsconnectActive() ? objPage_a.jsconnectSeal(objRequest) : objRequest;

	objPage_a.jsconnectPost(objSend, function(blnOk_a, strText_a)
	{
		var strOpened = blnOk_a ? objPage_a.jsconnectUnseal(strText_a) : null;
		cb_a(strOpened, strText_a);
	});
}

function flat(strResponse_a)
{
	var objResponse = JSON.parse(strResponse_a);
	var objResult = { result: objResponse.result, message: objResponse.message, content: (objResponse.results && objResponse.results.length) ? objResponse.results[0] : '' };
	var intI = 0;

	for (intI = 0; intI < (objResponse.metadata || []).length; intI++) { objResult[objResponse.metadata[intI].name] = objResponse.metadata[intI].value; }

	return objResult;
}

function wireHas(strText_a)
{
	var intI = 0;
	var blnResult = false;

	for (intI = 0; intI < g_arrWire.length; intI++) { blnResult = blnResult || (g_arrWire[intI].indexOf(strText_a) >= 0); }

	return blnResult;
}

// the arithmetic against BigInt before anything else (BigInt(…) calls, not literals: the tests are ES5-parsed too)
// the micro ROM is the exchanged secrets interleaved byte by byte (6 Dec 2026), the same on the page and the server
function testMicroRom(objPage_a)
{
	var arrSecrets = [];
	var arrMicro = null;
	var strPhp = '';
	var strHex = '';
	var intI = 0;
	var intJ = 0;
	var blnOrder = true;

	console.log('the micro ROM');
	for (intI = 0; intI < 4; intI++)
	{
		arrSecrets.push(new Uint8Array(crypto.randomBytes(256)));
	}
	arrMicro = objPage_a.jsconnectMicroRom(arrSecrets);
	for (intJ = 0; intJ < 256; intJ++)
	{
		for (intI = 0; intI < 4; intI++)
		{
			blnOrder = blnOrder && (arrMicro[(intJ * 4) + intI] === arrSecrets[intI][intJ]);
		}
	}
	check((arrMicro.length === 1024) && blnOrder, 'four secrets make a 1024-byte micro ROM: byte 0 of each in turn, then byte 1 of each, to the end - all of every secret, none of it folded away', String(arrMicro.length));
	check(objPage_a.jsconnectMicroRom([arrSecrets[0]]).length === 256, 'one exchange gives a 256-byte micro ROM, that secret itself', '');
	for (intI = 0; intI < 4; intI++)
	{
		strHex += Buffer.from(arrSecrets[intI]).toString('hex') + ((intI < 3) ? ',' : '');
	}
	strPhp = childProcess.execFileSync('php', ['-r', 'function getResponseJSON() { return ""; } $g_strServerSystemDir = ""; require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; require "' + path.join(g_strRoot, 'inc-jsconnect.php') + '"; echo bin2hex(jsconnectMicroRom(array_map("hex2bin", explode(",", $argv[1]))));', strHex]).toString();
	check(strPhp === Buffer.from(arrMicro).toString('hex'), 'the server builds the same micro ROM from the same secrets', strPhp.slice(0, 40));
}

function testTrits(objPage_a)
{
	var intI = 0;
	var intBad = 0;
	var arrA = null;
	var arrB = null;
	var arrM = null;
	var bigA = BigInt(0);
	var bigB = BigInt(0);
	var bigM = BigInt(0);
	var arrPrime = objPage_a.jsconnectPrime();
	var bigPrime = BigInt('0x' + objPage_a.JSCONNECT_GROUP_PRIMES[256]);
	var intStart = 0;

	function toBig(arrX_a) { var bigR = BigInt(0); var intK = 0; for (intK = arrX_a.length - 1; intK >= 0; intK--) { bigR = bigR * BigInt(243) + BigInt(arrX_a[intK]); } return bigR; }
	function fromBig(bigX_a) { var arrR = []; var bigX = bigX_a; if (bigX === BigInt(0)) { return [0]; } while (bigX > BigInt(0)) { arrR.push(Number(bigX % BigInt(243))); bigX /= BigInt(243); } return arrR; }
	function rnd(intBytes_a) { return fromBig(BigInt('0x' + crypto.randomBytes(intBytes_a).toString('hex'))); }

	console.log('trits');
	check(toBig(arrPrime) === bigPrime, 'the group prime converts from hex to trits and back', '');
	check(objPage_a.zbytesToHex(objPage_a.tritToOctets(arrPrime)) === objPage_a.JSCONNECT_GROUP_PRIMES[256], 'the prime back to hex is the same hex', '');
	// the groups: the page's list and the server's are the one list, and each prime is the size its key says
	var strServerList = fs.readFileSync(path.join(g_strRoot, 'inc-jsconnect.php'), 'utf8');
	var arrSizes = Object.keys(objPage_a.JSCONNECT_GROUP_PRIMES);
	var intListBad = 0;
	var intSize = 0;
	for (intSize = 0; intSize < arrSizes.length; intSize++)
	{
		if (strServerList.indexOf(arrSizes[intSize] + " => '" + objPage_a.JSCONNECT_GROUP_PRIMES[arrSizes[intSize]] + "'") < 0) { intListBad++; }
		if (objPage_a.JSCONNECT_GROUP_PRIMES[arrSizes[intSize]].length !== (parseInt(arrSizes[intSize], 10) * 2)) { intListBad++; }
	}
	check((arrSizes.join(',') === '32,64,128,256,384,512') && (intListBad === 0) && ((strServerList.match(/^\t\t\d+ => '[0-9a-f]+'/gm) || []).length === arrSizes.length), 'the groups: six sizes, the same primes on the page and the server', arrSizes.join(',') + ' bad ' + intListBad);
	check((objPage_a.jsconnectGroupBytes() === 256) && (objPage_a.jsconnectExchanges() === 4), 'the settings the page was given: 4 exchanges of 256 bytes', objPage_a.jsconnectExchanges() + ' x ' + objPage_a.jsconnectGroupBytes());
	for (intI = 0; intI < 200; intI++)
	{
		arrA = rnd(1 + (intI % 300)); arrB = rnd(1 + ((intI * 7) % 300)); arrM = rnd(1 + ((intI * 13) % 100));
		bigA = toBig(arrA); bigB = toBig(arrB); bigM = toBig(arrM);
		if (toBig(objPage_a.tritAdd(arrA, arrB)) !== bigA + bigB) { intBad++; }
		if (bigA >= bigB) { if (toBig(objPage_a.tritSub(arrA, arrB)) !== bigA - bigB) { intBad++; } }
		if (toBig(objPage_a.tritMul(arrA, arrB)) !== bigA * bigB) { intBad++; }
		if (bigM > BigInt(0)) { if (toBig(objPage_a.tritMod(arrA, arrM)) !== bigA % bigM) { intBad++; } }
	}
	check(intBad === 0, 'add, sub, mul and mod agree with BigInt over 200 random cases', intBad + ' wrong');
	intBad = 0;
	for (intI = 0; intI < 5; intI++)
	{
		arrA = rnd(250); arrB = rnd(32);
		// the modulus odd and not a multiple of 3, as the group prime is
		if (toBig(objPage_a.tritModExp(arrA, arrB, arrPrime)) !== bigModPow(toBig(arrA), toBig(arrB), bigPrime)) { intBad++; }
	}
	check(intBad === 0, 'g^e mod p agrees with BigInt in the 2048-bit group (5 random cases)', intBad + ' wrong');
	intStart = Date.now();
	objPage_a.tritModExp([2], rnd(32), arrPrime);
	check((Date.now() - intStart) < 3000, 'one 2048-bit power takes under 3 s here (' + (Date.now() - intStart) + ' ms)', '');
}

function bigModPow(bigBase_a, bigExp_a, bigMod_a)
{
	var bigResult = BigInt(1);
	var bigBase = bigBase_a % bigMod_a;
	var bigExp = bigExp_a;

	while (bigExp > BigInt(0))
	{
		if (bigExp & BigInt(1)) { bigResult = (bigResult * bigBase) % bigMod_a; }
		bigBase = (bigBase * bigBase) % bigMod_a;
		bigExp >>= BigInt(1);
	}

	return bigResult;
}

function main()
{
	var objPage = null;
	var strUser = 'jsc' + crypto.randomBytes(3).toString('hex');
	var strPassword = 'Sealed' + crypto.randomBytes(4).toString('hex') + '!';
	var strContent = 'confidential-' + crypto.randomBytes(6).toString('hex');
	var objSealedLogin = null;
	var strDeviceKey = '';
	var intWireBefore = 0;

	// the rolling hash is jsconnect's only check: no CRC32 on either side (a port to another machine needs none)
	check(fs.readFileSync(path.join(g_strRoot, 'js', 'jsconnect.js'), 'utf8').indexOf('CRC32') < 0, 'the page\'s jsconnect uses no CRC32');
	check(fs.readFileSync(path.join(g_strRoot, 'inc-jsconnect.php'), 'utf8').indexOf('CRC32') < 0, 'the server\'s jsconnect uses no CRC32');
	// every ROM comes from the start of its file: the session material too, and the folder's README is not material
	check((fs.readFileSync(path.join(g_strRoot, 'inc-jsconnect.php'), 'utf8').indexOf('fseek') < 0) && (fs.readFileSync(path.join(g_strRoot, 'inc-jsconnect.php'), 'utf8').indexOf("!= 'readme.txt'") > 0), 'the session material is read from the start of its file (no seeking), README.txt left out');

	copySite();
	g_objServer = childProcess.spawn('php', ['-d', 'opcache.enable=0', '-S', '127.0.0.1:' + g_intPort, '-t', g_strSite], { stdio: 'ignore' });
	setTimeout(function()
	{
		objPage = loadPage();
		testTrits(objPage);
		testMicroRom(objPage);
		console.log('handshake');
		g_arrWire = [];
		// what a version that kept the session in sessionStorage would have left behind
		g_objStorage.jsconnect = JSON.stringify({ session: '00000000000000000000000000000000', rom: 'AAAA', seq: 5 });
		objPage.jsconnectStart(function() { }, function(blnOk_a, strError_a)
		{
			check(blnOk_a, 'the handshake completes', strError_a);
			check(objPage.jsconnectActive(), 'the page is sealing after it', '');
			check(g_arrWire.length === 2 && g_arrWire[0].indexOf('"jsconnect"') > 0, 'one round trip: the jsconnect command', '');
			check(/session\\":\\"[0-9a-f]{32}/.test(g_arrWire[1]), 'the server answers with a session id', g_arrWire[1].slice(0, 120));
			check(!g_objStorage.hasOwnProperty('jsconnect'), 'the session is in the page\'s memory only: nothing is put in sessionStorage, and what an earlier version left there is gone', JSON.stringify(Object.keys(g_objStorage)));
			check(fs.readdirSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions')).length === 1, 'the server keeps one session file', '');

			console.log('sealed commands');
			g_arrWire = [];
			send(objPage, 'register', [{ name: 'p1', value: strUser }, { name: 'p2', value: strPassword }, { name: 'p3', value: strPassword }], function(strOpened_a, strRaw_a)
			{
				check(strOpened_a !== null && flat(strOpened_a).result === 0, 'register goes through sealed and its reply opens', strOpened_a ? flat(strOpened_a).error : strRaw_a.slice(0, 200));
				check(strRaw_a.indexOf('"sealed"') > 0 && strRaw_a.indexOf('"results"') < 0, 'the reply on the wire is only {result, sealed}', strRaw_a.slice(0, 100));
				send(objPage, 'login', [{ name: 'p1', value: strUser }, { name: 'p2', value: strPassword }], function(strOpened_a, strRaw_a)
				{
					var objLogin = strOpened_a ? flat(strOpened_a) : null;
					check(objLogin !== null && objLogin.result === 0 && objLogin.username === strUser, 'login goes through sealed and returns the user name inside', strOpened_a ? strOpened_a.slice(0, 200) : strRaw_a.slice(0, 200));
					strDeviceKey = objLogin ? objLogin.devicekey : '';
					objSealedLogin = JSON.parse(g_arrWire[g_arrWire.length - 2]);
					// as the page does after a login: the cookie validated, which is what puts the login in the server's session
					send(objPage, 'validatecookie', [{ name: 'p1', value: strDeviceKey }], function(strOpened_a, strRaw_a)
					{
					check(strOpened_a !== null && flat(strOpened_a).result === 0, 'validatecookie goes through sealed', strOpened_a ? flat(strOpened_a).error : strRaw_a.slice(0, 200));
					send(objPage, 'save', [{ name: 'f1', value: 'sealed.txt' }, { name: 'content', value: strContent }], function(strOpened_a, strRaw_a)
					{
						check(strOpened_a !== null && flat(strOpened_a).result === 0, 'a command with content (save) goes through sealed', strOpened_a ? flat(strOpened_a).error : strRaw_a.slice(0, 200));
						send(objPage, 'load', [{ name: 'f1', value: 'sealed.txt' }], function(strOpened_a, strRaw_a)
						{
							check(strOpened_a !== null && flat(strOpened_a).content === strContent, 'load brings the content back through the sealed reply', strOpened_a ? strOpened_a.slice(0, 200) : '');
							check(!wireHas(strPassword), 'the password never crossed the wire in the clear', '');
							check(!wireHas(strUser), 'the user name never crossed the wire in the clear', '');
							check(!wireHas(strContent), 'the file content never crossed the wire in the clear', '');
							check(!wireHas('"login"') && !wireHas('"register"') && !wireHas('"save"'), 'the command names never crossed the wire in the clear', '');
							check(strDeviceKey.length > 0 && !wireHas(strDeviceKey), 'the device key never crossed the wire in the clear', '');

							console.log('refusals');
							// the sealed login sent again, byte for byte: the sequence number has been served
							objPage.jsconnectPost(objSealedLogin, function(blnOk_a, strText_a)
							{
								var objReply = JSON.parse(strText_a);
								check(objReply.result === 1 && !objReply.sealed, 'a replayed sealed request is refused in the clear', strText_a.slice(0, 200));
								// a plain command while sealing is required
								objPage.jsconnectPost({ metadata: [], command: 'about', parameters: [] }, function(blnOk_a, strText_a)
								{
									var objReply = JSON.parse(strText_a);
									var blnReset = false;
									var intI = 0;
									for (intI = 0; intI < (objReply.metadata || []).length; intI++) { if (objReply.metadata[intI].name === 'jsconnect' && objReply.metadata[intI].value === 'reset') { blnReset = true; } }
									check(objReply.result === 1 && blnReset, 'a plain command is refused with jsconnect reset while sealing is required', strText_a.slice(0, 200));
									// the handshake itself is always served plain
									objPage.jsconnectPost({ metadata: [], command: 'jsconnect', parameters: [{ name: 'content', value: '{"publics":["1","1","1","1"]}' }] }, function(blnOk_a, strText_a)
									{
										var objReply = JSON.parse(strText_a);
										check(objReply.result === 1 && JSON.stringify(objReply).indexOf('not in the group') > 0, 'a public value of 1 is refused by the handshake', strText_a.slice(0, 200));

										console.log('recovery');
										// the server forgets the session: the next sealed request is refused, the page handshakes again and carries on
										fs.readdirSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions')).forEach(function(strFile_a) { fs.unlinkSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions', strFile_a)); });
										send(objPage, 'about', [], function(strOpened_a, strRaw_a)
										{
											check(strOpened_a === null && !objPage.jsconnectActive(), 'a forgotten session makes the page drop its own', strRaw_a.slice(0, 100));
											intWireBefore = g_arrWire.length;
											// a session file nobody has used for longer than the ttl: the next handshake clears it away
											fs.writeFileSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions', 'ffffffffffffffffffffffffffffffff.json'), '{}');
											fs.utimesSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions', 'ffffffffffffffffffffffffffffffff.json'), new Date(Date.now() - 2 * 3600 * 1000), new Date(Date.now() - 2 * 3600 * 1000));
											objPage.jsconnectStart(function() { }, function(blnOk_a, strError_a)
											{
												check(fs.readdirSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions')).join(',').indexOf('ffffffff') < 0 && fs.readdirSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions')).length === 1, 'a session file unused for longer than the ttl is deleted at the next handshake', fs.readdirSync(path.join(g_strSite, 'system', 'jsconnect', 'sessions')).join(','));
												check(blnOk_a && objPage.jsconnectActive(), 'the page handshakes again', strError_a);
											check(Object.keys(g_objStorage).length === 0, 'and still nothing is in sessionStorage after sealed commands and a second handshake', JSON.stringify(Object.keys(g_objStorage)));
												send(objPage, 'about', [], function(strOpened_a, strRaw_a)
												{
													check(strOpened_a !== null && flat(strOpened_a).result === 0, 'and the next sealed command is served', String(strOpened_a).slice(0, 300));
													testPreshared(objPage);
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

// three random pre-shared key strings that make a micro ROM able to carry microBRICS2
function presharedStrings(objPage_a)
{
	var arrResult = [];
	var intI = 0;
	var intJ = 0;
	var arrRandom = null;

	while ((arrResult.length === 0) || !objPage_a.jsconnectMicroRomHolds(objPage_a.jsconnectPresharedRom(arrResult)))
	{
		arrResult = [];
		for (intI = 0; intI < 3; intI++)
		{
			arrRandom = crypto.randomBytes(54);
			arrResult.push('');
			for (intJ = 0; intJ < 54; intJ++) { arrResult[intI] += objPage_a.JSCONNECT_BASE62.charAt(arrRandom[intJ] % 62); }
		}
	}

	return arrResult;
}

// the pre-shared key: the strings read as the nuget reads them (MicroZOSCII.Base62ChunkToHex - the value mod 16^80, as
// 80 nibbles), the key in place of the Diffie-Hellman, the refusals, and how the connection is recorded
function testPreshared(objPage_a)
{
	// value mod 16^80 as 80 hex nibbles - computed independently (Python big integers, the nuget's arithmetic)
	var arrVectors = [
		['zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz', 'e18d4946880216cf8728b76da8557e0a03acc8e3b8fae8fe0a35399ac84a5515503fffffffffffff'],
		['100000000000000000000000000000000000000000000000000000', '0be560264c8429a8822e137982b70e6b843034c9ddd27fa1002a26172443436fd3e0000000000000'],
		['CyborgUnicornPreSharedKeyOneCyborgUnicornPreSharedKey1', '9a619b89d96f13fce8cd2e5ad31a1a3233de5d4687e2e279c197176c2bfbb58bf9d830fb90f7ee39'],
		['000000000000000000000000000000000000000000000000000000', '00000000000000000000000000000000000000000000000000000000000000000000000000000000']
	];
	var arrKey = presharedStrings(objPage_a);
	var arrOther = presharedStrings(objPage_a);
	var strUser = 'psk' + crypto.randomBytes(3).toString('hex');
	var strPassword = 'Shared' + crypto.randomBytes(4).toString('hex') + '!';
	var intBad = 0;
	var intI = 0;
	var strPhp = '';
	var strSessions = path.join(g_strSite, 'system', 'jsconnect', 'sessions');
	var strKeyFile = path.join(g_strSite, 'system', 'jsconnect', 'presharedkey.json');
	var objPskRequest = { metadata: [], command: 'jsconnect', parameters: [{ name: 'content', value: '{"method":"psk"}' }] };

	function reply(strText_a)
	{
		return objPage_a.jsconnectReply(true, strText_a);
	}

	function opens(objReply_a, arrStrings_a)
	{
		var arrMicro = objPage_a.jsconnectPresharedRom(arrStrings_a);

		return (objReply_a !== null) && (objPage_a.zschemeDecode(objPage_a.zbytesFromBase64(objReply_a.rom), objPage_a.jsconnectMicroScheme(), function() { return arrMicro; }) !== null);
	}

	console.log('pre-shared key');
	for (intI = 0; intI < arrVectors.length; intI++)
	{
		if (objPage_a.jsconnectBase62ToHex(arrVectors[intI][0]) !== arrVectors[intI][1]) { intBad++; }
	}
	check(intBad === 0, 'the page reads 54 base-62 characters as the nuget does: the value mod 16^80, 80 nibbles (4 vectors, one past 16^80)', intBad + ' wrong');
	strPhp = childProcess.execFileSync('php', ['-r', 'function getResponseJSON() { return ""; } $g_strServerSystemDir = ""; require "' + path.join(g_strRoot, 'inc-zoscii.php') + '"; require "' + path.join(g_strRoot, 'inc-jsconnect.php') + '"; $v = json_decode($argv[1], true); $b = 0; foreach ($v as $p) { if (jsconnectBase62ToHex($p[0]) !== $p[1]) { $b++; } } echo $b . "," . bin2hex(jsconnectPresharedRom(json_decode($argv[2], true)));', JSON.stringify(arrVectors), JSON.stringify(arrKey)]).toString();
	check(strPhp === '0,' + Buffer.from(objPage_a.jsconnectPresharedRom(arrKey)).toString('hex'), 'the server reads them the same, and makes the same 240-nibble key (120 bytes) from the three', strPhp.slice(0, 60));
	check((objPage_a.jsconnectPresharedRom(arrKey).length === 120) && (objPage_a.jsconnectBase62ToHex(arrKey[0].slice(1)) === '') && (objPage_a.jsconnectBase62ToHex(arrKey[0].slice(1) + '-') === '') && (objPage_a.jsconnectPresharedRom([arrKey[0], arrKey[1]]) === null), 'three strings make 120 bytes; 53 characters, a character that is not base-62, or two strings make nothing', '');

	fs.writeFileSync(strKeyFile, JSON.stringify({ keys: arrKey }));
	envSet(g_strSite, 'JSCONNECTPSK', 'TRUE');
	http.get({ host: '127.0.0.1', port: g_intPort, path: '/inc-jsconfig.php' }, function(objResponse_a)
	{
		var strConfig = '';
		objResponse_a.on('data', function(objChunk_a) { strConfig += objChunk_a; });
		objResponse_a.on('end', function()
		{
			check((strConfig.indexOf('"dh":true') > 0) && (strConfig.indexOf('"psk":true') > 0), 'the page is told both methods are offered (inc-jsconfig.php)', strConfig.slice(0, 200));

			objPage_a.jsconnectReset();
			objPage_a.g_objJsconnectMethod = { method: 'psk', micro: objPage_a.jsconnectPresharedRom(arrKey) };
			fs.readdirSync(strSessions).forEach(function(strFile_a) { fs.unlinkSync(path.join(strSessions, strFile_a)); });
			g_arrWire = [];
			objPage_a.jsconnectStart(function() { }, function(blnOk_a, strError_a)
			{
				var objSession = null;
				var strMicroHex = Buffer.from(objPage_a.jsconnectPresharedRom(arrKey)).toString('hex');

				check(blnOk_a && objPage_a.jsconnectActive(), 'a handshake with the server\'s pre-shared key completes', strError_a);
				check((g_arrWire.length === 2) && (g_arrWire[0].indexOf('psk') > 0) && (g_arrWire[0].indexOf('publics') < 0), 'one round trip, no Diffie-Hellman: the key replaces it', g_arrWire[0].slice(0, 120));
				check(!wireHas(arrKey[0]) && !wireHas(arrKey[1]) && !wireHas(arrKey[2]) && !wireHas(strMicroHex.slice(0, 32)), 'neither the key strings nor the key\'s nibbles crossed the wire', '');
				objSession = JSON.parse(fs.readFileSync(path.join(strSessions, fs.readdirSync(strSessions)[0]), 'utf8'));
				check(objSession.method === 'psk', 'the server\'s session says psk', JSON.stringify({ method: objSession.method }));
				send(objPage_a, 'register', [{ name: 'p1', value: strUser }, { name: 'p2', value: strPassword }, { name: 'p3', value: strPassword }], function(strOpened_a)
				{
					check((strOpened_a !== null) && (flat(strOpened_a).result === 0), 'register goes through sealed under the session the key made', strOpened_a ? flat(strOpened_a).error : '');
					send(objPage_a, 'login', [{ name: 'p1', value: strUser }, { name: 'p2', value: strPassword }], function(strOpened_a)
					{
						var objUser = null;
						var arrUsers = fs.readdirSync(path.join(g_strSite, 'users'));
						var intK = 0;

						for (intK = 0; intK < arrUsers.length; intK++)
						{
							if (/\.json$/.test(arrUsers[intK]))
							{
								try { if (JSON.parse(fs.readFileSync(path.join(g_strSite, 'users', arrUsers[intK]), 'utf8')).username === strUser) { objUser = JSON.parse(fs.readFileSync(path.join(g_strSite, 'users', arrUsers[intK]), 'utf8')); } } catch (objError) { }
							}
						}
						check((strOpened_a !== null) && (flat(strOpened_a).result === 0), 'login goes through sealed', strOpened_a ? flat(strOpened_a).error : '');
						check((objUser !== null) && objUser.connected && (objUser.connected.connection === 'psk'), 'the login is recorded as connected by psk', objUser ? JSON.stringify(objUser.connected) : 'no user file');
						check(!wireHas(strPassword) && !wireHas(strUser), 'the password and user name never crossed the wire in the clear', '');

						console.log('pre-shared key refusals');
						objPage_a.jsconnectPost(objPskRequest, function(blnOk_a, strText_a)
						{
							var objRead = reply(strText_a);

							check(opens(objRead.reply, arrKey) && !opens(objRead.reply, arrOther), 'the session ROM opens under the server\'s key and not under another', strText_a.slice(0, 120));
							fs.writeFileSync(strKeyFile, JSON.stringify({ keys: [arrKey[0], arrKey[1]] }));
							objPage_a.jsconnectPost(objPskRequest, function(blnOk_a, strText_a)
							{
								var objRead = reply(strText_a);

								check(objRead.refused && (objRead.error.indexOf('no usable pre-shared key') > 0), 'a server whose key file is not three good strings refuses, sealing nothing', strText_a.slice(0, 200));
								fs.unlinkSync(strKeyFile);
								objPage_a.jsconnectPost(objPskRequest, function(blnOk_a, strText_a)
								{
									var objRead = reply(strText_a);

									check(objRead.refused && (objRead.error.indexOf('no usable pre-shared key') > 0), 'so does a server with no key file', strText_a.slice(0, 200));
									fs.writeFileSync(strKeyFile, JSON.stringify({ keys: arrKey }));
									envSet(g_strSite, 'JSCONNECTPSK', 'FALSE');
									objPage_a.jsconnectPost(objPskRequest, function(blnOk_a, strText_a)
									{
										var objRead = reply(strText_a);

										check(objRead.refused && (objRead.error.indexOf('not accepted') > 0), 'with JSCONNECTPSK off, the pre-shared key is refused', strText_a.slice(0, 200));
										envSet(g_strSite, 'JSCONNECTPSK', 'TRUE');
										envSet(g_strSite, 'JSCONNECTDH', 'FALSE');
										objPage_a.jsconnectReset();
										objPage_a.g_objJsconnectMethod = null;
										g_objStorage = {};
										window.g_objCyborgShellConfig = { jsconnect: { enabled: true, exchanges: 4, dh: true, psk: false } };
										// a page told DH only (a stale page) meets a server that has turned DH off
										objPage_a.jsconnectStart(function() { }, function(blnOk_a, strError_a)
										{
											check(!blnOk_a && (strError_a.indexOf('Diffie-Hellman key exchange is not offered') >= 0), 'with JSCONNECTDH off, a Diffie-Hellman handshake is refused', strError_a);
											envSet(g_strSite, 'JSCONNECTDH', 'TRUE');
											objPage_a.g_objJsconnectMethod = null;
											window.g_objCyborgShellConfig = { jsconnect: { enabled: true, exchanges: 4, dh: false, psk: false } };
											objPage_a.jsconnectStart(function() { }, function(blnOk_a, strError_a)
											{
												check(!blnOk_a && (strError_a.indexOf('no way to secure') >= 0), 'a page told of neither method says so and does not handshake', strError_a);
												objPage_a.g_objJsconnectMethod = { method: 'psk', micro: objPage_a.jsconnectPresharedRom(arrKey) };
												objPage_a.jsconnectStart(function() { }, function(blnOk_a, strError_a)
												{
													check(blnOk_a, 'the pre-shared key connects again', strError_a);
													// the server forgets the session: the page makes it again with the same key, without asking
													fs.readdirSync(strSessions).forEach(function(strFile_a) { fs.unlinkSync(path.join(strSessions, strFile_a)); });
													send(objPage_a, 'about', [], function(strOpened_a)
													{
														check((strOpened_a === null) && !objPage_a.jsconnectActive(), 'a forgotten session is dropped by the page', '');
														objPage_a.jsconnectStart(function() { }, function(blnOk_a, strError_a)
														{
															var objSession = JSON.parse(fs.readFileSync(path.join(strSessions, fs.readdirSync(strSessions)[0]), 'utf8'));

															check(blnOk_a && (objSession.method === 'psk'), 'and made again with the same key, from the page\'s memory', strError_a);
															check(Object.keys(g_objStorage).length === 0, 'nothing of the key or the choice is in sessionStorage', JSON.stringify(Object.keys(g_objStorage)));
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
}

function finish()
{
	console.log('');
	console.log('jsconnect: ' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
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
