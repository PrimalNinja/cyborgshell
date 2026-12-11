// the desktop's background: an image, or a YouTube video (muted to start; its sound on at the first touch if wanted)
// usage: node test-background.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Desktop background');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strFile = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var strSource = '';
	var objWindow = null;
	var arrMessages = [];
	var objFrame = null;

	function send(strEvent_a)
	{
		objWindow.document.body.dispatchEvent(new objWindow.Event(strEvent_a, { bubbles: true }));
	}

	function apply(objSettings_a)
	{
		objWindow.localStorage.setItem('cyborgshell-config-desktop', JSON.stringify(objSettings_a));
		objWindow.applyBackground();
		objFrame = objWindow.document.querySelector('.ge-desktopvideo');
		if (objFrame)
		{
			Object.defineProperty(objFrame, 'contentWindow', { value: { postMessage: function(s_a) { arrMessages.push(JSON.parse(s_a)); } }, configurable: true });
		}
	}

	if (!g_fs.existsSync(strFile))
	{
		console.log('  (desktop source not here, background not tested)');
	}
	else
	{
		strSource = g_fs.readFileSync(strFile, 'utf8').replace(/\r\n/g, '\n');
		objWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
		objWindow.__active = false;
		Object.defineProperty(objWindow.navigator, 'userActivation', { get: function() { return { hasBeenActive: objWindow.__active }; }, configurable: true });
		objWindow.eval('var element = function(x_a) { return $(x_a); }; var m_objDesktopContainer = null; var api = { desktop: {} };\n' +
			strSource.substring(strSource.indexOf('\tvar m_STRDESKTOPCONFIG = '), strSource.indexOf('\tapi.desktop.applyBackground = function()')) +
			'\nwindow.applyBackground = applyBackground;');

		// typed "desktop" and Return: the page has been interacted with, so it can start with sound
		objWindow.__active = true;
		apply({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ', youtubeSound: true });
		check(objFrame && /embed\/dQw4w9WgXcQ\?autoplay=1&mute=0/.test(objFrame.getAttribute('src')), 'background: after typing "desktop" (a key press), it starts with sound straight away', objFrame ? objFrame.getAttribute('src') : 'no video');
		send('keydown');
		check(arrMessages.length === 0, 'background: nothing waiting for a touch then', JSON.stringify(arrMessages));

		// nobody has interacted yet: muted to start, its sound on at the first key, click or touch
		objWindow.__active = false;
		apply({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ', youtubeSound: true });
		check(objFrame && /embed\/dQw4w9WgXcQ\?autoplay=1&mute=1/.test(objFrame.getAttribute('src')) && /enablejsapi=1/.test(objFrame.getAttribute('src')), 'background: with nobody having touched anything yet, it starts muted (so it can autoplay)', objFrame ? objFrame.getAttribute('src') : 'no video');
		send('keydown');
		check(arrMessages.length === 2 && arrMessages[0].func === 'unMute' && arrMessages[1].func === 'setVolume', 'background: a key press turns the sound on', JSON.stringify(arrMessages));
		send('keydown');
		check(arrMessages.length === 2, 'background: only once', JSON.stringify(arrMessages));
		arrMessages = [];
		apply({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ', youtubeSound: true });
		send('pointerup');
		check(arrMessages.length === 2 && arrMessages[0].func === 'unMute', 'background: so does a finger lifting (when a touch counts)', JSON.stringify(arrMessages));
		arrMessages = [];
		apply({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ', youtubeSound: true });
		send('touchend');
		check(arrMessages.length === 2, 'background: and a touch ending', JSON.stringify(arrMessages));

		arrMessages = [];
		apply({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ', youtubeSound: false });
		send('keydown');
		send('pointerup');
		check(arrMessages.length === 0 && /mute=1/.test(objFrame.getAttribute('src')), 'background: with the sound box unticked it stays silent', JSON.stringify(arrMessages));

		apply({ backgroundImage: 'home/julian/sunset.png', backgroundFit: 'cover' });
		check(objFrame === null && /sunset\.png/.test(objWindow.document.getElementById('ge-desktopbackground').style.backgroundImage), 'background: an image shows as the image', objWindow.document.getElementById('ge-desktopbackground').style.backgroundImage);
	}
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
