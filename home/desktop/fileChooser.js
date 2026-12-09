// fileChooser.js - choose a file from the current space, shown with listRenderer (Name, Size, Modified), and
// localListData, which answers listRenderer's data requests (search, sort, paging) from rows held in memory.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License

// listRenderer's request answered from rows held in memory: listRenderer.js's listRendererLocalData, under the name
// the desktop's forms use
function localListData(arrFields_a, arrRows_a, objRequest_a, arrOperations_a)
{
	return listRendererLocalData(arrFields_a, arrRows_a, objRequest_a, arrOperations_a);
}

// a file chooser: objParameters_a { target (class to render into), extensions (['png', 'jpg'], optional),
// cbOnChoose(strFilename, strFolder - the space's web path), cbOnEmpty (no files), listForm (optional: a function
// given the list's options that makes it as a formbuilder lister form and returns its listRenderer - the desktop's
// api.listForm wrapped - so the chooser is a JSON form layout when it is a window of its own) }; objAPI_a needs
// element, isFunction and listFiles
function fileChooser(objAPI_a, strFormID_a, objParameters_a)
{
	var m_objThis = this;
	var api = objAPI_a;
	var m_strFormID = strFormID_a;
	var m_objParameters = objParameters_a || {};
	var m_arrFields = [
		{ code: 'ID', caption: 'File', visible: false },
		{ code: 'NAME', caption: 'Name', visible: true, sortable: true },
		{ code: 'SIZE', caption: 'Size (bytes)', visible: true, sortable: true },
		{ code: 'MODIFIED', caption: 'Modified', visible: true, sortable: true }
	];
	var m_arrRows = [];
	var m_objList = null;
	var m_strFolder = '';

	function wanted(strFilename_a)
	{
		var blnResult = true;
		var strExtension = '';
		var intDot = strFilename_a.lastIndexOf('.');
		var intI = 0;

		if (m_objParameters.extensions && (m_objParameters.extensions.length > 0))
		{
			blnResult = false;
			strExtension = (intDot >= 0) ? strFilename_a.substring(intDot + 1).toLowerCase() : '';
			for (intI = 0; intI < m_objParameters.extensions.length; intI++)
			{
				if (m_objParameters.extensions[intI].toLowerCase() === strExtension)
				{
					blnResult = true;
				}
			}
		}

		return blnResult;
	}

	// read the space's files and show them
	this.show = function()
	{
		api.listFiles('', function(arrFiles_a, objResponse_a)
		{
			var intI = 0;
			var arrFiles = arrFiles_a || [];
			var objOptions = null;

			m_strFolder = (objResponse_a && objResponse_a.folder) ? String(objResponse_a.folder) : '';

			m_arrRows = [];
			for (intI = 0; intI < arrFiles.length; intI++)
			{
				if (wanted(String(arrFiles[intI].filename)))
				{
					m_arrRows.push([String(arrFiles[intI].filename), String(arrFiles[intI].filename), Number(arrFiles[intI].filesize) || 0, String(arrFiles[intI].modified || '')]);
				}
			}
			objOptions = {
				listtype: 'LIST',
				flow: 'PAGED',
				allowsearch: true,
				initialData: localListData(m_arrFields, m_arrRows, null, []),
				cbLoadData: function(objRequest_a, cb_a)
				{
					cb_a(localListData(m_arrFields, m_arrRows, objRequest_a, []));
				},
				cbOnClick: function(arrRow_a, strID_a)
				{
					if (api.isFunction(m_objParameters.cbOnChoose))
					{
						m_objParameters.cbOnChoose(strID_a || arrRow_a[0], m_strFolder);
					}
				}
			};

			if (api.isFunction(m_objParameters.listForm))
			{
				m_objList = m_objParameters.listForm(objOptions);
			}
			else
			{
				objOptions.target = m_objParameters.target;
				objOptions.type = objOptions.listtype;
				m_objList = new window.listRenderer(api, m_strFormID, objOptions);
				m_objList.render();
			}
			if ((m_arrRows.length === 0) && api.isFunction(m_objParameters.cbOnEmpty))
			{
				m_objParameters.cbOnEmpty();
			}
		});
	};

	this.getRows = function()
	{
		return m_arrRows;
	};

	// its space changed size: fit the pages to it again
	this.resize = function()
	{
		if (m_objList && (typeof m_objList.resize === 'function'))
		{
			m_objList.resize();
		}
	};
}

// load listRenderer and this file's helpers if the page hasn't got them yet, then cb_a
function fileChooserLoad(strBase_a, cb_a)
{
	var arrNeeded = [];
	var intI = 0;

	if (typeof window.listRenderer !== 'function')
	{
		arrNeeded.push(strBase_a + 'listRenderer.js');
	}

	function next()
	{
		if (intI < arrNeeded.length)
		{
			$.ajax({ url: arrNeeded[intI], dataType: 'script', cache: true, success: function() { intI++; next(); }, error: function() { intI++; next(); } });
		}
		else
		{
			cb_a();
		}
	}

	next();
}
