<?php

// session variables
$g_strUserKey = "";
$g_strUsername = "";

$g_strCurrentSpace = PUBLIC_SPACENAME;
$g_strCurrentDir = $g_strServerPublicDir;

$g_strUserSpace = "";
$g_strUserDir = "";

$g_strCurrentLanguage = "";

// START should be preserved based on cookie
if (isset($_SESSION['server_userkey']))
{
	$g_strUserKey = $_SESSION['server_userkey'];
}

if (isset($_SESSION['server_username']))
{
	$g_strUsername = $_SESSION['server_username'];
}

if (isset($_SESSION['server_currentspace']))
{
	$g_strCurrentSpace = $_SESSION['server_currentspace'];
}

if (isset($_SESSION['server_currentdir']))
{
	$g_strCurrentDir = $_SESSION['server_currentdir'];
}

if (isset($_SESSION['server_userspace']))
{
	$g_strUserSpace = $_SESSION['server_userspace'];
}

if (isset($_SESSION['server_userdir']))
{
	$g_strUserDir = $_SESSION['server_userdir'];
}

if (isset($_SESSION['server_currentlanguage']))
{
	$g_strCurrentLanguage = $_SESSION['server_currentlanguage'];
}
// END should be preserved based on cookie

if (isset($_SESSION['server_currentdevicekey']))
{
	$g_strCurrentDeviceKey = $_SESSION['server_currentdevicekey'];
}

if (strlen($g_strCurrentLanguage) == 0)
{
	$g_strCurrentLanguage = "english";
}

$g_strEnvNotesFile = __DIR__ . '/notes.txt';
$g_strEnvStartupFile = __DIR__ . '/startup.txt';
$g_strEnvHelpIndexFile = $g_strServerHelpDir . $g_strCurrentLanguage . '/index.txt';

// parameters
$g_strIPAddress = "";
$g_strUserAgent = "";
$g_strCommandLine = "";
$g_strF1 = "";
$g_strF2 = "";
$g_strP1 = "";
$g_strP2 = "";
$g_strP3 = "";
$g_strR = "";
$strContent = "";
$g_arrRequestMetadata = array();
$blnContinue = false;

if (ENABLEAGENTS == 'TRUE')
{
	if (ISSET($_SERVER['HTTP_USER_AGENT'])) { $g_strUserAgent = $_SERVER['HTTP_USER_AGENT']; }
}

if (ENABLEIPADDRESSES == 'TRUE')
{
	if (ISSET($_SERVER['REMOTE_ADDR'])) { $g_strIPAddress = $_SERVER['REMOTE_ADDR']; }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') 
{
	// JSON request: { "metadata": [], "command": "", "parameters": [{ "name": "", "value": "" }, ...] }, parameters in any order
	$arrRequest = json_decode(file_get_contents('php://input'), true);
	$arrParameters = array();
	// a sealed request (inc-jsconnect.php, command "s"): the ordinary request it carries takes its place, and the
	// response goes back sealed the same way; one that cannot be opened has been answered already
	if (is_array($arrRequest) && isset($arrRequest['command']) && ($arrRequest['command'] === 's') && isset($arrRequest['parameters']) && is_array($arrRequest['parameters']))
	{
		$arrSealedParameters = array();
		foreach ($arrRequest['parameters'] as $arrParameter)
		{
			if (is_array($arrParameter) && isset($arrParameter['name']) && is_string($arrParameter['name']) && array_key_exists('value', $arrParameter))
			{
				$arrSealedParameters[$arrParameter['name']] = $arrParameter['value'];
			}
		}
		$arrRequest = jsconnectUnseal($arrSealedParameters);
		if ($arrRequest === null)
		{
			exit;
		}
	}
	if (is_array($arrRequest) && ISSET($arrRequest['metadata']) && is_array($arrRequest['metadata']))
	{
		foreach ($arrRequest['metadata'] as $arrItem)
		{
			if (is_array($arrItem) && ISSET($arrItem['name']) && is_string($arrItem['name']) && array_key_exists('value', $arrItem))
			{
				$g_arrRequestMetadata[$arrItem['name']] = $arrItem['value'];
			}
		}
	}
	if (is_array($arrRequest) && ISSET($arrRequest['parameters']) && is_array($arrRequest['parameters']))
	{
		foreach ($arrRequest['parameters'] as $arrParameter)
		{
			if (is_array($arrParameter) && ISSET($arrParameter['name']) && is_string($arrParameter['name']) && array_key_exists('value', $arrParameter))
			{
				$arrParameters[$arrParameter['name']] = $arrParameter['value'];
			}
		}
	}

	if (is_array($arrRequest) && ISSET($arrRequest['command'])) { $g_strCommandLine = $arrRequest['command'] . ''; }
	if (ISSET($arrParameters['f1'])) { $g_strF1 = sanitizeFilename($arrParameters['f1'] . ''); }
	if (ISSET($arrParameters['f2'])) { $g_strF2 = sanitizeFilename($arrParameters['f2'] . ''); }
	if (ISSET($arrParameters['p1'])) { $g_strP1 = sanitizeParameter($arrParameters['p1'] . ''); }
	if (ISSET($arrParameters['p2'])) { $g_strP2 = sanitizeParameter($arrParameters['p2'] . ''); }
	if (ISSET($arrParameters['p3'])) { $g_strP3 = sanitizeParameter($arrParameters['p3'] . ''); }
	if (ISSET($arrParameters['r'])) { $g_strR = sanitizeParameter($arrParameters['r'] . ''); }
	if (ISSET($arrParameters['content'])) { $strContent = $arrParameters['content']; }
	$blnContinue = true;
}

if (ENABLEGET == 'TRUE')
{
	if ($_SERVER['REQUEST_METHOD'] === 'GET') 
	{
		if (ISSET($_GET['commandline'])) { $g_strCommandLine = $_GET['commandline'] . ''; }
		if (ISSET($_GET['f1'])) { $g_strF1 = sanitizeFilename($_GET['f1'] . ''); }
		if (ISSET($_GET['f2'])) { $g_strF2 = sanitizeFilename($_GET['f2'] . ''); }
		if (ISSET($_GET['p1'])) { $g_strP1 = sanitizeParameter($_GET['p1'] . ''); }
		if (ISSET($_GET['p2'])) { $g_strP2 = sanitizeParameter($_GET['p2'] . ''); }
		if (ISSET($_GET['p3'])) { $g_strP3 = sanitizeParameter($_GET['p3'] . ''); }
		if (ISSET($_GET['r'])) { $g_strR = sanitizeParameter($_GET['r'] . ''); }
		if (ISSET($_GET['content'])) { $strContent = $_GET['content']; }
		$blnContinue = true;
	}
}

// a login the session carries is only as good as the account behind it. The session was logged in on a device key:
// the account must still be there and that key still one of its active devices. Otherwise - the site's files replaced
// under a page left open, the account removed, the device logged out from somewhere else - the session's login ends
// here: the page left open on a desktop is no longer let through on the strength of the session alone (it was, with
// the keeper's rights, until its next reload). The page still believes it is logged in, so the session remembers
// that it has to be told: the router answers its next command with "login not current" and the invalidate action
// instead of running it as a visitor's (inc-routing.php), and the gate comes up.
if ((strlen($g_strUserKey) > 0) && !sessionLoginCurrent($g_strUserKey, isset($_SESSION['server_currentdevicekey']) ? $_SESSION['server_currentdevicekey'] : ''))
{
	invalidateServer();
	$g_strCurrentDeviceKey = '';
	$_SESSION['server_currentdevicekey'] = '';
	$_SESSION['server_loginended'] = true;
}

// the device key comes with every request in its metadata: if the session has lost its login (e.g. it expired
// while the page stayed open), put it back, the same way validatecookie does (cmdValidateCookie in inc-commands.php)
if ((strlen($g_strUserKey) == 0) && ISSET($g_arrRequestMetadata['devicekey']) && is_string($g_arrRequestMetadata['devicekey']) && (strlen($g_arrRequestMetadata['devicekey']) > 0))
{
	// find the device cookie, can only validate against active devices
	$strFoundUserFilename = findUserFileByDeviceKey($g_arrRequestMetadata['devicekey'], true);
	if (strlen($strFoundUserFilename) > 0)
	{
		$arrJSON = getUserFile($strFoundUserFilename);
	
		$g_strUserKey = $arrJSON["userkey"];
		$g_strUsername = $arrJSON["username"];
		
		// users default to their own home when logging in and having their cookie validated
		$g_strUserSpace = HOME_SPACENAME;
		$g_strUserDir = $g_strServerHomeDir . $g_strUserKey . '/';

		$g_strCurrentSpace = $g_strUserSpace;
		$g_strCurrentDir = $g_strUserDir;

		$_SESSION['server_userkey'] = $g_strUserKey;
		$_SESSION['server_username'] = $g_strUsername;
		
		$_SESSION['server_userspace'] = $g_strUserSpace;
		$_SESSION['server_userdir'] = $g_strUserDir;

		$_SESSION['server_currentspace'] = $g_strCurrentSpace;
		$_SESSION['server_currentdir'] = $g_strCurrentDir;

		$g_strCurrentDeviceKey = $g_arrRequestMetadata['devicekey'];
		$_SESSION['server_currentdevicekey'] = $g_strCurrentDeviceKey;
	}
}

?>
