// RecordListerForm - the one lister every entity's records are listed from (as CyborgDesigner's frmEntityLister): the
// records of an entity fill the window in listRenderer (search, sort, pages that fit), Add / Edit / View / Delete on its
// toolbar open RecordForm in a window of its own - or the entity's own form when the application's space has
// <entity>form.js defining <Entity>Form (a copy of recordform.js changed as that entity needs, the desktop's version
// of the builder's formlayout/<entity>.js) - a related entity's operation opens this same lister on the child entity
// for the selected record, and the application's own operations are there too. Nothing of the entity is coded here:
// the entity definition (js/formRecord.js) says it all. The desktop's form, loaded for any application.
// Parameters:
//   entity      the entity definition, or its name with 'entities' { script, name, init } naming the file and function that
//               define it (a launcher tile's JSON - see formRecord.js, formRecordEntityResolve)
//   parentCode  a child entity's parent: only its records (entity.parent.field = parentCode), and Add fills it; a tile on
//               a child entity (no parentCode) lists every record of it, Add makes one without a parent;
//               parentRecord the parent's record (its words for the headers)
//   readonly    true: View and the application's own operations only (visitors)
//   title       the window's caption (default: the entity's description)
//   owner       the window's registered form when this lister runs inside another form (YouTubeForm): windows open from it
//   cbOnChanged()  told after a record of this lister was saved or deleted (a parent lister opened it on a record: its columns follow)
// (c) 2026 Cyborg Unicorn Pty Ltd.
function RecordListerForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objEntity = m_objParameters.entity || {};
	var m_strParentCode = String(m_objParameters.parentCode || '');
	var m_blnByParent = (m_objParameters.parentCode !== undefined) && (m_objParameters.parentCode !== null);	// opened from a parent's lister; a tile on a child entity lists every record
	var m_objParentRecord = m_objParameters.parentRecord || null;
	var m_blnReadOnly = !!m_objParameters.readonly;
	var m_objPick = m_objParameters.pick || null;	// a picker for a record form's selector: { current: the code picked so far, cb(record) } - Pick first, a double tap picks
	var m_strPrefix = '';							// the store's prefix when it is the default one (the relations live there); '' for an entity's own store
	var m_objRelationFields = {};					// full field name -> the layout's relation field (formRecordRelationFields), for the columns
	var m_objOwner = m_objParameters.owner || m_objThis;
	var m_objStore = null;
	var m_blnClosed = false;
	var m_objForm = null;
	var m_objList = null;
	var m_strRecordFormName = 'RecordForm';   // the form the records open in: <Entity>Form from the space, else RecordForm (found as the lister loads)
	var m_arrRecords = [];
	var m_strSelected = '';
	var m_objLastTap = { id: '', time: 0 };	// a second tap on the same record soon after the first opens it

	// the entity's words; objRecord_a (optional) adds what the entity says of a record (textValues: counts, the parent's name)
	function text(strKey_a, objReplace_a, objRecord_a)
	{
		var objReplace = objReplace_a || {};
		var objOwn = (api.isFunction(m_objEntity.textValues)) ? m_objEntity.textValues(api, objRecord_a || null) : {};
		var strKey = '';
		for (strKey in objOwn) { if (objOwn.hasOwnProperty(strKey) && !objReplace.hasOwnProperty(strKey)) { objReplace[strKey] = objOwn[strKey]; } }
		return formRecordText(m_objEntity, strKey_a, objReplace);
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

	function opener()
	{
		return api.isFunction(api.getOpener) ? api.getOpener(m_objOwner) : { userID: '', orientation: '' };
	}

	// the record's name for a message: the first visible column
	function caption(objRecord_a)
	{
		var arrColumns = m_objEntity.columns || [];
		var strResult = formRecordCode(objRecord_a);
		var intI = 0;
		for (intI = arrColumns.length - 1; intI >= 0; intI--)
		{
			if (arrColumns[intI].visible !== false) { strResult = cell(arrColumns[intI], objRecord_a); }
		}
		return strResult;
	}

	function cell(objColumn_a, objRecord_a)
	{
		var varValue = '';
		var arrParts = [];
		if (api.isFunction(objColumn_a.value))
		{
			varValue = objColumn_a.value(api, objRecord_a);
		}
		else if (m_objRelationFields[String(objColumn_a.field || '')] && (m_strPrefix.length > 0))
		{
			// a related field: the record it points at, by name (the cache filled by load)
			varValue = formRecordRelationLabelOf(m_strPrefix, m_objRelationFields[String(objColumn_a.field || '')].relation, formRecordGetFull(objRecord_a, String(objColumn_a.field || '')));
		}
		else
		{
			arrParts = String(objColumn_a.field || '').split('__');
			varValue = (arrParts.length === 2) ? formRecordGet(objRecord_a, arrParts[0], arrParts[1]) : '';
		}
		return (varValue === true) ? 'Y' : ((varValue === false) ? '' : String((varValue === null || varValue === undefined) ? '' : varValue));
	}

	function fields()
	{
		var arrResult = [{ code: 'CODE', caption: 'Code', visible: false }];
		var arrColumns = m_objEntity.columns || [];
		var intI = 0;
		for (intI = 0; intI < arrColumns.length; intI++)
		{
			arrResult.push({ code: String(arrColumns[intI].field || arrColumns[intI].code || ('C' + intI)), caption: String(arrColumns[intI].caption || ''), type: 'STRING', visible: arrColumns[intI].visible !== false, sortable: arrColumns[intI].sortable !== false });
		}
		return arrResult;
	}

	function operations()
	{
		var arrResult = [];
		var arrChildren = m_objEntity.children || [];
		var arrOwn = m_objEntity.operations || [];
		var intI = 0;
		if (m_objPick !== null) { arrResult.push({ code: 'RECORD-PICK', caption: text('btn_pick'), requiresselection: true }); }
		if (!m_blnReadOnly)
		{
			if (!m_objEntity.noAdd) { arrResult.push({ code: 'RECORD-ADD', caption: text('btn_add'), requiresselection: false }); }
			arrResult.push({ code: 'RECORD-EDIT', caption: text('btn_edit'), requiresselection: true });
		}
		arrResult.push({ code: 'RECORD-VIEW', caption: text('btn_view'), requiresselection: true });
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			arrResult.push({ code: 'RECORD-CHILD-' + intI, caption: String(arrChildren[intI].caption || arrChildren[intI].entity.description), requiresselection: true });
		}
		for (intI = 0; intI < arrOwn.length; intI++)
		{
			if (!m_blnReadOnly || arrOwn[intI].readonly) { arrResult.push({ code: arrOwn[intI].code, caption: arrOwn[intI].caption, requiresselection: arrOwn[intI].requiresselection !== false }); }
		}
		if (!m_blnReadOnly)
		{
			arrResult.push({ code: 'RECORD-DELETE', caption: text('btn_delete'), requiresselection: true });
		}
		return arrResult;
	}

	function rows()
	{
		var arrResult = [];
		var arrColumns = m_objEntity.columns || [];
		var arrRow = [];
		var intI = 0;
		var intC = 0;
		for (intI = 0; intI < m_arrRecords.length; intI++)
		{
			arrRow = [formRecordCode(m_arrRecords[intI])];
			for (intC = 0; intC < arrColumns.length; intC++) { arrRow.push(cell(arrColumns[intC], m_arrRecords[intI])); }
			arrResult.push(arrRow);
		}
		return arrResult;
	}

	function selected()
	{
		var objResult = null;
		var intI = 0;
		for (intI = 0; intI < m_arrRecords.length; intI++)
		{
			if ((objResult === null) && (formRecordCode(m_arrRecords[intI]) === m_strSelected)) { objResult = m_arrRecords[intI]; }
		}
		return objResult;
	}

	// the records in (a child entity: the parent's only), then the list
	function load(strStatus_a)
	{
		m_objStore.list(api, m_objEntity, function(arrRecords_a)
		{
			var arrParts = [];
			var intI = 0;
			if (!m_blnClosed)
			{
				m_arrRecords = [];
				for (intI = 0; intI < arrRecords_a.length; intI++)
				{
					if (m_objEntity.parent && m_objEntity.parent.field && m_blnByParent)
					{
						arrParts = String(m_objEntity.parent.field).split('__');
						if (String(formRecordGet(arrRecords_a[intI], arrParts[0], arrParts[1])) === m_strParentCode) { m_arrRecords.push(arrRecords_a[intI]); }
					}
					else
					{
						m_arrRecords.push(arrRecords_a[intI]);
					}
				}
				if (api.isFunction(m_objEntity.sort)) { m_arrRecords.sort(function(objA_a, objB_a) { return m_objEntity.sort(api, objA_a, objB_a); }); }
				// the entity may read more before the list shows (counts from a related entity, say), or hand back the records
				// it wants shown (a view's filter: the ignore list, a fixed-filter tile) - an array given to cb replaces the list;
				// then the window's own filter (a selector's picker: the relation's filter), then the related records for the columns
				if (api.isFunction(m_objEntity.cbList)) { m_objEntity.cbList(api, m_arrRecords, function(arrShown_a) { if (Object.prototype.toString.call(arrShown_a) === '[object Array]') { m_arrRecords = arrShown_a; } if (!m_blnClosed) { filtered(); } }); }
				else { filtered(); }
			}
			function filtered()
			{
				if (api.isFunction(m_objParameters.cbList)) { m_objParameters.cbList(api, m_arrRecords, function(arrShown_a) { if (Object.prototype.toString.call(arrShown_a) === '[object Array]') { m_arrRecords = arrShown_a; } if (!m_blnClosed) { related(); } }); }
				else { related(); }
			}
			function related()
			{
				if (m_strPrefix.length > 0) { formRecordRelationPreload(api, m_strPrefix, m_objEntity.entity, m_objEntity.layout(api), function() { if (!m_blnClosed) { shown(); } }); }
				else { shown(); }
			}
			function shown()
			{
				if (m_objList && api.isFunction(m_objList.refresh))
				{
					m_objList.refresh();
				}
				else
				{
					showList();
				}
				setStatus(strStatus_a || ((m_arrRecords.length === 0) ? text('no_records') : ''), false);
				if ((String(strStatus_a || '').length > 0) && api.isFunction(m_objParameters.cbOnChanged)) { m_objParameters.cbOnChanged(); }
			}
		});
	}

	function showList()
	{
		m_strSelected = '';
		m_objForm = api.listForm(m_strFormID, 'ge-rllist', {
			listtype: 'LIST',
			flow: 'PAGED',
			allowsearch: true,
			defaultorder: m_objEntity.order || [],
			initialData: listRendererLocalData(fields(), rows(), null, operations()),
			cbLoadData: function(objRequest_a, cb_a)
			{
				cb_a(listRendererLocalData(fields(), rows(), objRequest_a, operations()));
			},
			cbOnClick: function(arrRow_a, strID_a)
			{
				var intNow = new Date().getTime();
				m_strSelected = arrRow_a[0];
				if ((m_objLastTap.id === m_strSelected) && (intNow - m_objLastTap.time < 400))
				{
					m_objLastTap = { id: '', time: 0 };
					operation((m_objPick !== null) ? 'RECORD-PICK' : String(m_objEntity.open || (m_blnReadOnly ? 'RECORD-VIEW' : 'RECORD-EDIT')).replace(/^edit$/, 'RECORD-EDIT').replace(/^view$/, 'RECORD-VIEW'));
				}
				else
				{
					m_objLastTap = { id: m_strSelected, time: intNow };
				}
			},
			cbOnOperation: function(strOperation_a, arrRow_a, strID_a)
			{
				if (arrRow_a) { m_strSelected = arrRow_a[0]; }
				operation(strOperation_a);
			}
		});
		m_objList = m_objForm.getLister('LIST', 'ITEMS');
	}

	// the records open in the entity's own form when the application's space has one - <entity>form.js defining
	// <Entity>Form, a copy of the desktop's recordform.js changed as that entity needs (the builder's
	// formlayout/<entity>.js, the desktop's way) - else the generic RecordForm (which one, found once as the lister loads)
	function openRecord(strMode_a, objRecord_a)
	{
		var strHeader = text((strMode_a === 'new') ? 'header_new' : ((strMode_a === 'edit') ? 'header_edit' : 'header_view'), { ENTITY: String(m_objEntity.description || m_objEntity.entity).toUpperCase(), NAME: objRecord_a ? caption(objRecord_a) : '' }, objRecord_a);
		api.openApplicationForm(m_objOwner, m_strRecordFormName, strHeader, { entity: m_objEntity, entities: m_objParameters.entities, mode: strMode_a, code: objRecord_a ? formRecordCode(objRecord_a) : '', parentCode: m_strParentCode,
			cbOnSaved: function(objSaved_a) { if (!m_blnClosed) { load(text('saved', { NAME: caption(objSaved_a) }, objSaved_a)); } } });
	}

	// which form the records open in: <Entity>Form when the space has <entity>form.js, else RecordForm
	function recordFormName(cb_a)
	{
		var strEntity = String(m_objEntity.entity || '').toLowerCase();
		var strOwnForm = strEntity.charAt(0).toUpperCase() + strEntity.substring(1) + 'Form';

		api.loadFile(String(m_objEntity.prefix || '') + strEntity + 'form.js', function(objResponse_a)
		{
			cb_a((objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && (String(objResponse_a.content || '').length > 0)) ? strOwnForm : 'RecordForm');
		});
	}

	function remove(objRecord_a)
	{
		var strRefused = api.isFunction(m_objEntity.canDelete) ? String(m_objEntity.canDelete(api, objRecord_a) || '') : '';
		if (strRefused.length > 0)
		{
			setStatus(strRefused, true);
		}
		else
		{
			api.dialogConfirm(text('confirm_delete', { NAME: caption(objRecord_a) }, objRecord_a), function(blnYes_a)
			{
				if (blnYes_a)
				{
					// what points at the record first, as its relations say (refused, cleared, cascaded), then the record itself
					relationsBeforeDelete(objRecord_a, function(strRelationError_a)
					{
						if (m_blnClosed) { doNothing(); }
						else if (strRelationError_a.length > 0) { setStatus(strRelationError_a, true); }
						else
						{
							m_objStore.remove(api, m_objEntity, formRecordCode(objRecord_a), function(blnOk_a)
							{
								if (!m_blnClosed)
								{
									if (blnOk_a && api.isFunction(m_objEntity.cbDeleted)) { m_objEntity.cbDeleted(api, objRecord_a); }
									load(blnOk_a ? text('deleted', { NAME: caption(objRecord_a) }, objRecord_a) : text('failed'));
								}
							});
						}
					});
				}
			});
		}
	}

	// the records pointing at one about to go, dealt with as their relations say (formRecordRelationDelete); cb_a('' or the
	// refusal); nothing to do for an entity with its own store
	function relationsBeforeDelete(objRecord_a, cb_a)
	{
		if (m_strPrefix.length > 0) { formRecordRelationDelete(api, m_strPrefix, m_objEntity.entity, formRecordCode(objRecord_a), cb_a); }
		else { cb_a(''); }
	}

	function operation(strOperation_a)
	{
		var objRecord = selected();
		var arrChildren = m_objEntity.children || [];
		var arrOwn = m_objEntity.operations || [];
		var objOwn = null;
		var intI = 0;
		var strRefused = '';
		var objChild = null;
		for (intI = 0; intI < arrOwn.length; intI++)
		{
			if ((objOwn === null) && (arrOwn[intI].code === strOperation_a)) { objOwn = arrOwn[intI]; }
		}
		if (strOperation_a === 'RECORD-ADD')
		{
			openRecord('new', null);
		}
		else if (objOwn !== null)
		{
			// the application's own operation: with the selected record when it wants one
			if ((objOwn.requiresselection !== false) && (objRecord === null)) { setStatus(text('select_first'), true); }
			else if (api.isFunction(objOwn.cb)) { objOwn.cb(api, objRecord, m_objThis, m_objOwner); }
		}
		else if (objRecord === null)
		{
			setStatus(text('select_first'), true);
		}
		else if (strOperation_a === 'RECORD-EDIT')
		{
			strRefused = api.isFunction(m_objEntity.canEdit) ? String(m_objEntity.canEdit(api, objRecord) || '') : '';
			if (strRefused.length > 0) { setStatus(strRefused, true); } else { openRecord('edit', objRecord); }
		}
		else if (strOperation_a === 'RECORD-VIEW')
		{
			openRecord('view', objRecord);
		}
		else if (strOperation_a === 'RECORD-PICK')
		{
			// the picker's answer, and the window goes
			if (api.isFunction(m_objPick.cb)) { m_objPick.cb(objRecord); }
			api.closeForm(m_strFormID);
		}
		else if (strOperation_a === 'RECORD-DELETE')
		{
			remove(objRecord);
		}
		else if (strOperation_a.indexOf('RECORD-CHILD-') === 0)
		{
			objChild = arrChildren[parseInt(strOperation_a.substring(13), 10)];
			if (objChild)
			{
				// a child named by its entity name (a bundle's trEntity / prEntity) is defined by the same loader this lister was
				api.openApplicationForm(m_objOwner, 'RecordListerForm', String(objChild.caption || objChild.entity.description) + ': ' + caption(objRecord), { entity: objChild.entity, entities: m_objParameters.entities, parentCode: formRecordCode(objRecord), parentRecord: objRecord, readonly: m_blnReadOnly, cbOnChanged: function() { if (!m_blnClosed) { load(''); } } });
			}
		}
	}

	function build()
	{
		var strHTML = '';
		var arrFields = [];
		var intI = 0;

		m_objStore = formRecordEntityStore(m_objEntity);
		m_strPrefix = (m_objEntity.store === undefined) ? ((m_objEntity.prefix !== undefined) ? String(m_objEntity.prefix) : 'a:') : '';
		arrFields = (api.isFunction(m_objEntity.layout) && (m_strPrefix.length > 0)) ? formRecordRelationFields(m_objEntity.layout(api)) : [];
		for (intI = 0; intI < arrFields.length; intI++) { if (arrFields[intI].relation) { m_objRelationFields[arrFields[intI].fullName] = arrFields[intI]; } }
		strHTML += '<div class="gs-formroot ge-rlcontent">';
		strHTML += '<div class="gs-formstatus ge-formstatus ge-rlstatus"></div>';
		// an entity's note is not drawn (19 Nov: rows get the space; instructions belong to the help pages)
		strHTML += '<div class="gs-formlist ge-rllist"></div>';
		strHTML += '</div>';
		api.element('#' + m_strFormID, '.ge-formbody').html(strHTML);
		load('');
	}

	// the list again (an operation of the application's changed something)
	this.refresh = function(strStatus_a)
	{
		load(strStatus_a || '');
	};

	this.setStatus = function(strText_a, blnError_a)
	{
		setStatus(strText_a, blnError_a);
	};

	// a child lister's parent (the record it was opened on), '' for a top one
	this.getParentCode = function()
	{
		return m_strParentCode;
	};

	// for tests
	this.getRecords = function()
	{
		return m_arrRecords;
	};

	this.getEntity = function()
	{
		return m_objEntity;
	};

	// an operation run as a click on its button would, on the record of that code when one is given
	this.runOperation = function(strOperation_a, strCode_a)
	{
		if (String(strCode_a || '').length > 0) { m_strSelected = String(strCode_a); }
		operation(strOperation_a);
	};

	this.getList = function()
	{
		return m_objList;
	};

	this.Form_getWindowSize = function()
	{
		var objSize = m_objEntity.listerWindowSize || { width: 0.6, height: 0.6 };
		return { width: Math.round(Math.min((window.innerWidth || 1024) * objSize.width, 900)), height: Math.round(Math.min((window.innerHeight || 768) * objSize.height, 600)) };
	};

	this.Form_allowMultipleInstances = function() { return true; };
	this.Form_canClose = function() { return true; };
	this.Form_isDirty = function() { return false; };
	this.Form_onBeforeClose = function() { m_blnClosed = true; };
	// the entity says a broadcast changes its words or its data (a language or settings change): the definition made
	// again (entity.define) and the window drawn again
	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
		if (!m_blnClosed && api.isFunction(m_objEntity.cbBroadcast) && m_objEntity.cbBroadcast(api, strQueue_a, strMessage_a, objMessageData_a))
		{
			m_objEntity = api.isFunction(m_objEntity.define) ? m_objEntity.define(api) : m_objEntity;
			if (api.isFunction(m_objEntity.cbInit)) { m_objEntity.cbInit(api, function() { if (!m_blnClosed) { build(); } }); }
			else { build(); }
		}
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
				recordFormName(function(strFormName_a)
				{
					m_strRecordFormName = strFormName_a;
					if (!m_blnClosed) { build(); }
				});
			});
		});
	};
	this.Form_onResize = function(intWidth_a, intHeight_a) { if (m_objList && api.isFunction(m_objList.resize)) { m_objList.resize(); } };
	this.FormTitle_onClick = function() { };
}
