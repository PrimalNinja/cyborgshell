// on-screen keyboard tests: the keyboard block of the desktop source, in a DOM (jsdom) with the page's jQuery
// usage: node test-keyboard.js <repository dir>      needs jsdom (NODE_PATH)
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

function finish()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
	setTimeout(function() { process.exit(process.exitCode); }, 50);
}

console.log('Keyboard');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strDesktop = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var objWindow = null;
	var strSource = '';
	var arrDone = [];
	var arrCancelled = [];
	var objAnna = null;

	function between(strFrom_a, strTo_a)
	{
		var intStart = strSource.indexOf(strFrom_a);

		return strSource.substring(intStart, strSource.indexOf(strTo_a, intStart));
	}

	function press(strUserID_a, strKey_a)
	{
		var objKey = objWindow.document.querySelector('#ge-keyboard-' + strUserID_a + ' .ge-keyboard-key[data-key="' + strKey_a + '"]');
		var objEvent = new objWindow.Event('pointerdown', { bubbles: true, cancelable: true });

		objKey.dispatchEvent(objEvent);
		return objKey;
	}

	function release(strUserID_a)
	{
		objWindow.document.getElementById('ge-keyboard-' + strUserID_a).dispatchEvent(new objWindow.Event('pointerup', { bubbles: true }));
	}

	function screenText(strUserID_a)
	{
		return objWindow.document.querySelector('#ge-keyboard-' + strUserID_a + ' .ge-keyboard-text').textContent;
	}

	if (!g_fs.existsSync(strDesktop))
	{
		console.log('  (desktop source not here, keyboard not tested)');
		finish();
	}
	else
	{
		objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="ge-label-anna" class="gs-space-label ge-space-label">Anna (v)</div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
		Object.defineProperty(objWindow, 'innerWidth', { value: 1920, configurable: true });
		Object.defineProperty(objWindow, 'innerHeight', { value: 1080, configurable: true });
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
		strSource = g_fs.readFileSync(strDesktop, 'utf8').replace(/\r\n/g, '\n');
		objWindow.__users = [
			{ id: 'root', name: 'Root', orientation: '^', space: { left: 0, top: 1000, width: 960, height: 80 } },
			{ id: 'anna', name: 'Anna', orientation: 'v', space: { left: 960, top: 0, width: 960, height: 80 } },
			{ id: 'ben', name: 'Ben', orientation: '>', space: { left: 0, top: 80, width: 80, height: 920 } }
		];
		objWindow.__renders = 0;
		objWindow.eval('var element = function(x_a) { return $(x_a); };' +
			'var api = { desktop: { isFunction: function(f) { return typeof f === "function"; } } };' +
			'var m_objThis = { findUserByID: function(s) { var r = null; window.__users.forEach(function(u) { if (u.id === s) { r = u; } }); return r; }, calculateSpaceForUser: function(s) { return m_objThis.findUserByID(s).space; } };' +
			'function findRootUser() { return window.__users[0]; }' +
			'function renderUsers() { window.__renders++; }' +
			between('\tfunction escapeHTML(', '\n\tfunction findRootUser(') + '\n' +
			between('\tfunction str_replace(', '\n\tfunction ') + '\n' +
			between('\tfunction getRotationByOrientation(', '\n\tfunction ') + '\n' +
			between('\t// ---- on-screen keyboard', '\t// ---- end of on-screen keyboard') +
			'\nwindow.api = api; window.bind_NameLabelsC = bind_NameLabelsC; window.closeKeyboards = closeKeyboards;');

		// opening at Anna's seat (she sits at the top, facing down)
		objAnna = objWindow.api.desktop.openKeyboard({ userID: 'anna', prompt: 'Your name', done: function(s_a) { arrDone.push(s_a); }, cancel: function() { arrCancelled.push('anna'); } });
		var objElement = objWindow.document.getElementById('ge-keyboard-anna');
		check(objElement !== null && /rotate\(3\.14/.test(objElement.style.transform) && parseFloat(objElement.style.top) < 540 && parseFloat(objElement.style.left) > 960,
			'opens facing its user, just inside their edge', objElement ? objElement.style.cssText.substring(0, 160) : 'none');
		check(objWindow.document.querySelector('#ge-keyboard-anna .ge-keyboard-prompt').textContent === 'Your name' && screenText('anna') === '' && objWindow.document.querySelector('#ge-keyboard-anna .ge-keyboard-cursor') !== null,
			'the 2 line screen: the prompt, then the text with its cursor', '');

		// typing: the first letter starts upper case
		press('anna', 'a'); press('anna', 'n'); press('anna', 'n'); press('anna', 'a');
		check(screenText('anna') === 'Anna' && objAnna.getText() === 'Anna', 'typing shows on the screen, the first letter capitalised', screenText('anna'));
		press('anna', 'back');
		check(screenText('anna') === 'Ann', 'backspace', screenText('anna'));
		press('anna', 'space');
		press('anna', 'symbols');
		check(objWindow.document.querySelector('#ge-keyboard-anna .ge-keyboard-key[data-key="!"]') !== null, 'the symbols page', '');
		press('anna', '!');
		press('anna', 'letters');
		press('anna', 'shift');
		press('anna', 'k');
		check(screenText('anna') === 'Ann !K', 'space, symbols, and shift for a capital', JSON.stringify(screenText('anna')));

		// another seat types at the same time
		objWindow.api.desktop.openKeyboard({ userID: 'ben', prompt: 'Your name', text: 'Be', done: function(s_a) { arrDone.push(s_a); } });
		press('ben', 'n');
		press('anna', 'back');
		check(screenText('ben') === 'Ben' && screenText('anna') === 'Ann !' && /rotate\(1\.57/.test(objWindow.document.getElementById('ge-keyboard-ben').style.transform) && parseFloat(objWindow.document.getElementById('ge-keyboard-ben').style.left) < 960,
			'two seats type at once, each keyboard facing its own user', screenText('ben') + ' / ' + screenText('anna'));

		// done
		press('ben', 'done');
		check(arrDone[0] === 'Ben' && objWindow.document.getElementById('ge-keyboard-ben') === null, 'Done hands back the text and closes', JSON.stringify(arrDone));

		// cancel; opening again at a seat replaces the old keyboard
		objWindow.api.desktop.openKeyboard({ userID: 'anna', prompt: 'Again' });
		check(arrCancelled.length === 1 && objWindow.document.querySelectorAll('.ge-keyboard').length === 1 && objWindow.document.querySelector('#ge-keyboard-anna .ge-keyboard-prompt').textContent === 'Again',
			'one keyboard per seat: opening again replaces it', arrCancelled.length + ' cancelled, ' + objWindow.document.querySelectorAll('.ge-keyboard').length + ' open');

		// the length limit
		for (var intI = 0; intI < 30; intI++)
		{
			press('anna', 'x');
		}
		check(screenText('anna').length <= 26 && objWindow.api.desktop.openKeyboard !== null, 'it stops at the length limit (24 by default)', screenText('anna').length + ' shown');
		press('anna', 'cancel');
		check(objWindow.document.querySelectorAll('.ge-keyboard').length === 0, 'Cancel closes it', '');

		// backspace repeats while held
		objWindow.api.desktop.openKeyboard({ userID: 'root', text: 'abcdefghij' });
		press('root', 'back');
		setTimeout(function()
		{
			release('root');
			var strAfter = screenText('root');
			check(strAfter.length < 8, 'holding backspace keeps deleting', JSON.stringify(strAfter));
			setTimeout(function()
			{
				check(screenText('root') === strAfter, 'letting go stops it', JSON.stringify(screenText('root')));
				objWindow.closeKeyboards();

				// tap your name at your seat to type it in
				objWindow.bind_NameLabelsC();
				objWindow.document.getElementById('ge-label-anna').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
				check(objWindow.document.querySelector('#ge-keyboard-anna .ge-keyboard-prompt').textContent === 'Your name' && screenText('anna') === 'Anna', 'tapping your name label opens the keyboard with your name in it', screenText('anna'));
				press('anna', 'back'); press('anna', 'back'); press('anna', 'back'); press('anna', 'back');
				press('anna', 'shift'); press('anna', 'z'); press('anna', 'o'); press('anna', 'e');
				press('anna', 'done');
				check(objWindow.__users[1].name === 'Zoe' && objWindow.document.getElementById('ge-label-anna').textContent === 'Zoe (v)' && objWindow.__renders === 1, 'Done renames you: your label shows your name', objWindow.__users[1].name + ' / ' + objWindow.document.getElementById('ge-label-anna').textContent);

				// Take keyboard: the button on the on-screen keyboard routes the physical keyboard's keys into it
				// CLAUDE FUCKUP NEXT LINE: a self-running function
				(function()
				{
					var arrTaken = [];

					function key(strKey_a)
					{
						var objEvent = new objWindow.KeyboardEvent('keydown', { key: strKey_a, bubbles: true, cancelable: true });
						objWindow.document.dispatchEvent(objEvent);
						return objEvent.defaultPrevented;
					}

					objWindow.api.desktop.openKeyboard({ userID: 'anna', prompt: 'Take', done: function(s_a) { arrTaken.push(s_a); } });
					objWindow.api.desktop.openKeyboard({ userID: 'ben', prompt: 'Take', done: function(s_a) { arrTaken.push('ben:' + s_a); } });
					check(!key('x') && screenText('anna') === '', 'physical keys do nothing to an on-screen keyboard that has not taken the keyboard', screenText('anna'));
					press('anna', 'take');
					key('H'); key('i'); key('!'); key('x'); key('Backspace');
					check(screenText('anna') === 'Hi!' && key('z') && screenText('anna') === 'Hi!z', 'Take keyboard: typed keys, shift as typed and Backspace go into that keyboard, and are kept from the page', screenText('anna'));
					press('ben', 'take');
					key('B');
					check(screenText('anna') === 'Hi!z' && screenText('ben') === 'B', 'Take keyboard pressed on another keyboard moves the physical keyboard there (only one holds it)', screenText('anna') + ' / ' + screenText('ben'));
					key('Enter');
					check(arrTaken[0] === 'ben:B' && objWindow.document.getElementById('ge-keyboard-ben') === null, 'Enter is Done on the keyboard holding it; closing releases it', JSON.stringify(arrTaken));
					check(!key('q') && screenText('anna') === 'Hi!z', 'nobody holds the physical keyboard after that: keys are left to the page again', screenText('anna'));
					press('anna', 'cancel');
				})();

				finish();
			}, 200);
		}, 800);
	}
})();
