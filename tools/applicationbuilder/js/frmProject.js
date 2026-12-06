// js/frmProject.js
// Project form: the designer project's name and contents, New / Open / Save (a .cdp.json download or upload),
// Reset to the built-in builder project, and - when the host has a space (CyborgDesktop) - Open from and
// Save to the space's files. The project is autosaved to the browser's local storage as it changes.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function frmProject(strFormID_a, objOS_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objOS_a;
	var m_objParameters = objParameters_a || {};
	var m_objStore = null;
	var m_objPersistence = null;
	var m_objFormRenderer = null;
	var m_arrSpaceFiles = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	// a button field of the layout bound to one of the form's operations
	function bindButton(strContainer_a, strField_a, strOperation_a)
	{
		m_objFormRenderer.getFieldElement(strContainer_a, strField_a).on('click', function()
		{
			onOperation(strOperation_a);
		});
	}

	function body()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	// the built-in project minus its sample application (USERSETTINGS and the MAIN menu's items): what every project needs
	function builderLayer()
	{
		var objTemplate = { types: {} };
		var objBuiltIn = window.g_objBuilderProject || { types: {} };
		var strType = '';
		var strCode = '';
		var objMain = null;
		var intI = 0;
		var intJ = 0;

		for (strType in objBuiltIn.types)
		{
			if (objBuiltIn.types.hasOwnProperty(strType) && (strType !== 'usersettings'))
			{
				objTemplate.types[strType] = {};

				for (strCode in objBuiltIn.types[strType])
				{
					if (objBuiltIn.types[strType].hasOwnProperty(strCode) && (strCode !== 'usersettings'))
					{
						objTemplate.types[strType][strCode] = JSON.parse(JSON.stringify(objBuiltIn.types[strType][strCode]));
					}
				}
			}
		}

		// the MAIN menu stays, emptied: the application's menu, for the designer to fill
		objMain = objTemplate.types.menulayout ? objTemplate.types.menulayout.main : null;

		if (objMain)
		{
			for (intI = 0; intI < objMain.sections.length; intI++)
			{
				if (objMain.sections[intI].visible !== false)
				{
					for (intJ = objMain.sections[intI].containers.length - 1; intJ >= 0; intJ--)
					{
						if (String(objMain.sections[intI].containers[intJ].name || '').toUpperCase() === 'MENUITEMS')
						{
							objMain.sections[intI].containers[intJ].children = [];
						}
						else
						{
							objMain.sections[intI].containers.splice(intJ, 1);
						}
					}
				}
			}
		}

		return objTemplate;
	}

	function contentData(objRequest_a)
	{
		return listRendererLocalData([{ code: 'ID', caption: 'Type', visible: false }, { code: 'TYPE', caption: 'Type', visible: true, sortable: false }, { code: 'COUNT', caption: 'Documents', visible: true, sortable: false }], contentRows(), objRequest_a, []);
	}

	// the project's contents as a lister's rows: each type and how many documents it holds, then the total
	function contentRows()
	{
		var arrTypes = m_objStore.getTypes();
		var arrRows = [];
		var intI = 0;
		var intTotal = 0;

		for (intI = 0; intI < arrTypes.length; intI++)
		{
			arrRows.push([arrTypes[intI].type, arrTypes[intI].type, arrTypes[intI].count]);
			intTotal += arrTypes[intI].count;
		}
		arrRows.push(['__total', 'Total', intTotal]);

		return arrRows;
	}

	function htmlEncode(strValue_a)
	{
		return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	}

	function onOperation(strOperation_a)
	{
		var strFilename = '';

		if (strOperation_a === 'CLOSE')
		{
			api.closeForm(m_strFormID);
		}
		else if (strOperation_a === 'NEW')
		{
			api.dialogPrompt('Name of the new project', 'myapp', function(strName_a)
			{
				if ((strName_a !== null) && (strName_a.length > 0))
				{
					api.dialogConfirm('Start a new project? The current one stays in any file you saved it to, but is replaced here.', function(blnYes_a)
					{
						if (blnYes_a)
						{
							// a new project starts with the builder layer (entities, layouts, listers, operations, the DEVELOPER menu)
							// so the DEVELOPER bar works from the first moment; the application layer is empty
							m_objStore.newProject(strName_a, builderLayer());
							projectChanged('New project ' + strName_a);
						}
					});
				}
			});
		}
		else if (strOperation_a === 'OPEN')
		{
			m_objPersistence.upload(function(blnLoaded_a, strMessage_a)
			{
				if (blnLoaded_a)
				{
					projectChanged('Loaded ' + m_objStore.getName());
				}
				else
				{
					setStatus(strMessage_a, true);
				}
			});
		}
		else if (strOperation_a === 'SAVE')
		{
			m_objPersistence.download();
			setStatus('Saved ' + m_objPersistence.fileName(), false);
		}
		else if (strOperation_a === 'RESET')
		{
			if (window.g_objBuilderProject)
			{
				api.dialogConfirm('Replace the current project with the built-in builder project?', function(blnYes_a)
				{
					if (blnYes_a)
					{
						m_objStore.setProject(window.g_objBuilderProject);
						m_objPersistence.saveLocal();
						projectChanged('Built-in builder project loaded');
					}
				});
			}
		}
		else if (strOperation_a === 'SAMPLE')
		{
			strFilename = String(m_objFormRenderer.getFieldValue('SAMPLES', 'SAMPLE') || '');

			if (window.g_objSampleProjects && window.g_objSampleProjects[strFilename])
			{
				api.dialogConfirm('Load the ' + strFilename + ' sample? The current project is replaced here (save it first if you want it).', function(blnYes_a)
				{
					if (blnYes_a)
					{
						m_objStore.setProject(window.g_objSampleProjects[strFilename]);
						m_objPersistence.saveLocal();
						projectChanged('Sample ' + strFilename + ' loaded');
					}
				});
			}
		}
		else if (strOperation_a === 'SPACEOPEN')
		{
			strFilename = String(m_objFormRenderer.getFieldValue('SPACE', 'FILE') || '');

			if (strFilename.length === 0)
			{
				setStatus('Choose a project file first', true);
			}
			else
			{
				m_objPersistence.loadSpace(strFilename, function(blnLoaded_a, strMessage_a)
				{
					if (blnLoaded_a)
					{
						projectChanged('Loaded ' + strFilename);
					}
					else
					{
						setStatus(strMessage_a, true);
					}
				});
			}
		}
		else if (strOperation_a === 'SPACESAVE')
		{
			m_objPersistence.saveSpace(function(blnSaved_a, strMessage_a)
			{
				if (blnSaved_a)
				{
					refreshAll();
					setStatus('Saved ' + m_objPersistence.fileName() + ' to the space', false);
				}
				else
				{
					setStatus(strMessage_a, true);
				}
			});
		}
		else if (strOperation_a === 'SPACEDELETE')
		{
			strFilename = String(m_objFormRenderer.getFieldValue('SPACE', 'FILE') || '');

			if (strFilename.length === 0)
			{
				setStatus('Choose a project file first', true);
			}
			else
			{
				api.dialogConfirm('Delete ' + strFilename + ' from the space?', function(blnYes_a)
				{
					if (blnYes_a)
					{
						m_objPersistence.removeSpace(strFilename, function(blnRemoved_a, strMessage_a)
						{
							if (blnRemoved_a)
							{
								refreshAll();
								setStatus('Deleted ' + strFilename, false);
							}
							else
							{
								setStatus(strMessage_a, true);
							}
						});
					}
				});
			}
		}
	}

	function projectChanged(strMessage_a)
	{
		refreshAll();
		setStatus(strMessage_a, false);

		if (api.isFunction(api.projectChanged))
		{
			api.projectChanged();
		}
	}

	// the space's project files, for the layout's list (read before the form is drawn)
	function readSpaceFiles(fnDone_a)
	{
		if (m_objPersistence.hasSpaceFiles())
		{
			m_objPersistence.listSpace(function(arrFiles_a)
			{
				m_arrSpaceFiles = arrFiles_a || [];
				fnDone_a();
			});
		}
		else
		{
			m_arrSpaceFiles = [];
			fnDone_a();
		}
	}

	// the whole form drawn again from the project as it is now
	function refreshAll()
	{
		renderHeader();
		readSpaceFiles(function()
		{
			renderForm();
		});
	}

	function renderForm()
	{
		var blnSpace = m_objPersistence.hasSpaceFiles();
		var arrSamples = sampleNames();
		var arrSampleOptions = [];
		var arrSpaceOptions = [];
		var arrChildren = [];
		var arrSections = [];
		var intI = 0;

		for (intI = 0; intI < arrSamples.length; intI++)
		{
			arrSampleOptions.push({ value: arrSamples[intI], description: arrSamples[intI] });
		}
		for (intI = 0; intI < m_arrSpaceFiles.length; intI++)
		{
			arrSpaceOptions.push({ value: m_arrSpaceFiles[intI], description: m_arrSpaceFiles[intI] });
		}

		// the formbuilder form: the project's name and description, where it is kept, the files (this computer, the
		// samples, the space) and what it holds (a lister); the status line at the bottom
		body().html('<div class="gs-form-root"><div class="gs-form-content ge-form-content ge-project-form" style="padding: 10px;"></div>' +
			'<div class="ge-project-status" style="flex: 0 0 auto; padding: 6px 10px; font-size: 0.9em; color: #2c3e50; min-height: 16px;"></div></div>');

		arrChildren = [
			{ id: 'field-project-name', type: 'textbox', name: 'NAME', caption: 'Project name', label: 'Project name', length: 60, container: false },
			{ id: 'field-project-description', type: 'multilinetextbox', name: 'DESCRIPTION', caption: 'Description', label: 'Description', lines: 2, container: false },
			{ id: 'field-project-host', type: 'textbox', name: 'HOST', caption: 'Kept', label: 'Kept', readonly: true, container: false },
			{ id: 'text-project-help', type: 'instructionaltext', name: 'HELP', caption: '', label: 'The project is autosaved to this browser\'s local storage. New starts another (the builder layer only), Open file and Save file move it as a file on this computer, Reset to built-in loads the builder\'s own project.', container: false }
		];
		arrSections.push({ id: 'section-project', caption: 'Project', containers: [
			{ id: 'container-project', type: 'verticalcontainer', name: 'PROJECT', caption: '', label: '', children: arrChildren },
			{ id: 'container-project-buttons', type: 'horizontalcontainer', name: 'PROJECT', caption: '', label: '', children: [
				{ id: 'field-project-new', type: 'button', name: 'NEW', caption: 'New', label: 'New', container: false },
				{ id: 'field-project-open', type: 'button', name: 'OPEN', caption: 'Open file', label: 'Open file', container: false },
				{ id: 'field-project-save', type: 'button', name: 'SAVE', caption: 'Save file', label: 'Save file', container: false },
				{ id: 'field-project-reset', type: 'button', name: 'RESET', caption: 'Reset to built-in', label: 'Reset to built-in', container: false }
			] }
		] });
		if (arrSamples.length > 0)
		{
			arrSections.push({ id: 'section-samples', caption: 'Samples', containers: [
				{ id: 'container-samples', type: 'verticalcontainer', name: 'SAMPLES', caption: '', label: '', children: [
					{ id: 'field-samples-sample', type: 'list', name: 'SAMPLE', caption: 'Sample', label: 'Sample project', options: arrSampleOptions, container: false },
					{ id: 'field-samples-load', type: 'button', name: 'LOAD', caption: 'Load sample', label: 'Load sample', container: false }
				] }
			] });
		}
		if (blnSpace)
		{
			arrSections.push({ id: 'section-space', caption: 'Space files', containers: [
				{ id: 'container-space', type: 'verticalcontainer', name: 'SPACE', caption: '', label: '', children: [
					{ id: 'field-space-file', type: 'list', name: 'FILE', caption: 'Project file', label: 'Project file in the space', options: arrSpaceOptions, container: false }
				] },
				{ id: 'container-space-buttons', type: 'horizontalcontainer', name: 'SPACE', caption: '', label: '', children: [
					{ id: 'field-space-open', type: 'button', name: 'OPEN', caption: 'Open', label: 'Open', container: false },
					{ id: 'field-space-delete', type: 'button', name: 'DELETE', caption: 'Delete', label: 'Delete', container: false },
					{ id: 'field-space-save', type: 'button', name: 'SAVE', caption: 'Save to space', label: 'Save to space', container: false }
				] }
			] });
		}
		arrSections.push({ id: 'section-contents', caption: 'Contents', containers: [{ id: 'container-contents', type: 'verticalcontainer', name: 'CONTENTS', caption: '', label: '', children: [
			{ id: 'field-contents-items', type: 'lister', name: 'ITEMS', caption: '', label: '', container: false, height: 220, listtype: 'LIST', flow: 'PAGED', allowsearch: false,
				initialData: contentData(null),
				cbLoadData: function(objRequest_a, cb_a)
				{
					cb_a(contentData(objRequest_a));
				} }
		] }] });

		m_objFormRenderer = new formRenderer(api, m_strFormID, { readonly: false, target: 'ge-project-form', layoutSections: arrSections });
		m_objFormRenderer.setData({ PROJECT__NAME: m_objStore.getName(), PROJECT__DESCRIPTION: m_objStore.getDescription(), PROJECT__HOST: (api.host || 'standalone') + ' - autosaved to this browser\'s local storage; file name ' + m_objPersistence.fileName() });

		m_objFormRenderer.getFieldElement('PROJECT', 'NAME').on('change', function()
		{
			m_objStore.setName(api.element(this).val());
			renderHeader();
			m_objFormRenderer.setFieldValue('PROJECT', 'HOST', (api.host || 'standalone') + ' - autosaved to this browser\'s local storage; file name ' + m_objPersistence.fileName());
		});
		m_objFormRenderer.getFieldElement('PROJECT', 'DESCRIPTION').on('change', function()
		{
			m_objStore.setDescription(api.element(this).val());
		});
		bindButton('PROJECT', 'NEW', 'NEW');
		bindButton('PROJECT', 'OPEN', 'OPEN');
		bindButton('PROJECT', 'SAVE', 'SAVE');
		bindButton('PROJECT', 'RESET', 'RESET');
		bindButton('SAMPLES', 'LOAD', 'SAMPLE');
		bindButton('SPACE', 'OPEN', 'SPACEOPEN');
		bindButton('SPACE', 'DELETE', 'SPACEDELETE');
		bindButton('SPACE', 'SAVE', 'SPACESAVE');
	}

	function renderHeader()
	{
		api.setFormTitle(m_strFormID, 'Project: ' + m_objStore.getName());
	}

	function sampleNames()
	{
		var arrResult = [];
		var strName = '';

		if (window.g_objSampleProjects)
		{
			for (strName in window.g_objSampleProjects)
			{
				if (window.g_objSampleProjects.hasOwnProperty(strName))
				{
					arrResult.push(strName);
				}
			}
		}

		return arrResult.sort();
	}

	// errors are the host's dialog; the rest goes on the status line
	function setStatus(strMessage_a, blnError_a)
	{
		if (blnError_a && api.isFunction(api.dialogAlert))
		{
			api.dialogAlert(strMessage_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-project-status').text(strMessage_a || '');
		}
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		return false;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.min(640, Math.floor(intScreenWidth * 0.6)), height: Math.min(620, Math.floor(intScreenHeight * 0.8)) };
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
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a)
	{
	};

	this.Form_onFocus = function(objParameters_a)
	{
		if (m_objStore !== null)
		{
			refreshAll();
		}
	};

	this.Form_onLoad = function()
	{
		m_objStore = api.store();
		m_objPersistence = api.project();
		refreshAll();
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
