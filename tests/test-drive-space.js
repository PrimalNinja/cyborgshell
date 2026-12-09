// drive.google.com space: 'space google' gets a token from Google's token client (faked here: the library the shell
// loads and google.accounts.oauth2), then dir, save, load, type, era and rename are served by the Drive API (faked),
// in the same response shape the server gives; a rejected token reconnects before the next command
// usage: node test-drive-space.js <repository dir>
// ES5

var g_fs = require('fs');
var g_vm = require('vm');
var g_path = require('path');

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

console.log('Google Drive space');

// ---- a jQuery stand-in: every element is a chain that swallows calls; the command line keeps its keydown handler
function createChain()
{
	var objProxy = null;
	var fnTarget = function() { return objProxy; };

	objProxy = new Proxy(fnTarget, {
		get: function(objTarget_a, varKey_a)
		{
			var varResult = objProxy;

			if (varKey_a === Symbol.toPrimitive) { varResult = function() { return ''; }; }
			else if (varKey_a === 'length') { varResult = 0; }
			else if (varKey_a === 'then') { varResult = undefined; }
			else if (varKey_a === 'val') { varResult = function() { return (arguments.length === 0) ? g_objState.inputValue : objProxy; }; }
			return varResult;
		},
		apply: function() { return objProxy; }
	});

	return objProxy;
}

var g_objState = { inputValue: '', keydown: null, output: [], errors: [], libraryLoads: 0, tokenRequests: 0, tokenClientConfig: null, lastPrompt: null };
var g_objDrive = { files: {}, nextID: 1, requests: [], failNext401: false };

var $ = function(varSelector_a)
{
	var varResult = createChain();

	if (varSelector_a === '#in')
	{
		varResult = new Proxy(createChain(), { get: function(objTarget_a, strKey_a)
		{
			var varValue = objTarget_a[strKey_a];

			if (strKey_a === 'on')
			{
				varValue = function(strEvent_a, fn_a) { if (strEvent_a === 'keydown') { g_objState.keydown = fn_a; } return varResult; };
			}

			return varValue;
		} });
	}

	return varResult;
};

$.isFunction = function(fn_a) { return typeof fn_a === 'function'; };
$.post = function(strURL_a, strPayload_a, cb_a)
{
	g_objState.tokenExchanges++;
	g_objState.exchangeURL = strURL_a;
	setTimeout(function() { cb_a({ success: true, access_token: 'tok' + g_objState.tokenExchanges, expires_in: 3600 }); }, 1);

	return { fail: function() {} };
};

// the Drive API, enough of it: list, find by name, get media, multipart create, media update, patch, delete
function driveFakeAjax(objOptions_a)
{
	var strURL = objOptions_a.url;
	var objMatch = null;
	var strID = '';
	var arrFiles = [];
	var strQuery = '';
	var strName = '';
	var objFile = null;
	var strKey = '';
	var arrParts = [];

	g_objDrive.requests.push(objOptions_a.type + ' ' + strURL.replace(/\?.*$/, '') + ' ' + (objOptions_a.headers ? objOptions_a.headers.Authorization : ''));

	if (g_objDrive.failNext401)
	{
		g_objDrive.failNext401 = false;
		setTimeout(function() { objOptions_a.error({ status: 401, statusText: 'Unauthorized' }); }, 1);
	}
	else if (strURL === 'https://www.googleapis.com/drive/v3/files' && objOptions_a.type === 'POST')
	{
		// a folder (or any metadata-only create)
		objFile = JSON.parse(objOptions_a.data);
		strID = 'id' + (g_objDrive.nextID++);
		g_objDrive.files[strID] = { id: strID, name: objFile.name, content: '', mimeType: objFile.mimeType || 'text/plain', parents: objFile.parents || ['root'] };
		setTimeout(function() { objOptions_a.success({ id: strID, name: objFile.name }); }, 1);
	}
	else if (strURL.indexOf('https://www.googleapis.com/drive/v3/files?') === 0 && objOptions_a.type === 'GET')
	{
		strQuery = decodeURIComponent((strURL.match(/[?&]q=([^&]*)/) || ['', ''])[1]);
		objMatch = /name = '((?:[^'\\]|\\.)*)'/.exec(strQuery);
		var objParent = /'([^']+)' in parents/.exec(strQuery);
		var blnFoldersOnly = (strQuery.indexOf("mimeType = 'application/vnd.google-apps.folder'") !== -1);
		var blnNoFolders = (strQuery.indexOf("mimeType != 'application/vnd.google-apps.folder'") !== -1);

		for (strKey in g_objDrive.files)
		{
			if (g_objDrive.files.hasOwnProperty(strKey))
			{
				objFile = g_objDrive.files[strKey];
				strName = objMatch ? objMatch[1].replace(/\\(.)/g, '$1') : null;

				if (((strName === null) || (objFile.name === strName)) && (!objParent || (objFile.parents || ['root']).indexOf(objParent[1]) !== -1) && (!blnFoldersOnly || objFile.mimeType === 'application/vnd.google-apps.folder') && (!blnNoFolders || objFile.mimeType !== 'application/vnd.google-apps.folder'))
				{
					arrFiles.push({ id: objFile.id, name: objFile.name, size: String(objFile.content.length), modifiedTime: '2026-11-10T00:00:00Z' });
				}
			}
		}

		arrFiles.sort(function(a, b) { return a.name.localeCompare(b.name); });
		setTimeout(function() { objOptions_a.success({ files: arrFiles }); }, 1);
	}
	else if (/\/drive\/v3\/files\/[^?]+\?alt=media$/.test(strURL) && objOptions_a.type === 'GET')
	{
		strID = decodeURIComponent(strURL.match(/files\/([^?]+)\?/)[1]);
		setTimeout(function() { objOptions_a.success(g_objDrive.files[strID].content); }, 1);
	}
	else if (strURL.indexOf('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart') === 0 && objOptions_a.type === 'POST')
	{
		arrParts = objOptions_a.data.split('\r\n\r\n');
		objFile = JSON.parse(arrParts[1].split('\r\n--')[0]);
		strName = objFile.name;
		strID = 'id' + (g_objDrive.nextID++);
		g_objDrive.files[strID] = { id: strID, name: strName, content: arrParts[2].split('\r\n--')[0], mimeType: 'text/plain', parents: objFile.parents || ['root'] };
		setTimeout(function() { objOptions_a.success({ id: strID, name: strName }); }, 1);
	}
	else if (/\/upload\/drive\/v3\/files\/[^?]+\?uploadType=media$/.test(strURL) && objOptions_a.type === 'PATCH')
	{
		strID = decodeURIComponent(strURL.match(/files\/([^?]+)\?/)[1]);
		g_objDrive.files[strID].content = objOptions_a.data;
		setTimeout(function() { objOptions_a.success({ id: strID }); }, 1);
	}
	else if (/\/drive\/v3\/files\/[^?]+$/.test(strURL) && objOptions_a.type === 'PATCH')
	{
		strID = decodeURIComponent(strURL.match(/files\/([^?]+)$/)[1]);
		g_objDrive.files[strID].name = JSON.parse(objOptions_a.data).name;
		setTimeout(function() { objOptions_a.success({ id: strID }); }, 1);
	}
	else if (/\/drive\/v3\/files\/[^?]+$/.test(strURL) && objOptions_a.type === 'DELETE')
	{
		strID = decodeURIComponent(strURL.match(/files\/([^?]+)$/)[1]);
		delete g_objDrive.files[strID];
		setTimeout(function() { objOptions_a.success(''); }, 1);
	}
	else
	{
		// anything else is the shell's own server: a plain answer so nothing hangs; 'dirformat' answers like dir does
		var objEnvelope = null;
		var strCommand = '';
		var arrListed = [];

		try { objEnvelope = JSON.parse(objOptions_a.data); strCommand = objEnvelope.command; } catch (e) { objEnvelope = null; }

		if (strCommand === 'dirformat')
		{
			objEnvelope.parameters.forEach(function(objParameter_a) { if (objParameter_a.name === 'content') { arrListed = JSON.parse(objParameter_a.value); } });
			g_objState.dirformat = arrListed;
			setTimeout(function() { objOptions_a.success(JSON.stringify({ result: 0, message: 'Verzeichnis von drive.google.com:\n\n', results: [arrListed.map(function(f) { return f.filename + ' ' + f.filesize + ' bytes'; }).join('\n') + '\n'], metadata: [{ name: 'error', value: '' }, { name: 'actions', value: [] }] })); }, 1);
		}
		else
		{
			setTimeout(function() { objOptions_a.success(JSON.stringify({ result: 0, message: '', results: [''], metadata: [{ name: 'error', value: '' }, { name: 'actions', value: [] }] })); }, 1);
		}
	}
}

$.ajax = driveFakeAjax;

// Google's token client, faked: the shell appends a <script> for the library; "loading" it defines google.accounts.oauth2
var g_objGoogle = { accounts: { oauth2: { initTokenClient: function(objConfig_a)
{
	g_objState.tokenClientConfig = objConfig_a;
	return { requestAccessToken: function(objOptions_a)
	{
		g_objState.tokenRequests++;
		g_objState.lastPrompt = objOptions_a ? objOptions_a.prompt : undefined;
		setTimeout(function() { objConfig_a.callback({ access_token: 'tok' + g_objState.tokenRequests, expires_in: 3600 }); }, 1);
	} };
} } } };
var objDocument = { body: { tagName: 'BODY', isContentEditable: false }, activeElement: null, cookie: '', querySelector: function() { return { scrollTop: 0, scrollHeight: 0, clientHeight: 0 }; }, addEventListener: function() {}, removeEventListener: function() {},
	createElement: function() { return {}; },
	head: { appendChild: function(objScript_a) { g_objState.libraryLoads++; objContext.google = g_objGoogle; setTimeout(function() { objScript_a.onload(); }, 1); } } };
var objContext = {
	$: $, jQuery: $, console: { log: function() {}, error: function() {} }, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: function() {}, Date: Date, JSON: JSON, Math: Math, Array: Array, Proxy: Proxy, Symbol: Symbol, String: String, parseInt: parseInt, encodeURIComponent: encodeURIComponent, decodeURIComponent: decodeURIComponent, RegExp: RegExp,
	navigator: createChain(), document: objDocument, screen: { width: 1024, height: 768 }, Uint8Array: Uint8Array, Int32Array: Int32Array, Uint32Array: Uint32Array, ArrayBuffer: ArrayBuffer, Object: Object, Error: Error, Number: Number, Function: Function, TypeError: TypeError,
	localStorage: { getItem: function() { return null; }, setItem: function() {}, removeItem: function() {}, length: 0, key: function() { return null; } },
	sessionStorage: { items: {}, getItem: function(k) { return this.items[k] || null; }, setItem: function(k, v) { this.items[k] = v; }, removeItem: function(k) { delete this.items[k]; } },
	open: function() { g_objState.consentOpened++; return {}; },
	addEventListener: function(strEvent_a, fn_a) { if (strEvent_a === 'message') { g_objState.messageListener = fn_a; } if (strEvent_a === 'storage') { g_objState.storageListener = fn_a; } },
	removeEventListener: function() {},
	crypto: { getRandomValues: function(arr) { var i; for (i = 0; i < arr.length; i++) { arr[i] = (i * 37) % 256; } return arr; } },
	location: { href: 'http://localhost/', origin: 'http://localhost', protocol: 'http:', host: 'localhost', pathname: '/' },
	g_objCyborgShellConfig: { googleClientID: 'test-client-id.apps.googleusercontent.com' }
};
objContext.window = objContext;
g_vm.createContext(objContext);
g_vm.runInContext(g_fs.readFileSync(g_path.join(process.argv[2], 'js', 'cyborgShell_API.js'), 'utf8'), objContext);
g_vm.runInContext(g_fs.readFileSync(g_path.join(process.argv[2], 'js', 'cyborgShell.js'), 'utf8') + '\nthis.cyborgShell = cyborgShell;', objContext);

var objShell = new objContext.cyborgShell('#c', '#in', '#out', false);
objShell.reset();

// a command typed at the command line
function type(strCommand_a)
{
	g_objState.inputValue = strCommand_a;
	g_objState.keydown({ which: 13, preventDefault: function() {} });
}

check(typeof g_objState.keydown === 'function', 'the shell bound the command line', '');

type('space google');

setTimeout(function()
{
	check(g_objState.libraryLoads === 1 && g_objState.tokenClientConfig && g_objState.tokenClientConfig.client_id === 'test-client-id.apps.googleusercontent.com' && /drive\.file/.test(g_objState.tokenClientConfig.scope), 'space google loads Google\'s library once and makes a token client with the site\'s client id and the drive.file scope', JSON.stringify(g_objState.tokenClientConfig));
	check(g_objState.tokenRequests === 1 && g_objState.lastPrompt === '', 'the token is asked for directly (no redirect page, no server exchange)', 'requests ' + g_objState.tokenRequests);

	objShell.saveFile('hello.txt', 'hello drive', function(objResponse_a)
	{
		check(objResponse_a.error === '' && g_objDrive.files.id1.name === 'CyborgShell' && g_objDrive.files.id1.mimeType === 'application/vnd.google-apps.folder' && g_objDrive.files.id2.name === 'hello.txt' && g_objDrive.files.id2.parents[0] === 'id1', 'save: the CyborgShell folder is made in My Drive and the new file created in it (multipart upload)', JSON.stringify(g_objDrive.files));

		objShell.saveFile('hello.txt', 'hello again', function(objResponse2_a)
		{
			check(objResponse2_a.error === '' && Object.keys(g_objDrive.files).length === 2 && g_objDrive.files.id2.content === 'hello again', 'save: saving again replaces the content, same file id', JSON.stringify(g_objDrive.files));

			objShell.saveFile('notes.md', '# notes', function()
			{
				objShell.listFiles('*.txt', function(arrFiles_a, objResponse3_a)
				{
					check(arrFiles_a.length === 1 && arrFiles_a[0].filename === 'hello.txt' && arrFiles_a[0].filesize === 11, 'dir *.txt: the pattern filters the listing, sizes come from Drive', JSON.stringify(arrFiles_a));
					// typed 'dir' (not the API's filelist) goes to the server for formatting in the current language
					type('dir');

					objShell.loadFile('hello.txt', function(objResponse4_a)
					{
						check(g_objState.dirformat && g_objState.dirformat.length === 2 && g_objState.dirformat[0].filename === 'hello.txt', 'dir: the listing is sent to the server (dirformat) to be formatted in the current language', JSON.stringify(g_objState.dirformat));
						check(objResponse4_a.error === '' && objResponse4_a.content === 'hello again', 'load: the content comes back (alt=media)', JSON.stringify(objResponse4_a));

						objShell.loadFile('missing.txt', function(objResponse5_a)
						{
							check(objResponse5_a.error === 'File not found.', 'load of an unknown name fails plainly', JSON.stringify(objResponse5_a));

							// rename and delete go through the generic command path's shape via the API-less commands: use the file API's shape through processCommand-free calls
							objShell.deleteFile('notes.md', function(objResponse6_a)
							{
								check(objResponse6_a.error === '' && Object.keys(g_objDrive.files).length === 2, 'era: the file is deleted from Drive', JSON.stringify(g_objDrive.files));

								// the token has expired: the next command reconnects (pop-up again) before it runs
								g_objDrive.failNext401 = true;
								objShell.loadFile('hello.txt', function(objResponse7_a)
								{
									check(objResponse7_a.error.indexOf('401') !== -1, 'a 401 from Drive is reported and drops the token', JSON.stringify(objResponse7_a));

									objShell.loadFile('hello.txt', function(objResponse8_a)
									{
										check(g_objState.tokenRequests === 2 && g_objState.libraryLoads === 1 && objResponse8_a.content === 'hello again', 'the next command asks Google for a new token (library already loaded) and then succeeds', 'requests ' + g_objState.tokenRequests);
										check(g_objDrive.requests.filter(function(s) { return s.indexOf('Bearer tok2') !== -1; }).length > 0 && g_objDrive.requests.every(function(s) { return s.indexOf('Bearer ') !== -1 || s.indexOf('googleapis') === -1; }), 'every Drive request carries the bearer token', g_objDrive.requests.join('\n'));
										// leaving the Drive space: a server space name sends the file commands to the server again
										g_objDrive.requests = [];
										type('space demo');
										objShell.listFiles('*', function()
										{
											check(g_objDrive.requests.filter(function(s) { return s.indexOf('googleapis') !== -1; }).length === 0 && g_objDrive.requests.length >= 1, 'space demo leaves drive.google.com: the next dir goes to the server, not Drive', g_objDrive.requests.join('\n'));
											console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
											process.exit((g_intFailed > 0) ? 1 : 0);
										});
									});

								});
							});
						});
					});
				});
			});
		});
	});
}, 20);
