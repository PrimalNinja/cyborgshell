// packagesform.js
// PackagesForm - the developer's packages: what is in NON-PRODUCTION (n:, developers only) and what is in
// PRODUCTION (p:, everyone), both runnable from here. A formbuilder form of two sections, each a lister with its
// own toolbar: non-production has Upload (a zip or a .cdpkg.json into n:), Run, Deploy (copies it to p:), Delete
// (from n:), Archive (downloads it as a zip); production has Run, Remove (out of p:, n: keeps it), Archive. Several
// versions of an application may sit in either; a package is one file, <code>-<version>.cdpkg.json, so the volume
// listing is the catalogue.
// Developers are, for now, whoever has the Application Builder; the tile for this form is shown to them only.
// (c) 2026 Cyborg Unicorn Pty Ltd.
function PackagesForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_arrDev = [];
	var m_arrProd = [];
	var m_objSelected = null;
	var m_objFormRenderer = null;

	var PACKAGE_SUFFIX = '.cdpkg.json';

	// ============================================================
	// PRIVATE
	// ============================================================

	// the desktop's launcher lists the production applications: tell it they changed
	function applicationsChanged()
	{
		if (typeof window.g_fnCyborgDesktopRefreshApplications === 'function')
		{
			window.g_fnCyborgDesktopRefreshApplications();
		}
	}

	function body()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	// a version's parts as numbers, for sorting newest first
	function compareVersions(strA_a, strB_a)
	{
		var arrA = String(strA_a).split('.');
		var arrB = String(strB_a).split('.');
		var intI = 0;
		var intResult = 0;
		var intA = 0;
		var intB = 0;

		for (intI = 0; (intI < Math.max(arrA.length, arrB.length)) && (intResult === 0); intI++)
		{
			intA = parseInt(arrA[intI] || '0', 10);
			intB = parseInt(arrB[intI] || '0', 10);
			intA = isNaN(intA) ? 0 : intA;
			intB = isNaN(intB) ? 0 : intB;
			intResult = intB - intA;
		}

		return intResult;
	}

	function download(strFilename_a, objBlob_a)
	{
		var strURL = window.URL.createObjectURL(objBlob_a);
		var objLink = document.createElement('a');

		objLink.href = strURL;
		objLink.download = strFilename_a;
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
		window.setTimeout(function()
		{
			window.URL.revokeObjectURL(strURL);
		}, 1000);
	}

	function hasFile(arrPackages_a, strFile_a)
	{
		var blnResult = false;
		var intI = 0;

		for (intI = 0; intI < arrPackages_a.length; intI++)
		{
			if (arrPackages_a[intI].file === strFile_a)
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	function inProduction(objPackage_a)
	{
		var blnResult = false;
		var intI = 0;

		for (intI = 0; intI < m_arrProd.length; intI++)
		{
			if (m_arrProd[intI].file === objPackage_a.file)
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	// a package's text into n: after a check that it is one
	function installPackageText(strText_a, strSuggestedName_a, cb_a)
	{
		var objPackage = null;
		var strName = '';

		try
		{
			objPackage = JSON.parse(strText_a);
		}
		catch (e)
		{
			objPackage = null;
		}

		if (!objPackage || (objPackage.format !== 'cdpkg') || !objPackage.app || !objPackage.app.code)
		{
			cb_a(false, (strSuggestedName_a || 'the file') + ' is not an application package');
		}
		else
		{
			strName = String(objPackage.app.code).toLowerCase().replace(/[^a-z0-9_]/g, '') + '-' + String(objPackage.app.version || '1').replace(/[^0-9a-zA-Z.]/g, '') + PACKAGE_SUFFIX;
			api.saveFile('n:' + strName, strText_a, function(objResponse_a)
			{
				if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0))
				{
					cb_a(true, 'Uploaded ' + strName + ' into non-production');
				}
				else
				{
					cb_a(false, 'Could not save ' + strName + (objResponse_a && objResponse_a.error ? ': ' + objResponse_a.error : ''));
				}
			});
		}
	}

	function isPackageName(strName_a)
	{
		var strName = String(strName_a || '').toLowerCase();

		return (strName.length > PACKAGE_SUFFIX.length) && (strName.indexOf(PACKAGE_SUFFIX) === strName.length - PACKAGE_SUFFIX.length);
	}

	function layout()
	{
		return [
			{ id: 'section-packages-dev', caption: 'NON-PRODUCTION - developers only', collapsible: true, containers: [{ id: 'container-packages-dev', type: 'verticalcontainer', name: 'PACKAGES', caption: '', label: '', children: [listerField('dev')] }] },
			{ id: 'section-packages-prod', caption: 'PRODUCTION - everyone can run these', collapsible: true, containers: [{ id: 'container-packages-prod', type: 'verticalcontainer', name: 'PACKAGES', caption: '', label: '', children: [listerField('prod')] }] }
		];
	}

	// one environment's packages as a lister's data: [file, application, version, in the other environment?]
	function listerData(strEnvironment_a, objRequest_a)
	{
		var blnProd = (strEnvironment_a === 'prod');
		var arrPackages = blnProd ? m_arrProd : m_arrDev;
		var arrRows = [];
		var intI = 0;
		var arrFields = [
			{ code: 'FILE', caption: 'File', visible: false },
			{ code: 'CODE', caption: 'Application', visible: true, sortable: true },
			{ code: 'VERSION', caption: 'Version', visible: true, sortable: true },
			{ code: 'OTHER', caption: blnProd ? 'Also in non-production' : 'In production', visible: true, sortable: true }
		];
		var arrOperations = blnProd ? [
			{ code: 'RUN', caption: 'Run', requiresselection: true },
			{ code: 'REMOVE', caption: 'Remove from production', requiresselection: true },
			{ code: 'ARCHIVE', caption: 'Archive (zip)', requiresselection: true }
		] : [
			{ code: 'UPLOAD', caption: 'Upload', requiresselection: false },
			{ code: 'RUN', caption: 'Run', requiresselection: true },
			{ code: 'DEPLOY', caption: 'Deploy to production', requiresselection: true },
			{ code: 'DELETE', caption: 'Delete', requiresselection: true },
			{ code: 'ARCHIVE', caption: 'Archive (zip)', requiresselection: true }
		];

		for (intI = 0; intI < arrPackages.length; intI++)
		{
			arrRows.push([arrPackages[intI].file, arrPackages[intI].code, arrPackages[intI].version, (blnProd ? hasFile(m_arrDev, arrPackages[intI].file) : inProduction(arrPackages[intI])) ? 'yes' : 'no']);
		}

		return window.localListData(arrFields, arrRows, objRequest_a, arrOperations);
	}

	// a lister field for one environment: its rows from the volume listing, its toolbar the environment's operations
	function listerField(strEnvironment_a)
	{
		return { id: 'field-packages-' + strEnvironment_a, type: 'lister', name: strEnvironment_a.toUpperCase(), caption: '', label: '', container: false, height: 230, listtype: 'LIST', flow: 'PAGED', allowsearch: true,
			defaultorder: [{ fieldname: 'CODE', ascending: true }, { fieldname: 'VERSION', ascending: true }],
			initialData: listerData(strEnvironment_a, null),
			cbLoadData: function(objRequest_a, cb_a)
			{
				cb_a(listerData(strEnvironment_a, objRequest_a));
			},
			cbOnClick: function(arrRow_a, strID_a)
			{
				m_objSelected = selected(strEnvironment_a, strID_a || arrRow_a[0]);
			},
			cbOnOperation: function(strOperation_a, arrRow_a, strID_a)
			{
				m_objSelected = (arrRow_a || strID_a) ? selected(strEnvironment_a, strID_a || arrRow_a[0]) : null;
				onOperation(strOperation_a);
			} };
	}

	function loadLists(cbDone_a)
	{
		api.listFiles('n:*' + PACKAGE_SUFFIX, function(arrDev_a)
		{
			var intI = 0;

			m_arrDev = [];

			for (intI = 0; intI < (arrDev_a || []).length; intI++)
			{
				if (arrDev_a[intI] && isPackageName(arrDev_a[intI].filename))
				{
					m_arrDev.push(parseName(arrDev_a[intI].filename));
				}
			}

			sortPackages(m_arrDev);

			api.listFiles('p:*' + PACKAGE_SUFFIX, function(arrProd_a)
			{
				var intJ = 0;

				m_arrProd = [];

				for (intJ = 0; intJ < (arrProd_a || []).length; intJ++)
				{
					if (arrProd_a[intJ] && isPackageName(arrProd_a[intJ].filename))
					{
						m_arrProd.push(parseName(arrProd_a[intJ].filename));
					}
				}

				sortPackages(m_arrProd);
				cbDone_a();
			});
		});
	}

	// formRenderer, listRenderer and localListData (fileChooser.js), whichever the page hasn't got yet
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
							body().html('<div style="padding: 40px; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>');
						}
					});
				}
				else
				{
					$.ajax({ url: arrScripts[intI], dataType: 'script', cache: true,
						success: function() { intI++; next(); },
						error: function() { body().html('<div style="padding: 40px; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>'); } });
				}
			}
			else
			{
				fnDone_a();
			}
		}

		next();
	}

	function loadZipStore(cbDone_a)
	{
		if (typeof window.zipStore === 'function')
		{
			cbDone_a();
		}
		else
		{
			api.loadFile('zipstore.js', function(objResponse_a)
			{
				if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
				{
					$.globalEval(objResponse_a.content);
				}

				cbDone_a();
			});
		}
	}

	function onOperation(strOperation_a)
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };
		var strFile = '';

		if (strOperation_a === 'REFRESH')
		{
			refresh('');
		}
		else if (strOperation_a === 'UPLOAD')
		{
			upload();
		}
		else if (m_objSelected === null)
		{
			setStatus('Select a package first', true);
		}
		else if (strOperation_a === 'RUN')
		{
			api.openApplication('CyborgAppForm', objOpener.orientation, objOpener.userID, { 'package': volumeFile(m_objSelected) }, function(objApplication_a, strError_a)
			{
				if (!objApplication_a)
				{
					setStatus('Could not run: ' + (strError_a || ''), true);
				}
			});
		}
		else if (strOperation_a === 'DEPLOY')
		{
			strFile = m_objSelected.pkg.file;
			api.dialogConfirm('Deploy ' + m_objSelected.pkg.code + ' v' + m_objSelected.pkg.version + ' to PRODUCTION? Everyone will be able to run it.', function(blnYes_a)
			{
				if (blnYes_a)
				{
					api.loadFile('n:' + strFile, function(objResponse_a)
					{
						if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
						{
							api.saveFile('p:' + strFile, objResponse_a.content, function(objSave_a)
							{
								if (objSave_a && (!objSave_a.error || objSave_a.error.length === 0))
								{
									refresh('Deployed ' + strFile + ' to production');
									applicationsChanged();
								}
								else
								{
									setStatus('Deploy failed' + (objSave_a && objSave_a.error ? ': ' + objSave_a.error : ''), true);
								}
							});
						}
						else
						{
							setStatus('Could not read ' + strFile, true);
						}
					});
				}
			});
		}
		else if (strOperation_a === 'REMOVE')
		{
			strFile = m_objSelected.pkg.file;
			api.dialogConfirm('Remove ' + m_objSelected.pkg.code + ' v' + m_objSelected.pkg.version + ' from PRODUCTION? It stays in non-production if it is there.', function(blnYes_a)
			{
				if (blnYes_a)
				{
					api.deleteFile('p:' + strFile, function(objResponse_a)
					{
						if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0))
						{
							refresh('Removed ' + strFile + ' from production');
							applicationsChanged();
						}
						else
						{
							setStatus('Remove failed' + (objResponse_a && objResponse_a.error ? ': ' + objResponse_a.error : ''), true);
						}
					});
				}
			});
		}
		else if (strOperation_a === 'DELETE')
		{
			strFile = m_objSelected.pkg.file;
			api.dialogConfirm('Delete ' + m_objSelected.pkg.code + ' v' + m_objSelected.pkg.version + ' from non-production? This cannot be undone (archive it first if in doubt).', function(blnYes_a)
			{
				if (blnYes_a)
				{
					api.deleteFile('n:' + strFile, function(objResponse_a)
					{
						if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0))
						{
							refresh('Deleted ' + strFile);
						}
						else
						{
							setStatus('Delete failed' + (objResponse_a && objResponse_a.error ? ': ' + objResponse_a.error : ''), true);
						}
					});
				}
			});
		}
		else if (strOperation_a === 'ARCHIVE')
		{
			strFile = m_objSelected.pkg.file;
			api.loadFile(volumeFile(m_objSelected), function(objResponse_a)
			{
				var objZip = null;

				if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
				{
					objZip = new zipStore();
					objZip.add(strFile, objResponse_a.content);
					download(strFile.replace(/\.cdpkg\.json$/i, '') + '.cdpkg.zip', objZip.toBlob());
					setStatus('Archived ' + strFile, false);
				}
				else
				{
					setStatus('Could not read ' + strFile, true);
				}
			});
		}
	}

	// <code>-<version>.cdpkg.json -> { file, code, version }
	function parseName(strFilename_a)
	{
		var strBase = String(strFilename_a).substring(0, String(strFilename_a).length - PACKAGE_SUFFIX.length);
		var intDash = strBase.lastIndexOf('-');
		var objResult = { file: strFilename_a, code: strBase, version: '' };

		if (intDash > 0)
		{
			objResult.code = strBase.substring(0, intDash);
			objResult.version = strBase.substring(intDash + 1);
		}

		return objResult;
	}

	function refresh(strMessage_a)
	{
		m_objSelected = null;
		loadLists(function()
		{
			render();
			setStatus(strMessage_a || '', false);
		});
	}

	function render()
	{
		body().html('<div style="height: 100%; display: flex; flex-direction: column; gap: 6px; padding: 8px; box-sizing: border-box;">' +
			'<div class="ge-pkg-form" style="flex: 1; min-height: 0; overflow: auto; background: #fff; border-radius: 6px; padding: 4px; box-sizing: border-box;"></div>' +
			'<div class="ge-pkg-status" style="font-family: monospace; font-size: 12px; color: #FFD700; min-height: 16px; flex: 0 0 auto;"></div></div>');
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: layout(), readonly: false, target: 'ge-pkg-form' });
		// (formRenderer draws itself when made)
	}

	function selected(strEnvironment_a, strFile_a)
	{
		var arrPackages = (strEnvironment_a === 'prod') ? m_arrProd : m_arrDev;
		var objResult = null;
		var intI = 0;

		for (intI = 0; intI < arrPackages.length; intI++)
		{
			if ((objResult === null) && (arrPackages[intI].file === strFile_a))
			{
				objResult = { environment: strEnvironment_a, pkg: arrPackages[intI] };
			}
		}

		return objResult;
	}

	// errors are the desktop's dialog; the rest goes on the status line
	function setStatus(strMessage_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strMessage_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-pkg-status').text(strMessage_a || '');
		}
	}

	function sortPackages(arrPackages_a)
	{
		arrPackages_a.sort(function(objA_a, objB_a)
		{
			var intResult = objA_a.code.localeCompare(objB_a.code);

			if (intResult === 0)
			{
				intResult = compareVersions(objA_a.version, objB_a.version);
			}

			return intResult;
		});
	}

	function text(strValue_a)
	{
		return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	function upload()
	{
		var objInput = document.createElement('input');

		objInput.type = 'file';
		objInput.accept = '.zip,.json,application/zip,application/json';
		objInput.style.display = 'none';

		objInput.onchange = function()
		{
			var objFile = (objInput.files && objInput.files.length > 0) ? objInput.files[0] : null;
			var objReader = new FileReader();

			if (objFile !== null)
			{
				if (/\.zip$/i.test(objFile.name))
				{
					objReader.onload = function()
					{
						zipStore.read(objReader.result, function(arrEntries_a)
						{
							var intI = 0;
							var objEntry = null;

							for (intI = 0; intI < arrEntries_a.length; intI++)
							{
								if ((objEntry === null) && isPackageName(arrEntries_a[intI].name.replace(/^.*\//, '')))
								{
									objEntry = arrEntries_a[intI];
								}
							}

							if (objEntry === null)
							{
								setStatus(objFile.name + ' holds no application package', true);
							}
							else
							{
								installPackageText(objEntry.text, objEntry.name, function(blnOK_a, strMessage_a)
								{
									if (blnOK_a)
									{
										refresh(strMessage_a);
									}
									else
									{
										setStatus(strMessage_a, true);
									}
								});
							}
						});
					};
					objReader.readAsArrayBuffer(objFile);
				}
				else
				{
					objReader.onload = function()
					{
						installPackageText(String(objReader.result || ''), objFile.name, function(blnOK_a, strMessage_a)
						{
							if (blnOK_a)
							{
								refresh(strMessage_a);
							}
							else
							{
								setStatus(strMessage_a, true);
							}
						});
					};
					objReader.readAsText(objFile);
				}
			}

			document.body.removeChild(objInput);
		};

		document.body.appendChild(objInput);
		objInput.click();
	}

	function volumeFile(objSelected_a)
	{
		return ((objSelected_a.environment === 'prod') ? 'p:' : 'n:') + objSelected_a.pkg.file;
	}

	// ============================================================
	// FORM EVENTS
	// ============================================================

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
	};

	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
		if (strMessage_a === 'packageschanged')
		{
			refresh('');
		}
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

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.7, 900)), height: Math.round(Math.min((window.innerHeight || 768) * 0.85, 760)) };
	};

	this.Form_onLoad = function()
	{
		body().html('<div style="padding: 20px; color: yellow; font-family: monospace;">Loading packages\u2026</div>');
		loadScripts(function()
		{
			loadZipStore(function()
			{
				refresh('');
			});
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		if (m_objFormRenderer !== null)
		{
			m_objFormRenderer.resize();
		}
	};

	this.FormTitle_onClick = function()
	{
	};
}
