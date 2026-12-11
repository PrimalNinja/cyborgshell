// the shell's settings in the browser: loadLocalData reads JSON as always, and a value stored as plain text (as an
// earlier settings-bundle deploy did) is read as that text and repaired, so autorun and csconfig see it again
// usage: node test-localdata.js <repository dir>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

console.log('Settings in the browser');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strSource = g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell.js'), 'utf8').replace(/\r\n/g, '\n');
	var objWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>', { runScripts: 'outside-only', url: 'http://localhost/' }).window;
	var objLS = objWindow.localStorage;

	objWindow.eval('var m_LOCALSTORAGEPREFIX = "cyborgshell-";\n' +
		strSource.substring(strSource.indexOf('\tfunction loadLocalData(strFilename_a)'), strSource.indexOf('\tfunction newFile(')) +
		'\nwindow.loadLocalData = loadLocalData; window.saveLocalData = saveLocalData;');

	objLS.setItem('cyborgshell-config-autorun', 'desktop');
	check(objWindow.loadLocalData('config-autorun') === 'desktop', 'settings: autorun stored as plain text reads as desktop again', String(objWindow.loadLocalData('config-autorun')));
	check(objLS.getItem('cyborgshell-config-autorun') === '"desktop"', 'settings: and is repaired (stored as JSON from now on)', objLS.getItem('cyborgshell-config-autorun'));

	objLS.setItem('cyborgshell-config-ollama-model', JSON.stringify('llama3.2:latest'));
	objLS.setItem('cyborgshell-config-robotbattle', JSON.stringify({ robots: 10 }));
	check(objWindow.loadLocalData('config-ollama-model') === 'llama3.2:latest' && objWindow.loadLocalData('config-robotbattle').robots === 10 && objLS.getItem('cyborgshell-config-ollama-model') === '"llama3.2:latest"', 'settings: values stored properly read as always, untouched', '');
	check(objWindow.loadLocalData('config-nothing') === null, 'settings: a setting that isn\'t there is still nothing', '');
	objWindow.saveLocalData('config-autorun', 'textedit.js');
	check(objWindow.loadLocalData('config-autorun') === 'textedit.js', 'settings: saving and reading back as before', '');

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
