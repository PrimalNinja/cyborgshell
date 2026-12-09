<?php

// command line only: requested over the web this script does nothing
$g_blnCommandLine = (PHP_SAPI === "cli");

// JSON request tests for index.php: { "metadata": [], "command": "", "parameters": [{ "name": "", "value": "" }] }
// usage: php test-json-interface.php <base url> <site dir>
// PHP 5.4 compatible

$g_strBaseURL = "";
$g_strSiteDir = "";
$g_strCookie = "";
$g_intPassed = 0;
$g_intFailed = 0;

if ($g_blnCommandLine && (count($argv) >= 3))
{
	$g_strBaseURL = $argv[1];
	$g_strSiteDir = rtrim($argv[2], '/') . '/';
}
else if ($g_blnCommandLine)
{
	echo "usage: php test-json-interface.php <base url> <site dir>\n";
}

function check($blnCondition_a, $strName_a, $strDetail_a)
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

function send($strMethod_a, $strURL_a, $strBody_a)
{
	global $g_strCookie;
	
	$strHeaders = "Content-Type: application/json; charset=utf-8\r\n";
	if (strlen($g_strCookie) > 0)
	{
		$strHeaders .= "Cookie: " . $g_strCookie . "\r\n";
	}
	
	$strBody = @file_get_contents($strURL_a, false, stream_context_create(array("http" => array("method" => $strMethod_a, "header" => $strHeaders, "content" => $strBody_a, "ignore_errors" => true, "timeout" => 30))));
	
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
	
	return array("body" => (string)$strBody, "json" => json_decode((string)$strBody, true));
}

// parameters as a list of array(name, value) pairs, sent in the order given
// demo given to an account the way the demo account's grant does it: demo in that account's spaces (key demo, alias Demo)
function giveDemo($strUsername_a)
{
	global $g_strSiteDir;

	foreach (glob($g_strSiteDir . "users/*.json") as $strFile)
	{
		$arrJSON = json_decode(@file_get_contents($strFile), true);
		if (is_array($arrJSON) && isset($arrJSON["username"]) && ($arrJSON["username"] === $strUsername_a))
		{
			$arrJSON["spaces"][] = array("key" => "demo", "alias" => "Demo", "datetime" => date("Y-m-d H:i:s"), "isactive" => true);
			@file_put_contents($strFile, json_encode($arrJSON, JSON_PRETTY_PRINT));
		}
	}
}

// the desktop project given to an account the way its owner's share does it (key desktop, alias Desktop)
function giveDesktop($strUsername_a)
{
	global $g_strSiteDir;

	foreach (glob($g_strSiteDir . "users/*.json") as $strFile)
	{
		$arrJSON = json_decode(@file_get_contents($strFile), true);
		if (is_array($arrJSON) && isset($arrJSON["username"]) && ($arrJSON["username"] === $strUsername_a))
		{
			$arrJSON["spaces"][] = array("key" => "desktop", "alias" => "Desktop", "datetime" => date("Y-m-d H:i:s"), "isactive" => true);
			@file_put_contents($strFile, json_encode($arrJSON, JSON_PRETTY_PRINT));
		}
	}
}

// the Application Builder given to an account the way its project's share does it (key builder, alias Builder)
function giveBuilder($strUsername_a)
{
	global $g_strSiteDir;

	foreach (glob($g_strSiteDir . "users/*.json") as $strFile)
	{
		$arrJSON = json_decode(@file_get_contents($strFile), true);
		if (is_array($arrJSON) && isset($arrJSON["username"]) && ($arrJSON["username"] === $strUsername_a))
		{
			$arrJSON["spaces"][] = array("key" => "builder", "alias" => "Builder", "datetime" => date("Y-m-d H:i:s"), "isactive" => true);
			@file_put_contents($strFile, json_encode($arrJSON, JSON_PRETTY_PRINT));
		}
	}
}

function command($strCommand_a, $arrPairs_a)
{
	global $g_strBaseURL;
	
	$arrParameters = array();
	foreach ($arrPairs_a as $arrPair)
	{
		$arrParameters[] = array("name" => $arrPair[0], "value" => $arrPair[1]);
	}
	
	return send("POST", $g_strBaseURL, json_encode(array("metadata" => array(), "command" => $strCommand_a, "parameters" => $arrParameters)));
}

// the response as the client hands it to its callbacks: message, content = results[0], each metadata entry
function flat($arrRaw_a)
{
	$arrResult = null;
	$arrJSON = $arrRaw_a["json"];
	
	if (is_array($arrJSON) && isset($arrJSON["result"]) && array_key_exists("message", $arrJSON) && isset($arrJSON["results"]) && isset($arrJSON["metadata"]))
	{
		$arrResult = array("result" => $arrJSON["result"], "message" => $arrJSON["message"], "content" => "");
		if (count($arrJSON["results"]) > 0)
		{
			$arrResult["content"] = $arrJSON["results"][0];
		}
		foreach ($arrJSON["metadata"] as $arrItem)
		{
			$arrResult[$arrItem["name"]] = $arrItem["value"];
		}
	}
	
	return $arrResult;
}

// a command with request metadata, e.g. the device key the client sends
function commandWithMetadata($strCommand_a, $arrMetadata_a)
{
	global $g_strBaseURL;
	
	$arrMetadata = array();
	foreach ($arrMetadata_a as $strName => $strValue)
	{
		$arrMetadata[] = array("name" => $strName, "value" => $strValue);
	}
	
	return send("POST", $g_strBaseURL, json_encode(array("metadata" => $arrMetadata, "command" => $strCommand_a, "parameters" => array())));
}

function describe($arrRaw_a)
{
	return substr($arrRaw_a["body"], 0, 300);
}

function runTests()
{
	global $g_strBaseURL;
	global $g_strSiteDir;
	
	echo "JSON parameters (" . $g_strBaseURL . ")\n";
	
	// the accounts as shipped carry no device keys (4 Dec): a device key is a login - one left in a shipped account file
	// lets any browser holding it straight in as that account, on every site the files are put on
	$arrWithKeys = array();
	foreach (glob($g_strSiteDir . "users/*.json") as $strShipped)
	{
		$arrShipped = json_decode(file_get_contents($strShipped), true);
		if (!is_array($arrShipped) || !isset($arrShipped["devicekeys"]) || (count($arrShipped["devicekeys"]) > 0)) { $arrWithKeys[] = basename($strShipped); }
	}
	check(count($arrWithKeys) === 0, "the shipped account files carry no device keys", implode(", ", $arrWithKeys));

	$arrRaw = send("GET", $g_strBaseURL, "");
	check((strpos($arrRaw["body"], "<!DOCTYPE html>") !== false), "GET serves the page", describe($arrRaw));
	
	$arrRaw = send("POST", $g_strBaseURL, json_encode(array("metadata" => array(array("name" => "dataid", "value" => "t1")), "command" => "languages", "parameters" => array())));
	$arrKeys = is_array($arrRaw["json"]) ? implode(",", array_keys($arrRaw["json"])) : "";
	check($arrKeys === "result,message,results,metadata", "response structure: result, message, results, metadata", describe($arrRaw));
	$arrFlat = flat($arrRaw);
	check(is_array($arrFlat) && ($arrFlat["result"] === 0) && (strpos($arrFlat["message"], "english") !== false) && ($arrFlat["error"] === "") && ($arrFlat["actions"] === array()) && ($arrFlat["rtllanguage"] === false) && ($arrFlat["dataid"] === "t1"), "nothing lost: error, actions, rtllanguage in metadata, dataid echoed", describe($arrRaw));
	
	$arrRaw = command("language", array(array("p1", "arabic")));
	$arrFlat = flat($arrRaw);
	check(is_array($arrFlat) && ($arrFlat["rtllanguage"] === true) && in_array("rtl", $arrFlat["actions"]), "RTL: rtllanguage true and the rtl action for arabic", describe($arrRaw));
	command("language", array(array("p1", "english")));
	
	$arrRaw = command("nosuchcommand", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1) && (flat($arrRaw)["error"] === "nosuchcommand is not defined."), "unknown command: result 1, error in metadata", describe($arrRaw));
	
	$strText = "h\xC3\xA9llo \xE4\xB8\x96\xE7\x95\x8C\r\n<tag> & \"quotes\"";
	$arrRaw = command("save", array(array("f1", "jsontest-a.txt"), array("content", $strText)));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === ""), "save", describe($arrRaw));
	$arrRaw = command("load", array(array("f1", "jsontest-a.txt")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === $strText), "load returns the exact content", describe($arrRaw));
	
	command("save", array(array("content", "reversed"), array("p3", "unused"), array("f1", "jsontest-b.txt")));
	$arrRaw = command("load", array(array("f1", "jsontest-b.txt")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === "reversed"), "parameters in any order", describe($arrRaw));
	
	command("save", array(array("f1", "jsontest-c.txt"), array("content", "first"), array("content", "second")));
	$arrRaw = command("load", array(array("f1", "jsontest-c.txt")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === "second"), "a repeated parameter: the last one counts", describe($arrRaw));
	
	command("save", array(array("f1", "../jsontest-escape.txt"), array("content", "x")));
	check(file_exists($g_strSiteDir . "public/jsontest-escape.txt") && !file_exists($g_strSiteDir . "jsontest-escape.txt"), "filenames are still sanitised", "");
	
	// u: is the logged-in user's own data folder (home-data/<user>): not there at all without a login
	$arrRaw = command("save", array(array("f1", "u:jsontest-nologin.json"), array("content", "x")));
	$arrLoad = command("load", array(array("f1", "u:jsontest-nologin.json")));
	check((flat($arrRaw)["error"] !== "") && (flat($arrLoad)["error"] !== "") && (count(glob($g_strSiteDir . "home-data/*/jsontest-nologin.json")) === 0) && !file_exists($g_strSiteDir . "public/jsontest-nologin.json"), "u: without a login: nothing is saved or read, anywhere", describe($arrRaw));

	$strUser = "jsontest" . substr(md5(uniqid('', true)), 0, 8);
	$arrRaw = command("register", array(array("p2", "Password123"), array("p1", $strUser), array("p3", "tester")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === ""), "register", describe($arrRaw));
	$arrRaw = command("login", array(array("p1", $strUser), array("p2", "Password123")));
	$strDeviceKey = (is_array(flat($arrRaw)) && isset(flat($arrRaw)["devicekey"])) ? flat($arrRaw)["devicekey"] : "";
	check((strlen($strDeviceKey) > 0) && (flat($arrRaw)["username"] === $strUser), "login returns username and devicekey, as before", describe($arrRaw));
	$arrRaw = command("validatecookie", array(array("p1", $strDeviceKey)));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === ""), "validatecookie", describe($arrRaw));
	$arrRaw = command("username", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["message"] === $strUser), "the session carries across requests", describe($arrRaw));

	// u: logged in - saved under home-data/<user>, never in the user's home space
	$arrRaw = command("save", array(array("f1", "u:jsontest-data.json"), array("content", "{\"kept\":1}")));
	$arrData = glob($g_strSiteDir . "home-data/*/jsontest-data.json");
	check((flat($arrRaw)["error"] === "") && (count($arrData) === 1) && (count(glob($g_strSiteDir . "home/*/jsontest-data.json")) === 0), "u: a file saved with it goes to home-data/<user>, not to home", describe($arrRaw));
	$strDataDir = (count($arrData) === 1) ? dirname($arrData[0]) : "";
	check(($strDataDir !== "") && is_dir($g_strSiteDir . "home/" . basename($strDataDir)), "the data folder has the same name as the user's home folder", $strDataDir);
	$arrRaw = command("load", array(array("f1", "u:jsontest-data.json")));
	check(flat($arrRaw)["content"] === "{\"kept\":1}", "u: it loads back", describe($arrRaw));
	command("save", array(array("f1", "jsontest-home.txt"), array("content", "mine")));
	check((count(glob($g_strSiteDir . "home/*/jsontest-home.txt")) === 1) && (count(glob($g_strSiteDir . "home-data/*/jsontest-home.txt")) === 0), "a plain name after it still goes to the home space: u: lasts one command", "");
	$arrRaw = command("dir", array());
	$arrDirU = command("dir", array(array("p1", "u:")));
	check((strpos(json_encode($arrRaw["json"]), "jsontest-data.json") === false) && (strpos(json_encode($arrRaw["json"]), "jsontest-home.txt") !== false) && (strpos(json_encode($arrDirU["json"]), "jsontest-data.json") !== false) && (strpos(json_encode($arrDirU["json"]), "jsontest-home.txt") === false), "dir shows the home space without the data; dir u: shows the data", describe($arrDirU));
	command("save", array(array("f1", "u:../../users/jsontest-escape.json"), array("content", "x")));
	check(!file_exists($g_strSiteDir . "users/jsontest-escape.json") && !file_exists($g_strSiteDir . "jsontest-escape.json"), "u: names are sanitised like any other", "");
	$arrListU = command("filelist", array(array("p1", "u:jsontest-data.json")));
	$arrListNone = command("filelist", array(array("p1", "u:jsontest-nothere.json")));
	check((flat($arrListU)["error"] === "") && (strpos(json_encode($arrListU["json"]), "jsontest-data.json") !== false) && (flat($arrListNone)["error"] === "") && (strpos(json_encode($arrListNone["json"]), "jsontest") === false), "u: filelist lists the data folder (a file there is listed, one that is not is not, neither an error)", describe($arrListU) . " / " . describe($arrListNone));
	$arrRaw = command("del", array(array("f1", "u:jsontest-data.json")));
	check((flat($arrRaw)["error"] === "") && (count(glob($g_strSiteDir . "home-data/*/jsontest-data.json")) === 0) && (count(glob($g_strSiteDir . "home/*/jsontest-home.txt")) === 1), "u: delete removes the data file and nothing in home", describe($arrRaw));
	// projects: a space of its own, shared to its owner at once
	$arrRaw = command("project", array(array("p1", "gameA")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === "") && (strpos(flat($arrRaw)["message"], "gameA") !== false), "project: creates a project", describe($arrRaw));
	$arrRaw = command("spaces", array());
	check(is_array(flat($arrRaw)) && (strpos(json_encode(flat($arrRaw)), "gameA") !== false), "project: it's in your spaces under its name", describe($arrRaw));
	$arrRaw = command("space", array(array("f1", "gameA")));
	$arrSpace = command("space", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === "") && (flat($arrSpace)["message"] === "gameA"), "project: 'space gameA' goes into it", describe($arrRaw) . " / " . describe($arrSpace));
	command("save", array(array("f1", "program-a.js"), array("content", "api.print('A');")));
	$arrRaw = command("load", array(array("f1", "program-a.js")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === "api.print('A');"), "project: files saved in it load back from it", describe($arrRaw));
	$arrRaw = command("project", array(array("p1", "gameB")));
	command("space", array(array("f1", "gameB")));
	$arrRaw = command("load", array(array("f1", "program-a.js")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] !== "api.print('A');"), "project: each project is its own folder (program A isn't in gameB)", describe($arrRaw));
	$arrRaw = command("project", array(array("p1", "gameA")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1), "project: a second space with the same name is refused", describe($arrRaw));
	$arrRaw = command("projects", array());
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "gameA") !== false) && (strpos(flat($arrRaw)["message"], "gameB") !== false), "projects: lists the projects you made", describe($arrRaw));

	// the user files: the owner's projects section and share key; the project marked as theirs, shared on that key
	$arrOwner = null;
	$arrProject = null;
	foreach (glob($g_strSiteDir . "users/*.json") as $strFile)
	{
		$arrFileJSON = json_decode(file_get_contents($strFile), true);
		if (is_array($arrFileJSON) && ($arrFileJSON["username"] === $strUser))
		{
			$arrOwner = $arrFileJSON;
		}
	}
	if ($arrOwner && isset($arrOwner["projects"][0]))
	{
		$arrProject = json_decode(@file_get_contents($g_strSiteDir . "users/" . $arrOwner["projects"][0]["key"] . ".json"), true);
	}
	check($arrOwner && (count($arrOwner["projects"]) === 2) && ($arrOwner["projects"][0]["alias"] === "gameA") && $arrProject && ($arrProject["isproject"] === true) && ($arrProject["owner"] === $arrOwner["userkey"]) && ($arrProject["alias"] === "gameA"),
		"project: the owner's user file lists their projects; the project is a user marked as theirs", json_encode($arrOwner ? $arrOwner["projects"] : null));
	check($arrProject && ($arrProject["shares"][0]["key"] === $arrOwner["sharekeys"][count($arrOwner["sharekeys"]) - 2]["key"]) && ($arrOwner["spaces"][2]["key"] === $arrProject["userkey"]) && is_dir($g_strSiteDir . "home/" . $arrProject["userkey"]),
		"project: shared exactly as newkey + grant would (the owner's share key, the project's share on it, its space in theirs, its home directory)", "");
	check($arrProject && preg_match('/^[0-9a-f]+-[0-9]+$/i', $arrProject["username"]) && ($arrProject["username"] !== $strUser) && ($arrProject["username"] !== $arrProject["alias"]), "project: its username is a GUID (as getGUID makes them), nobody's name", $arrProject ? $arrProject["username"] : "");
	$GLOBALS['g_strSavedCookie'] = $GLOBALS['g_strCookie'];
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = command("login", array(array("p1", $arrProject["username"]), array("p2", "a guess")));
	$arrRaw2 = command("login", array(array("p1", "gameA"), array("p2", "Password123")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] !== 0) && (strlen(flat($arrRaw)["error"]) > 0) && !isset(flat($arrRaw)["devicekey"]) && is_array(flat($arrRaw2)) && (flat($arrRaw2)["result"] !== 0) && !isset(flat($arrRaw2)["devicekey"]),
		"project: nobody can log into a project (its username with a guess, or its name, is refused)", describe($arrRaw) . " / " . describe($arrRaw2));
	$GLOBALS['g_strCookie'] = $GLOBALS['g_strSavedCookie'];
	$arrRaw = command("users", array());
	check(is_array(flat($arrRaw)) && (strpos(json_encode(flat($arrRaw)), "gameA") === false), "project: projects aren't listed in users (they aren't people)", describe($arrRaw));
	// in other languages: French, and Arabic (right to left: the name reversed by rtlReverse, 'space' stored reversed)
	command("language", array(array("p1", "french")));
	$arrRaw = command("project", array(array("p1", "gameC")));
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "Projet 'gameC' créé") === 0), "project: the message in French", describe($arrRaw));
	command("language", array(array("p1", "arabic")));
	$arrRaw = command("project", array(array("p1", "gameD")));
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "تم إنشاء المشروع") === 0) && (strpos(flat($arrRaw)["message"], "'Demag ecaps'") !== false), "project: the message in Arabic, its Latin parts reversed for right to left", describe($arrRaw));
	$arrRaw = command("project", array(array("p1", "gameD")));
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["error"], "لديك بالفعل مساحة باسم 'Demag'") === 0), "project: the error in Arabic too", describe($arrRaw));
	command("language", array(array("p1", "english")));
	// sharing a project: Wilma makes a key and gives it to the owner, the owner grants the project to it
	$strOwnerCookie = $GLOBALS['g_strCookie'];
	$GLOBALS['g_strCookie'] = "";
	$strWilma = "wilma" . substr(md5(uniqid('', true)), 0, 8);
	command("register", array(array("p1", $strWilma), array("p2", "Password456"), array("p3", "Wilma")));
	$arrRaw = command("login", array(array("p1", $strWilma), array("p2", "Password456")));
	command("validatecookie", array(array("p1", flat($arrRaw)["devicekey"])));
	$arrRaw = command("newkey", array(array("p1", "fredsgame")));
	preg_match("/'([^']+)'/", flat($arrRaw)["message"], $arrMatch);
	$strKey = isset($arrMatch[1]) ? $arrMatch[1] : "";
	$strWilmaCookie = $GLOBALS['g_strCookie'];
	check(strlen($strKey) > 0, "project sharing: Wilma makes a share key for the owner", describe($arrRaw));

	$GLOBALS['g_strCookie'] = $strOwnerCookie;
	$arrRaw = command("grant", array(array("p1", $strKey), array("p2", "gameA")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === "") && (strpos(flat($arrRaw)["message"], "Wilma") !== false), "project sharing: the owner grants gameA to Wilma's key", describe($arrRaw));
	$arrRaw = command("projects", array());
	check(is_array(flat($arrRaw)) && (preg_match("/gameA[^\n]*\(Wilma\)/", flat($arrRaw)["message"]) === 1), "project sharing: projects shows who it's shared with", describe($arrRaw));
	$arrRaw = command("grant", array(array("p1", $strKey), array("p2", "noSuchProject")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1) && (strpos(flat($arrRaw)["error"], "noSuchProject") !== false), "project sharing: granting a project you don't have is refused", describe($arrRaw));

	$GLOBALS['g_strCookie'] = $strWilmaCookie;
	$arrRaw = command("spaces", array());
	check(is_array(flat($arrRaw)) && (strpos(json_encode(flat($arrRaw)), "gameA") !== false), "project sharing: gameA is in Wilma's spaces", describe($arrRaw));
	command("space", array(array("f1", "gameA")));
	$arrRaw = command("load", array(array("f1", "program-a.js")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === "api.print('A');"), "project sharing: Wilma goes into gameA and opens the owner's program", describe($arrRaw));
	command("space", array(array("f1", "home")));
	$arrRaw = command("revoke", array(array("p1", $strKey), array("p2", "gameA")));
	$arrRaw2 = command("grant", array(array("p1", $strKey), array("p2", "gameA")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1) && is_array(flat($arrRaw2)) && (flat($arrRaw2)["result"] === 1), "project sharing: Wilma can't revoke or share on gameA (it isn't hers)", describe($arrRaw) . " / " . describe($arrRaw2));

	$GLOBALS['g_strCookie'] = $strOwnerCookie;
	$arrRaw = command("revoke", array(array("p1", $strKey), array("p2", "gameA")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === ""), "project sharing: the owner revokes it", describe($arrRaw));
	$GLOBALS['g_strCookie'] = $strWilmaCookie;
	command("space", array(array("f1", "gameA")));
	$arrRaw = command("space", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["message"] !== "gameA"), "project sharing: after the revoke Wilma can't go into gameA", describe($arrRaw));
	$GLOBALS['g_strCookie'] = $strOwnerCookie;

	// filelist: the current space's files as structured data (for file choosers); dir's text reply unchanged
	command("save", array(array("f1", "listme.txt"), array("content", "12345")));
	command("save", array(array("f1", "alpha.js"), array("content", "var a;")));
	$arrRaw = command("filelist", array());
	$arrListed = (is_array(flat($arrRaw)) && isset(flat($arrRaw)["files"])) ? flat($arrRaw)["files"] : null;
	$arrMine = null;
	$arrNames = array();
	if (is_array($arrListed))
	{
		foreach ($arrListed as $arrFile)
		{
			$arrNames[] = $arrFile["filename"];
			if ($arrFile["filename"] === "listme.txt")
			{
				$arrMine = $arrFile;
			}
		}
	}
	$arrSorted = $arrNames;
	usort($arrSorted, "strcasecmp");
	check(is_array($arrMine) && ((string)$arrMine["filesize"] === "5") && ($arrMine["extension"] === "txt") && (preg_match("/^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}$/", $arrMine["modified"]) === 1) && ($arrNames === $arrSorted) && (strlen(flat($arrRaw)["space"]) > 0),
		"filelist: each file with its size, date and extension, in name order, and the space's name", describe($arrRaw));
	check(preg_match("#^home/[^/]+/$#", flat($arrRaw)["folder"]) === 1, "filelist: and the space's web folder (so a page can show its images)", flat($arrRaw)["folder"]);
	$arrRaw = command("filelist", array(array("p1", "*.js")));
	$arrNames = array();
	foreach (flat($arrRaw)["files"] as $arrFile)
	{
		$arrNames[] = $arrFile["extension"];
	}
	check((count($arrNames) > 0) && (count(array_unique($arrNames)) === 1) && ($arrNames[0] === "js"), "filelist: a pattern (*.js) narrows it", describe($arrRaw));
	$arrRaw = command("dir", array());
	check((strpos(flat($arrRaw)["content"], "listme.txt") !== false) && !isset(flat($arrRaw)["files"]), "dir: its text listing as before (the data is filelist's job)", describe($arrRaw));

	// the YouTube library's file: JSON with quotes and newlines, saved and loaded back exactly, really on disk
	$strLibrary = json_encode(array("videos" => array(array("id" => "v1", "videoid" => "dQw4w9WgXcQ", "category" => "Music", "description" => "A \"classic\" & more", "added" => "2026-11-06"))), JSON_PRETTY_PRINT);
	$arrSaveRaw = command("save", array(array("f1", "youtube-library.json"), array("content", $strLibrary)));
	$arrRaw = command("load", array(array("f1", "youtube-library.json")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["content"] === $strLibrary), "youtube library: saved and loaded back exactly (quotes, ampersands, newlines)", describe($arrSaveRaw) . " / " . describe($arrRaw));
	$arrOnDisk = glob($g_strSiteDir . "home/*/youtube-library.json");
	check(count($arrOnDisk) > 0, "youtube library: the file is really on disk in the user's folder", implode(", ", $arrOnDisk));

	// delete (what programs' and forms' deleteFile sends): the file goes
	command("save", array(array("f1", "csbundle-gone.json"), array("content", "{}")));
	$arrRaw = command("delete", array(array("f1", "csbundle-gone.json")));
	$arrLoad = command("load", array(array("f1", "csbundle-gone.json")));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["error"] === "") && (flat($arrLoad)["error"] !== ""), "delete: the file goes (programs' and forms' deleteFile)", describe($arrRaw) . " / " . describe($arrLoad));

	// help projects
	$arrRaw = command("help", array(array("f1", "projects")));
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "Projects") === 0) && (strpos(flat($arrRaw)["message"], "grant &#x2329;sharekey&#x232A; &#x2329;project&#x232A;") !== false), "help projects: the online help (its <> escaped as replies always are)", describe($arrRaw));
	command("language", array(array("p1", "french")));
	$arrRaw = command("help", array(array("f1", "projects")));
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "Projets") === 0), "help projects: in French too", describe($arrRaw));
	$arrRaw = command("help", array());
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "help projects") !== false), "help: the index lists help projects", describe($arrRaw));
	command("language", array(array("p1", "english")));
	command("space", array(array("f1", "home")));

	// two hours later, page still open: the session has expired, the device key in the metadata puts the login back
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = commandWithMetadata("dir", array("devicekey" => $strDeviceKey));
	$arrUser = command("username", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 0) && (flat($arrUser)["message"] === $strUser), "expired session: dir with the device key in the metadata runs logged in", describe($arrRaw) . " / " . describe($arrUser));
	
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = command("username", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1), "no session and no device key: not logged in", describe($arrRaw));
	
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = commandWithMetadata("username", array("devicekey" => "no-such-key"));
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 1), "an unknown device key is not restored", describe($arrRaw));
	
	$GLOBALS['g_strCookie'] = "";
	commandWithMetadata("username", array("devicekey" => $strDeviceKey));
	$arrRaw = command("logout", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 4) && in_array("invalidate", flat($arrRaw)["actions"]), "logout: result 4 and the invalidate action", describe($arrRaw));

	// a session's login is only as good as its device key (4 Dec): the device taken off the account under a live session
	// - the site's files replaced under a page left open, the device logged out from somewhere else - ends that login
	// on its next request, which tells the page to invalidate; the session does not carry on with the user's rights
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = command("login", array(array("p1", $strUser), array("p2", "Password123")));
	$strLiveKey = flat($arrRaw)["devicekey"];
	command("validatecookie", array(array("p1", $strLiveKey)));
	$arrBefore = flat(command("username", array()));
	$strAccountFile = "";
	foreach (glob($g_strSiteDir . "users/*.json") as $strCandidate)
	{
		$arrCandidate = json_decode(file_get_contents($strCandidate), true);
		if (is_array($arrCandidate) && ($arrCandidate["username"] === $strUser)) { $strAccountFile = $strCandidate; }
	}
	$arrAccount = json_decode(file_get_contents($strAccountFile), true);
	$arrAccountBefore = $arrAccount;
	foreach ($arrAccount["devicekeys"] as $intKey => $arrDevice)
	{
		if ($arrDevice["key"] === $strLiveKey) { $arrAccount["devicekeys"][$intKey]["isactive"] = false; }
	}
	file_put_contents($strAccountFile, json_encode($arrAccount));
	// the page, believing itself logged in, saves a file: it is not saved as a visitor's into the public space
	$arrRaw = command("save", array(array("f1", "after-device-gone.txt"), array("content", "x")));
	$arrAgain = flat(command("username", array()));
	check(($arrBefore["message"] === $strUser) && is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 4) && in_array("invalidate", flat($arrRaw)["actions"]) && ($arrAgain["result"] === 1) && (count(glob($g_strSiteDir . "home/*/after-device-gone.txt")) === 0) && (count(glob($g_strSiteDir . "public/after-device-gone.txt")) === 0),
		"a live session whose device was made inactive on the account: its next command is not run - it is logged out (result 4, invalidate) - and the session is a visitor's from then on", describe($arrRaw) . " / " . json_encode($arrAgain));
	$arrAccount["devicekeys"] = array();
	file_put_contents($strAccountFile, json_encode($arrAccountBefore));
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = command("login", array(array("p1", $strUser), array("p2", "Password123")));
	$strLiveKey = flat($arrRaw)["devicekey"];
	command("validatecookie", array(array("p1", $strLiveKey)));
	$arrAccount = json_decode(file_get_contents($strAccountFile), true);
	$arrAccount["devicekeys"] = array();
	file_put_contents($strAccountFile, json_encode($arrAccount));
	$arrRaw = command("dir", array());
	check(is_array(flat($arrRaw)) && (flat($arrRaw)["result"] === 4) && in_array("invalidate", flat($arrRaw)["actions"]), "a live session whose account file was put back without its device (the site's files replaced): logged out the same way", describe($arrRaw));
	file_put_contents($strAccountFile, json_encode($arrAccountBefore));
	$GLOBALS['g_strCookie'] = "";
	$arrRaw = command("login", array(array("p1", $strUser), array("p2", "Password123")));
	command("validatecookie", array(array("p1", flat($arrRaw)["devicekey"])));
	$arrUser = flat(command("username", array()));
	$arrUser2 = flat(command("username", array()));
	check(($arrUser["message"] === $strUser) && ($arrUser2["message"] === $strUser), "a session whose device is on the account carries on as before, request after request", json_encode($arrUser));
	command("logout", array());
	
	$arrRaw = send("POST", $g_strBaseURL, "not json");
	check((strpos($arrRaw["body"], "<!DOCTYPE html>") !== false), "a body that is not JSON has no command and falls through to the page, as before", describe($arrRaw));
	
	$arrRaw = send("GET", $g_strBaseURL . "?commandline=languages", "");
	check(is_array(flat($arrRaw)) && (strpos(flat($arrRaw)["message"], "english") !== false), "the GET debugging parameters are unchanged (ENABLEGET)", describe($arrRaw));
}

$intExitCode = 2;

if (strlen($g_strBaseURL) > 0)
{
	runTests();
	
	// ---- demo is read-only: nobody writes there however they arrive (here by its share, as people do), except the
	// maintainers in READONLY_MAINTAINERS (julian and sysadmin); public and people's own spaces stay as they were
	$strEnv = @file_get_contents($g_strSiteDir . "inc-env.php");
	check(preg_match('/define\("READONLY_MAINTAINERS", "julian,sysadmin"\)/', $strEnv) === 1, "read-only: the maintainers are julian and sysadmin (inc-env.php)", "");
	command("logout", array());
	$strReader = "reader" . substr(md5(uniqid("", true)), 0, 8);
	command("register", array(array("p1", $strReader), array("p2", "Password789"), array("p3", "Reader")));
	$arrRaw = command("login", array(array("p1", $strReader), array("p2", "Password789")));
	command("validatecookie", array(array("p1", flat($arrRaw)["devicekey"])));	// as the client does after a login
	giveDemo($strReader);	// demo, as people get it: the demo account grants it
	$arrRaw = command("space", array(array("f1", "demo")));
	check(stripos(flat($arrRaw)["message"], "demo") !== false, "read-only: joined demo by its share (cd demo)", describe($arrRaw));
	$strDemoDir = $g_strSiteDir . "home/demo/";
	$arrBefore = glob($strDemoDir . "*");
	sort($arrBefore);
	$arrSave = flat(command("save", array(array("f1", "intruder.txt"), array("content", "x"))));
	$arrDel = flat(command("delete", array(array("f1", "language.txt"))));
	$arrRen = flat(command("rename", array(array("f1", "language.txt"), array("f2", "moved.txt"))));
	$arrCopy = flat(command("copy", array(array("f1", "language.txt"), array("f2", "copied.txt"))));
	$arrBeauty = flat(command("beautify", array(array("f1", "primes.js"))));
	$arrAfter = glob($strDemoDir . "*");
	sort($arrAfter);
	check(is_array($arrSave) && (stripos($arrSave["error"], "read-only") !== false) && is_array($arrDel) && ($arrDel["error"] === $arrSave["error"]) && ($arrRen["error"] === $arrSave["error"]) && ($arrCopy["error"] === $arrSave["error"]) && ($arrBeauty["error"] === $arrSave["error"]),
		"read-only: in demo (joined by its share) save, delete, rename, copy and beautify are each refused - \"This space is read-only\"", $arrSave["error"] . " / " . $arrDel["error"]);
	check($arrBefore === $arrAfter && file_exists($strDemoDir . "language.txt") && !file_exists($strDemoDir . "intruder.txt"), "read-only: and nothing in demo changed", count($arrBefore) . " files before, " . count($arrAfter) . " after");
	command("space", array(array("f1", "public")));
	$arrPublic = flat(command("save", array(array("f1", "reader-note.txt"), array("content", "hi"))));
	command("space", array(array("f1", "home")));
	$arrHome = flat(command("save", array(array("f1", "reader-own.txt"), array("content", "mine"))));
	check(($arrPublic["error"] === "") && ($arrHome["error"] === "") && file_exists($g_strSiteDir . "public/reader-note.txt"), "read-only: the same person still writes to public and to their own space", $arrPublic["error"] . " / " . $arrHome["error"]);
	@unlink($g_strSiteDir . "public/reader-note.txt");

	// ---- c: - CyborgShell's own tools and transformers: anyone reads it; your space's copy wins
	$strCDir = $g_strSiteDir . "c/";
	$arrDirC = flat(command("dir", array(array("p1", "c:"))));
	check((strpos($arrDirC["message"], "C:") !== false) && (strpos($arrDirC["content"], "translate.xfrm") !== false) && (strpos($arrDirC["content"], "csconfig.js") !== false), "c: dir c: lists CyborgShell's tools and transformers (\"Directory of C:\")", substr(str_replace("\n", " ", $arrDirC["message"] . $arrDirC["content"]), 0, 160));
	$arrLoadC = flat(command("load", array(array("f1", "c:translate.xfrm"))));
	check(($arrLoadC["error"] === "") && ($arrLoadC["content"] === file_get_contents($strCDir . "translate.xfrm")), "c: load c:translate.xfrm reads it", $arrLoadC["error"]);
	$arrFall = flat(command("load", array(array("f1", "translate.xfrm"))));
	check(($arrFall["error"] === "") && ($arrFall["content"] === file_get_contents($strCDir . "translate.xfrm")) && isset($arrFall["volume"]) && ($arrFall["volume"] === "c"), "c: not in your space - load translate.xfrm comes from c: (and says so)", $arrFall["error"] . " / " . (isset($arrFall["volume"]) ? $arrFall["volume"] : "no volume"));
	$arrRun = flat(command("load", array(array("f1", "csconfig.js"))));
	check(($arrRun["error"] === "") && (strlen($arrRun["content"]) > 1000) && ($arrRun["volume"] === "c"), "c: csconfig comes from c: in any space (so run csconfig works anywhere)", $arrRun["error"]);
	$arrAI = flat(command("load", array(array("f1", "chatgpt.js"))));
	check(($arrAI["error"] === "") && (strpos($arrAI["content"], "getAPIKey") !== false) && ($arrAI["volume"] === "c"), "c: chatgpt.js (the ! command's program) comes from c: in any space", $arrAI["error"]);
	// the orchestrations: every transformer the demo projects use loads from a space that has none of them (a
	// project, a link and a drop all fetch their transformer by name - the space first, then c:)
	$arrUsed = array();
	foreach (glob($g_strSiteDir . "home/demo/*.prj") as $strProject)
	{
		$arrProject = json_decode(@file_get_contents($strProject), true);
		if (is_array($arrProject) && isset($arrProject["files"]))
		{
			foreach ($arrProject["files"] as $arrFile)
			{
				foreach (array("fn", "pl") as $strKey)
				{
					if (isset($arrFile[$strKey]) && (substr($arrFile[$strKey], -5) == ".xfrm"))
					{
						$arrUsed[$arrFile[$strKey]] = true;
					}
				}
			}
		}
	}
	$arrMissing = array();
	foreach (array_keys($arrUsed) as $strTransformer)
	{
		$arrT = flat(command("load", array(array("f1", $strTransformer))));
		if (($arrT["error"] !== "") || !isset($arrT["volume"]) || ($arrT["volume"] !== "c"))
		{
			$arrMissing[] = $strTransformer;
		}
	}
	check((count($arrUsed) >= 3) && (count($arrMissing) === 0), "c: every transformer the demo projects use (" . implode(", ", array_keys($arrUsed)) . ") comes from c: in a space without them", implode(", ", $arrMissing));
	$arrRPG = flat(command("load", array(array("f1", "rpggpt.js"))));
	check(($arrRPG["error"] === "") && (strlen($arrRPG["content"]) > 1000) && ($arrRPG["volume"] === "c"), "c: rpggpt.js comes from c: in any space", $arrRPG["error"]);
	// orchestrations: every transformer demo's projects use loads in a space that has none of them - from c:
	$arrProjectXfrms = array();
	foreach (glob($g_strSiteDir . "home/demo/*.prj") as $strProject)
	{
		$arrProject = json_decode(@file_get_contents($strProject), true);
		if (is_array($arrProject) && isset($arrProject["files"]))
		{
			foreach ($arrProject["files"] as $arrPFile)
			{
				foreach (array("fn", "pl") as $strKey)
				{
					if (isset($arrPFile[$strKey]) && (substr($arrPFile[$strKey], -5) === ".xfrm"))
					{
						$arrProjectXfrms[$arrPFile[$strKey]] = true;
					}
				}
			}
		}
	}
	$arrMissing = array();
	foreach (array_keys($arrProjectXfrms) as $strXfrm)
	{
		$arrX = flat(command("load", array(array("f1", $strXfrm))));
		if (($arrX["error"] !== "") || !isset($arrX["volume"]) || ($arrX["volume"] !== "c"))
		{
			$arrMissing[] = $strXfrm;
		}
	}
	check((count($arrProjectXfrms) > 0) && (count($arrMissing) === 0), "c: orchestrations - every transformer demo's projects use (" . count($arrProjectXfrms) . ") loads from c: in a space without them", implode(", ", $arrMissing));
	$arrOCR = flat(command("load", array(array("f1", "ocr.xfrm"))));
	check(($arrOCR["error"] === "") && ($arrOCR["volume"] === "c"), "c: drag and drop - ocr.xfrm (a drop event's transformer) loads from c:", $arrOCR["error"]);
	$arrCopy = flat(command("copy", array(array("f1", "c:translate.xfrm"), array("f2", "translate.xfrm"))));
	command("save", array(array("f1", "translate.xfrm"), array("content", "// my own translate")));
	$arrMine = flat(command("load", array(array("f1", "translate.xfrm"))));
	check(($arrCopy["error"] === "") && ($arrMine["content"] === "// my own translate") && !isset($arrMine["volume"]) && (strpos(file_get_contents($strCDir . "translate.xfrm"), "// my own translate") === false), "c: copied into your space and changed, your copy is the one you use there (c:'s is untouched)", $arrCopy["error"] . " / " . substr($arrMine["content"], 0, 30));
	$intCBefore = count(glob($strCDir . "*"));
	$arrCSave = flat(command("save", array(array("f1", "c:intruder.txt"), array("content", "x"))));
	$arrCDel = flat(command("delete", array(array("f1", "c:translate.xfrm"))));
	$arrCRen = flat(command("rename", array(array("f1", "c:translate.xfrm"), array("f2", "c:moved.xfrm"))));
	check((stripos($arrCSave["error"], "read-only") !== false) && ($arrCDel["error"] === $arrCSave["error"]) && ($arrCRen["error"] === $arrCSave["error"]) && file_exists($strCDir . "translate.xfrm") && !file_exists($strCDir . "intruder.txt") && (count(glob($strCDir . "*")) === $intCBefore),
		"c: saving, deleting and renaming there are refused (read-only) - c: unchanged", $arrCSave["error"] . " / " . $arrCDel["error"]);
	// ---- d: - the desktop's components (minified builds): everyone's desktop runs them, whatever's in a space
	$strDDir = $g_strSiteDir . "d/";
	command("space", array(array("f1", "public")));
	$arrDesk = flat(command("load", array(array("f1", "desktop.js"))));
	$arrRun = flat(command("load", array(array("f1", "desktop"))));
	check(($arrDesk["error"] === "") && ($arrDesk["content"] === file_get_contents($strDDir . "desktop.js")) && ($arrDesk["volume"] === "d") && ($arrRun["volume"] === "d"), "d: desktop.js (and run desktop's \"desktop\") comes from d:", $arrDesk["error"]);
	command("save", array(array("f1", "desktop.js"), array("content", "alert('not the desktop');")));
	$arrAgain = flat(command("load", array(array("f1", "desktop.js"))));
	check(file_exists($g_strSiteDir . "public/desktop.js") && ($arrAgain["content"] === file_get_contents($strDDir . "desktop.js")) && ($arrAgain["volume"] === "d"), "d: a desktop.js put in public (open to anyone) doesn't replace the desktop - d:'s is the one loaded", substr($arrAgain["content"], 0, 40));
	@unlink($g_strSiteDir . "public/desktop.js");
	$arrDName = flat(command("load", array(array("f1", "d:desktop_api.js"))));
	$arrDirD = flat(command("dir", array(array("p1", "d:"))));
	check(($arrDName["error"] === "") && ($arrDName["content"] === file_get_contents($strDDir . "desktop_api.js")) && (strpos($arrDirD["content"], "desktop_api.js") !== false), "d: load d:desktop_api.js and dir d: read it (not advertised, not hidden)", $arrDName["error"]);
	$arrSpaces = flat(command("spaces", array()));
	$arrCdD = flat(command("space", array(array("f1", "d:"))));
	check((strpos($arrSpaces["message"] . $arrSpaces["content"], "d:") === false) && (strpos($arrSpaces["message"] . $arrSpaces["content"], "c:") === false) && ($arrCdD["error"] !== ""), "d: not among the spaces, and cd d: doesn't take you there", $arrCdD["error"]);
	$arrDSave = flat(command("save", array(array("f1", "d:desktop.js"), array("content", "x"))));
	$arrDDel = flat(command("delete", array(array("f1", "d:desktop.js"))));
	check((stripos($arrDSave["error"], "read-only") !== false) && ($arrDDel["error"] === $arrDSave["error"]) && (file_get_contents($strDDir . "desktop.js") === $arrDesk["content"]), "d: saving and deleting there are refused (read-only)", $arrDSave["error"]);
	$arrCdSrc = flat(command("space", array(array("f1", "desktop"))));
	check($arrCdSrc["error"] !== "", "d: the desktop project (its sources) isn't theirs to go to", $arrCdSrc["error"]);

	// ---- b: the Application Builder - nothing of it for someone who hasn't got it
	$arrB1 = flat(command("load", array(array("f1", "b:cyborgdesignerform.js"))));
	$arrB2 = flat(command("load", array(array("f1", "cyborgdesignerform.js"))));
	$arrB3 = flat(command("dir", array(array("p1", "b:"))));
	check(($arrB1["error"] !== "") && ($arrB1["content"] === "") && ($arrB2["error"] !== "") && ($arrB2["content"] === "") && ($arrB3["content"] === ""), "b: someone without the Application Builder gets none of it (no such file - by b: name, by plain name, nor a listing)", $arrB1["error"] . " / " . $arrB2["error"]);
	command("logout", array());

	// a maintainer may: one more name on the list (the site here is a disposable copy)
	$strKeeper = "keeper" . substr(md5(uniqid("", true)), 0, 8);
	@file_put_contents($g_strSiteDir . "inc-env.php", str_replace('"julian,sysadmin"', '"julian,sysadmin,' . $strKeeper . '"', $strEnv));
	sleep(3);	// the server's code cache looks at a changed file again after a couple of seconds
	command("register", array(array("p1", $strKeeper), array("p2", "Password321"), array("p3", "Keeper")));
	$arrRaw = command("login", array(array("p1", $strKeeper), array("p2", "Password321")));
	command("validatecookie", array(array("p1", flat($arrRaw)["devicekey"])));
	giveDemo($strKeeper);
	command("space", array(array("f1", "demo")));
	$arrKeep = flat(command("save", array(array("f1", "keeper-note.txt"), array("content", "tidy"))));
	$blnSaved = file_exists($strDemoDir . "keeper-note.txt");
	$arrKeepDel = flat(command("delete", array(array("f1", "keeper-note.txt"))));
	check(($arrKeep["error"] === "") && $blnSaved && ($arrKeepDel["error"] === "") && !file_exists($strDemoDir . "keeper-note.txt"), "read-only: a maintainer (on the list) still saves and deletes in demo", $arrKeep["error"] . " / " . $arrKeepDel["error"]);
	$arrKeepC = flat(command("save", array(array("f1", "c:keeper-tool.js"), array("content", "// a tool"))));
	$blnCSaved = file_exists($g_strSiteDir . "c/keeper-tool.js");
	$arrKeepCDel = flat(command("delete", array(array("f1", "c:keeper-tool.js"))));
	check(($arrKeepC["error"] === "") && $blnCSaved && ($arrKeepCDel["error"] === "") && !file_exists($g_strSiteDir . "c/keeper-tool.js"), "c: a maintainer saves and deletes there", $arrKeepC["error"] . " / " . $arrKeepCDel["error"]);
	$arrKeepD = flat(command("save", array(array("f1", "d:keeper-part.js"), array("content", "// a part"))));
	$blnDSaved = file_exists($g_strSiteDir . "d/keeper-part.js");
	$arrKeepDDel = flat(command("delete", array(array("f1", "d:keeper-part.js"))));
	check(($arrKeepD["error"] === "") && $blnDSaved && ($arrKeepDDel["error"] === "") && !file_exists($g_strSiteDir . "d/keeper-part.js"), "d: a maintainer saves and deletes there", $arrKeepD["error"] . " / " . $arrKeepDDel["error"]);
	// ---- b: someone who has the Application Builder reads it (and it's changed in its project, never through b:)
	giveBuilder($strKeeper);
	$arrKB1 = flat(command("load", array(array("f1", "b:cyborgdesignerform.js"))));
	$arrKB2 = flat(command("load", array(array("f1", "cyborgdesignerform.js"))));
	$arrKB3 = flat(command("dir", array(array("p1", "b:"))));
	check(($arrKB1["error"] === "") && ($arrKB1["content"] === file_get_contents($g_strSiteDir . "home/builder/cyborgdesignerform.js")) && ($arrKB2["volume"] === "b") && (strpos($arrKB3["content"], "cyborgDesigner.js") !== false), "b: someone who has the Application Builder reads it - by b: name, its window by plain name (from b:), and a listing", $arrKB1["error"] . " / " . (isset($arrKB2["volume"]) ? $arrKB2["volume"] : "no volume"));
	$arrKB4 = flat(command("save", array(array("f1", "b:intruder.js"), array("content", "x"))));
	check((stripos($arrKB4["error"], "read-only") !== false) && !file_exists($g_strSiteDir . "home/builder/intruder.js"), "b: never written through b: names (it's changed in its project)", $arrKB4["error"]);
	giveDesktop($strKeeper);
	$arrCdDesk = flat(command("space", array(array("f1", "desktop"))));
	$arrSource = flat(command("load", array(array("f1", "desktop.js"))));
	check(($arrCdDesk["error"] === "") && ($arrSource["content"] === file_get_contents($g_strSiteDir . "home/desktop/desktop.js")) && !isset($arrSource["volume"]) && ($arrSource["content"] !== file_get_contents($g_strSiteDir . "d/desktop.js")), "d: in the desktop project, the desktop runs its readable sources (not the d: builds)", $arrCdDesk["error"] . " / " . strlen($arrSource["content"]) . " bytes");
	// ---- an application space: a top-level folder with an app.json (a group of applications installed as one); everyone
	// reads it by its key as a volume, nobody but a maintainer writes there, "space <key>" enters it, "applications" lists its manifest
	@mkdir($g_strSiteDir . "grouptest");
	@file_put_contents($g_strSiteDir . "grouptest/app.json", '{"key":"grouptest","title":"Test Group","applications":[{"id":"grouptest-one","title":"One","form":"OneForm"}]}');
	@file_put_contents($g_strSiteDir . "grouptest/oneform.js", "function OneForm() {}");
	@mkdir($g_strSiteDir . "plainfolder");
	@file_put_contents($g_strSiteDir . "plainfolder/x.txt", "x");
	$arrApps = flat(command("applications", array()));
	$blnListed = false;
	$blnPlain = false;
	if (isset($arrApps["applications"]) && is_array($arrApps["applications"]))
	{
		foreach ($arrApps["applications"] as $objApp)
		{
			if (($objApp["key"] === "grouptest") && ($objApp["manifest"]["title"] === "Test Group") && ($objApp["manifest"]["applications"][0]["form"] === "OneForm")) { $blnListed = true; }
			if ($objApp["key"] === "plainfolder") { $blnPlain = true; }
		}
	}
	check($blnListed && !$blnPlain, "applications: the group with an app.json is listed with its manifest, a plain folder is not", describe($arrApps));
	$arrAppSpaces = flat(command("spaces", array()));
	check(strpos($arrAppSpaces["message"], "grouptest") !== false && strpos($arrAppSpaces["message"], "Test Group") !== false, "spaces lists the application space with its title", $arrAppSpaces["message"]);
	$arrAppLoad = flat(command("load", array(array("f1", "grouptest:oneform.js"))));
	check($arrAppLoad["content"] === "function OneForm() {}", "load by the application volume (grouptest:oneform.js)", describe($arrAppLoad));
	$arrAppDir = flat(command("dir", array(array("p1", "grouptest:"))));
	check(strpos($arrAppDir["content"], "oneform.js") !== false, "dir of the application volume", $arrAppDir["content"]);
	// still the maintainer: a maintainer may write there (that is how a publish lands)
	$arrAppSave = flat(command("save", array(array("f1", "grouptest:notes.txt"), array("content", "kept"))));
	check(($arrAppSave["error"] === "") && (file_get_contents($g_strSiteDir . "grouptest/notes.txt") === "kept"), "a maintainer may save into the application space", $arrAppSave["error"]);
	command("logout", array());
	// an ordinary user: reads, cannot write
	$arrRaw = command("login", array(array("p1", $strReader), array("p2", "Password789")));
	command("validatecookie", array(array("p1", flat($arrRaw)["devicekey"])));
	$arrAppLoad2 = flat(command("load", array(array("f1", "grouptest:oneform.js"))));
	$arrAppSave2 = flat(command("save", array(array("f1", "grouptest:notes.txt"), array("content", "changed"))));
	$arrAppDel = flat(command("del", array(array("f1", "grouptest:oneform.js"))));
	check(($arrAppLoad2["content"] === "function OneForm() {}") && (stripos($arrAppSave2["error"], "read-only") !== false) && ($arrAppDel["error"] === $arrAppSave2["error"]) && (file_get_contents($g_strSiteDir . "grouptest/notes.txt") === "kept") && file_exists($g_strSiteDir . "grouptest/oneform.js"), "anyone else reads by the application volume; save and del there are refused (read-only: it is published, not edited)", $arrAppLoad2["error"] . " / " . $arrAppSave2["error"]);
	$arrAppSpace = flat(command("space", array(array("f1", "grouptest"))));
	$arrAppIn = flat(command("load", array(array("f1", "oneform.js"))));
	$arrAppInSave = flat(command("save", array(array("f1", "notes.txt"), array("content", "changed"))));
	check(($arrAppSpace["error"] === "") && ($arrAppIn["content"] === "function OneForm() {}") && (stripos($arrAppInSave["error"], "read-only") !== false) && (file_get_contents($g_strSiteDir . "grouptest/notes.txt") === "kept"), "space grouptest enters it; a plain name reads from it, a save inside it is refused too", $arrAppSpace["error"] . " / " . $arrAppInSave["error"]);
	command("space", array(array("f1", "home")));
	$arrAppCopy = flat(command("copy", array(array("f1", "grouptest:oneform.js"), array("f2", "mycopy.js"))));
	$arrMyCopy = flat(command("load", array(array("f1", "mycopy.js"))));
	check(($arrAppCopy["error"] === "") && ($arrMyCopy["content"] === "function OneForm() {}") && !file_exists($g_strSiteDir . "grouptest/mycopy.js"), "copying out of the application space into your own space is allowed (and lands in yours)", $arrAppCopy["error"]);
	command("del", array(array("f1", "mycopy.js")));
	@unlink($g_strSiteDir . "grouptest/notes.txt");
	command("space", array(array("f1", "home")));
	@unlink($g_strSiteDir . "grouptest/oneform.js");
	@unlink($g_strSiteDir . "grouptest/app.json");
	@rmdir($g_strSiteDir . "grouptest");
	@unlink($g_strSiteDir . "plainfolder/x.txt");
	@rmdir($g_strSiteDir . "plainfolder");
	@file_put_contents($g_strSiteDir . "inc-env.php", $strEnv);
	sleep(3);
	command("logout", array());

	echo "\n" . $GLOBALS['g_intPassed'] . " passed, " . $GLOBALS['g_intFailed'] . " failed\n";
	
	$intExitCode = 0;
	if ($GLOBALS['g_intFailed'] > 0)
	{
		$intExitCode = 1;
	}
}

exit($intExitCode);

?>
