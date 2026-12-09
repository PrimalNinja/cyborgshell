// js/frmMenuDesigner.js
// Menu Designer - cyborgMenuDesigner (its own component, forked from the form designer) with the menu datatype set:
// one menu per instance, saved as menulayout/<code>.
// The layout IS the menu: a hidden MENUHEADER section (code, description, enabled) and a Menu section whose
// first container (MENUITEMS) is the menu bar. Every other container in that section is a submenu; a menu item
// with action SUBMENU and actiondata { submenu: 'NAME' } opens the container of that name, so submenus nest to
// any depth and items are moved between menus and submenus by dragging them between containers.
// Opened by frmLayoutLister with { subtype: 'menulayout', code, mode, onSave }.
// Saving also writes the menu's items out as records of the MENUOPERATION entity, menuoperation/<MENU>--<ITEM>
// (caption, where it sits, action, action data, permissions, icon, tip, enabled, order) - the things a permission
// can be granted against, as entity operations are for listers. Records of items no longer in the layout are
// deleted; separators make none. The layout stays the structure; menuRenderer draws from it.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function frmMenuDesigner(strFormID_a, objOS_a, objParameters_a)
{
	var m_strFormID     = strFormID_a;
	var api             = objOS_a;
	var m_objParameters = objParameters_a || {};

	var m_strEntity = m_objParameters.subtype || m_objParameters.entity || 'menulayout';
	var m_strCode   = m_objParameters.code || '';
	var m_cbOnSave  = m_objParameters.onSave || null;

	var m_blnIsNew       = (m_strCode.length === 0);
	var m_blnDirty       = false;
	var m_blnInitialised = false;
	var m_arrSections    = [];

	var m_strTargetID = 'ge-frmMenuDesigner-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');

	// ============================================================
	// DATATYPES
	// ============================================================

	// the actions a menu item can run (menuRenderer executes them)
	var m_arrActions = [
		{ code: 'ENTITYLISTER', value: 'ENTITYLISTER - list an entity: { entity: "CODE" }' },
		{ code: 'LAYOUTLISTER', value: 'LAYOUTLISTER - list layouts: { subtype: "formlayout", designer: "frmFormDesigner" }' },
		{ code: 'OPENENTITYFORM', value: 'OPENENTITYFORM - open a record: { entity: "CODE", code: "CODE", mode: "edit" }' },
		{ code: 'OPENFORM', value: 'OPENFORM - open a form by name: { form: "frmProject", parameters: {} }' },
		{ code: 'SUBMENU', value: 'SUBMENU - open a submenu: { submenu: "CONTAINERNAME" }' }
	];

	var m_arrNativeDatatypes = [
		{ type: 'nativetextbox', caption: 'Native Text', container: false, properties: [] },
		{ type: 'nativemultilinetextbox', caption: 'Native Multiline Text', container: false, properties: [] },
		{ type: 'nativeyesno', caption: 'Native Yes/No', container: false, properties: [] },
		{ type: 'nativeselect', caption: 'Native Select', container: false, properties: [] }
	];

	var m_arrDatatypes = [
		{ type: '--', caption: 'Items', container: false, properties: [] },
		{ type: 'menuitem', caption: 'Menu Item', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'action', label: 'Action', datatype: 'nativeselect', options: m_arrActions, showinbuilder: true },
			{ name: 'actiondata', label: 'Action Data (JSON)', datatype: 'nativemultilinetextbox', lines: 5 },
			{ name: 'permissions', label: 'Permissions (comma separated)', datatype: 'nativetextbox' },
			{ name: 'icon', label: 'Icon', datatype: 'nativetextbox' },
			{ name: 'tip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'isenabled', label: 'Enabled', datatype: 'nativeyesno', value: true, showinbuilder: true },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'separator', caption: 'Separator', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox' }
		]}
	];

	// a submenu is a vertical container (items only); drag items between containers to move them between menus
	var m_arrContainers = [
		{ type: '--', caption: 'Submenus', container: false, properties: [] },
		{ type: 'verticalcontainer', caption: 'Submenu', container: true, properties: [
			{ name: 'name', label: 'Name (what SUBMENU items refer to)', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]}
	];

	// ============================================================
	// PRIVATE
	// ============================================================

	function doClose()
	{
		api.closeForm(m_strFormID);
	}

	function doSave()
	{
		var strCode = String(api.element('#' + m_strFormID, '.ge-menu-code').val() || '').toLowerCase().replace(/[^a-z0-9_\-]/g, '');
		var objRecord = null;

		if (strCode.length === 0)
		{
			api.dialogAlert('A Code is required.');
		}
		else
		{
			setFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'CODE', strCode.toUpperCase());
			setFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'DESCRIPTION', String(api.element('#' + m_strFormID, '.ge-menu-description').val() || ''));
			setFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'ISENABLED', api.element('#' + m_strFormID, '.ge-menu-enabled').prop('checked') ? true : false);

			objRecord = {
				code:     strCode,
				sections: m_arrSections
			};

			api.saveFile(m_strEntity, strCode, objRecord, function(objResponse_a)
			{
				if (objResponse_a.error && objResponse_a.error.length > 0)
				{
					api.dialogAlert('Save failed: ' + objResponse_a.error);
				}
				else
				{
					m_blnDirty = false;
					syncMenuOperations(strCode.toUpperCase(), m_arrSections, function(strProblem_a)
					{
						if (strProblem_a.length > 0)
						{
							api.print('frmMenuDesigner: menu operations: ' + strProblem_a);
						}
					});

					if (api.isFunction(m_cbOnSave))
					{
						m_cbOnSave(objRecord);
					}

					// the menu bars drawn from this menu redraw
					if (api.isFunction(api.projectChanged))
					{
						api.projectChanged();
					}

					api.closeForm(m_strFormID);
				}
			});
		}
	}

	// a menu always has its header (code, description, enabled), even if an older document lost it
	function ensureHeader(arrSections_a)
	{
		var blnFound = false;
		var intI = 0;
		var intJ = 0;

		for (intI = 0; intI < arrSections_a.length; intI++)
		{
			for (intJ = 0; intJ < (arrSections_a[intI].containers || []).length; intJ++)
			{
				if (String(arrSections_a[intI].containers[intJ].name || '').toUpperCase() === 'MENUHEADER')
				{
					blnFound = true;
					arrSections_a[intI].visible = false;
				}
			}
		}

		if (!blnFound)
		{
			arrSections_a.unshift(getDefaultSections()[0]);
		}
	}

	function getDefaultSections()
	{
		return [
			{
				id: getGUID('section-'),
				caption: 'Menu Header',
				visible: false,
				containers: [
					{
						id: getGUID('container-'),
						type: 'verticalcontainer',
						name: 'MENUHEADER',
						label: 'Menu Header',
						caption: 'Menu Header',
						children: [
							{ id: getGUID('field-'), type: 'textbox', caption: 'Code', label: 'Code', name: 'CODE', value: '', required: true, container: false, metadata: '' },
							{ id: getGUID('field-'), type: 'textbox', caption: 'Description', label: 'Description', name: 'DESCRIPTION', value: '', container: false, metadata: '' },
							{ id: getGUID('field-'), type: 'checkbox', caption: 'Is Enabled?', label: 'Is Enabled?', name: 'ISENABLED', value: true, container: false, metadata: '' }
						]
					}
				]
			},
			{
				id: getGUID('section-'),
				caption: 'Menu',
				visible: true,
				containers: [
					{
						id: getGUID('container-'),
						type: 'verticalcontainer',
						name: 'MENUITEMS',
						label: 'Top level',
						caption: 'Top level',
						locked: true,
						children: []
					}
				]
			}
		];
	}

	// the bar can't be removed or dragged; a menu with no bar gets one
	function lockBar(arrSections_a)
	{
		var blnFound = false;
		var intI = 0;
		var intJ = 0;
		var objMenuSection = null;

		for (intI = 0; intI < arrSections_a.length; intI++)
		{
			if (arrSections_a[intI].visible !== false)
			{
				if (objMenuSection === null)
				{
					objMenuSection = arrSections_a[intI];
				}

				for (intJ = 0; intJ < (arrSections_a[intI].containers || []).length; intJ++)
				{
					if (String(arrSections_a[intI].containers[intJ].name || '').toUpperCase() === 'MENUITEMS')
					{
						blnFound = true;
						arrSections_a[intI].containers[intJ].locked = true;
					}
				}
			}
		}

		if (objMenuSection === null)
		{
			arrSections_a.push(getDefaultSections()[1]);
		}
		else if (!blnFound)
		{
			objMenuSection.containers = objMenuSection.containers || [];
			objMenuSection.containers.unshift(getDefaultSections()[1].containers[0]);
		}
	}

	// the items of the layout as a flat list, in order: top level first, then each submenu's; separators left out
	function menuItems(arrSections_a)
	{
		var arrResult = [];
		var intS = 0;
		var intC = 0;
		var intI = 0;
		var intOrder = 0;
		var objContainer = null;
		var objChild = null;

		for (intS = 0; intS < arrSections_a.length; intS++)
		{
			for (intC = 0; intC < (arrSections_a[intS].containers || []).length; intC++)
			{
				objContainer = arrSections_a[intS].containers[intC];

				if (objContainer.name !== 'MENUHEADER')
				{
					for (intI = 0; intI < (objContainer.children || []).length; intI++)
					{
						objChild = objContainer.children[intI];

						if ((objChild.type === 'menuitem') && (String(objChild.name || '').length > 0))
						{
							intOrder++;
							arrResult.push({ item: objChild, submenu: objContainer.name, order: intOrder });
						}
					}
				}
			}
		}

		return arrResult;
	}

	// the record of one item: the menuoperation form layout with the item's values in it
	function menuOperationRecord(arrLayoutSections_a, strMenu_a, objEntry_a)
	{
		var arrSections = JSON.parse(JSON.stringify(arrLayoutSections_a));
		var objItem = objEntry_a.item;

		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'CODE', String(objItem.name).toUpperCase());
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'CAPTION', String(objItem.caption || objItem.label || objItem.name));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'DESCRIPTION', String(objItem.tip || objItem.caption || objItem.name));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'MENU', strMenu_a);
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'SUBMENU', String(objEntry_a.submenu));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ORDER', String(objEntry_a.order));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ACTION', String(objItem.action || ''));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ACTIONDATA', String(objItem.actiondata || ''));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'PERMISSIONS', String(objItem.permissions || ''));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ICON', String(objItem.icon || ''));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'TIP', String(objItem.tip || ''));
		setFieldValueByContainerNameAndFieldName(arrSections, 'FORMDATA', 'ISENABLED', (objItem.isenabled === undefined) ? true : toBoolean(objItem.isenabled));

		return { code: (strMenu_a + '--' + String(objItem.name)).toLowerCase(), sections: arrSections };
	}

	// the MENUOPERATION records of this menu brought into line with its items: one per item, written over whatever was
	// there (an item's own edits to its record - permissions granted later - are kept where the layout has no say:
	// the layout wins for what it holds), stale ones deleted. cb_a('' | problem)
	// one MENUOPERATION record saved; cb_a(strError) - empty when it went
	function saveMenuOperation(objRecord_a, cb_a)
	{
		api.saveFile('menuoperation', objRecord_a.code, objRecord_a, function(objSaveResponse_a)
		{
			var strError = '';

			if (objSaveResponse_a.error && (objSaveResponse_a.error.length > 0))
			{
				strError = objRecord_a.code + ': ' + objSaveResponse_a.error;
			}
			cb_a(strError);
		});
	}

	function syncMenuOperations(strMenu_a, arrSections_a, cb_a)
	{
		var arrEntries = menuItems(arrSections_a);
		var arrWanted = [];
		var intI = 0;

		for (intI = 0; intI < arrEntries.length; intI++)
		{
			arrWanted.push((strMenu_a + '--' + String(arrEntries[intI].item.name)).toLowerCase());
		}

		api.loadFile('formlayout', 'menuoperation', function(objLayoutResponse_a)
		{
			var arrLayout = (objLayoutResponse_a.data && objLayoutResponse_a.data.sections) ? objLayoutResponse_a.data.sections : null;

			if (arrLayout === null)
			{
				cb_a('no form layout menuoperation: the items were not written as records');
			}
			else
			{
				api.listFiles('menuoperation', strMenu_a, function(objListResponse_a)
				{
					var arrExisting = objListResponse_a.data || [];
					var arrStale = [];
					var intJ = 0;
					var strCode = '';
					var intPending = 0;
					var strProblem = '';

					function done()
					{
						intPending--;

						if (intPending === 0)
						{
							cb_a(strProblem);
						}
					}

					for (intJ = 0; intJ < arrExisting.length; intJ++)
					{
						strCode = String(arrExisting[intJ].code || '').toLowerCase();

						if ((strCode.length > 0) && (arrWanted.indexOf(strCode) < 0))
						{
							arrStale.push(strCode);
						}
					}

					intPending = arrEntries.length + arrStale.length + 1;

					for (intJ = 0; intJ < arrEntries.length; intJ++)
					{
						saveMenuOperation(menuOperationRecord(arrLayout, strMenu_a, arrEntries[intJ]), function(strError_a)
						{
							if (strError_a.length > 0)
							{
								strProblem = strError_a;
							}

							done();
						});
					}

					for (intJ = 0; intJ < arrStale.length; intJ++)
					{
						api.deleteFile('menuoperation', arrStale[intJ], function(objDeleteResponse_a)
						{
							done();
						});
					}

					done();
				});
			}
		});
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
		var blnResult = true;

		if (m_blnDirty)
		{
			// the host closes only on a yes: ask, and close again with the dirty flag cleared
			blnResult = false;
			api.dialogConfirm('You have unsaved changes. Close anyway?', function(blnYes_a)
			{
				if (blnYes_a)
				{
					m_blnDirty = false;
					api.closeForm(m_strFormID);
				}
			});
		}

		return blnResult;
	};

	// how big a window this form wants (the host sizes and places it)
	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.floor(intScreenWidth * 0.9), height: Math.floor(intScreenHeight * 0.9) };
	};

	this.Form_isDirty = function()
	{
		return m_blnDirty;
	};

	this.Form_onBeforeClose = function()
	{
	};

	this.Form_onBroadcast = function()
	{
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function()
	{
	};

	this.Form_onFocus = function()
	{
	};

	this.Form_onLoad = function()
	{
		api.setFormTitle(m_strFormID, m_blnIsNew ? 'New Menu' : 'Edit Menu: ' + m_strCode);

		api.element('#' + m_strFormID, '.ge-formbody').html(
			'<div class="gs-form-root">' +
			'<div class="gs-form-toolbar ge-form-toolbar" style="display: flex; align-items: center; flex-wrap: wrap; gap: 6px;">' +
			'<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="CLOSE">Close</button>' +
			'<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="SAVE">Save</button>' +
			'<label style="margin-left: 12px;">Code <input type="text" class="form-control form-control-sm ge-menu-code" style="display: inline-block; width: 140px; text-transform: uppercase;" maxlength="40" /></label>' +
			'<label>Description <input type="text" class="form-control form-control-sm ge-menu-description" style="display: inline-block; width: 220px;" maxlength="80" /></label>' +
			'<label><input type="checkbox" class="ge-menu-enabled" /> Enabled</label>' +
			'<span style="margin-left: 12px; font-size: 0.85em; color: #555;">Top level is the bar. For a dropdown, drop a Submenu, drag items into it, and give the top level an item with action SUBMENU and { submenu: "ITS NAME" }. Dragging a submenu container only reorders this list.</span>' +
			'</div>' +
			'<div id="' + m_strTargetID + '" class="gsmd gs-form-content ge-form-content" style="overflow:hidden; position:relative;"></div>' +
			'</div>');

		api.element('#' + m_strFormID, '.ge-formtoolbar-btn').on('click', function()
		{
			var strOperation = api.element(this).attr('data-operation');

			if (strOperation === 'CLOSE')
			{
				doClose();
			}
			else if (strOperation === 'SAVE')
			{
				doSave();
			}
		});

		function launchDesigner(arrSections_a)
		{
			m_arrSections = arrSections_a;
			ensureHeader(m_arrSections);
			lockBar(m_arrSections);

			api.element('#' + m_strFormID, '.ge-menu-code').val(getFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'CODE') || '');
			api.element('#' + m_strFormID, '.ge-menu-description').val(getFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'DESCRIPTION') || '');
			api.element('#' + m_strFormID, '.ge-menu-enabled').prop('checked', toBoolean(getFieldValueByContainerNameAndFieldName(m_arrSections, 'MENUHEADER', 'ISENABLED')));
			api.element('#' + m_strFormID, '.ge-menu-code, .ge-menu-description, .ge-menu-enabled').on('change', function()
			{
				m_blnDirty = true;
			});

			new cyborgMenuDesigner(
			{
				cbElement: function(strScope_a, strElement_a)
				{
					return api.element(strScope_a, strElement_a);
				},
				// called on every change of the layout: the first call is the initial draw, every later one is an edit
				cbDataRenderer: function(objRaw_a)
				{
					var strPretty = JSON.stringify(objRaw_a, null, 4);

					if (m_blnInitialised)
					{
						m_blnDirty = true;
					}

					m_blnInitialised = true;
					api.element('#' + m_strTargetID, '.gemd-layoutdata').html('<div style="padding:8px;overflow:auto;"><pre>' + strPretty.replace(/</g, '&lt;') + '</pre></div>');
				},
				cbSave:               function()
				{
					doSave();
				},
				cbClose:              function()
				{
					doClose();
				},
				target:               '#' + m_strTargetID,
				datatypes:            m_arrDatatypes,
				containers:           m_arrContainers,
				allowNativeDatatypes: false,
				allowSections:        false,
				hideHiddenSections:   true,
				fieldsLabel:          'menu items',
				containersLabel:      'submenus',
				datatypesHeading:     'Menu items',
				containersHeading:    'Submenus',
				showContainerNames:   true,
				nativeDatatypes:      m_arrNativeDatatypes,
				layoutSections:       arrSections_a
			});
		}

		if (!m_blnIsNew)
		{
			api.loadFile(m_strEntity, m_strCode, function(objResponse_a)
			{
				var arrSections = [];

				if (objResponse_a.error.length === 0 && objResponse_a.data)
				{
					arrSections = objResponse_a.data.sections || [];
				}

				launchDesigner(arrSections);
			});
		}
		else
		{
			launchDesigner(getDefaultSections());
		}
	};

	this.Form_onResize = function()
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
