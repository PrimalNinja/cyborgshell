// taskbars: double-click or double-tap the bar (not an icon) and it vanishes, then fades back in after 3 seconds
// usage: node test-taskbar.js <repository dir>      needs jsdom (NODE_PATH)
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
}

console.log('Taskbars');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strDesktop = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var strSource = '';
	var objWindow = null;
	var objBar = null;
	var objIcon = null;
	var objTitle = null;

	function tap(objTarget_a)
	{
		var objEvent = new objWindow.Event('touchend', { bubbles: true, cancelable: true });

		objEvent.changedTouches = [{ identifier: 1, clientX: 100, clientY: 100 }];
		objTarget_a.dispatchEvent(objEvent);
	}

	if (!g_fs.existsSync(strDesktop))
	{
		console.log('  (desktop source not here, taskbars not tested)');
		finish();
	}
	else
	{
		strSource = g_fs.readFileSync(strDesktop, 'utf8').replace(/\r\n/g, '\n');
		objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="ge-label-anna">Anna</div><div class="gs-user-space ge-user-space gs-user-space-glass" style="pointer-events: auto;"><div class="ge-empty" style="height: 40px;"></div><div class="gs-clidesktoptaskbar ge-clidesktoptaskbar"><span class="ge-title">Cyborg Desktop</span><div class="gs-clidesktoptaskbar-icon ge-clidesktoptaskbar-icon">*</div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
		objWindow.eval('var element = function(x_a) { return $(x_a); };\n' +
			strSource.substring(strSource.indexOf('\tfunction bind_TaskbarHideC('), strSource.indexOf('\tfunction createSimpleTaskbar(')) +
			'\nwindow.bind_TaskbarHideC = bind_TaskbarHideC;');
		objBar = objWindow.document.querySelector('.ge-user-space');
		objIcon = objWindow.document.querySelector('.ge-clidesktoptaskbar-icon');
		objTitle = objWindow.document.querySelector('.ge-title');
		objWindow.bind_TaskbarHideC(objWindow.$(objBar), 'anna');

		objIcon.dispatchEvent(new objWindow.Event('dblclick', { bubbles: true }));
		check(objBar.style.opacity !== '0', 'taskbars: a double-click on an icon leaves the bar alone', 'opacity ' + objBar.style.opacity);
		objTitle.dispatchEvent(new objWindow.Event('dblclick', { bubbles: true }));
		check(objBar.style.opacity === '0' && objBar.style.pointerEvents === 'none' && objWindow.document.getElementById('ge-label-anna').style.opacity === '0', 'taskbars: a double-click on the bar makes the whole space vanish (glass, dock and name label), touches going through to what is beneath', 'opacity ' + objBar.style.opacity + ', pointer-events ' + objBar.style.pointerEvents);

		setTimeout(function()
		{
			check(objBar.style.opacity === '1' && objBar.style.pointerEvents === 'auto' && objBar.style.transition.indexOf('opacity') !== -1 && objWindow.document.getElementById('ge-label-anna').style.opacity === '1', 'taskbars: after 3 seconds it all fades back in, taking touches again', 'opacity ' + objBar.style.opacity + ', pointer-events ' + objBar.style.pointerEvents);

			tap(objWindow.document.querySelector('.ge-empty'));
			check(objBar.style.opacity === '1', 'taskbars: a single tap does nothing', '');
			tap(objWindow.document.querySelector('.ge-empty'));
			check(objBar.style.opacity === '0', 'taskbars: a finger double-tap on the empty glass makes it vanish too', 'opacity ' + objBar.style.opacity);
			finish();
			setTimeout(function() { process.exit(process.exitCode); }, 50);
		}, 3200);
	}
})();
