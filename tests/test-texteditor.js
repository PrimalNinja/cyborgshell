// the desktop text editor: CyborgDesigner's textEditor component in a window, loading and saving through the API
// usage: node test-texteditor.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Text editor');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="E1"><div class="ge-formbody"></div></div><div id="E2"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var objFiles = { 'game.js': 'var intScore = 0;\napi.print(intScore);', 'notes.txt': 'robots on the table' };
	var arrSaves = [];
	var objTitles = {};
	var objAPI = null;
	var arrAlerts = [];
	var objForm1 = null;
	var objForm2 = null;
	var arrOpened = [];

	function step(arrSteps_a)
	{
		var fnNext = arrSteps_a.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(function() { step(arrSteps_a); }, 80);
		}
		else
		{
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 20);
		}
	}

	function q(strForm_a, strSelector_a)
	{
		return objWindow.document.querySelector('#' + strForm_a + ' ' + strSelector_a);
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'textEditor.js'), 'utf8') + '\nwindow.textEditor = textEditor;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.fileChooser = fileChooser;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'texteditorform.js'), 'utf8') + '\nwindow.TextEditorForm = TextEditorForm;');
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		dialogAlert: function(strMessage_a, cb_a) { arrAlerts.push(strMessage_a); if (cb_a) { cb_a(); } },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		setFormTitle: function(strID_a, strTitle_a) { objTitles[strID_a] = strTitle_a; },
		getOpener: function() { return { userID: 'root1', orientation: 'bottom' }; },
		openApplication: function(strForm_a, strOrientation_a, strUser_a, objParameters_a) { arrOpened.push({ form: strForm_a, orientation: strOrientation_a, user: strUser_a, parameters: objParameters_a }); },
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		listFiles: function(strPattern_a, cb_a) { setTimeout(function() { cb_a(Object.keys(objFiles).map(function(s_a) { return { filename: s_a, filesize: objFiles[s_a].length, modified: '2026-11-06 10:00:00', extension: s_a.split('.').pop() }; })); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { arrSaves.push(strName_a); objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '', message: 'File saved.' }); }, 0); }
	};

	objForm1 = new objWindow.TextEditorForm('E1', objAPI, {});
	objForm1.Form_onLoad();

	step([
		function()
		{
			check(q('E1', '.ge-field-FILE__DOCUMENT textarea') !== null && objForm1.getEditor().getValue() === '' && q('E1', '.gecr-formrenderer.gecr-fill') !== null && q('E1', '.ge-fileselecter-browse').textContent === 'Load' && q('E1', '.ge-tesave').textContent === 'Commit to Disk', 'editor: a formbuilder form - the file (a fileselecter, Load beside it), the document (a texteditor field) filling it, New / Commit to Disk at the bottom; opens empty', '');
			objWindow.$('#E1 .ge-field-FILE__FILENAME').val('game.js');
			q('E1', '.ge-fileselecter-browse').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(objForm1.getEditor().getValue() === objFiles['game.js'] && q('E1', '.ge-texteditor-code-gutter') !== null && /game\.js/.test(objTitles.E1), 'editor: loads game.js through the API, as code with line numbers', objTitles.E1);
			objForm1.getEditor().setValue('var intScore = 100;');
			check(objForm1.Form_isDirty() === true, 'editor: an edit marks the window as changed', '');
			q('E1', '.ge-tesave').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(objFiles['game.js'] === 'var intScore = 100;' && arrSaves[0] === 'game.js' && objForm1.Form_isDirty() === false && q('E1', '.ge-testatus') === null && arrAlerts.length === 0, 'editor: Save writes it back through the API (CyborgShell\'s normal save), no status text outside the document', JSON.stringify(arrAlerts));
			objWindow.$('#E1 .ge-field-FILE__FILENAME').val('game-copy.js');
			q('E1', '.ge-tesave').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(objFiles['game-copy.js'] === 'var intScore = 100;', 'editor: Save As: a new name, a new file', JSON.stringify(Object.keys(objFiles)));
			objWindow.$('#E1 .ge-field-FILE__FILENAME').val('missing.txt');
			q('E1', '.ge-fileselecter-browse').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			check(/does not exist/.test(arrAlerts[arrAlerts.length - 1] || '') && objForm1.getEditor().getValue() === 'var intScore = 100;', 'editor: a missing file is an error in a dialog, the text left as it was', JSON.stringify(arrAlerts));
			objWindow.$('#E1 .ge-field-FILE__FILENAME').val('notes.txt');
			q('E1', '.ge-fileselecter-browse').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
		},
		function()
		{
			var objKey = null;

			check(objForm1.getEditor().getValue() === 'robots on the table' && q('E1', '.ge-texteditor-code-gutter') === null, 'editor: a .txt file opens plain (no line numbers)', '');
			objForm1.getEditor().setValue('robots and drones on the table');
			q('E1', '.ge-field-FILE__FILENAME').focus();
			objKey = new objWindow.KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true, cancelable: true });
			objWindow.document.dispatchEvent(objKey);
		},
		function()
		{
			check(objFiles['notes.txt'] === 'robots and drones on the table', 'editor: Ctrl+S saves', objFiles['notes.txt']);
			objForm2 = new objWindow.TextEditorForm('E2', objAPI, { filename: 'game.js' });
			objForm2.Form_onLoad();
		},
		function()
		{
			check(objForm2.getEditor().getValue() === 'var intScore = 100;' && objForm1.getEditor().getValue() === 'robots and drones on the table', 'editor: two windows, two files, each its own', '');
			// the text area fills the window, and follows it when the window is resized (E2 shows game.js: code, with the gutter)
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objDocument = q('E2', '.ge-field-FILE__DOCUMENT');
				var intDocument = 500;
				var objText = null;
				var objGutter = null;
				var strFirst = '';

				Object.defineProperty(objDocument, 'clientHeight', { get: function() { return intDocument; }, configurable: true });
				Object.defineProperty(objWindow.HTMLElement.prototype, 'offsetHeight', { get: function() { return /toolbar|status/.test(this.className) ? 30 : 0; }, configurable: true });
				objForm2.fitEditor();
				objText = q('E2', '.ge-texteditor-code');
				objGutter = q('E2', '.ge-texteditor-code-gutter');
				strFirst = objText.style.height;
				intDocument = 800;
				objForm2.Form_onResize(900, 820);
				check(strFirst === '420px' && objText.style.height === '720px' && objGutter.style.height === '720px', 'editor: the text area (and its line numbers) fills the window and follows it when resized (Form_onResize)', strFirst + ' then ' + objText.style.height + ' (gutter ' + objGutter.style.height + ')');
			})();
			// Load with nothing typed: the file lister, a form of its own; the file chosen there is loaded here
			objWindow.$('#E2 .ge-field-FILE__FILENAME').val('');
			q('E2', '.ge-fileselecter-browse').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
			check(arrOpened.length === 1 && arrOpened[0].form === 'FileListerForm' && arrOpened[0].user === 'root1' && typeof arrOpened[0].parameters.cbOnChoose === 'function', 'editor: Load with no name typed opens the file lister (a form of its own) for whoever asked', JSON.stringify(arrOpened));
			arrOpened[0].parameters.cbOnChoose('notes.txt', 'home/julian/');
		},
		function()
		{
			check(objWindow.$('#E2 .ge-field-FILE__FILENAME').val() === 'notes.txt' && objForm2.getEditor().getValue() === 'robots and drones on the table', 'editor: the file chosen in the lister is loaded', objWindow.$('#E2 .ge-field-FILE__FILENAME').val());
			objForm1.Form_onBeforeClose();
			objForm2.Form_onBeforeClose();
			objWindow.$('body').append('<div id="E3"><div class="ge-formbody"></div></div>');
			objForm1 = new objWindow.TextEditorForm('E3', objAPI, { reader: true, filename: 'notes.txt' });
			objForm1.Form_onLoad();
		},
		function()
		{
			var objText = q('E3', '.ge-field-FILE__DOCUMENT textarea');

			check(objText && objText.readOnly && objText.value === 'robots and drones on the table' && q('E3', '.ge-tesave') === null && q('E3', '.ge-fileselecter-browse') === null && q('E3', '.ge-field-FILE__FILENAME') === null, 'reader: the instructions file shown read only, no file name or buttons', '');
			check(objForm1.Form_isDirty() === false, 'reader: never asks to save', '');
			objForm1.Form_onBeforeClose();
		}
	]);
})();
