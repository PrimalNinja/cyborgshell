// the word processor: the plainText component in its desktop window (PlainTextForm) - the command line
// (every command a member command_<name>), the buttons as command lines, files through the API, and the UI contract
// usage: node test-plaintext.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Word processor');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="W1"><div class="ge-formbody"></div></div><div id="W2"><div class="ge-formbody"></div></div><div id="W3"><div class="ge-formbody"></div></div><div id="W4"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var objFiles = { 'notes.txt': 'line one\nline two', 'bad.cdoc': JSON.stringify({ format: 'cyborg-document', version: 1, name: 'bad', html: '<p onclick="alert(1)">hello <script>alert(2)</script><a href="javascript:alert(3)">link</a></p>' }) };
	var arrSaves = [];
	var objTitles = {};
	var arrConfirms = [];
	var arrPrompts = [];
	var arrAnswers = [];
	var blnConfirmAnswer = true;
	var arrOpened = [];
	var arrClosed = [];
	var arrEdits = [];
	var objAPI = null;
	var objForm = null;
	var objWP = null;
	var objReader = null;
	var objThird = null;
	var objApp = null;
	var objAppAPI = null;
	var arrNeeded = [];
	var arrStyles = [];
	var arrListed = [];
	var arrDownloads = [];

	function step(arrSteps_a)
	{
		var fnNext = arrSteps_a.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(function() { step(arrSteps_a); }, 60);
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

	function qa(strForm_a, strSelector_a)
	{
		return Array.prototype.slice.call(objWindow.document.querySelectorAll('#' + strForm_a + ' ' + strSelector_a));
	}

	function lastOutput()
	{
		var arrOutput = objWP.getOutput();

		return arrOutput[arrOutput.length - 1];
	}

	function key(objElement_a, strKey_a)
	{
		var objEvent = objWindow.$.Event('keydown', { key: strKey_a, keyCode: (strKey_a === 'Escape') ? 27 : 0 });

		objWindow.$(objElement_a).trigger(objEvent);

		return objEvent;
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'zipstore.js'), 'utf8') + '\nwindow.zipStore = zipStore;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgWiki.js'), 'utf8') + '\nwindow.cyborgWikiToHtml = cyborgWikiToHtml;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer; window.listRendererLocalData = listRendererLocalData;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.fileChooser = fileChooser; window.localListData = localListData;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'plainText.js'), 'utf8') + '\nwindow.plainText = plainText;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'plaintextform.js'), 'utf8') + '\nwindow.PlainTextForm = PlainTextForm;');
	// the browser's editing commands are not in jsdom: what the word processor asks for is recorded
	objWindow.document.execCommand = function(strCommand_a, blnUI_a, strValue_a) { arrEdits.push(strCommand_a + (strValue_a === null ? '' : ':' + strValue_a)); return true; };
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		escapeHTML: function(s_a) { return String(s_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
		loadScripts: function(strID_a, arrNeeded_a, fnDone_a) { arrNeeded = arrNeeded_a; fnDone_a(); },
		loadStyle: function(strFile_a, fnDone_a) { arrStyles.push(strFile_a); fnDone_a(); },
		isFunction: function(var_a) { return (typeof var_a === 'function'); },
		// the files of a volume ('' the user's own, 'a:' the application's space), as the shell lists them
		listFiles: function(strPattern_a, cb_a)
		{
			var arrFiles = [];
			var strName = '';
			var strVolume = /^[a-z]+:/.test(strPattern_a) ? strPattern_a.match(/^[a-z]+:/)[0] : '';

			arrListed.push(strPattern_a);
			for (strName in objFiles)
			{
				if (objFiles.hasOwnProperty(strName) && (((strVolume.length === 0) && !/^[a-z]+:/.test(strName)) || ((strVolume.length > 0) && (strName.indexOf(strVolume) === 0))))
				{
					arrFiles.push({ filename: strName.substring(strVolume.length), filesize: objFiles[strName].length, modified: '2026-12-04 10:00:00' });
				}
			}
			setTimeout(function() { cb_a(arrFiles, { folder: '' }); }, 0);
		},
		listForm: function(strFormID_a, strTarget_a, objLister_a)
		{
			var objField = { id: 'field-list-items', type: 'lister', caption: '', label: '', name: 'ITEMS', container: false };
			var strKey = '';

			for (strKey in objLister_a) { if (objLister_a.hasOwnProperty(strKey)) { objField[strKey] = objLister_a[strKey]; } }
			return new objWindow.formRenderer(objAPI, strFormID_a, { fill: true, readonly: false, target: strTarget_a, layoutSections: [{ id: 'section-list', caption: '', containers: [{ id: 'container-list', type: 'verticalcontainer', name: 'LIST', caption: '', label: '', children: [objField] }] }] });
		},
		getGUID: function() { return '11111111-2222-4333-8444-555555555555'; },
		dialogConfirm: function(strMessage_a, cb_a) { arrConfirms.push(strMessage_a); cb_a(blnConfirmAnswer); },
		dialogPrompt: function(strMessage_a, strDefault_a, cb_a) { arrPrompts.push(strMessage_a); cb_a(arrAnswers.shift()); },
		closeForm: function(strID_a) { arrClosed.push(strID_a); },
		setFormTitle: function(strID_a, strTitle_a) { objTitles[strID_a] = strTitle_a; },
		getOpener: function() { return { userID: 'root1', orientation: 'bottom' }; },
		openApplication: function(strForm_a, strOrientation_a, strUser_a, objParameters_a) { arrOpened.push({ form: strForm_a, user: strUser_a, parameters: objParameters_a }); },
		parseJSON: function(strText_a, varDefault_a) { var varResult = varDefault_a; try { varResult = JSON.parse(strText_a); } catch (objError_a) { varResult = varDefault_a; } return varResult; },
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { arrSaves.push(strName_a); objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '', message: 'File saved.' }); }, 0); }
	};

	objWindow.URL.createObjectURL = function(objBlob_a) { arrDownloads.push(objBlob_a); return 'blob:test'; };
	objWindow.URL.revokeObjectURL = function() { };
	objWindow.HTMLAnchorElement.prototype.click = function() { arrDownloads.push(this.download); };
	objForm = new objWindow.PlainTextForm('W1', objAPI, {});
	objForm.Form_onLoad();
	objWP = objForm.getPlainText();

	step([
		function()
		{
			var arrBars = qa('W1', '.ge-wphost .ge-formbar');
			var arrFile = qa('W1', '.ge-wptoolbar > button');
			var arrBarButtons = qa('W1', '.ge-wphost .ge-formbar > button.btn');
			var objView = q('W1', '.ge-wptoolbar').firstChild;
			var arrAll = qa('W1', 'button.ge-wpcommand');
			var objRoot = q('W1', '.ge-wp');
			var arrOrder = Array.prototype.slice.call(objRoot.children).map(function(o_a) { return (o_a.className.match(/(?:^| )(ge-wp[a-z]+)/) || ['', o_a.className.split(' ')[0]])[1]; });	// (each part by its element class)
			var arrUnknown = [];

			// the UI contract
			check(arrBars.length === 2 && arrBars[0].parentNode === objRoot && objRoot.firstChild === arrBars[0], 'contract: the toolbars are gs-formbar rows at the top of the window', String(arrBars.length));
			check(arrFile.map(function(o_a) { return o_a.textContent; }).join(',') === 'Close,Open,Save,Save As,Print,Undo,Redo,Find,Replace,New Letter,New Document,New Book,Count,Make eBook', 'contract: the top row, most used first - Close, Open, Save, Save As, Print, Undo, Redo, Find, Replace, New Letter, New Document, New Book, Count, Make eBook', arrFile.map(function(o_a) { return o_a.textContent; }).join(','));
			check(/ge-wpview\b/.test(objView.className) && objView.tagName === 'DIV' && objView.firstChild.textContent === 'View \u25BE' && !/\bbtn\b/.test(objView.firstChild.className) && qa('W1', '.ge-wpviewitem').map(function(o_a) { return o_a.textContent; }).join('|') === '\u2713Format buttons|\u2713Ruler|\u2713Structure|\u2713Command line', 'contract: the View menu is first on the top row - a menu, not a toolbar button (it never goes under More) - with a tick beside each of Format buttons, Ruler, Structure, Command line', objView.className + ' ' + qa('W1', '.ge-wpviewitem').map(function(o_a) { return o_a.textContent; }).join('|'));
			check(qa('W1', '.ge-wpx').map(function(o_a) { return o_a.parentNode.className.split(' ')[0] + ':' + o_a.getAttribute('data-command'); }).join(',') === 'gs-formbar:view format off,ge-wpruler:view ruler off,gs-wpstructuretitle:view structure off,ge-wpcommandbar:view commandline off' && qa('W1', '.ge-wpx').every(function(o_a) { return /gb-toolbarkeep/.test(o_a.className) && !o_a.disabled; }), 'contract: a little x on the format row, the ruler, Structure and the command band; each is the command line  view <part> off', qa('W1', '.ge-wpx').map(function(o_a) { return o_a.parentNode.className.split(' ')[0] + ':' + o_a.getAttribute('data-command'); }).join(','));
			check(arrAll.length === 45 && arrBarButtons.length === 37 && arrBarButtons.every(function(o_a) { return /\bbtn\b/.test(o_a.className) && /\bbtn-primary\b/.test(o_a.className); }), 'contract: every toolbar button is the desktop\'s blue toolbar button (btn btn-primary)', arrAll.length + ' ' + arrBarButtons.length);
			check(q('W1', '.ge-wp-save').disabled && q('W1', '.ge-wp-undo').disabled && q('W1', '.ge-wp-redo').disabled && !q('W1', '.ge-wp-close').disabled, 'contract: Save, Undo and Redo are dimmed with nothing changed; Close is lit', '');
			check(arrAll.every(function(o_a) { return o_a.style.display !== 'none' && !o_a.hidden; }), 'contract: a button that cannot be used is dimmed, never hidden', '');
			check(arrOrder.join(',') === 'ge-wptoolbar,ge-wpformatbar,ge-wpstatus,ge-wpruler,ge-wpmiddle,ge-wpcommandbar,ge-wpcommandline', 'contract: top to bottom - buttons, status line, ruler, the page, the command bar, the command line (Protext\'s layout)', arrOrder.join(','));
			check(q('W1', '.ge-wpmiddle').children.length === 2 && /ge-wppagearea/.test(q('W1', '.ge-wpmiddle').children[0].className) && /ge-wpstructure/.test(q('W1', '.ge-wpmiddle').children[1].className) && !/gs-wphidden/.test(q('W1', '.ge-wpstructure').className), 'contract: the titles down the side (the structure panel) are beside the page, showing', '');
			check(arrNeeded.map(function(o_a) { return o_a.name; }).join(',') === 'plainText,zipStore,cyborgWikiToHtml,formRenderer,listRenderer,fileChooser' && arrNeeded[0].url === 'space:plainText.js' && arrNeeded[1].url === 'desktop:zipstore.js' && arrStyles.join(',') === 'plaintext.css', 'the form loads its stylesheet and component from its own space (an application\'s, or the desktop\'s), the zip writer and the file chooser from the desktop', JSON.stringify(arrNeeded) + ' ' + arrStyles.join(','));
			check(objWP.isCommandLineShown() && !/gs-wphidden/.test(q('W1', '.ge-wpcommandline').className) && q('W1', '.ge-wpinput') !== null, 'contract: the command line is showing at the start, with its prompt', '');
			check(/<< No File >>/.test(q('W1', '.ge-wpstatus').textContent) && q('W1', '.ge-wpstate').textContent === 'OK' && /Words 0/.test(q('W1', '.ge-wpstatus').textContent) && /Insert/.test(q('W1', '.ge-wpstatus').textContent), 'contract: the status line names the document (<< No File >>), OK, the word count, Insert', q('W1', '.ge-wpstatus').textContent);
			check(q('W1', '.ge-wpdocument').getAttribute('contenteditable') === 'true' && objTitles.W1 === 'PlainText', 'contract: the page can be typed in; the window is titled PlainText', String(objTitles.W1));
			// every button is a command line, and every command line is a member function
			arrAll.forEach(function(o_a)
			{
				var strCommand = String(o_a.getAttribute('data-command')).split(' ')[0];
				if (typeof objWP['command_' + strCommand] !== 'function') { arrUnknown.push(strCommand); }
			});
			check(arrUnknown.length === 0, 'every button holds a command line whose command is a member command_<name> of the component', arrUnknown.join(','));
		},
		function()
		{
			// the command line fires the member function
			objWP.setValue('<p>hello there, hello you</p><p>and hello <b>again</b></p>');
			check(objWP.execute('replace "hello" "gidday"') === true && q('W1', '.ge-wpdocument').innerHTML === '<p>gidday there, gidday you</p><p>and gidday <b>again</b></p>' && lastOutput().text === '3 replaced.', 'command line: replace "hello" "gidday" replaces all three and says so', q('W1', '.ge-wpdocument').innerHTML + ' / ' + lastOutput().text);
			check(q('W1', '.ge-wpstate').textContent === 'Modified' && !q('W1', '.ge-wp-save').disabled && !q('W1', '.ge-wp-undo').disabled && objTitles.W1 === 'PlainText *' && objForm.Form_isDirty(), 'a change: status Modified, Save and Undo lit, the title starred, the form dirty', objTitles.W1);
			objWP.execute('undo');
			check(/hello there, hello you/.test(q('W1', '.ge-wpdocument').innerHTML) && !q('W1', '.ge-wp-redo').disabled && q('W1', '.ge-wpstate').textContent === 'OK', 'undo puts the document back (Redo lit, status OK again)', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('redo');
			check(/gidday there/.test(q('W1', '.ge-wpdocument').innerHTML), 'redo does it again', '');
			objWP.execute('r gidday "good morning"');
			check(/good morning there, good morning you/.test(q('W1', '.ge-wpdocument').innerHTML), 'the short name r is replace; a quoted argument keeps its spaces', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('replace "zebra" "x"');
			check(lastOutput().error === true && /not found/.test(lastOutput().text), 'replace of text that is not there says so, as an error line', lastOutput().text);
			objWP.execute('count');
			check(lastOutput().text === '10 words, ' + q('W1', '.ge-wpdocument').textContent.length + ' characters, 2 paragraphs.', 'count: words, characters, paragraphs', lastOutput().text);
			objWP.execute('find "morning"');
			check(lastOutput().text === 'Found 1 of 3.' && String(objWindow.getSelection()) === 'morning', 'find "morning" selects the first of three', lastOutput().text + ' / ' + String(objWindow.getSelection()));
			objWP.execute('find "morning"');
			check(lastOutput().text === 'Found 2 of 3.', 'find again moves to the next', lastOutput().text);
			objWP.execute('wibble 1 2');
			check(lastOutput().error === true && /No such command: wibble/.test(lastOutput().text), 'an unknown command is an error line', lastOutput().text);
			objWP.command_shout = function(arrArgs_a, fnDone_a) { fnDone_a(String(arrArgs_a[0]).toUpperCase() + '!', false); };
			objWP.execute('shout gidday');
			check(lastOutput().text === 'GIDDAY!', 'a member added to the object (command_shout) is a command at once, no registration', lastOutput().text);
			objWP.execute('help');
			check(objWP.getOutput().slice(-4).map(function(o_a) { return o_a.text; }).join(' ').split(' ').indexOf('shout') >= 0 && qa('W1', '.ge-wpoutput > div').length === 4, 'help lists the commands (the new one too); the command area shows 4 lines over the prompt', String(qa('W1', '.ge-wpoutput > div').length));
		},
		function()
		{
			// formatting commands ask the browser's editor
			arrEdits = [];
			['bold', 'italic', 'underline', 'heading 2', 'paragraph', 'align centre', 'align justify', 'bullets', 'numbers', 'indent', 'outdent', 'colour red', 'font "Courier New"', 'rule', 'clear', 'strike'].forEach(function(s_a) { objWP.execute(s_a); });
			check(arrEdits.join(',') === 'bold,italic,underline,formatBlock:<h2>,formatBlock:<p>,justifyCenter,justifyFull,insertUnorderedList,insertOrderedList,indent,outdent,foreColor:red,fontName:Courier New,insertHorizontalRule,removeFormat,strikeThrough', 'bold, italic, underline, heading, paragraph, align, bullets, numbers, indent, outdent, colour, font, rule, clear, strike each ask the editor for the right thing', arrEdits.join(','));
			arrEdits = [];
			objWP.execute('table 2 3');
			check(arrEdits.length === 1 && arrEdits[0].indexOf('insertHTML:<table') === 0 && arrEdits[0].split('<td>').length === 7 && arrEdits[0].split('<tr>').length === 3, 'table 2 3 inserts 2 rows of 3 cells', arrEdits[0]);
			objWP.execute('heading 9');
			check(lastOutput().error === true && lastOutput().text === 'heading 1..6', 'a bad argument gets the command\'s usage', lastOutput().text);
			// a button is the GUI for a command line
			arrEdits = [];
			objWindow.$(q('W1', '.ge-wp-bold')).trigger('click');
			check(arrEdits.join(',') === 'bold' && objWP.getOutput().slice(-2)[0].text === '> bold', 'the B button runs the command line "bold" (it shows in the command area as if typed)', JSON.stringify(objWP.getOutput().slice(-2)));
			arrAnswers = ['good morning', 'gidday'];
			arrPrompts = [];
			objWindow.$(q('W1', '.ge-wp-replace')).trigger('click');
			check(arrPrompts.join(',') === 'Replace,With' && objWP.getOutput().slice(-2)[0].text === '> replace "good morning" gidday' && /gidday there, gidday you/.test(q('W1', '.ge-wpdocument').innerHTML), 'the Replace button asks Replace / With, then runs  replace "good morning" gidday', JSON.stringify(objWP.getOutput().slice(-2)));
			arrAnswers = [null];
			arrPrompts = [];
			objWindow.$(q('W1', '.ge-wp-find')).trigger('click');
			check(arrPrompts.length === 1 && !/> find/.test(lastOutput().text), 'a question cancelled runs nothing', lastOutput().text);
		},
		function()
		{
			// Esc: the command line on and off (and not the desktop's close-the-window)
			var objEvent = key(q('W1', '.ge-wpinput'), 'Escape');
			check(objEvent.isDefaultPrevented() && !objWP.isCommandLineShown() && /gs-wphidden/.test(q('W1', '.ge-wpcommandline').className) && /Esc: command line/.test(q('W1', '.ge-wpcommandbar').textContent), 'Esc in the command line turns it off (the key does not reach the desktop)', q('W1', '.ge-wpcommandbar').textContent);
			objEvent = key(q('W1', '.ge-wpdocument'), 'Escape');
			check(objEvent.isDefaultPrevented() && objWP.isCommandLineShown() && !/gs-wphidden/.test(q('W1', '.ge-wpcommandline').className), 'Esc in the document turns it back on', '');
			// typed in the prompt and Enter
			q('W1', '.ge-wpinput').value = 'count';
			key(q('W1', '.ge-wpinput'), 'Enter');
			check(/words/.test(lastOutput().text) && q('W1', '.ge-wpinput').value === '', 'a line typed at the prompt and Enter runs it and clears the prompt', lastOutput().text);
			key(q('W1', '.ge-wpinput'), 'ArrowUp');
			check(q('W1', '.ge-wpinput').value === 'count', 'Up brings the last command line back', q('W1', '.ge-wpinput').value);
			q('W1', '.ge-wpinput').value = '';
			// files
			objWP.execute('save');
			check(lastOutput().error === true && lastOutput().text === 'save "name"', 'save with no name yet asks for one', lastOutput().text);
			objWP.execute('save letter');
		},
		function()
		{
			var objSaved = JSON.parse(objFiles['letter.cdoc'] || '{}');
			check(arrSaves.join(',') === 'letter.cdoc' && objSaved.format === 'cyborg-document' && objSaved.version === 1 && /gidday there/.test(objSaved.html), 'save letter writes letter.cdoc: JSON, format cyborg-document, the text as HTML in it', JSON.stringify(objSaved).substring(0, 160));
			check(lastOutput().text === 'Saved letter.cdoc.' && q('W1', '.ge-wpstate').textContent === 'OK' && q('W1', '.ge-wp-save').disabled && objTitles.W1 === 'PlainText - letter.cdoc' && !objForm.Form_isDirty() && /letter\.cdoc/.test(q('W1', '.ge-wpstatus').textContent), 'after the save: status OK, Save dimmed, the title and status name the document', objTitles.W1);
			check(objForm.Form_canClose() === true, 'a saved document: the window may close', '');
			objWP.execute('load notes.txt');
		},
		function()
		{
			check(q('W1', '.ge-wpdocument').innerHTML === '<p>line one</p><p>line two</p>' && objWP.getName() === 'notes.txt' && q('W1', '.ge-wpstate').textContent === 'OK', 'load notes.txt: a plain text file comes in a paragraph a line', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('load bad');
		},
		function()
		{
			var strHTML = q('W1', '.ge-wpdocument').innerHTML;
			check(/hello/.test(strHTML) && !/script/i.test(strHTML) && !/onclick/i.test(strHTML) && !/javascript:/i.test(strHTML), 'a loaded document is cleaned: no scripts, no handlers, no script addresses', strHTML);
			objWP.execute('load nothere');
		},
		function()
		{
			check(lastOutput().error === true && lastOutput().text === 'File does not exist.' && objWP.getName() === 'bad.cdoc', 'loading a file that is not there says so and keeps the document', lastOutput().text);
			// the Open button: a document is chosen from the list laid over the window, then  load "name"  is run
			objFiles['notes.png'] = 'not a document';
			objWindow.$(q('W1', '.ge-wp-load')).trigger('click');
		},
		function()
		{
			check(!/gs-wphidden/.test(q('W1', '.ge-wpchooser').className) && arrOpened.length === 0 && arrListed.join('|') === '', 'the Open button lays the list of documents over the window (no other window opens)', arrListed.join('|'));
			check(qa('W1', '.ge-wpchooserlist tr.ge-list-row').map(function(o_a) { return o_a.getAttribute('data-id'); }).sort().join(',') === 'bad.cdoc,letter.cdoc,notes.txt' && q('W1', '.ge-wpchooser .ge-formbar').firstChild.textContent === 'Cancel', 'the list is the documents (.cdoc .txt .md .wiki .doc) of where they are kept - not other files, not the kept View ticks; Cancel is its first button', qa('W1', '.ge-wpchooserlist tr.ge-list-row').map(function(o_a) { return o_a.getAttribute('data-id'); }).join(','));
			objWindow.$(q('W1', '.ge-wpchoosercancel')).trigger('click');
			check(/gs-wphidden/.test(q('W1', '.ge-wpchooser').className) && q('W1', '.ge-wpchooserlist').innerHTML === '' && objWP.getName() === 'bad.cdoc', 'Cancel puts the list away and nothing is loaded', objWP.getName());
			objWindow.$(q('W1', '.ge-wp-load')).trigger('click');
		},
		function()
		{
			objWindow.$(q('W1', '.ge-wpchooserlist tr.ge-list-row[data-id="letter.cdoc"]')).trigger('click');
		},
		function()
		{
			check(objWP.getName() === 'letter.cdoc' && /gidday there/.test(q('W1', '.ge-wpdocument').innerHTML) && objWP.getOutput().slice(-2)[0].text === '> load letter.cdoc', 'the file chosen is loaded by the command line  load letter.cdoc', JSON.stringify(objWP.getOutput().slice(-2)));
			// changes not saved are asked about
			objWP.execute('replace gidday hello');
			arrConfirms = [];
			blnConfirmAnswer = false;
			objWP.execute('new');
			check(arrConfirms.length === 1 && /not saved/.test(arrConfirms[0]) && /hello there/.test(q('W1', '.ge-wpdocument').innerHTML) && lastOutput().text === 'Kept.', 'new with changes not saved asks; No keeps the document', lastOutput().text);
			check(objForm.Form_canClose() === false && arrConfirms.length === 2 && arrClosed.length === 0, 'the window\'s X with changes not saved asks, and stays open on No', String(arrConfirms.length));
			blnConfirmAnswer = true;
			objWP.execute('new');
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>Title</h1><p><br></p>' && objWP.getName() === '' && q('W1', '.ge-wpstate').textContent === 'OK' && q('W1', '.ge-wpkind').textContent === 'Document', 'new (Yes): a new unnamed document, a title to start it', q('W1', '.ge-wpdocument').innerHTML);
			// the three uses: a letter, a document, a book
			objWP.execute('new letter');
			check(/Dear ,/.test(q('W1', '.ge-wpdocument').innerHTML) && /Yours sincerely,/.test(q('W1', '.ge-wpdocument').innerHTML) && /20\d\d/.test(q('W1', '.ge-wpdocument').textContent) && q('W1', '.ge-wpkind').textContent === 'Letter' && /gs-wphidden/.test(q('W1', '.ge-wpstructure').className), 'new letter: the date, Dear, Yours sincerely; no titles down the side for a letter', q('W1', '.ge-wpdocument').innerHTML);
			objWindow.$(q('W1', '.ge-wp-newbook')).trigger('click');
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>Chapter 1</h1><p><br></p>' && q('W1', '.ge-wpkind').textContent === 'Book' && !/gs-wphidden/.test(q('W1', '.ge-wpstructure').className) && objWP.getOutput().slice(-2)[0].text === '> new book', 'the New Book button runs  new book : Chapter 1, and the titles down the side are back', q('W1', '.ge-wpdocument').innerHTML);
			objWP.setValue('<h1>Chapter 1</h1><p>It began at the table.</p><h2>The robots</h2><p>They moved.</p>');
			objWP.execute('chapter "The Second One"');
			objWindow.$(q('W1', '.ge-wpdocument')).append('<p>More happened &amp; then some.<br>A new line.</p>');
			objWP.execute('count');
			check(qa('W1', '.ge-wpstructureitem').map(function(o_a) { return o_a.textContent + '/' + o_a.className.split(' ')[2]; }).join(',') === 'Chapter 1/gs-wpstructureh1,The robots/gs-wpstructureh2,The Second One/gs-wpstructureh1' && q('W1', '.ge-wpstructurecount').textContent === '3', 'the titles down the side are the headings, in order, by level; chapter "..." adds one', qa('W1', '.ge-wpstructureitem').map(function(o_a) { return o_a.textContent; }).join(','));
			objWindow.$(qa('W1', '.ge-wpstructureitem')[2]).trigger('click');
			check(objWP.getOutput().slice(-2)[0].text === '> goto 3' && lastOutput().text === 'The Second One', 'a title tapped runs the command line  goto 3  and the caret is at that heading', JSON.stringify(objWP.getOutput().slice(-2)));
			objWP.execute('epub');
			check(lastOutput().error === true && /needs a title/.test(lastOutput().text) && arrDownloads.length === 0, 'epub with no title yet asks for one', lastOutput().text);
			objWP.execute('title "Robots at the Table"');
			objWP.execute('author "A. Writer"');
			check(/Book Robots at the Table/.test(q('W1', '.ge-wpstatus').textContent) && q('W1', '.ge-wpstate').textContent === 'Modified', 'title and author are kept with the document (the status line shows the title; it counts as a change)', q('W1', '.ge-wpstatus').textContent);
			objWindow.$(q('W1', '.ge-wp-epub')).trigger('click');
			check(lastOutput().text === 'Made robots_at_the_table.epub: 2 chapters.' && arrDownloads.length === 2 && arrDownloads[1] === 'robots_at_the_table.epub' && arrDownloads[0].type === 'application/epub+zip', 'the Make eBook button runs  epub : robots_at_the_table.epub, 2 chapters, handed to the browser as an EPUB', lastOutput().text + ' / ' + arrDownloads.length);
			// the formats, by the name's extension
			objWP.execute('save book.md');
			objWP.execute('save book.txt');
			objWP.execute('save book.wiki');
			objWP.execute('save book.doc');
			objWP.execute('save book');
		},
		function()
		{
			var objBook = JSON.parse(objFiles['book.cdoc'] || '{}');
			check(objFiles['book.md'] === '# Chapter 1\n\nIt began at the table.\n\n## The robots\n\nThey moved.\n\n# The Second One\n\n\n\nMore happened & then some.  \nA new line.\n', 'save book.md writes Markdown', JSON.stringify(objFiles['book.md']));
			check(objFiles['book.txt'] === 'Chapter 1\nIt began at the table.\nThe robots\nThey moved.\nThe Second One\n\nMore happened & then some.A new line.\n', 'save book.txt writes the text alone', JSON.stringify(objFiles['book.txt']));
			check(/^= Chapter 1 =\nIt began at the table\.\n== The robots ==/.test(objFiles['book.wiki']), 'save book.wiki writes CyborgWiki text', JSON.stringify(objFiles['book.wiki']));
			check(/^<html xmlns:o="urn:schemas-microsoft-com:office:office"/.test(objFiles['book.doc']) && /<h1>Chapter 1<\/h1>/.test(objFiles['book.doc']) && /<title>Robots at the Table<\/title>/.test(objFiles['book.doc']), 'save book.doc writes a page Microsoft Word opens as a document', String(objFiles['book.doc']).substring(0, 120));
			check(objBook.kind === 'book' && objBook.title === 'Robots at the Table' && objBook.author === 'A. Writer' && /<h1>Chapter 1<\/h1>/.test(objBook.html) && objWP.getName() === 'book.cdoc' && q('W1', '.ge-wpstate').textContent === 'OK', 'save book (no extension) writes book.cdoc with the kind, title and author', JSON.stringify(objBook).substring(0, 140));
			objFiles['notes.md'] = '# Heading\n\nSome **bold** and *italic* text.\n\n- one\n- two\n\n1. first\n2. second\n';
			objFiles['page.wiki'] = '= Wiki Title =\nA line of wiki.\n';
			objWP.execute('load notes.md');
		},
		function()
		{
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>Heading</h1><p>Some <strong>bold</strong> and <em>italic</em> text.</p><ul><li>one</li><li>two</li></ul><ol><li>first</li><li>second</li></ol>' && qa('W1', '.ge-wpstructureitem').length === 1, 'load notes.md reads Markdown: heading, bold, italic, both kinds of list', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('load page.wiki');
		},
		function()
		{
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>Wiki Title</h1><p>A line of wiki.</p>' && qa('W1', '.ge-wpstructureitem').length === 1, 'load page.wiki reads CyborgWiki text through cyborgWiki.js', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('load book');
		},
		function()
		{
			var objPaste = objWindow.$.Event('paste', { originalEvent: { preventDefault: function() { }, clipboardData: { getData: function(strType_a) { return (strType_a === 'text/html') ? '<b onclick="x()">rich</b>' : 'plain words'; } } } });
			check(objWP.getProperties().title === 'Robots at the Table' && objWP.getProperties().kind === 'book' && qa('W1', '.ge-wpstructureitem').length === 3, 'load book: the kind, title and chapters come back', JSON.stringify(objWP.getProperties()));
			arrEdits = [];
			objWindow.$(q('W1', '.ge-wpdocument')).trigger(objPaste);
			objWP.execute('paste rich');
			objPaste = objWindow.$.Event('paste', { originalEvent: { preventDefault: function() { }, clipboardData: { getData: function(strType_a) { return (strType_a === 'text/html') ? '<b onclick="x()">rich</b>' : 'plain words'; } } } });
			objWindow.$(q('W1', '.ge-wpdocument')).trigger(objPaste);
			check(arrEdits.join(',') === 'insertText:plain words,insertHTML:<b>rich</b>', 'pasting brings the text only; after  paste rich  the formatting too, cleaned', arrEdits.join(','));
			objWP.setValue('# Title\n');
			objWP.setValue('<p># One</p><p>text with **bold**</p><p>- a</p><p>- b</p>');
			objWP.execute('markdown');
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>One</h1><p>text with <strong>bold</strong></p><ul><li>a</li><li>b</li></ul>', 'markdown: text typed or pasted as Markdown becomes the formatted document', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('towiki');
			check(q('W1', '.ge-wpdocument').textContent === '= One =text with \'\'\'bold\'\'\'*a*b', 'towiki: the document as wiki text', q('W1', '.ge-wpdocument').textContent);
			objWP.execute('wiki');
			check(q('W1', '.ge-wpdocument').innerHTML === '<h1>One</h1><p>text with <strong>bold</strong></p><ul><li>a</li><li>b</li></ul>', 'wiki: and back to the formatted document', q('W1', '.ge-wpdocument').innerHTML);
			objWP.execute('new');
			// the View menu, the x's and the  view  command
			objWP.execute('view');
			check(lastOutput().text === 'format on, ruler on, structure on, commandline on', 'view  alone says how the parts stand', lastOutput().text);
			objWindow.$(q('W1', '.ge-wpviewbutton')).trigger('click');
			check(/gs-wpview-open/.test(q('W1', '.ge-wpview').className), 'the View menu opens when pressed', '');
			objWindow.$(q('W1', '.ge-wpview-ruler')).trigger('click');
			check(!/gs-wpview-open/.test(q('W1', '.ge-wpview').className) && /gs-wphidden/.test(q('W1', '.ge-wpruler').className) && objWP.getOutput().slice(-2)[0].text === '> view ruler' && lastOutput().text === 'Ruler hidden.' && q('W1', '.ge-wpview-ruler').textContent === 'Ruler', 'Ruler unticked: the command line  view ruler  ran, the ruler is hidden, its tick gone, the menu closed', JSON.stringify(objWP.getOutput().slice(-2)));
			objWindow.$(q('W1', '.ge-wpx-format')).trigger('click');
			objWindow.$(q('W1', '.ge-wpx-structure')).trigger('click');
			objWindow.$(q('W1', '.ge-wpx-commandline')).trigger('click');
			check(/gs-wphidden/.test(q('W1', '.ge-wpformatbar').className) && /gs-wphidden/.test(q('W1', '.ge-wpstructure').className) && /gs-wphidden/.test(q('W1', '.ge-wpcommandline').className) && !/gs-wphidden/.test(q('W1', '.ge-wpcommandbar').className) && q('W1', '.ge-wpx-commandline').disabled && !/gs-wphidden/.test(q('W1', '.ge-wptoolbar').className), 'the x on the format row, Structure and the command band hides each; the top row never goes, the command band stays with its x dimmed', '');
		},
		function()
		{
			check(objFiles['u:plaintext.json'] === '{"format":false,"ruler":false,"structure":false,"commandline":false}', 'the ticks are kept for the user in u:plaintext.json', String(objFiles['u:plaintext.json']));
			objWP.execute('view sideways');
			check(lastOutput().error === true && lastOutput().text === 'view format|ruler|structure|commandline [on|off]', 'view  with a part it does not know says what it takes', lastOutput().text);
			objWP.execute('view structure on');
			objWP.execute('view format on');
			objWP.execute('view commandline on');
			check(!/gs-wphidden/.test(q('W1', '.ge-wpstructure').className) && !/gs-wphidden/.test(q('W1', '.ge-wpformatbar').className) && objWP.isCommandLineShown() && !q('W1', '.ge-wpx-commandline').disabled && q('W1', '.ge-wpview-format').textContent === '\u2713Format buttons', 'view <part> on  brings each back, ticked', '');
			objWP.execute('structure off');
			objWP.execute('commandline off');
			check(/gs-wphidden/.test(q('W1', '.ge-wpstructure').className) && !objWP.isCommandLineShown() && q('W1', '.ge-wpview-structure').textContent === 'Structure', 'structure off  and  commandline off  hide for now (the ticks follow)', '');
			objWP.execute('commandline on');
			objWP.execute('structure on');
			objThird = new objWindow.PlainTextForm('W3', objAPI, {});
			objThird.Form_onLoad();
		},
		function()
		{
			check(objFiles['u:plaintext.json'] === '{"format":true,"ruler":false,"structure":true,"commandline":true}' && /gs-wphidden/.test(q('W3', '.ge-wpruler').className) && !/gs-wphidden/.test(q('W3', '.ge-wpformatbar').className) && q('W3', '.ge-wpview-ruler').textContent === 'Ruler', 'only what  view  set is kept (not structure off / commandline off); the next window opens as the ticks were left - no ruler', String(objFiles['u:plaintext.json']));
			objThird.getPlainText().execute('open letter.cdoc');
		},
		function()
		{
			check(objThird.getPlainText().getName() === 'letter.cdoc', 'open  is another word for  load', objThird.getPlainText().getName());
			// as an application (the plaintext bundle): the window's api names its space, and the documents and the
			// View ticks are in that space (a:, the user's layer of it)
			objAppAPI = Object.create(objAPI);
			objAppAPI.application = 'plaintext';
			arrListed = [];
			objApp = new objWindow.PlainTextForm('W4', objAppAPI, {});
			objApp.Form_onLoad();
			objApp.getPlainText().execute('new letter');
			objApp.getPlainText().execute('save "to the bank"');
			objApp.getPlainText().execute('view ruler on');
			objWindow.$(q('W4', '.ge-wp-load')).trigger('click');
		},
		function()
		{
			check(objFiles.hasOwnProperty('a:to the bank.cdoc') && !objFiles.hasOwnProperty('to the bank.cdoc') && objApp.getPlainText().getName() === 'to the bank.cdoc', 'as an application: a document is saved in the application\'s space (a:), under the name the user gave', Object.keys(objFiles).join(','));
			check(objFiles['a:plaintext.json'] === '{"format":true,"ruler":true,"structure":true,"commandline":true}', 'as an application: the View ticks are kept in the application\'s space (a:plaintext.json)', String(objFiles['a:plaintext.json']));
			check(arrListed.join('|') === 'a:' && qa('W4', '.ge-wpchooserlist tr.ge-list-row').map(function(o_a) { return o_a.getAttribute('data-id'); }).join(',') === 'to the bank.cdoc', 'as an application: Open lists the documents of the application\'s space, not its kept ticks', arrListed.join('|') + ' / ' + qa('W4', '.ge-wpchooserlist tr.ge-list-row').map(function(o_a) { return o_a.getAttribute('data-id'); }).join(','));
			objWindow.$(q('W4', '.ge-wpchoosercancel')).trigger('click');
			// the application project beside the checkout (..\\plaintext, a Cyborg NTS bundle) carries the same three files
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var arrDirs = [g_path.join(g_strRootDir, '..', 'plaintext', 'app', 'plaintext'), g_path.join(g_strRootDir, '..', '..', 'plaintext', 'app', 'plaintext')].filter(function(strDir_a) { return g_fs.existsSync(strDir_a); });
				var arrDiffer = [];
				var objTile = null;
				var strAPI = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js'), 'utf8') + g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'), 'utf8');
				var strCode = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'plainText.js'), 'utf8') + g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'plaintextform.js'), 'utf8');
				var arrCalled = (strCode.match(/\bapi\.[a-zA-Z]+\(/g) || []).map(function(str_a) { return str_a.substring(4, str_a.length - 1); }).filter(function(str_a, int_a, arr_a) { return arr_a.indexOf(str_a) === int_a; });
				var arrMissing = arrCalled.filter(function(strName_a) { return (strAPI.indexOf('api.desktop.' + strName_a + ' = ') < 0); });

				// every call PlainText makes of its window's api is one the desktop API has (this test's api is a stand-in)
				check(arrMissing.length === 0, 'every api function PlainText calls is in the desktop API (' + arrCalled.sort().join(', ') + ')', 'not in desktop_api.js: ' + arrMissing.join(', '));
				if (arrDirs.length === 0)
				{
					check(true, 'the plaintext project is not beside this checkout: its copies are not compared here', '');
				}
				else
				{
					['plainText.js', 'plaintextform.js', 'plaintext.css'].forEach(function(strFile_a)
					{
						if (!g_fs.existsSync(g_path.join(arrDirs[0], strFile_a)) || (g_fs.readFileSync(g_path.join(arrDirs[0], strFile_a), 'utf8') !== g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', strFile_a), 'utf8'))) { arrDiffer.push(strFile_a); }
					});
					objTile = JSON.parse(g_fs.readFileSync(g_path.join(arrDirs[0], 'app.json'), 'utf8'));
					check(arrDiffer.length === 0, 'the application (..\\plaintext\\app\\plaintext) and the checkout carry the same plainText.js, plaintextform.js and plaintext.css, byte for byte', arrDiffer.join(', '));
					check(objTile.key === 'plaintext' && objTile.applications.length === 1 && objTile.applications[0].title === 'PlainText' && objTile.applications[0].form === 'PlainTextForm', 'the application\'s one tile is PlainText, form PlainTextForm', JSON.stringify(objTile.applications.map(function(o_a) { return o_a.title + '/' + o_a.form; })));
				}
			})();
			objWindow.$(q('W1', '.ge-wp-close')).trigger('click');
			check(arrClosed.join(',') === 'W1' && objWP.getOutput().slice(-1)[0].text === '> quit', 'the Close button runs the command line "quit", which closes the window', JSON.stringify(arrClosed));
			// the reader: read only
			objReader = new objWindow.PlainTextForm('W2', objAPI, { reader: true, filename: 'letter.cdoc' });
			objReader.Form_onLoad();
		},
		function()
		{
			var arrLit = qa('W2', 'button.ge-wpcommand').filter(function(o_a) { return !o_a.disabled; }).map(function(o_a) { return o_a.textContent; });
			check(q('W2', '.ge-wpdocument').getAttribute('contenteditable') === 'false' && arrLit.join(',') === '\u2713Format buttons,\u2713Ruler,\u2713Structure,Command line,Close,\u00D7,\u00D7,\u00D7' && /Read only/.test(q('W2', '.ge-wpstatus').textContent) && !objReader.getPlainText().isCommandLineShown(), 'the reader: the page cannot be typed in, every button but Close is dimmed (the View menu and the x\'s still work), the status says Read only', arrLit.join(','));
			check(/gidday there/.test(q('W2', '.ge-wpdocument').innerHTML) && /gidday there/.test(q('W1', '.ge-wpdocument').innerHTML) === false, 'two windows at once keep their own documents', q('W2', '.ge-wpdocument').innerHTML);
			objReader.getPlainText().execute('replace gidday x');
			check(/read only/.test(objReader.getPlainText().getOutput().slice(-1)[0].text) && /gidday there/.test(q('W2', '.ge-wpdocument').innerHTML), 'the reader refuses a command that would change the document', '');
		}
	]);
})();
