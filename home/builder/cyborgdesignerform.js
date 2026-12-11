// desktop/cyborgdesignerform.js
// CyborgDesignerForm - the Application Builder (formerly Cyborg Designer) as a CyborgDesktop application. The window holds the designer's two
// menu bars (DEVELOPER: the builder; MAIN: the application being designed) drawn from the project; every
// form the designer opens (listers, entity forms, the form designer, the code editor, the project form) is a
// desktop window of its own, opened as a CyborgDesignerChildForm that wraps the designer's form.
// The designer's libraries and forms are loaded from the space (install the js/ files there, see README);
// formRenderer and listRenderer come from the shell's js/ folder when the space has no copy.
// The project lives in this browser's local storage and in the space as <name>.cdp.json.
// Parameters: { project: 'name.cdp.json' (optional: open that space file) }
// (c) 2026 Cyborg Unicorn Pty Ltd.
function CyborgDesignerForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objHost = null;
	var m_objStore = null;
	var m_objPersistence = null;
	var m_objDeveloperMenu = null;
	var m_objMainMenu = null;
	var m_arrProjectChangedCB = [];

	// the designer's own files in the space (its js/ folder copied in), in load order
	var m_arrScripts = [
		'space:utils.js',
		'space:formUtils.js',
		'space:projectStore.js',
		'space:projectPersistence.js',
		'space:dialogs.js',
		'space:builderProject.js',
		'space:sampleProjects.js',
		'shell:formRenderer.js',
		'shell:listRenderer.js',
		'space:menuRenderer.js',
		'space:textEditor.js',
		'space:cyborgDesigner.js',
		'space:cyborgMenuDesigner.js',
		'space:frmEntityLister.js',
		'space:frmEntity.js',
		'space:frmLayoutLister.js',
		'space:frmFormDesigner.js',
		'space:frmMenuDesigner.js',
		'space:frmTextEditor.js',
		'space:frmProject.js',
		'space:frmBuild.js'
	];
	var m_arrStyles = ['cyborgDesigner.css', 'cyborgMenuDesigner.css', 'formRenderer.css', 'listRenderer.css', 'textEditor.css', 'forms.css'];

	// ============================================================
	// PRIVATE
	// ============================================================

	function body()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function createHost()
	{
		var objHost = {};

		objHost.host = 'desktop';

		objHost.element = function(strScope_a, strElement_a)
		{
			return api.element(strScope_a, strElement_a);
		};

		objHost.isFunction = function(fn_a)
		{
			return api.isFunction(fn_a);
		};

		objHost.print = function(strMessage_a)
		{
			if (window.console)
			{
				window.console.log(strMessage_a);
			}
		};

		var objDialogs = new dialogs(function(strScope_a, strElement_a)
		{
			return api.element(strScope_a, strElement_a);
		});

		objHost.dialogAlert = function(strMessage_a, cb_a)
		{
			objDialogs.alert(strMessage_a, cb_a);
		};

		objHost.dialogConfirm = function(strMessage_a, cb_a)
		{
			objDialogs.confirm(strMessage_a, cb_a);
		};

		objHost.dialogPrompt = function(strMessage_a, strDefault_a, cb_a)
		{
			objDialogs.prompt(strMessage_a, strDefault_a, cb_a);
		};

		objHost.setFormTitle = function(strFormID_a, strTitle_a)
		{
			api.element('#' + strFormID_a, '.ge-formheader span').first().text(strTitle_a);
		};

		// a designer form's window sized to what's in it (the desktop's measure)
		objHost.fitToContent = function(strFormID_a, strContentSelector_a)
		{
			if (api.isFunction(api.fitToContent))
			{
				api.fitToContent(strFormID_a, strContentSelector_a);
			}
		};

		// a designer form as a desktop window: a CyborgDesignerChildForm wrapping it, facing whoever opened the designer
		objHost.openForm = function(strFormName_a, objParameters_a, cb_a)
		{
			var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };
			var objExisting = findSingleInstance(strFormName_a);

			if (objExisting !== null)
			{
				api.bringFormToFront(objExisting.formID);

				if (api.isFunction(objExisting.inner.Form_onFocus))
				{
					objExisting.inner.Form_onFocus(objParameters_a);
				}
			}
			else
			{
				api.openApplication('CyborgDesignerChildForm', objOpener.orientation, objOpener.userID,
				{
					formName: strFormName_a,
					parameters: objParameters_a || {},
					host: objHost
				},
				function(objApplication_a, strError_a)
				{
					if (!objApplication_a)
					{
						objHost.print('CyborgDesigner: could not open ' + strFormName_a + ': ' + (strError_a || ''));
					}
				});
			}
		};

		objHost.closeForm = function(strFormID_a)
		{
			api.closeForm(strFormID_a);
		};

		objHost.store = function()
		{
			return m_objStore;
		};

		objHost.project = function()
		{
			return m_objPersistence;
		};

		objHost.loadFile = function(strType_a, strCode_a, cb_a)
		{
			m_objStore.loadFile(strType_a, strCode_a, cb_a);
		};

		objHost.saveFile = function(strType_a, strCode_a, objData_a, cb_a)
		{
			m_objStore.saveFile(strType_a, strCode_a, objData_a, cb_a);
		};

		objHost.listFiles = function(strType_a, strPrefix_a, cb_a)
		{
			m_objStore.listFiles(strType_a, strPrefix_a, cb_a);
		};

		objHost.deleteFile = function(strType_a, strCode_a, cb_a)
		{
			m_objStore.deleteFile(strType_a, strCode_a, cb_a);
		};

		// building: the runtime files a package carries come from the builder's own files, a package goes to n:
		objHost.readRuntimeFile = function(strName_a, cb_a)
		{
			if ((strName_a === 'formRenderer.js') || (strName_a === 'listRenderer.js'))
			{
				$.ajax({ url: (window.g_strJSDir || 'js/') + strName_a, dataType: 'text', cache: true, success: function(strText_a)
				{
					cb_a(strText_a);
				}, error: function()
				{
					cb_a(null);
				} });
			}
			else
			{
				loadBuilderFile(strName_a, function(objResponse_a)
				{
					cb_a((objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content) ? objResponse_a.content : null);
				});
			}
		};

		objHost.canSavePackage = function()
		{
			return true;
		};

		objHost.savePackage = function(strFilename_a, strText_a, cb_a)
		{
			api.saveFile('n:' + strFilename_a, strText_a, function(objResponse_a)
			{
				if (typeof window.g_fnCyborgDesktopRefreshApplications === 'function')
				{
					window.g_fnCyborgDesktopRefreshApplications();
				}

				cb_a(objResponse_a);
			});
		};


		// notifications between forms (a saved or deleted record refreshes the listers of its entity)
		var arrNotifyCB = [];

		objHost.onNotify = function(cb_a)
		{
			if (api.isFunction(cb_a))
			{
				arrNotifyCB.push(cb_a);
			}

			return cb_a;
		};

		objHost.offNotify = function(cb_a)
		{
			var intI = 0;

			for (intI = arrNotifyCB.length - 1; intI >= 0; intI--)
			{
				if (arrNotifyCB[intI] === cb_a)
				{
					arrNotifyCB.splice(intI, 1);
				}
			}
		};

		objHost.notify = function(strEvent_a, objData_a)
		{
			var intI = 0;
			var arrCopy = arrNotifyCB.slice(0);

			for (intI = 0; intI < arrCopy.length; intI++)
			{
				arrCopy[intI](strEvent_a, objData_a || {});
			}
		};

		objHost.onProjectChanged = function(cb_a)
		{
			if (api.isFunction(cb_a))
			{
				m_arrProjectChangedCB.push(cb_a);
			}
		};

		objHost.projectChanged = function()
		{
			var intI = 0;

			for (intI = 0; intI < m_arrProjectChangedCB.length; intI++)
			{
				m_arrProjectChangedCB[intI]();
			}
		};

		return objHost;
	}

	function createStore()
	{
		m_objStore = new projectStore(
		{
			onChange: function()
			{
				if (m_objPersistence !== null)
				{
					m_objPersistence.autosaveLocal();
				}
			}
		});

		m_objPersistence = new projectPersistence(m_objStore,
		{
			spaceFiles:
			{
				list: function(cb_a)
				{
					api.listFiles('*' + m_objPersistence.fileSuffix(), function(arrFiles_a)
					{
						cb_a(arrFiles_a || []);
					});
				},
				load: function(strFilename_a, cb_a)
				{
					api.loadFile(strFilename_a, cb_a);
				},
				save: function(strFilename_a, strContent_a, cb_a)
				{
					api.saveFile(strFilename_a, strContent_a, cb_a);
				},
				remove: function(strFilename_a, cb_a)
				{
					api.deleteFile(strFilename_a, cb_a);
				}
			}
		});
	}

	// an open designer form of this name that allows one instance only: { formID, inner } or null
	function findSingleInstance(strFormName_a)
	{
		var objResult = null;
		var arrForms = api.forms || [];
		var intI = 0;
		var objInner = null;

		for (intI = 0; intI < arrForms.length; intI++)
		{
			if ((objResult === null) && arrForms[intI] && arrForms[intI].formInstance && api.isFunction(arrForms[intI].formInstance.CyborgDesigner_getInner))
			{
				objInner = arrForms[intI].formInstance.CyborgDesigner_getInner();

				if ((objInner !== null) && (arrForms[intI].formInstance.CyborgDesigner_getFormName() === strFormName_a) && api.isFunction(objInner.Form_allowMultipleInstances) && !objInner.Form_allowMultipleInstances())
				{
					objResult = { formID: arrForms[intI].formID, inner: objInner };
				}
			}
		}

		return objResult;
	}

	// one of the builder's files: from b: (the Application Builder's project - only those who have it can read it),
	// or else from the space (the builder installed by copying its files into a space, as before)
	function loadBuilderFile(strFile_a, cb_a)
	{
		api.loadFile('b:' + strFile_a, function(objResponse_a)
		{
			if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
			{
				cb_a(objResponse_a);
			}
			else
			{
				api.loadFile(strFile_a, cb_a);
			}
		});
	}

	function loadScripts(cbDone_a)
	{
		var intI = 0;

		function next()
		{
			var strEntry = '';
			var strWhere = '';
			var strFile = '';

			if (intI < m_arrScripts.length)
			{
				strEntry = m_arrScripts[intI];
				strWhere = strEntry.substring(0, strEntry.indexOf(':'));
				strFile = strEntry.substring(strEntry.indexOf(':') + 1);

				if (scriptIsLoaded(strFile))
				{
					intI++;
					next();
				}
				else if (strWhere === 'space')
				{
					loadBuilderFile(strFile, function(objResponse_a)
					{
						if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
						{
							$.globalEval(objResponse_a.content);
							intI++;
							next();
						}
						else
						{
							showError('Could not load ' + strFile + ' (the Application Builder\u2019s files are in its project, b:)');
						}
					});
				}
				else
				{
					$.ajax({ url: (window.g_strJSDir || 'js/') + strFile, dataType: 'script', cache: true,
						success: function()
						{
							intI++;
							next();
						},
						error: function()
						{
							// not in the shell's js/: try the space
							m_arrScripts[intI] = 'space:' + strFile;
							next();
						}
					});
				}
			}
			else
			{
				cbDone_a();
			}
		}

		next();
	}

	// the designer's stylesheets from the space, once per page, as the desktop loads its own desktop.css
	function loadStyles(cbDone_a)
	{
		var intI = 0;

		function next()
		{
			var strFile = '';
			var strStyleID = '';

			if (intI < m_arrStyles.length)
			{
				strFile = m_arrStyles[intI];
				strStyleID = 'ge-cyborgdesigner-style-' + strFile.replace(/[^a-zA-Z0-9]/g, '');

				if (api.element('#' + strStyleID).length > 0)
				{
					intI++;
					next();
				}
				else
				{
					loadBuilderFile(strFile, function(objResponse_a)
					{
						if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
						{
							api.element('head').append('<style id="' + strStyleID + '">' + objResponse_a.content + '</style>');
						}

						intI++;
						next();
					});
				}
			}
			else
			{
				cbDone_a();
			}
		}

		next();
	}

	function openProject(cbDone_a)
	{
		if (m_objParameters.project)
		{
			m_objPersistence.loadSpace(m_objParameters.project, function(blnLoaded_a)
			{
				if (!blnLoaded_a && !m_objPersistence.loadLocal())
				{
					m_objStore.setProject(window.g_objBuilderProject);
				}

				cbDone_a();
			});
		}
		else
		{
			if (!m_objPersistence.loadLocal())
			{
				m_objStore.setProject(window.g_objBuilderProject);
				m_objPersistence.saveLocal();
			}

			cbDone_a();
		}
	}

	function renderDesigner()
	{
		var strHTML = '';

		strHTML += '<div style="height: 100%; display: flex; flex-direction: column; background: #fff; color: #333;">';
		strHTML += '<div class="gscd-maintabbar ge-developermenu"></div>';
		strHTML += '<div class="gscd-maintabbar ge-mainmenu"></div>';
		strHTML += '<div style="flex: 1; padding: 12px; font-size: 0.9em; overflow: auto;">';
		strHTML += 'Top bar: the builder (DEVELOPER menu). Second bar: the application being designed (MAIN menu). ';
		strHTML += 'Each opens in its own window. Project: the Project item on the DEVELOPER bar.';
		strHTML += '</div></div>';

		body().html(strHTML);

		m_objDeveloperMenu = new menuRenderer(m_objHost, '#' + m_strFormID + ' .ge-developermenu', 'developer', { fallback: window.g_objBuilderProject.types.menulayout.developer });
		m_objMainMenu = new menuRenderer(m_objHost, '#' + m_strFormID + ' .ge-mainmenu', 'main');

		m_objHost.onProjectChanged(function()
		{
			m_objDeveloperMenu.refresh();
			m_objMainMenu.refresh();
			renderTitle();
		});

		renderTitle();
	}

	function renderTitle()
	{
		// the window's title names the project open in it (the project's name is its file name, <name>.cdp.json)
		m_objHost.setFormTitle(m_strFormID, 'Application Builder - ' + m_objStore.getName() + ' project');
	}

	// a script already on the page needn't load again (the desktop keeps the page; only this form is new)
	function scriptIsLoaded(strScript_a)
	{
		var objGlobals = {
			'utils.js': 'toBoolean',		// (not getGUID or processArray: the shell has its own of both, and utils.js has more the builder needs)
			'formUtils.js': 'getFieldValueByContainerNameAndFieldName',
			'projectStore.js': 'projectStore',
			'projectPersistence.js': 'projectPersistence',
			'dialogs.js': 'dialogs',
			'builderProject.js': 'g_objBuilderProject',
			'sampleProjects.js': 'g_objSampleProjects',
			'formRenderer.js': 'formRenderer',
			'listRenderer.js': 'listRenderer',
			'menuRenderer.js': 'menuRenderer',
			'textEditor.js': 'textEditor',
			'cyborgDesigner.js': 'cyborgDesigner',
			'cyborgMenuDesigner.js': 'cyborgMenuDesigner',
			'frmEntityLister.js': 'frmEntityLister',
			'frmEntity.js': 'frmEntity',
			'frmLayoutLister.js': 'frmLayoutLister',
			'frmFormDesigner.js': 'frmFormDesigner',
			'frmMenuDesigner.js': 'frmMenuDesigner',
			'frmTextEditor.js': 'frmTextEditor',
			'frmProject.js': 'frmProject',
			'frmBuild.js': 'frmBuild'
		};
		var strGlobal = objGlobals[strScript_a] || '';

		return (strGlobal.length > 0) && (window[strGlobal] !== undefined);
	}

	function showError(strMessage_a)
	{
		body().html('<div style="padding: 40px; color: yellow; font-family: monospace;"></div>');
		body().children().first().text(strMessage_a);
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		return false;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	// a workspace: two menu bars and room under them, not the smallest window on the desktop
	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.7, 1100)), height: Math.round(Math.min((window.innerHeight || 768) * 0.6, 620)) };
	};

	this.Form_isDirty = function()
	{
		return (m_objStore !== null) && m_objStore.isDirty();
	};

	this.Form_onBeforeClose = function()
	{
		if (m_objPersistence !== null)
		{
			m_objPersistence.saveLocal();
		}
	};

	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a)
	{
	};

	this.Form_onFocus = function(objParameters_a)
	{
	};

	this.Form_onLoad = function()
	{
		body().html('<div style="padding: 20px; color: yellow; font-family: monospace;">Loading Application Builder\u2026</div>');

		loadStyles(function()
		{
			loadScripts(function()
			{
				// anything going wrong starting up is said in the window (not left half drawn)
				try
				{
					m_objHost = createHost();
					createStore();
					openProject(function()
					{
						try
						{
							renderDesigner();
						}
						catch (objError_a)
						{
							showError('The Application Builder could not start: ' + (objError_a && objError_a.message ? objError_a.message : String(objError_a)));
						}
					});
				}
				catch (objError_a)
				{
					showError('The Application Builder could not start: ' + (objError_a && objError_a.message ? objError_a.message : String(objError_a)));
				}
			});
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
