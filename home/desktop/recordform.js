// RecordForm - the one form every entity's records are made, changed and viewed in: a record is the populated form
// (js/formRecord.js), so the form is the record's own sections and nothing of the entity is coded here. The desktop's
// form, loaded for any application (an application's api, its space). Parameters:
//   entity      the entity definition (see formRecord.js), or its name with 'entities' { script, name, init } naming the
//               file and function that define it (a launcher tile's JSON - formRecordEntityResolve): entity, description, formversion, layout(), store, cbValidate,
//               cbBeforeSave, cbSaved, parent, newCode)
//   mode        'new' (the system form, empty), 'edit' (the record's values in the current system form) or 'view' (the
//               record as it was saved, read only - an old record shows its old form)
//   code        the record's code (edit, view); createIfMissing: true makes it when there is none (a settings record)
//   parentCode  a child entity's parent (new): put in entity.parent.field
//   cbOnSaved(objRecord_a)  told after a save (the lister refreshes)
// The entity's own: cbNew / cbEdit shape the record before it shows, cbBeforeSave / cbValidate / cbSave / cbSaved
// surround the write, buttons [{ code, caption, cb }] sit on the button bar (formRecord.js has the whole definition).
// A save whose record has moved on since it was opened is refused and said so; nothing is merged silently.
// Chrome: the blue toolbar at the top (Close, Save, the entity's buttons; the lister's Bootstrap look), Save dimmed until
// something changed and always on a view, no button row at the bottom - the UI contract the chrome audit asserts.
// (c) 2026 Cyborg Unicorn Pty Ltd.
function RecordForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objEntity = m_objParameters.entity || {};
	var m_strMode = String(m_objParameters.mode || 'new');
	var m_objStore = null;
	var m_blnClosed = false;
	var m_objFormRenderer = null;
	var m_objRecord = null;
	var m_strPrefix = '';			// the store's prefix when it is the default one (the relations are kept there); '' for an entity's own store
	var m_objRelationOptions = {};	// full field name -> the options its related list offers (formRecordRelationAllOptions), for the render

	function text(strKey_a, objReplace_a)
	{
		return formRecordText(m_objEntity, strKey_a, objReplace_a);
	}

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.setStatus(m_strFormID, strText_a);
		}
	}

	function render()
	{
		var strHTML = '';
		var blnView = (m_strMode === 'view');
		var arrButtons = m_objEntity.buttons || [];
		var intI = 0;

		// the toolbar at the top, the lister's look (Bootstrap primary, dimmed when it cannot be used - never hidden):
		// Close, Save (dimmed until something changed; always dimmed on a view), then the entity's own buttons
		strHTML += '<div class="gs-formroot ge-rfcontent">';
		strHTML += '<div class="gs-formbar ge-formbar ge-rftoolbar"><button type="button" class="btn btn-primary ge-rfclose">' + api.escapeHTML(text('btn_close')) + '</button><button type="button" class="btn btn-primary ge-rfsave" disabled="disabled">' + api.escapeHTML(text('btn_save')) + '</button>';
		for (intI = 0; intI < arrButtons.length; intI++)
		{
			strHTML += '<button type="button" class="btn btn-primary ge-rfbutton" data-button="' + api.escapeHTML(String(arrButtons[intI].code)) + '"' + (blnView ? ' disabled="disabled"' : '') + '>' + api.escapeHTML(String(arrButtons[intI].caption)) + '</button>';
		}
		strHTML += '<div class="gs-formstatus ge-formstatus ge-rfstatus"></div></div>';
		strHTML += '<div class="gs-formfill"><div class="gs-formpanel ge-rfform"></div></div>';
		strHTML += '</div>';
		api.element('#' + m_strFormID, '.ge-formbody').html(strHTML);
		if (m_objRecord)
		{
			m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: relationsInto(formRecordClone(m_objRecord.sections)), readonly: blnView, target: 'ge-rfform', onChange: m_objThis.Form_onChange, onFieldChange: m_objThis.Field_onChange, onSelect: m_objThis.Selector_onPick });
			m_objFormRenderer.render();
			if (blnView)
			{
				api.setStatus(m_strFormID, text('view_status', { FORMVERSION: String(formRecordFormVersion(m_objRecord)), DATAVERSION: String(formRecordDataVersion(m_objRecord)), CREATED: String(formRecordGet(m_objRecord, 'DATAHEADER', 'CREATED') || ''), MODIFIED: String(formRecordGet(m_objRecord, 'DATAHEADER', 'MODIFIED') || '') }));
			}
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-rfform').html('<div class="gs-formnote ge-formnote"><p class="gscr-instructionaltext gecr-instructionaltext">' + api.escapeHTML(text('not_found')) + '</p></div>');
		}
		// the window as tall as the record's form (a short form gets a short window; a long one scrolls), once drawn
		setTimeout(function()
		{
			if (!m_blnClosed && api.isFunction(api.fitToContent))
			{
				api.fitToContent(m_strFormID, '.ge-rfcontent');
			}
		}, 0);
		api.element('#' + m_strFormID, '.ge-rfsave').on('click', m_objThis.SaveButton_onClick);
		api.element('#' + m_strFormID, '.ge-rfclose').on('click', m_objThis.CloseButton_onClick);
		api.element('#' + m_strFormID, '.ge-rfbutton').on('click', m_objThis.EntityButton_onClick);
	}

	// the related lists' options (and a selector's text) put on the layout copy the renderer draws from
	function relationsInto(arrSections_a)
	{
		var arrFields = formRecordRelationFields(arrSections_a);
		var intS = 0;
		var intI = 0;
		function walk(objContainer_a)
		{
			var intF = 0;
			var objChild = null;
			for (intF = 0; intF < (objContainer_a.children || []).length; intF++)
			{
				objChild = objContainer_a.children[intF];
				if (objChild.children) { walk(objChild); }
				else if (formRecordRelationOf(objChild) && (m_strPrefix.length > 0))
				{
					objChild.options = m_objRelationOptions[String(objContainer_a.name) + '__' + String(objChild.name)] || [];
					if (objChild.type === 'selector') { objChild.text = formRecordRelationLabelOf(m_strPrefix, formRecordRelationOf(objChild), objChild.value); }
				}
			}
		}
		if (arrFields.length > 0)
		{
			for (intS = 0; intS < arrSections_a.length; intS++) { formRecordWalkContainers(arrSections_a[intS], walk); }
		}
		return arrSections_a;
	}

	// the related records read and every related list's options worked out against the record's values, then cb_a();
	// nothing to do for an entity with its own store or no relations
	function prepareRelations(cb_a)
	{
		m_strPrefix = (m_objEntity.store === undefined) ? ((m_objEntity.prefix !== undefined) ? String(m_objEntity.prefix) : 'a:') : '';
		if (m_objRecord && (m_strPrefix.length > 0) && (formRecordRelationFields(m_objRecord.sections).length > 0))
		{
			formRecordRelationPreload(api, m_strPrefix, m_objEntity.entity, m_objRecord.sections, function()
			{
				formRecordRelationAllOptions(api, m_strPrefix, m_objRecord.sections, formRecordValues(m_objRecord), function(objOptions_a)
				{
					m_objRelationOptions = objOptions_a;
					cb_a();
				});
			});
		}
		else
		{
			cb_a();
		}
	}

	// Save usable once something changed (a new record counts as changed once typed in), never on a view
	function setSaveEnabled(blnEnabled_a)
	{
		api.element('#' + m_strFormID, '.ge-rfsave').prop('disabled', !blnEnabled_a || (m_strMode === 'view'));
	}

	// the record written: what the window shows (every field, its value), the entity's own fields worked out
	// (cbBeforeSave), its check (cbValidate: '' or the message), its own work before the write (cbSave, async: a
	// filestore's set made, say), then the store - stale and failed saves said, the window closed on success
	function save()
	{
		var arrErrors = api.isFunction(m_objFormRenderer.validate) ? m_objFormRenderer.validate() : [];
		var objData = m_objFormRenderer.getData();
		var strError = '';
		if (arrErrors.length > 0)
		{
			setStatus(arrErrors.join(' '), true);
		}
		else
		{
			m_objRecord.sections = m_objFormRenderer.getFormJSON();
			if (api.isFunction(m_objEntity.cbBeforeSave)) { m_objEntity.cbBeforeSave(api, m_objRecord, objData); }
			// the relations' own checks (a related record gone, a filter failed, a record pointing at itself, a unique field) first
			strError = (m_strPrefix.length > 0) ? formRecordRelationValidate(m_strPrefix, m_objEntity.entity, m_objRecord.sections, m_objRecord) : '';
			if (strError.length === 0) { strError = api.isFunction(m_objEntity.cbValidate) ? String(m_objEntity.cbValidate(api, m_objRecord, objData) || '') : ''; }
			if (strError.length > 0)
			{
				setStatus(strError, true);
			}
			else if (api.isFunction(m_objEntity.cbSave))
			{
				m_objEntity.cbSave(api, m_objRecord, objData, function(strOwnError_a)
				{
					if (!m_blnClosed)
					{
						if (String(strOwnError_a || '').length > 0) { setStatus(String(strOwnError_a), true); }
						else { m_objStore.save(api, m_objEntity, m_objRecord, saved); }
					}
				});
			}
			else
			{
				m_objStore.save(api, m_objEntity, m_objRecord, saved);
			}
		}
	}

	function saved(strSaveError_a)
	{
		if (!m_blnClosed)
		{
			if (strSaveError_a.length > 0)
			{
				setStatus((strSaveError_a === 'stale') ? text('stale') : ((strSaveError_a === 'failed') ? text('failed') : strSaveError_a), true);
			}
			else
			{
				if (api.isFunction(m_objFormRenderer.clearDirty)) { m_objFormRenderer.clearDirty(); }
				if (api.isFunction(m_objEntity.cbSaved)) { m_objEntity.cbSaved(api, m_objRecord); }
				if (api.isFunction(m_objParameters.cbOnSaved)) { m_objParameters.cbOnSaved(m_objRecord); }
				api.closeForm(m_strFormID);
			}
		}
	}

	function build()
	{
		var strCode = String(m_objParameters.code || '');
		m_objStore = formRecordEntityStore(m_objEntity);
		if (m_strMode === 'view')
		{
			m_objStore.load(api, m_objEntity, strCode, function(objRecord_a)
			{
				m_objRecord = objRecord_a;
				prepareRelations(function() { if (!m_blnClosed) { render(); } });
			});
		}
		else
		{
			m_objStore.systemForm(api, m_objEntity, function(objSystemForm_a)
			{
				if (m_strMode === 'edit')
				{
					m_objStore.load(api, m_objEntity, strCode, function(objRecord_a)
					{
						// a record edited; one that is not there yet is made when asked (a settings record, say: one code, always edited)
						m_objRecord = objRecord_a ? formRecordForEdit(objRecord_a, objSystemForm_a) : (m_objParameters.createIfMissing ? formRecordNew(objSystemForm_a, strCode) : null);
						if (m_objRecord && !objRecord_a && api.isFunction(m_objEntity.cbNew)) { m_objEntity.cbNew(api, m_objRecord, m_objParameters); }
						if (m_objRecord && objRecord_a && api.isFunction(m_objEntity.cbEdit)) { m_objEntity.cbEdit(api, m_objRecord); }
						prepareRelations(function() { if (!m_blnClosed) { render(); } });
					});
				}
				else
				{
					m_objRecord = formRecordNew(objSystemForm_a, api.isFunction(m_objEntity.newCode) ? m_objEntity.newCode(api) : api.getGUID());
					if (m_objEntity.parent && m_objEntity.parent.field && (String(m_objParameters.parentCode || '').length > 0))
					{
						formRecordSet(m_objRecord, m_objEntity.parent.field.split('__')[0], m_objEntity.parent.field.split('__')[1], String(m_objParameters.parentCode));
					}
					if (api.isFunction(m_objEntity.cbNew)) { m_objEntity.cbNew(api, m_objRecord, m_objParameters); }
					prepareRelations(function() { if (!m_blnClosed) { render(); } });
				}
			});
		}
	}

	this.SaveButton_onClick = function(objThis_a, objElement_a, objEvent_a)
	{
		if (m_objThis.Form_isDirty()) { save(); }
	};

	this.CloseButton_onClick = function(objThis_a, objElement_a, objEvent_a)
	{
		api.closeForm(m_strFormID);
	};

	// one of the entity's own buttons: its cb(objAPI_a, objRecord_a, objRenderer_a, objForm_a)
	this.EntityButton_onClick = function(objThis_a, objElement_a, objEvent_a)
	{
		var objButton = objEvent_a ? objEvent_a.currentTarget : objElement_a;
		var strCode = String((objButton && objButton.getAttribute) ? (objButton.getAttribute('data-button') || '') : '');
		var arrButtons = m_objEntity.buttons || [];
		var intI = 0;
		for (intI = 0; intI < arrButtons.length; intI++)
		{
			if ((String(arrButtons[intI].code) === strCode) && api.isFunction(arrButtons[intI].cb)) { arrButtons[intI].cb(api, m_objRecord, m_objFormRenderer, m_objThis); }
		}
	};

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	this.getRecord = function()
	{
		return m_objRecord;
	};

	this.Form_getWindowSize = function()
	{
		var objSize = m_objEntity.windowSize || { width: 0.5, height: 0.7 };
		return { width: Math.round(Math.min((window.innerWidth || 1024) * objSize.width, 720)), height: Math.round(Math.min((window.innerHeight || 768) * objSize.height, 700)) };
	};

	this.Form_allowMultipleInstances = function() { return true; };
	this.Form_canClose = function() { return true; };
	this.Form_isDirty = function() { return (m_objFormRenderer !== null) && (m_strMode !== 'view') && api.isFunction(m_objFormRenderer.isDirty) && m_objFormRenderer.isDirty(); };
	this.Form_onBeforeClose = function() { m_blnClosed = true; };
	// the entity says a broadcast changes its words (a language or settings change): a window with nothing typed yet is
	// drawn again from the definition made again (entity.define)
	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
		if (!m_blnClosed && !m_objThis.Form_isDirty() && api.isFunction(m_objEntity.cbBroadcast) && m_objEntity.cbBroadcast(api, strQueue_a, strMessage_a, objMessageData_a))
		{
			m_objEntity = api.isFunction(m_objEntity.define) ? m_objEntity.define(api) : m_objEntity;
			if (api.isFunction(m_objEntity.cbInit)) { m_objEntity.cbInit(api, function() { if (!m_blnClosed) { build(); } }); }
			else { build(); }
		}
	};
	// the renderer says the form changed (or was cleared): Save follows
	// a field changed: the related lists filtered by it are offered again against the form as it now stands
	this.Field_onChange = function(strContainer_a, strField_a, varValue_a)
	{
		var arrDependents = (m_strPrefix.length > 0) ? (formRecordRelationDependents(m_objRecord.sections)[String(strContainer_a) + '__' + String(strField_a)] || []) : [];
		var objValues = (arrDependents.length > 0) ? m_objFormRenderer.getData() : null;
		var intI = 0;
		function again(objDependent_a)
		{
			formRecordRelationOptions(api, m_strPrefix, objDependent_a, objValues, function(arrOptions_a)
			{
				if (!m_blnClosed) { m_objFormRenderer.setOptions(objDependent_a.container, objDependent_a.name, arrOptions_a); }
			});
		}
		for (intI = 0; intI < arrDependents.length; intI++) { again(arrDependents[intI]); }
	};

	// a selector's pick (...): the related entity's lister opened to pick one record (the relation's filter against the
	// form as it stands; the current one selected); what it picks goes back into the field through fnSet_a(code, label)
	this.Selector_onPick = function(strFieldClass_a, objField_a, strValue_a, fnSet_a)
	{
		var objRelation = objField_a ? formRecordRelationOf(objField_a) : null;
		var objValues = m_objFormRenderer.getData();
		if (objRelation && (m_strPrefix.length > 0))
		{
			api.openApplicationForm(m_objParameters.owner || m_objThis, 'RecordListerForm', String(objField_a.caption || objField_a.label || objField_a.name), { entity: objRelation.entity, entities: m_objParameters.entities, readonly: true,
				pick: { current: strValue_a, cb: function(objPicked_a) { fnSet_a(objPicked_a ? formRecordCode(objPicked_a) : '', objPicked_a ? formRecordRelationLabel(objRelation, objPicked_a) : ''); } },
				cbList: function(objAPI_b, arrRecords_a, cb_a) { cb_a(arrRecords_a.filter(function(objRecord_a) { return formRecordRelationPasses(objRelation, objRecord_a, objValues); })); } });
		}
	};

	this.Form_onChange = function(blnDirty_a)
	{
		if (!m_blnClosed) { setSaveEnabled(blnDirty_a === true); }
	};
	this.Form_onClick = function() { };
	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a) { };
	this.Form_onFocus = function(objParameters_a) { };
	this.Form_onLoad = function()
	{
		// the entity definition: given, or (a launcher tile) named, with the file that defines it (formRecord.js)
		api.loadScripts(m_strFormID, [{ name: 'formRecordNew', url: (window.g_strJSDir || 'js/') + 'formRecord.js' }], function()
		{
			formRecordEntityResolve(api, m_strFormID, m_objParameters.entity, m_objParameters.entities, function(objEntity_a)
			{
				m_objEntity = objEntity_a || {};
				if (!m_blnClosed) { build(); }
			});
		});
	};
	this.Form_onResize = function(intWidth_a, intHeight_a) { if (m_objFormRenderer && api.isFunction(m_objFormRenderer.resize)) { m_objFormRenderer.resize(); } };
	this.FormTitle_onClick = function() { };
}
