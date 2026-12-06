<?php
// inc-keylogin.php - the key login: a member logs in with a signature, not a password. The page (js/lss.js and the
// gate in js/cyborgShell.js) makes the signature from two pictures of the member's own, keeps it with the login name
// in the browser under those two pictures (the local security scheme: rolling hash + microBRICS + BRICS), and sends
// only the signature - never the pictures, and at login not even the name. This side keeps and checks signatures
// through the key store (inc-keystore.php, for now a stub on this server).
//
// On or off is inc-env.php's: KEYLOGIN (TRUE / FALSE; FALSE = the shell as it always was). The details are
// system/keylogin.json's (absent = the defaults):
//   {
//     "signaturebytes": 2048,        the size of a signature (the page makes them this size; others are refused)
//     "passwordlogin": true          the login command (name and password) still served, for accounts that have a
//                                    password; false = refused. register by password is refused whenever this is on
//   }
//
// Commands (the signature travels as base64 in content):
//   keyregister <login name> [display name]   a new account with this signature (the terms as register has them)
//   keylogin                                   logs in the account the signature belongs to (as login answers)
//   keyverify                                  says whose signature it is (metadata username) without logging in
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd.

require_once('inc-keystore.php');

$g_objKeyloginConfig = null;

function cmdKeyLogin($strContent_a)
{
	global $g_strServerUsersDir;
	$strSignature = keyloginSignature($strContent_a);
	$strId = '';
	$strUserFilename = '';

	if (zwtIsSpoke())
	{
		echo getResponseJSON("", str_replace("%%HUB%%", zwtHub(), ERR_ZWTHUBONLY), [ACTION_INVALIDATE], "");
	}
	else if ($strSignature === null)
	{
		echo getResponseJSON("", ERR_KEYSIGNATURE, [], "");
	}
	else
	{
		$strId = keystoreVerify($strSignature);
		$strUserFilename = basename($strId) . '.json';
		if ((strlen($strId) == 0) || !file_exists($g_strServerUsersDir . $strUserFilename))
		{
			echo getResponseJSON("", ERR_KEYINVALID, [ACTION_INVALIDATE], "");
		}
		else
		{
			cmdLoginGrant($strUserFilename, getUserFile($strUserFilename), 'keys');
		}
	}
}

function cmdKeyRegister($strUsername_a, $strAlias_a, $strContent_a)
{
	global $g_strServerUsersDir;
	$strSignature = keyloginSignature($strContent_a);
	$strOutput = '';
	$strUserFilename = '';
	$arrJSON = null;
	$strMessage = '';

	if ($strSignature === null)
	{
		echo getResponseJSON("", ERR_KEYSIGNATURE, [], "");
	}
	else if (strlen($strUsername_a) == 0)
	{
		echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
	}
	else if (strlen(findUserFileByUsername($strUsername_a)) > 0)
	{
		echo getResponseJSON("", ERR_USERNAMEUNAVAILABLE, [], "");
	}
	else if ((strlen(keystoreVerify($strSignature)) > 0) || !keystoreUsable($strSignature))
	{
		// someone's already, or it will not encode against itself: the page makes another
		echo getResponseJSON("", ERR_KEYSIGNATURE, [], "");
	}
	else
	{
		// the account as register makes it (its checks, its terms, its fan-out), with a password nobody is ever told
		ob_start();
		cmdRegister($strUsername_a, getGUID(), $strAlias_a);
		$strOutput = ob_get_clean();
		$strUserFilename = findUserFileByUsername($strUsername_a);
		if (strlen($strUserFilename) == 0)
		{
			echo $strOutput;		// register's own refusal (terms, blocked words...)
		}
		else
		{
			$arrJSON = getUserFile($strUserFilename);
			if (keystoreStore($arrJSON["userkey"], $strSignature))
			{
				$strMessage = str_replace("%%USERNAME%%", rtlReverse($arrJSON["username"]), MSG_KEYREGISTERED);
				echo getResponseJSON($strMessage, "", [], "", array(array("name" => "username", "value" => $arrJSON["username"])));
			}
			else
			{
				// no key kept, no account
				@unlink($g_strServerUsersDir . basename($strUserFilename));
				keyloginRemoveHome($arrJSON["userkey"]);
				echo getResponseJSON("", ERR_REGISTRATION, [], "");
			}
		}
	}
}

function cmdKeyVerify($strContent_a)
{
	global $g_strServerUsersDir;
	$strSignature = keyloginSignature($strContent_a);
	$strId = ($strSignature !== null) ? keystoreVerify($strSignature) : '';
	$strUserFilename = basename($strId) . '.json';
	$arrJSON = null;

	if ($strSignature === null)
	{
		echo getResponseJSON("", ERR_KEYSIGNATURE, [], "");
	}
	else if ((strlen($strId) == 0) || !file_exists($g_strServerUsersDir . $strUserFilename))
	{
		echo getResponseJSON("", ERR_KEYINVALID, [], "");
	}
	else
	{
		$arrJSON = getUserFile($strUserFilename);
		echo getResponseJSON("", "", [], "", array(array("name" => "username", "value" => $arrJSON["username"])));
	}
}

// the configuration as an array, read once: the switch from inc-env.php, the details from the file
function keyloginConfig()
{
	global $g_objKeyloginConfig;
	global $g_strServerSystemDir;
	$strFile = $g_strServerSystemDir . 'keylogin.json';
	$arrRead = null;

	if ($g_objKeyloginConfig === null)
	{
		// on or off is inc-env.php's (KEYLOGIN); the details are the file's, with these when it is absent
		$g_objKeyloginConfig = array('enabled' => (defined('KEYLOGIN') && (KEYLOGIN == "TRUE")), 'signaturebytes' => 2048, 'passwordlogin' => true);
		if (file_exists($strFile))
		{
			$arrRead = json_decode(file_get_contents($strFile), true);
			if (is_array($arrRead))
			{
				$g_objKeyloginConfig['signaturebytes'] = (isset($arrRead['signaturebytes']) && is_int($arrRead['signaturebytes'])) ? min(max($arrRead['signaturebytes'], 512), 65536) : 2048;
				$g_objKeyloginConfig['passwordlogin'] = !isset($arrRead['passwordlogin']) || ($arrRead['passwordlogin'] === true);
			}
		}
	}

	return $g_objKeyloginConfig;
}

function keyloginEnabled()
{
	$arrConfig = keyloginConfig();

	return $arrConfig['enabled'];
}

function keyloginPasswordLogin()
{
	$arrConfig = keyloginConfig();

	return $arrConfig['passwordlogin'];
}

// the home folder of an account that was not kept (empty: it was only just made)
function keyloginRemoveHome($strUserKey_a)
{
	global $g_strServerHomeDir;
	$strDir = $g_strServerHomeDir . basename($strUserKey_a);

	if ((strlen($strUserKey_a) > 0) && is_dir($strDir))
	{
		@rmdir($strDir);
	}
}

// the signature a request carries (base64 in content), or null when it is not one of the configured size
function keyloginSignature($strContent_a)
{
	$strResult = null;
	$arrConfig = keyloginConfig();
	$strBytes = is_string($strContent_a) ? base64_decode($strContent_a, true) : false;

	if (($strBytes !== false) && (strlen($strBytes) == $arrConfig['signaturebytes']))
	{
		$strResult = $strBytes;
	}

	return $strResult;
}

function keyloginSignatureBytes()
{
	$arrConfig = keyloginConfig();

	return $arrConfig['signaturebytes'];
}

?>
