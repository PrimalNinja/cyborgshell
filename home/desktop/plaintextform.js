// PlainTextForm - the PlainText's window: the plainText component (plainText.js) filling it, with the
// desktop behind it for what a component cannot do itself - files load and save through the desktop API, a document
// is chosen from a list laid over the window (the desktop's fileChooser), questions are the desktop's dialogs, quit
// closes the window.
// An application (the plaintext project: app\wordprocessor, a Cyborg NTS bundle) - the same file is a desktop form
// where the desktop carries it: its scripts and its stylesheet come from the window's own space (space: / loadStyle),
// its documents and the View ticks are in the application's space (a:, the user's layer of it), or on a desktop that
// carries it in the user's own files (the ticks in u:).
// As Protext: the bottom lines are a command line (Esc turns it on and off), every button is a command line run for
// the user, and every command line fires a JS function - the component's member command_<name>.
// The titles down the side are the document's headings (a book's chapters); Make eBook hands over an EPUB.
// Parameters: { filename } opens that document; { reader: true, filename } shows it read only.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function PlainTextForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objPlainText = null;
	var m_blnClosed = false;
	var m_VIEWFILE = 'plaintext.json';
	var m_arrExtensions = ['cdoc', 'txt', 'md', 'wiki', 'doc'];	// what Open lists
	var m_objChooser = null;
	var m_blnClosing = false;			// the user has agreed to lose what is not saved: the window may go

	function buildForm()
	{
		api.element('#' + m_strFormID, '.ge-formbody').html('<div class="gs-formroot gs-wproot ge-wproot"><div class="gs-wphost ge-wphost"></div>' +
			'<div class="ge-wpchooser gs-wpchooser gs-wphidden"><div class="gs-formbar ge-formbar"><button type="button" class="btn btn-primary ge-wpchoosercancel">Cancel</button>' +
			'<div class="gs-formstatus ge-formstatus ge-wpchooserstatus">Open a document</div></div><div class="ge-wpchooserlist gs-wpchooserlist"></div></div></div>');
		api.element('#' + m_strFormID, '.ge-wpchoosercancel').on('click', m_objThis.ChooserCancel_onClick);
		m_objPlainText = new window.plainText(api, m_strFormID, {
			target: 'ge-wphost',
			initialvalue: '',
			name: '',
			readonly: m_objParameters.reader === true,
			commandlines: 5,
			commandline: m_objParameters.reader !== true,
			structure: true,
			cbOnChoose: m_objThis.PlainText_onChoose,
			cbOnConfirm: m_objThis.PlainText_onConfirm,
			cbOnDownload: m_objThis.PlainText_onDownload,
			cbOnLoad: m_objThis.PlainText_onLoad,
			cbOnPrompt: m_objThis.PlainText_onPrompt,
			cbOnQuit: m_objThis.PlainText_onQuit,
			cbOnSave: m_objThis.PlainText_onSave,
			cbOnTitle: m_objThis.PlainText_onTitle,
			cbOnViewLoad: m_objThis.PlainText_onViewLoad,
			cbOnViewSave: m_objThis.PlainText_onViewSave
		});
		if (m_objParameters.filename)
		{
			// opening a document is a command line too
			m_objPlainText.execute('load "' + String(m_objParameters.filename) + '"');
		}
	}

	// Open's list of documents, over the window: shown or put away
	function chooserShow(blnShow_a)
	{
		api.element('#' + m_strFormID, '.ge-wpchooser').toggleClass('gs-wphidden', !blnShow_a);
		if (!blnShow_a)
		{
			api.element('#' + m_strFormID, '.ge-wpchooserlist').html('');
			m_objChooser = null;
		}
		api.toolbarFit(m_strFormID);
	}

	// where the documents and the View ticks are: the application's space (a:, the user's layer of it); on a desktop
	// that carries the word processor as a form of its own, the user's own files
	function volume()
	{
		return api.application ? 'a:' : '';
	}

	// for tests
	this.getPlainText = function()
	{
		return m_objPlainText;
	};

	// ================================================================================================
	// FORM EVENTS

	this.ChooserCancel_onClick = function()
	{
		chooserShow(false);
	};

	this.Form_allowMultipleInstances = function()
	{
		return true;
	};

	// the X and the desktop's own close: changes not saved are asked about first
	this.Form_canClose = function()
	{
		var blnResult = true;

		if (!m_blnClosing && m_objPlainText && m_objPlainText.isModified())
		{
			blnResult = false;
			api.dialogConfirm('The document has changes that are not saved. Lose them?', function(blnYes_a)
			{
				if (blnYes_a && !m_blnClosed)
				{
					m_blnClosing = true;
					api.closeForm(m_strFormID);
				}
			});
		}

		return blnResult;
	};

	this.Form_getWindowSize = function()
	{
		return { width: 900, height: 680 };
	};

	this.Form_isDirty = function()
	{
		return (m_objPlainText !== null) && m_objPlainText.isModified();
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
		// its own stylesheet and component (from the window's space), the zip writer (an e-book is a zip), the wiki
		// (wiki text into a document), and the renderers and the file chooser Open's list is made of
		api.loadStyle('plaintext.css', function()
		{
			api.loadScripts(m_strFormID, [{ name: 'plainText', url: 'space:plainText.js' }, { name: 'zipStore', url: 'desktop:zipstore.js' },
				{ name: 'cyborgWikiToHtml', url: (window.g_strJSDir || 'js/') + 'cyborgWiki.js' },
				{ name: 'formRenderer', url: (window.g_strJSDir || 'js/') + 'formRenderer.js' }, { name: 'listRenderer', url: (window.g_strJSDir || 'js/') + 'listRenderer.js' },
				{ name: 'fileChooser', url: 'desktop:fileChooser.js' }], function()
			{
				if (!m_blnClosed)
				{
					buildForm();
				}
			});
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};

	// ================================================================================================
	// WHAT THE WORD PROCESSOR ASKS OF ITS WINDOW

	// a document to open: the documents in a list over the window (the desktop's file chooser: search, sort, pages);
	// the one chosen goes back as the command's name. Cancel puts the list away and nothing runs.
	this.PlainText_onChoose = function(fnChosen_a)
	{
		var objChooserAPI = Object.create(api);

		// the chooser lists "the space's files": here, where the documents are
		objChooserAPI.listFiles = function(strPattern_a, cb_a)
		{
			api.listFiles(volume() + strPattern_a, cb_a);
		};
		chooserShow(true);
		api.element('#' + m_strFormID, '.ge-wpchooserstatus').text('Open a document');
		m_objChooser = new window.fileChooser(objChooserAPI, m_strFormID, {
			target: 'ge-wpchooserlist',
			extensions: m_arrExtensions,
			listForm: function(objOptions_a)
			{
				return api.listForm(m_strFormID, 'ge-wpchooserlist', objOptions_a).getLister('LIST', 'ITEMS');
			},
			cbOnChoose: function(strFilename_a)
			{
				if (!m_blnClosed)
				{
					chooserShow(false);
					fnChosen_a(strFilename_a);
				}
			},
			cbOnEmpty: function()
			{
				if (!m_blnClosed)
				{
					api.element('#' + m_strFormID, '.ge-wpchooserstatus').text('No documents yet');
				}
			}
		});
		m_objChooser.show();
	};

	this.PlainText_onConfirm = function(strQuestion_a, fnAnswer_a)
	{
		api.dialogConfirm(strQuestion_a, fnAnswer_a);
	};

	// a file made here (an e-book) handed to the user: the browser's own download
	this.PlainText_onDownload = function(objBlob_a, strFilename_a)
	{
		var strURL = window.URL.createObjectURL(objBlob_a);
		var objLink = document.createElement('a');

		objLink.href = strURL;
		objLink.download = strFilename_a;
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
		setTimeout(function()
		{
			window.URL.revokeObjectURL(strURL);
		}, 1000);
	};

	this.PlainText_onLoad = function(strName_a, fnDone_a)
	{
		api.loadFile(volume() + strName_a, function(objResponse_a)
		{
			if (!m_blnClosed)
			{
				if (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)))
				{
					fnDone_a('', String(objResponse_a.content || ''));
				}
				else
				{
					fnDone_a(objResponse_a ? String(objResponse_a.error) : ('Could not load ' + strName_a), '');
				}
			}
		});
	};

	this.PlainText_onPrompt = function(strQuestion_a, strDefault_a, fnAnswer_a)
	{
		api.dialogPrompt(strQuestion_a, strDefault_a, fnAnswer_a);
	};

	this.PlainText_onQuit = function()
	{
		m_blnClosing = true;
		api.closeForm(m_strFormID);
	};

	this.PlainText_onSave = function(strName_a, strContent_a, fnDone_a)
	{
		api.saveFile(volume() + strName_a, strContent_a, function(objResponse_a)
		{
			if (!m_blnClosed)
			{
				fnDone_a((objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0)) ? String(objResponse_a.error) : '');
			}
		});
	};

	this.PlainText_onTitle = function(strName_a, blnModified_a)
	{
		api.setFormTitle(m_strFormID, 'PlainText' + (strName_a.length > 0 ? ' - ' + strName_a : '') + (blnModified_a ? ' *' : ''));
	};

	// the View menu's ticks, kept for the user (plaintext.json in the application's space; on a desktop that carries
	// the word processor, in the user's data folder u:); none there yet: null
	this.PlainText_onViewLoad = function(fnDone_a)
	{
		api.loadFile((api.application ? 'a:' : 'u:') + m_VIEWFILE, function(objResponse_a)
		{
			if (!m_blnClosed)
			{
				fnDone_a((objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? api.parseJSON(String(objResponse_a.content), null) : null);
			}
		});
	};

	this.PlainText_onViewSave = function(objView_a, fnDone_a)
	{
		api.saveFile((api.application ? 'a:' : 'u:') + m_VIEWFILE, JSON.stringify(objView_a), function(objResponse_a)
		{
			if (!m_blnClosed)
			{
				fnDone_a((objResponse_a && objResponse_a.error && (objResponse_a.error.length > 0)) ? String(objResponse_a.error) : '');
			}
		});
	};
}
