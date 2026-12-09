// the Todo demonstration application: loaded as a sample in the builder, built, run as a package, a todo ticked off
// by its code-behind, the lister refreshing itself
// usage: node test-todo.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Todo sample');

// a page with the shell's parts the forms expect, a fake server with volumes, and a fake api.desktop over it
function makeWorld()
{
	var objWorld = {};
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


// ---- the Todo sample: loaded through the Project form, built, deployed, run, a todo ticked off by its code-behind
function runTodo(objWorld_a, cbDone_a)
{
	var objWindow = objWorld_a.window;

	objWorld_a.api.openApplication('CyborgDesignerForm', '^', 'u1', {}, function()
	{
		setTimeout(function()
		{
			var objBuilder = findWindow(objWorld_a, 'CyborgDesignerForm');

			objWindow.$('#' + objBuilder.id + ' .ge-developermenu button').filter(function() { return objWindow.$(this).text() === 'Project'; }).trigger('click');

			setTimeout(function()
			{
				var objProject = findWindow(objWorld_a, 'CyborgDesignerChildForm', 'frmProject');
				var objBody = objWindow.$('#' + objProject.id);

				check(objBody.find('.ge-field-SAMPLES__SAMPLE option[value="todo"]').length === 1, 'project form (a formbuilder form): offers the todo sample', objBody.find('.ge-field-SAMPLES__SAMPLE').html());
				objBody.find('.ge-field-SAMPLES__SAMPLE').val('todo');
				objBody.find('.ge-field-SAMPLES__LOAD').trigger('click');
				objWindow.$('.ge-dialog-ok').trigger('click');

				setTimeout(function()
				{
					var arrMain = objWindow.$('#' + objBuilder.id + ' .ge-mainmenu button').map(function() { return objWindow.$(this).text(); }).get();

					check(arrMain.indexOf('Todos') !== -1 && arrMain.indexOf('New Todo') !== -1, 'sample loaded: the MAIN bar becomes the Todo app\'s (' + arrMain.join(', ') + ')', '');
					objWindow.$('#' + objBuilder.id + ' .ge-developermenu button').filter(function() { return objWindow.$(this).text() === 'Build'; }).trigger('click');

					setTimeout(function()
					{
						var objBuild = findWindow(objWorld_a, 'CyborgDesignerChildForm', 'frmBuild');
						var objBuildBody = objWindow.$('#' + objBuild.id);

						check(objBuildBody.find('.ge-field-BUILD__CODE').val() === 'todo', 'build form: application code defaults to the project name (todo)', objBuildBody.find('.ge-field-BUILD__CODE').val());
						objBuildBody.find('[data-operation="BUILD"]').trigger('click');

						setTimeout(function()
						{
							var objPackage = objWorld_a.files.n['todo-1.0.0.cdpkg.json'] ? JSON.parse(objWorld_a.files.n['todo-1.0.0.cdpkg.json']) : null;

							check(objPackage !== null && objPackage.project.types.todo && Object.keys(objPackage.project.types.todo).length === 5 && /frmEntity_TODO/.test(String(objPackage.project.types.formlayout['todo.js'] || '')), 'build: todo-1.0.0 carries 5 seed todos, the lookups and the code-behind (formlayout/todo.js, frmEntity_TODO)', Object.keys(objWorld_a.files.n).join(', '));
							objWorld_a.files.p['todo-1.0.0.cdpkg.json'] = objWorld_a.files.n['todo-1.0.0.cdpkg.json'];

							objWorld_a.api.openApplication('CyborgAppForm', '^', 'u1', { 'package': 'p:todo-1.0.0.cdpkg.json' }, function()
							{
								setTimeout(function()
								{
									var objApp = findWindow(objWorld_a, 'CyborgAppForm');
									var objAppBody = objWindow.$('#' + objApp.id);

									check(/todo/i.test(objAppBody.find('.ge-formheader span').text()) && objAppBody.find('.ge-app-menu .ge-submenu .ge-menuitem').length === 2, 'run: the Todo app window with its menu and the Lookups dropdown', objAppBody.find('.ge-formheader span').text());
									objAppBody.find('.ge-app-menu button').filter(function() { return objWindow.$(this).text() === 'Todos'; }).trigger('click');

									setTimeout(function()
									{
										var objLister = findWindow(objWorld_a, 'CyborgAppChildForm', 'frmEntityLister');
										var objListBody = objWindow.$('#' + objLister.id);
										var objRow = objListBody.find('.ge-list-row').filter(function() { return objWindow.$(this).text().indexOf('T004') !== -1; }).first();

										check(objListBody.find('.ge-list-row').length === 5 && objListBody.find('[data-operation="EDIT"]').length === 1, 'run: the Todos lister shows the 5 seed rows with the default operations', objListBody.find('.ge-list-row').length + ' rows, ' + objListBody.find('[data-operation]').length + ' ops');
										objRow.trigger('click');
										objListBody.find('[data-operation="EDIT"]').trigger('click');

										setTimeout(function()
										{
											// the lister opens the entity's own form, frmEntity_TODO (formlayout/todo.js), not the default
											var objForm = findWindow(objWorld_a, 'CyborgAppChildForm', 'frmEntity_TODO');
											var objFormBody = objForm ? objWindow.$('#' + objForm.id) : null;

											check(objForm !== null && objFormBody.find('select[data-fieldname="PRIORITY"] option').length === 5, 'run: T004 opens with its priority list', objForm ? objFormBody.text().substring(0, 80) : 'no form');
											objFormBody.find('input[data-fieldname="DONE"]').prop('checked', true).trigger('change');
											check(objFormBody.find('select[data-fieldname="STATUS"]').val() === 'DONE', 'run: code-behind - ticking Done sets the status to DONE', objFormBody.find('select[data-fieldname="STATUS"]').val());
											objFormBody.find('.ge-save').trigger('click');

											setTimeout(function()
											{
												var objData = objWorld_a.files.u['todo-prod.data.json'] ? JSON.parse(objWorld_a.files.u['todo-prod.data.json']) : null;

												check(objData !== null && objData.types.todo && objData.types.todo.t004 && JSON.stringify(objData.types.todo.t004).indexOf('"DONE"') !== -1, 'run: the ticked todo is saved in todo-prod.data.json in the data folder (u:), not the space', Object.keys(objWorld_a.files.space).join(', '));
												check(objListBody.find('.ge-list-row').filter(function() { return objWindow.$(this).text().indexOf('T004') !== -1; }).text().indexOf('DONE') !== -1, 'run: the lister redrew itself after the save (notify)', objListBody.find('.ge-list-row').eq(3).text());
												cbDone_a();
											}, 1200);
										}, 500);
									}, 700);
								}, 400);
							});
						}, 400);
					}, 300);
				}, 400);
			}, 300);
		}, 300);
	});
}

var g_objWorld = makeWorld();

runTodo(g_objWorld, function()
{
	finish();
});
