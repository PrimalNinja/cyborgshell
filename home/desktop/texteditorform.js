// TextEditorForm - a text editor window for CyborgDesktop: a formbuilder form whose layout is a fileselecter (the file
// name, Load beside it - the space's files to choose from when nothing is typed) over a texteditor field filling the
// window (formRenderer's texteditor datatype on CyborgDesigner's textEditor component); New and Commit to Disk at the
// bottom. Files load and save through the desktop API, which goes to CyborgShell's normal load and save (the JSON
// interface), so they live in the shell's current space - a project, for instance. Code files (by extension) get
// line numbers and the status bar. The reader (parameters { reader: true, filename }) is the document alone, read only.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function TextEditorForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_URLTEXTEDITOR = 'space:textEditor.js';
	var m_blnReader = !!m_objParameters.reader;		// the reader: a file shown read only, no file buttons (exhibit instructions)
	var m_objCodeLanguages = { js: 'javascript', json: 'json', html: 'html', htm: 'html', css: 'css', py: 'python', sql: 'sql', xfrm: 'javascript', prj: 'json' };

	var m_objFormRenderer = null;
	var m_objEditor = null;
	var m_strFilename = '';
	var m_strSaved = '';			// the text as last loaded or saved (to know what's changed)
	var m_blnClosed = false;
	var m_fnKeyDown = null;

	// Load, beside the file name: the name typed is loaded; with nothing typed, the space's files to choose from
	function browse(strFieldClass_a, strClasses_a, fnSet_a)
	{
		if (filename().length === 0)
		{
			showChooser();
		}
		else
		{
			loadFile();
		}

		return '';
	}

	function buildForm()
	{
		var strButton = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 12px; font-family: monospace; font-weight: bold;';

		getBody().html('<div class="ge-texteditorform" style="position: relative; display: flex; flex-direction: column; height: 100%; padding: 8px 10px; gap: 6px; box-sizing: border-box;">' +
			'<div class="ge-teform" style="flex: 1; min-height: 0; overflow: hidden; background: #fff; border-radius: 6px; padding: 4px; box-sizing: border-box;' + (m_blnReader ? ' font-size: 1.25em;' : '') + '"></div>' +
			(m_blnReader ? '' : '<div class="gb-toolbar" style="display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; flex: 0 0 auto;">' +
			'<button type="button" class="ge-tenew" style="' + strButton + '">New</button>' +
			'<button type="button" class="ge-tesave" style="' + strButton + '">Commit to Disk</button></div>') + '</div>');

		api.element('#' + m_strFormID, '.ge-tenew').on('click', newFile);
		api.element('#' + m_strFormID, '.ge-tesave').on('click', saveFile);

		// Ctrl+S (or Cmd+S) saves, while this window is the one being typed in
		m_fnKeyDown = function(objEvent_a)
		{
			var objWindow = document.getElementById(m_strFormID);

			if ((objEvent_a.ctrlKey || objEvent_a.metaKey) && ((objEvent_a.key === 's') || (objEvent_a.key === 'S')) && objWindow && objWindow.contains(document.activeElement))
			{
				objEvent_a.preventDefault();
				saveFile();
			}
		};
		document.addEventListener('keydown', m_fnKeyDown);

		if (m_objParameters.filename)
		{
			m_strFilename = String(m_objParameters.filename);
			createEditor('');
			loadFile();
		}
		else
		{
			createEditor('');
		}
	}

	// a fresh form for this text (the file's kind decides the editor's mode, so the whole form is made again for it)
	function createEditor(strText_a)
	{
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: layout(strText_a), readonly: false, fill: true, target: 'ge-teform', cbOnBrowse: browse });
		// (formRenderer draws itself when made)
		m_objEditor = m_objFormRenderer.getEditor('FILE', 'DOCUMENT');
		if (!m_blnReader)
		{
			m_objFormRenderer.setFieldValue('FILE', 'FILENAME', m_strFilename);
			// Enter in the file name loads it
			m_objFormRenderer.getFieldElement('FILE', 'FILENAME').on('keydown', function(objEvent_a)
			{
				if (objEvent_a.key === 'Enter')
				{
					loadFile();
				}
			});
		}
		m_strSaved = strText_a;
		// after the component has bound itself (it does so a moment after rendering)
		setTimeout(fitEditor, 0);
	}

	function extensionOf(strFilename_a)
	{
		var intDot = strFilename_a.lastIndexOf('.');

		return (intDot >= 0) ? strFilename_a.substring(intDot + 1).toLowerCase() : '';
	}

	function filename()
	{
		return (m_objFormRenderer && !m_blnReader) ? String(m_objFormRenderer.getFieldValue('FILE', 'FILENAME') || '').trim() : m_strFilename;
	}

	// the text area fills the window: the document area's height, less the component's toolbar and status bar
	function fitEditor()
	{
		var objDocument = api.element('#' + m_strFormID, '.ge-field-FILE__DOCUMENT')[0];
		var objContainer = objDocument ? objDocument.querySelector('.ge-texteditor-container') : null;
		var objText = objDocument ? objDocument.querySelector('.ge-texteditor-code, .ge-texteditor-textarea') : null;
		var objWrapper = objDocument ? objDocument.querySelector('.ge-texteditor-code-wrapper') : null;
		var objGutter = objDocument ? objDocument.querySelector('.ge-texteditor-code-gutter') : null;
		var objEditorPart = null;
		var intOthers = 0;
		var intHeight = 0;
		var intI = 0;

		if (objDocument && objContainer && objText)
		{
			objEditorPart = objWrapper || objText;
			for (intI = 0; intI < objContainer.children.length; intI++)
			{
				if (objContainer.children[intI] !== objEditorPart)
				{
					intOthers += objContainer.children[intI].offsetHeight + 8;
				}
			}
			intHeight = Math.max(80, objDocument.clientHeight - 4 - intOthers);
			objText.style.height = intHeight + 'px';
			objText.style.resize = 'none';
			if (objWrapper)
			{
				objWrapper.style.height = intHeight + 'px';
			}
			if (objGutter)
			{
				objGutter.style.height = intHeight + 'px';
			}
		}
	}

	function getBody()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function isDirty()
	{
		return (m_objEditor !== null) && (m_objEditor.getValue() !== m_strSaved);
	}

	// the layout for this file: the file name (a fileselecter, Load beside it) and the document - code (by the file's
	// extension) with line numbers, anything else plain; the reader has the document alone
	function layout(strText_a)
	{
		var strLanguage = m_objCodeLanguages[extensionOf(m_strFilename)] || '';
		var arrChildren = [];

		if (!m_blnReader)
		{
			arrChildren.push({ id: 'field-texteditor-filename', type: 'fileselecter', caption: 'File', label: 'File', name: 'FILENAME', buttoncaption: 'Load', placeholder: 'filename (or leave it empty and press Load to choose)', container: false });
		}
		arrChildren.push({ id: 'field-texteditor-document', type: 'texteditor', caption: '', label: '', name: 'DOCUMENT', container: false, value: strText_a,
			mode: (strLanguage && !m_blnReader) ? 'CODE' : 'TEXTAREA', language: strLanguage || 'javascript', readonly: m_blnReader, lines: 22, showstatus: true, showlinenumbers: true,
			placeholder: m_blnReader ? '' : 'Type here, or load a file...' });

		return [{ id: 'section-texteditor', caption: '', containers: [{ id: 'container-texteditor', type: 'verticalcontainer', caption: '', name: 'FILE', label: '', children: arrChildren }] }];
	}

	// the editor component, listRenderer and the file chooser, whichever the page hasn't got yet
	function loadComponent(fnDone_a)
	{
		var arrScripts = [];
		var intI = 0;

		if (typeof window.formRenderer !== 'function')
		{
			arrScripts.push((window.g_strJSDir || 'js/') + 'formRenderer.js');
		}
		if (typeof window.textEditor !== 'function')
		{
			arrScripts.push(m_URLTEXTEDITOR);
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
							getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>');
						}
					});
				}
				else
				{
					$.ajax(
					{
						url: arrScripts[intI],
						dataType: 'script',
						cache: true,
						success: function()
						{
							intI++;
							next();
						},
						error: function()
						{
							getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>');
						}
					});
				}
			}
			else
			{
				fnDone_a();
			}
		}

		next();
	}

	function loadFile()
	{
		var strFilename = filename();

		if (strFilename.length === 0)
		{
			setStatus('Type a filename to load', true);
		}
		else
		{
			setStatus('Loading ' + strFilename + '...', false);
			api.loadFile(strFilename, function(objResponse_a)
			{
				if (!m_blnClosed)
				{
					if (objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0))
					{
						setStatus(objResponse_a.error, true);
					}
					else
					{
						m_strFilename = strFilename;
						createEditor((objResponse_a && (objResponse_a.content !== undefined)) ? String(objResponse_a.content) : '');
						setTitle();
						setStatus('Loaded ' + strFilename, false);
					}
				}
			});
		}
	}

	function newFile()
	{
		m_strFilename = '';
		createEditor('');
		setTitle();
		setStatus('New file', false);
	}

	function saveFile()
	{
		var strFilename = filename();
		var strText = m_objEditor ? m_objEditor.getValue() : '';

		if (strFilename.length === 0)
		{
			setStatus('Type a filename to save as', true);
		}
		else
		{
			setStatus('Saving ' + strFilename + '...', false);
			api.saveFile(strFilename, strText, function(objResponse_a)
			{
				if (!m_blnClosed)
				{
					if (objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0))
					{
						setStatus(objResponse_a.error, true);
					}
					else
					{
						// a new extension changes how it's shown (code or plain): the editor is made again for it
						if (extensionOf(strFilename) !== extensionOf(m_strFilename))
						{
							m_strFilename = strFilename;
							createEditor(strText);
						}
						m_strFilename = strFilename;
						m_strSaved = strText;
						setTitle();
						setStatus('Saved ' + strFilename, false);
					}
				}
			});
		}
	}

	// errors are the desktop's dialog; progress isn't reported (the window's title names the file, the editor's own
	// status bar counts it) - no text outside the document
	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a)
		{
			api.dialogAlert(strText_a);
		}
	}

	function setTitle()
	{
		if (api.isFunction(api.setFormTitle))
		{
			api.setFormTitle(m_strFormID, 'Text Editor' + (m_strFilename ? ' - ' + m_strFilename : ''));
		}
	}

	// the space's files in a lister form of its own (FileListerForm); the one chosen is loaded here
	function showChooser()
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };

		if (api.isFunction(api.openApplication))
		{
			api.openApplication('FileListerForm', objOpener.orientation, objOpener.userID, {
				cbOnChoose: function(strFilename_a)
				{
					if (!m_blnClosed)
					{
						m_objFormRenderer.setFieldValue('FILE', 'FILENAME', strFilename_a);
						loadFile();
					}
				}
			}, null);
		}
	}

	// for tests
	this.getEditor = function()
	{
		return m_objEditor;
	};

	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	// ================================================================================================
	// FORM EVENTS

	this.Form_allowMultipleInstances = function()
	{
		return true;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	this.Form_isDirty = function()
	{
		return !m_blnReader && isDirty();
	};

	this.Form_onBeforeClose = function()
	{
		m_blnClosed = true;
		if (m_fnKeyDown)
		{
			document.removeEventListener('keydown', m_fnKeyDown);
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
	};

	this.Form_onLoad = function()
	{
		loadComponent(function()
		{
			if (!m_blnClosed)
			{
				buildForm();
				setTitle();
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		fitEditor();
	};

	// for tests
	this.fitEditor = function()
	{
		fitEditor();
	};

	this.FormTitle_onClick = function()
	{
	};
}
