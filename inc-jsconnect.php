<?php
// inc-jsconnect.php - jsconnect: the page's connection to this server sealed end to end, whatever carries it (http or
// https). The first thing the page does is a Diffie-Hellman handshake (as shipped 4 exchanges in the 2048-bit MODP group
// of RFC 3526, g = 2 - how many and in which group are the settings' "exchanges" and "groupbytes"); the shared secrets
// interleaved byte by byte are the micro ROM (1024 bytes for 4 of 256); under that micro ROM (microBRICS2, rolling
// hash) the server hands the page a 128 KB session ROM - its material folder's bytes XOR the system's random bytes -
// and from then on every request and every response is BRICS under the session ROM. The page's side is js/jsconnect.js
// (with js/trits.js and js/zoscii.js); the arithmetic here is inc-trits.php, the codecs inc-zoscii.php. The spec is
// docs/JSCONNECT.md.
//
// The micro ROM comes one of two ways, the page's user choosing which when the server allows both:
//   dh   the Diffie-Hellman exchanges above
//   psk  a pre-shared key in place of the exchange: three strings of 54 base-62 characters (the nuget's
//        MicroZOSCII.FromBase62 - each string 80 nibbles, the key 240 nibbles, 120 bytes), typed or browsed to as a
//        JSON file on the page, and held by the server in system/jsconnect/presharedkey.json. It is the micro ROM:
//        the session ROM is sealed under it exactly as under the exchanged secrets, and nothing else differs.
//
// On or off is inc-env.php's: JSCONNECT (TRUE / FALSE), JSCONNECTREQUIRED (TRUE = every command but jsconnect
// must arrive sealed, ERR_JSCONNECT otherwise), JSCONNECTDH and JSCONNECTPSK (which of the two the page may choose;
// absent = DH on, PSK off). The details are system/jsconnect.json's (absent = the defaults):
//   {
//     "material": "system/jsconnect/material",   a folder (under the install) whose files' bytes skew the session ROM;
//                                        absent or empty = the system's random bytes alone
//     "exchanges": 4,                    Diffie-Hellman exchanges per handshake (1..256)
//     "groupbytes": 256,                 the size of the group each exchange is in, in bytes: 32, 64, 128, 256, 384 or 512
//                                        (256, 512, 1024, 2048, 3072 or 4096 bits - jsconnectGroupPrimes)
//     "ttl": 86400                       seconds a session is served for after its handshake
//   }
//
// The pre-shared key the server holds is system/jsconnect/presharedkey.json (only read when JSCONNECTPSK is on), the
// same file the page's user browses to: { "keys": ["<54 base-62>", "<54 base-62>", "<54 base-62>"] }
//
// Sessions live in system/jsconnect/sessions/<id>.json and are read-only to everyone but this file.
// Wire: the handshake is the command "jsconnect" with content {"publics": [hex...]} (Diffie-Hellman; "method": "dh" may
// be given); it answers {"publics": [hex...], "session": id, "rom": base64} (the ROM sealed under the micro ROM). With
// a pre-shared key the content is {"method": "psk"} and the answer {"session": id, "rom": base64}. A sealed request is the command "s" with
// parameters session (the id) and content (base64 BRICS of the ordinary request JSON plus "seq"); its response is
// {"result": 0, "sealed": base64} (BRICS of {"seq": n, "response": the ordinary response}). A sealed request that
// cannot be opened gets a plain {"result": 1, metadata error ERR_JSCONNECT, jsconnect "reset"} and the page starts over.
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd.

require_once('inc-trits.php');
require_once('inc-zoscii.php');

define("JSCONNECT_GROUP_GENERATOR", "2");
define("JSCONNECT_GROUP_BYTES_DEFAULT", 256);	// the group used when the settings name none (or one that is not in jsconnectGroupPrimes)
define("JSCONNECT_EXCHANGES_MAX", 256);			// the most exchanges a handshake may be set to
define("JSCONNECT_PRIVATE_BYTES", 32);			// a private exponent: 256 random bits (the group's strength is 112)
define("JSCONNECT_ROM_BYTES", 131072);			// the session ROM
define("JSCONNECT_SEQ_WINDOW", 64);				// sequence numbers remembered against replay
define("JSCONNECT_BASE62", "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz");	// the nuget's base-62 digits, in its order
define("JSCONNECT_PSK_CHARS", 54);				// a pre-shared key string: 54 base-62 characters
define("JSCONNECT_PSK_NIBBLES", 80);			// ... which make 80 nibbles (the value mod 16^80, as the nuget's Base62ChunkToHex)
define("JSCONNECT_PSK_STRINGS", 3);				// three strings make the pre-shared key: 240 nibbles, 120 bytes
define("JSCONNECT_PSK_SEALTRIES", 16);			// a session ROM drawn again when one will not seal under the key (rare)

$g_objJsconnectConfig = null;
$g_objJsconnectSession = null;		// the session the request now being served arrived under (set by jsconnectUnseal)
$g_intJsconnectSeq = 0;

// a pre-shared key string as the nuget's MicroZOSCII.Base62ChunkToHex makes it: the 54 base-62 characters read as one
// number, most significant first, written as 80 hex nibbles (the value mod 16^80, zero padded); '' when it is not 54
// characters all of them base-62 digits
function jsconnectBase62ToHex($strBase62_a)
{
	$strResult = '';
	$arrNibbles = array_fill(0, JSCONNECT_PSK_NIBBLES, 0);
	$blnOk = is_string($strBase62_a) && (strlen($strBase62_a) == JSCONNECT_PSK_CHARS);
	$intI = 0;
	$intJ = 0;
	$intDigit = 0;
	$intValue = 0;

	for ($intI = 0; $blnOk && ($intI < JSCONNECT_PSK_CHARS); $intI++)
	{
		$intDigit = strpos(JSCONNECT_BASE62, $strBase62_a[$intI]);
		if ($intDigit === false)
		{
			$blnOk = false;
		}
		else
		{
			// the number so far times 62, plus the digit, nibble by nibble from the least significant; what carries past
			// the 80th nibble is dropped (mod 16^80)
			for ($intJ = JSCONNECT_PSK_NIBBLES - 1; $intJ >= 0; $intJ--)
			{
				$intValue = ($arrNibbles[$intJ] * 62) + $intDigit;
				$arrNibbles[$intJ] = $intValue & 0x0F;
				$intDigit = $intValue >> 4;
			}
		}
	}
	if ($blnOk)
	{
		for ($intI = 0; $intI < JSCONNECT_PSK_NIBBLES; $intI++)
		{
			$strResult .= dechex($arrNibbles[$intI]);
		}
	}

	return $strResult;
}

// the configuration as an array, read once: the switches from inc-env.php, the details from the file
function jsconnectConfig()
{
	global $g_objJsconnectConfig;
	global $g_strServerSystemDir;
	$strFile = $g_strServerSystemDir . 'jsconnect.json';
	$arrRead = null;

	if ($g_objJsconnectConfig === null)
	{
		// on or off, and whether required, are inc-env.php's (JSCONNECT, JSCONNECTREQUIRED); the details are the file's, with these when it is absent
		$g_objJsconnectConfig = array('groupbytes' => JSCONNECT_GROUP_BYTES_DEFAULT, 'enabled' => (defined('JSCONNECT') && (JSCONNECT == "TRUE")), 'required' => (defined('JSCONNECT') && (JSCONNECT == "TRUE") && defined('JSCONNECTREQUIRED') && (JSCONNECTREQUIRED == "TRUE")), 'material' => 'system/jsconnect/material', 'exchanges' => 4, 'ttl' => 86400, 'dh' => (!defined('JSCONNECTDH') || (JSCONNECTDH == "TRUE")), 'psk' => (defined('JSCONNECTPSK') && (JSCONNECTPSK == "TRUE")));
		if (file_exists($strFile))
		{
			$arrRead = json_decode(file_get_contents($strFile), true);
			if (is_array($arrRead))
			{
				$g_objJsconnectConfig['material'] = (isset($arrRead['material']) && is_string($arrRead['material'])) ? $arrRead['material'] : '';
				$g_objJsconnectConfig['exchanges'] = (isset($arrRead['exchanges']) && is_int($arrRead['exchanges'])) ? min(max($arrRead['exchanges'], 1), JSCONNECT_EXCHANGES_MAX) : 4;
				$g_objJsconnectConfig['groupbytes'] = (isset($arrRead['groupbytes']) && is_int($arrRead['groupbytes']) && array_key_exists($arrRead['groupbytes'], jsconnectGroupPrimes())) ? $arrRead['groupbytes'] : JSCONNECT_GROUP_BYTES_DEFAULT;
				$g_objJsconnectConfig['ttl'] = (isset($arrRead['ttl']) && is_int($arrRead['ttl'])) ? max($arrRead['ttl'], 60) : 86400;
			}
		}
	}

	return $g_objJsconnectConfig;
}

// how the request now being served arrived: 'dh' or 'psk' (sealed, by the method its session's micro ROM came by), or
// 'plain'
function jsconnectConnection()
{
	global $g_objJsconnectSession;
	$strResult = 'plain';

	if ($g_objJsconnectSession !== null)
	{
		$strResult = isset($g_objJsconnectSession['method']) ? $g_objJsconnectSession['method'] : 'dh';
	}

	return $strResult;
}

// the page may connect by Diffie-Hellman key exchange (inc-env.php's JSCONNECTDH; absent = yes)
function jsconnectDhEnabled()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['dh'];
}

// the error a sealed request that cannot be opened gets: the language's text once the language file is loaded (the
// unseal runs before it), else plain English
function jsconnectErrorText()
{
	return defined('ERR_JSCONNECT') ? ERR_JSCONNECT : 'Secure connection lost; reconnecting';
}

function jsconnectEnabled()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['enabled'];
}

// true while serving a request that arrived sealed
function jsconnectSealed()
{
	global $g_objJsconnectSession;

	return ($g_objJsconnectSession !== null);
}

function jsconnectExchanges()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['exchanges'];
}

function jsconnectRequired()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['enabled'] && $arrConfig['required'];
}

// the size of the group each exchange is in, in bytes (the settings' "groupbytes"): a shared secret is this many bytes
function jsconnectGroupBytes()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['groupbytes'];
}

// the prime of the group in use, as hex
function jsconnectGroupPrime()
{
	$arrPrimes = jsconnectGroupPrimes();

	return $arrPrimes[jsconnectGroupBytes()];
}

// the groups an exchange may be in: the prime's size in bytes => the prime as hex. Each is a safe prime (p and
// (p - 1) / 2 both prime) of the one form, with 2 as its generator. The page's list is the same (js/jsconnect.js):
// a size added here is added there
function jsconnectGroupPrimes()
{
	return array(
		32 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc2964ffffffffffffffff',	// 256 bits: 2^256 - 2^192 - 1 + 2^64 * ([2^126 pi] + 3220), the form of the groups below at this size
		64 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a439dffffffffffffffff',	// 512 bits: 2^512 - 2^448 - 1 + 2^64 * ([2^382 pi] + 131), the same form
		128 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece65381ffffffffffffffff',	// 1024 bits: the second Oakley group of RFC 2409
		256 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aacaa68ffffffffffffffff',	// 2048 bits: group 14 of RFC 3526
		384 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200cbbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a93ad2caffffffffffffffff',	// 3072 bits: group 15 of RFC 3526
		512 => 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aaac42dad33170d04507a33a85521abdf1cba64ecfb850458dbef0a8aea71575d060c7db3970f85a6e1e4c7abf5ae8cdb0933d71e8c94e04a25619dcee3d2261ad2ee6bf12ffa06d98a0864d87602733ec86a64521f2b18177b200cbbe117577a615d6c770988c0bad946e208e24fa074e5ab3143db5bfce0fd108e4b82d120a92108011a723c12a787e6d788719a10bdba5b2699c327186af4e23c1a946834b6150bda2583e9ca2ad44ce8dbbbc2db04de8ef92e8efc141fbecaa6287c59474e6bc05d99b2964fa090c3a2233ba186515be7ed1f612970cee2d7afb81bdd762170481cd0069127d5b05aa993b4ea988d8fddc186ffb7dc90a6c08f4df435c934063199ffffffffffffffff'	// 4096 bits: group 16 of RFC 3526
	);
}

// the handshake: the request's content in, the response JSON out as a string, to echo. The method is the content's
// "method" - "psk" for pre-shared keys, else Diffie-Hellman
function jsconnectHandshake($strContent_a)
{
	$strResult = '';
	$arrRequest = json_decode($strContent_a, true);

	if (!is_array($arrRequest))
	{
		$arrRequest = array();
	}
	if (isset($arrRequest['method']) && ($arrRequest['method'] === 'psk'))
	{
		$strResult = jsconnectHandshakePsk($arrRequest);
	}
	else
	{
		$strResult = jsconnectHandshakeDh($arrRequest);
	}

	return $strResult;
}

// the Diffie-Hellman handshake: the page's public values in, this side's public values and the sealed session ROM out
function jsconnectHandshakeDh($arrRequest_a)
{
	$strResult = '';
	$arrRequest = $arrRequest_a;
	$arrPublics = (is_array($arrRequest) && isset($arrRequest['publics']) && is_array($arrRequest['publics'])) ? $arrRequest['publics'] : array();
	$intExchanges = jsconnectExchanges();
	$arrMine = array();
	$arrSecrets = array();
	$strMicro = '';
	$strRom = '';
	$strSealed = null;
	$strId = '';
	$strError = '';
	$intI = 0;

	if (!jsconnectEnabled())
	{
		$strError = 'jsconnect is not enabled on this server';
	}
	else if (!jsconnectDhEnabled())
	{
		$strError = 'jsconnect: Diffie-Hellman key exchange is not offered by this server';
	}
	else if (count($arrPublics) != $intExchanges)
	{
		$strError = 'jsconnect: ' . $intExchanges . ' public values expected';
	}
	for ($intI = 0; (strlen($strError) == 0) && ($intI < $intExchanges); $intI++)
	{
		if (!jsconnectPublicOk($arrPublics[$intI]))
		{
			$strError = 'jsconnect: public value ' . ($intI + 1) . ' is not in the group';
		}
	}
	if (strlen($strError) == 0)
	{
		for ($intI = 0; $intI < $intExchanges; $intI++)
		{
			$strPrivate = bin2hex(jsconnectRandomBytes(JSCONNECT_PRIVATE_BYTES));
			$arrMine[] = tritsModPowHex(JSCONNECT_GROUP_GENERATOR, $strPrivate, jsconnectGroupPrime());
			$arrSecrets[] = jsconnectSecretBytes(tritsModPowHex(strtolower($arrPublics[$intI]), $strPrivate, jsconnectGroupPrime()));
		}
		$strMicro = jsconnectMicroRom($arrSecrets);
		// every nibble must have a place in the first 256 for microBRICS headers; the odd handshake without is retried
		if (!jsconnectMicroRomHolds($strMicro))
		{
			$strError = 'jsconnect: retry';
		}
	}
	if (strlen($strError) == 0)
	{
		$strRom = jsconnectSessionRom();
		$strSealed = zschemeEncode($strRom, jsconnectMicroScheme(), function($strId_a) use ($strMicro) { return $strMicro; });
		if ($strSealed === null)
		{
			// the ROM at the position drawn lacked a value its headers need (rare): the page exchanges again
			$strError = 'jsconnect: retry';
		}
	}
	if (strlen($strError) == 0)
	{
		jsconnectSessionPrune();
		$strId = bin2hex(jsconnectRandomBytes(16));
		if (!jsconnectSessionWrite($strId, array('rom' => base64_encode($strRom), 'created' => time(), 'seq' => array(), 'method' => 'dh')))
		{
			$strError = 'jsconnect: the sessions folder is not writable';
		}
	}
	if (strlen($strError) == 0)
	{
		$strResult = getResponseJSON('', '', array(), json_encode(array('publics' => $arrMine, 'session' => $strId, 'rom' => base64_encode($strSealed))));
	}
	else
	{
		$strResult = getResponseJSON('', $strError, array(), '');
	}

	return $strResult;
}

// the pre-shared key handshake: the server's pre-shared key is the micro ROM, in place of the exchanged secrets; the
// session ROM out, sealed under it. A page holding another key cannot open it
function jsconnectHandshakePsk($arrRequest_a)
{
	$strResult = '';
	$strMicro = '';
	$strRom = '';
	$strSealed = null;
	$strId = '';
	$strError = '';
	$intI = 0;

	if (!jsconnectEnabled())
	{
		$strError = 'jsconnect is not enabled on this server';
	}
	else if (!jsconnectPskEnabled())
	{
		$strError = 'jsconnect: pre-shared keys are not accepted by this server';
	}
	else
	{
		$strMicro = jsconnectPresharedKey();
		if (strlen($strMicro) == 0)
		{
			$strError = 'jsconnect: this server has no usable pre-shared key';
		}
	}
	if (strlen($strError) == 0)
	{
		// the key is fixed, so the session ROM is what is drawn again when the position drawn lacks a value (rare)
		for ($intI = 0; ($strSealed === null) && ($intI < JSCONNECT_PSK_SEALTRIES); $intI++)
		{
			$strRom = jsconnectSessionRom();
			$strSealed = zschemeEncode($strRom, jsconnectMicroScheme(), function($strId_a) use ($strMicro) { return $strMicro; });
		}
		if ($strSealed === null)
		{
			$strError = 'jsconnect: the session could not be sealed under the pre-shared key';
		}
	}
	if (strlen($strError) == 0)
	{
		jsconnectSessionPrune();
		$strId = bin2hex(jsconnectRandomBytes(16));
		if (!jsconnectSessionWrite($strId, array('rom' => base64_encode($strRom), 'created' => time(), 'seq' => array(), 'method' => 'psk')))
		{
			$strError = 'jsconnect: the sessions folder is not writable';
		}
	}
	if (strlen($strError) == 0)
	{
		$strResult = getResponseJSON('', '', array(), json_encode(array('session' => $strId, 'rom' => base64_encode($strSealed))));
	}
	else
	{
		$strResult = getResponseJSON('', $strError, array(), '');
	}

	return $strResult;
}

// the micro ROM: the shared secrets interleaved byte by byte - byte 0 of each secret in turn, then byte 1 of each, and
// so on - so all of every secret is used: N secrets of 256 bytes make N * 256 bytes (1024 for the 4 as shipped), and
// any 256 nibbles a block of microBRICS2 addresses hold the same share of each secret
function jsconnectMicroRom($arrSecrets_a)
{
	$strResult = '';
	$intI = 0;
	$intJ = 0;
	$intBytes = jsconnectGroupBytes();

	for ($intJ = 0; $intJ < $intBytes; $intJ++)
	{
		for ($intI = 0; $intI < count($arrSecrets_a); $intI++)
		{
			$strResult .= $arrSecrets_a[$intI][$intJ];
		}
	}

	return $strResult;
}

// true when a micro ROM can carry microBRICS2: every nibble value has a place in its first 256 nibbles (where the
// headers address)
function jsconnectMicroRomHolds($strMicro_a)
{
	$blnResult = true;
	$objMicro = zmicroRomLoad($strMicro_a, 512);
	$intJ = 0;

	for ($intJ = 0; $intJ < 16; $intJ++)
	{
		$blnResult = $blnResult && (count($objMicro['positions'][$intJ]) > 0) && ($objMicro['positions'][$intJ][0] < 256);
	}

	return $blnResult;
}

function jsconnectMicroScheme()
{
	return array('STEPS' => array(array('ENCODING' => ZSCHEME_ENCODING_MICROBRICS2, 'ROMS' => array('dh'), 'INTEGRITY' => ZSCHEME_INTEGRITY_ROLLINGHASH)));
}

// the pre-shared key this server holds (system/jsconnect/presharedkey.json, {"keys": [three strings]}) as the 120-byte
// micro ROM; '' when there is none, it is not three good strings, or it cannot carry microBRICS2
function jsconnectPresharedKey()
{
	global $g_strServerSystemDir;
	$strResult = '';
	$strFile = $g_strServerSystemDir . 'jsconnect/presharedkey.json';
	$arrRead = null;

	if (file_exists($strFile))
	{
		$arrRead = json_decode(file_get_contents($strFile), true);
		if (is_array($arrRead) && isset($arrRead['keys']))
		{
			$strResult = jsconnectPresharedRom($arrRead['keys']);
			if ((strlen($strResult) > 0) && !jsconnectMicroRomHolds($strResult))
			{
				$strResult = '';
			}
		}
	}

	return $strResult;
}

// three pre-shared key strings as the micro ROM: their nibbles in order (the nuget's MicroZOSCII.FromBase62), 120
// bytes; '' when there are not three good strings
function jsconnectPresharedRom($arrStrings_a)
{
	$strResult = '';
	$strHex = '';
	$strChunk = '';
	$blnOk = is_array($arrStrings_a) && (count($arrStrings_a) == JSCONNECT_PSK_STRINGS);
	$intI = 0;

	for ($intI = 0; $blnOk && ($intI < JSCONNECT_PSK_STRINGS); $intI++)
	{
		$strChunk = isset($arrStrings_a[$intI]) ? jsconnectBase62ToHex($arrStrings_a[$intI]) : '';
		$blnOk = (strlen($strChunk) == JSCONNECT_PSK_NIBBLES);
		$strHex .= $strChunk;
	}
	if ($blnOk)
	{
		$strResult = hex2bin($strHex);
	}

	return $strResult;
}

// the page may connect with pre-shared keys (inc-env.php's JSCONNECTPSK; absent = no)
function jsconnectPskEnabled()
{
	$arrConfig = jsconnectConfig();

	return $arrConfig['psk'];
}

// a public value is hex, below the prime and above 1 (so no trivial shared secret)
function jsconnectPublicOk($strHex_a)
{
	$blnResult = is_string($strHex_a) && (strlen($strHex_a) > 1) && (strlen($strHex_a) <= strlen(jsconnectGroupPrime())) && (preg_match('/^[0-9a-fA-F]+$/', $strHex_a) === 1);
	$strHex = $blnResult ? ltrim(strtolower($strHex_a), '0') : '';
	$strPrime = ltrim(jsconnectGroupPrime(), '0');
	$strTop = substr($strPrime, 0, -1) . 'e';		// p - 1 (the prime ends in f)

	if ($blnResult)
	{
		$blnResult = (strlen($strHex) > 1) && (jsconnectHexCmp($strHex, '1') > 0) && (jsconnectHexCmp($strHex, $strTop) < 0);
	}

	return $blnResult;
}

// -1, 0, 1 over hex strings without leading zeros
function jsconnectHexCmp($strA_a, $strB_a)
{
	$intResult = 0;

	if (strlen($strA_a) != strlen($strB_a))
	{
		$intResult = (strlen($strA_a) < strlen($strB_a)) ? -1 : 1;
	}
	else
	{
		$intResult = strcmp($strA_a, $strB_a);
		$intResult = ($intResult < 0) ? -1 : (($intResult > 0) ? 1 : 0);
	}

	return $intResult;
}

function jsconnectRandomBytes($intCount_a)
{
	$strResult = '';
	$intI = 0;

	if (function_exists('random_bytes'))
	{
		$strResult = random_bytes($intCount_a);
	}
	else if (function_exists('openssl_random_pseudo_bytes'))
	{
		$strResult = openssl_random_pseudo_bytes($intCount_a);
	}
	if (strlen($strResult) != $intCount_a)
	{
		$strResult = '';
		for ($intI = 0; $intI < $intCount_a; $intI++)
		{
			$strResult .= chr(mt_rand(0, 255));
		}
	}

	return $strResult;
}

// the sealed response for the output a sealed request produced (the shutdown function registered by jsconnectUnseal)
function jsconnectSealOutput()
{
	global $g_objJsconnectSession;
	global $g_intJsconnectSeq;
	$strOutput = ob_get_clean();
	$strRom = base64_decode($g_objJsconnectSession['rom']);
	$strSealed = zschemeEncode(json_encode(array('seq' => $g_intJsconnectSeq, 'response' => $strOutput)), jsconnectSessionScheme(), function($strId_a) use ($strRom) { return $strRom; });

	if ($strSealed === null)
	{
		echo getResponseJSON('', jsconnectErrorText(), array(), '', array(array('name' => 'jsconnect', 'value' => 'reset')));
	}
	else
	{
		echo json_encode(array('result' => RESULT_GOOD, 'sealed' => base64_encode($strSealed)));
	}
}

// a shared secret as the group's bytes, big-endian, zero padded
function jsconnectSecretBytes($strHex_a)
{
	return hex2bin(str_pad($strHex_a, jsconnectGroupBytes() * 2, '0', STR_PAD_LEFT));
}

// a fresh 128 KB session ROM: the material folder's bytes (a random file, from its start, wrapped when short) XOR the
// system's random bytes; every byte value present in its first 64 KB (what BRICS headers address), or made again
function jsconnectSessionRom()
{
	$strResult = '';
	$strMaterial = jsconnectMaterial();
	$strRandom = '';
	$intI = 0;
	$arrSeen = array();
	$blnFull = false;

	while (!$blnFull)
	{
		$strRandom = jsconnectRandomBytes(JSCONNECT_ROM_BYTES);
		$strResult = $strRandom;
		if (strlen($strMaterial) > 0)
		{
			for ($intI = 0; $intI < JSCONNECT_ROM_BYTES; $intI++)
			{
				$strResult[$intI] = chr(ord($strRandom[$intI]) ^ ord($strMaterial[$intI % strlen($strMaterial)]));
			}
		}
		$arrSeen = count_chars(substr($strResult, 0, 65536), 1);
		$blnFull = (count($arrSeen) == 256);
	}

	return $strResult;
}

// up to 128 KB from one file of the material folder, from the START of the file (as every ROM is taken); '' when
// there is no folder or no file. The folder's README.txt is not material
function jsconnectMaterial()
{
	$strResult = '';
	$arrConfig = jsconnectConfig();
	$strFolder = (strlen($arrConfig['material']) > 0) ? (__DIR__ . '/' . trim($arrConfig['material'], '/\\')) : '';
	$arrFiles = array();
	$strFile = '';
	$intSize = 0;
	$strFound = '';
	$objHandle = null;

	if ((strlen($strFolder) > 0) && is_dir($strFolder))
	{
		foreach (glob($strFolder . '/*') as $strFound)
		{
			if (is_file($strFound) && (strtolower(basename($strFound)) != 'readme.txt'))
			{
				$arrFiles[] = $strFound;
			}
		}
		if (count($arrFiles) > 0)
		{
			$strFile = $arrFiles[jsconnectRandomInt(count($arrFiles))];
			$intSize = filesize($strFile);
			if ($intSize > 0)
			{
				$objHandle = fopen($strFile, 'rb');
				if ($objHandle)
				{
					$strResult = (string)fread($objHandle, JSCONNECT_ROM_BYTES);
					fclose($objHandle);
				}
			}
		}
	}

	return $strResult;
}

// 0 .. n-1 from the system's bytes
function jsconnectRandomInt($intN_a)
{
	$intResult = 0;
	$strBytes = '';

	if ($intN_a > 1)
	{
		$strBytes = jsconnectRandomBytes(4);
		$intResult = ((ord($strBytes[0]) << 23) | (ord($strBytes[1]) << 15) | (ord($strBytes[2]) << 7) | (ord($strBytes[3]) >> 1)) % $intN_a;
	}

	return $intResult;
}

function jsconnectSessionDir()
{
	global $g_strServerSystemDir;

	return $g_strServerSystemDir . 'jsconnect/sessions/';
}

// the session files nobody has used for longer than the ttl, deleted (every load of a page makes a session, since
// the page keeps none; a session's file is written at each request, so its time is when it was last used)
function jsconnectSessionPrune()
{
	$arrConfig = jsconnectConfig();
	$arrFiles = glob(jsconnectSessionDir() . '*.json');
	$intNow = time();

	if (is_array($arrFiles))
	{
		foreach ($arrFiles as $strFile)
		{
			$intUsed = @filemtime($strFile);
			if (($intUsed !== false) && (($intUsed + $arrConfig['ttl']) < $intNow))
			{
				@unlink($strFile);
			}
		}
	}
}

function jsconnectSessionRead($strId_a)
{
	$arrResult = null;
	$arrConfig = jsconnectConfig();
	$strFile = jsconnectSessionDir() . $strId_a . '.json';

	if ((preg_match('/^[0-9a-f]{32}$/', $strId_a) === 1) && file_exists($strFile))
	{
		$arrResult = json_decode(file_get_contents($strFile), true);
		if (!is_array($arrResult) || !isset($arrResult['rom']) || !isset($arrResult['created']) || (($arrResult['created'] + $arrConfig['ttl']) < time()))
		{
			// past its ttl (or not a session at all): it is not served again, so it does not stay on the disc either
			@unlink($strFile);
			$arrResult = null;
		}
	}

	return $arrResult;
}

function jsconnectSessionScheme()
{
	// rolling hash + microBRICS2 + BRICS2, both under the session ROM: each takes its own ROM from a position in it drawn per message
	return array('STEPS' => array(array('ENCODING' => ZSCHEME_ENCODING_MICROBRICS2, 'ROMS' => array('session'), 'INTEGRITY' => ZSCHEME_INTEGRITY_ROLLINGHASH), array('ENCODING' => ZSCHEME_ENCODING_BRICS2, 'ROMS' => array('session'), 'INTEGRITY' => ZSCHEME_INTEGRITY_NONE)));
}

function jsconnectSessionWrite($strId_a, $arrSession_a)
{
	$strDir = jsconnectSessionDir();
	$blnResult = is_dir($strDir) || @mkdir($strDir, 0775, true);

	if ($blnResult)
	{
		$blnResult = (@file_put_contents($strDir . $strId_a . '.json', json_encode($arrSession_a), LOCK_EX) !== false);
	}

	return $blnResult;
}

// a sealed request opened: the ordinary request array it carries, or null (and the plain error echoed, so the caller
// exits). On success the output is buffered and sealed at shutdown (jsconnectSealOutput)
function jsconnectUnseal($arrParameters_a)
{
	global $g_objJsconnectSession;
	global $g_intJsconnectSeq;
	$arrResult = null;
	$strId = (isset($arrParameters_a['session']) && is_string($arrParameters_a['session'])) ? $arrParameters_a['session'] : '';
	$strData = (isset($arrParameters_a['content']) && is_string($arrParameters_a['content'])) ? base64_decode($arrParameters_a['content'], true) : false;
	$arrSession = jsconnectSessionRead($strId);
	$strRom = '';
	$strInner = null;
	$arrInner = null;
	$intSeq = 0;
	$arrSeen = array();

	if (($arrSession !== null) && ($strData !== false))
	{
		$strRom = base64_decode($arrSession['rom']);
		$strInner = zschemeDecode($strData, jsconnectSessionScheme(), function($strId_a) use ($strRom) { return $strRom; });
		$arrInner = ($strInner !== null) ? json_decode($strInner, true) : null;
		if (is_array($arrInner) && isset($arrInner['seq']) && is_int($arrInner['seq']))
		{
			// against replay: a sequence number is served once; the last few are remembered and anything older refused
			$intSeq = $arrInner['seq'];
			$arrSeen = (isset($arrSession['seq']) && is_array($arrSession['seq'])) ? $arrSession['seq'] : array();
			if (!in_array($intSeq, $arrSeen) && ((count($arrSeen) == 0) || ($intSeq > min($arrSeen))))
			{
				$arrSeen[] = $intSeq;
				while (count($arrSeen) > JSCONNECT_SEQ_WINDOW)
				{
					array_shift($arrSeen);
				}
				$arrSession['seq'] = $arrSeen;
				jsconnectSessionWrite($strId, $arrSession);
				$g_objJsconnectSession = $arrSession;
				$g_intJsconnectSeq = $intSeq;
				$arrResult = $arrInner;
				ob_start();
				register_shutdown_function('jsconnectSealOutput');
			}
		}
	}
	if ($arrResult === null)
	{
		echo getResponseJSON('', jsconnectErrorText(), array(), '', array(array('name' => 'jsconnect', 'value' => 'reset')));
	}

	return $arrResult;
}

?>
