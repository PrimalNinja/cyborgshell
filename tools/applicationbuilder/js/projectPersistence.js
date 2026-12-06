// js/projectPersistence.js
// Where a designer project lives between sessions: the browser's local storage (autosave, as NTC BASIC's
// hosted page keeps its project), a .cdp.json download / upload, and, when the host has one (CyborgDesktop),
// the files of the current space. The store itself (projectStore) knows nothing of this.
// objOptions_a.spaceFiles, optional: { list(cb([{ filename }])), load(filename, cb({ error, content })),
//   save(filename, strContent, cb({ error })), remove(filename, cb({ error })) }
// (c) 2026 Cyborg Unicorn Pty Ltd.

function projectPersistence(objStore_a, objOptions_a)
{
	var m_objThis = this;
	var m_objStore = objStore_a;
	var m_objOptions = objOptions_a || {};
	var m_intAutosaveTimer = 0;

	var LOCAL_KEY = 'cyborgdesigner_project';
	var FILE_SUFFIX = '.cdp.json';
	var AUTOSAVE_DELAY = 800;

	// ============================================================
	// PRIVATE
	// ============================================================

	function callback(cb_a, varResult_a)
	{
		if (isFunction(cb_a))
		{
			cb_a(varResult_a);
		}
	}

	function hasLocalStorage()
	{
		var blnResult = false;

		try
		{
			blnResult = (typeof window !== 'undefined') && (window.localStorage !== undefined) && (window.localStorage !== null);
		}
		catch (e)
		{
			blnResult = false;
		}

		return blnResult;
	}

	function isFunction(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	// called on every store change: writes the project a moment later, once, however many changes came in
	this.autosaveLocal = function()
	{
		if (hasLocalStorage())
		{
			if (m_intAutosaveTimer !== 0)
			{
				window.clearTimeout(m_intAutosaveTimer);
			}

			m_intAutosaveTimer = window.setTimeout(function()
			{
				m_intAutosaveTimer = 0;
				m_objThis.saveLocal();
			}, AUTOSAVE_DELAY);
		}
	};

	this.clearLocal = function()
	{
		if (hasLocalStorage())
		{
			try
			{
				window.localStorage.removeItem(LOCAL_KEY);
			}
			catch (e)
			{
			}
		}
	};

	this.download = function()
	{
		var strText = m_objStore.toJSON(true);
		var objBlob = null;
		var strURL = '';
		var objLink = null;

		if (strText.length > 0)
		{
			objBlob = new Blob([strText], { type: 'application/json' });
			strURL = window.URL.createObjectURL(objBlob);
			objLink = document.createElement('a');
			objLink.href = strURL;
			objLink.download = m_objThis.fileName();
			document.body.appendChild(objLink);
			objLink.click();
			document.body.removeChild(objLink);
			window.setTimeout(function()
			{
				window.URL.revokeObjectURL(strURL);
			}, 1000);
			m_objStore.clearDirty();
		}
	};

	this.fileName = function()
	{
		return (m_objStore.getName() || 'project') + FILE_SUFFIX;
	};

	this.fileSuffix = function()
	{
		return FILE_SUFFIX;
	};

	this.hasSpaceFiles = function()
	{
		return (m_objOptions.spaceFiles !== undefined) && (m_objOptions.spaceFiles !== null);
	};

	// cb_a([filename, ...]) - the space's project files
	this.listSpace = function(cb_a)
	{
		var arrResult = [];
		var intI = 0;

		if (m_objThis.hasSpaceFiles())
		{
			m_objOptions.spaceFiles.list(function(arrFiles_a)
			{
				var arrFiles = arrFiles_a || [];

				for (intI = 0; intI < arrFiles.length; intI++)
				{
					if (arrFiles[intI] && arrFiles[intI].filename && (arrFiles[intI].filename.toLowerCase().indexOf(FILE_SUFFIX) === arrFiles[intI].filename.length - FILE_SUFFIX.length))
					{
						arrResult.push(arrFiles[intI].filename);
					}
				}

				callback(cb_a, arrResult.sort());
			});
		}
		else
		{
			callback(cb_a, arrResult);
		}
	};

	this.loadLocal = function()
	{
		var blnResult = false;
		var strJSON = null;

		if (hasLocalStorage())
		{
			try
			{
				strJSON = window.localStorage.getItem(LOCAL_KEY);
			}
			catch (e)
			{
				strJSON = null;
			}

			if ((strJSON !== null) && (strJSON.length > 0))
			{
				blnResult = m_objStore.fromJSON(strJSON);
			}
		}

		return blnResult;
	};

	// cb_a(blnLoaded, strMessage)
	this.loadSpace = function(strFilename_a, cb_a)
	{
		if (m_objThis.hasSpaceFiles())
		{
			m_objOptions.spaceFiles.load(strFilename_a, function(objResponse_a)
			{
				var blnLoaded = false;

				if (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0) && objResponse_a.content)
				{
					blnLoaded = m_objStore.fromJSON(String(objResponse_a.content));
				}

				if (blnLoaded)
				{
					m_objThis.saveLocal();
				}

				if (isFunction(cb_a))
				{
					cb_a(blnLoaded, blnLoaded ? '' : ('Could not load ' + strFilename_a));
				}
			});
		}
		else
		{
			if (isFunction(cb_a))
			{
				cb_a(false, 'This host has no space files');
			}
		}
	};

	// cb_a(blnRemoved, strMessage)
	this.removeSpace = function(strFilename_a, cb_a)
	{
		if (m_objThis.hasSpaceFiles())
		{
			m_objOptions.spaceFiles.remove(strFilename_a, function(objResponse_a)
			{
				var blnRemoved = (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0)) ? true : false;

				if (isFunction(cb_a))
				{
					cb_a(blnRemoved, blnRemoved ? '' : ('Could not delete ' + strFilename_a));
				}
			});
		}
		else
		{
			if (isFunction(cb_a))
			{
				cb_a(false, 'This host has no space files');
			}
		}
	};

	this.saveLocal = function()
	{
		var blnResult = false;

		if (hasLocalStorage() && m_objStore.hasProject())
		{
			try
			{
				window.localStorage.setItem(LOCAL_KEY, m_objStore.toJSON(false));
				blnResult = true;
			}
			catch (e)
			{
				blnResult = false;
			}
		}

		return blnResult;
	};

	// cb_a(blnSaved, strMessage)
	this.saveSpace = function(cb_a)
	{
		var strText = m_objStore.toJSON(true);

		if (m_objThis.hasSpaceFiles() && (strText.length > 0))
		{
			m_objOptions.spaceFiles.save(m_objThis.fileName(), strText, function(objResponse_a)
			{
				var blnSaved = (objResponse_a && (!objResponse_a.error || objResponse_a.error.length === 0)) ? true : false;

				if (blnSaved)
				{
					m_objStore.clearDirty();
				}

				if (isFunction(cb_a))
				{
					cb_a(blnSaved, blnSaved ? '' : ('Could not save ' + m_objThis.fileName() + (objResponse_a && objResponse_a.error ? ': ' + objResponse_a.error : '')));
				}
			});
		}
		else
		{
			if (isFunction(cb_a))
			{
				cb_a(false, 'This host has no space files');
			}
		}
	};

	// opens the browser's file picker; cb_a(blnLoaded, strMessage)
	this.upload = function(cb_a)
	{
		var objInput = document.createElement('input');

		objInput.type = 'file';
		objInput.accept = '.json,application/json';
		objInput.style.display = 'none';

		objInput.onchange = function()
		{
			var objFile = (objInput.files && objInput.files.length > 0) ? objInput.files[0] : null;
			var objReader = null;

			if (objFile === null)
			{
				if (isFunction(cb_a))
				{
					cb_a(false, 'No file chosen');
				}
			}
			else
			{
				objReader = new FileReader();

				objReader.onload = function()
				{
					var blnLoaded = m_objStore.fromJSON(String(objReader.result || ''));

					if (blnLoaded)
					{
						m_objThis.saveLocal();
					}

					if (isFunction(cb_a))
					{
						cb_a(blnLoaded, blnLoaded ? '' : (objFile.name + ' is not an Application Builder project'));
					}
				};

				objReader.onerror = function()
				{
					if (isFunction(cb_a))
					{
						cb_a(false, 'Could not read ' + objFile.name);
					}
				};

				objReader.readAsText(objFile);
			}

			document.body.removeChild(objInput);
		};

		document.body.appendChild(objInput);
		objInput.click();
	};
}
