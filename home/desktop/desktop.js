// TODO: fix messy jquery code, hardcoded .css and <style elements, some DOM elements could be cleaner
//
// used z-orders:
//	#cyborg-desktop: 1001
//	cli: 5001
//	gs-clidesktop: 2001
//	gs-user-spaces: 2002
//	gs-user-spaces label: 2003
//	gs-user-space-popup: 6001
//	gs-user-space: 1
//	gs-centercard: 9999
//	gs-form: 5001-6000
//	desktop layers: 1501-2000 (applications that take the whole desktop, on the body: 1501 the Target Lock table's map,
//		1601 the Robot Wars arena - api.desktopLayerZ(name); the robot overlay of panels and menus sits at 2100)

//document.body.className += ' desktop-mode';
	
globals.googlemaps = null;

window.cbInitGoogleMap = function() 
{
    globals.googlemaps = new google.maps.Map(document.getElementById('ge-maps-bg'), 
	{
        center: {lat: -37.817, lng: 144.967},
        zoom: 12
    });
};

function Desktop() 
{
    var m_objThis = this;
    
	var m_objCenterCard = null;
    var m_objDesktopContainer = null;
	var m_objApplicationsIconRoot = null;
	var m_objNewTabIconRoot = null;		// taskbar, left of the time: opens another tab of this page as a child tab
	var m_objTabHandler = null;			// the shell's parent tab handler: child tabs it opened, reattached when refreshed
	var m_NEWTABICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="12" y1="12" x2="12" y2="17"/><line x1="9.5" y1="14.5" x2="14.5" y2="14.5"/></svg>';
	var m_objStarIconRoot = null;
    var m_objTimeElementRoot = null;

	var m_strCyborgDesktop = 'ge-cyborg-desktop';
	var m_STARDROPEVENT = 'cyborgdesktop-stardrop';	// raised on document when a star is dropped: detail { userID, x, y }
	var m_STARICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>';
	var m_strLauncherID = 'ge-applauncher';
	var m_USERSICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><circle cx="9" cy="9" r="2"/><circle cx="15" cy="15" r="2"/></svg>';
	var m_TERMINALICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19h8"/><path d="m4 17 6-6-6-6"/></svg>';
	var m_SETTINGSICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>';
	var m_SHUTDOWNICON = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v10"/><path d="M17.7 6.3A8 8 0 1 1 6.3 6.3"/></svg>';
	var m_CONFIGICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10"/><path d="M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h4"/><path d="M12 12h8"/><circle cx="10" cy="12" r="2"/><path d="M4 18h12"/><path d="M20 18h0"/><circle cx="18" cy="18" r="2"/></svg>';
	var m_YOUTUBEICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>';
	var m_EDITORICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>';
	// the Wiki viewer: an open book
	var m_ROBOTICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="7" y="4" width="10" height="7" rx="2"/><circle cx="10" cy="7.5" r="1"/><circle cx="14" cy="7.5" r="1"/><path d="M12 11v2M6 13h12v5H6zM8 18v3M16 18v3M4 14v3M20 14v3"/></svg>';
	var m_GRIDICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>';
	var m_TASKSICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>';
	var m_DEMOICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 7h20"/><path d="M2 11h20"/><path d="M12 14l3 3-3 3-3-3z"/><path d="M5 16l1.5 1.5L5 19l-1.5-1.5z"/><path d="M19 16l1.5 1.5L19 19l-1.5-1.5z"/></svg>';
	var m_CUBESICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 3l5 2.5v5L7 13l-5-2.5v-5z"/><path d="M17 3l5 2.5v5L17 13l-5-2.5"/><path d="M12 11l5 2.5v5L12 21l-5-2.5v-5"/></svg>';
	// the word processor: a page with a heading, lines of text and the command line's prompt
	var m_WORDICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 14h5"/><path d="M8 18l2 1-2 1"/><path d="M12 20h4"/></svg>';
	var m_WIKIICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2z"/><path d="M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/></svg>';

	// root's options pane (his Applications button), in order: applications (form name, parameters for it, tile),
	// then a heading and the system tiles that used to be root's own dock icons (an action instead of a form)
	// the Application Builder: a window with its layout, and a pencil designing in it
	var m_BUILDERICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="2" y="3" width="16" height="13" rx="2"/><path d="M2 7h16"/><path d="M5 10.5h5M5 13h3"/><path d="M13.5 20.5l1-3.5 6-6 2.5 2.5-6 6z"/></svg>';
	// what's there for whoever is logged in (found as the desktop starts): the Application Builder only for those who
	// have its project (b:)
	var m_objAvailable = { builder: false, games: false, demos: false, tasker: false, plaintext: false };
	// the applications built with the Application Builder and deployed to production (p:, one package file each):
	// found as the desktop starts, listed for everyone, refreshed when a developer deploys or removes one
	var m_arrProductionApplications = [];
	var m_arrContainerApplications = [];	// the installed groups' applications (the server's "applications"), each with its launcher category
	var m_objStartedServices = {};		// the application services running on this page, by space (started once)
	var m_arrHiddenTiles = [];				// titles of the desktop's own tiles an installed group's manifest hides ("hide": ["Wiki", ...]) - ways out it does not want
	var m_blnLockdownOpened = false;		// a locked-down site's "open" tiles (inc-lockdown.php, "desktop") have been opened (once per desktop)
	// a built application: a window with a menu bar and a form in it
	var m_APPICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18"/><path d="M7 12h6M7 15h10"/></svg>';
	// the developer's packages: boxes, one lifted into place
	var m_PACKAGESICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>';
	var m_arrApplicationList = [
		{ title: 'Text Editor', form: 'TextEditorForm', parameters: {}, icon: m_EDITORICON },
		{ title: 'YouTube', form: 'YouTubeForm', parameters: {}, icon: m_YOUTUBEICON },
		{ title: 'Robot Battle', form: 'RobotBattleForm', parameters: {}, icon: m_ROBOTICON, requires: 'games' },
		{ title: 'Game Setup', form: 'GameSetupForm', parameters: {}, icon: m_GRIDICON, requires: 'games' },
		{ title: 'Cubes', form: 'CubesForm', parameters: {}, icon: m_CUBESICON, requires: 'demos' },
		{ title: 'Demo', form: 'AmigaDemoForm', parameters: {}, icon: m_DEMOICON, requires: 'demos' },
		{ title: 'Wiki', form: 'WikiForm', parameters: {}, icon: m_WIKIICON },
		{ title: 'PlainText', form: 'PlainTextForm', parameters: {}, icon: m_WORDICON, requires: 'plaintext' },
		{ title: 'Tasker', form: 'TaskerForm', parameters: {}, icon: m_TASKSICON, requires: 'tasker' },
		{ title: 'Instructions', form: 'TextEditorForm', parameters: { reader: true, filename: 'instructions.readme' }, icon: m_EDITORICON, pin: 'first' },		// always the first tile of Applications
		{ title: 'Videos', form: 'YouTubeForm', parameters: { curated: true }, icon: m_YOUTUBEICON },
		{ heading: 'Development', requires: 'builder' },
		{ title: 'Application Builder', form: 'CyborgDesignerForm', parameters: {}, icon: m_BUILDERICON, requires: 'builder' },
		{ title: 'Packages', form: 'PackagesForm', parameters: {}, icon: m_PACKAGESICON, requires: 'builder' },
		{ heading: 'System' },
		{ title: 'Table Setup', action: 'users', icon: m_USERSICON },
		{ title: 'Terminal', form: 'CLIForm', parameters: {}, icon: m_TERMINALICON },
		{ title: 'Config', form: 'CSConfigForm', parameters: {}, icon: m_CONFIGICON },
		{ title: 'Settings', form: 'SettingsForm', parameters: {}, icon: m_SETTINGSICON },
		{ title: 'Exit', action: 'shutdown', icon: m_SHUTDOWNICON, pin: 'last' }		// always the last tile of System; in a child tab this reads 'Close' and closes the tab (see launcherList)
	];
	var m_strCLIDesktopStyles = 'ge-clidesktop-styles';
	var m_strCLITaskbar = 'ge-clitaskbar';
	var m_strCLITitlebar = 'ge-clititlebar';
	var m_strSpacePopup = getGUID();
	var m_strUserSpaces = 'ge-user-spaces';
    
	// Create desktop namespace in API
	api.desktop = {};
	api.desktop.applications = [];
	api.desktop.forms = [];
	api.desktop.users = [];

	// the desktop registers its own api with the application registry (the shell built the registry at page load); a
	// desktop made again in the same page finds the first one's registration and says so
	if (getApplicationByCode('DESKTOP') === null)
	{
		registerAPI({ code: 'DESKTOP', api: api.desktop });
	}
	else
	{
		api.print('Applications: DESKTOP is already registered by an earlier desktop of this page');
	}

	api.desktop.toporder = [];
	api.desktop.rightorder = [];
	api.desktop.bottomorder = [];
	api.desktop.leftorder = [];
	
	var ABSOLUTE_TOP_LABEL_Y = 70;
	var ABSOLUTE_BOTTOM_LABEL_Y = window.innerHeight - 90;
	var ABSOLUTE_LEFT_LABEL_X = 80;
	var ABSOLUTE_RIGHT_LABEL_X = window.innerWidth - 80;

	// POC
	
	var GOOGLEMAPSAPIKEY = '';	// no key in source: the POC below is off (line "//setupGoogleMapBackground();"); the Target Lock table takes its key from its Settings
	
	function setupGoogleMapBackground() 
	{
//return;
		// Create the map div if needed
		if (!document.getElementById('ge-maps-bg')) 
		{
			var objMap = document.createElement('div');
			objMap.id = 'ge-maps-bg';
			objMap.style.position = 'absolute';
			objMap.style.top = 0;
			objMap.style.left = 0;
			objMap.style.right = 0;
			objMap.style.bottom = 0;
			objMap.style.zIndex = 0;
			element('#' + m_strCyborgDesktop).prepend(objMap);
		}
		
		// Now load Google Maps JS API
		var script = document.createElement('script');
		script.src = 'https://maps.googleapis.com/maps/api/js?key=' + GOOGLEMAPSAPIKEY + '&callback=cbInitGoogleMap';
		document.head.appendChild(script);
	}
	
    // helpers
	
	function closeApplications() 
	{
		var arrAppIDs = [];
		var intI;

		for (intI = 0; intI < api.desktop.applications.length; intI++) 
		{
			arrAppIDs.push(api.desktop.applications[intI].applicationID);
		}
		
		for (intI = 0; intI < arrAppIDs.length; intI++) 
		{
			api.desktop.closeApplication(arrAppIDs[intI]);
		}
	}

	function element(strScope_a, strElement_a)
	{
		var objResult = null;
		var strElement = strElement_a;
		var strScope = strScope_a;

		if (strElement === undefined)
		{
			objResult = $(strScope);
		}
		else
		{
			objResult = $(strElement, strScope);
		}
		
		return objResult;
	}
	
	function escapeHTML(str_a) 
	{
		var strResult = str_a;
		
		strResult = str_replace(strResult, "&", "&amp;");
		strResult = str_replace(strResult, "<", "&lt;");
		strResult = str_replace(strResult, ">", "&gt;");
		strResult = str_replace(strResult, '"', "&quot;");
		strResult = str_replace(strResult, "'", "&#39;");
		
		return strResult;
	}

	function findRootUser() 
	{
		var objResult = null;
		
		for (var intI = 0; intI < api.desktop.users.length; intI++) 
		{
			if (api.desktop.users[intI].type === 'root') 
			{
				objResult = api.desktop.users[intI];
				break;
			}
		}
		
		return objResult;
	}

	function getRandomColor() 
	{
		var arrColors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
		return arrColors[Math.floor(Math.random() * arrColors.length)];
	}

	function getRotationByOrientation(strOrientation_a)
	{
		var fltResult = 0;
		
		if (strOrientation_a) 
		{
			switch(strOrientation_a) 
			{
				case '^': fltResult = 0; break;	// 0 degrees
				case 'v': fltResult = 3.1416; break;	// 180 degrees
				case '>': fltResult = 1.5708; break;	// 90 degrees
				case '<': fltResult = 4.7124; break;	// 270 degrees
				default: fltResult = 0; break;	// 0 degrees
			}
		}
		
		return fltResult;
	}

	function isFunction(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	}

	function recalculateAllSpaces() 
	{
		// FIRST: Remove all orphaned labels
		element('.ge-space-label').each(function() 
		{
			var strLabelID = element(this).attr('id');
			if (strLabelID && strLabelID.startsWith('ge-label-')) 
			{
				var strUserID = strLabelID.replace('ge-label-', '');
				var objUser = m_objThis.findUserByID(strUserID);
				if (!objUser) 
				{
					// User no longer exists, remove orphaned label
					element(this).remove();
				}
			}
		});

		// Process all users in one loop
		for (var intI = 0; intI < api.desktop.users.length; intI++) 
		{
			var objUser = api.desktop.users[intI];
			if (objUser.type === 'root') 
			{
				// Root: resize existing space AND update rotation
				var objDimensions = m_objThis.calculateSpaceForUser(objUser.id);
				var objRootSpace = element('#' + objUser.spaceID);
				
				if (objRootSpace.length > 0) 
				{
					objRootSpace.css({
						'top': objDimensions.top + 'px',
						'left': objDimensions.left + 'px',
						'width': objDimensions.width + 'px',
						'height': objDimensions.height + 'px'
					});
					
					// Update rotation for root inner div
					var fltRotation = getRotationByOrientation(objUser.orientation);

					// Update each icon
					objRootSpace.find('.ge-clidesktoptaskbar-icon').css('transform', 'rotate(' + fltRotation + 'rad)');
				}
			} 
			else 
			{
				// Non-root: remove and recreate
				element('#ge-user-space-' + objUser.id).remove();
				element('#ge-label-' + objUser.id).remove();
				createUserSpace(objUser.id, 'unknown');
			}
			
			// UPDATE LABEL POSITIONS FOR ALL USERS
			var objNewDimensions = m_objThis.calculateSpaceForUser(objUser.id);
			var objLabel = element('#ge-label-' + objUser.id);
			if (objLabel.length > 0) 
			{
				if (api.desktop.toporder.indexOf(objUser.id) !== -1) 
				{
					objLabel.css({
						'top': ABSOLUTE_TOP_LABEL_Y + 'px',
						'left': (objNewDimensions.left + objNewDimensions.width / 2) + 'px'
					});
				}
				else if (api.desktop.bottomorder.indexOf(objUser.id) !== -1) 
				{
					objLabel.css({
						'top': ABSOLUTE_BOTTOM_LABEL_Y + 'px',
						'left': (objNewDimensions.left + objNewDimensions.width / 2) + 'px'
					});
				}
				else if (api.desktop.leftorder.indexOf(objUser.id) !== -1) 
				{
					objLabel.css({
						'top': (objNewDimensions.top + objNewDimensions.height / 2) + 'px',
						'left': ABSOLUTE_LEFT_LABEL_X + 'px'
					});
				}
				else if (api.desktop.rightorder.indexOf(objUser.id) !== -1) 
				{
					objLabel.css({
						'top': (objNewDimensions.top + objNewDimensions.height / 2) + 'px',
						'left': ABSOLUTE_RIGHT_LABEL_X + 'px'
					});
				}
				else
				{
					// default: keep at user panel center
					objLabel.css({
						'top': (objNewDimensions.top + objNewDimensions.height / 2) + 'px',
						'left': (objNewDimensions.left + objNewDimensions.width / 2) + 'px'
					});
				}
			}
		}

		// the table as it is now, kept for the next time the desktop starts
		saveCurrentTable();
	}

	function removeCenterCard()
	{
		m_objCenterCard.remove();
	}

	function renderUsers() 
	{
		var arrUsers, strUserID, objUser, strCellDeletes, strCellUsers, strCellOrientations;

		// Set single table center 
		//element('.ge-user-grid-table .ge-cell-4-4').html("Table");

		// TOP (deletes in row 1, users in row 2, orientations in row 3)
		strCellDeletes = '<span class="gs-nop-user">&nbsp;</span>';
		strCellUsers = '<span class="gs-add-user ge-add-user">+</span>';
		strCellOrientations = '<span class="gs-nop-user">&nbsp;</span>';
		arrUsers = api.desktop.toporder.slice();
		while (arrUsers.length > 0) 
		{
			strUserID = arrUsers.shift();
			objUser = m_objThis.findUserByID(strUserID);
			strCellDeletes += '<span class="gs-delete-user ge-delete-user" data-user-id="' + strUserID + '">&#10005;</span>';
			strCellDeletes += '<span class="gs-nop-user">&nbsp;</span>';
			strCellUsers += '<span class="gs-user-name ge-user-name" style="font-weight:bold;" data-user-id="' + strUserID + '">' + escapeHTML(objUser.name) + '</span>';
			strCellUsers += '<span class="gs-add-user ge-add-user" data-user-id="' + strUserID + '">+</span>';
			strCellOrientations += '<span class="gs-orientation ge-orientation" data-user-id="' + strUserID + '" style="cursor:pointer; font-weight:bold;">' + orientationGlyph(objUser.orientation) + '</span>';
			strCellOrientations += '<span class="gs-nop-user">&nbsp;</span>';
		}
		element('.ge-user-grid-table .ge-cell-4-1').html(strCellDeletes);      // Outer
		element('.ge-user-grid-table .ge-cell-4-2').html(strCellUsers);       // Middle  
		element('.ge-user-grid-table .ge-cell-4-3').html(strCellOrientations); // Inner

		// RIGHT (deletes in col 7, users in col 6, orientations in col 5)
		strCellDeletes = '<span class="gs-nop-delete">&nbsp;</span><br>';
		strCellUsers = '<span class="gs-add-user ge-add-user">+</span><br>';
		strCellOrientations = '<span class="gs-nop-delete">&nbsp;</span><br>';
		arrUsers = api.desktop.rightorder.slice();
		while (arrUsers.length > 0) 
		{
			strUserID = arrUsers.shift();
			objUser = m_objThis.findUserByID(strUserID);
			strCellDeletes += '<span class="gs-delete-user ge-delete-user" data-user-id="' + strUserID + '">&#10005;</span><br>';
			strCellDeletes += '<span class="gs-nop-delete">&nbsp;</span><br>';
			strCellUsers += '<span class="gs-user-name ge-user-name" style="font-weight:bold;" data-user-id="' + strUserID + '">' + escapeHTML(objUser.name) + '</span><br>';
			strCellUsers += '<span class="gs-add-user ge-add-user" data-user-id="' + strUserID + '">+</span><br>';
			strCellOrientations += '<span class="gs-orientation ge-orientation" data-user-id="' + strUserID + '" style="cursor:pointer; font-weight:bold;">' + orientationGlyph(objUser.orientation) + '</span><br>';
			strCellOrientations += '<span class="gs-nop-delete">&nbsp;</span><br>';
		}
		element('.ge-user-grid-table .ge-cell-7-4').html(strCellDeletes);      // Outer
		element('.ge-user-grid-table .ge-cell-6-4').html(strCellUsers);       // Middle
		element('.ge-user-grid-table .ge-cell-5-4').html(strCellOrientations); // Inner

		// BOTTOM (deletes in row 7, users in row 6, orientations in row 5) 
		strCellDeletes = '<span class="gs-nop-user">&nbsp;</span>';
		strCellUsers = '<span class="gs-add-user ge-add-user">+</span>';
		strCellOrientations = '<span class="gs-nop-user">&nbsp;</span>';
		arrUsers = api.desktop.bottomorder.slice();
		while (arrUsers.length > 0) 
		{
			strUserID = arrUsers.pop();
			objUser = m_objThis.findUserByID(strUserID);
			if (objUser.type === "root") 
			{
				// Show "End" or "Side" instead of delete button
				var strTablePosition = objUser.tablePosition || 'Side';
				strCellDeletes = '<span class="gs-table-position ge-table-position" data-user-id="' + strUserID + '" style="cursor:pointer; font-weight:bold; color: #FFD700;">' + strTablePosition + '</span>' + strCellDeletes;
			} 
			else 
			{
				strCellDeletes = '<span class="gs-delete-user ge-delete-user" data-user-id="' + strUserID + '">&#10005;</span>' + strCellDeletes;
			}
			strCellDeletes = '<span class="gs-nop-user">&nbsp;</span>' + strCellDeletes;
			strCellUsers = '<span class="gs-user-name ge-user-name" style="font-weight:bold;" data-user-id="' + strUserID + '">' + escapeHTML(objUser.name) + '</span>' + strCellUsers;
			strCellUsers = '<span class="gs-add-user ge-add-user" data-user-id="' + strUserID + '">+</span>' + strCellUsers;
			strCellOrientations = '<span class="gs-orientation ge-orientation" data-user-id="' + strUserID + '" style="cursor:pointer; font-weight:bold;">' + orientationGlyph(objUser.orientation) + '</span>' + strCellOrientations;
			strCellOrientations = '<span class="gs-nop-user">&nbsp;</span>' + strCellOrientations;
		}
		element('.ge-user-grid-table .ge-cell-4-7').html(strCellDeletes);      // Outer
		element('.ge-user-grid-table .ge-cell-4-6').html(strCellUsers);       // Middle
		element('.ge-user-grid-table .ge-cell-4-5').html(strCellOrientations); // Inner

	   // LEFT (deletes in col 1, users in col 2, orientations in col 3)
		strCellDeletes = '<span class="gs-nop-delete">&nbsp;</span><br>';
		strCellUsers = '<span class="gs-add-user ge-add-user">+</span><br>';
		strCellOrientations = '<span class="gs-nop-delete">&nbsp;</span><br>';
		arrUsers = api.desktop.leftorder.slice();
		while (arrUsers.length > 0) 
		{
			strUserID = arrUsers.pop();
			objUser = m_objThis.findUserByID(strUserID);
			strCellDeletes = '<span class="gs-delete-user ge-delete-user" data-user-id="' + strUserID + '">&#10005;</span><br>' + strCellDeletes;
			strCellDeletes = '<span class="gs-nop-delete">&nbsp;</span><br>' + strCellDeletes;
			strCellUsers = '<span class="gs-user-name ge-user-name" style="font-weight:bold;" data-user-id="' + strUserID + '">' + escapeHTML(objUser.name) + '</span><br>' + strCellUsers;
			strCellUsers = '<span class="gs-add-user ge-add-user" data-user-id="' + strUserID + '">+</span><br>' + strCellUsers;
			strCellOrientations = '<span class="gs-orientation ge-orientation" data-user-id="' + strUserID + '" style="cursor:pointer; font-weight:bold;">' + orientationGlyph(objUser.orientation) + '</span><br>' + strCellOrientations;
			strCellOrientations = '<span class="gs-nop-delete">&nbsp;</span><br>' + strCellOrientations;
		}
		element('.ge-user-grid-table .ge-cell-1-4').html(strCellDeletes);      // Outer
		element('.ge-user-grid-table .ge-cell-2-4').html(strCellUsers);       // Middle
		element('.ge-user-grid-table .ge-cell-3-4').html(strCellOrientations); // Inner

		bind_AddUserC();
		bind_DeleteUserC();
		bind_EditUserNameC();
		bind_ChangeOrientationC();
		bind_ToggleTablePositionC();

		// the table as it is now, kept for the next time the desktop starts
		saveCurrentTable();
	}

	function str_replace(str_a, strOld_a, strNew_a)
	{
		var blnSubset = false;
		var strOld = strOld_a + '';	// force them to strings
		var strNew = strNew_a + '';	// force them to strings
		var strResult = str_a + '';	// force them to strings

		if (strOld === undefined)
		{
			strOld = '';
		}

		if (strNew === undefined)
		{
			strNew = '';
		}

		if (strResult === undefined)
		{
			strResult = '';
		}

		// if the old is a subset of the new, we would get into an infinite loop, so we need ot make it temporarily not a subset
		if (strNew.indexOf(strOld) >= 0)
		{
			strNew = str_replace(strNew, strOld, '__OLD__');
			blnSubset = true;
		}

		while (strResult.indexOf(strOld) >= 0)
		{
			strResult = strResult.replace(strOld, strNew);
		}

		// if we had a subset, revert it
		if (blnSubset)
		{
			strResult = str_replace(strResult, '__OLD__', strOld);
		}

		return strResult;
	}

    function updateTime() 
    {
        if (m_objTimeElementRoot) 
        {
            var objNow = new Date();
            var strTime = objNow.getHours().toString().padStart(2, '0') + ':' + 
                         objNow.getMinutes().toString().padStart(2, '0') + ':' + 
                         objNow.getSeconds().toString().padStart(2, '0');
            m_objTimeElementRoot.text(strTime);
        }

        setTimeout(updateTime, 1000);
    }
	
	// initilisation

	function bindRootSpaceContent() 
	{
		if (api.desktop.rootdesktop)
		{
			bind_ApplicationsRootCT();

			if (!isChildTab())
			{
				bind_NewTabRootCT();
			}
			bind_NameLabelsC();
			bind_StarCT(m_objStarIconRoot, findRootUser() ? findRootUser().id : null);
			
			m_objCenterCard.on('click touchstart', onClick_CenterCard);

			// auto-fade out
			setTimeout(function() 
			{
				m_objCenterCard.fadeOut(2000, function() 
				{
					removeCenterCard();
				});
			}, 2000);
		}
	}
    
	function createDefaultDesktop() 
	{
		initializeUserSpaces();

		// Create root space immediately - full screen
		var objRootUser = findRootUser();

		createDesktopCSS(function()
		{
			createDesktopContainer();
			applyBackground();
			createUserSpacesLayer();

			var objUserSpace = createUserSpace(objRootUser.id, 'root');

			// Create root space content (taskbar and center card)
			api.desktop.rootdesktop = objUserSpace; //element('#' + objRootUser.spaceID);

			createRootSpaceContent();
			bindRootSpaceContent();

			// the table as it was last time (every seat, as it was arranged)
			restoreCurrentTable();

			// what's there for this person (the Application Builder, for those who have it)
			checkAvailable();

			api.print('Default desktop created');
			
			// Load and initialize desktop API extensions
			api.loadFile('desktop_api.js', function(objResponse_a) 
			{
				if (objResponse_a.error.length === 0) 
				{
					api.print('Loading desktop API extensions...');
					eval(objResponse_a.content);
					var desktopAPI = new DesktopAPI(m_objThis);
					desktopAPI.initialise();
					api.print('Desktop API extensions loaded');
					// the shell's language: every window's layout and text is picked by it (api.desktop.language)
					api.desktop.languageRead(function(strLanguage_a) { api.print('Language: ' + strLanguage_a); });
				}
				else 
				{
					api.print('No desktop API file found, using basic functionality');
				}
			});
		});

		element(window).on('resize', function() 
		{
			// Update the absolute positioning constants first
			ABSOLUTE_BOTTOM_LABEL_Y = window.innerHeight - 90;
			ABSOLUTE_RIGHT_LABEL_X = window.innerWidth - 80;
			
			// Then recalculate all spaces (which repositions taskbars)
			recalculateAllSpaces();
		});
	}

	// the desktop's background, from Settings (kept for this table in the browser): an image from a space, or a
	// YouTube video playing muted and looping behind everything; touches pass through it
	var m_STRDESKTOPCONFIG = 'cyborgshell-config-desktop';
	var m_fnBackgroundSoundOn = null;		// waiting for the first touch to turn the background video's sound on

	function youTubeID(strText_a)
	{
		var strText = String(strText_a || '');
		var arrMatch = strText.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
		var strResult = '';

		if (arrMatch)
		{
			strResult = arrMatch[1];
		}
		else if (/^[A-Za-z0-9_-]{11}$/.test(strText))
		{
			strResult = strText;
		}

		return strResult;
	}

	// the desktop's settings: what this browser saved, over the site's defaults (a locked-down site's "settings" -
	// a background image, say - so every visitor's desktop starts the way the site wants and Settings still wins)
	function loadDesktopSettings()
	{
		var objResult = {};
		var objSaved = {};
		var objDefaults = null;
		var strKey = '';

		try
		{
			objSaved = JSON.parse(window.localStorage.getItem(m_STRDESKTOPCONFIG) || '{}') || {};
		}
		catch (objError_a)
		{
			objSaved = {};
		}
		objDefaults = (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.lockdown && window.g_objCyborgShellConfig.lockdown.desktop) ? window.g_objCyborgShellConfig.lockdown.desktop.settings : null;
		if (objDefaults && (typeof objDefaults === 'object'))
		{
			for (strKey in objDefaults) { if (Object.prototype.hasOwnProperty.call(objDefaults, strKey)) { objResult[strKey] = objDefaults[strKey]; } }
		}
		for (strKey in objSaved) { if (Object.prototype.hasOwnProperty.call(objSaved, strKey)) { objResult[strKey] = objSaved[strKey]; } }

		return objResult;
	}

	function stopWaitingForSound()
	{
		if (m_fnBackgroundSoundOn)
		{
			document.removeEventListener('keydown', m_fnBackgroundSoundOn, true);
			document.removeEventListener('mousedown', m_fnBackgroundSoundOn, true);
			document.removeEventListener('pointerup', m_fnBackgroundSoundOn, true);
			document.removeEventListener('touchend', m_fnBackgroundSoundOn, true);
			m_fnBackgroundSoundOn = null;
		}
	}

	// the background picture fetched by name (js/assets.js) and shown, when it is still the one the settings ask for
	function applyBackgroundAsset(objLayer_a, strName_a)
	{
		var objTypes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif' };
		var strType = objTypes[strName_a.split('.').pop().toLowerCase()] || 'image/jpeg';

		window.assetFetch(strName_a, function(blnOk_a, strContent_a)
		{
			if (blnOk_a && (String(loadDesktopSettings().backgroundImage) === strName_a))
			{
				objLayer_a.css({ 'background-image': 'url("data:' + strType + ';base64,' + strContent_a + '")' });
			}
		});
	}

	function applyBackground()
	{
		var objSettings = loadDesktopSettings();
		var objLayer = element('#ge-desktopbackground');
		var strID = objSettings.youtube ? youTubeID(objSettings.youtubeURL) : '';
		var strFit = objSettings.backgroundFit || 'cover';
		var blnSoundNow = false;

		if (objLayer.length === 0)
		{
			objLayer = element('<div id="ge-desktopbackground" style="position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: 0; overflow: hidden; pointer-events: none;"></div>');
			if (m_objDesktopContainer)
			{
				m_objDesktopContainer.prepend(objLayer);
			}
			else
			{
				element('body').prepend(objLayer);
			}
		}
		objLayer.html('').css({ 'background-image': 'none' });
		stopWaitingForSound();
		if (strID.length > 0)
		{
			// sized to cover the screen whatever its shape (16:9 video), centred. Browsers only play video with sound
			// once someone has interacted with the page: typing "desktop" and Return counts, so usually it starts with
			// sound; if nobody has yet, it starts muted and its sound comes on at the first key, click or touch
			blnSoundNow = objSettings.youtubeSound && window.navigator && window.navigator.userActivation && window.navigator.userActivation.hasBeenActive;
			objLayer.html('<iframe class="ge-desktopvideo" src="https://www.youtube.com/embed/' + strID + '?autoplay=1&mute=' + (blnSoundNow ? '0' : '1') + '&loop=1&playlist=' + strID + '&controls=0&modestbranding=1&playsinline=1&rel=0&enablejsapi=1" ' +
				'style="position: absolute; left: 50%; top: 50%; width: 100vw; height: 56.25vw; min-width: 177.78vh; min-height: 100vh; transform: translate(-50%, -50%); border: 0; pointer-events: none;" allow="autoplay; encrypted-media"></iframe>');
			if (objSettings.youtubeSound && !blnSoundNow)
			{
				m_fnBackgroundSoundOn = function()
				{
					var objFrame = objLayer.find('.ge-desktopvideo')[0];

					if (objFrame && objFrame.contentWindow)
					{
						objFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
						objFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [100] }), '*');
					}
					stopWaitingForSound();
				};
				// the events browsers count as someone interacting: a key, a mouse press, a finger or pen lifted
				document.addEventListener('keydown', m_fnBackgroundSoundOn, true);
				document.addEventListener('mousedown', m_fnBackgroundSoundOn, true);
				document.addEventListener('pointerup', m_fnBackgroundSoundOn, true);
				document.addEventListener('touchend', m_fnBackgroundSoundOn, true);
			}
		}
		else if (objSettings.backgroundImage)
		{
			objLayer.css({
				'background-size': (strFit === 'tile') ? 'auto' : strFit,
				'background-repeat': (strFit === 'tile') ? 'repeat' : 'no-repeat',
				'background-position': 'center center'
			});
			if ((typeof window.assetKnown === 'function') && window.assetKnown(String(objSettings.backgroundImage)))
			{
				// a picture the site lists as an asset comes through the web service like the rest of the page, not by address
				applyBackgroundAsset(objLayer, String(objSettings.backgroundImage));
			}
			else
			{
				objLayer.css({ 'background-image': 'url("' + String(objSettings.backgroundImage).replace(/"/g, '%22') + '")' });
			}
		}
	}

	api.desktop.applyBackground = function()
	{
		applyBackground();
	};

	api.desktop.youTubeID = function(strText_a)
	{
		return youTubeID(strText_a);
	};

	function createDesktopContainer() 
	{
		// Create main desktop container
		m_objDesktopContainer = element('<div id="' + m_strCyborgDesktop + '" class="gs-clicontainer">');
		
		// Create header
		//var objHeader = element('<div class="gs-desktopheader">');
		//objHeader.html('<span style="float: left;">CyborgDesktop v1.0 RC1 - Build 20250710</span><span style="float: right; margin-right: 20px;">By PrimalNinja 2025</span><div style="clear: both;"></div>');

		// Add elements to header container only
		//m_objDesktopContainer.append(objHeader);

		// bindings
		// m_objDesktopContainer.off('click').on('click', function(objEvent_a) 
		// {
			// if (objEvent_a.target === m_objDesktopContainer[0]) 
			// {
				// removeCenterCard();
			// }
		// });

		// Add container to body
		element('body').append(m_objDesktopContainer);
		
		// Google Maps POC
		//setupGoogleMapBackground();
	}

	function createDesktopCSS(cb_a) 
	{
		var $objExistingCSS = element('#' + m_strCLIDesktopStyles);

		if ($objExistingCSS.length === 0)
		{
			api.loadFile('desktop.css', function(objResponse_a) 
			{
				if (objResponse_a.error.length === 0) 
				{
					api.print('Desktop CSS loaded');
					// Use the loaded CSS content!
					var strCSS = '<style id="' + m_strCLIDesktopStyles + '">' + objResponse_a.content + '</style>';
					element('head').append(strCSS);
				}
				else 
				{
					api.print('No desktop CSS found');
				}
				
				if (isFunction(cb_a))
				{
					cb_a();
				}
			});
		}
		else
		{
			// If already exists, just call the callback
			if (isFunction(cb_a)) 
			{
				cb_a();
			}
		}
	}

	function createRootSpaceContent() 
	{
		if (api.desktop.rootdesktop)
		{
			// Create center card
			m_objCenterCard = element('<div class="gs-center-card">').html('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 64px; height: 64px; color: #FFD700; margin: 0 auto 16px;"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg><h1>CyborgDesktop</h1><p>Web-based desktop environment</p><p style="color: #888; font-size: 14px;">By your command...</p>');

			// Get root user orientation for icon rotation
			var objRootUser = findRootUser();
			var fltRotation = 0;
			if (objRootUser) 
			{
				fltRotation = getRotationByOrientation(objRootUser.orientation);
			}

			// Create taskbar
			var objTaskbar = element('<div class="gs-clidesktoptaskbar ge-clidesktoptaskbar">');
			var objSpacer1 = element('<div style="flex: 1;"></div>');
			var objTaskbarIcons = element('<div class="gs-clidesktoptaskbar-icons">');
			var objSpacer2 = element('<div style="flex: 1;"></div>');

			// Create icons WITH rotation
			m_objApplicationsIconRoot = element('<div class="gs-clidesktoptaskbar-icon ge-clidesktoptaskbar-icon" title="Applications" style="transform: rotate(' + fltRotation + 'rad); transform-origin: center;">').html('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27,6.96 12,12.01 20.73,6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>');
			m_objStarIconRoot = element('<div class="gs-clidesktoptaskbar-icon ge-clidesktoptaskbar-icon" title="Star: drag onto a cube to take it" style="transform: rotate(' + fltRotation + 'rad); transform-origin: center; color: #FFD700;">').html(m_STARICON);

			objTaskbarIcons.append(m_objApplicationsIconRoot);
			objTaskbarIcons.append(m_objStarIconRoot);
			
			objTitle = element('<span style="color: yellow; font-family: monospace; font-size: 14px; transform: rotate(-' + fltRotation + 'rad); transform-origin: center;">Cyborg Desktop</span>');

			// Counter-rotate the time text so it stays readable
			m_objTimeElementRoot = element('<span style="color: yellow; font-family: monospace; font-size: 14px; transform: rotate(-' + fltRotation + 'rad); transform-origin: center;">');

			m_objNewTabIconRoot = element('<div class="gs-clidesktoptaskbar-icon ge-clidesktoptaskbar-icon" title="Open another tab of CyborgShell" style="transform: rotate(' + fltRotation + 'rad); transform-origin: center; margin-right: 10px;">').html(m_NEWTABICON);
			objTaskbar.append(objTitle);
			objTaskbar.append(objSpacer1);
			objTaskbar.append(objTaskbarIcons);
			objTaskbar.append(objSpacer2);

			// a child tab (opened by a desktop's new-tab icon, it was given its id) says so and opens no tabs of its own;
			// a page embedded in a host application has no browser tabs to open, so the icon is not shown there
			if (isChildTab())
			{
				objTitle.text('Cyborg Desktop (tab)');
			}
			else if (!isEmbedded())
			{
				objTaskbar.append(m_objNewTabIconRoot);
			}

			objTaskbar.append(m_objTimeElementRoot);

			// Add center card to ROTATED inner (rotates with orientation)
			if (api.desktop.rootInner) 
			{
				//api.desktop.rootInner.append(m_objCenterCard);
				element('#' + m_strCyborgDesktop).prepend(m_objCenterCard);
			}
			
			// Add taskbar to NON-ROTATED outer space (stays positioned like simple taskbars)
			if (api.desktop.rootSpace) 
			{
				api.desktop.rootSpace.append(objTaskbar);
			}
			else 
			{
				// Fallback to original behavior
				api.desktop.rootdesktop.append(objTaskbar);
			}
			
			// Start time update
			updateTime();
		}
	}
	
	// a user's space (its glass band and the dock in it) double-clicked or double-tapped anywhere but an icon vanishes
	// at once with the user's name label, lets touches through to whatever is beneath, and fades back in after 3
	// seconds; doing it again while hidden starts the 3 seconds again
	function bind_TaskbarHideC(objTaskbar_a, strUserID_a)
	{
		var objLastTap = null;
		var intTimer = 0;
		var strPointerEvents = objTaskbar_a.css('pointer-events') || '';

		function onBar(objEvent_a)
		{
			return (element(objEvent_a.target).closest('.ge-clidesktoptaskbar-icon').length === 0);
		}

		function hideBar()
		{
			if (intTimer)
			{
				clearTimeout(intTimer);
			}
			objTaskbar_a.css({ 'transition': 'none', 'opacity': '0', 'pointer-events': 'none' });
			element('#ge-label-' + strUserID_a).css({ 'transition': 'none', 'opacity': '0', 'pointer-events': 'none' });
			intTimer = setTimeout(function()
			{
				intTimer = 0;
				objTaskbar_a.css({ 'transition': 'opacity 0.6s ease-in', 'opacity': '1', 'pointer-events': strPointerEvents });
				element('#ge-label-' + strUserID_a).css({ 'transition': 'opacity 0.6s ease-in', 'opacity': '1', 'pointer-events': '' });
			}, 3000);
		}

		objTaskbar_a.on('dblclick', function(objEvent_a)
		{
			if (onBar(objEvent_a))
			{
				hideBar();
			}
		});
		objTaskbar_a.on('touchend', function(objEvent_a)
		{
			var objTouch = (objEvent_a.originalEvent && objEvent_a.originalEvent.changedTouches) ? objEvent_a.originalEvent.changedTouches[0] : null;
			var intNow = new Date().getTime();

			if (objTouch && onBar(objEvent_a))
			{
				if (objLastTap && (intNow - objLastTap.time < 350) && (Math.abs(objTouch.clientX - objLastTap.x) < 40) && (Math.abs(objTouch.clientY - objLastTap.y) < 40))
				{
					objLastTap = null;
					hideBar();
				}
				else
				{
					objLastTap = { time: intNow, x: objTouch.clientX, y: objTouch.clientY };
				}
			}
		});
	}

	function createSimpleTaskbar(strUserID_a)
	{
		var objUser = m_objThis.findUserByID(strUserID_a);
		var strPosition = '';
		
		// Position based on which SIDE of table user is on, not orientation
		var strTableSide = '';
		if (api.desktop.toporder.indexOf(strUserID_a) !== -1) 
		{
			strTableSide = 'top';
		} 
		else if (api.desktop.bottomorder.indexOf(strUserID_a) !== -1) 
		{
			strTableSide = 'bottom';
		} 
		else if (api.desktop.leftorder.indexOf(strUserID_a) !== -1) 
		{
			strTableSide = 'left';
		} 
		else if (api.desktop.rightorder.indexOf(strUserID_a) !== -1) 
		{
			strTableSide = 'right';
		}
		
		// Minimal sizing - just wider than 1 icon
		switch(strTableSide) 
		{
			case 'top': 
				strPosition = 'position: absolute; top: 10px; left: 50%; transform: translateX(-50%); width: 48px; height: 40px;';
				break;
			case 'bottom':
				strPosition = 'position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); width: 48px; height: 40px;';
				break;
			case 'left':
				strPosition = 'position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 40px; height: 48px; flex-direction: column;';
				break;
			case 'right':
				strPosition = 'position: absolute; right: 10px; top: 50%; transform: translateY(-50%); width: 40px; height: 48px; flex-direction: column;';
				break;
			default:
				// as per bottom
				strPosition = 'position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); width: 48px; height: 40px;';
				break;
		}
		
		var fltRotation = getRotationByOrientation(objUser.orientation);
		
		var objTaskbar = element('<div class="gs-simple-taskbar" style="' + strPosition + ' display: flex; align-items: center; justify-content: center; padding: 4px;">');
		
		//var objTerminalIcon = element('<div class="gs-clidesktoptaskbar-icon" title="Terminal" style="transform: rotate(' + fltRotation + 'rad); transform-origin: center;">').html('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19h8"/><path d="m4 17 6-6-6-6"/></svg>');
		
		var objStarIcon = element('<div class="gs-clidesktoptaskbar-icon ge-clidesktoptaskbar-icon" title="Star: drag onto a cube to take it" style="transform: rotate(' + fltRotation + 'rad); transform-origin: center; color: #FFD700;">').html(m_STARICON);

		// the Applications square (Hello) is hidden for other users for now: their dock is just their star
		bind_StarCT(objStarIcon, strUserID_a);

		objTaskbar.append(objStarIcon);
		
		return objTaskbar;
	}

	function createUserSpace(strUserID_a, strEdge_a) 
	{
		element('#ge-user-space-' + strUserID_a).remove();

		var objDimensions = m_objThis.calculateSpaceForUser(strUserID_a);
		var objUser = m_objThis.findUserByID(strUserID_a);
		var strSpaceID = objUser.spaceID;

		var objUserSpace = element('<div id="' + strSpaceID + '" class="gs-user-space ge-user-space"></div>');

		objUserSpace.css({
			'height': objDimensions.height + 'px',
			'left': objDimensions.left + 'px',
			'pointer-events': 'auto',
			'position': 'fixed',
			'top': objDimensions.top + 'px',
			'width': objDimensions.width + 'px',
			'z-index': 1
		});
			
		objUserSpace.addClass('gs-user-space-glass');
		bind_TaskbarHideC(objUserSpace, strUserID_a);

		var fltRotation = getRotationByOrientation(objUser.orientation);

		var objInner = element('<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;transform: rotate(' + fltRotation + 'rad);transform-origin:center center;"></div>');

		// --- ABSOLUTE COORDINATE BLOCK (manual per relevant axis) ---
		var intLabelTop = window.innerHeight / 2;
		var intLabelLeft = window.innerWidth / 2;

		if (api.desktop.toporder.indexOf(strUserID_a) !== -1) 
		{
			intLabelTop = ABSOLUTE_TOP_LABEL_Y;
		}
		else if (api.desktop.bottomorder.indexOf(strUserID_a) !== -1) 
		{
			intLabelTop = ABSOLUTE_BOTTOM_LABEL_Y;
		}
		else if (api.desktop.leftorder.indexOf(strUserID_a) !== -1) 
		{
			intLabelLeft = ABSOLUTE_LEFT_LABEL_X;
		}
		else if (api.desktop.rightorder.indexOf(strUserID_a) !== -1) 
		{
			intLabelLeft = ABSOLUTE_RIGHT_LABEL_X;
		}

		var objLabel = element('<div id="ge-label-' + strUserID_a + '" class="gs-space-label ge-space-label" style="background: rgba(0,0,0,0.8); color: yellow; padding: 2px 8px; font-family: monospace; font-size: 12px; border-radius: 3px; position: fixed; top: ' + intLabelTop + 'px; left: ' + intLabelLeft + 'px; transform: translateX(-50%) rotate(' + objUser.labelOrientation + 'rad); transform-origin: center center; white-space: nowrap; min-width: fit-content;">' +
			labelText(objUser) + '</div>');
		element('body').append(objLabel);

		if (objUser.type !== 'root') 
		{
			var objSimpleTaskbar = createSimpleTaskbar(strUserID_a);
			objUserSpace.append(objSimpleTaskbar);
		} 
		else 
		{
			api.desktop.rootInner = objInner;
			api.desktop.rootSpace = objUserSpace;
		}
			
		element('#' + m_strUserSpaces).append(objUserSpace);

		return objUserSpace;
	}

	// orientation shown as an arrow (^ > v < kept as the stored values)
	function orientationGlyph(strOrientation_a)
	{
		var objGlyphs = { '^': '&#8593;', '>': '&#8594;', 'v': '&#8595;', '<': '&#8592;' };

		return objGlyphs[strOrientation_a] || '&#8593;';
	}

	function labelText(objUser_a)
	{
		return escapeHTML(currentSeatName(objUser_a)) + ' ' + orientationGlyph(objUser_a.orientation);
	}

	// ---- seats: each has its OS name (Table Setup's, user.name); an application may name a seat its own way while
	// its window is open ("CPU 1", a character...), and when that window closes the seat shows its OS name again. The
	// names stack: the newest shows, and taking one away shows the one beneath (or the OS name)
	var m_objSeatNames = {};		// seat id -> [{ owner, name }], newest last

	function currentSeatName(objUser_a)
	{
		var arrNames = m_objSeatNames[objUser_a.id] || [];

		return (arrNames.length > 0) ? arrNames[arrNames.length - 1].name : objUser_a.name;
	}

	function refreshSeatLabel(strSeatID_a)
	{
		var objUser = m_objThis.findUserByID(strSeatID_a);

		if (objUser)
		{
			element('#ge-label-' + strSeatID_a).html(labelText(objUser));
		}
	}

	// every seat round the table, clockwise from Root (seen from above: Root's side right to left, then the left side
	// upwards, the top left to right, the right side downwards)
	function seatsClockwise()
	{
		var arrRing = api.desktop.bottomorder.slice(0).reverse().concat(api.desktop.leftorder.slice(0).reverse(), api.desktop.toporder, api.desktop.rightorder);
		var objRoot = findRootUser();
		var intStart = objRoot ? Math.max(arrRing.indexOf(objRoot.id), 0) : 0;
		var arrResult = [];
		var objUser = null;
		var intI = 0;

		for (intI = 0; intI < arrRing.length; intI++)
		{
			objUser = m_objThis.findUserByID(arrRing[(intStart + intI) % arrRing.length]);
			if (objUser)
			{
				arrResult.push(objUser);
			}
		}

		return arrResult;
	}

	api.desktop.getSeatsClockwise = function()
	{
		return seatsClockwise();
	};

	api.desktop.getSeatName = function(strSeatID_a)
	{
		var objUser = m_objThis.findUserByID(strSeatID_a);

		return objUser ? currentSeatName(objUser) : '';
	};

	api.desktop.getSeatOSName = function(strSeatID_a)
	{
		var objUser = m_objThis.findUserByID(strSeatID_a);

		return objUser ? objUser.name : '';
	};

	// an application's name for a seat while it's running (owner: its window's id); replaces that owner's earlier one
	api.desktop.setSeatName = function(strSeatID_a, strName_a, strOwner_a)
	{
		var arrNames = m_objSeatNames[strSeatID_a] || [];
		var arrKept = [];
		var intI = 0;

		for (intI = 0; intI < arrNames.length; intI++)
		{
			if (arrNames[intI].owner !== strOwner_a)
			{
				arrKept.push(arrNames[intI]);
			}
		}
		arrKept.push({ owner: strOwner_a, name: String(strName_a) });
		m_objSeatNames[strSeatID_a] = arrKept;
		refreshSeatLabel(strSeatID_a);
	};

	// everything an owner named, taken away (the desktop does this when its window closes)
	api.desktop.clearSeatNames = function(strOwner_a)
	{
		var strSeatID = '';
		var arrKept = [];
		var intI = 0;

		for (strSeatID in m_objSeatNames)
		{
			if (m_objSeatNames.hasOwnProperty(strSeatID))
			{
				arrKept = [];
				for (intI = 0; intI < m_objSeatNames[strSeatID].length; intI++)
				{
					if (m_objSeatNames[strSeatID][intI].owner !== strOwner_a)
					{
						arrKept.push(m_objSeatNames[strSeatID][intI]);
					}
				}
				if (arrKept.length !== m_objSeatNames[strSeatID].length)
				{
					m_objSeatNames[strSeatID] = arrKept;
					refreshSeatLabel(strSeatID);
				}
			}
		}
	};

	// ---- saved table setups (kept for this table in the browser): each place's side, position, name and
	// orientation, and Root's end or side
	var m_STRTABLESETUPS = 'cyborgshell-config-tablesetups';

	function loadTableSetups()
	{
		var arrResult = [];

		try
		{
			arrResult = JSON.parse(window.localStorage.getItem(m_STRTABLESETUPS) || '[]') || [];
		}
		catch (objError_a)
		{
			arrResult = [];
		}

		return arrResult;
	}

	function storeTableSetups(arrSetups_a)
	{
		var blnResult = true;

		try
		{
			window.localStorage.setItem(m_STRTABLESETUPS, JSON.stringify(arrSetups_a));
		}
		catch (objError_a)
		{
			blnResult = false;
		}

		return blnResult;
	}

	function findTableSetup(arrSetups_a, strName_a)
	{
		var intResult = -1;
		var intI = 0;

		for (intI = 0; intI < arrSetups_a.length; intI++)
		{
			if (arrSetups_a[intI].name === strName_a)
			{
				intResult = intI;
			}
		}

		return intResult;
	}

	// the table as it is now
	function snapshotTableSetup(strName_a)
	{
		var objSides = { top: api.desktop.toporder, right: api.desktop.rightorder, bottom: api.desktop.bottomorder, left: api.desktop.leftorder };
		var objSeats = { top: [], right: [], bottom: [], left: [] };
		var objRoot = findRootUser();
		var strSide = '';
		var objUser = null;
		var intI = 0;

		for (strSide in objSides)
		{
			if (objSides.hasOwnProperty(strSide))
			{
				for (intI = 0; intI < objSides[strSide].length; intI++)
				{
					objUser = m_objThis.findUserByID(objSides[strSide][intI]);
					if (objUser && (objUser.type === 'root'))
					{
						objSeats[strSide].push({ root: true });
					}
					else if (objUser)
					{
						// the seat's id goes with it, so what's chosen for it (a game's human or CPU, say) stays with it
						objSeats[strSide].push({ id: objUser.id, name: objUser.name, orientation: objUser.orientation });
					}
				}
			}
		}

		return { name: strName_a, saved: new Date().toISOString().substring(0, 16).replace('T', ' '), seats: objSeats,
			root: objRoot ? { name: objRoot.name, orientation: objRoot.orientation, tablePosition: objRoot.tablePosition || 'Side' } : null };
	}

	// ---- the table kept across reloads: the desktop starts with the table it had (seats, ids, names, Root's place)
	var m_STRTABLECURRENT = 'cyborgshell-config-tablecurrent';
	var m_blnTableReady = false;		// set once the kept table is back (until then the starting table isn't saved)

	function saveCurrentTable()
	{
		if (m_blnTableReady)
		{
			try
			{
				window.localStorage.setItem(m_STRTABLECURRENT, JSON.stringify(snapshotTableSetup('current')));
			}
			catch (objError_a)
			{
				// not kept this time (storage full or off): the table still works
			}
		}
	}

	function restoreCurrentTable()
	{
		var objKept = null;

		try
		{
			objKept = JSON.parse(window.localStorage.getItem(m_STRTABLECURRENT) || 'null');
		}
		catch (objError_a)
		{
			objKept = null;
		}
		if (objKept && objKept.seats)
		{
			applyTableSetup(objKept);
		}
		m_blnTableReady = true;
		saveCurrentTable();
	}

	// a saved setup put on the table: the places as saved, each with its lasting id (Root stays Root). Gives true if it
	// had to make ids for seats saved without them (so the caller can store them with the setup)
	function applyTableSetup(objSetup_a)
	{
		var blnMadeIDs = false;
		var objUsed = {};
		var objSides = { top: api.desktop.toporder, right: api.desktop.rightorder, bottom: api.desktop.bottomorder, left: api.desktop.leftorder };
		var objFacing = { top: 'v', right: '<', bottom: '^', left: '>' };
		var objRoot = findRootUser();
		var arrRemove = [];
		var blnRootPlaced = false;
		var strSide = '';
		var objSeat = null;
		var strUserID = '';
		var intI = 0;
		var intS = 0;

		for (intI = 0; intI < api.desktop.users.length; intI++)
		{
			if (api.desktop.users[intI].type !== 'root')
			{
				arrRemove.push(api.desktop.users[intI].id);
			}
		}
		for (intI = 0; intI < arrRemove.length; intI++)
		{
			element('#ge-user-space-' + arrRemove[intI]).remove();
			element('#ge-label-' + arrRemove[intI]).remove();
		}
		api.desktop.users = objRoot ? [objRoot] : [];
		for (strSide in objSides)
		{
			if (objSides.hasOwnProperty(strSide))
			{
				objSides[strSide].length = 0;
			}
		}
		if (objRoot && objSetup_a.root)
		{
			objRoot.name = objSetup_a.root.name || objRoot.name;
			objRoot.orientation = objSetup_a.root.orientation || objRoot.orientation;
			objRoot.tablePosition = objSetup_a.root.tablePosition || 'Side';
		}
		for (strSide in objSides)
		{
			if (objSides.hasOwnProperty(strSide) && objSetup_a.seats && objSetup_a.seats[strSide])
			{
				for (intS = 0; intS < objSetup_a.seats[strSide].length; intS++)
				{
					objSeat = objSetup_a.seats[strSide][intS];
					if (objSeat.root && objRoot && !blnRootPlaced)
					{
						objSides[strSide].push(objRoot.id);
						blnRootPlaced = true;
					}
					else if (!objSeat.root)
					{
						// the seat's own lasting id; a new one if it has none yet (or it's already taken on this table)
						strUserID = objSeat.id || '';
						if ((strUserID.length === 0) || objUsed[strUserID] || (objRoot && (strUserID === objRoot.id)))
						{
							strUserID = getGUID();
							objSeat.id = strUserID;
							blnMadeIDs = true;
						}
						objUsed[strUserID] = true;
						api.desktop.users.push({ id: strUserID, name: objSeat.name || 'Empty', type: 'user', spaceID: 'ge-user-space-' + strUserID,
							orientation: objSeat.orientation || objFacing[strSide], labelOrientation: getRotationByOrientation(objFacing[strSide]) });
						objSides[strSide].push(strUserID);
						createUserSpace(strUserID, strSide);
					}
				}
			}
		}
		if (objRoot && !blnRootPlaced)
		{
			api.desktop.bottomorder.push(objRoot.id);
		}
		if (objRoot)
		{
			element('#ge-label-' + objRoot.id).html(labelText(objRoot));
		}
		recalculateAllSpaces();
		if (element('#' + m_strSpacePopup).length > 0)
		{
			renderUsers();
		}

		return blnMadeIDs;
	}

	api.desktop.tableSetups = {
		list: function()
		{
			var arrResult = [];
			var arrSetups = loadTableSetups();
			var intI = 0;
			var intSeats = 0;
			var strSide = '';

			for (intI = 0; intI < arrSetups.length; intI++)
			{
				intSeats = 0;
				for (strSide in arrSetups[intI].seats)
				{
					if (arrSetups[intI].seats.hasOwnProperty(strSide))
					{
						intSeats += arrSetups[intI].seats[strSide].length;
					}
				}
				arrResult.push({ name: arrSetups[intI].name, seats: intSeats, saved: arrSetups[intI].saved || '' });
			}
			// in name order, numbers as numbers (2 Participants before 10 Participants)
			arrResult.sort(function(objA_a, objB_a)
			{
				return String(objA_a.name).localeCompare(String(objB_a.name), undefined, { numeric: true, sensitivity: 'base' });
			});

			return arrResult;
		},
		save: function(strName_a)
		{
			var arrSetups = loadTableSetups();
			var strName = String(strName_a || '').trim();
			var intAt = findTableSetup(arrSetups, strName);
			var blnResult = false;

			if (strName.length > 0)
			{
				if (intAt >= 0)
				{
					arrSetups[intAt] = snapshotTableSetup(strName);
				}
				else
				{
					arrSetups.push(snapshotTableSetup(strName));
				}
				blnResult = storeTableSetups(arrSetups);
			}

			return blnResult;
		},
		use: function(strName_a)
		{
			var arrSetups = loadTableSetups();
			var intAt = findTableSetup(arrSetups, strName_a);

			if (intAt >= 0)
			{
				// a setup saved before seats kept their ids gets them now, kept from then on
				if (applyTableSetup(arrSetups[intAt]))
				{
					storeTableSetups(arrSetups);
				}
			}

			return (intAt >= 0);
		},
		// a saved arrangement's seats, for an application to play with - the table itself left as it is: clockwise from
		// Root, each with its side, its place along that side (index of count), name, facing and lasting id. Root is the
		// table's own Root (named and placed - End or Side - as the arrangement has it)
		seats: function(strName_a)
		{
			var arrSetups = loadTableSetups();
			var intAt = findTableSetup(arrSetups, strName_a);
			var objSetup = (intAt >= 0) ? arrSetups[intAt] : null;
			var objRoot = findRootUser();
			var arrResult = null;
			var arrRing = [];
			var objSides = null;
			var strSide = '';
			var arrOrder = ['bottom', 'left', 'top', 'right'];
			var arrSide = null;
			var objSeat = null;
			var blnMadeIDs = false;
			var intStart = 0;
			var intI = 0;
			var intS = 0;

			if (objSetup && objSetup.seats)
			{
				objSides = objSetup.seats;
				for (intS = 0; intS < arrOrder.length; intS++)
				{
					strSide = arrOrder[intS];
					arrSide = objSides[strSide] || [];
					// round the table: the bottom right to left, the left side upwards, the top and right as they read
					for (intI = 0; intI < arrSide.length; intI++)
					{
						objSeat = arrSide[((strSide === 'bottom') || (strSide === 'left')) ? (arrSide.length - 1 - intI) : intI];
						if (!objSeat.root && !objSeat.id)
						{
							objSeat.id = getGUID();
							blnMadeIDs = true;
						}
						arrRing.push({
							id: objSeat.root ? (objRoot ? objRoot.id : 'root') : objSeat.id,
							name: objSeat.root ? ((objSetup.root && objSetup.root.name) || (objRoot ? objRoot.name : 'Root')) : (objSeat.name || 'Empty'),
							type: objSeat.root ? 'root' : 'user',
							side: strSide,
							index: ((strSide === 'bottom') || (strSide === 'left')) ? (arrSide.length - 1 - intI) : intI,
							count: arrSide.length,
							orientation: objSeat.root ? ((objSetup.root && objSetup.root.orientation) || '^') : (objSeat.orientation || { top: 'v', right: '<', bottom: '^', left: '>' }[strSide]),
							tablePosition: objSeat.root ? ((objSetup.root && objSetup.root.tablePosition) || 'Side') : ''
						});
					}
				}
				if (blnMadeIDs)
				{
					storeTableSetups(arrSetups);
				}
				for (intI = 0; intI < arrRing.length; intI++)
				{
					if (arrRing[intI].type === 'root')
					{
						intStart = intI;
					}
				}
				arrResult = arrRing.slice(intStart).concat(arrRing.slice(0, intStart));
			}

			return arrResult;
		},
		rename: function(strName_a, strNewName_a)
		{
			var arrSetups = loadTableSetups();
			var intAt = findTableSetup(arrSetups, strName_a);
			var strNewName = String(strNewName_a || '').trim();
			var blnResult = false;

			if ((intAt >= 0) && (strNewName.length > 0) && (findTableSetup(arrSetups, strNewName) < 0))
			{
				arrSetups[intAt].name = strNewName;
				blnResult = storeTableSetups(arrSetups);
			}

			return blnResult;
		},
		remove: function(strName_a)
		{
			var arrSetups = loadTableSetups();
			var intAt = findTableSetup(arrSetups, strName_a);

			if (intAt >= 0)
			{
				arrSetups.splice(intAt, 1);
				storeTableSetups(arrSetups);
			}

			return (intAt >= 0);
		}
	};

	// the bar over the popup's empty top-left corner: saved setups to choose, save this one, manage them
	function fillSetupSelect(objSelect_a, strSelected_a)
	{
		var arrSetups = api.desktop.tableSetups.list();
		var strHTML = '<option value="">Saved setups&hellip;</option>';
		var intI = 0;

		for (intI = 0; intI < arrSetups.length; intI++)
		{
			strHTML += '<option value="' + escapeHTML(arrSetups[intI].name) + '"' + ((arrSetups[intI].name === strSelected_a) ? ' selected' : '') + '>' + escapeHTML(arrSetups[intI].name) + '</option>';
		}
		objSelect_a.html(strHTML);
	}

	function createSetupBar(objContainer_a)
	{
		var objBar = element('<div class="gs-setupbar">' +
			'<select class="gs-setupselect ge-setupselect" title="Choose a saved table setup"></select>' +
			'<button type="button" class="gs-setupbtn ge-setupsave" title="Save this table setup">&#128190;</button>' +
			'<button type="button" class="gs-setupbtn ge-setupmanage" title="Saved setups: choose, rename, delete">&hellip;</button></div>');
		var objSelect = objBar.find('.ge-setupselect');

		objContainer_a.append(objBar);
		fillSetupSelect(objSelect, '');
		objSelect.on('change', function()
		{
			var strName = String(objSelect.val() || '');

			if (strName.length > 0)
			{
				api.desktop.tableSetups.use(strName);
				fillSetupSelect(element('#' + m_strSpacePopup + ' .ge-setupselect'), strName);
			}
		});
		objBar.find('.ge-setupsave').on('click', function(objEvent_a)
		{
			var strCurrent = String(objSelect.val() || '');

			objEvent_a.stopPropagation();
			api.desktop.openKeyboard({
				userID: (findRootUser() || { id: '' }).id,
				prompt: 'Name this table setup',
				text: strCurrent || ('Table ' + (api.desktop.tableSetups.list().length + 1)),
				maxLength: 30,
				done: function(strName_a)
				{
					if (api.desktop.tableSetups.save(strName_a))
					{
						fillSetupSelect(element('#' + m_strSpacePopup + ' .ge-setupselect'), String(strName_a).trim());
					}
				}
			});
		});
		objBar.find('.ge-setupmanage').on('click', function(objEvent_a)
		{
			var objRoot = findRootUser() || { id: '', orientation: '^' };

			objEvent_a.stopPropagation();
			element('#' + m_strSpacePopup).remove();
			api.desktop.openApplication('TableSetupsForm', objRoot.orientation, objRoot.id, {}, null);
		});
	}

	function createUserSpacePopup()
	{
		element('#' + m_strSpacePopup).remove();
		
		var objPopup = element('<div id="' + m_strSpacePopup + '" class="gs-user-space-popup">');
		var objContainer = element('<div class="gs-user-space-popupcontainer">');
		
		// Add the scrollable wrapper with the CSS class
		var objScrollableWrapper = element('<div class="gs-table-scroll-wrapper">');
		
		var objTable = element('<table class="gs-user-table ge-user-grid-table">' +
			'<tr><td class="gs-cell ge-cell-1-1">&nbsp;</td><td class="gs-cell ge-cell-2-1">&nbsp;</td><td class="gs-cell ge-cell-3-1">&nbsp;</td><td class="gs-cell ge-cell-4-1">&nbsp;</td><td class="gs-cell ge-cell-5-1">&nbsp;</td><td class="gs-cell ge-cell-6-1">&nbsp;</td><td class="gs-cell ge-cell-7-1">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-2">&nbsp;</td><td class="gs-cell ge-cell-2-2">&nbsp;</td><td class="gs-cell ge-cell-3-2">&nbsp;</td><td class="gs-cell ge-cell-4-2">&nbsp;</td><td class="gs-cell ge-cell-5-2">&nbsp;</td><td class="gs-cell ge-cell-6-2">&nbsp;</td><td class="gs-cell ge-cell-7-2">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-3">&nbsp;</td><td class="gs-cell ge-cell-2-3">&nbsp;</td><td class="gs-cell ge-cell-3-3">&nbsp;</td><td class="gs-cell ge-cell-4-3">&nbsp;</td><td class="gs-cell ge-cell-5-3">&nbsp;</td><td class="gs-cell ge-cell-6-3">&nbsp;</td><td class="gs-cell ge-cell-7-3">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-4">&nbsp;</td><td class="gs-cell ge-cell-2-4">&nbsp;</td><td class="gs-cell ge-cell-3-4">&nbsp;</td><td class="gs-cell ge-cell-4-4 gs-setup-table" style="position: relative;">Table</td><td class="gs-cell ge-cell-5-4">&nbsp;</td><td class="gs-cell ge-cell-6-4">&nbsp;</td><td class="gs-cell ge-cell-7-4">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-5">&nbsp;</td><td class="gs-cell ge-cell-2-5">&nbsp;</td><td class="gs-cell ge-cell-3-5">&nbsp;</td><td class="gs-cell ge-cell-4-5">&nbsp;</td><td class="gs-cell ge-cell-5-5">&nbsp;</td><td class="gs-cell ge-cell-6-5">&nbsp;</td><td class="gs-cell ge-cell-7-5">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-6">&nbsp;</td><td class="gs-cell ge-cell-2-6">&nbsp;</td><td class="gs-cell ge-cell-3-6">&nbsp;</td><td class="gs-cell ge-cell-4-6">&nbsp;</td><td class="gs-cell ge-cell-5-6">&nbsp;</td><td class="gs-cell ge-cell-6-6">&nbsp;</td><td class="gs-cell ge-cell-7-6">&nbsp;</td></tr>' +
			'<tr><td class="gs-cell ge-cell-1-7">&nbsp;</td><td class="gs-cell ge-cell-2-7">&nbsp;</td><td class="gs-cell ge-cell-3-7">&nbsp;</td><td class="gs-cell ge-cell-4-7">&nbsp;</td><td class="gs-cell ge-cell-5-7">&nbsp;</td><td class="gs-cell ge-cell-6-7">&nbsp;</td><td class="gs-cell ge-cell-7-7">&nbsp;</td></tr>' +
			'</table>');  
			
		// Build the structure
		objScrollableWrapper.append(objTable);
		objContainer.append(objScrollableWrapper);
		objPopup.append(objContainer);

		element('body').append(objPopup);

		renderUsers();
		
		// Add close button AFTER renderUsers()
		var objCloseButton = element('<div class="gs-popup-close-btn" style="position: absolute; top: 2px; right: 2px; color: red; font-size: 16px; font-weight: bold; cursor: pointer; z-index: 10; width: 20px; height: 20px; text-align: center; line-height: 20px;">×</div>');
		
		element('.ge-user-grid-table .ge-cell-4-4').append(objCloseButton);
		createSetupBar(objContainer);
		bind_UsersPopupOutsideC(objPopup);
		// its buttons take taps from several fingers at once, like the windows'
		if (typeof api.desktop.bindTaps === 'function')
		{
			api.desktop.bindTaps(objPopup, (findRootUser() || { id: '' }).id);
		}
		bind_UsersPopupCloseC(objCloseButton);
	}

	function createUserSpacesLayer() 
	{
		var objLayer = element('#' + m_strUserSpaces);
		if (objLayer.length === 0) 
		{
			objLayer = element('<div id="ge-user-spaces" class="gs-user-spaces"></div>');

			objLayer.css({
				position: 'absolute',
				top: 0,
				left: 0,
				width: '100%',
				height: '100%',
				'z-index': 2001,         // Should be > ge-clidesktop
				pointerEvents: 'none'    // Let underlying clicks pass, set auto on children if needed
			});

			element('body').append(objLayer);
		}

		return objLayer;
	}

    function initialise() 
    {
        api.print('Initialising CyborgDesktop...');
		
		element('#' + m_strCLITitlebar).hide();
		element('#' + m_strCLITaskbar).hide();
        loadDesktopConfig();
    }
	
	function initializeUserSpaces()
	{
		var strRootUserID = getGUID();
		var strRootSpaceID = 'ge-user-space-' + strRootUserID;
		
		api.desktop.users = [
			{
				id: strRootUserID,
				name: 'Root',
				type: 'root',
				icons: [],
				gridSide: 'bottom',
				spaceID: strRootSpaceID,
				orientation: '^',
				tablePosition: 'Side'	// at the long side: the usual screen is a monitor (Table Setup turns it to End)
			}
		];    

		api.desktop.toporder = [];
		api.desktop.rightorder = [];
		api.desktop.bottomorder = [strRootUserID];
		api.desktop.leftorder = [];
	}

    function loadDesktopConfig()  // for future
    {
        api.loadFile('u:desktop.json', function(objResponse_a) 
        {
            if (objResponse_a.error.length === 0) 
            {
                api.print('Desktop config loaded');
                var objConfig = JSON.parse(objResponse_a.content);
                // future
            }
            else 
            {
                api.print('No desktop config found, using defaults');
                createDefaultDesktop();
            }
        });
    }
    
    function saveDesktopConfig() // for future
    {
        var objConfig = 
		{
            // for futture
        };
        
        api.saveFile('u:desktop.json', JSON.stringify(objConfig), function(objResponse_a) 
        {
            if (objResponse_a.error.length === 0) 
            {
                api.print('Desktop saved');
            }
            else 
            {
                api.print('Error saving desktop: ' + objResponse_a.error);
            }
        });
    }
   
	// Exit, after the user says so. In the shell host the whole program ends (the host empties the browser's caches, wipes
	// its folder and closes - exitShell). In a browser the desktop shuts down and, on a site with a login gate
	// (lockdown.json "gate"), the member is logged out and the page goes back to the gate - the shell loads the page
	// afresh when a login ends on a gated site (loginEnded), so nothing of the session stays in the page; on any other
	// site it is back to the shell, still logged in. (5 Dec; it was the tab closed or a blank page since 19 Nov)
	function exitDesktop()
	{
		var objNative = (typeof api.hostNative === 'function') ? api.hostNative() : null;
		var objConfig = window.g_objCyborgShellConfig;
		var blnGate = (objConfig && objConfig.lockdown && (objConfig.lockdown.gate === true)) ? true : false;

		api.desktop.dialogConfirm('Exit ' + (document.title || 'the shell') + '?', function(blnYes_a)
		{
			if (!blnYes_a)
			{
				doNothing();
			}
			else if (objNative && (typeof objNative.exitShell === 'function'))
			{
				objNative.exitShell();
			}
			else if (blnGate)
			{
				shutdown();
				api.serverCommand('logout', '', function(objResponse_a)
				{
					window.location.reload();
				});
			}
			else
			{
				shutdown();
			}
		});
	}

	function shutdown()
	{
		closeApplications();
		closeLauncher();
		closeKeyboards();
		element(document).off('click.gsnamelabel');
		
		// Remove each user's specific space elements
		for (var intI = 0; intI < api.desktop.users.length; intI++) 
		{
			var strUserID = api.desktop.users[intI].id;
			element('#ge-user-space-' + strUserID).remove();
			element('#ge-label-' + strUserID).remove();  // Add this line
		}
		
		// Remove any remaining orphaned labels
		element('.ge-space-label').remove();  // Add this line
		
		// Remove any open popups
		element('#' + m_strSpacePopup).remove();
		
		// Remove the main desktop container
		m_objDesktopContainer.remove();
		
		// Remove desktop CSS if needed
		element('#' + m_strCLIDesktopStyles).remove();

		element('#' + m_strCLITaskbar).show();		
		element('#' + m_strCLITitlebar).show();
	}

	// event handlers

	function bind_AddUserC()
	{
		element('.ge-user-grid-table .ge-add-user').off('click').on('click', function(objEvent_a)
		{
			objEvent_a.stopPropagation();

			var objCell = element(this).closest('td');

			var strClassList = objCell.attr('class');
			var strUserID = getGUID();
			var strSpaceID = 'ge-user-space-' + strUserID;

			var strDefaultOrientation = '^'; // fallback just in case

			var arrSide = null;
			var strEdge = '';
			if (strClassList.indexOf('ge-cell-4-2') !== -1) 
			{
				arrSide = api.desktop.toporder;
				strEdge = 'top';
			} 
			else if (strClassList.indexOf('ge-cell-6-4') !== -1) 
			{
				arrSide = api.desktop.rightorder;
				strEdge = 'right';
			} 
			else if (strClassList.indexOf('ge-cell-4-6') !== -1) 
			{
				arrSide = api.desktop.bottomorder;
				strEdge = 'bottom';
			} 
			else if (strClassList.indexOf('ge-cell-2-4') !== -1) 
			{
				arrSide = api.desktop.leftorder;
				strEdge = 'left';
			}

			if (!arrSide) return;

			if (strEdge === 'top') 
			{
				strDefaultOrientation = 'v';
			}
			else if (strEdge === 'bottom') 
			{
				strDefaultOrientation = '^';
			}
			else if (strEdge === 'left') 
			{
				strDefaultOrientation = '>';
			}
			else if (strEdge === 'right') 
			{
				strDefaultOrientation = '<';
			}
			
			var intDefaultOrientation = getRotationByOrientation(strDefaultOrientation);
			
			api.desktop.users.push({ 
				id: strUserID,
				name: 'Empty', 
				type: 'user',
				spaceID: strSpaceID,
				orientation: strDefaultOrientation,
				labelOrientation: intDefaultOrientation
			});

			var strAfterID = element(this).attr('data-user-id');
			if (typeof strAfterID !== 'undefined' && strAfterID !== false) 
			{
				var intIndex = arrSide.indexOf(strAfterID);
				if (intIndex !== -1) 
				{
					if (strEdge === 'top' || strEdge === 'right') 
					{
						arrSide.splice(intIndex + 1, 0, strUserID);
					} 
					else 
					{
						arrSide.splice(intIndex, 0, strUserID);
					}
				} 
				else 
				{
					arrSide.push(strUserID);
				}
			} 
			else 
			{
				if (strEdge === 'top' || strEdge === 'right') 
				{
					arrSide.unshift(strUserID);
				} 
				else 
				{
					arrSide.push(strUserID);
				}
			}
			
			// CREATE THE USER'S SCREEN SPACE
			createUserSpace(strUserID, strEdge);
			recalculateAllSpaces();
			renderUsers();
		});
	}

	function bind_ApplicationsRootCT()
	{
		var blnHandled = false;
		m_objApplicationsIconRoot.off('click touchstart').on('click touchstart', function(objEvent_a)
		{
			if (!blnHandled)
			{
				blnHandled = true;

				if (element('#' + m_strLauncherID).length > 0)
				{
					closeLauncher();
				}
				else
				{
					openLauncher();
				}

				setTimeout(function() 
				{
					blnHandled = false;
				}, 300);
			}
		});
	}

	// another tab of this page, opened through the shell's tab handler so it is a child tab (it carries ?tabid=,
	// which is what lets a refreshed tab reattach to this desktop as the same tab)
	function bind_NewTabRootCT()
	{
		var blnHandled = false;

		m_objNewTabIconRoot.off('click touchstart').on('click touchstart', function(objEvent_a)
		{
			if (!blnHandled)
			{
				blnHandled = true;
				openNewTab();
				setTimeout(function()
				{
					blnHandled = false;
				}, 300);
			}
		});
	}

	function openNewTab()
	{
		var strURL = window.location.pathname;

		if (m_objTabHandler === null)
		{
			m_objTabHandler = api.getTabHandler(function(strQueue_a, strMessage_a, objMessageData_a)
			{
				// what the child tabs say arrives here; nothing listens yet
			});
		}

		if (m_objTabHandler.createTab(strURL) === null)
		{
			api.print('The browser blocked the new tab.');
		}
	}

	function closeLauncher()
	{
		element('#' + m_strLauncherID).remove();
		document.removeEventListener('pointerdown', onLauncherOutside, true);
	}

	function onLauncherOutside(objEvent_a)
	{
		var objTarget = element(objEvent_a.target);

		if ((objTarget.closest('#' + m_strLauncherID).length === 0) && (objTarget.closest(m_objApplicationsIconRoot).length === 0))
		{
			closeLauncher();
		}
	}

	// the launcher sits against root's dock on the screen side of his Applications button, turned to face him
	// the launcher: one list of every application, whoever it came from (the desktop's own, the installed groups, the
	// production packages), in alphabetical order; then Development (the builder's tiles, and a group's applications
	// that say category "development"); then System (the desktop's configuration and system tiles, and a group's
	// applications that say category "system") - each section in alphabetical order too
	function launcherList()
	{
		var arrResult = [];
		var arrApplications = [];
		var arrDevelopment = [];
		var arrSystem = [];
		var strSection = 'applications';
		var intI = 0;
		var objEntry = null;

		for (intI = 0; intI < m_arrApplicationList.length; intI++)
		{
			objEntry = m_arrApplicationList[intI];
			if (objEntry.heading)
			{
				strSection = (objEntry.heading === 'Development') ? 'development' : 'system';
			}
			else if ((!objEntry.requires || m_objAvailable[objEntry.requires]) && (m_arrHiddenTiles.indexOf(String(objEntry.title)) < 0) && lockdownKeepsTile(objEntry))
			{
				if ((objEntry.action === 'shutdown') && isChildTab())
				{
					// a child tab is closed, not shut down: the main desktop stays in the parent tab
					objEntry = { title: 'Close', action: 'closetab', icon: m_SHUTDOWNICON, pin: 'last' };
				}
				// an entry's own category wins over the heading it sits under (settings go in System wherever they are listed)
				launcherSectionOf(objEntry.category || strSection, arrApplications, arrDevelopment, arrSystem).push(objEntry);
			}
		}
		for (intI = 0; intI < m_arrContainerApplications.length; intI++)
		{
			objEntry = m_arrContainerApplications[intI];
			launcherSectionOf(objEntry.category || 'applications', arrApplications, arrDevelopment, arrSystem).push(objEntry);
		}
		for (intI = 0; intI < m_arrProductionApplications.length; intI++)
		{
			arrApplications.push(m_arrProductionApplications[intI]);
		}

		arrResult = arrResult.concat(sortedByTitle(arrApplications));
		if (arrDevelopment.length > 0)
		{
			arrResult.push({ heading: 'Development' });
			arrResult = arrResult.concat(sortedByTitle(arrDevelopment));
		}
		if (arrSystem.length > 0)
		{
			arrResult.push({ heading: 'System' });
			arrResult = arrResult.concat(sortedByTitle(arrSystem));
		}

		return arrResult;
	}

	function launcherSectionOf(strSection_a, arrApplications_a, arrDevelopment_a, arrSystem_a)
	{
		var arrResult = arrApplications_a;
		if (strSection_a === 'development')
		{
			arrResult = arrDevelopment_a;
		}
		else if (strSection_a === 'system')
		{
			arrResult = arrSystem_a;
		}
		return arrResult;
	}

	// a locked-down site's desktop settings from the page config ({} = nothing locked)
	function lockdownDesktop()
	{
		var objConfig = window.g_objCyborgShellConfig;
		var objResult = {};
		if (objConfig && objConfig.lockdown && objConfig.lockdown.desktop && (typeof objConfig.lockdown.desktop === 'object'))
		{
			objResult = objConfig.lockdown.desktop;
		}
		return objResult;
	}

	// whether one of the desktop's own tiles stays on a locked-down site: "tiles" lists those that do (absent = all);
	// "table": false takes Table Setup away whatever the list says, "terminal": false the Terminal
	function lockdownKeepsTile(objEntry_a)
	{
		var objLockdown = lockdownDesktop();
		var blnResult = true;
		var strTitle = String(objEntry_a.title);
		if (Object.prototype.toString.call(objLockdown.tiles) === '[object Array]')
		{
			blnResult = (objLockdown.tiles.indexOf(strTitle) >= 0);
		}
		if ((objLockdown.table === false) && (objEntry_a.action === 'users'))
		{
			blnResult = false;
		}
		if ((objLockdown.terminal === false) && (strTitle === 'Terminal'))
		{
			blnResult = false;
		}
		return blnResult;
	}

	// the installed applications' tiles a locked-down site opens as the desktop comes up ("open": manifest ids), once
	function lockdownOpenTiles()
	{
		var objLockdown = lockdownDesktop();
		var objRootUser = findRootUser();
		var intI = 0;
		var objEntry = null;

		if (!m_blnLockdownOpened && (Object.prototype.toString.call(objLockdown.open) === '[object Array]') && objRootUser)
		{
			m_blnLockdownOpened = true;
			for (intI = 0; intI < m_arrContainerApplications.length; intI++)
			{
				objEntry = m_arrContainerApplications[intI];
				if (objEntry.parameters && (objLockdown.open.indexOf(String(objEntry.parameters.id)) >= 0))
				{
					objEntry.parameters.title = objEntry.title;
					api.desktop.openApplication(objEntry.form, objRootUser.orientation, objRootUser.id, objEntry.parameters, function(objApplication_a, strError_a)
					{
						if (!objApplication_a) { api.print('lockdown open ' + objEntry.title + ': ' + strError_a); }
					});
				}
			}
		}
	}

	// alphabetical, except a pinned entry: pin 'first' ahead of the rest (Instructions), pin 'last' after them (Exit)
	function sortedByTitle(arrEntries_a)
	{
		var arrResult = arrEntries_a.slice(0);
		function rank(objEntry_a)
		{
			return (objEntry_a.pin === 'first') ? 0 : ((objEntry_a.pin === 'last') ? 2 : 1);
		}
		arrResult.sort(function(objA_a, objB_a)
		{
			var intResult = rank(objA_a) - rank(objB_a);
			if (intResult === 0) { intResult = String(objA_a.title).toLowerCase().localeCompare(String(objB_a.title).toLowerCase()); }
			return intResult;
		});
		return arrResult;
	}

	function isChildTab()
	{
		return ((typeof api.isChildTab === 'function') && api.isChildTab());
	}

	// the page runs inside a host application's web view (WebView2 puts window.chrome.webview there), not a browser
	function isEmbedded()
	{
		return !!(window.chrome && window.chrome.webview);
	}

	// a child tab closes itself: its windows are shut first, then the browser tab goes (the parent's ping notices)
	function closeTab()
	{
		shutdown();
		window.close();
	}

	// a manifest application's launcher section: "system", "development", or applications (the default)
	function launcherCategoryOf(strCategory_a)
	{
		var strResult = 'applications';
		var strCategory = String(strCategory_a || '').toLowerCase();
		if ((strCategory === 'system') || (strCategory === 'development'))
		{
			strResult = strCategory;
		}
		return strResult;
	}

	// the installed application groups (the server's "applications": every application space's app.json): their tiles
	// join the launcher's one list (or its System / Development section when the manifest says so); a tile's window is
	// the form named in the manifest, loaded from the group's space (parameters.space) with that application's api, so
	// "a:" in its file names means its own space
	function loadContainerApplications(cb_a)
	{
		api.applications(function(arrGroups_a)
		{
			var intI = 0;
			var intJ = 0;
			var objGroup = null;
			var objManifest = null;
			var objEntry = null;
			var objParameters = null;
			var strKey = '';
			var arrProblems = [];

			m_arrContainerApplications = [];
			m_arrHiddenTiles = [];

			// the application registry: every installed application registered after the core; what it refused or could
			// not compare is said in the shell
			arrProblems = registerApplications(arrGroups_a || []);
			for (intI = 0; intI < arrProblems.length; intI++)
			{
				api.print('Applications: ' + arrProblems[intI]);
			}

			for (intI = 0; intI < (arrGroups_a || []).length; intI++)
			{
				objGroup = arrGroups_a[intI];
				objManifest = (objGroup && objGroup.manifest) ? objGroup.manifest : null;
				// a bundle may hide the desktop's own tiles by title (Text Editor, Videos, Wiki, YouTube...): what one bundle hides stays hidden
				if (objManifest && (Object.prototype.toString.call(objManifest.hide) === '[object Array]'))
				{
					for (intJ = 0; intJ < objManifest.hide.length; intJ++)
					{
						if (m_arrHiddenTiles.indexOf(String(objManifest.hide[intJ])) < 0) { m_arrHiddenTiles.push(String(objManifest.hide[intJ])); }
					}
				}
				if (objManifest && objGroup.key && objManifest.applications && (Object.prototype.toString.call(objManifest.applications) === '[object Array]'))
				{
					for (intJ = 0; intJ < objManifest.applications.length; intJ++)
					{
						objEntry = objManifest.applications[intJ];
						if (objEntry && objEntry.title && objEntry.form)
						{
							// the tile's own parameters (a generic lister's entity and the scripts that define it, say) go with it;
							// space and id are the desktop's and win
							objParameters = {};
							if (objEntry.parameters && (typeof objEntry.parameters === 'object'))
							{
								for (strKey in objEntry.parameters) { if (Object.prototype.hasOwnProperty.call(objEntry.parameters, strKey)) { objParameters[strKey] = objEntry.parameters[strKey]; } }
							}
							objParameters.space = String(objGroup.key);
							objParameters.id = String(objEntry.id || '');
							m_arrContainerApplications.push({ title: String(objEntry.title), form: String(objEntry.form), parameters: objParameters, icon: objEntry.icon ? String(objEntry.icon) : m_APPICON, category: launcherCategoryOf(objEntry.category) });
						}
						else
						{
							api.print(String(objGroup.key) + '/app.json: application ' + intJ + ' needs title and form');
						}
					}
				}
				else if (objGroup && objGroup.key)
				{
					api.print(String(objGroup.key) + '/app.json: no applications list');
				}
				// a bundle's service: { script, init } - a script of its space run once for this page with the application's api,
				// whether or not any of its windows is open (TimeRunner's sync of the agent's captures, its idle prompt)
				if (objManifest && objGroup.key && objManifest.service && objManifest.service.script && objManifest.service.init)
				{
					// only inside shell.exe, the host that stays up (in the tray): a browser tab is no place for one
					if (isEmbedded()) { startApplicationService(String(objGroup.key), String(objManifest.service.script), String(objManifest.service.init)); }
					else { api.print(String(objGroup.key) + '/app.json: its service runs under shell.exe only, not started here'); }
				}
			}

			if (typeof cb_a === 'function')
			{
				cb_a();
			}
		});
	}

	// a bundle's service started: its script loaded from its space, init(api) called with the application's api; once
	function startApplicationService(strSpace_a, strScript_a, strInit_a)
	{
		var objApplicationAPI = null;
		if (!m_objStartedServices[strSpace_a])
		{
			m_objStartedServices[strSpace_a] = true;
			objApplicationAPI = api.desktop.forApplication(strSpace_a);
			objApplicationAPI.loadScripts('', [{ name: strInit_a, url: 'space:' + strScript_a }], function()
			{
				if (typeof window[strInit_a] === 'function') { window[strInit_a](objApplicationAPI); }
				else { api.print(strSpace_a + '/app.json: service init ' + strInit_a + ' is not defined by ' + strScript_a); }
			});
		}
	}

	// the production applications: every <code>-<version>.cdpkg.json in p: is a tile that runs it (CyborgAppForm);
	// several versions of one application are several tiles
	function loadProductionApplications(cb_a)
	{
		api.listFiles('p:*.cdpkg.json', function(arrFiles_a)
		{
			var intI = 0;
			var strFile = '';
			var strBase = '';
			var intDash = 0;
			var strCode = '';
			var strVersion = '';

			m_arrProductionApplications = [];

			for (intI = 0; intI < (arrFiles_a || []).length; intI++)
			{
				strFile = (arrFiles_a[intI] && arrFiles_a[intI].filename) ? String(arrFiles_a[intI].filename) : '';

				if (/\.cdpkg\.json$/i.test(strFile))
				{
					strBase = strFile.substring(0, strFile.length - '.cdpkg.json'.length);
					intDash = strBase.lastIndexOf('-');
					strCode = (intDash > 0) ? strBase.substring(0, intDash) : strBase;
					strVersion = (intDash > 0) ? strBase.substring(intDash + 1) : '';
					m_arrProductionApplications.push({ title: strCode + (strVersion.length > 0 ? ' v' + strVersion : ''), form: 'CyborgAppForm', parameters: { 'package': 'p:' + strFile }, icon: m_APPICON });
				}
			}

			m_arrProductionApplications.sort(function(objA_a, objB_a)
			{
				return objA_a.title.localeCompare(objB_a.title);
			});

			if (typeof cb_a === 'function')
			{
				cb_a();
			}
		});
	}

	// whether the Application Builder is there for this person: b: answers only those who have its project; whether the
	// games, the demos and Tasker are on this desktop (d:) - a Cyborg NTS bundle leaves them out, they are bundles of
	// their own there; and the production applications for everyone. The answers arrive after the desktop is up: an
	// open launcher is redrawn.
	function checkAvailable()
	{
		api.loadFile('b:cyborgdesignerform.js', function(objResponse_a)
		{
			m_objAvailable.builder = !!(objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content);
			redrawOpenLauncher();
		});
		api.loadFile('robotbattleform.js', function(objResponse_a)
		{
			m_objAvailable.games = !!(objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content);
			redrawOpenLauncher();
		});
		api.loadFile('cubesform.js', function(objResponse_a)
		{
			m_objAvailable.demos = !!(objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content);
			redrawOpenLauncher();
		});
		api.loadFile('taskerform.js', function(objResponse_a)
		{
			m_objAvailable.tasker = !!(objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content);
			redrawOpenLauncher();
		});
		// PlainText is an application of its own (..\plaintext): a tile here only where this desktop carries it
		api.loadFile('plaintextform.js', function(objResponse_a)
		{
			m_objAvailable.plaintext = !!(objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content);
			redrawOpenLauncher();
		});

		loadContainerApplications(function()
		{
			redrawOpenLauncher();
			lockdownOpenWhenReady();
		});
		loadProductionApplications(redrawOpenLauncher);

		// the Packages form tells the desktop when production changed
		window.g_fnCyborgDesktopRefreshApplications = function()
		{
			loadProductionApplications(redrawOpenLauncher);
		};
	}

	// the desktop api (desktop_api.js) loads after the applications are asked for: the lockdown's tiles open once both are there
	function lockdownOpenWhenReady()
	{
		if (api.desktop && api.desktop.isFunction && api.desktop.openApplication)
		{
			lockdownOpenTiles();
		}
		else
		{
			window.setTimeout(lockdownOpenWhenReady, 200);
		}
	}

	function redrawOpenLauncher()
	{
		if (element('#' + m_strLauncherID).length > 0)
		{
			closeLauncher();
			openLauncher();
		}
	}

	function openLauncher()
	{
		var objRootUser = findRootUser();
		var strOrientation = objRootUser ? objRootUser.orientation : '^';
		var strUserID = objRootUser ? objRootUser.id : null;
		var fltRotation = getRotationByOrientation(strOrientation);
		var objIconRect = m_objApplicationsIconRoot[0].getBoundingClientRect();
		var fltIconX = objIconRect.left + objIconRect.width / 2;
		var fltIconY = objIconRect.top + objIconRect.height / 2;
		var fltDX = (window.innerWidth / 2) - fltIconX;
		var fltDY = (window.innerHeight / 2) - fltIconY;
		var fltLength = Math.max(Math.sqrt(fltDX * fltDX + fltDY * fltDY), 1);
		var arrSections = [0];
		var intColumns = 1;
		var intRows = 0;
		var intDistance = 0;
		var objLauncher = null;
		var arrList = launcherList();
		var intI = 0;

		// landscape, as screens are wider than tall: the applications fill two rows (left to right, top to bottom) and
		// each later section (System) is a single row, so the pane is as wide as whichever of those needs more room
		for (intI = 0; intI < arrList.length; intI++)
		{
			if (arrList[intI].heading)
			{
				arrSections.push(0);
			}
			else
			{
				arrSections[arrSections.length - 1]++;
			}
		}
		intColumns = Math.max(Math.ceil(arrSections[0] / 2), 1);
		for (intI = 1; intI < arrSections.length; intI++)
		{
			intColumns = Math.max(intColumns, arrSections[intI]);
		}
		for (intI = 0; intI < arrSections.length; intI++)
		{
			intRows += Math.ceil(arrSections[intI] / intColumns);
		}
		intDistance = (intRows * 88 + (arrSections.length - 1) * 30 + 28) / 2 + objIconRect.height;

		objLauncher = element('<div id="' + m_strLauncherID + '" class="gs-applauncher" style="position: fixed; z-index: 9000; left: ' + (fltIconX + fltDX / fltLength * intDistance) + 'px; top: ' + (fltIconY + fltDY / fltLength * intDistance) + 'px; transform: translate(-50%, -50%) rotate(' + fltRotation + 'rad); display: grid; grid-template-columns: repeat(' + intColumns + ', 104px); gap: 10px; padding: 14px; background: rgba(10, 10, 10, 0.92); border: 1px solid #FFD700; border-radius: 12px; box-shadow: 0 0 24px rgba(255, 215, 0, 0.25);">');

		for (intI = 0; intI < arrList.length; intI++)
		{
			if (arrList[intI].heading)
			{
				objLauncher.append(element('<div class="gs-applauncher-heading ge-applauncher-heading" style="grid-column: 1 / -1; color: #FFD700; font-family: monospace; font-size: 12px; opacity: 0.7; border-top: 1px solid rgba(255, 215, 0, 0.35); padding-top: 6px;">').text(arrList[intI].heading));
			}
			else
			{
				objLauncher.append(createLauncherTile(arrList[intI], strOrientation, strUserID));
			}
		}

		element('body').append(objLauncher);
		if (typeof api.desktop.bindTaps === 'function')
		{
			api.desktop.bindTaps(objLauncher, strUserID);
		}
		setTimeout(function()
		{
			document.addEventListener('pointerdown', onLauncherOutside, true);
		}, 0);
	}

	function createLauncherTile(objApplication_a, strOrientation_a, strUserID_a)
	{
		var objParameters = null;
		var objTile = element('<div class="gs-applauncher-tile ge-applauncher-tile" title="' + objApplication_a.title + '" style="width: 104px; height: 78px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border: 1px solid rgba(255, 215, 0, 0.35); border-radius: 10px; color: #FFD700; font-family: monospace; font-size: 12px; cursor: pointer; text-align: center;">');
		var blnHandled = false;

		objTile.html('<div style="width: 30px; height: 30px;">' + objApplication_a.icon + '</div><div>' + objApplication_a.title + '</div>');
		objTile.on('click', function()
		{
			if (!blnHandled)
			{
				blnHandled = true;
				closeLauncher();
				if (objApplication_a.action === 'users')
				{
					createUserSpacePopup();
				}
				else if (objApplication_a.action === 'settings')
				{
					alert('not yet implemented');
				}
				else if (objApplication_a.action === 'shutdown')
				{
					exitDesktop();
				}
				else if (objApplication_a.action === 'closetab')
				{
					closeTab();
				}
				else
				{
					// the tile's title is the window's caption
					objParameters = objApplication_a.parameters || {};
					objParameters.title = objApplication_a.title;
					api.desktop.openApplication(objApplication_a.form, strOrientation_a, strUserID_a, objParameters, null);
				}
			}
		});

		return objTile;
	}
	
	// star: drag from a user's star and let go over something to claim it for that user (CubesForm uses it for cubes).
	// Each pointer is followed on its own, so several users can drag their stars at the same time. On release the
	// desktop raises m_STARDROPEVENT on document with { userID, x, y }; forms decide what the drop means
	function bind_StarCT(objStarIcon_a, strUserID_a)
	{
		objStarIcon_a.css('touch-action', 'none');
		objStarIcon_a.off('pointerdown').on('pointerdown', function(objEvent_a)
		{
			var objPointerEvent = objEvent_a.originalEvent;
			var intPointerID = objPointerEvent.pointerId;
			// the star that follows your finger holds the touch itself, like a window being dragged: wherever the
			// finger goes (backdrop, other windows, other docks) the touch stays with this star until it is let go
			// shown as a glowing ring round the touch with the star in its middle, so everyone sees where each touch is
			var objMarker = element('<div class="gs-stardrag ge-stardrag" style="position: fixed; width: 72px; height: 72px; box-sizing: border-box; border-radius: 50%; border: 3px solid rgba(255, 215, 0, 0.9); background: rgba(255, 215, 0, 0.14); box-shadow: 0 0 18px rgba(255, 215, 0, 0.55); display: flex; align-items: center; justify-content: center; color: #FFD700; touch-action: none; user-select: none; z-index: 10002;"><div style="width: 34px; height: 34px;">' + m_STARICON + '</div></div>');

			function moveMarker(intX_a, intY_a)
			{
				objMarker.css({ 'left': (intX_a - 36) + 'px', 'top': (intY_a - 36) + 'px' });
			}

			function onMove(objMoveEvent_a)
			{
				if (objMoveEvent_a.pointerId === intPointerID)
				{
					moveMarker(objMoveEvent_a.clientX, objMoveEvent_a.clientY);
				}
			}

			function onUp(objUpEvent_a)
			{
				if (objUpEvent_a.pointerId === intPointerID)
				{
					document.removeEventListener('pointermove', onMove);
					document.removeEventListener('pointerup', onUp);
					document.removeEventListener('pointercancel', onUp);
					objMarker.remove();

					if (objUpEvent_a.type === 'pointerup')
					{
						document.dispatchEvent(new CustomEvent(m_STARDROPEVENT, { detail: { userID: strUserID_a, x: objUpEvent_a.clientX, y: objUpEvent_a.clientY } }));
					}
				}
			}

			moveMarker(objPointerEvent.clientX, objPointerEvent.clientY);
			element('body').append(objMarker);
			if (objMarker[0].setPointerCapture)
			{
				try
				{
					objMarker[0].setPointerCapture(intPointerID);
				}
				catch (objError_a)
				{
					// already lifted or not capturable: the document listeners below still follow it
				}
			}

			document.addEventListener('pointermove', onMove);
			document.addEventListener('pointerup', onUp);
			document.addEventListener('pointercancel', onUp);

			objEvent_a.preventDefault();
			objEvent_a.stopPropagation();
		});
	}

	function onClick_CenterCard()
	{
		removeCenterCard();
	}

	function bind_ChangeOrientationC()
	{
		element('.ge-user-grid-table .ge-orientation').off('click').on('click', function(objEvent_a) 
		{
			objEvent_a.stopPropagation();
			
			var strUserID = element(this).attr('data-user-id');
			var objUser = m_objThis.findUserByID(strUserID);
			
			if (objUser) 
			{
				// Rotate orientation clockwise: ^ > v <
				switch(objUser.orientation) 
				{
					case '^':
						objUser.orientation = '>';
						break;
					case '>':
						objUser.orientation = 'v';
						break;
					case 'v':
						objUser.orientation = '<';
						break;
					case '<':
						objUser.orientation = '^';
						break;
					default:
						objUser.orientation = '^';
						break;
				}
				
				element('#ge-label-' + strUserID).html(labelText(objUser));
				recalculateAllSpaces();
				renderUsers();
			}
		});
	}

	function bind_DeleteUserC()
	{
		element('.ge-user-grid-table .ge-delete-user').off('click').on('click', function(objEvent_a) 
		{
			var intI;
			
			objEvent_a.stopPropagation();

			var strUserID = element(this).attr('data-user-id');
			
			// Remove from user arrays FIRST
			var arrArrays = [api.desktop.toporder, api.desktop.rightorder, api.desktop.bottomorder, api.desktop.leftorder];
			for (intI = 0; intI < arrArrays.length; intI++) 
			{
				var intIndex = arrArrays[intI].indexOf(strUserID);
				if (intIndex > -1) arrArrays[intI].splice(intIndex, 1);
			}
			
			// Remove from api.desktop.users array
			for (intI = 0; intI < api.desktop.users.length; intI++) 
			{
				if (api.desktop.users[intI].id === strUserID) 
				{
					api.desktop.users.splice(intI, 1);
					break;
				}
			}
			
			// Remove their DOM element specifically
			element('#ge-user-space-' + strUserID).remove();
			element('#ge-label-' + strUserID).remove();
			
			recalculateAllSpaces();
			renderUsers();
		});
	}

	function bind_EditUserNameC()
	{
		element('.ge-user-grid-table .ge-user-name').off('click').on('click', function(objEvent_a) 
		{
			objEvent_a.stopPropagation();
			
			var strUserID = element(this).attr('data-user-id');
			var objUser = m_objThis.findUserByID(strUserID);
			
			if (objUser) 
			{
				// named with the table's own keyboard (no physical keyboard needed)
				api.desktop.openKeyboard({
					userID: (findRootUser() || objUser).id,
					prompt: 'Name for this place',
					text: objUser.name,
					maxLength: 20,
					done: function(strNewName_a)
					{
						if (strNewName_a && String(strNewName_a).trim().length > 0)
						{
							objUser.name = String(strNewName_a).trim();
							element('#ge-label-' + strUserID).html(labelText(objUser));
							renderUsers();
						}
					}
				});
			}
		});
	}
	
	
	
	function bind_ToggleTablePositionC()
	{
		element('.ge-user-grid-table .ge-table-position').off('click').on('click', function(objEvent_a) 
		{
			objEvent_a.stopPropagation();
		
			var strUserID = element(this).attr('data-user-id');
			var objUser = m_objThis.findUserByID(strUserID);
			
			if (objUser) 
			{
				// Toggle between End and Side
				if (objUser.tablePosition === 'End') 
				{
					objUser.tablePosition = 'Side';
				} 
				else 
				{
					objUser.tablePosition = 'End';
				}
				
				recalculateAllSpaces();
				renderUsers();
			}
		});
	}

	
	function bind_UsersPopupCloseC(objCloseButton_a)
	{
		objCloseButton_a.off('click').on('click', function(objEvent_a)
		{
			objEvent_a.stopPropagation(); 
			element('#' + m_strSpacePopup).remove();
		});
	}
	
	function bind_UsersPopupOutsideC(objPopup_a)
	{
		objPopup_a.off('click').on('click', function(objEvent_a)
		{
			if (objEvent_a.target === objEvent_a.currentTarget) 
			{
				element('#' + m_strSpacePopup).remove();
			}
		});
	}

	// publics

	this.calculateSpaceForUser = function(strUserID_a) 
	{
		var fltDropZoneSize = 80;
		var intScreenWidth = element(window).width();
		var intScreenHeight = element(window).height();
		var objResult = null;
		var objUser = m_objThis.findUserByID(strUserID_a);

		// If root is the only user, it fills the whole screen (minus header/taskbar)
		if (objUser && objUser.type === 'root' && api.desktop.users.length === 1) 
		{
			// Single root user: treat as the only "end" user
			objResult = {
				top: intScreenHeight-fltDropZoneSize,
				left: 0,
				width: intScreenWidth,
				height: fltDropZoneSize
			};
		}
		else 
		{
			var blnTopHasUsers = api.desktop.toporder.length > 0;
			var blnBottomHasUsers = api.desktop.bottomorder.length > 0;
			var blnLeftHasUsers = api.desktop.leftorder.length > 0;
			var blnRightHasUsers = api.desktop.rightorder.length > 0;
			var fltAvailHeight = 0;
			var fltAvailWidth = 0;
			var fltHeight = 0;
			var fltLeft = 0;
			var fltTop = 0;
			var fltWidth = 0;
			var intIndex = 0;
			var intFullHeight = intScreenHeight;
			var intFullWidth = intScreenWidth;
			var intTotalUsers = 0;
			var strRootPosition = 'Side';
			var strSide = '';

			var objRootUser = findRootUser();
			if (objRootUser)
			{
				strRootPosition = objRootUser.tablePosition;
			}

			if (api.desktop.toporder.indexOf(strUserID_a) !== -1) 
			{
				strSide = 'top';
				intIndex = api.desktop.toporder.indexOf(strUserID_a);
				intTotalUsers = api.desktop.toporder.length;
			} 
			else if (api.desktop.bottomorder.indexOf(strUserID_a) !== -1) 
			{
				strSide = 'bottom';
				intIndex = api.desktop.bottomorder.indexOf(strUserID_a);
				intTotalUsers = api.desktop.bottomorder.length;
			} 
			else if (api.desktop.leftorder.indexOf(strUserID_a) !== -1) 
			{
				strSide = 'left';
				intIndex = api.desktop.leftorder.indexOf(strUserID_a);
				intTotalUsers = api.desktop.leftorder.length;
			} 
			else if (api.desktop.rightorder.indexOf(strUserID_a) !== -1) 
			{
				strSide = 'right';
				intIndex = api.desktop.rightorder.indexOf(strUserID_a);
				intTotalUsers = api.desktop.rightorder.length;
			}

			if (strRootPosition === 'End') 
			{
				if (strSide === 'top') 
				{
					fltWidth = intFullWidth / intTotalUsers;
					objResult = { top: 0, left: intIndex * fltWidth, width: fltWidth, height: fltDropZoneSize };
				} 
				else if (strSide === 'bottom') 
				{
					fltWidth = intFullWidth / intTotalUsers;
					objResult = { top: intFullHeight - fltDropZoneSize, left: intIndex * fltWidth, width: fltWidth, height: fltDropZoneSize };
				} 
				else if (strSide === 'left' || strSide === 'right') 
				{
					var intTopOffset = blnTopHasUsers ? fltDropZoneSize : 0;
					var intBottomOffset = blnBottomHasUsers ? fltDropZoneSize : 0;
					fltAvailHeight = intFullHeight - intTopOffset - intBottomOffset;
					fltHeight = fltAvailHeight / intTotalUsers;
					fltTop = intTopOffset + intIndex * fltHeight;
					fltLeft = (strSide === 'left') ? 0 : (intFullWidth - fltDropZoneSize);
					objResult = { top: fltTop, left: fltLeft, width: fltDropZoneSize, height: fltHeight };
				}
			} 
			else 
			{
				if (strSide === 'left') 
				{
					fltHeight = intFullHeight / intTotalUsers;
					objResult = { top: intIndex * fltHeight, left: 0, width: fltDropZoneSize, height: fltHeight };
				} 
				else if (strSide === 'right') 
				{
					fltHeight = intFullHeight / intTotalUsers;
					objResult = { top: intIndex * fltHeight, left: intFullWidth - fltDropZoneSize, width: fltDropZoneSize, height: fltHeight };
				} 
				else if (strSide === 'top' || strSide === 'bottom') 
				{
					var intLeftOffset = blnLeftHasUsers ? fltDropZoneSize : 0;
					var intRightOffset = blnRightHasUsers ? fltDropZoneSize : 0;
					fltAvailWidth = intFullWidth - intLeftOffset - intRightOffset;
					fltWidth = fltAvailWidth / intTotalUsers;
					fltLeft = intLeftOffset + intIndex * fltWidth;
					fltTop = (strSide === 'top') ? 0 : (intFullHeight - fltDropZoneSize);
					objResult = { top: fltTop, left: fltLeft, width: fltWidth, height: fltDropZoneSize };
				}
			}
		}

		if (!objResult) 
		{
			objResult = {
				top: 0,
				left: 0,
				width: 200,
				height: 200
			};
		}

		return objResult;
	};

	this.findUserByID = function(strUserID_a) 
	{
		var objResult = null;
		
		var objFoundUser = api.desktop.users.find(function(objUser_a) 
		{
			return objUser_a.id === strUserID_a;
		});
		
		if (objFoundUser) 
		{
			objResult = objFoundUser;
		}
		
		return objResult;
	};

	this.getUserSpaceAtPosition = function(intX_a, intY_a) 
	{
		var objResult = null;
		
		for (var intI = 0; intI < api.desktop.users.length; intI++) 
		{
			var objUser = api.desktop.users[intI];
			var objDimensions = m_objThis.calculateSpaceForUser(objUser.id);
			
			if (intX_a >= objDimensions.left && 
				intX_a <= objDimensions.left + objDimensions.width &&
				intY_a >= objDimensions.top && 
				intY_a <= objDimensions.top + objDimensions.height) 
			{
				objResult = objUser;
				break;
			}
		}
		
		return objResult;
	};
	
	// ---- on-screen keyboard ----------------------------------------------------------------------------------
	// api.desktop.openKeyboard({ userID, prompt, text, maxLength, done: function(strText), cancel: function() })
	// opens a keyboard facing that user, just inside their edge, with a 2 line screen at the top (the prompt, then the
	// text and its cursor). One keyboard per seat; several seats can type at once. Returns { close, getText }.

	var m_objKeyboards = {};		// user id: the keyboard open at that seat
	// "Take keyboard": a button on an on-screen keyboard; pressed, the physical keyboard's keys go into that
	// keyboard's text (a wireless keyboard can be handed round the table). One keyboard holds it at a time;
	// pressing it on another, or closing the keyboard, releases it, and root's focus is left alone when nobody holds it
	var m_objPhysicalKeyboardHolder = null;
	var m_TAKEKEYBOARDICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6" y2="10"/><line x1="10" y1="10" x2="10" y2="10"/><line x1="14" y1="10" x2="14" y2="10"/><line x1="18" y1="10" x2="18" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/></svg>';

	function keyboardTakePhysical(objKeyboard_a, blnTake_a)
	{
		if (m_objPhysicalKeyboardHolder && (m_objPhysicalKeyboardHolder !== objKeyboard_a))
		{
			m_objPhysicalKeyboardHolder.takeButton.css({ 'background': 'rgba(255, 255, 255, 0.06)', 'color': '#FFD700' });
			m_objPhysicalKeyboardHolder = null;
		}

		if (blnTake_a)
		{
			m_objPhysicalKeyboardHolder = objKeyboard_a;
			objKeyboard_a.takeButton.css({ 'background': '#FFD700', 'color': '#000' });
			if (document.activeElement && document.activeElement.blur)
			{
				document.activeElement.blur();
			}
		}
		else if (m_objPhysicalKeyboardHolder === objKeyboard_a)
		{
			m_objPhysicalKeyboardHolder = null;
			objKeyboard_a.takeButton.css({ 'background': 'rgba(255, 255, 255, 0.06)', 'color': '#FFD700' });
		}
	}

	// physical keys while an on-screen keyboard holds the keyboard: characters, Backspace, Enter (done), Escape (cancel)
	document.addEventListener('keydown', function(objEvent_a)
	{
		var objKeyboard = m_objPhysicalKeyboardHolder;

		if (objKeyboard && !objEvent_a.ctrlKey && !objEvent_a.altKey && !objEvent_a.metaKey)
		{
			if (objEvent_a.key === 'Backspace')
			{
				keyboardPress(objKeyboard, 'back');
				objEvent_a.preventDefault();
			}
			else if (objEvent_a.key === 'Enter')
			{
				keyboardPress(objKeyboard, 'done');
				objEvent_a.preventDefault();
			}
			else if (objEvent_a.key === 'Escape')
			{
				keyboardPress(objKeyboard, 'cancel');
				objEvent_a.preventDefault();
			}
			else if (objEvent_a.key.length === 1)
			{
				// typed as it is: the key already carries the physical keyboard's shift
				objKeyboard.shift = false;
				keyboardPress(objKeyboard, objEvent_a.key);
				objEvent_a.preventDefault();
			}
		}
	}, true);
	var m_INTKEYBOARDWIDTH = 560;
	var m_INTKEYBOARDHEIGHT = 320;		// the screen (about 70) and 5 rows of keys (46 each), with padding
	var m_arrKeyPages = {
		letters: [
			['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
			['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
			['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
			['shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'back'],
			['symbols', 'space', 'cancel', 'done']
		],
		symbols: [
			['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
			['!', '@', '#', '$', '%', '&', '*', '(', ')', '-'],
			['_', '+', '=', '/', ':', ';', '\'', '"', '?'],
			['.', ',', '<', '>', '[', ']', '{', '}', 'back'],
			['letters', 'space', 'cancel', 'done']
		]
	};
	var m_objKeyLabels = { shift: '&#8679;', back: '&#9003;', space: 'space', symbols: '?123', letters: 'ABC', cancel: '&#10005;', done: 'Done' };
	var m_objKeyWidths = { shift: 70, back: 70, space: 230, symbols: 70, letters: 70, cancel: 60, done: 90 };

	function keyboardSetText(objKeyboard_a)
	{
		var strText = objKeyboard_a.text;
		var intShow = 26;

		if (strText.length > intShow)
		{
			strText = strText.substring(strText.length - intShow);
		}
		objKeyboard_a.textLine.text(strText);
	}

	function keyboardRenderKeys(objKeyboard_a)
	{
		var arrRows = m_arrKeyPages[objKeyboard_a.page];
		var objKeys = objKeyboard_a.keys;
		var objRow = null;
		var strKey = '';
		var strLabel = '';
		var intR = 0;
		var intK = 0;

		objKeys.empty();
		for (intR = 0; intR < arrRows.length; intR++)
		{
			objRow = element('<div class="gs-keyboard-row" style="display: flex; justify-content: center; gap: 6px; margin-top: 6px;">');
			for (intK = 0; intK < arrRows[intR].length; intK++)
			{
				strKey = arrRows[intR][intK];
				strLabel = m_objKeyLabels[strKey] || ((objKeyboard_a.shift && (strKey.length === 1)) ? strKey.toUpperCase() : strKey);
				objRow.append(element('<div class="gs-keyboard-key ge-keyboard-key" data-key="' + escapeHTML(strKey) + '" style="width: ' + (m_objKeyWidths[strKey] || 46) + 'px; height: 40px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(255, 215, 0, 0.45); border-radius: 6px; background: ' + ((strKey === 'done') ? '#FFD700' : ((strKey === 'shift') && objKeyboard_a.shift) ? 'rgba(255, 215, 0, 0.45)' : 'rgba(255, 255, 255, 0.06)') + '; color: ' + ((strKey === 'done') ? '#000' : '#FFD700') + '; font-family: monospace; font-size: 18px; font-weight: bold; user-select: none; touch-action: none;">').html(strLabel));
			}
			objKeys.append(objRow);
		}
	}

	function keyboardPress(objKeyboard_a, strKey_a)
	{
		var strChar = '';

		if (strKey_a === 'take')
		{
			// the Take keyboard button: handled where it is pressed, not a character
			strChar = '';
		}
		else if (strKey_a === 'back')
		{
			objKeyboard_a.text = objKeyboard_a.text.substring(0, objKeyboard_a.text.length - 1);
		}
		else if (strKey_a === 'shift')
		{
			objKeyboard_a.shift = !objKeyboard_a.shift;
			keyboardRenderKeys(objKeyboard_a);
		}
		else if ((strKey_a === 'symbols') || (strKey_a === 'letters'))
		{
			objKeyboard_a.page = strKey_a;
			keyboardRenderKeys(objKeyboard_a);
		}
		else if (strKey_a === 'done')
		{
			keyboardClose(objKeyboard_a, true);
		}
		else if (strKey_a === 'cancel')
		{
			keyboardClose(objKeyboard_a, false);
		}
		else
		{
			strChar = (strKey_a === 'space') ? ' ' : strKey_a;
			if (objKeyboard_a.shift && (strChar.length === 1))
			{
				strChar = strChar.toUpperCase();
				objKeyboard_a.shift = false;
				keyboardRenderKeys(objKeyboard_a);
			}
			if (objKeyboard_a.text.length < objKeyboard_a.maxLength)
			{
				objKeyboard_a.text += strChar;
			}
		}
		keyboardSetText(objKeyboard_a);
	}

	function keyboardStopRepeat(objKeyboard_a)
	{
		if (objKeyboard_a.repeatDelay)
		{
			clearTimeout(objKeyboard_a.repeatDelay);
			objKeyboard_a.repeatDelay = null;
		}
		if (objKeyboard_a.repeat)
		{
			clearInterval(objKeyboard_a.repeat);
			objKeyboard_a.repeat = null;
		}
	}

	function keyboardClose(objKeyboard_a, blnDone_a)
	{
		keyboardTakePhysical(objKeyboard_a, false);
		keyboardStopRepeat(objKeyboard_a);
		clearInterval(objKeyboard_a.blink);
		objKeyboard_a.element.remove();
		if (m_objKeyboards[objKeyboard_a.userID] === objKeyboard_a)
		{
			delete m_objKeyboards[objKeyboard_a.userID];
		}
		if (blnDone_a && api.desktop.isFunction(objKeyboard_a.options.done))
		{
			objKeyboard_a.options.done(objKeyboard_a.text);
		}
		else if (!blnDone_a && api.desktop.isFunction(objKeyboard_a.options.cancel))
		{
			objKeyboard_a.options.cancel();
		}
	}

	function closeKeyboards()
	{
		var strUserID = '';

		for (strUserID in m_objKeyboards)
		{
			if (m_objKeyboards.hasOwnProperty(strUserID))
			{
				keyboardClose(m_objKeyboards[strUserID], false);
			}
		}
	}

	api.desktop.openKeyboard = function(objOptions_a)
	{
		var objOptions = objOptions_a || {};
		var objUser = m_objThis.findUserByID(objOptions.userID) || findRootUser() || { id: '', orientation: '^' };
		var fltRotation = getRotationByOrientation(objUser.orientation);
		var objSpace = objUser.id ? m_objThis.calculateSpaceForUser(objUser.id) : { left: 0, top: window.innerHeight - 80, width: window.innerWidth, height: 80 };
		var fltSeatX = objSpace.left + objSpace.width / 2;
		var fltSeatY = objSpace.top + objSpace.height / 2;
		var fltInwardX = Math.round(Math.sin(fltRotation));
		var fltInwardY = -Math.round(Math.cos(fltRotation));
		var blnTurned = (fltInwardX !== 0);
		var fltHalfAcross = (blnTurned ? m_INTKEYBOARDHEIGHT : m_INTKEYBOARDWIDTH) / 2;
		var fltHalfDown = (blnTurned ? m_INTKEYBOARDWIDTH : m_INTKEYBOARDHEIGHT) / 2;
		var fltX = fltSeatX + fltInwardX * (m_INTKEYBOARDHEIGHT / 2 + 70);
		var fltY = fltSeatY + fltInwardY * (m_INTKEYBOARDHEIGHT / 2 + 70);
		var objKeyboard = null;
		var objScreen = null;

		if (m_objKeyboards[objUser.id])
		{
			keyboardClose(m_objKeyboards[objUser.id], false);
		}

		fltX = Math.min(Math.max(fltX, fltHalfAcross + 4), window.innerWidth - fltHalfAcross - 4);
		fltY = Math.min(Math.max(fltY, fltHalfDown + 4), window.innerHeight - fltHalfDown - 4);

		objKeyboard = {
			userID: objUser.id,
			options: objOptions,
			text: String(objOptions.text || ''),
			maxLength: objOptions.maxLength || 24,
			page: 'letters',
			shift: !objOptions.text,
			repeat: null,
			repeatDelay: null,
			blink: null,
			element: element('<div id="ge-keyboard-' + escapeHTML(String(objUser.id)) + '" class="gs-keyboard ge-keyboard" style="position: fixed; z-index: 9500; left: ' + fltX + 'px; top: ' + fltY + 'px; width: ' + m_INTKEYBOARDWIDTH + 'px; transform: translate(-50%, -50%) rotate(' + fltRotation + 'rad); padding: 10px 10px 12px; background: rgba(10, 10, 10, 0.94); border: 1px solid #FFD700; border-radius: 12px; box-shadow: 0 0 24px rgba(255, 215, 0, 0.25); touch-action: none; user-select: none;">')
		};

		objScreen = element('<div class="gs-keyboard-screen" style="background: #0b1f0b; border: 2px solid #234d23; border-radius: 6px; padding: 6px 10px; font-family: monospace; font-size: 20px; line-height: 26px; color: #7CFF4F; text-shadow: 0 0 6px rgba(124, 255, 79, 0.6);">');
		objKeyboard.promptLine = element('<div class="gs-keyboard-prompt ge-keyboard-prompt" style="height: 26px; opacity: 0.6; white-space: nowrap; overflow: hidden;">').text(String(objOptions.prompt || ''));
		objKeyboard.textLine = element('<span class="gs-keyboard-text ge-keyboard-text">');
		objKeyboard.cursor = element('<span class="gs-keyboard-cursor ge-keyboard-cursor" style="display: inline-block; width: 12px; height: 20px; margin-left: 2px; vertical-align: -3px; background: #7CFF4F;">');
		objScreen.append(objKeyboard.promptLine);
		objScreen.append(element('<div style="height: 26px; white-space: nowrap; overflow: hidden;">').append(objKeyboard.textLine).append(objKeyboard.cursor));
		objKeyboard.keys = element('<div class="gs-keyboard-keys">');
		objKeyboard.takeButton = element('<div class="gs-keyboard-key ge-keyboard-key gs-keyboard-take" data-key="take" title="Take the physical keyboard" style="position: absolute; right: 10px; top: 10px; width: 44px; height: 30px; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(255, 215, 0, 0.45); border-radius: 6px; background: rgba(255, 255, 255, 0.06); color: #FFD700; user-select: none; touch-action: none;"><div style="width: 24px; height: 24px;">' + m_TAKEKEYBOARDICON + '</div></div>');
		objKeyboard.element.append(objScreen);
		objKeyboard.element.append(objKeyboard.takeButton);
		objKeyboard.element.append(objKeyboard.keys);

		keyboardRenderKeys(objKeyboard);
		keyboardSetText(objKeyboard);

		// keys act on touch-down, so every finger types on its own; backspace repeats while held
		objKeyboard.element.on('pointerdown', function(objEvent_a)
		{
			var objKey = element(objEvent_a.target).closest('.ge-keyboard-key');
			var strKey = '';

			objEvent_a.preventDefault();
			objEvent_a.stopPropagation();
			if (objKey.length > 0)
			{
				strKey = objKey.attr('data-key');
				keyboardStopRepeat(objKeyboard);
				keyboardPress(objKeyboard, strKey);
				if (strKey === 'take')
				{
					keyboardTakePhysical(objKeyboard, (m_objPhysicalKeyboardHolder !== objKeyboard));
				}
				if (strKey === 'back')
				{
					objKeyboard.repeatDelay = setTimeout(function()
					{
						objKeyboard.repeat = setInterval(function()
						{
							keyboardPress(objKeyboard, 'back');
						}, 70);
					}, 450);
				}
			}
		});
		objKeyboard.element.on('pointerup pointercancel pointerleave', function()
		{
			keyboardStopRepeat(objKeyboard);
		});

		objKeyboard.blink = setInterval(function()
		{
			objKeyboard.cursor.css('visibility', (objKeyboard.cursor.css('visibility') === 'hidden') ? 'visible' : 'hidden');
		}, 530);

		element('body').append(objKeyboard.element);
		m_objKeyboards[objUser.id] = objKeyboard;

		return {
			close: function()
			{
				keyboardClose(objKeyboard, false);
			},
			getText: function()
			{
				return objKeyboard.text;
			}
		};
	};

	function renameUser(strUserID_a, strName_a)
	{
		var objUser = m_objThis.findUserByID(strUserID_a);
		var strName = String(strName_a || '').trim();

		if (objUser && (strName.length > 0))
		{
			objUser.name = strName;
			element('#ge-label-' + strUserID_a).html(escapeHTML(objUser.name) + ' (' + escapeHTML(objUser.orientation) + ')');
			renderUsers();
		}
	}

	// tap your name at your seat to type it in: people can come, sit down and put their name in
	function bind_NameLabelsC()
	{
		element(document).off('click.gsnamelabel').on('click.gsnamelabel', '.ge-space-label', function(objEvent_a)
		{
			var strUserID = String(element(this).attr('id') || '').replace('ge-label-', '');
			var objUser = m_objThis.findUserByID(strUserID);

			objEvent_a.stopPropagation();
			if (objUser)
			{
				api.desktop.openKeyboard({
					userID: strUserID,
					prompt: 'Your name',
					text: objUser.name,
					maxLength: 20,
					done: function(strText_a)
					{
						renameUser(strUserID, strText_a);
					}
				});
			}
		});
	}
	// ---- end of on-screen keyboard ---------------------------------------------------------------------------

    this.reboot = function() 
    {
        api.print('Rebooting CyborgDesktop...');
        initialise();
    };
}

// Auto-reboot at end of file
var desktop = new Desktop();
desktop.reboot();
