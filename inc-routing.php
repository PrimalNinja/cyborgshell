<?php

if ($blnContinue)
{
	try
	{
		$strCommand = explode(' ', trim($g_strCommandLine))[0];

		// jsconnect (inc-jsconnect.php): the handshake is always plain; when sealing is required no other POST is served
		// plain (a GET is ENABLEGET's business: an <img> fetching a served file cannot seal)
		if ($strCommand == 'jsconnect')
		{
			echo jsconnectHandshake($strContent);
			exit;
		}
		// the page's assets (inc-assets.php): the list, and the connect-stage assets, are always served in the clear
		// (the page has no session until they have run); any other asset is served sealed where sealing is required,
		// and all of this before the lockdown, since it is what the page is made of
		if ($strCommand == 'fetchassets')
		{
			cmdFetchAssets();
			exit;
		}
		if (($strCommand == 'fetchasset') && (assetsOpen($g_strP1) || !jsconnectRequired() || jsconnectSealed()))
		{
			cmdFetchAsset($g_strP1);
			exit;
		}
		if ((strlen($strCommand) > 0) && ($_SERVER['REQUEST_METHOD'] === 'POST') && jsconnectRequired() && !jsconnectSealed())
		{
			echo getResponseJSON("", ERR_JSCONNECT, [], "", array(array('name' => 'jsconnect', 'value' => 'reset')));
			exit;
		}

		// the session's login was ended under a page that still believes it is logged in (inc-initialisation.php): what
		// it asked for is not done as a visitor's - it is told once, and invalidates (the gate comes up). A command that
		// makes a login is let through: the page is at the gate already.
		if (!empty($_SESSION['server_loginended']) && (strlen($strCommand) > 0) && ($_SERVER['REQUEST_METHOD'] === 'POST'))
		{
			$_SESSION['server_loginended'] = false;
			if (!in_array($strCommand, array('login', 'register', 'keylogin', 'keyregister', 'keyverify', 'validatecookie', 'zwtlogin', 'zwtpeer')))
			{
				echo getResponseJSON("", ERR_LOGINNOTCURRENT, [ACTION_INVALIDATE], "");
				exit;
			}
		}

		// a locked-down site (inc-lockdown.php): only the commands its configuration lists, for anyone but a maintainer
		if ((strlen($strCommand) > 0) && !lockdownAllows($strCommand))
		{
			echo getResponseJSON("", ERR_COMMANDLOCKED, [], "");
			exit;
		}

		// general commands
		switch ($strCommand) 
		{
			case 'app':		// an installed application's own server side: <key>/app.php (cmdApp)
				cmdApp($g_strP1, $g_strP2, $g_strP3, $g_strR, $strContent);
				exit;

			case 'terms':
				cmdTerms();
				exit;

			// the key login (inc-keylogin.php): a signature in place of a password, where a site has it on
			case 'keylogin':
			case 'keyregister':
			case 'keyverify':
				if (!keyloginEnabled())
				{
					echo getResponseJSON("", ERR_COMMANDLOCKED, [], "");
				}
				else if ($strCommand == 'keylogin')
				{
					cmdKeyLogin($strContent);
				}
				else if ($strCommand == 'keyregister')
				{
					cmdKeyRegister($g_strP1, $g_strP2, $strContent);
				}
				else
				{
					cmdKeyVerify($strContent);
				}
				exit;

			case 'language':
				cmdLanguage($g_strP1);
				exit;

			case 'languages':
				cmdLanguages();
				exit;

			case 'notes':
				cmdNotes();
				exit;

			case 'startup':
				cmdStartup();
				exit;
		}
		
		// file commands
		// the package volumes: n: (non-production packages) is read and written by developers only - anyone else is
		// told there's no such file; p: (production packages) is read by anyone and written by developers only
		$blnWriteCommand = in_array($strCommand, array('save', 'del', 'delete', 'era', 'mv', 'ren', 'rename', 'copy', 'cp', 'beautify'));
		if (((volumeOf($g_strF1) == 'n') || (volumeOf($g_strF2) == 'n') || (volumeOf($g_strP1) == 'n')) && !isDeveloper())
		{
			echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
			exit;
		}
		if ($blnWriteCommand && ((volumeOf($g_strF1) == 'p') || (volumeOf($g_strF2) == 'p')) && !isDeveloper())
		{
			echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
			exit;
		}
		if (in_array($strCommand, array('copy', 'cp')) && isPackageVolume(volumeOf($g_strF1)) && isPackageVolume(volumeOf($g_strF2)))
		{
			// a package between the volumes (deploying to production is copy n:x p:x): a plain file copy
			$strPackageFrom = volumeDir(volumeOf($g_strF1)) . basename(stripCVolume($g_strF1));
			$strPackageTo = volumeDir(volumeOf($g_strF2)) . basename(stripCVolume($g_strF2));
			if ((strlen(basename(stripCVolume($g_strF1))) == 0) || (strlen(basename(stripCVolume($g_strF2))) == 0))
			{
				echo getResponseJSON("", ERR_PARAMETERSMISSING, [], "");
			}
			else if (!file_exists($strPackageFrom))
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS_SOURCE, [], "");
			}
			else
			{
				copy($strPackageFrom, $strPackageTo);
				echo getResponseJSON(MSG_FILESAVED, "", [], "");
			}
			exit;
		}
		if ($blnWriteCommand && (isPackageVolume(volumeOf($g_strF1)) || isPackageVolume(volumeOf($g_strF2))) && isDeveloper())
		{
			// a developer writing a package: the command runs in that volume's folder
			useCVolume(isPackageVolume(volumeOf($g_strF1)) ? volumeOf($g_strF1) : volumeOf($g_strF2));
			$g_strF1 = stripCVolume($g_strF1);
			$g_strF2 = stripCVolume($g_strF2);
		}

		// b: (the Application Builder) is read only by those who have it, and never written through b: names (it's
		// changed in its project, like any shared space): anyone else is told there's no such file
		if (((volumeOf($g_strF1) == 'b') || (volumeOf($g_strF2) == 'b') || (volumeOf($g_strP1) == 'b')) && (!hasBuilder() || in_array($strCommand, array('save', 'del', 'delete', 'era', 'mv', 'ren', 'rename', 'beautify')) || (in_array($strCommand, array('copy', 'cp')) && (volumeOf($g_strF2) == 'b'))))
		{
			echo getResponseJSON("", hasBuilder() ? ERR_SPACEREADONLY : ERR_FILENOTEXISTS, [], "");
			exit;
		}

		// u: is the logged-in user's own data folder (home-data/<user>, where the desktop's applications keep what they
		// store for that user - never in the user's home space): read and written by that user alone, and not there
		// at all without a login. A name on it is handled in that folder for this command only
		if ((volumeOf($g_strF1) == 'u') || (volumeOf($g_strF2) == 'u') || (volumeOf($g_strP1) == 'u'))
		{
			if (!validLogin() || !validCurrentUser())
			{
				echo getResponseJSON("", ERR_LOGINNOTCURRENT, [], "");
				exit;
			}
			useCVolume('u');
			$g_strF1 = (volumeOf($g_strF1) == 'u') ? stripCVolume($g_strF1) : $g_strF1;
			$g_strF2 = (volumeOf($g_strF2) == 'u') ? stripCVolume($g_strF2) : $g_strF2;
			$g_strP1 = (volumeOf($g_strP1) == 'u') ? stripCVolume($g_strP1) : $g_strP1;
		}

		// the volumes, c: (CyborgShell's tools and transformers), d: (the desktop's components) and the application
		// spaces ("<key>:", installed through the builder's publish / build / unpublish): read by anyone (dir, load,
		// filelist, and copying from them into your space); written only by the maintainers - anyone else is told
		// they're read-only
		if (in_array($strCommand, array('dir', 'ls', 'cat', 'filelist')) && isCVolumeName($g_strP1))
		{
			useCVolume(volumeOf($g_strP1));
			$g_strP1 = stripCVolume($g_strP1);
		}
		else if (($strCommand == 'load') && isCVolumeName($g_strF1))
		{
			useCVolume(volumeOf($g_strF1));
			$g_strF1 = stripCVolume($g_strF1);
		}
		else if (in_array($strCommand, array('copy', 'cp')) && isCVolumeName($g_strF1) && !isCVolumeName($g_strF2))
		{
			// from a volume into the space you're in (saved there by save's own rules)
			$strCSource = volumeDir(volumeOf($g_strF1)) . basename(stripCVolume($g_strF1));
			if (file_exists($strCSource))
			{
				cmdSave($g_strF2, file_get_contents($strCSource));
			}
			else
			{
				echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
			}
			exit;
		}
		else if (in_array($strCommand, array('save', 'del', 'delete', 'era', 'mv', 'ren', 'rename', 'copy', 'cp', 'beautify')) && (isCVolumeName($g_strF1) || isCVolumeName($g_strF2)))
		{
			if (!isReadOnlyMaintainer())
			{
				echo getResponseJSON("", ERR_SPACEREADONLY, [], "");
				exit;
			}
			useCVolume(isCVolumeName($g_strF1) ? volumeOf($g_strF1) : volumeOf($g_strF2));
			$g_strF1 = stripCVolume($g_strF1);
			$g_strF2 = stripCVolume($g_strF2);
		}

		switch ($strCommand) 
		{
			case 'beautify':
				cmdBeautify($g_strF1);
				exit;

			case 'cat':
			case 'dir':
			case 'ls':
				cmdDir($g_strP1);
				exit;
			case 'filelist':
				cmdFileList($g_strP1);
				exit;

			case 'copy':
			case 'cp':
				cmdCopy($g_strF1, $g_strF2);
				exit;

			case 'del':
			case 'delete':
			case 'era':
				cmdDelete($g_strF1);
				exit;

			case 'help':
				cmdHelp($g_strF1);
				exit;

			case 'load':
				cmdLoad($g_strF1);
				exit;

			case 'mv':
			case 'ren':
			case 'rename':
				cmdRename($g_strF1, $g_strF2);
				exit;

			case 'save':
				cmdSave($g_strF1, $strContent);
				exit;

			case 'dirformat':	// a listing from elsewhere (drive.google.com) formatted like dir, in the current language
				cmdDirFormat($g_strP1, $strContent);
				exit;

			case 'cd':
			case 'chdir':
			case 'cs':
			case 'space':
				cmdSpace($g_strF1, $g_strP1);
				exit;

			case 'spaces':
				cmdSpaces();
				exit;

			case 'applications':
				cmdApplications();
				exit;

		}
		
		// account commands
		switch ($strCommand) 
		{
			case 'about':
				cmdAbout($g_strP1, $g_strP2, $g_strP3, $g_strR);
				exit;

			case 'admins':
				cmdAdmins($g_strP1);
				exit;

			case 'alias':
				cmdAlias($g_strP1);
				exit;

			case 'chpwd':
			case 'password':
				cmdChPwd($g_strP1, $g_strP2);
				exit;

			case 'device':
				cmdDevice($g_strP1, $g_strP2);
				exit;
			
			case 'devices':
				cmdDevices();
				exit;
			
			case 'login':
				if (keyloginEnabled() && !keyloginPasswordLogin())
				{
					echo getResponseJSON("", ERR_COMMANDLOCKED, [], "");	// this site logs in with signatures only
				}
				else
				{
					cmdLogin($g_strP1, $g_strP2);
				}
				exit;

			case 'logout':
				cmdLogout();
				exit;

			case 'offline':
				cmdOffline();
				exit;

			case 'online':
				cmdOnline();
				exit;

			case 'register':
				if (keyloginEnabled())
				{
					echo getResponseJSON("", ERR_COMMANDLOCKED, [], "");	// accounts are made with a signature here (keyregister)
				}
				else
				{
					cmdRegister($g_strP1, $g_strP2, $g_strP3);
				}
				exit;

			case 'username':
				cmdUsername($g_strP1);
				exit;

			case 'users':
				cmdUsers($g_strP1);
				exit;

		}

		// sharing commands
		switch ($strCommand) 
		{
			case 'grant':
				cmdGrant($g_strP1, $g_strP2);
				exit;

			case 'keys':
				cmdKeys();
				exit;

			case 'newkey':
				cmdNewKey($g_strP1);
				exit;

			case 'project':
				cmdProject($g_strP1);
				exit;

			case 'projects':
				cmdProjects();
				exit;

			case 'revoke':
				cmdRevoke($g_strP1, $g_strP2);
				exit;

			case 'shares':
				cmdShares();
				exit;

			case 'sites':
				cmdSites($g_strP1);
				exit;

			case 'validatecookie':
				cmdValidateCookie($g_strP1);
				exit;

			case 'zwtlogin':
				cmdZwtLogin($g_strP1);
				exit;

			case 'zwtpeer':
				cmdZwtPeer($strContent);
				exit;

		}

		if (strlen($strCommand) > 0)
		{
			$strError = str_replace("%%COMMAND%%", $strCommand, ERR_COMMANDNOTDEFINED);
			echo getResponseJSON("", $strError, [], "");
			exit;
		}
	}
	catch (Exception $e)
	{
		echo getResponseJSON("", ERR_SYSTEMGENERAL, [], "");
		exit;
	}
}

?>
