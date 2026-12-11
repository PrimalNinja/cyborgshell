// js/menuRenderer.js
// Menu bar from a menulayout document (what frmMenuDesigner saves): the MENUITEMS container is the bar, every
// other container in the menu section is a submenu, and an item with action SUBMENU and actiondata
// { submenu: 'NAME' } drops that container down; submenus nest to any depth. Items run their action through the
// host: ENTITYLISTER, LAYOUTLISTER, OPENENTITYFORM, OPENFORM. Permissions on items are read but not yet enforced
// (the designer has no users; the built application's host supplies hasPermission).
// (c) 2026 Cyborg Unicorn Pty Ltd.

// objOptions_a (optional): { fallback: <menulayout document> } - drawn when the project has no menu of this code
// (the designer's own DEVELOPER bar must survive a project that lacks one, or the Project form is unreachable)
function menuRenderer(objOS_a, strTarget_a, strMenuCode_a, objOptions_a)
{
	var api         = objOS_a;
	var m_strTarget = strTarget_a;
	var m_strCode   = strMenuCode_a;
	var m_objOptions = objOptions_a || {};
	var m_arrContainers = [];
	var m_strOpenClass = 'gs-submenu-open';
	var m_blnDocumentBound = false;

	// ============================================================
	// PRIVATE
	// ============================================================

	function attr(strValue_a)
	{
		return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
	}

	function closeAll()
	{
		api.element(m_strTarget, '.' + m_strOpenClass).removeClass(m_strOpenClass);
	}

	// all containers of the menu section, flattened, header excluded
	function collectContainers(arrSections_a)
	{
		var arrResult = [];
		var intI = 0;
		var intJ = 0;

		function collect(objContainer_a)
		{
			var intK = 0;

			arrResult.push(objContainer_a);

			for (intK = 0; intK < (objContainer_a.children || []).length; intK++)
			{
				if ((objContainer_a.children[intK].type === 'verticalcontainer') || (objContainer_a.children[intK].type === 'horizontalcontainer'))
				{
					collect(objContainer_a.children[intK]);
				}
			}
		}

		for (intI = 0; intI < arrSections_a.length; intI++)
		{
			for (intJ = 0; intJ < (arrSections_a[intI].containers || []).length; intJ++)
			{
				if (String(arrSections_a[intI].containers[intJ].name || '').toUpperCase() !== 'MENUHEADER')
				{
					collect(arrSections_a[intI].containers[intJ]);
				}
			}
		}

		return arrResult;
	}

	// the bar: MENUITEMS by name, else the first container that isn't the header
	function findBarContainer()
	{
		var objResult = findContainer('MENUITEMS');

		if ((objResult === null) && (m_arrContainers.length > 0))
		{
			objResult = m_arrContainers[0];
		}

		return objResult;
	}

	function findContainer(strName_a)
	{
		var objResult = null;
		var intI = 0;
		var strName = String(strName_a || '').toUpperCase();

		for (intI = 0; intI < m_arrContainers.length; intI++)
		{
			if ((objResult === null) && (String(m_arrContainers[intI].name || '').toUpperCase() === strName))
			{
				objResult = m_arrContainers[intI];
			}
		}

		return objResult;
	}

	function initialise()
	{
		api.loadFile('menulayout', m_strCode, function(objResponse_a)
		{
			var arrSections = [];
			var strIsEnabled = '';

			if (objResponse_a.error && objResponse_a.error.length > 0 && m_objOptions.fallback && m_objOptions.fallback.sections)
			{
				api.print('menuRenderer: menulayout/' + m_strCode + ' not in the project, using the built-in one');
				render(JSON.parse(JSON.stringify(m_objOptions.fallback.sections)));
			}
			else if (objResponse_a.error && objResponse_a.error.length > 0)
			{
				api.print('menuRenderer: failed to load menulayout/' + m_strCode);
				api.element(m_strTarget).html('');
			}
			else
			{
				arrSections = (objResponse_a.data || {}).sections || [];
				strIsEnabled = getFieldValueByContainerNameAndFieldName(arrSections, 'MENUHEADER', 'ISENABLED');

				if ((strIsEnabled !== null) && (strIsEnabled !== undefined) && (String(strIsEnabled).length > 0) && !toBoolean(strIsEnabled))
				{
					api.print('menuRenderer: menu ' + m_strCode + ' is disabled');
					api.element(m_strTarget).html('');
				}
				else
				{
					render(arrSections);
				}
			}
		});
	}

	function onMenuItemClick(strAction_a, strActionData_a)
	{
		var objActionData = parseActionData(strActionData_a);
		var strAction = String(strAction_a || '').toUpperCase();

		if (strAction === 'OPENFORM')
		{
			// any form by name: { form: 'frmProject', parameters: {...} }
			if (objActionData.form && window[objActionData.form])
			{
				api.openForm(objActionData.form, objActionData.parameters || {}, null);
			}
			else
			{
				api.print('menuRenderer: unknown form: ' + (objActionData.form || ''));
			}
		}
		else if (strAction === 'ENTITYLISTER')
		{
			api.openForm('frmEntityLister', objActionData, null);
		}
		else if (strAction === 'LAYOUTLISTER')
		{
			api.openForm('frmLayoutLister', objActionData, null);
		}
		else if (strAction === 'OPENENTITYFORM')
		{
			// the entity's own form (formlayout/<entity>.js) when it has one, else the default frmEntity
			entityFormName(api, String(objActionData.entity || ''), function(strFormName_a)
			{
				api.openForm(strFormName_a, objActionData, null);
			});
		}
		else
		{
			api.print('menuRenderer: unknown action: ' + strAction);
		}
	}

	function parseActionData(strActionData_a)
	{
		var objResult = {};

		try
		{
			// CLAUDE FUCKUP NEXT LINE: a function built from text and run on the spot
			objResult = (new Function('return (' + (strActionData_a || '{}') + ')'))();
		}
		catch (e)
		{
			api.print('menuRenderer: failed to parse actiondata: ' + e);
			objResult = {};
		}

		if ((objResult === null) || (typeof objResult !== 'object'))
		{
			objResult = {};
		}

		return objResult;
	}

	function render(arrSections_a)
	{
		var objBar = null;
		var strHTML = '';

		m_arrContainers = collectContainers(arrSections_a);
		objBar = findBarContainer();

		if (objBar !== null)
		{
			strHTML = renderItems(objBar, [String(objBar.name || '').toUpperCase()], true);
		}

		api.element(m_strTarget).html(strHTML);

		api.element(m_strTarget, '.ge-menuitem').not('.ge-submenu-toggle').on('click', function()
		{
			var strAction = api.element(this).attr('data-action');
			var strActionData = api.element(this).attr('data-actiondata');

			closeAll();
			api.element(m_strTarget, '.ge-menuitem').removeClass('active');
			api.element(this).addClass('active');
			onMenuItemClick(strAction, strActionData);
		});

		// a submenu opens on its toggle and closes its siblings; clicking elsewhere closes them all
		api.element(m_strTarget, '.ge-submenu-toggle').on('click', function(objEvent_a)
		{
			var objHolder = api.element(this).closest('.ge-submenu-holder');
			var blnWasOpen = objHolder.hasClass(m_strOpenClass);

			objEvent_a.stopPropagation();
			objHolder.siblings('.ge-submenu-holder').removeClass(m_strOpenClass);
			objHolder.siblings('.ge-submenu-holder').find('.' + m_strOpenClass).removeClass(m_strOpenClass);

			if (blnWasOpen)
			{
				objHolder.removeClass(m_strOpenClass);
				objHolder.find('.' + m_strOpenClass).removeClass(m_strOpenClass);
			}
			else
			{
				objHolder.addClass(m_strOpenClass);
			}
		});

		if (!m_blnDocumentBound)
		{
			m_blnDocumentBound = true;
			api.element(document).on('click', function()
			{
				closeAll();
			});
		}
	}

	// the items of a container as buttons and dividers; a SUBMENU item carries its dropdown
	function renderItems(objContainer_a, arrOpen_a, blnBar_a)
	{
		var strHTML = '';
		var intI = 0;
		var objItem = null;
		var objActionData = null;
		var objSubmenu = null;
		var strSubmenuName = '';
		var blnEnabled = false;
		var strClass = blnBar_a ? 'gscd-maintabbutton ge-menuitem' : 'gs-submenu-item ge-menuitem';

		for (intI = 0; intI < (objContainer_a.children || []).length; intI++)
		{
			objItem = objContainer_a.children[intI];

			if (objItem.type === 'separator')
			{
				strHTML += blnBar_a ? '<span class="gs-menubar-separator"></span>' : '<div class="gs-submenu-separator"></div>';
			}
			else if (objItem.type === 'menuitem')
			{
				blnEnabled = (objItem.isenabled === undefined) ? true : toBoolean(objItem.isenabled);

				if (blnEnabled)
				{
					if (String(objItem.action || '').toUpperCase() === 'SUBMENU')
					{
						objActionData = parseActionData(objItem.actiondata);
						strSubmenuName = String(objActionData.submenu || '').toUpperCase();
						objSubmenu = findContainer(strSubmenuName);

						strHTML += '<span class="gs-submenu-holder ge-submenu-holder">';
						strHTML += '<button class="' + strClass + ' ge-submenu-toggle" data-submenu="' + attr(strSubmenuName) + '" title="' + attr(objItem.tip) + '">' + attr(objItem.caption) + ' \u25BE</button>';

						// a submenu referring to itself or one above it (a loop) stops here
						if ((objSubmenu !== null) && (arrOpen_a.indexOf(strSubmenuName) < 0))
						{
							strHTML += '<div class="gs-submenu ge-submenu" data-submenu="' + attr(strSubmenuName) + '">';
							strHTML += renderItems(objSubmenu, arrOpen_a.concat([strSubmenuName]), false);
							strHTML += '</div>';
						}
						else
						{
							strHTML += '<div class="gs-submenu ge-submenu" data-submenu="' + attr(strSubmenuName) + '"><div class="gs-submenu-item gs-submenu-missing">submenu ' + attr(strSubmenuName) + ' not found</div></div>';
						}

						strHTML += '</span>';
					}
					else
					{
						strHTML += '<button class="' + strClass + '"';
						strHTML += ' data-action="' + attr(objItem.action) + '"';
						strHTML += ' data-actiondata="' + attr(objItem.actiondata) + '"';
						strHTML += ' data-permissions="' + attr(objItem.permissions) + '"';
						strHTML += ' title="' + attr(objItem.tip) + '"';
						strHTML += '>' + attr(objItem.caption) + '</button>';
					}
				}
			}
		}

		return strHTML;
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	// re-read the menu from the store (after a project load or a menu save)
	this.refresh = function()
	{
		api.element(m_strTarget).html('');
		initialise();
	};

	initialise();
}
