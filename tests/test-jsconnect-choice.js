// test-jsconnect-choice.js - jsconnect's choice of key exchange (9 Dec 2026) in a real browser: a copy of the site
// under php -S with jsconnect on and required, both methods offered (JSCONNECTDH, JSCONNECTPSK) and the pre-shared key
// held (system/jsconnect/presharedkey.json), the page opened in headless chromium with the assets delivered sealed.
// Checks the UI contract of the choice form: shown before anything sealed is fetched; neither method chosen at first,
// so Connect is dimmed; the key boxes and the key file dimmed (not hidden) until Pre-shared key is chosen; a key
// string that is not 54 base-62 characters is said so and nothing is sent; a key file browsed to fills the three
// boxes; a key other than the server's brings the form back saying why; the server's key connects and the shell loads; Diffie-Hellman
// connects too; a server offering Diffie-Hellman only shows no form; no script errors. Where it is asked (10 Dec
// 2026): with the assets delivered sealed, before the shell exists, as a card of jsconnect's own (its style embedded,
// the page's style sheets not yet there); with the ordinary page, in the shell's terminal as lines right under its
// output (#ge-clioutput). And once the page's body is in, the loading progress is a line of the terminal (#ge-clioutput
// .ge-loadprogress) rather than the stub's line above the page, gone when the page is done.
// usage: node tests/test-jsconnect-choice.js [root dir]   (needs php, node and playwright; port CS_CHOICE_PORT or 8775;
// CS_CHOICE_DELIVERY=STATIC runs it with the ordinary page, the style sheets in place - SEALED as default)
// (c) 2026 Cyborg Unicorn Pty Ltd.

var fs = require('fs');
var path = require('path');
var os = require('os');
var crypto = require('crypto');
var childProcess = require('child_process');
var g_playwright = require('playwright');

var g_strRoot = process.argv[2] || path.join(__dirname, '..');
var g_intPort = parseInt(process.env.CS_CHOICE_PORT || '8775', 10);
var g_strBase = 'http://127.0.0.1:' + g_intPort + '/';
var g_strSite = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-choice-'));
var g_strBase62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
var g_objServer = null;
var g_objBrowser = null;
var g_intFailed = 0;
var g_strDelivery = process.env.CS_CHOICE_DELIVERY || 'SEALED';
var g_intPassed = 0;

function check(blnOk_a, strWhat_a, strDetail_a)
{
	if (blnOk_a) { g_intPassed++; console.log('  ok   ' + strWhat_a); }
	else { g_intFailed++; console.log('  FAIL ' + strWhat_a + (strDetail_a ? ' - ' + strDetail_a : '')); }
}

function envSet(strName_a, strValue_a)
{
	var strFile = path.join(g_strSite, 'inc-env.php');
	var strText = fs.readFileSync(strFile, 'utf8');
	var objPattern = new RegExp('define\\("' + strName_a + '", "[^"]*"\\)');

	if (!objPattern.test(strText)) { throw new Error('inc-env.php has no ' + strName_a); }
	fs.writeFileSync(strFile, strText.replace(objPattern, 'define("' + strName_a + '", "' + strValue_a + '")'));
}

// three random key strings (the server checks they can carry the connection and leaves out any that cannot; the odd
// set that cannot is drawn again by the caller's check)
function keyStrings()
{
	var arrResult = [];
	var arrRandom = null;
	var intI = 0;
	var intJ = 0;

	for (intI = 0; intI < 3; intI++)
	{
		arrRandom = crypto.randomBytes(54);
		arrResult.push('');
		for (intJ = 0; intJ < 54; intJ++) { arrResult[intI] += g_strBase62.charAt(arrRandom[intJ] % 62); }
	}

	return arrResult;
}

function finish()
{
	console.log('');
	console.log('jsconnect choice: ' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	if (g_objBrowser) { g_objBrowser.close(); }
	if (g_objServer) { g_objServer.kill(); }
	try { childProcess.execSync('rm -rf "' + g_strSite + '"'); } catch (objError) { }
	process.exit(g_intFailed > 0 ? 1 : 0);
}

// a page opened; resolves with { page, errors }
function open()
{
	var arrErrors = [];

	return g_objBrowser.newPage({ viewport: { width: 1200, height: 800 } }).then(function(objPage_a)
	{
		objPage_a.on('pageerror', function(objError_a) { arrErrors.push(String(objError_a)); });
		return objPage_a.goto(g_strBase).then(function() { return { page: objPage_a, errors: arrErrors }; });
	});
}

// the shell loaded: the stub's line and the loading progress gone, the session made and the shell itself running
function loaded(objPage_a)
{
	return objPage_a.waitForFunction(function() { return !document.getElementById('ge-stub') && !document.querySelector('.ge-loadprogress') && (typeof window.jsconnectActive === 'function') && window.jsconnectActive() && (typeof window.cyborgShell === 'function') && /Ready/.test((document.getElementById('ge-clioutput') || {}).textContent || ''); }, null, { timeout: 240000 }).then(function() { return true; }, function() { return false; });
}

function state(objPage_a)
{
	return objPage_a.evaluate(function()
	{
		var objForm = document.getElementsByClassName('ge-jsconnectchoice')[0];
		function el(strClass_a) { return objForm ? objForm.getElementsByClassName(strClass_a)[0] : null; }
		return objForm ? {
			shown: true,
			dh: el('ge-dh').checked, psk: el('ge-psk').checked,
			dhDim: el('ge-dh').disabled, pskDim: el('ge-psk').disabled,
			keysDim: el('ge-key1').disabled && el('ge-key2').disabled && el('ge-key3').disabled,
			fileDim: el('ge-keyfile').disabled,
			connectDim: el('ge-connect').disabled,
			error: el('ge-error').textContent,
			slotDim: / gs-jsconnectdim/.test(el('ge-keyslot').className),
			inTerminal: !!(objForm.previousElementSibling && (objForm.previousElementSibling.id === 'ge-clioutput')),
			card: / gs-jsconnectcard/.test(objForm.className),
			cardStyled: !!document.getElementById('ge-jsconnectstyle') && (getComputedStyle(objForm).position === 'fixed'),
			sealedAssets: document.querySelectorAll('style[data-asset]').length + document.querySelectorAll('link[rel=stylesheet]').length
		} : { shown: false };
	});
}

function main()
{
	var arrOffice = keyStrings();
	var arrStranger = keyStrings();
	var strKeyFile = path.join(g_strSite, '..', path.basename(g_strSite) + '-office.json');
	var objPage = null;
	var arrErrors = null;

	childProcess.execSync('cp -r "' + g_strRoot + '/." "' + g_strSite + '" && rm -rf "' + g_strSite + '/tests" "' + g_strSite + '/system/jsconnect/sessions"');
	envSet('JSCONNECT', 'TRUE');
	envSet('JSCONNECTREQUIRED', 'TRUE');
	envSet('JSCONNECTDH', 'TRUE');
	envSet('JSCONNECTPSK', 'TRUE');
	envSet('ASSETDELIVERY', g_strDelivery);
	fs.writeFileSync(path.join(g_strSite, 'system', 'jsconnect.json'), JSON.stringify({ material: 'system/jsconnect/material', exchanges: 2, groupbytes: 64, ttl: 3600 }));
	fs.writeFileSync(path.join(g_strSite, 'system', 'jsconnect', 'presharedkey.json'), JSON.stringify({ keys: arrOffice }));
	fs.writeFileSync(strKeyFile, JSON.stringify({ keys: arrOffice }));
	g_objServer = childProcess.spawn('php', ['-d', 'opcache.enable=0', '-S', '127.0.0.1:' + g_intPort, '-t', g_strSite], { stdio: 'ignore' });

	setTimeout(function()
	{
		g_playwright.chromium.launch().then(function(objBrowser_a)
		{
			g_objBrowser = objBrowser_a;
			console.log('the choice');
			return open();
		}).then(function(objOpened_a)
		{
			objPage = objOpened_a.page;
			arrErrors = objOpened_a.errors;
			return objPage.waitForSelector('.ge-jsconnectchoice', { timeout: 30000 }).then(function() { return state(objPage); });
		}).then(function(objState_a)
		{
			check(objState_a.shown, 'with both methods offered the page asks how to secure the connection', '');
			check(!objState_a.dh && !objState_a.psk && objState_a.connectDim, 'neither method is chosen for the user: Connect is dimmed until one is', JSON.stringify(objState_a));
			check(!objState_a.dhDim && !objState_a.pskDim, 'both methods can be chosen', '');
			check(objState_a.keysDim && objState_a.fileDim, 'the key boxes and the key file are there, dimmed, until Pre-shared key is chosen', '');
			if (g_strDelivery === 'SEALED')
			{
				check(objState_a.sealedAssets === 0, 'nothing sealed has been fetched yet (no style sheet of the page\'s)', String(objState_a.sealedAssets));
				check(objState_a.card && objState_a.cardStyled && !objState_a.inTerminal, 'before the shell exists it is a card over the page, styled by jsconnect\'s own embedded style', JSON.stringify(objState_a));
			}
			else
			{
				check(objState_a.inTerminal && !objState_a.card, 'with the shell in the page it is asked in the terminal, as lines right under its output (#ge-clioutput)', JSON.stringify(objState_a));
			}
			check(objState_a.slotDim, 'the key file slot is dimmed too', '');
			return objPage.click('.ge-jsconnectchoice .ge-psk').then(function() { return state(objPage); });
		}).then(function(objState_a)
		{
			check(objState_a.psk && !objState_a.keysDim && !objState_a.fileDim && !objState_a.connectDim, 'Pre-shared key chosen: the key boxes, the key file and Connect can be used', JSON.stringify(objState_a));
			return objPage.fill('.ge-jsconnectchoice .ge-key1', arrOffice[0]).then(function() { return objPage.fill('.ge-jsconnectchoice .ge-key2', arrOffice[1].slice(0, 50)); }).then(function() { return objPage.fill('.ge-jsconnectchoice .ge-key3', arrOffice[2]); }).then(function() { return objPage.click('.ge-jsconnectchoice .ge-connect'); }).then(function() { return state(objPage); });
		}).then(function(objState_a)
		{
			check(objState_a.shown && (objState_a.error.indexOf('Key 2 is not 54 base-62 characters') === 0), 'a key that is too short is said so, and the form stays', objState_a.error);
			return objPage.fill('.ge-jsconnectchoice .ge-key1', arrStranger[0]).then(function() { return objPage.fill('.ge-jsconnectchoice .ge-key2', arrStranger[1]); }).then(function() { return objPage.fill('.ge-jsconnectchoice .ge-key3', arrStranger[2]); }).then(function() { return objPage.click('.ge-jsconnectchoice .ge-connect'); }).then(function() { return objPage.waitForFunction(function() { var objE = document.querySelector('.ge-jsconnectchoice .ge-error'); return objE && (objE.textContent.length > 0); }, null, { timeout: 30000 }); }).then(function() { return state(objPage); }, function() { return state(objPage); });
		}).then(function(objState_a)
		{
			check(objState_a.shown && (objState_a.error.indexOf('not this server\'s pre-shared key') > 0) && !objState_a.dh && !objState_a.psk, 'a key other than the server\'s does not open the session: the choice comes back, saying why', objState_a.error);
			return objPage.click('.ge-jsconnectchoice .ge-psk').then(function() { return objPage.setInputFiles('.ge-jsconnectchoice .ge-keyfile', strKeyFile); }).then(function() { return objPage.waitForFunction(function(strKey_a) { var objE = document.querySelector('.ge-jsconnectchoice .ge-key1'); return objE && (objE.value === strKey_a); }, arrOffice[0], { timeout: 10000 }).then(function() { return true; }, function() { return false; }); });
		}).then(function(blnFilled_a)
		{
			return objPage.evaluate(function() { return [1, 2, 3].map(function(intI_a) { return document.querySelector('.ge-jsconnectchoice .ge-key' + intI_a).value; }); }).then(function(arrValues_a)
			{
				check(blnFilled_a && (arrValues_a.join(',') === arrOffice.join(',')), 'a key file browsed to fills the three boxes', arrValues_a.join(',').slice(0, 80));
				return objPage.screenshot({ path: path.join(os.tmpdir(), 'jsconnect-choice.png') });
			});
		}).then(function()
		{
			return objPage.click('.ge-jsconnectchoice .ge-connect').then(function() { return (g_strDelivery === 'SEALED') ? objPage.waitForSelector('#ge-clioutput .ge-loadprogress', { state: 'attached', timeout: 60000 }).then(function() { return objPage.evaluate(function() { return { stub: !!document.getElementById('ge-stub'), text: document.querySelector('#ge-clioutput .ge-loadprogress').textContent }; }); }, function() { return null; }) : null; }).then(function(objProgress_a)
			{
				if (g_strDelivery === 'SEALED')
				{
					check((objProgress_a !== null) && !objProgress_a.stub && (objProgress_a.text.indexOf('Fetching assets') === 0), 'once the body is in, the loading progress is a line of the terminal (#ge-clioutput .ge-loadprogress) and the stub\'s line above the page is gone', JSON.stringify(objProgress_a));
				}
				return loaded(objPage);
			}).then(function(blnLoaded_a)
			{
				return objPage.evaluate(function() { return Array.prototype.map.call(document.querySelectorAll('.ge-loadprogress, .ge-jsconnectchoice'), function(objE_a) { return objE_a.className + ':' + objE_a.textContent.slice(0, 60); }).join(' | '); }).then(function(strLeft_a) { return { loaded: blnLoaded_a, left: strLeft_a }; });
			});
		}).then(function(objLoaded_a)
		{
			var blnLoaded_a = objLoaded_a.loaded;

			check(blnLoaded_a, 'the server\'s key connects, the form goes and the page\'s assets arrive', '');
			check(objLoaded_a.left === '', 'no progress line and no choice left in the page once it is done', String(objLoaded_a.left));
			check(arrErrors.length === 0, 'no script errors', arrErrors.join(' | ').slice(0, 300));
			return objPage.close();
		}).then(function()
		{
			console.log('Diffie-Hellman');
			return open();
		}).then(function(objOpened_a)
		{
			objPage = objOpened_a.page;
			arrErrors = objOpened_a.errors;
			return objPage.waitForSelector('.ge-jsconnectchoice', { timeout: 30000 }).then(function() { return objPage.click('.ge-jsconnectchoice .ge-dh'); }).then(function() { return state(objPage); });
		}).then(function(objState_a)
		{
			check(objState_a.dh && objState_a.keysDim && objState_a.fileDim && !objState_a.connectDim, 'Diffie-Hellman chosen: the keys dimmed, Connect can be used', JSON.stringify(objState_a));
			return objPage.click('.ge-jsconnectchoice .ge-connect').then(function() { return loaded(objPage); });
		}).then(function(blnLoaded_a)
		{
			check(blnLoaded_a, 'Diffie-Hellman connects and the page loads', '');
			check(arrErrors.length === 0, 'no script errors', arrErrors.join(' | ').slice(0, 300));
			return objPage.close();
		}).then(function()
		{
			console.log('Diffie-Hellman only');
			envSet('JSCONNECTPSK', 'FALSE');
			return open();
		}).then(function(objOpened_a)
		{
			objPage = objOpened_a.page;
			arrErrors = objOpened_a.errors;
			return loaded(objPage).then(function(blnLoaded_a) { return state(objPage).then(function(objState_a) { return { loaded: blnLoaded_a, state: objState_a }; }); });
		}).then(function(objResult_a)
		{
			check(objResult_a.loaded && !objResult_a.state.shown, 'a server offering Diffie-Hellman only asks nothing and connects as before', '');
			check(arrErrors.length === 0, 'no script errors', arrErrors.join(' | ').slice(0, 300));
			try { fs.unlinkSync(strKeyFile); } catch (objError) { }
			finish();
		}).catch(function(objError_a)
		{
			check(false, 'the run', String(objError_a && objError_a.stack ? objError_a.stack : objError_a));
			finish();
		});
	}, 1500);
}

main();
