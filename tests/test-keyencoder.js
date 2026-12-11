// the API key encoder tool (tools/cyborgshellapikeyencoder.*): service: key lines become the JSON block CyborgShell
// decodes; lines without a name are skipped and said so; nothing named, nothing encoded; the instructions current
// usage: node test-keyencoder.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('API key encoder');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strHTML = g_fs.readFileSync(g_path.join(g_strRootDir, 'tools', 'cyborgshellapikeyencoder.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
	var objWindow = new JSDOM(strHTML, { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var arrAlerts = [];
	var arrROM = new Uint8Array(65536);
	var intI = 0;

	function encode(strText_a)
	{
		var objButton = objWindow.document.getElementById('verifyBtn');

		objWindow.g_strTextData = strText_a;
		objWindow.g_objEncodingResult = null;
		objButton.disabled = false;
		objButton.dispatchEvent(new objWindow.Event('click'));

		return objWindow.g_objEncodingResult;
	}

	function decode(arrAddresses_a)
	{
		return new objWindow.TextDecoder('utf-8').decode(new Uint8Array(arrAddresses_a.map(function(i_a) { return arrROM[i_a]; })));
	}

	for (intI = 0; intI < arrROM.length; intI++)
	{
		arrROM[intI] = intI % 256;
	}
	for (intI = arrROM.length - 1; intI > 0; intI--)
	{
		var intJ = Math.floor(Math.random() * (intI + 1));
		var intT = arrROM[intI];

		arrROM[intI] = arrROM[intJ];
		arrROM[intJ] = intT;
	}
	objWindow.alert = function(s_a) { arrAlerts.push(String(s_a)); };
	objWindow.TextEncoder = require('util').TextEncoder;
	objWindow.TextDecoder = require('util').TextDecoder;
	// the page's own script (the page is what's run; it carries its script inline)
	var arrInline = strHTML.match(/<script>([\s\S]*?)<\/script>/g);
	objWindow.eval(arrInline[arrInline.length - 1].replace(/^<script>/, '').replace(/<\/script>$/, '') + '\nwindow.__setROM = function(a) { g_arrRomData = a; };');
	objWindow.onload();
	objWindow.__setROM(arrROM);

	var objResult = encode('{\n  "openai": "sk-test-123",\n  "claude": "sk-ant-456"\n}');
	check(objResult && JSON.parse(decode(objResult.addresses)).openai === 'sk-test-123' && JSON.parse(decode(objResult.addresses)).claude === 'sk-ant-456', 'encoder: the keys typed as JSON are the block CyborgShell decodes', objResult ? decode(objResult.addresses) : 'nothing encoded');

	arrAlerts = [];
	objResult = encode('{\n  "openai": "sk-test-123"\n  "claude": "sk-ant-456"\n}');
	check(objResult === null && /The JSON isn't right/.test(arrAlerts.join(' ')) && arrAlerts.length === 1, 'encoder: broken JSON (a missing comma) is reported - nothing encoded', arrAlerts.join(' | '));

	arrAlerts = [];
	objResult = encode('openai: sk-test-123\nclaude: sk-ant-456\n');
	check(objResult && JSON.parse(decode(objResult.addresses)).claude === 'sk-ant-456', 'encoder: the older service: key lines still work', objResult ? decode(objResult.addresses) : 'nothing encoded');

	arrAlerts = [];
	objResult = encode('openai: sk-test-123\nsk-no-name-here\n');
	check(objResult && Object.keys(JSON.parse(decode(objResult.addresses))).join(',') === 'openai' && /1 line\(s\) had no service name/.test(arrAlerts.join(' ')), 'encoder: a line without a name is skipped, and it says so', arrAlerts.join(' | '));

	arrAlerts = [];
	objResult = encode('sk-just-a-key\nsk-another\n');
	check(objResult === null && /No keys to encode/.test(arrAlerts.join(' ')) && objWindow.document.getElementById('verifyBtn').disabled === false, 'encoder: keys with no names encode nothing, and it says how to write them', arrAlerts.join(' | '));

	check(/For example:\n\{\n  "openai": "sk-proj-[^"]*",\n  "claude": "sk-ant-[^"]*",\n  "gemini": "AIza[^"]*"\n\}$/.test(objWindow.document.getElementById('textInput').getAttribute('placeholder')) && objWindow.document.getElementById('textInput').value === '', 'encoder: the keys box shows a JSON example (as a placeholder, never encoded by mistake)', objWindow.document.getElementById('textInput').getAttribute('placeholder').slice(-160));
	check(/Using this with CyborgShell/.test(objWindow.document.getElementById('readme').textContent) && /Type your keys as JSON/.test(objWindow.document.getElementById('readme').textContent) && !/ONE KEY PER LINE/.test(objWindow.document.getElementById('textInput').getAttribute('placeholder')), 'encoder: the instructions say how it works with CyborgShell (keys as JSON)', '');

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
