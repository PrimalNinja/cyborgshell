// the application registry (js/cyborgShell_API.js): registerApplications (the core first, reserved codes, what it
// refuses and what it only reports), the two accessors and the version rule, registerAPI (a surface registers its own
// api, once), loadApplication (the callback found by its type, the results that are not the api, the desktop's loader
// used and a file not run twice) and loadApplicationsByJSON (every request answered, in order, one callback)
// usage: node test-applications.js <repository dir>      (no DOM, no jsdom)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var g_vm = require('vm');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;
var g_objContext = null;
var g_arrLoaded = [];
var g_objScripts = {};

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

// what a call throws, as text ('' when it does not)
function thrown(fn_a)
{
	var strResult = '';
	try { fn_a(); }
	catch (objError_a) { strResult = String(objError_a && objError_a.message ? objError_a.message : objError_a); }
	return strResult;
}

// a stand-in for the desktop's api: forApplication(space).loadScripts(formID, [{ name, url }], done) as the desktop's
// loader does it - a file whose global is already there is not run again
function fakeDesktopAPI()
{
	return {
		forApplication: function(strSpace_a)
		{
			return {
				loadScripts: function(strFormID_a, arrNeeded_a, fnDone_a)
				{
					var intI = 0;
					for (intI = 0; intI < arrNeeded_a.length; intI++)
					{
						if (!g_objContext[arrNeeded_a[intI].name])
						{
							g_arrLoaded.push(strSpace_a + ':' + arrNeeded_a[intI].url);
							g_vm.runInContext(g_objScripts[strSpace_a + ':' + arrNeeded_a[intI].url], g_objContext);
						}
					}
					fnDone_a();
				}
			};
		}
	};
}

function group(strKey_a, strTitle_a, strCode_a, strVersion_a, arrScripts_a)
{
	var objManifest = { key: strKey_a, title: strTitle_a, version: strVersion_a, applications: [] };
	if (strCode_a !== null) { objManifest.code = strCode_a; }
	if (arrScripts_a !== null) { objManifest.scripts = arrScripts_a; }
	return { key: strKey_a, manifest: objManifest };
}

function run()
{
	var C = null;
	var arrProblems = [];
	var objShellAPI = { who: 'shell' };
	var objDesktopAPI = fakeDesktopAPI();
	var objOneAPI = null;
	var arrGroups = [];
	var arrSeen = [];
	var strProblems = '';

	g_objContext = g_vm.createContext({ console: console, window: {}, setTimeout: setTimeout });
	g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'), 'latin1'), g_objContext);
	C = g_objContext;

	console.log('\nBefore the registry is built');
	check(C.getApplicationByCode('SHELL') === null, 'no registry yet: getApplicationByCode gives null', '');
	check(C.getApplicationByName('Shell') === null, 'no registry yet: getApplicationByName gives null', '');
	check(thrown(function() { C.registerAPI({ code: 'SHELL', api: objShellAPI }); }).indexOf('no application is registered') >= 0, 'no registry yet: registerAPI throws, saying no application is registered', thrown(function() { C.registerAPI({ code: 'SHELL', api: objShellAPI }); }));

	console.log('\nThe core');
	arrProblems = C.registerApplications([]);
	check(arrProblems.length === 0, 'the core alone registers with nothing to report', arrProblems.join(' | '));
	check((C.g_objApplications.entries.length === 2) && (C.g_objApplications.entries[0].code === 'SHELL') && (C.g_objApplications.entries[1].code === 'DESKTOP'), 'SHELL first, then DESKTOP', JSON.stringify(C.g_objApplications.entries));
	check(JSON.stringify(Object.keys(C.g_objApplications.entries[0])) === JSON.stringify(['name', 'code', 'version', 'api']), 'an entry is exactly { name, code, version, api }', JSON.stringify(Object.keys(C.g_objApplications.entries[0])));
	check((C.g_objApplications.entries[0].api === null) && (C.g_objApplications.entries[1].api === null), 'api is null until a surface registers its own', '');
	check(thrown(function() { C.registerApplications('x'); }).indexOf('not an array') >= 0, 'a list that is not an array throws', '');

	console.log('\nregisterAPI');
	C.registerAPI({ code: 'SHELL', api: objShellAPI });
	check(C.getApplicationByCode('SHELL') === objShellAPI, 'the shell registers its own api and the accessor returns that pointer', '');
	check(C.getApplicationByName('Shell') === objShellAPI, 'the same by name', '');
	check(thrown(function() { C.registerAPI({ code: 'SHELL', api: {} }); }).indexOf('already registered') >= 0, 'registering twice throws (and does not overwrite)', '');
	check(C.getApplicationByCode('SHELL') === objShellAPI, 'the first registration stands', '');
	check(thrown(function() { C.registerAPI({ code: 'NOBODY', api: {} }); }).indexOf('no application is registered with the code NOBODY') >= 0, 'an unregistered code throws - no phantom entry', '');
	check(C.g_objApplications.entries.length === 2, 'still two entries', '');
	check(thrown(function() { C.registerAPI({ code: 'DESKTOP' }); }).indexOf('gave no api') >= 0, 'no api object throws', '');
	check(thrown(function() { C.registerAPI([{ name: 'Desktop', api: objDesktopAPI }, { code: 'NOBODY', api: {} }]); }).length > 0, 'an array with one bad item throws', '');
	check(C.getApplicationByCode('DESKTOP') === null, 'and nothing of that array was attached', '');
	C.registerAPI([{ name: 'Desktop', api: objDesktopAPI }]);
	check(C.getApplicationByCode('DESKTOP') === objDesktopAPI, 'an array, by name: the desktop registers its own api', '');

	console.log('\nThe installed applications');
	arrGroups = [
		group('one', 'One', 'ONE', 'v20261201', [{ name: 'oneInit', url: 'space:onecommon.js' }]),
		group('two', 'Two', 'TWO', '1.0', []),
		group('nocode', 'No Code', null, 'v20261201', []),
		group('lower', 'Lower', 'lower', 'v20261201', []),
		group('long', 'Long', 'ELEVENCHARS', 'v20261201', []),
		group('thief', 'Thief', 'SHELL', 'v20261201', []),
		group('dupcode', 'Dup Code', 'ONE', 'v20261201', []),
		group('dupname', 'One', 'ONEAGAIN', 'v20261201', []),
		group('badscripts', 'Bad Scripts', 'BADSCR', 'v20261201', [{ url: 'space:x.js' }]),
		group('three', 'Three', 'THREE', 'v20270115', null),
		{ key: 'nomanifest' }
	];
	arrProblems = C.registerApplications(arrGroups);
	strProblems = arrProblems.join(' | ');
	arrSeen = C.g_objApplications.entries.map(function(objEntry_a) { return objEntry_a.code; });
	check(JSON.stringify(arrSeen) === JSON.stringify(['SHELL', 'DESKTOP', 'ONE', 'TWO', 'THREE']), 'the core first, then the applications that may be registered, in the list\'s order', JSON.stringify(arrSeen));
	check(strProblems.indexOf('nocode/app.json: no code declared') >= 0, 'no code: said, not registered', strProblems);
	check(strProblems.indexOf('lower/app.json: the code lower is not uppercase') >= 0, 'a lowercase code: said, not registered', strProblems);
	check(strProblems.indexOf('long/app.json: the code ELEVENCHARS is not uppercase letters and digits of up to 10') >= 0, 'a code over 10 characters: said, not registered', strProblems);
	check(strProblems.indexOf('thief/app.json: the code SHELL is reserved') >= 0, 'a reserved code: said, not registered', strProblems);
	check(strProblems.indexOf('dupcode/app.json: the code ONE is already taken by One') >= 0, 'a duplicate code: said, not registered', strProblems);
	check(strProblems.indexOf('dupname/app.json: the name One is already taken by ONE') >= 0, 'a duplicate name: said, not registered', strProblems);
	check(strProblems.indexOf('badscripts/app.json: script 0 is not { name, url }') >= 0, 'a bad script list: said, not registered', strProblems);
	check(strProblems.indexOf('nomanifest/app.json: no space key or no manifest') >= 0, 'no manifest: said, not registered', strProblems);
	check(strProblems.indexOf('two/app.json: version 1.0 is not in the comparable vYYYYMMDD form') >= 0, 'a version that cannot be compared: said, and the application is registered', strProblems);
	check(arrProblems.length === 9, 'nine things said, no more', strProblems);
	check((C.getApplicationByCode('SHELL') === objShellAPI) && (C.getApplicationByCode('DESKTOP') === objDesktopAPI), 'registered again with a new list, the core keeps the apis it registered', '');
	check((C.g_objApplications.spaces.ONE === 'one') && (C.g_objApplications.scripts.ONE.length === 1) && (C.g_objApplications.scripts.THREE.length === 0), 'an application\'s space and declared script files are kept by code', JSON.stringify(C.g_objApplications.scripts));
	check(C.getApplicationByCode('ONE') === null, 'an application that has registered no api: null', '');

	console.log('\nThe version rule');
	objOneAPI = { who: 'one' };
	g_objScripts['one:space:onecommon.js'] = 'function oneInit() { } registerAPI({ code: \'ONE\', api: g_objOneAPI });';
	C.g_objOneAPI = objOneAPI;
	C.registerAPI({ code: 'THREE', api: { who: 'three' } });
	C.registerAPI({ code: 'TWO', api: { who: 'two' } });
	check(C.getApplicationByCode('THREE') !== null, 'no range: any installed version', '');
	check((C.getApplicationByCode('THREE', null, null) !== null) && (C.getApplicationByCode('THREE', '', '') !== null) && (C.getApplicationByCode('THREE', 0, 0) !== null), 'null, \'\' and 0 are no bound', '');
	check(C.getApplicationByCode('THREE', 'v20270101') !== null, 'min only, installed at or after it', '');
	check(C.getApplicationByCode('THREE', 'v20270115', 'v20270115') !== null, 'a band the installed version sits on the edge of', '');
	check(C.getApplicationByCode('THREE', 'v20270116') === null, 'min only, installed before it: null', '');
	check(C.getApplicationByCode('THREE', '', 'v20261231') === null, 'max only, installed after it: null', '');
	check(C.g_objApplications.lastProblem === 'THREE: installed v20270115 is outside [,v20261231]', 'and why is said, naming the installed version and the range', C.g_objApplications.lastProblem);
	check(C.getApplicationByName('Three', 0, 'v20261231') === null, 'the same by name', '');
	check(C.getApplicationByCode('THREE', '', 'v20270115') !== null, 'max only, installed at it', '');
	check(C.g_objApplications.lastProblem === '', 'an answer clears the last refusal', C.g_objApplications.lastProblem);
	check(C.getApplicationByCode('TWO') !== null, 'a version that cannot be compared, no range: no gate', '');
	check((C.getApplicationByCode('TWO', 'v20260101') === null) && (C.g_objApplications.lastProblem.indexOf('installed 1.0 is not in the comparable vYYYYMMDD form') >= 0), 'a version that cannot be compared, with a range: null, and it says so (it is not taken as matching)', C.g_objApplications.lastProblem);
	check((C.getApplicationByCode('THREE', '2027') === null) && (C.g_objApplications.lastProblem.indexOf('the range asked for [2027,]') >= 0), 'a range that is not vYYYYMMDD: null, and it says so', C.g_objApplications.lastProblem);

	console.log('\nloadApplication');
	check(thrown(function() { C.loadApplication('ONE'); }).indexOf('no callback') >= 0, 'no callback throws', '');
	C.loadApplication('NOBODY', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'not registered') && (objResult_a.loaded === false) && (objResult_a.code === 'NOBODY'), 'a code that is not registered: null and a not-registered result', JSON.stringify(objResult_a));
	});
	C.loadApplication('ONE', '', 'v20261130', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'version outside range') && (objResult_a.message === 'ONE: installed v20261201 is outside [,v20261130]'), 'max only (code, \'\', max, cb), installed after it: the version result, naming both', JSON.stringify(objResult_a));
	});
	check(g_arrLoaded.length === 0, 'and nothing was loaded for it', g_arrLoaded.join(','));
	C.loadApplication('ONE', 'v20261201', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === objOneAPI) && (objResult_a.reason === '') && (objResult_a.loaded === true) && (objResult_a.api === objOneAPI), 'min then the callback (code, min, cb): its files loaded, its own registerAPI ran, the api comes back', JSON.stringify(objResult_a));
	});
	check(JSON.stringify(g_arrLoaded) === JSON.stringify(['one:space:onecommon.js']), 'loaded with the desktop\'s loader, from the application\'s own space', JSON.stringify(g_arrLoaded));
	check(C.getApplicationByCode('ONE') === objOneAPI, 'the accessor now returns the application\'s api', '');
	C.loadApplication('ONE', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === objOneAPI) && (g_arrLoaded.length === 1), 'asked again: the api at once, nothing loaded again', JSON.stringify(g_arrLoaded));
	});
	C.loadApplication('TWO', 'v20260101', 'v20271231', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'version not comparable'), 'a version that cannot be compared, with a range: refused, with its own reason', JSON.stringify(objResult_a));
	});

	// a new list: FOUR's file registers no api, FIVE declares no files, SIX's file is already there (a window loaded it)
	g_objScripts['four:space:fourcommon.js'] = 'function fourInit() { }';
	g_objScripts['six:space:sixcommon.js'] = 'function sixInit() { } var g_intSixRuns = (typeof g_intSixRuns === \'number\') ? g_intSixRuns + 1 : 1;';
	C.registerApplications([
		group('one', 'One', 'ONE', 'v20261201', [{ name: 'oneInit', url: 'space:onecommon.js' }]),
		group('four', 'Four', 'FOUR', 'v20261201', [{ name: 'fourInit', url: 'space:fourcommon.js' }]),
		group('five', 'Five', 'FIVE', 'v20261201', []),
		group('six', 'Six', 'SIX', 'v20261201', [{ name: 'sixInit', url: 'space:sixcommon.js' }])
	]);
	check(C.getApplicationByCode('ONE') === objOneAPI, 'a new list: an application that is still there keeps the api it registered', '');
	check(C.getApplicationByCode('THREE') === null, 'and one that is no longer installed is gone', '');
	C.loadApplication('FOUR', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'no api') && (objResult_a.loaded === true), 'an application whose files register no api: loaded, null, and a no-api result (not the not-registered one)', JSON.stringify(objResult_a));
	});
	C.loadApplication('FIVE', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'no api') && (objResult_a.message.indexOf('declares no script files') >= 0), 'an application that declares no files: null and a no-api result', JSON.stringify(objResult_a));
	});
	g_vm.runInContext(g_objScripts['six:space:sixcommon.js'], g_objContext);
	C.loadApplication('SIX', function(objAPI_a, objResult_a)
	{
		check(C.g_intSixRuns === 1, 'a file a window already loaded is not run a second time', String(C.g_intSixRuns));
	});

	console.log('\nloadApplicationsByJSON');
	check(thrown(function() { C.loadApplicationsByJSON('x', function() { }); }).indexOf('not an array') >= 0, 'requests that are not an array throw', '');
	check(thrown(function() { C.loadApplicationsByJSON([]); }).indexOf('no callback') >= 0, 'no callback throws', '');
	g_arrLoaded = [];
	arrSeen = [];
	C.loadApplicationsByJSON([
		{ code: 'ONE', minversion: 'v20261101' },
		{ name: 'Four' },
		{ code: 'NOBODY' },
		{ name: 'Nobody' },
		{ code: 'ONE', maxversion: 'v20261130' },
		{ },
		{ code: 'SHELL', minversion: 0, maxversion: '' }
	], function(arrResults_a)
	{
		arrSeen.push(arrResults_a);
	});
	check(arrSeen.length === 1, 'one callback, once every request is answered', String(arrSeen.length));
	check(arrSeen[0].length === 7, 'one result per request', String(arrSeen[0].length));
	check((arrSeen[0][0].code === 'ONE') && (arrSeen[0][0].loaded === true) && (arrSeen[0][0].api === objOneAPI) && (arrSeen[0][0].reason === ''), 'request 1 (by code, min): loaded, with its api', JSON.stringify(arrSeen[0][0]));
	check((arrSeen[0][1].code === 'FOUR') && (arrSeen[0][1].name === 'Four') && (arrSeen[0][1].reason === 'no api'), 'request 2 (by name): loaded, no api - and it says which', JSON.stringify(arrSeen[0][1]));
	check((arrSeen[0][2].code === 'NOBODY') && (arrSeen[0][2].reason === 'not registered') && (arrSeen[0][2].loaded === false), 'request 3 (a code that is not registered): there, with its reason', JSON.stringify(arrSeen[0][2]));
	check((arrSeen[0][3].name === 'Nobody') && (arrSeen[0][3].reason === 'not registered'), 'request 4 (a name that is not registered): there, with its reason', JSON.stringify(arrSeen[0][3]));
	check((arrSeen[0][4].code === 'ONE') && (arrSeen[0][4].reason === 'version outside range') && (arrSeen[0][4].api === null) && (arrSeen[0][4].message.indexOf('installed v20261201 is outside [,v20261130]') >= 0), 'request 5 (outside its range): fails that request only, naming the version and the range', JSON.stringify(arrSeen[0][4]));
	check((arrSeen[0][5].reason === 'not registered') && (arrSeen[0][5].message.indexOf('gives no code and no name') >= 0), 'request 6 (neither code nor name): there, with its reason', JSON.stringify(arrSeen[0][5]));
	check((arrSeen[0][6].code === 'SHELL') && (arrSeen[0][6].api === objShellAPI), 'request 7 (the shell, 0 and \'\' as no bound): its api', JSON.stringify(arrSeen[0][6]));
	check(g_arrLoaded.length === 0, 'nothing already loaded was loaded again', g_arrLoaded.join(','));

	console.log('\nThe desktop\'s loader not there');
	C.g_objApplications.entries[1].api = null;
	C.registerApplications([group('seven', 'Seven', 'SEVEN', 'v20261201', [{ name: 'sevenInit', url: 'space:seven.js' }])]);
	C.loadApplication('SEVEN', function(objAPI_a, objResult_a)
	{
		check((objAPI_a === null) && (objResult_a.reason === 'not loaded') && (objResult_a.loaded === false), 'the desktop has registered no api: a not-loaded result, not a silent null', JSON.stringify(objResult_a));
	});

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
}

console.log('The application registry');
run();
