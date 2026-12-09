// CSBundleForm - a new settings bundle: its name, a description and which groups of this machine's settings go in it
// (formRenderer); Save writes csbundle-<name>.json in the space (js/csbundles.js) and closes.
// Parameters: { cbOnSaved(strName) }
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function CSBundleForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objFormRenderer = null;
	var m_blnClosed = false;

	// name, description, then a tickbox for each group (with how many settings it has on this machine)
	function layout()
	{
		var objCounts = window.csbundles.groupCounts();
		var arrChildren = [
			{ id: 'field-csbundle-name', type: 'textbox', caption: 'Name', label: 'Bundle name', name: 'NAME', container: false },
			{ id: 'field-csbundle-description', type: 'textbox', caption: 'Description', label: 'Description (what it\'s for)', name: 'DESCRIPTION', container: false }
		];
		var intI = 0;
		var objGroup = null;

		for (intI = 0; intI < window.csbundles.groups.length; intI++)
		{
			objGroup = window.csbundles.groups[intI];
			arrChildren.push({ id: 'field-csbundle-' + objGroup.code, type: 'checkbox', caption: objGroup.caption, label: objGroup.caption + ' (' + objCounts[objGroup.code] + ' here)', name: 'GROUP' + objGroup.code.toUpperCase(), container: false });
		}

		return [{ id: 'section-csbundle', caption: 'Settings bundle', containers: [{ id: 'container-csbundle', type: 'verticalcontainer', caption: 'Settings bundle', name: 'BUNDLE', label: 'Settings bundle', children: arrChildren }] }];
	}

	function close()
	{
		if (api.isFunction(api.closeForm))
		{
			api.closeForm(m_strFormID);
		}
	}

	function save()
	{
		var objData = m_objFormRenderer.getData();
		var arrGroups = [];
		var intI = 0;
		var varTicked = null;

		for (intI = 0; intI < window.csbundles.groups.length; intI++)
		{
			varTicked = objData['BUNDLE__GROUP' + window.csbundles.groups[intI].code.toUpperCase()];
			if ((varTicked === true) || (varTicked === 'true'))
			{
				arrGroups.push(window.csbundles.groups[intI].code);
			}
		}
		if (String(objData.BUNDLE__NAME || '').trim().length === 0)
		{
			api.dialogAlert('Give the bundle a name');
		}
		else if (arrGroups.length === 0)
		{
			api.dialogAlert('Tick at least one group of settings');
		}
		else
		{
			window.csbundles.save(api, objData.BUNDLE__NAME, objData.BUNDLE__DESCRIPTION, arrGroups, function(strError_a, objBundle_a)
			{
				if (strError_a)
				{
					api.dialogAlert(strError_a);
				}
				else
				{
					if (api.isFunction(m_objParameters.cbOnSaved))
					{
						m_objParameters.cbOnSaved(objBundle_a.name);
					}
					close();
				}
			});
		}
	}

	function fitToContent()
	{
		if (!m_blnClosed && api.isFunction(api.fitToContent))
		{
			api.fitToContent(m_strFormID, '.ge-cbcontent');
		}
	}

	function buildForm()
	{

		api.element('#' + m_strFormID, '.ge-formbody').html('<div class="gs-formroot ge-cbcontent">' +
			'<div class="gs-formbar ge-formbar ge-cbtoolbar"><button type="button" class="btn btn-primary ge-cbcancel">Close</button>' +
			'<button type="button" class="btn btn-primary ge-cbsave" disabled="disabled">Save</button><div class="gs-formstatus ge-formstatus ge-cbstatus"></div></div>' +
			'<div class="gs-formpanel gs-formfill ge-cbform"></div></div>');
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: layout(), readonly: false, target: 'ge-cbform', onChange: m_objThis.Form_onChange });
		m_objFormRenderer.render();
		api.element('#' + m_strFormID, '.ge-cbsave').on('click', save);
		api.element('#' + m_strFormID, '.ge-cbcancel').on('click', close);
		setTimeout(fitToContent, 0);
	}

	function loadScripts(fnDone_a)
	{
		var arrScripts = [];
		var intI = 0;

		if (typeof window.formRenderer !== 'function')
		{
			arrScripts.push((window.g_strJSDir || 'js/') + 'formRenderer.js');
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

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.45, 620)), height: 560 };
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

	// the renderer says the form changed (or was cleared): Save follows
	this.Form_onChange = function(blnDirty_a)
	{
		if (!m_blnClosed) { api.element('#' + m_strFormID, '.ge-cbsave').prop('disabled', blnDirty_a !== true); }
	};

	this.Form_onLoad = function()
	{
		loadScripts(function()
		{
			if (!m_blnClosed)
			{
				buildForm();
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
