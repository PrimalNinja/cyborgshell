// js/os.js
// Cyborg Designer standalone host: the window manager the designer's forms run in when there is no
// CyborgDesktop, and the project store behind their loadFile / saveFile / listFiles / deleteFile calls.
// Inside CyborgDesktop the same forms run under desktop/cyborgdesignerform.js instead, which gives
// them the same api surface (element, isFunction, print, openForm, closeForm, setFormTitle, the file
// calls, project) on top of the desktop's windows.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function os(objOptions_a)
{
	var m_objThis = this;
	var m_objOptions = objOptions_a || {};
	var m_objStore = null;
	var m_objPersistence = null;
	var m_arrCB = [];
	var m_arrFormStack = [];
	var m_arrRegisteredForms = [];
	var m_intZOrder = 100;
	var m_strFocusedGUID = '';

	this.host = 'standalone';

	// notifications between forms: a saved or deleted record tells every lister of that entity to refresh
	var m_arrNotifyCB = [];

	// in-page dialogs (the browser's own are blocked in some hosts)
	var m_objDialogs = new dialogs(function(strScope_a, strElement_a)
	{
		return m_objThis.element(strScope_a, strElement_a);
	});

	var m_arrProjectChangedCB = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	function createFormDOM(strFormGUID_a)
	{
		var objContainer = document.getElementById('ge-formcontainer');

		if (objContainer)
		{
			var objForm = document.createElement('div');
			objForm.id = strFormGUID_a;
			objForm.className = 'gs-form ge-form gs-resizable ge-resizable';
			objForm.style.zIndex = m_intZOrder;

			var objTitleBar = document.createElement('div');
			objTitleBar.className = 'gs-form-titlebar ge-form-titlebar';
			objTitleBar.setAttribute('data-formguid', strFormGUID_a);

			var objTitle = document.createElement('span');
			objTitle.className = 'gs-form-title ge-form-title';
			objTitle.textContent = '';

			var objCloseBtn = document.createElement('span');
			objCloseBtn.className = 'gs-form-close ge-form-close';
			objCloseBtn.textContent = '×';
			objCloseBtn.setAttribute('data-formguid', strFormGUID_a);

			objTitleBar.appendChild(objTitle);
			objTitleBar.appendChild(objCloseBtn);

			var objBody = document.createElement('div');
			objBody.className = 'gs-form-body ge-formbody';

			objForm.appendChild(objTitleBar);
			objForm.appendChild(objBody);
			objContainer.appendChild(objForm);

			makeDraggable(objForm, objTitleBar, strFormGUID_a);
			makeResizable(objForm, strFormGUID_a);

			objTitleBar.style.cursor = 'default';

			m_objThis.element(objForm).on('mousedown', function()
			{
				m_strFocusedGUID = strFormGUID_a;
			});

			m_objThis.element(objForm).on('dblclick', function()
			{
				m_intZOrder++;
				objForm.style.zIndex = m_intZOrder;
				m_strFocusedGUID = strFormGUID_a;
			});

			m_objThis.element(objCloseBtn).on('click', function()
			{
				m_objThis.closeForm(strFormGUID_a);
			});
		}
	}

	function getRegisteredForm(strFormName_a)
	{
		var objResult = null;
		for (var intI = 0; intI < m_arrRegisteredForms.length; intI++)
		{
			if (objResult === null && m_arrRegisteredForms[intI].formName === strFormName_a)
			{
				objResult = m_arrRegisteredForms[intI];
			}
		}
		return objResult;
	}

	function getRegisteredFormByGUID(strFormGUID_a)
	{
		var objResult = null;
		for (var intI = 0; intI < m_arrRegisteredForms.length; intI++)
		{
			if (objResult === null && m_arrRegisteredForms[intI].formGUID === strFormGUID_a)
			{
				objResult = m_arrRegisteredForms[intI];
			}
		}
		return objResult;
	}

	function initialise()
	{
		m_objStore = (m_objOptions.store !== undefined) ? m_objOptions.store : new projectStore(
		{
			onChange: function()
			{
				if (m_objPersistence !== null)
				{
					m_objPersistence.autosaveLocal();
				}
			}
		});
		m_objPersistence = new projectPersistence(m_objStore, { spaceFiles: m_objOptions.spaceFiles || null });

		document.addEventListener('keydown', function(objEvent_a)
		{
			if (objEvent_a.key === 'Escape')
			{
				var strTarget = '';

				if (m_strFocusedGUID.length > 0)
				{
					strTarget = m_strFocusedGUID;
				}
				else if (m_arrFormStack.length > 0)
				{
					strTarget = m_arrFormStack[m_arrFormStack.length - 1];
				}

				if (strTarget.length > 0)
				{
					m_objThis.closeForm(strTarget);
				}
			}
		});
	}

	function isFormRegistered(strFormName_a)
	{
		var blnResult = false;
		for (var intI = 0; intI < m_arrRegisteredForms.length; intI++)
		{
			if (m_arrRegisteredForms[intI].formName === strFormName_a)
			{
				blnResult = true;
			}
		}
		return blnResult;
	}

	function makeDraggable(objForm_a, objHandle_a, strFormGUID_a)
	{
		var intDragX = 0;
		var intDragY = 0;
		var intStartLeft = 0;
		var intStartTop = 0;

		m_objThis.element(objHandle_a).on('mousedown', function(objEvent_a)
		{
			objEvent_a.preventDefault();
			intDragX = objEvent_a.clientX;
			intDragY = objEvent_a.clientY;
			intStartLeft = parseInt(objForm_a.style.left, 10) || 0;
			intStartTop = parseInt(objForm_a.style.top, 10) || 0;

			m_objThis.element('body').css('cursor', 'none');

			m_objThis.element(document).on('mousemove.drag', function(objMoveEvent_a)
			{
				var intDeltaX = objMoveEvent_a.clientX - intDragX;
				var intDeltaY = objMoveEvent_a.clientY - intDragY;
				m_objThis.element(objForm_a).css('left', (intStartLeft + intDeltaX) + 'px');
				m_objThis.element(objForm_a).css('top', (intStartTop + intDeltaY) + 'px');
			});

			m_objThis.element(document).on('mouseup.drag', function()
			{
				m_objThis.element('body').css('cursor', '');
				m_objThis.element(document).off('mousemove.drag');
				m_objThis.element(document).off('mouseup.drag');
			});
		});

		m_objThis.element(objHandle_a).on('mouseup', function()
		{
			m_intZOrder++;
			objForm_a.style.zIndex = m_intZOrder;
			m_strFocusedGUID = strFormGUID_a;
		});
	}

	function makeResizable(objForm_a, strFormGUID_a)
	{
		if (objForm_a.className.indexOf('ge-resizable') >= 0)
		{
			var objHandle = document.createElement('div');
			objHandle.className = 'gs-form-resizehandle';
			objForm_a.appendChild(objHandle);

			var intStartX = 0;
			var intStartY = 0;
			var intStartW = 0;
			var intStartH = 0;

			m_objThis.element(objHandle).on('mousedown', function(objEvent_a)
			{
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
				intStartX = objEvent_a.clientX;
				intStartY = objEvent_a.clientY;
				intStartW = parseInt(objForm_a.offsetWidth, 10);
				intStartH = parseInt(objForm_a.offsetHeight, 10);

				m_objThis.element('body').css('cursor', 'nwse-resize');

				m_objThis.element(document).on('mousemove.resize', function(objMoveEvent_a)
				{
					var intNewW = intStartW + (objMoveEvent_a.clientX - intStartX);
					var intNewH = intStartH + (objMoveEvent_a.clientY - intStartY);

					if (intNewW > 300)
					{
						m_objThis.element(objForm_a).css('width', intNewW + 'px');
					}

					if (intNewH > 200)
					{
						m_objThis.element(objForm_a).css('height', intNewH + 'px');
					}

					var objReg = getRegisteredFormByGUID(strFormGUID_a);

					if (objReg && m_objThis.isFunction(objReg.formInstance.Form_onResize))
					{
						objReg.formInstance.Form_onResize(parseInt(objForm_a.offsetWidth, 10) || 0, parseInt(objForm_a.offsetHeight, 10) || 0);
					}
				});

				m_objThis.element(document).on('mouseup.resize', function()
				{
					m_objThis.element('body').css('cursor', '');
					m_objThis.element(document).off('mousemove.resize');
					m_objThis.element(document).off('mouseup.resize');
				});
			});
		}
	}

	function registerForm(strFormName_a, strFormGUID_a, objFormInstance_a)
	{
		m_arrRegisteredForms.push(
		{
			formName: strFormName_a,
			formGUID: strFormGUID_a,
			formInstance: objFormInstance_a
		});
	}

	// a form says how big it wants to be (Form_getWindowSize); the window is sized to that and centred
	function sizeAndCentreForm(strFormGUID_a, objFormInstance_a)
	{
		var intScreenWidth = m_objThis.element(window).width();
		var intScreenHeight = m_objThis.element(window).height();
		var objSize = null;
		var intWidth = Math.floor(intScreenWidth * 0.7);
		var intHeight = Math.floor(intScreenHeight * 0.7);

		if (m_objThis.isFunction(objFormInstance_a.Form_getWindowSize))
		{
			objSize = objFormInstance_a.Form_getWindowSize();
		}

		if (objSize && objSize.width && objSize.height)
		{
			intWidth = Math.min(Math.round(objSize.width), intScreenWidth);
			intHeight = Math.min(Math.round(objSize.height), intScreenHeight);
		}

		m_objThis.element('#' + strFormGUID_a).css(
		{
			'width': intWidth + 'px',
			'height': intHeight + 'px',
			'left': Math.floor((intScreenWidth - intWidth) / 2) + 'px',
			'top': Math.floor((intScreenHeight - intHeight) / 2) + 'px'
		});
	}

	function unregisterForm(strFormGUID_a)
	{
		var arrUpdated = [];
		for (var intI = 0; intI < m_arrRegisteredForms.length; intI++)
		{
			if (m_arrRegisteredForms[intI].formGUID !== strFormGUID_a)
			{
				arrUpdated.push(m_arrRegisteredForms[intI]);
			}
		}
		m_arrRegisteredForms = arrUpdated;
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.canSavePackage = function()
	{
		return false;
	};

	this.closeForm = function(strFormGUID_a)
	{
		var strGUID = strFormGUID_a;
		var objReg = getRegisteredFormByGUID(strGUID);
		var blnCanClose = true;

		if (objReg && m_objThis.isFunction(objReg.formInstance.Form_canClose))
		{
			if (!objReg.formInstance.Form_canClose())
			{
				blnCanClose = false;
			}
		}

		if (blnCanClose)
		{
			if (objReg && m_objThis.isFunction(objReg.formInstance.Form_onBeforeClose))
			{
				objReg.formInstance.Form_onBeforeClose();
			}

			unregisterForm(strGUID);

			if (m_strFocusedGUID === strGUID)
			{
				m_strFocusedGUID = '';
			}

			var arrUpdated = [];
			for (var intI = 0; intI < m_arrFormStack.length; intI++)
			{
				if (m_arrFormStack[intI] !== strGUID)
				{
					arrUpdated.push(m_arrFormStack[intI]);
				}
			}
			m_arrFormStack = arrUpdated;

			var objDOM = document.getElementById(strGUID);
			if (objDOM && objDOM.parentNode)
			{
				objDOM.parentNode.removeChild(objDOM);
			}

			if (m_arrCB.length > 0)
			{
				var cb = m_arrCB.pop();
				if (m_objThis.isFunction(cb))
				{
					cb();
				}
			}
		}
	};

	this.deleteFile = function(strType_a, strCode_a, cb_a)
	{
		m_objStore.deleteFile(strType_a, strCode_a, cb_a);
	};

	this.dialogAlert = function(strMessage_a, cb_a)
	{
		m_objDialogs.alert(strMessage_a, cb_a);
	};

	this.dialogConfirm = function(strMessage_a, cb_a)
	{
		m_objDialogs.confirm(strMessage_a, cb_a);
	};

	this.dialogPrompt = function(strMessage_a, strDefault_a, cb_a)
	{
		m_objDialogs.prompt(strMessage_a, strDefault_a, cb_a);
	};

	this.element = function(strScope_a, strElement_a)
	{
		var objResult = null;

		if (strElement_a === undefined)
		{
			objResult = $(strScope_a);
		}
		else
		{
			objResult = $(strElement_a, strScope_a);
		}

		return objResult;
	};

	this.isFunction = function(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	};

	this.listFiles = function(strType_a, strPrefix_a, cb_a)
	{
		m_objStore.listFiles(strType_a, strPrefix_a, cb_a);
	};

	this.loadFile = function(strType_a, strCode_a, cb_a)
	{
		m_objStore.loadFile(strType_a, strCode_a, cb_a);
	};

	this.notify = function(strEvent_a, objData_a)
	{
		var intI = 0;
		var arrCopy = m_arrNotifyCB.slice(0);

		for (intI = 0; intI < arrCopy.length; intI++)
		{
			arrCopy[intI](strEvent_a, objData_a || {});
		}
	};

	this.offNotify = function(cb_a)
	{
		var intI = 0;

		for (intI = m_arrNotifyCB.length - 1; intI >= 0; intI--)
		{
			if (m_arrNotifyCB[intI] === cb_a)
			{
				m_arrNotifyCB.splice(intI, 1);
			}
		}
	};

	this.onNotify = function(cb_a)
	{
		if (m_objThis.isFunction(cb_a))
		{
			m_arrNotifyCB.push(cb_a);
		}

		return cb_a;
	};

	// the host (startup) registers what to redraw when another project is loaded; forms call projectChanged()
	this.onProjectChanged = function(cb_a)
	{
		if (m_objThis.isFunction(cb_a))
		{
			m_arrProjectChangedCB.push(cb_a);
		}
	};

	this.openForm = function(strFormName_a, objParameters_a, cb_a)
	{
		var blnAllowMultiple = true;

		try
		{
			var objTest = new window[strFormName_a]('', m_objThis, null);
			if (m_objThis.isFunction(objTest.Form_allowMultipleInstances))
			{
				blnAllowMultiple = objTest.Form_allowMultipleInstances();
			}
		}
		catch(e)
		{
			blnAllowMultiple = true;
		}

		if (!blnAllowMultiple && isFormRegistered(strFormName_a))
		{
			var objExisting = getRegisteredForm(strFormName_a);
			if (objExisting && m_objThis.isFunction(objExisting.formInstance.Form_onFocus))
			{
				objExisting.formInstance.Form_onFocus(objParameters_a);
			}
		}
		else
		{
			if (m_objThis.isFunction(cb_a))
			{
				m_arrCB.push(cb_a);
			}

			m_intZOrder++;
			var strFormGUID = 'frm-' + getGUID('');

			createFormDOM(strFormGUID);

			m_strFocusedGUID = strFormGUID;

			var objFormInstance = new window[strFormName_a](strFormGUID, m_objThis, objParameters_a);
			registerForm(strFormName_a, strFormGUID, objFormInstance);
			m_arrFormStack.push(strFormGUID);

			sizeAndCentreForm(strFormGUID, objFormInstance);

			if (m_objThis.isFunction(objFormInstance.Form_onLoad))
			{
				objFormInstance.Form_onLoad();
			}
		}
	};

	this.print = function(strMessage_a)
	{
		console.log(strMessage_a);
	};

	this.project = function()
	{
		return m_objPersistence;
	};

	this.projectChanged = function()
	{
		var intI = 0;

		for (intI = 0; intI < m_arrProjectChangedCB.length; intI++)
		{
			m_arrProjectChangedCB[intI]();
		}
	};

	// building: the runtime files from js/ and css/ beside this page; a package can only be downloaded here
	this.readRuntimeFile = function(strName_a, cb_a)
	{
		var strFolder = (/\.css$/i.test(strName_a)) ? 'css/' : 'js/';

		$.ajax({ url: strFolder + strName_a, dataType: 'text', cache: true, success: function(strText_a)
		{
			cb_a(strText_a);
		}, error: function()
		{
			cb_a(null);
		} });
	};

	this.saveFile = function(strType_a, strCode_a, objData_a, cb_a)
	{
		m_objStore.saveFile(strType_a, strCode_a, objData_a, cb_a);
	};

	this.setFormTitle = function(strFormGUID_a, strTitle_a)
	{
		$('#' + strFormGUID_a + ' .ge-form-title').text(strTitle_a);
	};

	this.store = function()
	{
		return m_objStore;
	};

	initialise();
}