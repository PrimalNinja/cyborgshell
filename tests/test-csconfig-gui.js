// the Config app (csconfig on the desktop): one formbuilder form, its sections folding (Read me, Miscellaneous,
// Handlers, Providers, Services, Backup, Bundles, All settings), the lists as lister fields, the actions in dialogs
// usage: node test-csconfig-gui.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Config app');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="C1"><div class="ge-formbody"></div></div><div id="C2"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objFiles = { 'desktop.js': 'x', 'textedit.js': 'x', 'chatgpt.js': 'x', 'notes.txt': 'x' };
	var arrOpened = [];
	var arrAlerts = [];
	var arrConfirms = [];
	var arrPrompts = [];
	var arrPromptAnswers = [];
	var arrSteps = [];
	var objAPI = null;
	var objLS = objWindow.localStorage;
	var objConfig = null;
	var arrAjax = [];

	function step()
	{
		var fnNext = arrSteps.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(step, 120);
		}
		else
		{
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 20);
		}
	}

	function q(s_a)
	{
		return objWindow.document.querySelector('#C1 ' + s_a);
	}

	function $q(s_a)
	{
		return objWindow.$('#C1 ' + s_a);
	}

	function section(strCode_a)
	{
		return q('.gecr-section[data-sectionid="section-' + strCode_a + '"]');
	}

	function isOpen(strCode_a)
	{
		return section(strCode_a).className.indexOf('gecr-section-collapsed') === -1;
	}

	function lister(strContainer_a)
	{
		return q('.ge-field-' + strContainer_a + '__ITEMS');
	}

	function rowIDs(strContainer_a)
	{
		return Array.prototype.map.call(lister(strContainer_a).querySelectorAll('tr.ge-list-row[data-id]'), function(o_a) { return o_a.getAttribute('data-id'); });
	}

	function op(strContainer_a, strCode_a)
	{
		return lister(strContainer_a).querySelector('.ge-operation-' + strCode_a);
	}

	function click(objElement_a)
	{
		objWindow.$(objElement_a).trigger('click');
	}

	function selectRow(strContainer_a, strID_a)
	{
		click(lister(strContainer_a).querySelector('tr.ge-list-row[data-id="' + strID_a + '"]'));
	}

	function button(strName_a)
	{
		return q('.ge-field-BACKUP__' + strName_a);
	}

	objLS.setItem('cyborgshell-config-autorun', JSON.stringify('desktop.js'));
	objLS.setItem('cyborgshell-config-ai-provider', JSON.stringify('ollama'));
	objLS.setItem('cyborgshell-config-chatgpt-handler', JSON.stringify('chatgpt'));
	objLS.setItem('cyborgshell-config-ollama-endpoint', JSON.stringify('http://192.168.1.101:11434/v1/chat/completions'));
	objLS.setItem('cyborgshell-config-ollama-model', JSON.stringify('llama3.2:latest'));
	objLS.setItem('cyborgshell-config-ollama-flavour', JSON.stringify('ollama'));
	objLS.setItem('cyborgshell-config-claude-model', JSON.stringify('claude-sonnet-4-5'));
	objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 10 }));
	objLS.setItem('cyborgshell-config-zoscii-apikeys', JSON.stringify('4142'));
	objLS.setItem('cyborgshell-somethingelse', 'x');

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	[['c', 'csbundles.js', 'csbundles'], ['js', 'formRenderer.js', 'formRenderer'], ['js', 'listRenderer.js', 'listRenderer'], ['home/desktop', 'fileChooser.js', 'localListData']].forEach(function(a_a)
	{
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, a_a[0], a_a[1]), 'utf8') + '\nwindow.' + a_a[2] + ' = ' + a_a[2] + ';');
	});
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'csconfigform.js'), 'utf8') + '\nwindow.CSConfigForm = CSConfigForm;');
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		// the desktop's dialogs: answered at once - the confirm with objWindow.__confirm (true unless a test says no),
		// the prompt with the next of arrPromptAnswers
		dialogAlert: function(strMessage_a, cb_a) { arrAlerts.push(strMessage_a); if (cb_a) { cb_a(); } },
		dialogConfirm: function(strMessage_a, cb_a) { arrConfirms.push(strMessage_a); cb_a(objWindow.__confirm !== false); },
		dialogPrompt: function(strMessage_a, strDefault_a, cb_a) { arrPrompts.push(strMessage_a); cb_a(arrPromptAnswers.length > 0 ? arrPromptAnswers.shift() : null); },
		getOpener: function() { return { userID: 'root1', orientation: '^' }; },
		openApplication: function(strForm_a, strOrientation_a, strUser_a, objParameters_a, cb_a) { arrOpened.push({ form: strForm_a, parameters: objParameters_a }); if (cb_a) { cb_a(objWindow.__missing ? null : { applicationID: 'x' }, objWindow.__missing ? objWindow.__missing : undefined); } },
		listFiles: function(strPattern_a, cb_a) { var objRe = new RegExp('^' + strPattern_a.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$'); setTimeout(function() { cb_a(Object.keys(objFiles).filter(function(s_a) { return objRe.test(s_a); }).map(function(s_a) { return { filename: s_a }; })); }, 0); },
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '' }); }, 0); },
		deleteFile: function(strName_a, cb_a) { delete objFiles[strName_a]; setTimeout(function() { cb_a({ error: '' }); }, 0); }
	};

	// the lists' boxes have a real height here, so every row is on the one page (no layout in this test page)
	objWindow.$.fn.height = (function(fnHeight_a)
	{
		return function()
		{
			return (this.length && /gscr-lister/.test(String(this[0].className))) ? 2000 : fnHeight_a.apply(this, arguments);
		};
	})(objWindow.$.fn.height);

	objConfig = new objWindow.CSConfigForm('C1', objAPI, {});
	objConfig.Form_onLoad();

	arrSteps = [
		function()
		{
			var arrSections = Array.prototype.map.call(objWindow.document.querySelectorAll('#C1 .gecr-section-collapsible .gecr-section-header'), function(o_a) { return o_a.textContent.trim(); });

			check(q('.gecr-formrenderer') !== null && q('style') === null, 'config: one formbuilder form (no hand-built panes or styles)', '');
			check(arrSections.join(',') === 'Read me,Miscellaneous,Handlers,Providers,Services,Backup,Bundles,All settings', 'config: a folding section for each part, Read me first', arrSections.join(','));
			check(isOpen('readme') && !isOpen('general') && !isOpen('all') && /this machine's configuration/.test(section('readme').textContent) && /Backup to space/.test(section('readme').textContent) && /Deploy to machine/.test(section('readme').textContent), 'read me: open first, the rest folded; says it changes this machine\'s configuration and how to back it up and deploy it elsewhere', '');
			click(section('general').querySelector('.ge-section-toggle'));
			check(isOpen('general') && !isOpen('readme'), 'sections: tapping a header opens it and folds the one that was open (one at a time)', '');
		},
		function()
		{
			var arrOptions = Array.prototype.map.call(objWindow.document.querySelectorAll('#C1 .ge-field-GENERAL__AUTORUN option'), function(o_a) { return o_a.value; });

			check(arrOptions.join(',') === ',chatgpt.js,desktop.js,textedit.js' && q('.ge-field-GENERAL__AUTORUN').value === 'desktop.js', 'miscellaneous: autorun is a list of the space\'s programs, the current one chosen', arrOptions.join(','));
			$q('.ge-field-GENERAL__AUTORUN').val('textedit.js').trigger('change');
			check(objLS.getItem('cyborgshell-config-autorun') === '"textedit.js"' && /start textedit\.js/.test(q('.ge-csstatus').textContent), 'miscellaneous: choosing one saves it straight away', objLS.getItem('cyborgshell-config-autorun'));
			$q('.ge-field-GENERAL__AUTORUN').val('').trigger('change');
			check(objLS.getItem('cyborgshell-config-autorun') === null, 'miscellaneous: (nothing) removes it', '');
			objWindow.csbundles.setSetting('autorun', 'desktop.js');

			// Handlers
			objConfig.showTab('handlers');
			check(isOpen('handlers') && rowIDs('HANDLERS').join(',') === 'chatgpt' && /chatgpt/.test(lister('HANDLERS').textContent), 'handlers: their own section, a lister of each with its program', rowIDs('HANDLERS').join(','));
			arrPromptAnswers = ['story', 'rpggpt'];
			click(op('HANDLERS', 'add'));
			check(objLS.getItem('cyborgshell-config-story-handler') === '"rpggpt"' && rowIDs('HANDLERS').join(',') === 'chatgpt,story' && arrPrompts.length === 2, 'handlers: Add asks the name then the program in dialogs, and lists it', rowIDs('HANDLERS').join(','));
		},
		function()
		{
			selectRow('HANDLERS', 'story');
			click(op('HANDLERS', 'edit'));
			check(arrOpened[arrOpened.length - 1].form === 'CSSettingForm' && arrOpened[arrOpened.length - 1].parameters.key === 'story-handler', 'handlers: Edit opens the setting form on story-handler', JSON.stringify(arrOpened.slice(-1)));
			objWindow.__confirm = false;
			selectRow('HANDLERS', 'story');
			click(op('HANDLERS', 'delete'));
			check(objLS.getItem('cyborgshell-config-story-handler') !== null && /Delete the story handler\?/.test(arrConfirms[arrConfirms.length - 1]), 'handlers: Delete asks in a confirm dialog (No leaves it)', JSON.stringify(arrConfirms.slice(-1)));
			objWindow.__confirm = true;
			click(op('HANDLERS', 'delete'));
			check(objLS.getItem('cyborgshell-config-story-handler') === null && rowIDs('HANDLERS').join(',') === 'chatgpt', 'handlers: Yes deletes the handler', rowIDs('HANDLERS').join(','));
		},
		function()
		{
			// Providers
			objConfig.showTab('providers');
			check(isOpen('providers') && rowIDs('PROVIDERS').join(',') === 'ai' && /ollama/.test(lister('PROVIDERS').textContent), 'providers: a lister of each feature with its service', lister('PROVIDERS').textContent.substring(0, 80));
			arrPromptAnswers = ['spare', 'ollama'];
			click(op('PROVIDERS', 'add'));
			check(objLS.getItem('cyborgshell-config-spare-provider') === '"ollama"' && /\(claude, ollama\)/.test(arrPrompts[arrPrompts.length - 1]), 'providers: Add asks the feature then the service (the services named in the question)', arrPrompts[arrPrompts.length - 1]);
		},
		function()
		{
			selectRow('PROVIDERS', 'spare');
			click(op('PROVIDERS', 'delete'));
			check(objLS.getItem('cyborgshell-config-spare-provider') === null && rowIDs('PROVIDERS').join(',') === 'ai', 'providers: Delete (confirmed in a dialog)', '');
		},
		function()
		{
			// Services
			objConfig.showTab('services');
			check(isOpen('services') && rowIDs('SERVICES').join(',') === 'claude,ollama' && /llama3\.2:latest/.test(lister('SERVICES').textContent) && /ai/.test(lister('SERVICES').querySelector('tr.ge-list-row[data-id="ollama"]').textContent) && /no feature uses it/.test(lister('SERVICES').querySelector('tr.ge-list-row[data-id="claude"]').textContent), 'services: a lister of each service - flavour, model, endpoint, and which features use it', lister('SERVICES').textContent.substring(0, 160));
			click(op('SERVICES', 'new'));
			check(arrOpened[arrOpened.length - 1].form === 'CSServiceForm' && !arrOpened[arrOpened.length - 1].parameters.service, 'services: New opens the Service form (a window of its own)', JSON.stringify(arrOpened.slice(-1)));
			selectRow('SERVICES', 'ollama');
			click(op('SERVICES', 'edit'));
			check(arrOpened[arrOpened.length - 1].form === 'CSServiceForm' && arrOpened[arrOpened.length - 1].parameters.service === 'ollama', 'services: Edit opens the Service form on that service', JSON.stringify(arrOpened.slice(-1)));
			objWindow.__confirm = false;
			selectRow('SERVICES', 'claude');
			click(op('SERVICES', 'delete'));
			check(objLS.getItem('cyborgshell-config-claude-model') !== null, 'services: Delete asks in a confirm dialog (No leaves it)', '');
			objWindow.__confirm = true;
			click(op('SERVICES', 'delete'));
			check(objLS.getItem('cyborgshell-config-claude-model') === null && rowIDs('SERVICES').join(',') === 'ollama', 'services: Yes deletes the service (every one of its settings)', rowIDs('SERVICES').join(','));
		},
		function()
		{
			// All settings
			objConfig.showTab('all');
			check(isOpen('all') && rowIDs('ALL').indexOf('autorun') !== -1 && rowIDs('ALL').indexOf('ollama-model') !== -1 && rowIDs('ALL').indexOf('robotbattle') !== -1 && /Robot Battle/.test(lister('ALL').textContent) && /AI services/.test(lister('ALL').textContent), 'all settings: every setting in a lister, grouped', rowIDs('ALL').join(','));
			selectRow('ALL', 'ollama-model');
			click(op('ALL', 'edit'));
			check(arrOpened[arrOpened.length - 1].form === 'CSServiceForm' && arrOpened[arrOpened.length - 1].parameters.service === 'ollama', 'all settings: Edit on a service\'s setting opens the Service form on that service', JSON.stringify(arrOpened.slice(-1)));
			selectRow('ALL', 'autorun');
			click(op('ALL', 'edit'));
			check(arrOpened[arrOpened.length - 1].form === 'CSSettingForm' && /Opened autorun/.test(q('.ge-csstatus').textContent), 'all settings: Edit on another setting opens the setting form (and says so)', q('.ge-csstatus').textContent);
			objWindow.__missing = 'cssettingform.js not found';
			selectRow('ALL', 'autorun');
			click(op('ALL', 'edit'));
			check(/Could not open CSSettingForm \(cssettingform\.js not found\)/.test(arrAlerts[arrAlerts.length - 1] || ''), 'all settings: if the desktop can\'t open it, it says why (in a dialog)', JSON.stringify(arrAlerts.slice(-1)));
			objWindow.__missing = '';
		},
		function()
		{
			selectRow('ALL', 'robotbattle');
			click(op('ALL', 'delete'));
			check(objLS.getItem('cyborgshell-config-robotbattle') === null && rowIDs('ALL').indexOf('robotbattle') === -1, 'all settings: Delete (confirmed) removes the setting and the row', '');

			// Backup
			objConfig.showTab('backup');
		},
		function()
		{
			check(isOpen('backup') && q('.ge-field-BACKUP__KEYS').value === '4142', 'backup: the box shows this machine\'s keys (encoded)', q('.ge-field-BACKUP__KEYS').value);
			check(/API keys: yes/.test(q('.ge-field-BACKUP__MACHINE').value) && /csconfig\.json: not there/.test(q('.ge-field-BACKUP__SPACE').value) && /csapikeys\.zoc: not there/.test(q('.ge-field-BACKUP__SPACE').value), 'backup: This machine and This space say what\'s there (read-only fields)', q('.ge-field-BACKUP__MACHINE').value + ' / ' + q('.ge-field-BACKUP__SPACE').value);
			check(button('BACKUP').textContent.trim() === 'Backup to space' && button('DEPLOY').textContent.trim() === 'Deploy to machine' && button('KEYBACKUP') !== null && button('KEYDEPLOY') !== null && button('KEYDELETESPACE') !== null && button('CLEAR') !== null, 'backup: the actions are button fields of the form (Backup to space, Deploy to machine, the keys\' own...)', '');
			click(button('BACKUP'));
		},
		function()
		{
			var objSaved = JSON.parse(objFiles['csconfig.json'] || '{}');

			check(objSaved.autorun === 'desktop.js' && objSaved['ollama-model'] === 'llama3.2:latest', 'backup: Backup to space writes csconfig.json', JSON.stringify(objSaved).substring(0, 100));
			objWindow.csbundles.setSetting('autorun', 'changed.js');
			click(button('DEPLOY'));
		},
		function()
		{
			check(objLS.getItem('cyborgshell-config-autorun') === '"desktop.js"', 'backup: Deploy to machine puts it back on this machine', objLS.getItem('cyborgshell-config-autorun'));
			objWindow.csbundles.setSetting('zoscii-apikeys', '4142');
			click(button('KEYBACKUP'));
		},
		function()
		{
			check(objFiles['csapikeys.zoc'] === '4142' && /csapikeys\.zoc: there/.test(q('.ge-field-BACKUP__SPACE').value), 'backup: the keys backed up into the space (and This space says so)', objFiles['csapikeys.zoc']);

			// copy and paste the encoded keys (handy for moving them between machines)
			objWindow.__clipboard = '';
			Object.defineProperty(objWindow.navigator, 'clipboard', { value: { writeText: function(s_a) { objWindow.__clipboard = s_a; } }, configurable: true });
			click(button('KEYCOPY'));
			check(objWindow.__clipboard === '4142', 'backup: Copy puts the encoded keys on the clipboard', objWindow.__clipboard);
			$q('.ge-field-BACKUP__KEYS').val('');
			Object.defineProperty(objWindow.navigator, 'clipboard', { value: undefined, configurable: true });
			click(button('KEYCOPY'));
			check(q('.ge-field-BACKUP__KEYS').value === '4142' && /no clipboard access/.test(q('.ge-csstatus').textContent), 'backup: with no clipboard access (plain http), Copy shows them in the box instead', q('.ge-csstatus').textContent);
			$q('.ge-field-BACKUP__KEYS').val('these are not keys');
			click(button('KEYSTORE'));
			check(objLS.getItem('cyborgshell-config-zoscii-apikeys') === '"4142"' && /isn't an encoded keys block/.test(arrAlerts[arrAlerts.length - 1] || ''), 'backup: pasted text that isn\'t an encoded block is refused in a dialog (the keys untouched)', JSON.stringify(arrAlerts.slice(-1)));
			$q('.ge-field-BACKUP__KEYS').val('0a ff\n42 7c');
			click(button('KEYSTORE'));
			check(objLS.getItem('cyborgshell-config-zoscii-apikeys') === '"0AFF427C"' && q('.ge-field-BACKUP__KEYS').value === '0AFF427C', 'backup: a pasted encoded block is stored (spaces and case tidied), and the box shows it', objLS.getItem('cyborgshell-config-zoscii-apikeys'));
			objWindow.__confirm = false;
			click(button('KEYDELETE'));
			check(objWindow.csbundles.hasAPIKeys(), 'backup: Delete from machine asks in a confirm dialog (No leaves the keys)', '');
			objWindow.__confirm = true;
			click(button('KEYDELETE'));
			check(!objWindow.csbundles.hasAPIKeys() && q('.ge-field-BACKUP__KEYS').value === '', 'backup: Yes deletes the keys, the box empty', '');
			click(button('KEYDEPLOY'));
		},
		function()
		{
			check(objWindow.csbundles.hasAPIKeys(), 'backup: Deploy keys brings them back from the space', '');
			objWindow.__confirm = false;
			click(button('KEYDELETESPACE'));
			check(objFiles.hasOwnProperty('csapikeys.zoc'), 'backup: Delete keys from space asks in a confirm dialog (No leaves the file)', '');
			objWindow.__confirm = true;
			click(button('KEYDELETESPACE'));
		},
		function()
		{
			check(!objFiles.hasOwnProperty('csapikeys.zoc') && /csapikeys\.zoc: not there/.test(q('.ge-field-BACKUP__SPACE').value) && objWindow.csbundles.hasAPIKeys(), 'backup: and deletes the space\'s keys file (this machine\'s keys stay)', q('.ge-field-BACKUP__SPACE').value);
			click(button('DELETECONFIGSPACE'));
		},
		function()
		{
			check(!objFiles.hasOwnProperty('csconfig.json') && objLS.getItem('cyborgshell-config-autorun') !== null, 'backup: Delete from space removes csconfig.json there (this machine\'s settings stay)', '');
			objWindow.__confirm = false;
			click(button('CLEAR'));
			check(objLS.getItem('cyborgshell-config-autorun') !== null, 'backup: Clear machine asks in a confirm dialog (No leaves it)', '');
			objWindow.__confirm = true;
			click(button('CLEAR'));
			check(objLS.getItem('cyborgshell-config-autorun') === null && objLS.getItem('cyborgshell-somethingelse') === null && rowIDs('ALL').length === 0, 'backup: and then clears everything CyborgShell keeps here (All settings empties)', rowIDs('ALL').join(','));

			// Bundles
			objConfig.showTab('bundles');
			click(q('.ge-field-BUNDLES__OPEN'));
			check(arrOpened[arrOpened.length - 1].form === 'CSBundlesForm', 'bundles: Open bundles opens the bundles window', JSON.stringify(arrOpened.slice(-1)));

			// an older csbundles in the page is replaced (past the browser's cache), not used
			objWindow.csbundles = { groups: [] };
			objWindow.$.ajax = function(objOptions_a) { arrAjax.push(objOptions_a.url); };
			objAPI.loadFile = function(strName_a, cb_a) { arrAjax.push('space:' + strName_a); };
			new objWindow.CSConfigForm('C2', objAPI, {}).Form_onLoad();
			check(arrAjax.indexOf('space:csbundles.js') !== -1, 'config: an older csbundles already in the page is replaced by the current one, from the space (an application\'s library)', arrAjax.join(','));
		}
	];
	setTimeout(step, 80);
})();
