// CSConfigForm - csconfig as a desktop app: one formbuilder form whose sections fold and unfold (one open at a time -
// tabs are only another way of drawing that): Read me, Miscellaneous (autorun), Handlers, Providers and Services
// (each a lister; New / Edit open the Setting or Service form, a window of its own), Backup (this machine's settings
// and API keys to and from the space or a file), Bundles, and All settings (every setting, a lister, for anything
// else). The same settings, files and formats as csconfig on the command line (c/csbundles.js), which stays as it
// is for machines without the desktop.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function CSConfigForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objFormRenderer = null;
	var m_blnClosed = false;
	var m_objLastTap = { id: '', time: 0 };
	var m_objGroupNames = { desktop: 'Desktop', tables: 'Tables', robotbattle: 'Robot Battle', autorun: 'Autorun', ai: 'AI services', other: 'Other' };
	var m_arrAutorunOptions = [];

	// All settings: a service's setting opens the Service form; anything else the Setting form
	function allOperation(strOperation_a, strID_a)
	{
		if (strID_a.length === 0)
		{
			setStatus('Select a setting first', true);
		}
		else if (strOperation_a === 'edit')
		{
			editSetting(strID_a);
		}
		else if (strOperation_a === 'delete')
		{
			confirmed('Delete ' + strID_a + '?', function()
			{
				window.csbundles.removeSetting(strID_a);
				refreshAllLists('Deleted ' + strID_a);
			});
		}
	}

	function allRows()
	{
		var objSettings = window.csbundles.currentSettings();
		var arrResult = [];
		var strKey = '';

		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey))
			{
				arrResult.push([strKey, m_objGroupNames[window.csbundles.groupOf(strKey)], strKey, preview(objSettings[strKey])]);
			}
		}
		arrResult.sort(function(arrA_a, arrB_a)
		{
			return (arrA_a[1] + arrA_a[2]).localeCompare(arrB_a[1] + arrB_a[2]);
		});

		return arrResult;
	}

	// ---- the listers (each a field of the form)

	function bindBackup()
	{
		bindButton('BACKUP', function()
		{
			window.csbundles.backupAll(api, function(strError_a)
			{
				setStatus(strError_a || ('Backed up this machine\'s settings to the space (' + window.csbundles.configFile + ')'), !!strError_a);
				renderBackupState();
			});
		});
		bindButton('UPLOAD', function()
		{
			api.element('#' + m_strFormID, '.ge-csuploadfile').val('').trigger('click');
		});
		api.element('#' + m_strFormID, '.ge-csuploadfile').on('change', function()
		{
			var objFile = this.files && this.files[0];
			var objReader = null;

			if (objFile)
			{
				objReader = new FileReader();
				objReader.onload = function(objEvent_a)
				{
					var intCount = window.csbundles.applySettingsJSON(objEvent_a.target.result);

					setStatus((intCount < 0) ? 'That file is not settings (not valid JSON)' : ('Uploaded ' + intCount + ' settings onto this machine'), intCount < 0);
					refreshAllLists('');
				};
				objReader.readAsText(objFile);
			}
		});
		bindButton('DOWNLOAD', function()
		{
			window.csbundles.download(window.csbundles.configFile, window.csbundles.allSettingsJSON(), 'application/json');
			setStatus('Downloading every setting as ' + window.csbundles.configFile, false);
		});
		bindButton('CLEAR', function()
		{
			confirmed('Remove every CyborgShell setting from this browser?', function()
			{
				var intCleared = window.csbundles.clearAll();

				refreshAllLists('Cleared ' + intCleared + ' items from this machine');
			});
		});
		bindButton('KEYBACKUP', function()
		{
			window.csbundles.backupAPIKeys(api, function(strError_a)
			{
				setStatus(strError_a || ('Backed up this machine\'s API keys to the space (' + window.csbundles.apiKeysFile + ')'), !!strError_a);
				renderBackupState();
			});
		});
		bindButton('KEYUPLOAD', function()
		{
			api.element('#' + m_strFormID, '.ge-cskeyfile').val('').trigger('click');
		});
		api.element('#' + m_strFormID, '.ge-cskeyfile').on('change', function()
		{
			var objFile = this.files && this.files[0];
			var objReader = null;

			if (objFile)
			{
				objReader = new FileReader();
				objReader.onload = function(objEvent_a)
				{
					setStatus('Uploaded the keys (' + window.csbundles.storeAPIKeysBytes(new Uint8Array(objEvent_a.target.result)) + ' bytes) onto this machine', false);
					renderBackupState();
				};
				objReader.readAsArrayBuffer(objFile);
			}
		});
		bindButton('KEYDOWNLOAD', function()
		{
			if (!window.csbundles.hasAPIKeys())
			{
				setStatus('There are no API keys on this machine', true);
			}
			else
			{
				window.csbundles.download(window.csbundles.apiKeysFile, new Uint8Array(window.csbundles.apiKeysBytes()), 'application/octet-stream');
				setStatus('Downloading the keys as ' + window.csbundles.apiKeysFile, false);
			}
		});
		bindButton('KEYCOPY', function()
		{
			var varKeys = window.csbundles.getSetting('zoscii-apikeys');
			var strKeys = (varKeys === null) ? '' : String(varKeys);
			var objPromise = null;

			if (strKeys.length === 0)
			{
				setStatus('There are no API keys on this machine to copy', true);
			}
			else if (window.navigator && window.navigator.clipboard && (typeof window.navigator.clipboard.writeText === 'function'))
			{
				objPromise = window.navigator.clipboard.writeText(strKeys);
				if (objPromise && (typeof objPromise.then === 'function'))
				{
					objPromise.then(function()
					{
						setStatus('The encoded keys are on the clipboard (' + (strKeys.length / 2) + ' bytes)', false);
					}, function()
					{
						selectKeys('The browser wouldn\'t allow the clipboard here - the keys are selected in the box: Ctrl+C to copy');
					});
				}
				else
				{
					setStatus('The encoded keys are on the clipboard (' + (strKeys.length / 2) + ' bytes)', false);
				}
			}
			else
			{
				// no clipboard access (e.g. a plain http address): shown, selected, for Ctrl+C
				selectKeys('The browser has no clipboard access here - the keys are selected in the box: Ctrl+C to copy');
			}
		});
		bindButton('KEYSTORE', function()
		{
			var strKeys = String(m_objFormRenderer.getFieldValue('BACKUP', 'KEYS') || '').replace(/\s+/g, '').toUpperCase();

			// only an encoded block (hex, whole bytes) is stored, so stray text can't spoil the keys
			if ((strKeys.length === 0) || (strKeys.length % 2 !== 0) || (/^[0-9A-F]+$/.test(strKeys) === false))
			{
				setStatus('That isn\'t an encoded keys block (hex, from Copy or a csapikeys.zoc)', true);
			}
			else
			{
				window.csbundles.setSetting('zoscii-apikeys', strKeys);
				setStatus('Stored the pasted keys (' + (strKeys.length / 2) + ' bytes) on this machine', false);
				renderBackupState();
			}
		});
		bindButton('KEYDELETE', function()
		{
			confirmed('Delete the API keys from this machine?', function()
			{
				window.csbundles.removeAPIKeys();
				setStatus('Deleted the API keys from this machine', false);
				renderBackupState();
			});
		});
		bindButton('DEPLOY', function()
		{
			window.csbundles.deployAll(api, function(strError_a, intCount_a)
			{
				setStatus(strError_a || ('Deployed ' + intCount_a + ' settings from the space to this machine'), !!strError_a);
				refreshAllLists('');
				if (!strError_a && api.isFunction(api.applyBackground))
				{
					api.applyBackground();
				}
			});
		});
		bindButton('DELETECONFIGSPACE', function()
		{
			confirmed('Delete ' + window.csbundles.configFile + ' from the space?', function()
			{
				api.deleteFile(window.csbundles.configFile, function(objResponse_a)
				{
					setStatus((objResponse_a && objResponse_a.error) ? objResponse_a.error : ('Deleted ' + window.csbundles.configFile + ' from the space'), !!(objResponse_a && objResponse_a.error));
					renderBackupState();
				});
			});
		});
		bindButton('KEYDEPLOY', function()
		{
			window.csbundles.deployAPIKeys(api, function(strError_a)
			{
				setStatus(strError_a || 'Deployed the space\'s API keys to this machine', !!strError_a);
				renderBackupState();
			});
		});
		bindButton('KEYDELETESPACE', function()
		{
			confirmed('Delete ' + window.csbundles.apiKeysFile + ' from the space?', function()
			{
				api.deleteFile(window.csbundles.apiKeysFile, function(objResponse_a)
				{
					setStatus((objResponse_a && objResponse_a.error) ? objResponse_a.error : ('Deleted ' + window.csbundles.apiKeysFile + ' from the space'), !!(objResponse_a && objResponse_a.error));
					renderBackupState();
				});
			});
		});
	}

	function bindButton(strName_a, fnClick_a)
	{
		m_objFormRenderer.getFieldElement('BACKUP', strName_a).on('click', fnClick_a);
	}

	function build()
	{
		api.element('#' + m_strFormID, '.ge-formbody').html(
			'<div style="width: 100%; height: 100%; display: flex; flex-direction: column; padding: 8px; box-sizing: border-box;">' +
			'<div class="ge-csform" style="flex: 1; min-height: 0; overflow: auto; background: #fff; border-radius: 6px; padding: 4px; box-sizing: border-box;"></div>' +
			'<div class="ge-csstatus" style="flex: 0 0 auto; font-family: monospace; font-size: 12px; color: #9ad8ff; min-height: 16px; padding: 4px 2px;"></div>' +
			'<input type="file" class="ge-csuploadfile" accept=".json,application/json" style="display: none;">' +
			'<input type="file" class="ge-cskeyfile" style="display: none;"></div>');

		loadAutorunOptions(function(strAutorun_a)
		{
			if (!m_blnClosed)
			{
				m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: layout(), readonly: false, target: 'ge-csform', accordion: true });
				// (formRenderer draws itself when made)
				m_objFormRenderer.setFieldValue('GENERAL', 'AUTORUN', strAutorun_a);
				m_objFormRenderer.getFieldElement('GENERAL', 'AUTORUN').on('change', function()
				{
					if (this.value.length > 0)
					{
						window.csbundles.setSetting('autorun', this.value);
						setStatus('CyborgShell will start ' + this.value, false);
					}
					else
					{
						window.csbundles.removeSetting('autorun');
						setStatus('CyborgShell will start at the prompt', false);
					}
					refreshList('ALL', '');
				});
				m_objFormRenderer.getFieldElement('BUNDLES', 'OPEN').on('click', function()
				{
					openWindow('CSBundlesForm', {}, 'the bundles');
				});
				bindBackup();
				renderBackupState();
				sizeListers();
				if (m_objParameters.tab)
				{
					showSection(String(m_objParameters.tab));
				}
			}
		});
	}

	function button(strName_a, strCaption_a)
	{
		return { id: 'field-backup-' + strName_a.toLowerCase(), type: 'button', name: strName_a, caption: strCaption_a, label: strCaption_a, container: false };
	}

	// the desktop's confirm dialog: cb_a() only when they say yes
	function confirmed(strQuestion_a, cb_a)
	{
		api.dialogConfirm(strQuestion_a, function(blnYes_a)
		{
			if (blnYes_a && !m_blnClosed)
			{
				cb_a();
			}
		});
	}

	function editSetting(strKey_a)
	{
		var strService = window.csbundles.serviceOf(strKey_a);

		if (strService.length > 0)
		{
			serviceOperation('edit', strService);
		}
		else
		{
			openWindow('CSSettingForm', { key: strKey_a, cbOnSaved: function(strStatus_a) { if (!m_blnClosed) { refreshAllLists(strStatus_a); } } }, strKey_a);
		}
	}

	// Handlers: which program handles each one. Add asks the name then the program (dialogs); Edit opens the setting
	function handlerOperation(strOperation_a, strID_a)
	{
		if (strOperation_a === 'add')
		{
			api.dialogPrompt('The handler\'s name (e.g. ai)', '', function(strName_a)
			{
				var strName = String(strName_a || '').trim();

				if (!m_blnClosed && (strName.length > 0))
				{
					api.dialogPrompt('The program that handles ' + strName + ' (e.g. chatgpt)', '', function(strProgram_a)
					{
						var strProgram = String(strProgram_a || '').trim();

						if (!m_blnClosed && (strProgram.length > 0))
						{
							window.csbundles.setSetting(strName + '-handler', strProgram);
							refreshAllLists('Added handler ' + strName);
						}
					});
				}
			});
		}
		else if (strID_a.length === 0)
		{
			setStatus('Select a handler first', true);
		}
		else if (strOperation_a === 'edit')
		{
			editSetting(strID_a + '-handler');
		}
		else if (strOperation_a === 'delete')
		{
			confirmed('Delete the ' + strID_a + ' handler?', function()
			{
				window.csbundles.removeSetting(strID_a + '-handler');
				refreshAllLists('Deleted the ' + strID_a + ' handler');
			});
		}
	}

	function handlerRows()
	{
		var arrHandlers = settingsEndingWith('-handler');
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < arrHandlers.length; intI++)
		{
			arrResult.push([arrHandlers[intI].name, arrHandlers[intI].name, arrHandlers[intI].value]);
		}

		return arrResult;
	}

	// ---- the layout: a section for each part, folding; one open at a time
	function layout()
	{
		var strSettingNote = 'This is csconfig on the desktop. It changes this machine\'s configuration - the settings kept in this browser, which CyborgShell runs on. Changes take effect straight away.';
		var arrAllFields = [
			{ code: 'ID', caption: 'Key', visible: false },
			{ code: 'GROUP', caption: 'Group', visible: true, sortable: true },
			{ code: 'SETTING', caption: 'Setting', visible: true, sortable: true },
			{ code: 'VALUE', caption: 'Value', visible: true, sortable: false }
		];

		return [
			{ id: 'section-readme', caption: 'Read me', collapsible: true, containers: [{ id: 'container-readme', type: 'verticalcontainer', name: 'README', caption: '', label: '', children: [
				{ id: 'text-readme-what', type: 'instructionaltext', name: 'WHAT', caption: '', label: strSettingNote, container: false },
				{ id: 'text-readme-sections', type: 'instructionaltext', name: 'SECTIONS', caption: '', label: 'Miscellaneous - autorun, the program CyborgShell starts with. Handlers - the program the ! command runs (ai). Providers - which service each CyborgShell feature uses (ai, chatgpt, rpggpt, translate...). Services - each AI service\'s connection: format, endpoint, model, limits. Backup - this machine and this space: deploy, back up, upload, download, the API keys. Bundles - save chosen parts (a game setup, the table arrangements...) to deploy on other machines. All settings - every setting, for anything else.', container: false },
				{ id: 'text-readme-keeping', type: 'instructionaltext', name: 'KEEPING', caption: '', label: 'Backup has two parts. This machine is what CyborgShell runs on here; this space holds the copy (csconfig.json, csapikeys.zoc) other machines deploy from. Nothing changes the space\'s copy until you press Backup to space. Deploy to machine puts the space\'s copy onto a machine - this one again, or another table. Upload and Download do the same with a file on your computer, and Bundles move just the parts you choose. The API keys are kept separately, encrypted with ZOSCII: they need your ROM (zrom) to be used, so the encoded block is safe to move between machines.', container: false },
				{ id: 'text-readme-cli', type: 'instructionaltext', name: 'CLI', caption: '', label: 'csconfig in the shell does the same with the same files - for machines without the desktop.', container: false }
			] }] },
			{ id: 'section-general', caption: 'Miscellaneous', collapsible: true, collapsed: true, containers: [{ id: 'container-general', type: 'verticalcontainer', name: 'GENERAL', caption: '', label: '', children: [
				{ id: 'field-general-autorun', type: 'list', name: 'AUTORUN', caption: 'Autorun', label: 'Autorun - the program CyborgShell runs when it starts', options: m_arrAutorunOptions, container: false },
				{ id: 'text-general-table', type: 'instructionaltext', name: 'TABLE', caption: '', label: 'The table is set in its own windows: the desktop background in Settings, the table arrangements in Table Setup, Robot Battle in Game Setup.', container: false }
			] }] },
			{ id: 'section-handlers', caption: 'Handlers', collapsible: true, collapsed: true, containers: [{ id: 'container-handlers', type: 'verticalcontainer', name: 'HANDLERS', caption: '', label: '', children: [
				{ id: 'text-handlers-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'Which program handles each one. ai is the program the ! command runs (e.g. !hello runs chatgpt.js hello). CyborgShell reads no other handler.', container: false },
				listerField('HANDLERS', [{ code: 'ID', caption: 'Handler', visible: false }, { code: 'NAME', caption: 'Handler', visible: true, sortable: true }, { code: 'PROGRAM', caption: 'Program', visible: true, sortable: true }],
					[{ code: 'add', caption: 'Add', requiresselection: false }, { code: 'edit', caption: 'Edit', requiresselection: true }, { code: 'delete', caption: 'Delete', requiresselection: true }], handlerRows, handlerOperation)
			] }] },
			{ id: 'section-providers', caption: 'Providers', collapsible: true, collapsed: true, containers: [{ id: 'container-providers', type: 'verticalcontainer', name: 'PROVIDERS', caption: '', label: '', children: [
				{ id: 'text-providers-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'Which service each CyborgShell feature uses. The features are CyborgShell\'s own - chatgpt is its AI chat, which can use any service (not OpenAI\'s ChatGPT).', container: false },
				listerField('PROVIDERS', [{ code: 'ID', caption: 'Feature', visible: false }, { code: 'NAME', caption: 'Feature', visible: true, sortable: true }, { code: 'SERVICE', caption: 'Service', visible: true, sortable: true }],
					[{ code: 'add', caption: 'Add', requiresselection: false }, { code: 'edit', caption: 'Edit', requiresselection: true }, { code: 'delete', caption: 'Delete', requiresselection: true }], providerRows, providerOperation)
			] }] },
			{ id: 'section-services', caption: 'Services', collapsible: true, collapsed: true, containers: [{ id: 'container-services', type: 'verticalcontainer', name: 'SERVICES', caption: '', label: '', children: [
				{ id: 'text-services-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'Each AI service\'s connection: its format (flavour), endpoint, model, limits. A service on its own does nothing until a feature uses it (Providers).', container: false },
				listerField('SERVICES', [{ code: 'ID', caption: 'Service', visible: false }, { code: 'NAME', caption: 'Service', visible: true, sortable: true }, { code: 'FLAVOUR', caption: 'Flavour', visible: true, sortable: true }, { code: 'MODEL', caption: 'Model', visible: true, sortable: true }, { code: 'ENDPOINT', caption: 'Endpoint', visible: true, sortable: false }, { code: 'USEDBY', caption: 'Used by', visible: true, sortable: false }],
					[{ code: 'new', caption: 'New', requiresselection: false }, { code: 'edit', caption: 'Edit', requiresselection: true }, { code: 'delete', caption: 'Delete', requiresselection: true }], serviceRows, serviceOperation)
			] }] },
			{ id: 'section-backup', caption: 'Backup', collapsible: true, collapsed: true, containers: [
				{ id: 'container-backup', type: 'verticalcontainer', name: 'BACKUP', caption: '', label: '', children: [
					{ id: 'field-backup-machine', type: 'textbox', name: 'MACHINE', caption: 'This machine', label: 'This machine (the settings in this browser, which CyborgShell runs on)', readonly: true, container: false },
					{ id: 'field-backup-space', type: 'textbox', name: 'SPACE', caption: 'This space', label: 'This space (the files other machines deploy from)', readonly: true, container: false },
					{ id: 'text-backup-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'Settings: Backup to space replaces the space\'s csconfig.json with this machine\'s settings; Deploy to machine puts the space\'s copy onto this machine; Upload and Download use a file on this computer; Clear machine removes every CyborgShell setting from this browser.', container: false }
				] },
				{ id: 'container-backup-settings', type: 'horizontalcontainer', name: 'BACKUP', caption: '', label: '', children: [
					button('BACKUP', 'Backup to space'), button('DEPLOY', 'Deploy to machine'), button('UPLOAD', 'Upload to machine'), button('DOWNLOAD', 'Download from machine'), button('CLEAR', 'Clear machine'), button('DELETECONFIGSPACE', 'Delete from space')
				] },
				{ id: 'container-backup-keys', type: 'verticalcontainer', name: 'BACKUP', caption: '', label: '', children: [
					{ id: 'field-backup-keys', type: 'multilinetextbox', name: 'KEYS', caption: 'API keys (encoded)', label: 'API keys on this machine, encoded (safe to show): Copy them, or paste others over them and Store', lines: 4, container: false },
					{ id: 'text-backup-keyshelp', type: 'instructionaltext', name: 'KEYSHELP', caption: '', label: 'The keys are kept apart from the settings, as csapikeys.zoc in the space. Backup and Deploy move them between this machine and the space; Upload and Download use a file on this computer.', container: false }
				] },
				{ id: 'container-backup-keybuttons', type: 'horizontalcontainer', name: 'BACKUP', caption: '', label: '', children: [
					button('KEYBACKUP', 'Backup keys to space'), button('KEYDEPLOY', 'Deploy keys to machine'), button('KEYUPLOAD', 'Upload keys'), button('KEYDOWNLOAD', 'Download keys'), button('KEYCOPY', 'Copy'), button('KEYSTORE', 'Store on machine'), button('KEYDELETE', 'Delete from machine'), button('KEYDELETESPACE', 'Delete keys from space')
				] }
			] },
			{ id: 'section-bundles', caption: 'Bundles', collapsible: true, collapsed: true, containers: [{ id: 'container-bundles', type: 'verticalcontainer', name: 'BUNDLES', caption: '', label: '', children: [
				{ id: 'text-bundles-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'Settings bundles: chosen groups of settings saved in the space, to deploy on other tables.', container: false },
				{ id: 'field-bundles-open', type: 'button', name: 'OPEN', caption: 'Open bundles', label: 'Open bundles', container: false }
			] }] },
			{ id: 'section-all', caption: 'All settings', collapsible: true, collapsed: true, containers: [{ id: 'container-all', type: 'verticalcontainer', name: 'ALL', caption: '', label: '', children: [
				listerField('ALL', arrAllFields, [{ code: 'edit', caption: 'Edit', requiresselection: true }, { code: 'delete', caption: 'Delete', requiresselection: true }], allRows, allOperation)
			] }] }
		];
	}

	// the lists take the window: each lister's box is the form body less what sits around an open section (the section
	// headings, a help line), so a page of rows fills the window instead of a fixed few; paged again on every resize
	function sizeListers()
	{
		var intBody = api.element('#' + m_strFormID, '.ge-formbody').innerHeight() || 0;
		var intHeight = Math.max(260, intBody - 330);

		api.element('#' + m_strFormID, '.ge-lister-host').css('height', intHeight + 'px');
		if (m_objFormRenderer !== null)
		{
			m_objFormRenderer.resize();
		}
	}

	// a lister field: its rows from fnRows_a, its toolbar arrOperations_a, Edit on a double tap
	function listerField(strName_a, arrFields_a, arrOperations_a, fnRows_a, fnOperation_a)
	{
		return { id: 'field-' + strName_a.toLowerCase() + '-items', type: 'lister', name: 'ITEMS', caption: '', label: '', container: false, height: 260, listtype: 'LIST', flow: 'PAGED', allowsearch: true,
			initialData: window.localListData(arrFields_a, fnRows_a(), null, arrOperations_a),
			cbLoadData: function(objRequest_a, cb_a)
			{
				cb_a(window.localListData(arrFields_a, fnRows_a(), objRequest_a, arrOperations_a));
			},
			cbOnClick: function(arrRow_a, strID_a)
			{
				var strID = strID_a || arrRow_a[0];
				var intNow = new Date().getTime();

				if ((m_objLastTap.id === strName_a + ':' + strID) && (intNow - m_objLastTap.time < 400))
				{
					m_objLastTap = { id: '', time: 0 };
					fnOperation_a('edit', strID);
				}
				else
				{
					m_objLastTap = { id: strName_a + ':' + strID, time: intNow };
				}
			},
			cbOnOperation: function(strOperation_a, arrRow_a, strID_a)
			{
				fnOperation_a(strOperation_a, strID_a || (arrRow_a ? arrRow_a[0] : ''));
			} };
	}

	// the autorun choices: the space's programs (and whatever is set, if it isn't one of them)
	function loadAutorunOptions(fnDone_a)
	{
		var varAutorun = window.csbundles.getSetting('autorun');
		var strAutorun = (varAutorun === null) ? '' : String(varAutorun);

		api.listFiles('*.js', function(arrFiles_a)
		{
			var arrNames = [];
			var intI = 0;

			for (intI = 0; intI < (arrFiles_a || []).length; intI++)
			{
				arrNames.push(String(arrFiles_a[intI].filename));
			}
			if ((strAutorun.length > 0) && (arrNames.indexOf(strAutorun) === -1))
			{
				arrNames.push(strAutorun);
			}
			arrNames.sort();
			// (the list's own blank choice means nothing - start at the prompt)
			m_arrAutorunOptions = [];
			for (intI = 0; intI < arrNames.length; intI++)
			{
				m_arrAutorunOptions.push({ value: arrNames[intI], description: arrNames[intI] });
			}
			fnDone_a(strAutorun);
		});
	}

	function loadScripts(fnDone_a)
	{
		var arrScripts = [];
		var intI = 0;

		if (typeof window.formRenderer !== 'function')
		{
			arrScripts.push((window.g_strJSDir || 'js/') + 'formRenderer.js');
		}
		if (typeof window.listRenderer !== 'function')
		{
			arrScripts.push((window.g_strJSDir || 'js/') + 'listRenderer.js');
		}
		if (typeof window.localListData !== 'function')
		{
			arrScripts.push('space:fileChooser.js');
		}
		if ((typeof window.csbundles !== 'object') || !(window.csbundles.version >= 4))
		{
			arrScripts.push('space:csbundles.js');
		}

		function next()
		{
			if (intI < arrScripts.length)
			{
				if (arrScripts[intI].indexOf('space:') === 0)
				{
					// an application library: from the space, as the desktop loads its forms
					api.loadFile(arrScripts[intI].substring(6), function(objResponse_a)
					{
						if (objResponse_a && !objResponse_a.error && objResponse_a.content)
						{
							$.globalEval(objResponse_a.content);
							intI++;
							next();
						}
						else
						{
							api.element('#' + m_strFormID, '.ge-formbody').html('<div style="padding: 40px; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>');
						}
					});
				}
				else
				{
					$.ajax({ url: arrScripts[intI], dataType: 'script', cache: true,
						success: function() { intI++; next(); },
						error: function() { api.element('#' + m_strFormID, '.ge-formbody').html('<div style="padding: 40px; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>'); } });
				}
			}
			else
			{
				fnDone_a();
			}
		}

		next();
	}

	function opener()
	{
		return api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };
	}

	function openWindow(strForm_a, objParameters_a, strWhat_a)
	{
		var objOpener = opener();

		setStatus('Opening ' + strWhat_a + '...', false);
		try
		{
			api.openApplication(strForm_a, objOpener.orientation, objOpener.userID, objParameters_a, function(objApplication_a, strError_a)
			{
				if (!m_blnClosed)
				{
					setStatus(objApplication_a ? ('Opened ' + strWhat_a) : ('Could not open ' + strForm_a + (strError_a ? ' (' + strError_a + ')' : '')), !objApplication_a);
				}
			});
		}
		catch (objError_a)
		{
			setStatus('Could not open ' + strForm_a + ': ' + objError_a.message, true);
		}
	}

	// ---- the settings as rows

	function preview(varValue_a)
	{
		var strText = (typeof varValue_a === 'string') ? varValue_a : JSON.stringify(varValue_a);

		return (strText.length > 70) ? strText.substring(0, 67) + '...' : strText;
	}

	// Providers: which service each CyborgShell feature uses
	function providerOperation(strOperation_a, strID_a)
	{
		var arrServices = serviceNames();

		if (strOperation_a === 'add')
		{
			api.dialogPrompt('The feature (e.g. ai, chatgpt, rpggpt, translate)', '', function(strName_a)
			{
				var strName = String(strName_a || '').trim();

				if (!m_blnClosed && (strName.length > 0))
				{
					api.dialogPrompt('The service ' + strName + ' uses' + ((arrServices.length > 0) ? ' (' + arrServices.join(', ') + ')' : ''), (arrServices.length > 0) ? arrServices[0] : '', function(strService_a)
					{
						var strService = String(strService_a || '').trim();

						if (!m_blnClosed && (strService.length > 0))
						{
							window.csbundles.setSetting(strName + '-provider', strService);
							refreshAllLists(strName + ' now uses ' + strService);
						}
					});
				}
			});
		}
		else if (strID_a.length === 0)
		{
			setStatus('Select a feature first', true);
		}
		else if (strOperation_a === 'edit')
		{
			editSetting(strID_a + '-provider');
		}
		else if (strOperation_a === 'delete')
		{
			confirmed('Stop ' + strID_a + ' having a service?', function()
			{
				window.csbundles.removeSetting(strID_a + '-provider');
				refreshAllLists(strID_a + ' no longer has a service');
			});
		}
	}

	function providerRows()
	{
		var arrProviders = settingsEndingWith('-provider');
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < arrProviders.length; intI++)
		{
			arrResult.push([arrProviders[intI].name, arrProviders[intI].name, arrProviders[intI].value]);
		}

		return arrResult;
	}

	function refreshAllLists(strStatus_a)
	{
		refreshList('HANDLERS', '');
		refreshList('PROVIDERS', '');
		refreshList('SERVICES', '');
		refreshList('ALL', strStatus_a);
		renderBackupState();
	}

	function refreshList(strContainer_a, strStatus_a)
	{
		var objLister = m_objFormRenderer ? m_objFormRenderer.getLister(strContainer_a, 'ITEMS') : null;

		if (objLister && api.isFunction(objLister.refresh))
		{
			objLister.refresh();
		}
		if (strStatus_a)
		{
			setStatus(strStatus_a, false);
		}
	}

	// ---- Backup: this machine (the settings in this browser) and this space (csconfig.json, csapikeys.zoc)
	function renderBackupState()
	{
		var intSettings = 0;
		var objSettings = window.csbundles.currentSettings();
		var strKey = '';

		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey))
			{
				intSettings++;
			}
		}
		if (m_objFormRenderer !== null)
		{
			m_objFormRenderer.setFieldValue('BACKUP', 'MACHINE', intSettings + ' settings; API keys: ' + (window.csbundles.hasAPIKeys() ? 'yes' : 'none'));
			m_objFormRenderer.setFieldValue('BACKUP', 'KEYS', window.csbundles.hasAPIKeys() ? String(window.csbundles.getSetting('zoscii-apikeys')) : '');
		}
		api.listFiles('cs*', function(arrFiles_a)
		{
			var objFound = {};
			var intI = 0;

			for (intI = 0; intI < (arrFiles_a || []).length; intI++)
			{
				objFound[arrFiles_a[intI].filename] = arrFiles_a[intI];
			}

			function describe(strFile_a)
			{
				var objFile = objFound[strFile_a];

				return strFile_a + ': ' + (objFile ? 'there' + (objFile.modified ? ' (saved ' + String(objFile.modified) + ')' : '') : 'not there');
			}

			if (!m_blnClosed && (m_objFormRenderer !== null))
			{
				m_objFormRenderer.setFieldValue('BACKUP', 'SPACE', describe(window.csbundles.configFile) + '; ' + describe(window.csbundles.apiKeysFile));
			}
		});
	}

	// the keys box selected, for Ctrl+C (when the browser won't give the clipboard)
	function selectKeys(strStatus_a)
	{
		var objBox = m_objFormRenderer.getFieldElement('BACKUP', 'KEYS');

		renderBackupState();
		objBox[0].focus();
		objBox[0].select();
		setStatus(strStatus_a, false);
	}

	function serviceNames()
	{
		var objSettings = window.csbundles.currentSettings();
		var arrResult = [];
		var strKey = '';
		var strService = '';

		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey))
			{
				strService = window.csbundles.serviceOf(strKey);
				if ((strService.length > 0) && (arrResult.indexOf(strService) === -1))
				{
					arrResult.push(strService);
				}
			}
		}
		arrResult.sort();

		return arrResult;
	}

	// Services: each AI service's connection, in the Service form (a window of its own)
	function serviceOperation(strOperation_a, strID_a)
	{
		var arrFields = window.csbundles.serviceFields;
		var intI = 0;

		if (strOperation_a === 'new')
		{
			openWindow('CSServiceForm', { cbOnSaved: function(strStatus_a) { if (!m_blnClosed) { refreshAllLists(strStatus_a); } } }, 'a new service');
		}
		else if (strID_a.length === 0)
		{
			setStatus('Select a service first', true);
		}
		else if (strOperation_a === 'edit')
		{
			openWindow('CSServiceForm', { service: strID_a, cbOnSaved: function(strStatus_a) { if (!m_blnClosed) { refreshAllLists(strStatus_a); } } }, 'the ' + strID_a + ' service');
		}
		else if (strOperation_a === 'delete')
		{
			confirmed('Delete the ' + strID_a + ' service?', function()
			{
				for (intI = 0; intI < arrFields.length; intI++)
				{
					window.csbundles.removeSetting(strID_a + '-' + arrFields[intI]);
				}
				refreshAllLists('Deleted the ' + strID_a + ' service');
			});
		}
	}

	function serviceRows()
	{
		var arrServices = serviceNames();
		var arrResult = [];
		var objService = null;
		var arrUsers = [];
		var intI = 0;

		for (intI = 0; intI < arrServices.length; intI++)
		{
			objService = window.csbundles.getService(arrServices[intI]) || {};
			arrUsers = usedBy(arrServices[intI]);
			arrResult.push([arrServices[intI], arrServices[intI], String(objService.flavour || ''), String(objService.model || ''), String(objService.endpoint || ''), (arrUsers.length > 0) ? arrUsers.join(', ') : '(no feature uses it)']);
		}

		return arrResult;
	}

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-csstatus').text(strText_a);
		}
	}

	// the settings whose key ends with a suffix (-handler, -provider): [{ name, value }], by name
	function settingsEndingWith(strSuffix_a)
	{
		var objSettings = window.csbundles.currentSettings();
		var arrResult = [];
		var strKey = '';

		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey) && (strKey.length > strSuffix_a.length) && (strKey.substring(strKey.length - strSuffix_a.length) === strSuffix_a))
			{
				arrResult.push({ name: strKey.substring(0, strKey.length - strSuffix_a.length), value: String(objSettings[strKey]) });
			}
		}
		arrResult.sort(function(objA_a, objB_a)
		{
			return objA_a.name.localeCompare(objB_a.name);
		});

		return arrResult;
	}

	function showSection(strCode_a)
	{
		if (m_objFormRenderer !== null)
		{
			m_objFormRenderer.expandSection('section-' + strCode_a);
		}
	}

	// the providers (features) that use a service
	function usedBy(strService_a)
	{
		var arrProviders = settingsEndingWith('-provider');
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < arrProviders.length; intI++)
		{
			if (arrProviders[intI].value === strService_a)
			{
				arrResult.push(arrProviders[intI].name);
			}
		}

		return arrResult;
	}

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	// a section opened by its code (readme, general, handlers, providers, services, backup, bundles, all)
	this.showTab = function(strTab_a)
	{
		showSection(strTab_a);
	};

	this.Form_allowMultipleInstances = function()
	{
		return false;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	this.Form_isDirty = function()
	{
		return false;
	};

	this.Form_onBeforeClose = function()
	{
		m_blnClosed = true;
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
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.7, 1000)), height: Math.round(Math.min((window.innerHeight || 768) * 0.85, 760)) };
	};

	this.Form_onLoad = function()
	{
		loadScripts(function()
		{
			if (!m_blnClosed)
			{
				build();
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		sizeListers();
	};

	this.FormTitle_onClick = function()
	{
	};
}
