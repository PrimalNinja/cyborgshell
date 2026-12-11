// js/frmEntityLister.js
// Generic metadata-driven lister form
// (c) 2025 Cyborg Unicorn Pty Ltd.

function frmEntityLister(strFormID_a, objOS_a, objParameters_a)
{
	var m_objThis     = this;
	var m_strFormID   = strFormID_a;
	var api           = objOS_a;
	var m_objParameters = objParameters_a || {};

	var m_strType   = m_objParameters.type   || '';
	var m_strEntity = m_objParameters.entity || '';

	var m_objLister  = null;
	var m_objForm    = null;
	var m_objConfig  = null;
	var m_arrData    = [];

	// a record of this entity saved or deleted anywhere: refresh
	var m_cbNotify = null;

	// ============================================================
	// PRIVATE
	// ============================================================

	function buildServerResponse(arrItems_a, intOffset_a, intLimit_a, strSearch_a, arrOrder_a)
	{
		var arrFields     = m_objConfig.fields     || [];
		var arrOperations = m_objConfig.operations || [];
		var arrRows       = [];

		for (var intI = 0; intI < arrItems_a.length; intI++)
		{
			var objItem = arrItems_a[intI];
			var arrRow  = [];

			// first column is always the ID (code)
			//arrRow.push(getFieldValueByContainerNameDotFieldName(objItem, m_objConfig.rowid || '') || '');
			arrRow.push(objItem.code || '');

			for (var intJ = 0; intJ < arrFields.length; intJ++)
			{
				var strFieldCode = arrFields[intJ].code.toLowerCase();
				var varValue     = getFieldValueByContainerNameDotFieldName(objItem, strFieldCode);

				if (varValue === undefined || varValue === null)
				{
					varValue = '';
				}

				arrRow.push(varValue);
			}

			arrRows.push(arrRow);
		}

		// build field definitions for listRenderer - ID hidden first, then config fields
		var arrRendererFields = [];
		arrRendererFields.push({ code: 'ID', caption: 'ID', type: 'STRING', visible: false, sortable: false });

		for (var intK = 0; intK < arrFields.length; intK++)
		{
			arrRendererFields.push(arrFields[intK]);
		}

		var arrOrder_local = arrOrder_a || [];

		if (arrOrder_local.length > 0)
		{
			arrRows.sort(function(arrA_a, arrB_a)
			{
				var intResult = 0;

				for (var intO = 0; intO < arrOrder_local.length; intO++)
				{
					if (intResult === 0)
					{
						var strFieldName = arrOrder_local[intO].fieldname;
						var blnAscending = arrOrder_local[intO].ascending;
						var intColIndex  = -1;

						for (var intF = 0; intF < arrRendererFields.length; intF++)
						{
							if (arrRendererFields[intF].code === strFieldName)
							{
								intColIndex = intF;
							}
						}

						if (intColIndex >= 0)
						{
							var varA   = arrA_a[intColIndex];
							var varB   = arrB_a[intColIndex];
							var numA   = parseFloat(varA);
							var numB   = parseFloat(varB);
							var intCmp = 0;

							if (!isNaN(numA) && !isNaN(numB))
							{
								intCmp = numA - numB;
							}
							else
							{
								var strA = String(varA || '').toLowerCase();
								var strB = String(varB || '').toLowerCase();
								intCmp = strA < strB ? -1 : strA > strB ? 1 : 0;
							}

							if (intCmp !== 0)
							{
								intResult = blnAscending ? intCmp : -intCmp;
							}
						}
					}
				}

				return intResult;
			});
		}

		return {
			control:    { offset: 0, limit: 9999, more: false, total: arrRows.length },
			operations: arrOperations,
			fields:     arrRendererFields,
			data:       arrRows
		};
	}

	function fetchConfig(cb_a)
	{
		api.loadFile(m_strType, m_strEntity, function(objResponse_a)
		{
			if (objResponse_a.error && objResponse_a.error.length > 0)
			{
				api.print('frmEntityLister: config not found for ' + m_strType + '/' + m_strEntity);
				m_objConfig = { fields: [], operations: [] };

				if (api.isFunction(cb_a))
				{
					cb_a();
				}
			}
			else
			{
				m_objConfig = objResponse_a.data || { fields: [], operations: [] };
				m_objConfig.operations = [];

				// the entity's own operations, or the DEFAULT-ENTITYOPERATION set when it has none of its own
				api.listFiles('entityoperation', m_strEntity, function(objOwnResponse_a)
				{
					var arrOwn = objOwnResponse_a.data || [];

					if (arrOwn.length > 0)
					{
						applyOperations(arrOwn);
					}
					else
					{
						api.listFiles('entityoperation', 'DEFAULT-ENTITYOPERATION', function(objDefaultResponse_a)
						{
							applyOperations(objDefaultResponse_a.data || []);
						});
					}
				});

				function applyOperations(arrItems)
				{
					for (var intI = 0; intI < arrItems.length; intI++)
					{
						var arrSections      = arrItems[intI].sections || [];
						var strCode          = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'CODE');
						var strCaption       = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'CAPTION');
						var strCommand       = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'COMMAND');
						var strRequires      = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'REQUIRESSELECTION');
						var strParameters    = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'PARAMETERS');
						var strOrder         = getFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ORDER');
						var objParameters    = {};

						if (strParameters.length > 0)
						{
							try
							{
								// CLAUDE FUCKUP NEXT LINE: a function built from text and run on the spot
								objParameters = (new Function('return (' + strParameters + ')'))();
							}
							catch (objE)
							{
								api.print('frmEntityLister: failed to parse parameters for ' + strCode);
							}
						}

						m_objConfig.operations.push(
						{
							code:               strCode,
							caption:            strCaption,
							command:            strCommand,
							requiresselection:  toBoolean(strRequires),
							parameters:         objParameters,
							order:              parseInt(strOrder, 10) || 0
						});
					}

					m_objConfig.operations.sort(function(objA_a, objB_a)
					{
						return objA_a.order - objB_a.order;
					});

					if (api.isFunction(cb_a))
					{
						cb_a();
					}
				}
			}
		});
	}

	function fetchData(cb_a)
	{
		api.listFiles(m_strEntity, m_objParameters.prefix || '', function(objResponse_a)
		{
			if (objResponse_a.error && objResponse_a.error.length > 0)
			{
				m_arrData = [];
			}
			else
			{
				m_arrData = objResponse_a.data || [];
			}

			if (api.isFunction(cb_a))
			{
				cb_a();
			}
		});
	}

	function getTargetClass()
	{
		return 'ge-frmEntityLister-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');
	}

	function onOperation(strOperation_a, strCode_a)
	{
		var strCode      = strCode_a || '';
		var strFullCode = '';
		var objOperation = null;

		for (var intI = 0; intI < (m_objConfig.operations || []).length; intI++)
		{
			if (m_objConfig.operations[intI].code === strOperation_a)
			{
				objOperation = m_objConfig.operations[intI];
			}
		}

		if (objOperation)
		{
			if (objOperation.command === 'ENTITYLISTER')
			{
				api.openForm('frmEntityLister',
				{
					type:   objOperation.parameters.type   || 'entitylister',
					entity: objOperation.parameters.entity || '',
					prefix: strCode
				},
				null);
			}
			else if (objOperation.command === 'LAYOUTLISTER')
			{
				api.openForm('frmLayoutLister',
				{
					type:     objOperation.parameters.type     || 'layoutlister',
					subtype:  objOperation.parameters.subtype  || '',
					designer: objOperation.parameters.designer || 'frmFormDesigner'
				},
				null);
			}
			else if (objOperation.command === 'DELETE')
			{
				strFullCode = (m_objParameters.prefix || '').length > 0 ? m_objParameters.prefix + '--' + strCode : strCode;

				api.dialogConfirm('Are you sure you want to delete ' + strFullCode.replace('--', ' \\ ') + '?', function(blnYes_a)
				{
					if (blnYes_a)
					{
						api.deleteFile(m_strEntity, strFullCode, function(objResponse_a)
						{
							if (objResponse_a.error && objResponse_a.error.length > 0)
							{
								api.dialogAlert('Delete failed: ' + objResponse_a.error);
							}
							else
							{
								if (m_objLister)
								{
									m_objLister.refresh();
								}

								if (api.isFunction(api.notify))
								{
									api.notify('entitychanged', { entity: m_strEntity, code: strFullCode });
								}
							}
						});
					}
				});
			}
			else if (objOperation.command === 'ADD' || objOperation.command === 'EDIT' || objOperation.command === 'VIEW')
			{
				strFullCode = (m_objParameters.prefix || '').length > 0 ? m_objParameters.prefix + '--' + strCode : strCode;

				// the entity's own form (formlayout/<entity>.js) when the developer has saved one, else the default frmEntity
				entityFormName(api, m_strEntity, function(strFormName_a)
				{
					api.openForm(strFormName_a,
					{
						entity: m_strEntity,
						code:   strFullCode,
						mode:   objOperation.command.toLowerCase(),
						prefix: m_objParameters.prefix || '',
						onSave: function()
						{
							if (m_objLister)
							{
								m_objLister.refresh();
							}
						}
					},
					null);
				});
			}
			else if ((objOperation.command === 'EDITCODE') && (strCode.length === 0))
			{
				api.dialogAlert('Select an entity first');
			}
			else if (objOperation.command === 'EDITCODE')
			{
				// the entity's form: formlayout/<entity>.js beside its layout, shown as <entity>.js - the whole form, started
				// from the default form js/frmEntity.js (renamed frmEntity_<ENTITY>) when the entity has none of its own yet
				codeBehindTemplate(api, strCode, function(strTemplate_a)
				{
					api.openForm('frmTextEditor',
					{
						entity:    strCode,
						type:      'formlayout',
						hookpoint: 'FORM',
						language:  'javascript',
						mode:      'edit',
						title:     strCode.toLowerCase() + '.js',
						template:  (strTemplate_a.length > 0) ? strTemplate_a : '// js/frmEntity.js (the default form) could not be read to start from',
						onSave: function()
						{
							if (m_objLister)
							{
								m_objLister.refresh();
							}
						}
					},
					null);
				});
			}
			else
			{
				api.print('frmEntityLister: unknown command: ' + objOperation.command);
			}
		}
	}

	function renderLister()
	{
		var strTargetClass = getTargetClass();
		var objBody        = api.element('#' + m_strFormID, '.ge-formbody');

		var strHTML = '<div class="gs-form-root">';
		strHTML    += '<div class="' + strTargetClass + ' gs-form-content ge-form-content" style="overflow:hidden;"></div>';
		strHTML    += '</div>';

		objBody.html(strHTML);

		fetchData(function()
		{
			var objInitialData = buildServerResponse(m_arrData, 0, 9999, '', []);
//console.log(">>>" + JSON.stringify(objInitialData) + "<<<");
			// the lister as a formbuilder form: one lister field filling the window (formUtils' listerForm)
			m_objForm = listerForm(api, m_strFormID, strTargetClass,
			{
				listtype:    'LIST',
				flow:        'PAGED',
				allowsearch: true,
				initialData: objInitialData,
				cbLoadData: function(objRequest_a, cb_a)
				{
					var intOffset  = 0;
					var intLimit   = 9999;
					var strSearch  = '';
					var arrOrder   = [];
					var arrParams  = objRequest_a.parameters || [];

					for (var intP = 0; intP < arrParams.length; intP++)
					{
						var objParam = arrParams[intP];

						if (objParam.name === 'offset')
						{
							intOffset = parseInt(objParam.value, 10) || 0;
						}
						if (objParam.name === 'limit')
						{
							intLimit  = parseInt(objParam.value, 10) || 9999;
						}
						if (objParam.name === 'search')
						{
							strSearch = objParam.value || '';
						}
						if (objParam.name === 'order')
						{
							try
							{
								arrOrder = JSON.parse(objParam.value) || [];
							}
							catch (objE)
							{
								arrOrder = [];
							}
						}
					}

					fetchData(function()
					{
						cb_a(buildServerResponse(m_arrData, intOffset, intLimit, strSearch, arrOrder));
					});
				},
				cbOnOperation: function(strOperation_a, arrRow_a, strID_a)
				{
					console.log('frmEntityLister cbOnOperation', strOperation_a, strID_a);
					onOperation(strOperation_a, strID_a);
				},
				cbOnDblClick: function(arrRow_a, strID_a)
				{
					console.log('frmEntityLister cbOnDblClick', strID_a);
					if (strID_a)
					{
						setTimeout(function()
						{
							onOperation('EDIT', strID_a);
						}, 100);
					}
				}
			});
			m_objLister = m_objForm.getLister('LIST', 'ITEMS');
		});
	}

	function resizeList()
	{
		if ((m_objLister !== null) && api.isFunction(m_objLister.resize))
		{
			m_objLister.resize();
		}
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
		return true;
	};

	// how big a window this form wants (the host sizes and places it)
	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.floor(intScreenWidth * 0.7), height: Math.floor(intScreenHeight * 0.7) };
	};

	this.Form_isDirty = function()
	{
		return false;
	};

	this.Form_onBeforeClose = function()
	{
		if ((m_cbNotify !== null) && api.isFunction(api.offNotify))
		{
			api.offNotify(m_cbNotify);
			m_cbNotify = null;
		}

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
		if (m_objLister)
		{
			m_objLister.refresh();
		}
	};

	this.Form_onLoad = function()
	{
		api.setFormTitle(m_strFormID, m_objConfig ? (m_objConfig.title || m_strEntity) : m_strEntity);

		if (api.isFunction(api.onNotify))
		{
			m_cbNotify = api.onNotify(function(strEvent_a, objData_a)
			{
				if ((strEvent_a === 'entitychanged') && objData_a && (String(objData_a.entity || '').toUpperCase() === m_strEntity.toUpperCase()) && m_objLister)
				{
					m_objLister.refresh();
				}
			});
		}

		fetchConfig(function()
		{
			api.setFormTitle(m_strFormID, m_objConfig.title || m_strEntity);
			renderLister();
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		resizeList();
	};

	this.FormTitle_onClick = function()
	{
	};
}