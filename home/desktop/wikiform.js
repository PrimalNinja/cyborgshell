// WikiForm - the Wiki viewer, a core part of every shell: a .wiki page of the space shown with CyborgWiki (the
// formRenderer's wiki datatype on js/cyborgWiki.js), filling the window. Internal links ([[page|title]]) open that
// page of the same space, Back goes back, Home returns to the first page, Open chooses a page from the space's files,
// Edit opens the page in the Text Editor. CyborgWiki's demo page (d:cyborgwiki.wiki) when the space has no default.wiki. Parameters: { page: 'name.wiki' (default.wiki when none), prefix: 'a:' or
// a volume for another space (the current space when none), text: wiki text shown instead of a file (an
// application's help) }. External links open in a new tab; images are files of the space, read through the shell (nothing is fetched by URL).
// (c) 2026 Cyborg Unicorn Pty Ltd.
function WikiForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_objFormRenderer = null;
	var m_strPrefix = String(m_objParameters.prefix || '');
	var m_strHome = String(m_objParameters.page || 'default.wiki');
	var m_strPage = '';
	var m_arrBack = [];
	var m_blnClosed = false;
	var m_DEMO = 'cyborgwiki.wiki';		// CyborgWiki's own demo page (its pages/default.wiki, with its picture and page 2), shipped on d:
	var m_blnDemo = false;			// showing the demo: its links and pictures resolve on d:
	var m_objWikiField = null;

	function setStatus(strText_a, blnError_a)
	{
		if (blnError_a && api.isFunction(api.dialogAlert))
		{
			api.dialogAlert(strText_a);
		}
		else
		{
			api.element('#' + m_strFormID, '.ge-wkstatus').text(strText_a);
		}
	}

	// where pages and pictures are read from: the space given (or the current one), d: while the demo is showing
	function pagePrefix()
	{
		var strResult = m_blnDemo ? 'd:' : m_strPrefix;
		if (m_objWikiField !== null)
		{
			m_objWikiField.imageprefix = strResult;
		}
		return strResult;
	}

	function pageName(strLink_a)
	{
		var strResult = String(strLink_a || '').trim();
		if ((strResult.length > 0) && (/\.[a-z0-9]+$/i.test(strResult) === false)) { strResult += '.wiki'; }
		return strResult;
	}

	function show(strText_a)
	{
		if (m_objFormRenderer !== null)
		{
			m_objFormRenderer.setFieldValue('PAGE', 'TEXT', strText_a);
			if (api.isFunction(m_objFormRenderer.clearDirty)) { m_objFormRenderer.clearDirty(); }
			api.element('#' + m_strFormID, '.gecr-wiki').scrollTop(0);
		}
	}

	// a page of the space loaded and shown; blnBack_a: not pushed on the history (Back itself)
	function load(strPage_a, blnBack_a)
	{
		api.loadFile(pagePrefix() + strPage_a, function(objResponse_a)
		{
			if (!m_blnClosed)
			{
				if (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)))
				{
					if (!blnBack_a && (m_strPage.length > 0) && (m_strPage !== strPage_a)) { m_arrBack.push(m_strPage); }
					m_strPage = strPage_a;
					show(String(objResponse_a.content || ''));
					setStatus(m_blnDemo ? 'CyborgWiki demo page (this space has no default.wiki)' : strPage_a, false);
				}
				else if ((m_strPage.length === 0) && !m_blnDemo)
				{
					// no default.wiki in this space: CyborgWiki's demo page comes up (its picture and page 2 from d: too)
					m_blnDemo = true;
					load(m_DEMO, false);
				}
				else
				{
					setStatus('There is no page ' + strPage_a + ' in this space.', true);
				}
			}
		});
	}

	function layout()
	{
		m_objWikiField = { id: 'field-wiki-text', type: 'wiki', name: 'TEXT', caption: '', label: '', container: false, imageprefix: m_strPrefix, placeholders: [{ placeholder: '%APPNAME%', value: 'CyborgWiki' }], cbOnLink: function(strPage_a) { load(pageName(strPage_a), false); } };
		return [{ id: 'section-wiki', caption: '', containers: [{ id: 'container-wiki', type: 'verticalcontainer', name: 'PAGE', caption: '', label: '', children: [m_objWikiField] }] }];
	}

	function showChooser()
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };
		if (api.isFunction(api.openApplication))
		{
			api.openApplication('FileListerForm', objOpener.orientation, objOpener.userID, { extensions: ['wiki'], cbOnChoose: function(strFilename_a) { if (!m_blnClosed) { load(strFilename_a, false); } } }, null);
		}
	}

	function edit()
	{
		var objOpener = api.isFunction(api.getOpener) ? api.getOpener(m_objThis) : { userID: '', orientation: '' };
		if (m_strPage.length === 0) { setStatus('Open a page first', false); }
		else if (m_blnDemo) { setStatus('The demo page is CyborgWiki\'s own: write a default.wiki in this space and it opens instead', false); }
		else if (api.isFunction(api.openApplication))
		{
			api.openApplication('TextEditorForm', objOpener.orientation, objOpener.userID, { filename: m_strPrefix + m_strPage }, null);
		}
	}

	function build()
	{
		var strButton = 'background: #FFD700; color: #000; border: 0; border-radius: 6px; padding: 5px 12px; font-family: monospace; font-weight: bold;';
		var strHTML = '';
		strHTML += '<div class="ge-wikiform" style="position: relative; display: flex; flex-direction: column; height: 100%; padding: 8px 10px; gap: 6px; box-sizing: border-box;">';
		strHTML += '<div class="gb-toolbar" style="display: flex; align-items: center; gap: 8px; flex: 0 0 auto;"><div class="ge-wkstatus" style="flex: 1 1 auto; font-family: monospace; font-size: 12px; color: #9ad8ff;"></div>';
		strHTML += '<button type="button" class="ge-wkback" style="' + strButton + '">Back</button><button type="button" class="ge-wkhome" style="' + strButton + '">Home</button>';
		if (String(m_objParameters.text || '').length === 0) { strHTML += '<button type="button" class="ge-wkopen" style="' + strButton + '">Open</button><button type="button" class="ge-wkedit" style="' + strButton + '">Edit</button>'; }
		strHTML += '</div>';
		strHTML += '<div class="ge-wkpage" style="flex: 1 1 auto; min-height: 0; overflow: hidden;"></div>';
		strHTML += '</div>';
		api.element('#' + m_strFormID, '.ge-formbody').html(strHTML);
		m_objFormRenderer = new window.formRenderer(api, m_strFormID, { fill: true, readonly: true, target: 'ge-wkpage', layoutSections: layout() });
		api.element('#' + m_strFormID, '.ge-wkback').on('click', function() { if (m_arrBack.length > 0) { load(m_arrBack.pop(), true); } });
		api.element('#' + m_strFormID, '.ge-wkhome').on('click', function() { if (String(m_objParameters.text || '').length > 0) { show(String(m_objParameters.text)); } else { m_blnDemo = false; m_strPage = ''; load(m_strHome, false); } });
		api.element('#' + m_strFormID, '.ge-wkopen').on('click', function() { showChooser(); });
		api.element('#' + m_strFormID, '.ge-wkedit').on('click', function() { edit(); });
		if (String(m_objParameters.text || '').length > 0) { show(String(m_objParameters.text)); setStatus(String(m_objParameters.title || ''), false); }
		else { load(m_strHome, false); }
	}

	// the scripts the page may not have (the renderers and the wiki library, from js/), then the form
	function loadScripts(fnDone_a)
	{
		var arrScripts = [];
		var intI = 0;
		var strJS = window.g_strJSDir || 'js/';
		if (typeof window.formRenderer !== 'function') { arrScripts.push(strJS + 'formRenderer.js'); }
		if (typeof window.cyborgWikiToHtml !== 'function') { arrScripts.push(strJS + 'cyborgWiki.js'); }
		function next()
		{
			if (intI < arrScripts.length)
			{
				$.ajax({ url: arrScripts[intI], dataType: 'script', cache: true, success: function() { intI++; next(); }, error: function() { api.element('#' + m_strFormID, '.ge-formbody').html('<div style="padding: 40px; color: yellow; font-family: monospace;">Could not load ' + arrScripts[intI] + '</div>'); } });
			}
			else
			{
				fnDone_a();
			}
		}
		next();
	}

	// for tests
	this.getFormRenderer = function()
	{
		return m_objFormRenderer;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.6, 900)), height: Math.round(Math.min((window.innerHeight || 768) * 0.75, 700)) };
	};

	this.Form_allowMultipleInstances = function() { return true; };
	this.Form_canClose = function() { return true; };
	this.Form_isDirty = function() { return false; };
	this.Form_onBeforeClose = function() { m_blnClosed = true; };
	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a) { };
	this.Form_onClick = function() { };
	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a) { };
	this.Form_onFocus = function(objParameters_a) { };
	this.Form_onLoad = function()
	{
		loadScripts(function()
		{
			if (!m_blnClosed)
			{
				build();
			}
		});
	};
	this.Form_onResize = function(intWidth_a, intHeight_a) { };
	this.FormTitle_onClick = function() { };
}
