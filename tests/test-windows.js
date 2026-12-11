// windows: dragged partly off any edge (a sliver always stays), and brought fully back by bringFormIntoView
// usage: node test-windows.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Windows');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strFile = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js');
	var strSource = '';
	var objWindow = null;
	var objForm = null;
	var objPos = null;
	var blnTurned = false;

	function between(strFrom_a, strTo_a)
	{
		return strSource.substring(strSource.indexOf(strFrom_a), strSource.indexOf(strTo_a));
	}

	function rect()
	{
		var fltLeft = parseFloat(objForm.style.left);
		var fltTop = parseFloat(objForm.style.top);
		var fltW = 800;
		var fltH = 500;
		var objR = null;

		// turned 90 degrees about its centre: on the screen it is 500 wide and 800 tall
		if (blnTurned)
		{
			objR = { left: fltLeft + (fltW - fltH) / 2, top: fltTop - (fltW - fltH) / 2, width: fltH, height: fltW };
		}
		else
		{
			objR = { left: fltLeft, top: fltTop, width: fltW, height: fltH };
		}
		objR.right = objR.left + objR.width;
		objR.bottom = objR.top + objR.height;

		return objR;
	}

	if (!g_fs.existsSync(strFile))
	{
		console.log('  (desktop source not here, windows not tested)');
	}
	else
	{
		strSource = g_fs.readFileSync(strFile, 'utf8').replace(/\r\n/g, '\n');
		objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="W1" style="position: absolute; left: 100px; top: 100px; width: 800px; height: 500px;"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
		Object.defineProperty(objWindow, 'innerWidth', { value: 1920 });
		Object.defineProperty(objWindow, 'innerHeight', { value: 1080 });
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
		objWindow.eval('var api = { toolbarFit: function() { }, desktop: { toolbarFit: function() { }, element: function(x_a) { return $(x_a); } } };\n' +
			between('    function applyBoundsChecking(', '\tfunction callFormEvent(') +
			'\nwindow.applyBoundsChecking = applyBoundsChecking; window.bringFormIntoView = bringFormIntoView;');
		objWindow.$.fn.width = function() { return (this[0] === objWindow) ? 1920 : 0; };
		objWindow.$.fn.height = function() { return (this[0] === objWindow) ? 1080 : 0; };
		objForm = objWindow.document.getElementById('W1');
		objForm.getBoundingClientRect = rect;

		objPos = { left: -5000, top: -5000 };
		objWindow.applyBoundsChecking(objPos, { width: 800, height: 500 });
		check(objPos.left === 60 - 800 && objPos.top === 60 - 500, 'windows: drag one off the top left and a sliver of it stays on the screen', JSON.stringify(objPos));
		objPos = { left: 5000, top: 5000 };
		objWindow.applyBoundsChecking(objPos, { width: 800, height: 500 });
		check(objPos.left === 1920 - 60 && objPos.top === 1080 - 60, 'windows: and off the bottom right too', JSON.stringify(objPos));
		objPos = { left: -300, top: 700 };
		objWindow.applyBoundsChecking(objPos, { width: 800, height: 500 });
		check(objPos.left === -300 && objPos.top === 700, 'windows: partly off the edge is allowed (out of the way)', JSON.stringify(objPos));

		objForm.style.left = '-740px'; objForm.style.top = '-440px';
		objWindow.bringFormIntoView('W1');
		check(rect().left === 20 && rect().top === 20, 'windows: double-tap brings one off the top left fully back', JSON.stringify(rect()));
		objForm.style.left = '1860px'; objForm.style.top = '1020px';
		objWindow.bringFormIntoView('W1');
		check(rect().right === 1900 && rect().bottom === 1060, 'windows: and one off the bottom right (title bar out of reach)', JSON.stringify(rect()));
		objForm.style.left = '300px'; objForm.style.top = '200px';
		objWindow.bringFormIntoView('W1');
		check(objForm.style.left === '300px' && objForm.style.top === '200px', 'windows: one already on the screen stays where it is', objForm.style.left + ',' + objForm.style.top);

		// dragging a turned window (800 x 500, seen as 500 x 800): the sliver is of what's seen
		objPos = { left: 5000, top: -5000 };
		objWindow.applyBoundsChecking(objPos, { width: 500, height: 800, offsetX: 150, offsetY: -150 });
		check(objPos.left + 150 === 1920 - 60 && objPos.top - 150 === 60 - 800, 'windows: a turned window dragged off keeps a sliver of what\'s seen', JSON.stringify(objPos));

		blnTurned = true;
		objForm.style.left = '1700px'; objForm.style.top = '600px';
		objWindow.bringFormIntoView('W1');
		check(rect().left >= 20 && rect().right <= 1900 && rect().top >= 20 && rect().bottom <= 1060, 'windows: a side seat\'s window (turned 90 degrees) comes fully back too', JSON.stringify(rect()));
	}
	// a window just opened comes in front, even of one brought forward since (the library, say)
	if (strSource.length > 0)
	{
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function()
		{
			var objW = new JSDOM('<!DOCTYPE html><html><body><div id="ge-clidesktop"><div id="A" class="gs-form ge-form" style="z-index: 5001;"></div><div id="L" class="gs-form ge-form" style="z-index: 5001;"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
			var strFront = strSource.substring(strSource.indexOf('\t\tapi.desktop.bringFormToFront = function(strFormID_a)'));
			var intAt = strSource.indexOf("api.desktop.element('#ge-clidesktop').append(objForm);");

			strFront = strFront.substring(0, strFront.indexOf('\n\t\t};') + 5);
			objW.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
			objW.eval('var api = { toolbarFit: function() { }, desktop: { toolbarFit: function() { }, element: function(x_a) { return $(x_a); } } };\n' + strFront);
			objW.api.desktop.bringFormToFront('L');
			objW.$('#ge-clidesktop').append('<div id="P" class="gs-form ge-form" style="z-index: 5001;"></div>');
			objW.api.desktop.bringFormToFront('P');
			check(parseInt(objW.document.getElementById('P').style.zIndex, 10) > parseInt(objW.document.getElementById('L').style.zIndex, 10) && parseInt(objW.document.getElementById('L').style.zIndex, 10) > parseInt(objW.document.getElementById('A').style.zIndex, 10), 'windows: a window just opened is in front, even of one brought forward (the others keep their order)', ['A', 'L', 'P'].map(function(s_a) { return s_a + objW.document.getElementById(s_a).style.zIndex; }).join(' '));
			check((intAt > 0) && (strSource.indexOf('api.desktop.bringFormToFront(strFormID);', intAt) - intAt < 200), 'windows: opening a window brings it forward straight after it joins the page', '');
		})();
	}
	// ---- the whole desktop API starting as the desktop starts it: api.desktop there, but nothing of the API's own yet
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var strError = '';

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval('var api = { desktop: { users: [], forms: [], applications: [] }, print: function() {}, isFunction: function(f_a) { return typeof f_a === "function"; } };');
	try
	{
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js'), 'utf8') + '\nwindow.__desktopAPI = new DesktopAPI({}); window.__desktopAPI.initialise();');
	}
	catch (objError_a)
	{
		strError = objError_a.message;
	}
	check(strError === '' && typeof objWindow.api.desktop.element === 'function', 'start: the whole desktop API starts as the desktop starts it (initialise runs through)', strError);
	check(objWindow.$._data(objWindow.document, 'events') && objWindow.$._data(objWindow.document, 'events').keydown && objWindow.$._data(objWindow.document, 'events').keydown.some(function(o_a) { return o_a.namespace === 'gecloseform'; }), 'start: Esc is listened for once it has started', '');
})();

// ---- Esc closes the front window (if it may close); the double square: almost full screen and back
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strSource = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js'), 'utf8').replace(/\r\n/g, '\n');
	var objWindow = new JSDOM('<!DOCTYPE html><html><body>' +
		'<div id="dockroot"></div><div id="dockleft"></div>' +
		'<div id="A1" class="ge-form" style="position: absolute; left: 300px; top: 200px; width: 600px; height: 400px; z-index: 5001;"></div>' +
		'<div id="A2" class="ge-form" style="position: absolute; left: 400px; top: 300px; width: 500px; height: 300px; z-index: 5003; transform: rotate(1.5707963rad);"></div>' +
		'</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var arrResized = [];
	var arrClosed = [];
	var objEvent = null;

	// from one marker to the next marker after it
	function between(strFrom_a, strTo_a)
	{
		var intFrom = strSource.indexOf(strFrom_a);

		return strSource.substring(intFrom, strSource.indexOf(strTo_a, intFrom + 1));
	}

	function size(strID_a)
	{
		var objE = objWindow.document.getElementById(strID_a);

		return { left: parseFloat(objE.style.left), top: parseFloat(objE.style.top), width: parseFloat(objE.style.width), height: parseFloat(objE.style.height) };
	}

	function key(strKey_a)
	{
		var objE = new objWindow.KeyboardEvent('keydown', { key: strKey_a, bubbles: true, cancelable: true });

		objWindow.document.dispatchEvent(objE);

		return objE;
	}

	Object.defineProperty(objWindow, 'innerWidth', { value: 1920 });
	Object.defineProperty(objWindow, 'innerHeight', { value: 1080 });
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	// Root's taskbar along the bottom (80 tall), someone's dock down the left (60 wide)
	objWindow.document.getElementById('dockroot').getBoundingClientRect = function() { return { left: 0, top: 1000, right: 1920, bottom: 1080, width: 1920, height: 80 }; };
	objWindow.document.getElementById('dockleft').getBoundingClientRect = function() { return { left: 0, top: 300, right: 60, bottom: 700, width: 60, height: 400 }; };
	objWindow.__resized = arrResized;
	objWindow.__closed = arrClosed;
	objWindow.eval('var api = { toolbarFit: function() { }, desktop: { toolbarFit: function() { }, element: function(x_a, y_a) { return y_a ? $(x_a).find(y_a) : $(x_a); }, users: [{ id: "root", spaceID: "dockroot" }, { id: "u1", spaceID: "dockleft" }],' +
		' forms: [{ formID: "A1", closable: true, formInstance: { Form_onResize: function(w, h) { window.__resized.push(["A1", w, h]); } } }, { formID: "A2", closable: true, formInstance: { Form_onResize: function(w, h) { window.__resized.push(["A2", w, h]); } } }] } };\n' +
		'function closeForm(strFormID_a, blnForce_a) { window.__closed.push([strFormID_a, blnForce_a]); }\n' +
		between('\tfunction getCurrentRotation(', '\n\t}\n') + '\n\t}\n' +
		between('\t// whether an on-screen keyboard is up', '\tfunction registerApplication(') +
		between('\t\t// Esc closes the window at the front', '\t\tapi.desktop.every = function(') +
		'\nwindow.toggleFormSize = toggleFormSize; window.freeArea = freeArea;');

	// the double square: only on resizable windows, left of the X in the window's bar
	check(/if \(blnResizable\)\s*\{\s*strZoom = '<button type="button" class="ge-zoombutton/.test(strSource) && /strZoom \+ strClosable \+ '<\/span>'/.test(strSource), 'zoom: the double square is on resizable windows, to the left of the X', '');

	// Esc: the front window (A2, above A1), through closeForm (which asks Form_canClose, as the X does)
	objEvent = key('Escape');
	check(arrClosed.length === 1 && arrClosed[0][0] === 'A2' && arrClosed[0][1] === false && objEvent.defaultPrevented, 'esc: closes the window at the front - asked as its X asks (Form_canClose)', JSON.stringify(arrClosed));
	objWindow.$('body').append('<div class="gs-keyboard ge-keyboard" style="display: block;">keys</div>');
	key('Escape');
	objWindow.$('.ge-keyboard').remove();
	check(arrClosed.length === 1, 'esc: not while an on-screen keyboard is up', JSON.stringify(arrClosed));
	objWindow.$(objWindow.document).one('keydown', function(e_a) { e_a.preventDefault(); });
	objWindow.$('#A1').one('keydown', function() {});
	objEvent = new objWindow.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
	objEvent.preventDefault();
	objWindow.document.dispatchEvent(objEvent);
	check(arrClosed.length === 1, 'esc: not when something on the page has used it already', JSON.stringify(arrClosed));

	// the double square: the screen less the docks and a margin, centred there; told its size; and back again
	var objArea = objWindow.freeArea();
	check(objArea.left === 70 && objArea.top === 10 && objArea.width === 1920 - 60 - 20 && objArea.height === 1080 - 80 - 20, 'zoom: almost full screen is the screen less the docks (bottom taskbar, a dock on the left) and a margin', JSON.stringify(objArea));
	objWindow.toggleFormSize('A1');
	var objBig = size('A1');
	check(objBig.width === 1840 && objBig.height === 980 && objBig.left === 70 && objBig.top === 10 && objWindow.$('#A1').hasClass('ge-zoomed'), 'zoom: the double square makes a window almost full screen', JSON.stringify(objBig));
	check(arrResized.length === 1 && arrResized[0][0] === 'A1' && arrResized[0][1] === 1840 && arrResized[0][2] === 980, 'zoom: the form is told its new size (Form_onResize)', JSON.stringify(arrResized));
	objWindow.toggleFormSize('A1');
	var objBack = size('A1');
	check(objBack.left === 300 && objBack.top === 200 && objBack.width === 600 && objBack.height === 400 && !objWindow.$('#A1').hasClass('ge-zoomed') && arrResized.length === 2 && arrResized[1][1] === 600 && arrResized[1][2] === 400, 'zoom: again, and it\'s back as it was (size and place), the form told again', JSON.stringify(objBack));
	// a window facing a side of the table: as long as the free area is tall, as deep as it is wide - filling it on screen
	objWindow.toggleFormSize('A2');
	var objSide = size('A2');
	check(objSide.width === 980 && objSide.height === 1840 && Math.abs((objSide.left + objSide.width / 2) - (70 + 1840 / 2)) < 0.01 && Math.abs((objSide.top + objSide.height / 2) - (10 + 980 / 2)) < 0.01, 'zoom: a window facing a side fills the screen as it\'s turned (its width down the screen), centred', JSON.stringify(objSide));
})();

// a new window's size: the form's own, with the screen as its ceiling (a phone)
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strSource = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js'), 'utf8').replace(/\r\n/g, '\n');
	var strFunction = strSource.substring(strSource.indexOf('\tfunction getWindowSize(objFormInstance_a)'), strSource.indexOf('\tfunction positionFormForUser('));
	var objScreen = { width: 1300, height: 900 };
	var api = { desktop: { element: function() { return { width: function() { return objScreen.width; }, height: function() { return objScreen.height; } }; }, isFunction: function(fn_a) { return typeof fn_a === 'function'; } } };
	var DEFAULTWINDOWWIDTH = 400;
	var DEFAULTWINDOWHEIGHT = 300;
	var MINWINDOWWIDTH = 400;
	var MINWINDOWHEIGHT = 300;
	var window = {};
	var fnSize = null;
	var objAsks = { Form_getWindowSize: function() { return { width: 900, height: 680 }; } };
	var objSize = null;

	eval('fnSize = ' + strFunction.replace(/^\tfunction getWindowSize/, 'function'));
	objSize = fnSize(objAsks);
	check(objSize.width === 900 && objSize.height === 680, 'a window opens the size its form asks for where the screen has the room', JSON.stringify(objSize));
	objScreen = { width: 390, height: 800 };
	objSize = fnSize(objAsks);
	check(objSize.width === 374 && objSize.height === 640, 'on a phone the screen is the ceiling: no wider than the screen, no taller than the room between the docks', JSON.stringify(objSize));
	objSize = fnSize({});
	check(objSize.width === 374 && objSize.height === 560, 'and a form that asks for nothing is held to it too', JSON.stringify(objSize));
	objSize = fnSize({ Form_getWindowSize: function() { return { width: Math.round(390 * 0.6), height: Math.round(800 * 0.6) }; } });
	check(objSize.width === 374 && objSize.height === 480, 'a form that asks for a share of a phone\'s screen gets the width of the screen (the least a window is, held to the screen)', JSON.stringify(objSize));
	objScreen = { width: 1300, height: 900 };
	objSize = fnSize({ Form_getWindowSize: function() { return { width: 320, height: 200 }; } });
	check(objSize.width === 400 && objSize.height === 300, 'a form that asks for less than the least window gets the least, as before', JSON.stringify(objSize));
	check(/var intMinWidth = Math\.min\(MINWINDOWWIDTH, objWindowSize\.width\);/.test(strSource) && /min-width: ' \+ intMinWidth \+ 'px; min-height: ' \+ intMinHeight \+ 'px;/.test(strSource) && /minWidth: intMinWidth,\n\t*minHeight: intMinHeight,/.test(strSource), 'the least a window may be made is no more than it opens at (400 x 300 would push a phone\'s window off the screen)', '');
	check(/intLeft = Math\.max\(Math\.min\(20, \(intScreenWidth - intWindowWidth\) \/ 2\), Math\.min\(intLeft, intScreenWidth - intWindowWidth - 20\)\);/.test(strSource), 'a window as wide as the screen allows sits in the middle of it', '');
})();

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
