// js/projectStore.js
// Cyborg Designer project store: the whole design as one JSON object, behind the same
// loadFile / saveFile / listFiles / deleteFile (type, code) calls the forms made to ws/server.php.
// A project is { version, name, description, saved, types: { <type>: { <code>: <document> } } }.
// Codes and types are lower case, as the old server made them; a code "PREFIX--CODE" lists under its prefix.
// Persistence (local storage, download, a space file) is the host's job: the store only tells the host
// when something changed through the onChange callback.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function projectStore(objOptions_a)
{
	var m_objThis = this;
	var m_objOptions = objOptions_a || {};
	var m_objProject = null;
	var m_blnDirty = false;

	var PROJECT_VERSION = 1;

	// ============================================================
	// PRIVATE
	// ============================================================

	function callback(cb_a, objResult_a)
	{
		if (isFunction(cb_a))
		{
			cb_a(objResult_a);
		}
	}

	function changed()
	{
		m_blnDirty = true;

		if (isFunction(m_objOptions.onChange))
		{
			m_objOptions.onChange(m_objProject);
		}
	}

	function clone(obj_a)
	{
		return JSON.parse(JSON.stringify(obj_a));
	}

	function emptyProject(strName_a)
	{
		return {
			version: PROJECT_VERSION,
			name: strName_a || 'project',
			description: '',
			saved: '',
			types: {}
		};
	}

	function isFunction(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	}

	// a text document (code ending .js) holds a string, not JSON
	function isText(strCode_a)
	{
		return (/\.js$/i.test(String(strCode_a || '')));
	}

	// a document's code: letters, digits, _ and -; a text document (a form's js beside its layout) keeps its .js
	function sanitize(strValue_a)
	{
		var strValue = String(strValue_a || '').toLowerCase();
		var blnText = isText(strValue);

		return strValue.replace(/\.js$/, '').replace(/[^a-z0-9_\-]/g, '') + (blnText ? '.js' : '');
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.clearDirty = function()
	{
		m_blnDirty = false;
	};

	this.deleteFile = function(strType_a, strCode_a, cb_a)
	{
		var objResult = { error: '' };
		var strType = sanitize(strType_a);
		var strCode = sanitize(strCode_a);

		if ((strType.length === 0) || (strCode.length === 0))
		{
			objResult.error = 'Missing type or code';
		}
		else if ((m_objProject === null) || (m_objProject.types[strType] === undefined) || (m_objProject.types[strType][strCode] === undefined))
		{
			objResult.error = 'Not found';
		}
		else
		{
			delete m_objProject.types[strType][strCode];
			changed();
		}

		callback(cb_a, objResult);
	};

	this.fromJSON = function(strJSON_a)
	{
		var blnResult = false;
		var objProject = null;

		try
		{
			objProject = JSON.parse(strJSON_a);
		}
		catch (e)
		{
			objProject = null;
		}

		if (objProject !== null)
		{
			blnResult = m_objThis.setProject(objProject);
		}

		return blnResult;
	};

	this.getDescription = function()
	{
		return (m_objProject !== null) ? (m_objProject.description || '') : '';
	};

	this.getName = function()
	{
		return (m_objProject !== null) ? m_objProject.name : '';
	};

	this.getProject = function()
	{
		return m_objProject;
	};

	// the types in the project and how many documents each holds: [{ type, count }]
	this.getTypes = function()
	{
		var arrResult = [];
		var strType = '';

		if (m_objProject !== null)
		{
			for (strType in m_objProject.types)
			{
				if (m_objProject.types.hasOwnProperty(strType))
				{
					arrResult.push({ type: strType, count: Object.keys(m_objProject.types[strType]).length });
				}
			}
		}

		return arrResult;
	};

	this.hasProject = function()
	{
		return (m_objProject !== null);
	};

	this.isDirty = function()
	{
		return m_blnDirty;
	};

	// the codes of a type (no documents), for listers that only need names
	this.listCodes = function(strType_a)
	{
		var arrResult = [];
		var strType = sanitize(strType_a);

		if ((m_objProject !== null) && (m_objProject.types[strType] !== undefined))
		{
			arrResult = Object.keys(m_objProject.types[strType]).sort();
		}

		return arrResult;
	};

	// every document of a type (not the text documents beside them), or those whose code starts with "<prefix>--",
	// in code order
	this.listFiles = function(strType_a, strPrefix_a, cb_a)
	{
		var objResult = { error: '', data: [] };
		var strType = sanitize(strType_a);
		var strPrefix = sanitize(strPrefix_a);
		var arrCodes = [];
		var intI = 0;
		var blnInclude = false;

		if (strType.length === 0)
		{
			objResult.error = 'Missing type';
		}
		else if ((m_objProject !== null) && (m_objProject.types[strType] !== undefined))
		{
			arrCodes = Object.keys(m_objProject.types[strType]).sort();

			for (intI = 0; intI < arrCodes.length; intI++)
			{
				blnInclude = !isText(arrCodes[intI]);

				if (blnInclude && (strPrefix.length > 0))
				{
					blnInclude = (arrCodes[intI].indexOf(strPrefix + '--') === 0);
				}

				if (blnInclude)
				{
					objResult.data.push(clone(m_objProject.types[strType][arrCodes[intI]]));
				}
			}
		}

		callback(cb_a, objResult);
	};

	this.loadFile = function(strType_a, strCode_a, cb_a)
	{
		var objResult = { error: '', data: null };
		var strType = sanitize(strType_a);
		var strCode = sanitize(strCode_a);

		if ((strType.length === 0) || (strCode.length === 0))
		{
			objResult.error = 'Missing type or code';
		}
		else if ((m_objProject === null) || (m_objProject.types[strType] === undefined) || (m_objProject.types[strType][strCode] === undefined))
		{
			objResult.error = 'Not found';
		}
		else
		{
			objResult.data = clone(m_objProject.types[strType][strCode]);
		}

		callback(cb_a, objResult);
	};

	// a new project: empty, or started from a template project (objTemplate_a: its types are copied, its name is not)
	this.newProject = function(strName_a, objTemplate_a)
	{
		m_objProject = emptyProject(strName_a);

		if (objTemplate_a && objTemplate_a.types)
		{
			m_objProject.types = clone(objTemplate_a.types);
		}

		changed();
	};

	this.saveFile = function(strType_a, strCode_a, objData_a, cb_a)
	{
		var objResult = { error: '' };
		var strType = sanitize(strType_a);
		var strCode = sanitize(strCode_a);
		var objData = objData_a;

		if ((typeof objData === 'string') && !isText(strCode))
		{
			try
			{
				objData = JSON.parse(objData);
			}
			catch (e)
			{
				objData = null;
			}
		}

		if ((strType.length === 0) || (strCode.length === 0) || (objData === null) || (objData === undefined))
		{
			objResult.error = 'Missing type, code or data';
		}
		else if (m_objProject === null)
		{
			objResult.error = 'No project';
		}
		else
		{
			if (m_objProject.types[strType] === undefined)
			{
				m_objProject.types[strType] = {};
			}

			m_objProject.types[strType][strCode] = isText(strCode) ? String(objData) : clone(objData);
			changed();
		}

		callback(cb_a, objResult);
	};

	this.setDescription = function(strDescription_a)
	{
		if (m_objProject !== null)
		{
			m_objProject.description = String(strDescription_a || '');
			changed();
		}
	};

	this.setName = function(strName_a)
	{
		if (m_objProject !== null)
		{
			m_objProject.name = String(strName_a || 'project').replace(/[^a-zA-Z0-9_\- ]/g, '');
			changed();
		}
	};

	this.setProject = function(objProject_a)
	{
		var blnResult = false;

		if (objProject_a && (typeof objProject_a === 'object') && objProject_a.types && (typeof objProject_a.types === 'object'))
		{
			m_objProject = clone(objProject_a);

			if (m_objProject.version === undefined)
			{
				m_objProject.version = PROJECT_VERSION;
			}

			if (m_objProject.name === undefined)
			{
				m_objProject.name = 'project';
			}

			blnResult = true;
			m_blnDirty = false;

			if (isFunction(m_objOptions.onChange))
			{
				m_objOptions.onChange(m_objProject);
			}
		}

		return blnResult;
	};

	this.toJSON = function(blnPretty_a)
	{
		var strResult = '';

		if (m_objProject !== null)
		{
			m_objProject.saved = new Date().toISOString();

			if (blnPretty_a)
			{
				strResult = JSON.stringify(m_objProject, null, '\t');
			}
			else
			{
				strResult = JSON.stringify(m_objProject);
			}
		}

		return strResult;
	};
}
