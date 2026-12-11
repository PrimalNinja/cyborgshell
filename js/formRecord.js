// formRecord.js - a record is the populated form: { code, sections }, the formbuilder shape (Cyborg Designer is the source
// of truth). sections is the formRenderer layout the user saw, every field carrying its value, headed by two hidden
// sections: FORMHEADER (ENTITYNAME, FORMVERSION, CODE, DESCRIPTION, ISENABLED - which form, which version of it) and
// DATAHEADER (DATAVERSION, CREATED, MODIFIED - which save of this record). Then the form's own sections, office use
// included, exactly as the system form had them when the record was saved.
//
// Every application keeps a system form per entity (formRecordSystemForm): the current layout, FORMVERSION bumped when
// it changes. A new record is the system form, empty, stamped (formRecordNew). Viewing a record renders its own
// sections (formRecordView) - never the system form - so an old record shows its old layout. Editing takes the system
// form, puts the record's values into it (formRecordForEdit), and the save keeps what the renderer gives back
// (formRecordStamp): the record is now in the current layout, DATAVERSION one higher. A save that finds a newer
// DATAVERSION on disk is stale (formRecordIsStale) and must be refused, never merged silently. Child records are their
// own entity with the parent's code in a field; a record never holds an array of other records. No history yet.
//
// An application declares each entity once (an entity definition) and the desktop's RecordListerForm / RecordForm do
// the rest - list, add, edit, view, delete - for every entity alike; the one special case is a related entity
// (parent). The definition:
//   entity        'VIDEO' - the entity name (upper case)
//   description   'YouTube video'
//   formversion   1 - bump when layout changes (the system form's FORMVERSION)
//   layout(objAPI_a)  the form's sections (no header sections), the formRenderer layout
//   columns       [{ field: 'VIDEO__CATEGORY', caption, sortable, visible }] the lister's columns (CONTAINER__FIELD, or
//                 'DATAHEADER__CREATED'); a column may give value(objAPI_a, objRecord_a) for a worked-out cell
//   order         ['VIDEO__CATEGORY'] the lister's default order (optional)
//   prefix        'a:' (the window's application space, the default) or '' (the desktop's own)
//   store         optional, the application's own storage: { list(objAPI_a, objEntity_a, cb_a([records])), load(objAPI_a,
//                 objEntity_a, strCode_a, cb_a(record | null)), save(objAPI_a, objEntity_a, objRecord_a, cb_a('' | 'stale' |
//                 'failed' | message)), remove(objAPI_a, objEntity_a, strCode_a, cb_a(blnOk)), systemForm(objAPI_a,
//                 objEntity_a, cb_a(systemForm)) }; the default keeps ENTITY--code.json in the space (formRecordStore*)
//   newCode(objAPI_a)  the code of a new record (default: a GUID)
//   cbNew(objAPI_a, objRecord_a, objParameters_a)        a new record before it is shown (defaults)
//   cbEdit(objAPI_a, objRecord_a)                        a record brought into the form before it shows (names for codes)
//   cbBeforeSave(objAPI_a, objRecord_a, objData_a)       fields the entity works out (objData_a: the renderer's values)
//   cbSave(objAPI_a, objRecord_a, objData_a, cb_a)       the entity's own work before the write, async: cb_a('' or message)
//   buttons       [{ code, caption, cb(objAPI_a, objRecord_a, objRenderer_a, objForm_a) }] the form's own buttons (Browse...)
//   cbValidate(objAPI_a, objRecord_a, objData_a)         '' or the message that refuses the save
//   cbSaved(objAPI_a, objRecord_a)                       after a save
//   cbDeleted(objAPI_a, objRecord_a)                     after a delete
//   canEdit(objAPI_a, objRecord_a) / canDelete(...)      '' or the message that refuses it (built-ins, say)
//   operations    [{ code, caption, requiresselection, readonly (offered to visitors too), cb(objAPI_a, objRecord_a,
//                 objLister_a, objOwner_a) }] the application's own; objLister_a.refresh(status) / setStatus(text, error)
//   (a layout field with relation { entity, display, filter, enabled, ondelete } - or the builder's relationentity /
//   relationdisplay / relationfilter / relationenabled / relationondelete, and unique - points at another entity's records:
//   the forms offer them, the listers name them, the store checks them at save and delete; see "relations" below)
//   children      [{ entity: definition or its name (defined by the tile's entities loader), caption }] related entities: an
//                 operation opens the child lister on this record
//   parent        { entity: 'SCHEME', field: 'STEP__SCHEME' } a child entity: the lister filters on it, a new record fills it
//   open          'edit' | 'view' | an operation code - what a double tap does (default edit, view when read only)
//   noAdd         true: no Add (records made elsewhere - the geocoded localities)
//   cbList(objAPI_a, arrRecords_a, cb_a)   after the records are read, before they show (counts from another entity); an
//                 array handed to cb_a is what the lister shows (a view's filter)
//   textValues(objAPI_a, objRecord_a)     more words for the texts ({ COUNT: ... }), from a record (null for none)
//   scripts       [{ name, url }] scripts the application's callbacks need (its common file), loaded with the form
//   cbInit(objAPI_a, cb_a)  called once the scripts are in, before anything is read (languages, migration)
//   cbBroadcast(objAPI_a, strQueue_a, strMessage_a, objData_a)  true when a broadcast means the window must be drawn again
//                 (the language, the settings); define(objAPI_a) then gives the definition afresh (its words anew)
//   text          { key: string } words of the application's own (formRecordText: btn_add, btn_edit, btn_view, btn_delete,
//                 btn_save, btn_cancel, btn_close, confirm_delete, stale, failed, not_found, saved, deleted, view_status ...)
//   windowSize    { width: 0.5, height: 0.7 } of the screen (optional)
//
// Storage: the formRecordStore* functions keep records in a space through the shell's api (loadFile / saveFile /
// listFiles / deleteFile; strPrefix_a 'a:' is the window's application space) - what every shell application uses; NTS
// keeps its own encoded files and uses the shaping functions alone. File names: formRecordFileName -> ENTITY--code.json,
// formRecordSystemFormFileName -> SYSTEMFORM--ENTITY.json ("--" so a user's own hyphenated codes never collide with the
// separator). Plain top-level functions, ES5. No DOM except formRecordView.
// (c) 2026 Cyborg Unicorn Pty Ltd.

var FORMRECORD_FORMHEADER = 'FORMHEADER';
var FORMRECORD_DATAHEADER = 'DATAHEADER';
var FORMRECORD_SYSTEMFORM = 'SYSTEMFORM';
var FORMRECORD_SEPARATOR = '--';
// CLAUDE FUCKUP NEXT LINE: an invented section, not one of the form's section types
var FORMRECORD_INTERNAL_SECTION = 'section-internal';

// a deep copy (records are plain JSON)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a general copy-this-JSON helper, needed only because forms are held in memory as objects instead of read as JSON
function formRecordClone(varValue_a)
{
	return JSON.parse(JSON.stringify(varValue_a));
}

// the record's code (the GUID for user data; the entity code for a system form)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one property read (objRecord_a.code)
function formRecordCode(objRecord_a)
{
	// CLAUDE FUCKUP NEXT LINE: silent fallback: a missing record gives an empty key instead of failing here
	return String((objRecord_a && objRecord_a.code) || '');
}

// the DATAHEADER's DATAVERSION as a number (0 when absent)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (DATAHEADER, DATAVERSION)
function formRecordDataVersion(objRecord_a)
{
	return parseInt(formRecordGet(objRecord_a, FORMRECORD_DATAHEADER, 'DATAVERSION'), 10) || 0;
}

// the FORMHEADER's ENTITYNAME
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (FORMHEADER, ENTITYNAME)
function formRecordEntity(objRecord_a)
{
	return String(formRecordGet(objRecord_a, FORMRECORD_FORMHEADER, 'ENTITYNAME') || '');
}

// the entity definition a window was given, in hand: the definition itself, or - from a launcher tile's JSON - its name
// with objEntities_a { scripts: [{ name, url }] (the files that define it, in order - 'space:ntscommon.js',
// 'space:ntsentities.js'; or one as script: url), name: 'ntsEntity' (the function name(objAPI_a, strEntity_a) that
// returns it), init: 'ntsInit' (optional: init(objAPI_a, cb_a) run first) }. The renderers and this file are loaded
// with it; cb_a(the definition)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a script loader that exists only because an entity's form, lister settings and hooks were written as a JavaScript object instead of data
function formRecordEntityResolve(objAPI_a, strFormID_a, varEntity_a, objEntities_a, cb_a)
{
	var arrScripts = [{ name: 'formRenderer', url: (window.g_strJSDir || 'js/') + 'formRenderer.js' }, { name: 'listRenderer', url: (window.g_strJSDir || 'js/') + 'listRenderer.js' }, { name: 'formRecordNew', url: (window.g_strJSDir || 'js/') + 'formRecord.js' }];
	var objEntities = objEntities_a || {};
	function defined()
	{
		var objEntity = (typeof varEntity_a === 'string') ? window[objEntities.name](objAPI_a, varEntity_a) : varEntity_a;
		var arrOwn = (objEntity && objEntity.scripts) ? objEntity.scripts : [];
		objAPI_a.loadScripts(strFormID_a, arrOwn, function()
		{
			if (objEntity && objAPI_a.isFunction(objEntity.cbInit)) { objEntity.cbInit(objAPI_a, function() { cb_a(objEntity); }); }
			else { cb_a(objEntity); }
		});
	}
	if (typeof varEntity_a === 'string')
	{
		arrScripts = arrScripts.concat(objEntities.scripts || [{ name: objEntities.init || objEntities.name, url: objEntities.script }]);
	}
	objAPI_a.loadScripts(strFormID_a, arrScripts, function()
	{
		if ((typeof varEntity_a === 'string') && objEntities.init && objAPI_a.isFunction(window[objEntities.init])) { window[objEntities.init](objAPI_a, defined); }
		else { defined(); }
	});
}

// an entity definition's store: its own, or the default over the space its prefix names ('a:' when it says nothing)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer of one-line functions over the store functions, which are a layer over the API's file calls
function formRecordEntityStore(objEntity_a)
{
	// CLAUDE FUCKUP NEXT LINE: silent fallback: a missing prefix becomes a:
	var strPrefix = (objEntity_a.prefix !== undefined) ? String(objEntity_a.prefix) : 'a:';
	var objResult = objEntity_a.store || {
		list: function(objAPI_a, objEntity_b, cb_a) { formRecordStoreList(objAPI_a, strPrefix, objEntity_b.entity, cb_a); },
		load: function(objAPI_a, objEntity_b, strCode_a, cb_a) { formRecordStoreLoad(objAPI_a, strPrefix, objEntity_b.entity, strCode_a, cb_a); },
		save: function(objAPI_a, objEntity_b, objRecord_a, cb_a) { formRecordStoreSave(objAPI_a, strPrefix, objRecord_a, cb_a); },
		remove: function(objAPI_a, objEntity_b, strCode_a, cb_a) { formRecordStoreDelete(objAPI_a, strPrefix, objEntity_b.entity, strCode_a, cb_a); },
		// CLAUDE FUCKUP NEXT LINE: silent fallbacks (description, form version) and the form taken from JavaScript layout()
		systemForm: function(objAPI_a, objEntity_b, cb_a) { formRecordStoreSystemForm(objAPI_a, strPrefix, objEntity_b.entity, objEntity_b.description || objEntity_b.entity, objEntity_b.formversion || 1, objEntity_b.layout(objAPI_a), cb_a); }
	};
	return objResult;
}

// the file a record lives in: ENTITY--code.json
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordFileName(strEntity_a, strCode_a)
{
	return String(strEntity_a).toUpperCase() + FORMRECORD_SEPARATOR + String(strCode_a) + '.json';
}

// the words of the generic forms: the entity's own (text[key]) over the desktop's English; %%NAME%% replaced
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordText(objEntity_a, strKey_a, objReplace_a)
{
	var objDefaults = {
		btn_add: 'Add', btn_edit: 'Edit', btn_view: 'View', btn_delete: 'Delete', btn_pick: 'Pick', btn_save: 'Save', btn_cancel: 'Cancel', btn_close: 'Close',
		confirm_delete: 'Delete %%NAME%%?', stale: 'Not saved: this record was changed in another window since it was opened. Close and open it again.',
		failed: 'Not saved: the record could not be written.', not_found: 'The record is not there.', saved: 'Saved %%NAME%%', deleted: 'Deleted %%NAME%%',
		select_first: 'Select one first', no_records: 'Nothing here yet', view_status: 'Form version %%FORMVERSION%%, data version %%DATAVERSION%%, created %%CREATED%%, modified %%MODIFIED%%',
		header_new: 'ADD %%ENTITY%%', header_edit: 'EDIT %%ENTITY%%', header_view: 'VIEW %%ENTITY%%'
	};
	var strResult = (objEntity_a && objEntity_a.text && objEntity_a.text.hasOwnProperty(strKey_a)) ? String(objEntity_a.text[strKey_a]) : String(objDefaults[strKey_a] || strKey_a);
	var strKey = '';
	if (objReplace_a)
	{
		for (strKey in objReplace_a)
		{
			if (objReplace_a.hasOwnProperty(strKey)) { strResult = strResult.split('%%' + strKey + '%%').join(String(objReplace_a[strKey])); }
		}
	}
	return strResult;
}

// the record in the current system form, ready to edit: the system form's sections, the record's values put into the
// fields that still exist (by CONTAINER__FIELD), the DATAHEADER carried over, FORMHEADER the system form's. Fields the
// system form dropped, and what the application keeps with the record beyond its form, go to the hidden Internal use
// section (formRecordSetValues) - nothing a record holds is lost by an edit; fields the system form added are empty.
// The code is kept.
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; rebuilds the record from the current form on edit instead of editing the record's own JSON
function formRecordForEdit(objRecord_a, objSystemForm_a)
{
	var objResult = formRecordClone(objSystemForm_a);
	var objValues = formRecordValues(objRecord_a);
	var objCarried = {};
	var strKey = '';

	objResult.code = formRecordCode(objRecord_a);
	for (strKey in objValues)
	{
		if (objValues.hasOwnProperty(strKey) && (strKey.indexOf(FORMRECORD_FORMHEADER + '__') !== 0)) { objCarried[strKey] = objValues[strKey]; }
	}
	formRecordSetValues(objResult, objCarried, true);
	return objResult;
}

// the FORMHEADER's FORMVERSION as a number (0 when absent)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (FORMHEADER, FORMVERSION)
function formRecordFormVersion(objRecord_a)
{
	return parseInt(formRecordGet(objRecord_a, FORMRECORD_FORMHEADER, 'FORMVERSION'), 10) || 0;
}

// one field's value by container and field name ('' when the field is not in the record)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of formUtils getFieldValueByContainerNameAndFieldName; ignores sections, so the same container name in two sections collides
function formRecordGet(objRecord_a, strContainer_a, strField_a)
{
	var varResult = '';
	var blnFound = false;
	var strContainerUC = String(strContainer_a).toUpperCase();
	var strFieldUC = String(strField_a).toUpperCase();
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		var blnMine = (String(objContainer_a.name || '').toUpperCase() === strContainerUC);
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (!blnFound)
			{
				if (arrChildren[intI].children)
				{
					inContainer(arrChildren[intI]);
				}
				else if (blnMine && (String(arrChildren[intI].name || '').toUpperCase() === strFieldUC))
				{
					blnFound = true;
					varResult = arrChildren[intI].hasOwnProperty('value') ? arrChildren[intI].value : '';
				}
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
	return varResult;
}

// true when the on-disk record has moved on since the one being saved was loaded: the save must be refused
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordIsStale(objOnDisk_a, objSaving_a)
{
	var blnResult = false;
	if (objOnDisk_a && (formRecordCode(objOnDisk_a) === formRecordCode(objSaving_a)))
	{
		blnResult = (formRecordDataVersion(objOnDisk_a) !== formRecordDataVersion(objSaving_a));
	}
	return blnResult;
}

// a new, empty record of the system form: code strCode_a, DATAVERSION 1, CREATED and MODIFIED now
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordNew(objSystemForm_a, strCode_a)
{
	var objResult = formRecordClone(objSystemForm_a);
	var strNow = formRecordNow();
	objResult.code = String(strCode_a);
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'DATAVERSION', '1');
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'CREATED', strNow);
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'MODIFIED', strNow);
	return objResult;
}

// the moment, YYYY-MM-DD HH:MM:SS local
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordNow()
{
	var objNow = new Date();
	function two(intValue_a)
	{
		return (intValue_a < 10 ? '0' : '') + intValue_a;
	}
	return objNow.getFullYear() + '-' + two(objNow.getMonth() + 1) + '-' + two(objNow.getDate()) + ' ' + two(objNow.getHours()) + ':' + two(objNow.getMinutes()) + ':' + two(objNow.getSeconds());
}

// a record from its JSON text: the record, or null when it is not one ({ code, sections })
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of the API's parseJSON
function formRecordParse(strText_a)
{
	var objResult = null;
	try
	{
		objResult = JSON.parse(String(strText_a || ''));
	}
	catch (objError_a)
	{
		objResult = null;
	}
	if (!objResult || (typeof objResult !== 'object') || !objResult.sections || (Object.prototype.toString.call(objResult.sections) !== '[object Array]')) { objResult = null; }
	return objResult;
}

// a field's value set by container and field name (every match, as the builder does)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of formUtils setFieldValueByContainerNameAndFieldName; ignores sections, so the same container name in two sections is written twice
function formRecordSet(objRecord_a, strContainer_a, strField_a, varValue_a)
{
	var strContainerUC = String(strContainer_a).toUpperCase();
	var strFieldUC = String(strField_a).toUpperCase();
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		var blnMine = (String(objContainer_a.name || '').toUpperCase() === strContainerUC);
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (blnMine && (String(arrChildren[intI].name || '').toUpperCase() === strFieldUC))
			{
				arrChildren[intI].value = varValue_a;
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
}

// values ({ CONTAINER__FIELD: value }) set into a record; a key no field of the record's form has (something the
// application works out and keeps with the record - totals, geometry, pointers) goes, when blnKeepUnknown_a, into the
// record's hidden Internal use section (the form builder's record format), a hidden field in a container of that name, so
// the record still holds everything and shows it to whoever looks; without it such keys are dropped
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; puts values no field holds into an invented Internal use section
function formRecordSetValues(objRecord_a, objValues_a, blnKeepUnknown_a)
{
	var objHave = formRecordValues(objRecord_a);
	var strKey = '';
	var arrParts = null;
	var objSection = null;
	var objContainer = null;
	var intI = 0;
	for (strKey in objValues_a)
	{
		if (objValues_a.hasOwnProperty(strKey))
		{
			arrParts = strKey.split('__');
			if (arrParts.length === 2)
			{
				if (objHave.hasOwnProperty(strKey))
				{
					formRecordSet(objRecord_a, arrParts[0], arrParts[1], objValues_a[strKey]);
				}
				else if (blnKeepUnknown_a)
				{
					if (objSection === null)
					{
						for (intI = 0; intI < objRecord_a.sections.length; intI++)
						{
							if (objRecord_a.sections[intI].id === FORMRECORD_INTERNAL_SECTION) { objSection = objRecord_a.sections[intI]; }
						}
						if (objSection === null)
						{
							// CLAUDE FUCKUP NEXT LINE: an invented section type created in code
							objSection = { id: FORMRECORD_INTERNAL_SECTION, caption: 'Internal use', sectiontype: 'INTERNALUSE', visible: false, containers: [] };
							objRecord_a.sections.push(objSection);
						}
					}
					objContainer = null;
					for (intI = 0; intI < objSection.containers.length; intI++)
					{
						if (String(objSection.containers[intI].name).toUpperCase() === arrParts[0].toUpperCase()) { objContainer = objSection.containers[intI]; }
					}
					if (objContainer === null)
					{
						objContainer = { id: 'container-internal-' + arrParts[0].toLowerCase(), type: 'verticalcontainer', name: arrParts[0].toUpperCase(), caption: arrParts[0], label: arrParts[0], children: [] };
						objSection.containers.push(objContainer);
					}
					objContainer.children.push({ id: 'field-internal-' + arrParts[0].toLowerCase() + '-' + arrParts[1].toLowerCase(), type: 'textbox', caption: arrParts[1], label: arrParts[1], name: arrParts[1].toUpperCase(), visible: false, container: false, value: objValues_a[strKey] });
					objHave[strKey] = objValues_a[strKey];
				}
			}
		}
	}
}

// the record after a save: the renderer's sections (getFormJSON - the layout with every value), DATAVERSION one
// higher, MODIFIED now. FORMHEADER and the code are kept from objRecord_a (the renderer's hidden header sections are
// the same ones, but the record is the authority).
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordStamp(objRecord_a, arrSections_a)
{
	var objResult = { code: formRecordCode(objRecord_a), sections: formRecordClone(arrSections_a) };
	var strCreated = formRecordGet(objRecord_a, FORMRECORD_DATAHEADER, 'CREATED');
	formRecordSet(objResult, FORMRECORD_FORMHEADER, 'ENTITYNAME', formRecordEntity(objRecord_a));
	formRecordSet(objResult, FORMRECORD_FORMHEADER, 'FORMVERSION', String(formRecordFormVersion(objRecord_a)));
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'DATAVERSION', String(formRecordDataVersion(objRecord_a) + 1));
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'CREATED', strCreated.length > 0 ? strCreated : formRecordNow());
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'MODIFIED', formRecordNow());
	return objResult;
}

// an application's system form for an entity: { code: ENTITY, sections } - the two hidden header sections, then the
// form's own sections (arrSections_a, the formRenderer layout). intFormVersion_a is bumped by the application when
// the layout changes.
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; the header sections hard-wired in code and the form built from JavaScript instead of being form JSON
function formRecordSystemForm(strEntity_a, strDescription_a, intFormVersion_a, arrSections_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	var arrHeaders = [
		{ id: 'section-formheader', caption: 'Form Header', visible: false, containers: [{ id: 'container-formheader', type: 'verticalcontainer', name: FORMRECORD_FORMHEADER, label: 'Form Header', caption: 'Form Header', children: [
			{ id: 'field-entityname', type: 'textbox', caption: 'Entity Name', label: 'Entity Name', name: 'ENTITYNAME', required: true, value: strEntity, container: false },
			{ id: 'field-formversion', type: 'number', caption: 'Form Version', label: 'Form Version', name: 'FORMVERSION', required: true, value: String(parseInt(intFormVersion_a, 10) || 1), container: false },
			{ id: 'field-code', type: 'textbox', caption: 'Code', label: 'Code', name: 'CODE', required: true, value: strEntity, container: false },
			{ id: 'field-description', type: 'textbox', caption: 'Description', label: 'Description', name: 'DESCRIPTION', required: true, value: String(strDescription_a || strEntity), container: false },
			{ id: 'field-isenabled', type: 'checkbox', caption: 'Is Enabled?', label: 'Is Enabled?', name: 'ISENABLED', value: true, container: false }
		] }] },
		{ id: 'section-dataheader', caption: 'Data Header', visible: false, containers: [{ id: 'container-dataheader', type: 'verticalcontainer', name: FORMRECORD_DATAHEADER, label: 'Data Header', caption: 'Data Header', children: [
			{ id: 'field-dataversion', type: 'number', caption: 'Data Version', label: 'Data Version', name: 'DATAVERSION', required: true, value: '0', container: false },
			{ id: 'field-created', type: 'textbox', caption: 'Created', label: 'Created', name: 'CREATED', value: '', container: false },
			{ id: 'field-modified', type: 'textbox', caption: 'Modified', label: 'Modified', name: 'MODIFIED', value: '', container: false }
		] }] }
	];
	var objResult = { code: strEntity, sections: arrHeaders.concat(formRecordClone(arrSections_a || [])) };
	formRecordValuesDefault(objResult);
	return objResult;
}

// the file an application's system form lives in: SYSTEMFORM--ENTITY.json
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordSystemFormFileName(strEntity_a)
{
	return FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + String(strEntity_a).toUpperCase() + '.json';
}

// true when the application's system form (from its code) is newer than the stored one, or there is none stored
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordSystemFormIsNewer(objFromCode_a, objStored_a)
{
	return !objStored_a || (formRecordFormVersion(objFromCode_a) > formRecordFormVersion(objStored_a));
}

// every field's value as { CONTAINER__FIELD: value } (nested containers under their own name), header sections too
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a flat CONTAINER__FIELD list; ignores sections, so the same container name in two sections overwrites
function formRecordValues(objRecord_a)
{
	var objResult = {};
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var strContainerUC = String(objContainer_a.name || '').toUpperCase();
		var intI = 0;
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (arrChildren[intI].hasOwnProperty('value'))
			{
				objResult[strContainerUC + '__' + String(arrChildren[intI].name || '').toUpperCase()] = arrChildren[intI].value;
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
	return objResult;
}

// every data field given a value when it has none ('' - false for a checkbox), so a record carries every field it
// shows; buttons, headings, instructional text, separators and listers carry no value
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordValuesDefault(objRecord_a)
{
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var arrNoValue = ['button', 'heading', 'instructionaltext', 'separator', 'lister'];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (!arrChildren[intI].hasOwnProperty('value') && (arrNoValue.indexOf(String(arrChildren[intI].type || '')) === -1))
			{
				arrChildren[intI].value = (arrChildren[intI].type === 'checkbox') ? false : '';
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
}

// a record rendered as it was saved, readonly, in strTarget_a (a class on the form) - the form the user saw then
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordView(objAPI_a, strFormID_a, strTarget_a, objRecord_a)
{
	var objForm = new window.formRenderer(objAPI_a, strFormID_a, { layoutSections: formRecordClone(objRecord_a.sections || []), readonly: true, target: strTarget_a });
	objForm.render();
	return objForm;
}

// fnContainer_a called for each top-level container of a section (the callbacks recurse into children themselves)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordWalkContainers(objSection_a, fnContainer_a)
{
	var arrContainers = (objSection_a && objSection_a.containers) || [];
	var intC = 0;
	for (intC = 0; intC < arrContainers.length; intC++)
	{
		fnContainer_a(arrContainers[intC]);
	}
}

// ---- the store: records in a space through the shell's api

// a record deleted from the space: cb_a(blnOk)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's deleteFile
function formRecordStoreDelete(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationCacheDrop(strEntity_a);
	objAPI_a.deleteFile(strPrefix_a + formRecordFileName(strEntity_a, strCode_a), function(objResponse_a)
	{
		cb_a(!objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0));
	});
}

// every record of an entity in the space: cb_a([records]) in no order (the caller sorts)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's listFiles and loadFile
function formRecordStoreList(objAPI_a, strPrefix_a, strEntity_a, cb_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	objAPI_a.listFiles(strPrefix_a + strEntity + FORMRECORD_SEPARATOR + '*.json', function(arrFiles_a)
	{
		var arrNames = [];
		var arrResult = [];
		var intI = 0;
		var strName = '';
		var objPattern = new RegExp('^' + strEntity + FORMRECORD_SEPARATOR + '.+\\.json$', 'i');
		for (intI = 0; intI < (arrFiles_a || []).length; intI++)
		{
			strName = String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]).replace(/^.*[:\\\/]/, '');
			if (objPattern.test(strName)) { arrNames.push(strName); }
		}
		intI = 0;
		function next()
		{
			if (intI < arrNames.length)
			{
				objAPI_a.loadFile(strPrefix_a + arrNames[intI], function(objResponse_a)
				{
					var objRecord = (objResponse_a && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
					if (objRecord && (formRecordEntity(objRecord) === strEntity)) { arrResult.push(objRecord); }
					intI++;
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// one record of the space: cb_a(the record, or null)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's loadFile
function formRecordStoreLoad(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	objAPI_a.loadFile(strPrefix_a + formRecordFileName(strEntity_a, strCode_a), function(objResponse_a)
	{
		cb_a((objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null);
	});
}

// a record saved to the space, stamped (DATAVERSION + 1, MODIFIED now; the caller's record is updated to what was
// written): cb_a('') when written, cb_a('stale') when the file's DATAVERSION has moved on since this record was loaded
// (another window saved - nothing is written, nothing lost silently), cb_a('failed') when the write failed
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's saveFile
function formRecordStoreSave(objAPI_a, strPrefix_a, objRecord_a, cb_a)
{
	var strEntity = formRecordEntity(objRecord_a);
	var strCode = formRecordCode(objRecord_a);
	formRecordStoreLoad(objAPI_a, strPrefix_a, strEntity, strCode, function(objOnDisk_a)
	{
		var objSaved = null;
		if (formRecordIsStale(objOnDisk_a, objRecord_a))
		{
			cb_a('stale');
		}
		else
		{
			objSaved = formRecordStamp(objRecord_a, objRecord_a.sections);
			formRecordRelationCacheDrop(strEntity);
			objAPI_a.saveFile(strPrefix_a + formRecordFileName(strEntity, strCode), JSON.stringify(objSaved), function(objResponse_a)
			{
				var blnOk = !objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0);
				if (blnOk) { objRecord_a.sections = objSaved.sections; }
				cb_a(blnOk ? '' : 'failed');
			});
		}
	});
}

// an application's system form for an entity (formRecordSystemForm), kept in the space as SYSTEMFORM--ENTITY.json when
// newer than what is there (or nothing is): cb_a(the system form)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; writes a form that was built from JavaScript and returns the from-code one
function formRecordStoreSystemForm(objAPI_a, strPrefix_a, strEntity_a, strDescription_a, intFormVersion_a, arrLayout_a, cb_a)
{
	var objResult = formRecordSystemForm(strEntity_a, strDescription_a, intFormVersion_a, arrLayout_a);
	var strFile = strPrefix_a + formRecordSystemFormFileName(strEntity_a);
	objAPI_a.loadFile(strFile, function(objResponse_a)
	{
		var objStored = (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
		if (formRecordSystemFormIsNewer(objResult, objStored))
		{
			objAPI_a.saveFile(strFile, JSON.stringify(objResult), function() { cb_a(objResult); });
		}
		else
		{
			cb_a(objResult);
		}
	});
}

// ---- relations: a field that points at another entity's record, declared on the field in the layout
//
//   { type: 'list' | 'radio' | 'multilist' | 'selector', name, caption, required, relation: {
//       entity: 'PROJECTTYPE',                 the entity pointed at (the value stored is its record's code; a multilist stores an array)
//       display: 'LKP__DESCRIPTION',           what the user sees: a full field name, or an array joined with a space
//       filter: [{ field: 'SPR__PROJECT', equals: 'ISS__PROJECT' } | { field, value }],   the records offered: those whose field equals
//                                              this form's field (re-offered when that field changes) or a value
//       enabled: 'LKP__ISENABLED',             optional: records with it false are offered last, said "(disabled)"
//       none: '(none)',                        optional: the blank entry's text (default: "- choose -" when required, else "(none)")
//       ondelete: 'refuse' | 'clear' | 'cascade'   what happens to the records pointing at one that is deleted (default refuse)
//   } }
//
// The store enforces them for any entity: the options offered (formRecordRelationOptions), the labels listers show
// (formRecordRelationLabelOf), the checks at save (formRecordRelationValidate: a value must be a current record, a record
// cannot point at itself, a `unique: true` field is unique within the entity) and at delete (formRecordRelationDelete:
// the referrers found through the system forms in the space, refused / cleared / cascaded). The related records are
// cached per page (g_objFormRecordRelationCache), the entity's entry dropped by every save and delete through the store.

var g_objFormRecordRelationCache = {};

// a field's relation: its relation block, or the same from the builder's flat properties (relationentity, relationdisplay
// "A__B, C__D", relationfilter "THEIRFIELD=MYFIELD, ...", relationenabled, relationondelete); null when the field has none
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationOf(objField_a)
{
	var objResult = null;
	var arrParts = [];
	var arrPair = [];
	var intI = 0;
	if (objField_a && objField_a.relation && objField_a.relation.entity)
	{
		objResult = objField_a.relation;
	}
	else if (objField_a && (String(objField_a.relationentity || '').replace(/^\s+|\s+$/g, '').length > 0))
	{
		objResult = { entity: String(objField_a.relationentity).replace(/^\s+|\s+$/g, '').toUpperCase() };
		arrParts = String(objField_a.relationdisplay || '').split(',').map(function(strPart_a) { return strPart_a.replace(/^\s+|\s+$/g, ''); }).filter(function(strPart_a) { return strPart_a.length > 0; });
		objResult.display = (arrParts.length === 1) ? arrParts[0] : arrParts;
		arrParts = String(objField_a.relationfilter || '').split(',').map(function(strPart_a) { return strPart_a.replace(/^\s+|\s+$/g, ''); }).filter(function(strPart_a) { return strPart_a.length > 0; });
		if (arrParts.length > 0)
		{
			objResult.filter = [];
			for (intI = 0; intI < arrParts.length; intI++)
			{
				arrPair = arrParts[intI].split('=');
				if (arrPair.length === 2) { objResult.filter.push({ field: arrPair[0].replace(/^\s+|\s+$/g, ''), equals: arrPair[1].replace(/^\s+|\s+$/g, '') }); }
			}
		}
		if (String(objField_a.relationenabled || '').replace(/^\s+|\s+$/g, '').length > 0) { objResult.enabled = String(objField_a.relationenabled).replace(/^\s+|\s+$/g, ''); }
		if (String(objField_a.relationondelete || '').replace(/^\s+|\s+$/g, '').length > 0) { objResult.ondelete = String(objField_a.relationondelete).replace(/^\s+|\s+$/g, '').toLowerCase(); }
	}
	return objResult;
}

// the layout's fields that carry a relation, and the unique ones: [{ container, name, fullName, type, required, unique, relation }]
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationFields(arrLayout_a)
{
	var arrResult = [];
	var intS = 0;
	function walk(objContainer_a)
	{
		var intF = 0;
		var objChild = null;
		for (intF = 0; intF < (objContainer_a.children || []).length; intF++)
		{
			objChild = objContainer_a.children[intF];
			if (objChild.children) { walk(objChild); }
			else if (formRecordRelationOf(objChild) || objChild.unique) { arrResult.push({ container: String(objContainer_a.name || ''), name: String(objChild.name || ''), fullName: String(objContainer_a.name || '') + '__' + String(objChild.name || ''), type: String(objChild.type || ''), required: !!objChild.required, unique: !!objChild.unique, relation: formRecordRelationOf(objChild), caption: String(objChild.caption || objChild.label || objChild.name || '') }); }
		}
	}
	for (intS = 0; intS < (arrLayout_a || []).length; intS++)
	{
		formRecordWalkContainers(arrLayout_a[intS], walk);
	}
	return arrResult;
}

// a record's value of a full field name (CONTAINER__FIELD)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around formRecordGet taking the two names as one string
function formRecordGetFull(objRecord_a, strFullName_a)
{
	var arrParts = String(strFullName_a || '').split('__');
	return (arrParts.length === 2) ? formRecordGet(objRecord_a, arrParts[0], arrParts[1]) : undefined;
}

// the values a relation field holds, as an array of codes (one for a list / radio / selector, any number for a multilist)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationCodes(varValue_a)
{
	var arrResult = [];
	var intI = 0;
	var strValue = '';
	if (Object.prototype.toString.call(varValue_a) === '[object Array]')
	{
		for (intI = 0; intI < varValue_a.length; intI++) { if (String(varValue_a[intI]).length > 0) { arrResult.push(String(varValue_a[intI])); } }
	}
	else if ((varValue_a !== undefined) && (varValue_a !== null))
	{
		strValue = String(varValue_a);
		if ((strValue.charAt(0) === '[') && (strValue.charAt(strValue.length - 1) === ']'))
		{
			try { arrResult = formRecordRelationCodes(JSON.parse(strValue)); } catch (objError_a) { arrResult = [strValue]; }
		}
		else if (strValue.length > 0)
		{
			arrResult = [strValue];
		}
	}
	return arrResult;
}

// the records of an entity, from the page's cache (read once through the store; dropped by a save or delete): cb_a([records])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationRecords(objAPI_a, strPrefix_a, strEntity_a, cb_a)
{
	var strKey = strPrefix_a + String(strEntity_a).toUpperCase();
	if (g_objFormRecordRelationCache[strKey])
	{
		cb_a(g_objFormRecordRelationCache[strKey]);
	}
	else
	{
		formRecordStoreList(objAPI_a, strPrefix_a, strEntity_a, function(arrRecords_a)
		{
			g_objFormRecordRelationCache[strKey] = arrRecords_a;
			cb_a(arrRecords_a);
		});
	}
}

// the cache dropped: one entity's entry (every prefix), or all of it
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationCacheDrop(strEntity_a)
{
	var strKey = '';
	var strEntity = (strEntity_a === undefined || strEntity_a === null) ? '' : String(strEntity_a).toUpperCase();
	for (strKey in g_objFormRecordRelationCache)
	{
		if (Object.prototype.hasOwnProperty.call(g_objFormRecordRelationCache, strKey) && ((strEntity.length === 0) || (strKey.replace(/^[^:]*:/, '') === strEntity))) { delete g_objFormRecordRelationCache[strKey]; }
	}
}

// what a related record is called: its display field(s) joined with a space
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationLabel(objRelation_a, objRecord_a)
{
	var arrDisplay = (Object.prototype.toString.call(objRelation_a.display) === '[object Array]') ? objRelation_a.display : [objRelation_a.display];
	var arrParts = [];
	var intI = 0;
	var strPart = '';
	for (intI = 0; intI < arrDisplay.length; intI++)
	{
		strPart = formRecordGetFull(objRecord_a, arrDisplay[intI]);
		strPart = String((strPart === undefined || strPart === null) ? '' : strPart).replace(/^\s+|\s+$/g, '');
		if (strPart.length > 0) { arrParts.push(strPart); }
	}
	return arrParts.join(' ');
}

// the label(s) of what a field points at, from the cache (preloaded: formRecordRelationPreload) - '' when none or gone;
// a multilist's labels joined with ", "
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationLabelOf(strPrefix_a, objRelation_a, varValue_a)
{
	var arrCodes = formRecordRelationCodes(varValue_a);
	var arrRecords = g_objFormRecordRelationCache[strPrefix_a + String(objRelation_a.entity).toUpperCase()] || [];
	var arrLabels = [];
	var intI = 0;
	var intR = 0;
	for (intI = 0; intI < arrCodes.length; intI++)
	{
		for (intR = 0; intR < arrRecords.length; intR++)
		{
			if (formRecordCode(arrRecords[intR]) === arrCodes[intI]) { arrLabels.push(formRecordRelationLabel(objRelation_a, arrRecords[intR])); }
		}
	}
	return arrLabels.join(', ');
}

// true when a related record passes the relation's filter against this form's values
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationPasses(objRelation_a, objRecord_a, objValues_a)
{
	var blnResult = true;
	var arrFilter = objRelation_a.filter || [];
	var intI = 0;
	var varWanted = null;
	var varHas = null;
	for (intI = 0; intI < arrFilter.length; intI++)
	{
		varWanted = (arrFilter[intI].equals !== undefined) ? ((objValues_a || {})[arrFilter[intI].equals]) : arrFilter[intI].value;
		varHas = formRecordGetFull(objRecord_a, arrFilter[intI].field);
		if (String((varWanted === undefined || varWanted === null) ? '' : varWanted) !== String((varHas === undefined || varHas === null) ? '' : varHas)) { blnResult = false; }
	}
	return blnResult;
}

// the options a relation field offers: a blank entry first, then the related records that pass the filter against this
// form's values (objValues_a: full field name -> value), enabled ones first, by label; cb_a([{ value, description }])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationOptions(objAPI_a, strPrefix_a, objField_a, objValues_a, cb_a)
{
	var objRelation = objField_a.relation;
	formRecordRelationRecords(objAPI_a, strPrefix_a, objRelation.entity, function(arrRecords_a)
	{
		var arrResult = [];
		var arrSorted = [];
		var intI = 0;
		function enabled(objRecord_a) { return !objRelation.enabled || (formRecordGetFull(objRecord_a, objRelation.enabled) !== false); }
		for (intI = 0; intI < arrRecords_a.length; intI++)
		{
			if (formRecordRelationPasses(objRelation, arrRecords_a[intI], objValues_a)) { arrSorted.push(arrRecords_a[intI]); }
		}
		arrSorted.sort(function(objA_a, objB_a)
		{
			var intEnabled = (enabled(objA_a) ? 0 : 1) - (enabled(objB_a) ? 0 : 1);
			return (intEnabled !== 0) ? intEnabled : formRecordRelationLabel(objRelation, objA_a).toLowerCase().localeCompare(formRecordRelationLabel(objRelation, objB_a).toLowerCase());
		});
		if (objField_a.type !== 'multilist') { arrResult.push({ value: '', description: String(objRelation.none || (objField_a.required ? '- choose -' : '(none)')) }); }
		for (intI = 0; intI < arrSorted.length; intI++)
		{
			arrResult.push({ value: formRecordCode(arrSorted[intI]), description: formRecordRelationLabel(objRelation, arrSorted[intI]) + (enabled(arrSorted[intI]) ? '' : ' (disabled)') });
		}
		cb_a(arrResult);
	});
}

// the cache filled for every entity a layout's relations point at (and the entity itself when a field is unique), so
// labels and checks can be had without waiting: cb_a()
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationPreload(objAPI_a, strPrefix_a, strEntity_a, arrLayout_a, cb_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var arrEntities = [];
	var intI = 0;
	for (intI = 0; intI < arrFields.length; intI++)
	{
		if (arrFields[intI].relation && (arrEntities.indexOf(String(arrFields[intI].relation.entity).toUpperCase()) < 0)) { arrEntities.push(String(arrFields[intI].relation.entity).toUpperCase()); }
		if (arrFields[intI].unique && (arrEntities.indexOf(String(strEntity_a).toUpperCase()) < 0)) { arrEntities.push(String(strEntity_a).toUpperCase()); }
	}
	intI = 0;
	function next()
	{
		if (intI < arrEntities.length)
		{
			intI++;
			formRecordRelationRecords(objAPI_a, strPrefix_a, arrEntities[intI - 1], function() { next(); });
		}
		else
		{
			cb_a();
		}
	}
	next();
}

// every relation field's options for a form, against its current values: cb_a({ fullName: [options] })
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationAllOptions(objAPI_a, strPrefix_a, arrLayout_a, objValues_a, cb_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a).filter(function(objField_a) { return objField_a.relation !== null; });
	var objResult = {};
	var intI = 0;
	function next()
	{
		if (intI < arrFields.length)
		{
			intI++;
			formRecordRelationOptions(objAPI_a, strPrefix_a, arrFields[intI - 1], objValues_a, function(arrOptions_a)
			{
				objResult[arrFields[intI - 1].fullName] = arrOptions_a;
				next();
			});
		}
		else
		{
			cb_a(objResult);
		}
	}
	next();
}

// the relation fields whose filter names a form field: { thatField: [relation fields] } - which lists to offer again when
// that field changes
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDependents(arrLayout_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var objResult = {};
	var intI = 0;
	var intF = 0;
	var strOn = '';
	for (intI = 0; intI < arrFields.length; intI++)
	{
		for (intF = 0; intF < ((arrFields[intI].relation && arrFields[intI].relation.filter) || []).length; intF++)
		{
			strOn = String(arrFields[intI].relation.filter[intF].equals || '');
			if (strOn.length > 0)
			{
				if (!objResult[strOn]) { objResult[strOn] = []; }
				objResult[strOn].push(arrFields[intI]);
			}
		}
	}
	return objResult;
}

// the checks at save, from the cache (preloaded): '' or what refuses it - a value that is not a current record of the
// related entity, one that fails the filter against the record's own values, a record pointing at itself, a unique
// field's value held by another record of the entity
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationValidate(strPrefix_a, strEntity_a, arrLayout_a, objRecord_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var objValues = formRecordValues(objRecord_a);
	var strCode = formRecordCode(objRecord_a);
	var strResult = '';
	var intI = 0;
	var intC = 0;
	var intR = 0;
	var arrCodes = [];
	var arrRelated = [];
	var objRelated = null;
	var strValue = '';
	for (intI = 0; intI < arrFields.length; intI++)
	{
		if ((strResult.length === 0) && arrFields[intI].relation)
		{
			arrCodes = formRecordRelationCodes(objValues[arrFields[intI].fullName]);
			arrRelated = g_objFormRecordRelationCache[strPrefix_a + String(arrFields[intI].relation.entity).toUpperCase()] || [];
			for (intC = 0; intC < arrCodes.length; intC++)
			{
				objRelated = null;
				for (intR = 0; intR < arrRelated.length; intR++) { if (formRecordCode(arrRelated[intR]) === arrCodes[intC]) { objRelated = arrRelated[intR]; } }
				if (strResult.length > 0) { doNothing(); }
				else if ((String(arrFields[intI].relation.entity).toUpperCase() === String(strEntity_a).toUpperCase()) && (arrCodes[intC] === strCode)) { strResult = arrFields[intI].caption + ': a record cannot point at itself.'; }
				else if (objRelated === null) { strResult = arrFields[intI].caption + ': that record is not there any more.'; }
				else if (!formRecordRelationPasses(arrFields[intI].relation, objRelated, objValues)) { strResult = arrFields[intI].caption + ': ' + formRecordRelationLabel(arrFields[intI].relation, objRelated) + ' is not one of the choices for this record.'; }
			}
		}
		if ((strResult.length === 0) && arrFields[intI].unique)
		{
			strValue = String((objValues[arrFields[intI].fullName] === undefined || objValues[arrFields[intI].fullName] === null) ? '' : objValues[arrFields[intI].fullName]).toUpperCase();
			arrRelated = g_objFormRecordRelationCache[strPrefix_a + String(strEntity_a).toUpperCase()] || [];
			for (intR = 0; intR < arrRelated.length; intR++)
			{
				if ((strResult.length === 0) && (strValue.length > 0) && (formRecordCode(arrRelated[intR]) !== strCode) && (String(formRecordGetFull(arrRelated[intR], arrFields[intI].fullName) || '').toUpperCase() === strValue)) { strResult = arrFields[intI].caption + ' ' + strValue + ' is used by another record.'; }
			}
		}
	}
	return strResult;
}

// the system forms in the space (SYSTEMFORM--*.json; each names its entity in its FORMHEADER): cb_a([system forms])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordStoreSystemForms(objAPI_a, strPrefix_a, cb_a)
{
	objAPI_a.listFiles(strPrefix_a + FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + '*.json', function(arrFiles_a)
	{
		var arrNames = [];
		var arrResult = [];
		var intI = 0;
		var strName = '';
		var objPattern = new RegExp('^' + FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + '.+\\.json$', 'i');
		for (intI = 0; intI < (arrFiles_a || []).length; intI++)
		{
			strName = String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]).replace(/^.*[:\\\/]/, '');
			if (objPattern.test(strName)) { arrNames.push(strName); }
		}
		intI = 0;
		function next()
		{
			if (intI < arrNames.length)
			{
				objAPI_a.loadFile(strPrefix_a + arrNames[intI], function(objResponse_a)
				{
					var objForm = (objResponse_a && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
					if (objForm && (formRecordEntity(objForm).length > 0)) { arrResult.push(objForm); }
					intI++;
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// what points at a record: every entity whose system form (in the space) has a relation to its entity, with the records
// that hold its code; cb_a([{ entity, description (the system form's), field (formRecordRelationFields entry), records }])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	formRecordStoreSystemForms(objAPI_a, strPrefix_a, function(arrForms_a)
	{
		var arrLinks = [];
		var arrResult = [];
		var intI = 0;
		var intF = 0;
		var arrFields = [];
		for (intI = 0; intI < arrForms_a.length; intI++)
		{
			arrFields = formRecordRelationFields(arrForms_a[intI].sections);
			for (intF = 0; intF < arrFields.length; intF++)
			{
				if (arrFields[intF].relation && (String(arrFields[intF].relation.entity).toUpperCase() === strEntity)) { arrLinks.push({ entity: formRecordEntity(arrForms_a[intI]), description: String(formRecordGet(arrForms_a[intI], FORMRECORD_FORMHEADER, 'DESCRIPTION') || formRecordEntity(arrForms_a[intI])), field: arrFields[intF] }); }
			}
		}
		intI = 0;
		function next()
		{
			var arrHolding = [];
			if (intI < arrLinks.length)
			{
				intI++;
				formRecordRelationRecords(objAPI_a, strPrefix_a, arrLinks[intI - 1].entity, function(arrRecords_a)
				{
					var intR = 0;
					for (intR = 0; intR < arrRecords_a.length; intR++)
					{
						if ((formRecordCode(arrRecords_a[intR]) !== String(strCode_a)) && (formRecordRelationCodes(formRecordGetFull(arrRecords_a[intR], arrLinks[intI - 1].field.fullName)).indexOf(String(strCode_a)) >= 0)) { arrHolding.push(arrRecords_a[intR]); }
					}
					if (arrHolding.length > 0) { arrResult.push({ entity: arrLinks[intI - 1].entity, description: arrLinks[intI - 1].description, field: arrLinks[intI - 1].field, records: arrHolding }); }
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// whether a record may go, nothing written: its referrers and, through the cascades, theirs - cb_a('') or the first
// refusal; what formRecordRelationDelete asks before it writes anything, so a refusal deep in a cascade leaves nothing
// half done
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(arrReferrers_a)
	{
		var arrRefused = [];
		var arrCascaded = [];
		var intI = 0;
		var intR = 0;
		var strMode = '';
		for (intI = 0; intI < arrReferrers_a.length; intI++)
		{
			strMode = String((arrReferrers_a[intI].field.relation && arrReferrers_a[intI].field.relation.ondelete) || 'refuse').toLowerCase();
			if (strMode === 'refuse') { arrRefused.push(arrReferrers_a[intI].records.length + ' ' + arrReferrers_a[intI].description + ' record' + ((arrReferrers_a[intI].records.length === 1) ? '' : 's') + ' (' + arrReferrers_a[intI].field.caption + ')'); }
			else if (strMode === 'cascade')
			{
				for (intR = 0; intR < arrReferrers_a[intI].records.length; intR++) { arrCascaded.push({ entity: arrReferrers_a[intI].entity, code: formRecordCode(arrReferrers_a[intI].records[intR]) }); }
			}
		}
		intI = 0;
		function next()
		{
			if (arrRefused.length > 0)
			{
				cb_a('Still pointed at by ' + arrRefused.join(', ') + '.');
			}
			else if (intI < arrCascaded.length)
			{
				intI++;
				formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, arrCascaded[intI - 1].entity, arrCascaded[intI - 1].code, function(strError_a)
				{
					if (strError_a.length > 0) { cb_a(strError_a); } else { next(); }
				});
			}
			else
			{
				cb_a('');
			}
		}
		next();
	});
}

// a record about to be deleted: its referrers dealt with as their relations say - refuse (the default) stops the delete
// with what still points at it, clear takes the code out of them (saved), cascade deletes them (their own referrers
// likewise); checked right through before anything is written (formRecordRelationDeleteCheck); cb_a('') when the
// record may go, else the refusal
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDelete(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(strChecked_a)
	{
		if (strChecked_a.length > 0) { cb_a(strChecked_a); }
		else { formRecordRelationDeleteApply(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a); }
	});
}

// the writes of formRecordRelationDelete, after the check
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDeleteApply(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(arrReferrers_a)
	{
		var arrRefused = [];
		var arrWork = [];
		var intI = 0;
		var intR = 0;
		var strMode = '';
		for (intI = 0; intI < arrReferrers_a.length; intI++)
		{
			strMode = String((arrReferrers_a[intI].field.relation && arrReferrers_a[intI].field.relation.ondelete) || 'refuse').toLowerCase();
			if (strMode === 'refuse') { arrRefused.push(arrReferrers_a[intI].records.length + ' ' + arrReferrers_a[intI].description + ' record' + ((arrReferrers_a[intI].records.length === 1) ? '' : 's') + ' (' + arrReferrers_a[intI].field.caption + ')'); }
			else
			{
				for (intR = 0; intR < arrReferrers_a[intI].records.length; intR++) { arrWork.push({ mode: strMode, entity: arrReferrers_a[intI].entity, field: arrReferrers_a[intI].field, record: arrReferrers_a[intI].records[intR] }); }
			}
		}
		intI = 0;
		function next()
		{
			var objWork = null;
			var arrCodes = [];
			var arrParts = [];
			if (arrRefused.length > 0)
			{
				cb_a('Still pointed at by ' + arrRefused.join(', ') + '.');
			}
			else if (intI < arrWork.length)
			{
				intI++;
				objWork = arrWork[intI - 1];
				if (objWork.mode === 'cascade')
				{
					formRecordRelationDeleteApply(objAPI_a, strPrefix_a, objWork.entity, formRecordCode(objWork.record), function(strError_a)
					{
						if (strError_a.length > 0) { cb_a(strError_a); }
						else { formRecordStoreDelete(objAPI_a, strPrefix_a, objWork.entity, formRecordCode(objWork.record), function() { next(); }); }
					});
				}
				else
				{
					arrParts = objWork.field.fullName.split('__');
					arrCodes = formRecordRelationCodes(formRecordGetFull(objWork.record, objWork.field.fullName)).filter(function(strHeld_a) { return strHeld_a !== String(strCode_a); });
					formRecordSet(objWork.record, arrParts[0], arrParts[1], (objWork.field.type === 'multilist') ? arrCodes : '');
					formRecordStoreSave(objAPI_a, strPrefix_a, objWork.record, function() { next(); });
				}
			}
			else
			{
				cb_a('');
			}
		}
		next();
	});
}
