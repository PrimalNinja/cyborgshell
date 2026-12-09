// cyborgappform.js
// CyborgAppForm - runs an application built with the Application Builder. A package is one file,
// <code>-<version>.cdpkg.json, in p: (production, anyone) or n: (non-production, developers only):
//   { format: 'cdpkg', formatVersion, app: { code, title, version, built, mainMenu, icon },
//     project: { types: {...} }  (the design: layouts, listers, operations, menus, and any seed rows),
//     runtime: { scripts: { name: text }, styles: { name: text } }  (the builder's runtime libraries) }
// The window shows the application's main menu; its listers and forms open as CyborgAppChildForm windows.
// Data the user enters is kept in the space they are in, in <code>-<env>.data.json (the package itself is never
// written), so a tenant is a space, as planned; the design in the package is read-only.
// Parameters: { package: 'p:myapp-1.0.0.cdpkg.json' }
// (c) 2026 Cyborg Unicorn Pty Ltd.
function CyborgAppForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_strPackageFile = m_objParameters['package'] || '';
	var m_strEnvironment = (m_strPackageFile.toLowerCase().indexOf('p:') === 0) ? 'production' : 'non-production';
	var m_objPackage = null;
	var m_objHost = null;
	var m_objStore = null;
	var m_objMenu = null;
	var m_intSaveTimer = 0;
	var m_blnDirty = false;
	var m_arrProjectChangedCB = [];

	// the types that are design, from the package, never data
	var m_arrMetadataTypes = ['entity', 'formlayout', 'entitylister', 'entityoperation', 'menulayout', 'layoutlister', 'code'];

	// ============================================================
	// PRIVATE
	// ============================================================

	function body()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function showError(strMessage_a)
	{
		body().html('<div style="padding: 40px; color: yellow; font-family: monospace;"></div>');
		body().children().first().text(strMessage_a);
	}

	function isMetadataType(strType_a)
	{
		return (m_arrMetadataTypes.indexOf(String(strType_a || '').toLowerCase()) >= 0);
	}

	// the application's data: one file in the user's data folder (u: = home-data/<user>), never the home
	function dataFileName()
	{
		return 'u:' + dataFileOldName();
	}

	// where it was before the data folder: the user's home (moved out of it the first time the application opens)
	function dataFileOldName()
	{
		return String(m_objPackage.app.code || 'app').toLowerCase() + '-' + (m_strEnvironment === 'production' ? 'prod' : 'dev') + '.data.json';
	}

	// the package's runtime scripts, run once per page per script text (a later version of a library replaces an earlier one)
	function loadRuntime()
	{
		var objScripts = (m_objPackage.runtime && m_objPackage.runtime.scripts) ? m_objPackage.runtime.scripts : {};
		var objStyles = (m_objPackage.runtime && m_objPackage.runtime.styles) ? m_objPackage.runtime.styles : {};
		var arrOrder = m_objPackage.runtime && m_objPackage.runtime.order ? m_objPackage.runtime.order : Object.keys(objScripts);
		var intI = 0;
		var strName = '';
		var strStyleID = '';

		window.g_objCyborgAppRuntime = window.g_objCyborgAppRuntime || {};

		for (intI = 0; intI < arrOrder.length; intI++)
		{
			strName = arrOrder[intI];

			if (objScripts[strName] && (window.g_objCyborgAppRuntime[strName] !== objScripts[strName]))
			{
				$.globalEval(objScripts[strName]);
				window.g_objCyborgAppRuntime[strName] = objScripts[strName];
			}
		}

		for (strName in objStyles)
		{
			if (objStyles.hasOwnProperty(strName))
			{
				strStyleID = 'ge-cyborgapp-style-' + strName.replace(/[^a-zA-Z0-9]/g, '');

				if (api.element('#' + strStyleID).length === 0)
				{
					api.element('head').append('<style id="' + strStyleID + '"></style>');
					api.element('#' + strStyleID).text(objStyles[strName]);
				}
			}
		}
	}

	// the shell's own renderers (the package doesn't carry them): from js/, as the desktop's own forms do
	function loadRenderers(cbDone_a)
	{
		var arrNeeded = [];

		if (typeof window.formRenderer !== 'function')
		{
			arrNeeded.push('formRenderer.js');
		}

		if (typeof window.listRenderer !== 'function')
		{
			arrNeeded.push('listRenderer.js');
		}

		function next()
		{
			var strFile = '';

			if (arrNeeded.length > 0)
			{
				strFile = arrNeeded.shift();
				$.ajax({ url: (window.g_strJSDir || 'js/') + strFile, dataType: 'script', cache: true, success: next, error: function()
				{
					showError('Could not load ' + strFile);
				}});
			}
			else
			{
				cbDone_a();
			}
		}

		next();
	}

	// the store: the design from the package, then the user's data for this app and environment from the space
	function createStore(cbDone_a)
	{
		m_objStore = new projectStore(
		{
			onChange: function()
			{
				scheduleSave();
			}
		});
		m_objStore.setProject(m_objPackage.project);

		function parsed(objResponse_a)
		{
			var objResult = null;

			if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
			{
				try
				{
					objResult = JSON.parse(objResponse_a.content);
				}
				catch (e)
				{
					objResult = null;
				}
			}

			return objResult;
		}

		function loaded(objData_a)
		{
			var objData = objData_a;
			var strType = '';
			var strCode = '';

			if (objData && objData.types)
			{
				for (strType in objData.types)
				{
					if (objData.types.hasOwnProperty(strType) && !isMetadataType(strType))
					{
						for (strCode in objData.types[strType])
						{
							if (objData.types[strType].hasOwnProperty(strCode))
							{
								m_objStore.saveFile(strType, strCode, objData.types[strType][strCode], null);
							}
						}
					}
				}
			}

			m_blnDirty = false;
			cbDone_a();
		}

		api.loadFile(dataFileName(), function(objResponse_a)
		{
			var objData = parsed(objResponse_a);

			if (objData)
			{
				loaded(objData);
			}
			else
			{
				// nothing in the data folder yet: what an earlier version kept in the home is taken over, written to
				// the data folder and (only once it is written) removed from the home
				api.loadFile(dataFileOldName(), function(objOldResponse_a)
				{
					var objOld = parsed(objOldResponse_a);

					if (objOld)
					{
						api.saveFile(dataFileName(), objOldResponse_a.content, function(objSaved_a)
						{
							if (objSaved_a && (!objSaved_a.error || objSaved_a.error.length === 0))
							{
								api.deleteFile(dataFileOldName(), function()
								{
									loaded(objOld);
								});
							}
							else
							{
								loaded(objOld);
							}
						});
					}
					else
					{
						loaded(null);
					}
				});
			}
		});
	}

	// data (every non-design type) to the space a moment after the last change
	function scheduleSave()
	{
		m_blnDirty = true;

		if (m_intSaveTimer !== 0)
		{
			window.clearTimeout(m_intSaveTimer);
		}

		m_intSaveTimer = window.setTimeout(function()
		{
			m_intSaveTimer = 0;
			saveData(null);
		}, 800);
	}

	function saveData(cb_a)
	{
		var objProject = m_objStore.getProject();
		var objData = { format: 'cdpkg-data', app: m_objPackage.app.code, version: m_objPackage.app.version, environment: m_strEnvironment, saved: new Date().toISOString(), types: {} };
		var strType = '';

		for (strType in objProject.types)
		{
			if (objProject.types.hasOwnProperty(strType) && !isMetadataType(strType))
			{
				objData.types[strType] = objProject.types[strType];
			}
		}

		api.saveFile(dataFileName(), JSON.stringify(objData), function(objResponse_a)
		{
			if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0))
			{
				m_blnDirty = false;
			}

			if (api.isFunction(cb_a))
			{
				cb_a();
			}
		});
	}

	// ============================================================
	// HOST: the api the application's forms see
	// ============================================================

	function createHost()
	{
		var objHost = {};
		var objDialogs = new dialogs(function(strScope_a, strElement_a) { return api.element(strScope_a, strElement_a); });

		objHost.host = 'desktop-app';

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

		objHost.openForm = function(strFormName_a, objParameters_a, cb_a)
		{
			var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };

			api.openApplication('CyborgAppChildForm', objOpener.orientation, objOpener.userID,
			{
				formName: strFormName_a,
				parameters: objParameters_a || {},
				host: objHost
			},
			function(objApplication_a, strError_a)
			{
				if (!objApplication_a)
				{
					objHost.print('CyborgApp: could not open ' + strFormName_a + ': ' + (strError_a || ''));
				}
			});
		};

		objHost.closeForm = function(strFormID_a)
		{
			api.closeForm(strFormID_a);
		};

		objHost.store = function()
		{
			return m_objStore;
		};

		// the design is read-only: a save into a design type is refused
		objHost.loadFile = function(strType_a, strCode_a, cb_a)
		{
			m_objStore.loadFile(strType_a, strCode_a, cb_a);
		};

		objHost.saveFile = function(strType_a, strCode_a, objData_a, cb_a)
		{
			if (isMetadataType(strType_a))
			{
				if (api.isFunction(cb_a))
				{
					cb_a({ error: 'The application design cannot be changed here' });
				}
			}
			else
			{
				m_objStore.saveFile(strType_a, strCode_a, objData_a, cb_a);
			}
		};

		objHost.listFiles = function(strType_a, strPrefix_a, cb_a)
		{
			m_objStore.listFiles(strType_a, strPrefix_a, cb_a);
		};

		objHost.deleteFile = function(strType_a, strCode_a, cb_a)
		{
			if (isMetadataType(strType_a))
			{
				if (api.isFunction(cb_a))
				{
					cb_a({ error: 'The application design cannot be changed here' });
				}
			}
			else
			{
				m_objStore.deleteFile(strType_a, strCode_a, cb_a);
			}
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

	// ============================================================
	// RENDERING
	// ============================================================

	function renderApplication()
	{
		var strHTML = '';
		var strBadge = (m_strEnvironment === 'production') ? '<span style="background: #1e7e34; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 0.8em;">PRODUCTION</span>' : '<span style="background: #b35c00; color: #fff; padding: 2px 8px; border-radius: 4px; font-size: 0.8em;">NON-PRODUCTION</span>';

		strHTML += '<div style="height: 100%; display: flex; flex-direction: column; background: #fff; color: #333;">';
		strHTML += '<div class="gscd-title gecd-title ge-app-title" style="padding: 6px 10px; display: flex; align-items: center; gap: 10px;"><span class="ge-app-title-text"></span>' + strBadge + '<span style="font-size: 0.8em; opacity: 0.8;">v' + String(m_objPackage.app.version || '') + '</span></div>';
		strHTML += '<div class="gscd-maintabbar ge-app-menu"></div>';
		strHTML += '<div style="flex: 1; padding: 12px; font-size: 0.9em; overflow: auto;" class="ge-app-info"></div>';
		strHTML += '</div>';

		body().html(strHTML);
		api.element('#' + m_strFormID, '.ge-app-title-text').text(m_objPackage.app.title || m_objPackage.app.code);
		api.element('#' + m_strFormID, '.ge-app-info').text('Built ' + (m_objPackage.app.built || '') + '. Data for this application is kept in your data folder as ' + dataFileOldName() + '.');
		m_objHost.setFormTitle(m_strFormID, (m_objPackage.app.title || m_objPackage.app.code) + ' v' + String(m_objPackage.app.version || '') + ((m_strEnvironment === 'production') ? '' : ' (non-production)'));

		m_objMenu = new menuRenderer(m_objHost, '#' + m_strFormID + ' .ge-app-menu', String(m_objPackage.app.mainMenu || 'main').toLowerCase());
	}

	// ============================================================
	// FORM EVENTS
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		return true;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	this.Form_isDirty = function()
	{
		return m_blnDirty;
	};

	this.Form_onBeforeClose = function()
	{
		if (m_blnDirty && (m_objStore !== null))
		{
			saveData(null);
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

	this.Form_getWindowSize = function()
	{
		return { width: 760, height: 240 };
	};

	this.Form_onLoad = function()
	{
		body().html('<div style="padding: 20px; color: yellow; font-family: monospace;">Loading application\u2026</div>');

		if (m_strPackageFile.length === 0)
		{
			showError('No package given');
		}
		else
		{
			api.loadFile(m_strPackageFile, function(objResponse_a)
			{
				var objPackage = null;

				if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
				{
					try
					{
						objPackage = JSON.parse(objResponse_a.content);
					}
					catch (e)
					{
						objPackage = null;
					}
				}

				if (!objPackage || (objPackage.format !== 'cdpkg') || !objPackage.app || !objPackage.project)
				{
					showError('Not an application package: ' + m_strPackageFile);
				}
				else
				{
					m_objPackage = objPackage;

					try
					{
						loadRuntime();
						loadRenderers(function()
						{
							m_objHost = createHost();
							createStore(function()
							{
								renderApplication();
							});
						});
					}
					catch (objError_a)
					{
						showError('The application could not start: ' + (objError_a && objError_a.message ? objError_a.message : String(objError_a)));
					}
				}
			});
		}
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
