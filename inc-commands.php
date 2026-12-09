<?php

// general commands

function cmdLanguage($strLanguage_a)
{
	global $g_arrValidLanguages;
	global $g_strCurrentLanguage;

	if ((strlen($g_strCurrentLanguage) > 0) && (in_array($strLanguage_a, $g_arrValidLanguages)))
	{
		$g_strCurrentLanguage = $strLanguage_a;
		$_SESSION['server_currentlanguage'] = $g_strCurrentLanguage;

		$arrActions = array();
		if (isRTLLanguage())
		{
			$arrActions[] = ACTION_RTL;
		}
		else
		{
			$arrActions[] = ACTION_LTR;
		}
		
		$strMessage = rtlReverse($g_strCurrentLanguage);
		$strContent = $g_strCurrentLanguage;
		echo getResponseJSON($strMessage, "", $arrActions, $g_strCurrentLanguage);
	}
	else
	{
		$strMessage = rtlReverse($g_strCurrentLanguage);
		$strContent = $g_strCurrentLanguage;
		echo getResponseJSON($strMessage, "", [], $g_strCurrentLanguage);
	}
}

function cmdLanguages()
{
	global $g_arrValidLanguages;
	
	$strMessage = "";
	$strContent = "";
	foreach ($g_arrValidLanguages as $strLanguage) 
	{
		if (strlen($strMessage) > 0)
		{
			$strMessage .= ", ";
		}
		
		$strMessage .= rtlReverse($strLanguage);
		$strContent .= $strLanguage;
	}

	echo getResponseJSON($strMessage, "", [], $strContent);
}

function cmdNotes()
{
	global $g_strEnvNotesFile;
	
	if (file_exists($g_strEnvNotesFile)) 
	{
		$strMessage = file_get_contents($g_strEnvNotesFile);
		echo getResponseJSON("", "", [], $strMessage);
	} 
	else 
	{
		echo getResponseJSON("", "", [], ""); // ok for no output here
	}
}

function cmdStartup()
{
	global $g_strEnvStartupFile;
	
	if (file_exists($g_strEnvStartupFile)) 
	{
		$strMessage = file_get_contents($g_strEnvStartupFile);
		echo getResponseJSON("", "", [], $strMessage);
	} 
	else 
	{
		echo getResponseJSON("", "", [], ""); // ok for no output here
	}
}

// an installed application's own server side: "app <key> <operation> [p3] [r...]" with the request's content runs
// <key>Command($strOperation_a, $strP3_a, $strR_a, $strContent_a) from <key>/app.php in that application's space (an
// application that has no app.php has no server side; the operation names and the content are the application's own).
// The function echoes a response like any command here (getResponseJSON) - the shell's shape, so the page handles it
// as it handles every reply
function cmdApp($strKey_a, $strOperation_a, $strP3_a, $strR_a, $strContent_a)
{
	global $g_strServerDataRoot;
	$strKey = preg_replace('/[^0-9a-z]/', '', strtolower($strKey_a));
	$strFile = $g_strServerDataRoot . $strKey . '/app.php';
	$strFunction = $strKey . 'Command';
	$strError = str_replace("%%COMMAND%%", "app " . $strKey_a, ERR_COMMANDNOTDEFINED);

	if ((strlen($strKey) == 0) || !isApplicationSpace($strKey) || !file_exists($strFile))
	{
		echo getResponseJSON("", $strError, [], "");
	}
	else
	{
		require_once($strFile);
		if (!function_exists($strFunction))
		{
			echo getResponseJSON("", $strError, [], "");
		}
		else
		{
			call_user_func($strFunction, $strOperation_a, $strP3_a, $strR_a, $strContent_a);
		}
	}
}

// the site's terms and conditions (inc-lockdown.php): the text, with the version a sign-up quotes back in metadata "terms"
function cmdTerms()
{
	$strText = lockdownTermsText();

	if (strlen($strText) == 0)
	{
		echo getResponseJSON(MSG_TERMSNONE, "", [], "");
	}
	else
	{
		echo getResponseJSON("", "", [], $strText, array(array("name" => "version", "value" => lockdownTermsVersion())));
	}
}

// file commands

function cmdBeautify($strFilename_a)
{
	global $g_strCurrentDir;
	
	if (inDemoAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (inReadOnlyAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
	}
	else
	{
		if (strlen($strFilename_a) == 0)
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFile = $g_strCurrentDir . basename($strFilename_a); // Prevent directory traversal

			if (!file_exists($strFile)) 
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
			}
			else
			{
				$strContent = file_get_contents($strFile);

				$strContent = beautifyJSON($strContent);
				
				if (strlen($strContent) == 0)
				{
					echo getResponseJSON("", ERR_JSONINVALID, [], "");
				}
				else
				{
					file_put_contents($strFile, $strContent);
					echo getResponseJSON(MSG_FILEBEAUTIFIED, "", [], "");
				}
			} 
		}
	}
}

function cmdDir($strPattern_a)
{
	global $g_strCurrentDir;
	global $g_strCurrentSpace;
	
	$blnRTLLanguage = isRTLLanguage();
	
	$arrFileList = array();
	$strFileList = "";
	
	//echo getResponseJSON("x:" . $g_strCurrentDir, "", [], "");
	//return;
	
	$arrFiles = scandir($g_strCurrentDir);
	$arrFiles = array_diff($arrFiles, array('..', '.'));

	//get the longest filename length
	$intLength = 0;
	$intLongest = 0;

	foreach ($arrFiles as $strFilename) 
	{
		$blnDisplay = false;
		
		if (strlen($strPattern_a) == 0)
		{
			$blnDisplay = true;
		}
		else
		{
			if (fnmatch(strtoupper($strPattern_a), strtoupper($strFilename)))
			{
				$blnDisplay = true;
			}
		}
			
		if ($blnDisplay)
		{
			$strFilesize = filesize($g_strCurrentDir . '/' . $strFilename);

			if ($blnRTLLanguage)
			{
				$intLength = strlen($strFilesize);
			}
			else
			{
				$intLength = strlen($strFilename);
			}
			if ($intLength > $intLongest)
			{
				$intLongest = $intLength;
			}

			$arrFileList[] = array( 
					"filename" => $strFilename,
					"filesize" => $strFilesize);
		}
	}

	echo formatDirectoryListing($g_strCurrentSpace, $arrFileList, $intLongest);
}

// a directory listing in the current language (and reversed for a right-to-left one), as cmdDir shows it:
// the header, one line per file (name padded to the longest), sizes in bytes. $intLongest_a is the longest
// name (or size, right-to-left) when the caller has it, else 0 and it is worked out here. Also used by the
// 'dirformat' command, which formats a listing the browser got from elsewhere (the drive.google.com space).
function formatDirectoryListing($strSpaceName_a, $arrFileList_a, $intLongest_a)
{
	$blnRTLLanguage = isRTLLanguage();
	$strFileList = "";
	$intLongest = $intLongest_a;

	if ($intLongest == 0)
	{
		foreach ($arrFileList_a as $objFile)
		{
			$intLength = $blnRTLLanguage ? strlen($objFile["filesize"]) : strlen($objFile["filename"]);
			if ($intLength > $intLongest)
			{
				$intLongest = $intLength;
			}
		}
	}
	
	// get the filenames padded out to the longest filename length before adding the filesize
	foreach ($arrFileList_a as $objFile) 
	{
		if (strlen($strFileList) > 0)
		{
			$strFileList .= "\n";
		}
		
		$strFilename = $objFile["filename"];
		$strFilesize = $objFile["filesize"];
		if ($blnRTLLanguage)
		{
			$strFilesize = str_pad($strFilesize, $intLongest, ' ', STR_PAD_LEFT);
		}
		else
		{
			$strFilename = str_pad($strFilename, $intLongest, ' ', STR_PAD_LEFT);
		}
		
		$strFileList .= rtlReverse($strFilename . ' ' . $strFilesize . ' bytes');
	}
	
	if (strlen($strFileList) == 0)
	{
		$strResult = getResponseJSON(MSG_NOFILESFOUND, "", [], "");
	}
	else
	{
		$strMessage = MSG_DIRECTORYOF . rtlReverse($strSpaceName_a) . ":\n\n";
		$strContent = $strFileList . "\n";
		$strResult = getResponseJSON($strMessage, "", [], $strContent);
	}

	return $strResult;
}

// 'dirformat <space name>' with content = JSON [{ filename, filesize }]: the listing formatted as dir shows one,
// in the current language. The browser uses it for the drive.google.com space, whose files it lists itself.
function cmdDirFormat($strSpaceName_a, $strContent_a)
{
	$arrFiles = json_decode($strContent_a, true);
	$arrFileList = array();

	if (is_array($arrFiles))
	{
		foreach ($arrFiles as $objFile)
		{
			if (is_array($objFile) && isset($objFile["filename"]))
			{
				$arrFileList[] = array(
					"filename" => preg_replace('/[^\x20-\x7E\x{80}-\x{10FFFF}]/u', '', $objFile["filename"] . ''),
					"filesize" => intval(isset($objFile["filesize"]) ? $objFile["filesize"] : 0));
			}
		}
	}

	echo formatDirectoryListing(preg_replace('/[^a-zA-Z0-9 ._\-]/', '', $strSpaceName_a . ''), $arrFileList, 0);
}

// the current space's files as data, for programs and forms (file choosers): metadata "files" is a list of
// { filename, filesize, modified, extension } in name order, "space" the current space, "folder" the space's web
// path (so a page can show a file from it, an image say); optional pattern (*.js)
function cmdFileList($strPattern_a)
{
	global $g_strCurrentDir;
	global $g_strCurrentSpace;

	$arrFileList = array();
	$arrFiles = array_diff(scandir($g_strCurrentDir), array('..', '.'));
	$strPath = "";
	$intDot = 0;

	foreach ($arrFiles as $strFilename)
	{
		$strPath = $g_strCurrentDir . '/' . $strFilename;
		if (is_file($strPath) && ((strlen($strPattern_a) == 0) || fnmatch(strtoupper($strPattern_a), strtoupper($strFilename))))
		{
			$intDot = strrpos($strFilename, '.');
			$arrFileList[] = array(
				"filename" => $strFilename,
				"filesize" => filesize($strPath),
				"modified" => date("Y-m-d H:i:s", filemtime($strPath)),
				"extension" => ($intDot === false) ? "" : strtolower(substr($strFilename, $intDot + 1)));
		}
	}
	usort($arrFileList, function($arrA_a, $arrB_a)
	{
		return strcasecmp($arrA_a["filename"], $arrB_a["filename"]);
	});

	$strRoot = str_replace('\\', '/', realpath(dirname(__FILE__)));
	$strFolder = str_replace('\\', '/', realpath($g_strCurrentDir));
	$strFolder = (strpos($strFolder, $strRoot . '/') === 0) ? substr($strFolder, strlen($strRoot) + 1) . '/' : '';

	echo getResponseJSON("", "", [], "", array(
		array("name" => "files", "value" => $arrFileList),
		array("name" => "space", "value" => $g_strCurrentSpace),
		array("name" => "folder", "value" => $strFolder)));
}

function cmdCopy($strFilenameFrom_a, $strFilenameTo_a)
{
	global $g_strCurrentDir;
	
	if (inDemoAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (inReadOnlyAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
	}
	else
	{
		if ((strlen($strFilenameFrom_a) == 0) || (strlen($strFilenameTo_a) == 0))
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFileFrom = $g_strCurrentDir . basename($strFilenameFrom_a); // Prevent directory traversal
			$strFileTo = $g_strCurrentDir . basename($strFilenameTo_a); // Prevent directory traversal

			if (!file_exists($strFileFrom)) 
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS_SOURCE, [], "");
			}
			else
			{
				if (file_exists($strFileTo)) 
				{
					echo getResponseJSON("", ERR_FILEEXISTS_DESTINATION, [], "");
				}
				else
				{
					copy($strFileFrom, $strFileTo);
					echo getResponseJSON(MSG_FILECOPIED, "", [], "");
				}
			}
		}
	}
}

function cmdDelete($strFilename_a)
{
	global $g_strCurrentDir;
	
	if (inDemoAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (inReadOnlyAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
	}
	else
	{
		if (strlen($strFilename_a) == 0)
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFile = $g_strCurrentDir . basename($strFilename_a); // Prevent directory traversal

			if (!file_exists($strFile)) 
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
			}
			else
			{
				if (file_exists($strFile)) 
				{
					unlink($strFile);
				}
				
				echo getResponseJSON(MSG_FILEDELETED, "", [], "");
			}
		}
	}
}

function cmdHelp($strTopic_a)
{
	global $g_strCurrentLanguage;
	global $g_strServerHelpDir;
	global $g_strEnvHelpIndexFile;
	
	$strHelpFile = "";
	if (strlen($strTopic_a) == 0)
	{
		$strHelpFile = $g_strEnvHelpIndexFile;
	}
	else
	{
		$strHelpFile = $g_strServerHelpDir . $g_strCurrentLanguage . '/' . $strTopic_a . ".txt";
	}
	
	if (file_exists($strHelpFile)) 
	{
		$strMessage = file_get_contents($strHelpFile);
		echo getResponseJSON($strMessage, "", [], "");
	} 
	else 
	{
		$strHelpFile = $g_strServerHelpDir . '/default/' . $strTopic_a . ".txt";
		if (file_exists($strHelpFile)) 
		{
			$strMessage = file_get_contents($strHelpFile);
			echo getResponseJSON($strMessage, "", [], "");
		} 
		else 
		{
			echo getResponseJSON("", ERR_FILENOTEXISTS_HELP, [], "");
		}
	}
}

// a loaded file's response: text as it is; an image (jpg, png, gif, webp, bmp, ico, svg) as base64, said so in the
// metadata (encoding = base64), so the Wiki and the forms show it as a data: URL - nothing of a space is fetched by URL
function loadFileResponse($strPath_a, $strVolume_a)
{
	$arrMetadata = array();
	$strContent = file_get_contents($strPath_a);
	$strExtension = strtolower(pathinfo($strPath_a, PATHINFO_EXTENSION));
	if (in_array($strExtension, array("jpg", "jpeg", "png", "gif", "webp", "bmp", "ico", "svg")))
	{
		$strContent = base64_encode($strContent);
		$arrMetadata[] = array("name" => "encoding", "value" => "base64");
	}
	if (strlen($strVolume_a) > 0)
	{
		$arrMetadata[] = array("name" => "volume", "value" => $strVolume_a);
	}
	return getResponseJSON("", "", [], $strContent, $arrMetadata);
}

function cmdLoad($strFilename_a)
{
	global $g_strCurrentDir;
	global $g_strServerCDir;
	global $g_strServerDDir;

	if (strlen($strFilename_a) == 0)
	{
		echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
	}
	else
	{
		$strFile = $g_strCurrentDir . basename($strFilename_a); // Prevent directory traversal
		$strCFile = $g_strServerCDir . basename($strFilename_a);

		$strDFile = $g_strServerDDir . basename($strFilename_a);

		// where a file comes from: the desktop's components from d: wherever you are (so nothing in a space - public,
		// which anyone may write to, included - stands in for them), except in the desktop project, where its sources
		// are and run; then the space you're in; then c: (CyborgShell's own tools and transformers - so a copy someone
		// has in their space is the one they use there); and in the desktop project d: last
		if (!inDesktopSource() && file_exists($strDFile))
		{
			echo loadFileResponse($strDFile, "d");
		}
		else if (!inDesktopSource() && file_exists($strDFile.".js"))
		{
			echo loadFileResponse($strDFile.".js", "d");
		}
		else if (file_exists($strFile)) 
		{
			echo loadFileResponse($strFile, "");
		} 
		else if (file_exists($strFile.".js")) 
		{
			echo loadFileResponse($strFile.".js", "");
		}
		else if (file_exists($strCFile))
		{
			echo loadFileResponse($strCFile, "c");
		}
		else if (file_exists($strCFile.".js"))
		{
			echo loadFileResponse($strCFile.".js", "c");
		}
		else if (file_exists($strDFile))
		{
			echo loadFileResponse($strDFile, "d");
		}
		else if (file_exists($strDFile.".js"))
		{
			echo loadFileResponse($strDFile.".js", "d");
		}
		else if (hasBuilder() && file_exists(volumeDir('b') . basename($strFilename_a)))
		{
			// the Application Builder's own files, for those who have it
			echo loadFileResponse(volumeDir('b') . basename($strFilename_a), "b");
		}
		else
		{
			echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
		}
	}
}

function cmdRename($strOldName_a, $strNewName_a)
{
	global $g_strCurrentDir;
	
	if (inDemoAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (inReadOnlyAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
	}
	else
	{
		if ((strlen($strOldName_a) == 0) || (strlen($strNewName_a) == 0))
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFileOld = $g_strCurrentDir . basename($strOldName_a); // Prevent directory traversal
			$strFileNew = $g_strCurrentDir . basename($strNewName_a); // Prevent directory traversal

			if (!file_exists($strFileOld)) 
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS_SOURCE, [], "");
			}
			else
			{
				if (file_exists($strFileNew)) 
				{
					echo getResponseJSON("", ERR_FILEEXISTS_DESTINATION, [], "");
				}
				else
				{
					rename($strFileOld, $strFileNew);
					echo getResponseJSON(MSG_FILERENAMED, "", [], "");
				}
			}
		}
	}
}

function cmdSave($strFilename_a, $strContent_a)
{
	global $g_strCurrentDir;
	
	if (inDemoAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (inReadOnlyAreaNoWriteAccess())
	{
		echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
	}
	else
	{
		if (strlen($strFilename_a) == 0)
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFile = $g_strCurrentDir . basename($strFilename_a); // Prevent directory traversal

			if (file_exists($strFile)) 
			{
				unlink($strFile);
			}
			
			file_put_contents($strFile, $strContent_a);
			echo getResponseJSON(MSG_FILESAVED, "", [], "");
		}
	}
}

function cmdSpace($strSpaceKey_a, $strAlias_a)
{
	global $g_strServerHomeDir;
	global $g_strServerPublicDir;
	global $g_strCurrentSpace;
	global $g_strCurrentDir;
	global $g_strUserKey;

	if (strlen($strSpaceKey_a) == 0)
	{
		if (strlen($g_strCurrentSpace) == 0)
		{
			echo getResponseJSON(rtlReverse(PUBLIC_SPACENAME), "", [], "");
		}
		else
		{
			echo getResponseJSON(rtlReverse($g_strCurrentSpace), "", [], "");
		}
	}
	else if ((strlen($strSpaceKey_a) > 0) && (strlen($strAlias_a) > 0))
	{
		if (hasBlockedWords($strAlias_a))
		{
			echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
		}
		else
		{
			if (canAliasSpace($strSpaceKey_a))
			{
				echo getResponseJSON("", ERR_SPACEKEYINVALID, [], "");
			}
			else
			{
				// change alias
				$arrJSON = getCurrentUserFile();

				$intSpaceIndex = arrayFindByKey($arrJSON["spaces"], "key", $strSpaceKey_a);
				if ($intSpaceIndex < 0)
				{
					echo getResponseJSON("", ERR_SPACEKEYINVALID, [], "");
				}
				else
				{
					$arrJSON["spaces"][$intSpaceIndex]["alias"] = $strAlias_a;
					saveCurrentUserFile($arrJSON);

					$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAlias_a), MSG_ALIASISNOW);
					echo getResponseJSON($strMessage, "", [], "");
				}
			}
		}
	}
	else if ($strSpaceKey_a == HOME_SPACENAME)
	{
		if (strlen($g_strUserKey) > 0)
		{
			// change to home space
			$g_strCurrentSpace = $_SESSION['server_userspace'];
			$g_strCurrentDir = $_SESSION['server_userdir'];
		}
		else
		{
			$g_strCurrentSpace = PUBLIC_SPACENAME;
			$g_strCurrentDir = $g_strServerPublicDir;
		}

		$_SESSION['server_currentspace'] = $g_strCurrentSpace;
		$_SESSION['server_currentdir'] = $g_strCurrentDir;

		$strMessage = str_replace("%%SPACENAME%%", rtlReverse(HOME_SPACENAME), MSG_SPACENAMEISNOW);
		echo getResponseJSON($strMessage, "", [], "");
	}
	else if ($strSpaceKey_a == PUBLIC_SPACENAME)
	{
		// change to public space
		$g_strCurrentSpace = PUBLIC_SPACENAME;
		$g_strCurrentDir = $g_strServerPublicDir;

		$_SESSION['server_currentspace'] = $g_strCurrentSpace;
		$_SESSION['server_currentdir'] = $g_strCurrentDir;

		$strMessage = str_replace("%%SPACENAME%%", rtlReverse(PUBLIC_SPACENAME), MSG_SPACENAMEISNOW);
		echo getResponseJSON($strMessage, "", [], "");
	}
	else if (isApplicationSpace($strSpaceKey_a))
	{
		useCVolume($strSpaceKey_a);
		$_SESSION['server_currentspace'] = $g_strCurrentSpace;
		$_SESSION['server_currentdir'] = $g_strCurrentDir;
		$strMessage = str_replace("%%SPACENAME%%", rtlReverse($strSpaceKey_a), MSG_SPACENAMEISNOW);
		echo getResponseJSON($strMessage, "", [], "");
	}
	else
	{
		// change to named space
		$arrJSON = getCurrentUserFile();

		$intSpaceIndex = arrayFindByKey($arrJSON["spaces"], "key", $strSpaceKey_a);
		if ($intSpaceIndex < 0)
		{
			$intSpaceIndex = arrayFindByKey($arrJSON["spaces"], "alias", $strSpaceKey_a);
		}

		if ($intSpaceIndex < 0 || !$arrJSON["spaces"][$intSpaceIndex]["isactive"] || strlen($arrJSON["spaces"][$intSpaceIndex]["alias"]) == 0)
		{
			echo getResponseJSON("", ERR_SPACEKEYINVALID, [], "");
		}
		else
		{
			$g_strCurrentSpace = $arrJSON["spaces"][$intSpaceIndex]["alias"];
			$g_strCurrentDir = $g_strServerHomeDir . $arrJSON["spaces"][$intSpaceIndex]["key"] . '/';

			$_SESSION['server_currentspace'] = $g_strCurrentSpace;
			$_SESSION['server_currentdir'] = $g_strCurrentDir;

			$strMessage = str_replace("%%SPACENAME%%", rtlReverse($g_strCurrentSpace), MSG_SPACENAMEISNOW);
			echo getResponseJSON($strMessage, "", [], "");
		}
	}
}

function cmdSpaces()
{
	$arrJSON = getCurrentUserFile();

	$strMessage = "";
	if (count($arrJSON["spaces"]) == 0)
	{
		$strMessage = MSG_SPACESNONE;
	}
	else
	{
		//get the longest key length
		$intLongest = 0;
		foreach ($arrJSON["spaces"] as $objSpace) 
		{
			$blnActive = $objSpace["isactive"];
			if ($blnActive)
			{
				$intKeyLength = strlen($objSpace["key"]);
				if ($intKeyLength > $intLongest)
				{
					$intLongest = $intKeyLength;
				}
			}
		}

		foreach ($arrJSON["spaces"] as $objSpace) 
		{
			$blnActive = $objSpace["isactive"];
			$strAlias = $objSpace["alias"];
			$strSpaceKey = $objSpace["key"];
			
			if ($blnActive)
			{
				if (strlen($strMessage) > 0)
				{
					$strMessage .= "\n";
				}
				
				if (strtolower($strSpaceKey) == strtolower($strAlias))
				{
					$strMessage .= rtlReverse($strSpaceKey);
				}
				else
				{
					$strSpaceKey = str_pad($strSpaceKey, $intLongest, ' ', STR_PAD_RIGHT);
					$strMessage .= rtlReverse($strSpaceKey) . " " . rtlReverse($strAlias);
				}
			}
		}
		$strMessage = MSG_SPACES . "\n" . $strMessage;
	}

	$arrApplicationSpaces = applicationSpaces();
	for ($intI = 0; $intI < count($arrApplicationSpaces); $intI++)
	{
		if (strlen($strMessage) == 0)
		{
			$strMessage = MSG_SPACES;
		}
		$strMessage .= "\n" . rtlReverse($arrApplicationSpaces[$intI]) . " " . rtlReverse(applicationTitle($arrApplicationSpaces[$intI]));
	}

	echo getResponseJSON($strMessage, "", [], "");
}

// "applications": the installed application groups for the desktop's launcher - metadata "applications": [{ key,
// manifest }], the manifest being app.json of each application space as it is (title, applications: [{ id, title,
// form, icon }])
function cmdApplications()
{
	$arrApplications = array();
	$arrApplicationSpaces = applicationSpaces();
	$objManifest = null;
	$intI = 0;

	for ($intI = 0; $intI < count($arrApplicationSpaces); $intI++)
	{
		$objManifest = json_decode(applicationManifest($arrApplicationSpaces[$intI]), true);
		$arrApplications[] = array("key" => $arrApplicationSpaces[$intI], "manifest" => is_array($objManifest) ? $objManifest : new stdClass());
	}

	echo getResponseJSON("", "", [], "", array(array("name" => "applications", "value" => $arrApplications)));
}

// account commands

function cmdAbout($strP1_a, $strP2_a, $strP3_a, $strR_a)
{
	$arrAbout = array($strP1_a, $strP2_a, $strP3_a, $strR_a);
	$strAbout = trim(implode(" ", $arrAbout));
	
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();
			
			if (strlen($strAbout) == 0)
			{
				$strAbout = rtlReverse($arrJSON["about"]);
				echo getResponseJSON($strAbout, "", [], "");
			}
			else
			{
				if (hasBlockedWords($strAbout))
				{
					echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
				}
				else
				{
					$arrJSON["about"] = $strAbout;
					
					saveCurrentUserFile($arrJSON);
					
					echo getResponseJSON(MSG_ABOUTUPDATED, "", [], "");
				}
			}
		}
	}
}

function cmdAdmins($strPattern_a)
{
	global $g_strServerUsersDir;
	
	$arrUserList = array();
	$strUserList = "";
	
	$arrFiles = scandir($g_strServerUsersDir);
	$arrFiles = array_diff($arrFiles, array('..', '.'));

	$intLongest = 0;

	//find the file based on a property value
	foreach ($arrFiles as $strSearchFilename) 
	{
		$strUserFile = $g_strServerUsersDir . basename($strSearchFilename); // Prevent directory traversal
		
		$strJSON = file_get_contents($strUserFile);
		$arrJSON = json_decode($strJSON, true);

		$blnActive = $arrJSON["isactive"] && !(isset($arrJSON["isproject"]) && $arrJSON["isproject"]);	// projects aren't people
		$blnSysAdmin = $arrJSON["issysadmin"];

		$strAlias = $arrJSON["alias"];
		$strAbout = $arrJSON["about"];
		$blnAdmin = $arrJSON["isadmin"];
		$blnOnline = $arrJSON["isonline"];
		
		$blnDisplay = false;
		if (($blnActive) && $blnAdmin)
		{
			if (strlen($strPattern_a) == 0)
			{
				$blnDisplay = true;
			}
			else
			{
				if (fnmatch(strtoupper($strPattern_a), strtoupper($strAlias)))
				{
					$blnDisplay = true;
				}
			}
		}
		
		if ($blnDisplay)
		{
			$intAliasLength = strlen($strAlias);
			if ($intAliasLength > $intLongest)
			{
				$intLongest = $intAliasLength;
			}

			$arrUserList[] = array( 
					"alias" => $strAlias, 
					"about" => $strAbout, 
					"isadmin" => $blnAdmin, 
					"isonline" => $blnOnline);
		}
	}
	
	foreach ($arrUserList as $objUser) 
	{
		if (strlen($strUserList) > 0)
		{
			$strUserList .= "\n";
		}
		
		$strAlias = str_pad($objUser["alias"], $intLongest, ' ', STR_PAD_RIGHT);
		
		$strAdmin = "     ";
		if ($objUser["isadmin"])
		{
			$strAdmin = "admin";
		}
		
		$strOnline = "offline";
		if ($objUser["isonline"])
		{
			$strOnline = "online ";
		}
		
		$strAbout = $objUser["about"];
		
		$strUserList .= rtlReverse($strAlias) . " " . rtlReverse($strOnline) . " " . rtlReverse($strAbout);
	}
	
	if (strlen($strUserList) == 0)
	{
		echo getResponseJSON(MSG_NOUSERSFOUND, "", [], "");
	}
	else
	{
		$strMessage = MSG_LISTOFADMINS . "\n\n" . $strUserList . "\n";
		echo getResponseJSON($strMessage, "", [], "");
	}
}

function cmdAlias($strAlias_a)
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();

			if (strlen($strAlias_a) == 0)
			{
				$strMessage = rtlReverse($arrJSON["alias"]);
				echo getResponseJSON($strMessage, "", [], "");
			}
			else
			{
				if (hasBlockedWords($strAlias_a))
				{
					echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
				}
				else
				{
					$arrJSON["alias"] = $strAlias_a;

					saveCurrentUserFile($arrJSON);
					
					$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAlias_a), MSG_ALIASISNOW);
					echo getResponseJSON($strMessage, "", [], "");
				}
			}
		}
	}
}

function cmdChPwd($strOldPassword_a, $strNewPassword_a)
{
	if (NOPASSWORDS == "TRUE")
	{
		echo getResponseJSON("", ERR_PASSWORDSOFF, [], "");
	}
	else if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			if ((strlen($strOldPassword_a) == 0) || (strlen($strNewPassword_a) == 0))
			{
				echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
			}
			else
			{
				$arrJSON = getCurrentUserFile();
				
				if (!password_verify($strOldPassword_a, $arrJSON["password"]))
				{
					echo getResponseJSON("", ERR_PASSWORDINVALIDPREVIOUS, [], "");
				}
				else
				{
					if (strlen($strNewPassword_a) < PASSWORDMINIMUMLENGTH)
					{
						echo getResponseJSON("", ERR_PASSWORDINVALIDNEW, [], "");
					}
					else
					{
						$arrJSON["password"] = password_hash($strNewPassword_a, PASSWORD_DEFAULT);
						
						saveCurrentUserFile($arrJSON);
						
						echo getResponseJSON(MSG_PASSWORDCHANGED, "", [], "");
					}
				}
			}
		}
	}
}

function cmdDevice($strDeviceKey_a, $strAlias_a)
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			if ((strlen($strDeviceKey_a) == 0) || (strlen($strAlias_a) == 0))
			{
				echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
			}
			else
			{
				if (hasBlockedWords($strAlias_a))
				{
					echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
				}
				else
				{
					$arrJSON = getCurrentUserFile();
					
					$intDeviceIndex = arrayFindByKey($arrJSON["devicekeys"], "key", $strDeviceKey_a);
					if ($intDeviceIndex < 0)
					{
						echo getResponseJSON("", ERR_DEVICEKEYINVALID, [], "");
					}
					else
					{
						$arrJSON["devicekeys"][$intDeviceIndex]["alias"] = $strAlias_a; 
						saveCurrentUserFile($arrJSON);

						$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAlias_a), MSG_ALIASISNOW);
						echo getResponseJSON($strMessage, "", [], "");
					}
				}
			}
		}
	}
}

function cmdDevices()
{
	global $g_strCurrentDeviceKey;
	
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();

			$strDeviceKeys = "";
			if (count($arrJSON["devicekeys"]) == 0)
			{
				$strDeviceKeys = MSG_DEVICEKEYSNONE;
			}
			else
			{
				// device keys
				// get the longest key length
				$intLongest = 0;
				foreach ($arrJSON["devicekeys"] as $objDeviceKey) 
				{
					$blnActive = $objDeviceKey["key"];
					$intKeyLength = strlen($objDeviceKey["key"]);
					if ($blnActive)
					{
						if ($intKeyLength > $intLongest)
						{
							$intLongest = $intKeyLength;
						}
					}
				}

				foreach ($arrJSON["devicekeys"] as $objDeviceKey) 
				{
					$blnActive = $objDeviceKey["key"];
					if ($blnActive)
					{
						$strDeviceKey = str_pad($objDeviceKey["key"], $intLongest, ' ', STR_PAD_RIGHT);
		
						$strCurrent = " ";
						if ($objDeviceKey["key"] == $g_strCurrentDeviceKey) { $strCurrent = "*"; }

						$strDeviceKeys .= "\n";
						$strDeviceKeys .= rtlReverse($strCurrent) . " " . rtlReverse($strDeviceKey) . " " . rtlReverse($objDeviceKey["alias"]);
						if ((ENABLEAGENTS == 'TRUE') || (ENABLEIPADDRESSES == 'TRUE'))
						{
							$strDeviceKeys .= "\n  " . rtlReverse("Last access");
						}
						$strDeviceKeys .= ": " . rtlReverse($objDeviceKey["datetime"]);
						if ((ENABLEAGENTS == 'TRUE') || (ENABLEIPADDRESSES == 'TRUE'))
						{
							$strDeviceKeys .= "\n";
						}
						
						if (ENABLEAGENTS == 'TRUE')
						{
							$strDeviceKeys .= "  " . rtlReverse(getBrowser($objDeviceKey["agent"])) . "\n";
						}

						if (ENABLEIPADDRESSES == 'TRUE')
						{
							$strDeviceKeys .= "  " . rtlReverse($objDeviceKey["ipaddress"]) . "\n";
						}
					}
				}
				$strDeviceKeys = MSG_DEVICEKEYS . $strDeviceKeys;
			}

			$strMessage = $strDeviceKeys . "\n\n* " . MSG_CURRENTDEVICE;
			echo getResponseJSON($strMessage, "", [], "");
		}
	}
}

function cmdLogin($strUsername_a, $strPassword_a)
{
	// a spoke of a hub: logins happen at the hub (inc-zwt.php)
	if (zwtIsSpoke())
	{
		echo getResponseJSON("", str_replace("%%HUB%%", zwtHub(), ERR_ZWTHUBONLY), [ACTION_INVALIDATE], "");
	}
	else
	{
		if ((strlen($strUsername_a) == 0) || ((NOPASSWORDS != "TRUE") && (strlen($strPassword_a) == 0)))
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else
		{
			$strFoundUserFilename = findUserFileByUsername($strUsername_a);
			if (strlen($strFoundUserFilename) == 0)
			{
				echo getResponseJSON("", ERR_LOGININVALID, [ACTION_INVALIDATE], "");
			}
			else
			{
				$arrJSON = getUserFile($strFoundUserFilename);
				
				if ((NOPASSWORDS != "TRUE") && !password_verify($strPassword_a, $arrJSON["password"]))
				{
					echo getResponseJSON("", ERR_LOGININVALID, [ACTION_INVALIDATE], "");
				}
				else
				{
					cmdLoginGrant($strFoundUserFilename, $arrJSON, 'password');
				}
			}
		}
	}
}

// what a login grants, however it was proved (name and password here, a signature in inc-keylogin.php): a device key
// on the account and, across related sites, the token. How the member connected is kept on the device key and, for the
// latest login, on the account ("connected"): connection = dh (the sealed connection, its keys exchanged), psk (the
// sealed connection under the pre-shared key) or plain,
// provedby = password, keys (the signature) or token (a login passed on by a related site)
function cmdLoginGrant($strUserFilename_a, $arrJSON_a, $strProvedBy_a)
{
	global $g_strUserAgent;
	global $g_strIPAddress;
	global $g_strZwtLastGuid;
	$arrJSON = $arrJSON_a;
	$strDateTime = date("Y-m-d H:i:s");
	$strDeviceKey = getGUID();
	$strConnection = jsconnectConnection();

	$arrJSON["devicekeys"][] = array(
		"key" => $strDeviceKey,
		"datetime" => $strDateTime,
		"alias" => $strDeviceKey,
		"agent" => $g_strUserAgent,
		"ipaddress" => $g_strIPAddress,
		"isactive" => true,
		"connection" => $strConnection,
		"provedby" => $strProvedBy_a);
	$arrJSON["connected"] = array("datetime" => $strDateTime, "connection" => $strConnection, "provedby" => $strProvedBy_a);

	$arrMetadata = array(
		array("name" => "username", "value" => $arrJSON["username"]),
		array("name" => "devicekey", "value" => $strDeviceKey)
	);

	// single login across the related sites (inc-zwt.php): the token goes to the page, the login to the peers;
	// the device key is tagged with the session so a logout anywhere takes it away
	if (zwtEnabled())
	{
		$strToken = zwtMint($arrJSON);
		if ($strToken !== null)
		{
			$arrJSON["devicekeys"][count($arrJSON["devicekeys"]) - 1]["zwt"] = $g_strZwtLastGuid;
			$arrMetadata[] = array("name" => "zwt", "value" => $strToken);
		}
	}

	saveUserFile($strUserFilename_a, $arrJSON);

	echo getResponseJSON("", "", [], "", $arrMetadata);
}

function cmdLogout()
{
	global $g_arrRequestMetadata;

	// the single login ends everywhere: the page sends its token with every request, the session goes from every site
	if (zwtEnabled() && isset($g_arrRequestMetadata['zwt']) && is_string($g_arrRequestMetadata['zwt']) && (strlen($g_arrRequestMetadata['zwt']) > 0))
	{
		zwtRevoke($g_arrRequestMetadata['zwt']);
	}

	echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
}

function cmdOffline()
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();
			
			$arrJSON["isonline"] = false;
			
			saveCurrentUserFile($arrJSON);
			
			echo getResponseJSON(MSG_OFFLINE, "", [], "");
		}
	}
}

function cmdOnline()
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();
			
			$arrJSON["isonline"] = true;
			
			saveCurrentUserFile($arrJSON);
			
			echo getResponseJSON(MSG_ONLINE, "", [], "");
		}
	}
}

function cmdRegister($strUsername_a, $strPassword_a, $strAlias_a)
{
	global $g_strServerUsersDir;

	// a spoke of a hub: registrations happen at the hub (inc-zwt.php)
	if (zwtIsSpoke())
	{
		echo getResponseJSON("", str_replace("%%HUB%%", zwtHub(), ERR_ZWTHUBONLY), [], "");
	}
	else
	{
		if ((strlen($strUsername_a) == 0) || ((NOPASSWORDS != "TRUE") && (strlen($strPassword_a) == 0)))
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else if (!lockdownTermsAccepted())
		{
			// a site with terms (inc-lockdown.php): the sign-up quotes their version back, or there is no account
			echo getResponseJSON("", ERR_TERMSREQUIRED, [], "");
		}
		else
		{
			$strUsername = $strUsername_a;
			$strPassword = $strPassword_a;
			if (NOPASSWORDS == "TRUE")
			{
				$strPassword = getGUID();	// never told to anyone: with passwords off nobody logs in with it, with them back on nobody can
			}
			$strAlias = $strAlias_a;

			if (strlen($strUsername) == 0)	// login
			{
				$strUsername = getGUID();
			}
			
			if (strlen($strPassword) == 0)	// password
			{
				$strPassword = getGUID();
			}
			
			if (strlen($strAlias) == 0)	// alias
			{
				$strAlias = $strUsername;
			}
			
			if (hasBlockedWords($strUsername) || hasBlockedWords($strAlias))
			{
				echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
			}
			else
			{
				$strFoundUserFilename = findUserFileByUsername($strUsername);
				if (strlen($strFoundUserFilename) > 0)
				{
					echo getResponseJSON("", ERR_USERNAMEUNAVAILABLE, [], "");
				}
				else
				{
					$strUserKey = getGUID();
			
					$strFilename = $strUserKey.'.json';
					$strUserFile = $g_strServerUsersDir . basename($strFilename); // Prevent directory traversal

					if (file_exists($strUserFile)) 
					{
						echo getResponseJSON("", ERR_REGISTRATION, [], "");
					}
					else
					{
						$strDateTime = date("Y-m-d H:i:s");
						$arrDefaultSpaces = array();
						$arrDefaultSpaces[] = array( "key" => HOME_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true );
						$arrDefaultSpaces[] = array( "key" => PUBLIC_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true );
						
						$arrJSON = array(
							"jsonversion" => JSONVERSION,
							"username" => $strUsername,
							"password" => password_hash($strPassword, PASSWORD_DEFAULT),
							"alias" => $strAlias,
							"emailaddress" => "",
							"about" => "",
							"terms" => lockdownTermsVersion(),	// the terms version accepted at sign-up ('' where the site has none)
							"datetime" => $strDateTime,
							"issysadmin" => false,
							"isadmin" => false,
							"isactive" => true,
							"isonline" => false,
							"userkey" => $strUserKey,
							"devicekeys" => array(),
							"sharekeys" => array(),
							"shares" => array(),
							"spaces" => $arrDefaultSpaces
						);

						createHomeDir($strUserKey);
						saveUserFile($strUserKey.'.json', $arrJSON);

						// the account made on the related sites too, when this site is set to (zwt.json: registerfanout)
						if (zwtEnabled() && zwtConfig()['registerfanout'])
						{
							zwtFan(array('kind' => 'user', 'user' => zwtUserRecord($arrJSON)));
						}

						$strMessage = MSG_REGISTRATION;
						$strMessage = str_replace("%%USERNAME%%", rtlReverse($strUsername), $strMessage);
						$strMessage = str_replace("%%PASSWORD%%", (NOPASSWORDS == "TRUE") ? "-" : rtlReverse($strPassword), $strMessage);
						$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAlias), $strMessage);
						$strMessage = str_replace("%%USERKEY%%", rtlReverse($strUserKey), $strMessage);
						echo getResponseJSON($strMessage, "", [], "");
					}
				}
			}
		}
	}
}

function cmdUsername($strUsername_a)
{
	global $g_strUsername;
	
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			if (strlen($strUsername_a) == 0)
			{
				echo getResponseJSON(rtlReverse($g_strUsername), "", [], "");
			}
			else
			{
				$strUsername = $strUsername_a;

				$strFoundUserFilename = findUserFileByUsername($strUsername);
				if (strlen($strFoundUserFilename) > 0)
				{
					echo getResponseJSON("", ERR_USERNAMEUNAVAILABLE, [], "");
				}
				else
				{
					if (hasBlockedWords($strUsername))
					{
						echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
					}
					else
					{
						$arrJSON = getCurrentUserFile();
						
						$arrJSON["username"] = $strUsername;
						
						saveCurrentUserFile($arrJSON);
						
						$g_strUsername = $strUsername;
						$_SESSION['server_username'] = $g_strUsername;

						$strMessage = str_replace("%%USERNAME%%", rtlReverse($strUsername_a), MSG_USERNAMEISNOW);
						echo getResponseJSON($strMessage, "", [], "");
					}
				}
			}
		}
	}
}

function cmdUsers($strPattern_a)
{
	global $g_strServerUsersDir;
	
	$arrUserList = array();
	$strUserList = "";
	
	$arrFiles = scandir($g_strServerUsersDir);
	$arrFiles = array_diff($arrFiles, array('..', '.'));

	$intLongest = 0;

	//find the file based on a property value
	foreach ($arrFiles as $strSearchFilename) 
	{
		$strUserFile = $g_strServerUsersDir . basename($strSearchFilename); // Prevent directory traversal
		
		$strJSON = file_get_contents($strUserFile);
		$arrJSON = json_decode($strJSON, true);

		$blnActive = $arrJSON["isactive"] && !(isset($arrJSON["isproject"]) && $arrJSON["isproject"]);	// projects aren't people
		$blnSysAdmin = $arrJSON["issysadmin"];

		$strAlias = $arrJSON["alias"];
		$strAbout = $arrJSON["about"];
		$blnAdmin = $arrJSON["isadmin"];
		$blnOnline = $arrJSON["isonline"];
		
		$blnDisplay = false;
		if (($blnActive) && (!$blnSysAdmin))
		{
			if (strlen($strPattern_a) == 0)
			{
				$blnDisplay = true;
			}
			else
			{
				if (fnmatch(strtoupper($strPattern_a), strtoupper($strAlias)))
				{
					$blnDisplay = true;
				}
			}
		}
		
		if ($blnDisplay)
		{
			$intAliasLength = strlen($strAlias);
			if ($intAliasLength > $intLongest)
			{
				$intLongest = $intAliasLength;
			}

			$arrUserList[] = array( 
					"alias" => $strAlias, 
					"about" => $strAbout, 
					"isadmin" => $blnAdmin, 
					"isonline" => $blnOnline);
		}
	}
	
	foreach ($arrUserList as $objUser) 
	{
		if (strlen($strUserList) > 0)
		{
			$strUserList .= "\n";
		}
		
		$strAlias = str_pad($objUser["alias"], $intLongest, ' ', STR_PAD_RIGHT);
		
		$strAdmin = "     ";
		if ($objUser["isadmin"])
		{
			$strAdmin = "admin";
		}
		
		$strOnline = "offline";
		if ($objUser["isonline"])
		{
			$strOnline = "online ";
		}
		
		$strAbout = $objUser["about"];
		
		$strUserList .= rtlReverse($strAlias) . " " . rtlReverse($strOnline) . " " . rtlReverse($strAbout);
	}
	
	if (strlen($strUserList) == 0)
	{
		echo getResponseJSON(MSG_NOUSERSFOUND, "", [], "");
	}
	else
	{
		$strMessage = MSG_LISTOFUSERS . "\n\n" . $strUserList . "\n";
		echo getResponseJSON($strMessage, "", [], "");
	}
}

// sharing commands

// given a sharekey from someone we want to share with
// the system finds them by the sharekey and if found
// adds their sharekey and alias to our shares and
// adds our userkey and alias to their spaces
function cmdGrant($strShareKey_a, $strProject_a = "")
{
	if (strlen($strProject_a) > 0)
	{
		cmdProjectShare($strShareKey_a, $strProject_a, true);
	}
	else if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			// find the userfile that gave the sharekey (can only grant to active share keys)
			$strFoundUserFilename = findUserFileByShareKey($strShareKey_a, true);

			if (strlen($strFoundUserFilename) == 0) 
			{
				echo getResponseJSON("", ERR_SHAREKEYINVALID, [], "");
			}
			else
			{
				$arrJSONOurs = getCurrentUserFile();
				$arrJSONTheirs = getUserFile($strFoundUserFilename);
				
				$strUserKeyOurs = $arrJSONOurs["userkey"];
				$strAliasOurs = $arrJSONOurs["alias"];

				$strUserKeyTheirs = $arrJSONTheirs["userkey"];
				$strAliasTheirs = $arrJSONTheirs["alias"];
				
				// check our userkey is not already in their spaces
				$intTheirSpaceIndex = arrayFindByKey($arrJSONTheirs["spaces"], "key", $strUserKeyOurs);
				
				// check their sharekey is not already in our shares
				$intOurShareIndex = arrayFindByKey($arrJSONOurs["shares"], "key", $strShareKey_a);
				
				if ($intTheirSpaceIndex >= 0 && $intOurShareIndex >= 0)
				{
					$arrJSONTheirs["spaces"][$intTheirSpaceIndex]["isactive"] = true;
					$arrJSONOurs["shares"][$intOurShareIndex]["isactive"] = true;

					saveUserFile($strUserKeyTheirs.'.json', $arrJSONTheirs);
					saveCurrentUserFile($arrJSONOurs);
					
					$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAliasTheirs), MSG_ALIASREINSTATED);
					echo getResponseJSON($strMessage, "", [], "");
				}
				else
				{
					$strDateTime = date("Y-m-d H:i:s");
					
					// add the space
					$arrJSONTheirs["spaces"][] = array( 
						"key" => $strUserKeyOurs, 
						"alias" => $strAliasOurs, 
						"datetime" => $strDateTime,
						"isactive" => true);
					
					saveUserFile($strUserKeyTheirs.'.json', $arrJSONTheirs);
					
					// add the share
					$arrJSONOurs["shares"][] = array( 
						"key" => $strShareKey_a, 
						"alias" => $strAliasTheirs, 
						"datetime" => $strDateTime,
						"isactive" => true);
					
					saveCurrentUserFile($arrJSONOurs);

					$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAliasTheirs), MSG_ALIASGRANTED);
					echo getResponseJSON($strMessage, "", [], "");
				}
			}
		}
	}
}

function cmdKeys()
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();

			$strShareKeys = "";
			if (count($arrJSON["sharekeys"]) == 0)
			{
				$strShareKeys = MSG_SHAREKEYSNONE;
			}
			else
			{
				// share keys
				// get the longest key length
				$intLongest = 0;
				foreach ($arrJSON["sharekeys"] as $objShareKey) 
				{
					$intKeyLength = strlen($objShareKey["key"]);
					if ($intKeyLength > $intLongest)
					{
						$intLongest = $intKeyLength;
					}
				}

				foreach ($arrJSON["sharekeys"] as $objShareKey) 
				{

					$strShareKey = str_pad($objShareKey["key"], $intLongest, ' ', STR_PAD_RIGHT);
					
					$strActive = " ";
					if ($objShareKey["key"]) { $strActive = "*"; }

					if (strlen($strShareKeys) > 0)
					{
						$strShareKeys .= "\n";
						$strShareKeys .= "            " . $strActive . " " . rtlReverse($strShareKey) . " " . rtlReverse($objShareKey["alias"]);
					}
					else
					{
						$strShareKeys .= $strActive . " " . rtlReverse($strShareKey) . " " . rtlReverse($objShareKey["alias"]);
					}
				}
				$strShareKeys = rtlReverse("sharekeys") . ":  " . $strShareKeys;
			}

			$strMessage = $strShareKeys . "\n\n* " . MSG_ACTIVEKEYS;
			echo getResponseJSON($strMessage, "", [], "");
		}
	}
}

function cmdNewKey($strAlias_a)
{
	if (strlen($strAlias_a) == 0)
	{
		echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();

			$strDateTime = date("Y-m-d H:i:s");
			
			$strNewKey = getGUID();
			$arrJSON["sharekeys"][] = array( 
				"key" => $strNewKey, 
				"alias" => $strAlias_a,
				"datetime" => $strDateTime,
				"isactive" => true);
			
			saveCurrentUserFile($arrJSON);
			
			$strMessage = str_replace("%%NEWKEY%%", rtlReverse($strNewKey), MSG_NEWKEYCREATED);
			$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAlias_a), $strMessage);
			echo getResponseJSON($strMessage, "", [], "");
		}
	}
}

function cmdRevoke($strShareKey_a, $strProject_a = "")
{
	if (strlen($strProject_a) > 0)
	{
		cmdProjectShare($strShareKey_a, $strProject_a, false);
	}
	else if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			// find the userfile that gave the sharekey (can revoke from active or inactive share keys)
			$strFoundUserFilename = findUserFileByShareKey($strShareKey_a, false);

			if (strlen($strFoundUserFilename) == 0) 
			{
				echo getResponseJSON("", ERR_SHAREKEYINVALID, [], "");
			}
			else
			{
				$arrJSONOurs = getCurrentUserFile();
				$arrJSONTheirs = getUserFile($strFoundUserFilename);
				
				$strUserKeyOurs = $arrJSONOurs["userkey"];
				$strAliasOurs = $arrJSONOurs["alias"];

				$strUserKeyTheirs = $arrJSONTheirs["userkey"];
				$strAliasTheirs = $arrJSONTheirs["alias"];
				
				// check our userkey is not already in their spaces
				$intTheirSpaceIndex = arrayFindByKey($arrJSONTheirs["spaces"], "key", $strUserKeyOurs);
				
				// check their sharekey is not already in our shares
				$intOurShareIndex = arrayFindByKey($arrJSONOurs["shares"], "key", $strShareKey_a);
				
				if ($intTheirSpaceIndex >= 0 && $intOurShareIndex >= 0)
				{
					$arrJSONTheirs["spaces"][$intTheirSpaceIndex]["isactive"] = false;
					$arrJSONOurs["shares"][$intOurShareIndex]["isactive"] = false;

					saveUserFile($strUserKeyTheirs.'.json', $arrJSONTheirs);
					saveCurrentUserFile($arrJSONOurs);
				}
				
				$strMessage = str_replace("%%ALIAS%%", rtlReverse($strAliasTheirs), MSG_ALIASREVOKED);
				echo getResponseJSON($strMessage, "", [], "");
			}
		}
	}
}

function cmdShares()
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else
	{
		if (!validCurrentUser())
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getCurrentUserFile();

			$strMessage = "";
			if (count($arrJSON["shares"]) == 0)
			{
				$strMessage = MSG_SHARESNONE;
			}
			else
			{
				//get the longest key length
				$intLongest = 0;
				foreach ($arrJSON["shares"] as $objShare) 
				{
					$intKeyLength = strlen($objShare["key"]);
					if ($intKeyLength > $intLongest)
					{
						$intLongest = $intKeyLength;
					}
				}

				foreach ($arrJSON["shares"] as $objShare) 
				{

					$strShareKey = str_pad($objShare["key"], $intLongest, ' ', STR_PAD_RIGHT);
					$strActive = " ";
					if ($objShare["isactive"]) { $strActive = "*"; }
					
					if (strlen($strMessage) > 0)
					{
						$strMessage .= "\n";
					}
					$strMessage .= $strActive . " " . rtlReverse($strShareKey) . " " . rtlReverse($objShare["alias"]);
				}
				$strMessage = MSG_SHARES . "\n" . $strMessage . "\n\n* " . MSG_ACTIVESHARES;
			}
			
			echo getResponseJSON($strMessage, "", [], "");
		}
	}
}

// projects: a space of its own, as cheap as a folder. A project is a user (same plumbing: a user file, a home
// directory) that nobody logs into: its username is a GUID and its password one nobody is told. It belongs to the
// user who made it and is shared to them at once, exactly as newkey + grant would: a share key of theirs, the
// project's share on it, and the project's space in their spaces under the project's name. So 'space <name>' goes
// into it and every file command works there unchanged. The owner's user file lists their projects.

// the messages for projects (from the language file where it has them, otherwise English)
function projectText($strName_a)
{
	$arrDefaults = array(
		"MSG_PROJECTCREATED" => "Project '%%NAME%%' created. Type 'space %%NAME%%' to work in it.",
		"MSG_PROJECTS" => "Your projects:",
		"MSG_NOPROJECTS" => "You have no projects yet. Create one with 'project <name>'.",
		"ERR_PROJECTEXISTS" => "You already have a space called '%%NAME%%'.",
		"ERR_NOSUCHPROJECT" => "You have no project called '%%NAME%%'."
	);
	$strResult = $arrDefaults[$strName_a];

	if (defined($strName_a))
	{
		$strResult = constant($strName_a);
	}

	return $strResult;
}

function cmdProject($strName_a)
{
	global $g_strServerUsersDir;

	if (strlen($strName_a) == 0)
	{
		echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
	}
	else if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (!validCurrentUser())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
	}
	else if (hasBlockedWords($strName_a))
	{
		echo getResponseJSON(MSG_BLOCKEDWORDFOUND, "", [], "");
	}
	else
	{
		$arrJSONOwner = getCurrentUserFile();

		if ((arrayFindByKey($arrJSONOwner["spaces"], "alias", $strName_a) >= 0) || ($strName_a == HOME_SPACENAME) || ($strName_a == PUBLIC_SPACENAME))
		{
			echo getResponseJSON("", str_replace("%%NAME%%", rtlReverse($strName_a), projectText("ERR_PROJECTEXISTS")), [], "");
		}
		else
		{
			$strProjectKey = getGUID();
			$strProjectFile = $g_strServerUsersDir . basename($strProjectKey . '.json'); // Prevent directory traversal

			if (file_exists($strProjectFile))
			{
				echo getResponseJSON("", ERR_REGISTRATION, [], "");
			}
			else
			{
				$strDateTime = date("Y-m-d H:i:s");
				$strShareKey = getGUID();

				// the project: a user nobody logs into, sharing its space with its owner
				$arrDefaultSpaces = array();
				$arrDefaultSpaces[] = array( "key" => HOME_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true );
				$arrDefaultSpaces[] = array( "key" => PUBLIC_SPACENAME, "alias" => "", "datetime" => $strDateTime, "isactive" => true );

				$arrJSONProject = array(
					"jsonversion" => JSONVERSION,
					"username" => getGUID(),
					"password" => password_hash(getGUID(), PASSWORD_DEFAULT),
					"alias" => $strName_a,
					"emailaddress" => "",
					"about" => "",
					"datetime" => $strDateTime,
					"issysadmin" => false,
					"isadmin" => false,
					"isactive" => true,
					"isonline" => false,
					"isproject" => true,
					"owner" => $arrJSONOwner["userkey"],
					"userkey" => $strProjectKey,
					"devicekeys" => array(),
					"sharekeys" => array(),
					"shares" => array(array( "key" => $strShareKey, "alias" => $arrJSONOwner["alias"], "datetime" => $strDateTime, "isactive" => true )),
					"spaces" => $arrDefaultSpaces
				);

				// the owner: the share key the project shared on, the project's space, and the project in their list
				$arrJSONOwner["sharekeys"][] = array( "key" => $strShareKey, "alias" => $strName_a, "datetime" => $strDateTime, "isactive" => true );
				$arrJSONOwner["spaces"][] = array( "key" => $strProjectKey, "alias" => $strName_a, "datetime" => $strDateTime, "isactive" => true );
				if (!isset($arrJSONOwner["projects"]))
				{
					$arrJSONOwner["projects"] = array();
				}
				$arrJSONOwner["projects"][] = array( "key" => $strProjectKey, "alias" => $strName_a, "datetime" => $strDateTime, "isactive" => true );

				createHomeDir($strProjectKey);
				saveUserFile($strProjectKey . '.json', $arrJSONProject);
				saveCurrentUserFile($arrJSONOwner);

				echo getResponseJSON(str_replace("%%NAME%%", rtlReverse($strName_a), projectText("MSG_PROJECTCREATED")), "", [], "");
			}
		}
	}
}

// one of the current user's projects by name: its user file, or null (only its owner gets it)
function getOwnedProject($strName_a)
{
	global $g_strServerUsersDir;

	$arrResult = null;
	$arrJSONOwner = getCurrentUserFile();
	$intIndex = -1;
	$arrJSONProject = null;

	if (isset($arrJSONOwner["projects"]))
	{
		$intIndex = arrayFindByKey($arrJSONOwner["projects"], "alias", $strName_a);
	}
	if (($intIndex >= 0) && $arrJSONOwner["projects"][$intIndex]["isactive"] && file_exists($g_strServerUsersDir . basename($arrJSONOwner["projects"][$intIndex]["key"] . '.json')))
	{
		$arrJSONProject = getUserFile($arrJSONOwner["projects"][$intIndex]["key"] . '.json');
		if (isset($arrJSONProject["isproject"]) && $arrJSONProject["isproject"] && ($arrJSONProject["owner"] === $arrJSONOwner["userkey"]))
		{
			$arrResult = $arrJSONProject;
		}
	}

	return $arrResult;
}

// grant / revoke for a project, by its owner: exactly what grant / revoke do for a user's own space, from the
// project's side (its space in the key giver's spaces, the share recorded in the project)
function cmdProjectShare($strShareKey_a, $strProject_a, $blnGrant_a)
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (!validCurrentUser())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
	}
	else
	{
		$arrJSONProject = getOwnedProject($strProject_a);
		$strFoundUserFilename = findUserFileByShareKey($strShareKey_a, $blnGrant_a);

		if ($arrJSONProject === null)
		{
			echo getResponseJSON("", str_replace("%%NAME%%", rtlReverse($strProject_a), projectText("ERR_NOSUCHPROJECT")), [], "");
		}
		else if (strlen($strFoundUserFilename) == 0)
		{
			echo getResponseJSON("", ERR_SHAREKEYINVALID, [], "");
		}
		else
		{
			$arrJSONTheirs = getUserFile($strFoundUserFilename);
			$strProjectKey = $arrJSONProject["userkey"];
			$intTheirSpaceIndex = arrayFindByKey($arrJSONTheirs["spaces"], "key", $strProjectKey);
			$intProjectShareIndex = arrayFindByKey($arrJSONProject["shares"], "key", $strShareKey_a);
			$strDateTime = date("Y-m-d H:i:s");

			if ($blnGrant_a && ($intTheirSpaceIndex >= 0) && ($intProjectShareIndex >= 0))
			{
				$arrJSONTheirs["spaces"][$intTheirSpaceIndex]["isactive"] = true;
				$arrJSONProject["shares"][$intProjectShareIndex]["isactive"] = true;
				$strMessage = MSG_ALIASREINSTATED;
			}
			else if ($blnGrant_a)
			{
				$arrJSONTheirs["spaces"][] = array( "key" => $strProjectKey, "alias" => $arrJSONProject["alias"], "datetime" => $strDateTime, "isactive" => true );
				$arrJSONProject["shares"][] = array( "key" => $strShareKey_a, "alias" => $arrJSONTheirs["alias"], "datetime" => $strDateTime, "isactive" => true );
				$strMessage = MSG_ALIASGRANTED;
			}
			else
			{
				if (($intTheirSpaceIndex >= 0) && ($intProjectShareIndex >= 0))
				{
					$arrJSONTheirs["spaces"][$intTheirSpaceIndex]["isactive"] = false;
					$arrJSONProject["shares"][$intProjectShareIndex]["isactive"] = false;
				}
				$strMessage = MSG_ALIASREVOKED;
			}

			saveUserFile($arrJSONTheirs["userkey"] . '.json', $arrJSONTheirs);
			saveUserFile($strProjectKey . '.json', $arrJSONProject);

			echo getResponseJSON(str_replace("%%ALIAS%%", rtlReverse($arrJSONTheirs["alias"]), $strMessage), "", [], "");
		}
	}
}

// who a project is shared with, the owner aside: " (wilma, barney)", or nothing (no > in it: replies escape it)
function projectSharedWith($strProjectKey_a, $strOwnerAlias_a)
{
	global $g_strServerUsersDir;

	$strResult = "";
	$arrNames = array();
	$arrJSONProject = null;

	if (file_exists($g_strServerUsersDir . basename($strProjectKey_a . '.json')))
	{
		$arrJSONProject = getUserFile($strProjectKey_a . '.json');
		foreach ($arrJSONProject["shares"] as $intI => $arrShare)
		{
			if ($arrShare["isactive"] && ($intI > 0))
			{
				$arrNames[] = rtlReverse($arrShare["alias"]);
			}
		}
	}
	if (count($arrNames) > 0)
	{
		$strResult = " (" . implode(", ", $arrNames) . ")";
	}

	return $strResult;
}

function cmdProjects()
{
	if (!validLogin())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
	}
	else if (!validCurrentUser())
	{
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
	}
	else
	{
		$arrJSON = getCurrentUserFile();
		$strList = "";
		$intCount = 0;

		if (isset($arrJSON["projects"]))
		{
			foreach ($arrJSON["projects"] as $arrProject)
			{
				if ($arrProject["isactive"])
				{
					$strList .= "\n" . str_pad(rtlReverse($arrProject["alias"]), 24) . " " . $arrProject["datetime"] . projectSharedWith($arrProject["key"], $arrJSON["alias"]);
					$intCount++;
				}
			}
		}

		if ($intCount == 0)
		{
			echo getResponseJSON(projectText("MSG_NOPROJECTS"), "", [], "");
		}
		else
		{
			echo getResponseJSON(projectText("MSG_PROJECTS") . $strList, "", [], "");
		}
	}
}

// the related sites (zwt.json), numbered; sites <n> sends the page to that site with this login carried in the
// link's fragment (#zwt=...), which the landing page hands to its own server - the page itself builds nothing
function cmdSites($strNumber_a)
{
	global $g_arrRequestMetadata;
	$strMessage = "";
	$strToken = (isset($g_arrRequestMetadata['zwt']) && is_string($g_arrRequestMetadata['zwt'])) ? $g_arrRequestMetadata['zwt'] : "";
	$intNumber = (strlen($strNumber_a) > 0) ? intval($strNumber_a) : 0;
	if (!zwtEnabled())
	{
		echo getResponseJSON(MSG_ZWTOFF, "", [], "");
	}
	else
	{
		$arrConfig = zwtConfig();
		if ($intNumber == 0)
		{
			foreach ($arrConfig['sites'] as $intI => $strSite)
			{
				$strMessage .= ($intI + 1) . "  " . $strSite . (($strSite == $arrConfig['self']) ? "  " . MSG_ZWTTHISSITE : "") . "\n";
			}
			echo getResponseJSON(MSG_ZWTSITES . "\n" . $strMessage, "", [], "");
		}
		else if (($intNumber < 1) || ($intNumber > count($arrConfig['sites'])))
		{
			echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
		}
		else if (strlen($strToken) == 0)
		{
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
		}
		else
		{
			echo getRedirectJSON($arrConfig['sites'][$intNumber - 1] . "#zwt=" . rawurlencode($strToken));
		}
	}
}

function cmdValidateCookie($strDeviceKey_a)
{
	global $g_strCurrentDeviceKey;
	global $g_strCurrentDir;
	global $g_strCurrentSpace;
	global $g_strServerHomeDir;
	global $g_strUserKey;
	global $g_strUsername;
	global $g_strUserSpace;
	global $g_strUserDir;
	
	$arrActions = array();

	if (isRTLLanguage())
	{
		$arrActions[] = ACTION_RTL;
	}
	else
	{
		$arrActions[] = ACTION_LTR;
	}
		
	if (strlen($strDeviceKey_a) == 0)
	{
		$arrActions[] = ACTION_INVALIDATE;
		echo getResponseJSON("", ERR_LOGINNOTCURRENT, $arrActions, "");
	}
	else
	{
		// find the device cookie, can only validate against active devices
		$strFoundUserFilename = findUserFileByDeviceKey($strDeviceKey_a, true);
		if (strlen($strFoundUserFilename) == 0) 
		{
			$arrActions[] = ACTION_INVALIDATE;
			echo getResponseJSON("", ERR_LOGINNOTCURRENT, $arrActions, "");
		}
		else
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

			$g_strCurrentDeviceKey = $strDeviceKey_a;
			$_SESSION['server_currentdevicekey'] = $g_strCurrentDeviceKey;

			$strMessage = str_replace("%%USERNAME%%", rtlReverse($g_strUsername), MSG_LOGGEDINAS);
			echo getResponseJSON($strMessage, "", $arrActions, "");
		}
	}
}

// a login by token: the page landed with a token from a related site (or holds one from before) - when it is a live
// login on this or a related site, the user is logged in here with a device key of this site, as login does
function cmdZwtLogin($strToken_a)
{
	global $g_strUserAgent;
	global $g_strIPAddress;
	global $g_strServerUsersDir;
	global $g_strZwtError;

	if (!zwtEnabled())
	{
		echo getResponseJSON("", ERR_ZWTOFF, [ACTION_INVALIDATE], "");
	}
	else if (strlen($strToken_a) == 0)
	{
		echo getResponseJSON("", ERR_PARAMETERSMISSING, [ACTION_INVALIDATE], "");
	}
	else
	{
		$arrSession = zwtValidate($strToken_a);
		$strUserFile = ($arrSession === null) ? "" : $arrSession['userkey'] . '.json';
		if (($arrSession === null) || !file_exists($g_strServerUsersDir . basename($strUserFile)))
		{
			echo getResponseJSON("", ERR_ZWTINVALID, [ACTION_INVALIDATE], "");
		}
		else
		{
			$arrJSON = getUserFile($strUserFile);
			$strDateTime = date("Y-m-d H:i:s");
			$strDeviceKey = getGUID();
			$arrJSON["devicekeys"][] = array(
				"key" => $strDeviceKey,
				"datetime" => $strDateTime,
				"alias" => $strDeviceKey,
				"agent" => $g_strUserAgent,
				"ipaddress" => $g_strIPAddress,
				"isactive" => true,
				"zwt" => $arrSession['guid'],
				"connection" => jsconnectConnection(),
				"provedby" => 'token');
			$arrJSON["connected"] = array("datetime" => $strDateTime, "connection" => jsconnectConnection(), "provedby" => 'token');
			saveUserFile($strUserFile, $arrJSON);

			$arrMetadata = array(
				array("name" => "username", "value" => $arrJSON["username"]),
				array("name" => "devicekey", "value" => $strDeviceKey),
				array("name" => "zwt", "value" => $strToken_a)
			);
			echo getResponseJSON("", "", [], "", $arrMetadata);
		}
	}
}

// a related site talking to this one (inc-zwt.php's wire): the sealed message in content, the sealed reply as content
function cmdZwtPeer($strContent_a)
{
	if (!zwtEnabled())
	{
		echo getResponseJSON("", ERR_ZWTOFF, [], "");
	}
	else
	{
		echo getResponseJSON("", "", [], zwtPeerHandle($strContent_a));
	}
}

?>
