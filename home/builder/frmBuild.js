// js/frmBuild.js
// Build form: the project becomes an application package, one file, <code>-<version>.cdpkg.json:
//   { format: 'cdpkg', formatVersion: 1, app: { code, title, version, built, mainMenu, icon },
//     project: { types }, runtime: { order, scripts, styles } }
// The package carries the design (all metadata types, and the data rows as seed if asked) and the runtime
// libraries the built application runs on (the builder's own, read through the host), so a package runs on
// its own in CyborgDesktop (CyborgAppForm). Inside the desktop the package goes to n: (non-production); the
// Packages tile deploys it to production. Standalone, the package is downloaded.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function frmBuild(strFormID_a, objOS_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objOS_a;
	var m_objParameters = objParameters_a || {};
	var m_objStore = null;
	var m_objFormRenderer = null;
	var m_blnBuilding = false;

	// the runtime a package carries, in load order (formRenderer.js and listRenderer.js are the shell's own)
	var m_arrRuntimeScripts = ['utils.js', 'formUtils.js', 'projectStore.js', 'dialogs.js', 'menuRenderer.js', 'textEditor.js', 'frmEntity.js', 'frmEntityLister.js'];
	var m_arrRuntimeStyles = ['cyborgDesigner.css', 'forms.css', 'formRenderer.css', 'listRenderer.css', 'textEditor.css'];
	var m_arrMetadataTypes = ['entity', 'formlayout', 'entitylister', 'entityoperation', 'menulayout', 'layoutlister', 'code'];

	// ============================================================
	// PRIVATE
	// ============================================================

	function appCode()
	{
		return value('CODE').toLowerCase().replace(/[^a-z0-9_]/g, '');
	}

	function appVersion()
	{
		return value('VERSION').replace(/[^0-9a-zA-Z.]/g, '');
	}

	function body()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function buildPackage(cbDone_a)
	{
		var objProject = JSON.parse(JSON.stringify(m_objStore.getProject()));
		var blnSeed = (m_objFormRenderer.getFieldValue('BUILD', 'SEED') === true);
		var strType = '';
		var objPackage = null;

		if (!blnSeed)
		{
			for (strType in objProject.types)
			{
				if (objProject.types.hasOwnProperty(strType) && !isMetadataType(strType))
				{
					objProject.types[strType] = {};
				}
			}
		}

		objPackage = {
			format: 'cdpkg',
			formatVersion: 1,
			app: {
				code: appCode(),
				title: value('TITLE') || appCode(),
				version: appVersion(),
				built: new Date().toISOString(),
				mainMenu: value('MENU') || 'main',
				icon: ''
			},
			project: { version: objProject.version, name: objProject.name, description: objProject.description, saved: objProject.saved, types: objProject.types },
			runtime: null
		};

		readRuntime(function(objRuntime_a, strError_a)
		{
			if (objRuntime_a === null)
			{
				cbDone_a(null, strError_a);
			}
			else
			{
				objPackage.runtime = objRuntime_a;
				cbDone_a(objPackage, '');
			}
		});
	}

	function download(strFilename_a, strText_a)
	{
		var objBlob = new Blob([strText_a], { type: 'application/json' });
		var strURL = window.URL.createObjectURL(objBlob);
		var objLink = document.createElement('a');

		objLink.href = strURL;
		objLink.download = strFilename_a;
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
		window.setTimeout(function()
		{
			window.URL.revokeObjectURL(strURL);
		}, 1000);
	}

	function htmlEncode(strValue_a)
	{
		return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	function isMetadataType(strType_a)
	{
		return (m_arrMetadataTypes.indexOf(String(strType_a || '').toLowerCase()) >= 0);
	}

	function onOperation(strOperation_a)
	{
		var blnDownload = (strOperation_a === 'DOWNLOAD') || !(api.isFunction(api.canSavePackage) && api.canSavePackage());

		if (strOperation_a === 'CLOSE')
		{
			api.closeForm(m_strFormID);
		}
		else if (m_blnBuilding)
		{
			setStatus('A build is running', true);
		}
		else if (appCode().length === 0)
		{
			setStatus('An application code is required', true);
		}
		else if (appVersion().length === 0)
		{
			setStatus('A version is required', true);
		}
		else
		{
			m_blnBuilding = true;
			setStatus('Building ' + packageFileName() + '\u2026', false);

			buildPackage(function(objPackage_a, strError_a)
			{
				var strText = '';

				if (objPackage_a === null)
				{
					m_blnBuilding = false;
					setStatus(strError_a, true);
				}
				else
				{
					strText = JSON.stringify(objPackage_a);

					if (blnDownload)
					{
						download(packageFileName(), strText);
						m_blnBuilding = false;
						setStatus('Built ' + packageFileName() + ' (' + Math.round(strText.length / 1024) + ' KB), downloaded', false);
					}
					else
					{
						api.savePackage(packageFileName(), strText, function(objResponse_a)
						{
							m_blnBuilding = false;

							if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0))
							{
								setStatus('Built ' + packageFileName() + ' (' + Math.round(strText.length / 1024) + ' KB) into non-production', false);
							}
							else
							{
								setStatus('Build saved nothing' + (objResponse_a && objResponse_a.error ? ': ' + objResponse_a.error : ''), true);
							}
						});
					}
				}
			});
		}
	}

	function packageFileName()
	{
		return appCode() + '-' + appVersion() + '.cdpkg.json';
	}

	// the runtime files, through the host (b: in the desktop, js/ and css/ standalone)
	function readRuntime(cbDone_a)
	{
		var objRuntime = { order: m_arrRuntimeScripts.slice(0), scripts: {}, styles: {} };
		var arrAll = [];
		var intI = 0;

		for (intI = 0; intI < m_arrRuntimeScripts.length; intI++)
		{
			arrAll.push({ name: m_arrRuntimeScripts[intI], kind: 'scripts' });
		}

		for (intI = 0; intI < m_arrRuntimeStyles.length; intI++)
		{
			arrAll.push({ name: m_arrRuntimeStyles[intI], kind: 'styles' });
		}

		function next(intIndex_a)
		{
			if (intIndex_a < arrAll.length)
			{
				api.readRuntimeFile(arrAll[intIndex_a].name, function(strText_a)
				{
					if ((strText_a === null) || (strText_a === undefined))
					{
						cbDone_a(null, 'Could not read ' + arrAll[intIndex_a].name);
					}
					else
					{
						objRuntime[arrAll[intIndex_a].kind][arrAll[intIndex_a].name] = strText_a;
						next(intIndex_a + 1);
					}
				});
			}
			else
			{
				cbDone_a(objRuntime, '');
			}
		}

		next(0);
	}

	function renderForm()
	{
		var strHTML = '';
		var arrMenus = m_objStore.listCodes('menulayout');
		var arrTypes = m_objStore.getTypes();
		var intI = 0;
		var intDataRows = 0;
		var strDefaultCode = String(m_objStore.getName() || 'app').toLowerCase().replace(/[^a-z0-9_]/g, '');
		var blnDesktop = api.isFunction(api.savePackage) && api.isFunction(api.canSavePackage) && api.canSavePackage();

		for (intI = 0; intI < arrTypes.length; intI++)
		{
			if (!isMetadataType(arrTypes[intI].type))
			{
				intDataRows += arrTypes[intI].count;
			}
		}

		var arrMenuOptions = [];

		for (intI = 0; intI < arrMenus.length; intI++)
		{
			arrMenuOptions.push({ value: arrMenus[intI], description: arrMenus[intI].toUpperCase() });
		}

		// the formbuilder form: the package's details, the file name it makes (read only), where it goes; the toolbar
		// (Close / Build) at the top
		strHTML += '<div class="gs-form-root ge-build-root">';
		strHTML += '<div class="gs-form-toolbar ge-form-toolbar">';
		strHTML += '<div class="ge-build-status" style="flex: 1 1 auto; align-self: center; font-size: 0.9em; color: #2c3e50;"></div>';
		strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="CLOSE">Close</button>';
		strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="BUILD">' + (blnDesktop ? 'Build into non-production' : 'Build and download') + '</button>';
		if (blnDesktop)
		{
			strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="DOWNLOAD">Build and download</button>';
		}
		strHTML += '</div>';
		strHTML += '<div class="gs-form-content ge-form-content" style="padding: 10px;"><div class="ge-build-form"></div></div>';
		strHTML += '</div>';

		body().html(strHTML);

		m_objFormRenderer = new formRenderer(api, m_strFormID, { readonly: false, target: 'ge-build-form', layoutSections: [
			{ id: 'section-build', caption: 'Package', containers: [{ id: 'container-build', type: 'verticalcontainer', name: 'BUILD', caption: '', label: '', children: [
				{ id: 'field-build-code', type: 'textbox', name: 'CODE', caption: 'Application code', label: 'Application code', length: 40, value: strDefaultCode, container: false },
				{ id: 'field-build-title', type: 'textbox', name: 'TITLE', caption: 'Title', label: 'Title', length: 80, value: m_objStore.getName(), container: false },
				{ id: 'field-build-version', type: 'textbox', name: 'VERSION', caption: 'Version', label: 'Version', length: 20, value: '1.0.0', container: false },
				{ id: 'field-build-menu', type: 'list', name: 'MENU', caption: 'Main menu', label: 'Main menu', options: arrMenuOptions, value: 'main', container: false },
				{ id: 'field-build-seed', type: 'checkbox', name: 'SEED', caption: 'Seed data', label: 'Include the current data rows as seed data (' + intDataRows + ' rows)', value: true, container: false },
				{ id: 'field-build-filename', type: 'textbox', name: 'FILENAME', caption: 'Package', label: 'Package', readonly: true, container: false },
				{ id: 'text-build-where', type: 'instructionaltext', name: 'WHERE', caption: '', label: blnDesktop ? 'It goes to non-production (n:); the Packages tile on the desktop deploys it to production, removes, archives or deletes it.' : 'It is downloaded; upload it with the Packages tile in CyborgDesktop to put it in non-production.', container: false }
			] }] }
		] });
		m_objFormRenderer.setData({ BUILD__CODE: strDefaultCode, BUILD__TITLE: m_objStore.getName(), BUILD__VERSION: '1.0.0', BUILD__MENU: 'main', BUILD__SEED: true });

		api.element('#' + m_strFormID, '.ge-formtoolbar-btn').on('click', function()
		{
			onOperation(api.element(this).attr('data-operation'));
		});

		m_objFormRenderer.getFieldElement('BUILD', 'CODE').on('input change', function()
		{
			updateFileName();
		});
		m_objFormRenderer.getFieldElement('BUILD', 'VERSION').on('input change', function()
		{
			updateFileName();
		});

		updateFileName();
	}

	// errors are the host's dialog; progress goes on the status line
	function setStatus(strMessage_a, blnError_a)
	{
		if (blnError_a && api.isFunction(api.dialogAlert))
		{
			api.dialogAlert(strMessage_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-build-status').text(strMessage_a || '');
		}
	}

	function updateFileName()
	{
		m_objFormRenderer.setFieldValue('BUILD', 'FILENAME', packageFileName());
	}

	function value(strField_a)
	{
		return (m_objFormRenderer !== null) ? String(m_objFormRenderer.getFieldValue('BUILD', strField_a) || '') : '';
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

	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.min(620, Math.floor(intScreenWidth * 0.6)), height: Math.min(520, Math.floor(intScreenHeight * 0.8)) };
	};

	this.Form_isDirty = function()
	{
		return false;
	};

	this.Form_onBeforeClose = function()
	{
	};

	this.Form_onBroadcast = function()
	{
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function()
	{
	};

	this.Form_onFocus = function()
	{
	};

	this.Form_onLoad = function()
	{
		api.setFormTitle(m_strFormID, 'Build');
		m_objStore = api.store();
		renderForm();
	};

	this.Form_onResize = function()
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
