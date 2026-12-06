// csbundles.js - CyborgShell's settings (the "config-" ones csconfig works with, kept in this browser): single
// settings, AI services, the whole lot as csconfig.json (backup / deploy, download / upload), the API keys
// (csapikeys.zoc), and settings bundles - a chosen part saved as csbundle-<name>.json and deployed back onto a machine.
// Shared by the desktop's Config app and csconfig on the command line: the same files and formats, so either can use
// what the other saved. Values are stored as the shell stores them (JSON). ES5, no screen code.
// The API keys (encrypted) are kept out of bundles and the settings list: they have their own operations.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
var csbundles = (function()
{
	var m_STRPREFIX = 'cyborgshell-config-';
	var m_STRSHELLPREFIX = 'cyborgshell-';
	var m_STRFILEPREFIX = 'csbundle-';
	var m_STRAPIKEYS = 'zoscii-apikeys';
	var m_STRFILEAPIKEYS = 'csapikeys.zoc';
	var m_STRFILECONFIG = 'csconfig.json';
	var m_arrServiceFields = ['flavour', 'endpoint', 'model', 'parallel', 'maxtokens', 'temperature', 'proxy', 'jsonbearer'];
	var m_arrGroups = [
		{ code: 'desktop', caption: 'Desktop (background, sound)' },
		{ code: 'tables', caption: 'Table arrangements' },
		{ code: 'robotbattle', caption: 'Robot Battle game settings' },
		{ code: 'autorun', caption: 'Autorun' },
		{ code: 'ai', caption: 'AI services (handlers, providers, endpoints, models)' },
		{ code: 'other', caption: 'Everything else' }
	];

	// which group a setting belongs to
	function groupOf(strKey_a)
	{
		var strResult = 'other';

		if (strKey_a === 'desktop')
		{
			strResult = 'desktop';
		}
		else if ((strKey_a === 'tablesetups') || (strKey_a === 'tablecurrent'))
		{
			strResult = 'tables';
		}
		else if (strKey_a === 'robotbattle')
		{
			strResult = 'robotbattle';
		}
		else if (strKey_a === 'autorun')
		{
			strResult = 'autorun';
		}
		else if (/-(handler|provider|endpoint|flavour|jsonbearer|maxtokens|model|parallel|proxy|temperature)$/.test(strKey_a))
		{
			strResult = 'ai';
		}

		return strResult;
	}

	// this machine's settings: { key: value } (values as stored, parsed where they're JSON)
	function currentSettings()
	{
		var objResult = {};
		var strKey = '';
		var strValue = '';
		var intI = 0;

		for (intI = 0; intI < window.localStorage.length; intI++)
		{
			strKey = window.localStorage.key(intI);
			if ((typeof strKey === 'string') && (strKey.indexOf(m_STRPREFIX) === 0) && (strKey !== m_STRPREFIX + m_STRAPIKEYS))
			{
				strValue = window.localStorage.getItem(strKey);
				try
				{
					objResult[strKey.substring(m_STRPREFIX.length)] = JSON.parse(strValue);
				}
				catch (objError_a)
				{
					objResult[strKey.substring(m_STRPREFIX.length)] = strValue;
				}
			}
		}

		return objResult;
	}

	// how many of this machine's settings fall in each group: { code: count }
	function groupCounts()
	{
		var objSettings = currentSettings();
		var objResult = {};
		var strKey = '';
		var intI = 0;

		for (intI = 0; intI < m_arrGroups.length; intI++)
		{
			objResult[m_arrGroups[intI].code] = 0;
		}
		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey))
			{
				objResult[groupOf(strKey)]++;
			}
		}

		return objResult;
	}

	function fileName(strName_a)
	{
		return m_STRFILEPREFIX + String(strName_a).trim().replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, '-').toLowerCase() + '.json';
	}

	// a bundle of the chosen groups (codes) as they are on this machine now
	function make(strName_a, strDescription_a, arrGroups_a)
	{
		var objSettings = currentSettings();
		var objChosen = {};
		var strKey = '';

		for (strKey in objSettings)
		{
			if (objSettings.hasOwnProperty(strKey) && (arrGroups_a.indexOf(groupOf(strKey)) !== -1))
			{
				objChosen[strKey] = objSettings[strKey];
			}
		}

		return { name: String(strName_a).trim(), description: String(strDescription_a || ''), groups: arrGroups_a.slice(0), saved: new Date().toISOString().substring(0, 16).replace('T', ' '), settings: objChosen };
	}

	// save (or replace) a bundle file in the space; cb_a(strError, objBundle)
	function save(objAPI_a, strName_a, strDescription_a, arrGroups_a, cb_a)
	{
		var objBundle = make(strName_a, strDescription_a, arrGroups_a);

		if (objBundle.name.length === 0)
		{
			cb_a('A bundle needs a name', null);
		}
		else
		{
			objAPI_a.saveFile(fileName(objBundle.name), JSON.stringify(objBundle, null, 2), function(objResponse_a)
			{
				cb_a((objResponse_a && objResponse_a.error) ? objResponse_a.error : '', objBundle);
			});
		}
	}

	// the bundles in the space: cb_a([{ name, description, groups, saved, count, filename }]), in name order
	function list(objAPI_a, cb_a)
	{
		objAPI_a.listFiles(m_STRFILEPREFIX + '*.json', function(arrFiles_a)
		{
			var arrFiles = arrFiles_a || [];
			var arrResult = [];
			var intLeft = arrFiles.length;
			var intI = 0;

			function done()
			{
				arrResult.sort(function(objA_a, objB_a)
				{
					return String(objA_a.name).localeCompare(String(objB_a.name), undefined, { numeric: true, sensitivity: 'base' });
				});
				cb_a(arrResult);
			}

			function readOne(objFile_a)
			{
				objAPI_a.loadFile(objFile_a.filename, function(objResponse_a)
				{
					var objBundle = null;
					var strKey = '';
					var intCount = 0;

					try
					{
						objBundle = JSON.parse(objResponse_a.content);
					}
					catch (objError_a)
					{
						objBundle = null;
					}
					if (objBundle && objBundle.settings)
					{
						for (strKey in objBundle.settings)
						{
							if (objBundle.settings.hasOwnProperty(strKey))
							{
								intCount++;
							}
						}
						arrResult.push({ name: objBundle.name || objFile_a.filename, description: objBundle.description || '', groups: objBundle.groups || [], saved: objBundle.saved || '', count: intCount, filename: objFile_a.filename });
					}
					intLeft--;
					if (intLeft === 0)
					{
						done();
					}
				});
			}

			if (intLeft === 0)
			{
				done();
			}
			for (intI = 0; intI < arrFiles.length; intI++)
			{
				readOne(arrFiles[intI]);
			}
		});
	}

	// put a bundle's settings onto this machine; cb_a(strError, intCount)
	function deploy(objAPI_a, strFilename_a, cb_a)
	{
		objAPI_a.loadFile(strFilename_a, function(objResponse_a)
		{
			var objBundle = null;
			var strKey = '';
			var intCount = 0;
			var strError = '';

			try
			{
				objBundle = JSON.parse(objResponse_a.content);
			}
			catch (objError_a)
			{
				objBundle = null;
			}
			if (!objBundle || !objBundle.settings)
			{
				strError = (objResponse_a && objResponse_a.error) ? objResponse_a.error : 'Not a settings bundle';
			}
			else
			{
				for (strKey in objBundle.settings)
				{
					if (objBundle.settings.hasOwnProperty(strKey))
					{
						setSetting(strKey, objBundle.settings[strKey]);
						intCount++;
					}
				}
			}
			cb_a(strError, intCount);
		});
	}

	// a bundle saved again from the settings as they are now (same name, description and groups)
	function update(objAPI_a, objBundleInfo_a, cb_a)
	{
		save(objAPI_a, objBundleInfo_a.name, objBundleInfo_a.description, objBundleInfo_a.groups, cb_a);
	}

	// a bundle's file deleted from the space (CyborgShell's normal delete)
	function remove(objAPI_a, strFilename_a, cb_a)
	{
		objAPI_a.deleteFile(strFilename_a, function(objResponse_a)
		{
			cb_a((objResponse_a && objResponse_a.error) ? objResponse_a.error : '');
		});
	}

	// ---- single settings, as the shell stores them (JSON)
	function getSetting(strKey_a)
	{
		var strValue = window.localStorage.getItem(m_STRPREFIX + strKey_a);
		var varResult = null;

		if (strValue !== null)
		{
			try
			{
				varResult = JSON.parse(strValue);
			}
			catch (objError_a)
			{
				varResult = strValue;
			}
		}

		return varResult;
	}

	function setSetting(strKey_a, varValue_a)
	{
		window.localStorage.setItem(m_STRPREFIX + strKey_a, JSON.stringify(varValue_a));
	}

	function removeSetting(strKey_a)
	{
		window.localStorage.removeItem(m_STRPREFIX + strKey_a);
	}

	// an AI service's fields as they are now: { flavour: '...', ... } ('' where not set)
	function getService(strService_a)
	{
		var objResult = {};
		var varValue = null;
		var intI = 0;

		for (intI = 0; intI < m_arrServiceFields.length; intI++)
		{
			varValue = getSetting(strService_a + '-' + m_arrServiceFields[intI]);
			objResult[m_arrServiceFields[intI]] = (varValue === null) ? '' : String(varValue);
		}

		return objResult;
	}

	// a service saved: fields with a value are set, empty ones removed (as csconfig's "-")
	function setService(strService_a, objFields_a)
	{
		var intI = 0;
		var strValue = '';

		for (intI = 0; intI < m_arrServiceFields.length; intI++)
		{
			strValue = String(objFields_a[m_arrServiceFields[intI]] || '').trim();
			if (strValue.length > 0)
			{
				setSetting(strService_a + '-' + m_arrServiceFields[intI], strValue);
			}
			else
			{
				removeSetting(strService_a + '-' + m_arrServiceFields[intI]);
			}
		}
	}

	// which service a setting belongs to ('' if it isn't a service field)
	function serviceOf(strKey_a)
	{
		var strResult = '';
		var intI = 0;
		var strSuffix = '';

		for (intI = 0; intI < m_arrServiceFields.length; intI++)
		{
			strSuffix = '-' + m_arrServiceFields[intI];
			if ((strKey_a.length > strSuffix.length) && (strKey_a.substring(strKey_a.length - strSuffix.length) === strSuffix))
			{
				strResult = strKey_a.substring(0, strKey_a.length - strSuffix.length);
			}
		}

		return strResult;
	}

	// ---- everything, as csconfig.json (exactly csconfig's Backup / Deploy format: every config- setting, sorted)
	function allSettingsJSON()
	{
		var objAll = {};
		var arrKeys = [];
		var objSorted = {};
		var strKey = '';
		var strValue = '';
		var intI = 0;

		for (intI = 0; intI < window.localStorage.length; intI++)
		{
			strKey = window.localStorage.key(intI);
			if ((typeof strKey === 'string') && (strKey.indexOf(m_STRPREFIX) === 0))
			{
				strValue = window.localStorage.getItem(strKey);
				try
				{
					objAll[strKey.substring(m_STRPREFIX.length)] = JSON.parse(strValue);
				}
				catch (objError_a)
				{
					objAll[strKey.substring(m_STRPREFIX.length)] = strValue;
				}
			}
		}
		arrKeys = Object.keys(objAll).sort();
		for (intI = 0; intI < arrKeys.length; intI++)
		{
			objSorted[arrKeys[intI]] = objAll[arrKeys[intI]];
		}

		return JSON.stringify(objSorted, null, 2);
	}

	// settings from csconfig-format JSON text onto this machine; gives the count (or -1 if it isn't valid JSON)
	function applySettingsJSON(strJSON_a)
	{
		var objConfig = null;
		var strKey = '';
		var intResult = 0;

		try
		{
			objConfig = JSON.parse(strJSON_a);
		}
		catch (objError_a)
		{
			intResult = -1;
		}
		if (objConfig && (typeof objConfig === 'object'))
		{
			for (strKey in objConfig)
			{
				// an empty keys entry means "no keys in this file", never "delete the keys here"
				if (objConfig.hasOwnProperty(strKey) && !((strKey === m_STRAPIKEYS) && !objConfig[strKey]))
				{
					setSetting(strKey, objConfig[strKey]);
					intResult++;
				}
			}
		}

		return intResult;
	}

	// Backup all: csconfig.json in the space; cb_a(strError)
	function backupAll(objAPI_a, cb_a)
	{
		objAPI_a.saveFile(m_STRFILECONFIG, allSettingsJSON(), function(objResponse_a)
		{
			cb_a((objResponse_a && objResponse_a.error) ? objResponse_a.error : '');
		});
	}

	// Deploy all: csconfig.json from the space onto this machine; cb_a(strError, intCount)
	function deployAll(objAPI_a, cb_a)
	{
		objAPI_a.loadFile(m_STRFILECONFIG, function(objResponse_a)
		{
			var intCount = 0;

			if (objResponse_a && objResponse_a.error)
			{
				cb_a(objResponse_a.error, 0);
			}
			else
			{
				intCount = applySettingsJSON(objResponse_a.content);
				cb_a((intCount < 0) ? 'csconfig.json is not valid JSON' : '', Math.max(0, intCount));
			}
		});
	}

	// ---- the API keys (csapikeys.zoc, stored on the machine as hex, as csconfig does)
	function hasAPIKeys()
	{
		return (getSetting(m_STRAPIKEYS) !== null);
	}

	function deployAPIKeys(objAPI_a, cb_a)
	{
		objAPI_a.loadFile(m_STRFILEAPIKEYS, function(objResponse_a)
		{
			if (objResponse_a && objResponse_a.error)
			{
				cb_a(objResponse_a.error);
			}
			else
			{
				setSetting(m_STRAPIKEYS, objResponse_a.content);
				cb_a('');
			}
		});
	}

	function backupAPIKeys(objAPI_a, cb_a)
	{
		var varKeys = getSetting(m_STRAPIKEYS);

		if (varKeys === null)
		{
			cb_a('There are no API keys on this machine');
		}
		else
		{
			objAPI_a.saveFile(m_STRFILEAPIKEYS, String(varKeys), function(objResponse_a)
			{
				cb_a((objResponse_a && objResponse_a.error) ? objResponse_a.error : '');
			});
		}
	}

	// an uploaded keys file (its bytes) stored as hex
	function storeAPIKeysBytes(arrBytes_a)
	{
		var strHex = '';
		var strByte = '';
		var intI = 0;

		for (intI = 0; intI < arrBytes_a.length; intI++)
		{
			strByte = arrBytes_a[intI].toString(16).toUpperCase();
			strHex += (strByte.length < 2) ? '0' + strByte : strByte;
		}
		setSetting(m_STRAPIKEYS, strHex);

		return arrBytes_a.length;
	}

	// the stored hex back to bytes (for a download of csapikeys.zoc)
	function apiKeysBytes()
	{
		var strHex = String(getSetting(m_STRAPIKEYS) || '');
		var arrBytes = [];
		var intI = 0;

		for (intI = 0; intI + 1 < strHex.length; intI += 2)
		{
			arrBytes.push(parseInt(strHex.substring(intI, intI + 2), 16));
		}

		return arrBytes;
	}

	function removeAPIKeys()
	{
		removeSetting(m_STRAPIKEYS);
	}

	// Clear: everything CyborgShell keeps in this browser (as csconfig's CLEAR); gives how many went
	function clearAll()
	{
		var arrKeys = [];
		var strKey = '';
		var intI = 0;

		for (intI = 0; intI < window.localStorage.length; intI++)
		{
			strKey = window.localStorage.key(intI);
			if ((typeof strKey === 'string') && (strKey.indexOf(m_STRSHELLPREFIX) === 0))
			{
				arrKeys.push(strKey);
			}
		}
		for (intI = 0; intI < arrKeys.length; intI++)
		{
			window.localStorage.removeItem(arrKeys[intI]);
		}

		return arrKeys.length;
	}

	// a file handed to the browser to save (download)
	function download(strFilename_a, varContent_a, strType_a)
	{
		var objBlob = new Blob([varContent_a], { type: strType_a || 'application/octet-stream' });
		var strURL = URL.createObjectURL(objBlob);
		var objLink = document.createElement('a');

		objLink.href = strURL;
		objLink.download = strFilename_a;
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
		setTimeout(function()
		{
			URL.revokeObjectURL(strURL);
		}, 1000);
	}

	return {
		version: 4,
		groups: m_arrGroups,
		serviceFields: m_arrServiceFields,
		apiKeysFile: m_STRFILEAPIKEYS,
		configFile: m_STRFILECONFIG,
		getSetting: getSetting,
		setSetting: setSetting,
		removeSetting: removeSetting,
		getService: getService,
		setService: setService,
		serviceOf: serviceOf,
		allSettingsJSON: allSettingsJSON,
		applySettingsJSON: applySettingsJSON,
		backupAll: backupAll,
		deployAll: deployAll,
		hasAPIKeys: hasAPIKeys,
		deployAPIKeys: deployAPIKeys,
		backupAPIKeys: backupAPIKeys,
		storeAPIKeysBytes: storeAPIKeysBytes,
		apiKeysBytes: apiKeysBytes,
		removeAPIKeys: removeAPIKeys,
		clearAll: clearAll,
		download: download,
		groupOf: groupOf,
		groupCounts: groupCounts,
		currentSettings: currentSettings,
		fileName: fileName,
		make: make,
		save: save,
		list: list,
		deploy: deploy,
		update: update,
		remove: remove
	};
})();
