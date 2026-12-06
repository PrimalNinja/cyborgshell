// js/startup.js
// Cyborg Designer standalone startup: the project comes from this browser's local storage (autosaved as
// you work), or the built-in builder project the first time; the DEVELOPER and MAIN menu bars are drawn
// from it. Inside CyborgDesktop desktop/cyborgdesignerform.js does this instead.
// (c) 2026 Cyborg Unicorn Pty Ltd.

var g_objOS = new os({});
var g_objDeveloperMenu = null;
var g_objMainMenu = null;

$(document).ready(function()
{
	var objStore = g_objOS.store();
	var objPersistence = g_objOS.project();

	if (!objPersistence.loadLocal())
	{
		objStore.setProject(g_objBuilderProject);
		objPersistence.saveLocal();
	}

	g_objDeveloperMenu = new menuRenderer(g_objOS, '#ge-developermenu', 'developer', { fallback: g_objBuilderProject.types.menulayout.developer });
	g_objMainMenu = new menuRenderer(g_objOS, '#ge-mainmenu', 'main');

	g_objOS.onProjectChanged(function()
	{
		g_objDeveloperMenu.refresh();
		g_objMainMenu.refresh();
		$('.gecd-title').text('Application Builder - ' + objStore.getName());
	});

	$('.gecd-title').text('Application Builder - ' + objStore.getName());
});
