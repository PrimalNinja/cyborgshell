// API key tests: keys encoded by tools/cyborgshellapikeyencoder.js (toZOSCII), stored as csconfig stores them,
// read back by a program through api.getAPIKey() with the ROM loaded as zrom loads it
// usage: node test-apikeys.js <repository dir>
// ES5

var g_fs = require('fs');
var g_vm = require('vm');
var g_path = require('path');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a)
	{
		g_intPassed++;
		console.log('  PASS  ' + strName_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a);
	}
}

function createChain()
{
	var objProxy = null;
	var fnTarget = function() { return objProxy; };
	objProxy = new Proxy(fnTarget,
	{
		get: function(objTarget_a, varKey_a)
		{
			var varResult = objProxy;
			if (varKey_a === Symbol.toPrimitive) { varResult = function() { return ''; }; }
			else if (varKey_a === 'length') { varResult = 0; }
			else if (varKey_a === 'then') { varResult = undefined; }
			return varResult;
		},
		apply: function() { return objProxy; }
	});
	return objProxy;
}

// the shell in a sandbox, with its private zrom / ZOSCII functions reachable for the test
function createShell(objStorage_a)
{
	var objEnv = { output: '' };
	var $ = function(strSelector_a)
	{
		var objChain = createChain();
		return new Proxy(objChain,
		{
			get: function(objTarget_a, varKey_a)
			{
				var varResult = objChain[varKey_a];
				if ((varKey_a === 'html') && (strSelector_a === '#out'))
				{
					varResult = function(str_a) { if (str_a !== undefined) { objEnv.output = String(str_a); } return objEnv.output; };
				}
				return varResult;
			}
		});
	};
	$.isFunction = function(fn_a) { return typeof fn_a === 'function'; };
	$.ajax = function() {};
	var objContext = {
		$: $, jQuery: $, console: { log: function() {}, error: function() {} }, setTimeout: setTimeout, clearTimeout: clearTimeout,
		setInterval: function() {}, navigator: createChain(), document: createChain(), TextEncoder: TextEncoder, TextDecoder: TextDecoder,
		Uint8Array: Uint8Array,
		localStorage: { getItem: function(k) { return objStorage_a.hasOwnProperty(k) ? objStorage_a[k] : null; }, setItem: function(k, v) { objStorage_a[k] = String(v); }, removeItem: function(k) { delete objStorage_a[k]; } }
	};
	objContext.window = objContext;
	g_vm.createContext(objContext);
	var strShell = g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell.js'), 'utf8');
	var intEnd = strShell.lastIndexOf('}', strShell.indexOf('// Node.js: lets a Node program include the shell'));
	strShell = strShell.substring(0, intEnd) + 'this.__test = { processZROM: processZROM, api: m_objAPI };\n' + strShell.substring(intEnd) + '\nthis.cyborgShell = cyborgShell;';
	g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'), 'utf8'), objContext);
	g_vm.runInContext(strShell, objContext);
	objEnv.shell = new objContext.cyborgShell('#c', '#in', '#out', false);
	objEnv.test = objEnv.shell.__test;
	return objEnv;
}

// your encoder's toZOSCII, as the tool runs it in the page
function loadEncoder()
{
	var objContext = { console: { log: function() {} }, window: {}, document: createChain(), TextEncoder: TextEncoder, Uint8Array: Uint8Array, Math: Math };
	g_vm.createContext(objContext);
	g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'tools', 'cyborgshellapikeyencoder.js'), 'utf8') + '\nthis.toZOSCII = toZOSCII;', objContext);
	return objContext.toZOSCII;
}

console.log('API keys');

// a 64K ROM with every byte value in it
var binROM = new Uint8Array(65536);
var intSeed = 12345;
for (var intI = 0; intI < binROM.length; intI++)
{
	intSeed = (Math.imul(intSeed, 1103515245) + 12345) >>> 0;
	binROM[intI] = (intSeed >>> 16) & 0xFF;
}

var objKeys = { openai: 'sk-proj-ABC123xyz', claude: 'sk-ant-api03-\u00e9t\u00e9', gemini: 'AIzaSyD-test' };
var toZOSCII = loadEncoder();
var intDistinct = 0;
var objSeen = {};
for (var intD = 0; intD < binROM.length; intD++) { if (!objSeen[binROM[intD]]) { objSeen[binROM[intD]] = true; intDistinct++; } }
var objEncoded = toZOSCII(binROM, new TextEncoder().encode(JSON.stringify(objKeys)), [{ start: 0, size: 65536 }], null, 42);

// the downloaded .bin (little-endian pairs), turned into hex by csconfig's upload
var strHex = '';
for (var intA = 0; intA < objEncoded.addresses.length; intA++)
{
	var arrPair = [objEncoded.addresses[intA] & 0xFF, (objEncoded.addresses[intA] >> 8) & 0xFF];
	for (var intB = 0; intB < 2; intB++)
	{
		var strByte = arrPair[intB].toString(16).toUpperCase();
		if (strByte.length < 2) { strByte = '0' + strByte; }
		strHex += strByte;
	}
}

var objStorage = { 'cyborgshell-config-zoscii-apikeys': JSON.stringify(strHex) };
var objEnv = createShell(objStorage);
var arrResults = [];

check(intDistinct === 256 && objEncoded.addresses.length === new TextEncoder().encode(JSON.stringify(objKeys)).length, 'the test ROM has all 256 byte values, every key byte encoded', intDistinct + ' values, ' + objEncoded.addresses.length + ' addresses');
check(typeof objEnv.test.api.getAPIKey === 'function', 'api.getAPIKey is a function for programs', typeof objEnv.test.api.getAPIKey);

var blnCalledBack = false;
objEnv.test.api.getAPIKey('openai', function() { blnCalledBack = true; });
setTimeout(function()
{
	check(!blnCalledBack && objEnv.output.indexOf('API keys are locked') !== -1 && /Ready<\/div>$/.test(objEnv.output), 'before zrom: says the keys are locked, gives the prompt back, the program does not carry on', 'called back: ' + blnCalledBack + ' / ' + objEnv.output.slice(-200));
	objEnv.test.processZROM(binROM, 'test.rom');
	objEnv.test.api.getAPIKey('openai', function(strOpenAI_a)
	{
		objEnv.test.api.getAPIKey('claude', function(strClaude_a)
		{
			objEnv.test.api.getAPIKey('ollama', function(strOllama_a)
			{
				check(strOpenAI_a === objKeys.openai, 'after zrom: the openai key is decoded', JSON.stringify(strOpenAI_a));
				check(strClaude_a === objKeys.claude, 'UTF-8 in a key survives', JSON.stringify(strClaude_a));
				check(strOllama_a === '', 'a provider without a key gets an empty key (the callback still runs)', JSON.stringify(strOllama_a));

				// the wrong ROM: decodes to rubbish, no key, and says so
				var binWrong = new Uint8Array(65536);
				for (var intW = 0; intW < binWrong.length; intW++) { binWrong[intW] = (intW * 7) & 0xFF; }
				objEnv.test.processZROM(binWrong, 'wrong.rom');
				objEnv.output = '';
				var blnWrongCalledBack = false;
				objEnv.test.api.getAPIKey('openai', function() { blnWrongCalledBack = true; });
				setTimeout(function()
				{
					check(!blnWrongCalledBack && objEnv.output.indexOf('could not be decoded') !== -1 && /Ready<\/div>$/.test(objEnv.output), 'the wrong ROM: says so, gives the prompt back, the program does not carry on', 'called back: ' + blnWrongCalledBack + ' / ' + objEnv.output.slice(-200));

					var objEmpty = createShell({});
					objEmpty.test.api.getAPIKey('openai', function(strNone_a)
					{
						check(strNone_a === '' && objEmpty.output.indexOf('locked') === -1, 'no keys stored: empty key, no message', JSON.stringify(strNone_a));
						console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
						process.exitCode = (g_intFailed > 0) ? 1 : 0;
					});
				}, 50);
			});
		});
	});
}, 50);
