// the installed application groups: the server's "applications" (every application space's app.json) is read at
// start-up and each group's tiles join the launcher under its heading, before the production applications; a bad
// manifest is reported and ignored
// usage: node test-container-applications.js <repository dir>
// ES5

var g_fs = require('fs');
var g_path = require('path');
var g_vm = require('vm');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function finish()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
}

console.log('Installed application groups (applications)');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strDesktop = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var strSource = '';
	var strPiece = '';
	var objContext = null;
	var arrPrinted = [];
	var arrServices = [];
	var objFiles = {};

	// the pieces under test, lifted out of the desktop's closure: the application table and its icons, the two
	// loaders and launcherList, with the shell's api stubbed
	function cut(strFrom_a, strTo_a)
	{
		return strSource.substring(strSource.indexOf(strFrom_a), strSource.indexOf(strTo_a));
	}

	function run(arrGroups_a, arrPackages_a, blnEmbedded_a)
	{
		var arrResult = null;
		arrPrinted = [];
		objContext = g_vm.createContext({
			console: console,
			api: {
				print: function(strText_a) { arrPrinted.push(strText_a); },
				applications: function(cb_a) { cb_a(arrGroups_a || []); },
				loadFile: function(strFile_a, cb_a) { cb_a({ error: 'File not found.', content: '' }); },
				listFiles: function(strPattern_a, cb_a) { cb_a(arrPackages_a || []); },
				// a bundle's service: the application's api, its script loaded from its space, init(api) called
				desktop: { forApplication: function(strSpace_a) { return { application: strSpace_a, loadScripts: function(strFormID_a, arrNeeded_a, cb_a) { arrServices.push(strSpace_a + ':' + arrNeeded_a[0].url + ':' + arrNeeded_a[0].name); cb_a(); } }; } }
			},
			window: { grpServiceStart: function(objAPI_a) { arrServices.push('started:' + objAPI_a.application); } },
			arrServices: arrServices,
			typeof_window: 'object',
			g_blnChildTab: false,
			g_blnEmbedded: blnEmbedded_a !== false
		});
		// the page's own shell api file is there before the desktop: the application registry the loader reports to
		g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'), 'latin1'), objContext);
		g_vm.runInContext(strPiece, objContext);
		return objContext.result();
	}

	if (!g_fs.existsSync(strDesktop))
	{
		console.log('  (desktop source not here, container applications not tested)');
	}
	else
	{
		strSource = g_fs.readFileSync(strDesktop, 'utf8').replace(/\r\n/g, '\n');
		strPiece =
			cut('\tvar m_STARICON = ', '\tvar m_strCLIDesktopStyles') +
			'\tfunction isChildTab() { return g_blnChildTab; }\n' +
			'\tfunction isEmbedded() { return g_blnEmbedded; }\n' +
			cut('\tfunction launcherList()', '\tfunction isChildTab()') +
			cut('\tfunction launcherCategoryOf(', '\tfunction loadProductionApplications(') +
			cut('\tfunction loadProductionApplications(', '\t// whether the Application Builder is there') +
			'\tfunction result() { var arrList = null; loadContainerApplications(function() { loadProductionApplications(function() { arrList = launcherList(); }); }); return arrList; }\n' +
			'\tfunction again() { loadContainerApplications(function() { }); }\n';

		var arrNone = run([], []);
		var arrTitlesNone = arrNone.map(function(objE_a) { return objE_a.heading ? '#' + objE_a.heading : objE_a.title; });
		check(arrTitlesNone.indexOf('YouTube') >= 0 && arrTitlesNone.indexOf('#Applications') < 0 && arrTitlesNone.indexOf('#Test Group') < 0, 'no groups installed: the launcher is the built-in list, no group headings', arrTitlesNone.join(','));
		check(arrTitlesNone.slice(0, arrTitlesNone.indexOf('#System')).join(',') === 'Instructions,Text Editor,Videos,Wiki,YouTube', 'the applications are one alphabetical list', arrTitlesNone.join(','));
		check(arrTitlesNone.slice(arrTitlesNone.indexOf('#System') + 1).join(',') === 'Config,Settings,Table Setup,Terminal,Exit', 'System is alphabetical too, Exit pinned last', arrTitlesNone.join(','));

		var arrSaturn = [
			{ key: 'grp', manifest: { key: 'grp', title: 'Test Group', applications: [
				{ id: 'grp-roms', title: 'ROMs', form: 'RecordListerForm', icon: '<svg/>', parameters: { entity: 'ROM', entities: { scripts: [{ name: 'x', url: 'space:x.js' }], name: 'x', init: 'y' }, space: 'wrong', id: 'wrong' } },
				{ id: 'grp-status', title: 'Status', form: 'StatusForm' },
				{ id: 'grp-config', title: 'NTS Config', form: 'ConfigForm', category: 'system' },
				{ id: 'grp-dev', title: 'Builder Extra', form: 'ExtraForm', category: 'Development' },
				{ title: 'broken' }
			], service: { script: 'grpservice.js', init: 'grpServiceStart' } } },
			{ key: 'bare', manifest: { title: 'No list' } }
		];
		var arrWith = run(arrSaturn, [{ filename: 'todo-1.0.cdpkg.json' }]);
		var arrTitles = arrWith.map(function(objE_a) { return objE_a.heading ? '#' + objE_a.heading : objE_a.title; });
		var intDevelopment = arrTitles.indexOf('#Development');
		var intSystem = arrTitles.indexOf('#System');
		check(arrTitles.indexOf('#Test Group') < 0 && arrTitles.indexOf('#Applications') < 0, 'no headings for groups or packages: everything is in the one list', arrTitles.join(','));
		check(arrTitles.slice(0, intDevelopment).join(',') === 'Instructions,ROMs,Status,Text Editor,todo v1.0,Videos,Wiki,YouTube', 'the group\'s tiles and the production package are sorted in among the desktop\'s own', arrTitles.join(','));
		check(intDevelopment >= 0 && arrTitles.slice(intDevelopment + 1, intSystem).join(',') === 'Builder Extra', 'a group application with category development goes under Development (the heading appears for it)', arrTitles.join(','));
		check(arrTitles.slice(intSystem + 1).join(',') === 'Config,NTS Config,Settings,Table Setup,Terminal,Exit', 'a group application with category system goes under System, in alphabetical order (Exit last)', arrTitles.join(','));
		var objStatus = arrWith[arrTitles.indexOf('Status')];
		check(objStatus.form === 'StatusForm' && objStatus.parameters.space === 'grp' && objStatus.parameters.id === 'grp-status' && objStatus.icon.indexOf('<svg') === 0, 'a tile opens the manifest\'s form from the group\'s space (parameters.space), with the default icon when none', JSON.stringify(objStatus));
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function()
		{
			var objRoms = arrWith[arrTitles.indexOf('ROMs')];
			check(objRoms.form === 'RecordListerForm' && objRoms.parameters.entity === 'ROM' && objRoms.parameters.entities.scripts[0].url === 'space:x.js' && objRoms.parameters.space === 'grp' && objRoms.parameters.id === 'grp-roms', 'a tile\'s own parameters (a generic lister\'s entity and the scripts that define it) go with it; space and id are the desktop\'s (19 Nov: they were dropped, every lister tile opened on an undefined entity)', JSON.stringify(objRoms.parameters));
		})();
		check(arrServices.join(',') === 'grp:space:grpservice.js:grpServiceStart,started:grp', 'a bundle\'s service (app.json service { script, init }) is loaded from its space and started with the application\'s api, once', arrServices.join(','));
		objContext.again();
		check(arrServices.length === 2, 'the launcher reloading applications (the Packages form changed something) does not start the service again', arrServices.join(','));
		run(arrSaturn, [], false);
		check(arrServices.length === 2 && arrPrinted.some(function(strLine_a) { return /service runs under shell.exe only/.test(strLine_a); }), 'in a browser (not embedded) a service is not started, and says so', arrPrinted.join(' | '));
		check(arrTitles.indexOf('broken') < 0 && arrPrinted.join('|').indexOf('application 4') >= 0, 'an application without title and form is reported and left out', arrPrinted.join('|'));
		check(arrTitles.indexOf('#No list') < 0 && arrPrinted.join('|').indexOf('bare/app.json') >= 0, 'a manifest without an applications list is reported and left out', arrPrinted.join('|'));
	}
	finish();
})();
