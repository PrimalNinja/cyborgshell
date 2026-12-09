<?php

// command line only: requested over the web this script does nothing
$g_blnCommandLine = (PHP_SAPI === "cli");

// single login across two real sites (two php -S servers over two copies of the site): zwt.json and the ROMs are
// written into both, a user registers on A (the account fans to B over HTTP), logs in on A and gets a token, the
// token logs the user in on B (zwtlogin, as the landing page does), B greets the same user, a logout on B ends the
// login on A too. sites lists both sites numbered and sites <n> answers the redirect that carries the login. Run by tests/run-tests.sh, which starts the servers.
// usage: php test-zwt-sites.php <base url A> <site dir A> <base url B> <site dir B>
// PHP 5.4 compatible

$g_intPassed = 0;
$g_intFailed = 0;
$g_strCookie = "";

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

// a command posted the way the page does it; the reply flattened: message, content, error and every metadata entry
function command($strBaseURL_a, $strCommand_a, $arrParameters_a, $arrMetadata_a)
{
	global $g_strCookie;
	$arrResult = array("error" => "no reply", "message" => "", "content" => "");
	$arrParams = array();
	foreach ($arrParameters_a as $strName => $strValue)
	{
		$arrParams[] = array("name" => $strName, "value" => $strValue);
	}
	$arrMeta = array();
	foreach ($arrMetadata_a as $strName => $strValue)
	{
		$arrMeta[] = array("name" => $strName, "value" => $strValue);
	}
	$strHeaders = "Content-Type: application/json; charset=utf-8\r\n";
	if (strlen($g_strCookie) > 0)
	{
		$strHeaders .= "Cookie: " . $g_strCookie . "\r\n";
	}
	$strBody = @file_get_contents($strBaseURL_a . 'index.php', false, stream_context_create(array("http" => array("method" => "POST", "header" => $strHeaders, "content" => json_encode(array("metadata" => $arrMeta, "command" => $strCommand_a, "parameters" => $arrParams)), "ignore_errors" => true, "timeout" => 30))));
	if (isset($http_response_header))
	{
		foreach ($http_response_header as $strHeader)
		{
			if (preg_match('/^Set-Cookie:\s*(PHPSESSID=[^;]+)/i', $strHeader, $arrMatch))
			{
				$g_strCookie = $arrMatch[1];
			}
		}
	}
	$arrJSON = json_decode((string)$strBody, true);
	if (is_array($arrJSON))
	{
		$arrResult = array("error" => "", "result" => isset($arrJSON["result"]) ? $arrJSON["result"] : -1, "message" => isset($arrJSON["message"]) ? $arrJSON["message"] : "", "content" => (isset($arrJSON["results"][0])) ? $arrJSON["results"][0] : "");
		if (isset($arrJSON["metadata"]) && is_array($arrJSON["metadata"]))
		{
			foreach ($arrJSON["metadata"] as $arrItem)
			{
				$arrResult[$arrItem["name"]] = $arrItem["value"];
			}
		}
	}
	return $arrResult;
}

function siteConfigure($strDir_a, $strSelf_a, $arrSites_a, $strHub_a, $strRomA_a, $strRomB_a, $strRomC_a, $strRomD_a)
{
	@mkdir($strDir_a . 'system/zwt/roms', 0777, true);
	file_put_contents($strDir_a . 'system/zwt/roms/a.jpg', $strRomA_a);
	file_put_contents($strDir_a . 'system/zwt/roms/b.bin', $strRomB_a);
	file_put_contents($strDir_a . 'system/zwt/roms/c.jpg', $strRomC_a);
	file_put_contents($strDir_a . 'system/zwt/roms/d.bin', $strRomD_a);
	$arrConfig = array(
		'self' => $strSelf_a,
		'sites' => $arrSites_a,
		'hub' => $strHub_a,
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
	file_put_contents($strDir_a . 'system/zwt/zwt.json', json_encode($arrConfig));
}

function userFileByName($strDir_a, $strUsername_a)
{
	$arrResult = null;
	$arrFiles = @scandir($strDir_a . 'users');
	if (is_array($arrFiles))
	{
		foreach ($arrFiles as $strFile)
		{
			if (preg_match('/\.json$/', $strFile))
			{
				$arrJSON = json_decode(file_get_contents($strDir_a . 'users/' . $strFile), true);
				if (is_array($arrJSON) && isset($arrJSON['username']) && ($arrJSON['username'] === $strUsername_a))
				{
					$arrResult = $arrJSON;
				}
			}
		}
	}
	return $arrResult;
}

if ($g_blnCommandLine && (count($argv) >= 5))
{
	$strURLA = rtrim($argv[1], '/') . '/';
	$strDirA = rtrim($argv[2], '/') . '/';
	$strURLB = rtrim($argv[3], '/') . '/';
	$strDirB = rtrim($argv[4], '/') . '/';
	echo "ZWT: single login across two sites over HTTP (" . $strURLA . " and " . $strURLB . ")\n";

	mt_srand(20261125);
	$strA = ''; for ($intI = 0; $intI < 90000; $intI++) { $strA .= chr(mt_rand(0, 255)); }
	$strB = ''; for ($intI = 0; $intI < 300; $intI++) { $strB .= chr(mt_rand(0, 255)); }
	$strC = ''; for ($intI = 0; $intI < 70000; $intI++) { $strC .= chr(mt_rand(0, 255)); }
	$strD = ''; for ($intI = 0; $intI < 256; $intI++) { $strD .= chr(mt_rand(0, 255)); }
	// A is the hub, B a spoke
	siteConfigure($strDirA, $strURLA, array($strURLA, $strURLB), $strURLA, $strA, $strB, $strC, $strD);
	siteConfigure($strDirB, $strURLB, array($strURLA, $strURLB), $strURLA, $strA, $strB, $strC, $strD);

	$strUser = "zwt" . substr(md5(uniqid('', true)), 0, 8);
	$arrReply = command($strURLB, "register", array("p1" => $strUser, "p2" => "Password123", "p3" => "Zed"), array());
	check(($arrReply["error"] !== "") && (strpos($arrReply["error"], $strURLA) !== false), "register on the spoke B is refused and names the hub", json_encode($arrReply));
	$arrReply = command($strURLB, "login", array("p1" => $strUser, "p2" => "Password123"), array());
	check(($arrReply["error"] !== "") && (strpos($arrReply["error"], $strURLA) !== false), "login on the spoke B is refused and names the hub", json_encode($arrReply));
	$arrReply = command($strURLA, "register", array("p1" => $strUser, "p2" => "Password123", "p3" => "Zed"), array());
	check($arrReply["error"] === "", "register on the hub A", json_encode($arrReply));
	$arrUserB = userFileByName($strDirB, $strUser);
	$arrUserA = userFileByName($strDirA, $strUser);
	check(($arrUserB !== null) && ($arrUserA !== null) && ($arrUserB['userkey'] === $arrUserA['userkey']), "the account fanned to B over HTTP, same user key", json_encode($arrUserB));

	$g_strCookie = "";
	$arrReply = command($strURLA, "login", array("p1" => $strUser, "p2" => "Password123"), array());
	$arrLoginA = $arrReply;
	$strToken = isset($arrReply["zwt"]) ? $arrReply["zwt"] : "";
	check(($arrReply["error"] === "") && (strlen($strToken) > 100) && isset($arrReply["devicekey"]), "login on A gives a device key and a token", json_encode($arrReply));
	check(count(glob($strDirB . 'system/zwt/sessions/*.json')) === 1, "the login fanned to B: one session there");

	$g_strCookie = "";
	$arrReply = command($strURLB, "zwtlogin", array("p1" => $strToken), array());
	check(($arrReply["error"] === "") && ($arrReply["username"] === $strUser) && isset($arrReply["devicekey"]), "the token logs in on B (the landing page's zwtlogin): B's own device key", json_encode($arrReply));
	$strDeviceB = $arrReply["devicekey"];
	$arrReply = command($strURLB, "validatecookie", array("p1" => $strDeviceB), array("devicekey" => $strDeviceB));
	check(($arrReply["error"] === "") && (strpos($arrReply["message"], "'" . $strUser . "'") !== false), "B greets the same user", json_encode($arrReply));

	$arrReply = command($strURLB, "sites", array(), array("devicekey" => $strDeviceB, "zwt" => $strToken));
	check(($arrReply["error"] === "") && (strpos($arrReply["message"], "1  " . $strURLA) !== false) && (strpos($arrReply["message"], "2  " . $strURLB) !== false), "sites lists both sites, numbered", json_encode($arrReply));
	$arrReply = command($strURLB, "sites", array("p1" => "1"), array("devicekey" => $strDeviceB, "zwt" => $strToken));
	check(($arrReply["result"] === 3) && ($arrReply["url"] === $strURLA . "#zwt=" . rawurlencode($strToken)), "sites 1 answers a redirect to A with the login in the fragment - built by the server", json_encode($arrReply));
	$arrReply = command($strURLB, "sites", array("p1" => "1"), array("devicekey" => $strDeviceB));
	check($arrReply["error"] !== "", "sites 1 without a token held is refused", json_encode($arrReply));
	$arrReply = command($strURLB, "sites", array("p1" => "9"), array("devicekey" => $strDeviceB, "zwt" => $strToken));
	check($arrReply["error"] !== "", "sites 9 (no such site) is refused", json_encode($arrReply));

	$arrReply = command($strURLB, "zwtlogin", array("p1" => "AAAA" . substr($strToken, 4)), array());
	check($arrReply["error"] !== "", "a tampered token does not log in", json_encode($arrReply));

	$strDeviceA = "";
	$g_strCookie = "";
	$arrReply = command($strURLA, "validatecookie", array("p1" => $arrLoginA["devicekey"]), array("devicekey" => $arrLoginA["devicekey"]));
	check($arrReply["error"] === "", "A's own device key from the login still validates before the logout", json_encode($arrReply));
	$g_strCookie = "";
	$arrReply = command($strURLB, "logout", array(), array("devicekey" => $strDeviceB, "zwt" => $strToken));
	check(count(glob($strDirA . 'system/zwt/sessions/*.json')) === 0 && count(glob($strDirB . 'system/zwt/sessions/*.json')) === 0, "logout on B ends the session on A and B");
	$g_strCookie = "";
	$arrReply = command($strURLA, "zwtlogin", array("p1" => $strToken), array());
	check($arrReply["error"] !== "", "the token no longer logs in on A", json_encode($arrReply));
	$g_strCookie = "";
	$arrReply = command($strURLA, "validatecookie", array("p1" => $arrLoginA["devicekey"]), array("devicekey" => $arrLoginA["devicekey"]));
	check($arrReply["error"] !== "", "A's device key made by that login is gone too: logged out everywhere", json_encode($arrReply));
	$g_strCookie = "";
	$arrReply = command($strURLB, "validatecookie", array("p1" => $strDeviceB), array("devicekey" => $strDeviceB));
	check($arrReply["error"] !== "", "and so is B's", json_encode($arrReply));

	echo "\n" . $g_intPassed . " passed, " . $g_intFailed . " failed\n";
	exit(($g_intFailed > 0) ? 1 : 0);
}
else if ($g_blnCommandLine)
{
	echo "usage: php test-zwt-sites.php <base url A> <site dir A> <base url B> <site dir B>\n";
}

?>
