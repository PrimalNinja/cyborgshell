// CSBundlesForm - the settings bundles in the space (csbundle-*.json) as a lister form (opened from Config).
// New bundle (CSBundleForm) saves chosen groups of this machine's settings; Deploy puts a bundle's settings onto this
// machine; Update saves it again from the settings as they are now; Delete removes it. Same files and format as
// csconfig on the command line (js/csbundles.js), so either can deploy what the other saved.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function CSBundlesForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_arrFields = [
		{ code: 'ID', caption: 'File', visible: false },
		{ code: 'NAME', caption: 'Bundle', visible: true, sortable: true },
		{ code: 'DESCRIPTION', caption: 'Description', visible: true, sortable: true },
		{ code: 'COUNT', caption: 'Settings', visible: true, sortable: true },
		{ code: 'SAVED', caption: 'Saved', visible: true, sortable: true }
	];
	var m_arrOperations = [
		{ code: 'deploy', caption: 'Deploy', requiresselection: true },
		{ code: 'update', caption: 'Update', requiresselection: true },
		{ code: 'delete', caption: 'Delete', requiresselection: true }
	];
	var m_arrBundles = [];
	var m_objList = null;
	var m_objForm = null;
	var m_blnClosed = false;
	var m_objLastTap = { id: '', time: 0 };

	function getTargetClass()
	{
		return 'ge-csbundles-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');
	}

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-csstatus').text(strText_a);
		}
	}

	function rows()
	{
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < m_arrBundles.length; intI++)
		{
			arrResult.push([m_arrBundles[intI].filename, m_arrBundles[intI].name, m_arrBundles[intI].description, m_arrBundles[intI].count, m_arrBundles[intI].saved]);
		}

		return arrResult;
	}

	function findBundle(strFilename_a)
	{
		var objResult = null;
		var intI = 0;

		for (intI = 0; intI < m_arrBundles.length; intI++)
		{
			if (m_arrBundles[intI].filename === strFilename_a)
			{
				objResult = m_arrBundles[intI];
			}
		}

		return objResult;
	}

	// the bundles read again; the same list keeps its search, sort and page
	function reload(strStatus_a)
	{
		window.csbundles.list(api, function(arrBundles_a)
		{
			if (!m_blnClosed)
			{
				m_arrBundles = arrBundles_a;
				if (m_objList)
				{
					m_objList.refresh();
				}
				else
				{
					showList();
				}
				setStatus(strStatus_a || ((m_arrBundles.length > 0) ? 'Double-tap a bundle to deploy it on this machine' : 'No bundles yet - press New bundle'), false);
			}
		});
	}

	function deployBundle(strFilename_a)
	{
		var objBundle = findBundle(strFilename_a);

		window.csbundles.deploy(api, strFilename_a, function(strError_a, intCount_a)
		{
			if (!m_blnClosed)
			{
				if (strError_a)
				{
					setStatus(strError_a, true);
				}
				else
				{
					setStatus('Deployed ' + (objBundle ? objBundle.name : strFilename_a) + ': ' + intCount_a + ' settings on this machine', false);
					if (api.isFunction(api.applyBackground))
					{
						api.applyBackground();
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
			// one tap selects; a double-click or double-tap deploys
			cbOnClick: function(arrRow_a, strID_a)
			{
				var strID = strID_a || arrRow_a[0];
				var intNow = new Date().getTime();

				if ((m_objLastTap.id === strID) && (intNow - m_objLastTap.time < 400))
				{
					m_objLastTap = { id: '', time: 0 };
					deployBundle(strID);
				}
				else
				{
					m_objLastTap = { id: strID, time: intNow };
				}
			},
			cbOnOperation: function(strOperation_a, arrRow_a, strSelectedID_a)
			{
				var strID = strSelectedID_a || (arrRow_a ? arrRow_a[0] : '');
				var objBundle = findBundle(strID);

				if (strOperation_a === 'deploy')
				{
					deployBundle(strID);
				}
				else if ((strOperation_a === 'update') && objBundle)
				{
					window.csbundles.update(api, objBundle, function(strError_a)
					{
						if (strError_a)
						{
							setStatus(strError_a, true);
						}
						else
						{
							reload('Updated ' + objBundle.name + ' from this machine\'s settings');
						}
					});
				}
				else if ((strOperation_a === 'delete') && objBundle)
				{
					api.dialogConfirm('Delete the bundle ' + objBundle.name + '?', function(blnYes_a)
					{
						if (blnYes_a && !m_blnClosed)
						{
							window.csbundles.remove(api, strID, function(strError_a)
							{
								if (strError_a)
								{
									setStatus(strError_a, true);
								}
								else
								{
									reload('Deleted ' + objBundle.name);
								}
							});
						}
					});
				}
			}
		});
		m_objList = m_objForm.getLister('LIST', 'ITEMS');

	}

	function newBundle()
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };

		api.openApplication('CSBundleForm', objOpener.orientation, objOpener.userID, {
			cbOnSaved: function(strName_a)
			{
				if (!m_blnClosed)
				{
					reload('Saved ' + strName_a);
				}
			}
		}, null);
	}

	function renderLister()
	{
		var strButton = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 14px; font-family: monospace; font-weight: bold;';

		api.element('#' + m_strFormID, '.ge-formbody').html('<div style="width: 100%; height: 100%; display: flex; flex-direction: column; padding: 8px; gap: 8px; box-sizing: border-box;">' +
			'<div style="display: flex; align-items: center; gap: 10px; flex: 0 0 auto;">' +
			'<button type="button" class="ge-csnew" style="' + strButton + '">New bundle</button>' +
			'<div class="ge-csstatus" style="font-family: monospace; font-size: 12px; color: #9ad8ff;"></div></div>' +
			'<div class="' + getTargetClass() + '" style="flex: 1; min-height: 0; background: #fff; border-radius: 6px; padding: 6px; box-sizing: border-box;"></div></div>');
		api.element('#' + m_strFormID, '.ge-csnew').on('click', newBundle);
		reload('');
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
		if ((typeof window.csbundles !== 'object') || !(window.csbundles.version >= 4))
		{
			arrScripts.push('space:csbundles.js');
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
	this.getBundles = function()
	{
		return m_arrBundles;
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
