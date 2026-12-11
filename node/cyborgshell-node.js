// CyborgShell for Node.js =============================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.
//
// Includes CyborgShell's own client (js/cyborgShell.js, js/cyborgShell_API.js) in Node.js and
// drives it as a terminal: lines go in exactly as typed at the prompt, the shell's output comes out
// as plain text. Commands, programs and transformers run in the same code the browser runs; the
// server is reached through its normal JSON interface (index.php).
//
// This file plays the browser's part: a small jQuery ($, $.ajax), document, window, localStorage.
// Cookies (the PHP session and the csdevicekey login cookie) and localStorage are kept in a state
// folder, so a login carries over between runs the same way it does in a browser.
//
//	var objCSNode = require('./node/cyborgshell-node.js');
//	var objTerminal = objCSNode.createTerminal({ url : 'https://cyborgshell.com/' });
//	objTerminal.on('output', function(strText_a) { process.stdout.write(strText_a + '\n'); });
//	objTerminal.on('ready', function() { objTerminal.input('dir'); });
//
// Like browser tabs on one site, all terminals in a process share one server, cookie jar and
// localStorage. ES5.

var g_fs = require('fs');
var g_path = require('path');
var g_url = require('url');
var g_http = require('http');
var g_https = require('https');
var g_os = require('os');
var g_querystring = require('querystring');

var m_DEFAULTCOLUMNS = 80;
var m_ENTERKEY = 13;

var m_objEnvironment = null;		// the one browser stand-in for this process
var m_intNextTerminal = 0;

// ====================================================================================
// HELPERS ============================================================================

function isFunction(fn_a)
{
	return (typeof fn_a === 'function');
}

function noop()
{
}

function readJSONFile(strFilename_a, varDefault_a)
{
	var varResult = varDefault_a;

	try
	{
		varResult = JSON.parse(g_fs.readFileSync(strFilename_a, 'utf8'));
	}
	catch (objException_a)
	{
		varResult = varDefault_a;
	}

	return varResult;
}

function writeJSONFile(strFilename_a, varData_a)
{
	try
	{
		g_fs.writeFileSync(strFilename_a, JSON.stringify(varData_a, null, 1));
	}
	catch (objException_a)
	{
		console.error('cyborgshell-node: could not write ' + strFilename_a + ': ' + objException_a.message);
	}
}

function makeDirectory(strDir_a)
{
	var strParent = g_path.dirname(strDir_a);

	if (!g_fs.existsSync(strDir_a))
	{
		if (strParent !== strDir_a)
		{
			makeDirectory(strParent);
		}
		g_fs.mkdirSync(strDir_a);
	}
}

// the shell's rendered output line (inner HTML of one output div) as plain text
function htmlToText(strHTML_a)
{
	var strResult = String(strHTML_a);

	strResult = strResult.replace(/\r\n?/g, '\n');
	strResult = strResult.replace(/<br\s*\/?>/gi, '\n');
	strResult = strResult.replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n');
	strResult = strResult.replace(/<[^>]*>/g, '');
	strResult = strResult.replace(/&#x([0-9a-f]+);/gi, function(strMatch_a, strHex_a)
	{
		return String.fromCharCode(parseInt(strHex_a, 16));
	});
	strResult = strResult.replace(/&#([0-9]+);/g, function(strMatch_a, strDecimal_a)
	{
		return String.fromCharCode(parseInt(strDecimal_a, 10));
	});
	strResult = strResult.replace(/&nbsp;/g, ' ');
	strResult = strResult.replace(/&quot;/g, '"');
	strResult = strResult.replace(/&lt;/g, '<');
	strResult = strResult.replace(/&gt;/g, '>');
	strResult = strResult.replace(/&amp;/g, '&');
	strResult = strResult.replace(/\n+$/, '');

	return strResult;
}

// the inner HTML of each top level <div> in the shell's output (lines can hold nested divs)
function splitOutputLines(strHTML_a)
{
	var arrResult = [];
	var intI = 0;
	var intDepth = 0;
	var intContentStart = -1;
	var intTagEnd = 0;
	var strHTML = String(strHTML_a);

	while (intI < strHTML.length)
	{
		if ((strHTML.substr(intI, 4).toLowerCase() === '<div') && (/[\s>]/).test(strHTML.charAt(intI + 4)))
		{
			intTagEnd = strHTML.indexOf('>', intI);
			if (intDepth === 0)
			{
				intContentStart = intTagEnd + 1;
			}
			intDepth++;
			intI = intTagEnd + 1;
		}
		else if (strHTML.substr(intI, 6).toLowerCase() === '</div>')
		{
			intDepth--;
			if ((intDepth === 0) && (intContentStart >= 0))
			{
				arrResult.push(strHTML.substring(intContentStart, intI));
				intContentStart = -1;
			}
			intI = intI + 6;
		}
		else
		{
			intI++;
		}
	}

	return arrResult;
}

// ====================================================================================
// COOKIES ============================================================================

function createCookieJar(strFilename_a)
{
	var objThis = {};
	var objCookies = readJSONFile(strFilename_a, {});

	// a "name=value; expires=...; path=/" setting, as document.cookie or Set-Cookie gives it
	objThis.set = function(strCookie_a)
	{
		var arrParts = String(strCookie_a).split(';');
		var intEquals = arrParts[0].indexOf('=');
		var strName = '';
		var strValue = '';
		var blnExpired = false;
		var intI = 0;
		var arrMatch = null;

		if (intEquals > 0)
		{
			strName = arrParts[0].substring(0, intEquals).trim();
			strValue = arrParts[0].substring(intEquals + 1).trim();

			for (intI = 1; intI < arrParts.length; intI++)
			{
				arrMatch = /^\s*expires=(.*)$/i.exec(arrParts[intI]);
				if (arrMatch && (new Date(arrMatch[1]).getTime() < Date.now()))
				{
					blnExpired = true;
				}

				arrMatch = /^\s*max-age=(-?\d+)/i.exec(arrParts[intI]);
				if (arrMatch && (parseInt(arrMatch[1], 10) <= 0))
				{
					blnExpired = true;
				}
			}

			if (blnExpired)
			{
				delete objCookies[strName];
			}
			else
			{
				objCookies[strName] = strValue;
			}

			writeJSONFile(strFilename_a, objCookies);
		}
	};

	objThis.toString = function()
	{
		var arrResult = [];
		var strName = '';

		for (strName in objCookies)
		{
			if (objCookies.hasOwnProperty(strName))
			{
				arrResult.push(strName + '=' + objCookies[strName]);
			}
		}

		return arrResult.join('; ');
	};

	return objThis;
}

// ====================================================================================
// STORAGE ============================================================================

// localStorage (persisted when strFilename_a is given) or sessionStorage (memory only)
function createStorage(strFilename_a)
{
	var objItems = {};
	var objStorage = {};

	if (strFilename_a)
	{
		objItems = readJSONFile(strFilename_a, {});
	}

	function save()
	{
		if (strFilename_a)
		{
			writeJSONFile(strFilename_a, objItems);
		}
	}

	objStorage.getItem = function(strKey_a)
	{
		var varResult = null;

		if (objItems.hasOwnProperty(String(strKey_a)))
		{
			varResult = objItems[String(strKey_a)];
		}

		return varResult;
	};

	objStorage.setItem = function(strKey_a, strValue_a)
	{
		objItems[String(strKey_a)] = String(strValue_a);
		save();
	};

	objStorage.removeItem = function(strKey_a)
	{
		delete objItems[String(strKey_a)];
		save();
	};

	objStorage.clear = function()
	{
		objItems = {};
		save();
	};

	objStorage.key = function(intIndex_a)
	{
		var arrKeys = Object.keys(objItems);
		var varResult = null;

		if ((intIndex_a >= 0) && (intIndex_a < arrKeys.length))
		{
			varResult = arrKeys[intIndex_a];
		}

		return varResult;
	};

	Object.defineProperty(objStorage, 'length',
	{
		get : function()
		{
			return Object.keys(objItems).length;
		}
	});

	return objStorage;
}

// ====================================================================================
// ELEMENTS ===========================================================================

// a stand-in for a jQuery wrapped element: keeps html/val/attributes/handlers, and tells
// the terminal when the shell writes its output or asks for input
function createElement(strSelector_a, objListener_a)
{
	var objData = { html : '', text : '', val : '', attrs : {}, handlers : {}, css : {} };
	var objElement = {};
	var objProxy = null;

	function notify(strWhat_a, varValue_a)
	{
		if (objListener_a && isFunction(objListener_a[strWhat_a]))
		{
			objListener_a[strWhat_a](varValue_a);
		}
	}

	objElement.length = 1;
	objElement.selector = strSelector_a;

	objElement.html = function(str_a)
	{
		var varResult = objProxy;

		if (str_a === undefined)
		{
			varResult = objData.html;
		}
		else
		{
			objData.html = String(str_a);
			notify('html', objData.html);
		}

		return varResult;
	};

	objElement.text = function(str_a)
	{
		var varResult = objProxy;

		if (str_a === undefined)
		{
			varResult = objData.text;
		}
		else
		{
			objData.text = String(str_a);
		}

		return varResult;
	};

	objElement.val = function(str_a)
	{
		var varResult = objProxy;

		if (str_a === undefined)
		{
			varResult = objData.val;
		}
		else
		{
			objData.val = String(str_a);
		}

		return varResult;
	};

	objElement.attr = function(strName_a, strValue_a)
	{
		var varResult = objProxy;

		if (strValue_a === undefined)
		{
			varResult = objData.attrs[strName_a];
		}
		else
		{
			objData.attrs[strName_a] = String(strValue_a);
			notify('attr', { name : strName_a, value : String(strValue_a) });
		}

		return varResult;
	};

	objElement.css = function(varName_a, strValue_a)
	{
		var varResult = objProxy;

		if ((typeof varName_a === 'string') && (strValue_a === undefined))
		{
			varResult = objData.css[varName_a] || '';
		}
		else if (typeof varName_a === 'string')
		{
			objData.css[varName_a] = strValue_a;
		}

		return varResult;
	};

	objElement.on = function(strEvents_a, fnHandler_a)
	{
		var arrEvents = String(strEvents_a).split(' ');
		var intI = 0;

		if (isFunction(fnHandler_a))
		{
			for (intI = 0; intI < arrEvents.length; intI++)
			{
				if (!objData.handlers[arrEvents[intI]])
				{
					objData.handlers[arrEvents[intI]] = [];
				}
				objData.handlers[arrEvents[intI]].push(fnHandler_a);
			}
		}

		return objProxy;
	};
	objElement.bind = objElement.on;

	objElement.off = function(strEvents_a)
	{
		var arrEvents = String(strEvents_a || '').split(' ');
		var intI = 0;

		for (intI = 0; intI < arrEvents.length; intI++)
		{
			delete objData.handlers[arrEvents[intI]];
		}

		return objProxy;
	};
	objElement.unbind = objElement.off;

	// runs the handlers registered for an event (how the terminal "presses" Enter)
	objElement.trigger = function(strEvent_a, objEvent_a)
	{
		var arrHandlers = objData.handlers[strEvent_a] || [];
		var objEvent = objEvent_a || {};
		var intI = 0;

		objEvent.type = strEvent_a;
		objEvent.target = objProxy;
		objEvent.preventDefault = objEvent.preventDefault || noop;
		objEvent.stopPropagation = objEvent.stopPropagation || noop;

		for (intI = 0; intI < arrHandlers.length; intI++)
		{
			arrHandlers[intI].call(objProxy, objEvent);
		}

		return objProxy;
	};

	objElement.focus = function()
	{
		notify('focus', true);
		return objProxy;
	};

	// sizes: getCharWidth() divides the output width by a character's width, giving the columns
	objElement.width = function()
	{
		var intResult = 1;

		if (objListener_a && objListener_a.columns)
		{
			intResult = objListener_a.columns;
		}

		return intResult;
	};

	objElement.height = function()
	{
		return 25;
	};

	objElement.is = function()
	{
		return false;
	};

	objElement.hasClass = function()
	{
		return false;
	};

	objElement.find = function(strSelector_a)
	{
		return createElement(strSelector_a, null);
	};

	objElement.each = function(fnCallback_a)
	{
		if (isFunction(fnCallback_a))
		{
			fnCallback_a.call(objProxy, 0, objProxy);
		}
		return objProxy;
	};

	objElement.get = function()
	{
		return objProxy;
	};

	// everything else jQuery offers (addClass, show, append, scrollTop ...) is accepted and chains
	objProxy = new Proxy(objElement,
	{
		get : function(objTarget_a, varKey_a)
		{
			var varResult = objTarget_a[varKey_a];

			if ((varResult === undefined) && (typeof varKey_a === 'string') && (varKey_a !== 'then') && (varKey_a !== 'toJSON'))
			{
				varResult = function()
				{
					return objProxy;
				};
			}

			return varResult;
		}
	});

	return objProxy;
}

// ====================================================================================
// AJAX ===============================================================================

// a jQuery style promise: done / fail / always / then
function createPromise()
{
	var objPromise = {};
	var objState = { settled : false, ok : false, args : [], done : [], fail : [], always : [] };

	function run(arrCallbacks_a)
	{
		var intI = 0;

		for (intI = 0; intI < arrCallbacks_a.length; intI++)
		{
			arrCallbacks_a[intI].apply(null, objState.args);
		}
	}

	objPromise.done = function(fn_a)
	{
		if (isFunction(fn_a))
		{
			if (objState.settled && objState.ok)
			{
				fn_a.apply(null, objState.args);
			}
			else
			{
				objState.done.push(fn_a);
			}
		}
		return objPromise;
	};

	objPromise.fail = function(fn_a)
	{
		if (isFunction(fn_a))
		{
			if (objState.settled && !objState.ok)
			{
				fn_a.apply(null, objState.args);
			}
			else
			{
				objState.fail.push(fn_a);
			}
		}
		return objPromise;
	};

	objPromise.always = function(fn_a)
	{
		if (isFunction(fn_a))
		{
			if (objState.settled)
			{
				fn_a.apply(null, objState.args);
			}
			else
			{
				objState.always.push(fn_a);
			}
		}
		return objPromise;
	};

	objPromise.then = function(fnDone_a, fnFail_a)
	{
		objPromise.done(fnDone_a);
		objPromise.fail(fnFail_a);
		return objPromise;
	};

	objPromise.settle = function(blnOK_a, arrArgs_a)
	{
		if (!objState.settled)
		{
			objState.settled = true;
			objState.ok = blnOK_a;
			objState.args = arrArgs_a;

			if (blnOK_a)
			{
				run(objState.done);
			}
			else
			{
				run(objState.fail);
			}
			run(objState.always);
		}
	};

	return objPromise;
}

// $.ajax over Node's http/https; the CyborgShell server gets the cookie jar, other hosts
// (AI providers called by transformers) never see it
function createAjax(objEnvironment_a)
{
	return function(objOptions_a)
	{
		var objPromise = createPromise();
		var objBase = g_url.parse(objEnvironment_a.baseURL);
		var strURL = g_url.resolve(objEnvironment_a.baseURL, String(objOptions_a.url || ''));
		var objURL = g_url.parse(strURL);
		var blnOwnServer = ((objURL.protocol === objBase.protocol) && (objURL.host === objBase.host));
		var objTransport = g_http;
		var objHeaders = {};
		var strName = '';
		var strBody = '';
		var objRequest = null;
		var blnFinished = false;

		if (objURL.protocol === 'https:')
		{
			objTransport = g_https;
		}

		if (objOptions_a.data !== undefined)
		{
			if (typeof objOptions_a.data === 'string')
			{
				strBody = objOptions_a.data;
			}
			else
			{
				strBody = g_querystring.stringify(objOptions_a.data);
				objHeaders['Content-Type'] = 'application/x-www-form-urlencoded; charset=UTF-8';
			}
		}

		if (objOptions_a.contentType)
		{
			objHeaders['Content-Type'] = objOptions_a.contentType;
		}

		for (strName in (objOptions_a.headers || {}))
		{
			if (objOptions_a.headers.hasOwnProperty(strName))
			{
				objHeaders[strName] = objOptions_a.headers[strName];
			}
		}

		objHeaders['Content-Length'] = Buffer.byteLength(strBody);
		objEnvironment_a.inflight++;

		if (blnOwnServer && (objEnvironment_a.cookies.toString().length > 0))
		{
			objHeaders.Cookie = objEnvironment_a.cookies.toString();
		}

		function finish(blnOK_a, arrArgs_a)
		{
			if (!blnFinished)
			{
				blnFinished = true;
				objEnvironment_a.inflight--;

				if (blnOK_a && isFunction(objOptions_a.success))
				{
					objOptions_a.success.apply(null, arrArgs_a);
				}
				else if (!blnOK_a && isFunction(objOptions_a.error))
				{
					objOptions_a.error.apply(null, arrArgs_a);
				}

				if (isFunction(objOptions_a.complete))
				{
					objOptions_a.complete(arrArgs_a[0], arrArgs_a[1]);
				}

				objPromise.settle(blnOK_a, arrArgs_a);
			}
		}

		objRequest = objTransport.request(
		{
			protocol : objURL.protocol,
			hostname : objURL.hostname,
			port : objURL.port,
			path : objURL.path,
			method : String(objOptions_a.type || objOptions_a.method || 'GET').toUpperCase(),
			headers : objHeaders
		}, function(objResponse_a)
		{
			var arrChunks = [];

			if (blnOwnServer)
			{
				(objResponse_a.headers['set-cookie'] || []).forEach(function(strCookie_a)
				{
					objEnvironment_a.cookies.set(strCookie_a);
				});
			}

			objResponse_a.on('data', function(byChunk_a)
			{
				arrChunks.push(byChunk_a);
			});

			objResponse_a.on('end', function()
			{
				var strText = Buffer.concat(arrChunks).toString('utf8');
				var strType = String(objResponse_a.headers['content-type'] || '');
				var varData = strText;
				var varJSON;
				var blnJSON = false;
				// as jQuery: the dataType asked for decides, otherwise the response's content type
				var blnWantJSON = ((objOptions_a.dataType === 'json') || (!objOptions_a.dataType && (strType.indexOf('json') !== -1)));
				var objXHR = { status : objResponse_a.statusCode, statusText : objResponse_a.statusMessage, responseText : strText };

				try
				{
					varJSON = JSON.parse(strText);
					blnJSON = true;
				}
				catch (objException_a)
				{
					blnJSON = false;
				}

				if (blnJSON)
				{
					objXHR.responseJSON = varJSON;
				}

				if ((objResponse_a.statusCode >= 200) && (objResponse_a.statusCode < 300))
				{
					if (blnWantJSON && !blnJSON)
					{
						finish(false, [objXHR, 'parsererror', 'Invalid JSON']);
					}
					else
					{
						if (blnWantJSON)
						{
							varData = varJSON;
						}
						finish(true, [varData, 'success', objXHR]);
					}
				}
				else
				{
					finish(false, [objXHR, 'error', objResponse_a.statusMessage]);
				}
			});
		});

		objRequest.on('error', function(objError_a)
		{
			finish(false, [{ status : 0, statusText : objError_a.message, responseText : '' }, 'error', objError_a.message]);
		});

		if (objOptions_a.timeout)
		{
			objRequest.setTimeout(objOptions_a.timeout, function()
			{
				finish(false, [{ status : 0, statusText : 'timeout', responseText : '' }, 'timeout', 'timeout']);
				objRequest.abort();
			});
		}

		objRequest.write(strBody);
		objRequest.end();

		return objPromise;
	};
}

// ====================================================================================
// ENVIRONMENT ========================================================================

function getDefaultStateDir(strURL_a)
{
	var objURL = g_url.parse(strURL_a);
	var strHost = String(objURL.host || 'local').replace(/[^a-zA-Z0-9.\-]/g, '_');

	return g_path.join(g_os.homedir(), '.cyborgshell-node', strHost);
}

function setGlobal(strName_a, varValue_a)
{
	Object.defineProperty(global, strName_a, { value : varValue_a, writable : true, configurable : true });
}

// sets up the browser stand-in once per process, then includes CyborgShell's JS
function installEnvironment(strURL_a, strStateDir_a)
{
	var objEnvironment = {};
	var objElements = {};
	var objWindow = {};
	var objDocument = {};
	var fnJQuery = null;

	makeDirectory(strStateDir_a);

	objEnvironment.baseURL = strURL_a;
	objEnvironment.stateDir = strStateDir_a;
	objEnvironment.cookies = createCookieJar(g_path.join(strStateDir_a, 'cookies.json'));
	objEnvironment.localStorage = createStorage(g_path.join(strStateDir_a, 'localstorage.json'));
	objEnvironment.sessionStorage = createStorage(null);
	objEnvironment.listeners = {};		// selector -> terminal listener for that element
	objEnvironment.inflight = 0;		// requests not yet answered

	fnJQuery = function(varSelector_a)
	{
		var varResult = null;
		var strKey = '';

		if ((typeof varSelector_a === 'string') && (varSelector_a.charAt(0) === '<'))
		{
			varResult = createElement(varSelector_a, null);
		}
		else
		{
			if (typeof varSelector_a === 'string')
			{
				strKey = varSelector_a;
			}
			else if (varSelector_a === objWindow)
			{
				strKey = '[window]';
			}
			else
			{
				strKey = '[object]';
			}

			if (!objElements[strKey])
			{
				objElements[strKey] = createElement(strKey, objEnvironment.listeners[strKey] || null);
			}
			varResult = objElements[strKey];
		}

		return varResult;
	};

	fnJQuery.ajax = createAjax(objEnvironment);
	fnJQuery.post = function(strURL_a, varData_a, fnSuccess_a, strDataType_a)
	{
		return fnJQuery.ajax({ url : strURL_a, type : 'POST', data : varData_a, success : fnSuccess_a, dataType : strDataType_a });
	};
	fnJQuery.get = function(strURL_a, fnSuccess_a, strDataType_a)
	{
		return fnJQuery.ajax({ url : strURL_a, type : 'GET', success : fnSuccess_a, dataType : strDataType_a });
	};
	// $.Deferred: resolve / reject (With), promise() with done / fail / always / then, as jQuery's
	fnJQuery.Deferred = function()
	{
		var objPromise = createPromise();
		var objDeferred = {};

		objDeferred.resolve = function()
		{
			objPromise.settle(true, Array.prototype.slice.call(arguments));
			return objDeferred;
		};
		objDeferred.reject = function()
		{
			objPromise.settle(false, Array.prototype.slice.call(arguments));
			return objDeferred;
		};
		objDeferred.resolveWith = function(objContext_a, arrArgs_a)
		{
			objPromise.settle(true, Array.prototype.slice.call(arrArgs_a || []));
			return objDeferred;
		};
		objDeferred.rejectWith = function(objContext_a, arrArgs_a)
		{
			objPromise.settle(false, Array.prototype.slice.call(arrArgs_a || []));
			return objDeferred;
		};
		objDeferred.promise = function()
		{
			return objPromise;
		};
		objDeferred.done = objPromise.done;
		objDeferred.fail = objPromise.fail;
		objDeferred.always = objPromise.always;
		objDeferred.then = objPromise.then;

		return objDeferred;
	};
	fnJQuery.isFunction = isFunction;
	fnJQuery.isArray = Array.isArray;
	fnJQuery.trim = function(str_a)
	{
		return String(str_a).trim();
	};
	fnJQuery.parseJSON = JSON.parse;
	fnJQuery.each = function(varItems_a, fnCallback_a)
	{
		var strKey = '';

		for (strKey in varItems_a)
		{
			if (varItems_a.hasOwnProperty(strKey))
			{
				fnCallback_a.call(varItems_a[strKey], strKey, varItems_a[strKey]);
			}
		}
		return varItems_a;
	};
	fnJQuery.extend = function()
	{
		var objResult = arguments[0] || {};
		var intI = 0;
		var strKey = '';

		for (intI = 1; intI < arguments.length; intI++)
		{
			for (strKey in arguments[intI])
			{
				if (arguments[intI].hasOwnProperty(strKey))
				{
					objResult[strKey] = arguments[intI][strKey];
				}
			}
		}
		return objResult;
	};

	objDocument.body = createElement('[body]', null);
	objDocument.createElement = function(strTag_a)
	{
		return createElement('<' + strTag_a + '>', null);
	};
	objDocument.querySelector = function(strSelector_a)
	{
		return createElement(strSelector_a, null);
	};
	objDocument.getElementById = function(strID_a)
	{
		return createElement('#' + strID_a, null);
	};
	objDocument.addEventListener = noop;
	objDocument.removeEventListener = noop;
	Object.defineProperty(objDocument, 'cookie',
	{
		get : function()
		{
			return objEnvironment.cookies.toString();
		},
		set : function(strCookie_a)
		{
			objEnvironment.cookies.set(strCookie_a);
		}
	});

	objWindow.document = objDocument;
	objWindow.localStorage = objEnvironment.localStorage;
	objWindow.sessionStorage = objEnvironment.sessionStorage;
	objWindow.opener = null;
	objWindow.addEventListener = noop;
	objWindow.removeEventListener = noop;
	objWindow.open = noop;
	objWindow.URL =
	{
		createObjectURL : function()
		{
			return 'blob:cyborgshell-node';
		},
		revokeObjectURL : noop
	};
	objWindow.location = {};
	Object.defineProperty(objWindow.location, 'href',
	{
		get : function()
		{
			return objEnvironment.baseURL;
		},
		set : function(strURL_a)
		{
			// a redirect result from the server: tell every terminal, the process stays put
			var strKey = '';

			for (strKey in objEnvironment.listeners)
			{
				if (objEnvironment.listeners.hasOwnProperty(strKey) && isFunction(objEnvironment.listeners[strKey].redirect))
				{
					objEnvironment.listeners[strKey].redirect(String(strURL_a));
				}
			}
		}
	});

	setGlobal('window', objWindow);
	setGlobal('document', objDocument);
	setGlobal('localStorage', objEnvironment.localStorage);
	setGlobal('sessionStorage', objEnvironment.sessionStorage);
	setGlobal('navigator', { userAgent : 'CyborgShell-Node ' + process.version, language : 'en', languages : ['en'], clipboard : null });
	setGlobal('$', fnJQuery);
	setGlobal('jQuery', fnJQuery);
	setGlobal('alert', function(str_a)
	{
		console.log(str_a);
	});
	if (typeof global.FileReader === 'undefined')
	{
		setGlobal('FileReader', function()
		{
			this.readAsText = noop;
			this.readAsDataURL = noop;
		});
	}

	// CyborgShell's own JS, included as is
	setGlobal('cyborgShell_API', require('../js/cyborgShell_API.js').cyborgShell_API);
	// the application registry's entry points are globals in a page; here they are made so, from the same file (the
	// shell builds the registry and registers its own api as it starts)
	setGlobal('getApplicationByCode', require('../js/cyborgShell_API.js').getApplicationByCode);
	setGlobal('getApplicationByName', require('../js/cyborgShell_API.js').getApplicationByName);
	setGlobal('loadApplication', require('../js/cyborgShell_API.js').loadApplication);
	setGlobal('loadApplicationsByJSON', require('../js/cyborgShell_API.js').loadApplicationsByJSON);
	setGlobal('registerAPI', require('../js/cyborgShell_API.js').registerAPI);
	setGlobal('registerApplications', require('../js/cyborgShell_API.js').registerApplications);
	objEnvironment.cyborgShell = require('../js/cyborgShell.js');

	return objEnvironment;
}

// ====================================================================================
// TERMINAL ===========================================================================

// objOptions_a:
//	url		the CyborgShell server, e.g. https://cyborgshell.com/ (required)
//	statedir	where cookies.json and localstorage.json are kept (default ~/.cyborgshell-node/<host>)
//	startup		show the startup text, as the page does (default true)
//	echo		pass the typed line back as output, as the page shows it (default false)
//	columns		terminal width for commands that format to the width (default 80)
function createTerminal(objOptions_a)
{
	var objOptions = objOptions_a || {};
	var objTerminal = {};
	var objHandlers = { output : [], clear : [], ready : [], input : [], password : [], redirect : [] };
	var arrRendered = [];
	var strPendingEcho = null;
	var arrEarlyLines = [];		// lines sent before the shell has been created
	var blnPassword = false;
	var intTerminal = m_intNextTerminal;
	var strContainer = '#ge-clicontainer-node' + intTerminal;
	var strInput = '#ge-clicommand-node' + intTerminal;
	var strOutput = '#ge-clioutput-node' + intTerminal;
	var strStateDir = objOptions.statedir || getDefaultStateDir(String(objOptions.url || ''));
	var blnStartup = (objOptions.startup !== false);
	var blnEcho = (objOptions.echo === true);
	var objShell = null;

	if (!objOptions.url)
	{
		throw new Error('cyborgshell-node: createTerminal needs { url : "https://your-cyborgshell-server/" }');
	}

	if (m_objEnvironment === null)
	{
		m_objEnvironment = installEnvironment(String(objOptions.url), strStateDir);
	}
	else if (m_objEnvironment.baseURL !== String(objOptions.url))
	{
		throw new Error('cyborgshell-node: one server per process (already using ' + m_objEnvironment.baseURL + ')');
	}

	m_intNextTerminal++;

	function emit(strEvent_a, varValue_a)
	{
		var arrHandlers = objHandlers[strEvent_a] || [];
		var intI = 0;

		for (intI = 0; intI < arrHandlers.length; intI++)
		{
			arrHandlers[intI](varValue_a);
		}
	}

	function emitLine(strHTML_a)
	{
		var strText = htmlToText(strHTML_a);

		if ((strPendingEcho !== null) && (strText === strPendingEcho))
		{
			strPendingEcho = null;
		}
		else
		{
			strPendingEcho = null;
			emit('output', strText);

			if ((strText === 'Ready') || (strText.indexOf('Ready:') === 0))
			{
				emit('ready', true);
			}
		}
	}

	// the shell re-renders its whole output on every line: a render one line longer than the last,
	// starting the same, is a new line; anything else means the output was cleared
	function onOutputHTML(strHTML_a)
	{
		var arrLines = [];
		var blnAppended = false;
		var intI = 0;

		if (strHTML_a.length > 0)
		{
			arrLines = splitOutputLines(strHTML_a);
			blnAppended = (arrLines.length === arrRendered.length + 1);

			for (intI = 0; blnAppended && (intI < arrRendered.length); intI++)
			{
				blnAppended = (arrLines[intI] === arrRendered[intI]);
			}

			if (blnAppended)
			{
				arrRendered = arrLines;
				emitLine(arrLines[arrLines.length - 1]);
			}
			else
			{
				arrRendered = arrLines;
				emit('clear', true);
				for (intI = 0; intI < arrLines.length; intI++)
				{
					emitLine(arrLines[intI]);
				}
			}
		}
	}

	m_objEnvironment.listeners[strOutput] =
	{
		columns : objOptions.columns || m_DEFAULTCOLUMNS,
		html : onOutputHTML,
		redirect : function(strURL_a)
		{
			emit('redirect', strURL_a);
		}
	};

	m_objEnvironment.listeners[strInput] =
	{
		attr : function(objAttr_a)
		{
			if (objAttr_a.name === 'type')
			{
				blnPassword = (objAttr_a.value === 'password');
				emit('password', blnPassword);
			}
		},
		// the shell focuses its input box when a program asks for input (api.input)
		focus : function()
		{
			emit('input', true);
		}
	};

	// on(strEvent_a, fn): output (text), clear, ready, input (a program asks for input),
	// password (true while a password is being asked for), redirect (url)
	objTerminal.on = function(strEvent_a, fnHandler_a)
	{
		if (objHandlers[strEvent_a] && isFunction(fnHandler_a))
		{
			objHandlers[strEvent_a].push(fnHandler_a);
		}
		return objTerminal;
	};

	// a line as typed at the prompt and Enter pressed: a command, an answer to a program, a password.
	// The shell is re-entrant, like typing in the page: a line can be sent at any time, even while
	// other commands are still running; the shell itself sends it to a program that is waiting for
	// input (including nested inputs inside a program's callbacks), otherwise runs it as a command
	function typeLine(strLine_a)
	{
		var objInput = global.$(strInput);

		if (!blnEcho && !blnPassword)
		{
			strPendingEcho = strLine_a;
		}

		objInput.val(strLine_a);
		objInput.trigger('keydown', { which : m_ENTERKEY, keyCode : m_ENTERKEY, key : 'Enter' });
	}

	objTerminal.input = function(strLine_a)
	{
		var strLine = String(strLine_a).replace(/[\r\n]+$/, '');

		if (objShell === null)
		{
			arrEarlyLines.push(strLine);
		}
		else
		{
			typeLine(strLine);
		}

		return objTerminal;
	};

	// requests to the server (or anywhere) not yet answered
	objTerminal.isBusy = function()
	{
		return (m_objEnvironment.inflight > 0);
	};

	objTerminal.isPasswordMode = function()
	{
		return blnPassword;
	};

	objTerminal.getStateDir = function()
	{
		return m_objEnvironment.stateDir;
	};

	// the cyborgShell instance itself, for anything beyond a terminal
	objTerminal.getShell = function()
	{
		return objShell;
	};

	// without the startup text the page shows no Ready after starting, so once the start-up
	// request is answered the terminal says it is ready (without printing anything)
	function waitForStartup()
	{
		if (m_objEnvironment.inflight > 0)
		{
			setTimeout(waitForStartup, 10);
		}
		else
		{
			setTimeout(function()
			{
				emit('ready', true);
			}, 0);
		}
	}

	// started the way js/startup.js starts it in the page, on the next tick so handlers can be attached first
	setTimeout(function()
	{
		objShell = new m_objEnvironment.cyborgShell(strContainer, strInput, strOutput, blnStartup);
		objShell.reset();
		if (!blnStartup)
		{
			setTimeout(waitForStartup, 10);
		}

		while (arrEarlyLines.length > 0)
		{
			typeLine(arrEarlyLines.shift());
		}
	}, 0);

	return objTerminal;
}

module.exports =
{
	"createTerminal" : createTerminal,
	"htmlToText" : htmlToText,
	"splitOutputLines" : splitOutputLines
};
