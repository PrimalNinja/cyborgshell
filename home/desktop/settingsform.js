// SettingsForm - the desktop's settings, laid out with formRenderer: a background image chosen from the space's
// image files (formRenderer's imagepicker, a gallery of them), how it fits, or a YouTube video playing as the
// background. Kept for this table in the browser, and applied straight away.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function SettingsForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_STRCONFIG = 'cyborgshell-config-desktop';
	var m_arrImages = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'];
	var m_arrLayout = [
		{
			id: 'section-settings-background',
			caption: 'Desktop background',
			containers: [
				{
					id: 'container-settings-language',
					type: 'verticalcontainer',
					caption: 'Language',
					name: 'LANGUAGE',
					label: 'Language',
					children: [
						{ id: 'field-settings-language', type: 'list', caption: 'Language', label: 'Language', name: 'NAME', value: 'english', container: false, options: [] },
						{ id: 'text-settings-language', type: 'instructionaltext', caption: '', label: 'The shell\'s language: every window\'s form and text follow it where that language is provided, english otherwise.', name: 'NAMEHELP', container: false }
					]
				},
				{
					id: 'container-settings-background',
					type: 'verticalcontainer',
					caption: 'Background',
					name: 'BACKGROUND',
					label: 'Desktop background',
					children: [
						{ id: 'field-settings-image', type: 'imagepicker', caption: 'Background image', label: 'Background image', name: 'IMAGE', container: false, cbLoadData: imageRows },
						{ id: 'text-settings-image', type: 'instructionaltext', caption: '', label: 'One of your image files; cleared, the plain colour shows.', name: 'IMAGEHELP', container: false },
						{ id: 'field-settings-fit', type: 'list', caption: 'Fit', label: 'How the image fits', name: 'FIT', value: 'cover', container: false,
							options: [{ value: 'cover', description: 'Fill the screen' }, { value: 'contain', description: 'Fit inside the screen' }, { value: 'tile', description: 'Tile it' }] },
						{ id: 'field-settings-youtube', type: 'checkbox', caption: 'YouTube background', label: 'Play a YouTube video as the background', name: 'YOUTUBE', container: false },
						{ id: 'field-settings-youtubeurl', type: 'url', caption: 'YouTube video', label: 'YouTube video', name: 'YOUTUBEURL', container: false },
						{ id: 'text-settings-youtubeurl', type: 'instructionaltext', caption: '', label: 'Its link, or its ID.', name: 'YOUTUBEURLHELP', container: false },
						{ id: 'field-settings-youtubesound', type: 'checkbox', caption: 'Sound', label: 'Play the video\'s sound', name: 'YOUTUBESOUND', container: false },
						{ id: 'text-settings-youtubesound', type: 'instructionaltext', caption: '', label: 'Straight away, or at the first key press or touch.', name: 'YOUTUBESOUNDHELP', container: false }
					]
				},
				{
					id: 'container-settings-touch',
					type: 'verticalcontainer',
					caption: 'Touch',
					name: 'TOUCH',
					label: 'Touch',
					children: [
						{ id: 'field-settings-formkeyboard', type: 'checkbox', caption: 'Table keyboard', label: 'Use the table\'s on-screen keyboard for root\'s windows too', name: 'FORMKEYBOARD', container: false },
						{ id: 'text-settings-formkeyboard', type: 'instructionaltext', caption: '', label: 'Windows held by anyone else always use it, facing them; root\'s physical keyboard works regardless.', name: 'FORMKEYBOARDHELP', container: false }
					]
				}
			]
		}
	];
	var m_objFormRenderer = null;
	var m_blnClosed = false;
	var m_strLanguage = '';		// the shell's language when the form opened (changed on save when the choice differs)

	// the language list's options from the shell's languages, the current one as the value
	function languageField()
	{
		var objResult = null;
		var intS = 0;
		var intC = 0;
		var intF = 0;
		for (intS = 0; intS < m_arrLayout.length; intS++)
		{
			for (intC = 0; intC < m_arrLayout[intS].containers.length; intC++)
			{
				for (intF = 0; intF < m_arrLayout[intS].containers[intC].children.length; intF++)
				{
					if (m_arrLayout[intS].containers[intC].children[intF].id === 'field-settings-language') { objResult = m_arrLayout[intS].containers[intC].children[intF]; }
				}
			}
		}
		return objResult;
	}

	function buildForm()
	{
		var strButton = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 14px; font-family: monospace; font-weight: bold;';

		var objSettings = loadSettings();

		api.element('#' + m_strFormID, '.ge-formbody').html('<div class="ge-settingsform ge-stcontent" style="position: relative; padding: 10px; box-sizing: border-box;">' +
			'<div class="ge-stform" style="background: #fff; border-radius: 6px; padding: 4px;"></div>' +
			'<div class="gb-toolbar" style="display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; margin-top: 10px;">' +
			'<button type="button" class="ge-stcancel" style="' + strButton + '">Cancel</button>' +
			'<button type="button" class="ge-stsave" style="' + strButton + '">Commit to Disk</button></div></div>');

		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { layoutSections: m_arrLayout, readonly: false, target: 'ge-stform' });
		m_objFormRenderer.render();
		objSettings.language = m_strLanguage;
		m_objFormRenderer.setData(toForm(objSettings));
		showThumb(String(objSettings.backgroundImage || ''));

		api.element('#' + m_strFormID, '.ge-stcancel').on('click', function()
		{
			api.closeForm(m_strFormID);
		});
		api.element('#' + m_strFormID, '.ge-stsave').on('click', save);
		setTimeout(fitToContent, 0);
	}

	var m_arrImageFields = [
		{ code: 'VALUE', caption: 'File', visible: false },
		{ code: 'IMAGEURL', caption: 'Image', visible: false },
		{ code: 'CAPTION', caption: 'Name', visible: true, sortable: true }
	];
	var m_arrImageRows = null;
	var m_strFolder = '';

	function fitToContent()
	{
		if (!m_blnClosed && api.isFunction(api.fitToContent))
		{
			api.fitToContent(m_strFormID, '.ge-stcontent');
		}
	}

	function fromForm()
	{
		var objData = m_objFormRenderer.getData();

		return {
			backgroundImage: String(objData.BACKGROUND__IMAGE || '').trim(),
			backgroundFit: objData.BACKGROUND__FIT || 'cover',
			youtube: (objData.BACKGROUND__YOUTUBE === true) || (objData.BACKGROUND__YOUTUBE === 'true'),
			youtubeURL: String(objData.BACKGROUND__YOUTUBEURL || '').trim(),
			youtubeSound: (objData.BACKGROUND__YOUTUBESOUND === true) || (objData.BACKGROUND__YOUTUBESOUND === 'true'),
			formKeyboard: (objData.TOUCH__FORMKEYBOARD === true) || (objData.TOUCH__FORMKEYBOARD === 'true'),
			language: String(objData.LANGUAGE__NAME || '').trim()
		};
	}

	// the space's image files as the imagepicker's gallery rows ([value, image URL, caption]); read once per open
	function imageRows(objRequest_a, cb_a)
	{
		if (m_arrImageRows === null)
		{
			api.listFiles('', function(arrFiles_a, objResponse_a)
			{
				var intI = 0;
				var arrFiles = arrFiles_a || [];
				var strName = '';

				m_strFolder = (objResponse_a && objResponse_a.folder) ? String(objResponse_a.folder) : '';
				m_arrImageRows = [];
				for (intI = 0; intI < arrFiles.length; intI++)
				{
					strName = String(arrFiles[intI].filename);
					if (isImage(strName))
					{
						m_arrImageRows.push([m_strFolder + strName, m_strFolder + strName, strName]);
					}
				}
				cb_a(window.localListData(m_arrImageFields, m_arrImageRows, objRequest_a, []));
			});
		}
		else
		{
			cb_a(window.localListData(m_arrImageFields, m_arrImageRows, objRequest_a, []));
		}
	}

	function isImage(strFilename_a)
	{
		var intDot = strFilename_a.lastIndexOf('.');
		var strExtension = (intDot >= 0) ? strFilename_a.substring(intDot + 1).toLowerCase() : '';

		return m_arrImages.indexOf(strExtension) !== -1;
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

	function loadSettings()
	{
		var objResult = {};

		try
		{
			objResult = JSON.parse(window.localStorage.getItem(m_STRCONFIG) || '{}') || {};
		}
		catch (objError_a)
		{
			objResult = {};
		}

		return objResult;
	}

	function save()
	{
		var objSettings = fromForm();

		if (objSettings.youtube && api.isFunction(api.youTubeID) && (api.youTubeID(objSettings.youtubeURL).length === 0))
		{
			api.dialogAlert('That doesn\'t look like a YouTube link');
		}
		else
		{
			// the language is the shell's, not this browser's: changed there, and every open window told
			if ((objSettings.language.length > 0) && (objSettings.language !== m_strLanguage) && api.isFunction(api.setLanguage))
			{
				api.setLanguage(objSettings.language, function() { });
				m_strLanguage = objSettings.language;
			}
			delete objSettings.language;
			try
			{
				window.localStorage.setItem(m_STRCONFIG, JSON.stringify(objSettings));
			}
			catch (objError_a)
			{
				api.dialogAlert('Could not save the settings in this browser');
			}
			if (api.isFunction(api.applyBackground))
			{
				api.applyBackground();
			}
			if (api.isFunction(m_objFormRenderer.clearDirty))
			{
				m_objFormRenderer.clearDirty();
			}
			api.closeForm(m_strFormID);
		}
	}

	// the chosen image shown in the picker's thumbnail (setData only knows the path)
	function showThumb(strPath_a)
	{
		var objThumb = api.element('#' + m_strFormID, '.ge-field-BACKGROUND__IMAGE-thumb');

		if (objThumb.length > 0)
		{
			objThumb.html((strPath_a.length > 0) ? '<img src="' + strPath_a.replace(/"/g, '%22') + '" style="width: 100%; height: 100%; object-fit: contain;" alt="">' : '<span class="gscr-imagepicker-noimage">&#x25A1;</span>');
		}
	}

	function toForm(objSettings_a)
	{
		return {
			BACKGROUND__IMAGE: objSettings_a.backgroundImage || '',
			BACKGROUND__FIT: objSettings_a.backgroundFit || 'cover',
			BACKGROUND__YOUTUBE: !!objSettings_a.youtube,
			BACKGROUND__YOUTUBEURL: objSettings_a.youtubeURL || '',
			BACKGROUND__YOUTUBESOUND: !!objSettings_a.youtubeSound,
			TOUCH__FORMKEYBOARD: !!objSettings_a.formKeyboard,
			LANGUAGE__NAME: objSettings_a.language || 'english'
		};
	}

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	this.fitToContent = function()
	{
		fitToContent();
	};

	// narrower than the big default: a settings page, not a workspace (its height then fits what's in it)
	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.5, 820)), height: 560 };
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
		return (m_objFormRenderer !== null) && api.isFunction(m_objFormRenderer.isDirty) && m_objFormRenderer.isDirty();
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
			if (!m_blnClosed && api.isFunction(api.languageList))
			{
				// the shell's languages into the list, its current one as the value, then the form
				api.languageList(function(arrNames_a)
				{
					var objField = languageField();
					var intI = 0;
					m_strLanguage = String(api.language || 'english');
					if (objField)
					{
						objField.options = [];
						for (intI = 0; intI < arrNames_a.length; intI++)
						{
							objField.options.push({ value: arrNames_a[intI], description: arrNames_a[intI] });
						}
						if (objField.options.length === 0) { objField.options.push({ value: m_strLanguage, description: m_strLanguage }); }
					}
					if (!m_blnClosed) { buildForm(); }
				});
			}
			else if (!m_blnClosed)
			{
				buildForm();
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
