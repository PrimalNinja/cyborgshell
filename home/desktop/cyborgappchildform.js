// cyborgappchildform.js
// CyborgAppChildForm - a CyborgDesktop window holding one of a running application's forms (frmEntity,
// frmEntityLister, ...). CyborgAppForm opens it with { formName, parameters, host }: the form is constructed with
// the application's host api (its loadFile / saveFile go to the application's store, its openForm opens more of
// these windows), and every Form_ event the desktop raises on this window is passed on to it.
// The same shape as the Application Builder's CyborgDesignerChildForm, which lives in b: and so can't serve
// applications run by people without the builder.
// (c) 2026 Cyborg Unicorn Pty Ltd.
function CyborgAppChildForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_strFormName = m_objParameters.formName || '';
	var m_objHost = m_objParameters.host || null;
	var m_objInner = null;

	// ============================================================
	// PRIVATE
	// ============================================================

	function construct()
	{
		if ((m_objHost !== null) && (m_strFormName.length > 0) && (typeof window[m_strFormName] === 'function'))
		{
			m_objInner = new window[m_strFormName](m_strFormID, m_objHost, m_objParameters.parameters || {});
		}
	}

	function forward(strEvent_a, arrArguments_a)
	{
		var varResult = null;

		if ((m_objInner !== null) && (typeof m_objInner[strEvent_a] === 'function'))
		{
			varResult = m_objInner[strEvent_a].apply(m_objInner, arrArguments_a || []);
		}

		return varResult;
	}

	// ============================================================
	// FOR CyborgAppForm
	// ============================================================

	this.CyborgApp_getInner = function()
	{
		return m_objInner;
	};

	this.CyborgApp_getFormName = function()
	{
		return m_strFormName;
	};

	// ============================================================
	// FORM EVENTS (forwarded)
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		var varResult = forward('Form_allowMultipleInstances');

		return (varResult === null) ? true : varResult;
	};

	this.Form_canClose = function()
	{
		var varResult = forward('Form_canClose');

		return (varResult === null) ? true : varResult;
	};

	this.Form_isDirty = function()
	{
		var varResult = forward('Form_isDirty');

		return (varResult === null) ? false : varResult;
	};

	this.Form_onBeforeClose = function()
	{
		forward('Form_onBeforeClose');
	};

	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
		forward('Form_onBroadcast', [strQueue_a, strMessage_a, objMessageData_a]);
	};

	this.Form_onClick = function()
	{
		forward('Form_onClick');
	};

	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a)
	{
		forward('Form_onDblClick', [objThis_a, objElement_a, objEvent_a]);
	};

	this.Form_onFocus = function(objParameters_a)
	{
		forward('Form_onFocus', [objParameters_a]);
	};

	this.Form_getWindowSize = function()
	{
		return forward('Form_getWindowSize');
	};

	this.Form_onLoad = function()
	{
		if (m_objInner === null)
		{
			api.element('#' + m_strFormID, '.ge-formbody').html('<div style="padding: 40px; color: yellow; font-family: monospace;">Application form not found: ' + m_strFormName + '</div>');
		}
		else
		{
			// the designer's forms were drawn for a white page, not the desktop's glass
			api.element('#' + m_strFormID, '.ge-formbody').css({ 'background': '#fff', 'color': '#333' });
			forward('Form_onLoad');
		}
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		forward('Form_onResize', [intWidth_a, intHeight_a]);
	};

	this.FormTitle_onClick = function()
	{
		forward('FormTitle_onClick');
	};

	construct();
}
