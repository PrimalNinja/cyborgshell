// the root launcher (the Applications pane): its tiles, headings and what each opens, in a DOM (jsdom)
// usage: node test-launcher.js <repository dir>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function createWindow()
{
	var objDOM = new JSDOM('<!DOCTYPE html><html><body><div id="space-anna"></div><div id="space-ben"></div><div id="ge-clidesktop">' +
		'<div id="F1"><div class="ge-formbody"></div></div><div id="F2"><div class="ge-formbody"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
	var objWindow = objDOM.window;

	objWindow.HTMLCanvasElement.prototype.getContext = function() { return null; };	// no drawing here; the game checks for a context
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	Object.defineProperty(objWindow.screen, 'width', { value: 1920, configurable: true });
	Object.defineProperty(objWindow.screen, 'height', { value: 1080, configurable: true });
	setRect(objWindow.document.getElementById('space-anna'), 312, 718, 400, 50);
	setRect(objWindow.document.getElementById('space-ben'), 312, 0, 400, 50);

	return objWindow;
}

function setRect(objElement_a, intLeft_a, intTop_a, intWidth_a, intHeight_a)
{
	objElement_a.getBoundingClientRect = function()
	{
		return { left: intLeft_a, top: intTop_a, width: intWidth_a, height: intHeight_a, right: intLeft_a + intWidth_a, bottom: intTop_a + intHeight_a };
	};
}

function pointer(objWindow_a, objTarget_a, strType_a, intID_a, intX_a, intY_a, strPointerType_a)
{
	var objEvent = new objWindow_a.Event(strType_a, { bubbles: true, cancelable: true });
	objEvent.pointerId = intID_a;
	objEvent.pointerType = strPointerType_a || 'mouse';
	objEvent.clientX = intX_a;
	objEvent.clientY = intY_a;
	objTarget_a.dispatchEvent(objEvent);
}

console.log('the root launcher');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strDesktop = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var objWindow = null;
	var strSource = '';
	var arrOpened = [];
	var arrTiles = null;
	var objLauncher = null;

	function between(strFrom_a, strTo_a)
	{
		var intStart = strSource.indexOf(strFrom_a);

		return strSource.substring(intStart, strSource.indexOf(strTo_a, intStart));
	}

	if (!g_fs.existsSync(strDesktop))
	{
		console.log('  (desktop source not here, launcher not tested)');
	}
	else
	{
		objWindow = createWindow();
		strSource = g_fs.readFileSync(strDesktop, 'utf8').replace(/\r\n/g, '\n');
		objWindow.document.body.insertAdjacentHTML('beforeend', '<div id="appsicon"></div>');
		setRect(objWindow.document.getElementById('appsicon'), 490, 730, 32, 32);
		objWindow.__opened = arrOpened;
		objWindow.eval('var element = function(x_a) { return $(x_a); };' +
			'var api = { desktop: { openApplication: function(f, o, u, p) { window.__opened.push({ form: f, orientation: o, user: u, parameters: p }); } } };' +
			'function findRootUser() { return { id: "root1", orientation: "^" }; }' +
			'function getRotationByOrientation() { return 0; }' +
			'function createUserSpacePopup() { window.__opened.push({ action: "users" }); }' +
			'function shutdown() { window.__opened.push({ action: "shutdown" }); }' +
			'function exitDesktop() { window.__opened.push({ action: "shutdown" }); }' +
			'window.alert = function(s) { window.__opened.push({ action: "alert", text: s }); };' +
			'var m_objApplicationsIconRoot = $("#appsicon");' +
			between('\tvar m_strLauncherID', '\n\n\t// root\'s options pane') + '\n' +
			between('\t// the Application Builder: a window', '\n\t];') + '\n\t];\n' +
			between('\tfunction closeLauncher()', '\n\tfunction bind_') +
			'\nwindow.openLauncher = openLauncher; window.closeLauncher = closeLauncher; window.__available = m_objAvailable;');

		// a Cyborg NTS bundle's desktop (no games, demos or Tasker on d:): their tiles are not offered
		objWindow.openLauncher();
		arrTiles = objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile');
		check(arrTiles.length === 10 && Array.prototype.slice.call(arrTiles, 0, 5).map(function(o_a) { return o_a.textContent; }).join(',') === 'Instructions,Text Editor,Videos,Wiki,YouTube',
			'options pane: without the games, demos and Tasker on d: (a Cyborg NTS bundle) their tiles are not offered', arrTiles.length + ' tiles');
		objWindow.closeLauncher();
		objWindow.__available.games = true;
		objWindow.__available.demos = true;
		objWindow.__available.tasker = true;
		objWindow.__available.plaintext = true;
		objWindow.openLauncher();
		objLauncher = objWindow.document.getElementById('ge-applauncher');
		arrTiles = objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile');
		check(objLauncher !== null && arrTiles.length === 16 && Array.prototype.slice.call(arrTiles, 0, 11).map(function(o_a) { return o_a.textContent; }).join(',') === 'Instructions,Cubes,Demo,Game Setup,PlainText,Robot Battle,Tasker,Text Editor,Videos,Wiki,YouTube',
			'options pane: Applications opens the shell\'s own apps (the games, the demos and Tasker among them; the builder is a bundle of its own), Instructions pinned first then alphabetical', arrTiles.length + ' tiles: ' + Array.prototype.map.call(arrTiles, function(o_a) { return o_a.textContent; }).join(', '));
		check(objWindow.document.querySelector('#ge-applauncher .ge-applauncher-heading').textContent === 'System' && Array.prototype.slice.call(arrTiles, arrTiles.length - 5).map(function(o_a) { return o_a.textContent; }).join(',') === 'Config,Settings,Table Setup,Terminal,Exit',
			'options pane: root\'s config, settings, table setup, terminal and Exit are in it, under System, alphabetical with Exit pinned last', Array.prototype.map.call(arrTiles, function(o_a) { return o_a.textContent; }).join(', '));
		check(!Array.prototype.some.call(arrTiles, function(o_a) { return o_a.textContent === 'Application Builder'; }), 'options pane: no Application Builder for someone who hasn\'t got it (nor its Development heading)', '');
		objWindow.closeLauncher();
		objWindow.__available.builder = true;
		objWindow.openLauncher();
		var arrBuilderTiles = Array.prototype.filter.call(objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile'), function(o_a) { return o_a.textContent === 'Application Builder'; });
		var arrHeadings = Array.prototype.map.call(objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-heading'), function(o_a) { return o_a.textContent; });
		check(arrBuilderTiles.length === 1 && arrHeadings.join(',') === 'Development,System' && arrBuilderTiles[0].querySelector('svg'), 'options pane: the Application Builder (its own icon) under Development, for someone who has it', arrHeadings.join(','));
		objWindow.$(arrBuilderTiles[0]).trigger('click');
		check(arrOpened.length > 0 && arrOpened[arrOpened.length - 1].form === 'CyborgDesignerForm', 'options pane: its tile opens the Application Builder', JSON.stringify(arrOpened[arrOpened.length - 1]));
		objWindow.__available.builder = false;
		arrOpened.length = 0;	// (the checks below count what's opened from here)
		objWindow.closeLauncher();
		objWindow.openLauncher();
		arrTiles = objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile');
		check(parseFloat(objLauncher.style.top) < 730, 'launcher: it sits on the screen side of his Applications button', objLauncher.style.top);
		check(/repeat\(6, 104px\)/.test(objLauncher.style.gridTemplateColumns || objLauncher.getAttribute('style')), 'options pane: landscape, 6 across (eleven apps in two rows), System in one', objLauncher.getAttribute('style').substring(0, 220));
		arrTiles[0].dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		check(arrOpened.length === 1 && arrOpened[0].form === 'TextEditorForm' && arrOpened[0].parameters.reader === true && arrOpened[0].user === 'root1' && objWindow.document.getElementById('ge-applauncher') === null,
			'launcher: tapping a tile opens that app for root and closes the launcher', JSON.stringify(arrOpened));

		objWindow.openLauncher();
		setTimeout(function()
		{
			pointer(objWindow, objWindow.document.body, 'pointerdown', 9, 10, 10);
			check(objWindow.document.getElementById('ge-applauncher') === null, 'launcher: tapping anywhere else closes it', '');
			objWindow.openLauncher();
			Array.prototype.forEach.call(objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile'), function(o_a) { if (o_a.textContent === 'YouTube') { o_a.dispatchEvent(new objWindow.Event('click', { bubbles: true })); } });
			check(arrOpened[1].form === 'YouTubeForm' && Array.prototype.every.call(objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile'), function(o_a) { return ['Hello', 'JSON Form'].indexOf(o_a.textContent) === -1; }), 'launcher: YouTube opens; no Hello or JSON Form tiles', JSON.stringify(arrOpened[1]));
			['Table Setup', 'Terminal', 'Config', 'Settings', 'Exit'].forEach(function(strTitle_a)
			{
				var arrNow = null;
				objWindow.openLauncher();
				arrNow = objWindow.document.querySelectorAll('#ge-applauncher .ge-applauncher-tile');
				Array.prototype.forEach.call(arrNow, function(o_a) { if (o_a.textContent === strTitle_a) { o_a.dispatchEvent(new objWindow.Event('click', { bubbles: true })); } });
			});
			check(arrOpened[2].action === 'users' && arrOpened[3].form === 'CLIForm' && arrOpened[4].form === 'CSConfigForm' && arrOpened[5].form === 'SettingsForm' && arrOpened[6].action === 'shutdown',
				'options pane: each does its job (table setup popup, CLIForm, Config, the Settings form, Exit)', JSON.stringify(arrOpened.slice(2)));
			// the real exitDesktop, its three ways out (5 Dec): the host's exitShell after a yes; in a browser on a site with a
			// login gate the desktop shut down, the member logged out and the page loaded afresh (the gate); on any other site
			// the desktop shut down and the shell left as it is - never without the question, never a blank page
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objExitWindow = createWindow();
				var arrDone = [];
				var strExit = between('\tfunction exitDesktop()', '\n\tfunction shutdown()');
				objExitWindow.__done = arrDone;
				objExitWindow.eval('var g_blnYes = true; var g_objNative = null;' +
					'var api = { hostNative: function() { return g_objNative; }, serverCommand: function(s, c, cb) { window.__done.push({ action: "server " + s }); }, desktop: { dialogConfirm: function(s, cb) { window.__done.push({ action: "ask", text: s }); cb(g_blnYes); } } };' +
					'function doNothing() { } function shutdown() { window.__done.push({ action: "shutdown" }); }' +
					'window.close = function() { window.__done.push({ action: "close" }); };' +
					strExit + '\nwindow.exitDesktop = exitDesktop;');
				objExitWindow.exitDesktop();
				check(arrDone.map(function(o_a) { return o_a.action; }).join(',') === 'ask,shutdown' && !/about:blank|window\.close\(\)/.test(strExit), 'Exit in a browser, no login gate: asks, shuts the desktop down - back to the shell, no tab closed, no blank page', JSON.stringify(arrDone));
				arrDone.length = 0;
				objExitWindow.g_objCyborgShellConfig = { lockdown: { gate: true } };
				objExitWindow.exitDesktop();
				// (jsdom's location.reload cannot be stubbed - it is checked in the source)
				check(arrDone.map(function(o_a) { return o_a.action; }).join(',') === 'ask,shutdown,server logout' && /api\.serverCommand\('logout', '', function\(objResponse_a\)\n\t\t\t\t\{\n\t\t\t\t\twindow\.location\.reload\(\);/.test(strExit), 'Exit in a browser on a site with a login gate: asks, shuts the desktop down, logs the member out and loads the page afresh - the gate', JSON.stringify(arrDone));
				objExitWindow.g_objCyborgShellConfig = null;
				arrDone.length = 0;
				objExitWindow.eval('g_blnYes = false;');
				objExitWindow.exitDesktop();
				check(arrDone.length === 1 && arrDone[0].action === 'ask', 'Exit: a no leaves everything as it is', JSON.stringify(arrDone));
				arrDone.length = 0;
				objExitWindow.eval('g_blnYes = true; g_objNative = { exitShell: function() { window.__done.push({ action: "exitShell" }); } };');
				objExitWindow.exitDesktop();
				check(arrDone.map(function(o_a) { return o_a.action; }).join(',') === 'ask,exitShell', 'Exit under shell.exe: asks, then the host\'s exitShell (which clears, wipes and ends the process)', JSON.stringify(arrDone));
			})();
			finish();
		}, 20);
		return;
	}
	finish();
})();

function finish()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
	setTimeout(function() { process.exit(process.exitCode); }, 50);
}
