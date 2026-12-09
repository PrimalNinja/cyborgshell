// jsconnect.js - the page's end of jsconnect (inc-jsconnect.php; the spec is docs/JSCONNECT.md): before the page
// talks to the server it runs a Diffie-Hellman handshake (as shipped 4 exchanges in the 2048-bit MODP group of RFC 3526,
// g = 2 - how many and in which group are jsconnectExchanges and jsconnectGroupBytes; the arithmetic in trits - js/trits.js), interleaves the shared secrets byte by byte into the micro ROM (1024 bytes for 4), and under that
// micro ROM (microBRICS - js/zoscii.js) receives a 128 KB session ROM from the server. From then on every request is
// sealed as BRICS under the session ROM (the command "s") and every response comes back the same way. Nothing the
// page says to the server after the handshake crosses the wire in the clear, whatever carries it.
// Where the server offers a pre-shared key as well (g_objCyborgShellConfig.jsconnect.psk), the page's user chooses,
// explicitly, on a small form of jsconnect's own: Diffie-Hellman key exchange as above, or the pre-shared key - three
// strings of 54 base-62 characters (the nuget's MicroZOSCII.FromBase62: 80 nibbles each, 240 in all, 120 bytes) typed,
// or a JSON file {"keys": [the three strings]} browsed to. The key simply replaces the Diffie-Hellman: it is the micro
// ROM the session ROM comes sealed under, and nothing else differs. A key other than the server's does not open it.
// The choice and the key are kept in the page's memory only, so a session the server drops is made again the same way
// without asking.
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
var JSCONNECT_BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';	// the nuget's base-62 digits, in its order
var JSCONNECT_PSK_CHARS = 54;			// a pre-shared key string: 54 base-62 characters
var JSCONNECT_PSK_NIBBLES = 80;			// ... which make 80 nibbles (the value mod 16^80, as the nuget's Base62ChunkToHex)
var JSCONNECT_PSK_STRINGS = 3;			// three strings make the pre-shared key: 240 nibbles, 120 bytes

var g_objJsconnect = null;			// { session: id, rom: the loaded 128 KB ROM (zromLoad), seq: next sequence number }
var g_arrJsconnectPrime = null;		// three pre-shared key strings as the micro ROM: their nibbles in order (the nuget's MicroZOSCII.FromBase62), 120
// bytes; null when there are not three good strings
function jsconnectPresharedRom(arrStrings_a)
{
	var arrResult = null;
	var strHex = '';
	var strChunk = '';
	var blnOk = (Object.prototype.toString.call(arrStrings_a) === '[object Array]') && (arrStrings_a.length === JSCONNECT_PSK_STRINGS);
	var intI = 0;

	for (intI = 0; blnOk && (intI < JSCONNECT_PSK_STRINGS); intI++)
	{
		strChunk = jsconnectBase62ToHex(arrStrings_a[intI]);
		blnOk = (strChunk.length === JSCONNECT_PSK_NIBBLES);
		strHex = strHex + strChunk;
	}
	if (blnOk)
	{
		arrResult = zbytesFromHex(strHex);
	}

	return arrResult;
}

// the prime as trit bytes, made once
var g_intJsconnectPrimeBytes = 0;	// the group that prime is of
var g_blnJsconnectBusy = false;		// a handshake in progress (callers queue on it)
var g_arrJsconnectWaiting = [];
var g_objJsconnectMethod = null;	// how this page connects, chosen once: { method: 'dh', micro: null } or { method: 'psk', micro: the 120-byte micro ROM of the key } - page memory only
var g_intJsconnectChoices = 0;		// choice forms made, so each has a radio group of its own

// true when requests are being sealed
function jsconnectActive()
{
	return (g_objJsconnect !== null);
}

// a pre-shared key string as the nuget's MicroZOSCII.Base62ChunkToHex makes it: the 54 base-62 characters read as one
// number, most significant first, written as 80 hex nibbles (the value mod 16^80, zero padded); '' when it is not 54
// characters all of them base-62 digits
function jsconnectBase62ToHex(strBase62_a)
{
	var strResult = '';
	var arrNibbles = [];
	var blnOk = (typeof strBase62_a === 'string') && (strBase62_a.length === JSCONNECT_PSK_CHARS);
	var intI = 0;
	var intJ = 0;
	var intDigit = 0;
	var intValue = 0;

	for (intI = 0; intI < JSCONNECT_PSK_NIBBLES; intI++)
	{
		arrNibbles.push(0);
	}
	for (intI = 0; blnOk && (intI < JSCONNECT_PSK_CHARS); intI++)
	{
		intDigit = JSCONNECT_BASE62.indexOf(strBase62_a.charAt(intI));
		if (intDigit < 0)
		{
			blnOk = false;
		}
		else
		{
			// the number so far times 62, plus the digit, nibble by nibble from the least significant; what carries past
			// the 80th nibble is dropped (mod 16^80)
			for (intJ = JSCONNECT_PSK_NIBBLES - 1; intJ >= 0; intJ--)
			{
				intValue = (arrNibbles[intJ] * 62) + intDigit;
				arrNibbles[intJ] = intValue & 0x0F;
				intDigit = intValue >> 4;
			}
		}
	}
	if (blnOk)
	{
		for (intI = 0; intI < JSCONNECT_PSK_NIBBLES; intI++)
		{
			strResult = strResult + arrNibbles[intI].toString(16);
		}
	}

	return strResult;
}

// the look of the choice before any style sheet has arrived (a page whose assets come sealed): a card of its own, put
// in the page's head once, the first time the card is shown. Its rules are for the gs-jsconnectcard* classes only, so
// they touch nothing else on the page
var JSCONNECT_CARDSTYLE =
	'.gs-jsconnectcard { position: fixed; left: 0; right: 0; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; z-index: 100000; font-family: monospace; background: radial-gradient(ellipse at 30% 20%, rgba(0, 229, 255, 0.10), transparent 55%), radial-gradient(ellipse at 80% 80%, rgba(255, 215, 0, 0.10), transparent 50%), #04070f; }\n' +
	'.gs-jsconnectcard .gs-jsconnectpanel { width: 460px; max-width: calc(100% - 32px); max-height: calc(100% - 24px); overflow: auto; box-sizing: border-box; padding: 22px 24px; display: flex; flex-direction: column; gap: 10px; background: rgba(0, 0, 0, 0.55); border: 1px solid rgba(0, 229, 255, 0.55); border-radius: 14px; box-shadow: 0 0 24px rgba(0, 229, 255, 0.18), inset 0 0 40px rgba(0, 0, 0, 0.5); color: #FFD700; }\n' +
	'.gs-jsconnectcard .gs-jsconnecttitle { font-size: 22px; font-weight: bold; letter-spacing: 2px; text-align: center; text-shadow: 0 0 10px rgba(255, 215, 0, 0.5); margin-bottom: 4px; }\n' +
	'.gs-jsconnectcard .gs-jsconnectoption { display: flex; gap: 8px; align-items: center; padding: 10px 12px; border: 1px solid rgba(255, 215, 0, 0.35); border-radius: 8px; color: #FFD700; cursor: pointer; font-size: 14px; }\n' +
	'.gs-jsconnectcard .gs-jsconnectinput { box-sizing: border-box; width: 100%; padding: 10px 12px; background: rgba(0, 0, 0, 0.6); border: 1px solid rgba(0, 229, 255, 0.4); border-radius: 8px; color: #fff; font-family: monospace; font-size: 13px; outline: none; }\n' +
	'.gs-jsconnectcard .gs-jsconnectinput:focus { border-color: #00E5FF; box-shadow: 0 0 8px rgba(0, 229, 255, 0.4); }\n' +
	'.gs-jsconnectcard .gs-jsconnectinput:disabled { opacity: 0.4; }\n' +
	'.gs-jsconnectcard .gs-jsconnectslot { box-sizing: border-box; min-height: 52px; padding: 10px; display: flex; align-items: center; justify-content: center; text-align: center; border: 1px dashed rgba(0, 229, 255, 0.6); border-radius: 8px; background: rgba(0, 0, 0, 0.45); color: #cdefff; font-size: 12px; cursor: pointer; }\n' +
	'.gs-jsconnectcard .gs-jsconnectfile { display: none; }\n' +
	'.gs-jsconnectcard .gs-jsconnectdim { opacity: 0.4; cursor: default; }\n' +
	'.gs-jsconnectcard .gs-jsconnectbutton { padding: 10px 12px; background: #FFD700; color: #000; border: 0; border-radius: 8px; font-family: monospace; font-weight: bold; font-size: 14px; cursor: pointer; }\n' +
	'.gs-jsconnectcard .gs-jsconnectbutton:disabled { opacity: 0.4; cursor: default; }\n' +
	'.gs-jsconnectcard .gs-jsconnecthint { font-size: 11px; color: #9ab; text-align: center; }\n' +
	'.gs-jsconnectcard .gs-jsconnecterror { min-height: 18px; font-size: 13px; text-align: center; color: #ff6b6b; }\n';

// the page's user asked how to secure the connection: Diffie-Hellman key exchange, or the pre-shared key typed (three
// strings of 54 base-62 characters) or given as a file (a JSON file {"keys": [the three strings]}, browsed to or
// dropped). Where the page already has a terminal (an element with the id ge-clioutput, CyborgShell's output) it is
// asked there, as lines under its output (the gs-jsconnectline classes, styled by the page); otherwise as a card
// over the page, styled by JSCONNECT_CARDSTYLE. It goes when Connect is pressed with a good choice, and cb_a(the
// method: { method, micro }) hears it. A method this server does not offer is dimmed. strError_a, when not '', is shown
// (why it is asked again). Its elements are found by their ge- classes within it, so nothing depends on there being
// only one
function jsconnectChoice(strError_a, cb_a)
{
	var objMethods = jsconnectMethods();
	var objTerminal = document.getElementById('ge-clioutput');
	var objForm = document.createElement('div');
	var objStyle = null;
	var strGroup = '';
	var strHTML = '';
	var intI = 0;

	// the element of the form with that ge- class
	function element(strClass_a)
	{
		return objForm.getElementsByClassName(strClass_a)[0];
	}

	// what can be used now: Connect once a method is chosen, the keys and the file only for the pre-shared key
	function dim()
	{
		var blnPsk = element('ge-psk').checked;

		for (intI = 1; intI <= JSCONNECT_PSK_STRINGS; intI++)
		{
			element('ge-key' + intI).disabled = !blnPsk;
		}
		element('ge-keyfile').disabled = !blnPsk;
		element('ge-keyslot').className = 'ge-keyslot gs-jsconnectslot' + (blnPsk ? '' : ' gs-jsconnectdim');
		element('ge-connect').disabled = !(blnPsk || element('ge-dh').checked);
	}

	function error(strText_a)
	{
		element('ge-error').textContent = strText_a;
	}

	// a key file read into the three boxes
	function keyFile(objFile_a)
	{
		var objReader = new FileReader();

		objReader.onload = function()
		{
			var objKeys = null;

			try { objKeys = JSON.parse(String(objReader.result)); } catch (objError) { objKeys = null; }
			if ((objKeys !== null) && (Object.prototype.toString.call(objKeys.keys) === '[object Array]') && (objKeys.keys.length === JSCONNECT_PSK_STRINGS))
			{
				for (intI = 1; intI <= JSCONNECT_PSK_STRINGS; intI++)
				{
					element('ge-key' + intI).value = String(objKeys.keys[intI - 1]);
				}
				error('');
			}
			else
			{
				error('That file is not a pre-shared key file: it should be JSON with "keys", a list of ' + JSCONNECT_PSK_STRINGS + ' strings.');
			}
		};
		objReader.onerror = function()
		{
			error('That file could not be read.');
		};
		objReader.readAsText(objFile_a);
	}

	function Connect_onClick(objThis_a, objElement_a, objEvent_a)
	{
		var arrStrings = [];
		var arrMicro = null;
		var objMethod = null;
		var strBad = '';

		if (element('ge-dh').checked)
		{
			objMethod = { method: 'dh', micro: null };
		}
		else if (element('ge-psk').checked)
		{
			for (intI = 1; intI <= JSCONNECT_PSK_STRINGS; intI++)
			{
				// spaces and line breaks a key picks up when copied are not part of it
				arrStrings.push(element('ge-key' + intI).value.replace(/\s+/g, ''));
				if ((strBad.length === 0) && (jsconnectBase62ToHex(arrStrings[intI - 1]).length !== JSCONNECT_PSK_NIBBLES))
				{
					strBad = 'Key ' + intI + ' is not ' + JSCONNECT_PSK_CHARS + ' base-62 characters (0-9, A-Z, a-z): it has ' + arrStrings[intI - 1].length + '.';
				}
			}
			arrMicro = (strBad.length === 0) ? jsconnectPresharedRom(arrStrings) : null;
			if ((strBad.length === 0) && !jsconnectMicroRomHolds(arrMicro))
			{
				strBad = 'This key lacks one of the sixteen nibble values, so it cannot carry the connection. Use another key.';
			}
			if (strBad.length === 0)
			{
				objMethod = { method: 'psk', micro: arrMicro };
			}
		}
		if (objMethod === null)
		{
			error(strBad);
		}
		else
		{
			objForm.parentNode.removeChild(objForm);
			cb_a(objMethod);
		}
	}

	function KeyFile_onChange(objThis_a, objElement_a, objEvent_a)
	{
		if (element('ge-keyfile').files && (element('ge-keyfile').files.length > 0))
		{
			keyFile(element('ge-keyfile').files[0]);
		}
	}

	function KeySlot_onDragOver(objThis_a, objElement_a, objEvent_a)
	{
		objEvent_a.preventDefault();
	}

	function KeySlot_onDrop(objThis_a, objElement_a, objEvent_a)
	{
		objEvent_a.preventDefault();
		if (element('ge-psk').checked && objEvent_a.dataTransfer && objEvent_a.dataTransfer.files && (objEvent_a.dataTransfer.files.length > 0))
		{
			keyFile(objEvent_a.dataTransfer.files[0]);
		}
	}

	function Method_onClick(objThis_a, objElement_a, objEvent_a)
	{
		error('');
		dim();
	}

	g_intJsconnectChoices++;
	strGroup = 'ge-jsconnectmethod' + g_intJsconnectChoices;
	strHTML =
		'<div class="gs-jsconnecttitle">' + ((objTerminal === null) ? 'Secure connection' : 'How should this connection be secured?') + '</div>' +
		'<label class="gs-jsconnectoption"><input type="radio" name="' + strGroup + '" class="ge-dh" value="dh"> Diffie-Hellman key exchange</label>' +
		'<label class="gs-jsconnectoption"><input type="radio" name="' + strGroup + '" class="ge-psk" value="psk"> Pre-shared key</label>' +
		'<input type="text" class="ge-key1 gs-jsconnectinput" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Key 1 (54 characters)">' +
		'<input type="text" class="ge-key2 gs-jsconnectinput" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Key 2 (54 characters)">' +
		'<input type="text" class="ge-key3 gs-jsconnectinput" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Key 3 (54 characters)">' +
		'<label class="ge-keyslot gs-jsconnectslot">Key file: drop it here, or click<input type="file" class="ge-keyfile gs-jsconnectfile" accept=".json,application/json"></label>' +
		'<button type="button" class="ge-connect gs-jsconnectbutton">Connect</button>' +
		'<div class="ge-error gs-jsconnecterror"></div>';
	if (objTerminal === null)
	{
		if (!document.getElementById('ge-jsconnectstyle'))
		{
			objStyle = document.createElement('style');
			objStyle.id = 'ge-jsconnectstyle';
			objStyle.appendChild(document.createTextNode(JSCONNECT_CARDSTYLE));
			document.head.appendChild(objStyle);
		}
		objForm.className = 'ge-jsconnectchoice gs-jsconnectcard';
		objForm.innerHTML = '<div class="gs-jsconnectpanel">' + strHTML + '<div class="gs-jsconnecthint">The pre-shared key is the three strings you were given, or their key file. It never leaves this computer.</div></div>';
		document.body.appendChild(objForm);
	}
	else
	{
		// right after the terminal's output, not inside it: a terminal that redraws its output (CyborgShell's does, line by
		// line) would take the choice with it
		objForm.className = 'ge-jsconnectchoice gs-jsconnectline';
		objForm.innerHTML = strHTML;
		objTerminal.parentNode.insertBefore(objForm, objTerminal.nextSibling);
		if (objForm.scrollIntoView) { objForm.scrollIntoView(false); }
	}
	element('ge-dh').disabled = !objMethods.dh;
	element('ge-psk').disabled = !objMethods.psk;
	element('ge-dh').addEventListener('click', function(objEvent_a) { Method_onClick(this, element('ge-dh'), objEvent_a); });
	element('ge-psk').addEventListener('click', function(objEvent_a) { Method_onClick(this, element('ge-psk'), objEvent_a); });
	element('ge-keyfile').addEventListener('change', function(objEvent_a) { KeyFile_onChange(this, element('ge-keyfile'), objEvent_a); });
	element('ge-keyslot').addEventListener('dragover', function(objEvent_a) { KeySlot_onDragOver(this, element('ge-keyslot'), objEvent_a); });
	element('ge-keyslot').addEventListener('drop', function(objEvent_a) { KeySlot_onDrop(this, element('ge-keyslot'), objEvent_a); });
	element('ge-connect').addEventListener('click', function(objEvent_a) { Connect_onClick(this, element('ge-connect'), objEvent_a); });
	error(strError_a || '');
	dim();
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

// the ways this server lets the page connect (g_objCyborgShellConfig.jsconnect.dh and .psk, which the server writes
// from inc-env.php's JSCONNECTDH and JSCONNECTPSK): { dh, psk }; absent = Diffie-Hellman only
function jsconnectMethods()
{
	var objConfig = (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.jsconnect) ? window.g_objCyborgShellConfig.jsconnect : null;
	var objResult = { dh: true, psk: false };

	if (objConfig !== null)
	{
		objResult.dh = (objConfig.dh !== false);
		objResult.psk = (objConfig.psk === true);
	}

	return objResult;
}

// true when a micro ROM can carry microBRICS2: every nibble value has a place in its first 256 nibbles (where the
// headers address)
function jsconnectMicroRomHolds(arrMicro_a)
{
	var blnResult = (arrMicro_a !== null);
	var objMicro = blnResult ? zmicroRomLoad(arrMicro_a, 512) : null;
	var intJ = 0;

	for (intJ = 0; blnResult && (intJ < 16); intJ++)
	{
		blnResult = (objMicro.positions[intJ].length > 0) && (objMicro.positions[intJ][0] < 256);
	}

	return blnResult;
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

// a handshake's reply read: { reply: the object it carries, error: '' or why not, refused: the server answered and
// said no (as against not answering) }
function jsconnectReply(blnOk_a, strText_a)
{
	var objResult = { reply: null, error: '', refused: false };
	var objResponse = null;
	var intI = 0;

	try { objResponse = blnOk_a ? JSON.parse(strText_a) : null; } catch (objError) { objResponse = null; }
	if (objResponse === null)
	{
		objResult.error = 'the server did not answer the handshake';
	}
	else if (objResponse.result !== 0)
	{
		for (intI = 0; intI < (objResponse.metadata || []).length; intI++)
		{
			if (objResponse.metadata[intI].name === 'error') { objResult.error = objResponse.metadata[intI].value; }
		}
		objResult.error = objResult.error || 'the handshake was refused';
		objResult.refused = true;
	}
	else
	{
		try { objResult.reply = JSON.parse(objResponse.results[0]); } catch (objError) { objResult.reply = null; }
		if ((objResult.reply === null) || !objResult.reply.session || !objResult.reply.rom)
		{
			objResult.reply = null;
			objResult.error = 'the handshake reply is not as expected';
		}
	}

	return objResult;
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

// the session ready: the one this page already made, else by a handshake - by the method chosen earlier in this page,
// else the one the page's user chooses (jsconnectChoice, when the server offers pre-shared keys), else Diffie-Hellman.
// fnStatus_a(text) hears progress; cb_a(blnOk, strError) when done. Several callers while a handshake runs all hear
// its outcome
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

	// the method settled, then its handshake. strError_a, when not '', is why the user is asked again
	function begin(strError_a)
	{
		var objMethods = jsconnectMethods();

		if (g_objJsconnectMethod !== null)
		{
			handshake();
		}
		else if (objMethods.psk)
		{
			jsconnectChoice(strError_a, function(objMethod_a)
			{
				g_objJsconnectMethod = objMethod_a;
				handshake();
			});
		}
		else if (objMethods.dh)
		{
			g_objJsconnectMethod = { method: 'dh', micro: null };
			handshake();
		}
		else
		{
			finish(false, 'this server offers no way to secure the connection');
		}
	}

	function handshake()
	{
		if (g_objJsconnectMethod.method === 'psk')
		{
			preshared();
		}
		else
		{
			intStep = 0;
			arrPrivates = [];
			arrPublics = [];
			arrSecrets = [];
			nextPublic();
		}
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
			jsconnectPost({ metadata: [], command: 'jsconnect', parameters: [{ name: 'content', value: JSON.stringify({ method: 'dh', publics: arrPublics }) }] }, function(blnOk_a, strText_a)
			{
				var objRead = jsconnectReply(blnOk_a, strText_a);

				if ((objRead.reply !== null) && (!objRead.reply.publics || (objRead.reply.publics.length !== intExchanges)))
				{
					objRead.reply = null;
					objRead.error = 'the handshake reply is not as expected';
				}
				if (objRead.reply === null)
				{
					if (objRead.error.indexOf('retry') >= 0)
					{
						// the odd micro ROM missing a nibble: once more with fresh values
						handshake();
					}
					else
					{
						finish(false, objRead.error);
					}
				}
				else
				{
					intStep = 0;
					nextSecret(objRead.reply);
				}
			});
		}
	}

	// the shared secrets, one per tick, then the session ROM opened under the micro ROM
	function nextSecret(objReply_a)
	{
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
			opened(objReply_a, jsconnectMicroRom(arrSecrets), null);
		}
	}

	// the session ROM opened under the micro ROM: the page's session from then on. fnClosed_a (or null) is what
	// happens when it does not open; by default the handshake fails
	function opened(objReply_a, arrMicro_a, fnClosed_a)
	{
		var arrRom = zschemeDecode(zbytesFromBase64(objReply_a.rom), jsconnectMicroScheme(), function(strId_a) { return arrMicro_a; });

		if ((arrRom === null) && (fnClosed_a !== null))
		{
			fnClosed_a();
		}
		else if (arrRom === null)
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

	// the pre-shared key handshake: the key replaces the Diffie-Hellman - the session ROM comes sealed under it. A
	// server that takes none, or a key other than the server's (the ROM does not open), puts the choice to the user
	// again, saying why
	function preshared()
	{
		var arrMicro = g_objJsconnectMethod.micro;

		fnStatus('Securing the connection with the pre-shared key...');
		jsconnectPost({ metadata: [], command: 'jsconnect', parameters: [{ name: 'content', value: JSON.stringify({ method: 'psk' }) }] }, function(blnOk_a, strText_a)
		{
			var objRead = jsconnectReply(blnOk_a, strText_a);

			if (objRead.reply !== null)
			{
				opened(objRead.reply, arrMicro, function()
				{
					g_objJsconnectMethod = null;
					begin('That key is not this server\'s pre-shared key.');
				});
			}
			else if (objRead.refused)
			{
				g_objJsconnectMethod = null;
				begin('The server refused: ' + objRead.error);
			}
			else
			{
				finish(false, objRead.error);
			}
		});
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
		begin('');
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
