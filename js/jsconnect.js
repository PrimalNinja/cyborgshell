// jsconnect.js - the page's end of jsconnect (inc-jsconnect.php; the spec is docs/JSCONNECT.md): before the page
// talks to the server it runs a Diffie-Hellman handshake (as shipped 4 exchanges in the 2048-bit MODP group of RFC 3526,
// g = 2 - how many and in which group are jsconnectExchanges and jsconnectGroupBytes; the arithmetic in trits - js/trits.js), interleaves the shared secrets byte by byte into the micro ROM (1024 bytes for 4), and under that
// micro ROM (microBRICS - js/zoscii.js) receives a 128 KB session ROM from the server. From then on every request is
// sealed as BRICS under the session ROM (the command "s") and every response comes back the same way. Nothing the
// page says to the server after the handshake crosses the wire in the clear, whatever carries it.
// The session (id and ROM) is held in the page's memory and nowhere else - not sessionStorage, not localStorage, not
// a cookie - so nothing a browser keeps or restores can bring it back: every load of the page handshakes. A reply the
// page cannot open, or one that says "reset", drops it and the next request handshakes again.
// ES5; needs js/trits.js and js/zoscii.js loaded first. (c) 2026 Cyborg Unicorn Pty Ltd.

// the groups an exchange may be in: the prime's size in bytes -> the prime as hex. Each is a safe prime of the one form
// with 2 as its generator. The server's list is the same (jsconnectGroupPrimes in inc-jsconnect.php)
//   32 - 256 bits: 2^256 - 2^192 - 1 + 2^64 * ([2^126 pi] + 3220), the form of the groups below at this size
//   64 - 512 bits: 2^512 - 2^448 - 1 + 2^64 * ([2^382 pi] + 131), the same form
//   128 - 1024 bits: the second Oakley group of RFC 2409
//   256 - 2048 bits: group 14 of RFC 3526
//   384 - 3072 bits: group 15 of RFC 3526
//   512 - 4096 bits: group 16 of RFC 3526
var JSCONNECT_GROUP_PRIMES = {
	32: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc2964ffffffffffffffff',
	64: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a439dffffffffffffffff',
	128: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece65381ffffffffffffffff',
	256: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aacaa68ffffffffffffffff',
	384: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200cbbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a93ad2caffffffffffffffff',
	512: 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200cbbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a92108011a723c12a787e6d788719a10bdba5b2699c327186af4e23c1a946834b6150bda2583e9ca2ad44ce8dbbbc2db04de8ef92e8efc141fbecaa6287c59474e6bc05d99b2964fa090c3a2233ba186515be7ed1f612970cee2d7afb81bdd762170481cd0069127d5b05aa993b4ea988d8fddc186ffb7dc90a6c08f4df435c934063199ffffffffffffffff'
};
var JSCONNECT_GROUP_BYTES_DEFAULT = 256;	// the group used when the page's settings name none (or one that is not in the list)
var JSCONNECT_EXCHANGES_DEFAULT = 4;
var JSCONNECT_EXCHANGES_MAX = 256;
var JSCONNECT_PRIVATE_TRITBYTES = 32;		// a private exponent: 32 trit bytes, 160 trits, about 253 bits
var JSCONNECT_STORAGEKEY = 'jsconnect';	// where earlier versions kept the session: only ever removed now

var g_objJsconnect = null;			// { session: id, rom: the loaded 128 KB ROM (zromLoad), seq: next sequence number }
var g_arrJsconnectPrime = null;		// the prime as trit bytes, made once
var g_intJsconnectPrimeBytes = 0;	// the group that prime is of
var g_blnJsconnectBusy = false;		// a handshake in progress (callers queue on it)
var g_arrJsconnectWaiting = [];

// true when requests are being sealed
function jsconnectActive()
{
	return (g_objJsconnect !== null);
}

// how many exchanges a handshake makes: the page's settings (g_objCyborgShellConfig.jsconnect.exchanges, which the
// server writes from its own "exchanges"), 1 to JSCONNECT_EXCHANGES_MAX
function jsconnectExchanges()
{
	var intResult = JSCONNECT_EXCHANGES_DEFAULT;
	var objConfig = (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.jsconnect) ? window.g_objCyborgShellConfig.jsconnect : null;

	if ((objConfig !== null) && (typeof objConfig.exchanges === 'number') && (objConfig.exchanges >= 1) && (objConfig.exchanges <= JSCONNECT_EXCHANGES_MAX))
	{
		intResult = Math.floor(objConfig.exchanges);
	}

	return intResult;
}

// the trits of a hex string
function jsconnectFromHex(strHex_a)
{
	return tritFromOctets(Array.prototype.slice.call(zbytesFromHex(((strHex_a.length % 2) === 1) ? ('0' + strHex_a) : strHex_a)));
}

// the size of the group each exchange is in, in bytes: the page's settings (g_objCyborgShellConfig.jsconnect.groupbytes,
// which the server writes from its own "groupbytes") when the list has it. A shared secret is this many bytes
function jsconnectGroupBytes()
{
	var intResult = JSCONNECT_GROUP_BYTES_DEFAULT;
	var objConfig = (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.jsconnect) ? window.g_objCyborgShellConfig.jsconnect : null;

	if ((objConfig !== null) && (typeof objConfig.groupbytes === 'number') && JSCONNECT_GROUP_PRIMES.hasOwnProperty(String(objConfig.groupbytes)))
	{
		intResult = objConfig.groupbytes;
	}

	return intResult;
}

// the micro ROM: the shared secrets interleaved byte by byte - byte 0 of each secret in turn, then byte 1 of each, and
// so on - so all of every secret is used: N secrets of 256 bytes make N * 256 bytes (1024 for the 4 as shipped), and
// any 256 nibbles a block of microBRICS2 addresses hold the same share of each secret
function jsconnectMicroRom(arrSecrets_a)
{
	var intBytes = jsconnectGroupBytes();
	var arrResult = zbytesAlloc(intBytes * arrSecrets_a.length);
	var intI = 0;
	var intJ = 0;

	for (intJ = 0; intJ < intBytes; intJ++)
	{
		for (intI = 0; intI < arrSecrets_a.length; intI++)
		{
			arrResult[(intJ * arrSecrets_a.length) + intI] = arrSecrets_a[intI][intJ];
		}
	}

	return arrResult;
}

function jsconnectMicroScheme()
{
	return { STEPS: [{ ENCODING: ZSCHEME_ENCODING_MICROBRICS2, ROMS: ['dh'], INTEGRITY: ZSCHEME_INTEGRITY_ROLLINGHASH }] };
}

// a POST of the request JSON (the page's own transport, without sealing), the response text to the callback
function jsconnectPost(objRequest_a, cb_a)
{
	var objXHR = new XMLHttpRequest();

	objXHR.open('POST', window.location.pathname, true);
	objXHR.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
	objXHR.onload = function() { cb_a((objXHR.status >= 200) && (objXHR.status < 300), objXHR.responseText); };
	objXHR.onerror = function() { cb_a(false, ''); };
	objXHR.send(JSON.stringify(objRequest_a));
}

// the prime as trit bytes
function jsconnectPrime()
{
	var intBytes = jsconnectGroupBytes();

	if ((g_arrJsconnectPrime === null) || (g_intJsconnectPrimeBytes !== intBytes))
	{
		g_arrJsconnectPrime = jsconnectFromHex(JSCONNECT_GROUP_PRIMES[intBytes]);
		g_intJsconnectPrimeBytes = intBytes;
	}

	return g_arrJsconnectPrime;
}

// the session forgotten: the next jsconnectStart handshakes again (and a session an earlier version left in
// sessionStorage is taken out)
function jsconnectReset()
{
	g_objJsconnect = null;
	try { window.sessionStorage.removeItem(JSCONNECT_STORAGEKEY); } catch (objError) { }
}

// the ordinary request JSON ({metadata, command, parameters}) as the sealed request to send in its place
function jsconnectSeal(objRequest_a)
{
	var objInner = { seq: g_objJsconnect.seq, metadata: objRequest_a.metadata, command: objRequest_a.command, parameters: objRequest_a.parameters };
	var arrSealed = null;

	g_objJsconnect.seq++;
	arrSealed = zschemeEncode(zbytesFromString(JSON.stringify(objInner)), jsconnectSessionScheme(), function(strId_a) { return g_objJsconnect.rom.data; });

	return { metadata: [], command: 's', parameters: [{ name: 'session', value: g_objJsconnect.session }, { name: 'content', value: zbytesToBase64(arrSealed) }] };
}

// a shared secret as the group's bytes, big-endian, zero padded
function jsconnectSecretBytes(arrTrits_a)
{
	var arrBytes = tritToOctets(arrTrits_a);
	var intBytes = jsconnectGroupBytes();
	var arrResult = zbytesAlloc(intBytes);
	var intI = 0;

	for (intI = 0; intI < arrBytes.length; intI++) { arrResult[intBytes - arrBytes.length + intI] = arrBytes[intI]; }

	return arrResult;
}

function jsconnectSessionScheme()
{
	// rolling hash + microBRICS2 + BRICS2, both under the session ROM: each takes its own ROM from a position in it drawn per message
	return { STEPS: [{ ENCODING: ZSCHEME_ENCODING_MICROBRICS2, ROMS: ['session'], INTEGRITY: ZSCHEME_INTEGRITY_ROLLINGHASH }, { ENCODING: ZSCHEME_ENCODING_BRICS2, ROMS: ['session'], INTEGRITY: ZSCHEME_INTEGRITY_NONE }] };
}

// the session ready: the one this page already made, else by a handshake. fnStatus_a(text) hears progress;
// cb_a(blnOk, strError) when done. Several callers while a handshake runs all hear its outcome
function jsconnectStart(fnStatus_a, cb_a)
{
	var intExchanges = jsconnectExchanges();
	var arrPrivates = [];
	var arrPublics = [];
	var arrSecrets = [];
	var intStep = 0;
	var fnStatus = fnStatus_a || function() { };

	function finish(blnOk_a, strError_a)
	{
		var arrWaiting = g_arrJsconnectWaiting;
		var intI = 0;

		g_blnJsconnectBusy = false;
		g_arrJsconnectWaiting = [];
		for (intI = 0; intI < arrWaiting.length; intI++) { arrWaiting[intI](blnOk_a, strError_a); }
	}

	// the public values, one per timer tick so the page can show progress between the powers
	function nextPublic()
	{
		if (intStep < intExchanges)
		{
			fnStatus('Securing the connection... ' + (intStep + 1) + '/' + (intExchanges * 2));
			window.setTimeout(function()
			{
				arrPrivates.push(tritRandom(JSCONNECT_PRIVATE_TRITBYTES, zrngBytes));
				arrPublics.push(zbytesToHex(tritToOctets(tritModExp([2], arrPrivates[intStep], jsconnectPrime()))));
				intStep++;
				nextPublic();
			}, 10);
		}
		else
		{
			jsconnectPost({ metadata: [], command: 'jsconnect', parameters: [{ name: 'content', value: JSON.stringify({ publics: arrPublics }) }] }, function(blnOk_a, strText_a)
			{
				var objResponse = null;
				var objReply = null;
				var strError = '';
				var intI = 0;

				try { objResponse = blnOk_a ? JSON.parse(strText_a) : null; } catch (objError) { objResponse = null; }
				if (objResponse === null)
				{
					strError = 'the server did not answer the handshake';
				}
				else if (objResponse.result !== 0)
				{
					for (intI = 0; intI < (objResponse.metadata || []).length; intI++)
					{
						if (objResponse.metadata[intI].name === 'error') { strError = objResponse.metadata[intI].value; }
					}
					strError = strError || 'the handshake was refused';
				}
				else
				{
					try { objReply = JSON.parse(objResponse.results[0]); } catch (objError) { objReply = null; }
					if ((objReply === null) || !objReply.publics || (objReply.publics.length !== intExchanges) || !objReply.session || !objReply.rom)
					{
						strError = 'the handshake reply is not as expected';
					}
				}
				if (strError.length > 0)
				{
					if (strError.indexOf('retry') >= 0)
					{
						// the odd micro ROM missing a nibble: once more with fresh values
						intStep = 0;
						arrPrivates = [];
						arrPublics = [];
						nextPublic();
					}
					else
					{
						finish(false, strError);
					}
				}
				else
				{
					intStep = 0;
					nextSecret(objReply);
				}
			});
		}
	}

	// the shared secrets, one per tick, then the session ROM opened under the micro ROM
	function nextSecret(objReply_a)
	{
		var arrMicro = null;
		var arrRom = null;

		if (intStep < intExchanges)
		{
			fnStatus('Securing the connection... ' + (intExchanges + intStep + 1) + '/' + (intExchanges * 2));
			window.setTimeout(function()
			{
				arrSecrets.push(jsconnectSecretBytes(tritModExp(jsconnectFromHex(objReply_a.publics[intStep]), arrPrivates[intStep], jsconnectPrime())));
				intStep++;
				nextSecret(objReply_a);
			}, 10);
		}
		else
		{
			arrMicro = jsconnectMicroRom(arrSecrets);
			arrRom = zschemeDecode(zbytesFromBase64(objReply_a.rom), jsconnectMicroScheme(), function(strId_a) { return arrMicro; });
			if (arrRom === null)
			{
				finish(false, 'the session ROM did not open (' + g_strZSchemeError + ')');
			}
			else
			{
				g_objJsconnect = { session: objReply_a.session, rom: zromLoad(arrRom), seq: 1 };
				fnStatus('');
				finish(true, '');
			}
		}
	}

	g_arrJsconnectWaiting.push(cb_a || function() { });
	if (g_objJsconnect !== null)
	{
		finish(true, '');
	}
	else if (!g_blnJsconnectBusy)
	{
		g_blnJsconnectBusy = true;
		// nothing is read back from the browser's storage: a session an earlier version left there is taken out
		try { window.sessionStorage.removeItem(JSCONNECT_STORAGEKEY); } catch (objError) { }
		nextPublic();
	}
}

// a sealed response text opened: the ordinary response text it carries, or null (the session is then dropped, so
// the next request handshakes again). A plain response (no "sealed") passes through as it is; one carrying
// metadata jsconnect "reset" drops the session too
function jsconnectUnseal(strResponse_a)
{
	var strResult = null;
	var objResponse = null;
	var arrInner = null;
	var objInner = null;
	var intI = 0;
	var blnReset = false;

	try { objResponse = JSON.parse(strResponse_a); } catch (objError) { objResponse = null; }
	if ((objResponse !== null) && (typeof objResponse.sealed === 'string') && (g_objJsconnect !== null))
	{
		arrInner = zschemeDecode(zbytesFromBase64(objResponse.sealed), jsconnectSessionScheme(), function(strId_a) { return g_objJsconnect.rom.data; });
		try { objInner = (arrInner !== null) ? JSON.parse(zbytesToString(arrInner)) : null; } catch (objError) { objInner = null; }
		if ((objInner !== null) && (typeof objInner.response === 'string'))
		{
			strResult = objInner.response;
		}
		else
		{
			blnReset = true;
		}
	}
	else if (objResponse !== null)
	{
		strResult = strResponse_a;
		for (intI = 0; intI < (objResponse.metadata || []).length; intI++)
		{
			if ((objResponse.metadata[intI].name === 'jsconnect') && (objResponse.metadata[intI].value === 'reset')) { blnReset = true; }
		}
	}
	if (blnReset)
	{
		jsconnectReset();
		strResult = null;
	}

	return strResult;
}
