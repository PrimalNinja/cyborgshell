// packages: the Application Builder builds a package into n: (non-production), the Packages form lists it, deploys
// it to p: (production) and back, and CyborgAppForm runs a package - its menu, a form, and data kept in the space
// usage: node test-packages.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Packages');

// a page with the shell's parts the forms expect, a fake server with volumes, and a fake api.desktop over it
function makeWorld()
{
	var objWorld = { alerts: [], confirms: [] };
	var strBuilderDir = g_path.join(g_strRootDir, 'home', 'builder');
	var strDesktopDir = g_path.join(g_strRootDir, 'home', 'desktop');
	var objWindow = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var intWindows = 0;

	// the server: the current space, n:, p:, and b: (the builder project on disk); d: is the desktop's files
	objWorld.files = { space: {}, n: {}, p: {}, u: {} };
	objWorld.window = objWindow;
	objWorld.opened = [];

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.$.globalEval = function(strCode_a) { objWindow.eval(strCode_a); };
	objWindow.$.ajax = function(objOptions_a)
	{
		var strPath = g_path.join(g_strRootDir, objOptions_a.url);

		if (g_fs.existsSync(strPath))
		{
			if (objOptions_a.dataType === 'text')
			{
				objOptions_a.success(g_fs.readFileSync(strPath, 'utf8'));
			}
			else
			{
				objWindow.eval(g_fs.readFileSync(strPath, 'utf8'));
				objOptions_a.success();
			}
		}
		else
		{
			objOptions_a.error();
		}
	};

	function volumeAndName(strName_a)
	{
		var strVolume = 'space';
		var strFile = strName_a;

		if (/^[bnpdu]:/i.test(strName_a))
		{
			strVolume = strName_a.substring(0, 1).toLowerCase();
			strFile = strName_a.substring(2);
		}

		return { volume: strVolume, file: strFile };
	}

	function readServer(strName_a)
	{
		var objWhere = volumeAndName(strName_a);
		var strPath = '';
		var strResult = null;

		if (objWhere.volume === 'b')
		{
			strPath = g_path.join(strBuilderDir, objWhere.file);
			strResult = g_fs.existsSync(strPath) ? g_fs.readFileSync(strPath, 'utf8') : null;
		}
		else if (objWhere.volume === 'd')
		{
			strPath = g_path.join(strDesktopDir, objWhere.file);
			strResult = g_fs.existsSync(strPath) ? g_fs.readFileSync(strPath, 'utf8') : null;
		}
		else if (objWorld.files[objWhere.volume] && objWorld.files[objWhere.volume][objWhere.file] !== undefined)
		{
			strResult = objWorld.files[objWhere.volume][objWhere.file];
		}

		return strResult;
	}

	objWorld.api = {
		toolbarFit: function() { }, element: function(strSelector_a, strSub_a) { return strSub_a ? objWindow.$(strSelector_a).find(strSub_a) : objWindow.$(strSelector_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		forms: [],
		loadFile: function(strName_a, cb_a)
		{
			var strContent = readServer(strName_a);

			// a plain name not in the space: the desktop's own files (d:) answer, as the shell does
			if ((strContent === null) && !/^[bnpd]:/i.test(strName_a))
			{
				strContent = readServer('d:' + strName_a);
			}

			cb_a((strContent === null) ? { error: 'File not found.', content: '' } : { error: '', content: strContent });
		},
		saveFile: function(strName_a, strContent_a, cb_a)
		{
			var objWhere = volumeAndName(strName_a);

			if (objWorld.files[objWhere.volume])
			{
				objWorld.files[objWhere.volume][objWhere.file] = strContent_a;
				cb_a({ error: '' });
			}
			else
			{
				cb_a({ error: 'Space is read-only.' });
			}
		},
		listFiles: function(strPattern_a, cb_a)
		{
			var objWhere = volumeAndName(strPattern_a);
			var strRegex = '^' + objWhere.file.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$';
			var objRegex = new RegExp(strRegex, 'i');
			var arrFiles = [];
			var strFile = '';

			if (objWorld.files[objWhere.volume])
			{
				for (strFile in objWorld.files[objWhere.volume])
				{
					if (objWorld.files[objWhere.volume].hasOwnProperty(strFile) && objRegex.test(strFile))
					{
						arrFiles.push({ filename: strFile });
					}
				}
			}

			cb_a(arrFiles, { error: '', files: arrFiles });
		},
		deleteFile: function(strName_a, cb_a)
		{
			var objWhere = volumeAndName(strName_a);

			if (objWorld.files[objWhere.volume] && objWorld.files[objWhere.volume][objWhere.file] !== undefined)
			{
				delete objWorld.files[objWhere.volume][objWhere.file];
				cb_a({ error: '' });
			}
			else
			{
				cb_a({ error: 'File not found.' });
			}
		},
		getOpener: function() { return { userID: 'u1', orientation: '^' }; },
		// the desktop's dialogs: a confirm answers yes at once
		dialogAlert: function(strMessage_a, cb_a) { objWorld.alerts.push(strMessage_a); if (cb_a) { cb_a(); } },
		dialogConfirm: function(strMessage_a, cb_a) { objWorld.confirms.push(strMessage_a); cb_a(true); },
		// a desktop window: the form file from the server, a window div, the instance, onLoad after a tick
		openApplication: function(strForm_a, strOrientation_a, strUserID_a, objParameters_a, cb_a)
		{
			var strID = 'W' + (++intWindows);
			var strCode = readServer(strForm_a.toLowerCase() + '.js');
			var objInstance = null;

			if (strCode === null)
			{
				strCode = readServer('d:' + strForm_a.toLowerCase() + '.js');
			}

			if (strCode === null)
			{
				strCode = readServer('b:' + strForm_a.toLowerCase() + '.js');
			}

			if (strCode === null)
			{
				cb_a(null, 'Form file not found: ' + strForm_a);
			}
			else
			{
				objWindow.eval(strCode + '\nwindow.' + strForm_a + ' = ' + strForm_a + ';');
				objInstance = new objWindow[strForm_a](strID, objWorld.api, objParameters_a);
				objWindow.$('body').append('<div class="ge-form" id="' + strID + '" style="width: 700px; height: 500px;"><div class="ge-formheader"><span>' + strForm_a + '</span></div><div class="ge-formbody"></div></div>');
				objWorld.api.forms.push({ formID: strID, formInstance: objInstance });
				objWorld.opened.push({ id: strID, form: strForm_a, parameters: objParameters_a, instance: objInstance });
				setTimeout(function()
				{
					objInstance.Form_onLoad();
					cb_a({ applicationID: strID });
				}, 10);
			}
		},
		closeForm: function(strID_a)
		{
			var intI = 0;

			for (intI = objWorld.api.forms.length - 1; intI >= 0; intI--)
			{
				if (objWorld.api.forms[intI].formID === strID_a)
				{
					objWorld.api.forms.splice(intI, 1);
					objWindow.$('#' + strID_a).remove();
				}
			}
		},
		bringFormToFront: function() {}
	};

	return objWorld;
}

function findWindow(objWorld_a, strForm_a, strInnerName_a)
{
	var objResult = null;
	var intI = 0;

	for (intI = 0; intI < objWorld_a.opened.length; intI++)
	{
		if ((objResult === null) && (objWorld_a.opened[intI].form === strForm_a) && (!strInnerName_a || (objWorld_a.opened[intI].parameters.formName === strInnerName_a)))
		{
			objResult = objWorld_a.opened[intI];
		}
	}

	return objResult;
}

// ---- 1. the builder builds a package into n:
function buildPackage(objWorld_a, cbDone_a)
{
	var objWindow = objWorld_a.window;

	objWorld_a.api.openApplication('CyborgDesignerForm', '^', 'u1', {}, function()
	{
		setTimeout(function()
		{
			var objBuilder = findWindow(objWorld_a, 'CyborgDesignerForm');
			var objBuildButton = objWindow.$('#' + objBuilder.id + ' .ge-developermenu button').filter(function() { return objWindow.$(this).text() === 'Build'; });

			check(objBuildButton.length === 1, 'builder: the DEVELOPER bar has Build', objWindow.$('#' + objBuilder.id + ' .ge-developermenu').text());
			objBuildButton.trigger('click');

			setTimeout(function()
			{
				var objChild = findWindow(objWorld_a, 'CyborgDesignerChildForm', 'frmBuild');
				var objBody = objChild ? objWindow.$('#' + objChild.id) : null;

				check(objChild !== null && objBody.find('.ge-field-BUILD__CODE').length === 1, 'builder: Build opens the Build form (a formbuilder form) in its own window', '');
				objBody.find('.ge-field-BUILD__CODE').val('demoapp').trigger('change');
				objBody.find('.ge-field-BUILD__TITLE').val('Demo App');
				objBody.find('.ge-field-BUILD__VERSION').val('1.0.0').trigger('change');
				objBody.find('[data-operation="BUILD"]').trigger('click');

				setTimeout(function()
				{
					var strPackage = objWorld_a.files.n['demoapp-1.0.0.cdpkg.json'];
					var objPackage = strPackage ? JSON.parse(strPackage) : null;

					check(objPackage !== null && objPackage.format === 'cdpkg' && objPackage.app.code === 'demoapp' && objPackage.app.version === '1.0.0', 'build: demoapp-1.0.0.cdpkg.json lands in n: (non-production)', Object.keys(objWorld_a.files.n).join(', ') + ' ' + objBody.find('.ge-build-status').text());
					check(objPackage !== null && objPackage.project.types.menulayout && objPackage.project.types.menulayout.main && objPackage.project.types.usersettings, 'build: the package carries the design and the seed rows', objPackage ? Object.keys(objPackage.project.types).join(', ') : '');
					check(objPackage !== null && objPackage.runtime.scripts['frmEntity.js'] && objPackage.runtime.scripts['menuRenderer.js'] && objPackage.runtime.styles['forms.css'] && objPackage.runtime.order.length === 8, 'build: the package carries the runtime (' + (objPackage ? Object.keys(objPackage.runtime.scripts).length : 0) + ' scripts, ' + (objPackage ? Object.keys(objPackage.runtime.styles).length : 0) + ' styles)', '');
					cbDone_a();
				}, 300);
			}, 100);
		}, 300);
	});
}

// ---- 2. the Packages form: lists n:, deploys to p:, removes from p:
function managePackages(objWorld_a, cbDone_a)
{
	var objWindow = objWorld_a.window;

	objWorld_a.api.openApplication('PackagesForm', '^', 'u1', {}, function()
	{
		setTimeout(function()
		{
			var objPackages = findWindow(objWorld_a, 'PackagesForm');
			var objBody = objWindow.$('#' + objPackages.id);
			var objDev = objBody.find('.ge-field-PACKAGES__DEV');
			var objProd = objBody.find('.ge-field-PACKAGES__PROD');
			var arrDevRows = objDev.find('tr.ge-list-row[data-id]');
			var arrProdRows = objProd.find('tr.ge-list-row[data-id]');

			check(objBody.find('.gecr-formrenderer').length === 1 && arrDevRows.length === 1 && arrProdRows.length === 0 && /NON-PRODUCTION/.test(objBody.text()) && /PRODUCTION - everyone/.test(objBody.text()), 'packages: a formbuilder form - two sections, each a lister; non-production lists demoapp 1.0.0, production is empty', 'dev ' + arrDevRows.length + ' prod ' + arrProdRows.length);
			check(objDev.find('.ge-operation-UPLOAD').length === 1 && objDev.find('.ge-operation-DEPLOY').length === 1 && objDev.find('.ge-operation-REMOVE').length === 0 && objProd.find('.ge-operation-REMOVE').length === 1 && objProd.find('.ge-operation-DEPLOY').length === 0, 'packages: each lister\'s toolbar has its own operations (Upload / Deploy for non-production, Remove for production)', '');
			arrDevRows.first().trigger('click');
			objDev.find('.ge-operation-DEPLOY').trigger('click');

			setTimeout(function()
			{
				objDev = objBody.find('.ge-field-PACKAGES__DEV');
				objProd = objBody.find('.ge-field-PACKAGES__PROD');
				check(objWorld_a.files.p['demoapp-1.0.0.cdpkg.json'] !== undefined && objWorld_a.files.n['demoapp-1.0.0.cdpkg.json'] !== undefined && /Deploy demoapp/.test(objWorld_a.confirms[objWorld_a.confirms.length - 1]), 'packages: Deploy (confirmed in the desktop\'s dialog) copies the package into p: and keeps it in n:', Object.keys(objWorld_a.files.p).join(', '));
				check(objProd.find('tr.ge-list-row[data-id]').length === 1 && /yes/.test(objDev.find('tr.ge-list-row[data-id]').text()), 'packages: the lists redraw - production has it, non-production says "in production: yes"', objBody.text().substring(0, 200));
				objProd.find('tr.ge-list-row[data-id]').first().trigger('click');
				objProd.find('.ge-operation-REMOVE').trigger('click');

				setTimeout(function()
				{
					objDev = objBody.find('.ge-field-PACKAGES__DEV');
					check(objWorld_a.files.p['demoapp-1.0.0.cdpkg.json'] === undefined && objWorld_a.files.n['demoapp-1.0.0.cdpkg.json'] !== undefined, 'packages: Remove takes it out of production and leaves non-production alone', Object.keys(objWorld_a.files.p).join(', '));
					// back into production for the run
					objDev.find('tr.ge-list-row[data-id]').first().trigger('click');
					objDev.find('.ge-operation-DEPLOY').trigger('click');
					setTimeout(cbDone_a, 100);
				}, 100);
			}, 100);
		}, 200);
	});
}

// ---- 3. running: the production package as an application, with data saved in the space
function runPackage(objWorld_a, cbDone_a)
{
	var objWindow = objWorld_a.window;

	objWorld_a.api.openApplication('CyborgAppForm', '^', 'u1', { 'package': 'p:demoapp-1.0.0.cdpkg.json' }, function()
	{
		setTimeout(function()
		{
			var objApp = findWindow(objWorld_a, 'CyborgAppForm');
			var objBody = objWindow.$('#' + objApp.id);
			var arrItems = objBody.find('.ge-app-menu button').map(function() { return objWindow.$(this).text(); }).get();

			check(/Demo App/.test(objBody.find('.ge-formheader span').text()) && /PRODUCTION/.test(objBody.text()) && !/NON-PRODUCTION/.test(objBody.text()), 'run: the application window names the app and says PRODUCTION', objBody.find('.ge-formheader span').text() + ' ' + objBody.text().substring(0, 120));
			check(arrItems.length >= 2 && arrItems.indexOf('User Settings') !== -1, 'run: the app\'s MAIN menu is the bar (' + arrItems.join(', ') + '), no DEVELOPER bar', '');
			objBody.find('.ge-app-menu button').filter(function() { return objWindow.$(this).text() === 'User Settings'; }).trigger('click');

			setTimeout(function()
			{
				var objChild = findWindow(objWorld_a, 'CyborgAppChildForm', 'frmEntity');
				var objChildBody = objChild ? objWindow.$('#' + objChild.id) : null;
				var objInput = objChildBody ? objChildBody.find('input[data-fieldname="USERNAME"]') : objWindow.$();

				check(objChild !== null && objInput.length === 1, 'run: User Settings opens the entity form as a desktop window (CyborgAppChildForm)', objChild ? objChildBody.text().substring(0, 100) : 'no window');
				objInput.val('Barney').trigger('change');
				objChildBody.find('.ge-save').trigger('click');

				setTimeout(function()
				{
					var strData = objWorld_a.files.u['demoapp-prod.data.json'];
					var objData = strData ? JSON.parse(strData) : null;

					check(objData !== null && objData.types.usersettings && JSON.stringify(objData.types.usersettings).indexOf('Barney') !== -1, 'run: saving writes the data (not the design) to demoapp-prod.data.json in the data folder (u:), not the space', Object.keys(objWorld_a.files.space).join(', '));
					check(objData !== null && !objData.types.formlayout && !objData.types.menulayout, 'run: the design types stay out of the data file', objData ? Object.keys(objData.types).join(', ') : '');
					check(JSON.parse(objWorld_a.files.p['demoapp-1.0.0.cdpkg.json']).project.types.usersettings.usersettings && JSON.stringify(objWorld_a.files.p['demoapp-1.0.0.cdpkg.json']).indexOf('Barney') === -1, 'run: the package itself is untouched', '');
					cbDone_a();
				}, 1200);
			}, 300);
		}, 300);
	});
}

var g_objWorld = makeWorld();

buildPackage(g_objWorld, function()
{
	managePackages(g_objWorld, function()
	{
		runPackage(g_objWorld, function()
		{
			finish();
		});
	});
});
