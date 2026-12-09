<?php

// command line only: requested over the web this script does nothing
$g_blnCommandLine = (PHP_SAPI === "cli");

// single login across related sites (inc-zwt.php, inc-zoscii.php): three sites stand in-process, each with its own
// users / home / system folders under a temporary directory and the same two schemes (rolling hash -> microBRICS ->
// BRICS) over the same ROM files; the HTTP call between sites is a stand-in that runs the peer's handler in-process.
// Checked: the codecs round trip and refuse tampering; a token opens and a foreign or tampered one does not; a login
// on A is a login on B (fanned) and on C (asked for, C having missed the fan); a logout anywhere ends it everywhere;
// a registration fans with the user key kept and a taken name refused (first wins); a session for a user B does not
// have makes the account from the record, and one for a name B already has under another key maps to it; a site
// without zwt.json has the feature off; rubbish on the wire is dropped.
// usage: php test-zwt.php <repository dir>
// PHP 5.4 compatible

$g_intPassed = 0;
$g_intFailed = 0;
$strRootDir = "";

if ($g_blnCommandLine && (count($argv) >= 2))
{
	$strRootDir = rtrim($argv[1], '/') . '/';
}
else if ($g_blnCommandLine)
{
	echo "usage: php test-zwt.php <repository dir>\n";
}

function check($blnCondition_a, $strName_a, $strDetail_a = "")
{
	global $g_intPassed;
	global $g_intFailed;
	if ($blnCondition_a)
	{
		$g_intPassed++;
		echo "  PASS  " . $strName_a . "\n";
	}
	else
	{
		$g_intFailed++;
		echo "  FAIL  " . $strName_a . "\n        " . $strDetail_a . "\n";
	}
}

function rmTree($strDir_a)
{
	if (is_dir($strDir_a))
	{
		$arrItems = array_diff(scandir($strDir_a), array('.', '..'));
		foreach ($arrItems as $strItem)
		{
			if (is_dir($strDir_a . '/' . $strItem)) { rmTree($strDir_a . '/' . $strItem); } else { unlink($strDir_a . '/' . $strItem); }
		}
		rmdir($strDir_a);
	}
}

// ---- the sites: the globals the includes read, switched per site

$g_arrSites = array();
$g_strSiteNow = "";
$g_arrTransportLog = array();
$g_arrTransportDown = array();		// sites that do not answer

function siteMake($strWorkDir_a, $strKey_a, $strUrl_a, $arrAllUrls_a, $arrConfigExtra_a)
{
	global $g_arrSites;
	$strDir = $strWorkDir_a . '/' . $strKey_a;
	mkdir($strDir . '/system/zwt/roms', 0777, true);
	mkdir($strDir . '/users', 0777, true);
	mkdir($strDir . '/home', 0777, true);
	copy($strWorkDir_a . '/a.jpg', $strDir . '/system/zwt/roms/a.jpg');
	copy($strWorkDir_a . '/b.bin', $strDir . '/system/zwt/roms/b.bin');
	copy($strWorkDir_a . '/c.jpg', $strDir . '/system/zwt/roms/c.jpg');
	copy($strWorkDir_a . '/d.bin', $strDir . '/system/zwt/roms/d.bin');
	$arrConfig = array(
		'self' => $strUrl_a,
		'sites' => $arrAllUrls_a,
		'registerfanout' => true,
		'askpeers' => true,
		'roms' => 'roms',
		'intersite' => array('SCHEMEDETAILS__GUID' => 'intersite', 'SCHEMEDETAILS__NAME' => 'intersite', 'STEPS' => array(
			array('ENCODING' => 'NONE', 'ROMS' => array(), 'TANGO' => false, 'INTEGRITY' => 'ROLLINGHASH'),
			array('ENCODING' => 'MICROBRICS', 'ROMS' => array('d.bin'), 'TANGO' => false, 'INTEGRITY' => 'NONE'),
			array('ENCODING' => 'BRICS', 'ROMS' => array('c.jpg'), 'TANGO' => false, 'INTEGRITY' => 'NONE'))),
		'token' => array('SCHEMEDETAILS__GUID' => 'token', 'SCHEMEDETAILS__NAME' => 'token', 'STEPS' => array(
			array('ENCODING' => 'NONE', 'ROMS' => array(), 'TANGO' => false, 'INTEGRITY' => 'ROLLINGHASH'),
			array('ENCODING' => 'MICROBRICS', 'ROMS' => array('b.bin'), 'TANGO' => false, 'INTEGRITY' => 'NONE'),
			array('ENCODING' => 'BRICS', 'ROMS' => array('a.jpg'), 'TANGO' => false, 'INTEGRITY' => 'NONE')))
	);
	foreach ($arrConfigExtra_a as $strK => $varV) { $arrConfig[$strK] = $varV; }
	if ($arrConfig !== null) { file_put_contents($strDir . '/system/zwt/zwt.json', json_encode($arrConfig)); }
	$g_arrSites[$strUrl_a] = array('key' => $strKey_a, 'dir' => $strDir, 'config' => null);
}

// the globals pointed at a site; what they were is returned so the caller can put them back
function siteUse($strUrl_a)
{
	global $g_arrSites;
	global $g_strSiteNow;
	global $g_strServerSystemDir;
	global $g_strServerUsersDir;
	global $g_strServerHomeDir;
	global $g_objZwtConfig;
	$arrWas = array('url' => $g_strSiteNow, 'system' => $g_strServerSystemDir, 'users' => $g_strServerUsersDir, 'home' => $g_strServerHomeDir, 'config' => $g_objZwtConfig);
	if (strlen($g_strSiteNow) > 0) { $g_arrSites[$g_strSiteNow]['config'] = $g_objZwtConfig; }
	$strDir = $g_arrSites[$strUrl_a]['dir'];
	$g_strServerSystemDir = $strDir . '/system/';
	$g_strServerUsersDir = $strDir . '/users/';
	$g_strServerHomeDir = $strDir . '/home/';
	$g_objZwtConfig = $g_arrSites[$strUrl_a]['config'];
	$g_strSiteNow = $strUrl_a;
	return $arrWas;
}

function siteBack($arrWas_a)
{
	global $g_arrSites;
	global $g_strSiteNow;
	global $g_strServerSystemDir;
	global $g_strServerUsersDir;
	global $g_strServerHomeDir;
	global $g_objZwtConfig;
	$g_arrSites[$g_strSiteNow]['config'] = $g_objZwtConfig;
	$g_strSiteNow = $arrWas_a['url'];
	$g_strServerSystemDir = $arrWas_a['system'];
	$g_strServerUsersDir = $arrWas_a['users'];
	$g_strServerHomeDir = $arrWas_a['home'];
	$g_objZwtConfig = $arrWas_a['config'];
}

// the stand-in for the HTTP call: the peer's handler run with the peer's globals
function transport($strSite_a, $strContent_a)
{
	global $g_arrTransportLog;
	global $g_arrTransportDown;
	global $g_arrSites;
	$strResult = null;
	$g_arrTransportLog[] = $strSite_a;
	if (!in_array($strSite_a, $g_arrTransportDown) && isset($g_arrSites[$strSite_a]))
	{
		$arrWas = siteUse($strSite_a);
		$strResult = zwtPeerHandle($strContent_a);
		siteBack($arrWas);
	}
	return $strResult;
}

function userMake($strUsername_a)
{
	$strUserKey = getGUID();
	$arrJSON = array("jsonversion" => 1, "username" => $strUsername_a, "password" => password_hash("pw-" . $strUsername_a, PASSWORD_DEFAULT), "alias" => $strUsername_a, "emailaddress" => "", "about" => "", "datetime" => date("Y-m-d H:i:s"), "issysadmin" => false, "isadmin" => false, "isactive" => true, "isonline" => false, "userkey" => $strUserKey, "devicekeys" => array(), "sharekeys" => array(), "shares" => array(), "spaces" => array());
	createHomeDir($strUserKey);
	saveUserFile($strUserKey . '.json', $arrJSON);
	return $arrJSON;
}

function sessionFiles($strUrl_a)
{
	global $g_arrSites;
	$strDir = $g_arrSites[$strUrl_a]['dir'] . '/system/zwt/sessions';
	return is_dir($strDir) ? count(array_diff(scandir($strDir), array('.', '..'))) : 0;
}

if ($g_blnCommandLine && (strlen($strRootDir) > 0))
{
	echo "ZWT: single login across related sites (inc-zwt.php, inc-zoscii.php)\n";
	$g_arrRequestMetadata = array();
	$g_strCurrentLanguage = "english";
	require_once($strRootDir . 'inc-env.php');
	require_once($strRootDir . 'inc-constants.php');
	require_once($strRootDir . 'languages/inc-english.php');
	require_once($strRootDir . 'inc-utils.php');
	require_once($strRootDir . 'inc-zwt.php');
	$g_fnZwtTransport = 'transport';

	$strWorkDir = sys_get_temp_dir() . '/cs-zwt-' . getmypid();
	mkdir($strWorkDir, 0777, true);
	mt_srand(20261124);
	$strA = ''; for ($intI = 0; $intI < 90000; $intI++) { $strA .= chr(mt_rand(0, 255)); }
	$strB = ''; for ($intI = 0; $intI < 300; $intI++) { $strB .= chr(mt_rand(0, 255)); }
	$strC = ''; for ($intI = 0; $intI < 70000; $intI++) { $strC .= chr(mt_rand(0, 255)); }
	$strD = ''; for ($intI = 0; $intI < 256; $intI++) { $strD .= chr(mt_rand(0, 255)); }
	file_put_contents($strWorkDir . '/a.jpg', $strA);
	file_put_contents($strWorkDir . '/b.bin', $strB);
	file_put_contents($strWorkDir . '/c.jpg', $strC);
	file_put_contents($strWorkDir . '/d.bin', $strD);
	$strUrlA = 'https://a.example/';
	$strUrlB = 'https://b.example/';
	$strUrlC = 'https://c.example/';
	$strUrlX = 'https://x.example/';
	$arrAll = array($strUrlA, $strUrlB, $strUrlC);
	siteMake($strWorkDir, 'a', $strUrlA, $arrAll, array());
	siteMake($strWorkDir, 'b', $strUrlB, $arrAll, array());
	siteMake($strWorkDir, 'c', $strUrlC, $arrAll, array());
	siteMake($strWorkDir, 'x', $strUrlX, array($strUrlX), array());
	unlink($g_arrSites[$strUrlX]['dir'] . '/system/zwt/zwt.json');

	// ---- the codecs
	$fnRoms = function($strId_a) use ($strWorkDir) { return file_exists($strWorkDir . '/' . $strId_a) ? file_get_contents($strWorkDir . '/' . $strId_a) : null; };
	$arrScheme = json_decode(file_get_contents($g_arrSites[$strUrlA]['dir'] . '/system/zwt/zwt.json'), true);
	$arrScheme = $arrScheme['token'];
	$strPlain = "the quick brown fox " . str_repeat("jumps ", 200);
	$strEnc = zschemeEncode($strPlain, $arrScheme, $fnRoms);
	check(($strEnc !== null) && (zschemeDecode($strEnc, $arrScheme, $fnRoms) === $strPlain), "the scheme (rolling hash -> microBRICS -> BRICS) round trips", $g_strZSchemeError);
	$strEnc2 = zschemeEncode($strPlain, $arrScheme, $fnRoms);
	check($strEnc2 !== $strEnc, "two encodings of the same bytes differ (random blocks, offsets, padding)");
	check(zschemeDecode("", $arrScheme, $fnRoms) === null, "nothing does not decode");
	check(zschemeDecode(zschemeEncode("", $arrScheme, $fnRoms), $arrScheme, $fnRoms) === "", "an empty payload round trips");
	$intFails = 0;
	for ($intT = 0; $intT < 40; $intT++)
	{
		$strBad = $strEnc;
		$intAt = 12 + ($intT * 37) % (strlen($strEnc) - 12);
		$strBad[$intAt] = chr(ord($strBad[$intAt]) ^ (1 << ($intT % 8)));
		$strDec = zschemeDecode($strBad, $arrScheme, $fnRoms);
		if (($strDec !== null) && ($strDec !== $strPlain)) { $intFails++; }
	}
	check($intFails == 0, "a flipped bit never decodes to other bytes (the rolling hash refuses, or the slack absorbs it)", $intFails . " accepted");
	check(zschemeValidate(array('STEPS' => array(array('ENCODING' => 'UNSIGNAL', 'ROMS' => array('a.jpg'))))) !== null, "a scheme naming an encoding this host lacks is refused");
	check(bin2hex(zhashBytes("The quick brown fox")) === "214a0031", "the rolling hash is the nuget's (reverse BRAINLESS)", bin2hex(zhashBytes("The quick brown fox")));

	// ---- the token
	siteUse($strUrlA);
	check(zwtEnabled(), "a site with zwt.json has single login on", $g_strZwtError);
	$strSig = "0123456789abcdef";
	$strToken = base64_encode(zwtTokenBytes($strSig, array('user' => 'fred')));
	$arrOpened = zwtOpen($strToken);
	check(($arrOpened !== null) && ($arrOpened['signature'] === bin2hex($strSig)) && ($arrOpened['claims']['user'] === 'fred'), "a token opens to its signature and claims", $g_strZwtError);
	check(zwtOpen("not a token") === null, "rubbish is not a token");
	$strBytes = base64_decode($strToken);
	$strBytes[strlen($strBytes) - 60] = chr(ord($strBytes[strlen($strBytes) - 60]) ^ 0x10);
	$arrTampered = zwtOpen(base64_encode($strBytes));
	check(($arrTampered === null) || ($arrTampered['signature'] === bin2hex($strSig)), "a tampered token is refused or unchanged, never another signature", json_encode($arrTampered));
	siteUse($strUrlX);
	check(!zwtEnabled() && (zwtMint(array('username' => 'x', 'userkey' => 'x')) === null), "a site without zwt.json has it off: nothing is minted");

	// ---- a login on A is a login on B; C missed the fan and asks
	siteUse($strUrlA);
	$arrFred = userMake('fred');
	$g_arrTransportDown = array($strUrlC);
	$strFredToken = zwtMint($arrFred);
	check(($strFredToken !== null) && (sessionFiles($strUrlA) == 1), "login on A: a session on A", $g_strZwtError);
	check(sessionFiles($strUrlB) == 1, "the login fanned to B");
	check(sessionFiles($strUrlC) == 0, "C was down and has no session");
	$g_arrTransportDown = array();
	siteUse($strUrlB);
	$arrOnB = zwtValidate($strFredToken);
	check(($arrOnB !== null) && ($arrOnB['username'] === 'fred'), "B validates the token from its own table", $g_strZwtError);
	$strUserFileB = findUserFileByUsername('fred');
	check((strlen($strUserFileB) > 0) && (getUserFile($strUserFileB)['userkey'] === $arrFred['userkey']), "B made the account from the record, same user key");
	siteUse($strUrlC);
	$g_arrTransportLog = array();
	$arrOnC = zwtValidate($strFredToken);
	check(($arrOnC !== null) && ($arrOnC['username'] === 'fred') && (sessionFiles($strUrlC) == 1), "C asks the peers, A answers, C accepts the session", $g_strZwtError);
	check(count($g_arrTransportLog) >= 1, "the ask went out", json_encode($g_arrTransportLog));
	$arrOnC2 = zwtValidate($strFredToken);
	check(($arrOnC2 !== null) && (count($g_arrTransportLog) == 1), "the second validation on C is local");

	// ---- logout anywhere ends it everywhere
	siteUse($strUrlB);
	check(zwtRevoke($strFredToken) === true, "logout on B revokes");
	check((sessionFiles($strUrlA) == 0) && (sessionFiles($strUrlB) == 0) && (sessionFiles($strUrlC) == 0), "the session is gone from A, B and C");
	siteUse($strUrlA);
	check(zwtValidate($strFredToken) === null, "the token no longer validates anywhere", json_encode(zwtValidate($strFredToken)));

	// ---- registration fans out; a taken name is refused
	siteUse($strUrlA);
	$arrWilma = userMake('wilma');
	check(zwtFan(array('kind' => 'user', 'user' => zwtUserRecord($arrWilma))) == 2, "a registration fanned to the two peers");
	siteUse($strUrlC);
	$strWilmaC = findUserFileByUsername('wilma');
	check((strlen($strWilmaC) > 0) && (getUserFile($strWilmaC)['userkey'] === $arrWilma['userkey']) && (getUserFile($strWilmaC)['password'] === $arrWilma['password']), "C has wilma with the same key and credential");
	$arrWilma2 = array('username' => 'wilma', 'userkey' => 'other-key', 'password' => 'x', 'alias' => 'w2');
	check(zwtAcceptUser($arrWilma2) === false, "another wilma is refused: first wins");
	$arrNotHere = array('username' => 'barney', 'userkey' => 'barney-key-1', 'password' => 'x', 'alias' => 'barney');
	check((zwtAcceptUser($arrNotHere) === true) && (strlen(findUserFileByUsername('barney')) > 0) && file_exists($g_arrSites[$strUrlC]['dir'] . '/users/barney-key-1.json'), "an unknown user is made with the key given");

	// ---- a session for a name this site holds under another key maps to the local account
	siteUse($strUrlB);
	$arrPebblesB = userMake('pebbles');
	siteUse($strUrlA);
	$arrPebblesA = userMake('pebbles');
	$strPebblesToken = zwtMint($arrPebblesA);
	siteUse($strUrlB);
	$arrOnB = zwtValidate($strPebblesToken);
	check(($arrOnB !== null) && ($arrOnB['userkey'] === $arrPebblesB['userkey']), "the session points at B's own pebbles, not A's key", json_encode($arrOnB));

	// ---- hub and spokes: who logs in; a revoke takes the device keys the login made
	siteUse($strUrlA);
	check((zwtHub() === '') && !zwtIsHub() && !zwtIsSpoke(), "no hub entry: every site logs in for itself");
	$arrCfg = json_decode(file_get_contents($g_arrSites[$strUrlA]['dir'] . '/system/zwt/zwt.json'), true);
	$arrCfg['hub'] = 'HTTPS://A.EXAMPLE';
	file_put_contents($g_arrSites[$strUrlA]['dir'] . '/system/zwt/zwt.json', json_encode($arrCfg));
	file_put_contents($g_arrSites[$strUrlB]['dir'] . '/system/zwt/zwt.json', json_encode($arrCfg) === false ? '' : json_encode(array_merge($arrCfg, array('self' => $strUrlB))));
	$g_objZwtConfig = null;
	$g_arrSites[$strUrlB]['config'] = null;
	check((zwtHub() === $strUrlA) && zwtIsHub() && !zwtIsSpoke(), "A with hub = itself is the hub (the hub URL normalised)", zwtHub());
	siteUse($strUrlB);
	check((zwtHub() === $strUrlA) && !zwtIsHub() && zwtIsSpoke(), "B with hub = A is a spoke");
	siteUse($strUrlA);
	$arrDino = userMake('dino');
	$strDinoToken = zwtMint($arrDino);
	$arrDino = getUserFile($arrDino['userkey'] . '.json');
	$arrDino['devicekeys'][] = array('key' => 'dev-from-login', 'datetime' => '', 'alias' => '', 'agent' => '', 'ipaddress' => '', 'isactive' => true, 'zwt' => $g_strZwtLastGuid);
	$arrDino['devicekeys'][] = array('key' => 'dev-other', 'datetime' => '', 'alias' => '', 'agent' => '', 'ipaddress' => '', 'isactive' => true);
	saveUserFile($arrDino['userkey'] . '.json', $arrDino);
	check(zwtRevoke($strDinoToken) === true, "the login revoked");
	$arrDino = getUserFile($arrDino['userkey'] . '.json');
	check((count($arrDino['devicekeys']) === 1) && ($arrDino['devicekeys'][0]['key'] === 'dev-other'), "the device key made by that login is gone, another device's stays", json_encode($arrDino['devicekeys']));

	// ---- the wire
	siteUse($strUrlA);
	check(zwtPeerHandle("rubbish") === "", "rubbish on the wire is dropped without a reply");
	check(zwtPeerHandle(base64_encode("rubbish")) === "", "base64 rubbish is dropped too");
	$strSealed = zwtSeal(array('kind' => 'validate', 'guid' => 'none'));
	$arrReply = zwtUnseal(zwtPeerHandle($strSealed));
	check(($arrReply !== null) && ($arrReply['kind'] === 'reply') && ($arrReply['ok'] === false), "a sealed question gets a sealed answer", json_encode($arrReply));
	$arrWrongScheme = $arrScheme;	// the token scheme used as an intersite one: another key
	$strOther = base64_encode(zschemeEncode(json_encode(array('kind' => 'revoke', 'guid' => bin2hex($strSig))), $arrWrongScheme, $fnRoms));
	check(zwtPeerHandle($strOther) === "", "a message under another scheme is dropped");
	check(zwtSiteKey('HTTPS://A.Example/index.php?x=1') === 'https://a.example/', "site keys are normalised");

	rmTree($strWorkDir);
	echo "\n" . $g_intPassed . " passed, " . $g_intFailed . " failed\n";
	exit(($g_intFailed > 0) ? 1 : 0);
}

?>
