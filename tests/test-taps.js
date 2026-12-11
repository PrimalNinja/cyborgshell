// taps in the desktop's windows: each finger followed, so a tap works however many others are touching (the browser
// only makes a click of a touch that's alone); text fields focus, or open the table's keyboard when that's set
// usage: node test-taps.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Taps in windows');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strSource = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js'), 'utf8').replace(/\r\n/g, '\n');
	var strTaps = strSource.substring(strSource.indexOf('\t// ---- taps in windows'), strSource.indexOf('\t// how big a new window opens'));
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="W1" class="ge-form">' +
		'<button id="B1">Save</button><span id="S1">tile</span><input id="T1" type="text" placeholder="Name"><select id="L1"><option>a</option></select><div id="D1">plain</div>' +
		'</div><div id="W2" class="ge-form"><input id="T2" type="text" placeholder="Other"></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var intClicks = 0;
	var intSpan = 0;
	var arrKeyboards = [];
	var blnChanged = false;
	var objEvent = null;

	function touch(strType_a, intID_a, objTarget_a, intX_a, intY_a)
	{
		var objE = new objWindow.Event(strType_a, { bubbles: true, cancelable: true });

		Object.defineProperty(objE, 'changedTouches', { value: [{ identifier: intID_a, target: objTarget_a, clientX: intX_a, clientY: intY_a }] });
		objTarget_a.dispatchEvent(objE);

		return objE;
	}

	function q(s_a)
	{
		return objWindow.document.getElementById(s_a);
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.__keyboards = arrKeyboards;
	objWindow.eval('var api = { desktop: { element: function(x_a) { return $(x_a); }, isFunction: function(f_a) { return typeof f_a === "function"; }, openKeyboard: function(o_a) { window.__keyboards.push(o_a); }, users: [{ id: "u7", type: "root" }, { id: "u2", type: "participant" }] } };\n' + strTaps + '\nbindTaps($("#W1"), "u7");');
	objWindow.$('#B1').on('click', function() { intClicks++; });
	objWindow.$('#S1').on('click', function() { intSpan++; });
	objWindow.$('#T1').on('change', function() { blnChanged = true; });

	// someone else has a finger down the whole time (so the browser itself would make no clicks)
	touch('touchstart', 99, q('D1'), 300, 300);

	touch('touchstart', 1, q('B1'), 10, 10);
	objEvent = touch('touchend', 1, q('B1'), 12, 11);
	check(intClicks === 1 && objEvent.defaultPrevented, 'taps: a button is clicked by a tap while someone else is touching (once - the browser\'s own click held back)', intClicks + ' click(s), held back: ' + objEvent.defaultPrevented);

	touch('touchstart', 2, q('B1'), 10, 10);
	objEvent = touch('touchend', 2, q('B1'), 80, 10);
	check(intClicks === 1 && !objEvent.defaultPrevented, 'taps: a touch that moves is not a tap (no click)', intClicks + ' click(s)');

	touch('touchstart', 3, q('S1'), 10, 10);
	touch('touchend', 3, q('S1'), 10, 10);
	check(intSpan === 1, 'taps: anything with a click of its own (a tile, a span in a popup) is clicked too', intSpan + ' click(s)');

	// W1 is root's window (u7 is root): with the table keyboard off, the field just takes the focus - root types on
	// the physical keyboard
	touch('touchstart', 4, q('T1'), 10, 10);
	touch('touchend', 4, q('T1'), 10, 10);
	check(objWindow.document.activeElement === q('T1') && arrKeyboards.length === 0, 'taps: root\'s text field gets the focus (the table keyboard off): root has the physical keyboard', String(objWindow.document.activeElement && objWindow.document.activeElement.id));

	// a window for someone else (u2) always uses the on-screen keyboard, setting or no setting
	objWindow.eval('bindTaps($("#W2"), "u2");');
	touch('touchstart', 14, q('T2'), 10, 10);
	touch('touchend', 14, q('T2'), 10, 10);
	check(arrKeyboards.length === 1 && arrKeyboards[0].userID === 'u2', 'taps: another participant\'s text field always opens the table keyboard, facing them, whatever the setting', JSON.stringify(arrKeyboards[0] ? arrKeyboards[0].userID : null));
	arrKeyboards.length = 0;

	// Fred (u2) passes his window to root by dragging it to root's dock: it is held by root, still Fred's, and root
	// types into it on the physical keyboard; dragged back to Fred, his on-screen keyboard again
	objWindow.$('#W2').data('heldBy', 'u7');
	touch('touchstart', 15, q('T2'), 10, 10);
	touch('touchend', 15, q('T2'), 10, 10);
	check(objWindow.document.activeElement === q('T2') && arrKeyboards.length === 0, 'taps: Fred\'s window passed to root (dragged to root\'s dock) takes root\'s physical keyboard - no on-screen keyboard', String(objWindow.document.activeElement && objWindow.document.activeElement.id) + ' keyboards ' + arrKeyboards.length);
	objWindow.$('#W2').data('heldBy', 'u2');
	q('T2').blur();
	touch('touchstart', 16, q('T2'), 10, 10);
	touch('touchend', 16, q('T2'), 10, 10);
	check(arrKeyboards.length === 1 && arrKeyboards[0].userID === 'u2', 'taps: dragged back to Fred, his on-screen keyboard opens again', arrKeyboards.length + ' keyboards');
	arrKeyboards.length = 0;

	touch('touchstart', 5, q('L1'), 10, 10);
	touch('touchend', 5, q('L1'), 10, 10);
	check(objWindow.document.activeElement === q('L1'), 'taps: a drop-down gets the focus (and its list, where the browser can open it)', String(objWindow.document.activeElement && objWindow.document.activeElement.id));

	// the table keyboard on: a text field opens it, facing whoever the window is for; what's typed goes in
	objWindow.localStorage.setItem('cyborgshell-config-desktop', JSON.stringify({ formKeyboard: true }));
	q('T1').blur();
	touch('touchstart', 6, q('T1'), 10, 10);
	touch('touchend', 6, q('T1'), 10, 10);
	check(arrKeyboards.length === 1 && arrKeyboards[0].userID === 'u7' && arrKeyboards[0].prompt === 'Name' && objWindow.document.activeElement === q('T1'), 'taps: with the table keyboard set, root\'s text field opens it too, facing root, and keeps the focus - both keyboards work', JSON.stringify(arrKeyboards[0] ? { user: arrKeyboards[0].userID, prompt: arrKeyboards[0].prompt } : null));
	arrKeyboards[0].done('Robot night');
	check(q('T1').value === 'Robot night' && blnChanged, 'taps: what\'s typed on it goes into the field (as if typed there)', q('T1').value);

	// the window's own touch handling: only a touch that dragged it is kept from the browser
	check(/only a touch that was dragging the window is kept from the browser[\s\S]{0,200}preventDefault\(\);\s*objEvent_a\.stopPropagation\(\);\s*\}\s*\}\);/.test(strSource) && !/cleanupDrag\(\);\s*\}\s*\}\s*objEvent_a\.preventDefault\(\);/.test(strSource), 'windows: a touch is only kept from the browser when it dragged the window (buttons and lists inside get their taps)', '');

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
