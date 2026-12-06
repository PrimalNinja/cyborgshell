<?php
// inc-zwt.php - single login across related CyborgShell sites with ZWT (ZOSCII Web Tokens): a login on one site is a
// login on every related site, without a third party. The token is the bare same-party form of the ZWT spec - the
// length header (4 slots, each length byte concealed as an address into the token scheme's outer ROM) in front of the
// shared block [version 0][len 2 LE][sharedsignature 16][sharedclaims JSON] put through the token scheme - and inside
// it is only a session id (the signature) and a little JSON. The sites are peers: each mints, validates and revokes
// for itself, and tells the others (Accept) through the intersite scheme, so any site can validate any token locally.
// The browser carries the token between origins in a link's fragment (#zwt=...; a fragment never reaches a server),
// and the landing site's page hands it to its own PHP (zwtlogin), which logs the user in there.
//
// Configuration: system/zwt/zwt.json (absent = the feature is off and every function here says so)
//   { "self": "https://a.example/", "sites": ["https://a.example/", "https://b.example/", ...],
//     "hub": "https://a.example/", "registerfanout": true, "askpeers": true, "roms": "roms",
//     "intersite": <scheme>, "token": <scheme> }
//   hub (optional): the one site users log in and register at. The site whose self is the hub IS the hub; every
//   other site is a spoke: it refuses login and register (ERR_ZWTHUBONLY names the hub) and its page sends a
//   browser without an accepted token to the hub (#zwtfor=<return address>), which sends it back with the token
//   (#zwt=...) once it has one. No hub entry: every site logs in for itself, as before.
//   a scheme as Saturn publishes it: { "SCHEMEDETAILS__GUID", "SCHEMEDETAILS__NAME", "STEPS": [{ "ENCODING", "ROMS",
//   "TANGO", "INTEGRITY" }] }; ROM ids are file names under system/zwt/<roms>/. The token scheme's last step must be
//   BRICS (the length header needs its byte ROM). Sessions are one JSON file per guid in system/zwt/sessions/.
// The wire between sites: POST { command: "zwtpeer", parameters: [{ name: "content", value: base64(intersite(JSON)) }] }
// to a peer's index.php; the reply's content is base64(intersite(JSON)) back. A peer that cannot decode a message
// drops it and says nothing. Message kinds: session (a login, with the user record), user (a registration), revoke
// (a logout), validate (is this guid a login of yours?).
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd.

require_once('inc-zoscii.php');

define("ZWT_DIRNAME", "zwt");				// under the system directory
define("ZWT_CONFIG_FILENAME", "zwt.json");
define("ZWT_SESSIONS_DIRNAME", "sessions");
define("ZWT_SIGNATURE_BYTES", 16);
define("ZWT_VERSION", 0);
define("ZWT_PEER_TIMEOUT", 8);				// seconds a peer call waits

$g_objZwtConfig = null;		// the configuration read (zwtConfig); false when there is none
$g_strZwtError = "";		// why the last zwt call did nothing
$g_fnZwtTransport = null;	// a test's stand-in for the HTTP call to a peer: fn(strSite, strContentBase64) -> reply content or null
$g_strZwtLastGuid = "";		// the guid of the session zwtMint last made (the login's device key is tagged with it)

// ---------------------------------------------------------------------------------------------------------------------
// configuration
// ---------------------------------------------------------------------------------------------------------------------

function zwtDir()
{
	global $g_strServerSystemDir;
	return $g_strServerSystemDir . ZWT_DIRNAME . '/';
}

// the configuration, read once; false when the feature is off (no file, or one that does not parse)
function zwtConfig()
{
	global $g_objZwtConfig;
	global $g_strZwtError;
	if ($g_objZwtConfig === null)
	{
		$g_objZwtConfig = false;
		$strFile = zwtDir() . ZWT_CONFIG_FILENAME;
		if (file_exists($strFile))
		{
			$arrConfig = json_decode(file_get_contents($strFile), true);
			if (is_array($arrConfig) && isset($arrConfig['token']) && isset($arrConfig['intersite']))
			{
				$arrConfig['self'] = isset($arrConfig['self']) ? zwtSiteKey($arrConfig['self']) : '';
				$arrSites = array();
				if (isset($arrConfig['sites']) && is_array($arrConfig['sites']))
				{
					foreach ($arrConfig['sites'] as $strSite)
					{
						$arrSites[] = zwtSiteKey($strSite);
					}
				}
				$arrConfig['sites'] = $arrSites;
				$arrConfig['hub'] = (isset($arrConfig['hub']) && is_string($arrConfig['hub']) && (strlen(trim($arrConfig['hub'])) > 0)) ? zwtSiteKey($arrConfig['hub']) : '';
				$arrConfig['registerfanout'] = isset($arrConfig['registerfanout']) && ($arrConfig['registerfanout'] === true);
				$arrConfig['askpeers'] = !isset($arrConfig['askpeers']) || ($arrConfig['askpeers'] === true);
				$arrConfig['roms'] = isset($arrConfig['roms']) ? basename($arrConfig['roms']) : 'roms';
				$strProblem = zschemeValidate($arrConfig['token']);
				if ($strProblem === null)
				{
					$strProblem = zschemeValidate($arrConfig['intersite']);
				}
				if (($strProblem === null) && (zschemeOuterRom($arrConfig['token'], 'zwtRomBytes') === null))
				{
					$strProblem = "the token scheme's last step must be BRICS with a ROM (the length header is concealed with it)";
				}
				if ($strProblem === null)
				{
					$g_objZwtConfig = $arrConfig;
				}
				else
				{
					$g_strZwtError = "zwt.json: " . $strProblem;
				}
			}
			else
			{
				$g_strZwtError = "zwt.json is not the expected JSON";
			}
		}
	}
	return $g_objZwtConfig;
}

function zwtEnabled()
{
	return zwtConfig() !== false;
}

// the bytes of a ROM named in a scheme (a file under system/zwt/roms/); null when there is none
function zwtRomBytes($strRomId_a)
{
	global $g_objZwtConfig;
	$strResult = null;
	$strRoms = (is_array($g_objZwtConfig) && isset($g_objZwtConfig['roms'])) ? $g_objZwtConfig['roms'] : 'roms';
	$strFile = zwtDir() . $strRoms . '/' . basename($strRomId_a);
	if (file_exists($strFile))
	{
		$strResult = file_get_contents($strFile);
	}
	return $strResult;
}

// the hub's URL ('' when the sites have no hub)
function zwtHub()
{
	$arrConfig = zwtConfig();
	return ($arrConfig === false) ? '' : $arrConfig['hub'];
}

// this site is the hub: the one that logs users in
function zwtIsHub()
{
	$arrConfig = zwtConfig();
	return ($arrConfig !== false) && (strlen($arrConfig['hub']) > 0) && ($arrConfig['hub'] == $arrConfig['self']);
}

// this site is a spoke: it has a hub that is not itself, so logins happen there
function zwtIsSpoke()
{
	$arrConfig = zwtConfig();
	return ($arrConfig !== false) && (strlen($arrConfig['hub']) > 0) && ($arrConfig['hub'] != $arrConfig['self']);
}

// a site URL as the peer list keys it: scheme + host (+ port) + path, lower case, one trailing slash
function zwtSiteKey($strSite_a)
{
	$strResult = strtolower(trim((string)$strSite_a));
	$strResult = preg_replace('/[?#].*$/', '', $strResult);
	$strResult = preg_replace('/index\.php$/', '', $strResult);
	$strResult = rtrim($strResult, '/') . '/';
	return $strResult;
}

// the related sites other than this one
function zwtPeers()
{
	$arrResult = array();
	$arrConfig = zwtConfig();
	if ($arrConfig !== false)
	{
		foreach ($arrConfig['sites'] as $strSite)
		{
			if ($strSite != $arrConfig['self'])
			{
				$arrResult[] = $strSite;
			}
		}
	}
	return $arrResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// the token
// ---------------------------------------------------------------------------------------------------------------------

// the first place in the ROM's first 64 KB holding the byte; -1 when none
function zwtFindRomByte($objRom_a, $intByte_a)
{
	$intResult = -1;
	$arrPlaces = $objRom_a['full'][$intByte_a];
	if ((count($arrPlaces) > 0) && ($arrPlaces[0] < 65536))
	{
		$intResult = $arrPlaces[0];
	}
	return $intResult;
}

// a token's bytes for a session id and its claims; null (and $g_strZwtError) when the scheme cannot run
function zwtTokenBytes($strSignature_a, $arrClaims_a)
{
	global $g_strZwtError;
	global $g_strZSchemeError;
	$strResult = null;
	$arrConfig = zwtConfig();
	if ($arrConfig === false)
	{
		$g_strZwtError = "ZWT is not configured on this site";
	}
	else
	{
		$strClaims = json_encode($arrClaims_a);
		$strBody = chr(ZWT_VERSION) . chr(strlen($strSignature_a) & 0xFF) . chr((strlen($strSignature_a) >> 8) & 0xFF) . $strSignature_a . $strClaims;
		$strShared = zschemeEncode($strBody, $arrConfig['token'], 'zwtRomBytes');
		if ($strShared === null)
		{
			$g_strZwtError = "the token scheme could not encode: " . $g_strZSchemeError;
		}
		else
		{
			$objRom = zschemeOuterRom($arrConfig['token'], 'zwtRomBytes');
			$intLength = strlen($strShared);
			$strHeader = '';
			for ($intI = 0; ($intI < 4) && ($strHeader !== null); $intI++)
			{
				$intAddr = zwtFindRomByte($objRom, ($intLength >> ($intI * 8)) & 0xFF);
				if ($intAddr < 0)
				{
					$strHeader = null;
					$g_strZwtError = "the token scheme's outer ROM lacks a byte the length header needs";
				}
				else
				{
					$strHeader .= chr($intAddr & 0xFF) . chr(($intAddr >> 8) & 0xFF);
				}
			}
			if ($strHeader !== null)
			{
				$strResult = $strHeader . $strShared;
			}
		}
	}
	return $strResult;
}

// a token opened: { signature (hex), claims (array) }; null (and $g_strZwtError) when it is not a token of this site's scheme
function zwtOpen($strToken_a)
{
	global $g_strZwtError;
	global $g_strZSchemeError;
	$arrResult = null;
	$arrConfig = zwtConfig();
	$strBytes = base64_decode((string)$strToken_a, true);
	if ($arrConfig === false)
	{
		$g_strZwtError = "ZWT is not configured on this site";
	}
	else if (($strBytes === false) || (strlen($strBytes) < 8))
	{
		$g_strZwtError = "not a token";
	}
	else
	{
		$objRom = zschemeOuterRom($arrConfig['token'], 'zwtRomBytes');
		$intLength = 0;
		$blnOk = true;
		for ($intI = 0; ($intI < 4) && $blnOk; $intI++)
		{
			$intAddr = ord($strBytes[$intI * 2]) | (ord($strBytes[$intI * 2 + 1]) << 8);
			if ($intAddr >= $objRom['size'])
			{
				$blnOk = false;
			}
			else
			{
				$intLength = $intLength | (ord($objRom['data'][$intAddr]) << ($intI * 8));
			}
		}
		if (!$blnOk || ($intLength <= 0) || (8 + $intLength > strlen($strBytes)))
		{
			$g_strZwtError = "not a token of this site";
		}
		else
		{
			$strBody = zschemeDecode(substr($strBytes, 8, $intLength), $arrConfig['token'], 'zwtRomBytes');
			if ($strBody === null)
			{
				$g_strZwtError = "the token does not open under this site's scheme (" . $g_strZSchemeError . ")";
			}
			else if ((strlen($strBody) < 3) || (ord($strBody[0]) != ZWT_VERSION))
			{
				$g_strZwtError = "the token's frame is not version " . ZWT_VERSION;
			}
			else
			{
				$intSigLen = ord($strBody[1]) | (ord($strBody[2]) << 8);
				if (3 + $intSigLen > strlen($strBody))
				{
					$g_strZwtError = "the token's frame is short";
				}
				else
				{
					$arrClaims = json_decode((string)substr($strBody, 3 + $intSigLen), true);
					$arrResult = array('signature' => bin2hex(substr($strBody, 3, $intSigLen)), 'claims' => is_array($arrClaims) ? $arrClaims : array());
				}
			}
		}
	}
	return $arrResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// sessions: one file per guid
// ---------------------------------------------------------------------------------------------------------------------

function zwtSessionsDir()
{
	$strDir = zwtDir() . ZWT_SESSIONS_DIRNAME . '/';
	if (!is_dir($strDir))
	{
		mkdir($strDir, 0777, true);
	}
	return $strDir;
}

function zwtSessionPath($strGuid_a)
{
	return zwtSessionsDir() . preg_replace('/[^0-9a-f]/', '', strtolower($strGuid_a)) . '.json';
}

function zwtSessionRead($strGuid_a)
{
	$arrResult = null;
	$strFile = zwtSessionPath($strGuid_a);
	if ((strlen(basename($strFile)) > 5) && file_exists($strFile))
	{
		$arrSession = json_decode(file_get_contents($strFile), true);
		if (is_array($arrSession) && isset($arrSession['guid']))
		{
			$arrResult = $arrSession;
		}
	}
	return $arrResult;
}

function zwtSessionWrite($arrSession_a)
{
	file_put_contents(zwtSessionPath($arrSession_a['guid']), json_encode($arrSession_a));
}

// the session gone, and with it every device key this site made for that login (so a logout anywhere is a logout here)
function zwtSessionDelete($strGuid_a)
{
	global $g_strServerUsersDir;
	$strFile = zwtSessionPath($strGuid_a);
	$arrSession = zwtSessionRead($strGuid_a);
	$strUserFile = '';
	$arrUser = null;
	$arrKept = array();
	if ($arrSession !== null)
	{
		$strUserFile = preg_replace('/[^0-9a-zA-Z\-]/', '', (string)$arrSession['userkey']) . '.json';
		if ((strlen($strUserFile) > 5) && file_exists($g_strServerUsersDir . $strUserFile))
		{
			$arrUser = getUserFile($strUserFile);
			if (isset($arrUser['devicekeys']) && is_array($arrUser['devicekeys']))
			{
				foreach ($arrUser['devicekeys'] as $arrDevice)
				{
					if (!isset($arrDevice['zwt']) || ($arrDevice['zwt'] !== $arrSession['guid']))
					{
						$arrKept[] = $arrDevice;
					}
				}
				if (count($arrKept) != count($arrUser['devicekeys']))
				{
					$arrUser['devicekeys'] = $arrKept;
					saveUserFile($strUserFile, $arrUser);
				}
			}
		}
	}
	if ((strlen(basename($strFile)) > 5) && file_exists($strFile))
	{
		unlink($strFile);
	}
}

// what the related sites are told about a user: the account as this site holds it, minus the device keys and shares
function zwtUserRecord($arrUser_a)
{
	$arrResult = array();
	$arrKeep = array('jsonversion', 'username', 'password', 'alias', 'emailaddress', 'about', 'datetime', 'issysadmin', 'isadmin', 'isactive', 'isonline', 'userkey', 'spaces');
	foreach ($arrKeep as $strKey)
	{
		if (isset($arrUser_a[$strKey]))
		{
			$arrResult[$strKey] = $arrUser_a[$strKey];
		}
	}
	return $arrResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// mint / validate / revoke
// ---------------------------------------------------------------------------------------------------------------------

// a token for a user who has just logged in here: the session written, the peers told; the token as base64, or null
function zwtMint($arrUser_a)
{
	global $g_strZwtError;
	global $g_objZRng;
	global $g_strZwtLastGuid;
	$strResult = null;
	zrngGet();
	$strSignature = zrngBytes($g_objZRng, ZWT_SIGNATURE_BYTES);
	$strGuid = bin2hex($strSignature);
	$arrClaims = array('user' => $arrUser_a['username']);
	$strToken = zwtTokenBytes($strSignature, $arrClaims);
	if ($strToken !== null)
	{
		$arrConfig = zwtConfig();
		$arrSession = array('guid' => $strGuid, 'userkey' => $arrUser_a['userkey'], 'username' => $arrUser_a['username'], 'alias' => isset($arrUser_a['alias']) ? $arrUser_a['alias'] : $arrUser_a['username'], 'created' => date("Y-m-d H:i:s"), 'site' => $arrConfig['self']);
		zwtSessionWrite($arrSession);
		$g_strZwtLastGuid = $strGuid;
		zwtFan(array('kind' => 'session', 'session' => $arrSession, 'user' => zwtUserRecord($arrUser_a)));
		$strResult = base64_encode($strToken);
	}
	return $strResult;
}

// the session a token names, when it is a live login here (or, with askpeers, on a related site - then accepted here);
// null (and $g_strZwtError) otherwise
function zwtValidate($strToken_a)
{
	global $g_strZwtError;
	$arrResult = null;
	$arrOpened = zwtOpen($strToken_a);
	if ($arrOpened !== null)
	{
		$arrResult = zwtSessionRead($arrOpened['signature']);
		if ($arrResult === null)
		{
			$arrConfig = zwtConfig();
			if ($arrConfig['askpeers'])
			{
				$arrReply = zwtAsk(array('kind' => 'validate', 'guid' => $arrOpened['signature']));
				if (($arrReply !== null) && isset($arrReply['session']) && is_array($arrReply['session']))
				{
					zwtAcceptSession($arrReply['session'], isset($arrReply['user']) ? $arrReply['user'] : null);
					$arrResult = zwtSessionRead($arrOpened['signature']);
				}
			}
			if ($arrResult === null)
			{
				$g_strZwtError = "the token is not a login on any related site";
			}
		}
	}
	return $arrResult;
}

// a token's session gone from here and the peers; true when it was one
function zwtRevoke($strToken_a)
{
	$blnResult = false;
	$arrOpened = zwtOpen($strToken_a);
	if ($arrOpened !== null)
	{
		$blnResult = (zwtSessionRead($arrOpened['signature']) !== null);
		zwtSessionDelete($arrOpened['signature']);
		zwtFan(array('kind' => 'revoke', 'guid' => $arrOpened['signature']));
	}
	return $blnResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// accept: what a related site tells this one
// ---------------------------------------------------------------------------------------------------------------------

// a login made elsewhere becomes one here; the user is made here from the record when this site has no such account
function zwtAcceptSession($arrSession_a, $arrUser_a)
{
	global $g_strServerUsersDir;
	$blnResult = false;
	if (is_array($arrSession_a) && isset($arrSession_a['guid']) && isset($arrSession_a['userkey']) && isset($arrSession_a['username']) && preg_match('/^[0-9a-f]{32}$/', $arrSession_a['guid']))
	{
		$strLocalKey = zwtLocalUserKey($arrSession_a['userkey'], $arrSession_a['username']);
		if ((strlen($strLocalKey) == 0) && is_array($arrUser_a))
		{
			zwtAcceptUser($arrUser_a);
			$strLocalKey = zwtLocalUserKey($arrSession_a['userkey'], $arrSession_a['username']);
		}
		if (strlen($strLocalKey) > 0)
		{
			$arrSession = $arrSession_a;
			$arrSession['userkey'] = $strLocalKey;
			zwtSessionWrite($arrSession);
			$blnResult = true;
		}
	}
	return $blnResult;
}

// an account registered elsewhere made here, unless this site already has that user name (first wins) or key
function zwtAcceptUser($arrUser_a)
{
	global $g_strServerUsersDir;
	$blnResult = false;
	if (is_array($arrUser_a) && isset($arrUser_a['username']) && isset($arrUser_a['userkey']) && isset($arrUser_a['password']) && (strlen(zwtLocalUserKey($arrUser_a['userkey'], $arrUser_a['username'])) == 0))
	{
		$strUserKey = preg_replace('/[^0-9a-zA-Z\-]/', '', $arrUser_a['userkey']);
		if ((strlen($strUserKey) > 0) && !file_exists($g_strServerUsersDir . $strUserKey . '.json'))
		{
			$arrJSON = zwtUserRecord($arrUser_a);
			$arrJSON['userkey'] = $strUserKey;
			$arrJSON['devicekeys'] = array();
			$arrJSON['sharekeys'] = array();
			$arrJSON['shares'] = array();
			if (!isset($arrJSON['spaces']) || !is_array($arrJSON['spaces']))
			{
				$strDateTime = date("Y-m-d H:i:s");
				$arrJSON['spaces'] = array(array("key" => HOME_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true), array("key" => PUBLIC_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true));
			}
			createHomeDir($strUserKey);
			saveUserFile($strUserKey . '.json', $arrJSON);
			$blnResult = true;
		}
	}
	return $blnResult;
}

// the key of the local account a session belongs to: the same key, else the same user name; '' when there is none
function zwtLocalUserKey($strUserKey_a, $strUsername_a)
{
	global $g_strServerUsersDir;
	$strResult = '';
	$strKey = preg_replace('/[^0-9a-zA-Z\-]/', '', (string)$strUserKey_a);
	if ((strlen($strKey) > 0) && file_exists($g_strServerUsersDir . $strKey . '.json'))
	{
		$strResult = $strKey;
	}
	else
	{
		$strFile = findUserFileByUsername($strUsername_a);
		if (strlen($strFile) > 0)
		{
			$arrUser = getUserFile($strFile);
			$strResult = $arrUser['userkey'];
		}
	}
	return $strResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// the peers: everything on the wire is the whole JSON through the intersite scheme, base64
// ---------------------------------------------------------------------------------------------------------------------

function zwtSeal($arrMessage_a)
{
	$strResult = null;
	$arrConfig = zwtConfig();
	if ($arrConfig !== false)
	{
		$strBytes = zschemeEncode(json_encode($arrMessage_a), $arrConfig['intersite'], 'zwtRomBytes');
		if ($strBytes !== null)
		{
			$strResult = base64_encode($strBytes);
		}
	}
	return $strResult;
}

function zwtUnseal($strContent_a)
{
	$arrResult = null;
	$arrConfig = zwtConfig();
	$strBytes = base64_decode((string)$strContent_a, true);
	if (($arrConfig !== false) && ($strBytes !== false))
	{
		$strJSON = zschemeDecode($strBytes, $arrConfig['intersite'], 'zwtRomBytes');
		if ($strJSON !== null)
		{
			$arrMessage = json_decode($strJSON, true);
			if (is_array($arrMessage) && isset($arrMessage['kind']))
			{
				$arrResult = $arrMessage;
			}
		}
	}
	return $arrResult;
}

// one peer told; its reply (unsealed) or null
function zwtPeerCall($strSite_a, $arrMessage_a)
{
	global $g_fnZwtTransport;
	$arrResult = null;
	$strContent = zwtSeal($arrMessage_a);
	if ($strContent !== null)
	{
		$strReply = null;
		if ($g_fnZwtTransport !== null)
		{
			$strReply = call_user_func($g_fnZwtTransport, $strSite_a, $strContent);
		}
		else
		{
			$strReply = zwtHttpPost($strSite_a, $strContent);
		}
		if ($strReply !== null)
		{
			$arrResult = zwtUnseal($strReply);
		}
	}
	return $arrResult;
}

// the zwtpeer command posted to a site with curl (server to server only - the browser never learns of a peer); the
// reply's content, or null; a host without the curl extension cannot fan out and says so in $g_strZwtError
function zwtHttpPost($strSite_a, $strContent_a)
{
	global $g_strZwtError;
	$strResult = null;
	if (!function_exists('curl_init'))
	{
		$g_strZwtError = "the curl extension is needed to reach the related sites";
	}
	else
	{
		$strBody = json_encode(array('metadata' => array(), 'command' => 'zwtpeer', 'parameters' => array(array('name' => 'content', 'value' => $strContent_a))));
		$objCurl = curl_init($strSite_a . 'index.php');
		curl_setopt($objCurl, CURLOPT_POST, true);
		curl_setopt($objCurl, CURLOPT_POSTFIELDS, $strBody);
		curl_setopt($objCurl, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));
		curl_setopt($objCurl, CURLOPT_RETURNTRANSFER, true);
		curl_setopt($objCurl, CURLOPT_CONNECTTIMEOUT, ZWT_PEER_TIMEOUT);
		curl_setopt($objCurl, CURLOPT_TIMEOUT, ZWT_PEER_TIMEOUT);
		$strResponse = curl_exec($objCurl);
		if ($strResponse === false)
		{
			$g_strZwtError = "peer " . $strSite_a . ": " . curl_error($objCurl);
		}
		curl_close($objCurl);
		if (($strResponse !== false) && (strlen($strResponse) > 0))
		{
			$arrResponse = json_decode($strResponse, true);
			if (is_array($arrResponse) && isset($arrResponse['results']) && is_array($arrResponse['results']) && isset($arrResponse['results'][0]) && is_string($arrResponse['results'][0]))
			{
				$strResult = $arrResponse['results'][0];
			}
		}
	}
	return $strResult;
}

// every peer told; how many answered
function zwtFan($arrMessage_a)
{
	$intResult = 0;
	$arrPeers = zwtPeers();
	foreach ($arrPeers as $strSite)
	{
		if (zwtPeerCall($strSite, $arrMessage_a) !== null)
		{
			$intResult++;
		}
	}
	return $intResult;
}

// the peers asked one at a time until one answers with a session; that reply, or null
function zwtAsk($arrMessage_a)
{
	$arrResult = null;
	$arrPeers = zwtPeers();
	for ($intI = 0; ($arrResult === null) && ($intI < count($arrPeers)); $intI++)
	{
		$arrReply = zwtPeerCall($arrPeers[$intI], $arrMessage_a);
		if (($arrReply !== null) && isset($arrReply['session']) && is_array($arrReply['session']))
		{
			$arrResult = $arrReply;
		}
	}
	return $arrResult;
}

// what a peer sent (the zwtpeer command's content), acted on; the sealed reply, or '' for a message that does not decode
function zwtPeerHandle($strContent_a)
{
	$strResult = '';
	$arrMessage = zwtUnseal($strContent_a);
	if ($arrMessage !== null)
	{
		$arrReply = array('kind' => 'reply', 'ok' => false);
		if ($arrMessage['kind'] == 'session')
		{
			$arrReply['ok'] = zwtAcceptSession(isset($arrMessage['session']) ? $arrMessage['session'] : null, isset($arrMessage['user']) ? $arrMessage['user'] : null);
		}
		else if ($arrMessage['kind'] == 'user')
		{
			$arrReply['ok'] = zwtAcceptUser(isset($arrMessage['user']) ? $arrMessage['user'] : null);
		}
		else if ($arrMessage['kind'] == 'revoke')
		{
			if (isset($arrMessage['guid']))
			{
				zwtSessionDelete($arrMessage['guid']);
				$arrReply['ok'] = true;
			}
		}
		else if ($arrMessage['kind'] == 'validate')
		{
			$arrSession = isset($arrMessage['guid']) ? zwtSessionRead($arrMessage['guid']) : null;
			if ($arrSession !== null)
			{
				$arrReply['ok'] = true;
				$arrReply['session'] = $arrSession;
				$strUserFile = $arrSession['userkey'] . '.json';
				if (file_exists($GLOBALS['g_strServerUsersDir'] . basename($strUserFile)))
				{
					$arrReply['user'] = zwtUserRecord(getUserFile($strUserFile));
				}
			}
		}
		$strSealed = zwtSeal($arrReply);
		if ($strSealed !== null)
		{
			$strResult = $strSealed;
		}
	}
	return $strResult;
}

?>
