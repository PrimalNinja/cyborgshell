// CSServiceForm - an AI service (as csconfig's add / update service details): its name and fields - flavour,
// endpoint, model, parallel, maxtokens, temperature, proxy, jsonbearer. An emptied field is removed (csconfig's "-").
// Parameters: { service (to edit), cbOnSaved(strStatus) }
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function CSServiceForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objFormRenderer = null;
	var m_blnClosed = false;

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


	function layout()
	{
		var arrChildren = [{ id: 'field-csservice-name', type: 'textbox', caption: 'Service', label: 'Service name (e.g. ollama, openai, claude)', name: 'NAME', container: false }];
		var intI = 0;

		for (intI = 0; intI < window.csbundles.serviceFields.length; intI++)
		{
			arrChildren.push({ id: 'field-csservice-' + window.csbundles.serviceFields[intI], type: 'textbox', caption: window.csbundles.serviceFields[intI], label: window.csbundles.serviceFields[intI], name: window.csbundles.serviceFields[intI].toUpperCase(), container: false });
		}

		return [{ id: 'section-csservice', caption: 'AI service', containers: [{ id: 'container-csservice', type: 'verticalcontainer', caption: 'AI service', name: 'SERVICE', label: 'AI service', children: arrChildren }] }];
	}

	function save()
	{
		var objData = m_objFormRenderer.getData();
		var strService = String(objData.SERVICE__NAME || '').trim();
		var objFields = {};
		var intI = 0;

		if (strService.length === 0)
		{
			setStatus('The service needs a name', true);
		}
		else
		{
			for (intI = 0; intI < window.csbundles.serviceFields.length; intI++)
			{
				objFields[window.csbundles.serviceFields[intI]] = objData['SERVICE__' + window.csbundles.serviceFields[intI].toUpperCase()];
			}
			window.csbundles.setService(strService, objFields);
			if (api.isFunction(m_objParameters.cbOnSaved))
			{
				m_objParameters.cbOnSaved('Saved the ' + strService + ' service');
			}
			close();
		}
	}

	function buildForm()
	{
		var objCurrent = m_objParameters.service ? window.csbundles.getService(m_objParameters.service) : {};
		var objData = { SERVICE__NAME: m_objParameters.service || '' };
		var intI = 0;

		for (intI = 0; intI < window.csbundles.serviceFields.length; intI++)
		{
			objData['SERVICE__' + window.csbundles.serviceFields[intI].toUpperCase()] = objCurrent[window.csbundles.serviceFields[intI]] || '';
		}
		api.element('#' + m_strFormID, '.ge-formbody').html('<div class="gs-formroot ge-cfcontent">' +
			'<div class="gs-formbar ge-formbar ge-cftoolbar"><button type="button" class="btn btn-primary ge-cfcancel">Close</button>' +
			'<button type="button" class="btn btn-primary ge-cfsave" disabled="disabled">Save</button><div class="gs-formstatus ge-formstatus ge-cfstatus"></div></div>' +
			'<div class="gs-formpanel gs-formfill ge-cfform"></div></div>');
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: layout(), readonly: false, target: 'ge-cfform', onChange: m_objThis.Form_onChange });
		m_objFormRenderer.render();
		m_objFormRenderer.setData(objData);
		api.element('#' + m_strFormID, '.ge-cfsave').on('click', save);
		api.element('#' + m_strFormID, '.ge-cfcancel').on('click', close);
		setTimeout(fitToContent, 0);
	}

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.45, 620)), height: 600 };
	};

	// the renderer says the form changed (or was cleared): Save follows
	this.Form_onChange = function(blnDirty_a)
	{
		if (!m_blnClosed) { api.element('#' + m_strFormID, '.ge-cfsave').prop('disabled', blnDirty_a !== true); }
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
