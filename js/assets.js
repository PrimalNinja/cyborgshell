// assets.js - the page's assets fetched through the web service (inc-assets.php): the stub page (inc-html.php)
// fetches this file with the other connect-stage assets, in the clear, and calls assetsStart(). That makes the
// sealed connection where the site has one (js/jsconnect.js) and then fetches every page-stage asset - style
// sheets, the body, the shell's scripts - by name, sealed under the session, and puts each in the page in the order
// system/assets.json lists them. Nothing is fetched by address. The one line at the top of the page says what is
// happening and goes when the page is complete.
// After that a script a form asks for by address (js/x.js) is fetched the same way, by name, when the list has it:
// assetsTransport() teaches jQuery's script loading that.
// The cache is opt-in and for the site's own assets only: an entry the list marks "cache": true is kept while the
// page is open and not asked for twice. HTML is kept once, pristine, in a hidden div (#ge-assetcache, one child per
// name); assetInstance() makes a copy of it under a GUID of its own wherever the caller keeps its live forms, so one
// cached form serves any number of instances. Scripts, style sheets and pictures are kept in memory. Nothing that is
// not on the list goes through here, so a user's program or data is never kept.
// ES5; needs the stub's stubInject, stubStatus and g_objStub. (c) 2026 Cyborg Unicorn Pty Ltd.

var g_blnAssetsTransport = false;	// jQuery has been taught to fetch listed scripts by name
var g_objAssetsCache = {};			// name -> { content, type }: the cached assets that are not HTML

// the cached copy of an asset: { content, type }, or null when it is not kept
function assetCached(strName_a)
{
	var objResult = null;
	var objHolder = document.getElementById('ge-assetcache');
	var intI = 0;

	if (g_objAssetsCache.hasOwnProperty(strName_a))
	{
		objResult = g_objAssetsCache[strName_a];
	}
	else if (objHolder)
	{
		for (intI = 0; intI < objHolder.childNodes.length; intI++)
		{
			if (objHolder.childNodes[intI].getAttribute('data-asset') === strName_a)
			{
				objResult = { content: objHolder.childNodes[intI].innerHTML, type: 'html' };
			}
		}
	}

	return objResult;
}

// an asset the list marks for keeping, kept: HTML once in the hidden cache div, anything else in memory
function assetCacheStore(strName_a, strContent_a, strType_a)
{
	var objHolder = document.getElementById('ge-assetcache');
	var objEntry = null;

	if (strType_a === 'html')
	{
		if (!objHolder)
		{
			objHolder = document.createElement('div');
			objHolder.id = 'ge-assetcache';
			objHolder.style.display = 'none';
			document.body.appendChild(objHolder);
		}
		objEntry = document.createElement('div');
		objEntry.setAttribute('data-asset', strName_a);
		objEntry.innerHTML = strContent_a;
		objHolder.appendChild(objEntry);
	}
	else
	{
		g_objAssetsCache[strName_a] = { content: strContent_a, type: strType_a };
	}
}

// one asset by name; cb_a(blnOk, its content as text, its type). An asset the list marks for keeping is asked for
// once and answered from the page after that
function assetFetch(strName_a, cb_a)
{
	var objCached = assetKept(strName_a) ? assetCached(strName_a) : null;

	if (objCached !== null)
	{
		cb_a(true, objCached.content, objCached.type);
	}
	else
	{
		assetFetchServer(strName_a, cb_a);
	}
}

// one asset by name from the server, kept afterwards when the list marks it for keeping
function assetFetchServer(strName_a, cb_a)
{
	assetsPost(strName_a, function(objResponse_a)
	{
		var strContent = '';
		var strType = '';
		var strEncoding = 'text';
		var blnOk = (objResponse_a !== null) && (objResponse_a.result === 0) && objResponse_a.results && (objResponse_a.results.length > 0);
		var intI = 0;

		if (blnOk)
		{
			strContent = objResponse_a.results[0];
			for (intI = 0; intI < (objResponse_a.metadata || []).length; intI++)
			{
				if (objResponse_a.metadata[intI].name === 'type') { strType = objResponse_a.metadata[intI].value; }
				if (objResponse_a.metadata[intI].name === 'encoding') { strEncoding = objResponse_a.metadata[intI].value; }
			}
			if ((strEncoding === 'base64') && ((strType === 'js') || (strType === 'css') || (strType === 'html')))
			{
				strContent = window.atob(strContent);
			}
			if (assetKept(strName_a) && (assetCached(strName_a) === null))
			{
				assetCacheStore(strName_a, strContent, strType);
			}
		}
		cb_a(blnOk, strContent, strType);
	}, true);
}

// a GUID for an instance
function assetGuid()
{
	var strHex = '0123456789abcdef';
	var strResult = 'ge-';
	var intI = 0;

	for (intI = 0; intI < 32; intI++)
	{
		strResult = strResult + strHex.charAt(Math.floor(Math.random() * 16));
	}

	return strResult;
}

// an instance of an HTML asset: a copy of the (cached) HTML in a div of its own, its id a new GUID, put at the end of
// objContainer_a - the caller's live forms. cb_a(the GUID, the div), or cb_a('', null) when there is no such asset.
// The HTML is addressed by class under the GUID, never by id, so any number of instances live side by side
function assetInstance(strName_a, objContainer_a, cb_a)
{
	assetFetch(strName_a, function(blnOk_a, strContent_a, strType_a)
	{
		var objInstance = null;
		var strGuid = '';

		if (blnOk_a && (strType_a === 'html'))
		{
			strGuid = assetGuid();
			objInstance = document.createElement('div');
			objInstance.id = strGuid;
			objInstance.className = 'ge-assetinstance';
			objInstance.setAttribute('data-asset', strName_a);
			objInstance.innerHTML = strContent_a;
			objContainer_a.appendChild(objInstance);
		}
		cb_a(strGuid, objInstance);
	});
}

// true when the list marks that asset for keeping in the page
function assetKept(strName_a)
{
	var blnResult = false;
	var intI = 0;

	for (intI = 0; intI < g_objStub.assets.length; intI++)
	{
		if ((g_objStub.assets[intI].name === strName_a) && (g_objStub.assets[intI].cache === true)) { blnResult = true; }
	}

	return blnResult;
}

// true when the list has an asset of that name
function assetKnown(strName_a)
{
	var blnResult = false;
	var intI = 0;

	for (intI = 0; intI < g_objStub.assets.length; intI++)
	{
		if (g_objStub.assets[intI].name === strName_a) { blnResult = true; }
	}

	return blnResult;
}

// fetchasset <name> sent to the web service, sealed where the site seals; cb_a(the response object, or null).
// A session the server no longer has is made again once (blnRetry_a) and the asset asked for again
function assetsPost(strName_a, cb_a, blnRetry_a)
{
	var objRequest = { metadata: [], command: 'fetchasset ' + strName_a, parameters: [{ name: 'p1', value: strName_a }] };
	// sealed only when the site delivers its assets sealed (ASSETDELIVERY in inc-env.php); plain delivery asks in the clear
	var blnWanted = g_objStub.jsconnect && (g_objStub.delivery !== 'plain');
	var blnSealing = blnWanted && (typeof window.jsconnectActive === 'function') && window.jsconnectActive();
	var objXHR = null;

	if (blnWanted && !blnSealing && blnRetry_a)
	{
		// the site seals and this page has no session (any more): make one first
		window.jsconnectStart(function() { }, function(blnOk_a)
		{
			if (blnOk_a) { assetsPost(strName_a, cb_a, false); } else { cb_a(null); }
		});
	}
	else
	{
		objXHR = new XMLHttpRequest();
		objXHR.open('POST', 'index.php', true);
		objXHR.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
		objXHR.onreadystatechange = function()
		{
			var strText = null;
			var objResponse = null;

			if (objXHR.readyState === 4)
			{
				strText = blnSealing ? window.jsconnectUnseal(objXHR.responseText) : objXHR.responseText;
				if ((strText === null) && blnSealing && blnRetry_a)
				{
					// the reply did not open: this session is done with, a new one is made and the asset asked for once more
					window.jsconnectReset();
					assetsPost(strName_a, cb_a, true);
				}
				else
				{
					try { objResponse = (strText !== null) ? JSON.parse(strText) : null; } catch (objError_a) { objResponse = null; }
					cb_a(objResponse);
				}
			}
		};
		objXHR.send(JSON.stringify(blnSealing ? window.jsconnectSeal(objRequest) : objRequest));
	}
}

// the page built: the sealed connection made where the site has one, then every page-stage asset fetched and put
// in the page, in order. The stub's line says what is happening (a line of the terminal's once the body is in) and goes
// at the end
function assetsStart()
{
	var arrPage = [];
	var intI = 0;

	function next()
	{
		var objAsset = null;
		var objLine = null;

		if (intI < arrPage.length)
		{
			objAsset = arrPage[intI];
			stubStatus('Fetching assets... ' + (intI + 1) + '/' + arrPage.length + '  ' + objAsset.name);
			assetFetch(objAsset.name, function(blnOk_a, strContent_a)
			{
				if (blnOk_a)
				{
					stubInject(objAsset.type, objAsset.name, strContent_a);
					if (!g_blnAssetsTransport && window.jQuery) { assetsTransport(); }
					intI++;
					next();
				}
				else
				{
					stubStatus('Could not fetch ' + objAsset.name + '.');
				}
			});
		}
		else
		{
			objLine = document.getElementById('ge-stub');
			if (objLine && objLine.parentNode) { objLine.parentNode.removeChild(objLine); }
			// the progress the terminal showed once the body was in (the stub's stubStatus)
			objLine = document.querySelector('#ge-clioutput .ge-loadprogress');
			if (objLine && objLine.parentNode) { objLine.parentNode.removeChild(objLine); }
		}
	}

	for (intI = 0; intI < g_objStub.assets.length; intI++)
	{
		if (g_objStub.assets[intI].stage === 'page') { arrPage.push(g_objStub.assets[intI]); }
	}
	intI = 0;
	if (g_objStub.jsconnect)
	{
		window.jsconnectStart(function(strText_a)
		{
			if (strText_a.length > 0) { stubStatus(strText_a); }
		}, function(blnOk_a, strError_a)
		{
			if (blnOk_a) { next(); } else { stubStatus('The secure connection could not be made: ' + strError_a); }
		});
	}
	else
	{
		next();
	}
}

// jQuery's script loading ($.ajax dataType 'script', $.getScript) taught the list: a script asked for by an
// address that is an asset's name is fetched through the web service instead, and run as jQuery runs any script
function assetsTransport()
{
	g_blnAssetsTransport = true;
	window.jQuery.ajaxTransport('+script', function(objOptions_a)
	{
		var objResult;
		var strName = String(objOptions_a.url).split('?')[0];

		if (assetKnown(strName))
		{
			objResult = {
				send: function(objHeaders_a, fnComplete_a)
				{
					assetFetch(strName, function(blnOk_a, strContent_a)
					{
						if (blnOk_a) { fnComplete_a(200, 'success', { text: strContent_a }); } else { fnComplete_a(404, 'error', {}); }
					});
				},
				abort: function() { }
			};
		}

		return objResult;
	});
}
