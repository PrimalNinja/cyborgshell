// textedit.js: the full-screen CyborgShell text editor (for machines without CyborgDesktop)
// usage: node test-textedit.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('textedit');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="ge-clicontainer">shell</div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var objFiles = { 'todo.txt': 'robots on the table', 'game.js': 'var intScore = 0;' };
	var arrSteps = [];

	function q(strSelector_a)
	{
		return objWindow.document.querySelector('[id^="ge-textedit-"] ' + strSelector_a);
	}

	function step()
	{
		var fnNext = arrSteps.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(step, 80);
		}
		else
		{
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 20);
		}
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'textEditor.js'), 'utf8') + '\nwindow.textEditor = textEditor;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.fileChooser = fileChooser;');
	objWindow.api = {
		toolbarFit: function() { },
		commandline: ['run', 'textedit.js', 'todo.txt'],
		print: function() {},
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '', message: 'File saved.' }); }, 0); },
		listFiles: function(strPattern_a, cb_a) { setTimeout(function() { cb_a(Object.keys(objFiles).map(function(s_a) { return { filename: s_a, filesize: objFiles[s_a].length }; })); }, 0); }
	};
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'c', 'textedit.js'), 'utf8'));

	arrSteps = [
		function()
		{
			check(q('.ge-txdocument') !== null && objWindow.document.getElementById('ge-clicontainer').style.display === 'none', 'textedit: takes the whole screen, the shell hidden behind it', '');
		},
		function()
		{
			check(q('.ge-txdocument textarea').value === 'robots on the table' && /Loaded todo\.txt/.test(q('.ge-txstatus').textContent), 'textedit: opens the file named on the command line', q('.ge-txstatus').textContent);
			objWindow.$(q('.ge-txfilename')).val(''); q('.ge-txload').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			var objGame = q('.ge-txchooserlist tr.ge-list-row[data-id="game.js"]');

			check(objGame !== null && objWindow.document.querySelectorAll('.ge-txchooserlist tr.ge-list-row[data-id="todo.txt"]').length === 1, 'textedit: Load with no name typed lists the space\'s files (the list renderer)', '');
			objGame.dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(q('.ge-texteditor-code').value === 'var intScore = 0;' && q('.ge-texteditor-code-gutter') !== null, 'textedit: tap a file to load it (code, with line numbers)', '');
			q('.ge-texteditor-code').value = 'var intScore = 7;';
			objWindow.$(q('.ge-texteditor-code')).trigger('input');
			q('.ge-txsave').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(objFiles['game.js'] === 'var intScore = 7;' && /Saved game\.js/.test(q('.ge-txstatus').textContent), 'textedit: Save writes through the shell\'s normal save', objFiles['game.js']);
			q('.ge-txclose').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(objWindow.document.querySelector('[id^="ge-textedit-"]') === null && objWindow.document.getElementById('ge-clicontainer').style.display !== 'none', 'textedit: X closes it and brings the shell back', '');
		}
	];
	setTimeout(step, 20);
})();
