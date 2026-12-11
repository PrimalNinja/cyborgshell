// an installed application's api: api.desktop.forApplication(space) is the desktop api with "a:" in a file name
// meaning that application's space, resolved per window; everything else is the plain api
// usage: node test-application-api.js <repository dir>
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

console.log('Application api (forApplication)');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strAPI = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop_api.js');
	var strSource = '';
	var strPiece = '';
	var arrCalls = [];
	var objContext = null;
	var objApp = null;

	if (!g_fs.existsSync(strAPI))
	{
		console.log('  (desktop api source not here, not tested)');
	}
	else
	{
		strSource = g_fs.readFileSync(strAPI, 'utf8').replace(/\r\n/g, '\n');
		strPiece = strSource.substring(strSource.indexOf('\t\tapi.desktop.forApplication = function'), strSource.indexOf('\t\t};', strSource.indexOf('\t\tapi.desktop.forApplication = function')) + 4);
		objContext = g_vm.createContext({
			api: { desktop: {
				loadFile: function(strFile_a, cb_a) { arrCalls.push('load ' + strFile_a); cb_a({ error: '', content: 'x' }); },
				saveFile: function(strFile_a, strData_a, cb_a) { arrCalls.push('save ' + strFile_a); cb_a({ error: '' }); },
				listFiles: function(strPattern_a, cb_a) { arrCalls.push('list ' + strPattern_a); cb_a([]); },
				deleteFile: function(strFile_a, cb_a) { arrCalls.push('delete ' + strFile_a); cb_a({ error: '' }); },
				closeForm: function(strID_a) { arrCalls.push('close ' + strID_a); }
			} }
		});
		g_vm.runInContext(strPiece + '\nresult = api.desktop.forApplication("grp");', objContext);
		objApp = objContext.result;

		objApp.loadFile('a:roms.english.json', function() {});
		objApp.saveFile('A:notes.txt', 'n', function() {});
		objApp.listFiles('a:*.json', function() {});
		objApp.deleteFile('a:notes.txt', function() {});
		objApp.loadFile('c:csconfig.js', function() {});
		objApp.loadFile('plain.txt', function() {});
		objApp.closeForm('w1');
		check(arrCalls[0] === 'load grp:roms.english.json' && arrCalls[1] === 'save grp:notes.txt' && arrCalls[2] === 'list grp:*.json' && arrCalls[3] === 'delete grp:notes.txt', 'a: (either case) becomes the application\'s space in load, save, list and delete', arrCalls.join(' | '));
		check(arrCalls[4] === 'load c:csconfig.js' && arrCalls[5] === 'load plain.txt', 'other names pass through unchanged', arrCalls.join(' | '));
		check(arrCalls[6] === 'close w1' && objApp.application === 'grp', 'the rest of the desktop api is the same object underneath, and the application knows its space', arrCalls.join(' | '));
		check(objContext.api.desktop.forApplication('other').application === 'other' && objApp.application === 'grp', 'two windows of two applications keep their own space', '');
	}
	finish();
})();
