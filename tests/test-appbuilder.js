// the Application Builder: inside CyborgDesktop (its files from b:, the builder project) and standalone (its own
// index.html) - both run, from the same files
// usage: node test-appbuilder.js <repository dir>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a)
	{
		g_intPassed++;
		console.log('  PASS  ' + strName_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a);
	}
}

function finish()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
}

console.log('Application Builder');

// ---- inside the desktop: the real application window, its files served from b: (the builder project)
function insideDesktop(cbDone_a)
{
	var strBuilderDir = g_path.join(g_strRootDir, 'home', 'builder');
	var objWindow = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="F1" style="width: 600px; height: 400px;"><div class="ge-formheader"><span></span></div><div class="ge-formbody"></div></div><div id="F2"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var arrLoaded = [];
	var arrOpened = [];
	var objAPI = null;
	var objForm = null;
	var objButton = null;

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	// what the real page already has when the builder starts: the shell's getGUID and processArray (cyborgShell_API.js) and the
	// desktop's textEditor (d:) - so a builder file isn't wrongly taken for loaded because the page has one of its names
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var strShellAPI = g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'), 'utf8').replace(/\r\n/g, '\n');

		// every global the API file defines before its tab handlers: getGUID and processArray
		objWindow.eval(strShellAPI.substring(strShellAPI.indexOf('function getGUID()'), strShellAPI.indexOf('function childTabHandler(')));
		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'd', 'textEditor.js'), 'utf8'));
	})();
	// the shell's own js/ (formRenderer, listRenderer) as the page would fetch them
	objWindow.$.ajax = function(objOptions_a)
	{
		var strPath = g_path.join(g_strRootDir, objOptions_a.url);

		if (g_fs.existsSync(strPath))
		{
			objWindow.eval(g_fs.readFileSync(strPath, 'utf8'));
			objOptions_a.success();
		}
		else
		{
			objOptions_a.error();
		}
	};
	objAPI = {
		toolbarFit: function() { }, element: function(strSelector_a, strSub_a) { return strSub_a ? objWindow.$(strSelector_a).find(strSub_a) : objWindow.$(strSelector_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		// the server: b: names from the builder project (for someone who has it); anything else isn't there
		loadFile: function(strName_a, cb_a)
		{
			var strPath = '';

			arrLoaded.push(strName_a);
			strPath = /^b:/.test(strName_a) ? g_path.join(strBuilderDir, strName_a.substring(2)) : '';
			if ((strPath.length > 0) && g_fs.existsSync(strPath))
			{
				cb_a({ error: '', content: g_fs.readFileSync(strPath, 'utf8') });
			}
			else
			{
				cb_a({ error: 'File not found.', content: '' });
			}
		},
		saveFile: function(strName_a, strContent_a, cb_a) { cb_a({ error: '' }); },
		listFiles: function(strPattern_a, cb_a) { cb_a({ error: '', files: [] }); },
		deleteFile: function(strName_a, cb_a) { cb_a({ error: '' }); },
		getOpener: function() { return { userID: 'u1', orientation: '^' }; },
		openApplication: function(strForm_a, strOrientation_a, strUserID_a, objParameters_a, cb_a)
		{
			arrOpened.push({ form: strForm_a, parameters: objParameters_a });
			if (cb_a)
			{
				cb_a({});
			}
		},
		closeForm: function() {},
		bringFormToFront: function() {},
		forms: []
	};
	objWindow.eval(g_fs.readFileSync(g_path.join(strBuilderDir, 'cyborgdesignerform.js'), 'utf8') + '\n' + g_fs.readFileSync(g_path.join(strBuilderDir, 'cyborgdesignerchildform.js'), 'utf8') + '\nwindow.CyborgDesignerForm = CyborgDesignerForm; window.CyborgDesignerChildForm = CyborgDesignerChildForm;');
	objForm = new objWindow.CyborgDesignerForm('F1', objAPI, {});
	objForm.Form_onLoad();

	setTimeout(function()
	{
		var arrPlain = arrLoaded.filter(function(s_a) { return !/^b:/.test(s_a); });
		var strTitle = objWindow.$('#F1 .ge-formheader span').first().text();
		var arrDeveloper = objWindow.$('#F1 .ge-developermenu button').map(function() { return objWindow.$(this).text(); }).get();
		var objChild = null;

		check(arrLoaded.indexOf('b:cyborgDesigner.js') !== -1 && arrLoaded.indexOf('b:cyborgMenuDesigner.js') !== -1 && arrLoaded.indexOf('b:projectStore.js') !== -1 && arrLoaded.indexOf('b:cyborgDesigner.css') !== -1 && arrLoaded.indexOf('b:cyborgMenuDesigner.css') !== -1 && arrPlain.length === 0, 'desktop: every one of its files comes from b: (the builder project) - none from the space', 'plain-name loads: ' + arrPlain.join(', '));
		check(/^Application Builder - builder project$/.test(strTitle) && objWindow.$('#F1 .ge-designer-title').length === 0, 'desktop: the window title names it and its project (no second title line in the window)', strTitle);
		check(objForm.Form_getWindowSize().width >= 700 && objForm.Form_getWindowSize().height >= 400, 'desktop: it opens as a workspace, not the smallest window', JSON.stringify(objForm.Form_getWindowSize()));
		check(arrDeveloper.length > 0 && objWindow.$('#F1 .ge-mainmenu').length === 1, 'desktop: the DEVELOPER bar (' + arrDeveloper.join(', ') + ') and the MAIN bar', arrDeveloper.join(', '));
		objButton = objWindow.$('#F1 .ge-developermenu button').filter(function() { return !objWindow.$(this).hasClass('ge-submenu-toggle'); }).first();
		objButton.trigger('click');
		check(arrOpened.length === 1 && arrOpened[0].form === 'CyborgDesignerChildForm' && arrOpened[0].parameters.formName, 'desktop: a DEVELOPER item opens its window as a desktop window (' + (arrOpened[0] ? arrOpened[0].parameters.formName : '') + ')', JSON.stringify(arrOpened.map(function(o_a) { return o_a.form; })));
		if (arrOpened.length > 0)
		{
			objChild = new objWindow.CyborgDesignerChildForm('F2', objAPI, arrOpened[0].parameters);
			objChild.Form_onLoad();
			check(objWindow.$('#F2 .ge-formbody').children().length > 0 && !/could not|not found|error/i.test(objWindow.$('#F2 .ge-formbody').text()), 'desktop: that window shows its form', objWindow.$('#F2 .ge-formbody').text().substring(0, 120));
		}
		cbDone_a();
	}, 200);
}

// ---- standalone: the real index.html, loading its own files
function standalone(cbDone_a)
{
	var strPage = g_path.join(g_strRootDir, 'tools', 'applicationbuilder', 'index.html');

	JSDOM.fromFile(strPage, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true }).then(function(objDom_a)
	{
		var objWindow = objDom_a.window;
		var arrErrors = [];

		objWindow.addEventListener('error', function(objEvent_a)
		{
			arrErrors.push(objEvent_a.message);
		});
		objWindow.addEventListener('load', function()
		{
			setTimeout(function()
			{
				var strTitle = objWindow.document.querySelector('.gecd-title').textContent;
				var intDeveloper = objWindow.document.querySelectorAll('#ge-developermenu button').length;

				check(/^Application Builder - /.test(strTitle) && arrErrors.length === 0, 'standalone: index.html starts on its own and calls itself the Application Builder', strTitle + ' ' + arrErrors.join('; '));
				check(intDeveloper > 0, 'standalone: its DEVELOPER bar is there (' + intDeveloper + ' items)', '');
				// the menu designer: its own component (cyborgMenuDesigner, gsmd- classes), and saving a menu writes its
				// items as MENUOPERATION records in the project
				objWindow.g_objOS.openForm('frmMenuDesigner', { subtype: 'menulayout', code: 'main', mode: 'edit' }, null);
				setTimeout(function()
				{
					var objStore = objWindow.g_objOS.store();
					var intMenuDesigner = objWindow.document.querySelectorAll('.gemd-container').length;
					var intFormDesigner = objWindow.document.querySelectorAll('.gecd-container').length;
					var arrBefore = Object.keys(objStore.getProject().types.menuoperation || {}).filter(function(k) { return k.indexOf('main--') === 0; }).sort();
					objStore.getProject().types.menuoperation['main--stale'] = { code: 'main--stale', sections: [] };
					Array.prototype.filter.call(objWindow.document.querySelectorAll('button'), function(b) { return /^Save$/.test(b.textContent.trim()); })[0].click();
					setTimeout(function()
					{
						var arrAfter = Object.keys(objStore.getProject().types.menuoperation || {}).filter(function(k) { return k.indexOf('main--') === 0; }).sort();
						check(intMenuDesigner === 1 && intFormDesigner === 0, 'standalone: the Menu Designer is cyborgMenuDesigner (gsmd-), not the form designer', 'gsmd=' + intMenuDesigner + ' gscd=' + intFormDesigner);
						check(arrAfter.join(',') === 'main--test1,main--test2,main--tests,main--usersettings' && arrBefore.join(',') === arrAfter.join(','), 'standalone: saving MAIN writes its items as MENUOPERATION records and drops a stale one', arrAfter.join(','));
						objWindow.close();
						cbDone_a();
					}, 400);
				}, 600);
			}, 300);
		});
	});
}

insideDesktop(function()
{
	standalone(function()
	{
		// the builder project is the standalone's files, flat (what tools/build-builder.sh copies)
		var arrMissing = [];

		['js', 'css', 'desktop'].forEach(function(strDir_a)
		{
			g_fs.readdirSync(g_path.join(g_strRootDir, 'tools', 'applicationbuilder', strDir_a)).forEach(function(strName_a)
			{
				var strBuilt = g_path.join(g_strRootDir, 'home', 'builder', strName_a);

				if (/\.(js|css)$/.test(strName_a) && (['os.js', 'startup.js', 'os.css'].indexOf(strName_a) === -1))
				{
					if (!g_fs.existsSync(strBuilt) || (g_fs.readFileSync(strBuilt, 'utf8') !== g_fs.readFileSync(g_path.join(g_strRootDir, 'tools', 'applicationbuilder', strDir_a, strName_a), 'utf8')))
					{
						arrMissing.push(strName_a);
					}
				}
			});
		});
		check(arrMissing.length === 0, 'the builder project is the standalone\'s files (as build-builder copies them)', arrMissing.join(', '));
		finish();
	});
});
