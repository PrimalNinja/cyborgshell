// js/frmTextEditor.js
// frmTextEditor - the text editor in code editing mode: an entity's form js (formlayout/<entity>.js beside its layout; Close / Save, Delete
// when it exists), or any text document of the store by type and code; the textEditor component in CODE mode
// (c) 2026 Cyborg Unicorn Pty Ltd.

function frmTextEditor(strFormID_a, objOS_a, objParameters_a)
{
	var m_objThis       = this;
	var m_strFormID     = strFormID_a;
	var api             = objOS_a;
	var m_objParameters = objParameters_a || {};

	var m_strEntity   = m_objParameters.entity   || '';
	var m_strHookPoint = m_objParameters.hookpoint || 'CUSTOM';   // e.g. CUSTOM | BEFOREADD | AFTERADD | BEFOREDELETE | AFTERDELETE
	var m_strLanguage = m_objParameters.language || 'javascript';
	var m_strMode     = m_objParameters.mode     || 'edit';       // edit | view
	var m_cbOnSave    = m_objParameters.onSave   || null;

	var m_strType     = m_objParameters.type     || 'formlayout'; // the document's type; its code is <entity>.js (a form's js beside its layout)
	var m_strTitle    = m_objParameters.title    || '';           // shown instead of "Code: entity \ hookpoint"
	var m_strTemplate = m_objParameters.template || '';           // what a new, empty file starts as

	var m_objEditor   = null;
	var m_strSource   = '';
	var m_blnDirty    = false;
	var m_blnStored   = false;                                   // the document exists (Delete enabled); false while it is the template

	// ============================================================
	// PRIVATE
	// ============================================================

	function doClose()
	{
		api.closeForm(m_strFormID);
	}

	// the document removed (an entity's form back on the default), after a yes; the window closes
	function doDelete()
	{
		var strStorageCode = getStorageCode();

		api.dialogConfirm('Delete ' + strStorageCode + '? What it did goes back to the default.', function(blnYes_a)
		{
			if (blnYes_a)
			{
				api.deleteFile(m_strType, strStorageCode, function(objResponse_a)
				{
					if (objResponse_a.error && objResponse_a.error.length > 0)
					{
						api.dialogAlert('Delete failed: ' + objResponse_a.error);
					}
					else
					{
						m_blnDirty = false;

						if (api.isFunction(m_cbOnSave))
						{
							m_cbOnSave('');
						}

						api.closeForm(m_strFormID);
					}
				});
			}
		});
	}

	function doSave()
	{
		var strStorageCode = getStorageCode();
		var strSource      = m_objEditor ? m_objEditor.getValue() : '';

		if (m_strEntity.length === 0)
		{
			api.dialogAlert('Entity is required.');
		}
		else
		{
			// the text itself: <type>/<entity>.js
			api.saveFile(m_strType, strStorageCode, strSource, function(objResponse_a)
			{
				if (objResponse_a.error && objResponse_a.error.length > 0)
				{
					api.dialogAlert('Save failed: ' + objResponse_a.error);
				}
				else
				{
					m_blnDirty = false;

					if (api.isFunction(m_cbOnSave))
					{
						m_cbOnSave(strSource);
					}

					api.closeForm(m_strFormID);
				}
			});
		}
	}

	function fetchSource(cb_a)
	{
		var strStorageCode = getStorageCode();

		api.loadFile(m_strType, strStorageCode, function(objResponse_a)
		{
			if (objResponse_a.error && objResponse_a.error.length > 0)
			{
				// not found is normal for a new hook - start with the template, if any
				m_strSource = m_strTemplate;
				m_blnStored = false;
			}
			else
			{
				// a text document is its text; an older code record its source
				m_strSource = (typeof objResponse_a.data === 'string') ? objResponse_a.data : String((objResponse_a.data || {}).source || '');
				m_blnStored = true;
			}

			if (api.isFunction(cb_a))
			{
				cb_a();
			}
		});
	}

	// the code box as tall as the window leaves it: the content area's height less the editor's own toolbar and
	// status line (the gutter follows the box); called once drawn and from Form_onResize
	function fitEditor()
	{
		var objContent = api.element('#' + m_strFormID, '.ge-form-content');
		var objWrapper = api.element('#' + m_strFormID, '.ge-texteditor-code-wrapper');
		var objCode = api.element('#' + m_strFormID, '.ge-texteditor-code');
		var objGutter = api.element('#' + m_strFormID, '.ge-texteditor-code-gutter');
		var intHeight = 0;

		if ((objContent.length > 0) && (objWrapper.length > 0) && (objCode.length > 0) && (objContent.innerHeight() > 0))
		{
			intHeight = objContent.innerHeight() - 20;
			objContent.find('.ge-texteditor-container').children().each(function()
			{
				if (!api.element(this).is(objWrapper))
				{
					intHeight -= api.element(this).outerHeight(true);
				}
			});
			intHeight = Math.max(80, intHeight);
			objWrapper.css('height', intHeight + 'px');
			objCode.css({ height: intHeight + 'px', resize: 'none' });
			if (objGutter.length > 0)
			{
				objGutter.css('height', intHeight + 'px');
			}
		}
	}

	// the text document's code: <entity>.js - a form's js beside its layout (formlayout/<entity>.js); any other hook
	// point is <entity>--<hookpoint>.js
	function getStorageCode()
	{
		var strEntity = (m_strEntity || '').toLowerCase();
		var strHook = (m_strHookPoint || 'FORM').toUpperCase();

		return ((strHook === 'FORM') ? strEntity : (strEntity + '--' + strHook.toLowerCase())) + '.js';
	}

	function getTargetClass()
	{
		return 'ge-frmTextEditor-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');
	}

	function onToolbarOperation(strOperation_a)
	{
		if (strOperation_a === 'CLOSE')
		{
			doClose();
		}
		else if (strOperation_a === 'SAVE')
		{
			doSave();
		}
		else if (strOperation_a === 'DELETE')
		{
			doDelete();
		}
	}

	function renderEditor()
	{
		var strTargetClass = getTargetClass();
		var objBody        = api.element('#' + m_strFormID, '.ge-formbody');
		var blnReadOnly    = (m_strMode === 'view');

		var strHTML = '<div class="gs-form-root">';
		strHTML    += '<div class="gs-form-toolbar ge-form-toolbar">';
		strHTML    += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="CLOSE">Close</button>';

		if (!blnReadOnly)
		{
			strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="SAVE">Save</button>';
		}

		if (!blnReadOnly)
		{
			// dimmed, not hidden, while there is no document to delete (the editor opened on the default copy)
			strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="DELETE"' + (m_blnStored ? '' : ' disabled') + '>Delete</button>';
		}

		strHTML += '</div>';
		strHTML += '<div class="gs-form-content ge-form-content" style="padding:10px;">';
		strHTML += '<div class="' + strTargetClass + '"></div>';
		strHTML += '</div>';
		strHTML += '</div>';

		objBody.html(strHTML);

		api.element('#' + m_strFormID, '.ge-formtoolbar-btn').on('click', function()
		{
			var strOperation = api.element(this).attr('data-operation');
			onToolbarOperation(strOperation);
		});

		m_objEditor = new textEditor(api, m_strFormID,
		{
			target:          strTargetClass,
			mode:            'CODE',
			language:        m_strLanguage,
			readonly:        blnReadOnly,
			rows:            20,
			showlinenumbers: true,
			showstatus:      true,
			allowload:       false,   // persistence is owned by this form's Save, not the editor's file buttons
			allowsave:       false,
			initialvalue:    m_strSource,
			placeholder:     'Enter ' + m_strLanguage + ' code...',
			cbOnChange: function(strValue_a)
			{
				m_blnDirty = true;
			}
		});

		setTimeout(fitEditor, 0);
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		return true;
	};

	this.Form_canClose = function()
	{
		var blnCanClose = true;

		if (m_blnDirty)
		{
			// the host closes only on a yes: ask, and close again with the dirty flag cleared
			blnCanClose = false;
			api.dialogConfirm('Code changes are unsaved, are you sure you want to close the form and discard changes?', function(blnYes_a)
			{
				if (blnYes_a)
				{
					m_blnDirty = false;
					api.closeForm(m_strFormID);
				}
			});
		}

		return blnCanClose;
	};

	// how big a window this form wants (the host sizes and places it)
	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.min(820, Math.floor(intScreenWidth * 0.6)), height: Math.min(680, Math.floor(intScreenHeight * 0.8)) };
	};

	this.Form_isDirty = function()
	{
		return m_blnDirty;
	};

	this.Form_onBeforeClose = function()
	{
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
		var strModeLabel = (m_strMode === 'view') ? 'View' : 'Edit';
		api.setFormTitle(m_strFormID, (m_strTitle.length > 0) ? strModeLabel + ' ' + m_strTitle : strModeLabel + ' Code: ' + m_strEntity + ' \\ ' + m_strHookPoint);

		console.log('frmTextEditor Form_onLoad mode=' + m_strMode + ' entity=' + m_strEntity + ' hookpoint=' + m_strHookPoint + ' language=' + m_strLanguage);

		fetchSource(function()
		{
			api.setFormTitle(m_strFormID, (m_strTitle.length > 0) ? strModeLabel + ' ' + m_strTitle : strModeLabel + ' Code: ' + m_strEntity + ' \\ ' + m_strHookPoint + ' (' + m_strLanguage + ')');
			renderEditor();
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		fitEditor();
	};

	this.FormTitle_onClick = function()
	{
	};
}