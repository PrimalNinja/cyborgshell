// textedit.js - a full-screen text editor for CyborgShell, on CyborgDesigner's textEditor component (the same one
// the desktop's Text Editor uses), for machines without CyborgDesktop. Files load and save through the shell's normal
// load and save, in the current space; Open lists the space's files to choose from.
//     run textedit.js              run textedit.js notes.txt
// Kept to plain layout (no newer CSS) so older browsers manage it.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function textedit()
{
	var m_URLTEXTEDITOR = 'space:textEditor.js';
	var m_objCodeLanguages = { js: 'javascript', json: 'json', html: 'html', htm: 'html', css: 'css', py: 'python', sql: 'sql', xfrm: 'javascript', prj: 'json' };
	var m_strID = 'ge-textedit-' + new Date().getTime();
	var m_objScreen = null;
	var m_objEditor = null;
	var m_strFilename = '';
	var m_fnKeyDown = null;
	var m_fnResize = null;
	var m_objChooser = null;
	var m_objAdapter = {
		element: function(varScope_a, strElement_a)
		{
			return (strElement_a === undefined) ? $(varScope_a) : $(strElement_a, varScope_a);
		},
		isFunction: function(fn_a)
		{
			return (typeof fn_a === 'function');
		},
		listFiles: function(strPattern_a, cb_a)
		{
			api.listFiles(strPattern_a, cb_a);
		},
		toolbarFit: function(strFormID_a)
		{
			api.toolbarFit(strFormID_a);
		}
	};

	function find(strSelector_a)
	{
		return $('#' + m_strID).find(strSelector_a);
	}

	function setStatus(strText_a, blnError_a)
	{
		find('.ge-txstatus').text(strText_a).css('color', blnError_a ? '#ff6b6b' : '#9ad8ff');
	}

	function extensionOf(strFilename_a)
	{
		var intDot = strFilename_a.lastIndexOf('.');

		return (intDot >= 0) ? strFilename_a.substring(intDot + 1).toLowerCase() : '';
	}

	function fitEditor()
	{
		var objDocument = find('.ge-txdocument')[0];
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
			intHeight = Math.max(80, objDocument.clientHeight - 10 - intOthers);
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

	function createEditor(strText_a)
	{
		var strLanguage = m_objCodeLanguages[extensionOf(m_strFilename)] || '';

		m_objEditor = new window.textEditor(m_objAdapter, m_strID, {
			target: 'ge-txdocument',
			mode: strLanguage ? 'CODE' : 'TEXTAREA',
			language: strLanguage || 'javascript',
			initialvalue: strText_a,
			rows: 20,
			allowload: false,
			allowsave: false,
			showstatus: true,
			showlinenumbers: true,
			placeholder: 'Type here, or open a file...'
		});
		m_objEditor.render();
		setTimeout(fitEditor, 0);
	}

	function loadFile()
	{
		var strFilename = $.trim(String(find('.ge-txfilename').val() || ''));

		if (strFilename.length === 0)
		{
			setStatus('Type a filename, or leave it empty and press Load to choose one', true);
		}
		else
		{
			setStatus('Loading ' + strFilename + '...', false);
			api.loadFile(strFilename, function(objResponse_a)
			{
				if (objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0))
				{
					setStatus(objResponse_a.error, true);
				}
				else
				{
					m_strFilename = strFilename;
					createEditor((objResponse_a && (objResponse_a.content !== undefined)) ? String(objResponse_a.content) : '');
					setStatus('Loaded ' + strFilename, false);
				}
			});
		}
	}

	function saveFile()
	{
		var strFilename = $.trim(String(find('.ge-txfilename').val() || ''));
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
				if (objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0))
				{
					setStatus(objResponse_a.error, true);
				}
				else
				{
					if (extensionOf(strFilename) !== extensionOf(m_strFilename))
					{
						m_strFilename = strFilename;
						createEditor(strText);
					}
					m_strFilename = strFilename;
					setStatus('Saved ' + strFilename, false);
				}
			});
		}
	}

	// the current space's files, listed by listRenderer (fileChooser); tap one to load it
	function showChooser()
	{
		var objChooser = find('.ge-txchooser');

		// the list fills the panel below its title, paged to fit (no scrolling)
		objChooser.html('<div style="position: absolute; left: 8px; right: 8px; top: 8px; height: 30px; color: yellow; font-weight: bold;">Open a file &nbsp; <button type="button" class="ge-txchoosercancel" style="background: #FFD700; color: #000; border: 0; padding: 4px 10px; font-family: monospace; font-weight: bold;">Cancel</button></div>' +
			'<div class="ge-txchooserlist" style="position: absolute; left: 8px; right: 8px; top: 44px; bottom: 8px; overflow: hidden; background: #fff; padding: 6px; box-sizing: border-box;"></div>').show();
		objChooser.find('.ge-txchoosercancel').on('click', function()
		{
			objChooser.hide();
		});
		m_objChooser = new window.fileChooser(m_objAdapter, m_strID, {
			target: 'ge-txchooserlist',
			cbOnChoose: function(strFilename_a)
			{
				objChooser.hide();
				find('.ge-txfilename').val(strFilename_a);
				loadFile();
			}
		});
		m_objChooser.show();
	}

	function close()
	{
		document.removeEventListener('keydown', m_fnKeyDown);
		window.removeEventListener('resize', m_fnResize);
		$(m_objScreen).remove();
		$('#ge-clicontainer').show();
	}

	function build(strStartFile_a)
	{
		var strButton = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 12px; font-family: monospace; font-weight: bold; margin-right: 4px;';

		m_objScreen = $('<div id="' + m_strID + '" style="position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: #0000aa; color: yellow; font-family: monospace; z-index: 9999;">' +
			'<div style="position: absolute; left: 10px; right: 10px; top: 8px; height: 34px;">' +
			'<button type="button" class="ge-txnew" style="' + strButton + '">New</button>' +
			'<input class="ge-txfilename" type="text" placeholder="filename (or empty: Load lists them)" style="width: 40%; background: #111; color: yellow; border: 1px solid #FFD700; padding: 4px 6px; font-family: monospace; margin-right: 4px;">' +
			'<button type="button" class="ge-txload" style="' + strButton + '">Load</button>' +
			'<button type="button" class="ge-txsave" style="' + strButton + '">Save</button>' +
			'<button type="button" class="ge-txclose" style="' + strButton + ' float: right;">X</button></div>' +
			'<div class="ge-txstatus" style="position: absolute; left: 12px; right: 12px; top: 46px; height: 16px; font-size: 12px; color: #9ad8ff;"></div>' +
			'<div class="ge-txdocument" style="position: absolute; left: 10px; right: 10px; top: 66px; bottom: 10px; overflow: hidden; background: #fff; padding: 4px;"></div>' +
			'<div class="ge-txchooser" style="display: none; position: absolute; left: 10px; right: 10px; top: 66px; bottom: 10px; overflow: hidden; background: #0b1440; border: 2px solid #FFD700;"></div></div>');
		$('body').append(m_objScreen);
		$('#ge-clicontainer').hide();

		find('.ge-txnew').on('click', function()
		{
			m_strFilename = '';
			find('.ge-txfilename').val('');
			createEditor('');
			setStatus('New file', false);
		});
		// Load: the name typed, or with nothing typed, the list of files to choose from
		find('.ge-txload').on('click', function()
		{
			if ($.trim(String(find('.ge-txfilename').val() || '')).length === 0)
			{
				showChooser();
			}
			else
			{
				loadFile();
			}
		});
		find('.ge-txsave').on('click', saveFile);
		find('.ge-txclose').on('click', close);
		find('.ge-txfilename').on('keydown', function(objEvent_a)
		{
			if (objEvent_a.keyCode === 13)
			{
				loadFile();
			}
		});
		m_fnKeyDown = function(objEvent_a)
		{
			if ((objEvent_a.ctrlKey || objEvent_a.metaKey) && (objEvent_a.keyCode === 83))
			{
				objEvent_a.preventDefault();
				saveFile();
			}
		};
		document.addEventListener('keydown', m_fnKeyDown);
		m_fnResize = function()
		{
			fitEditor();
			if (m_objChooser && (find('.ge-txchooser').css('display') !== 'none'))
			{
				m_objChooser.resize();
			}
		};
		window.addEventListener('resize', m_fnResize);

		if (strStartFile_a)
		{
			find('.ge-txfilename').val(strStartFile_a);
			loadFile();
		}
		else
		{
			createEditor('');
		}
	}

	function start()
	{
		var strStartFile = (api.commandline && (api.commandline.length > 2)) ? String(api.commandline[2]) : '';
		var arrScripts = [];
		var intI = 0;

		if (typeof window.textEditor !== 'function')
		{
			arrScripts.push(m_URLTEXTEDITOR);
		}
		if (typeof window.listRenderer !== 'function')
		{
			arrScripts.push((window.g_strJSDir || 'js/') + 'listRenderer.js');
		}
		if (typeof window.fileChooser !== 'function')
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
							api.print('Could not load ' + arrScripts[intI]);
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
							api.print('Could not load ' + arrScripts[intI]);
						}
					});
				}
			}
			else
			{
				build(strStartFile);
			}
		}

		next();
	}

	start();
}

textedit();
