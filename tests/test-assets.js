// test-assets.js - the page's assets through the single entry point (inc-assets.php, js/assets.js, the stub in
// inc-html.php, system/assets.json). Two copies of the site under php -S: one that seals and requires it, one with no
// jsconnect.json. Checks: the page the server gives is the stub - one line, no script or style sheet by address; the
// list (fetchassets); the connect stage served in the clear and readable (never the minified copy); the page stage
// refused in the clear where sealing is required and served sealed, byte for byte, with none of it readable on the
// wire; every listed asset fetches; an unknown name and a path are refused; style sheets carry their images inside;
// config.js and body.html come from their pages; the delivery setting (sealed, plain, static); the opt-in cache (asked for once, nothing unmarked kept, a form's
// HTML kept once and copied per instance under a GUID); the site that does not seal serves the list without jsconnect.
// usage: node tests/test-assets.js <root dir>     (starts its own php -S on CS_ASSETS_PORT or 8774, and the next port;
// jsdom, when NODE_PATH has it, for the form-instance checks)

var fs = require('fs');
var path = require('path');
var os = require('os');
var http = require('http');
var vm = require('vm');
var crypto = require('crypto');
var childProcess = require('child_process');

var g_strRoot = process.argv[2] || path.join(__dirname, '..');
var g_intPort = parseInt(process.env.CS_ASSETS_PORT || '8774', 10);
var g_intFailed = 0;
var g_intPassed = 0;
var g_arrWire = [];
var g_arrSites = [];
var g_arrServers = [];
var g_intXHRPort = g_intPort;

function check(blnOk_a, strWhat_a, strDetail_a)
{
	if (blnOk_a) { g_intPassed++; console.log('  ok   ' + strWhat_a); }
	else { g_intFailed++; console.log('  FAIL ' + strWhat_a + (strDetail_a ? ' - ' + strDetail_a : '')); }
}


// a switch of the copy's inc-env.php set: define("NAME", "VALUE")
function envSet(strSite_a, strName_a, strValue_a)
{
	var strFile = path.join(strSite_a, 'inc-env.php');
	var strText = fs.readFileSync(strFile, 'utf8');
	var objPattern = new RegExp('define\\("' + strName_a + '", "[^"]*"\\)');

	if (!objPattern.test(strText)) { throw new Error('inc-env.php has no ' + strName_a); }
	fs.writeFileSync(strFile, strText.replace(objPattern, 'define("' + strName_a + '", "' + strValue_a + '")'));
}

function copySite(blnSealed_a)
{
	var strSite = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-assets-'));
	var objAssets = null;

	childProcess.execSync('cp -r "' + g_strRoot + '/." "' + strSite + '" && rm -rf "' + strSite + '/tests"');
	// the shipped list, plus a form's HTML marked for keeping, and config.js (a page's output) marked too - which must not take
	objAssets = JSON.parse(fs.readFileSync(path.join(g_strRoot, 'docs', 'assets.json.example'), 'utf8'));
	objAssets.assets[0].cache = true;
	objAssets.assets.push({ name: 'forms/sample.html', file: 'sample-form.html', type: 'html', stage: 'ondemand', cache: true });
	// (a style sheet that names picture files, to see them carried inside it: the page's own no longer name any)
	objAssets.assets.push({ name: '3p/jquery-ui.css', file: '3p/jquery-ui.css', type: 'css', stage: 'ondemand' });
	fs.writeFileSync(path.join(strSite, 'sample-form.html'), '<div class="ge-samplebody"><input class="ge-samplename" value=""><button class="ge-sampleok">OK</button></div>');
	fs.writeFileSync(path.join(strSite, 'system', 'assets.json'), JSON.stringify(objAssets));
	if (fs.existsSync(path.join(strSite, 'system', 'lockdown.json'))) { fs.unlinkSync(path.join(strSite, 'system', 'lockdown.json')); }
	if (blnSealed_a)
	{
		fs.mkdirSync(path.join(strSite, 'system', 'jsconnect', 'material'), { recursive: true });
		fs.writeFileSync(path.join(strSite, 'system', 'jsconnect', 'material', 'noise.bin'), crypto.randomBytes(300000));
		fs.writeFileSync(path.join(strSite, 'system', 'jsconnect.json'), JSON.stringify({ material: 'system/jsconnect/material', exchanges: 4, ttl: 3600 }));
	}
	envSet(strSite, 'JSCONNECT', blnSealed_a ? 'TRUE' : 'FALSE');
	envSet(strSite, 'JSCONNECTREQUIRED', blnSealed_a ? 'TRUE' : 'FALSE');
	envSet(strSite, 'ASSETDELIVERY', 'SEALED');
	envSet(strSite, 'BUNDLED', 'FALSE');
	g_arrSites.push(strSite);

	return strSite;
}

function request(intPort_a, strMethod_a, strBody_a, cb_a)
{
	var objRequest = http.request({ host: '127.0.0.1', port: intPort_a, path: '/index.php', method: strMethod_a, headers: { 'Content-Type': 'application/json; charset=utf-8' } }, function(objResponse_a)
	{
		var arrChunks = [];
		objResponse_a.on('data', function(objChunk_a) { arrChunks.push(objChunk_a); });
		objResponse_a.on('end', function() { cb_a(Buffer.concat(arrChunks).toString('utf8')); });
	});
	objRequest.on('error', function() { cb_a(''); });
	objRequest.end(strBody_a);
}

// a plain command, as the stub posts it; cb_a({ result, content, type, encoding })
function plain(intPort_a, strCommand_a, strP1_a, cb_a)
{
	request(intPort_a, 'POST', JSON.stringify({ metadata: [], command: strCommand_a + ((strP1_a.length > 0) ? (' ' + strP1_a) : ''), parameters: [{ name: 'p1', value: strP1_a }] }), function(strText_a)
	{
		var objResponse = null;
		var objResult = { result: -1, content: '', type: '', encoding: '' };
		var intI = 0;

		try { objResponse = JSON.parse(strText_a); } catch (objError_a) { objResponse = null; }
		if (objResponse !== null)
		{
			objResult.result = objResponse.result;
			objResult.content = (objResponse.results && objResponse.results.length) ? objResponse.results[0] : '';
			for (intI = 0; intI < (objResponse.metadata || []).length; intI++) { objResult[objResponse.metadata[intI].name] = objResponse.metadata[intI].value; }
		}
		cb_a(objResult);
	});
}

// the XMLHttpRequest the page's scripts use, over node http, the wire recorded
function XHR()
{
	var objThis = this;

	this.readyState = 0;
	this.open = function() { };
	this.setRequestHeader = function() { };
	this.send = function(strBody_a)
	{
		g_arrWire.push(strBody_a);
		request(g_intXHRPort, 'POST', strBody_a, function(strText_a)
		{
			g_arrWire.push(strText_a);
			objThis.status = 200;
			objThis.readyState = 4;
			objThis.responseText = strText_a;
			if (objThis.onreadystatechange) { objThis.onreadystatechange(); }
			if (objThis.onload) { objThis.onload(); }
		});
	};
}

function wireHas(strText_a)
{
	var intI = 0;
	var blnResult = false;

	for (intI = 0; intI < g_arrWire.length; intI++) { blnResult = blnResult || (g_arrWire[intI].indexOf(strText_a) >= 0); }

	return blnResult;
}

function listed(arrAssets_a, strName_a)
{
	var objResult = null;
	var intI = 0;

	for (intI = 0; intI < arrAssets_a.length; intI++) { if (arrAssets_a[intI].name === strName_a) { objResult = arrAssets_a[intI]; } }

	return objResult;
}

// the site that seals
function testSealed(cb_a)
{
	var intPort = g_intPort;
	var strSite = g_arrSites[0];
	var objList = null;
	var arrConnect = [];
	var arrAll = [];
	var intI = 0;
	var intBad = 0;
	var strBad = '';
	var strShell = fs.readFileSync(path.join(strSite, 'js', 'cyborgShell.js'), 'utf8');
	var strShellMin = fs.readFileSync(path.join(strSite, 'js', 'cyborgShell.min.js'), 'utf8');

	function everyAsset()
	{
		if (intI < arrAll.length)
		{
			global.assetFetch(arrAll[intI].name, function(blnOk_a, strContent_a)
			{
				if (!blnOk_a || (strContent_a.length === 0)) { intBad++; strBad = strBad + ' ' + arrAll[intI].name; }
				if (blnOk_a && (arrAll[intI].type === 'css') && /url\(\s*(?!['"]?(data:|#))/.test(strContent_a)) { intBad++; strBad = strBad + ' url-in-' + arrAll[intI].name; }
				intI++;
				everyAsset();
			});
		}
		else
		{
			check(intBad === 0, 'every listed asset fetches sealed (' + arrAll.length + '), and no style sheet points at a file', strBad);
			cachePart();
		}
	}

	// the opt-in cache: an asset marked for keeping is asked for once; nothing else is kept; a form's HTML is kept once
	// and every instance is a copy under its own GUID
	function cachePart()
	{
		var intWire = g_arrWire.length;
		var objContainer = null;
		var strKept = '';

		for (strKept in global.g_objAssetsCache) { if (global.g_objAssetsCache.hasOwnProperty(strKept) && !global.assetKept(strKept)) { intBad++; } }
		check((listed(objList.assets, 'js/formRecord.js').cache === true) && (listed(objList.assets, 'js/cyborgShell.js').cache === false) && (listed(objList.assets, 'config.js').cache === false), 'the list says what may be kept: opt-in, and never a page\'s output even when marked');
		global.assetFetch('js/formRecord.js', function(blnOk_a, strContent_a)
		{
			check(blnOk_a && (g_arrWire.length === intWire) && ((strContent_a === fs.readFileSync(path.join(strSite, 'js', 'formRecord.js'), 'utf8')) || (strContent_a === fs.readFileSync(path.join(strSite, 'js', 'formRecord.min.js'), 'utf8'))), 'an asset marked for keeping, asked for again, comes from the page: no request');
			global.assetFetch('js/cyborgShell.js', function(blnOk_b)
			{
				check(blnOk_b && (g_arrWire.length === intWire + 2) && (intBad === 0) && !global.g_objAssetsCache.hasOwnProperty('js/cyborgShell.js') && !global.g_objAssetsCache.hasOwnProperty('config.js'), 'an asset not marked is fetched every time and nothing unmarked is kept');
				if (global.document)
				{
					intWire = g_arrWire.length;
					objContainer = global.document.createElement('div');
					global.document.body.appendChild(objContainer);
					global.assetInstance('forms/sample.html', objContainer, function(strGuid_a, objFirst_a)
					{
						global.assetInstance('forms/sample.html', objContainer, function(strGuid_b, objSecond_a)
						{
							var objCache = global.document.getElementById('ge-assetcache');

							check((strGuid_a.length > 0) && (strGuid_b.length > 0) && (strGuid_a !== strGuid_b) && (objContainer.childNodes.length === 2) && (objFirst_a.id === strGuid_a) && (objSecond_a.id === strGuid_b), 'a form opened twice: two instances side by side, each under its own GUID', strGuid_a + ' ' + strGuid_b);
							check((g_arrWire.length === intWire) && objCache && (objCache.style.display === 'none') && (objCache.childNodes.length === 1) && (objCache.childNodes[0].getAttribute('data-asset') === 'forms/sample.html'), 'its HTML was fetched once (with the rest, above) and is kept once, in the hidden cache div: no request for either instance', String(g_arrWire.length - intWire));
							objFirst_a.querySelector('.ge-samplename').setAttribute('value', 'changed');
							objFirst_a.querySelector('.ge-sampleok').parentNode.removeChild(objFirst_a.querySelector('.ge-sampleok'));
							check((objSecond_a.querySelector('.ge-samplename').getAttribute('value') === '') && (objSecond_a.querySelector('.ge-sampleok') !== null) && (objCache.querySelector('.ge-samplename').getAttribute('value') === '') && (objCache.querySelector('.ge-sampleok') !== null) && (global.document.querySelectorAll('[id]').length === 3), 'changing one instance changes neither the other nor the cached copy; the HTML carries classes, the only ids are the cache\'s and the instances\'');
							global.assetInstance('js/formRecord.js', objContainer, function(strGuid_c, objThird_a)
							{
								global.assetInstance('forms/nothere.html', objContainer, function(strGuid_d)
								{
									check((strGuid_c === '') && (objThird_a === null) && (strGuid_d === '') && (objContainer.childNodes.length === 2), 'an instance is made of HTML only, and of nothing the list does not have');
									deliveryPart();
								});
							});
						});
					});
				}
				else
				{
					console.log('  (the form-instance checks skipped: no jsdom found)');
					deliveryPart();
				}
			});
		});
	}

	// ASSETDELIVERY in inc-env.php: sealed (everything above), plain, static - on this site that requires sealing
	function setDelivery(strValue_a)
	{
		envSet(strSite, 'ASSETDELIVERY', strValue_a.toUpperCase());
	}

	function deliveryPart()
	{
		check(objList.delivery === 'sealed', 'the list says how assets are delivered: sealed here (ASSETDELIVERY in inc-env.php)');
		setDelivery('plain');
		plain(intPort, 'fetchassets', '', function(objReply_a)
		{
			plain(intPort, 'fetchasset', 'js/cyborgShell.js', function(objReply_b)
			{
				check((JSON.parse(objReply_a.content).delivery === 'plain') && (objReply_b.result === 0) && ((objReply_b.content === strShell) || (objReply_b.content === strShellMin)), 'delivery plain: a page asset is served in the clear, by name, through the entry point - even where sealing is required');
				plain(intPort, 'fetchasset', 'js/nothere.js', function(objReply_c)
				{
					plain(intPort, 'dir', '', function(objReply_d)
					{
						check((objReply_c.result !== 0) && (objReply_d.result !== 0), 'and nothing else is: an unlisted name is refused, and a command in the clear is still refused');
						setDelivery('static');
						request(intPort, 'GET', '', function(strHtml_a)
						{
							check((strHtml_a.indexOf('ge-stub') < 0) && (strHtml_a.indexOf('ge-clioutput') > 0) && /<link href="css\/cyborgBootstrap\.css" rel="stylesheet">/.test(strHtml_a) && (strHtml_a.indexOf('bootstrap.min.css') < 0) && (strHtml_a.indexOf('jquery-ui') < 0) && /<script src="js\/cyborgUI(\.min)?\.js"><\/script>/.test(strHtml_a) && /<script src="js\/cyborgShell(\.min)?\.js"><\/script>/.test(strHtml_a) && /<script src="inc-jsconfig\.php"><\/script>/.test(strHtml_a), 'delivery static: the page is the ordinary one - style sheets and scripts by address, the body in it, no stub');
							check((strHtml_a.indexOf('jquery-2.2.4.min.js') < strHtml_a.indexOf('js/cyborgShell')) && (strHtml_a.indexOf('inc-jsconfig.php') < strHtml_a.indexOf('js/trits.js')) && (strHtml_a.indexOf('js/startup') > strHtml_a.indexOf('js/listRenderer')) && (strHtml_a.indexOf('formRecord') < 0) && (strHtml_a.indexOf('var g_objStub = { assets: []') > 0), 'in the list\'s order, the on-demand ones left out, and nothing asked for by name (an empty list for js/assets.js)');
							plain(intPort, 'dir', '', function(objReply_e)
							{
								check(objReply_e.result !== 0, 'commands are sealed as ever under the static delivery: one in the clear is refused');
								setDelivery('nonsense');
								plain(intPort, 'fetchassets', '', function(objReply_f)
								{
									check(JSON.parse(objReply_f.content).delivery === 'sealed', 'a delivery the server does not know is sealed');
									setDelivery('sealed');
									envSet(strSite, 'BUNDLED', 'TRUE');
									plain(intPort, 'fetchassets', '', function(objReply_g)
									{
										var objBundled = JSON.parse(objReply_g.content || '{"assets":[]}');

										check((listed(objBundled.assets, 'js/bundle.js') !== null) && (listed(objBundled.assets, '3p/bundle3p.js') !== null) && (listed(objBundled.assets, 'css/bundle.css') !== null) && (listed(objBundled.assets, '3p/bundle3p.css') === null) && (listed(objBundled.assets, 'js/cyborgShell.js') === null) && (listed(objBundled.assets, 'js/jsconnect.js') !== null), 'BUNDLED in inc-env.php serves the bundles\' list (system/assets-bundled.json): the connection\'s scripts as they were, then the bundles');
										envSet(strSite, 'BUNDLED', 'FALSE');
										cb_a();
									});
								});
							});
						});
					});
				});
			});
		});
	}

	function sealedPart()
	{
		global.assetFetch('js/cyborgShell.js', function(blnOk_a, strContent_a, strType_a)
		{
			check(blnOk_a && ((strContent_a === strShell) || (strContent_a === strShellMin)) && (strType_a === 'js'), 'a page-stage script comes sealed, byte for byte', String(strContent_a).length + ' against ' + strShell.length);
			check(!wireHas('function CyborgShell') && !wireHas('cmdLogin') && wireHas('"sealed"'), 'none of it is readable on the wire');
			global.assetFetch('css/shell.css', function(blnOk_b, strContent_b)
			{
				check(blnOk_b && (strContent_b === fs.readFileSync(path.join(strSite, 'css', 'shell.css'), 'utf8')), 'a style sheet the same');
				global.assetFetch('3p/jquery-ui.css', function(blnOk_c, strContent_c)
				{
					check(blnOk_c && (strContent_c.indexOf('url("data:image/png;base64,') >= 0 || strContent_c.indexOf('url(data:image/png;base64,') >= 0) && !/url\(\s*['"]?images\//.test(strContent_c), 'a style sheet\'s images are carried inside it', String(strContent_c).substring(0, 80));
					global.assetFetch('body.html', function(blnOk_d, strContent_d, strType_d)
					{
						check(blnOk_d && (strType_d === 'html') && (strContent_d.indexOf('ge-clioutput') >= 0) && (strContent_d.indexOf('<script') < 0), 'body.html is the body\'s markup, from its page');
						global.assetFetch('js/nothere.js', function(blnOk_e)
						{
							check(!blnOk_e, 'a name the list does not have is refused');
							global.assetFetch('../users/sysadmin.json', function(blnOk_f)
							{
								global.assetFetch('inc-env.php', function(blnOk_g)
								{
									check(!blnOk_f && !blnOk_g, 'a path is not a name: a file outside the list is refused');
									everyAsset();
								});
							});
						});
					});
				});
			});
		});
	}

	function connectPart()
	{
		if (intI < arrConnect.length)
		{
			plain(intPort, 'fetchasset', arrConnect[intI].name, function(objReply_a)
			{
				var strFile = path.join(strSite, arrConnect[intI].name);

				if (objReply_a.result !== 0) { intBad++; strBad = strBad + ' ' + arrConnect[intI].name; }
				else if (fs.existsSync(strFile) && (objReply_a.content !== fs.readFileSync(strFile, 'utf8'))) { intBad++; strBad = strBad + ' not-the-source:' + arrConnect[intI].name; }
				if (objReply_a.result === 0) { vm.runInThisContext(objReply_a.content, { filename: arrConnect[intI].name }); }
				intI++;
				connectPart();
			});
		}
		else
		{
			check((intBad === 0) && (arrConnect.length === 5) && (listed(objList.assets, 'config.js').stage === 'connect'), 'the connect stage is served in the clear, each script the readable source (not the minified copy)', arrConnect.length + strBad);
			check((typeof global.g_objCyborgShellConfig === 'object') && (typeof global.assetsStart === 'function') && (typeof global.jsconnectStart === 'function'), 'config.js (from its page), the asset loader and jsconnect are in the page after it');
			intI = 0;
			intBad = 0;
			strBad = '';
			global.jsconnectStart(function() { }, function(blnOk_a, strError_a)
			{
				check(blnOk_a && global.jsconnectActive(), 'the sealed connection is made with what the connect stage gave', String(strError_a));
				sealedPart();
			});
		}
	}

	g_intXHRPort = intPort;
	request(intPort, 'GET', '', function(strHtml_a)
	{
		check((strHtml_a.indexOf('Securing connection...') >= 0) && (strHtml_a.indexOf('ge-stub') >= 0), 'the page the server gives is the stub with its one line');
		check(!/<script[^>]+src=/i.test(strHtml_a) && !/<link/i.test(strHtml_a) && !/<img/i.test(strHtml_a) && (strHtml_a.indexOf('ge-clioutput') < 0), 'the stub has no script, style sheet or image by address, and none of the shell\'s markup');
		check(strHtml_a.length < 6000, 'the stub is small', String(strHtml_a.length));
		plain(intPort, 'fetchassets', '', function(objReply_a)
		{
			try { objList = JSON.parse(objReply_a.content); } catch (objError_a) { objList = null; }
			check((objReply_a.result === 0) && (objList !== null) && (objList.jsconnect === true) && (objList.assets.length > 15), 'fetchassets gives the list in the clear and says the site seals', JSON.stringify(objReply_a).substring(0, 200));
			if (objList !== null)
			{
				check((objList.assets[0].name === 'config.js') && (listed(objList.assets, 'js/jsconnect.js') !== null) && (listed(objList.assets, 'js/jsconnect.js').stage === 'connect') && (listed(objList.assets, 'js/cyborgShell.js').stage === 'page') && (listed(objList.assets, 'js/formRecord.js').stage === 'ondemand') && (JSON.stringify(objList).indexOf('"file"') < 0), 'the list has name, type and stage - not where the file really is');
				for (intI = 0; intI < objList.assets.length; intI++)
				{
					if (objList.assets[intI].stage === 'connect') { arrConnect.push(objList.assets[intI]); }
					arrAll.push(objList.assets[intI]);
				}
				plain(intPort, 'fetchasset', 'js/cyborgShell.js', function(objReply_b)
				{
					check((objReply_b.result !== 0) && (objReply_b.content.length === 0), 'a page-stage asset asked for in the clear is refused where sealing is required', JSON.stringify(objReply_b).substring(0, 120));
					global.window = global;
					global.XMLHttpRequest = XHR;
					global.sessionStorage = { getItem: function() { return null; }, setItem: function() { }, removeItem: function() { } };
					global.location = { pathname: '/index.php' };
					global.g_objStub = { assets: objList.assets, jsconnect: objList.jsconnect, index: 0 };
					global.stubStatus = function() { };
					global.stubInject = function() { };
					try { global.document = new (require('jsdom').JSDOM)('<!DOCTYPE html><html><body></body></html>').window.document; } catch (objError_c) { global.document = null; }
					intI = 0;
					connectPart();
				});
			}
			else
			{
				cb_a();
			}
		});
	});
}

// the site that does not seal
function testPlain(cb_a)
{
	var intPort = g_intPort + 1;
	var strSite = g_arrSites[1];
	var objList = null;

	plain(intPort, 'fetchassets', '', function(objReply_a)
	{
		try { objList = JSON.parse(objReply_a.content); } catch (objError_a) { objList = { jsconnect: null, assets: [] }; }
		check((objList.jsconnect === false) && (listed(objList.assets, 'js/jsconnect.js') === null) && (listed(objList.assets, 'js/trits.js') === null) && (listed(objList.assets, 'js/cyborgShell.js') !== null), 'a site with JSCONNECT off: the list says it does not seal and leaves the connection\'s scripts out');
		plain(intPort, 'fetchasset', 'js/startup.js', function(objReply_b)
		{
			var strA = fs.readFileSync(path.join(strSite, 'js', 'startup.js'), 'utf8');
			var strB = fs.readFileSync(path.join(strSite, 'js', 'startup.min.js'), 'utf8');

			check((objReply_b.result === 0) && ((objReply_b.content === strA) || (objReply_b.content === strB)) && (objReply_b.type === 'js'), 'there the page stage is served in the clear, still through the entry point');
			fs.unlinkSync(path.join(strSite, 'system', 'assets.json'));
			plain(intPort, 'fetchassets', '', function(objReply_c)
			{
				check(objReply_c.result !== 0, 'no system/assets.json: fetchassets says so rather than giving an empty page', JSON.stringify(objReply_c).substring(0, 120));
				cb_a();
			});
		});
	});
}

function finish()
{
	var intI = 0;

	for (intI = 0; intI < g_arrServers.length; intI++) { g_arrServers[intI].kill(); }
	for (intI = 0; intI < g_arrSites.length; intI++) { childProcess.execSync('rm -rf "' + g_arrSites[intI] + '"'); }
	console.log('');
	console.log(g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exit((g_intFailed === 0) ? 0 : 1);
}

console.log('test-assets.js');

// the bundles on disk are exactly what _resources/tools/bundle.bat says: each named file, in order, a line break after each
function testBundles()
{
	var strTools = path.join(g_strRoot, '_resources', 'tools');
	var arrLines = fs.readFileSync(path.join(strTools, 'bundle.bat'), 'utf8').split(/\r?\n/);
	var objBundles = {};
	var arrNames = [];
	var arrMatch = null;
	var strStale = '';
	var strMissing = '';
	var objList = JSON.parse(fs.readFileSync(path.join(g_strRoot, 'docs', 'assets-bundled.json.example'), 'utf8'));
	var intI = 0;

	for (intI = 0; intI < arrLines.length; intI++)
	{
		arrMatch = /^CALL inc-deletebundle\.bat (\S+)/.exec(arrLines[intI]);
		if (arrMatch) { objBundles[arrMatch[1]] = []; arrNames.push(arrMatch[1]); }
		arrMatch = /^CALL inc-appendbundle\.bat (\S+) (\S+)/.exec(arrLines[intI]);
		if (arrMatch && objBundles[arrMatch[2]]) { objBundles[arrMatch[2]].push(fs.readFileSync(path.join(strTools, arrMatch[1].replace(/\\/g, '/'))), Buffer.from('\r\n')); }
	}
	for (intI = 0; intI < arrNames.length; intI++)
	{
		if (!fs.existsSync(path.join(strTools, arrNames[intI].replace(/\\/g, '/')))) { strMissing = strMissing + ' ' + arrNames[intI]; }
		else if (!Buffer.concat(objBundles[arrNames[intI]]).equals(fs.readFileSync(path.join(strTools, arrNames[intI].replace(/\\/g, '/'))))) { strStale = strStale + ' ' + arrNames[intI]; }
	}
	check((arrNames.length === 4) && (strMissing === '') && (strStale === '') && !fs.existsSync(path.join(g_strRoot, '3p', 'bundle3p.css')), 'the four bundles (in-house script as written and minified, third-party script - jQuery alone -, in-house style; no third-party style any more) are exactly the files bundle.bat names, in its order', 'missing:' + strMissing + ' stale (run bundle.bat):' + strStale);
	check((JSON.stringify(objList).indexOf('js{release}/bundle{min}.js') > 0) && (JSON.stringify(objList).indexOf('3p/bundle3p.js') > 0) && (JSON.stringify(objList).indexOf('css{release}/bundle.css') > 0) && (JSON.stringify(objList).indexOf('3p/bundle3p.css') < 0) && (objList.assets.length === 9), 'docs/assets-bundled.json.example serves them: the connect stage as it was, then four page assets; MINIFIED still chooses the in-house script bundle');
}
testBundles();
copySite(true);
copySite(false);
g_arrServers.push(childProcess.spawn('php', ['-d', 'opcache.enable=0', '-S', '127.0.0.1:' + g_intPort, '-t', g_arrSites[0]], { stdio: 'ignore' }));
g_arrServers.push(childProcess.spawn('php', ['-d', 'opcache.enable=0', '-S', '127.0.0.1:' + (g_intPort + 1), '-t', g_arrSites[1]], { stdio: 'ignore' }));
setTimeout(function()
{
	testSealed(function()
	{
		testPlain(finish);
	});
}, 1200);
