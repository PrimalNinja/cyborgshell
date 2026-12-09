// FileListerForm - a lister form (as CyborgDesigner's frmEntityLister): the space's files fill the window in
// listRenderer, paged to fit it; tap one and it's handed to the window that asked, and the lister closes.
// Parameters: { title, extensions (['png', 'jpg'], optional), cbOnChoose(strFilename, strFolder) }
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function FileListerForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objChooser = null;
	var m_blnClosed = false;

	function getTargetClass()
	{
		return 'ge-filelister-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');
	}

	function renderLister()
	{
		var strTarget = getTargetClass();

		api.element('#' + m_strFormID, '.ge-formbody').html('<div style="width: 100%; height: 100%; display: flex; flex-direction: column; padding: 8px; box-sizing: border-box;">' +
			'<div class="' + strTarget + '" style="flex: 1; min-height: 0; background: #fff; border-radius: 6px; padding: 6px; box-sizing: border-box;"></div></div>');
		m_objChooser = new window.fileChooser(api, m_strFormID, {
			target: strTarget,
			extensions: m_objParameters.extensions || null,
			// the lister as a formbuilder form: one lister field filling the window (api.listForm)
			listForm: function(objOptions_a)
			{
				return api.listForm(m_strFormID, strTarget, objOptions_a).getLister('LIST', 'ITEMS');
			},
			cbOnChoose: function(strFilename_a, strFolder_a)
			{
				if (api.isFunction(m_objParameters.cbOnChoose))
				{
					m_objParameters.cbOnChoose(strFilename_a, strFolder_a);
				}
				if (api.isFunction(api.closeForm))
				{
					api.closeForm(m_strFormID);
				}
			}
		});
		m_objChooser.show();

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
		if (typeof window.fileChooser !== 'function')
		{
			arrScripts.push('space:fileChooser.js');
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
	this.getChooser = function()
	{
		return m_objChooser;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.5, 900)), height: Math.round(Math.min((window.innerHeight || 768) * 0.65, 760)) };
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

	this.Form_onLoad = function()
	{
		loadScripts(function()
		{
			if (!m_blnClosed)
			{
				renderLister();
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		if (m_objChooser)
		{
			m_objChooser.resize();
		}
	};

	this.FormTitle_onClick = function()
	{
	};
}
