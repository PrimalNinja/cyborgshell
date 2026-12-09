// TableSetupsForm - the saved table setups as a lister form: choose one (Use, or a double-tap) to put it on the table,
// Rename it (on the table's keyboard) or Delete it. The setups themselves are kept by the desktop (api.tableSetups).
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function TableSetupsForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_arrFields = [
		{ code: 'ID', caption: 'ID', visible: false },
		{ code: 'NAME', caption: 'Name', visible: true, sortable: true },
		{ code: 'SEATS', caption: 'Places', visible: true, sortable: true },
		{ code: 'SAVED', caption: 'Saved', visible: true, sortable: true }
	];
	var m_arrOperations = [
		{ code: 'use', caption: 'Use', requiresselection: true },
		{ code: 'rename', caption: 'Rename', requiresselection: true },
		{ code: 'delete', caption: 'Delete', requiresselection: true }
	];
	var m_objList = null;
	var m_objForm = null;
	var m_blnClosed = false;
	var m_objLastTap = { id: '', time: 0 };

	function getTargetClass()
	{
		return 'ge-tablesetups-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');
	}

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-tsstatus').text(strText_a);
		}
	}

	function rows()
	{
		var arrSetups = (api.tableSetups && api.isFunction(api.tableSetups.list)) ? api.tableSetups.list() : [];
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < arrSetups.length; intI++)
		{
			arrResult.push([arrSetups[intI].name, arrSetups[intI].name, arrSetups[intI].seats, arrSetups[intI].saved]);
		}

		return arrResult;
	}

	function refreshList()
	{
		if (m_objList)
		{
			m_objList.refresh();
		}
	}

	function useSetup(strName_a)
	{
		if (api.tableSetups.use(strName_a) && api.isFunction(api.closeForm))
		{
			api.closeForm(m_strFormID);
		}
	}

	function renameSetup(strName_a)
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '' };

		api.openKeyboard({
			userID: objOpener.userID,
			prompt: 'Rename table setup',
			text: strName_a,
			maxLength: 30,
			done: function(strNewName_a)
			{
				if (!m_blnClosed)
				{
					if (api.tableSetups.rename(strName_a, strNewName_a))
					{
						refreshList();
						setStatus('Renamed to ' + String(strNewName_a).trim(), false);
					}
					else
					{
						setStatus('There is already a setup called that', true);
					}
				}
			}
		});
	}

	function showList()
	{
		// the lister as a formbuilder form: one lister field filling the window (api.listForm)
		m_objForm = api.listForm(m_strFormID, getTargetClass(), {
			listtype: 'LIST',
			flow: 'PAGED',
			allowsearch: true,
			initialData: localListData(m_arrFields, rows(), null, m_arrOperations),
			cbLoadData: function(objRequest_a, cb_a)
			{
				cb_a(localListData(m_arrFields, rows(), objRequest_a, m_arrOperations));
			},
			// one tap selects; a double-click or double-tap puts it on the table
			cbOnClick: function(arrRow_a, strID_a)
			{
				var strID = strID_a || arrRow_a[0];
				var intNow = new Date().getTime();

				if ((m_objLastTap.id === strID) && (intNow - m_objLastTap.time < 400))
				{
					m_objLastTap = { id: '', time: 0 };
					useSetup(strID);
				}
				else
				{
					m_objLastTap = { id: strID, time: intNow };
				}
			},
			cbOnOperation: function(strOperation_a, arrRow_a, strSelectedID_a)
			{
				var strID = strSelectedID_a || (arrRow_a ? arrRow_a[0] : '');

				if (strOperation_a === 'use')
				{
					useSetup(strID);
				}
				else if (strOperation_a === 'rename')
				{
					renameSetup(strID);
				}
				else if (strOperation_a === 'delete')
				{
					api.tableSetups.remove(strID);
					refreshList();
					setStatus('Deleted ' + strID, false);
				}
			}
		});
		m_objList = m_objForm.getLister('LIST', 'ITEMS');

		setStatus((rows().length > 0) ? 'Double-tap a setup to use it' : 'No saved setups yet - save one in Table Setup', false);
	}

	function renderLister()
	{
		api.element('#' + m_strFormID, '.ge-formbody').html('<div style="width: 100%; height: 100%; display: flex; flex-direction: column; padding: 8px; gap: 6px; box-sizing: border-box;">' +
			'<div class="ge-tsstatus" style="flex: 0 0 auto; font-family: monospace; font-size: 12px; color: #9ad8ff;"></div>' +
			'<div class="' + getTargetClass() + '" style="flex: 1; min-height: 0; background: #fff; border-radius: 6px; padding: 6px; box-sizing: border-box;"></div></div>');
		showList();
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
		if (typeof window.localListData !== 'function')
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
	this.getList = function()
	{
		return m_objList;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.45, 760)), height: Math.round(Math.min((window.innerHeight || 768) * 0.6, 620)) };
	};

	this.Form_allowMultipleInstances = function()
	{
		return false;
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
		if (m_objList && api.isFunction(m_objList.resize))
		{
			m_objList.resize();
		}
	};

	this.FormTitle_onClick = function()
	{
	};
}
