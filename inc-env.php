<?php

//?commandline=grant&p1=67c48dfb112f78-85899685
define("ENABLEGET", "TRUE");	// useful for debugging
define("RELEASEDIRSUFFIX", "");	// e.g. the JS folder should be renamed with this suffix to prevent cashing issues when deploying updates
define("MINIFIED", "FALSE");	// can be TRUE or FALSE, to use the minified versions vs the unminified
define("ASSETDELIVERY", "SEALED");	// SEALED, PLAIN or STATIC: how the page's files (system/assets.json) reach the browser. SEALED = through the web service, sealed under the session; PLAIN = through the web service by name, not sealed; STATIC = the ordinary page, files by address and cached by the browser (RELEASEDIRSUFFIX above). Commands and data are sealed the same in all three
define("BUNDLED", "TRUE");		// can be TRUE or FALSE; TRUE = the page is served the bundles (system/assets-bundled.json: js/bundle.js or bundle.min.js, 3p/bundle3p.js, css/bundle.css - made by _resources/tools/bundle.bat) in place of the files one by one (system/assets.json)
define("JSCONNECT", "FALSE");		// can be TRUE or FALSE; TRUE = the sealed connection (inc-jsconnect.php): the page exchanges keys and every command and reply is sealed. Its details (material folder, exchanges, session life) are in system/jsconnect.json
define("JSCONNECTREQUIRED", "FALSE");	// can be TRUE or FALSE; TRUE = a command that is not sealed is refused (callers that cannot seal - shell.exe, API callers - are then refused too)
define("JSCONNECTDH", "TRUE");		// can be TRUE or FALSE; TRUE = the page may make the sealed connection by Diffie-Hellman key exchange
define("JSCONNECTPSK", "FALSE");		// can be TRUE or FALSE; TRUE = the page may make the sealed connection with the pre-shared key instead of Diffie-Hellman (three 54-character base-62 strings, typed or browsed to as a JSON file) - the server's is system/jsconnect/presharedkey.json; with JSCONNECTDH on too the page asks which
define("KEYLOGIN", "FALSE");		// can be TRUE or FALSE; TRUE = members log in with two pictures (inc-keylogin.php). Its details (signature size, whether password login stays) are in system/keylogin.json

// environment constants
define("APPNAME", "CyborgShell");
define("VERSION", "v1.1");
define("BUILD", "Build 20261107");
define("AUTHOR", "By PrimalNinja 2025");
define("PASSWORDMINIMUMLENGTH", 8);

// Google Drive space: this site's OAuth Web application client (Google Auth Platform > Clients). The id is
// public (it is in every request the browser makes); inc-jsconfig.php hands it to the page and
// api/google/exchange.php uses it. Empty = no Drive space.
define("GOOGLE_CLIENT_ID", "897000339537-8ab9irdkdq0o9j7cfht2jvpmvnc9c7jq.apps.googleusercontent.com");

define("JSONVERSION", 1);		// the current user file JSON version

define("HELP_DIRNAME", "help");			// help files go in here
define("LANGUAGE_DIRNAME", "languages");// langauge files go in here
define("SYSTEM_DIRNAME", "system");		// system files go in here
define("USERS_DIRNAME", "users");		// this is where user data is stored

define("DEMO_USERKEY", "demo");			// the demo user key
define("PUBLIC_USERKEY", "public");		// the public user key

define("DEMO_DIRNAME", "demo");			// user demo dirs are below here
define("HOME_DIRNAME", "home");			// user home dirs are below here
define("HOMEDATA_DIRNAME", "home-data");	// what the desktop's applications keep for each user is below here (home-data/<user>), reached as the u: volume - beside home, never inside it, so no login name can collide with it
define("APPLICATION_MANIFEST", "app.json");	// at the root of an application space (a top-level folder): the group's manifest
define("PUBLIC_DIRNAME", "public");		// this is the public home dir
define("D_DIRNAME", "d");				// the d: volume: the desktop's components (minified builds), read-only (but for the maintainers)
define("DESKTOPSOURCE_DIRNAME", "desktop");
define("PACKAGES_DIRNAME", "packages");		// built applications: packages/dev (the n: volume, developers only) and packages/prod (the p: volume, everyone reads, developers write)
define("BUILDER_DIRNAME", "builder");		// the Application Builder (a home dir shared with the maintainers only): the b: volume, read by those who have it	// the desktop project (a home dir shared only with the maintainers): the desktop's readable sources
define("C_DIRNAME", "c");				// the c: volume: CyborgShell's own command-line tools and transformers, read-only (but for the maintainers)

define("DEMO_SPACENAME", "demo");		// this is the name of the demo space
define("READONLY_MAINTAINERS", "julian,sysadmin");	// accounts (login names) that may still change the read-only spaces (demo); everyone else may only read them
define("HOME_SPACENAME", "home");		// this is the name of the public space
define("PUBLIC_SPACENAME", "public");	// this is the name of the public space

define("ENABLEIPADDRESSES", "FALSE");	// can be TRUE or FALSE, to enable IP address collection for the user's benefit
define("ENABLEAGENTS", "FALSE");		// can be TRUE or FALSE, to enable Agent collection for the user's benefit
define("NOPASSWORDS", "FALSE");		// can be TRUE or FALSE; TRUE = no passwords: login takes the user name alone, register stores none, chpwd is refused (for installs where something else is the authentication, e.g. the desktop shell behind its ROMs)

$g_strMinifiedSuffix = "";
if (MINIFIED == "TRUE")
{
	$g_strMinifiedSuffix = ".min";
}

//$strDataRoot = '/home/cyborgshell/cyborgshell';	// server deploy
$strDataRoot = __DIR__;					// dev 

error_reporting(0);
error_reporting(E_ALL);	// enable for debug

$g_arrValidLanguages = ["arabic", "chinese", "chineset", "czech", "dutch", "english", "french", "german", "greek", "hausa", 
						"hebrew", "hindi", "igbo", "italian", "japanese", "javanese", "klingon", "korean", "persian", "polish", 
						"portuguese", "romanian", "russian", "spanish", "swahili", "swedish", "tagalog", "thai", 
						"turkish", "vietnamese", "yoruba"];
$g_arrRTLLanguages = ["arabic", "hebrew", "persian"];

// settings the page needs, written into it at startup (inc-html.php) so there is no extra request for them


// ensure directories exist

$g_strServerSystemDir = $strDataRoot . '/' . SYSTEM_DIRNAME . '/';
$g_strServerLanguageDir = $strDataRoot . '/' . LANGUAGE_DIRNAME . '/';
$g_strServerHelpDir = $strDataRoot . '/' . HELP_DIRNAME . '/';
$g_strServerUsersDir = $strDataRoot . '/' . USERS_DIRNAME . '/';
$g_strServerPublicDir = $strDataRoot . '/' . PUBLIC_DIRNAME . '/';
$g_strServerCDir = $strDataRoot . '/' . C_DIRNAME . '/';
$g_strServerDDir = $strDataRoot . '/' . D_DIRNAME . '/';
$g_strServerPackagesDir = $strDataRoot . '/' . PACKAGES_DIRNAME . '/';
$g_strServerHomeDir = $strDataRoot . '/' . HOME_DIRNAME . '/';
$g_strServerHomeDataDir = $strDataRoot . '/' . HOMEDATA_DIRNAME . '/';
$g_strServerDataRoot = $strDataRoot . '/';			// the application spaces are top-level folders here (see applicationSpaces)

// Ensure the system directory exists
if (!is_dir($g_strServerCDir)) 
{
    mkdir($g_strServerCDir);
}

if (!is_dir($g_strServerDDir)) 
{
    mkdir($g_strServerDDir);
}

if (!is_dir($g_strServerSystemDir)) 
{
    mkdir($g_strServerSystemDir);
}

// Ensure the language directory exists
if (!is_dir($g_strServerLanguageDir)) 
{
    mkdir($g_strServerLanguageDir);
}

// Ensure the help directory exists
if (!is_dir($g_strServerHelpDir)) 
{
    mkdir($g_strServerHelpDir);
}

// Ensure the users directory exists
if (!is_dir($g_strServerUsersDir)) 
{
    mkdir($g_strServerUsersDir);
}

// Ensure the public directory exists
if (!is_dir($g_strServerPublicDir)) 
{
    mkdir($g_strServerPublicDir);
}

// Ensure the home directory exists
if (!is_dir($g_strServerHomeDir)) 
{
    mkdir($g_strServerHomeDir);
}

?>
