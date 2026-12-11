// copy on select: only in the shell's output, so selecting text elsewhere (to paste over it) keeps the clipboard
// usage: node test-clipboard.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Clipboard');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="ge-clicontainer"><div id="ge-clioutput"><span class="ge-out">dir listing text</span></div></div><div class="ge-elsewhere">some words in a window</div><textarea class="ge-ta">editor text here</textarea></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var arrCopied = [];

	function selectIn(objElement_a)
	{
		var objRange = objWindow.document.createRange();
		var objSelection = objWindow.getSelection();

		objRange.selectNodeContents(objElement_a);
		objSelection.removeAllRanges();
		objSelection.addRange(objRange);
		objWindow.document.dispatchEvent(new objWindow.Event('mouseup', { bubbles: true }));
	}

	Object.defineProperty(objWindow.navigator, 'clipboard', { value: { writeText: function(s_a) { arrCopied.push(s_a); } }, configurable: true });
	objWindow.cyborgShell = function() { this.reset = function() {}; this.onResize = function() {}; };
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'startup.js'), 'utf8'));

	setTimeout(function()
	{
		selectIn(objWindow.document.querySelector('.ge-out'));
		check(arrCopied.length === 1 && arrCopied[0] === 'dir listing text', 'clipboard: selecting in the shell\'s output copies it (as before)', JSON.stringify(arrCopied));
		selectIn(objWindow.document.querySelector('.ge-elsewhere'));
		check(arrCopied.length === 1, 'clipboard: selecting anywhere else leaves the clipboard alone (ready to paste over it)', JSON.stringify(arrCopied));
		objWindow.document.querySelector('.ge-ta').focus();
		selectIn(objWindow.document.querySelector('.ge-out'));
		check(arrCopied.length === 1, 'clipboard: nor while typing in a text box', JSON.stringify(arrCopied));
		console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
		process.exitCode = (g_intFailed > 0) ? 1 : 0;
	}, 50);
})();
