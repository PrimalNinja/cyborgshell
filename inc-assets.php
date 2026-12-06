<?php
// inc-assets.php - the page's assets through the single entry point. The page index.php serves is a stub
// (inc-html.php): one line of text and a few lines of script. Everything else the page is made of - its style
// sheets, its scripts, its body - is fetched by name through the web service and injected into the page:
//   fetchassets          the list: what there is to fetch, in order, and at which stage
//   fetchasset <name>    one asset's content
// system/assets.json says what the assets are. Each has a name (a logical path and file name: what the page asks
// for), the file it really is (which may be somewhere else, or a .php page whose output is the asset), a type
// (js, css, html, or a binary type sent as base64) and a stage:
//   connect    fetched first, in the clear: the settings and the scripts that make the sealed connection
//              (js/trits.js, js/zoscii.js, js/jsconnect.js). They cannot be sealed - there is no session yet - and
//              they are served unminified where the site is, so anyone can read what is about to run
//   page       fetched after the connection is made, sealed under the session when the site seals (jsconnect)
//   ondemand   not fetched at start: a form asks for it by name when it needs it
// "when": ["jsconnect", "keylogin"] keeps an asset to sites with one of those features on. In "file", {release}
// is RELEASEDIRSUFFIX and {min} the minified suffix (inc-env.php).
// Only what the list names is ever served: a name that is not in it is refused.
// ASSETDELIVERY in inc-env.php says how the page's assets reach the browser (assetsDelivery):
//   sealed   (the default) the stub page; every page asset through the web service, sealed where the site seals
//   plain    the stub page; every asset through the web service by name, never sealed - no file addresses, no
//            encoding time; commands and data are still sealed
//   static   the page as it was before the stub: script and style tags built from this same list, the files fetched
//            by address and cached by the browser (RELEASEDIRSUFFIX in inc-env.php renames the folders per release);
//            commands and data are still sealed. On-demand assets are fetched by address too
// (c) 2026 Cyborg Unicorn Pty Ltd.

$g_arrAssets = null;		// the list, read once a request
$g_strAssetsDelivery = null;	// sealed, plain or static, read once a request

// what an asset is on the wire: array('content' => text or base64, 'encoding' => 'text' or 'base64'), or null when
// its file cannot be read
function assetsContent($arrAsset_a)
{
	$arrResult = null;
	$strFile = dirname(__FILE__) . '/' . $arrAsset_a['file'];
	$strContent = null;

	if ((strpos($arrAsset_a['file'], '..') === false) && is_file($strFile))
	{
		if (strtolower(substr($strFile, -4)) == '.php')
		{
			// a page: what it prints is the asset
			ob_start();
			include($strFile);
			$strContent = ob_get_clean();
		}
		else
		{
			$strContent = file_get_contents($strFile);
		}
	}
	if (is_string($strContent))
	{
		if ($arrAsset_a['type'] == 'css')
		{
			$strContent = assetsCssEmbed($strContent, dirname($strFile));
		}
		if (in_array($arrAsset_a['type'], array('js', 'css', 'html')) && (preg_match('//u', $strContent) === 1))
		{
			$arrResult = array('content' => $strContent, 'encoding' => 'text');
		}
		else
		{
			$arrResult = array('content' => base64_encode($strContent), 'encoding' => 'base64');
		}
	}

	return $arrResult;
}

// a style sheet with the pictures it points at carried inside it (url("x.png") becomes url("data:...")), so the
// page fetches nothing by address; a picture that is not there is left as it was
function assetsCssEmbed($strCss_a, $strDir_a)
{
	return preg_replace_callback('/url\(\s*(["\']?)([^"\')]+)\1\s*\)/', function($arrMatch_a) use ($strDir_a)
	{
		$strResult = $arrMatch_a[0];
		$strTarget = $arrMatch_a[2];
		$arrTypes = array('png' => 'image/png', 'gif' => 'image/gif', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'svg' => 'image/svg+xml', 'woff' => 'font/woff', 'woff2' => 'font/woff2');
		$strExtension = strtolower(pathinfo($strTarget, PATHINFO_EXTENSION));
		$strFile = $strDir_a . '/' . $strTarget;

		if ((strpos($strTarget, 'data:') !== 0) && (strpos($strTarget, ':') === false) && (strpos($strTarget, '..') === false) && isset($arrTypes[$strExtension]) && is_file($strFile))
		{
			$strResult = 'url("data:' . $arrTypes[$strExtension] . ';base64,' . base64_encode(file_get_contents($strFile)) . '")';
		}
		else if ((strpos($strTarget, 'data:') !== 0) && (strpos($strTarget, '#') !== 0))
		{
			// a file that is not there (or not a kind carried): nothing, so the page never asks for it by address
			$strResult = 'url("data:,")';
		}

		return $strResult;
	}, $strCss_a);
}

// how the page's assets are delivered: ASSETDELIVERY in inc-env.php - 'sealed' (when it is not there, or says
// something else), 'plain' or 'static'
function assetsDelivery()
{
	global $g_strAssetsDelivery;

	if ($g_strAssetsDelivery === null)
	{
		$g_strAssetsDelivery = defined('ASSETDELIVERY') ? strtolower(ASSETDELIVERY) : 'sealed';
		if (!in_array($g_strAssetsDelivery, array('sealed', 'plain', 'static'), true))
		{
			$g_strAssetsDelivery = 'sealed';
		}
	}

	return $g_strAssetsDelivery;
}

// the asset of that name, or null
function assetsFind($strName_a)
{
	$arrResult = null;

	foreach (assetsList() as $arrAsset)
	{
		if (($arrResult === null) && ($arrAsset['name'] === $strName_a))
		{
			$arrResult = $arrAsset;
		}
	}

	return $arrResult;
}

// this site's assets, in the order of system/assets.json: array of array('name', 'file', 'type', 'stage', 'cache'), the
// file's {release} and {min} filled in, the ones for features this site has off left out. An empty list when
// the file is missing or is not a list. cache is opt-in ("cache": true on the entry; never for a .php page, whose
// output is made per request): the page keeps such an asset while it is open and does not ask for it twice
// (js/assets.js). Nothing else is ever kept - not a user's program, not a user's data: those are not assets
function assetsList()
{
	global $g_arrAssets;
	global $g_strMinifiedSuffix;
	global $g_strServerSystemDir;

	$arrRead = null;
	$blnWanted = true;
	$strList = '';

	if ($g_arrAssets === null)
	{
		$g_arrAssets = array();
		// BUNDLED in inc-env.php chooses the list: the bundles, or the files one by one
		$strList = (defined('BUNDLED') && (BUNDLED == "TRUE")) ? 'assets-bundled.json' : 'assets.json';
		if (is_file($g_strServerSystemDir . $strList))
		{
			$arrRead = json_decode(file_get_contents($g_strServerSystemDir . $strList), true);
		}
		if (is_array($arrRead) && isset($arrRead['assets']) && is_array($arrRead['assets']))
		{
			foreach ($arrRead['assets'] as $arrAsset)
			{
				if (is_array($arrAsset) && isset($arrAsset['name']) && isset($arrAsset['file']) && isset($arrAsset['type']) && isset($arrAsset['stage']) && is_string($arrAsset['name']) && is_string($arrAsset['file']) && is_string($arrAsset['type']) && in_array($arrAsset['stage'], array('connect', 'page', 'ondemand')))
				{
					$blnWanted = true;
					if (isset($arrAsset['when']) && is_array($arrAsset['when']))
					{
						$blnWanted = (in_array('jsconnect', $arrAsset['when']) && jsconnectEnabled()) || (in_array('keylogin', $arrAsset['when']) && keyloginEnabled());
					}
					if ($blnWanted)
					{
						$g_arrAssets[] = array('name' => $arrAsset['name'], 'file' => str_replace(array('{release}', '{min}'), array(RELEASEDIRSUFFIX, $g_strMinifiedSuffix), $arrAsset['file']), 'type' => $arrAsset['type'], 'stage' => $arrAsset['stage'], 'cache' => (isset($arrAsset['cache']) && ($arrAsset['cache'] === true) && (strtolower(pathinfo($arrAsset['file'], PATHINFO_EXTENSION)) != 'php')));
					}
				}
			}
		}
	}

	return $g_arrAssets;
}

// true when that asset may be fetched in the clear on a site that seals: the connect stage, and every listed asset
// when the delivery is not sealed
function assetsOpen($strName_a)
{
	$arrAsset = assetsFind($strName_a);

	return (($arrAsset !== null) && (($arrAsset['stage'] == 'connect') || (assetsDelivery() != 'sealed')));
}

// fetchasset <name>: the asset's content (metadata type, encoding: text or base64)
// the page for the static delivery: the head's style sheets and scripts as tags, by address, in the list's order, and
// the body's markup; array('head' => ..., 'body' => ...). A .php asset that is script is asked for by its address; one
// that is markup is put in the page here. On-demand assets are left out: whatever needs one asks for it by address
function assetsStaticPage()
{
	$strHead = '';
	$strBody = '';

	foreach (assetsList() as $arrAsset)
	{
		if ($arrAsset['stage'] != 'ondemand')
		{
			if ($arrAsset['type'] == 'css')
			{
				$strHead .= "\t\t" . '<link href="' . htmlspecialchars($arrAsset['file']) . '" rel="stylesheet">' . "\n";
			}
			else if ($arrAsset['type'] == 'js')
			{
				$strHead .= "\t\t" . '<script src="' . htmlspecialchars($arrAsset['file']) . '"></script>' . "\n";
			}
			else if ($arrAsset['type'] == 'html')
			{
				$arrContent = assetsContent($arrAsset);
				$strBody .= ($arrContent !== null) ? (($arrContent['encoding'] == 'base64') ? base64_decode($arrContent['content']) : $arrContent['content']) : '';
			}
		}
	}

	return array('head' => $strHead, 'body' => $strBody);
}

function cmdFetchAsset($strName_a)
{
	$arrAsset = assetsFind($strName_a);
	$arrContent = ($arrAsset !== null) ? assetsContent($arrAsset) : null;

	if ($arrContent === null)
	{
		echo getResponseJSON("", ERR_FILENOTEXISTS, [], "");
	}
	else
	{
		echo getResponseJSON("", "", [], $arrContent['content'], array(array('name' => 'type', 'value' => $arrAsset['type']), array('name' => 'encoding', 'value' => $arrContent['encoding'])));
	}
}

// fetchassets: what the page is to fetch - {"jsconnect": the site seals, "assets": [{name, type, stage}, ...]} in order
function cmdFetchAssets()
{
	$arrAssets = array();

	foreach (assetsList() as $arrAsset)
	{
		$arrAssets[] = array('name' => $arrAsset['name'], 'type' => $arrAsset['type'], 'stage' => $arrAsset['stage'], 'cache' => $arrAsset['cache']);
	}
	if (count($arrAssets) == 0)
	{
		echo getResponseJSON("", 'system/assets.json is missing or lists nothing: the page has nothing to fetch.', [], "");
	}
	else
	{
		echo getResponseJSON("", "", [], json_encode(array('jsconnect' => jsconnectEnabled(), 'delivery' => assetsDelivery(), 'assets' => $arrAssets)));
	}
}

?>
