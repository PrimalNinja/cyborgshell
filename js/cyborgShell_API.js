// ---- the application registry: every exposed surface - the shell (SHELL), the desktop (DESKTOP) and each installed
// application - reached one way. g_objApplications is the one registry, null until registerApplications has run:
//   entries      [{ name, code, version, api }] - api is null until the surface registers its own with registerAPI;
//                what a surface does not put on its api is private by omission
//   spaces       by code, the application's space (core surfaces have none)
//   scripts      by code, the application's declared script files (app.json "scripts"), in the existing loader's own
//                shape: [{ name: a global the file defines, url: 'space:x.js' }] - what loadApplication loads
//   problems     what the last registerApplications refused or could not compare, as text
//   lastProblem  why the last getApplicationByCode / getApplicationByName refused on version ('' when it did not)
var g_objApplications = null;

// the core surfaces, registered first; their codes are reserved
var g_arrApplicationsCore = [{ name: 'Shell', code: 'SHELL', version: 'v20261211' }, { name: 'Desktop', code: 'DESKTOP', version: 'v20261211' }];

// a registry entry by code (or by name): the entry, or null when there is none or no registry yet
function applicationEntry(strKey_a, blnByName_a)
{
	var objResult = null;
	var arrEntries = (g_objApplications !== null) ? g_objApplications.entries : [];
	var intI = 0;

	for (intI = 0; intI < arrEntries.length; intI++)
	{
		if ((objResult === null) && ((blnByName_a ? arrEntries[intI].name : arrEntries[intI].code) === strKey_a))
		{
			objResult = arrEntries[intI];
		}
	}

	return objResult;
}

// what a loader says of one application: { code, name, loaded, api, reason, message } - reason is '' (loaded, with
// its api), 'no api' (loaded, it registered none), 'not registered', 'version outside range', 'version not comparable'
// or 'not loaded'; message says it in words
function applicationResult(strCode_a, strName_a, objEntry_a, blnLoaded_a, strReason_a, strMessage_a)
{
	return {
		code: (objEntry_a !== null) ? objEntry_a.code : strCode_a,
		name: (objEntry_a !== null) ? objEntry_a.name : strName_a,
		loaded: blnLoaded_a,
		api: ((objEntry_a !== null) && blnLoaded_a) ? objEntry_a.api : null,
		reason: strReason_a,
		message: strMessage_a
	};
}

// a version bound that means "no bound": not given, null, '' or 0
function applicationUnbounded(varVersion_a)
{
	return (varVersion_a === undefined) || (varVersion_a === null) || (varVersion_a === '') || (varVersion_a === 0);
}

// an entry's installed version against an optional range: { reason, message } - reason '' when it may be used (no
// range is no gate), else 'version not comparable' or 'version outside range', the message naming the installed
// version and the range asked for. Versions compare as plain strings in the vYYYYMMDD form.
function applicationVersionCheck(objEntry_a, varMinVersion_a, varMaxVersion_a)
{
	var objResult = { reason: '', message: '' };
	var blnMin = !applicationUnbounded(varMinVersion_a);
	var blnMax = !applicationUnbounded(varMaxVersion_a);
	var strRange = '[' + (blnMin ? String(varMinVersion_a) : '') + ',' + (blnMax ? String(varMaxVersion_a) : '') + ']';
	var objComparable = /^v[0-9]{8}$/;

	if (blnMin || blnMax)
	{
		if (!objComparable.test(objEntry_a.version))
		{
			objResult.reason = 'version not comparable';
			objResult.message = 'installed ' + objEntry_a.version + ' is not in the comparable vYYYYMMDD form, so it cannot be checked against ' + strRange;
		}
		else if ((blnMin && !objComparable.test(String(varMinVersion_a))) || (blnMax && !objComparable.test(String(varMaxVersion_a))))
		{
			objResult.reason = 'version not comparable';
			objResult.message = 'the range asked for ' + strRange + ' is not in the comparable vYYYYMMDD form';
		}
		else if ((blnMin && (objEntry_a.version < String(varMinVersion_a))) || (blnMax && (objEntry_a.version > String(varMaxVersion_a))))
		{
			objResult.reason = 'version outside range';
			objResult.message = 'installed ' + objEntry_a.version + ' is outside ' + strRange;
		}
	}

	return objResult;
}

// the branch that is meant to be empty says so (JavaScript Lint: no empty statements)
function doNothing()
{
}

// a surface's public api by its code: null when there is no such surface, when its installed version is outside the
// range asked for (min and max are optional; null, '' or 0 is no bound - why is left in g_objApplications.lastProblem),
// or when the surface has not registered an api
function getApplicationByCode(strCode_a, strMinVersion_a, strMaxVersion_a)
{
	var objResult = null;
	var objEntry = applicationEntry(strCode_a, false);
	var objCheck = null;

	if (objEntry !== null)
	{
		objCheck = applicationVersionCheck(objEntry, strMinVersion_a, strMaxVersion_a);
		g_objApplications.lastProblem = (objCheck.reason.length > 0) ? (objEntry.code + ': ' + objCheck.message) : '';
		if (objCheck.reason.length === 0)
		{
			objResult = objEntry.api;
		}
	}

	return objResult;
}

// a surface's public api by its name: as getApplicationByCode
function getApplicationByName(strName_a, strMinVersion_a, strMaxVersion_a)
{
	var objResult = null;
	var objEntry = applicationEntry(strName_a, true);
	var objCheck = null;

	if (objEntry !== null)
	{
		objCheck = applicationVersionCheck(objEntry, strMinVersion_a, strMaxVersion_a);
		g_objApplications.lastProblem = (objCheck.reason.length > 0) ? (objEntry.code + ': ' + objCheck.message) : '';
		if (objCheck.reason.length === 0)
		{
			objResult = objEntry.api;
		}
	}

	return objResult;
}

function getGUID()
{
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c)
	{
		var r = Math.random() * 16 | 0,
		v = c == 'x' ? r : (r & 0x3 | 0x8);
		return v.toString(16);
	});
}

// an application loaded by its code, then cb_a(its api, the result): loadApplication(strCode_a [, strMinVersion_a
// [, strMaxVersion_a ]], cb_a). The callback is whichever argument after the code is a function; the others are min
// then max in order (max only: loadApplication(code, '', max, cb)). The api is null, and the result
// ({ code, name, loaded, api, reason, message }) says why, when the code is not registered, when the installed
// version is outside the range (nothing is loaded), or when the application registered no api. An application that
// has already registered its api is not loaded again. Otherwise its declared script files are loaded with the
// desktop's loader (the one windows use, which does not run a file twice); as they run they call registerAPI themselves.
function loadApplication(strCode_a, varSecond_a, varThird_a, varFourth_a)
{
	var arrGiven = [varSecond_a, varThird_a, varFourth_a];
	var arrVersions = [];
	var cb = null;
	var objEntry = applicationEntry(strCode_a, false);
	var objCheck = null;
	var objDesktop = null;
	var arrScripts = [];
	var intI = 0;

	for (intI = 0; intI < arrGiven.length; intI++)
	{
		if (typeof arrGiven[intI] === 'function')
		{
			if (cb === null)
			{
				cb = arrGiven[intI];
			}
		}
		else
		{
			arrVersions.push(arrGiven[intI]);
		}
	}

	if (cb === null)
	{
		throw new Error('loadApplication: no callback given');
	}

	if (objEntry === null)
	{
		cb(null, applicationResult(strCode_a, '', null, false, 'not registered', 'no application is registered with the code ' + strCode_a));
	}
	else
	{
		objCheck = applicationVersionCheck(objEntry, arrVersions[0], arrVersions[1]);
		if (objCheck.reason.length > 0)
		{
			cb(null, applicationResult(strCode_a, '', objEntry, false, objCheck.reason, objEntry.code + ': ' + objCheck.message));
		}
		else if (objEntry.api !== null)
		{
			cb(objEntry.api, applicationResult(strCode_a, '', objEntry, true, '', ''));
		}
		else
		{
			arrScripts = g_objApplications.scripts.hasOwnProperty(objEntry.code) ? g_objApplications.scripts[objEntry.code] : [];
			objDesktop = getApplicationByCode('DESKTOP');
			if (arrScripts.length === 0)
			{
				cb(null, applicationResult(strCode_a, '', objEntry, true, 'no api', objEntry.code + ' declares no script files and has registered no api'));
			}
			else if ((objDesktop === null) || (typeof objDesktop.forApplication !== 'function'))
			{
				cb(null, applicationResult(strCode_a, '', objEntry, false, 'not loaded', objEntry.code + ': the desktop\'s loader is not there (the desktop has not registered its api, or has not finished loading it)'));
			}
			else
			{
				objDesktop.forApplication(g_objApplications.spaces[objEntry.code]).loadScripts('', arrScripts, function()
				{
					cb(objEntry.api, applicationResult(strCode_a, '', objEntry, true, (objEntry.api !== null) ? '' : 'no api', (objEntry.api !== null) ? '' : (objEntry.code + ' registered no api')));
				});
			}
		}
	}
}

// several applications loaded one after another, then cb_a(results) once: arrRequests_a is
// [{ code (or name), minversion, maxversion }] (min and max optional, as loadApplication), and the results are one
// { code, name, loaded, api, reason, message } per request, in the same order - a request that could not be met
// (not registered, version outside range, no api) is there with its reason, never left out
function loadApplicationsByJSON(arrRequests_a, cb_a)
{
	var arrResults = [];
	var intI = 0;

	function loaded(objAPI_a, objResult_a)
	{
		arrResults.push(objResult_a);
		next();
	}

	function next()
	{
		var objRequest = null;
		var objEntry = null;

		if (intI < arrRequests_a.length)
		{
			objRequest = arrRequests_a[intI];
			intI += 1;
			if (!objRequest || (typeof objRequest !== 'object') || ((objRequest.code === undefined) && (objRequest.name === undefined)))
			{
				loaded(null, applicationResult('', '', null, false, 'not registered', 'request ' + (intI - 1) + ' gives no code and no name'));
			}
			else if (objRequest.code !== undefined)
			{
				loadApplication(objRequest.code, objRequest.minversion, objRequest.maxversion, loaded);
			}
			else
			{
				objEntry = applicationEntry(objRequest.name, true);
				if (objEntry === null)
				{
					loaded(null, applicationResult('', objRequest.name, null, false, 'not registered', 'no application is registered with the name ' + objRequest.name));
				}
				else
				{
					loadApplication(objEntry.code, objRequest.minversion, objRequest.maxversion, loaded);
				}
			}
		}
		else
		{
			cb_a(arrResults);
		}
	}

	if (!Array.isArray(arrRequests_a))
	{
		throw new Error('loadApplicationsByJSON: the requests are not an array');
	}
	if (typeof cb_a !== 'function')
	{
		throw new Error('loadApplicationsByJSON: no callback given');
	}

	next();
}

// shared by the tab handlers below and cyborgShell_API: each element of an array to a callback, stopping when it says so
function processArray(arr_a, cb_a)
{
	if (arr_a !== null)
	{
		var intRowNum = 1;
		var intI = 0;
		var blnAbort = false;
		while ((!blnAbort) && (intI < arr_a.length))
		{
			if (arr_a[intI] !== undefined)
			{
				if (typeof cb_a === 'function')
				{
					blnAbort = cb_a(arr_a[intI], intRowNum, intI);
				}
			}
			intRowNum++;
			intI++;
		}
	}
}

// a surface's own public api attached to its registry entry: one { code (or name), api } or an array of them. Each
// surface calls this from its own code as it loads - the registry does not assemble anyone's api. A surface that is
// not registered, or that has already registered an api, is a bug: it throws and nothing is attached.
function registerAPI(varApplications_a)
{
	var arrApplications = Array.isArray(varApplications_a) ? varApplications_a : [varApplications_a];
	var arrEntries = [];
	var objEntry = null;
	var strWho = '';
	var intI = 0;

	for (intI = 0; intI < arrApplications.length; intI++)
	{
		if (!arrApplications[intI] || (typeof arrApplications[intI] !== 'object') || ((arrApplications[intI].code === undefined) && (arrApplications[intI].name === undefined)))
		{
			throw new Error('registerAPI: item ' + intI + ' is not { code (or name), api }');
		}
		strWho = (arrApplications[intI].code !== undefined) ? ('the code ' + arrApplications[intI].code) : ('the name ' + arrApplications[intI].name);
		objEntry = (arrApplications[intI].code !== undefined) ? applicationEntry(arrApplications[intI].code, false) : applicationEntry(arrApplications[intI].name, true);
		if (objEntry === null)
		{
			throw new Error('registerAPI: no application is registered with ' + strWho);
		}
		if (!arrApplications[intI].api || (typeof arrApplications[intI].api !== 'object'))
		{
			throw new Error('registerAPI: ' + objEntry.code + ' gave no api object');
		}
		if ((objEntry.api !== null) || (arrEntries.indexOf(objEntry) >= 0))
		{
			throw new Error('registerAPI: ' + objEntry.code + ' has already registered an api');
		}
		arrEntries.push(objEntry);
	}

	for (intI = 0; intI < arrEntries.length; intI++)
	{
		arrEntries[intI].api = arrApplications[intI].api;
	}
}

// the registry built: the core surfaces first (SHELL and DESKTOP - their codes are reserved), then every installed
// application of arrGroups_a, the shell's installed-application list ([{ key, manifest }], the manifest being the
// application's own app.json: title, code, version, scripts). Returns what it refused or could not compare, as text
// (also kept as g_objApplications.problems): an application with no code, a code that is not uppercase letters and
// digits of up to 10, a reserved or duplicate code, a duplicate name or a bad script list is said and not registered;
// a version that is not in the comparable vYYYYMMDD form is said and the surface is registered. Run again with a new
// list, a surface that is still there (same code and name) keeps the api it registered.
function registerApplications(arrGroups_a)
{
	var objNew = { entries: [], spaces: {}, scripts: {}, problems: [], lastProblem: '' };
	var objComparable = /^v[0-9]{8}$/;
	var objCodeForm = /^[A-Z0-9]{1,10}$/;
	var objManifest = null;
	var objOld = null;
	var arrScripts = [];
	var strWhere = '';
	var strName = '';
	var strCode = '';
	var strProblem = '';
	var intI = 0;
	var intJ = 0;

	function add(strName_a, strCode_a, strVersion_a, strWhere_a)
	{
		objOld = applicationEntry(strCode_a, false);
		objNew.entries.push({ name: strName_a, code: strCode_a, version: strVersion_a, api: ((objOld !== null) && (objOld.name === strName_a)) ? objOld.api : null });
		if (!objComparable.test(strVersion_a))
		{
			objNew.problems.push(strWhere_a + ': version ' + strVersion_a + ' is not in the comparable vYYYYMMDD form (it cannot be checked against a version range)');
		}
	}

	function taken(strName_a, strCode_a)
	{
		var strResult = '';
		var intE = 0;

		for (intE = 0; intE < objNew.entries.length; intE++)
		{
			if ((strResult.length === 0) && (objNew.entries[intE].code === strCode_a))
			{
				strResult = 'the code ' + strCode_a + ' is ' + ((intE < g_arrApplicationsCore.length) ? 'reserved' : ('already taken by ' + objNew.entries[intE].name));
			}
			if ((strResult.length === 0) && (objNew.entries[intE].name === strName_a))
			{
				strResult = 'the name ' + strName_a + ' is already taken by ' + objNew.entries[intE].code;
			}
		}

		return strResult;
	}

	if (!Array.isArray(arrGroups_a))
	{
		throw new Error('registerApplications: the installed application list is not an array');
	}

	for (intI = 0; intI < g_arrApplicationsCore.length; intI++)
	{
		add(g_arrApplicationsCore[intI].name, g_arrApplicationsCore[intI].code, g_arrApplicationsCore[intI].version, g_arrApplicationsCore[intI].code);
	}

	for (intI = 0; intI < arrGroups_a.length; intI++)
	{
		objManifest = (arrGroups_a[intI] && arrGroups_a[intI].manifest && (typeof arrGroups_a[intI].manifest === 'object')) ? arrGroups_a[intI].manifest : null;
		strWhere = ((arrGroups_a[intI] && arrGroups_a[intI].key) ? String(arrGroups_a[intI].key) : ('application ' + intI)) + '/app.json';
		strProblem = '';
		arrScripts = [];

		if (!arrGroups_a[intI] || !arrGroups_a[intI].key || (objManifest === null))
		{
			strProblem = 'no space key or no manifest';
		}
		else if ((typeof objManifest.title !== 'string') || (objManifest.title.length === 0))
		{
			strProblem = 'no title';
		}
		else if (typeof objManifest.code !== 'string')
		{
			strProblem = 'no code declared (an uppercase code of up to 10 letters and digits)';
		}
		else if (!objCodeForm.test(objManifest.code))
		{
			strProblem = 'the code ' + objManifest.code + ' is not uppercase letters and digits of up to 10';
		}
		else if (typeof objManifest.version !== 'string')
		{
			strProblem = 'no version';
		}
		else if ((objManifest.scripts !== undefined) && !Array.isArray(objManifest.scripts))
		{
			strProblem = 'scripts is not a list';
		}
		else
		{
			strName = objManifest.title;
			strCode = objManifest.code;
			strProblem = taken(strName, strCode);
			if (objManifest.scripts !== undefined)
			{
				for (intJ = 0; intJ < objManifest.scripts.length; intJ++)
				{
					if (!objManifest.scripts[intJ] || (typeof objManifest.scripts[intJ].name !== 'string') || (typeof objManifest.scripts[intJ].url !== 'string'))
					{
						if (strProblem.length === 0)
						{
							strProblem = 'script ' + intJ + ' is not { name, url }';
						}
					}
					else
					{
						arrScripts.push({ name: objManifest.scripts[intJ].name, url: objManifest.scripts[intJ].url });
					}
				}
			}
		}

		if (strProblem.length > 0)
		{
			objNew.problems.push(strWhere + ': ' + strProblem + ' - not registered');
		}
		else
		{
			add(strName, strCode, objManifest.version, strWhere);
			objNew.spaces[strCode] = String(arrGroups_a[intI].key);
			objNew.scripts[strCode] = arrScripts;
		}
	}

	g_objApplications = objNew;

	return objNew.problems;
}

function childTabHandler(objOptions_a)
{
	var m_objThis = this;
	var m_objOptions = objOptions_a;
	var m_strHandlerID = getGUID();

	var m_objTab =
	{
		"id" : m_objOptions.id,
		"caption" : 'Child (' + m_objOptions.id + ')',
		"window" : m_objOptions.window,
		"opener" : m_objOptions.window.opener
	};

	$(m_objOptions.window).bind('message', function (objEvent_a)
	{
		if ($.isFunction(m_objOptions.cbOnBroadcast))
		{
			var objJSON = null;
			
	//console.log('before:childTabHandler');
			try
			{
				objJSON = JSON.parse(objEvent_a.originalEvent.data);
			}
			catch (err)
			{
				// do nothing
			}
	//console.log('after1:childTabHandler');

			if (objJSON !== null)
			{
				if (objJSON.queue == undefined)
				{
					doNothing();
				}
				else
				{
					m_objOptions.cbOnBroadcast(objJSON.queue, objJSON.message, objJSON.messagedata);
				}
			}
	//console.log('after2:childTabHandler');
		}
	}
	);

	// ====================================================================================
	// PUBLICS ============================================================================

	m_objThis.broadcast = function (strQueue_a, strMessage_a, objMessageData_a)
	{
		var objJSON =
		{
			"tabid" : m_objTab.id,
			"originid" : m_objTab.id,
			"origindescription" : m_objTab.caption,
			"queue" : strQueue_a,
			"message" : strMessage_a,
			"messagedata" : objMessageData_a
		};
		//alert('child broadcast:' + JSON.stringify(objJSON));
		m_objTab.opener.postMessage(JSON.stringify(objJSON), '*');
	};

	m_objThis.canCreateTab = function ()
	{
		return false;
	};

	m_objThis.getHandlerID = function ()
	{
		return m_strHandlerID;
	};

	m_objThis.getTabInfo = function ()
	{
		return m_objTab;
	};

	m_objThis.getTabs = function ()
	{
		return [
			{
				"id" : m_objTab.id,
				"caption" : m_objTab.caption
			}
		];
	};

	m_objThis.ping = function ()
	{
		//logDebug('child ping: ' + m_objTab.id);
		m_objThis.broadcast('system', 'ping', 'ping');
	};
}

function parentTabHandler(objOptions_a)
{
	var m_objThis = this;
	var m_objOptions = objOptions_a;
	var m_strHandlerID = getGUID();

	var m_arrTabs = [];
	m_arrTabs[0] =
	{
		"id" : "0",
		"caption" : 'Parent',
		"window" : m_objOptions.window,
		"opener" : null
	};
	var m_intNextTabID = 1;

	$(m_objOptions.window).bind('message', function (objEvent_a)
	{
		reAddTab(objEvent_a);
		reBroadcast(objEvent_a);

		if ($.isFunction(m_objOptions.cbOnBroadcast))
		{
			var objJSON = null;
			
	//console.log('before:parentTabHandler');
			try
			{
				objJSON = JSON.parse(objEvent_a.originalEvent.data);
			}
			catch (err)
			{
				// do nothing
			}
	//console.log('after1:parentTabHandler');

			if (objJSON !== null)
			{
				if (objJSON.queue == undefined)
				{
					doNothing();
				}
				else
				{
					m_objOptions.cbOnBroadcast(objJSON.queue, objJSON.message, objJSON.messagedata);
				}
			}
	//console.log('after2:parentTabHandler');
		}
	}
	);

	// ====================================================================================
	// HELPERS ============================================================================

	// re-add the source if they were removed (ie due to a parent tab refresh)
	function reAddTab(objEvent_a)
	{
		var strOrigin = objEvent_a.origin || objEvent_a.originalEvent.origin;
		var objSource = objEvent_a.source || objEvent_a.originalEvent.source;
		var objJSON = null;

//console.log('before:reAddTab');
		try
		{
			objJSON = JSON.parse(objEvent_a.originalEvent.data);
		}
		catch (err)
		{
			// do nothing
		}
//console.log('after1:reAddTab');

		if (objJSON !== null)
		{
			var blnReAdd = true;
			processArray(m_arrTabs, function (objTab_a)
			{
				//alert(objTab_a.id + ":" + objJSON.originid);
				if (objTab_a.id == objJSON.originid)
				{
					blnReAdd = false;

					// a known tab pinging from a window object we don't hold (the parent lost it, or the tab was
					// opened some other way): take the one it is speaking from
					if ((objTab_a.id !== "0") && objSource && (objTab_a.window !== objSource))
					{
						objTab_a.window = objSource;
					}

					return true;
				}
			}
			);

			if (blnReAdd)
			{
				//logDebug('parentTabHandler re-added: ' + objJSON.originid);
				var intTabID = m_intNextTabID;
				var objTab =
				{
					"id" : objJSON.originid,
					"caption" : objJSON.origindescription,
					"window" : null,
					"opener" : null
				};
				m_intNextTabID++;
				m_arrTabs[intTabID] = objTab;

				objTab.window = objSource;
			}
		}
//console.log('after2:reAddTab');
	}

	function reBroadcast(objEvent_a)
	{
		var objJSON = null;

//console.log('before:reBroadcast');
		try
		{
			objJSON = JSON.parse(objEvent_a.originalEvent.data);
		}
		catch (err)
		{
			// do nothing
		}
//console.log('after1:reBroadcast');

		if (objJSON !== null)
		{
			processArray(m_arrTabs, function (obj_a)
			{
				if ((obj_a.id !== "0") && (obj_a.id !== objJSON.originid))
				{
					var objJSONNew =
					{
						"tabid" : "0",
						"originid" : objJSON.originid,
						"origindescription" : objJSON.origindescription,
						"queue" : objJSON.queue,
						"message" : objJSON.message,
						"messagedata" : objJSON.messagedata
					};
					obj_a.window.postMessage(JSON.stringify(objJSONNew), '*');
				}
			}
			);
		}
//console.log('after2:reBroadcast');
	}

	// ====================================================================================
	// PUBLICS ============================================================================

	m_objThis.broadcast = function (strQueue_a, strMessage_a, objMessageData_a)
	{
		processArray(m_arrTabs, function (obj_a)
		{
			if (obj_a.id !== "0")
			{
				var objJSON =
				{
					"tabid" : "0",
					"originid" : "0",
					"origindescription" : m_arrTabs[0].caption,
					"queue" : strQueue_a,
					"message" : strMessage_a,
					"messagedata" : objMessageData_a
				};
				obj_a.window.postMessage(JSON.stringify(objJSON), '*');
			}
		}
		);
	};

	m_objThis.canCreateTab = function ()
	{
		return true;
	};

	m_objThis.createTab = function (strURL_a, strForm_a, strParameters_a)
	{
		var intTabID = m_intNextTabID;
		var strTabID = getGUID();

		var strForm = strForm_a;
		if (strForm === undefined)
		{
			strForm = '';
		}

		var strParameters = strParameters_a;
		if (strParameters === undefined)
		{
			strParameters = '';
		}

		var objTab =
		{
			"id" : strTabID,
			"caption" : 'Child (' + strTabID + ')',
			"window" : null,
			"opener" : null
		};
		m_intNextTabID++;
		m_arrTabs[intTabID] = objTab;

		objTab.window = window.open(strURL_a + '?tabid=' + objTab.id + strForm + strParameters, objTab.caption);
		return objTab.window;
	};

	m_objThis.getHandlerID = function ()
	{
		return m_strHandlerID;
	};

	m_objThis.getTabInfo = function (intTabID_a)
	{
		return m_arrTabs[intTabID_a];
	};

	m_objThis.getTabs = function ()
	{
		var arrResult = [];

		processArray(m_arrTabs, function (objTab_a)
		{
			arrResult.push(
			{
				"id" : objTab_a.id,
				"caption" : objTab_a.caption
			}
			);
		}
		);

		return arrResult;
	};

	m_objThis.ping = function ()
	{
		//logDebug('parent ping');
		m_objThis.broadcast('system', 'ping', 'ping');
	};
}

function cyborgShell_API(objGlobals_a)
{
	var m_objThis = this;
	var globals = objGlobals_a;

	// utils
	
	function isFunction(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	}

	// one toolbar fitted to its width: everything is put back on the bar in its own order, then, while the bar is
	// wider than its room, the last button that may go is moved under More (made the first time it is wanted, in
	// the look of the bar's first button). The first button of a bar (Close, by convention) and anything marked
	// gb-toolbarkeep stay; what is not a button is never moved. A bar that is not showing (no width) is left alone.
	function toolbarFitBar(objBar_a)
	{
		var objElement = objBar_a[0];
		var objMore = objBar_a.children('.ge-toolbarmore');
		var objMenu = objMore.children('.ge-toolbarmore-menu');
		var objFirst = null;
		var arrCandidates = null;
		var blnMoving = true;
		var intOrder = 0;

		if (objElement.clientWidth > 0)
		{
			objBar_a.addClass('gs-toolbarfitted');
			if ((objBar_a.children('[data-toolbarorder]').length === 0) && (objMenu.children().length === 0))
			{
				// the bar as it was drawn: its order is kept on each thing in it
				objBar_a.children().not('.ge-toolbarmore').each(function()
				{
					$(this).attr('data-toolbarorder', intOrder);
					intOrder++;
				});
			}
			objMenu.children().each(function()
			{
				toolbarRestore(objBar_a, $(this));
			});
			toolbarMoreShow(objMore, false);
			objMore.addClass('gs-toolbarmore-none');
			if (toolbarOverflows(objElement))
			{
				objFirst = objBar_a.children('button, .gb-toolbarbutton').first();
				if (objMore.length === 0)
				{
					objMore = toolbarMoreMake(objBar_a, objFirst);
					objMenu = objMore.children('.ge-toolbarmore-menu');
				}
				objBar_a.append(objMore);
				objMore.removeClass('gs-toolbarmore-none');
				while (blnMoving)
				{
					arrCandidates = objBar_a.children('button, .gb-toolbarbutton').not(objFirst).not('.gb-toolbarkeep');
					if ((arrCandidates.length > 0) && toolbarOverflows(objElement))
					{
						objMenu.prepend(arrCandidates.last());
					}
					else
					{
						blnMoving = false;
					}
				}
				if (objMenu.children().length === 0)
				{
					objMore.addClass('gs-toolbarmore-none');
				}
			}
		}
	}

	// the More button of a toolbar and the menu under it, in the look of the bar's first button
	function toolbarMoreMake(objBar_a, objFirst_a)
	{
		var arrClasses = String(objFirst_a.attr('class') || '').split(/\s+/);
		var arrLook = [];
		var objMore = null;
		var intI = 0;

		for (intI = 0; intI < arrClasses.length; intI++)
		{
			if ((arrClasses[intI].length > 0) && (arrClasses[intI].indexOf('ge-') !== 0) && (arrClasses[intI].indexOf('gb-') !== 0))
			{
				arrLook.push(arrClasses[intI]);
			}
		}
		objMore = $('<div class="ge-toolbarmore gs-toolbarmore"><button type="button" class="ge-toolbarmore-button gs-toolbarmore-button">More \u25BE</button><div class="ge-toolbarmore-menu gs-toolbarmore-menu"></div></div>');
		objMore.children('.ge-toolbarmore-button').addClass(arrLook.join(' ')).attr('style', String(objFirst_a.attr('style') || '')).attr('title', 'More buttons');
		objMore.children('.ge-toolbarmore-button').on('click', function()
		{
			toolbarMoreShow(objMore, !objMore.hasClass('ge-toolbarmore-open'));
		});
		// a button pressed in the menu does its own work (it is the same button), then the menu closes
		objMore.children('.ge-toolbarmore-menu').on('click', function()
		{
			toolbarMoreShow(objMore, false);
		});

		return objMore;
	}

	// a press anywhere else closes the More menus that are open
	function toolbarMoreOutside(objEvent_a)
	{
		$('.ge-toolbarmore-open').each(function()
		{
			if ((this !== objEvent_a.target) && !$.contains(this, objEvent_a.target))
			{
				toolbarMoreShow($(this), false);
			}
		});
	}

	// a More menu opened or closed. Opened, it hangs from whichever end of its button keeps it inside the bar, and
	// is no taller than the room under it in the window (it scrolls)
	function toolbarMoreShow(objMore_a, blnShow_a)
	{
		var objMenu = objMore_a.children('.ge-toolbarmore-menu');
		var objBody = objMore_a.closest('.ge-formbody');
		var intRoom = 0;

		if (objMore_a.length > 0)
		{
			objMore_a.toggleClass('gs-toolbarmore-open ge-toolbarmore-open', blnShow_a);
			if (blnShow_a)
			{
				objMore_a.toggleClass('gs-toolbarmore-left', objMore_a[0].offsetLeft < (objMore_a.parent()[0].clientWidth / 2));
				objMenu.css('max-height', '');
				if (objBody.length > 0)
				{
					intRoom = Math.floor(objBody[0].getBoundingClientRect().bottom - objMore_a[0].getBoundingClientRect().bottom) - 8;
					if (intRoom > 60)
					{
						objMenu.css('max-height', intRoom + 'px');
					}
				}
				$(document).off('.toolbarmore').on('mousedown.toolbarmore touchstart.toolbarmore', toolbarMoreOutside);
			}
			else if ($('.ge-toolbarmore-open').length === 0)
			{
				$(document).off('.toolbarmore');
			}
		}
	}

	// is a toolbar wider than its room? Measured in the layout's own terms (they hold when a window is turned to
	// face another side of the table): something on the bar starts before it or ends after it - a row may be set
	// from either end
	function toolbarOverflows(objElement_a)
	{
		var blnResult = (objElement_a.scrollWidth > objElement_a.clientWidth);
		var objChild = null;
		var intBase = 0;
		var intI = 0;

		for (intI = 0; intI < objElement_a.children.length; intI++)
		{
			objChild = objElement_a.children[intI];
			if (objChild.offsetWidth > 0)
			{
				intBase = (objChild.offsetParent === objElement_a) ? 0 : (objElement_a.offsetLeft + objElement_a.clientLeft);
				if ((objChild.offsetLeft < intBase - 1) || (objChild.offsetLeft + objChild.offsetWidth > intBase + objElement_a.clientWidth + 1))
				{
					blnResult = true;
				}
			}
		}

		return blnResult;
	}

	// a button back on its bar from the More menu, in its own place
	function toolbarRestore(objBar_a, objButton_a)
	{
		var intOrder = parseInt(objButton_a.attr('data-toolbarorder'), 10);
		var objBefore = null;

		objBar_a.children('[data-toolbarorder]').each(function()
		{
			if ((objBefore === null) && (parseInt($(this).attr('data-toolbarorder'), 10) > intOrder))
			{
				objBefore = $(this);
			}
		});
		if (objBefore === null)
		{
			objBefore = objBar_a.children('.ge-toolbarmore');
		}
		objBefore.before(objButton_a);
	}

	function processArray(arr_a, cb_a)
	{
		if (arr_a !== null)
		{
			var intRowNum = 1;
			var intI = 0;
			var blnAbort = false;
			while ((!blnAbort) && (intI < arr_a.length))
			{
				if (arr_a[intI] !== undefined)
				{
					if (isFunction(cb_a))
					{
						blnAbort = cb_a(arr_a[intI], intRowNum, intI);
					}
				}
				intRowNum++;
				intI++;
			}
		}
	}

	// string functions
	
	this.getGUID = function()
	{
		return getGUID();
	};

	// a GUID as 32 hex digits (the shape of the shell's record and application GUIDs)
	this.getGUIDHex = function()
	{
		return getGUID().replace(/-/g, '');
	};

	// text made safe for HTML
	this.escapeHTML = function(strText_a)
	{
		return String(strText_a === undefined || strText_a === null ? '' : strText_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
	};

	// a form's toolbars fitted to their width, AWAF's way: the buttons that do not fit across go under a More button
	// at the end of the row (on a phone: Close, More). Asked for whenever a toolbar is drawn or its window changes
	// size - the desktop asks for every form it loads and resizes, the renderers for what they draw. The buttons
	// themselves are moved, so what is bound to them and their dimming go with them. Toolbars: gs-formbar, the
	// renderers' own, and any row marked gb-toolbar.
	this.toolbarFit = function(strFormID_a)
	{
		$('#' + strFormID_a).find('.ge-formbar, .gecr-toolbar, .gecr-toolbar-operations, .gb-toolbar').each(function()
		{
			toolbarFitBar($(this));
		});
	};

	// 32 hex digits?
	this.isGUID = function(strText_a)
	{
		return (/^[0-9a-f]{32}$/i.test(String(strText_a || '')));
	};

	// JSON.parse that gives varDefault_a back instead of throwing
	this.parseJSON = function(strText_a, varDefault_a)
	{
		var varResult = varDefault_a;
		try { varResult = JSON.parse(strText_a); } catch (objError_a) { varResult = varDefault_a; }
		return varResult;
	};

	// a file read as JSON: cb_a(the value, or null when the file is missing or not JSON)
	this.loadJSON = function(strFilename_a, cb_a)
	{
		m_objThis.loadFile(strFilename_a, function(objResponse_a)
		{
			cb_a((objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? m_objThis.parseJSON(objResponse_a.content, null) : null);
		});
	};

	// a value written as JSON: cb_a(blnOk)
	this.saveJSON = function(strFilename_a, varValue_a, cb_a)
	{
		m_objThis.saveFile(strFilename_a, JSON.stringify(varValue_a), function(objResponse_a)
		{
			cb_a(!objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0));
		});
	};
	
	// debugging

	this.debugObject = function(obj_a, blnRecurse_a, strIndent_a) 
	{
		var blnRecurse = blnRecurse_a;
		var strIndent = strIndent_a;
		if (blnRecurse === undefined)
		{
			blnRecurse = true;
		}
		if (strIndent === undefined)
		{
			strIndent = '';
		}
		
		for (var strKey in obj_a) 
		{
			if (Object.prototype.hasOwnProperty.call(obj_a, strKey)) 
			{
				var strValue = obj_a[strKey];
				m_objThis.print(strIndent + strKey + ': ');
				if (typeof strValue === 'object' && strValue !== null) 
				{
					if (blnRecurse)
					{
						m_objThis.debugObject(strValue, blnRecurse, strIndent + ' ');
					}
					else
					{
						m_objThis.print(strIndent + ' ' + "Object", false, true);
					}
				} 
				else 
				{
					m_objThis.print(strIndent + ' ' + strValue, false, true);
				}
			}
		}
	};

	// screen functions
	
	this.cls = function()
	{
		globals.console.clearOutput();
	};
	
	this.errorOutput = function(strError_a)
	{
		globals.console.errorOutput(strError_a);
	};
	
	this.input = function(strDefault_a, cb_a)
	{
		globals.console.input(strDefault_a, cb_a);
	};
	
	this.print = function(str_a, blnForceLTR_a, blnReverseRTL_a)
	{
		globals.console.appendOutput(str_a, blnForceLTR_a, blnReverseRTL_a);
	};
	
	// flow
	this.end = function()
	{
		globals.console.end();
	};

	this.stop = function()
	{
		globals.console.stop();
	};
	
	// language functions
	
	this.language = function(cb_a)
	{
		globals.console.handleServerCommands('language', 0, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	this.languages = function(cb_a)
	{
		globals.console.handleServerCommands('languages', 0, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	// the session's language changed (the "language <name>" command): the response's content is the name now in force
	this.setLanguage = function(strName_a, cb_a)
	{
		globals.console.handleServerCommands('language ' + strName_a, 0, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	// file functions

	this.deleteLocalData = function(strFilename_a, cb_a)
	{
		globals.console.deleteLocalData(strFilename_a, function(blnResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(blnResponse_a);
			}
		});
	};
	
	this.loadFile = function(strFilename_a, cb_a)
	{
		globals.console.loadFile(strFilename_a, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	// a command line with content to the server, the reply as the shell got it ({ error, message, content, ...metadata }):
	// how an installed application's windows reach their own server side ("app <key> <operation>", see cmdApp)
	this.serverCommand = function(strCommandLine_a, strContent_a, cb_a)
	{
		globals.console.serverCommand(strCommandLine_a, strContent_a, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};

	this.ajax = function(objOptions_a)
	{
		return globals.console.ajax(objOptions_a);
	};
	
	this.getAPIKey = function(strProvider_a, cb_a)
	{
		globals.console.getAPIKey(strProvider_a, function(strAPIKey_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(strAPIKey_a);
			}
		});
	};
	
	this.loadLocalData = function(strFilename_a, cb_a)
	{
		globals.console.loadLocalData(strFilename_a, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	// the installed application groups: cb_a([{ key, manifest }, ...]) - each manifest is its space's app.json
	this.applications = function(cb_a)
	{
		globals.console.applications(function(arrApplications_a, objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(arrApplications_a, objResponse_a);
			}
		});
	};

	// the current space's files as data: cb_a([{ filename, filesize, modified, extension }, ...], response with its space)
	this.listFiles = function(strPattern_a, cb_a)
	{
		globals.console.listFiles(strPattern_a, function(arrFiles_a, objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(arrFiles_a, objResponse_a);
			}
		});
	};

	// a file in the current space deleted: cb_a(response)
	this.deleteFile = function(strFilename_a, cb_a)
	{
		globals.console.deleteFile(strFilename_a, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};

	this.saveFile = function(strFilename_a, objData_a, cb_a)
	{
		globals.console.saveFile(strFilename_a, objData_a, function(objResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(objResponse_a);
			}
		});
	};
	
	this.saveLocalData = function(strFilename_a, objData_a, cb_a)
	{
		globals.console.saveLocalData(strFilename_a, objData_a, function(blnResponse_a)
		{
			if (isFunction(cb_a))
			{
				cb_a(blnResponse_a);
			}
		});
	};
	
	// data functions

	this.createDatabase = function()
	{
		if (globals.Indexes === undefined) 
		{
			globals.Indexes = {};
		}

		if (globals.Cursors === undefined) 
		{
			globals.Cursors = {};
		}


		if (globals.TableData === undefined) 
		{
			globals.TableData = {};
		}
	};

	this.appendTable = function(strTableName_a, arrJSON_a) 
	{
		if (!globals.TableData[strTableName_a]) 
		{
			globals.TableData[strTableName_a] = [];
		}
		globals.TableData[strTableName_a] = globals.TableData[strTableName_a].concat(arrJSON_a);
	};

	this.createIndex = function(strTableName_a, strFieldName_a, blnAscending_a) 
	{
		var objIndex = {};
		var strIndexName = strTableName_a + '__' + strFieldName_a;
		var arrJSON = globals.TableData[strTableName_a];

		if (arrJSON === undefined) 
		{
			m_objThis.print("Table " + strTableName_a + " not found.");
		} 
		else 
		{
			arrJSON.forEach(function(objRecord_a, intIndex_a) 
			{
				var strValue = objRecord_a[strFieldName_a];
				var strEscapedValue = strValue;
				if (typeof strEscapedValue === 'string')
				{
					strEscapedValue = m_objThis.escapeValue(strValue);
				}

				if (!objIndex[strEscapedValue]) 
				{
					objIndex[strEscapedValue] = [intIndex_a];
				} 
				else 
				{
					objIndex[strEscapedValue].push(intIndex_a);
				}
			});

			// Sort the object properties
			var sortedObjIndex = {};
			if (blnAscending_a)
			{
				Object.keys(objIndex).sort().forEach(function(strKey_a) 
				{
					sortedObjIndex[strKey_a] = objIndex[strKey_a];
				});
			}
			else
			{
				Object.keys(objIndex).sort().reverse().forEach(function(strKey_a) 
				{
					sortedObjIndex[strKey_a] = objIndex[strKey_a];
				});
			}

			globals.Indexes[strIndexName] = { ascending: blnAscending_a, index: sortedObjIndex };
			globals.Cursors[strIndexName] = { cursor: -1, dataIndex: -1, indexed: true, value: "" };
		}
	};
	
	this.dropIndex = function(strTableName_a, strFieldName_a)
	{
		var strIndexName = strTableName_a + '__' + strFieldName_a;
		if (globals.Indexes[strIndexName]) 
		{
			delete globals.Indexes[strIndexName];
		}
	};

	this.escapeValue = function(strValue_a) 
	{
	  return strValue_a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	};

	this.findData = function(strTableName_a, strFieldName_a, strValue_a)
	{
		var blnAscending = true;
		var intIndex;
		var objCursor;
		var objResult;
		var strIndexName = strTableName_a + '__' + strFieldName_a;
		var arrJSON = globals.TableData[strTableName_a];
		var strValue = strValue_a;

		if (strValue === undefined) { strValue = ""; }

		if (arrJSON === undefined)
		{
			m_objThis.print("Table " + strTableName_a + " not found.");
		}
		else
		{
			if (globals.Indexes[strIndexName])
			{
				if (strValue.length > 0)
				{
					var strEscapedValue = strValue;
					if (typeof strEscapedValue === 'string')
					{
						strEscapedValue = m_objThis.escapeValue(strValue);
					}
					//blnAscending = globals.Indexes[strIndexName].ascending;
					intIndex = globals.Indexes[strIndexName].index[strEscapedValue];
					if (intIndex !== undefined)
					{
						// For duplicate values, cursor is the index into the 'intIndex' array (0 for first record)
						objCursor = { cursor: 0, dataIndex: intIndex[0], indexed: true, value: strValue };
					}
					else
					{
						objCursor = { cursor: -1, dataIndex: -1, indexed: true, value: strValue };
					}
				}
				else
				{
					if (arrJSON.length > 0)
					{
						blnAscending = globals.Indexes[strIndexName].ascending;
						var arrSortedKeys = [];
						if (blnAscending)
						{
							arrSortedKeys = Object.keys(globals.Indexes[strIndexName].index).sort();
						}
						else
						{
							arrSortedKeys = Object.keys(globals.Indexes[strIndexName].index).sort().reverse();
						}
						var intKey = arrSortedKeys[0];
						intIndex = globals.Indexes[strIndexName].index[intKey];
						// For full scan, cursor is the global record count (0 for the first record)
						objCursor = { cursor: 0, dataIndex: intIndex[0], indexed: true, value: "" };
					}
					else
					{
						objCursor = { cursor: -1, dataIndex: -1, indexed: false, value: strValue };
					}
				}
			}
			else
			{
				if (strValue.length > 0)
				{
					intIndex = arrJSON.findIndex(function(objRecord_a)
					{
						return objRecord_a[strFieldName_a] === strValue;
					});
					
					objCursor = { cursor: intIndex, dataIndex: intIndex, indexed: false, value: strValue };
				}
				else
				{
					if (arrJSON.length > 0)
					{
						objCursor = { cursor: 0, dataIndex: 0, indexed: false, value: strValue };
					}
					else
					{
						objCursor = { cursor: -1, dataIndex: -1, indexed: false, value: strValue };
					}
				}
			}

			globals.Cursors[strIndexName] = objCursor;
			if (objCursor.dataIndex !== -1)
			{
				objResult = globals.TableData[strTableName_a][objCursor.dataIndex];
			}
		}

		return objResult;
	};

	this.nextData = function(strTableName_a, strFieldName_a)
	{
		var objResult;
		var strIndexName = strTableName_a + '__' + strFieldName_a;
		var arrJSON = globals.TableData[strTableName_a];
		var objCursor = globals.Cursors[strIndexName];

		if (arrJSON === undefined)
		{
			m_objThis.print("Table " + strTableName_a + " not found.");
		}
		else if (objCursor === undefined)
		{
			m_objThis.print("Cursor for " + strTableName_a + " not found.");
		}
		else
		{
			if (globals.Indexes[strIndexName])
			{
				var arrIndices = [];
				var intDataIndex = -1;
				var intNextIndex;
				var strValue = objCursor.value;
				
				if (strValue.length > 0)
				{
					// Indexed Specific Value Lookup (Bug Fix: Cursor was not incremented)
					var strEscapedValue = m_objThis.escapeValue(strValue);
					var intCurrentCursor = objCursor.cursor;
					arrIndices = globals.Indexes[strIndexName].index[strEscapedValue];
					intDataIndex = objCursor.dataIndex;

					if (arrIndices !== undefined)
					{
						// intNextIndex is the position in arrIndices (the array of duplicate data indices)
						intNextIndex = arrIndices.indexOf(intDataIndex) + 1;
						
						if (intNextIndex >= arrIndices.length)
						{
							objCursor = { cursor: -1, dataIndex: -1, indexed: true, value: strValue };
						}
						else
						{
							// FIX: Cursor must be updated to track the position in arrIndices
							objCursor = { cursor: intNextIndex, dataIndex: arrIndices[intNextIndex], indexed: true, value: strValue };
						}
					}
					else
					{
						// Should be unreachable if findData worked, but handled defensively
						objCursor = { cursor: -1, dataIndex: -1, indexed: true, value: strValue };
					}
				}
				else
				{
					// Indexed Full Scan (Bug Fix: Rewritten traversal logic)
					var blnAscending = globals.Indexes[strIndexName].ascending;
					var arrSortedKeys = [];
					var intI = 0; // Global record counter
					var intTargetCursor = objCursor.cursor + 1;

					if (blnAscending)
					{
						arrSortedKeys = Object.keys(globals.Indexes[strIndexName].index).sort();
					}
					else
					{
						arrSortedKeys = Object.keys(globals.Indexes[strIndexName].index).sort().reverse();
					}

					// Iterate through keys and their indices to find the record at the Target Cursor position
					for (var intKeyIndex = 0; intKeyIndex < arrSortedKeys.length; intKeyIndex++)
					{
						var objKey = arrSortedKeys[intKeyIndex];
						arrIndices = globals.Indexes[strIndexName].index[objKey];

						for (var intJ = 0; intJ < arrIndices.length; intJ++)
						{
							if (intI === intTargetCursor)
							{
								// Found the next record!
								intDataIndex = arrIndices[intJ];
								break; // Exit inner loop
							}
							intI++; // Advance the global record counter
						}
						
						if (intDataIndex !== -1) 
						{
							break; // Found the record, exit outer key loop
						}
					}
					
					if (intDataIndex === -1)
					{
						objCursor = { cursor: -1, dataIndex: -1, indexed: true, value: "" };
					}
					else
					{
						// The global counter intI is the new cursor value
						objCursor = { cursor: intI, dataIndex: intDataIndex, indexed: true, value: "" };
					}
				}
			}
			else
			{
				// Unindexed Sequential Scan (No change needed here, logic was correct)
				var intIndex = arrJSON.findIndex(function(objRecord_a, intIndex_a)
				{
					var intResult;
					if (objCursor.value.length > 0)
					{
						intResult = intIndex_a > objCursor.cursor && objRecord_a[strFieldName_a] === objCursor.value;
					}
					else
					{
						intResult = intIndex_a > objCursor.cursor;
					}
					return intResult;
				});
				objCursor = { cursor: intIndex, dataIndex: intIndex, indexed: false, value: objCursor.value };
			}

			globals.Cursors[strIndexName] = objCursor;
			if (objCursor.dataIndex !== -1)
			{
				objResult = globals.TableData[strTableName_a][objCursor.dataIndex];
			}
		}
		
		return objResult;
	};

	this.truncateTable = function(strTableName_a)
	{
		globals.TableData[strTableName_a] = [];
	};

	// tab functions
	
	this.getTabHandler = function(cb_a)
	{
		return new parentTabHandler({
			"cbOnBroadcast" : cb_a,
			"window" : window
		});
	};

	// this page as a child tab: a page opened by a parent's createTab() carries ?tabid=<id>, and the shell calls
	// attachAsChildTab(id) at startup; from then on isChildTab() is true, the opener is pinged every
	// m_CHILDTABPINGFREQUENCY ms (so the parent keeps the tab - and a refreshed tab, arriving with the same id,
	// reattaches as the same tab), and what the parent broadcasts reaches the callbacks given to onTabBroadcast.
	var m_CHILDTABPINGFREQUENCY = 10000;
	var m_objChildTabHandler = null;
	var m_arrChildTabBroadcastCB = [];

	this.attachAsChildTab = function(strTabID_a)
	{
		if ((m_objChildTabHandler === null) && (typeof strTabID_a === 'string') && (strTabID_a.length > 0))
		{
			m_objChildTabHandler = new childTabHandler(
			{
				"id" : strTabID_a,
				"cbOnBroadcast" : function(strQueue_a, strMessage_a, objMessageData_a)
				{
					var intI = 0;

					for (intI = 0; intI < m_arrChildTabBroadcastCB.length; intI++)
					{
						m_arrChildTabBroadcastCB[intI](strQueue_a, strMessage_a, objMessageData_a);
					}
				},
				"window" : window
			});

			window.setInterval(function()
			{
				m_objChildTabHandler.ping();
			}, m_CHILDTABPINGFREQUENCY);
			m_objChildTabHandler.ping();
		}

		return (m_objChildTabHandler !== null);
	};

	this.isChildTab = function()
	{
		return (m_objChildTabHandler !== null);
	};

	this.getChildTabHandler = function()
	{
		return m_objChildTabHandler;
	};

	this.onTabBroadcast = function(cb_a)
	{
		if (typeof cb_a === 'function')
		{
			m_arrChildTabBroadcastCB.push(cb_a);
		}
	};
}

// Node.js: lets a Node program include these (see node/); does nothing in a browser
if ((typeof module !== 'undefined') && module.exports)
{
	module.exports =
	{
		"cyborgShell_API" : cyborgShell_API,
		"childTabHandler" : childTabHandler,
		"parentTabHandler" : parentTabHandler,
		"getGUID" : getGUID,
		"getApplicationByCode" : getApplicationByCode,
		"getApplicationByName" : getApplicationByName,
		"loadApplication" : loadApplication,
		"loadApplicationsByJSON" : loadApplicationsByJSON,
		"registerAPI" : registerAPI,
		"registerApplications" : registerApplications
	};
}
