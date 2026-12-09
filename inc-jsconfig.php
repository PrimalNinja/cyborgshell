<?php
// inc-jsconfig.php - the page's settings as JavaScript: the asset config.js (system/assets.json), fetched by the
// stub through the web service before anything else (inc-assets.php includes this page and sends what it prints).
// Returns var g_objCyborgShellConfig = { ... }, read by js/jsconnect.js and cyborgShell.js at startup, and
// g_strJSDir, the name scripts are asked for under. The values are this server's settings from inc-env.php.
// (c) 2026 Cyborg Unicorn Pty Ltd.

require_once('inc-env.php');
require_once('inc-zwt.php');
require_once('inc-lockdown.php');
require_once('inc-jsconnect.php');
require_once('inc-keylogin.php');

$objConfig = array(
	'googleClientID' => GOOGLE_CLIENT_ID,
	'nopasswords' => (NOPASSWORDS == "TRUE"),
	'zwthub' => zwtHub(),						// the single login's hub ('' = none): a spoke's page sends a browser without a login there
	'zwtrole' => zwtIsHub() ? 'hub' : (zwtIsSpoke() ? 'spoke' : ''),
	'jsconnect' => array(						// the sealed connection (inc-jsconnect.php): the page handshakes before anything else when enabled
		'enabled' => jsconnectEnabled(),
		'exchanges' => jsconnectExchanges(),
		'groupbytes' => jsconnectGroupBytes(),
		'dh' => jsconnectDhEnabled(),			// the page may connect by Diffie-Hellman key exchange
		'psk' => jsconnectPskEnabled()			// the page may connect with pre-shared keys (with dh too, the page asks which)
	),
	'keylogin' => array(						// the key login (inc-keylogin.php): the gate takes two pictures and a signature in place of a password
		'enabled' => keyloginEnabled(),
		'signaturebytes' => keyloginSignatureBytes(),
		'passwordlogin' => keyloginPasswordLogin()
	),
	'lockdown' => array(						// a locked-down site (inc-lockdown.php): what the page and the desktop narrow themselves to
		'autorun' => lockdownAutorun(),
		'gate' => lockdownGate(),
		'terms' => (strlen(lockdownTermsVersion()) > 0),
		'desktop' => lockdownDesktop()
	)
);

// asked for by address (not through the web service), it answers as a script file
if (basename($_SERVER['SCRIPT_FILENAME']) == 'inc-jsconfig.php')
{
	header('Content-Type: application/javascript; charset=utf-8');
	header('Cache-Control: no-cache');
}
echo('var g_objCyborgShellConfig = ' . json_encode($objConfig) . ";\n");
// scripts are asked for by their names in system/assets.json (js/x.js), wherever the files really are; with the static
// delivery they are asked for by address, so the name is the folder's own (renamed per release)
require_once('inc-assets.php');
echo('var g_strJSDir = "js' . ((assetsDelivery() == 'static') ? RELEASEDIRSUFFIX : '') . '/";' . "\n");
?>
