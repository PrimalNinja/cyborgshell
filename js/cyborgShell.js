// Google Command Status:

// SERVER		LOCAL		GOOGLE

// cmdDir		YES			YES (Drive API, client side; dir / ls / filelist with a pattern)
// cmdProject	-			TODO
// cmdRun		-			TODO
// cmdSaveAll	-			TODO
// cmdSpace		YES			YES
// cmdType		-			YES (type / cat)
// 'startup'	-			TODO
// 'era'		-			YES (era / del / delete)
// 'load'		-			YES
// 'save'		-			YES (new file: multipart create; existing: media update, same id)
// 'rename'		-			YES (rename / ren / mv)
// The Drive space is served at the postJSON seam (driveCommand): every caller of the file commands, including the
// API, gets it without change. Sign-in is Google's token client in the browser (no callback page, no server
// exchange, no secret); the client id comes from inc-jsconfig.php (GOOGLE_CLIENT_ID in inc-env.php). The token
// lasts as Google says; an expired or rejected token asks again on the next command. Scope drive.file: only files
// this app created are seen (the Picker is the way to reach others; not yet). The space is the My Drive/CyborgShell
// folder. dir is formatted by the server ('dirformat') in the current language.

// File properties:

// fn:	filename
// mt:	mimetype
// mte:	editor type
// raw:	raw file (built code)
// rs:	raw file size (approximate, nothing relies on it anyway)
// cd:	editor code (unbuilt code)
// ln:	file that this one is linked to
// pl:	plugin name
// arg:	optional plugin arguments
// fl:	file flavour
// st:	status
// dt:	is the file dirty?
function cyborgShell(strContainer_a, strInput_a, strOutput_a, blnShowStartupText_a)
{
	var m_DEBUGREADY = false;

	// google drive: the Web application client of this site (GOOGLE_CLIENT_ID in inc-env.php, through
	// inc-jsconfig.php); the token comes from Google's token client in the browser, so only the site's origin is
	// registered on it (Authorized JavaScript origins) - no redirect URI, no secret. Empty id = no Drive space.
	var CLIENT_ID = (window.g_objCyborgShellConfig && (typeof window.g_objCyborgShellConfig.googleClientID === 'string')) ? window.g_objCyborgShellConfig.googleClientID : '';
	var SCOPE = 'https://www.googleapis.com/auth/drive.file';

	var m_PARALLELTRANSFORMERS = true;

	var m_COOKIENAME = "csdevicekey";
	var m_COOKIEEXPIRYDAYS = 365;
	var m_ZWTHASH = "#zwt=";				// a link from a related site carries the login in its fragment (never sent to a server)
	var m_ZWTFORHASH = "#zwtfor=";			// a spoke's page asking the hub for the login, with its own address to come back to
	var m_ZWTSTORAGEKEY = "cyborgshell-zwt";	// the single-login token (ZWT) in this browser's storage for this site
	var m_ZWTASKEDKEY = "cyborgshell-zwtasked";	// session storage: this spoke's page has been to the hub once already (no loops)
	var m_ZWTRETURNKEY = "cyborgshell-zwtreturn";	// session storage on the hub: the spoke to go back to once there is a login
	var m_GATEID = "ge-gate";				// a locked-down site's login / sign-up panel (inc-lockdown.php "gate"), in place of the terminal until logged in
	var m_objGateKey = null;				// the key login's gate (inc-keylogin.php, js/lss.js): { pictures: [bytes, bytes], roms, record: { username, signature } }
	var m_blnGatePassword = false;			// the key login's gate switched to name and password (for accounts that have one)
	var m_FILENUMBERWIDTH = 3;
	var m_INDENTTABCOUNT = 1;
	var m_LINENUMBERWIDTH = 7;
	var m_LOCALSTORAGECONFIG = "config-";
	var m_LOCALSTORAGEPREFIX = "cyborgshell-";
	var m_MAXHEXDATALENGTH = 48;
	var m_MAXHISTORY = 50;
	var m_MAXLISTLINES = 1000;
	var m_NEWFILENAME = 'Unnamed File';
	var m_PRINTABLE_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
	var m_XFRM_BLOCKER = 'blocker.xfrm';
	var m_XFRM_NULL = 'null.xfrm';
	
	var m_KEY_ARROWDOWN = 40;
	var m_KEY_ARROWUP = 38;

	// mime types
	var m_MIME_APPBINARY = "application/octet-stream";
	var m_MIME_APPJSON = "application/json";
	var m_MIME_APPPDF = "application/pdf";
	var m_MIME_APPZIP = "application/zip";

	var m_MIME_IMAGEBMP = "image/bmp";
	var m_MIME_IMAGEGIF = "image/gif";
	var m_MIME_IMAGEJPEG = "image/jpeg";
	var m_MIME_IMAGEPNG = "image/png";

	var m_MIME_TEXTBAT = "text/bat";
	var m_MIME_TEXTCSS = "text/css";
	var m_MIME_TEXTCSV = "text/csv";
	var m_MIME_TEXTHTML = "text/html";
	var m_MIME_TEXTJAVASCRIPT = "text/javascript";
	var m_MIME_TEXTPRJ = "application/json";
	var m_MIME_TEXTTRANSFORMER = "text/javascript transformer";
	var m_MIME_TEXTPLAIN = "text/plain";
	
	var m_EDIT_HEX = "hex";
	var m_EDIT_TEXT = "text";

	var m_arrMimeTypes = [
		{ mt: m_MIME_APPBINARY, ext: 'binary', mte: m_EDIT_HEX },
		{ mt: m_MIME_APPBINARY, ext: 'bin', mte: m_EDIT_HEX },
		{ mt: m_MIME_APPBINARY, ext: 'exe', mte: m_EDIT_HEX },
		{ mt: m_MIME_APPBINARY, ext: 'octet-stream', mte: m_EDIT_HEX },
		{ mt: m_MIME_APPJSON, ext: 'json', mte: m_EDIT_TEXT },
		{ mt: m_MIME_APPPDF, ext: 'pdf', mte: m_EDIT_HEX },
		{ mt: m_MIME_APPZIP, ext: 'zip', mte: m_EDIT_HEX },
		
		{ mt: m_MIME_IMAGEBMP, ext: 'bmp', mte: m_EDIT_HEX },
		{ mt: m_MIME_IMAGEGIF, ext: 'gif', mte: m_EDIT_HEX },
		{ mt: m_MIME_IMAGEJPEG, ext: 'jpg', mte: m_EDIT_HEX },
		{ mt: m_MIME_IMAGEPNG, ext: 'png', mte: m_EDIT_HEX },
		
		{ mt: m_MIME_TEXTBAT, ext: 'bat', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTCSS, ext: 'css', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTCSV, ext: 'csv', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTPLAIN, ext: 'hex', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTHTML, ext: 'htm', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTHTML, ext: 'html', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTJAVASCRIPT, ext: 'js', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTPRJ, ext: 'prj', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTTRANSFORMER, ext: 'xfrm', mte: m_EDIT_TEXT },
		{ mt: m_MIME_TEXTPLAIN, ext: 'txt', mte: m_EDIT_TEXT }
	];
	
	// ZOSCII
	var m_arrByteCounts = new Array(256);
	var m_arrByteAddresses = new Array(256);
	var m_arrOffsets = new Array(256);
	var m_binROM = null;

	eval("var m_objThis = this;");
	var m_objContainer = $(strContainer_a);
	var m_objInput = $(strInput_a);
	var m_objOutput = $(strOutput_a);

	var m_blnLoginMode = false;	// special input mode for typing in passwords
	var m_blnPasswordMode = false;
	var m_intInputDepth = 0;	// input mode is > 0, this is required to cater for nested inputs within callbacks 
	var m_strUsername = '';		// related to login command
	var m_cbInput = null;
	var m_intNextDataID = 0;
	var m_DEFAULTMAXPARALLEL = 4;	// AI calls at once by default (local data "maxparallel"), leaving browser connections for file loading and saving
	var m_arrAjaxQueue = [];		// AI calls waiting for a free slot
	var m_intAjaxRunning = 0;		// AI calls under way	// dataid sent with each server request, echoed back in the response's metadata
	var m_strInputDefault = "";
	var m_blnShowStartupText = blnShowStartupText_a;

	var m_intFiles = 2;
	var m_intCurrentFile = 1;
	var m_strProjectName = '';
	var m_strProjectFilename = '';
	
	var m_blnLocalStorageAvailable = hasLocalStorage();
	var m_blnLocalStorageSpace = false;
	var m_blnGoogleSpace = false;
	var m_intGoogleAccessTokenExpiry = 0;
	var m_strGoogleAccessToken = "";
	var m_strAutorun = '';
	var m_strTermsVersion = '';			// the terms version a sign-up quotes back (metadata "terms"), from the terms command
	var m_blnLockdownRan = false;		// a locked-down site's autorun has run for this login
	
	if (m_blnLocalStorageAvailable)
	{
		m_strAutorun = loadLocalData(m_LOCALSTORAGECONFIG + 'autorun');
	}

	// see function createNewFile for attribute info
	var m_arrFiles = [
			createNewFile([], "Run Space", m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0),
			createNewFile([], m_NEWFILENAME, m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0)
		];	
	var m_arrOutput = [];
	
	var m_arrCommandHistory = [];
	var m_intHistoryIndex = -1;
	
	// event transformers
	var m_arrLinkEvents = [];
	
	eval("var m_objG = {};");		// globals
	var m_blnRTL = false;
	eval("m_objG.console = m_objThis;");

	eval("var m_objAPI = new cyborgShell_API(m_objG);");
	// the application registry: built here with the core surfaces, so it is there from page load (the desktop adds the
	// installed applications when it has their list), and the shell registers its own api - once for the page
	registerApplications([]);
	if (getApplicationByCode('SHELL') === null)
	{
		registerAPI({ code: 'SHELL', api: m_objAPI });
	}

	// opened by another tab's createTab(): ?tabid=<id> makes this page a child tab of its opener
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var arrMatch = /[?&]tabid=([^&#]+)/.exec((window.location && window.location.search) ? window.location.search : '');

		if (arrMatch !== null)
		{
			m_objAPI.attachAsChildTab(decodeURIComponent(arrMatch[1]));
		}
	})();

	// utils

	function calculateExpiryTime(intExpiresIn_a) 
	{
		var dteNow = Date.now();
		var intExpiresInMS = intExpiresIn_a * 1000;

		return dteNow + intExpiresInMS;
	}
	
	function after(cb_a, intDelay_a)
	{
		setTimeout(cb_a, intDelay_a);
	}
	
	function afterDOM(cb_a)
	{
		setTimeout(cb_a, 0);
	}

	function appendOutput(str_a, blnForceLTR_a, blnReverseRTL_a, blnDontEscape_a)
	{
		var blnForceLTR = blnForceLTR_a;
		if (blnForceLTR === undefined) { blnForceLTR = false; }
		
		var blnReverseRTL = blnReverseRTL_a;
		if (blnReverseRTL === undefined) { blnReverseRTL = false; }
		
		var blnDontEscape = blnDontEscape_a;
		if (blnDontEscape === undefined) { blnDontEscape = false; }
		
		m_arrOutput.push({
			rtl: m_blnRTL && !blnForceLTR,
			reverse: blnReverseRTL,
			output: str_a,
			dontescape: blnDontEscape
		});
		
		var strHtml = "";
		m_objOutput.html("");
		
		processArray(m_arrOutput, function(objOutput_a)
		{
			var strRTLClass = "";
			if (objOutput_a.rtl)
			{
				strRTLClass = "rtlo";
			}
			
			var strOutput = objOutput_a.output;
			if ((objOutput_a.reverse) && (objOutput_a.rtl))
			{
				strOutput = reverseOutput(strOutput);
			}
			
			if (objOutput_a.dontescape)
			{
				strHtml += '<div class="' + strRTLClass  + '">' + strOutput + '</div>';
			}
			else
			{
				strHtml += '<div class="' + strRTLClass  + '">' + escapeHTML(strOutput) + '</div>';
			}
		});
		
		m_objOutput.html(strHtml);
		scrollContainer();
	}

	function build(arrCode_a, blnIndent_a)
	{
		var intIndent = 0;
		var intIndentOffsetPre = 0;
		var intIndentOffsetPost = 0;
		var strResult = '';

		processArray(arrCode_a, function(objLine_a)
		{
			if (objLine_a && typeof objLine_a.lc === "string") 
			{
				if (strResult.length > 0)
				{
					strResult += '\r\n';
				}

				var strIndent = '';

				intIndentOffsetPre = getIndentOffset(objLine_a.lc, false);
				intIndentOffsetPost = getIndentOffset(objLine_a.lc, true);

				intIndent += intIndentOffsetPre;
				if (intIndent > 0)
				{
					strIndent = new Array(intIndent + 1).join('\t');
				}

				var strLine = '';
				var strLineCode = objLine_a.lc.trim();
				if (strLineCode.length > 0)
				{
					strLine = strIndent + strLineCode;
				}
				strResult += strLine;

				intIndent += intIndentOffsetPost;
			}
		});

		return strResult;
	}
	
	function byteToHex(byByte_a) 
	{
		var intChar = byByte_a.charCodeAt(0);
		var strResult = intChar.toString(16).toUpperCase();
		if (strResult.length < 2)
		{
			strResult = '0' + strResult;
		}
		return strResult;
	}

	function clearInput(strSource_a)
	{
		m_objInput.val('');
	}

	function clearOutput()
	{
		m_arrOutput = [];
		m_objOutput.html('');
	}
	
	function createEmptyFilesUpTo(intFileUpto_a) 
	{
		while (m_intFiles <= intFileUpto_a) 
		{
			m_arrFiles.push(createNewFile([], m_NEWFILENAME, m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0));
			m_intFiles++;
		}
	}
	
	function createNewFile(arrCode_a, strFileName_a, strMimeType_a, strEditor_a, blnDirty_a, objRaw_a, intRawSize_a)
	{
		return {
			fn: strFileName_a,		// filename
			mt: strMimeType_a,		// mimetype
			mte: strEditor_a,		// editor type
			raw: objRaw_a,			// raw file (built code)
			rs: intRawSize_a,		// raw file size (approximate, nothing relies on it anyway)
			cd: arrCode_a,			// editor code (unbuilt code)
			ln: null,				// file that this one is linked to
			pl: '',					// plugin name
			arg: '',				// optional plugin arguments
			fl: '',					// file flavour
			st: '',					// status
			dt: blnDirty_a			// is the file dirty?
		};
	}
	
	function createNewLine(intLineNumber_a, strCode_a)
	{
		return {
					ln: intLineNumber_a,
					lc: strCode_a
				};
	}

	function createProjectTemplate(strProjectName_a, arrInputFilenames_a, strTransformer_a, strArguments_a) 
	{
		var intI;
		var objFile;
		
		strProjectName_a = strProjectName_a.replace(/\s+/g, '-');
		
		var objProject = 
		{
			projectName: strProjectName_a, 
			files: []
		};
		
		var strFilename = '';
		for (intI = 0; intI < arrInputFilenames_a.length; intI++) 
		{
			strFilename = arrInputFilenames_a[intI];
			objProject.files.push(createNewFile([], strFilename, "", "", true, "", 0));
		}
			
		for (intI = 0; intI < arrInputFilenames_a.length; intI++) 
		{
			strFilename = 'output-' + arrInputFilenames_a[intI];
			objFile = createNewFile([], strFilename, m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, true, "", 0);
			objFile.ln = intI + 1;
			objFile.pl = strTransformer_a;
			objFile.arg = strArguments_a;
			
			objProject.files.push(objFile);
		}

		objFile = createNewFile([], strTransformer_a, m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, "", 0);
		objFile.fn = strTransformer_a;
		objFile.mt = "text/javascript transformer";
		objFile.mte = "text";

		objProject.files.push(objFile);

		return objProject;
	}

	function deleteCookie(strCookieName_a)
	{
		document.cookie = strCookieName_a + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
	}

	function endsWith(str_a, strSuffix_a) 
	{
		return str_a.indexOf(strSuffix_a, str_a.length - strSuffix_a.length) !== -1;
	}

	function hasLocalStorage()
	{
		var blnResult = false;
		
		try 
		{
			var strTest = m_LOCALSTORAGEPREFIX + 'test';
			localStorage.setItem(strTest, strTest);
			localStorage.removeItem(strTest);
			blnResult = true;
		} 
		catch(objException_a) 
		{
			blnResult = false;
		}
		
		return blnResult;
	}

	function includes(arr_a, str_a) 
	{
		return arr_a.indexOf(str_a) !== -1;
	}

	function padStart(str_a, intLength_a, strPad_a) 
	{
		var strResult = '';
		var str = str_a.toString();
		var strPad = strPad_a || ' ';
		
		if (str.length >= intLength_a) 
		{
			strResult = str;
		}
		else
		{
			var padLength = intLength_a - str.length;
			var repeatedPad = '';
			
			while (repeatedPad.length < padLength) 
			{
				repeatedPad += strPad;
			}
			
			strResult = repeatedPad.slice(0, padLength) + str;
		}

		return strResult;
	}

	function post(strURL_a, objData_a, cb_a) 
	{
		//appendOutput('POST: Starting request...', false);
		
		var objXHR = new XMLHttpRequest();
		objXHR.open('POST', strURL_a || window.location.href, true);
		objXHR.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');

		objXHR.onload = function() 
		{
			if (objXHR.status >= 200 && objXHR.status < 300) 
			{
				//appendOutput('POST: Success (status ' + objXHR.status + ')', false);
				cb_a(objXHR.responseText);
			} 
			else 
			{
				errorOutput('POST failed: status ' + objXHR.status + ' - ' + objXHR.statusText);
			}
		};

		objXHR.onerror = function() 
		{
			errorOutput('POST: Network error occurred');
		};

		// Convert objData_a object to URL-encoded string
		var arrParams = [];
		for (var strKey in objData_a) 
		{
			if (objData_a.hasOwnProperty(strKey)) 
			{
				arrParams.push(encodeURIComponent(strKey) + '=' + encodeURIComponent(objData_a[strKey]));
			}
		}

		//appendOutput('POST: Sending ' + arrParams.length + ' parameters', false);
		objXHR.send(arrParams.join('&'));
	}

	// JSON request to the server: { "metadata": [{ "name": "", "value": "" }, ...], "command": "", "parameters": [{ "name": "", "value": "" }, ...] }
	// JSON response: { "result": 0, "message": "", "results": [], "metadata": [{ "name": "", "value": "" }, ...] }
	// result 0 = good, 1 = bad, 3 = redirect, 4 = logout, 5 = download; the callback gets the response text in the shape it
	// has always parsed: message, content (results[0]) and each metadata entry (error, actions, rtllanguage, username, devicekey ...)
	function postJSON(strCommand_a, objParameters_a, cb_a)
	{
		// in the drive.google.com space the file commands never reach the server: the Drive API answers them,
		// in the same response shape, so every caller (load, save, dir, type, era, rename, the API) is unchanged
		if (m_blnGoogleSpace && driveHandlesCommand(strCommand_a))
		{
			driveCommand(strCommand_a, objParameters_a, cb_a);
		}
		else
		{
			postJSONServer(strCommand_a, objParameters_a, cb_a);
		}
	}

	function postJSONServer(strCommand_a, objParameters_a, cb_a)
	{
		var arrParameters = [];
		var strName = '';
		var arrMetadata = [{ "name" : "dataid", "value" : 'cs' + m_intNextDataID }];
		var strDeviceKey = getCookie(m_COOKIENAME);

		m_intNextDataID++;

		// the device key goes with every request, so the server can put the login back if its session has expired
		if (strDeviceKey.length > 0)
		{
			arrMetadata.push({ "name" : "devicekey", "value" : strDeviceKey });
		}

		// the single-login token goes too (logout ends it on every related site)
		if (zwtGet().length > 0)
		{
			arrMetadata.push({ "name" : "zwt", "value" : zwtGet() });
		}

		// the terms a sign-up accepted (a locked-down site with terms refuses register without them)
		if (m_strTermsVersion.length > 0)
		{
			arrMetadata.push({ "name" : "terms", "value" : m_strTermsVersion });
		}

		for (strName in objParameters_a)
		{
			if (objParameters_a.hasOwnProperty(strName))
			{
				arrParameters.push({ "name" : strName, "value" : getFormValue(objParameters_a[strName]) });
			}
		}

		postJSONSend({ "metadata" : arrMetadata, "command" : strCommand_a, "parameters" : arrParameters }, cb_a, true);
	}

	// the request on the wire: sealed (js/jsconnect.js) when the server has jsconnect on, else as it is. A sealed reply
	// that does not open, or a reply saying the session is gone, handshakes again and sends the request once more
	function postJSONSend(objRequest_a, cb_a, blnRetry_a)
	{
		var blnSealed = jsconnectEnabled() && jsconnectActive();

		$.ajax(
		{
			type : 'POST',
			url : '',
			data : JSON.stringify(blnSealed ? jsconnectSeal(objRequest_a) : objRequest_a),
			contentType : 'application/json; charset=utf-8',
			dataType : 'text',
			success : function(strResponse_a)
			{
				var strResponse = jsconnectEnabled() ? jsconnectUnseal(strResponse_a) : strResponse_a;
				var objResponse = null;
				var objResult = null;
				var intI = 0;

				if (strResponse === null)
				{
					if (blnRetry_a)
					{
						jsconnectStart(jsconnectStatus, function(blnOk_a, strError_a)
						{
							if (blnOk_a) { postJSONSend(objRequest_a, cb_a, false); } else { errorOutput(strError_a); }
						});
					}
					else
					{
						errorOutput('The secure connection could not be restored.');
					}
				}
				else
				{
					objResponse = JSON.parse(strResponse);
					objResult = { "result" : objResponse.result, "message" : objResponse.message, "content" : '' };

					if (objResponse.results && (objResponse.results.length > 0))
					{
						objResult.content = objResponse.results[0];
					}

					for (intI = 0; intI < (objResponse.metadata || []).length; intI++)
					{
						objResult[objResponse.metadata[intI].name] = objResponse.metadata[intI].value;
					}

					if (objResponse.result === 3)
					{
						window.location.href = objResult.url;
					}
					else
					{
						if (objResponse.result === 5)
						{
							downloadResult(objResult);
						}

						cb_a(JSON.stringify(objResult));
					}
				}
			}
		});
	}

	// a value as $.post's form encoding sent it: text, with null / undefined as '', arrays and objects kept with text inside
	// ---- a locked-down site's gate (inc-lockdown.php "gate"): login and sign-up in a panel over the terminal, driving
	// the login and register commands as typing them would; the terms (the terms command) shown at sign-up and their
	// version quoted back in every request's metadata once accepted. English only, like the rest of the page's own text
	function gateHide()
	{
		$('#' + m_GATEID).remove();
	}

	// ---- the key login's gate (inc-keylogin.php, js/lss.js): two pictures open the login this browser keeps; the
	// signature kept with it is all the server is sent. Register makes a signature from the pictures; a saved
	// signature brings a login to a browser that has none. Buttons that cannot be used yet are dimmed, never hidden
	function gateKeyDownload(strName_a, arrBytes_a)
	{
		var objLink = document.createElement('a');
		var objUrl = window.URL || window.webkitURL;
		var strHref = '';

		if ((typeof Blob === 'function') && objUrl && objUrl.createObjectURL)
		{
			strHref = objUrl.createObjectURL(new Blob([arrBytes_a], { type: 'application/octet-stream' }));
		}
		else
		{
			strHref = 'data:application/octet-stream;base64,' + zbytesToBase64(arrBytes_a);
		}
		objLink.href = strHref;
		objLink.download = strName_a;
		objLink.style.display = 'none';
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
	}

	// a file put in a slot: 0 and 1 the pictures, 2 the saved signature
	function gateKeyFile(intSlot_a, objFile_a)
	{
		var objReader = new FileReader();

		objReader.onload = function()
		{
			var arrBytes = new Uint8Array(objReader.result);

			if (intSlot_a === 2)
			{
				gateKeySignature(arrBytes);
			}
			else
			{
				m_objGateKey.pictures[intSlot_a] = arrBytes;
				$('#' + m_GATEID + ' .ge-gateslot[data-slot="' + intSlot_a + '"] .ge-gateslottext').text(String(objFile_a.name || 'picture'));
				$('#' + m_GATEID + ' .ge-gateslot[data-slot="' + intSlot_a + '"]').addClass('gs-gateslotset');
				gateKeyOpen();
			}
		};
		objReader.onerror = function()
		{
			gateMessage('That file could not be read.', true);
		};
		objReader.readAsArrayBuffer(objFile_a);
	}

	function gateKeyLogin()
	{
		if (m_objGateKey.record !== null)
		{
			gateMessage('Logging in...', false);
			serverCommand('keylogin', zbytesToBase64(m_objGateKey.record.signature), function(objResponse_a)
			{
				if (objResponse_a.error.length > 0)
				{
					gateMessage(objResponse_a.error, true);
				}
				else
				{
					cbLogin(objResponse_a);
				}
			});
		}
	}

	// both pictures in: the login this browser keeps under them, if it keeps one
	function gateKeyOpen()
	{
		var objOpened = null;

		m_objGateKey.roms = null;
		m_objGateKey.record = null;
		if ((m_objGateKey.pictures[0] !== null) && (m_objGateKey.pictures[1] !== null))
		{
			objOpened = lssOpen(m_objGateKey.pictures[0], m_objGateKey.pictures[1]);
			if (objOpened.error.length > 0)
			{
				gateMessage(objOpened.error, true);
			}
			else
			{
				m_objGateKey.roms = objOpened.roms;
				m_objGateKey.record = objOpened.record;
				if (objOpened.record !== null)
				{
					$('#' + m_GATEID + ' .ge-gatekeyuser').val(objOpened.record.username);
					gateMessage('Welcome back, ' + objOpened.record.username + '.', false);
				}
				else
				{
					gateMessage('This browser keeps no login for these pictures. Register, or drop your saved signature.', false);
				}
			}
		}
		gateKeyRefresh();
	}

	// what can be used now: dimmed otherwise
	function gateKeyRefresh()
	{
		var blnRoms = (m_objGateKey.roms !== null);
		var blnRecord = (m_objGateKey.record !== null);

		$('#' + m_GATEID + ' .ge-gatekeylogin').prop('disabled', !blnRecord);
		$('#' + m_GATEID + ' .ge-gatekeyregister').prop('disabled', !(blnRoms && !blnRecord));
		$('#' + m_GATEID + ' .ge-gatekeysave').prop('disabled', !blnRecord);
		$('#' + m_GATEID + ' .ge-gateslot[data-slot="2"]').toggleClass('gs-gatedim ge-gatedim', !(blnRoms && !blnRecord));
		$('#' + m_GATEID + ' .ge-gatekeyuser').prop('readonly', blnRecord);
	}

	function gateKeyRegister()
	{
		var objConfig = keyloginConfig();
		var strUser = String($('#' + m_GATEID + ' .ge-gatekeyuser').val() || '').trim();
		var blnTerms = ($('#' + m_GATEID + ' .ge-gateaccept').length > 0);
		var strVersion = String($('#' + m_GATEID + ' .ge-gateterms').attr('data-version') || '');
		var arrSignature = null;
		var objRoms = m_objGateKey.roms;
		var strError = '';

		if ((objRoms === null) || (m_objGateKey.record !== null)) { strError = 'Two pictures first.'; }
		else if (strUser.length === 0) { strError = 'A login name, please.'; }
		else if (!(/^[A-Za-z0-9_.-]+$/).test(strUser)) { strError = 'The login name is letters, digits, dot, dash and underscore.'; }
		else if (blnTerms && !$('#' + m_GATEID + ' .ge-gateaccept').is(':checked')) { strError = 'Accept the terms and conditions to register.'; }
		else if (blnTerms && (strVersion.length === 0)) { strError = 'The terms have not loaded yet.'; }

		if (strError.length === 0)
		{
			arrSignature = lssSignatureCreate(objRoms, objConfig.signaturebytes);
			if (arrSignature === null) { strError = 'These pictures did not give a signature. Choose others.'; }
		}

		if (strError.length > 0)
		{
			gateMessage(strError, true);
		}
		else
		{
			m_strTermsVersion = strVersion;
			gateMessage('Registering...', false);
			serverCommand('keyregister ' + strUser, zbytesToBase64(arrSignature), function(objResponse_a)
			{
				if (objResponse_a.error.length > 0)
				{
					gateMessage(objResponse_a.error, true);
				}
				else if (!objResponse_a.username)
				{
					gateMessage(String(objResponse_a.message || 'Not registered.'), true);
				}
				else
				{
					// registered: the login kept on this browser under the pictures, the signature offered to save, and in
					lssRecordSave(String(objResponse_a.username), arrSignature, objRoms);
					m_objGateKey.record = { username: String(objResponse_a.username), signature: arrSignature };
					gateKeyRefresh();
					gateKeySave();
					gateKeyLogin();
				}
			});
		}
	}

	// the signature saved to a file of the member's choosing: their login on a browser that does not have it
	function gateKeySave()
	{
		if (m_objGateKey.record !== null)
		{
			gateKeyDownload(m_objGateKey.record.username + '.signature', m_objGateKey.record.signature);
		}
	}

	function gateKeyShow()
	{
		var objConfig = keyloginConfig();
		var blnTerms = lockdownTerms();
		var strHTML = '';
		var strSlot = '<input class="ge-gateslotfile" type="file" style="display: none;" ';

		if ($('#' + m_GATEID).length === 0)
		{
			m_objGateKey = { pictures: [null, null], roms: null, record: null };
			strHTML += '<div id="' + m_GATEID + '" class="gs-gate">';
			strHTML += '<div class="gs-gatepanel">';
			strHTML += '<div class="gs-gatetitle">' + escapeHTML(document.title || 'CyborgShell') + '</div>';
			strHTML += '<div class="ge-gatekey gs-gatepage">';
			strHTML += '<div class="gs-gateslots">';
			strHTML += '<div class="ge-gateslot gs-gateslot" data-slot="0"><span class="ge-gateslottext">Picture 1: drop a JPEG here, or click</span>' + strSlot + 'accept=".jpg,.jpeg,image/jpeg" /></div>';
			strHTML += '<div class="ge-gateslot gs-gateslot" data-slot="1"><span class="ge-gateslottext">Picture 2: drop a JPEG here, or click</span>' + strSlot + 'accept=".jpg,.jpeg,image/jpeg" /></div>';
			strHTML += '</div>';
			strHTML += '<input class="ge-gatekeyuser gs-gateinput" type="text" placeholder="Login name (letters and digits)" autocomplete="off" />';
			strHTML += '<div class="ge-gateslot gs-gateslot gs-gatedim ge-gatedim" data-slot="2"><span class="ge-gateslottext">Saved signature: drop the file here, or click</span>' + strSlot + '/></div>';
			if (blnTerms) { strHTML += '<div class="ge-gateterms gs-gateterms">Loading the terms and conditions...</div><label class="gs-gateaccept"><input class="ge-gateaccept" type="checkbox" /> I have read and accept the terms and conditions</label>'; }
			strHTML += '<div class="gs-gatebuttons ge-gatebuttons">';
			strHTML += '<button class="ge-gatekeylogin gs-gatebutton" disabled>Log in</button>';
			strHTML += '<button class="ge-gatekeyregister gs-gatebutton" disabled>Register</button>';
			strHTML += '<button class="ge-gatekeysave gs-gatebutton" disabled>Save signature</button>';
			if (objConfig.passwordlogin === true) { strHTML += '<button class="ge-gatekeypassword gs-gatebutton">Password</button>'; }
			strHTML += '</div>';
			strHTML += '<div class="gs-gatehint">Your two pictures are your keys. Use the original files, unchanged; they never leave this computer. On a shared computer keep them on a USB stick.</div>';
			strHTML += '</div>';
			strHTML += '<div class="ge-gatemessage gs-gatemessage"></div>';
			strHTML += '</div></div>';
			m_objContainer.parent().append(strHTML);

			// a file dropped beside a slot must not replace the page
			$('#' + m_GATEID).on('dragover drop', function(objEvent_a) { objEvent_a.preventDefault(); });
			$('#' + m_GATEID + ' .ge-gateslot').on('click', function(objEvent_a)
			{
				if (!$(this).hasClass('ge-gatedim') && !$(objEvent_a.target).hasClass('ge-gateslotfile'))
				{
					$(this).find('.ge-gateslotfile').trigger('click');
				}
			});
			$('#' + m_GATEID + ' .ge-gateslot').on('drop', function(objEvent_a)
			{
				var objTransfer = objEvent_a.originalEvent ? objEvent_a.originalEvent.dataTransfer : null;

				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
				if (!$(this).hasClass('ge-gatedim') && objTransfer && objTransfer.files && (objTransfer.files.length > 0))
				{
					gateKeyFile(parseInt($(this).attr('data-slot'), 10), objTransfer.files[0]);
				}
			});
			$('#' + m_GATEID + ' .ge-gateslotfile').on('change', function()
			{
				if (this.files && (this.files.length > 0))
				{
					gateKeyFile(parseInt($(this).closest('.ge-gateslot').attr('data-slot'), 10), this.files[0]);
				}
				this.value = '';
			});
			$('#' + m_GATEID + ' .ge-gatekeylogin').on('click', gateKeyLogin);
			$('#' + m_GATEID + ' .ge-gatekeyregister').on('click', gateKeyRegister);
			$('#' + m_GATEID + ' .ge-gatekeysave').on('click', gateKeySave);
			$('#' + m_GATEID + ' .ge-gatekeypassword').on('click', function()
			{
				m_blnGatePassword = true;
				gateHide();
				gateShow();
			});
			$('#' + m_GATEID + ' .ge-gatekeyuser').on('keydown', function(objEvent_a)
			{
				if (objEvent_a.keyCode === 13)
				{
					if (m_objGateKey.record !== null) { gateKeyLogin(); } else { gateKeyRegister(); }
				}
			});

			if (blnTerms)
			{
				handleServerCommands('terms', 0, function(objResponse_a)
				{
					if (objResponse_a.error.length === 0)
					{
						$('#' + m_GATEID + ' .ge-gateterms').text(String(objResponse_a.content || ''));
						$('#' + m_GATEID + ' .ge-gateterms').attr('data-version', String(objResponse_a.version || ''));
					}
					else
					{
						$('#' + m_GATEID + ' .ge-gateterms').text(objResponse_a.error);
					}
				}, true, true, true);
			}
			gateKeyRefresh();
		}
	}

	// a saved signature dropped in: the server says whose it is, and the login is kept on this browser under the pictures
	function gateKeySignature(arrBytes_a)
	{
		var objConfig = keyloginConfig();
		var objRoms = m_objGateKey.roms;

		if ((objRoms === null) || (m_objGateKey.record !== null))
		{
			gateMessage('Two pictures first.', true);
		}
		else if (arrBytes_a.length !== objConfig.signaturebytes)
		{
			gateMessage('That file is not a signature.', true);
		}
		else
		{
			gateMessage('Checking the signature...', false);
			serverCommand('keyverify', zbytesToBase64(arrBytes_a), function(objResponse_a)
			{
				if ((objResponse_a.error.length > 0) || !objResponse_a.username)
				{
					gateMessage(objResponse_a.error || 'That signature is not recognised.', true);
				}
				else
				{
					lssRecordSave(String(objResponse_a.username), arrBytes_a, objRoms);
					m_objGateKey.record = { username: String(objResponse_a.username), signature: arrBytes_a };
					$('#' + m_GATEID + ' .ge-gatekeyuser').val(m_objGateKey.record.username);
					gateMessage('The signature is ' + m_objGateKey.record.username + "'s. This browser keeps it under your pictures now: log in.", false);
					gateKeyRefresh();
				}
			});
		}
	}

	function gateMessage(strText_a, blnError_a)
	{
		var objMessage = $('#' + m_GATEID + ' .ge-gatemessage');
		objMessage.text(strText_a);
		objMessage.css('color', blnError_a ? '#ff6b6b' : '#00E5FF');
	}

	function gateShow()
	{
		var blnPasswords = !(window.g_objCyborgShellConfig && (window.g_objCyborgShellConfig.nopasswords === true));
		var blnTerms = lockdownTerms();
		var blnKeys = keyloginEnabled();
		var strHTML = '';

		if (blnKeys && !m_blnGatePassword)
		{
			gateKeyShow();
		}
		else if ($('#' + m_GATEID).length === 0)
		{
			strHTML += '<div id="' + m_GATEID + '" class="gs-gate">';
			strHTML += '<div class="gs-gatepanel">';
			strHTML += '<div class="gs-gatetitle">' + escapeHTML(document.title || 'CyborgShell') + '</div>';
			if (blnKeys)
			{
				// the key login's gate, switched to name and password: no sign-up here (accounts are made with pictures)
				strHTML += '<div class="gs-gatetabs"><span class="gs-gatetab gs-gatetabon">Password log in</span><span class="ge-gatekeyback gs-gatetab">Pictures</span></div>';
			}
			else
			{
				strHTML += '<div class="gs-gatetabs"><span class="ge-gatetab gs-gatetab gs-gatetabon" data-tab="login">Log in</span><span class="ge-gatetab gs-gatetab" data-tab="signup">Sign up</span></div>';
			}
			strHTML += '<div class="ge-gatelogin gs-gatepage">';
			strHTML += '<input class="ge-gateuser gs-gateinput" type="text" placeholder="Login name" autocomplete="username" />';
			if (blnPasswords) { strHTML += '<input class="ge-gatepass gs-gateinput" type="password" placeholder="Password" autocomplete="current-password" />'; }
			strHTML += '<button class="ge-gateloginbutton gs-gatebutton">Log in</button>';
			strHTML += '</div>';
			strHTML += '<div class="ge-gatesignup gs-gatepage" style="display: none;">';
			strHTML += '<input class="ge-gatenewuser gs-gateinput" type="text" placeholder="Login name (letters and digits)" autocomplete="username" />';
			strHTML += '<input class="ge-gatenewalias gs-gateinput" type="text" placeholder="Display name" />';
			if (blnPasswords) { strHTML += '<input class="ge-gatenewpass gs-gateinput" type="password" placeholder="Password" autocomplete="new-password" /><input class="ge-gatenewpass2 gs-gateinput" type="password" placeholder="Password again" autocomplete="new-password" />'; }
			if (blnTerms) { strHTML += '<div class="ge-gateterms gs-gateterms">Loading the terms and conditions...</div><label class="gs-gateaccept"><input class="ge-gateaccept" type="checkbox" /> I have read and accept the terms and conditions</label>'; }
			strHTML += '<button class="ge-gatesignupbutton gs-gatebutton">Sign up</button>';
			strHTML += '</div>';
			strHTML += '<div class="ge-gatemessage gs-gatemessage"></div>';
			strHTML += '</div></div>';
			m_objContainer.parent().append(strHTML);

			$('#' + m_GATEID + ' .ge-gatetab').on('click', function()
			{
				var strTab = String($(this).attr('data-tab'));
				$('#' + m_GATEID + ' .ge-gatetab').removeClass('gs-gatetabon');
				$(this).addClass('gs-gatetabon');
				$('#' + m_GATEID + ' .ge-gatelogin').toggle(strTab === 'login');
				$('#' + m_GATEID + ' .ge-gatesignup').toggle(strTab === 'signup');
				gateMessage('', false);
			});
			$('#' + m_GATEID + ' .ge-gatekeyback').on('click', function()
			{
				m_blnGatePassword = false;
				gateHide();
				gateShow();
			});
			$('#' + m_GATEID + ' .ge-gateloginbutton').on('click', gateLogin);
			$('#' + m_GATEID + ' .ge-gatesignupbutton').on('click', gateSignup);
			$('#' + m_GATEID + ' .ge-gatelogin input').on('keydown', function(objEvent_a) { if (objEvent_a.keyCode === 13) { gateLogin(); } });
			$('#' + m_GATEID + ' .ge-gatesignup input').on('keydown', function(objEvent_a) { if ((objEvent_a.keyCode === 13) && (objEvent_a.target.type !== 'checkbox')) { gateSignup(); } });

			if (blnTerms)
			{
				handleServerCommands('terms', 0, function(objResponse_a)
				{
					if (objResponse_a.error.length === 0)
					{
						$('#' + m_GATEID + ' .ge-gateterms').text(String(objResponse_a.content || ''));
						$('#' + m_GATEID + ' .ge-gateterms').attr('data-version', String(objResponse_a.version || ''));
					}
					else
					{
						$('#' + m_GATEID + ' .ge-gateterms').text(objResponse_a.error);
					}
				}, true, true, true);
			}
			$('#' + m_GATEID + ' .ge-gateuser').focus();
		}
	}

	function gateLogin()
	{
		var strUser = String($('#' + m_GATEID + ' .ge-gateuser').val() || '').trim();
		var strPass = String($('#' + m_GATEID + ' .ge-gatepass').val() || '').trim();
		var blnPasswords = ($('#' + m_GATEID + ' .ge-gatepass').length > 0);

		if ((strUser.length === 0) || (blnPasswords && (strPass.length === 0)))
		{
			gateMessage('Login name and password, please.', true);
		}
		else
		{
			gateMessage('Logging in...', false);
			handleServerCommands('login ' + strUser + ' ' + (blnPasswords ? strPass : '-'), 0, function(objResponse_a)
			{
				if (objResponse_a.error.length > 0)
				{
					gateMessage(objResponse_a.error, true);
				}
				else
				{
					cbLogin(objResponse_a);
				}
			}, true, true, true);
		}
	}

	function gateSignup()
	{
		var strUser = String($('#' + m_GATEID + ' .ge-gatenewuser').val() || '').trim();
		var strAlias = String($('#' + m_GATEID + ' .ge-gatenewalias').val() || '').trim();
		var strPass = String($('#' + m_GATEID + ' .ge-gatenewpass').val() || '').trim();
		var strPass2 = String($('#' + m_GATEID + ' .ge-gatenewpass2').val() || '').trim();
		var blnPasswords = ($('#' + m_GATEID + ' .ge-gatenewpass').length > 0);
		var blnTerms = ($('#' + m_GATEID + ' .ge-gateaccept').length > 0);
		var strVersion = String($('#' + m_GATEID + ' .ge-gateterms').attr('data-version') || '');
		var strError = '';

		if (strUser.length === 0) { strError = 'A login name, please.'; }
		else if (!(/^[A-Za-z0-9_.-]+$/).test(strUser)) { strError = 'The login name is letters, digits, dot, dash and underscore.'; }
		else if (/\s/.test(strAlias)) { strError = 'The display name has no spaces (it is used as a word).'; }
		else if (blnPasswords && (strPass.length < 8)) { strError = 'A password of at least 8 characters, please.'; }
		else if (blnPasswords && (strPass !== strPass2)) { strError = 'The passwords differ.'; }
		else if (blnTerms && !$('#' + m_GATEID + ' .ge-gateaccept').is(':checked')) { strError = 'Accept the terms and conditions to sign up.'; }
		else if (blnTerms && (strVersion.length === 0)) { strError = 'The terms have not loaded yet.'; }

		if (strError.length > 0)
		{
			gateMessage(strError, true);
		}
		else
		{
			m_strTermsVersion = strVersion;
			gateMessage('Signing up...', false);
			handleServerCommands('register ' + strUser + ' ' + (blnPasswords ? strPass : '-') + ' ' + (strAlias.length > 0 ? strAlias : strUser), 0, function(objResponse_a)
			{
				if (objResponse_a.error.length > 0)
				{
					gateMessage(objResponse_a.error, true);
				}
				else if (objResponse_a.message && (objResponse_a.message.indexOf('Blocked') === 0))
				{
					gateMessage(objResponse_a.message, true);
				}
				else
				{
					// the account exists: in with it
					handleServerCommands('login ' + strUser + ' ' + (blnPasswords ? strPass : '-'), 0, function(objLogin_a)
					{
						if (objLogin_a.error.length > 0) { gateMessage(objLogin_a.error, true); }
						else { cbLogin(objLogin_a); }
					}, true, true, true);
				}
			}, true, true, true);
		}
	}

	function getFormValue(var_a)
	{
		var varResult = '';
		var strKey = '';
		var intI = 0;

		if (Array.isArray(var_a))
		{
			varResult = [];
			for (intI = 0; intI < var_a.length; intI++)
			{
				varResult.push(getFormValue(var_a[intI]));
			}
		}
		else if ((var_a !== null) && (typeof var_a === 'object'))
		{
			varResult = {};
			for (strKey in var_a)
			{
				if (var_a.hasOwnProperty(strKey))
				{
					varResult[strKey] = getFormValue(var_a[strKey]);
				}
			}
		}
		else if ((var_a !== null) && (var_a !== undefined))
		{
			varResult = String(var_a);
		}

		return varResult;
	}

	// result 5: results[0] saved as metadata "filename" (optional "mimetype")
	function downloadResult(objResult_a)
	{
		var objBlob = new Blob([String(objResult_a.content)], { type : (objResult_a.mimetype || 'application/octet-stream') });
		var objLink = document.createElement('a');

		objLink.href = window.URL.createObjectURL(objBlob);
		objLink.download = objResult_a.filename || 'download';
		document.body.appendChild(objLink);
		objLink.click();
		document.body.removeChild(objLink);
		window.URL.revokeObjectURL(objLink.href);
	}

	function startsWith(str_a, strPrefix_a) 
	{
		return str_a.indexOf(strPrefix_a) === 0;
	}

	// command support
	function editLine(intLineNumber_a)
	{
		var intLineIndex = findLine(m_arrFiles[m_intCurrentFile].cd, intLineNumber_a);

		if (intLineIndex >= 0)
		{
			var strLineCode = intLineNumber_a + ' ' + m_arrFiles[m_intCurrentFile].cd[intLineIndex].lc.replace(/[ \r\n]+$/, '');
			m_arrFiles[m_intCurrentFile].dt = true;
			afterDOM(function() 
			{ 
				scrollContainer();
				m_objInput.val(strLineCode); 
			});
		}
		else
		{
			errorOutput("Line number out of range.");
		}
	}

	function errorOutput(strError_a)
	{
		appendOutput(strError_a, false, true);
	}
	
	function escapeHTML(str_a) 
	{
		var strResult = str_a;
		
		strResult = str_replace(strResult, "&", "&amp;");
		strResult = str_replace(strResult, "<", "&lt;");
		strResult = str_replace(strResult, ">", "&gt;");
		strResult = str_replace(strResult, '"', "&quot;");
		strResult = str_replace(strResult, "'", "&#39;");
		
		return strResult;
	}
	
	function findEventByName(strEventName_a)
	{
		var intResult = -1;
		
		for (var intI = 0; intI < m_arrLinkEvents.length; intI++)
		{
			if (m_arrLinkEvents[intI].eventname === strEventName_a)
			{
				intResult = intI;
				break;
			}
		}
		
		return intResult;
	}

	function findFileByName(strFileName_a)
	{
		var intResult = -1;
		
		for (intI = 0; intI < m_arrFiles.length; intI++)
		{
			if (m_arrFiles[intI].fn === strFileName_a)
			{
				intResult = intI;
				break;
			}
		}
		
		return intResult;
	}

	function findLine(arrCode_a, intLineNumber_a)
	{
		var intResult = -1; // index of line number within the array, return -1 for not found
		var intIndex = 0;

		processArray(arrCode_a, function(objLine_a)
		{
			if (objLine_a.ln === intLineNumber_a)
			{
				intResult = intIndex;
				//return true;
			}

			intIndex++;
		});

		return intResult;
	}

	function executePlugin(intPluginFileIndex_a, arrSources_a, objTarget_a, cb_a)
	{
		var arrSources;
		var intI;
		var objSource;
		
		// Ensure arrSources_a is an array
		if (Array.isArray(arrSources_a))
		{
			arrSources = arrSources_a;
		}
		else
		{
			arrSources = [arrSources_a];
		}
		
		function cb(objResult_a)
		{
			console.log('start of internal callback');
			if (objResult_a.cd)
			{
				if ((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT))
				{
					if (objResult_a.mte !== objTarget_a.mte)
					{
						// change mte and a new default mimetype
						objTarget_a.mte = objResult_a.mte;
						if (objResult_a.mt !== undefined && objResult_a.mt !== null)
						{
							objTarget_a.mt = objResult_a.mt;
						}
						else
						{
							if (objTarget_a.mte === m_EDIT_HEX)
							{
								objTarget_a.mt = m_MIME_APPBINARY;
							}
							else
							{
								objTarget_a.mt = m_MIME_TEXTPLAIN;
							}
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.cd = objResult_a.cd;
				objTarget_a.raw = build(objResult_a.cd);
				objTarget_a.rs = objTarget_a.raw.length;
			}
			else if (objResult_a.raw)
			{
				if ((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT))
				{
					if (objResult_a.mte !== objTarget_a.mte)
					{
						// change mte and a new default mimetype
						objTarget_a.mte = objResult_a.mte;
						if (objResult_a.mt !== undefined && objResult_a.mt !== null)
						{
							objTarget_a.mt = objResult_a.mt;
						}
						else
						{
							if (objTarget_a.mte === m_EDIT_HEX)
							{
								objTarget_a.mt = m_MIME_APPBINARY;
							}
							else
							{
								objTarget_a.mt = m_MIME_TEXTPLAIN;
							}
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.raw = objResult_a.raw;
				objTarget_a.rs = objResult_a.raw.length;
				objTarget_a.cd = unbuild(objResult_a.raw, objResult_a.mte);
			}
			else
			{
				objTarget_a.raw = '';
				objTarget_a.cd = [];
				objTarget_a.rs = 0;
			}
			
			if (objResult_a.message && objResult_a.message.length > 0)
			{
				appendOutput(objResult_a.message, false, true);
			}
			
			if (objResult_a.error && objResult_a.error.length > 0)
			{
				errorOutput(objResult_a.error);
			}
			console.log('set dirty flag');
			objTarget_a.dt = true;
			
			if (m_objThis.isFunction(cb_a))
			{
				console.log('end of executePlugin about to callback');
				cb_a();
			}
		}

		try
		{
			var strPluginCode = build(m_arrFiles[intPluginFileIndex_a].cd, m_EDIT_TEXT);
			var strFunctionName = m_arrFiles[intPluginFileIndex_a].fn.replace('.xfrm', '_xfrm');

			eval('system_api = {};');
			
			// Build system_api for multiple sources
			if (arrSources.length === 1)
			{
				// Single source (backwards compatibility)
				objSource = arrSources[0];
				system_api.sfn = objSource.fn;
				system_api.smt = objSource.mt;
				system_api.smte = objSource.mte;
				system_api.tfn = objTarget_a.fn;
				
				system_api.cd = objSource.cd;
				if (objSource.mte === m_EDIT_HEX)
				{
					system_api.raw = objSource.raw;
				}
				else
				{
					system_api.raw = build(objSource.cd);
				}
			}
			else
			{
				// Multiple sources - new API structure
				system_api.sources = [];
				for (intI = 0; intI < arrSources.length; intI++)
				{
					objSource = arrSources[intI];
					var objSourceData = {
						fn: objSource.fn,
						mt: objSource.mt,
						mte: objSource.mte,
						cd: objSource.cd
					};
					
					if (objSource.mte === m_EDIT_HEX)
					{
						objSourceData.raw = objSource.raw;
					}
					else
					{
						objSourceData.raw = build(objSource.cd);
					}
					
					system_api.sources.push(objSourceData);
				}
				
				// Also provide backwards compatibility fields from first source
				system_api.sfn = arrSources[0].fn;
				system_api.smt = arrSources[0].mt;
				system_api.smte = arrSources[0].mte;
				system_api.tfn = objTarget_a.fn;
				
				system_api.cd = arrSources[0].cd;
				if (arrSources[0].mte === m_EDIT_HEX)
				{
					system_api.raw = arrSources[0].raw;
				}
				else
				{
					system_api.raw = build(arrSources[0].cd);
				}
			}
			
			system_api.arg = objTarget_a.arg;
			system_api.cb = cb;

			// accessed via array: system_api.sfn, system_api.smt, system_api.smte, system_api.tfn, system_api.raw, system_api.cd
			var strCode = '(function(api, globals){' + strPluginCode + '; ' + strFunctionName + '(api, globals, system_api, system_api.arg, system_api.cb); })(m_objAPI, m_objG);';
			console.log('about to eval plugin which has an internal callback');
			eval(strCode);
		}
		catch (objException_a)
		{
			console.log('eval plugin exception, end of executePlugin about to callback');
			errorOutput("Plugin error: " + objException_a.message);
			
			// Fallback: concatenate all sources
			var strFallback = '';
			for (intI = 0; intI < arrSources.length; intI++)
			{
				if (intI > 0)
				{
					strFallback += '\n';
				}
				strFallback += build(arrSources[intI].cd);
			}
			objTarget_a.cd = unbuild(strFallback, arrSources[0].mte);
			objTarget_a.rs = strFallback.length;
			
			if (m_objThis.isFunction(cb_a))
			{
				cb_a();
			}
		}
	}

	function OLD_executePlugin(intPluginFileIndex_a, objSource_a, objTarget_a, cb_a)
	{
		function cb(objResult_a)
		{
console.log('start of internal callback');
			if (objResult_a.cd)
			{
				if (((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT)) && objResult_a.mte !== objTarget_a.mte)
				{
					// change mte and a new default mimetype
					objTarget_a.mte = objResult_a.mte;
					if (objResult_a.mt !== undefined && objResult_a.mt !== null)
					{
						objTarget_a.mt = objResult_a.mt;
					}
					else
					{
						if (objTarget_a.mte === m_EDIT_HEX)
						{
							objTarget_a.mt = m_MIME_APPBINARY;
						}
						else
						{
							objTarget_a.mt = m_MIME_TEXTPLAIN;
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.cd = objResult_a.cd;
				objTarget_a.raw = build(objResult_a.cd);
				objTarget_a.rs = objTarget_a.raw.length;
			}
			else if (objResult_a.raw)
			{
				if (((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT)) && objResult_a.mte !== objTarget_a.mte)
				{
					// change mte and a new default mimetype
					objTarget_a.mte = objResult_a.mte;
					if (objResult_a.mt !== undefined && objResult_a.mt !== null)
					{
						objTarget_a.mt = objResult_a.mt;
					}
					else
					{
						if (objTarget_a.mte === m_EDIT_HEX)
						{
							objTarget_a.mt = m_MIME_APPBINARY;
						}
						else
						{
							objTarget_a.mt = m_MIME_TEXTPLAIN;
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.raw = objResult_a.raw;
				objTarget_a.rs = objResult_a.raw.length;
				objTarget_a.cd = unbuild(objResult_a.raw, objResult_a.mte);
			}
			else
			{
				//var strFallback = build(objSource_a.cd);
				objTarget_a.raw = '';
				objTarget_a.cd = []; //unbuild(strFallback, objSource_a.mte);
				objTarget_a.rs = 0; //strFallback.length;
			}
			
			if (objResult_a.message && objResult_a.message.length > 0)
			{
				appendOutput(objResult_a.message, false, true);
			}
			
			if (objResult_a.error && objResult_a.error.length > 0)
			{
				errorOutput(objResult_a.error);
			}
console.log('set dirty flag');			
			objTarget_a.dt = true;
			
			if (m_objThis.isFunction(cb_a))
			{
console.log('end of executePlugin about to callback');
				cb_a();
			}
		}

		try
		{
			var strPluginCode = build(m_arrFiles[intPluginFileIndex_a].cd, m_EDIT_TEXT);
			var strFunctionName = m_arrFiles[intPluginFileIndex_a].fn.replace('.xfrm', '_xfrm');

			eval('system_api = {};');
			system_api.sfn = objSource_a.fn;
			system_api.smt = objSource_a.mt;
			system_api.smte = objSource_a.mte;
			system_api.tfn = objTarget_a.fn;
			if (objSource_a.mte === m_EDIT_HEX)
			{
				system_api.raw = objSource_a.raw;
			}
			else
			{
				system_api.raw = build(objSource_a.cd);
			}
			system_api.cd = objSource_a.cd;
			system_api.cb = cb;
			system_api.arg = objTarget_a.arg;
			
			var strCode = '(function(api, globals){' + strPluginCode + '; ' + strFunctionName + '(api, globals, system_api.sfn, system_api.smt, system_api.smte, system_api.tfn, system_api.raw, system_api.cd, system_api.arg, system_api.cb); })(m_objAPI, m_objG);';

console.log('about to eval plugin which has an internal callback');

			eval(strCode);
		}
		catch (objException_a)
		{
console.log('eval plugin exception, end of executePlugin about to callback');
			errorOutput(objException_a.message);
			var strFallback = build(objSource_a.cd);
			objTarget_a.cd = unbuild(strFallback, objSource_a.mte);
			objTarget_a.rs = strFallback.length;
			
			if (m_objThis.isFunction(cb_a))
			{
				cb_a();
			}
		}
	}

	function WRONG_executePlugin(intPluginFileIndex_a, arrSources_a, objTarget_a, cb_a)
	{
		var arrSources;
		var objSource;
		
		// Ensure arrSources_a is an array
		if (Array.isArray(arrSources_a))
		{
			arrSources = arrSources_a;
		}
		else
		{
			arrSources = [arrSources_a].sort(); // this should really preserve original order
		}
		
		function cb(objResult_a)
		{
			console.log('start of internal callback');
			if (objResult_a.cd)
			{
				if ((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT))
				{
					if (objResult_a.mte !== objTarget_a.mte)
					{
						// change mte and a new default mimetype
						objTarget_a.mte = objResult_a.mte;
						if (objResult_a.mt !== undefined && objResult_a.mt !== null)
						{
							objTarget_a.mt = objResult_a.mt;
						}
						else
						{
							if (objTarget_a.mte === m_EDIT_HEX)
							{
								objTarget_a.mt = m_MIME_APPBINARY;
							}
							else
							{
								objTarget_a.mt = m_MIME_TEXTPLAIN;
							}
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.cd = objResult_a.cd;
				objTarget_a.raw = build(objResult_a.cd);
				objTarget_a.rs = objTarget_a.raw.length;
			}
			else if (objResult_a.raw)
			{
				if ((objResult_a.mte === m_EDIT_HEX) || (objResult_a.mte === m_EDIT_TEXT))
				{
					if (objResult_a.mte !== objTarget_a.mte)
					{
						// change mte and a new default mimetype
						objTarget_a.mte = objResult_a.mte;
						if (objResult_a.mt !== undefined && objResult_a.mt !== null)
						{
							objTarget_a.mt = objResult_a.mt;
						}
						else
						{
							if (objTarget_a.mte === m_EDIT_HEX)
							{
								objTarget_a.mt = m_MIME_APPBINARY;
							}
							else
							{
								objTarget_a.mt = m_MIME_TEXTPLAIN;
							}
						}
					}
				}
				else
				{
					if (objResult_a.mt !== undefined && objResult_a.mt !== null && objResult_a.mt !== objTarget_a.mt)
					{
						objTarget_a.mt = objResult_a.mt;
					}
				}

				objTarget_a.raw = objResult_a.raw;
				objTarget_a.rs = objResult_a.raw.length;
				objTarget_a.cd = unbuild(objResult_a.raw, objResult_a.mte);
			}
			else
			{
				objTarget_a.raw = '';
				objTarget_a.cd = [];
				objTarget_a.rs = 0;
			}
			
			if (objResult_a.message && objResult_a.message.length > 0)
			{
				appendOutput(objResult_a.message, false, true);
			}
			
			if (objResult_a.error && objResult_a.error.length > 0)
			{
				errorOutput(objResult_a.error);
			}
			console.log('set dirty flag');
			objTarget_a.dt = true;
			
			if (m_objThis.isFunction(cb_a))
			{
				console.log('end of executePlugin about to callback');
				cb_a();
			}
		}

		try
		{
			var strPluginCode = build(m_arrFiles[intPluginFileIndex_a].cd, m_EDIT_TEXT);
			var strFunctionName = m_arrFiles[intPluginFileIndex_a].fn.replace('.xfrm', '_xfrm');

			eval('system_api = {};');
			
			// Build system_api for multiple sources
			if (arrSources.length === 1)
			{
				// Single source (backwards compatibility)
				objSource = arrSources[0];
				system_api.sfn = objSource.fn;
				system_api.smt = objSource.mt;
				system_api.smte = objSource.mte;
				system_api.tfn = objTarget_a.fn;
				
				if (objSource.mte === m_EDIT_HEX)
				{
					system_api.raw = objSource.raw;
				}
				else
				{
					system_api.cd = build(objSource.cd);
				}
			}
			else
			{
				// Multiple sources - new API structure
				system_api.sources = [];
				for (intI = 0; intI < arrSources.length; intI++)
				{
					objSource = arrSources[intI];
					var objSourceData = {
						fn: objSource.fn,
						mt: objSource.mt,
						mte: objSource.mte
					};
					
					if (objSource.mte === m_EDIT_HEX)
					{
						objSourceData.raw = objSource.raw;
					}
					else
					{
						objSourceData.cd = build(objSource.cd);
					}
					
					system_api.sources.push(objSourceData);
				}
				
				// Also provide backwards compatibility fields from first source
				system_api.sfn = arrSources[0].fn;
				system_api.smt = arrSources[0].mt;
				system_api.smte = arrSources[0].mte;
				if (arrSources[0].mte === m_EDIT_HEX)
				{
					system_api.raw = arrSources[0].raw;
				}
				else
				{
					system_api.cd = build(arrSources[0].cd);
				}
				
				system_api.tfn = objTarget_a.fn;
			}
			
			system_api.arg = objTarget_a.arg;
			system_api.cb = cb;

			// accessed via array: system_api.sfn, system_api.smt, system_api.smte, system_api.tfn, system_api.raw, system_api.cd
			var strCode = '(function(api, globals){' + strPluginCode + '; ' + strFunctionName + '(api, globals, system_api, system_api.arg, system_api.cb); })(m_objAPI, m_objG);';
			eval(strCode);
		}
		catch (objException_a)
		{
			errorOutput("Plugin error: " + objException_a.message);
			if (m_objThis.isFunction(cb_a))
			{
				cb_a();
			}
		}
	}

	function findMimeType(strFilename_a, strMimeType_a)
	{
		var strResult = m_MIME_APPBINARY;
		var strExtension = strFilename_a.split('.').pop().toLowerCase();
		var blnFound = false;
		
		processArray(m_arrMimeTypes, function(objMimeType_a)
		{
			if ((objMimeType_a.mt === strMimeType_a) || (objMimeType_a.ext === strMimeType_a))
			{
				strResult = objMimeType_a.mt;
				blnFound = true;
				return true;
			}
		});

		// if not found by mime type, then find it by filename extension
		if (!blnFound)
		{
			processArray(m_arrMimeTypes, function(objMimeType_a)
			{
				if ((objMimeType_a.ext === strExtension))
				{
					strResult = objMimeType_a.mt;
					blnFound = true;
					return true;
				}
			});
		}
		
		return strResult;
	}

	function findMimeTypeEditor(strFilename_a, strMimeType_a)
	{
		var strResult = m_EDIT_HEX;
		var strExtension = strFilename_a.split('.').pop().toLowerCase();
		var blnFound = false;
		
		processArray(m_arrMimeTypes, function(objMimeType_a)
		{
			if ((objMimeType_a.mt === strMimeType_a) || (objMimeType_a.ext === strMimeType_a))
			{
				strResult = objMimeType_a.mte;
				blnFound = true;
				return true;
			}
		});

		// if not found by mime type, then find it by filename extension
		if (!blnFound)
		{
			processArray(m_arrMimeTypes, function(objMimeType_a)
			{
				if ((objMimeType_a.ext === strExtension))
				{
					strResult = objMimeType_a.mte;
					blnFound = true;
					return true;
				}
			});
		}
		
		return strResult;
	}

	function findPluginFile(strPluginName_a)
	{
		var intResult = -1;
		var intBestMatch = -1;
		
		processArray(m_arrFiles, function(objFile_a, intRowNum_a, intIndex_a)
		{
			if (objFile_a.fn === strPluginName_a)
			{
				if (objFile_a.dt) // Prefer dirty (edited) files
				{
					intResult = intIndex_a;
				}
				else if (intBestMatch === -1)
				{
					intBestMatch = intIndex_a; // Keep as fallback
				}
				
				if (intResult >= 0)
				{
					return true; // break - dirty file wins
				}
			}
		});
		
		if (intResult === -1)
		{
			intResult = intBestMatch;
		}
		
		return intResult;
	}

	function getCharWidth() 
	{
		var strTempSpan = $('<span>').css({
			'font-family': m_objOutput.css('font-family'),
			'font-size': m_objOutput.css('font-size'),
			'visibility': 'hidden'
		}).text('W');

		m_objOutput.append(strTempSpan);
		var intCharWidth = strTempSpan.width();
		strTempSpan.remove();

		var intDivWidth = m_objOutput.width();
		return Math.floor(intDivWidth / intCharWidth);
	}

	function getCookie(strCookieName_a)
	{
		var strCookieName = strCookieName_a + "=";
		var arrCookies = document.cookie.split(';');
		var strResult = "";

		for (var intI = 0; intI < arrCookies.length; intI++)
		{
			var strCookie = arrCookies[intI];
			while (strCookie.charAt(0) === " ")
			{
				strCookie = strCookie.substring(1);
			}

			if (strCookie.indexOf(strCookieName) === 0)
			{
				strResult = strCookie.substring(strCookieName.length);
				break;
			}
		}

		return strResult;
	}

	function getIndentOffset(strCode_a, blnPost_a)
	{
		var intResult = 0;

		if (m_arrFiles[m_intCurrentFile].mte === m_EDIT_TEXT)
		{
			var strCode = strCode_a.trim();

			if (strCode.slice(0, 2) !== '//')
			{
				if ((strCode.slice(-1) === '{') ||
				(strCode.slice(-1) === '[') ||
				(strCode === "("))
				{
					if (blnPost_a)
					{
						intResult = m_INDENTTABCOUNT;
					}
				}
				else if ((strCode === "}") ||
				(strCode === ")") ||
				(strCode === "};") ||
				(strCode === "];") ||
				(strCode === "}];") ||
				(strCode === "});") ||

				//(strCode.slice(-1) === ',') ||
				(strCode.slice(-1) === ']') ||

				(strCode.slice(-2) === '}]') ||

				(strCode.slice(0, 2) === '},') ||
				(strCode.slice(0, 2) === '],') ||
				(strCode.slice(0, 3) === '}],'))
				{
					if (!blnPost_a)
					{
						intResult = -m_INDENTTABCOUNT;
					}
				}
			}
		}

		return intResult;
	}

	function getInt(strInput, intRadix)
	{
		var intResult = NaN;
		var strTrimmed, regexPattern;
		
		intRadix = intRadix || 10;
		
		// Trim whitespace
		strTrimmed = strInput.replace(/^\s+|\s+$/g, '');
		
		// Check if not empty and matches valid integer pattern
		if (strTrimmed)
		{
			if (intRadix === 16)
			{
				regexPattern = /^-?[0-9a-fA-F]+$/;
			}
			else
			{
				regexPattern = /^-?\d+$/;
			}
			
			if (regexPattern.test(strTrimmed))
			{
				intResult = parseInt(strTrimmed, intRadix);
			}
		}
		
		return intResult;
	}
	
	function getNewLine(strInput_a)
	{
		var arrParts = strInput_a.split(' ');
		var strResult = '';
		var blnSkip = true;	// skip the line number from the input parts
		processArray(arrParts, function(strPart_a)
		{
			if (blnSkip)
			{
				blnSkip = false;
			}
			else
			{
				if (strResult.length > 0)
				{
					strResult += ' ';
				}

				strResult += strPart_a;
			}
		});

		return strResult;
	}

	// handle server commands
	function handleServerCommands(strInput_a, intFileCount_a, cb_a, blnSuppressReady_a, blnSuppressMessage_a, blnSuppressError_a, blnLoadProgram_a, blnSaveProgram_a)
	{
		var strF1 = '';
		var strF2 = '';
		var strP1 = '';
		var strP2 = '';
		var strP3 = '';
		var strR = '';	// remainder after parameters
		var strContent = '';
	
		var blnSuppressReady = blnSuppressReady_a;
		if (blnSuppressReady === undefined) { blnSuppressReady = false; }
		
		var blnLoadProgram = blnLoadProgram_a;
		if (blnLoadProgram === undefined) { blnLoadProgram = false; }
		
		var blnSaveProgram = blnSaveProgram_a;
		if (blnSaveProgram === undefined) { blnSaveProgram = false; }
		
		var blnSuppressMessage = blnSuppressMessage_a;
		if (blnSuppressMessage === undefined) { blnSuppressMessage = false; }
		
		var blnSuppressError = blnSuppressError_a;
		if (blnSuppressError === undefined) { blnSuppressError = false; }
		
		var arrInput = strInput_a.split(' ');

		var intRFrom = 0; // create strR from...
		if (intFileCount_a === 1)
		{
			strF1 = arrInput[1] || '';
			strP1 = arrInput[2] || '';
			strP2 = arrInput[3] || '';
			strP3 = arrInput[4] || '';
			intRFrom = 5;
		}
		else if (intFileCount_a === 2)
		{
			strF1 = arrInput[1] || '';
			strF2 = arrInput[2] || '';
			strP1 = arrInput[3] || '';
			strP2 = arrInput[4] || '';
			strP3 = arrInput[5] || '';
			intRFrom = 6;
		}
		else if (intFileCount_a === 0)
		{
			strP1 = arrInput[1] || '';
			strP2 = arrInput[2] || '';
			strP3 = arrInput[3] || '';
			intRFrom = 4;
		}
		
		// create remainder
		var intR = 0;
		processArray(arrInput, function(str_a)
		{
			if (intR >= intRFrom)
			{
				if (strR.length > 0)
				{
					strR += ' ';
				}
				strR += str_a;
			}
			intR++;
		});

		if (blnSaveProgram)
		{
			strContent = build(m_arrFiles[m_intCurrentFile].cd, true);
			m_arrFiles[m_intCurrentFile].fn = strF1;
		}

		// commandline: '', f1: '', f2: '', p1: '', p2: '', p3: '', r: '', content: ''
		postJSON(arrInput[0], { f1: strF1, f2: strF2, p1: strP1, p2: strP2, p3: strP3, r: strR, content: strContent }, function(strResponse_a)
		{
//alert(strResponse_a);
			var objResponseJSON = JSON.parse(strResponse_a);

			// standard actions
			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				deleteCookie(m_COOKIENAME);
				m_blnLockdownRan = false;
				if (startsWith(strInput_a, 'logout') || startsWith(strInput_a, 'zwtlogin'))
				{
					zwtClear();
				}
				if (startsWith(strInput_a, 'logout') && lockdownGate())
				{
					gateShow();
				}
				if (startsWith(strInput_a, 'validatecookie') && zwtIsSpoke())
				{
					// a spoke whose login was ended elsewhere: back to the hub for one (the token here is dead too)
					zwtClear();
					zwtToHub(false);
				}
			}
			
			if (includes(objResponseJSON.actions, 'ltr'))
			{
				cmdLTR(false);
			}
			
			if (includes(objResponseJSON.actions, 'rtl'))
			{
				cmdRTL(false);
			}

			if (!blnSuppressError && objResponseJSON.error.length > 0)
			{
				errorOutput(objResponseJSON.error);
			}
			
			if (!blnSuppressMessage && objResponseJSON.message.length > 0)
			{
				if (startsWith(strInput_a, 'help'))
				{
					appendOutput(objResponseJSON.message, false, false, true);
				}
				else if ((startsWith(strInput_a, 'cat')) || (startsWith(strInput_a, 'dir')) || (startsWith(strInput_a, 'ls')))
				{
					appendOutput(objResponseJSON.message, false);
					appendOutput(objResponseJSON.content, false);
				}
				else
				{
					appendOutput(objResponseJSON.message, false);
				}
			}
			
			if (blnLoadProgram)
			{
				strContent = objResponseJSON.content;
				m_arrFiles[m_intCurrentFile].fn = strF1;
				m_arrFiles[m_intCurrentFile].mt = findMimeType(strF1, '');
				m_arrFiles[m_intCurrentFile].mte = findMimeTypeEditor(strF1, '');
				m_arrFiles[m_intCurrentFile].raw = strContent;
				m_arrFiles[m_intCurrentFile].rs = strContent.length;
				m_arrFiles[m_intCurrentFile].cd = unbuild(strContent, m_arrFiles[m_intCurrentFile].mte);
				m_arrFiles[m_intCurrentFile].dt = false;
				
				updateLinkedFiles(m_intCurrentFile);
			}

			if (blnSaveProgram && objResponseJSON.error.length === 0)
			{
				m_arrFiles[m_intCurrentFile].dt = false;
			}

			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON);
			}

			ready('handleServerCommands', blnSuppressReady);
		});
	}

	function hexToASCII(strCodeLine_a) 
	{
		var arrHex = strCodeLine_a.trim().split(' ');
		var strResult = '';

		for (var intI = 0; intI < arrHex.length; intI++) 
		{
			var strHex = getInt(arrHex[intI], 16);
			var strChar = String.fromCharCode(strHex);
			if (m_PRINTABLE_CHARS.indexOf(strChar) !== -1) 
			{
				strResult += strChar;
			} 
			else 
			{
				strResult += '.'; // Replace non-ASCII bytes with a dot
			}
		}

		return escapeHTML(strResult);
	}

	function linkFile(intDestFile_a, arrSourceFiles_a, strPlugin_a, strArguments_a) 
	{
		var strPlugin = strPlugin_a;
		var strArguments = strArguments_a;
		var arrSourceFiles;
		var blnError = false;
		
		// Ensure arrSourceFiles_a is an array (for backwards compatibility)
		if (Array.isArray(arrSourceFiles_a))
		{
			arrSourceFiles = arrSourceFiles_a;
		}
		else
		{
			arrSourceFiles = [arrSourceFiles_a];
		}
		
		if (!strPlugin)
		{
			strPlugin = m_XFRM_NULL;
		}
		
		if (!endsWith(strPlugin, '.xfrm'))
		{
			strPlugin += '.xfrm';
		}
		
		if (strArguments === undefined)
		{
			strArguments = '';
		}

		// Validation
		if (intDestFile_a < 0)
		{
			errorOutput("Invalid destination file number.");
			ready('linkFile');
			blnError = true;
		}
		
		if (!blnError)
		{
			for (var intI = 0; intI < arrSourceFiles.length; intI++)
			{
				if (arrSourceFiles[intI] < 0)
				{
					errorOutput("Invalid source file number: " + arrSourceFiles[intI]);
					ready('linkFile');
					blnError = true;
					break;
				}
				if (arrSourceFiles[intI] === intDestFile_a)
				{
					errorOutput("A file cannot be linked to itself.");
					ready('linkFile');
					blnError = true;
					break;
				}
				if (arrSourceFiles[intI] >= m_intFiles || intDestFile_a >= m_intFiles)
				{
					cmdFiles();
					blnError = true;
					break;
				}
			}
		}
		
		if (!blnError)
		{
			// Load plugin immediately
			var intPluginFileIndex = findPluginFile(strPlugin);

			if (intPluginFileIndex === -1)
			{
				console.log('about to load plugin');
				loadFile(strPlugin, function(objResponse_a)
				{
					console.log('plugin loaded');
					if (objResponse_a.error.length === 0)
					{
						var strContent = objResponse_a.content;

						// Create plugin file
						var intNewFileIndex = m_intFiles;
						m_arrFiles.push(createNewFile([], strPlugin, m_MIME_TEXTTRANSFORMER, m_EDIT_TEXT, false, strContent, strContent.length));
						var arrUnbuilt = unbuild(strContent, m_EDIT_TEXT);
						m_arrFiles[intNewFileIndex].cd = arrUnbuilt;

						m_intFiles++;

						// Set up the link with ARRAY of source files
						m_arrFiles[intDestFile_a].ln = arrSourceFiles;
						m_arrFiles[intDestFile_a].pl = strPlugin;
						m_arrFiles[intDestFile_a].arg = strArguments;

						console.log('before updating linked file');

						// Apply transformation immediately if all sources are ready
						updateLinkedFile(arrSourceFiles, m_arrFiles[intDestFile_a], function()
						{
							console.log('before updating linked file ready');
							ready('linkFile');
						});
					}
					else
					{
						errorOutput("Failed to load plugin: " + objResponse_a.error);
						ready('linkFile');
					}
					console.log('plugin loaded end');
				});
			}
			else
			{
				// Plugin already loaded
				m_arrFiles[intDestFile_a].ln = arrSourceFiles;
				m_arrFiles[intDestFile_a].pl = strPlugin;
				m_arrFiles[intDestFile_a].arg = strArguments;

				updateLinkedFile(arrSourceFiles, m_arrFiles[intDestFile_a], function()
				{
					ready('linkFile');
				});
			}
		}
	}

	// used by commands that need to perform a load before executing
	// the current space's files as data: [{ filename, filesize, modified, extension }] in name order, optionally
	// matching a pattern (*.js), from the server's filelist; the response (with its space) comes second
	// the installed application groups (the server's "applications"): cb_a([{ key, manifest }, ...])
	function applications(cb_a)
	{
		postJSON('applications', { f1: '', f2: '', p1: '', p2: '', p3: '', r: '', content: '' }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON.applications || [], objResponseJSON);
			}
		});
	}

	function listFiles(strPattern_a, cb_a)
	{
		postJSON('filelist', { f1: '', f2: '', p1: strPattern_a || '', p2: '', p3: '', r: '', content: '' }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				loginEnded();
			}
			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON.files || [], objResponseJSON);
			}
		});
	}

	// a file in the current space deleted, through the server's normal delete; cb_a(response)
	function deleteFile(strFilename_a, cb_a)
	{
		postJSON('delete', { f1: strFilename_a, f2: '', p1: '', p2: '', p3: '', r: '', content: '' }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				loginEnded();
			}
			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON);
			}
		});
	}

	// ---- a locked-down site (inc-lockdown.php, through the page config)
	function lockdownAutorun()
	{
		var objLockdown = lockdownConfig();
		return (typeof objLockdown.autorun === 'string') ? objLockdown.autorun : '';
	}

	// jsconnect (js/jsconnect.js, loaded only when the server has it on): the handshake before the page's first request,
	// its progress shown where the gate or the terminal is
	function jsconnectEnabled()
	{
		return !!(window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.jsconnect && (window.g_objCyborgShellConfig.jsconnect.enabled === true) && (typeof window.jsconnectStart === 'function'));
	}

	function jsconnectStatus(strText_a)
	{
		if (lockdownGate() && ($('#' + m_GATEID).length > 0))
		{
			gateMessage(strText_a, false);
		}
		else if (strText_a.indexOf(' 1/') > 0)
		{
			// the terminal gets one line, not one per power (the gate's message is replaced as the count goes up)
			appendOutput(strText_a.split(' 1/')[0], false, true);
		}
	}

	// the key login (inc-keylogin.php): on when the server says so and js/lss.js came with the page
	function keyloginConfig()
	{
		return (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.keylogin && (typeof window.g_objCyborgShellConfig.keylogin === 'object')) ? window.g_objCyborgShellConfig.keylogin : {};
	}

	function keyloginEnabled()
	{
		return (keyloginConfig().enabled === true) && (typeof window.lssOpen === 'function');
	}

	function lockdownConfig()
	{
		return (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.lockdown && (typeof window.g_objCyborgShellConfig.lockdown === 'object')) ? window.g_objCyborgShellConfig.lockdown : {};
	}

	// the server has ended this page's login while its windows were asking for things (the device logged out from
	// somewhere else, the account or the site's files changed under an open page): the device cookie goes, and on a
	// site with a gate the page starts again - which is the gate. A desktop is not left on the screen for a login
	// that is no longer there. Only a page that had a login starts again (so a page at the gate never loops).
	function loginEnded()
	{
		var blnHadLogin = (String(getCookie(m_COOKIENAME) || '').length > 0);

		deleteCookie(m_COOKIENAME);
		if (blnHadLogin && lockdownGate())
		{
			window.location.reload();
		}
	}

	function lockdownGate()
	{
		return (lockdownConfig().gate === true);
	}

	function lockdownTerms()
	{
		return (lockdownConfig().terms === true);
	}

	function loadFile(strFilename_a, cb_a)
	{
		var strFilename = strFilename_a;
		
		// commandline: '', f1: '', f2: '', p1: '', p2: '', p3: '', r: '', content: ''
		postJSON('load', { f1: strFilename, f2: '', p1: '', p2: '', p3: '', r: '', content: '' }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			// standard actions
			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				loginEnded();
			}
			
			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON);
			}
		});
	}

	function loadProgram(strFilename_a, cb_a)
	{
		loadFile(strFilename_a, function(objResponseJSON_a)
		{
			if (includes(objResponseJSON_a.actions, 'ltr'))
			{
				cmdLTR(false);
			}
			
			if (includes(objResponseJSON_a.actions, 'rtl'))
			{
				cmdRTL(false);
			}

			if (objResponseJSON_a.error.length > 0)
			{
				errorOutput(objResponseJSON_a.error);
			}
			
			if (objResponseJSON_a.message.length > 0)
			{
				appendOutput(objResponseJSON_a.message, false);
			}

			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON_a);
			}
		});
	}
	
	
	function deleteLocalData(strFilename_a)
	{
		var blnResult = false;
		
		try 
		{
			var strKey = m_LOCALSTORAGEPREFIX + strFilename_a;
			localStorage.removeItem(strKey);
			blnResult = true;
		} 
		catch (objException_a) 
		{
			blnResult = false;
		}
		
		return blnResult;
	}

	function loadLocalData(strFilename_a)
	{
		var objResult = null;
		var strKey = m_LOCALSTORAGEPREFIX + strFilename_a;
		var strData = null;
		
		try 
		{
			strData = localStorage.getItem(strKey);
			if (strData !== null)
			{
				objResult = JSON.parse(strData);
			}
		} 
		catch (objException_a) 
		{
			// stored as plain text rather than JSON (as an earlier settings-bundle deploy did): the text itself, and the
			// setting rewritten as JSON so it reads properly from now on
			objResult = strData;
			if (strData !== null)
			{
				try
				{
					localStorage.setItem(strKey, JSON.stringify(strData));
				}
				catch (objRepairException_a)
				{
					// the browser won't store it: the value is still returned
				}
			}
		}
		
		return objResult;
	}

	function saveLocalData(strFilename_a, objData_a)
	{
		var blnResult = false;
		
		try 
		{
			var strKey = m_LOCALSTORAGEPREFIX + strFilename_a;
			var strData = JSON.stringify(objData_a);
			localStorage.setItem(strKey, strData);
			blnResult = true;
		} 
		catch (objException_a) 
		{
			blnResult = false;
		}
		
		return blnResult;
	}

	function newFile(strMimeType_a, intFile_a, blnSuppressReady_a)
	{
		if (intFile_a !== null) 
		{
			if (intFile_a > m_intFiles)
			{
				// Optional file number provided
				createEmptyFilesUpTo(intFile_a);
			}
			else
			{
				// Current behavior - add to end
				m_arrFiles.push(createNewFile([], m_NEWFILENAME, strMimeType_a, m_EDIT_TEXT, false, '', 0));
				m_intCurrentFile = m_intFiles;
				m_intFiles++;
			}
			m_intCurrentFile = intFile_a;
		}
		else 
		{
			// Current behavior - add to end
			m_arrFiles.push(createNewFile([], m_NEWFILENAME, strMimeType_a, m_EDIT_TEXT, false, '', 0));
			m_intCurrentFile = m_intFiles;
			m_intFiles++;
		}
		
		ready('cmdNewFile', blnSuppressReady_a);
	}

	//	<no parameters> list all ine numbers
	//	10-20 is a range from and to for which to list line numbers
	//	10 is an absolute line number to list
	//	10- is from which line number to list to the end
	//	-20 is up to which line number to list from the start
	function parseRange(strSelection_a)
	{
		var objResult = {};

		if (strSelection_a)
		{
			var intDashIndex = strSelection_a.indexOf('-');

			if ((intDashIndex !== -1) && (intDashIndex !== strSelection_a.length - 1))
			{
				var arrParts = strSelection_a.split('-');
				objResult.from = getInt(arrParts[0], 10);
				objResult.to = getInt(arrParts[1], 10);
			}
			else if (strSelection_a.charAt(0) === '-')
			{
				objResult.from = -Infinity;
				objResult.to = getInt(strSelection_a.substring(1), 10);
			}
			else if (strSelection_a.charAt(strSelection_a.length - 1) === '-')
			{
				objResult.from = getInt(strSelection_a.substring(0, strSelection_a.length - 1), 10);
				objResult.to = Infinity;
			}
			else
			{
				objResult.from = getInt(strSelection_a, 10);
				objResult.to = getInt(strSelection_a, 10);
			}
		}
		else
		{
			objResult.from = -Infinity;
			objResult.to = Infinity;
		}

		return objResult;
	}

	function padWithSpaces(int_a, intLength_a)
	{
		return padStart(int_a.toString(), intLength_a, " ");
	}
	
	// turn password mode on or off for the input box
	function passwordMode(blnMode_a)
	{
		m_blnPasswordMode = blnMode_a;
		
		m_objInput.val('');
		if (m_blnPasswordMode)
		{
			m_objInput.attr('type', 'password');
		}
		else
		{
			m_objInput.attr('type', 'email');
		}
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
					if (m_objThis.isFunction(cb_a))
					{
						blnAbort = cb_a(arr_a[intI], intRowNum, intI);
					}
				}
				intRowNum++;
				intI++;
			}
		}
	}

	function ready(strSource_a, blnSuppressReady_a)
	{
		var blnSuppressReady = blnSuppressReady_a;
		if (blnSuppressReady === undefined) { blnSuppressReady = false; }
		
		if (!blnSuppressReady)
		{
			if (m_DEBUGREADY)
			{
				appendOutput("Ready:" + strSource_a, false, true);
			}
			else
			{
				appendOutput("Ready", false, true);
			}
			//scrollContainer();
		}
	}

	function reverseOutput(str_a)
	{
		var strResult = str_a;
		var arrLines = strResult.split("\n");
		var intLine = 0;
		var strLine = '';
		processArray(arrLines, function(strLine_a)
		{
			strLine = strLine_a;
			var arr = strLine.split("").reverse();
			var intLen = arr.length;

			for (var intI = 0; intI < intLen; intI++) 
			{
				switch (arr[intI]) 
				{
					case "(":
					arr[intI] = ")";
					break;
					case ")":
					arr[intI] = "(";
					break;
					case "[":
					arr[intI] = "]";
					break;
					case "]":
					arr[intI] = "[";
					break;
					case "{":
					arr[intI] = "}";
					break;
					case "}":
					arr[intI] = "{";
					break;
					default:
					break;
				}
			}

			strLine = arr.join("");
			arrLines[intLine] = strLine;
			intLine++;
		});
		
		strResult = strLine = arrLines.join("\n");
		
		return strResult;
	}
	
	function runJS(strCode_a, arrParams_a)
	{
		try
		{
			m_objAPI.commandline = arrParams_a;
			var strCode = '(function(api, globals){' + strCode_a + '})(m_objAPI, m_objG);';
			eval(strCode);
			//ready('runJS');
		}
		catch (objException_a)
		{
			errorOutput(objException_a.message);
			//scrollContainer();
		}
	}
	
	function saveFile(strFilename_a, objData_a, cb_a)
	{
		var strFilename = strFilename_a;
		
		// commandline: '', f1: '', f2: '', p1: '', p2: '', p3: '', r: '', content: ''
		postJSON('save', { f1: strFilename, f2: '', p1: '', p2: '', p3: '', r: '', content: objData_a }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			// standard actions
			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				loginEnded();
			}
			
			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON);
			}
		});
	}

	// a command line with content to the server, the reply as the shell got it (an application's windows reach their
	// own server side this way: "app <key> <operation>"; the generic plumbing lives here, not in any application)
	function serverCommand(strCommandLine_a, strContent_a, cb_a)
	{
		var arrInput = String(strCommandLine_a).split(' ');
		var arrRest = arrInput.slice(4);

		postJSON(arrInput[0], { f1: '', f2: '', p1: arrInput[1] || '', p2: arrInput[2] || '', p3: arrInput[3] || '', r: arrRest.join(' '), content: strContent_a || '' }, function(strResponse_a)
		{
			var objResponseJSON = JSON.parse(strResponse_a);

			if (objResponseJSON.actions.indexOf('invalidate') !== -1)
			{
				loginEnded();
			}

			if (m_objThis.isFunction(cb_a))
			{
				cb_a(objResponseJSON);
			}
		});
	}

	function scrollContainer()
	{
		after(function()
		{
			var divContainer = document.querySelector('#ge-clicontainer');
			divContainer.scrollTop = divContainer.scrollHeight - divContainer.clientHeight;
		}, 100);
	}

	function setCookie(strCookieName_a, strValue_a, intExpiryDays_a)
	{
		var strCookie = "";
		var strExpiry = "";

		if (intExpiryDays_a)
		{
			var objDate = new Date();
			objDate.setTime(objDate.getTime() + (intExpiryDays_a * 24 * 60 * 60 * 1000));
			strExpiry = "; expires=" + objDate.toUTCString();
		}

		strCookie = strCookieName_a + "=" + (strValue_a || "") + strExpiry + "; path=/";
		document.cookie = strCookie;
	}

	function zwtClear()
	{
		if (m_blnLocalStorageAvailable)
		{
			localStorage.removeItem(m_ZWTSTORAGEKEY);
		}
	}

	// the fragment taken off the address once the token is held (it stays out of the history and any copy of the link)
	function zwtDropHash()
	{
		if (window.location && window.history && window.history.replaceState)
		{
			window.history.replaceState(null, '', window.location.pathname + window.location.search);
		}
		else if (window.location)
		{
			window.location.hash = '';
		}
	}

	// the token a related site's link brought ('' when the address has none, or there is no address: the node port)
	function zwtFromHash()
	{
		var strHash = window.location ? String(window.location.hash || '') : '';
		return (strHash.indexOf(m_ZWTHASH) === 0) ? decodeURIComponent(strHash.substring(m_ZWTHASH.length)) : '';
	}

	// the browser sent to an address (one place, so a test can stand in for it)
	function zwtGo(strURL_a)
	{
		window.location.href = strURL_a;
	}

	function zwtGet()
	{
		var strResult = '';
		if (m_blnLocalStorageAvailable)
		{
			strResult = String(localStorage.getItem(m_ZWTSTORAGEKEY) || '');
		}
		return strResult;
	}

	// the hub's address from the server's page config ('' when the sites have no hub)
	function zwtHub()
	{
		return (window.g_objCyborgShellConfig && (typeof window.g_objCyborgShellConfig.zwthub === 'string')) ? window.g_objCyborgShellConfig.zwthub : '';
	}

	// this site is a spoke: logins happen at the hub, a browser without one is sent there
	function zwtIsSpoke()
	{
		return (window.g_objCyborgShellConfig && (window.g_objCyborgShellConfig.zwtrole === 'spoke')) ? true : false;
	}

	// the address a spoke asked the hub to send the browser back to ('' when the address has none)
	function zwtReturnFromHash()
	{
		var strHash = window.location ? String(window.location.hash || '') : '';
		return (strHash.indexOf(m_ZWTFORHASH) === 0) ? decodeURIComponent(strHash.substring(m_ZWTFORHASH.length)) : '';
	}

	// this page's own address without the fragment: what the hub sends the browser back to
	function zwtSelf()
	{
		return window.location ? (String(window.location.href || '').split('#')[0]) : '';
	}

	function zwtSessionGet(strKey_a)
	{
		var strResult = '';
		try { strResult = String(window.sessionStorage.getItem(strKey_a) || ''); } catch (objError_a) { strResult = ''; }
		return strResult;
	}

	function zwtSessionSet(strKey_a, strValue_a)
	{
		try { window.sessionStorage.setItem(strKey_a, String(strValue_a)); } catch (objError_a) { }
	}

	function zwtSet(strToken_a)
	{
		if (m_blnLocalStorageAvailable)
		{
			localStorage.setItem(m_ZWTSTORAGEKEY, String(strToken_a));
		}
	}

	// a spoke without an accepted login sends the browser to the hub, once per browser session: a second time (the
	// hub's login not accepted here) it stays and says so, rather than bouncing for ever
	function zwtToHub(blnSuppressReady_a)
	{
		if ((zwtHub().length > 0) && (zwtSessionGet(m_ZWTASKEDKEY) !== 'yes'))
		{
			zwtSessionSet(m_ZWTASKEDKEY, 'yes');
			zwtGo(zwtHub() + m_ZWTFORHASH + encodeURIComponent(zwtSelf()));
		}
		else
		{
			appendOutput(zwtHub().length > 0 ? ('The login from ' + zwtHub() + ' is not accepted here.') : 'This site has no hub to log in at.', false, false, false);
			cmdValidateCookie(blnSuppressReady_a);
		}
	}

	function str_match(strPattern_a, strString_a)
	{
		blnResult = true;
		
		if (strPattern_a.length > 0)
		{
			// Convert shell wildcards to regex
			var strRegex = strPattern_a.replace(/\*/g, '.*').replace(/\?/g, '.');
			var objRegex = new RegExp('^' + strRegex + '$', 'i');
			blnResult = objRegex.test(strString_a);
		}
		
		return blnResult;
	}

	function str_replace(str_a, strOld_a, strNew_a)
	{
		var blnSubset = false;
		var strOld = strOld_a + '';	// force them to strings
		var strNew = strNew_a + '';	// force them to strings
		var strResult = str_a + '';	// force them to strings

		if (strOld === undefined)
		{
			strOld = '';
		}

		if (strNew === undefined)
		{
			strNew = '';
		}

		if (strResult === undefined)
		{
			strResult = '';
		}

		// if the old is a subset of the new, we would get into an infinite loop, so we need ot make it temporarily not a subset
		if (strNew.indexOf(strOld) >= 0)
		{
			strNew = str_replace(strNew, strOld, '__OLD__');
			blnSubset = true;
		}

		while (strResult.indexOf(strOld) >= 0)
		{
			strResult = strResult.replace(strOld, strNew);
		}

		// if we had a subset, revert it
		if (blnSubset)
		{
			strResult = str_replace(strResult, '__OLD__', strOld);
		}

		return strResult;
	}

	function unbuild(strCode_a, strMimeType_a)
	{
		var arrResult = [];
		var strMimeType = strMimeType_a;
		//if (strMimeType ===  undefined)
		//{
			//strMimeType = m_arrFiles[m_intCurrentFile].mte;
		//}

		var intLineIndex = 1;
		var intLineNumber = 10;
		if (strMimeType === m_EDIT_HEX)
		{
			var strCodeLine = '';
			var intHexDataLength = 0;
			for (var intI = 0; intI < strCode_a.length; intI++) 
			{
				var strChar = strCode_a[intI];
				
				if ((intHexDataLength === m_MAXHEXDATALENGTH) || (intI === strCode_a.length - 1))
				{
					// Add current byte first if it's the last one
					if (intI === strCode_a.length - 1)
					{
						strCodeLine += byteToHex(strChar) + " ";
						intHexDataLength++;
					}
					
					// finish the line
					var strCodeLineASCII = hexToASCII(strCodeLine);
					
					if (strCodeLine.length < m_MAXHEXDATALENGTH * 3)
					{
						strCodeLine += Array(m_MAXHEXDATALENGTH * 3 - strCodeLine.length + 1).join(' ');
					}
					
					strCodeLine += "  " + strCodeLineASCII;
					arrResult.push(createNewLine(intLineNumber, strCodeLine));

					intLineNumber += 10;
					intLineIndex++;
					intHexDataLength = 0;
					strCodeLine = '';
				}
				else
				{
					strCodeLine += byteToHex(strChar) + " ";
					intHexDataLength++;
				}
			}
		}
		else if (strMimeType === m_EDIT_TEXT)
		{
			var arrCode = strCode_a.split('\n');
			
			processArray(arrCode, function(strCode_a)
			{
				var strCode = strCode_a.trim();
				if (!((intLineIndex === arrCode.length) && (strCode.length === 0)))
				{
					arrResult.push(createNewLine(intLineNumber, strCode));

					intLineNumber += 10;
					intLineIndex++;
				}
			});
		}

		return arrResult;
	}
	
	function updateFileStats(intFileIndex_a)
	{
		var strBuild = build(m_arrFiles[intFileIndex_a].cd, false);
		m_arrFiles[intFileIndex_a].rs = strBuild.length;
	}

	function updateLinkedFile(arrSourceIndices_a, objTarget_a, cb_a)
	{
		var arrSourceIndices;
		var arrSources = [];
		var blnAllDirty = true;
		var blnExecuteTransform = false;
		
		// Ensure arrSourceIndices_a is an array
		if (Array.isArray(arrSourceIndices_a))
		{
			arrSourceIndices = arrSourceIndices_a;
		}
		else if (arrSourceIndices_a && typeof arrSourceIndices_a === 'object')
		{
			arrSourceIndices = [arrSourceIndices_a];
		}
		else
		{
			arrSourceIndices = [];
		}
		
		// Collect source objects
		for (var intI = 0; intI < arrSourceIndices.length; intI++)
		{
			var intSourceIndex = arrSourceIndices[intI];
			if (typeof intSourceIndex === 'object')
			{
				// It's already an object (backwards compatibility)
				arrSources.push(intSourceIndex);
				if (!intSourceIndex.dt)
				{
					blnAllDirty = false;
				}
			}
			else if (typeof intSourceIndex === 'number' && m_arrFiles[intSourceIndex])
			{
				// It's an index
				arrSources.push(m_arrFiles[intSourceIndex]);
				if (!m_arrFiles[intSourceIndex].dt)
				{
					blnAllDirty = false;
				}
			}
		}
		
		// Only proceed if ALL source files are dirty
		if (blnAllDirty && arrSources.length > 0)
		{
			var strPluginName;
			if (objTarget_a.pl)
			{
				strPluginName = objTarget_a.pl;
			}
			else
			{
				strPluginName = m_XFRM_BLOCKER;
			}
			
			var intPluginFileIndex = findPluginFile(strPluginName);

			if (intPluginFileIndex !== -1)
			{
				// Pass array of sources to executePlugin
				executePlugin(intPluginFileIndex, arrSources, objTarget_a, cb_a);
				blnExecuteTransform = true;
			}
			else
			{
				// Fallback if plugin not found (shouldn't happen)
				// For multiple sources, use first source
				var strFallback = build(arrSources[0].cd);
				objTarget_a.cd = unbuild(strFallback, arrSources[0].mte);
				objTarget_a.rs = strFallback.length;
				if (m_objThis.isFunction(cb_a))
				{
					cb_a();
				}
				blnExecuteTransform = true;
			}
		}
		
		if (!blnExecuteTransform)
		{
			// Not all sources are dirty yet, don't update
			if (m_objThis.isFunction(cb_a))
			{
				cb_a();
			}
		}
	}

	// SEQUENTIAL update each file that are linked to specified file
	function SEQUENTIAL_updateLinkedFiles(intFileLinkedTo_a)
	{
		var arrVisited = [];
		var arrStack = [];
		var intTarget;

		// Phase 1: Traverse link graph and build stack of all [source,target] links in post-order
		function addLinksToStack(intSource_a)
		{
			if (arrVisited.indexOf(intSource_a) === -1)
			{
				arrVisited.push(intSource_a);
				var arrChildren = [];
				
				for (intTarget = 0; intTarget < m_arrFiles.length; intTarget++)
				{
					var varLN = m_arrFiles[intTarget].ln;
					// Check if this file is linked to the source
					if (varLN !== undefined && varLN !== null)
					{
						var blnIsLinked = false;
						if (Array.isArray(varLN))
						{
							// Multiple sources
							if (varLN.indexOf(intSource_a) !== -1)
							{
								blnIsLinked = true;
							}
						}
						else if (typeof varLN === 'number')
						{
							// Single source (backwards compatibility)
							if (varLN === intSource_a)
							{
								blnIsLinked = true;
							}
						}
						
						if (blnIsLinked)
						{
							// Record the link
							var arrLinkSources;
							if (Array.isArray(varLN))
							{
								arrLinkSources = varLN;
							}
							else
							{
								arrLinkSources = [varLN];
							}
							arrStack.push({ sources: arrLinkSources, target: intTarget });
							arrChildren.push(intTarget);
						}
					}
				}
				
				for (var intChild = 0; intChild < arrChildren.length; intChild++)
				{
					// now iterate through arrChildren and recurse
					addLinksToStack(arrChildren[intChild]);
				}
			}
		}
		addLinksToStack(intFileLinkedTo_a);

		// Phase 2: Iterate/process the arrStack as needed
		var intProcess = 0;
		function processLink()
		{
			if (intProcess < arrStack.length)
			{
				var objLink = arrStack[intProcess];
				intProcess++;
				
				// Collect source file objects
				var arrSourceFiles = [];
				for (var intI = 0; intI < objLink.sources.length; intI++)
				{
					arrSourceFiles.push(m_arrFiles[objLink.sources[intI]]);
				}
				
				updateLinkedFile(arrSourceFiles, m_arrFiles[objLink.target], processLink);
			}
		}
		processLink();
	}

	// PARALLEL update each file that are linked to specified file
	function PARALLEL_updateLinkedFiles(intFileLinkedTo_a)
	{
		var arrUpdated = [];
		
		function updateCascade(intFileIndex, cb_a)
		{
			var blnAlreadyUpdated = false;
			
			if (arrUpdated.indexOf(intFileIndex) !== -1)
			{
				blnAlreadyUpdated = true;
			}
			
			if (blnAlreadyUpdated)
			{
				if (m_objThis.isFunction(cb_a))
				{
					cb_a();
				}
			}
			else
			{
				arrUpdated.push(intFileIndex);
				var arrToUpdate = [];
				
				processArray(m_arrFiles, function(objFile_a, intRowNum_a, intFileIndex_a)
				{
					var varLN = objFile_a.ln;
					if (varLN !== undefined && varLN !== null)
					{
						var blnIsLinked = false;
						if (Array.isArray(varLN))
						{
							// Multiple sources
							if (varLN.indexOf(intFileIndex) !== -1)
							{
								blnIsLinked = true;
							}
						}
						else if (typeof varLN === 'number')
						{
							// Single source (backwards compatibility)
							if (varLN === intFileIndex)
							{
								blnIsLinked = true;
							}
						}
						
						if (blnIsLinked)
						{
							arrToUpdate.push({file: objFile_a, index: intFileIndex_a});
						}
					}
				});
				
				var intCompleted = 0;
				if (arrToUpdate.length === 0)
				{
					if (m_objThis.isFunction(cb_a))
					{
						cb_a();
					}
				}
				else
				{
					processArray(arrToUpdate, function(objUpdate_a)
					{
						// Get all source indices for this target
						var varLN = objUpdate_a.file.ln;
						var arrSourceIndices;
						if (Array.isArray(varLN))
						{
							arrSourceIndices = varLN;
						}
						else
						{
							arrSourceIndices = [varLN];
						}
						
						// Collect source file objects
						var arrSourceFiles = [];
						for (var intI = 0; intI < arrSourceIndices.length; intI++)
						{
							arrSourceFiles.push(m_arrFiles[arrSourceIndices[intI]]);
						}
						
						updateLinkedFile(arrSourceFiles, objUpdate_a.file, function()
						{
							intCompleted++;
							if (intCompleted === arrToUpdate.length)
							{
								// All files at this level updated, now cascade
								var intCascadeCompleted = 0;
								processArray(arrToUpdate, function(objUpdate_a)
								{
									updateCascade(objUpdate_a.index, function()
									{
										intCascadeCompleted++;
										if (intCascadeCompleted === arrToUpdate.length)
										{
											if (m_objThis.isFunction(cb_a))
											{
												cb_a();
											}
										}
									});
								});
							}
						});
					});
				}
			}
		}
		
		updateCascade(intFileLinkedTo_a);
	}
	
	function updateLinkedFiles(intFileLinkedTo_a)
	{
		if (intFileLinkedTo_a === undefined)
		{
			// No parameter - process all dirty files
			for (var intI = 0; intI < m_arrFiles.length; intI++)
			{
				if (m_arrFiles[intI].dt)
				{
					if (m_PARALLELTRANSFORMERS)
					{
						PARALLEL_updateLinkedFiles(intI);
					}
					else
					{
						SEQUENTIAL_updateLinkedFiles(intI);
					}
				}
			}
		}
		else
		{
			// Parameter provided - process specific file
			if (m_PARALLELTRANSFORMERS)
			{
				PARALLEL_updateLinkedFiles(intFileLinkedTo_a);
			}
			else
			{
				SEQUENTIAL_updateLinkedFiles(intFileLinkedTo_a);
			}
		}
	}
	
	// event handlers
	function inputCommand_onKeyPress(objEvent_a)
	{
		var strInput = '';
		
		if (objEvent_a.which === 13) // Enter key
		{
			if (m_intInputDepth > 0)
			{
				strInput = m_objInput.val();
				if (m_objThis.isFunction(m_cbInput))
				{
					m_cbInput(strInput);
				}

				m_objInput.val('');
				m_intInputDepth--;
				if (m_intInputDepth === 0)
				{
					m_cbInput = null;
					m_strInputDefault = "";
				}
			}
			else if (m_blnLoginMode)
			{
				strInput = m_objInput.val();
				passwordMode(false);
				var arrParams = strInput.split(' ');
				cmdLogin(arrParams);
			}
			else
			{
				strInput = m_objInput.val();

				// Add to history (avoid duplicates and empty commands)
				if (strInput.trim().length > 0 && (m_arrCommandHistory.length === 0 || m_arrCommandHistory[m_arrCommandHistory.length - 1] !== strInput))
				{
					m_arrCommandHistory.push(strInput);
					if (m_arrCommandHistory.length > m_MAXHISTORY)
					{
						m_arrCommandHistory.shift(); // Remove oldest
					}
				}
				m_intHistoryIndex = -1; // Reset history navigation

				appendOutput(strInput, false, true);
				processCommand(strInput);
				clearInput('inputCommand_onKeyPress');
			}
		}
		else if (objEvent_a.which === m_KEY_ARROWUP)
		{
			if ((m_intInputDepth === 0) && !m_blnLoginMode && m_arrCommandHistory.length > 0)
			{
				if (m_intHistoryIndex === -1)
				{
					m_intHistoryIndex = m_arrCommandHistory.length - 1;
				}
				else if (m_intHistoryIndex > 0)
				{
					m_intHistoryIndex--;
				}
				m_objInput.val(m_arrCommandHistory[m_intHistoryIndex]);
				objEvent_a.preventDefault();
			}
		}
		else if (objEvent_a.which === m_KEY_ARROWDOWN)
		{
			if ((m_intInputDepth === 0) && !m_blnLoginMode)
			{
				if (m_intHistoryIndex !== -1)
				{
					m_intHistoryIndex++;
					if (m_intHistoryIndex >= m_arrCommandHistory.length)
					{
						m_intHistoryIndex = -1;
						m_objInput.val('');
					}
					else
					{
						m_objInput.val(m_arrCommandHistory[m_intHistoryIndex]);
					}
				}
				objEvent_a.preventDefault();
			}
		}
	}

	function inputCommand_onPaste(objEvent_a)
	{
		var objEvent = objEvent_a.originalEvent;
		var strInput = '';
		
		if ((m_intInputDepth === 0) && (!m_blnLoginMode))
		{
			//objEvent_a.preventDefault();
			
			var objClipData = objEvent.clipboardData || window.clipboardData;
			if (objClipData && objClipData.getData) 
			{
				strInput = objClipData.getData('text') || objClipData.getData('text');
			}
			
			if (strInput.indexOf("\n") !== -1)
			{
				// bulk paste mode
				objEvent_a.preventDefault();

				strInput = str_replace(strInput, "\t", " ");
				strInput = str_replace(strInput, "\r", "");
				
				var arrLines = strInput.split("\n");
				var blnAutoNumber = false;
				var intLineNumber = 0;
				var strLine = '';

				// first detect if the first line has a line number
				if (arrLines.length > 0)
				{
					strLine = arrLines[0];
					var arrParts = strLine.split(' ');
					intLineNumber = getInt(arrParts[0], 10);

					if (isNaN(intLineNumber) || intLineNumber === 0)
					{
						blnAutoNumber = true;
					}
				}
				
				var arrCode = m_arrFiles[m_intCurrentFile].cd;

				// get the last line
				intLineNumber = 0;
				if (arrCode.length > 0)
				{
					intLineNumber = arrCode[arrCode.length-1].ln;
				}
				intLineNumber += 10;

				if (blnAutoNumber)
				{
					appendOutput("autonumber", false, true);
				}
				else
				{
					appendOutput("preserve line numbers", false, true);
				}

				arrLines = strInput.split("\n");
				processArray(arrLines, function(strLine_a)
				{
					strLine = strLine_a.trim();
					appendOutput(strLine, false, true);
					
					if (blnAutoNumber)
					{
						arrCode.push(createNewLine(intLineNumber, strLine));
					}
					else
					{
						processCommand(strLine, null, true);
					}
					
					intLineNumber += 10;
				});
				
				var strBuild = build(arrCode, true);
				m_arrFiles[m_intCurrentFile].rs = strBuild.length;
				m_arrFiles[m_intCurrentFile].cd = unbuild(strBuild, m_arrFiles[m_intCurrentFile].mte);	// does a renumber also
				
				clearInput('inputCommand_onPaste');
				ready('inputCommand_onPaste');
			}
		}
	}

	// commands
	function cmdAddReplaceDeleteLine(intLineNumber_a, strInput_a, blnSuppressReady_a)
	{
		var arrParts;
		var strNewLine = '';
		var intLineIndex = findLine(m_arrFiles[m_intCurrentFile].cd, intLineNumber_a);
		if (intLineIndex >= 0)
		{
			arrParts = strInput_a.split(' ');

			if (arrParts.length > 1)
			{
				// replace a line
				strNewLine = getNewLine(strInput_a);
				if (strNewLine.trim().length > 0)
				{
					m_arrFiles[m_intCurrentFile].cd[intLineIndex].lc = strNewLine;
					m_arrFiles[m_intCurrentFile].dt = true;
				}

				updateFileStats(m_intCurrentFile);
				updateLinkedFiles(m_intCurrentFile);
				ready('cmdAddReplaceDeleteLine', blnSuppressReady_a);
			}
			else
			{
				// delete a line
				m_arrFiles[m_intCurrentFile].cd.splice(intLineIndex, 1);
				m_arrFiles[m_intCurrentFile].dt = true;

				updateFileStats(m_intCurrentFile);
				updateLinkedFiles(m_intCurrentFile);
				ready('cmdAddReplaceDeleteLine', blnSuppressReady_a);
			}
		}
		else
		{
			// adding a new line
			strNewLine = getNewLine(strInput_a);
			//if (strNewLine.trim().length > 0)	// omitting this line allows us to toggle blank lines by simply typing the line number
			//{
				m_arrFiles[m_intCurrentFile].cd.push(createNewLine(intLineNumber_a, strNewLine));
				m_arrFiles[m_intCurrentFile].dt = true;
			//}

			// sort the lines
			m_arrFiles[m_intCurrentFile].cd.sort(function(a, b)
			{
				return a.ln - b.ln;
			});

			updateFileStats(m_intCurrentFile);
			updateLinkedFiles(m_intCurrentFile);
			ready('cmdAddReplaceDeleteLine', blnSuppressReady_a);
		}
	}

	function cmdBeautify()
	{
		var strJSON = build(m_arrFiles[m_intCurrentFile].cd, false);
		
		try
		{
			var arrJSON = JSON.parse(strJSON);
			strJSON = JSON.stringify(arrJSON, null, 2);
			m_arrFiles[m_intCurrentFile].cd = unbuild(strJSON, m_arrFiles[m_intCurrentFile].mte);
			m_arrFiles[m_intCurrentFile].dt = true;
		}
		catch (objException_a)
		{
			errorOutput(objException_a.message);
		}
		ready('cmdBeautify');
	}
	
	function cmdCLS()
	{
		clearOutput();
		ready('cmdCLS');
	}
	
	function cmdConfig(arrParams_a)
	{
		var blnSuccess = false;

		if (arrParams_a.length < 3) 
		{
			errorOutput("Missing parameters.");
		} 
		else 
		{
			var strAction = arrParams_a[1].trim().toLowerCase();
			var strFilename = arrParams_a[2].trim().toLowerCase();

			if (strAction === 'delete') 
			{
				blnSuccess = deleteLocalData(m_LOCALSTORAGECONFIG + strFilename);
				if (blnSuccess) 
				{
					appendOutput('Config option deleted.', false, true);
				} 
				else 
				{
					errorOutput("Failed to delete config option.");
				}
			} 
			else if (strAction === 'save') 
			{
				if (arrParams_a.length < 4) 
				{
					errorOutput("Missing config option value.");
				} 
				else 
				{
					// Join all remaining parameters as the key
					var strKeyValue = arrParams_a.slice(3).join(' ');
					blnSuccess = saveLocalData(m_LOCALSTORAGECONFIG + strFilename, strKeyValue);
					if (blnSuccess) 
					{
						appendOutput('Config option saved.', false, true);
					} 
					else 
					{
						errorOutput("Failed to save config option.");
					}
				}
			} 
			else 
			{
				errorOutput("Invalid action. Use save or delete.");
			}
		}
		ready('cmdConfig');
	}
	
	function cmdDir(arrParams_a, strInput_a)
	{
		if (m_blnLocalStorageSpace)
		{
			var arrFiles = [];
			var strPattern = "";
			if (arrParams_a.length > 1)
			{
				arrParams_a[1];
			}
			
			// Get all localStorage keys that start with our prefix
			for (var intI = 0; intI < localStorage.length; intI++)
			{
				var strKey = localStorage.key(intI);
				if (typeof strKey === 'string' && strKey.length > 0 && startsWith(strKey, m_LOCALSTORAGEPREFIX))
				{
					var strFilename = strKey.substring(m_LOCALSTORAGEPREFIX.length);
					
					// Apply pattern filter if provided
					if (strPattern.length === 0 || str_match(strPattern.toUpperCase(), strFilename.toUpperCase()))
					{
						arrFiles.push(strFilename);
					}
				}
			}
			
			if (arrFiles.length === 0)
			{
				errorOutput("No files found.");
			}
			else
			{
				arrFiles.sort(); // Sort alphabetically
				var strFileList = arrFiles.join(', ');
				appendOutput(strFileList, false, true);
			}
			ready('cmdDir');
		}
		else
		{
			handleServerCommands(strInput_a, 0);
		}
	}

	function cmdEdit(arrParams_a)
	{
		var intLineNumber = getInt(arrParams_a[1], 10);

		if (!isNaN(intLineNumber) && intLineNumber > 0)
		{
			editLine(intLineNumber);
		}
		else
		{
			errorOutput("Invalid line number.");
			ready('cmdEdit');
		}
	}

	function cmdFile(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			var intFile = getInt(arrParams_a[1].trim(), 10);
			if (intFile < 0)
			{
				errorOutput("Invalid file number.");
				ready('cmdFile');
			}
			else if (intFile >= m_intFiles)
			{
				//cmdFiles();
				createEmptyFilesUpTo(intFile);
				m_intCurrentFile = intFile;
				ready('cmdFile');
			}
			else
			{
				if (intFile < 0)
				{
					intFile = 0;
				}
				m_intCurrentFile = intFile;
				ready('cmdFile');
			}
		}
		else
		{
			//output current file area
			appendOutput(m_arrFiles[m_intCurrentFile].fn);
			ready('cmdFile');
		}
	}
	
	function cmdFilename(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			var strFilename = arrParams_a[1].trim();
			if (strFilename.length > 0)
			{
				m_arrFiles[m_intCurrentFile].fn = strFilename;
			}
		}
		else
		{
			appendOutput(m_arrFiles[m_intCurrentFile].fn);
		}

		ready('cmdFilename');
	}
	
	function cmdFiles()
	{
		if (m_strProjectName.length > 0)
		{
			appendOutput("Project name: " + m_strProjectName, false, true);
		}
		
		if (m_strProjectFilename.length > 0)
		{
			appendOutput("Project filename: " + m_strProjectFilename, false, true);
		}
		
		var intFile = 0;
		appendOutput("Files:", false, true);
		processArray(m_arrFiles, function(objFile_a)
		{
			var strFileNumber = padWithSpaces(intFile, m_FILENUMBERWIDTH);
			var strCurrent = " ";
			if (m_intCurrentFile === intFile)
			{
				strCurrent = "*";
			}

			var strDirty = " ";
			if (objFile_a.dt)
			{
				strDirty = "D";
			}

			var strType = "";
			if (endsWith(objFile_a.fn, '.xfrm') || objFile_a.mt === m_MIME_TEXTTRANSFORMER)
			{
				strType = " [PLUGIN]";
			}
		
			var strFlavour = objFile_a.fl;
			if (strFlavour.length > 0)
			{
				strFlavour = " " + strFlavour;
			}

			var varLinkTo = objFile_a.ln;
			var strLinkTo = "";
			if (varLinkTo !== null)
			{
				if (Array.isArray(varLinkTo))
				{
					strLinkTo = " Linked to " + varLinkTo.join(",") + ":" + objFile_a.pl + ":" + objFile_a.arg;
				}
				else
				{
					if (varLinkTo  >= 0)
					{
						strLinkTo = " Linked to " + varLinkTo + ":" + objFile_a.pl + ":" + objFile_a.arg;
					}
				}
			}
			
			var strStatus = objFile_a.st;
			if (strStatus.length > 0)
			{
				strStatus = " " + strStatus;
			}
			
			appendOutput(strFileNumber + " " + strCurrent + strDirty + " " + objFile_a.fn + strType + " " + objFile_a.rs + " bytes/" + objFile_a.cd.length + " lines (" + objFile_a.mt + ":" + objFile_a.mte + ")" + strFlavour + strLinkTo + strStatus, false, true);
			intFile++;
		});
		appendOutput("\n* current file, D dirty file", false, true);
		ready('cmdFiles');
	}
	
	function cmdFlavour(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			m_arrFiles[m_intCurrentFile].fl = arrParams_a[1].trim();
		}
		else
		{
			appendOutput(m_arrFiles[m_intCurrentFile].fl, false, true);
			ready('cmdFlavour');
		}
	}

	function cmdLink(arrParams_a)
	{
		var intI;
		var intExistingIndex;
		var intSourceFile;
		var strArguments;
		var blnProcessComplete = false;
		
		if (arrParams_a.length < 2)
		{
			errorOutput("Missing parameters.");
			ready('cmdLink');
			blnProcessComplete = true;
		}
		
		if (!blnProcessComplete)
		{
			var varArg1 = arrParams_a[1];
			if (/^\d+$/.test(varArg1))
			{
				// Traditional file-number logic with support for multiple inputs
				if (arrParams_a.length < 3)
				{
					errorOutput("Missing parameters.");
					ready('cmdLink');
					blnProcessComplete = true;
				}
				
				if (!blnProcessComplete)
				{
					var intDestFile = getInt(varArg1, 10);
					
					// Parse source files - could be comma-separated like "2,3,4"
					var strSourceFiles = arrParams_a[2];
					var arrSourceFiles = [];
					
					if (strSourceFiles.indexOf(',') > -1)
					{
						// Multiple source files
						var arrSourceParts = strSourceFiles.split(',');
						for (intI = 0; intI < arrSourceParts.length; intI++)
						{
							intSourceFile = getInt(arrSourceParts[intI].trim(), 10);
							if (intSourceFile >= 0)
							{
								arrSourceFiles.push(intSourceFile);
							}
						}
					}
					else
					{
						// Single source file (backwards compatibility)
						intSourceFile = getInt(strSourceFiles, 10);
						if (intSourceFile >= 0)
						{
							arrSourceFiles.push(intSourceFile);
						}
					}
					
					if (arrSourceFiles.length === 0)
					{
						errorOutput("No valid source files specified.");
						ready('cmdLink');
						blnProcessComplete = true;
					}
					
					if (!blnProcessComplete)
					{
						var strPlugin = arrParams_a[3];
						strArguments = arrParams_a.slice(4).join(' ');

						// Create empty files up to the maximum file number needed
						createEmptyFilesUpTo(intDestFile);
						for (intI = 0; intI < arrSourceFiles.length; intI++)
						{
							createEmptyFilesUpTo(arrSourceFiles[intI]);
						}
						
						// Call modified linkFile with array of source files
						linkFile(intDestFile, arrSourceFiles, strPlugin, strArguments);
						blnProcessComplete = true;
					}
				}
			}
			else
			{
				// Event-based linking
				var strEvent = varArg1;
				
				if (arrParams_a.length === 2)
				{
					// Remove event link: "link drop"
					intExistingIndex = findEventByName(strEvent);
					if (intExistingIndex >= 0)
					{
						m_arrLinkEvents.splice(intExistingIndex, 1);
						appendOutput("Event link removed: " + strEvent, false, true);
					}
					else
					{
						appendOutput("No event link found for: " + strEvent, false, true);
					}
					ready('cmdLink');
					blnProcessComplete = true;
				}
				else
				{
					// Add/overwrite event link: "link drop chatgpt translate to korean"
					var strTransformer = arrParams_a[2];
					strArguments = arrParams_a.slice(3).join(' ');

					if (!endsWith(strTransformer, '.xfrm'))
					{
						strTransformer += '.xfrm';
					}

					// Check if event already exists and remove it
					intExistingIndex = findEventByName(strEvent);
					if (intExistingIndex >= 0)
					{
						m_arrLinkEvents.splice(intExistingIndex, 1);
						appendOutput("Event link replaced: " + strEvent + " => " + strTransformer + ":" + strArguments, false, true);
					}
					else
					{
						appendOutput("Event link added: " + strEvent + " => " + strTransformer + ":" + strArguments, false, true);
					}

					m_arrLinkEvents.push({ eventname: strEvent, transformer: strTransformer, arg: strArguments });
					ready('cmdLink');
					blnProcessComplete = true;
				}
			}
		}
	}
	
	function cmdList(arrCurrentCode_a, strSelection_a)
	{
		var intIndent = 0;
		var intIndentOffsetPre = 0;
		var intIndentOffsetPost = 0;

		if (arrCurrentCode_a.length > 0)
		{
			var objRange = parseRange(strSelection_a);

			if ((arrCurrentCode_a.length > m_MAXLISTLINES) && (objRange.from === -Infinity) && (objRange.to === Infinity))
			{
				errorOutput("Too many lines, list a range.");
			}
			else
			{
				processArray(arrCurrentCode_a, function(objLine_a)
				{
					var blnContinue = true;
					var intLineNumber = objLine_a.ln;

					if ((objRange.from !== -Infinity) && (intLineNumber < objRange.from))
					{
						blnContinue = false;
					}

					if ((objRange.to !== Infinity) && (intLineNumber > objRange.to))
					{
						blnContinue = false;
					}

					if (blnContinue)
					{
						var strIndent = '';

						intIndentOffsetPre = getIndentOffset(objLine_a.lc, false);
						intIndentOffsetPost = getIndentOffset(objLine_a.lc, true);

						intIndent += intIndentOffsetPre;
						if (intIndent > 0)
						{
							strIndent = new Array(intIndent + 1).join('\t');
						}

						var strLineNumber = padWithSpaces(intLineNumber, m_LINENUMBERWIDTH);
						var strLine = '';
						var strLineCode = objLine_a.lc.trim();
						
						if (strLineCode.length > 0)
						{
							strLine = strLineNumber + '\t' + strIndent + strLineCode;
						}
						else
						{
							strLine = strLineNumber + '\t';
						}
						
						appendOutput(strLine, true);

						intIndent += intIndentOffsetPost;
					}
				});
			}
		}
		ready('cmdList');
	}

	function cmdLogin(arrParams_a)
	{
		var blnImmediate = true;
		var strCommand = '';
		var strUsername = m_strUsername;
		var strPassword = '';

		if (m_blnLoginMode)
		{
			m_blnLoginMode = false;
			m_strUsername = '';
			if (arrParams_a.length === 0)
			{
				blnImmediate = true;
				errorOutput("Missing parameters.");
			}
			else
			{
				strPassword = arrParams_a[0].trim();

				blnImmediate = false;
				strCommand = 'login ' + strUsername + ' ' + strPassword;
				handleServerCommands(strCommand, 0, cbLogin, true);
			}
		}
		else
		{
			if (arrParams_a.length === 1)
			{
				blnImmediate = true;
				errorOutput("Missing parameters.");
			}
			else if (arrParams_a.length === 2)
			{
				strUsername = arrParams_a[1].trim();

				if (window.g_objCyborgShellConfig && window.g_objCyborgShellConfig.nopasswords === true)
				{
					// this install has no passwords (NOPASSWORDS in inc-env.php): the name alone, no prompt
					blnImmediate = false;
					strCommand = 'login ' + strUsername + ' -';
					handleServerCommands(strCommand, 0, cbLogin, true);
				}
				else
				{
					blnImmediate = false;
					m_blnLoginMode = true;
					m_strUsername = strUsername;
					passwordMode(true);
				}
			}
			else if (arrParams_a.length > 2)
			{
				strUsername = arrParams_a[1].trim();
				strPassword = arrParams_a[2].trim();

				blnImmediate = false;
				strCommand = 'login ' + strUsername + ' ' + strPassword;
				handleServerCommands(strCommand, 0, cbLogin, true);
			}
		}

		if (blnImmediate)
		{
			ready('cmdLogin');
		}
	}

	function cmdLTR(blnReady_a)
	{
		m_blnRTL = false;
		//m_objOutput.removeClass("rtlo");
		m_objInput.removeClass("rtli");
		
		if (blnReady_a)
		{
			ready('cmdLTR');
		}
	}

	function cmdMimeType(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			var strMimeType = arrParams_a[1].trim();
			if (strMimeType.length > 0)
			{
				var strMimeTypeEditorFrom = m_arrFiles[m_intCurrentFile].mte;
				var strMimeTypeEditorTo = findMimeTypeEditor('', strMimeType);
				
				if (strMimeTypeEditorFrom === strMimeTypeEditorTo)
				{
					// mimetype can change but no need to change editor behaviour
					m_arrFiles[m_intCurrentFile].mt = findMimeType('', strMimeType);
				}
				else
				{
					// we need to change editor behaviour, for now we don't cater for HEX back to TEXT
	//alert("from:" + strMimeTypeEditorFrom + ", to:" + strMimeTypeEditorTo);				
					var strContent = build(m_arrFiles[m_intCurrentFile].cd);
					
					m_arrFiles[m_intCurrentFile].mte = strMimeTypeEditorTo;
					m_arrFiles[m_intCurrentFile].cd = unbuild(strContent, m_arrFiles[m_intCurrentFile].mte);
				}
			}
		}
		else
		{
			appendOutput(m_arrFiles[m_intCurrentFile].mt);
		}

		ready('cmdMimeType');
	}

	function cmdNew()
	{
		m_arrFiles[m_intCurrentFile].fn = m_NEWFILENAME;
		m_arrFiles[m_intCurrentFile].mt = findMimeType('', m_MIME_TEXTJAVASCRIPT);
		m_arrFiles[m_intCurrentFile].mte = findMimeTypeEditor('', m_MIME_TEXTJAVASCRIPT);
		m_arrFiles[m_intCurrentFile].raw = '';
		m_arrFiles[m_intCurrentFile].rs = 0;
		m_arrFiles[m_intCurrentFile].cd = [];
		m_arrFiles[m_intCurrentFile].st = '';
		m_arrFiles[m_intCurrentFile].dt = false;
		ready('cmdNew');
	}
	
	function cmdNewFile(arrParams_a)
	{
		// Parse arrParams_a to extract parameters and call newFile
		var strMimeType = m_MIME_TEXTJAVASCRIPT;
		var intFile = null;
		
		if (arrParams_a.length > 1)
		{
			var intParam = getInt(arrParams_a[1].trim(), 10);
			if (!isNaN(intParam) && intParam > 0)
			{
				intFile = intParam;
			}
		}
		
		newFile(strMimeType, intFile, false);
	}	

	function cmdPaste(arrParams_a)
	{
		if (arrParams_a.length > 2)
		{
			var intLineNumber = getInt(arrParams_a[1].trim(), 10);
			var intFile = getInt(arrParams_a[2].trim(), 10);
			if ((intLineNumber > 0) && (intFile > 0) && (intFile <= m_intFiles))
			{
				var strStart = "";
				var strEnd = "";
				var strMiddle = "";
				var strNewCode = "";
				var strLine = '';
				var strLineCode = '';
				
				// take up to intLineNumber from current File into start
				// AND take from intLineNumber from current File into end
				processArray(m_arrFiles[m_intCurrentFile].cd, function(objLine_a)
				{
					if (objLine_a.ln < intLineNumber)
					{
						if (strStart.length > 0)
						{
							strStart += '\r\n';
						}

						strLine = '';
						strLineCode = objLine_a.lc.trim();
						if (strLineCode.length > 0)
						{
							strLine = strLineCode;
						}
						strStart += strLine;
					}
					else
					{
						if (strEnd.length > 0)
						{
							strEnd += '\r\n';
						}

						strLine = '';
						strLineCode = objLine_a.lc.trim();
						if (strLineCode.length > 0)
						{
							strLine = strLineCode;
						}
						strEnd += strLine;
					}
				});

				// take all the lines from intFile into middle
				processArray(m_arrFiles[intFile].cd, function(objLine_a)
				{
					if (strMiddle.length > 0)
					{
						strMiddle += '\r\n';
					}

					strLine = '';
					strLineCode = objLine_a.lc.trim();
					if (strLineCode.length > 0)
					{
						strLine = strLineCode;
					}
					strMiddle += strLine;
				});

				// join start + middle + end
				strNewCode = strStart;
				if (strNewCode.length > 0)
				{
					strNewCode += '\r\n';
				}
				strNewCode += strMiddle;
				if (strNewCode.length > 0)
				{
					strNewCode += '\r\n';
				}
				strNewCode += strEnd;
				m_arrFiles[m_intCurrentFile].cd = unbuild(strNewCode, m_arrFiles[m_intCurrentFile].mte);
				m_arrFiles[m_intCurrentFile].dt = true;
				
				updateLinkedFiles(m_intCurrentFile);
			}
			else
			{
				errorOutput("Invalid parameters.");
			}
		}
		else
		{
			errorOutput("Missing parameters.");
		}

		ready('cmdPaste');
	}
	
	function cmdProject(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			var strAction = arrParams_a[1].trim().toLowerCase();
			
			if (strAction === 'save')
			{
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					cmdProjectSave(arrParams_a);
				}
			}
			else if (strAction === 'load')
			{
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					cmdProjectLoad(arrParams_a);
				}
			}
			else
			{
				// Set project name
				m_strProjectName = arrParams_a[1].trim();
				appendOutput("Project name set to: " + m_strProjectName, false, true);
				ready('cmdProject');
			}
		}
		else
		{
			if (m_strProjectName.length > 0)
			{
				appendOutput("Current project: " + m_strProjectName, false, true);
			}
			else
			{
				appendOutput("No project name set.", false, true);
			}
			ready('cmdProject');
		}
	}

	function cmdProjectLoad(arrParams_a)
	{
		if (arrParams_a.length > 2)
		{
			var strFilename = arrParams_a[2].trim();
			if (!endsWith(strFilename, '.prj'))
			{
				strFilename += '.prj';
			}

			loadFile(strFilename, function(objResponse_a)
			{
				if (objResponse_a.error.length === 0)
				{
					try
					{
						var strContent = objResponse_a.content;
						var objProject = JSON.parse(strContent);

						// Reset file system

						m_arrFiles = [
							createNewFile([], "Run Space", m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0)
						];
						m_strProjectName = objProject.projectName || '';
						m_strProjectFilename = strFilename;
						m_intFiles = objProject.files.length + 1 || 1;
						m_intCurrentFile = 1;

						if (!objProject.files || objProject.files.length === 0)
						{
							finishProjectLoad();
							return;
						}

						// Prepare queue of load "files" to preserve slot/index order
						var arrQueue = [];
						for (var intFile = 0; intFile < objProject.files.length; intFile++)
						{
							arrQueue.push({ fileInfo: objProject.files[intFile], idx: (intFile + 1) });
						}

						// Process files
						function next()
						{
							if (arrQueue.length === 0)
							{
								finishProjectLoad();
								return;
							}

							var objFile = arrQueue.shift();
							var objFileInfo = objFile.fileInfo;
							var intFileIndex = objFile.idx;

							if (objFileInfo.fn === 'Unnamed File')
							{
								m_arrFiles[intFileIndex] = createNewFile([], objFileInfo.fn, objFileInfo.mt, objFileInfo.mte, false, '', 0);
								m_arrFiles[intFileIndex].ln = objFileInfo.ln;
								m_arrFiles[intFileIndex].pl = objFileInfo.pl;
								m_arrFiles[intFileIndex].arg = objFileInfo.arg;
								m_arrFiles[intFileIndex].fl = objFileInfo.fl;
								m_arrFiles[intFileIndex].st = objFileInfo.st;
								next();
							}
							else
							{
								loadFile(objFileInfo.fn, function(objFileResponse_a)
								{
									if (objFileResponse_a.error.length === 0)
									{
										strContent = objFileResponse_a.content;

										m_arrFiles[intFileIndex] = createNewFile([], objFileInfo.fn, objFileInfo.mt, objFileInfo.mte, false, strContent, strContent.length);
										var arrUnbuilt = unbuild(strContent, objFileInfo.mte);	// this is the editable version
										m_arrFiles[intFileIndex].cd = arrUnbuilt;
										
										m_arrFiles[intFileIndex].ln = objFileInfo.ln;
										m_arrFiles[intFileIndex].pl = objFileInfo.pl;
										m_arrFiles[intFileIndex].arg = objFileInfo.arg;
										m_arrFiles[intFileIndex].fl = objFileInfo.fl;
										m_arrFiles[intFileIndex].st = objFileInfo.st;

										appendOutput("File loaded: " + objFileInfo.fn, false, true);
									}
									else
									{
										errorOutput("Could not load " + objFileInfo.fn);
										m_arrFiles[intFileIndex] = createNewFile([], objFileInfo.fn, objFileInfo.mt, objFileInfo.mte, false, '', 0 );

										m_arrFiles[intFileIndex].ln = objFileInfo.ln;
										m_arrFiles[intFileIndex].pl = objFileInfo.pl;
										m_arrFiles[intFileIndex].arg = objFileInfo.arg;
										m_arrFiles[intFileIndex].fl = objFileInfo.fl;
										m_arrFiles[intFileIndex].st = objFileInfo.st;
									}
									next();
								});
							}
						}
						next();

						function finishProjectLoad()
						{
							// Now that all slots are filled, resolve links and rebuild linked files
							for (var intFile = 0; intFile < m_intFiles; intFile++)
							{
								var intLinkTo = m_arrFiles[intFile].ln;
								if (intLinkTo !== null)
								{
									if (intLinkTo >= 0 && intLinkTo < m_arrFiles.length && m_arrFiles[intLinkTo])
									{
										if (m_arrFiles[intLinkTo].cd.length > 0)
										{
											//var strSourceCode = build(m_arrFiles[intLinkTo].cd);
											updateLinkedFile(m_arrFiles[intLinkTo], m_arrFiles[intFile], function() {});
										}
									}
								}
							}
							appendOutput("Project loaded: " + m_strProjectName, false, true);
							ready('cmdProjectLoad');
						}
					}
					catch (objException_a)
					{
						errorOutput("Error parsing project file: " + objException_a.message);
						ready('cmdProjectLoad');
					}
				}
				else
				{
					errorOutput("Error loading project: " + objResponse_a.error);
					ready('cmdProjectLoad');
				}
			});
		}
		else
		{
			errorOutput("Missing filename.");
			ready('cmdProjectLoad');
		}
	}

	function cmdProjectSave(arrParams_a)
	{
		if (arrParams_a.length > 2)
		{
			var strFilename = arrParams_a[2].trim();
			
			// Add .prj if not present
			if (!endsWith(strFilename, '.prj'))
			{
				strFilename += '.prj';
			}
			
			var objProject = {
				projectName: m_strProjectName,
				files: []
			};
			
			// Save file metadata (not content)
			var blnIgnoreFirst = true;
			processArray(m_arrFiles, function(objFile_a)
			{
				if (blnIgnoreFirst)
				{
					blnIgnoreFirst = false;
				}
				else
				{
					objProject.files.push({
						fn: objFile_a.fn,
						mt: objFile_a.mt,
						mte: objFile_a.mte,
						ln: objFile_a.ln,
						pl: objFile_a.pl,
						arg: objFile_a.arg,
						fl: objFile_a.fl,
						st: objFile_a.st
						// Deliberately exclude: raw, rs, cd, dt
					});
				}
			});
			
			var strProjectJson = JSON.stringify(objProject, null, 2);
			
			saveFile(strFilename, strProjectJson, function(objResponse_a)
			{
				if (objResponse_a.error.length === 0)
				{
					m_strProjectFilename = strFilename;
					appendOutput("Project saved to: " + strFilename, false, true);
				}
				else
				{
					errorOutput("Error saving project: " + objResponse_a.error);
				}
				ready('cmdProjectSave');
			});
		}
		else
		{
			errorOutput("Missing filename.");
			ready('cmdProjectSave');
		}
	}
	
	function cmdRenum()
	{
		m_arrFiles[m_intCurrentFile].cd = unbuild(build(m_arrFiles[m_intCurrentFile].cd, false), m_arrFiles[m_intCurrentFile].mte);
		ready('cmdRenum');
	}

	function cmdReset(blnSuppressReady_a)
	{
		m_arrCommandHistory = [];
		m_intHistoryIndex = -1;

		m_intFiles = 2;
		m_intCurrentFile = 1;
		m_arrFiles = [
			createNewFile([], "Run Space", m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0),
			createNewFile([], m_NEWFILENAME, m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0)
		];
		m_arrOutput = [];
		eval("m_objG = {};");
		m_blnRTL = false;
		eval("m_objG.console = m_objThis;");

		clearInput('cmdReset');
		clearOutput();
		
		if (m_blnLocalStorageAvailable)
		{
			appendOutput("Local storage is available.", false, true);
		}
		else
		{
			appendOutput("Local storage is UNAVAILABLE.", false, true);
		}

		//var strCommand = 'run desktop.js';
		//var arrParams = strCommand.split(' ');
		//cmdRun(arrParams);
		if (jsconnectEnabled())
		{
			jsconnectStart(jsconnectStatus, function(blnOk_a, strError_a)
			{
				if (blnOk_a) { cmdResetLogin(blnSuppressReady_a); } else { errorOutput('Secure connection failed: ' + strError_a); }
			});
		}
		else
		{
			cmdResetLogin(blnSuppressReady_a);
		}
	}

	// the login the page starts with: from the link, the token held, or the device cookie
	function cmdResetLogin(blnSuppressReady_a)
	{
		var strReturn = '';

		if (zwtFromHash().length > 0)
		{
			// arrived from a related site (or the hub) with the login in the link: it becomes this site's login
			zwtSet(zwtFromHash());
			zwtDropHash();
			cmdZwtLogin(blnSuppressReady_a);
		}
		else if (zwtReturnFromHash().length > 0)
		{
			// this is the hub and a spoke sent the browser here: back with the login when there is one, else it is
			// remembered and the login here sends the browser back
			strReturn = zwtReturnFromHash();
			zwtDropHash();
			if (zwtGet().length > 0)
			{
				zwtGo(strReturn + m_ZWTHASH + encodeURIComponent(zwtGet()));
			}
			else
			{
				zwtSessionSet(m_ZWTRETURNKEY, strReturn);
				cmdValidateCookie(blnSuppressReady_a);
			}
		}
		else if ((getCookie(m_COOKIENAME).length === 0) && (zwtGet().length > 0))
		{
			// no device cookie here but a token from before: the login put back by it
			cmdZwtLogin(blnSuppressReady_a);
		}
		else if (zwtIsSpoke() && (zwtGet().length === 0))
		{
			// a spoke with no login: the hub has it, or has the login form
			zwtToHub(blnSuppressReady_a);
		}
		else
		{
			cmdValidateCookie(blnSuppressReady_a);
		}
	}
	
	function cmdRTL(blnReady_a)
	{
		m_blnRTL = true;
		//m_objOutput.addClass("rtlo");
		m_objInput.addClass("rtli");
		
		if (blnReady_a)
		{
			ready('cmdRTL');
		}
	}

	function cmdRun(arrParams_a)
	{
		var blnImmediate = true;
		var strBuild = '';

		if (arrParams_a.length > 1)
		{
			if (m_blnLocalStorageSpace)
			{
				errorOutput('Invalid operation for the local space.');
			}
			else
			{
				var strFilename = arrParams_a[1].trim();
				if (strFilename.length > 0)
				{
					blnImmediate = false;
					loadProgram(strFilename, function(objResponse_a)
					{
						var strContent = objResponse_a.content;
						if (strContent.length > 0)
						{
							m_arrFiles[0].fn = strFilename;
							m_arrFiles[0].mt = findMimeType(strFilename, '');
							m_arrFiles[0].mte = findMimeTypeEditor(strFilename, '');
							m_arrFiles[0].raw = strContent;
							m_arrFiles[0].rs = strContent.length;
							m_arrFiles[0].cd = unbuild(strContent, m_arrFiles[0].mte);
							m_arrFiles[0].dt = false;
							strBuild = build(m_arrFiles[0].cd, false);
							
							runJS(strBuild, arrParams_a);
						}
					});
				}
			}
		}

		if (blnImmediate)
		{
			strBuild = build(m_arrFiles[m_intCurrentFile].cd, false);
			runJS(strBuild);
		}
	}

	function cmdSaveAll()
	{
		if (m_blnLocalStorageSpace)
		{
			errorOutput('Invalid operation for the local space.');
			return;
		}

		var intFile = 0;
		var arrFiles = [];
		
		processArray(m_arrFiles, function(objFile_a)
		{
			if (objFile_a.dt && objFile_a.fn !== m_NEWFILENAME)
			{
				arrFiles.push(intFile);
			}
			intFile++;
		});
		
		function next()
		{
			if (arrFiles.length > 0)
			{
				var intFile = arrFiles.pop();

				function saved()
				{
					m_arrFiles[intFile].dt = false;
					next();
				}
				
				var strContent = build(m_arrFiles[intFile].cd, true);
				var strFilename = m_arrFiles[intFile].fn;
				saveFile(strFilename, strContent, saved);
			}
			else
			{
				ready('cmdSaveAll');
			}
		}
		
		next();
	}
	
	function cmdSpace(arrParams_a, strInput_a)
	{
	   if (arrParams_a.length > 1 && arrParams_a[1].trim().toLowerCase() === 'local')
	   {
		   if (m_blnLocalStorageAvailable)
		   {
			   m_blnGoogleSpace = false;
			   m_blnLocalStorageSpace = true;
			   appendOutput("Space is now local.", false, true);
			   ready('cmdSpace');
		   }
		   else
		   {
			   errorOutput("Local storage unavailable.");
			   ready('cmdSpace');
		   }
	   }
	   else if (arrParams_a.length > 1 && ((arrParams_a[1].trim().toLowerCase() === 'google') || (arrParams_a[1].trim().toLowerCase() === 'drive.google.com')))
	   {
		   if (Date.now() < m_intGoogleAccessTokenExpiry)
		   {
			   m_blnLocalStorageSpace = false;
			   m_blnGoogleSpace = true;
			   appendOutput("Space is now drive.google.com.", false, true);
			   ready('cmdSpace');
		   }
		   else
		   {
			   cyborgConnectDrive(function(strAccessToken_a, intExpiresIn_a)
			   {
				   m_strGoogleAccessToken = strAccessToken_a;
				   m_intGoogleAccessTokenExpiry = calculateExpiryTime(intExpiresIn_a);
				   m_blnLocalStorageSpace = false;
				   m_blnGoogleSpace = true;
				   appendOutput("Space is now drive.google.com.", false, true);
				   ready('cmdSpace');
			   }, function()
			   {
				   errorOutput("drive.google.com unavailable.");
				   ready('cmdSpace');
			   });
		   }
	   }
	   else if (arrParams_a.length > 1)
	   {
		   // Switching to a server space: leaves the local and the drive.google.com spaces
		   m_blnLocalStorageSpace = false;
		   m_blnGoogleSpace = false;
		   handleServerCommands(strInput_a, 1);
	   }
	   else
	   {
		   if (m_blnLocalStorageSpace)
		   {
			   appendOutput("local", false, true);
			   ready('cmdSpace');
		   }
		   else if (m_blnGoogleSpace)
		   {
			   appendOutput("drive.google.com", false, true);
			   ready('cmdSpace');
		   }
		   else
		   {
			   handleServerCommands(strInput_a, 1);
		   }
	   }
	}
   
	function cmdTouch(arrParams_a)
	{
		if (arrParams_a.length > 1)
		{
			var intFile = getInt(arrParams_a[1].trim(), 10);
			if (intFile < 0)
			{
				errorOutput("Invalid file number.");
				ready('cmdTouch');
			}
			else if (intFile >= m_intFiles)
			{
				errorOutput("File does not exist.");
				ready('cmdTouch');
			}
			else
			{
				m_arrFiles[intFile].dt = true; 
				
				// Update file stats and trigger cascade
				updateFileStats(intFile);
				updateLinkedFiles(intFile);
				ready('cmdTouch');
			}
		}
		else
		{
			errorOutput("Missing file number.");
			ready('cmdTouch');
		}
	}

	function cmdType(arrParams_a)
	{
		if (m_blnLocalStorageSpace)
		{
			errorOutput('Invalid operation for the local space.');
			return;
		}

		var blnImmediate = true;

		if (arrParams_a.length > 1)
		{
			var strFilename = arrParams_a[1].trim();
			var strSelection = arrParams_a[2];

			if (strFilename.length > 0)
			{
				loadProgram(strFilename, function(objResponse_a)
				{
					blnImmediate = false;
					var arrCurrentCode = unbuild(objResponse_a.content, m_EDIT_TEXT);
					cmdList(arrCurrentCode, strSelection);
				});
			}
		}

		if (blnImmediate)
		{
			ready('cmdType');
		}
	}

	function cmdValidateCookie(blnSuppressReady_a)
	{
		var strCookie = getCookie(m_COOKIENAME);
		var strCommand = 'validatecookie ' + strCookie;

		processCommand(strCommand, null, blnSuppressReady_a);
	}

	// login by the single-login token held: the server gives this site's device key for it, then the cookie is validated
	// as after a login; a token no related site knows is dropped
	function cmdZwtLogin(blnSuppressReady_a)
	{
		handleServerCommands('zwtlogin ' + zwtGet(), 0, function(objResponse_a)
		{
			if (objResponse_a.error.length === 0)
			{
				cbLogin(objResponse_a);
			}
			else
			{
				zwtClear();
				if (zwtIsSpoke())
				{
					zwtToHub(blnSuppressReady_a);
				}
				else
				{
					cmdValidateCookie(blnSuppressReady_a);
				}
			}
		}, true, true);
	}
	
	function cmdWidth()
	{
		var intWidth = getCharWidth();
		appendOutput(intWidth, false, true);
	}
	
	function cmdZClear()
	{
		m_arrByteCounts = new Array(256);
		m_arrByteAddresses = new Array(256);
		m_arrOffsets = new Array(256);
		m_binROM = null;
		
		$('#ge-clilock').html('');
		
		ready('cmdZClear');
	}
	
	function cmdZROM()
	{
		// Create file input element dynamically
		var objInput = document.createElement('input');
		objInput.type = 'file';
		objInput.accept = '.bin,.rom,.jpg,.png';
		
		objInput.onchange = function(objEvent_a)
		{
			var objFile = objEvent_a.target.files[0];
			if (objFile)
			{
				var objReader = new FileReader();
				
				objReader.onload = function(objReaderEvent_a)
				{
					var binROM = new Uint8Array(objReaderEvent_a.target.result);
					processZROM(binROM, objFile.name);
					$('#ge-clilock').html('*LOCKED* ');
				};
				
				objReader.onerror = function()
				{
					errorOutput("Failed to read ROM file: " + objFile.name);
					ready('cmdZROM');
				};
				
				objReader.readAsArrayBuffer(objFile);
			}
			else
			{
				appendOutput("No file selected");
				ready('cmdZROM');
			}
		};
		
		// Trigger file browser
		objInput.click();
	}

	function processZROM(binROM_a, strName_a)
	{
		var strName = strName_a;
		if (strName === undefined) { strName = "ROM"; }
		
		// Limit to 64KB for 16-bit addressing (Z80 style)
		var intROMSize = Math.min(binROM_a.length, 65536);
		
		// Map the ROM (up to 64KB)
		var arrMemoryBlocks = [
			{ start: 0, size: intROMSize }
		];
		
		zosciiMap(binROM_a, arrMemoryBlocks);
		
		appendOutput("ZOSCII ROM loaded");
		ready('processZROM');
	}
	
	// ZOSCII
	function bytesToString(arrResult_a)
	{
		return String.fromCharCode.apply(null, arrResult_a);
	}
	
	function zosciiDecode(binAddressBinary_a)
	{
		var intI;
		var intAddressCount = binAddressBinary_a.length / 2;
		var binResult = new Uint8Array(intAddressCount);
		
		for (intI = 0; intI < intAddressCount; intI++)
		{
			// Little-endian: low byte first, high byte second
			var intAddress = binAddressBinary_a[intI * 2] | (binAddressBinary_a[intI * 2 + 1] << 8);
			binResult[intI] = m_binROM[intAddress];
		}
		
		return binResult;
	}

	function zosciiEncode(mixedInputData_a)
	{
		var intI;
		var intResultIndex = 0;
		var intResultCount = 0;
		var intIndex;
		
		// Convert input to consistent format
		var arrInputData;
		
		if (typeof mixedInputData_a === 'string') 
		{
			arrInputData = new TextEncoder().encode(mixedInputData_a);
		} 
		else 
		{
			arrInputData = mixedInputData_a;
		}
		
		// Count valid results
		for (intI = 0; intI < arrInputData.length; intI++)
		{
			intIndex = arrInputData[intI];
			
			if (intIndex >= 0 && intIndex < 256 && m_arrByteAddresses[intIndex] && m_arrByteAddresses[intIndex].length > 0)
			{
				intResultCount++;
			}
		}
		
		// Allocate binary result (2 bytes per address)
		var binResult = new Uint8Array(intResultCount * 2);
		
		for (intI = 0; intI < arrInputData.length; intI++)
		{
			intIndex = arrInputData[intI];
			
			if (intIndex >= 0 && intIndex < 256 && m_arrByteAddresses[intIndex] && m_arrByteAddresses[intIndex].length > 0)
			{
				var intRandomPick = Math.floor(Math.random() * m_arrByteAddresses[intIndex].length);
				var intAddress = m_arrByteAddresses[intIndex][intRandomPick];
				
				// Pack as little-endian
				binResult[intResultIndex * 2] = intAddress & 0xFF;              // Low byte
				binResult[intResultIndex * 2 + 1] = (intAddress >> 8) & 0xFF;   // High byte
				intResultIndex++;
			}
		}
		
		return binResult;
	}

	function zosciiMap(binROM_a, arrMemoryBlocks_a)
	{
		var intI;
		var intBlock;
		
		var intAddress;
		var intByte;
		var objBlock;
		
		// Initialize counters
		for (intI = 0; intI < 256; intI++)
		{
			m_arrByteCounts[intI] = 0;
		}
		
		// Pass 1: Count occurrences by iterating through blocks
		for (intBlock = 0; intBlock < arrMemoryBlocks_a.length; intBlock++)
		{
			objBlock = arrMemoryBlocks_a[intBlock];
			for (intAddress = objBlock.start; intAddress < (objBlock.start + objBlock.size); intAddress++)
			{
				intByte = binROM_a[intAddress];
				m_arrByteCounts[intByte]++;
			}
		}
		
		// Pass 2: Pre-allocate exact-sized arrays
		for (intI = 0; intI < 256; intI++)
		{
			m_arrByteAddresses[intI] = new Array(m_arrByteCounts[intI]);
			m_arrOffsets[intI] = 0;
		}
		
		// Pass 3: Populate arrays by iterating through blocks
		for (intBlock = 0; intBlock < arrMemoryBlocks_a.length; intBlock++)
		{
			objBlock = arrMemoryBlocks_a[intBlock];
			for (intAddress = objBlock.start; intAddress < (objBlock.start + objBlock.size); intAddress++)
			{
				intByte = binROM_a[intAddress];
				m_arrByteAddresses[intByte][m_arrOffsets[intByte]] = intAddress;
				m_arrOffsets[intByte]++;
			}
		}

		m_binROM = binROM_a;
	}

	// callbacks
	function cbLogin(objResponse_a)
	{
		setCookie(m_COOKIENAME, objResponse_a.devicekey, m_COOKIEEXPIRYDAYS);
		if (objResponse_a.zwt && (String(objResponse_a.zwt).length > 0))
		{
			zwtSet(String(objResponse_a.zwt));
		}
		if ((zwtSessionGet(m_ZWTRETURNKEY).length > 0) && (zwtGet().length > 0))
		{
			// a spoke sent the browser to this hub for the login: back it goes with it
			zwtGo(zwtSessionGet(m_ZWTRETURNKEY) + m_ZWTHASH + encodeURIComponent(zwtGet()));
			zwtSessionSet(m_ZWTRETURNKEY, '');
		}
		else
		{
			cmdValidateCookie(false);
		}
	}

	function cbSpaces(objResponse_a)
	{
		var strMessage = objResponse_a.message;
		var strExtra = '';

		// the browser-side spaces, listed after home: local (when the browser has storage) and drive.google.com
		// (while a Google token is held - the space exists for as long as the sign-in does)
		if (m_blnLocalStorageAvailable)
		{
			strExtra += "\nlocal";
		}

		if ((m_strGoogleAccessToken.length > 0) && (Date.now() < m_intGoogleAccessTokenExpiry))
		{
			strExtra += "\ndrive.google.com";
		}

		if (strExtra.length > 0)
		{
			strMessage = str_replace(strMessage, "home", "home" + strExtra);
		}

		appendOutput(strMessage, false);
	}
	
	function cbStartup(objResponse_a)
	{
		if (objResponse_a.content.length > 0)
		{
			appendOutput(objResponse_a.content, true);
		}
	}
	
	function cbValidateCookie(objResponse_a)
	{
		var blnLoggedIn = (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0))) ? true : false;

		if (lockdownAutorun().length > 0)
		{
			// a locked-down site: its own autorun for every login (the browser's setting is not consulted), and until
			// there is a login the gate, when the site has one, in place of the terminal
			if (m_blnShowStartupText)
			{
				m_blnShowStartupText = false;
				processCommand('startup');
			}
			if (blnLoggedIn)
			{
				gateHide();
				if (!m_blnLockdownRan)
				{
					m_blnLockdownRan = true;
					processCommand(lockdownAutorun());
				}
			}
			else if (lockdownGate())
			{
				gateShow();
			}
		}
		else if (m_blnShowStartupText)
		{
			m_blnShowStartupText = false;
			processCommand('startup');
			
			if (m_strAutorun !== null && m_strAutorun.length > 0)
			{
				processCommand(m_strAutorun);
			}
		}
	}

	// command processors
	function processCommand(strInput_a, cb_a, blnSuppressReady_a)
	{
		var strInput = strInput_a;
		var strFirstChar = strInput[0];

		if (strFirstChar === '!')
		{
			var strTemp = strInput.slice(1);
			var strHandler = loadLocalData(m_LOCALSTORAGECONFIG + 'ai-handler');

			if ((strHandler !== null) && (strHandler.length > 0))
			{
				strInput = 'run ' + strHandler + '.js ' + strTemp;
			}
		}

		var blnSuppressReady = blnSuppressReady_a;
		var arrParams = strInput.split(' ');
		var strCommand = arrParams[0];
		var intLineNumber = getInt(strCommand, 10);
		
		if (blnSuppressReady === undefined)
		{
			blnSuppressReady = false;
		}

		if (strCommand.trim().length === 0)
		{
			appendOutput("");
		}
		else if (!isNaN(intLineNumber))
		{
			// if our command is a number, then we are modifying a line
			// we are adding, replace or deleting a line
			cmdAddReplaceDeleteLine(intLineNumber, strInput, blnSuppressReady);
		}
		else
		{
			// we are processing another command
			switch (strCommand)
			{
				case 'beautify':	// file or internal
				if (arrParams.length === 1)
				{
					cmdBeautify();
				}
				else
				{
					handleServerCommands('run ' + strInput, 1);
				}
				break;
				
				case 'clear':
				case 'cls':
				cmdCLS();
				break;

				case 'config':
				cmdConfig(arrParams);
				break;
				
				case 'ed':
				case 'edit':
				cmdEdit(arrParams);
				break;
				
				case 'file':
				cmdFile(arrParams);
				break;

				case 'filename':
				cmdFilename(arrParams);
				break;

				case 'files':
				cmdFiles();
				break;
				
				case 'flavor':
				case 'flavour':
				cmdFlavour(arrParams);
				break;
				
				case 'link':
				cmdLink(arrParams);
				break;

				case 'list':
				var strSelection = arrParams[1];
				cmdList(m_arrFiles[m_intCurrentFile].cd, strSelection);
				break;

				case 'ltr':
				cmdLTR(true);
				break;

				case 'mimetype':
				cmdMimeType(arrParams);
				break;

				case 'new':
				cmdNew();
				break;
				
				case 'newfile':
				cmdNewFile(arrParams);
				break;
				
				case 'paste':
				cmdPaste(arrParams);
				break;

				case 'project':
				cmdProject(arrParams);
				break;

				case 'renum':
				cmdRenum();
				break;

				case 'reset':
				cmdReset(false);
				break;

				case 'rtl':
				cmdRTL(true);
				break;

				case 'run':
				cmdRun(arrParams, arrParams);
				break;

				case 'touch':
				cmdTouch(arrParams);
				break;

				case 'type':
				cmdType(arrParams);
				break;
				
				case 'width':
				cmdWidth();
				break;

				case 'notes':		// general
				case 'startup':		// general
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					handleServerCommands(strInput, 1, cbStartup);
				}
				break;

				case 'login':		// account
				cmdLogin(arrParams);
				break;

				case 'validatecookie':// account
				handleServerCommands(strInput, 0, cbValidateCookie, blnSuppressReady);
				break;

				case 'spaces':		// file
				handleServerCommands(strInput, 0, cbSpaces, false, true);
				break;

				case 'cat':			// file
				case 'dir':			// file
				case 'ls':			// file
				cmdDir(arrParams, strInput);
				break;

				case 'device':		// general
				case 'devices':		// general
				case 'language':	// general
				case 'languages':	// general

				case 'about':		// account
				case 'admins':		// account
				case 'alias':		// account
				case 'chpwd':		// account
				case 'password':	// account
				case 'logout':		// account
				case 'offline':		// account
				case 'online':		// account
				case 'register':	// account
				case 'username':	// account
				case 'users':		// account

				case 'grant':		// sharing
				case 'keys':		// sharing
				case 'newkey':		// sharing
				case 'projects':	// sharing
				case 'revoke':		// sharing
				case 'shares':		// sharing
				handleServerCommands(strInput, 0);
				break;

				case 'sites':		// account: the related sites sharing this login; sites <n> goes there logged in
				handleServerCommands(strInput, 0);
				break;

				case 'cd':			// file
				case 'chdir':		// file
				case 'cs':			// file
				case 'space':		// file
				cmdSpace(arrParams, strInput);
				break;

				case 'del':			// file
				case 'delete':		// file
				case 'era':			// file
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					handleServerCommands(strInput, 1);
				}
				break;

				case 'help':		// file
				handleServerCommands(strInput, 1);
				break;
				
				case 'load':		// file
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					handleServerCommands(strInput, 1, null, false, false, false, true);
				}
				break;

				case 'saveall':		// file
				cmdSaveAll();
				break;

				case 'save':		// file
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					handleServerCommands(strInput, 1, null, false, false, false, false, true);
				}
				break;

				case 'copy':		// file
				case 'cp':			// file

				case 'mv':			// file
				case 'ren':			// file
				case 'rename':		// file
				if (m_blnLocalStorageSpace)
				{
					errorOutput('Invalid operation for the local space.');
				}
				else
				{
					handleServerCommands(strInput, 2);
				}
				break;

				case 'zclear':
				cmdZClear();
				break;

				case 'zrom':		// prompt for file
				cmdZROM();
				break;

				default:
				processCommandDefault(strInput, arrParams);
				break;
			}
		}
	}
	
	function processCommandDefault(strInput_a)
	{
		var arrParams = strInput_a.split(' ');
		
		if (arrParams[0].indexOf('(') !== -1 || arrParams[0].indexOf(')') !== -1)
		{
			runJS(strInput_a);
		}
		else
		{
			if (!endsWith(arrParams[0], '.js'))
			{
				arrParams[0] = arrParams[0] + '.js';
			}
			arrParams.unshift('run');
			cmdRun(arrParams, arrParams);
		}
	}

	// exposed for API
	this.appendOutput = function(str_a, blnForceLTR_a, blnReverseRTL_a)
	{
		appendOutput(str_a, blnForceLTR_a, blnReverseRTL_a);
	};

	this.clearOutput = function()
	{
		clearOutput();
	};
	
	this.deleteLocalData = function(strFilename_a, cb_a)
	{
		var blnResult = deleteLocalData(m_LOCALSTORAGECONFIG + strFilename_a);
		cb_a(blnResult);
	};
	
	this.end = function()
	{
		ready('end', false);
		//scrollContainer();
	};
	
	this.errorOutput = function(strError_a)
	{
		errorOutput(strError_a);
	};

	this.fileStatus = function(strCurrentStatus_a, strNewStatus_a, blnCheckAllFiles_a)
	{
		var blnCheckAllFiles = blnCheckAllFiles_a || false;
		var blnResult = false;
		
		if (strCurrentStatus_a === '' && blnCheckAllFiles) 
		{
			// Check if ANY file has the new status
			var blnFound = false;
			for (var intI = 0; intI < m_arrFiles.length; intI++) 
			{
				if (m_arrFiles[intI].st === strNewStatus_a) 
				{
					blnFound = true;
					break;
				}
			}
			
			if (!blnFound) 
			{
				m_arrFiles[m_intCurrentFile].st = strNewStatus_a;
				blnResult = true;
			}
		} 
		else 
		{
			// Original behavior - check/set on current file only
			if (m_arrFiles[m_intCurrentFile].st === strCurrentStatus_a) 
			{
//alert(m_arrFiles[m_intCurrentFile].st + ":" + strNewStatus_a);
				m_arrFiles[m_intCurrentFile].st = strNewStatus_a;
				blnResult = true;
			}
		}
		
		return blnResult;
	};
	
	// the API key for a provider: csconfig keeps the keys ZOSCII encoded in local data "zoscii-apikeys" (hex of the
	// little-endian address pairs of a JSON object { "provider": "key", ... }), decoded with the ROM loaded by zrom.
	// Calls back with the key, or with '' when no keys are stored or the provider has none (e.g. ollama needs none).
	// When the keys are stored but locked (no ROM, or the wrong one) it says so and gives the prompt back instead of
	// calling back, so the program stops there rather than carrying on without its key
	// AI calls (and any other program requests) go through here: at most "maxparallel" at once (local data, default 4),
	// the rest wait their turn, so a busy orchestration always leaves the browser connections for the shell's own file
	// loading and saving, which does not queue here. Returns the same done / fail / always promise as $.ajax
	function getMaxParallel()
	{
		var intResult = parseInt(loadLocalData(m_LOCALSTORAGECONFIG + 'maxparallel'), 10);

		if (isNaN(intResult) || (intResult < 1))
		{
			intResult = m_DEFAULTMAXPARALLEL;
		}

		return intResult;
	}

	function startQueuedAjax(objItem_a)
	{
		$.ajax(objItem_a.options).done(function()
		{
			objItem_a.deferred.resolveWith(this, arguments);
		}).fail(function()
		{
			objItem_a.deferred.rejectWith(this, arguments);
		}).always(function()
		{
			m_intAjaxRunning--;
			runQueuedAjax();
		});
	}

	function runQueuedAjax()
	{
		var objItem = null;

		while ((m_arrAjaxQueue.length > 0) && (m_intAjaxRunning < getMaxParallel()))
		{
			objItem = m_arrAjaxQueue.shift();
			m_intAjaxRunning++;
			startQueuedAjax(objItem);
		}
	}

	this.ajax = function(objOptions_a)
	{
		var objDeferred = $.Deferred();

		m_arrAjaxQueue.push({ "options" : objOptions_a, "deferred" : objDeferred });
		runQueuedAjax();

		return objDeferred.promise();
	};

	this.getAPIKey = function(strService_a, cb_a)
	{
		var strAPIKey = '';
		var blnLocked = false;
		var strHex = loadLocalData(m_LOCALSTORAGECONFIG + 'zoscii-apikeys');
		var binAddresses = null;
		var binDecoded = null;
		var strJSON = '';
		var objKeys = null;
		var intI = 0;

		if ((typeof strHex === 'string') && (strHex.length >= 4))
		{
			if (m_binROM === null)
			{
				blnLocked = true;
				errorOutput('API keys are locked. Load your ZOSCII ROM with zrom, then run this again.');
			}
			else
			{
				binAddresses = new Uint8Array(Math.floor(strHex.length / 2));
				for (intI = 0; intI < binAddresses.length; intI++)
				{
					binAddresses[intI] = parseInt(strHex.substr(intI * 2, 2), 16);
				}

				binDecoded = zosciiDecode(binAddresses);
				if (typeof TextDecoder !== 'undefined')
				{
					strJSON = new TextDecoder('utf-8').decode(binDecoded);
				}
				else
				{
					strJSON = bytesToString(binDecoded);
				}

				try
				{
					objKeys = JSON.parse(strJSON);
				}
				catch (objException_a)
				{
					objKeys = null;
					blnLocked = true;
					errorOutput('API keys could not be decoded with this ROM. Load the right ZOSCII ROM with zrom, then run this again.');
				}

				if ((objKeys !== null) && (typeof objKeys === 'object') && (typeof objKeys[strService_a] === 'string'))
				{
					strAPIKey = objKeys[strService_a];
				}
			}
		}

		if (blnLocked)
		{
			ready('getAPIKey');
		}
		else if (m_objThis.isFunction(cb_a))
		{
			cb_a(strAPIKey);
		}
	};
	
	this.getCurrentFile = function()
	{
		return m_arrFiles[m_intCurrentFile];
	};

	this.handleServerCommands = function(strInput_a, intFileCount_a, cb_a)
	{
		handleServerCommands(strInput_a, intFileCount_a, cb_a, true, true, true);
	};
	
	this.injectFile = function(strMimeType_a, strContent_a)
	{
		newFile(strMimeType_a, null, false);
		m_arrFiles[m_intCurrentFile].raw = strContent_a;
		m_arrFiles[m_intCurrentFile].rs = strContent_a.length;
		m_arrFiles[m_intCurrentFile].cd = unbuild(strContent_a, m_arrFiles[m_intCurrentFile].mte);
		m_arrFiles[m_intCurrentFile].dt = false;
	};
	
	this.input = function(strDefault_a, cb_a)
	{
		m_cbInput = cb_a;
		m_intInputDepth++;
		m_strInputDefault = strDefault_a;
		m_objInput.focus();

		afterDOM(function() 
		{
			m_objInput.val(m_strInputDefault);
		});
	};
	
	this.isFunction = function(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	};

	this.loadFile = function(strFilename_a, cb_a)
	{
		loadFile(strFilename_a, cb_a);
	};

	this.serverCommand = function(strCommandLine_a, strContent_a, cb_a)
	{
		serverCommand(strCommandLine_a, strContent_a, cb_a);
	};

	this.applications = function(cb_a)
	{
		applications(cb_a);
	};

	this.listFiles = function(strPattern_a, cb_a)
	{
		listFiles(strPattern_a, cb_a);
	};

	this.deleteFile = function(strFilename_a, cb_a)
	{
		deleteFile(strFilename_a, cb_a);
	};
	
	this.loadLocalData = function(strFilename_a, cb_a)
	{
		var objData = loadLocalData(m_LOCALSTORAGECONFIG + strFilename_a);
		cb_a(objData);
	};
	
	this.saveLocalData = function(strFilename_a, objData_a, cb_a)
	{
		var blnResult = saveLocalData(m_LOCALSTORAGECONFIG + strFilename_a, objData_a);
		cb_a(blnResult);
	};
	
	this.newFile = function(strMimeType_a)
	{
		newFile(strMimeType_a, null, false);
	};

	this.saveFile = function(strFilename_a, objData_a, cb_a)
	{
		saveFile(strFilename_a, objData_a, cb_a);
	};

	this.stop = function()
	{
		ready('stop', false);
		//scrollContainer();
	};
	
	// not usually used from API
	this.onResize = function()
	{
		scrollContainer();
	};

	this.reset = function()
	{
		cmdReset(true);

		// bindings
		// clicking anywhere gives the command line focus, unless the click put focus in another editable element
		// (a field in a desktop form or a program's own input), so typing goes where the user clicked
		// click anywhere to type - unless the click ended a selection: focusing the command input would drop the text
		// just selected (anywhere on the page: a window, a list, a message), and Ctrl+C would then copy nothing
		$(document.body).on('click', function()
		{
			var objActive = document.activeElement;
			var objSelection = window.getSelection ? window.getSelection() : null;
			var blnSelected = !!(objSelection && (objSelection.toString() !== ''));
			var blnOtherEditable = false;

			if (objActive && (objActive !== m_objInput[0]))
			{
				blnOtherEditable = ($(objActive).is('input, textarea, select') || (objActive.isContentEditable === true));
			}

			if (!blnOtherEditable && !blnSelected)
			{
				m_objInput.focus();
			}
		});

		m_objInput.on('paste', function(objEvent_a)
		{
			inputCommand_onPaste(objEvent_a);
		});

		m_objInput.on('keydown', function(objEvent_a)
		{
			inputCommand_onKeyPress(objEvent_a);
		});

		m_objContainer.on('dragleave', function() 
		{
			m_objContainer.removeClass('dragover-highlight');
		});

		m_objContainer.on('dragover', function(objEvent_a) 
		{
			objEvent_a.preventDefault();
			m_objContainer.addClass('dragover-highlight');
		});


		function handleFileDrop(arrDroppedFiles_a)
		{
			var intI;
			var intLoaded = 0;

			// Load all files asynchronously and collect contents
			for (intI = 0; intI < arrDroppedFiles_a.length; intI++)
			{
				// CLAUDE FUCKUP NEXT LINE: a self-running function
				(function(intFile_a) 
				{
					var objFile = arrDroppedFiles_a[intFile_a];
					var objReader = new FileReader();

					objReader.onload = function(objEvent_a)
					{
						arrDroppedFiles_a[intFile_a].content = objEvent_a.target.result; 
						intLoaded++;

						if (intLoaded === arrDroppedFiles_a.length)
						{
							// All files have been loaded, now process!
							doProjectFromDrop(arrDroppedFiles_a);
						}
					};

					objReader.onerror = function(objEvent_a)
					{
						arrDroppedFiles_a[intFile_a].content = null; 
						intLoaded++;

						if (intLoaded === arrDroppedFiles_a.length)
						{
							doProjectFromDrop(arrDroppedFiles_a);
						}
						errorOutput("Failed to read file: " + objFile.name);
					};

					var strMimeTypeEditor = findMimeTypeEditor(objFile.name, objFile.type);
					if (strMimeTypeEditor === m_EDIT_TEXT) 
					{
						objReader.readAsText(objFile);
					} 
					else 
					{
						objReader.readAsBinaryString(objFile);
					}
				})(intI);
			}
		}

		function doProjectFromDrop(arrDroppedFiles_a)
		{
			var arrDroppedFilenames = [];
			var intI;
			var intRawSize;
			var objNewFile;
			var strContent;
			var strFileName = "";
			var strMimeType = "";
			var strMimeTypeEditor = "";

			for (intI = 0; intI < arrDroppedFiles_a.length; intI++)
			{
				arrDroppedFilenames.push(arrDroppedFiles_a[intI].name);
			}

			var intEventIndex = findEventByName("drop");
			
			if (intEventIndex >= 0)
			{
				m_strProjectName = 'DroppedProject';

				var objEvent = m_arrLinkEvents[intEventIndex];
				var strPluginName = objEvent.transformer;
				var objProject = createProjectTemplate(m_strProjectName, arrDroppedFilenames, strPluginName, objEvent.arg);
				
				// Reset file system like cmdProjectLoad does
				m_arrFiles = [
					createNewFile([], "Run Space", m_MIME_TEXTJAVASCRIPT, m_EDIT_TEXT, false, '', 0)
				];
				
				m_intFiles = 1; // Start with just Run Space
				m_intCurrentFile = 1;

				// Now create the project files
				for (intI = 0; intI < objProject.files.length; intI++)
				{
					strFilename = objProject.files[intI].fn;
					
					// note: intFileIndex >= 0 means it was a dropped file, not one created by the project setup
					var intFileIndex = arrDroppedFilenames.indexOf(strFilename);
					
					strContent = "";
					intRawSize = 0;
					if (intFileIndex >= 0)
					{
						strContent = arrDroppedFiles_a[intFileIndex].content;
						intRawSize = arrDroppedFiles_a[intFileIndex].size;

						strMimeType = findMimeType(strFileName, arrDroppedFiles_a[intFileIndex].type);
						strMimeTypeEditor = findMimeTypeEditor(strFileName, arrDroppedFiles_a[intFileIndex].type);

						objNewFile = createNewFile([], strFilename, strMimeType, strMimeTypeEditor, true, strContent, intRawSize);
						objNewFile.cd = unbuild(strContent, strMimeTypeEditor);
					}
					else
					{
						objNewFile = createNewFile([], strFilename, objProject.files[intI].mt, objProject.files[intI].mte, false, strContent, intRawSize);

						objNewFile.ln = objProject.files[intI].ln;
						objNewFile.pl = objProject.files[intI].pl;
						objNewFile.arg = objProject.files[intI].arg;
						objNewFile.cd = unbuild(strContent, m_EDIT_TEXT);
						objNewFile.dt = true;
					}
					
					// Add to array and increment counter
					m_arrFiles.push(objNewFile);
					m_intFiles++;
				}

				// After creating project files, load the drop event transformer
				var intPluginFileIndex = findPluginFile(strPluginName);

				if (intPluginFileIndex !== -1)
				{
					// Plugin file exists but is empty, load its content
					loadFile(strPluginName, function(objResponse_a) 
					{
						if (objResponse_a.error.length === 0) 
						{
							strContent = objResponse_a.content;
							m_arrFiles[intPluginFileIndex].raw = strContent;
							m_arrFiles[intPluginFileIndex].rs = strContent.length;
							m_arrFiles[intPluginFileIndex].cd = unbuild(strContent, m_EDIT_TEXT);
							
							// Now trigger transformations for linked files
							updateLinkedFiles(); // Start with first source file
						}
					});
				}

				appendOutput("Project created from dropped files with event 'drop'.", false, true);
			}
			else
			{
				// Manual/legacy: add/overwrite file slots using loaded content
				for (intI = 0; intI < arrDroppedFiles_a.length; intI++)
				{
					strFileName = arrDroppedFiles_a[intI].name;
					strMimeType = findMimeType(strFileName, arrDroppedFiles_a[intI].type);
					strMimeTypeEditor = findMimeTypeEditor(strFileName, arrDroppedFiles_a[intI].type);
					
					strContent = arrDroppedFiles_a[intI].content;
					intRawSize = arrDroppedFiles_a[intI].size;

					var intSlot = findFileByName(strFileName);

					if (intSlot === -1)
					{
						intSlot = m_arrFiles.length;
						newFile(m_MIME_TEXTJAVASCRIPT, null, true);
					}

					m_arrFiles[intSlot].fn = strFileName;
					m_arrFiles[intSlot].mt = strMimeType;
					m_arrFiles[intSlot].mte = strMimeTypeEditor;
					m_arrFiles[intSlot].raw = strContent;
					m_arrFiles[intSlot].rs = intRawSize;
					m_arrFiles[intSlot].cd = unbuild(strContent, strMimeTypeEditor);
					m_arrFiles[intSlot].dt = true;
				}
				appendOutput("Files loaded (no event detected).", false, true);
			}
		}

		m_objContainer.on('drop', function(objEvent_a) 
		{
			m_objContainer.removeClass('dragover-highlight');
			objEvent_a.preventDefault();

			var arrFiles = objEvent_a.originalEvent.dataTransfer.files;
			// Pass all files to your new handler:
			handleFileDrop(arrFiles);
		});
	};
	
	// ============================================================
	// GOOGLE DRIVE SPACE
	// The file commands over the Drive API with the OAuth token from cyborgConnectDrive (drive.file scope: the
	// files this app created, all in the Drive root; the space is flat like every other). The token lasts as long
	// as Google says (about an hour); when it has run out the next command reconnects (a consent pop-up) and then
	// carries on. Responses are built in the shape postJSON's callers expect: { result, message, content, error,
	// actions, files }.
	// ============================================================

	var m_DRIVEFILES = 'https://www.googleapis.com/drive/v3/files';
	var m_DRIVEUPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
	var m_arrDriveCommands = ['dir', 'ls', 'filelist', 'load', 'save', 'delete', 'del', 'era', 'rename', 'ren', 'mv', 'type', 'cat'];
	// the space is one Drive folder, "CyborgShell" in My Drive (made on first use); the user sees it as a folder
	var m_DRIVEFOLDERNAME = 'CyborgShell';
	var m_strDriveFolderID = '';

	function driveHandlesCommand(strCommand_a)
	{
		return (m_arrDriveCommands.indexOf(String(strCommand_a || '').toLowerCase()) !== -1);
	}

	function driveResponse(strMessage_a, strError_a, strContent_a, arrFiles_a)
	{
		return JSON.stringify({ "result" : (strError_a.length > 0) ? 1 : 0, "message" : strMessage_a, "content" : strContent_a, "error" : strError_a, "actions" : [], "rtllanguage" : false, "files" : arrFiles_a || [], "space" : 'drive.google.com' });
	}

	// a usable token: the one held, or a fresh one through the consent pop-up; cb_a(blnOK)
	function driveEnsureToken(cb_a)
	{
		if ((m_strGoogleAccessToken.length > 0) && (Date.now() < m_intGoogleAccessTokenExpiry))
		{
			cb_a(true);
		}
		else
		{
			cyborgConnectDrive(function(strAccessToken_a, intExpiresIn_a)
			{
				m_strGoogleAccessToken = strAccessToken_a;
				m_intGoogleAccessTokenExpiry = calculateExpiryTime(intExpiresIn_a);
				cb_a(true);
			}, function()
			{
				cb_a(false);
			});
		}
	}

	// one call to the Drive API; a 401 drops the token so the next command reconnects; cb_a(strError, varResult)
	function driveRequest(strMethod_a, strURL_a, varData_a, strContentType_a, blnText_a, cb_a)
	{
		driveEnsureToken(function(blnOK_a)
		{
			if (!blnOK_a)
			{
				cb_a('drive.google.com unavailable.', null);
			}
			else
			{
				$.ajax(
				{
					type : strMethod_a,
					url : strURL_a,
					data : varData_a,
					processData : false,
					contentType : (strContentType_a.length > 0) ? strContentType_a : false,
					dataType : blnText_a ? 'text' : 'json',
					headers : { 'Authorization' : 'Bearer ' + m_strGoogleAccessToken },
					success : function(varResult_a)
					{
						cb_a('', varResult_a);
					},
					error : function(objXHR_a)
					{
						if (objXHR_a && (objXHR_a.status === 401))
						{
							m_strGoogleAccessToken = '';
							m_intGoogleAccessTokenExpiry = 0;
						}

						cb_a('drive.google.com: ' + ((objXHR_a && objXHR_a.status) ? objXHR_a.status + ' ' + (objXHR_a.statusText || '') : 'no reply'), null);
					}
				});
			}
		});
	}

	// the space's folder id, found or created; cb_a(strError, strFolderID)
	function driveFolder(cb_a)
	{
		var strURL = m_DRIVEFILES + '?q=' + encodeURIComponent("name = '" + m_DRIVEFOLDERNAME + "' and mimeType = 'application/vnd.google-apps.folder' and 'root' in parents and trashed = false") + '&fields=' + encodeURIComponent('files(id,name)') + '&pageSize=1';

		if (m_strDriveFolderID.length > 0)
		{
			cb_a('', m_strDriveFolderID);
		}
		else
		{
			driveRequest('GET', strURL, null, '', false, function(strError_a, objResult_a)
			{
				if (strError_a.length > 0)
				{
					cb_a(strError_a, '');
				}
				else if (objResult_a && objResult_a.files && objResult_a.files.length > 0)
				{
					m_strDriveFolderID = objResult_a.files[0].id;
					cb_a('', m_strDriveFolderID);
				}
				else
				{
					driveRequest('POST', m_DRIVEFILES, JSON.stringify({ name : m_DRIVEFOLDERNAME, mimeType : 'application/vnd.google-apps.folder' }), 'application/json; charset=utf-8', false, function(strCreateError_a, objCreated_a)
					{
						if ((strCreateError_a.length === 0) && objCreated_a && objCreated_a.id)
						{
							m_strDriveFolderID = objCreated_a.id;
						}

						cb_a(strCreateError_a, m_strDriveFolderID);
					});
				}
			});
		}
	}

	// every file of the space: [{ id, filename, filesize, modified }], by name; cb_a(strError, arrFiles)
	function driveList(cb_a)
	{
		driveFolder(function(strFolderError_a, strFolderID_a)
		{
			if (strFolderError_a.length > 0)
			{
				cb_a(strFolderError_a, []);
			}
			else
			{
				driveListIn(strFolderID_a, cb_a);
			}
		});
	}

	function driveListIn(strFolderID_a, cb_a)
	{
		var strURL = m_DRIVEFILES + '?q=' + encodeURIComponent("'" + strFolderID_a + "' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'") + '&fields=' + encodeURIComponent('files(id,name,size,modifiedTime)') + '&pageSize=1000&orderBy=name';

		driveRequest('GET', strURL, null, '', false, function(strError_a, objResult_a)
		{
			var arrFiles = [];
			var intI = 0;

			if (strError_a.length === 0)
			{
				for (intI = 0; intI < ((objResult_a && objResult_a.files) ? objResult_a.files.length : 0); intI++)
				{
					arrFiles.push({ id : objResult_a.files[intI].id, filename : objResult_a.files[intI].name, filesize : parseInt(objResult_a.files[intI].size || '0', 10), modified : objResult_a.files[intI].modifiedTime || '' });
				}
			}

			cb_a(strError_a, arrFiles);
		});
	}

	// the file of that name in the space's folder, or null; cb_a(strError, objFile)
	function driveFind(strFilename_a, cb_a)
	{
		var strEscaped = strFilename_a.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

		driveFolder(function(strFolderError_a, strFolderID_a)
		{
			var strURL = m_DRIVEFILES + '?q=' + encodeURIComponent("name = '" + strEscaped + "' and '" + strFolderID_a + "' in parents and trashed = false") + '&fields=' + encodeURIComponent('files(id,name,size)') + '&pageSize=1';

			if (strFolderError_a.length > 0)
			{
				cb_a(strFolderError_a, null);
			}
			else
			{
				driveRequest('GET', strURL, null, '', false, function(strError_a, objResult_a)
				{
					cb_a(strError_a, (strError_a.length === 0 && objResult_a && objResult_a.files && objResult_a.files.length > 0) ? objResult_a.files[0] : null);
				});
			}
		});
	}

	// the MIME type Drive shows a file as (its icon), by extension; everything the shell saves is text
	function driveMimeType(strFilename_a)
	{
		var strExtension = String(strFilename_a || '').toLowerCase().replace(/^.*\./, '');
		var objTypes = { 'js' : 'application/javascript', 'json' : 'application/json', 'html' : 'text/html', 'htm' : 'text/html', 'css' : 'text/css', 'xml' : 'application/xml', 'csv' : 'text/csv', 'md' : 'text/markdown', 'svg' : 'image/svg+xml' };

		return objTypes[strExtension] ? objTypes[strExtension] : 'text/plain';
	}

	function driveGlobToRegex(strPattern_a)
	{
		var strPattern = String(strPattern_a || '').trim();

		if (strPattern.length === 0)
		{
			strPattern = '*';
		}

		return new RegExp('^' + strPattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
	}

	// the commands: parameters as postJSON's callers pass them ({ f1, f2, p1, content })
	function driveCommand(strCommand_a, objParameters_a, cb_a)
	{
		var strCommand = String(strCommand_a || '').toLowerCase();
		var strF1 = String(objParameters_a.f1 || '').trim();
		var strF2 = String(objParameters_a.f2 || '').trim();
		var strP1 = String(objParameters_a.p1 || '').trim();

		if ((strCommand === 'dir') || (strCommand === 'ls') || (strCommand === 'filelist'))
		{
			driveList(function(strError_a, arrFiles_a)
			{
				var objRegex = driveGlobToRegex((strCommand === 'filelist') ? strP1 : (strP1.length > 0 ? strP1 : strF1));
				var arrMatched = [];
				var strList = '';
				var intLongest = 0;
				var intI = 0;

				for (intI = 0; intI < arrFiles_a.length; intI++)
				{
					if (objRegex.test(arrFiles_a[intI].filename))
					{
						arrMatched.push(arrFiles_a[intI]);
						intLongest = Math.max(intLongest, arrFiles_a[intI].filename.length);
					}
				}

				for (intI = 0; intI < arrMatched.length; intI++)
				{
					strList += '\n' + arrMatched[intI].filename + new Array(intLongest - arrMatched[intI].filename.length + 3).join(' ') + arrMatched[intI].filesize + ' bytes';
				}

				if (strCommand === 'filelist')
				{
					cb_a(driveResponse('', strError_a, '', arrMatched));
				}
				else if (strError_a.length > 0)
				{
					cb_a(driveResponse('', strError_a, '', []));
				}
				else
				{
					// the server formats the listing as its own dir does: the current language, right-to-left where
					// that applies; a server failure falls back to the plain English listing
					postJSONServer('dirformat', { f1: '', f2: '', p1: 'drive.google.com', p2: '', p3: '', r: '', content: JSON.stringify(arrMatched) }, function(strResponse_a)
					{
						var objResponse = null;

						try
						{
							objResponse = JSON.parse(strResponse_a);
						}
						catch (e)
						{
							objResponse = null;
						}

						if (objResponse && objResponse.message && (objResponse.message.length > 0) && (!objResponse.error || objResponse.error.length === 0))
						{
							objResponse.files = arrMatched;
							cb_a(JSON.stringify(objResponse));
						}
						else
						{
							cb_a(driveResponse('Directory of drive.google.com:', '', strList + '\n\n' + arrMatched.length + ' file(s)', arrMatched));
						}
					});
				}
			});
		}
		else if ((strCommand === 'load') || (strCommand === 'type') || (strCommand === 'cat'))
		{
			driveFind(strF1, function(strError_a, objFile_a)
			{
				if (strError_a.length > 0)
				{
					cb_a(driveResponse('', strError_a, '', []));
				}
				else if (objFile_a === null)
				{
					cb_a(driveResponse('', 'File not found.', '', []));
				}
				else
				{
					driveRequest('GET', m_DRIVEFILES + '/' + encodeURIComponent(objFile_a.id) + '?alt=media', null, '', true, function(strLoadError_a, strContent_a)
					{
						var strText = (strLoadError_a.length === 0) ? String(strContent_a || '') : '';

						// type / cat print the text (the shell prints message, then content); load wants it as content only
						if (strCommand === 'load')
						{
							cb_a(driveResponse('', strLoadError_a, strText, []));
						}
						else
						{
							cb_a(driveResponse(strText, strLoadError_a, '', []));
						}
					});
				}
			});
		}
		else if (strCommand === 'save')
		{
			driveFind(strF1, function(strError_a, objFile_a)
			{
				var strBoundary = 'cyborgshell' + Date.now();
				var strBody = '';

				if (strError_a.length > 0)
				{
					cb_a(driveResponse('', strError_a, '', []));
				}
				else if (strF1.length === 0)
				{
					cb_a(driveResponse('', 'Filename missing.', '', []));
				}
				else if (objFile_a !== null)
				{
					// the content replaced, the file keeps its id
					driveRequest('PATCH', m_DRIVEUPLOAD + '/' + encodeURIComponent(objFile_a.id) + '?uploadType=media', String(objParameters_a.content || ''), driveMimeType(strF1) + '; charset=utf-8', false, function(strSaveError_a)
					{
						cb_a(driveResponse((strSaveError_a.length === 0) ? 'File saved.' : '', strSaveError_a, '', []));
					});
				}
				else
				{
					// a new file: metadata and content in one multipart upload
					strBody = '--' + strBoundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify({ name : strF1, mimeType : driveMimeType(strF1), parents : [m_strDriveFolderID] }) + '\r\n--' + strBoundary + '\r\nContent-Type: ' + driveMimeType(strF1) + '; charset=UTF-8\r\n\r\n' + String(objParameters_a.content || '') + '\r\n--' + strBoundary + '--';
					driveRequest('POST', m_DRIVEUPLOAD + '?uploadType=multipart', strBody, 'multipart/related; boundary=' + strBoundary, false, function(strSaveError_a)
					{
						cb_a(driveResponse((strSaveError_a.length === 0) ? 'File saved.' : '', strSaveError_a, '', []));
					});
				}
			});
		}
		else if ((strCommand === 'delete') || (strCommand === 'del') || (strCommand === 'era'))
		{
			driveFind(strF1, function(strError_a, objFile_a)
			{
				if (strError_a.length > 0)
				{
					cb_a(driveResponse('', strError_a, '', []));
				}
				else if (objFile_a === null)
				{
					cb_a(driveResponse('', 'File not found.', '', []));
				}
				else
				{
					driveRequest('DELETE', m_DRIVEFILES + '/' + encodeURIComponent(objFile_a.id), null, '', true, function(strDeleteError_a)
					{
						cb_a(driveResponse((strDeleteError_a.length === 0) ? 'File deleted.' : '', strDeleteError_a, '', []));
					});
				}
			});
		}
		else if ((strCommand === 'rename') || (strCommand === 'ren') || (strCommand === 'mv'))
		{
			driveFind(strF1, function(strError_a, objFile_a)
			{
				if (strError_a.length > 0)
				{
					cb_a(driveResponse('', strError_a, '', []));
				}
				else if (objFile_a === null)
				{
					cb_a(driveResponse('', 'File not found.', '', []));
				}
				else if (strF2.length === 0)
				{
					cb_a(driveResponse('', 'New name missing.', '', []));
				}
				else
				{
					driveRequest('PATCH', m_DRIVEFILES + '/' + encodeURIComponent(objFile_a.id), JSON.stringify({ name : strF2 }), 'application/json; charset=utf-8', false, function(strRenameError_a)
					{
						cb_a(driveResponse((strRenameError_a.length === 0) ? 'File renamed.' : '', strRenameError_a, '', []));
					});
				}
			});
		}
		else
		{
			cb_a(driveResponse('', 'Not available in drive.google.com.', '', []));
		}
	}

	// ============================================================
	// GOOGLE SIGN-IN: Google's token client (accounts.google.com/gsi/client). The browser asks Google for an access
	// token directly: no redirect page, no server exchange, no client secret - the client is anonymous, as the
	// Web application client in the Google console is used with only its JavaScript origin registered. The token
	// lasts as long as Google says (about an hour); when it runs out the next command asks again (a quick account
	// pop-up, no consent screen once the grant exists). cbSuccess_a(strAccessToken, intExpiresIn), cbError_a().
	// ============================================================

	var m_GSILIBRARY = 'https://accounts.google.com/gsi/client';
	var m_objGoogleTokenClient = null;

	function cyborgConnectDrive(cbSuccess_a, cbError_a)
	{
		if (CLIENT_ID.length === 0)
		{
			errorOutput('drive.google.com is not set up on this server (GOOGLE_CLIENT_ID in inc-env.php is empty).');
			if (m_objThis.isFunction(cbError_a)) { cbError_a('unconfigured'); }
		}
		else
		{
			loadGoogleLibrary(function(blnLoaded_a)
			{
				if (!blnLoaded_a)
				{
					errorOutput('drive.google.com: Google\'s sign-in library could not be loaded (' + m_GSILIBRARY + ').');
					if (m_objThis.isFunction(cbError_a)) { cbError_a('library'); }
				}
				else
				{
					requestGoogleToken(cbSuccess_a, cbError_a);
				}
			});
		}
	}

	// Google's library once per page; cb_a(blnLoaded)
	function loadGoogleLibrary(cb_a)
	{
		var objScript = null;

		if (window.google && window.google.accounts && window.google.accounts.oauth2)
		{
			cb_a(true);
		}
		else
		{
			objScript = document.createElement('script');
			objScript.src = m_GSILIBRARY;
			objScript.async = true;
			objScript.onload = function()
			{
				cb_a(!!(window.google && window.google.accounts && window.google.accounts.oauth2));
			};
			objScript.onerror = function()
			{
				cb_a(false);
			};
			document.head.appendChild(objScript);
		}
	}

	function requestGoogleToken(cbSuccess_a, cbError_a)
	{
		if (m_objGoogleTokenClient === null)
		{
			m_objGoogleTokenClient = window.google.accounts.oauth2.initTokenClient(
			{
				client_id : CLIENT_ID,
				scope : SCOPE,
				callback : function(objResponse_a)
				{
					if (objResponse_a && objResponse_a.access_token)
					{
						if (m_objThis.isFunction(m_objGoogleTokenClient.cbSuccess)) { m_objGoogleTokenClient.cbSuccess(objResponse_a.access_token, parseInt(objResponse_a.expires_in || '3600', 10)); }
					}
					else
					{
						errorOutput('drive.google.com: ' + ((objResponse_a && objResponse_a.error) ? objResponse_a.error + (objResponse_a.error_description ? ' - ' + objResponse_a.error_description : '') : 'no token'));
						if (m_objThis.isFunction(m_objGoogleTokenClient.cbError)) { m_objGoogleTokenClient.cbError(objResponse_a ? objResponse_a.error : 'no token'); }
					}
				},
				error_callback : function(objError_a)
				{
					// the pop-up was closed or blocked
					errorOutput('drive.google.com: ' + ((objError_a && objError_a.type) ? objError_a.type : 'sign-in did not complete'));
					if (m_objThis.isFunction(m_objGoogleTokenClient.cbError)) { m_objGoogleTokenClient.cbError(objError_a ? objError_a.type : 'closed'); }
				}
			});
		}

		m_objGoogleTokenClient.cbSuccess = cbSuccess_a;
		m_objGoogleTokenClient.cbError = cbError_a;
		m_objGoogleTokenClient.requestAccessToken({ prompt : '' });
	}

}

// Node.js: lets a Node program include the shell (see node/); does nothing in a browser
if ((typeof module !== 'undefined') && module.exports)
{
	module.exports = cyborgShell;
}
