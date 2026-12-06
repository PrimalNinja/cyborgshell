// js/frmEntity.js
// frmEntity - the default entity form: the whole code behind every entity form that has no js of its own. An entity
// runs its own copy instead when the developer has saved one beside its layout, formlayout/<entity>.js (Code on
// the Entities or Form Layouts lister starts from this file's text, named frmEntity_<ENTITY>, and saves it there;
// the listers open that form in place of this one). This is all of the form: nothing happens outside it.
//
// Parameters: { entity, code, mode (add | edit | view), prefix, onSave(objRecord) }. A method <FIELD>_on<Event>
// (FORMDATA's field) or <CONTAINER>__<FIELD>_on<Event> is bound to that control by bindHandlers, scoped to this
// window, called (objThis_a, objElement_a, objEvent_a); only the events written are bound.
//
// What it does: loads the layout (formlayout/<ENTITY>) and the record (<ENTITY>/<code>), shows the record as it
// was saved in view mode, brings an older record into the current layout in edit mode, renders it with
// formRenderer under a Close / Save toolbar, validates, bumps DATAVERSION and saves through api.saveFile, tells
// the listers (api.notify 'entitychanged') and closes. Change any of it.
// (c) 2025 Cyborg Unicorn Pty Ltd.
function frmEntity(strFormID_a, objOS_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var os = objOS_a;
	var m_objParameters = objParameters_a || {};
	var m_strEntity = m_objParameters.entity || '';
	var m_strCode = m_objParameters.code || '';
	var m_strMode = m_objParameters.mode || 'edit';
	var m_objFormLayout = null;
	var m_objFormRenderer = null;
	var m_blnDirty = false;
	var m_strTargetClass = 'ge-entityform-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');

	// ============================================================
	// PRIVATE
	// ============================================================

	// a method <FIELD>_on<Event> or <CONTAINER>__<FIELD>_on<Event> of this form is bound to that control
	function bindHandlers()
	{
		var strKey = '';
		var arrMatch = null;
		var arrParts = null;
		var objElement = null;

		for (strKey in m_objThis)
		{
			if (os.isFunction(m_objThis[strKey]))
			{
				arrMatch = /^([A-Za-z0-9_]+?)_on([A-Za-z]+)$/.exec(strKey);

				if ((arrMatch !== null) && (arrMatch[1].toLowerCase() !== 'form') && (arrMatch[1].toLowerCase() !== 'formtitle'))
				{
					arrParts = splitName(arrMatch[1].replace('__', '.'));
					objElement = m_objFormRenderer.getFieldElement(arrParts[0], arrParts[1]);

					if (objElement.length > 0)
					{
						bindOne(objElement, arrMatch[2].toLowerCase(), m_objThis[strKey]);
					}
					else
					{
						os.print(m_strEntity + ' form: ' + strKey + ' names a field the form does not have');
					}
				}
			}
		}
	}

	function bindOne(objElement_a, strEvent_a, fnHandler_a)
	{
		objElement_a.on(strEvent_a, function(objEvent_a)
		{
			return fnHandler_a.call(m_objThis, this, objElement_a, objEvent_a);
		});
	}

	function doClose()
	{
		os.closeForm(m_strFormID);
	}

	function doSave()
	{
		var arrErrors = m_objFormRenderer.validate();
		var arrSections = null;
		var strCode = '';
		var strPrefix = '';
		var strFullCode = '';
		var intDataVersion = 0;
		var objSaveData = null;

		if (arrErrors.length > 0)
		{
			os.dialogAlert('Please fix the following:\n\n' + arrErrors.join('\n'));
		}
		else
		{
			arrSections = m_objFormRenderer.getFormJSON();
			strCode = (getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'CODE') || '').replace(/[^a-zA-Z0-9_\-]/g, '');
			strPrefix = (m_objParameters.prefix || '').replace(/[^a-zA-Z0-9_\-]/g, '');
			strFullCode = (strPrefix.length > 0) ? strPrefix + '--' + strCode : strCode;
			intDataVersion = parseInt(getFieldValueByContainerNameAndFieldName(arrSections, 'DATAHEADER', 'DATAVERSION') || '1', 10);
			setFieldValueByContainerNameAndFieldName(arrSections, 'DATAHEADER', 'DATAVERSION', String(intDataVersion + 1));

			if (strCode.length === 0)
			{
				os.dialogAlert('Code is required.');
			}
			else if (!validate(arrSections))
			{
				m_blnDirty = true;
			}
			else
			{
				objSaveData = { code: strCode, sections: arrSections };

				os.saveFile(m_strEntity, strFullCode, objSaveData, function(objResponse_a)
				{
					if (objResponse_a.error && objResponse_a.error.length > 0)
					{
						os.dialogAlert('Save failed: ' + objResponse_a.error);
					}
					else
					{
						m_blnDirty = false;

						if (os.isFunction(m_objParameters.onSave))
						{
							m_objParameters.onSave(objSaveData);
						}

						// every lister of this entity redraws, whoever opened this form
						if (os.isFunction(os.notify))
						{
							os.notify('entitychanged', { entity: m_strEntity, code: strFullCode });
						}

						os.closeForm(m_strFormID);
					}
				});
			}
		}
	}

	function fetchLayout(cb_a)
	{
		os.loadFile('formlayout', m_strEntity, function(objResponse_a)
		{
			if (objResponse_a.error && objResponse_a.error.length > 0)
			{
				os.print(m_strEntity + ' form: layout not found (formlayout/' + m_strEntity + ')');
				m_objFormLayout = { title: m_strEntity, sections: [] };
			}
			else
			{
				m_objFormLayout = objResponse_a.data || { title: m_strEntity, sections: [] };
			}

			cb_a();
		});
	}

	function fetchRecord(cb_a)
	{
		os.loadFile(m_strEntity, m_strCode, cb_a);
	}

	// the field's input element (jQuery) for show / hide / enable / style: field('FIELD') / field('CONTAINER', 'FIELD')
	function field(strContainer_a, strField_a)
	{
		var arrParts = splitName(strContainer_a, strField_a);

		return m_objFormRenderer ? m_objFormRenderer.getFieldElement(arrParts[0], arrParts[1]) : os.element('#' + m_strFormID, '.ge-nothing');
	}

	// a field's value: getValue('FIELD') (FORMDATA's), getValue('CONTAINER.FIELD') or getValue('CONTAINER', 'FIELD')
	function getValue(strContainer_a, strField_a)
	{
		var arrParts = splitName(strContainer_a, strField_a);

		return m_objFormRenderer ? m_objFormRenderer.getFieldValue(arrParts[0], arrParts[1]) : null;
	}

	// "Edit Todo: BUY-MILK"; a record whose code is the entity's own name (a single-record entity) is just "Edit Todo"
	function recordTitle(strMode_a)
	{
		var strTitle = m_objFormLayout.title || m_strEntity;
		var strResult = strMode_a + ' ' + strTitle;

		if (String(m_strCode || '').toLowerCase() !== String(strTitle).toLowerCase())
		{
			strResult += ': ' + m_strCode;
		}

		return strResult;
	}

	function renderForm()
	{
		var blnReadOnly = (m_strMode === 'view');
		var arrSections = JSON.parse(JSON.stringify(m_objFormLayout.sections || []));
		var strHTML = '';

		strHTML += '<div class="gs-form-root ge-entity-root">';
		strHTML += '<div class="gs-form-toolbar ge-form-toolbar">';
		strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn ge-close">Close</button>';

		if (!blnReadOnly)
		{
			strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn ge-save">Save</button>';
		}

		strHTML += '</div>';
		strHTML += '<div class="gs-form-content ge-form-content" style="padding:10px;">';
		strHTML += '<div class="' + m_strTargetClass + '"></div>';
		strHTML += '</div>';
		strHTML += '</div>';

		os.element('#' + m_strFormID, '.ge-formbody').html(strHTML);
		os.element('#' + m_strFormID, '.ge-close').on('click', function()
		{
			doClose();
		});
		os.element('#' + m_strFormID, '.ge-save').on('click', function()
		{
			doSave();
		});

		m_objFormRenderer = new formRenderer(os, m_strFormID,
		{
			layoutSections: arrSections,
			readonly: blnReadOnly,
			target: m_strTargetClass,
			onChange: function(blnDirty_a)
			{
				m_blnDirty = blnDirty_a;
			}
		});

		bindHandlers();

		// the window as tall as the record's form, when the host sizes windows (the desktop does)
		if (os.isFunction(os.fitToContent))
		{
			setTimeout(function()
			{
				os.fitToContent(m_strFormID, '.ge-entity-root');
			}, 0);
		}
	}

	// setValue('FIELD', value), setValue('CONTAINER.FIELD', value) or setValue('CONTAINER', 'FIELD', value)
	function setValue(strContainer_a, strField_a, varValue_a)
	{
		var blnDotted = (arguments.length === 2);
		var arrParts = blnDotted ? splitName(strContainer_a) : splitName(strContainer_a, strField_a);

		if (m_objFormRenderer)
		{
			m_objFormRenderer.setFieldValue(arrParts[0], arrParts[1], blnDotted ? strField_a : varValue_a);
		}
	}

	// ('FORMDATA', 'CODE'), ('FORMDATA.CODE') or ('CODE', a bare name, taken as FORMDATA's) -> ['FORMDATA', 'CODE']
	function splitName(strContainer_a, strField_a)
	{
		var strContainer = String(strContainer_a || '');
		var strField = (strField_a === undefined) ? '' : String(strField_a);
		var intDot = strContainer.indexOf('.');

		if (strField_a === undefined)
		{
			if (intDot > 0)
			{
				strField = strContainer.substring(intDot + 1);
				strContainer = strContainer.substring(0, intDot);
			}
			else
			{
				strField = strContainer;
				strContainer = 'FORMDATA';
			}
		}

		return [strContainer.toUpperCase(), strField.toUpperCase()];
	}

	// the record's own checks before it is saved (the layout's required fields are already checked): return false
	// and say why with os.dialogAlert to stop the save
	function validate(arrSections_a)
	{
		return true;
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
			os.dialogConfirm('Data changes are unsaved, are you sure you want to close the form and discard changes?', function(blnYes_a)
			{
				if (blnYes_a)
				{
					m_blnDirty = false;
					os.closeForm(m_strFormID);
				}
			});
		}

		return blnCanClose;
	};

	this.Form_getWindowSize = function()
	{
		var intScreenWidth = os.element(window).width();
		var intScreenHeight = os.element(window).height();

		return { width: Math.min(620, Math.floor(intScreenWidth * 0.5)), height: Math.min(640, Math.floor(intScreenHeight * 0.8)) };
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
		os.setFormTitle(m_strFormID, ((m_strMode === 'add') ? 'New' : ((m_strMode === 'view') ? 'View' : 'Edit')) + ' ' + m_strEntity);

		if (m_strMode === 'view')
		{
			// view: the record as it was saved - its own layout, read only
			fetchRecord(function(objResponse_a)
			{
				if (objResponse_a.error && objResponse_a.error.length > 0)
				{
					os.print(m_strEntity + ' form: record not found (' + m_strEntity + '/' + m_strCode + ')');
					m_objFormLayout = { title: m_strEntity, sections: [] };
				}
				else
				{
					m_objFormLayout = objResponse_a.data || {};
					os.setFormTitle(m_strFormID, recordTitle('View'));
				}

				renderForm();
			});
		}
		else if (m_strMode === 'add')
		{
			// add: the current layout, empty
			fetchLayout(function()
			{
				os.setFormTitle(m_strFormID, 'New ' + (m_objFormLayout.title || m_strEntity));
				renderForm();
			});
		}
		else
		{
			// edit: the current layout with the record's values brought across when the layout moved on
			fetchLayout(function()
			{
				os.setFormTitle(m_strFormID, recordTitle('Edit'));

				fetchRecord(function(objResponse_a)
				{
					var arrSections = JSON.parse(JSON.stringify(m_objFormLayout.sections || []));
					var arrOldSections = null;
					var strNewVersion = '';

					if ((objResponse_a.error.length === 0) && objResponse_a.data)
					{
						arrOldSections = objResponse_a.data.sections || [];

						if (isLayoutVersionNewer(arrSections, arrOldSections))
						{
							strNewVersion = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMHEADER', 'FORMVERSION');
							arrSections = transferFieldValues(arrSections, arrOldSections);
							setFieldValueByContainerNameAndFieldName(arrSections, 'FORMHEADER', 'FORMVERSION', strNewVersion);
						}
						else
						{
							arrSections = arrOldSections;
						}
					}

					m_objFormLayout.sections = arrSections;
					renderForm();
				});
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
