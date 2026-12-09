// CSApiKeysForm - the API keys (encrypted, csapikeys.zoc), as csconfig's ADS / ABS / AUL / ADL / ADEL: whether
// they're on this machine and in the space; Deploy (the space's file onto this machine), Backup (this machine's into
// the space), Upload (a file from this computer), Download (to this computer), Delete (from this machine). A
// formbuilder form: where the keys are, read only, with the help on the form; the actions in one row at the bottom.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function CSApiKeysForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_blnClosed = false;
	var m_objFormRenderer = null;
	var m_STRBUTTON = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 14px; font-family: monospace; font-weight: bold;';
	var m_arrLayout = [{ id: 'section-apikeys', caption: 'API keys', containers: [{ id: 'container-apikeys', type: 'verticalcontainer', caption: 'API keys', name: 'KEYS', label: 'API keys', children: [
		{ id: 'field-apikeys-machine', type: 'textbox', caption: 'On this machine', label: 'On this machine', name: 'MACHINE', readonly: true, container: false },
		{ id: 'field-apikeys-space', type: 'textbox', caption: 'In this space', label: 'In this space', name: 'SPACE', readonly: true, container: false },
		{ id: 'text-apikeys-help', type: 'instructionaltext', caption: '', label: 'Deploy: the space\'s keys onto this machine. Backup: this machine\'s keys into the space. Upload / Download: a keys file on this computer. Delete: from this machine.', name: 'HELP', container: false }
	] }] }];

	function buildForm()
	{
		api.element('#' + m_strFormID, '.ge-formbody').html('<div class="ge-cfcontent" style="padding: 10px; box-sizing: border-box;">' +
			'<div class="ge-cfform" style="background: #fff; border-radius: 6px; padding: 4px;"></div>' +
			'<div class="ge-cfstatus" style="font-family: monospace; font-size: 12px; color: #9ad8ff; min-height: 16px; margin-top: 6px;"></div>' +
			'<div class="gb-toolbar" style="display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 6px;">' +
			'<button type="button" class="ge-akdeploy" style="' + m_STRBUTTON + '">Deploy</button>' +
			'<button type="button" class="ge-akbackup" style="' + m_STRBUTTON + '">Backup</button>' +
			'<button type="button" class="ge-akupload" style="' + m_STRBUTTON + '">Upload</button>' +
			'<button type="button" class="ge-akdownload" style="' + m_STRBUTTON + '">Download</button>' +
			'<button type="button" class="ge-akdelete" style="' + m_STRBUTTON + '">Delete</button>' +
			'<input type="file" class="ge-akfile" style="display: none;"></div></div>');
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: m_arrLayout, readonly: false, target: 'ge-cfform' });
		// (formRenderer draws itself when made)
		api.element('#' + m_strFormID, '.ge-akdeploy').on('click', function()
		{
			window.csbundles.deployAPIKeys(api, function(strError_a)
			{
				showState(strError_a || 'The keys from the space are on this machine', !!strError_a);
			});
		});
		api.element('#' + m_strFormID, '.ge-akbackup').on('click', function()
		{
			window.csbundles.backupAPIKeys(api, function(strError_a)
			{
				showState(strError_a || ('This machine\'s keys are saved in the space as ' + window.csbundles.apiKeysFile), !!strError_a);
			});
		});
		api.element('#' + m_strFormID, '.ge-akupload').on('click', function()
		{
			api.element('#' + m_strFormID, '.ge-akfile').val('').trigger('click');
		});
		api.element('#' + m_strFormID, '.ge-akfile').on('change', function()
		{
			var objFile = this.files && this.files[0];
			var objReader = null;

			if (objFile)
			{
				objReader = new FileReader();
				objReader.onload = function(objEvent_a)
				{
					var intBytes = window.csbundles.storeAPIKeysBytes(new Uint8Array(objEvent_a.target.result));

					showState('Uploaded the keys (' + intBytes + ' bytes) onto this machine', false);
				};
				objReader.readAsArrayBuffer(objFile);
			}
		});
		api.element('#' + m_strFormID, '.ge-akdownload').on('click', function()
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
		api.element('#' + m_strFormID, '.ge-akdelete').on('click', function()
		{
			api.dialogConfirm('Delete the API keys from this machine?', function(blnYes_a)
			{
				if (blnYes_a && !m_blnClosed)
				{
					window.csbundles.removeAPIKeys();
					showState('The keys are deleted from this machine', false);
				}
			});
		});
		showState('', false);
		setTimeout(fitToContent, 0);
	}

	function close()
	{
		if (api.isFunction(api.closeForm))
		{
			api.closeForm(m_strFormID);
		}
	}

	function fitToContent()
	{
		if (!m_blnClosed && api.isFunction(api.fitToContent))
		{
			api.fitToContent(m_strFormID, '.ge-cfcontent');
		}
	}

	function loadScripts(arrNeeded_a, fnDone_a)
	{
		var arrScripts = [];
		var intI = 0;

		for (intI = 0; intI < arrNeeded_a.length; intI++)
		{
			// not loaded, or an older copy than this form needs (replaced, past the browser's cache)
			if (!window[arrNeeded_a[intI].name] || (arrNeeded_a[intI].version && !(window[arrNeeded_a[intI].name].version >= arrNeeded_a[intI].version)))
			{
				arrScripts.push(arrNeeded_a[intI].url);
			}
		}
		intI = 0;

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

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-cfstatus').text(strText_a);
		}
	}

	// on this machine? in the space?
	function showState(strStatus_a, blnError_a)
	{
		api.listFiles(window.csbundles.apiKeysFile, function(arrFiles_a)
		{
			var blnInSpace = false;
			var intI = 0;

			for (intI = 0; intI < (arrFiles_a || []).length; intI++)
			{
				if (arrFiles_a[intI].filename === window.csbundles.apiKeysFile)
				{
					blnInSpace = true;
				}
			}
			if (!m_blnClosed)
			{
				m_objFormRenderer.setData({ KEYS__MACHINE: window.csbundles.hasAPIKeys() ? 'yes' : 'no', KEYS__SPACE: (blnInSpace ? 'yes' : 'no') + ' (' + window.csbundles.apiKeysFile + ')' });
				setStatus(strStatus_a || '', blnError_a);
			}
		});
	}

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.45, 640)), height: 360 };
	};

	this.Form_onLoad = function()
	{
		loadScripts([{ name: 'formRenderer', url: (window.g_strJSDir || 'js/') + 'formRenderer.js' }, { name: 'csbundles', url: 'space:csbundles.js', version: 4 }], function()
		{
			if (!m_blnClosed)
			{
				buildForm();
			}
		});
	};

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

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
