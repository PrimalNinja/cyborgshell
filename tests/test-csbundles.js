// settings bundles: the shared library, the desktop's Config app (CSConfigForm, CSBundleForm), and csconfig's BL/BS/BD
// on the command line - the same files, so either deploys what the other saved
// usage: node test-csbundles.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Settings bundles');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="C1"><div class="ge-formbody"></div></div><div id="B1"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objFiles = {};
	var arrOpened = [];
	var arrClosed = [];
	var arrSteps = [];
	var objAPI = null;
	var objConfig = null;
	var objBundleForm = null;
	var arrInputs = [];
	var arrPrinted = [];
	var objLS = null;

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

	function answer(strText_a)
	{
		var fnNext = arrInputs.shift();

		if (fnNext)
		{
			fnNext(strText_a);
		}
	}

	objLS = objWindow.localStorage;
	objLS.setItem('cyborgshell-config-desktop', JSON.stringify({ youtube: true, youtubeURL: 'https://youtu.be/dQw4w9WgXcQ' }));
	objLS.setItem('cyborgshell-config-tablesetups', JSON.stringify([{ name: 'Class', seats: { top: [], right: [], bottom: [{ root: true }], left: [] } }]));
	objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 10, rules: 'energy' }));
	objLS.setItem('cyborgshell-config-autorun', JSON.stringify('desktop'));
	objLS.setItem('cyborgshell-config-ollama-model', JSON.stringify('llama3.2:latest'));
	objLS.setItem('cyborgshell-config-zoscii-apikeys', JSON.stringify('5345435245540A'));

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'c', 'csbundles.js'), 'utf8') + '\nwindow.csbundles = csbundles;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.localListData = localListData;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'csbundlesform.js'), 'utf8') + '\nwindow.CSBundlesForm = CSBundlesForm;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'csbundleform.js'), 'utf8') + '\nwindow.CSBundleForm = CSBundleForm;');
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		listForm: null,
		dialogAlert: function(strMessage_a, cb_a) { if (cb_a) { cb_a(); } },
		dialogConfirm: function(strMessage_a, cb_a) { cb_a(true); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		getOpener: function() { return { userID: 'root1', orientation: '^' }; },
		openApplication: function(strForm_a, strOrientation_a, strUser_a, objParameters_a) { arrOpened.push({ form: strForm_a, parameters: objParameters_a }); },
		closeForm: function(strID_a) { arrClosed.push(strID_a); },
		listFiles: function(strPattern_a, cb_a) { var objRe = new RegExp('^' + strPattern_a.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$'); setTimeout(function() { cb_a(Object.keys(objFiles).filter(function(s_a) { return objRe.test(s_a); }).map(function(s_a) { return { filename: s_a, filesize: objFiles[s_a].length }; })); }, 0); },
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '' }); }, 0); },
		deleteFile: function(strName_a, cb_a) { delete objFiles[strName_a]; setTimeout(function() { cb_a({ error: '' }); }, 0); }
	};

	arrSteps = [
		// ---- the library
		function()
		{
			var cs = objWindow.csbundles;
			var objCounts = cs.groupCounts();
			var objBundle = cs.make('Exhibit', 'for the museum', ['desktop', 'tables']);

			check(cs.groupOf('desktop') === 'desktop' && cs.groupOf('tablesetups') === 'tables' && cs.groupOf('robotbattle') === 'robotbattle' && cs.groupOf('ollama-model') === 'ai' && cs.groupOf('autorun') === 'autorun', 'bundles: settings sort into groups (desktop, tables, Robot Battle, AI services, autorun)', JSON.stringify(objCounts));
			check(Object.keys(objBundle.settings).sort().join(',') === 'desktop,tablesetups' && objBundle.settings.desktop.youtube === true, 'bundles: a bundle holds just the groups chosen', JSON.stringify(objBundle.settings));
			check(!cs.currentSettings().hasOwnProperty('zoscii-apikeys') && !cs.make('All', '', ['desktop', 'tables', 'robotbattle', 'autorun', 'ai', 'other']).settings.hasOwnProperty('zoscii-apikeys'), 'bundles: the API keys (cyborgshell-config-zoscii-apikeys) never go in, even with everything ticked', JSON.stringify(Object.keys(cs.make('All', '', ['other']).settings)));

			// ---- the desktop app: the lister, New bundle
			objAPI.listForm = require('./fixtures/listform-stub.js')(objWindow, objAPI);
			objConfig = new objWindow.CSBundlesForm('C1', objAPI, {});
			objConfig.Form_onLoad();
		},
		function()
		{
			check(/No bundles yet/.test(objWindow.document.querySelector('#C1 .ge-csstatus').textContent), 'config app: starts with no bundles', objWindow.document.querySelector('#C1 .ge-csstatus').textContent);
			objWindow.$('#C1 .ge-csnew').trigger('click');
			check(arrOpened.length === 1 && arrOpened[0].form === 'CSBundleForm', 'config app: New bundle opens the bundle form', JSON.stringify(arrOpened));
			objBundleForm = new objWindow.CSBundleForm('B1', objAPI, arrOpened[0].parameters);
			objBundleForm.Form_onLoad();
		},
		function()
		{
			check(objWindow.document.querySelector('#B1 [name="BUNDLE__GROUPDESKTOP"]') && /\(1 here\)/.test(objWindow.document.querySelector('#B1 .ge-cbform').textContent), 'bundle form: a tickbox for each group, with how many settings it has here', '');
			objBundleForm.getFormRenderer().setData({ BUNDLE__NAME: 'Robot night', BUNDLE__DESCRIPTION: 'game and tables', BUNDLE__GROUPROBOTBATTLE: true, BUNDLE__GROUPTABLES: true });
			objWindow.$('#B1 .ge-cbsave').trigger('click');
		},
		function()
		{
			var objSaved = JSON.parse(objFiles['csbundle-robot-night.json'] || '{}');

			check(objSaved.name === 'Robot night' && Object.keys(objSaved.settings).sort().join(',') === 'robotbattle,tablesetups' && arrClosed.indexOf('B1') !== -1, 'bundle form: Save writes csbundle-robot-night.json with the groups ticked, and closes', objFiles['csbundle-robot-night.json']);
		},
		function()
		{
			var arrIDs = Array.prototype.map.call(objWindow.document.querySelectorAll('#C1 tr.ge-list-row[data-id]'), function(o_a) { return o_a.getAttribute('data-id'); }).filter(function(s_a) { return s_a; });

			check(arrIDs.join(',') === 'csbundle-robot-night.json', 'config app: the new bundle is in the list', arrIDs.join(','));

			// deploy onto a machine whose settings differ
			objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 3 }));
			objWindow.$('#C1 tr.ge-list-row[data-id="csbundle-robot-night.json"]').trigger('click');
			objWindow.$('#C1 .ge-operation-deploy').trigger('click');
		},
		function()
		{
			check(JSON.parse(objLS.getItem('cyborgshell-config-robotbattle')).robots === 10, 'config app: Deploy puts the bundle\'s settings on this machine', objLS.getItem('cyborgshell-config-robotbattle'));
			// text is stored as the shell stores it (JSON), so csconfig reads autorun back
			objWindow.csbundles.save(objAPI, 'Autorun only', '', ['autorun'], function() {});
			objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 99 }));
			objWindow.$('#C1 tr.ge-list-row[data-id="csbundle-robot-night.json"]').trigger('click');
			objWindow.$('#C1 .ge-operation-update').trigger('click');
		},
		function()
		{
			check(JSON.parse(objFiles['csbundle-robot-night.json']).settings.robotbattle.robots === 99, 'config app: Update saves the bundle again from the settings now', '');
			objLS.setItem('cyborgshell-config-autorun', JSON.stringify('textedit.js'));
			objWindow.csbundles.deploy(objAPI, 'csbundle-autorun-only.json', function() {});

			// ---- the command line: csconfig's BS saves, BL lists, BD deploys - the same files
			objWindow.api = {
				commandline: ['run', 'csconfig.js'],
				cls: function() {}, end: function() {}, print: function(s_a) { arrPrinted.push(String(s_a)); },
				input: function(s_a, fn_a) { arrInputs.push(fn_a); },
				loadFile: function(strName_a, cb_a) { var strPath = g_path.join(g_strRootDir, 'c', strName_a); setTimeout(function() { cb_a(g_fs.existsSync(strPath) ? { error: '', content: g_fs.readFileSync(strPath, 'utf8').replace(/^\uFEFF/, '') } : objAPI.loadFile.length ? { error: 'File does not exist.', content: '' } : null); }, 0); },
				saveFile: objAPI.saveFile, listFiles: objAPI.listFiles, deleteFile: objAPI.deleteFile,
				loadLocalData: function(s_a, cb_a) { var strValue = objLS.getItem('cyborgshell-config-' + s_a); cb_a(strValue === null ? null : JSON.parse(strValue)); }, saveLocalData: function(s_a, v_a, cb_a) { objLS.setItem('cyborgshell-config-' + s_a, JSON.stringify(v_a)); cb_a(true); }
			};
			// bundle files come from the space, the language file from public/
			objWindow.api.loadFile = function(strName_a, cb_a)
			{
				var strPath = g_path.join(g_strRootDir, 'c', strName_a);

				if (objFiles.hasOwnProperty(strName_a))
				{
					objAPI.loadFile(strName_a, cb_a);
				}
				else
				{
					setTimeout(function() { cb_a(g_fs.existsSync(strPath) ? { error: '', content: g_fs.readFileSync(strPath, 'utf8').replace(/^\uFEFF/, '') } : { error: 'File does not exist.', content: '' }); }, 0);
				}
			};
			objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'c', 'csconfig.js'), 'utf8'));
		},
		function()
		{
			check(objLS.getItem('cyborgshell-config-autorun') === '"desktop"', 'bundles: deployed text is stored as the shell stores it (JSON), so autorun reads back', objLS.getItem('cyborgshell-config-autorun'));
			delete objFiles['csbundle-autorun-only.json'];
			answer('MORE');
		},
		function()
		{
			check(arrPrinted.some(function(s_a) { return /^BS\. /.test(s_a); }) && arrPrinted.some(function(s_a) { return /^BD\. /.test(s_a); }), 'csconfig: MORE has the bundle options (BL, BS, BD)', '');
			answer('BS');
		},
		function()
		{
			answer('Desk only');
		},
		function()
		{
			answer('just the background');
		},
		function()
		{
			answer('D');
		},
		function()
		{
			var objSaved = JSON.parse(objFiles['csbundle-desk-only.json'] || '{}');

			check(objSaved.name === 'Desk only' && Object.keys(objSaved.settings).join(',') === 'desktop', 'csconfig: BS saves a bundle (groups by letter: D = desktop)', objFiles['csbundle-desk-only.json']);
			answer('');
		},
		function()
		{
			answer('BL');
		},
		function()
		{
			check(arrPrinted.some(function(s_a) { return /1\. Desk only/.test(s_a); }) && arrPrinted.some(function(s_a) { return /2\. Robot night/.test(s_a); }), 'csconfig: BL lists the bundles (in name order, the app\'s too)', arrPrinted.slice(-4).join(' | '));
			answer('');
		},
		function()
		{
			objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 1 }));
			answer('BD');
		},
		function()
		{
			answer('2');
		},
		function()
		{
			check(JSON.parse(objLS.getItem('cyborgshell-config-robotbattle')).robots === 99, 'csconfig: BD deploys a bundle the desktop app saved', objLS.getItem('cyborgshell-config-robotbattle'));
			answer('');
		},
		function()
		{
			// csconfig's D with a csconfig.json whose keys are empty: the keys here stay
			objFiles['csconfig.json'] = JSON.stringify({ 'zoscii-apikeys': '', 'gemini-model': 'gemini-3.8-flash' });
			objLS.setItem('cyborgshell-config-zoscii-apikeys', JSON.stringify('5345'));
			answer('MAIN');
		},
		function()
		{
			answer('D');
		},
		function()
		{
			answer('y');
		},
		function()
		{
			check(objLS.getItem('cyborgshell-config-zoscii-apikeys') === '"5345"' && objLS.getItem('cyborgshell-config-gemini-model') === '"gemini-3.8-flash"', 'csconfig: D with an empty keys entry keeps the keys here (the rest deploys)', objLS.getItem('cyborgshell-config-zoscii-apikeys'));
			answer('');
		},
		function()
		{
			// and the app sees the one csconfig saved
			objConfig.Form_onBeforeClose();
			objWindow.$('#C1 .ge-formbody').html('');
			objConfig = new objWindow.CSBundlesForm('C1', objAPI, {});
			objConfig.Form_onLoad();
		},
		function()
		{
			check(objConfig.getBundles().map(function(o_a) { return o_a.name; }).join(',') === 'Desk only,Robot night', 'config app: lists the bundle csconfig saved too', objConfig.getBundles().map(function(o_a) { return o_a.name; }).join(','));
			objWindow.$('#C1 tr.ge-list-row[data-id="csbundle-desk-only.json"]').trigger('click');
			objWindow.$('#C1 .ge-operation-delete').trigger('click');
		},
		function()
		{
			check(!objFiles.hasOwnProperty('csbundle-desk-only.json') && objConfig.getBundles().length === 1, 'config app: Delete removes the bundle file', Object.keys(objFiles).join(','));
		}
	];
	setTimeout(step, 50);
})();
