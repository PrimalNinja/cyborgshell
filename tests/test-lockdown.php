<?php

// command line only: requested over the web this script does nothing
$g_blnCommandLine = (PHP_SAPI === "cli");

// a locked-down site (inc-lockdown.php) in-process: no system/lockdown.json = nothing locked; with one, the command list
// binds everyone but a maintainer, the autorun / gate / desktop settings reach the page config, the terms text and
// version come from the file named and a sign-up must quote the version back; "app <key>" finds an application's
// app.php and refuses what has none.
// usage: php test-lockdown.php <repository dir>
// PHP 5.4 compatible

$g_intPassed = 0;
$g_intFailed = 0;

function check($blnCondition_a, $strName_a, $strDetail_a = "")
{
	global $g_intPassed;
	global $g_intFailed;
	if ($blnCondition_a) { $g_intPassed++; echo "  PASS  " . $strName_a . "\n"; }
	else { $g_intFailed++; echo "  FAIL  " . $strName_a . "\n        " . $strDetail_a . "\n"; }
}

function copyTree($strFrom_a, $strTo_a)
{
	exec('mkdir -p ' . escapeshellarg($strTo_a) . ' && (cd ' . escapeshellarg($strFrom_a) . ' && tar cf - --exclude=./tests --exclude=./3p --exclude=./node --exclude=./home/desktop/node_modules --exclude=./images .) | (cd ' . escapeshellarg($strTo_a) . ' && tar xf -)');
}

if ($g_blnCommandLine)
{
	echo "Lockdown: a site narrowed by configuration (inc-lockdown.php)\n";
	$strRepo = isset($argv[1]) ? rtrim($argv[1], '/') : '.';
	$strWork = sys_get_temp_dir() . '/lockdown-' . substr(md5(uniqid('', true)), 0, 8);
	copyTree($strRepo, $strWork);
	chdir($strWork);
	$_SERVER['REQUEST_METHOD'] = 'NONE';
	ob_start();
	require_once('inc-env.php');
	require_once('inc-constants.php');
	require_once('inc-utils.php');
	require_once('inc-initialisation.php');
	require_once('inc-zwt.php');
	require_once('inc-lockdown.php');
	require_once('languages/inc-english.php');
	require_once('inc-commands.php');
	ob_end_clean();

	// nothing locked
	check(lockdownAllows('save') && (lockdownAutorun() === '') && !lockdownGate() && (lockdownTermsVersion() === '') && lockdownTermsAccepted(), "no lockdown.json: every command runs, no autorun, no gate, no terms");

	// a locked site
	mkdir($strWork . '/forum');
	file_put_contents($strWork . '/forum/app.json', '{"key":"forum","title":"Forum","applications":[]}');
	file_put_contents($strWork . '/forum/terms.txt', "Be nice.\nBe lawful.\n");
	file_put_contents($strWork . '/forum/app.php', '<?php function forumCommand($strOperation_a, $strP3_a, $strR_a, $strContent_a) { echo getResponseJSON("op " . $strOperation_a . " p3 " . $strP3_a . " r " . $strR_a . " content " . $strContent_a, "", [], ""); } ?>');
	mkdir($strWork . '/other');
	file_put_contents($strWork . '/other/app.json', '{"key":"other","title":"Other","applications":[]}');
	file_put_contents($strWork . '/system/lockdown.json', json_encode(array('autorun' => 'run d:desktop.js', 'gate' => true, 'terms' => 'forum/terms.txt', 'commands' => array('help', 'login', 'register', 'app'), 'desktop' => array('tiles' => array('YouTube'), 'table' => false, 'open' => array('forum-home')))));
	$g_objLockdownConfig = null;
	check(lockdownAllows('help') && lockdownAllows('app') && !lockdownAllows('save') && !lockdownAllows('spaces'), "the command list: listed commands run, the rest do not");
	check((lockdownAutorun() === 'run d:desktop.js') && lockdownGate(), "autorun and gate read");
	$arrDesktop = lockdownDesktop();
	check(is_array($arrDesktop) && ($arrDesktop['table'] === false) && ($arrDesktop['open'][0] === 'forum-home'), "the desktop's part read as given", json_encode($arrDesktop));
	check((lockdownTermsText() === "Be nice.\nBe lawful.\n") && (lockdownTermsVersion() === md5("Be nice.\nBe lawful.\n")), "the terms text and its version (the text's md5)");
	$g_arrRequestMetadata = array();
	check(!lockdownTermsAccepted(), "a request without the terms version does not accept them");
	$g_arrRequestMetadata = array('terms' => 'stale');
	check(!lockdownTermsAccepted(), "nor one with a stale version");
	$g_arrRequestMetadata = array('terms' => lockdownTermsVersion());
	check(lockdownTermsAccepted(), "the current version accepts them");

	// a maintainer is never bound (julian is in READONLY_MAINTAINERS)
	$g_strUserKey = 'julian';
	check(lockdownAllows('save'), "a maintainer runs every command on a locked site");
	$g_strUserKey = '';

	// terms command
	ob_start(); cmdTerms(); $arrReply = json_decode(ob_get_clean(), true);
	$arrMeta = array();
	foreach ($arrReply['metadata'] as $arrItem) { $arrMeta[$arrItem['name']] = $arrItem['value']; }
	check(($arrReply['results'][0] === "Be nice.\nBe lawful.\n") && ($arrMeta['version'] === lockdownTermsVersion()), "terms answers the text with the version in its metadata", json_encode($arrReply));
	file_put_contents($strWork . '/system/lockdown.json', json_encode(array('commands' => array('help'))));
	$g_objLockdownConfig = null;
	ob_start(); cmdTerms(); $arrReply = json_decode(ob_get_clean(), true);
	check($arrReply['message'] === MSG_TERMSNONE, "a site without terms says so", json_encode($arrReply));

	// app <key> <operation>
	ob_start(); cmdApp('forum', 'thread', 'abc', '2 3', '{"x":1}'); $arrReply = json_decode(ob_get_clean(), true);
	check($arrReply['message'] === 'op thread p3 abc r 2 3 content {"x":1}', "app forum runs forum/app.php's forumCommand with the operation, p3, the remainder and the content", json_encode($arrReply));
	ob_start(); cmdApp('other', 'thread', '', '', ''); $arrReply = json_decode(ob_get_clean(), true);
	$arrMeta = array();
	foreach ($arrReply['metadata'] as $arrItem) { $arrMeta[$arrItem['name']] = $arrItem['value']; }
	check(strlen($arrMeta['error']) > 0, "an application without app.php has no server side: an error, not silence", json_encode($arrReply));
	ob_start(); cmdApp('../etc', 'x', '', '', ''); $arrReply = json_decode(ob_get_clean(), true);
	$arrMeta = array();
	foreach ($arrReply['metadata'] as $arrItem) { $arrMeta[$arrItem['name']] = $arrItem['value']; }
	check(strlen($arrMeta['error']) > 0, "a key that is not an application space is refused", json_encode($arrReply));

	exec('rm -rf ' . escapeshellarg($strWork));
	echo "\n" . $g_intPassed . " passed, " . $g_intFailed . " failed\n";
	exit(($g_intFailed > 0) ? 1 : 0);
}

?>
