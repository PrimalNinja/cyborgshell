<?php

// user file utils

function canAliasSpace($strSpaceKey_a)
{
	return (($strSpaceKey_a == HOME_SPACENAME) || ($strSpaceKey_a == DEMO_SPACENAME) || ($strSpaceKey_a == PUBLIC_SPACENAME));
}

function createHomeDir($strUserKey_a)
{
	global $g_strServerHomeDir;
	
	mkdir($g_strServerHomeDir . $strUserKey_a);
}

function findUserFileByDeviceKey($strDeviceKey_a, $blnActive_a)
{
	return findUserFileByKeySetKey("devicekeys", $strDeviceKey_a, $blnActive_a);
}

function findUserFileByKeySetKey($strKeySet_a, $strKey_a, $blnActive_a)
{
	global $g_strServerUsersDir;
	
	$strResult = "";
	
	$arrFiles = scandir($g_strServerUsersDir);
	$arrFiles = array_diff($arrFiles, array('..', '.'));

	//find the file based on a property value
	foreach ($arrFiles as $strSearchFilename) 
	{
		$strUserFile = $g_strServerUsersDir . basename($strSearchFilename); // Prevent directory traversal
		
		$strJSON = file_get_contents($strUserFile);
		$arrJSON = json_decode($strJSON, true);

		foreach ($arrJSON[$strKeySet_a] as $objKey) 
		{
			$strKey = $objKey["key"];
			$blnActive = $objKey["isactive"];
			
			if ($blnActive_a)
			{
				if (($strKey == $strKey_a) && ($blnActive))
				{
					$strResult = $strSearchFilename;
					break 2;
				}
			}
			else
			{
				if ($strKey == $strKey_a)
				{
					$strResult = $strSearchFilename;
					break 2;
				}
			}
		}
	}
	
	return $strResult;
}

function findUserFileByShareKey($strShareKey_a, $blnActive_a)
{
	return findUserFileByKeySetKey("sharekeys", $strShareKey_a, $blnActive_a);
}

function findUserFileByUserKey($strUserKey_a)
{
	return findUserFileByPropertyValue("userkey", $strUserKey_a);
}

function findUserFileByUsername($strUsername_a)
{
	return findUserFileByPropertyValue("username", $strUsername_a);
}

function findUserFileByPropertyValue($strProperty_a, $strValue_a)
{
	global $g_strServerUsersDir;
	
	$strResult = "";
	
	$arrFiles = scandir($g_strServerUsersDir);
	$arrFiles = array_diff($arrFiles, array('..', '.'));

	//find the file based on a property value
	foreach ($arrFiles as $strSearchFilename) 
	{
		$strUserFile = $g_strServerUsersDir . basename($strSearchFilename); // Prevent directory traversal
		
		$strJSON = file_get_contents($strUserFile);
		$arrJSON = json_decode($strJSON, true);
		
		if ($arrJSON[$strProperty_a] == $strValue_a)
		{
			$strResult = $strSearchFilename;
			break;
		}
	}
	
	return $strResult;
}

function getCurrentUserFile()
{
	global $g_strUserKey;
	
	$strUserKey = $g_strUserKey;
	
	if (strlen($strUserKey) == 0)
	{
		$strUserKey = PUBLIC_USERKEY;
	}
	
	$strFilename = $strUserKey.'.json';

	return getUserFile($strFilename);
}

function getUserFile($strFilename_a)
{
	global $g_strServerUsersDir;
	
	$strUserFile = $g_strServerUsersDir . basename($strFilename_a); // Prevent directory traversal
	
	$strJSON = file_get_contents($strUserFile);
	$arrJSON = json_decode($strJSON, true);
	
	return $arrJSON;
}

function hasBlockedWords($str_a)
{
	global $g_strServerSystemDir;
	
	$strBlockedWordsFile = $g_strServerSystemDir . "blockedwords.txt";
	return matchesPatternFile($strBlockedWordsFile, $str_a);
}

function isRTLLanguage()
{
	global $g_arrRTLLanguages;
	global $g_strCurrentLanguage;
	
	$blnResult = false;
	
	if (in_array($g_strCurrentLanguage, $g_arrRTLLanguages))
	{
		$blnResult = true;
	}
	
	return $blnResult;
}

function matchesPatternFile($strFilename_a, $str_a)
{
	$blnResult = false;
	$arrPatterns = [];
	
	if (file_exists($strFilename_a)) 
	{
		$arrPatterns = explode("\n", file_get_contents($strFilename_a));
	}
	
	foreach ($arrPatterns as $strPattern)
	{
		if ((trim($strPattern) !== '') && (preg_match('/' . $strPattern . '/i', $str_a)))
		{
			$blnResult = true;
			break;
		}
	}
	
	return $blnResult;
}

function saveCurrentUserFile($arrJSON_a)
{
	global $g_strUserKey;
	
	if (strlen($g_strUserKey) > 0)
	{
		saveUserFile($g_strUserKey.'.json', $arrJSON_a);
	}
}

function saveUserFile($strUserKey_a, $arrJSON_a)
{
	global $g_strServerUsersDir;
	
	if (strlen($strUserKey_a) > 0)
	{
		$strUserFile = $g_strServerUsersDir . basename($strUserKey_a); // Prevent directory traversal
		
		$strJSON = json_encode($arrJSON_a);
		
		$strJSON = beautifyJSON($strJSON);
		if (strlen($strJSON) == 0)
		{
			throw new Exception(ERR_SYSTEMJSON);
		}
		
		file_put_contents($strUserFile, $strJSON);
	}
}

// security utils

function inDemoAreaNoWriteAccess()
{
	global $g_strCurrentDir;
	global $g_strCurrentSpace;
	
	return ((($g_strCurrentSpace == DEMO_SPACENAME) || ($g_strCurrentDir == DEMO_DIRNAME)) && !validLogin());
}


// the read-only spaces (demo, c:, d:, the application spaces): nobody writes there, however they got there (a share,
// an alias, the space's name), except the maintainers listed in READONLY_MAINTAINERS
function inReadOnlyAreaNoWriteAccess()
{
	global $g_strCurrentDir;
	global $g_strServerHomeDir;
	global $g_strServerCDir;
	global $g_strServerDDir;

	$blnResult = false;
	$strCurrent = realpath($g_strCurrentDir);
	$strDemo = realpath($g_strServerHomeDir . DEMO_DIRNAME);
	$strC = realpath($g_strServerCDir);
	$strD = realpath($g_strServerDDir);

	if (($strCurrent !== false) && ((($strDemo !== false) && ($strCurrent == $strDemo)) || (($strC !== false) && ($strCurrent == $strC)) || (($strD !== false) && ($strCurrent == $strD)) || inApplicationSpaceDir($strCurrent)))
	{
		$blnResult = !isReadOnlyMaintainer();
	}

	return $blnResult;
}

// the volume a name is on: 'c' ("c:translate.xfrm", "C:*.xfrm"), 'd' ("d:desktop.js"), 'u' ("u:youtube-library.json":
// the logged-in user's own data folder, home-data/<user>), an application space's key
// ("tools:mainform.js" -> "tools"), or '' (an ordinary name)
function volumeOf($strName_a)
{
	$strResult = '';
	$strStart = strtolower(substr($strName_a, 0, 2));
	$intColon = strpos($strName_a, ':');

	if (($strStart == 'c:') || ($strStart == 'd:') || ($strStart == 'b:') || ($strStart == 'p:') || ($strStart == 'n:') || ($strStart == 'u:'))
	{
		$strResult = substr($strStart, 0, 1);
	}
	else if (($intColon !== false) && ($intColon > 1) && isApplicationSpace(substr($strName_a, 0, $intColon)))
	{
		$strResult = substr($strName_a, 0, $intColon);
	}

	return $strResult;
}

// the application spaces: every top-level folder with an app.json in it - a group of applications installed as one
// - read by everyone as the volume "<key>:", entered with "space <key>", written only by the maintainers (a space is
// installed and changed through the builder's publish / build / unpublish)
function applicationSpaces()
{
	global $g_strServerDataRoot;
	static $arrCache = null;
	$arrFound = array();
	$arrEntries = null;
	$intI = 0;

	if ($arrCache === null)
	{
		$arrEntries = @scandir($g_strServerDataRoot);
		if (is_array($arrEntries))
		{
			for ($intI = 0; $intI < count($arrEntries); $intI++)
			{
				if (($arrEntries[$intI] != '.') && ($arrEntries[$intI] != '..') && ($arrEntries[$intI] != USERS_DIRNAME) && ($arrEntries[$intI] != HOME_DIRNAME) && is_dir($g_strServerDataRoot . $arrEntries[$intI]) && file_exists($g_strServerDataRoot . $arrEntries[$intI] . '/' . APPLICATION_MANIFEST))
				{
					$arrFound[] = $arrEntries[$intI];
				}
			}
		}
		$arrCache = $arrFound;
	}

	return $arrCache;
}

function isApplicationSpace($strKey_a)
{
	return (strlen($strKey_a) > 0) && in_array($strKey_a, applicationSpaces());
}

function isApplicationVolume($strVolume_a)
{
	return (strlen($strVolume_a) > 1) && isApplicationSpace($strVolume_a);
}

// an application space's manifest (app.json) as JSON text, "{}" when unreadable
function applicationManifest($strKey_a)
{
	global $g_strServerDataRoot;
	$strResult = '{}';

	if (isApplicationSpace($strKey_a) && file_exists($g_strServerDataRoot . $strKey_a . '/' . APPLICATION_MANIFEST))
	{
		$strResult = file_get_contents($g_strServerDataRoot . $strKey_a . '/' . APPLICATION_MANIFEST);
		if (substr($strResult, 0, 3) == "\xEF\xBB\xBF")
		{
			$strResult = substr($strResult, 3);
		}
	}

	return $strResult;
}

function applicationTitle($strKey_a)
{
	$strResult = $strKey_a;
	$objManifest = json_decode(applicationManifest($strKey_a), true);

	if (is_array($objManifest) && isset($objManifest['title']) && is_string($objManifest['title']))
	{
		$strResult = $objManifest['title'];
	}

	return $strResult;
}

// the package volumes: 'p' (production: packages/prod, read by everyone, written by developers) and 'n'
// (non-production: packages/dev, developers only)
function isPackageVolume($strVolume_a)
{
	return (($strVolume_a == 'p') || ($strVolume_a == 'n'));
}

// whether the person logged in is a developer: for now, whoever has the Application Builder (b:); later this
// is where opening it up to everyone (an app store) starts
function isDeveloper()
{
	return hasBuilder();
}

function isCVolumeName($strName_a)
{
	return (volumeOf($strName_a) != '');
}

// the name without its volume (what's left is still only ever a file name in that volume's folder)
function stripCVolume($strName_a)
{
	return isCVolumeName($strName_a) ? substr($strName_a, strlen(volumeOf($strName_a)) + 1) : $strName_a;
}

// a volume's folder
function volumeDir($strVolume_a)
{
	global $g_strServerCDir;
	global $g_strServerDDir;
	global $g_strServerHomeDir;
	global $g_strServerPackagesDir;
	global $g_strServerDataRoot;
	global $g_strServerHomeDataDir;
	global $g_strUserKey;

	$strResult = $g_strServerCDir;

	if ($strVolume_a == 'u')
	{
		// the logged-in user's own data folder, made on first use; the router lets nobody in without a login
		$strResult = $g_strServerHomeDataDir . basename($g_strUserKey) . '/';
		if ((strlen($g_strUserKey) > 0) && !is_dir($strResult))
		{
			@mkdir($strResult, 0775, true);
		}
	}
	else if ($strVolume_a == 'd')
	{
		$strResult = $g_strServerDDir;
	}
	else if ($strVolume_a == 'b')
	{
		$strResult = $g_strServerHomeDir . BUILDER_DIRNAME . '/';
	}
	else if ($strVolume_a == 'p')
	{
		$strResult = $g_strServerPackagesDir . 'prod/';
	}
	else if ($strVolume_a == 'n')
	{
		$strResult = $g_strServerPackagesDir . 'dev/';
	}
	else if (isApplicationVolume($strVolume_a))
	{
		$strResult = $g_strServerDataRoot . $strVolume_a . '/';
	}

	// the package folders are made on first use
	if (isPackageVolume($strVolume_a) && !is_dir($strResult))
	{
		@mkdir($strResult, 0775, true);
	}

	return $strResult;
}

// whether the person logged in has the Application Builder (its project is among their spaces): only they may read b:
function hasBuilder()
{
	$blnResult = false;
	$arrJSON = null;
	$intI = 0;

	if (validLogin())
	{
		$arrJSON = getCurrentUserFile();
		if (is_array($arrJSON) && isset($arrJSON['spaces']) && is_array($arrJSON['spaces']))
		{
			for ($intI = 0; $intI < count($arrJSON['spaces']); $intI++)
			{
				if (isset($arrJSON['spaces'][$intI]['key']) && ($arrJSON['spaces'][$intI]['key'] == BUILDER_DIRNAME))
				{
					$blnResult = true;
				}
			}
		}
	}

	return $blnResult;
}

// the volume for this command: its folder, under its own name (C, D)
function useCVolume($strVolume_a = 'c')
{
	global $g_strCurrentDir;
	global $g_strCurrentSpace;

	$g_strCurrentDir = volumeDir($strVolume_a);
	$g_strCurrentSpace = isApplicationVolume($strVolume_a) ? $strVolume_a : strtoupper($strVolume_a);
}

// whether a directory (a realpath) is one of the application spaces
function inApplicationSpaceDir($strRealDir_a)
{
	global $g_strServerDataRoot;

	$blnResult = false;
	$arrSpaces = applicationSpaces();
	$intI = 0;
	$strSpace = '';

	for ($intI = 0; $intI < count($arrSpaces); $intI++)
	{
		$strSpace = realpath($g_strServerDataRoot . $arrSpaces[$intI]);
		if (($strSpace !== false) && ($strSpace == $strRealDir_a))
		{
			$blnResult = true;
		}
	}

	return $blnResult;
}

// whether the space you're in is the desktop project (where the desktop's sources are, and run)
function inDesktopSource()
{
	global $g_strCurrentDir;
	global $g_strServerHomeDir;

	$strCurrent = realpath($g_strCurrentDir);
	$strSource = realpath($g_strServerHomeDir . DESKTOPSOURCE_DIRNAME);

	return (($strCurrent !== false) && ($strSource !== false) && ($strCurrent == $strSource));
}

// whether the person logged in may change the read-only spaces (by login name or user key)
function isReadOnlyMaintainer()
{
	global $g_strUserKey;

	$blnResult = false;
	$arrMaintainers = array();
	$arrJSON = null;
	$strUsername = '';

	if (defined('READONLY_MAINTAINERS') && validLogin())
	{
		$arrMaintainers = array_map('trim', explode(',', strtolower(READONLY_MAINTAINERS)));
		$arrJSON = getCurrentUserFile();
		if (is_array($arrJSON) && isset($arrJSON['username']))
		{
			$strUsername = strtolower($arrJSON['username']);
		}
		$blnResult = in_array(strtolower($g_strUserKey), $arrMaintainers) || ((strlen($strUsername) > 0) && in_array($strUsername, $arrMaintainers));
	}

	return $blnResult;
}

function invalidateServer()
{
	global $g_strServerPublicDir;
	
	global $g_strUserKey;
	global $g_strUsername;
	
	global $g_strUserSpace;
	global $g_strUserDir;
	
	global $g_strCurrentSpace;
	global $g_strCurrentDir;
	
	$g_strUserKey = "";
	$g_strUsername = "";
	
	$g_strUserSpace = "";
	$g_strUserDir = "";

	$g_strCurrentSpace = PUBLIC_SPACENAME;
	$g_strCurrentDir = $g_strServerPublicDir;
	
	$g_strCurrentLanguage = "english";
	
	$_SESSION['server_userkey'] = $g_strUserKey;
	$_SESSION['server_username'] = $g_strUsername;

	$_SESSION['server_userspace'] = $g_strUserSpace;
	$_SESSION['server_userdir'] = $g_strUserDir;

	$_SESSION['server_currentspace'] = $g_strCurrentSpace;
	$_SESSION['server_currentdir'] = $g_strCurrentDir;
	
	$_SESSION['server_currentlanguage'] = $g_strCurrentLanguage;
}

// is the login a session carries still good? The account file is there and the device key the session logged in on
// is still one of that account's active devices (one file read - the session knows whose it is). A session with no
// device key has nothing to stand on.
function sessionLoginCurrent($strUserKey_a, $strDeviceKey_a)
{
	$blnResult = false;
	$arrJSON = null;

	if (is_string($strDeviceKey_a) && (strlen($strDeviceKey_a) > 0) && validUser($strUserKey_a))
	{
		$arrJSON = getUserFile($strUserKey_a . '.json');
		if (is_array($arrJSON) && isset($arrJSON['devicekeys']) && is_array($arrJSON['devicekeys']))
		{
			foreach ($arrJSON['devicekeys'] as $objKey)
			{
				if (is_array($objKey) && isset($objKey['key']) && ($objKey['key'] === $strDeviceKey_a) && !empty($objKey['isactive']))
				{
					$blnResult = true;
				}
			}
		}
	}

	return $blnResult;
}

function sanitizeFilename($strFilename_a) 
{
	$strResult = $strFilename_a;
	$strVolume = '';

	// a volume name keeps its c: or d: (the rest is cleaned like any file name, and only ever names a file in that
	// volume's folder)
	if ((strtolower(substr($strResult, 0, 2)) == 'c:') || (strtolower(substr($strResult, 0, 2)) == 'd:') || (strtolower(substr($strResult, 0, 2)) == 'b:') || (strtolower(substr($strResult, 0, 2)) == 'p:') || (strtolower(substr($strResult, 0, 2)) == 'n:') || (strtolower(substr($strResult, 0, 2)) == 'u:'))
	{
		$strVolume = strtolower(substr($strResult, 0, 2));
		$strResult = substr($strResult, 2);
	}
	else if (isApplicationVolume(volumeOf($strResult)))
	{
		// an application space's volume ("<key>:") is kept whole; what follows is a file name like any other
		$strVolume = volumeOf($strResult) . ':';
		$strResult = substr($strResult, strlen($strVolume));
	}
	
    // Remove any directory traversal characters
    $strResult = str_replace(array('../', './', '/'), '', $strResult);

    // Remove any special characters that are not allowed in filenames
    $strResult = preg_replace('/[<>:"\/\\|?*]/', '', $strResult);

    // Remove any leading or trailing whitespace
    $strResult = trim($strResult);

    return $strVolume . $strResult;
}

function sanitizeParameter($strParam_a)
{
	return $strParam_a;
}

function validLogin()
{
	global $g_strUserKey;
	
	return (strlen($g_strUserKey) > 0);
}

function validCurrentUser()
{
	global $g_strUserKey;

	return validUser($g_strUserKey);
}

function validUser($strUserKey_a)
{
	global $g_strServerUsersDir;
	
	$blnResult = false;
	
	if (strlen($strUserKey_a) > 0)
	{
		$strFilename = $strUserKey_a.'.json';
		$strUserFile = $g_strServerUsersDir . basename($strFilename); // Prevent directory traversal
		$blnResult = file_exists($strUserFile);
	}
	
	return $blnResult;
}

// other utils

function arrayFindByKey($arrData_a, $strArrayKey_a, $strSearchKey_a)
{
	$intResult = -1;
	
    foreach ($arrData_a as $intIndex => $objItem)
    {
        if (isset($objItem[$strArrayKey_a]) && $objItem[$strArrayKey_a] == $strSearchKey_a)
        {
            $intResult = $intIndex;
			break;
        }
    }
    return $intResult;
}

function beautifyJSON($strJSON_a)
{
	$strResult = $strJSON_a;
	
	if ($arrJSON = json_decode($strResult, true))
	{
		if ($strResult = json_encode($arrJSON, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES))
		{
			$strResult = str_replace("    ", "\t", $strResult);
			$strResult = str_replace("\n", "\r\n", $strResult);
		}
	}
	
	return $strResult;
}

function getBrowser($strAgent_a)
{
	$strResult = "";
	
	//$arrBrowser = get_browser($strAgent_a);
	//$strResult = $arrBrowser["parent"] . " " . $arrBrowser["version"] . " " . $arrBrowser["platform"];
	
	$strResult = $strAgent_a;
	
	return $strResult;
}

// JSON response: { "result": 0, "message": "", "results": [], "metadata": [{ "name": "", "value": "" }, ...] }
// result: 0 = good, 1 = bad, 3 = redirect, 4 = logout, 5 = download; error, actions, rtllanguage, any extra
// metadata (e.g. login's username and devicekey) and the request's dataid go in metadata
function getResponseJSON($strMessage_a, $strError_a, $arrActions_a, $strContent_a, $arrMetadata_a = array())
{
	global $g_arrRequestMetadata;
	
	if (in_array(ACTION_INVALIDATE, $arrActions_a))
	{
		invalidateServer();
	}
	
	$strMessage = $strMessage_a;
	$strError = $strError_a;
	$strMessage = str_replace("<", "&#x2329;", $strMessage);
	$strMessage = str_replace(">", "&#x232A;", $strMessage);
	$strError = str_replace("<", "&#x2329;", $strError);
	$strError = str_replace(">", "&#x232A;", $strError);
	
	$blnIsRTLLanguage = isRTLLanguage();
	
	$intResult = RESULT_GOOD;
	if (in_array(ACTION_INVALIDATE, $arrActions_a))
	{
		$intResult = RESULT_LOGOUT;
	}
	else if (strlen($strError_a) > 0)
	{
		$intResult = RESULT_BAD;
	}
	
	$arrMetadata = array(
		array("name" => "error", "value" => $strError),
		array("name" => "actions", "value" => $arrActions_a),
		array("name" => "rtllanguage", "value" => $blnIsRTLLanguage)
	);
	
	foreach ($arrMetadata_a as $arrItem)
	{
		$arrMetadata[] = $arrItem;
	}
	
	if (isset($g_arrRequestMetadata['dataid']))
	{
		$arrMetadata[] = array("name" => "dataid", "value" => $g_arrRequestMetadata['dataid']);
	}
	
	$arrResponse = array(
		"result" => $intResult,
		"message" => $strMessage,
		"results" => array($strContent_a),
		"metadata" => $arrMetadata
	);

	return json_encode($arrResponse);
}

// a response that sends the page to a URL (RESULT_REDIRECT; the page goes to metadata url and nothing else is shown)
function getRedirectJSON($strURL_a)
{
	$arrResponse = array(
		"result" => RESULT_REDIRECT,
		"message" => "",
		"results" => array(""),
		"metadata" => array(
			array("name" => "error", "value" => ""),
			array("name" => "actions", "value" => array()),
			array("name" => "rtllanguage", "value" => isRTLLanguage()),
			array("name" => "url", "value" => $strURL_a)
		)
	);

	return json_encode($arrResponse);
}

function getGuid()
{
    return str_replace('.', '-', uniqid('', true));
}

function rtlReverse($str_a)
{
	$strResult = $str_a;
	if (isRTLLanguage())
	{
		$strResult = strrev($strResult);
	}
	return $strResult;
}

?>
