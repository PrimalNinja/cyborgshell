<?php
// inc-lockdown.php - locking a site down: what a hosted CyborgShell may be narrowed to by configuration alone, with the
// code base unchanged. system/lockdown.json (absent = nothing locked, the shell as it always was):
//
//   {
//     "autorun": "run d:desktop.js",        every login runs this (the browser's own autorun setting is not consulted)
//     "gate": true,                         the page shows a login / sign-up panel in place of the terminal until logged in
//     "terms": "forum/terms.txt",           a file under the data root: shown at sign up; register is refused unless the
//                                           request's metadata "terms" carries the file's version (its md5, see terms command)
//     "commands": ["load", "dir", ...],     the only commands anyone but a maintainer (READONLY_MAINTAINERS) may run; absent = all
//     "desktop": {                          read by the desktop (handed to the page in g_objCyborgShellConfig.lockdown)
//       "tiles": ["YouTube", "Settings", "Exit"],   the desktop's own tiles that stay (by title); absent = all of them
//       "table": false,                     no Table Setup, no seats: one person, one screen
//       "terminal": false,                  no Terminal tile and no shell typed at
//       "open": ["forum-home"]              installed applications' tiles (manifest ids) opened when the desktop starts
//     }
//   }
//
// Everything here is read-only: nothing writes the file. A maintainer is never locked out of a command, so a locked
// site can still be looked after from its own terminal.
// (c) 2026 Cyborg Unicorn Pty Ltd.

$g_objLockdownConfig = null;

// the configuration as an array ('' keys absent = defaults), read once
function lockdownConfig()
{
	global $g_objLockdownConfig;
	global $g_strServerSystemDir;
	$strFile = $g_strServerSystemDir . 'lockdown.json';
	$arrRead = null;

	if ($g_objLockdownConfig === null)
	{
		$g_objLockdownConfig = array();
		if (file_exists($strFile))
		{
			$arrRead = json_decode(file_get_contents($strFile), true);
			if (is_array($arrRead))
			{
				$g_objLockdownConfig = $arrRead;
			}
		}
	}

	return $g_objLockdownConfig;
}

// whether this person may run the command: everything when nothing is locked or they maintain the site, else the list
function lockdownAllows($strCommand_a)
{
	$arrConfig = lockdownConfig();
	$blnResult = true;

	if (isset($arrConfig['commands']) && is_array($arrConfig['commands']) && !isReadOnlyMaintainer())
	{
		$blnResult = in_array($strCommand_a, $arrConfig['commands']);
	}

	return $blnResult;
}

// the autorun every login runs ('' = the browser's own setting)
function lockdownAutorun()
{
	$arrConfig = lockdownConfig();
	return (isset($arrConfig['autorun']) && is_string($arrConfig['autorun'])) ? $arrConfig['autorun'] : '';
}

// the desktop's part of the configuration (an object for the page, empty when there is none)
function lockdownDesktop()
{
	$arrConfig = lockdownConfig();
	return (isset($arrConfig['desktop']) && is_array($arrConfig['desktop'])) ? $arrConfig['desktop'] : new stdClass();
}

function lockdownGate()
{
	$arrConfig = lockdownConfig();
	return isset($arrConfig['gate']) && ($arrConfig['gate'] === true);
}

// the terms and conditions text ('' when the site has none, or the file named is missing)
function lockdownTermsText()
{
	global $g_strServerDataRoot;
	$arrConfig = lockdownConfig();
	$strResult = '';
	$strFile = '';

	if (isset($arrConfig['terms']) && is_string($arrConfig['terms']) && (strlen($arrConfig['terms']) > 0) && (strpos($arrConfig['terms'], '..') === false))
	{
		$strFile = $g_strServerDataRoot . $arrConfig['terms'];
		if (file_exists($strFile))
		{
			$strResult = file_get_contents($strFile);
		}
	}

	return $strResult;
}

// the version a sign-up must quote back: the text's md5 ('' = no terms, nothing to accept)
function lockdownTermsVersion()
{
	$strText = lockdownTermsText();
	return (strlen($strText) > 0) ? md5($strText) : '';
}

// whether a request accepts the current terms: metadata "terms" carries the version (always true where there are none)
function lockdownTermsAccepted()
{
	global $g_arrRequestMetadata;
	$strVersion = lockdownTermsVersion();
	$blnResult = true;

	if (strlen($strVersion) > 0)
	{
		$blnResult = isset($g_arrRequestMetadata['terms']) && is_string($g_arrRequestMetadata['terms']) && ($g_arrRequestMetadata['terms'] === $strVersion);
	}

	return $blnResult;
}

?>
