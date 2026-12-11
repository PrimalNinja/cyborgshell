// formUtils.js
// Shared utilities for form data extraction, transfer and version checking
// (c) 2025 Cyborg Unicorn Pty Ltd.

function buildContainerFieldValueMap(arrSections_a)
{
	var objMap = {};

	for (var intS = 0; intS < arrSections_a.length; intS++)
	{
		var arrContainers = arrSections_a[intS].containers || [];

		for (var intC = 0; intC < arrContainers.length; intC++)
		{
			buildContainerFieldValueMapFromContainer(arrContainers[intC], objMap);
		}
	}

	return objMap;
}

function buildContainerFieldValueMapFromContainer(objContainer_a, objMap_a)
{
	var arrChildren    = objContainer_a.children || [];
	var strContainerUC = (objContainer_a.name || '').toUpperCase();

	for (var intI = 0; intI < arrChildren.length; intI++)
	{
		var objChild = arrChildren[intI];

		if (objChild.children)
		{
			buildContainerFieldValueMapFromContainer(objChild, objMap_a);
		}
		else if (objChild.hasOwnProperty('value'))
		{
			var strKey = strContainerUC + '__' + (objChild.name || '').toUpperCase();
			objMap_a[strKey] = objChild.value;
		}
	}
}

// the text of js/frmEntity.js (the default form) made the entity's own: its constructor and header renamed
// frmEntity_<ENTITY>; what Code opens when the entity has no js of its own yet
function codeBehindForEntity(strDefault_a, strEntity_a)
{
	var strEntity = String(strEntity_a || '').toUpperCase();
	var strResult = String(strDefault_a || '');
	var intHeaderEnd = strResult.indexOf('\nfunction frmEntity(');
	var strName = entityFormConstructorName(strEntity);

	if (intHeaderEnd >= 0)
	{
		strResult = '// ' + strName + ' - the form behind the ' + strEntity + ' entity (formlayout/' + strEntity.toLowerCase() + '.js, beside its layout): the whole\n' +
			'// form, started from the default form js/frmEntity.js. Everything the form does is here - load, render, save,\n' +
			'// close, its field handlers - change any of it.\n' +
			'// (c) 2026 Cyborg Unicorn Pty Ltd.\n' +
			'function ' + strName + '(' + strResult.substring(intHeaderEnd + '\nfunction frmEntity('.length);
	}

	return strResult;
}

// the text an entity's Code starts from: the entity's own formlayout/<entity>.js when the developer has saved one,
// else js/frmEntity.js renamed for the entity; cb_a(strSource) ('' when neither can be read)
function codeBehindTemplate(objAPI_a, strEntity_a, cb_a)
{
	objAPI_a.readRuntimeFile('frmEntity.js', function(strText_a)
	{
		cb_a((strText_a === null) ? '' : codeBehindForEntity(strText_a, strEntity_a));
	});
}

// the entity's own form's constructor name: frmEntity_<ENTITY>, the entity's code made an identifier (DEFAULT-ENTITYOPERATION
// -> frmEntity_DEFAULT_ENTITYOPERATION)
function entityFormConstructorName(strEntity_a)
{
	return 'frmEntity_' + String(strEntity_a || '').toUpperCase().replace(/[^A-Z0-9]/g, '_');
}

// the form the listers open for an entity: frmEntity_<ENTITY> defined from formlayout/<entity>.js when the
// developer has saved one (the text evaluated once per page, again after a save), else 'frmEntity'; cb_a(strFormName)
function entityFormName(objAPI_a, strEntity_a, cb_a)
{
	var strEntity = String(strEntity_a || '').toUpperCase();
	var strName = entityFormConstructorName(strEntity);

	objAPI_a.loadFile('formlayout', strEntity.toLowerCase() + '.js', function(objResponse_a)
	{
		var strSource = (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && (typeof objResponse_a.data === 'string')) ? objResponse_a.data : '';
		var arrMatch = null;
		var fnConstructor = null;

		if (strSource.replace(/\s/g, '').length === 0)
		{
			cb_a('frmEntity');
		}
		else
		{
			// the one function the file declares is the form; it is published on window under that name
			arrMatch = /(?:^|\n)\s*function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/.exec(strSource);

			try
			{
				// CLAUDE FUCKUP NEXT LINE: a function built from text and run on the spot
				fnConstructor = (arrMatch === null) ? null : (new Function(strSource + '\nreturn ' + arrMatch[1] + ';'))();
			}
			catch (objError_a)
			{
				fnConstructor = null;
				objAPI_a.print('formlayout/' + strEntity.toLowerCase() + '.js failed: ' + (objError_a && objError_a.message ? objError_a.message : String(objError_a)));
			}

			if (fnConstructor === null)
			{
				objAPI_a.dialogAlert('The ' + strEntity + ' form (formlayout/' + strEntity.toLowerCase() + '.js) does not define a form: it must be one function ' + strName + '(strFormID_a, objOS_a, objParameters_a). The default form opens instead.');
				cb_a('frmEntity');
			}
			else
			{
				window[strName] = fnConstructor;
				cb_a(strName);
			}
		}
	});
}

function getFieldValueByContainerNameAndFieldName(arrSections_a, strContainerName_a, strFieldName_a)
{
	var strContainerUC = strContainerName_a.toUpperCase();
	var strFieldUC     = strFieldName_a.toUpperCase();
	var varResult      = '';

	for (var intS = 0; intS < arrSections_a.length; intS++)
	{
		var arrContainers = arrSections_a[intS].containers || [];

		for (var intC = 0; intC < arrContainers.length; intC++)
		{
			if (varResult === '')
			{
				if ((arrContainers[intC].name || '').toUpperCase() === strContainerUC)
				{
					varResult = getFieldValueFromContainerByFieldName(arrContainers[intC], strFieldUC);
				}
			}
		}
	}

	return varResult;
}

// strFieldCode_a is 'CONTAINERNAME.FIELDNAME'
function getFieldValueByContainerNameDotFieldName(objItem_a, strFieldCode_a)
{
	var arrParts     = strFieldCode_a.split('.');
	var strContainer = arrParts.length > 1 ? arrParts[0] : '';
	var strField     = arrParts.length > 1 ? arrParts[1] : arrParts[0];

	return getFieldValueByContainerNameAndFieldName(objItem_a.sections || [], strContainer, strField);
}

function getFieldValueFromContainerByFieldName(objContainer_a, strFieldUC_a)
{
	var arrChildren = objContainer_a.children || [];
	var varResult   = '';

	for (var intI = 0; intI < arrChildren.length; intI++)
	{
		if (varResult === '')
		{
			var objChild = arrChildren[intI];

			if (objChild.children)
			{
				varResult = getFieldValueFromContainerByFieldName(objChild, strFieldUC_a);
			}
			else if ((objChild.name || '').toUpperCase() === strFieldUC_a)
			{
				varResult = objChild.hasOwnProperty('value') ? objChild.value : '';
			}
		}
	}

	return varResult;
}

function getFormVersion(arrSections_a)
{
	var strVersion = getFieldValueByContainerNameAndFieldName(arrSections_a, 'FORMHEADER', 'FORMVERSION');
	return parseFloat(strVersion) || 0;
}

function isLayoutVersionNewer(arrNewSections_a, arrOldSections_a)
{
	return getFormVersion(arrNewSections_a) > getFormVersion(arrOldSections_a);
}

// one section, one container (LIST), one lister field (ITEMS) filling the form's box, the list's shape and callbacks
// given as objLister_a (listtype, flow, allowsearch, defaultorder, initialData, cbLoadData, cbOnClick, cbOnDblClick,
// cbOnOperation); arrBefore_a, optional, fields above the list. Returns the formRenderer; its lister is
// getLister('LIST', 'ITEMS'). The same shape as the desktop's api.listForm and the NTS applications' listForm
function listerForm(objAPI_a, strFormID_a, strTarget_a, objLister_a, arrBefore_a)
{
	var objForm = null;
	var arrChildren = (arrBefore_a || []).slice();
	var objField = { id: 'field-list-items', type: 'lister', caption: '', label: '', name: 'ITEMS', container: false };
	var strKey = '';

	for (strKey in objLister_a)
	{
		if (objLister_a.hasOwnProperty(strKey))
		{
			objField[strKey] = objLister_a[strKey];
		}
	}
	arrChildren.push(objField);
	objForm = new formRenderer(objAPI_a, strFormID_a, { fill: true, readonly: false, target: strTarget_a, layoutSections: [
		{ id: 'section-list', caption: '', containers: [{ id: 'container-list', type: 'verticalcontainer', name: 'LIST', caption: '', label: '', children: arrChildren }] }
	] });

	return objForm;
}

function setFieldValueByContainerNameAndFieldName(arrSections_a, strContainerName_a, strFieldName_a, strValue_a)
{
	var strContainerUC = strContainerName_a.toUpperCase();
	var strFieldUC     = strFieldName_a.toUpperCase();

	for (var intS = 0; intS < arrSections_a.length; intS++)
	{
		var arrContainers = arrSections_a[intS].containers || [];

		for (var intC = 0; intC < arrContainers.length; intC++)
		{
			if ((arrContainers[intC].name || '').toUpperCase() === strContainerUC)
			{
				setFieldValueInContainerByFieldName(arrContainers[intC], strFieldUC, strValue_a);
			}
		}
	}
}

function setFieldValueInContainerByFieldName(objContainer_a, strFieldUC_a, strValue_a)
{
	var arrChildren = objContainer_a.children || [];

	for (var intI = 0; intI < arrChildren.length; intI++)
	{
		var objChild = arrChildren[intI];

		if (objChild.children)
		{
			setFieldValueInContainerByFieldName(objChild, strFieldUC_a, strValue_a);
		}
		else if ((objChild.name || '').toUpperCase() === strFieldUC_a)
		{
			objChild.value = strValue_a;
		}
	}
}

function transferFieldValues(arrNewSections_a, arrOldSections_a)
{
	var objOldMap = buildContainerFieldValueMap(arrOldSections_a);

	for (var intS = 0; intS < arrNewSections_a.length; intS++)
	{
		var arrContainers = arrNewSections_a[intS].containers || [];

		for (var intC = 0; intC < arrContainers.length; intC++)
		{
			transferFieldValuesFromContainer(arrContainers[intC], objOldMap);
		}
	}

	return arrNewSections_a;
}

function transferFieldValuesFromContainer(objContainer_a, objOldMap_a)
{
	var arrChildren    = objContainer_a.children || [];
	var strContainerUC = (objContainer_a.name || '').toUpperCase();

	for (var intI = 0; intI < arrChildren.length; intI++)
	{
		var objChild = arrChildren[intI];

		if (objChild.children)
		{
			transferFieldValuesFromContainer(objChild, objOldMap_a);
		}
		else
		{
			var strFieldUC = (objChild.name || '').toUpperCase();
			var strKey     = strContainerUC + '__' + strFieldUC;

			if (objOldMap_a.hasOwnProperty(strKey))
			{
				objChild.value = objOldMap_a[strKey];
			}
		}
	}
}
