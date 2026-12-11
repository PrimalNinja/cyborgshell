// cyborgUI.js - the one thing the desktop used of jQuery UI, written out on its own: a window resized by its edges
// and corners. Not jQuery UI: no widget factory, no dragging, sorting, dialogs, effects - only resizable, and of that
// only what is used (all eight handles, a least width and height, the start / resize / stop callbacks). It takes the
// place of 3p/jquery-ui-1.13.2.min.js (255 KB) and 3p/jquery.ui.rotatable.min.js on the page (system/assets.json); it
// needs jQuery, and a page that has the real one loaded keeps the real one (cyborgUIInstall adds resizable only where
// there is none).
//
// It is called the way the desktop calls it:
//   objForm.resizable({ minWidth: 300, minHeight: 200, handles: 'all', start: fn, resize: fn, stop: fn })
//   - the handles are divs: styled by gs-resizehandle and gs-resizehandle-n / e / s / w / se / sw / ne / nw
//     (css/cyborgUI.css gives them their place and cursor), found and bound by ge-resizehandle and
//     ge-resizehandle-<axis> - never by their style. The element gets the style gs-resizable, and
//     gs-resizable-resizing while an edge is held
//   - a callback is called with the element as this and (objEvent, objUI): objUI.size { width, height } and
//     objUI.position { left, top } are the instance's own objects - what resize sets in them is what is applied -
//     with originalSize and originalPosition as they were when the edge was taken hold of; the events resizestart,
//     resize and resizestop are triggered on the element first
//   - the instance is kept on the element as data 'ge-resizable'; its axis is the handle held ('se', 'n', ...) and
//     its _change is the rule of each handle: _change[axis](objEvent, intDX, intDY) answers what the pointer's
//     movement makes of the left, top, width and height (the desktop wraps these rules for a rotated window)
//   - objForm.resizable('instance') answers the instance, 'disable' / 'enable' switch it, 'destroy' takes it away
// The sizes are the element's content width and height (jQuery's width() and height()).
// ES5. (c) 2026 Cyborg Unicorn Pty Ltd.

var g_intCyborgResizable = 0;		// one number per instance, for its own events on the document

function cyborgResizable(objElement_a, objOptions_a)
{
	var m_objThis = this;
	var m_objElement = objElement_a;
	var m_objOptions = objOptions_a || {};
	var m_strEvents = '.cyborgresizable' + (g_intCyborgResizable + 1);
	var m_arrAxes = ['n', 'e', 's', 'w', 'se', 'sw', 'ne', 'nw'];
	var m_objHandles = null;
	var m_objDownEvent = null;		// the press on a handle, until it is let go
	var m_blnStarted = false;		// the pointer has moved since the press: the resize is on
	var m_blnMoved = false;
	var m_blnIgnoreMissingWhich = false;
	var m_objPrevPosition = null;
	var m_objPrevSize = null;

	g_intCyborgResizable++;

	// the rule of each handle: what the pointer's movement (intDX_a, intDY_a since the press) makes of the element.
	// The corners are their two edges together, asked through this._change so a host may wrap the edges
	this._change = {
		e: function(objEvent_a, intDX_a)
		{
			return { width: this.originalSize.width + intDX_a };
		},
		w: function(objEvent_a, intDX_a)
		{
			return { left: this.originalPosition.left + intDX_a, width: this.originalSize.width - intDX_a };
		},
		n: function(objEvent_a, intDX_a, intDY_a)
		{
			return { top: this.originalPosition.top + intDY_a, height: this.originalSize.height - intDY_a };
		},
		s: function(objEvent_a, intDX_a, intDY_a)
		{
			return { height: this.originalSize.height + intDY_a };
		},
		se: function(objEvent_a, intDX_a, intDY_a)
		{
			return jQuery.extend(this._change.s.apply(this, arguments), this._change.e.apply(this, [objEvent_a, intDX_a, intDY_a]));
		},
		sw: function(objEvent_a, intDX_a, intDY_a)
		{
			return jQuery.extend(this._change.s.apply(this, arguments), this._change.w.apply(this, [objEvent_a, intDX_a, intDY_a]));
		},
		ne: function(objEvent_a, intDX_a, intDY_a)
		{
			return jQuery.extend(this._change.n.apply(this, arguments), this._change.e.apply(this, [objEvent_a, intDX_a, intDY_a]));
		},
		nw: function(objEvent_a, intDX_a, intDY_a)
		{
			return jQuery.extend(this._change.n.apply(this, arguments), this._change.w.apply(this, [objEvent_a, intDX_a, intDY_a]));
		}
	};

	this.axis = 'se';

	this.element = m_objElement;

	this.options = m_objOptions;

	this.originalMousePosition = { left: 0, top: 0 };

	this.originalPosition = { left: 0, top: 0 };

	this.originalSize = { width: 0, height: 0 };

	this.position = { left: 0, top: 0 };

	this.resizing = false;

	this.size = { width: 0, height: 0 };

	// ============================================================
	// PRIVATE
	// ============================================================

	// what changed since it was last looked at, set on the element; answers what was set
	function applyChanges()
	{
		var objResult = {};

		if (m_objThis.position.top !== m_objPrevPosition.top)
		{
			objResult.top = m_objThis.position.top + 'px';
		}
		if (m_objThis.position.left !== m_objPrevPosition.left)
		{
			objResult.left = m_objThis.position.left + 'px';
		}
		if (m_objThis.size.width !== m_objPrevSize.width)
		{
			objResult.width = m_objThis.size.width + 'px';
		}
		if (m_objThis.size.height !== m_objPrevSize.height)
		{
			objResult.height = m_objThis.size.height + 'px';
		}
		m_objElement.css(objResult);

		return objResult;
	}

	// the handle a press or a pointer is on: 'se' when it cannot be told
	function axisOf(objHandle_a)
	{
		var arrMatch = String(objHandle_a.className || '').match(/ge-resizehandle-(se|sw|ne|nw|n|e|s|w)/i);

		return (arrMatch && arrMatch[1]) ? arrMatch[1] : 'se';
	}

	// the pointer moved with an edge held: the handle's rule, the least size kept, then the resize callback, which
	// may still change the size and place before they are applied
	function drag(objEvent_a)
	{
		var intDX = (objEvent_a.pageX - m_objThis.originalMousePosition.left) || 0;
		var intDY = (objEvent_a.pageY - m_objThis.originalMousePosition.top) || 0;
		var fnRule = m_objThis._change[m_objThis.axis];
		var objData = null;
		var objApplied = null;

		previous();
		if (fnRule)
		{
			objData = respectSize(fnRule.apply(m_objThis, [objEvent_a, intDX, intDY]));
			if (isNumber(objData.left))
			{
				m_objThis.position.left = objData.left;
			}
			if (isNumber(objData.top))
			{
				m_objThis.position.top = objData.top;
			}
			if (isNumber(objData.height))
			{
				m_objThis.size.height = objData.height;
			}
			if (isNumber(objData.width))
			{
				m_objThis.size.width = objData.width;
			}
			objApplied = applyChanges();
			if (!jQuery.isEmptyObject(objApplied))
			{
				previous();
				trigger('resize', objEvent_a);
				applyChanges();
			}
		}
	}

	function isNumber(varValue_a)
	{
		return !isNaN(parseFloat(varValue_a));
	}

	// the size and place as they are now, to tell later what changed
	function previous()
	{
		m_objPrevPosition = { top: m_objThis.position.top, left: m_objThis.position.left };
		m_objPrevSize = { width: m_objThis.size.width, height: m_objThis.size.height };
	}

	// what a rule answered, held to the least (and greatest) width and height; an edge pulled past the least stays put
	function respectSize(objData_a)
	{
		var objData = objData_a;
		var strAxis = m_objThis.axis;
		var fltMinWidth = isNumber(m_objOptions.minWidth) ? m_objOptions.minWidth : 0;
		var fltMaxWidth = isNumber(m_objOptions.maxWidth) ? m_objOptions.maxWidth : Infinity;
		var fltMinHeight = isNumber(m_objOptions.minHeight) ? m_objOptions.minHeight : 0;
		var fltMaxHeight = isNumber(m_objOptions.maxHeight) ? m_objOptions.maxHeight : Infinity;
		var blnMaxWidth = isNumber(objData.width) && fltMaxWidth && (fltMaxWidth < objData.width);
		var blnMaxHeight = isNumber(objData.height) && fltMaxHeight && (fltMaxHeight < objData.height);
		var blnMinWidth = isNumber(objData.width) && fltMinWidth && (fltMinWidth > objData.width);
		var blnMinHeight = isNumber(objData.height) && fltMinHeight && (fltMinHeight > objData.height);
		var fltRight = m_objThis.originalPosition.left + m_objThis.originalSize.width;
		var fltBottom = m_objThis.originalPosition.top + m_objThis.originalSize.height;
		var blnFromLeft = /sw|nw|w/.test(strAxis);
		var blnFromTop = /nw|ne|n/.test(strAxis);

		if (blnMinWidth)
		{
			objData.width = fltMinWidth;
		}
		if (blnMinHeight)
		{
			objData.height = fltMinHeight;
		}
		if (blnMaxWidth)
		{
			objData.width = fltMaxWidth;
		}
		if (blnMaxHeight)
		{
			objData.height = fltMaxHeight;
		}
		if (blnMinWidth && blnFromLeft)
		{
			objData.left = fltRight - fltMinWidth;
		}
		if (blnMaxWidth && blnFromLeft)
		{
			objData.left = fltRight - fltMaxWidth;
		}
		if (blnMinHeight && blnFromTop)
		{
			objData.top = fltBottom - fltMinHeight;
		}
		if (blnMaxHeight && blnFromTop)
		{
			objData.top = fltBottom - fltMaxHeight;
		}
		// (a place alone, with no size beside it, would make the element jump)
		if (!objData.width && !objData.height && !objData.left && objData.top)
		{
			objData.top = null;
		}
		else if (!objData.width && !objData.height && !objData.top && objData.left)
		{
			objData.left = null;
		}

		return objData;
	}

	// the first movement after a press: the element's size and place taken as the start
	function start(objEvent_a)
	{
		var fltLeft = parseFloat(m_objElement.css('left')) || 0;
		var fltTop = parseFloat(m_objElement.css('top')) || 0;
		var strCursor = '';

		m_objThis.resizing = true;
		m_objThis.offset = m_objElement.offset();
		m_objThis.position = { left: fltLeft, top: fltTop };
		m_objThis.size = { width: m_objElement.width(), height: m_objElement.height() };
		m_objThis.originalSize = { width: m_objElement.width(), height: m_objElement.height() };
		m_objThis.sizeDiff = { width: m_objElement.outerWidth() - m_objElement.width(), height: m_objElement.outerHeight() - m_objElement.height() };
		m_objThis.originalPosition = { left: fltLeft, top: fltTop };
		m_objThis.originalMousePosition = { left: objEvent_a.pageX, top: objEvent_a.pageY };
		// the handle's cursor everywhere while the edge is held
		strCursor = m_objElement.children('.ge-resizehandle-' + m_objThis.axis).css('cursor');
		jQuery('body').css('cursor', (strCursor === 'auto') ? (m_objThis.axis + '-resize') : strCursor);
		m_objElement.addClass('gs-resizable-resizing');
		trigger('start', objEvent_a);
	}

	function stop(objEvent_a)
	{
		m_objThis.resizing = false;
		jQuery('body').css('cursor', 'auto');
		m_objElement.removeClass('gs-resizable-resizing');
		trigger('stop', objEvent_a);
	}

	// the event on the element (resizestart, resize, resizestop), then the option's callback
	function trigger(strType_a, objOriginal_a)
	{
		var objEvent = jQuery.Event(objOriginal_a);
		var objOriginal = objEvent.originalEvent;
		var strProperty = '';

		objEvent.type = (strType_a === 'resize') ? 'resize' : ('resize' + strType_a);
		objEvent.target = m_objElement[0];
		if (objOriginal)
		{
			for (strProperty in objOriginal)
			{
				if (!(strProperty in objEvent))
				{
					objEvent[strProperty] = objOriginal[strProperty];
				}
			}
		}
		m_objElement.trigger(objEvent, ui());
		if (typeof m_objOptions[strType_a] === 'function')
		{
			m_objOptions[strType_a].apply(m_objElement[0], [objEvent, ui()]);
		}
	}

	// what a callback is handed: the size and place are the instance's own objects
	function ui()
	{
		return {
			originalElement: m_objElement,
			element: m_objElement,
			helper: m_objElement,
			position: m_objThis.position,
			size: m_objThis.size,
			originalSize: m_objThis.originalSize,
			originalPosition: m_objThis.originalPosition
		};
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	// the handles and the instance taken away: the element is as it was before it could be resized
	this.destroy = function()
	{
		jQuery(document).off(m_strEvents);
		if (m_objHandles !== null)
		{
			m_objHandles.remove();
			m_objHandles = null;
		}
		m_objElement.removeClass('gs-resizable gs-resizable-disabled gs-resizable-resizing').removeData('ge-resizable');
	};

	this.disable = function()
	{
		m_objOptions.disabled = true;
		m_objElement.addClass('gs-resizable-disabled');
	};

	this.Document_onMouseMove = function(objEvent_a)
	{
		var blnResult = true;
		var blnEnded = false;

		// the button let go where the page did not hear it (outside the window): that is the end of it
		if (m_blnMoved && !objEvent_a.which)
		{
			if (objEvent_a.originalEvent && (objEvent_a.originalEvent.altKey || objEvent_a.originalEvent.ctrlKey || objEvent_a.originalEvent.metaKey || objEvent_a.originalEvent.shiftKey))
			{
				m_blnIgnoreMissingWhich = true;
			}
			else if (!m_blnIgnoreMissingWhich)
			{
				blnEnded = true;
				m_objThis.Document_onMouseUp(objEvent_a);
			}
		}
		if (!blnEnded)
		{
			if (objEvent_a.which || objEvent_a.button)
			{
				m_blnMoved = true;
			}
			if (m_blnStarted)
			{
				drag(objEvent_a);
				objEvent_a.preventDefault();
				blnResult = false;
			}
			else if ((m_objDownEvent !== null) && (Math.max(Math.abs(m_objDownEvent.pageX - objEvent_a.pageX), Math.abs(m_objDownEvent.pageY - objEvent_a.pageY)) >= 1))
			{
				m_blnStarted = true;
				start(m_objDownEvent);
				drag(objEvent_a);
				blnResult = false;
			}
		}

		return blnResult;
	};

	this.Document_onMouseUp = function(objEvent_a)
	{
		jQuery(document).off('mousemove' + m_strEvents).off('mouseup' + m_strEvents);
		if (m_blnStarted)
		{
			m_blnStarted = false;
			stop(objEvent_a);
		}
		m_objDownEvent = null;
		m_blnIgnoreMissingWhich = false;
		objEvent_a.preventDefault();
	};

	this.enable = function()
	{
		m_objOptions.disabled = false;
		m_objElement.removeClass('gs-resizable-disabled');
	};

	this.Handle_onMouseDown = function(objEvent_a)
	{
		// (a press while one is held: the last one was let go where the page did not hear it)
		if (m_objDownEvent !== null)
		{
			m_objThis.Document_onMouseUp(objEvent_a);
		}
		if ((objEvent_a.which === 1) && !m_objOptions.disabled)
		{
			m_objDownEvent = objEvent_a;
			m_blnMoved = false;
			m_objThis.axis = axisOf(this);
			jQuery(document).on('mousemove' + m_strEvents, m_objThis.Document_onMouseMove).on('mouseup' + m_strEvents, m_objThis.Document_onMouseUp);
			objEvent_a.preventDefault();
		}
	};

	this.Handle_onMouseOver = function(objEvent_a)
	{
		if (!m_objThis.resizing)
		{
			m_objThis.axis = axisOf(this);
		}
	};

	this.Handle_onSelectStart = function(objEvent_a)
	{
		objEvent_a.preventDefault();
	};

	// the handles made (the ones asked for: 'all', or a list such as 'e,s,se') and listened to
	this.init = function()
	{
		var strHandles = (String(m_objOptions.handles || 'e,s,se') === 'all') ? m_arrAxes.join(',') : String(m_objOptions.handles || 'e,s,se');
		var arrHandles = strHandles.split(',');
		var strAxis = '';
		var intI = 0;

		m_objElement.addClass('gs-resizable');
		for (intI = 0; intI < arrHandles.length; intI++)
		{
			strAxis = arrHandles[intI].replace(/^\s+|\s+$/g, '');
			if ((m_arrAxes.indexOf(strAxis) >= 0) && (m_objElement.children('.ge-resizehandle-' + strAxis).length === 0))
			{
				m_objElement.append(jQuery('<div>').addClass('gs-resizehandle gs-resizehandle-' + strAxis + ' ge-resizehandle ge-resizehandle-' + strAxis).css({ zIndex: isNumber(m_objOptions.zIndex) ? m_objOptions.zIndex : 90 }));
			}
		}
		m_objHandles = m_objElement.children('.ge-resizehandle');
		m_objHandles.on('mouseover' + m_strEvents, m_objThis.Handle_onMouseOver);
		m_objHandles.on('selectstart' + m_strEvents, m_objThis.Handle_onSelectStart);
		m_objHandles.on('mousedown' + m_strEvents, m_objThis.Handle_onMouseDown);
		m_objElement.data('ge-resizable', m_objThis);
		if (m_objOptions.disabled)
		{
			m_objThis.disable();
		}
	};
}

// resizable given to this jQuery, where it has none (a page with the real jQuery UI keeps the real one):
// objElements.resizable(objOptions) makes each element resizable; objElements.resizable('instance') answers the first
// one's instance; 'destroy', 'disable' and 'enable' are done to each
function cyborgUIInstall(objJQuery_a)
{
	if (objJQuery_a && objJQuery_a.fn && (typeof objJQuery_a.fn.resizable !== 'function'))
	{
		objJQuery_a.fn.resizable = function(varOptions_a)
		{
			var varResult = this;

			if (varOptions_a === 'instance')
			{
				varResult = this.first().data('ge-resizable');
			}
			else
			{
				this.each(function()
				{
					var objElement = objJQuery_a(this);
					var objInstance = objElement.data('ge-resizable');

					if (typeof varOptions_a === 'string')
					{
						if (objInstance && (typeof objInstance[varOptions_a] === 'function') && (['destroy', 'disable', 'enable'].indexOf(varOptions_a) >= 0))
						{
							objInstance[varOptions_a]();
						}
					}
					else if (!objInstance)
					{
						objInstance = new cyborgResizable(objElement, objJQuery_a.extend({}, varOptions_a || {}));
						objInstance.init();
					}
				});
			}

			return varResult;
		};
	}
}

cyborgUIInstall(window.jQuery);

// lss.js - the local security scheme of the key login (inc-keylogin.php; the gate in cyborgShell.js): what a browser
// keeps of a member - the login name and the signature they log in with - kept under two pictures of the member's own.
// The scheme is rolling hash + microBRICS (picture 1) + BRICS (picture 2), the codecs of js/zoscii.js. Without the two
// pictures, byte for byte as they were, what the browser holds is an address list.
// The pictures never leave the browser. The signature is made here, from the scheme itself: random bytes encoded
// under the two pictures, and a piece of that encoding cut out. It is the only thing the server is ever sent.
// The scheme is the version 2 encodings (microBRICS2 under picture 1, BRICS2 under picture 2 - js/zoscii.js): each
// thing encoded takes its ROM from a position in the picture drawn for it, 10 to 90 of the way through the file - 256
// bytes of picture 1, 128 KB of picture 2 - so a picture's header, which pictures from one camera share, is never the key.
// ES5; needs js/zoscii.js loaded first. (c) 2026 Cyborg Unicorn Pty Ltd.

var LSS_STORAGEKEY = 'cyborgshell.lss';		// localStorage: a JSON array of base64 records, one per login kept on this browser
var LSS_PICTURE_MINBYTES = 8192;			// a picture smaller than this is refused
var LSS_SIGNATURE_TRIES = 400;				// signatures drawn until one holds every byte value (the key store encodes it against itself)

// what was encoded under the two pictures, or null when these are not the pictures (or not that order)
function lssDecode(arrBytes_a, objRoms_a)
{
	return zschemeDecode(arrBytes_a, lssScheme(), function(strId_a) { return (strId_a === 'picture1') ? objRoms_a.micro : objRoms_a.rom; });
}

// bytes encoded under the two pictures, or null when a picture lacks a value the encoding needs
function lssEncode(arrBytes_a, objRoms_a)
{
	return zschemeEncode(arrBytes_a, lssScheme(), function(strId_a) { return (strId_a === 'picture1') ? objRoms_a.micro : objRoms_a.rom; });
}

// the two pictures opened: { roms, record, error }. roms are the pictures' ROMs in the order that opens a record kept
// on this browser (either order is tried), else in the order given; record is { username, signature } or null; error
// says why the pictures cannot be used ('' when they can)
function lssOpen(arrPicture1_a, arrPicture2_a)
{
	var objResult = { roms: null, record: null, error: '' };
	var objRoms = lssRoms(arrPicture1_a, arrPicture2_a);
	var objSwapped = lssRoms(arrPicture2_a, arrPicture1_a);
	var arrProbe = null;
	var arrBack = null;

	if ((arrPicture1_a.length < LSS_PICTURE_MINBYTES) || (arrPicture2_a.length < LSS_PICTURE_MINBYTES))
	{
		objResult.error = 'A picture is too small to be a key (under ' + Math.floor(LSS_PICTURE_MINBYTES / 1024) + ' KB). Choose another.';
	}
	else if (zbytesEqual(arrPicture1_a, arrPicture2_a))
	{
		objResult.error = 'Two different pictures, please.';
	}
	else
	{
		objResult.record = lssRecordFind(objRoms);
		objResult.roms = objRoms;
		if (objResult.record === null)
		{
			objResult.record = lssRecordFind(objSwapped);
			if (objResult.record !== null) { objResult.roms = objSwapped; }
		}
		if (objResult.record === null)
		{
			// new to this browser: the pictures must be able to carry an encoding at all
			arrProbe = zrngBytes(64);
			arrBack = lssEncode(arrProbe, objRoms);
			arrBack = (arrBack !== null) ? lssDecode(arrBack, objRoms) : null;
			if ((arrBack === null) || !zbytesEqual(arrBack, arrProbe))
			{
				objResult.roms = null;
				objResult.error = 'These pictures cannot be used as keys (too plain). Choose others.';
			}
		}
	}

	return objResult;
}

// the record kept on this browser that these pictures open: { username, signature (bytes) }, or null
function lssRecordFind(objRoms_a)
{
	var objResult = null;
	var arrRecords = lssRecordsRead();
	var arrPlain = null;
	var objRecord = null;
	var intI = 0;

	for (intI = 0; (objResult === null) && (intI < arrRecords.length); intI++)
	{
		arrPlain = null;
		try { arrPlain = lssDecode(zbytesFromBase64(arrRecords[intI]), objRoms_a); } catch (objError) { arrPlain = null; }
		if (arrPlain !== null)
		{
			try { objRecord = JSON.parse(zbytesToString(arrPlain)); } catch (objError2) { objRecord = null; }
			if ((objRecord !== null) && (typeof objRecord.username === 'string') && (typeof objRecord.signature === 'string'))
			{
				objResult = { username: objRecord.username, signature: zbytesFromBase64(objRecord.signature) };
			}
		}
	}

	return objResult;
}

// a login kept on this browser under the pictures (a record for the same login name under the same pictures is
// replaced); false when the pictures cannot carry it or the browser keeps nothing
function lssRecordSave(strUsername_a, arrSignature_a, objRoms_a)
{
	var blnResult = false;
	var arrRecords = lssRecordsRead();
	var arrKept = [];
	var arrPlain = null;
	var objRecord = null;
	var arrSealed = lssEncode(zbytesFromString(JSON.stringify({ username: strUsername_a, signature: zbytesToBase64(arrSignature_a) })), objRoms_a);
	var intI = 0;

	if (arrSealed !== null)
	{
		for (intI = 0; intI < arrRecords.length; intI++)
		{
			arrPlain = null;
			objRecord = null;
			try { arrPlain = lssDecode(zbytesFromBase64(arrRecords[intI]), objRoms_a); } catch (objError) { arrPlain = null; }
			if (arrPlain !== null)
			{
				try { objRecord = JSON.parse(zbytesToString(arrPlain)); } catch (objError2) { objRecord = null; }
			}
			if ((objRecord === null) || (objRecord.username !== strUsername_a)) { arrKept.push(arrRecords[intI]); }
		}
		arrKept.push(zbytesToBase64(arrSealed));
		try
		{
			window.localStorage.setItem(LSS_STORAGEKEY, JSON.stringify(arrKept));
			blnResult = true;
		}
		catch (objError3) { blnResult = false; }
	}

	return blnResult;
}

// the records this browser keeps (base64 each); [] when there are none or the browser keeps nothing
function lssRecordsRead()
{
	var arrResult = [];
	var strStored = null;
	var arrRead = null;
	var intI = 0;

	try { strStored = window.localStorage.getItem(LSS_STORAGEKEY); } catch (objError) { strStored = null; }
	try { arrRead = (strStored !== null) ? JSON.parse(strStored) : null; } catch (objError2) { arrRead = null; }
	if (arrRead && (arrRead.length !== undefined))
	{
		for (intI = 0; intI < arrRead.length; intI++)
		{
			if (typeof arrRead[intI] === 'string') { arrResult.push(arrRead[intI]); }
		}
	}

	return arrResult;
}

// the two pictures as the scheme's key files, whole: each encoding takes its ROM from a position in the file
function lssRoms(arrPicture1_a, arrPicture2_a)
{
	return { micro: arrPicture1_a, rom: arrPicture2_a };
}

function lssScheme()
{
	return { STEPS: [
		{ ENCODING: ZSCHEME_ENCODING_MICROBRICS2, ROMS: ['picture1'], INTEGRITY: ZSCHEME_INTEGRITY_ROLLINGHASH },
		{ ENCODING: ZSCHEME_ENCODING_BRICS2, ROMS: ['picture2'], INTEGRITY: ZSCHEME_INTEGRITY_NONE }
	] };
}

// a new signature of so many bytes, made from the scheme itself: random bytes encoded under the two pictures and a
// piece cut from the middle of that encoding; drawn again until it holds every byte value (so it can be encoded
// against itself, which is how the key store keeps it). null when the pictures never give one
function lssSignatureCreate(objRoms_a, intBytes_a)
{
	var arrResult = null;
	var arrEncoded = null;
	var arrPiece = null;
	var arrSeen = [];
	var intStart = 0;
	var intDistinct = 0;
	var intTry = 0;
	var intI = 0;

	for (intTry = 0; (arrResult === null) && (intTry < LSS_SIGNATURE_TRIES); intTry++)
	{
		arrEncoded = lssEncode(zrngBytes(intBytes_a), objRoms_a);
		if ((arrEncoded !== null) && (arrEncoded.length >= intBytes_a))
		{
			intStart = Math.floor((arrEncoded.length - intBytes_a) / 2);
			arrPiece = zbytesSlice(arrEncoded, intStart, intStart + intBytes_a);
			arrSeen = [];
			intDistinct = 0;
			for (intI = 0; intI < arrPiece.length; intI++)
			{
				if (arrSeen[arrPiece[intI]] !== true)
				{
					arrSeen[arrPiece[intI]] = true;
					intDistinct++;
				}
			}
			if (intDistinct === 256) { arrResult = arrPiece; }
		}
	}

	return arrResult;
}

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

// Modern form renderer for Cyborg Designer forms v20260512
// (c) 2026 Cyborg Unicorn Pty Ltd.
// This software is released under MIT License.

function formRenderer(objOS_a, strFormID_a, objParameters_a)
{
    var m_objThis = this;
    var m_strFormID = strFormID_a;
    var os = objOS_a;
    var m_objParameters = objParameters_a || {};
    
    // Configuration
    var m_arrLayoutSections = m_objParameters.layoutSections || [];
    var m_blnReadOnly = m_objParameters.readonly || false;
    var m_strMode = m_objParameters.mode || 'edit'; // add, edit, view
	var m_strTarget = m_objParameters.target || '';
    var m_cbOnChange = m_objParameters.onChange || null;
    var m_cbOnFieldChange = m_objParameters.onFieldChange || null;	// (strContainerName, strFieldName, varValue) on every input change
    var m_cbOnValidate = m_objParameters.onValidate || null;
    var m_cbOnOperation = m_objParameters.onOperation || null;
    var m_cbOnSelect = m_objParameters.onSelect || null;	// (strFieldClass, objField, strValue, fnSet(value, text)) a selector's pick (...) - the form opens its picker
    var m_objEditors = {};			// texteditor fields: field class -> textEditor instance
    var m_objWikiText = {};			// wiki fields: field class -> the wiki text shown (their value)
    var m_objListers = {};			// lister fields: field class -> listRenderer instance
    var m_cbOnBrowse = m_objParameters.cbOnBrowse || null;

    // State
    var m_objData = {};
    var m_blnDirty = false;
    var m_arrDataSources = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	// the radio / multilist items of a field (every field when strFieldClass_a is '') wired: a change puts the chosen
	// value(s) on the field's hidden input, which then changes as any input does
	function bindChoiceItems(strFieldClass_a)
	{
		os.element('#' + m_strFormID, (strFieldClass_a.length > 0) ? ('.' + strFieldClass_a + '-item') : '.ge-choiceitem').on('change', function()
		{
			var objGroup = os.element(this).closest('.ge-choice');
			var strFieldClass = objGroup.attr('data-fieldclass');
			var arrChecked = [];
			os.element('#' + m_strFormID, '.' + strFieldClass + '-item').each(function()
			{
				if (this.checked)
				{
					arrChecked.push(String(this.value));
				}
			});
			os.element('#' + m_strFormID, '.' + strFieldClass).val((objGroup.attr('data-fieldtype') === 'multilist') ? JSON.stringify(arrChecked) : (arrChecked[0] || '')).trigger('change');
		});
	}

    function bindEvents()
    {
        // Bind change events to all inputs
        os.element('#' + m_strFormID, '.ge-input').on('change', function()
        {
            var objInput = os.element(this);

            setDirty(true);

            if (m_cbOnFieldChange && typeof m_cbOnFieldChange === 'function')
            {
                m_cbOnFieldChange(objInput.attr('data-containername') || '', objInput.attr('data-fieldname') || '', objInput.is(':checkbox') ? objInput.is(':checked') : objInput.val());
            }
        });

        // radio / multilist items: the chosen value(s) onto the field's hidden input, which then changes as any input
        bindChoiceItems('');

        // selector: the pick (...) asks the form (onSelect) and takes what it hands back; x clears
        os.element('#' + m_strFormID, '.ge-selector-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            if (m_cbOnSelect && typeof m_cbOnSelect === 'function')
            {
                m_cbOnSelect(strFieldClass, fieldByClass(strFieldClass), String(os.element('#' + m_strFormID, '.' + strFieldClass).val() || ''), function(strValue_a, strText_a)
                {
                    m_objThis.setSelectorValue(strFieldClass, strValue_a, strText_a);
                });
            }
        });
        os.element('#' + m_strFormID, '.ge-selector-clear').on('click', function()
        {
            m_objThis.setSelectorValue(os.element(this).attr('data-fieldclass'), '', '');
        });

        // Bind toolbar button clicks
        os.element('#' + m_strFormID, '.ge-toolbar-btn').on('click', function()
        {
            var strOperation = os.element(this).attr('data-operation');
            if (m_cbOnOperation && typeof m_cbOnOperation === 'function')
            {
                m_cbOnOperation(strOperation);
            }
        });
        
        // collapsible sections: the header folds and unfolds its section (one open at a time when accordion)
        os.element('#' + m_strFormID, '.ge-section-toggle').on('click', function()
        {
            var objSection = os.element(this).closest('.gecr-section');
            var blnOpen = objSection.hasClass('gecr-section-collapsed');

            if (blnOpen && m_objParameters.accordion)
            {
                os.element('#' + m_strFormID, '.gecr-section-collapsible').addClass('gscr-section-collapsed gecr-section-collapsed');
            }
            objSection.toggleClass('gscr-section-collapsed gecr-section-collapsed', !blnOpen);
            resizeListers();
        });

        // fileselecter: the host's chooser (onBrowse) fills in the path - at once if it answers with a string, or
        // later through the setter it is given
        os.element('#' + m_strFormID, '.ge-fileselecter-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';
            var varPath = null;
            var fnSet = function(strPath_a)
            {
                if (strPath_a && (String(strPath_a).length > 0))
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(String(strPath_a)).trigger('change');
                }
            };

            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                varPath = m_cbOnBrowse(strFieldClass, strClasses, fnSet);
                if (typeof varPath === 'string')
                {
                    fnSet(varPath);
                }
            }
        });

        createEditors();
        createListers();
        bindWikis();

        // Bind GPS button clicks
        os.element('#' + m_strFormID, '.ge-gps-button').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            getGPSLocation(strFieldClass);
        });
        
        // Bind Folder browse button clicks
        os.element('#' + m_strFormID, '.ge-folder-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';

            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                var strPath = m_cbOnBrowse(strFieldClass, strClasses);
                if (strPath && strPath.length > 0)
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(strPath);
                    setDirty(true);
                }
            }
        });

        // Bind Document browse button clicks
        os.element('#' + m_strFormID, '.ge-document-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';
            
            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                var strPath = m_cbOnBrowse(strFieldClass, strClasses);
                if (strPath && strPath.length > 0)
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(strPath);
                    setDirty(true);
                }
            }
            else
            {
                var objFileInput = os.element('#' + m_strFormID, '.' + strFieldClass + '-fileinput');
                objFileInput.val('');
                objFileInput.trigger('click');
            }
        });
        
        // Bind Document file input change (fallback when no onBrowse callback)
        os.element('#' + m_strFormID, '.ge-document-fileinput').on('change', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var arrFiles = this.files;
            if (arrFiles.length > 0)
            {
                os.element('#' + m_strFormID, '.' + strFieldClass).val(arrFiles[0].name);
                setDirty(true);
            }
        });

        // Bind ImagePicker browse buttons
        os.element('#' + m_strFormID, '.ge-imagepicker-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            openImagePickerPopup(strFieldClass);
        });

        // Bind ImagePicker clear buttons
        os.element('#' + m_strFormID, '.ge-imagepicker-clear').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            setImagePickerValue(strFieldClass, '', '', '');
            setDirty(true);
        });
    }

    // [[page|title]] links of a wiki field go to the field's cbOnLink (the page name from data-wiki), not to a URL
    function bindWikiLinks(objField_a, strFieldClass_a)
    {
        os.element('#' + m_strFormID, '.' + strFieldClass_a + ' .gecw-internallink').on('click', function(objEvent_a)
        {
            objEvent_a.preventDefault();
            if (typeof objField_a.cbOnLink === 'function')
            {
                objField_a.cbOnLink(String(os.element(this).attr('data-wiki') || ''), objField_a.containerName || '', objField_a.name);
            }
        });
    }

    // the wiki fields' links bound and their images read once the form's HTML is in place
    function bindWikis()
    {
        var arrWikis = fieldsOfType('wiki');
        var intI = 0;
        for (intI = 0; intI < arrWikis.length; intI++)
        {
            arrWikis[intI].field.containerName = arrWikis[intI].containerName;
            bindWikiLinks(arrWikis[intI].field, arrWikis[intI].fieldClass);
            wikiImages(arrWikis[intI].field, arrWikis[intI].fieldClass);
        }
    }

	// the items of a radio or multilist field: one input per option (a radio, or a checkbox when blnMulti_a), the ones in
	// arrValues_a checked; what setOptions redraws
	function choiceItemsHTML(strFieldClass_a, arrOptions_a, arrValues_a, blnMulti_a, blnReadOnly_a)
	{
		var strHTML = '';
		var intI = 0;
		var strOptionValue = '';
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			strOptionValue = optionValue(arrOptions_a[intI]);
			if (strOptionValue.length > 0)
			{
				strHTML += '<label class="gscr-form-check gscr-choiceitem">';
				strHTML += '<input type="' + (blnMulti_a ? 'checkbox' : 'radio') + '" class="ge-choiceitem ' + strFieldClass_a + '-item form-check-input" name="' + strFieldClass_a + '-items" value="' + htmlEncode(strOptionValue) + '"' + ((arrValues_a.indexOf(strOptionValue) >= 0) ? ' checked' : '') + (blnReadOnly_a ? ' disabled' : '') + ' />';
				strHTML += ' <span class="gscr-form-check-label">' + htmlEncode(String(arrOptions_a[intI].description || arrOptions_a[intI].value || '')) + '</span>';
				strHTML += '</label>';
			}
		}
		return strHTML;
	}

	// Helper to collect all data fields from layout sections (nested containers included)
	function collectDataFields()
	{
		var arrFields = [];
		walkFields(function(objField_a, objContainer_a)
		{
			// Only include data fields (not buttons, headings, etc.)
			if (objField_a.type !== 'button' && objField_a.type !== 'heading' && objField_a.type !== 'instructionaltext' && objField_a.type !== 'lister' && objField_a.type !== 'separator')
			{
				arrFields.push({
					containerName: objContainer_a.name,
					fieldName: objField_a.name,
					fieldType: objField_a.type,
					fieldClass: makeFieldClass(objContainer_a.name, objField_a.name),
					fullName: getFullName(objContainer_a.name, objField_a.name)
				});
			}
		});
		return arrFields;
	}

    // the texteditor fields' components, made once the form's HTML is in place
    function createEditors()
    {
        var arrEditors = fieldsOfType('texteditor');
        var intI = 0;
        var objField = null;
        var objHost = null;

        m_objEditors = {};
        for (intI = 0; intI < arrEditors.length; intI++)
        {
            objField = arrEditors[intI].field;
            objHost = os.element('#' + m_strFormID, '.' + arrEditors[intI].fieldClass);
            if ((typeof window.textEditor === 'function') && (objHost.length > 0))
            {
                m_objEditors[arrEditors[intI].fieldClass] = new window.textEditor(os, objHost.attr('id'),
                {
                    mode: objField.mode || (objField.language ? 'CODE' : 'TEXTAREA'),
                    language: objField.language || 'javascript',
                    readonly: !!(objField.readonly || m_blnReadOnly),
                    initialvalue: objField.value || '',
                    rows: objField.lines || 20,
                    allowload: false,
                    allowsave: false,
                    showstatus: objField.showstatus !== false,
                    showlinenumbers: objField.showlinenumbers !== false,
                    placeholder: objField.placeholder || '',
                    allowformatting: !!objField.allowformatting,
                    operations: objField.operations || [],
                    cbOnOperation: objField.cbOnOperation || null,
                    cbOnChange: function()
                    {
                        setDirty(true);
                    }
                });
            }
        }
    }

    function createLister(objField_a, strFieldClass_a)
    {
        var objHost = os.element('#' + m_strFormID, '.' + strFieldClass_a);
        var objLister = null;

        if ((typeof window.listRenderer === 'function') && (objHost.length > 0))
        {
            objLister = new window.listRenderer(os, objHost.attr('id'),
            {
                type: objField_a.listtype || 'LIST',
                flow: objField_a.flow || 'PAGED',
                allowsearch: objField_a.allowsearch !== false,
                defaultorder: objField_a.defaultorder || [],
                thumbsize: objField_a.thumbsize,
                imagefield: objField_a.imagefield || '',
                initialData: objField_a.initialData || null,
                cbLoadData: objField_a.cbLoadData || null,
                cbGetDescription: objField_a.cbGetDescription || null,
                cbOnOperation: objField_a.cbOnOperation || null,
                cbOnClick: objField_a.cbOnClick || null,
                cbOnDblClick: objField_a.cbOnDblClick || null
            });
            m_objListers[strFieldClass_a] = objLister;
            objLister.render();
        }
    }

    // the lister fields' listRenderers, each in its box (listRenderer watches the box itself: its pages fit it after
    // any resize)
    function createListers()
    {
        var arrListers = fieldsOfType('lister');
        var intI = 0;

        m_objListers = {};
        for (intI = 0; intI < arrListers.length; intI++)
        {
            createLister(arrListers[intI].field, arrListers[intI].fieldClass);
        }
    }

    function doNothing()
    {
    }

    // a layout field (of any type) by its field class, with containerName set on it; null when there is none
    function fieldByClass(strFieldClass_a)
    {
        var objResult = null;
        walkFields(function(objField_a, objContainer_a)
        {
            if ((objResult === null) && (makeFieldClass(objContainer_a.name, objField_a.name) === strFieldClass_a))
            {
                objResult = objField_a;
                objResult.containerName = objContainer_a.name;
            }
        });
        return objResult;
    }

    // every field of a type, with its container and class (the layout walked as collectDataFields does)
    function fieldsOfType(strType_a)
    {
        var arrResult = [];
        walkFields(function(objField_a, objContainer_a)
        {
            if (objField_a.type === strType_a)
            {
                arrResult.push({ field: objField_a, containerName: objContainer_a.name, fieldClass: makeFieldClass(objContainer_a.name, objField_a.name) });
            }
        });
        return arrResult;
    }

	function getFormJSON_container(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];

		for (var intI = 0; intI < arrChildren.length; intI++)
		{
			var objChild = arrChildren[intI];

			if (objChild.children)
			{
				getFormJSON_container(objChild);
			}
			else
			{
				var strName    = getFullName(objContainer_a.name, objChild.name);
				var objElement = os.element('#' + m_strFormID, '[name="' + strName + '"]');

				if (objElement.length > 0)
				{
					if (objChild.type === 'checkbox')
					{
						objChild.value = objElement.is(':checked') ? true : false;
					}
					else if (objChild.type === 'multilist')
					{
						objChild.value = multiValues(objElement.val());
					}
					else if ((objChild.type === 'list') && objElement.hasClass('ge-listtext'))
					{
						objChild.value = objElement.attr('data-value') || '';
					}
					else
					{
						objChild.value = objElement.val();
					}
					// a related field's options and text were put there for the render: not part of the record
					if (objChild.relation || objChild.relationentity)
					{
						delete objChild.options;
						delete objChild.text;
					}
				}
				else if (objChild.type === 'checkbox')
				{
					objChild.value = toBoolean(objChild.value) ? true : false;
				}
			}
		}
	}

    function getFullName(strContainerName_a, strFieldName_a)
    {
		return strContainerName_a.toUpperCase() + getNameSeparator() + strFieldName_a.toUpperCase();
    }

    function getGPSLocation(strFieldClass_a)
    {
        if (navigator.geolocation)
        {
            navigator.geolocation.getCurrentPosition(
                function(objPosition)
                {
                    var strCoords = objPosition.coords.latitude + ',' + objPosition.coords.longitude;
                    os.element('#' + m_strFormID, '.' + strFieldClass_a).val(strCoords);
                    setDirty(true);
                },
                function(objError)
                {
                    alert('Error getting location: ' + objError.message);
                }
            );
        }
        else
        {
            alert('Geolocation is not supported by this browser.');
        }
    }

	function getNameSeparator()
	{
		return '__';
	}

	function hasBlankOption(arrOptions_a)
	{
		var blnResult = false;
		var intI = 0;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (optionValue(arrOptions_a[intI]).length === 0)
			{
				blnResult = true;
			}
		}
		return blnResult;
	}

	function hasOptionValue(arrOptions_a, strValue_a)
	{
		var blnResult = false;
		var intI = 0;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (optionValue(arrOptions_a[intI]) === String(strValue_a))
			{
				blnResult = true;
			}
		}
		return blnResult;
	}

    // a component that finds its parts by "the form" is given a host of its own instead: the host gets a GUID for its
    // id and the component is built on that id, so its lookups stay inside the host and several can share a form
    function hostID()
    {
        var strResult = '';
        var intI = 0;

        if (typeof window.getGUID === 'function')
        {
            strResult = String(window.getGUID()).replace(/[^a-zA-Z0-9]/g, '');
        }
        else
        {
            for (intI = 0; intI < 32; intI++)
            {
                strResult += Math.floor(Math.random() * 16).toString(16);
            }
        }

        return 'gehost' + strResult;
    }

    function htmlEncode(strValue_a)
    {
        var strResult = strValue_a || '';
        strResult = String(strResult).replace(/&/g, '&amp;');
        strResult = strResult.replace(/</g, '&lt;');
        strResult = strResult.replace(/>/g, '&gt;');
        strResult = strResult.replace(/"/g, '&quot;');
        strResult = strResult.replace(/'/g, '&#39;');
        return strResult;
    }

    function initialise()
    {
        // Render form on load
        m_objThis.render();
    }

    function makeFieldClass(strContainerName_a, strFieldName_a)
    {
		var strFullName = getFullName(strContainerName_a, strFieldName_a);
		
        // Create a consistent field class from field name
        return 'ge-field-' + strFullName.replace(/[^A-Za-z0-9_]/g, '-');
    }

	// the values of a multilist field as an array (stored as an array; its JSON, a comma-separated string or one value
	// accepted)
	function multiValues(varValue_a)
	{
		var arrResult = [];
		var intI = 0;
		var strValue = '';
		if (Object.prototype.toString.call(varValue_a) === '[object Array]')
		{
			for (intI = 0; intI < varValue_a.length; intI++)
			{
				arrResult.push((varValue_a[intI] !== null && typeof varValue_a[intI] === 'object') ? optionValue(varValue_a[intI]) : String(varValue_a[intI]));
			}
		}
		else if ((varValue_a !== undefined) && (varValue_a !== null) && (String(varValue_a).length > 0))
		{
			strValue = String(varValue_a);
			if ((strValue.charAt(0) === '[') && (strValue.charAt(strValue.length - 1) === ']'))
			{
				try
				{
					arrResult = multiValues(JSON.parse(strValue));
				}
				catch (objError_a)
				{
					arrResult = [strValue];
				}
			}
			else
			{
				arrResult = strValue.split(',');
				for (intI = 0; intI < arrResult.length; intI++)
				{
					arrResult[intI] = arrResult[intI].replace(/^\s+|\s+$/g, '');
				}
			}
		}
		return arrResult;
	}

    function openImagePickerPopup(strFieldClass_a)
    {
        // Find the field definition to get cbLoadData
        var objFieldDef = null;
        var arrSections = m_arrLayoutSections;

        for (var intS = 0; intS < arrSections.length; intS++)
        {
            var objSection = arrSections[intS];
            if (objSection.containers)
            {
                for (var intC = 0; intC < objSection.containers.length; intC++)
                {
                    var objContainer = objSection.containers[intC];
                    if (objContainer.children)
                    {
                        for (var intF = 0; intF < objContainer.children.length; intF++)
                        {
                            var objField = objContainer.children[intF];
                            if (objField.type === 'imagepicker')
                            {
                                var strFC = makeFieldClass(objContainer.name, objField.name);
                                if (strFC === strFieldClass_a)
                                {
                                    objFieldDef = objField;
                                }
                            }
                        }
                    }
                }
            }
        }

        if (!(!objFieldDef || typeof objFieldDef.cbLoadData !== 'function'))
        {
            // Build popup HTML
            var strPopupID = 'imagepicker-popup-' + strFieldClass_a;
            var strListID  = 'imagepicker-list-' + strFieldClass_a;

            var strHTML = '';
            strHTML += '<div id="' + strPopupID + '" class="gscr-imagepicker-overlay">';
            strHTML += '  <div class="gscr-imagepicker-popup gecr-imagepicker-popup">';
            strHTML += '    <div class="gscr-imagepicker-popup-header">';
            strHTML += '      <span class="gscr-imagepicker-popup-title">Choose</span>';
            strHTML += '      <button class="ge-imagepicker-popupclose gscr-imagepicker-popupclose btn btn-outline-secondary" type="button">&#x2715;</button>';
            strHTML += '    </div>';
            strHTML += '    <div id="' + strListID + '" class="gscr-imagepicker-popup-body"></div>';
            strHTML += '  </div>';
            strHTML += '</div>';

            // Remove any existing popup
            var objExisting = document.getElementById(strPopupID);
            if (objExisting)
            {
                objExisting.parentNode.removeChild(objExisting);
            }

            // Inject into form
            var objFormEl = document.getElementById(m_strFormID);
            if (!objFormEl)
            {
                objFormEl = document.querySelector('#' + m_strFormID);
            }
            if (objFormEl)
            {
                objFormEl.insertAdjacentHTML('beforeend', strHTML);
            }
            else
            {
                document.body.insertAdjacentHTML('beforeend', strHTML);
            }

            // Close button
            os.element('#' + strPopupID, '.ge-imagepicker-popupclose').on('click', function()
            {
                var objPopup = document.getElementById(strPopupID);
                if (objPopup)
                {
                    objPopup.parentNode.removeChild(objPopup);
                }
            });

            // Build gallery using listRenderer
            var objInitialData = null;
            objFieldDef.cbLoadData({ parameters: [] }, function(objResponse_a)
            {
                objInitialData = objResponse_a;
            });

            var objGallery = new listRenderer(os, strListID,
            {
                type: 'GALLERY',
                flow: 'CONTINUOUS',
                thumbsize: { X: 100, Y: 100 },
                imagefield: 'IMAGEURL',
                allowsearch: true,
                initialData: objInitialData,
                cbLoadData: function(objRequest_a, cb_a)
                {
                    objFieldDef.cbLoadData(objRequest_a, cb_a);
                },
                cbGetDescription: function(arrRow_a)
                {
                    return arrRow_a[0];
                },
                cbOnClick: function(arrRow_a)
                {
                    var strValue    = arrRow_a[0] || '';
                    var strImageURL = arrRow_a[1] || '';
                    var strCaption  = arrRow_a[2] || arrRow_a[0] || '';
                    setImagePickerValue(strFieldClass_a, strValue, strCaption, strImageURL);
                    setDirty(true);
                    var objPopup = document.getElementById(strPopupID);
                    if (objPopup)
                    {
                        objPopup.parentNode.removeChild(objPopup);
                    }
                }
            });

            setTimeout(function()
            {
                objGallery.render();
            }, 50);
        }
    }

	// a choice's text for a value: the option's description (the value itself when no option has it)
	function optionText(arrOptions_a, strValue_a)
	{
		var strResult = String((strValue_a === undefined || strValue_a === null) ? '' : strValue_a);
		var intI = 0;
		var blnFound = false;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (!blnFound && (optionValue(arrOptions_a[intI]) === strResult))
			{
				blnFound = true;
				strResult = String(arrOptions_a[intI].description || arrOptions_a[intI].value || '');
			}
		}
		return strResult;
	}

	function optionValue(objOption_a)
	{
		return String((objOption_a.value !== undefined) ? objOption_a.value : (objOption_a.code || ''));
	}

    function renderContainer(objContainer_a, blnShowCaption_a)
    {
        var strHTML = '';
        var strType = objContainer_a.type || 'verticalcontainer';
        var strCaption = htmlEncode(objContainer_a.caption || objContainer_a.label || '');
        var arrChildren = objContainer_a.children || [];
        var strContainerName = objContainer_a.name || '';

        if (objContainer_a.visible === undefined || toBoolean(objContainer_a.visible))
        {
            if (strType === 'horizontalcontainer')
            {
                strHTML += '<div class="gscr-container gscr-containerHorizontal">';

                if (blnShowCaption_a && strCaption.length > 0)
                {
                    strHTML += '<div class="gscr-container-caption">' + strCaption + '</div>';
                }

                strHTML += '<div class="gscr-row">';

                for (var intI = 0; intI < arrChildren.length; intI++)
                {
                    var objChild = arrChildren[intI];
                    // flex: a column's share of the row (1 each when not given) - a 1 / 3 / 1 chat layout, say
                    // a column that is one button takes the button's own width: a row of buttons, not columns of them
                    strHTML += '<div class="gscr-col' + ((!objChild.children && (objChild.type === 'button')) ? ' gscr-col-auto' : '') + '"' + (objChild.flex ? ' style="flex: ' + (parseFloat(objChild.flex) || 1) + ' 1 0;"' : '') + '>';

                    if (objChild.children)
                    {
                        strHTML += renderContainer(objChild, true);
                    }
                    else
                    {
                        strHTML += renderField(objChild, strContainerName, blnShowCaption_a);
                    }

                    strHTML += '</div>';
                }

                strHTML += '</div>';
                strHTML += '</div>';
            }
            else
            {
                strHTML += '<div class="gscr-container gscr-containerVertical">';

                if (blnShowCaption_a && strCaption.length > 0)
                {
                    strHTML += '<div class="gscr-container-caption">' + strCaption + '</div>';
                }

                for (var intJ = 0; intJ < arrChildren.length; intJ++)
                {
                    var objChild2 = arrChildren[intJ];

                    if (objChild2.children)
                    {
                        strHTML += renderContainer(objChild2, true);
                    }
                    else
                    {
                        strHTML += renderField(objChild2, strContainerName);
                    }
                }

                strHTML += '</div>';
            }
        }

        return strHTML;
    }

    function renderField(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strType = objField_a.type || 'textbox';

        if (objField_a.visible === undefined || toBoolean(objField_a.visible))
        {
            switch (strType)
            {
                case 'textbox':
                    strHTML = renderField_Textbox(objField_a, strContainerName_a);
                    break;
                case 'number':
                    strHTML = renderField_Number(objField_a, strContainerName_a);
                    break;
                case 'date':
                    strHTML = renderField_Date(objField_a, strContainerName_a);
                    break;
                case 'checkbox':
                case 'yesno':
                    strHTML = renderField_Checkbox(objField_a, strContainerName_a);
                    break;
                case 'multilinetextbox':
                    strHTML = renderField_MultilineTextbox(objField_a, strContainerName_a);
                    break;
                case 'list':
                    strHTML = renderField_List(objField_a, strContainerName_a);
                    break;
                case 'radio':
                    strHTML = renderField_Radio(objField_a, strContainerName_a);
                    break;
                case 'multilist':
                    strHTML = renderField_MultiList(objField_a, strContainerName_a);
                    break;
                case 'selector':
                    strHTML = renderField_Selector(objField_a, strContainerName_a);
                    break;
                case 'button':
                    strHTML = renderField_Button(objField_a, strContainerName_a);
                    break;
                case 'heading':
                    strHTML = renderField_Heading(objField_a, strContainerName_a);
                    break;
                case 'instructionaltext':
                    strHTML = renderField_InstructionalText(objField_a, strContainerName_a);
                    break;
                case 'url':
                    strHTML = renderField_URL(objField_a, strContainerName_a);
                    break;
                case 'gps':
                    strHTML = renderField_GPS(objField_a, strContainerName_a);
                    break;
                case 'document':
                    strHTML = renderField_Document(objField_a, strContainerName_a);
                    break;
                case 'toolbarbutton':
                    strHTML = renderField_ToolbarButton(objField_a);
                    break;
                case 'folder':
                    strHTML = renderField_Folder(objField_a, strContainerName_a);
                    break;
                case 'imagepicker':
                    strHTML = renderField_ImagePicker(objField_a, strContainerName_a);
                    break;
                case 'fileselecter':
                    strHTML = renderField_FileSelecter(objField_a, strContainerName_a);
                    break;
                case 'texteditor':
                    strHTML = renderField_TextEditor(objField_a, strContainerName_a);
                    break;
                case 'lister':
                    strHTML = renderField_Lister(objField_a, strContainerName_a);
                    break;
                case 'wiki':
                    strHTML = renderField_Wiki(objField_a, strContainerName_a);
                    break;
                case 'separator':
                    strHTML = '<hr class="gs-form-separator">';
                    break;
                case 'password':
                    strHTML = renderField_Password(objField_a, strContainerName_a);
                    break;
                case 'time':
                    strHTML = renderField_Time(objField_a, strContainerName_a);
                    break;
                case 'label':
                    strHTML = renderField_Label(objField_a, strContainerName_a);
                    break;
                default:
                    strHTML = renderField_Textbox(objField_a, strContainerName_a);
                    break;
            }
        }

        return strHTML;
    }

    function renderField_Button(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <button type="button" ';
        strHTML += '    class="gscr-button ' + strFieldClass + ' ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        strHTML += '  >';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </button>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Checkbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var blnChecked = toBoolean(strValue);
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group gscr-form-check">';
        strHTML += '  <input type="checkbox" ';
        strHTML += '    class="ge-input ge-checkbox ' + strFieldClass + ' form-check-input ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="yes" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnChecked)
        {
            strHTML += '    checked ';
        }
        if (blnReadOnly)
        {
            strHTML += '    disabled ';
        }
        strHTML += '  />';
        strHTML += '  <label class="gscr-form-label gscr-form-check-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Date(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="date" ';
        strHTML += '    class="ge-input ge-date ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Document(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-document ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + htmlEncode(strValue) + '" ';
        strHTML += '      placeholder="File path..." ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-document-browse btn btn-outline-secondary" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + htmlEncode(strClasses) + '">Browse</button>';
        strHTML += '    </div>';
        strHTML += '    <input type="file" class="ge-document-fileinput ' + strFieldClass + '-fileinput" style="display:none;" data-fieldclass="' + strFieldClass + '">';
        strHTML += '  </div>';
        strHTML += '</div>';
        
        return strHTML;
    }

    // fileselecter: a file's path with a button beside it that opens the host's chooser (onBrowse) - the formbuilder's
    // way of asking for a file, in place of a bare text box and a button of the form's own
    function renderField_FileSelecter(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');
        var strButton     = htmlEncode(objField_a.buttoncaption || 'Browse');
        var blnReadOnly   = objField_a.readonly || m_blnReadOnly;
        var blnRequired   = objField_a.required;

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">' + strLabel;
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '</label>';
        strHTML += '  <div class="gscr-input-group gscr-fileselecter">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-fileselecter ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + strValue + '" ';
        strHTML += '      placeholder="' + htmlEncode(objField_a.placeholder || '') + '" ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-fileselecter-browse gscr-fileselecter-btn" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + strClasses + '">' + strButton + '</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_Folder(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var blnReadOnly   = objField_a.readonly || false;

        strHTML += '<div class="gscr-field-group">';
        strHTML += '  <label class="gscr-form-label">' + htmlEncode(objField_a.caption || objField_a.label || '') + '</label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-folder ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + strValue + '" ';
        strHTML += '      placeholder="Folder path..." ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-folder-browse btn btn-outline-secondary" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + htmlEncode(strClasses) + '">Browse</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_GPS(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-gps ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + htmlEncode(strValue) + '" ';
        strHTML += '      placeholder="latitude,longitude" ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-gps-button btn btn-outline-secondary ' + strFieldClass + '-gps" type="button" data-fieldclass="' + strFieldClass + '">Get Location</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Heading(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <h4 class="gscr-heading ' + strClasses + '">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </h4>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_ImagePicker(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        strHTML += '  <input type="hidden"';
        strHTML += '    class="ge-input ge-imagepicker-value ' + strFieldClass + ' ' + strClasses + '"';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '"';
        strHTML += '    value="' + strValue + '"';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '"';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '"';
        strHTML += '  />';
        strHTML += '  <div class="gscr-imagepicker-row">';
        strHTML += '    <div class="ge-imagepicker-thumb gscr-imagepicker-thumb ' + strFieldClass + '-thumb">';
        strHTML += '      <span class="gscr-imagepicker-noimage">&#x25A1;</span>';
        strHTML += '    </div>';
        strHTML += '    <div class="gscr-imagepicker-info">';
        strHTML += '      <span class="ge-imagepicker-caption ' + strFieldClass + '-caption gscr-imagepicker-caption">(none)</span>';
        strHTML += '      <div class="gscr-imagepicker-buttons">';
        strHTML += '        <button class="ge-imagepicker-browse gscr-imagepicker-btn btn btn-outline-secondary" type="button"';
        strHTML += '          data-fieldclass="' + strFieldClass + '">&#x1F50D;</button>';
        strHTML += '        <button class="ge-imagepicker-clear gscr-imagepicker-btn btn btn-outline-secondary" type="button"';
        strHTML += '          data-fieldclass="' + strFieldClass + '">&#x2715;</button>';
        strHTML += '      </div>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    // instructional text: a paragraph of guidance (the designer's "Instructional Text"); it carries no data
    function renderField_InstructionalText(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <p class="gscr-instructionaltext gecr-instructionaltext ' + strClasses + '">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </p>';
        strHTML += '</div>';

        return strHTML;
    }

    // a label: the field's value shown as text (not an input: it is not part of getData)
    function renderField_Label(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </label>';
        strHTML += '  <span class="ge-label ' + strFieldClass + ' gscr-label ' + strClasses + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '">';
        strHTML += htmlEncode(strValue);
        strHTML += '  </span>';
        strHTML += '</div>';
        
        return strHTML;
    }

	function renderField_List(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = objField_a.value || '';
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		var arrOptions = objField_a.options || [];
		
		// If read-only, render as textbox instead of dropdown (the option's text shown; the value kept on data-value)
		if (blnReadOnly)
		{
			strHTML += '<div class="gscr-form-group">';
			strHTML += '  <label class="gscr-form-label">';
			strHTML += htmlEncode(strLabel);
			if (blnRequired)
			{
				strHTML += ' <span class="gscr-text-danger">*</span>';
			}
			strHTML += '  </label>';
			strHTML += '  <input type="text" ';
			strHTML += '    class="ge-input ge-textbox ge-listtext ' + strFieldClass + ' form-control ' + strClasses + '" ';
			strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
			strHTML += '    value="' + htmlEncode(optionText(arrOptions, strValue)) + '" ';
			strHTML += '    data-value="' + htmlEncode(strValue) + '" ';
			strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
			strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
			strHTML += '    readonly ';
			strHTML += '  />';
			strHTML += '</div>';
		}
		else
		{
			// Register datasource if provided
			if (objField_a.datasource)
			{
				m_arrDataSources.push({
					fieldName: objField_a.name,
					source: objField_a.datasource,
					filter: objField_a.datafilter || ''
				});
			}
			
			strHTML += '<div class="gscr-form-group">';
			strHTML += '  <label class="gscr-form-label">';
			strHTML += htmlEncode(strLabel);
			if (blnRequired)
			{
				strHTML += ' <span class="gscr-text-danger">*</span>';
			}
			strHTML += '  </label>';
			strHTML += '  <select ';
			strHTML += '    class="ge-input ge-select ' + strFieldClass + ' form-control ' + strClasses + '" ';
			strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
			strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
			strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
			strHTML += '  >';
			
			// Add blank option (unless the options bring their own)
			if (!hasBlankOption(arrOptions))
			{
				strHTML += '<option value="">-- Select --</option>';
			}
			
			// Add options
			for (var intI = 0; intI < arrOptions.length; intI++)
			{
				var objOption = arrOptions[intI];
				var strOptionValue = objOption.value || objOption.code || '';
				var strOptionText = objOption.description || objOption.value || '';
				var blnSelected = (strOptionValue === strValue);
				
				strHTML += '<option value="' + htmlEncode(strOptionValue) + '"';
				if (blnSelected)
				{
					strHTML += ' selected';
				}
				strHTML += '>';
				strHTML += htmlEncode(strOptionText);
				strHTML += '</option>';
			}
			
			strHTML += '  </select>';
			strHTML += '</div>';
		}
		
		return strHTML;
	}

    // lister: a listRenderer as a field - the lister pattern inside a JSON form layout. The field gives the list's
    // shape (listtype LIST/GALLERY, flow, allowsearch, height) and its data through callbacks (cbLoadData, as the
    // imagepicker's; cbOnOperation, cbOnClick, cbOnDblClick); fields and operations come with the data, as always.
    // It carries no data of its own
    function renderField_Lister(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');
        var intHeight     = parseInt(objField_a.height, 10) || 0;

        strHTML += '<div class="gscr-form-group gscr-lister-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div id="' + hostID() + '" class="ge-lister-host gscr-lister gecr-lister ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '"' + ((intHeight > 0) ? ' style="height: ' + intHeight + 'px;"' : '') + '></div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_MultilineTextbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        var intRows = objField_a.lines || 4;
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <textarea ';
        strHTML += '    class="ge-input ge-textarea ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    rows="' + intRows + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  >';
        strHTML += htmlEncode(strValue);
        strHTML += '</textarea>';
        strHTML += '</div>';
        
        return strHTML;
    }

	// multilist: any number of the options, drawn as checkboxes; the value is an array of the chosen values (the hidden
	// input holds it as JSON; getData hands back the array)
	function renderField_MultiList(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var arrValues = multiValues((objField_a.value !== undefined) ? objField_a.value : objField_a.values);	// the builder's property is "values"
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice" data-fieldtype="multilist" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(JSON.stringify(arrValues)) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '  <div class="gscr-choiceitems ' + strFieldClass + '-items">' + choiceItemsHTML(strFieldClass, objField_a.options || [], arrValues, true, blnReadOnly) + '</div>';
		strHTML += '</div>';
		return strHTML;
	}

    function renderField_Number(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="number" ';
        strHTML += '    class="ge-input ge-number ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    // texteditor: the textEditor component as a field (plain text, code with line numbers when a language is
    // given, or rich text with mode: 'RICH' - allowformatting gives it Bold and Italic, operations / cbOnOperation
    // its own buttons); its value is the field's value in getData/setData. One per form (the component finds its parts by
    // the form). Needs window.textEditor loaded by the form
    function renderField_Password(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="password" ';
        strHTML += '    class="ge-input ge-password ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

	// radio: one of the options, drawn as radio buttons. The value lives on a hidden input of the field's class (so
	// getData / setData / validate / onChange see it as any input); the buttons are its items (choiceItemsHTML)
	function renderField_Radio(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = String(objField_a.value || '');
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice" data-fieldtype="radio" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(strValue) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '  <div class="gscr-choiceitems ' + strFieldClass + '-items">' + choiceItemsHTML(strFieldClass, objField_a.options || [], [strValue], false, blnReadOnly) + '</div>';
		strHTML += '</div>';
		return strHTML;
	}

	// selector: one record picked in a popup (for the related entities too big for a dropdown) - the value on a hidden
	// input of the field's class, its text in a read-only box beside the pick (...) and clear (x) buttons; the pick asks
	// the form through onSelect(fieldClass, field, value, fnSet(value, text)). The text comes from objField_a.text, else
	// from the options when there are any (the form resolves the related record's label before rendering)
	function renderField_Selector(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = String(objField_a.value || '');
		var strText = (objField_a.text !== undefined) ? String(objField_a.text) : ((strValue.length > 0) ? optionText(objField_a.options || [], strValue) : '');
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice ge-selector" data-fieldtype="selector" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <div class="gscr-input-group gscr-selector">';
		strHTML += '    <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(strValue) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '    <input type="text" class="ge-selectortext ' + strFieldClass + '-text form-control" value="' + htmlEncode(strText) + '" readonly />';
		strHTML += '    <div class="gscr-input-group-append">';
		strHTML += '      <button class="ge-selector-browse gscr-selector-btn" type="button" data-fieldclass="' + strFieldClass + '" title="Pick"' + (blnReadOnly ? ' disabled' : '') + '>...</button>';
		strHTML += '      <button class="ge-selector-clear gscr-selector-btn" type="button" data-fieldclass="' + strFieldClass + '" title="Clear"' + ((blnReadOnly || blnRequired) ? ' disabled' : '') + '>x</button>';
		strHTML += '    </div>';
		strHTML += '  </div>';
		strHTML += '</div>';
		return strHTML;
	}

    function renderField_Textbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="text" ';
        strHTML += '    class="ge-input ge-textbox ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_TextEditor(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        strHTML += '<div class="gscr-form-group gscr-texteditor-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div id="' + hostID() + '" class="ge-texteditor-host gscr-texteditor ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '"></div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_Time(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="time" ';
        strHTML += '    class="ge-input ge-time ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_ToolbarButton(objField_a)
    {
        var strHTML      = '';
        var strCaption   = htmlEncode(objField_a.caption || objField_a.label || '');
        var strOperation = objField_a.operation || '';
        var strClasses   = objField_a.classes || '';

        strHTML += '<button type="button" ';
        strHTML += '  class="ge-toolbar-btn btn btn-primary ' + strClasses + '" ';
        strHTML += '  data-operation="' + htmlEncode(strOperation) + '" ';
        strHTML += '>';
        strHTML += strCaption;
        strHTML += '</button>';

        return strHTML;
    }

    function renderField_URL(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="url" ';
        strHTML += '    class="ge-input ge-url ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    // wiki: wiki text (CyborgWiki's syntax: headings, bold, code, rules, links, images, lists, tables) shown as HTML
    // by cyborgWikiToHtml (js/cyborgWiki.js, loaded by the form); the text is the field's value. Options: imageurl
    // (where [[Image:x]] files are), placeholders ([{ placeholder, value }]), cbOnLink(strPage, strContainer, strField)
    // for [[page|title]] links (without it they go nowhere), fill (the box takes the room left and scrolls)
    function renderField_Wiki(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        m_objWikiText[strFieldClass] = String(objField_a.value || '');
        strHTML += '<div class="gscr-form-group gscr-wiki-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div class="gscr-wiki gecr-wiki gscw-content ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '">' + wikiHTML(objField_a, m_objWikiText[strFieldClass]) + '</div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderForm()
    {
		var intI;
		var intVisibleCount = 0;
        var strBodyHTML    = '';
        var strHTML        = '';
        var strToolbarHTML = '';
	
		for (intI = 0; intI < m_arrLayoutSections.length; intI++)
		{
			if ((m_arrLayoutSections[intI].visible === undefined || toBoolean(m_arrLayoutSections[intI].visible)) && m_arrLayoutSections[intI].type !== 'toolbar')
			{ 
				intVisibleCount++; 
			}
		}

        for (intI = 0; intI < m_arrLayoutSections.length; intI++)
        {
            var objSection = m_arrLayoutSections[intI];
			if (objSection.visible === undefined || toBoolean(objSection.visible))
			{
				if (objSection.type === 'toolbar')
				{
					strToolbarHTML += renderToolbar(objSection);
				}
				else
				{
					strBodyHTML += renderSection(objSection, intVisibleCount > 1);
				}
			}
        }

        // fill: the form stretches to its box and a lister / texteditor field inside takes the room left (a lister form)
        strHTML += '<div class="gscr-formrenderer gecr-formrenderer' + (m_objParameters.fill ? ' gscr-fill gecr-fill' : '') + '">';
        if (strToolbarHTML.length > 0)
        {
            strHTML += strToolbarHTML;
        }
        strHTML += '<div class="gscr-formbody">';
        strHTML += strBodyHTML;
        strHTML += '</div>';
        strHTML += '</div>';
        
        return strHTML;
    }

	function renderSection(objSection_a, blnShowCaption_a)
	{
		var strHTML       = '';
		var strCaption    = htmlEncode(objSection_a.caption || '');
		var arrContainers = objSection_a.containers || [];

		// a collapsible section (collapsible: true in the layout) folds to its header when the header is tapped; collapsed:
		// true starts it folded. Tabs are only one way of drawing such sections - here they stack, one open at a time if
		// the form wants (accordion: true on the renderer)
		var blnCollapsible = toBoolean(objSection_a.collapsible);
		var blnCollapsed = blnCollapsible && toBoolean(objSection_a.collapsed);

		strHTML += '<div class="gscr-section gecr-section gscr-card gscr-mb-3' + (blnCollapsible ? ' gscr-section-collapsible gecr-section-collapsible' : '') + (blnCollapsed ? ' gscr-section-collapsed gecr-section-collapsed' : '') + '" data-sectionid="' + htmlEncode(objSection_a.id || '') + '">';

		if (strCaption.length > 0)
		{
			strHTML += '<div class="gscr-section-header gecr-section-header gscr-card-header' + (blnCollapsible ? ' ge-section-toggle' : '') + '">';
			strHTML += '  <h5 class="gsMb-0">' + (blnCollapsible ? '<span class="gscr-section-chevron"></span>' : '') + strCaption + '</h5>';
			strHTML += '</div>';
		}

		strHTML += '<div class="gscr-section-content gscr-card-body">';

		for (var intI = 0; intI < arrContainers.length; intI++)
		{
			strHTML += renderContainer(arrContainers[intI], blnShowCaption_a);
		}

		strHTML += '</div>';
		strHTML += '</div>';

		return strHTML;
	}

    function renderToolbar(objSection_a)
    {
        var strHTML      = '';
        var arrContainers = objSection_a.containers || [];

        strHTML += '<div class="gscr-toolbar gecr-toolbar">';

        for (var intI = 0; intI < arrContainers.length; intI++)
        {
            var arrChildren = arrContainers[intI].children || [];
            for (var intJ = 0; intJ < arrChildren.length; intJ++)
            {
                var objBtn = arrChildren[intJ];
                if (objBtn.type === 'toolbarbutton')
                {
                    strHTML += renderField_ToolbarButton(objBtn, true);
                }
            }
        }

        strHTML += '</div>';

        return strHTML;
    }

    function resizeListers()
    {
        var strKey = '';

        for (strKey in m_objListers)
        {
            if (m_objListers.hasOwnProperty(strKey) && (typeof m_objListers[strKey].resize === 'function'))
            {
                m_objListers[strKey].resize();
            }
        }
    }

	// a choice field's value set in place: the list's selection (or the read-only text), the radio / multilist items
	// checked, the selector's text
	function setChoiceValue(strFieldClass_a, strType_a, varValue_a)
	{
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass_a);
		var arrValues = (strType_a === 'multilist') ? multiValues(varValue_a) : [String((varValue_a === undefined || varValue_a === null) ? '' : varValue_a)];
		var objField = fieldByClass(strFieldClass_a);
		var arrOptions = (objField && objField.options) || [];
		var strStored = (strType_a === 'multilist') ? JSON.stringify(arrValues) : arrValues[0];
		if ((strType_a === 'list') && objInput.hasClass('ge-listtext'))
		{
			objInput.val(optionText(arrOptions, arrValues[0]));
			objInput.attr('data-value', arrValues[0]);
		}
		else
		{
			objInput.val(strStored);
			objInput.attr('value', strStored);
		}
		if ((strType_a === 'radio') || (strType_a === 'multilist'))
		{
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-item').each(function()
			{
				this.checked = (arrValues.indexOf(String(this.value)) >= 0);
			});
		}
		else if (strType_a === 'selector')
		{
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-text').val((arrValues[0].length > 0) ? optionText(arrOptions, arrValues[0]) : '');
		}
	}

    function setDirty(blnDirty_a)
    {
        m_blnDirty = blnDirty_a;
        
        if (m_cbOnChange && typeof m_cbOnChange === 'function')
        {
            m_cbOnChange(m_blnDirty);
        }
    }

    function setImagePickerValue(strFieldClass_a, strValue_a, strCaption_a, strImageURL_a)
    {
        // Update hidden input
        os.element('#' + m_strFormID, '.' + strFieldClass_a).val(strValue_a);

        // Update caption
        var objCaption = os.element('#' + m_strFormID, '.' + strFieldClass_a + '-caption');
        if (objCaption.length > 0)
        {
            objCaption.text(strCaption_a.length > 0 ? strCaption_a : '(none)');
        }

        // Update thumb
        var objThumb = os.element('#' + m_strFormID, '.' + strFieldClass_a + '-thumb');
        if (objThumb.length > 0)
        {
            if (strImageURL_a && strImageURL_a.length > 0)
            {
                objThumb.html('<img src="' + strImageURL_a + '" style="width:100%;height:100%;object-fit:contain;" />');
            }
            else
            {
                objThumb.html('<span class="gscr-imagepicker-noimage">&#x25A1;</span>');
            }
        }
    }

    // a wiki field's text changed: drawn again, its internal links bound
    function setWikiText(strFieldClass_a, strText_a)
    {
        var objField = fieldByClass(strFieldClass_a);
        m_objWikiText[strFieldClass_a] = String(strText_a === undefined || strText_a === null ? '' : strText_a);
        if (objField !== null)
        {
            os.element('#' + m_strFormID, '.' + strFieldClass_a).html(wikiHTML(objField, m_objWikiText[strFieldClass_a]));
            bindWikiLinks(objField, strFieldClass_a);
            wikiImages(objField, strFieldClass_a);
        }
    }

	function toBoolean(strValue_a)
	{
		return (strValue_a === 'yes' || strValue_a === 'true' || strValue_a === '1' || strValue_a === true);
	}

	// every field of the layout, with the container it is in: the sections' containers and the containers nested in
	// them (a horizontal container's columns), as renderContainer draws them. fnVisit_a(objField, objContainer)
	function walkFields(fnVisit_a)
	{
		var intS = 0;
		var intC = 0;
		function walk(objContainer_a)
		{
			var intF = 0;
			var objChild = null;
			if (objContainer_a.children)
			{
				for (intF = 0; intF < objContainer_a.children.length; intF++)
				{
					objChild = objContainer_a.children[intF];
					if (objChild.children)
					{
						walk(objChild);
					}
					else
					{
						fnVisit_a(objChild, objContainer_a);
					}
				}
			}
		}
		for (intS = 0; intS < m_arrLayoutSections.length; intS++)
		{
			if (m_arrLayoutSections[intS].containers)
			{
				for (intC = 0; intC < m_arrLayoutSections[intS].containers.length; intC++)
				{
					walk(m_arrLayoutSections[intS].containers[intC]);
				}
			}
		}
	}

    // a wiki field's text as HTML (the renderer missing: the text itself, escaped)
    function wikiHTML(objField_a, strText_a)
    {
        var strResult = '';
        if (typeof window.cyborgWikiToHtml === 'function')
        {
            strResult = window.cyborgWikiToHtml(String(strText_a || ''), '#', String(objField_a.imageurl || ''), objField_a.placeholders || []);
            // (the images of a field without an imageurl are read from the space by wikiImages once the HTML is in place)
        }
        else
        {
            strResult = '<pre class="gscw-code">' + htmlEncode(String(strText_a || '')) + '</pre>';
        }
        return strResult;
    }

    // a wiki field's [[Image:file|caption]] pictures without an imageurl: each file read from the space through the api
    // (imageprefix in front of the name: 'a:' for an application's space, '' for the current one) - images come back
    // base64 (the load's encoding metadata) and are shown as data: URLs; nothing of a space is fetched by URL, and a
    // file that is not there shows its caption
    function wikiImages(objField_a, strFieldClass_a)
    {
        var strPrefix = String(objField_a.imageprefix || '');

        if ((String(objField_a.imageurl || '').length === 0) && os.isFunction(os.loadFile))
        {
            os.element('#' + m_strFormID, '.' + strFieldClass_a + ' img.gecw-image').each(function()
            {
                var objImage = os.element(this);
                var strFile = String(objImage.attr('data-image') || '');
                var strExtension = strFile.replace(/^.*\./, '').toLowerCase();

                if (strFile.length > 0)
                {
                    os.loadFile(strPrefix + strFile, function(objResponse_a)
                    {
                        if (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content && wikiIsBase64(objResponse_a))
                        {
                            objImage.attr('src', 'data:image/' + ((strExtension === 'jpg') ? 'jpeg' : ((strExtension === 'svg') ? 'svg+xml' : strExtension)) + ';base64,' + objResponse_a.content);
                        }
                    });
                }
            });
        }
    }

    // whether a load's response says its content is base64 (an image): the shell hands the response's metadata over as
    // properties (encoding = 'base64'); a raw response (a test's) still carries the metadata array
    function wikiIsBase64(objResponse_a)
    {
        var blnResult = (objResponse_a.encoding === 'base64');
        var intI = 0;
        var arrMetadata = objResponse_a.metadata || [];

        for (intI = 0; intI < arrMetadata.length; intI++)
        {
            if ((arrMetadata[intI].name === 'encoding') && (arrMetadata[intI].value === 'base64'))
            {
                blnResult = true;
            }
        }

        return blnResult;
    }

	// ============================================================
	// PUBLIC
	// ============================================================

    this.clearDirty = function()
    {
        setDirty(false);
    };

	// a collapsible section opened (its id from the layout), folding the others when accordion
	this.expandSection = function(strSectionID_a)
	{
		if (m_objParameters.accordion)
		{
			os.element('#' + m_strFormID, '.gecr-section-collapsible').addClass('gscr-section-collapsed gecr-section-collapsed');
		}
		os.element('#' + m_strFormID, '.gecr-section[data-sectionid="' + strSectionID_a + '"]').removeClass('gscr-section-collapsed gecr-section-collapsed');
		resizeListers();
	};

	this.getData = function()
	{
		var objData = {};
		var arrFields = collectDataFields();
		
		for (var intI = 0; intI < arrFields.length; intI++)
		{
			var objField = arrFields[intI];
			var objElement = os.element('#' + m_strFormID, '.' + objField.fieldClass);
			
			if (objElement.length > 0)
			{
				var strValue = '';
				
				if (objField.fieldType === 'checkbox')
				{
					strValue = objElement.is(':checked');
				}
				else if (objField.fieldType === 'texteditor')
				{
					strValue = m_objEditors[objField.fieldClass] ? m_objEditors[objField.fieldClass].getValue() : '';
				}
				else if (objField.fieldType === 'wiki')
				{
					strValue = m_objWikiText[objField.fieldClass] || '';
				}
				else if (objField.fieldType === 'multilist')
				{
					strValue = multiValues(objElement.val());
				}
				else if ((objField.fieldType === 'list') && objElement.hasClass('ge-listtext'))
				{
					strValue = objElement.attr('data-value') || '';
				}
				else
				{
					strValue = objElement.val();
				}
				
				objData[objField.fullName] = strValue;
			}
		}
		
		return objData;
	};

    this.getDataSources = function()
    {
        return m_arrDataSources;
    };

	// a texteditor field's component (focus, clear), by container and field name
	this.getEditor = function(strContainerName_a, strFieldName_a)
	{
		return m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)] || null;
	};

	// the input element of a field, for anything else code-behind wants to do to it (show, hide, enable, style)
	this.getFieldElement = function(strContainerName_a, strFieldName_a)
	{
		return os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));
	};

	// one field's value, by container and field name (checkboxes as true/false)
	this.getFieldValue = function(strContainerName_a, strFieldName_a)
	{
		var objElement = os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));
		var varResult = null;

		if (m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)])
		{
			varResult = m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)].getValue();
		}
		else if (m_objWikiText.hasOwnProperty(makeFieldClass(strContainerName_a, strFieldName_a)))
		{
			varResult = m_objWikiText[makeFieldClass(strContainerName_a, strFieldName_a)];
		}
		else if (objElement.length > 0)
		{
			varResult = objElement.is(':checkbox') ? objElement.is(':checked') : objElement.val();
		}

		return varResult;
	};

	this.getFormJSON = function()
	{
		var arrSections = JSON.parse(JSON.stringify(m_arrLayoutSections));

		for (var intS = 0; intS < arrSections.length; intS++)
		{
			var arrContainers = arrSections[intS].containers || [];

			for (var intC = 0; intC < arrContainers.length; intC++)
			{
				getFormJSON_container(arrContainers[intC]);
			}
		}

		return arrSections;
	};

	// a lister field's listRenderer (refresh, resize, the selection), by container and field name
	this.getLister = function(strContainerName_a, strFieldName_a)
	{
		return m_objListers[makeFieldClass(strContainerName_a, strFieldName_a)] || null;
	};

	// a field's options as they stand (the layout's, or what setOptions put there)
	this.getOptions = function(strContainerName_a, strFieldName_a)
	{
		var objField = fieldByClass(makeFieldClass(strContainerName_a, strFieldName_a));
		return (objField && objField.options) || [];
	};

    this.isDirty = function()
    {
        return m_blnDirty;
    };

    this.render = function()
    {
        var strHTML = renderForm();
		if (m_strTarget.length > 0)
		{
			os.element('#' + m_strFormID, '.' + m_strTarget).html(strHTML);
			bindEvents();
			// the toolbar's buttons that do not fit across go under More (where the host has the shell's toolbarFit;
			// a host without it lays the toolbar out as before)
			if (typeof os.toolbarFit === 'function')
			{
				os.toolbarFit(m_strFormID);
			}
		}
    };

	// the listers' pages fitted to their boxes again (the window resized)
	this.resize = function()
	{
		resizeListers();
	};

	this.setData = function(objData_a)
	{
		var arrFields = collectDataFields();
		
		for (var intI = 0; intI < arrFields.length; intI++)
		{
			var objField = arrFields[intI];
			
			if (objData_a.hasOwnProperty(objField.fullName))
			{
				var strValue = objData_a[objField.fullName];
				var objInput = os.element('#' + m_strFormID, '.' + objField.fieldClass);
				
				if (objInput.length > 0)
				{
					if (objField.fieldType === 'checkbox')
					{
						objInput.prop('checked', toBoolean(strValue));
						objInput.attr('checked', toBoolean(strValue) ? 'checked' : null);
					}
					else if (objField.fieldType === 'texteditor')
					{
						if (m_objEditors[objField.fieldClass])
						{
							m_objEditors[objField.fieldClass].setValue(strValue);
						}
					}
					else if (objField.fieldType === 'wiki')
					{
						setWikiText(objField.fieldClass, strValue);
					}
					else if ((objField.fieldType === 'radio') || (objField.fieldType === 'multilist') || (objField.fieldType === 'selector') || (objField.fieldType === 'list'))
					{
						setChoiceValue(objField.fieldClass, objField.fieldType, strValue);
					}
					else if (objField.fieldType === 'imagepicker')
					{
						objInput.val(strValue);
						objInput.attr('value', strValue);
						// Update caption - no image URL available from setData so just show filename
						var strCaption = strValue && strValue.length > 0 ? strValue : '(none)';
						os.element('#' + m_strFormID, '.' + objField.fieldClass + '-caption').text(strCaption);
					}
					else
					{
						objInput.val(strValue);
						objInput.attr('value', strValue);
					}
				}
			}
		}
		
		setDirty(false);
	};

	this.setFieldValue = function(strContainerName_a, strFieldName_a, varValue_a)
	{
		var objElement = os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));

		if (m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)])
		{
			m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)].setValue(varValue_a);
			setDirty(true);
		}
		else if (m_objWikiText.hasOwnProperty(makeFieldClass(strContainerName_a, strFieldName_a)))
		{
			setWikiText(makeFieldClass(strContainerName_a, strFieldName_a), varValue_a);
			setDirty(true);
		}
		else if (objElement.length > 0)
		{
			if (objElement.is(':checkbox'))
			{
				objElement.prop('checked', toBoolean(varValue_a));
			}
			else
			{
				objElement.val(varValue_a);
			}

			setDirty(true);
		}
	};

	this.setFormJSON = function(arrSections_a)
	{
		m_arrLayoutSections = JSON.parse(JSON.stringify(arrSections_a));
		m_objThis.render();
	};

	// a choice field's options replaced after the render (a related list filtered by another field's value): the list's
	// options, the radio / multilist items redrawn; the value kept when it is still among them, else cleared and the
	// form told (change)
	this.setOptions = function(strContainerName_a, strFieldName_a, arrOptions_a)
	{
		var strFieldClass = makeFieldClass(strContainerName_a, strFieldName_a);
		var objField = fieldByClass(strFieldClass);
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass);
		var arrValues = [];
		var arrKept = [];
		var strHTML = '';
		var intI = 0;
		var blnReadOnly = false;
		if (objField && (objInput.length > 0))
		{
			blnReadOnly = objField.readonly || m_blnReadOnly;
			objField.options = arrOptions_a || [];
			arrValues = (objField.type === 'multilist') ? multiValues(objInput.val()) : [String(((objField.type === 'list') && objInput.hasClass('ge-listtext')) ? (objInput.attr('data-value') || '') : (objInput.val() || ''))];
			for (intI = 0; intI < arrValues.length; intI++)
			{
				if ((arrValues[intI].length > 0) && hasOptionValue(objField.options, arrValues[intI]))
				{
					arrKept.push(arrValues[intI]);
				}
			}
			if ((objField.type === 'list') && !objInput.hasClass('ge-listtext'))
			{
				if (!hasBlankOption(objField.options))
				{
					strHTML += '<option value="">-- Select --</option>';
				}
				for (intI = 0; intI < objField.options.length; intI++)
				{
					strHTML += '<option value="' + htmlEncode(optionValue(objField.options[intI])) + '">' + htmlEncode(String(objField.options[intI].description || objField.options[intI].value || '')) + '</option>';
				}
				objInput.html(strHTML);
			}
			else if ((objField.type === 'radio') || (objField.type === 'multilist'))
			{
				os.element('#' + m_strFormID, '.' + strFieldClass + '-items').html(choiceItemsHTML(strFieldClass, objField.options, arrKept, objField.type === 'multilist', blnReadOnly));
				bindChoiceItems(strFieldClass);
			}
			setChoiceValue(strFieldClass, objField.type, (objField.type === 'multilist') ? arrKept : (arrKept[0] || ''));
			if (arrKept.length !== arrValues.filter(function(strValue_a)
			{
				return strValue_a.length > 0;
			}).length)
			{
				objInput.trigger('change');
			}
		}
	};

	// a selector's pick: the value on its hidden input, the text in its box, the form told (change)
	this.setSelectorValue = function(strFieldClass_a, strValue_a, strText_a)
	{
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass_a);
		if (objInput.length > 0)
		{
			objInput.val(String(strValue_a || ''));
			objInput.attr('value', String(strValue_a || ''));
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-text').val(String(strText_a || ''));
			objInput.trigger('change');
		}
	};

	this.validate = function()
	{
		var arrErrors = [];
		var strLabel;
		

		
		// Loop through all sections
		for (var intS = 0; intS < m_arrLayoutSections.length; intS++)
		{
			var objSection = m_arrLayoutSections[intS];

			if (objSection.containers)
			{
				for (var intC = 0; intC < objSection.containers.length; intC++)
				{
					var objContainer = objSection.containers[intC];

					if (objContainer.children)
					{
						traverseChildren(objContainer.children, objContainer.name);
					}
				}
			}
		}

		function findFieldElement(strContainerName_a, strFieldName_a)
		{
			var strClass = makeFieldClass(strContainerName_a, strFieldName_a);
			return os.element('#' + m_strFormID, '.' + strClass);
		}

		function getFieldValue(objField_a, objElement_a)
		{
			var varResult = null;

			if (objField_a.type === 'texteditor')
			{
				varResult = m_objEditors[makeFieldClass(objField_a.containerName || '', objField_a.name)] ? m_objEditors[makeFieldClass(objField_a.containerName || '', objField_a.name)].getValue() : '';
			}
			else if (objField_a.type === 'wiki')
			{
				varResult = m_objWikiText[makeFieldClass(objField_a.containerName || '', objField_a.name)] || '';
			}
			else if (objField_a.type === 'checkbox')
			{
				varResult = objElement_a.is(':checked');
			}
			else if (objField_a.type === 'multilist')
			{
				varResult = (multiValues(objElement_a.val()).length > 0) ? 'chosen' : '';
			}
			else
			{
				varResult = $.trim(objElement_a.val());
			}

			return varResult;
		}

		function traverseChildren(arrChildren_a, strContainerName_a)
		{
			for (var intF = 0; intF < arrChildren_a.length; intF++)
			{
				var objField = arrChildren_a[intF];

				if (objField.children)
				{
					// a nested container names its own fields (as renderContainer draws them)
					traverseChildren(objField.children, objField.name || strContainerName_a);
				}
				else if (objField.type !== 'button' && objField.type !== 'heading' && objField.type !== 'instructionaltext' && objField.type !== 'separator' && objField.type !== 'lister' && toBoolean(objField.required))
				{
					var objElement = findFieldElement(strContainerName_a, objField.name);

					if (objElement.length > 0)
					{
						var strValue = getFieldValue(objField, objElement);

						if (objField.type === 'checkbox')
						{
							if (!toBoolean(strValue))
							{
								strLabel = objField.label || objField.caption || objField.name;
								arrErrors.push(strLabel + ' must be checked.');
							}
						}
						else
						{
							if (strValue === null || strValue === undefined || strValue === '')
							{
								strLabel = objField.label || objField.caption || objField.name;
								arrErrors.push(strLabel + ' is required.');
							}
						}
					}
				}
			}
		}
		
		// Custom validation callback
		if (m_cbOnValidate && typeof m_cbOnValidate === 'function')
		{
			var arrCustomErrors = m_cbOnValidate(m_objThis.getData());
			if (arrCustomErrors && arrCustomErrors.length > 0)
			{
				arrErrors = arrErrors.concat(arrCustomErrors);
			}
		}
		
		return arrErrors;
	};
    
    initialise();
    return m_objThis;
}
// Metadata-driven list and gallery renderer for Cyborg Designer forms v20260512
// (c) 2026 Cyborg Unicorn Pty Ltd.
// This software is released under MIT License.

function listRenderer(objAPI_a, strFormID_a, objParameters_a)
{
	var m_objThis = this;
	var api = objAPI_a;
	var m_strFormID = strFormID_a;
	var m_objParameters = objParameters_a || {};



	var m_strInstanceGUID = getGUID();
	
	// Parameters
	var m_strDataSource = m_objParameters.dataSource || '';
	var m_strType = m_objParameters.type || 'LIST'; // 'LIST' or 'GALLERY'
	var m_strFlow = m_objParameters.flow || 'PAGED'; // 'PAGED', 'CONTINUOUS', or 'EXPAND'
	var m_objThumbSize = m_objParameters.thumbsize || {X: 100, Y: 100};
	var m_strImageField = m_objParameters.imagefield || '';
	var m_blnAllowMultiSelect = m_objParameters.allowmultiselect || false;
	var m_strTarget = m_objParameters.target || '';
	
	// Editing parameters
	var m_blnAllowEdit = m_objParameters.allowedit || false;
	var m_blnAllowAddNew = m_objParameters.allowaddnew || false;
	var m_blnAllowDelete = m_objParameters.allowdelete || false;
	var m_blnReadOnly = m_objParameters.readonly || false; // Override all editing
	
	// Debug
	var m_blnEnableDebug = m_objParameters.enabledebug || false;
	
	// Check if this is an editable grid config (before readonly override)
	var m_blnIsEditableConfig = m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete;


	
	// If readonly, disable all editing
	if (m_blnReadOnly)
	{
		m_blnAllowEdit = false;
		m_blnAllowAddNew = false;
		m_blnAllowDelete = false;
	}
	
	// Toolbar parameters
	var m_blnAllowSearch = m_objParameters.allowsearch !== false; // Default true
	
	// Force search OFF if editable config OR readonly
	if (m_blnIsEditableConfig || m_blnReadOnly)
	{
		m_blnAllowSearch = false;
	}
	
	// Force EXPAND mode if this is an editable config (even if readonly)
	if (m_blnIsEditableConfig)
	{
		m_strFlow = 'EXPAND';
	}
	
	// Drag-drop parameters
	var m_blnAllowDragDrop = m_objParameters.allowdragdrop || false;

	// Callbacks
	var m_cbOnClick = m_objParameters.cbOnClick || null;
	var m_cbOnDblClick = m_objParameters.cbOnDblClick || null;
	var m_cbOnOperation = m_objParameters.cbOnOperation || null;
	var m_cbGetDescription = m_objParameters.cbGetDescription || null;
	var m_cbLoadData = m_objParameters.cbLoadData || null;
	var m_cbOnRowUpdate = m_objParameters.onRowUpdate || null;
	var m_cbOnRowDelete = m_objParameters.onRowDelete || null;
	var m_cbOnRowAddNew = m_objParameters.onRowAddNew || null;
	var m_cbOnDragDropItem = m_objParameters.cbOnDragDropItem || null;
	
	// State
	var m_intOffset = 0;
	var m_intLimit = 100;
	var m_blnFitted = false;
	var m_strSearch = '';
	var m_arrOrder = m_objParameters.defaultorder || [];
	var m_strSelectedID = null;
	var m_arrSelectedIDs = [];
	var m_blnLoading = false;
	
	// Editing state
	var m_intEditRow = -1;
	var m_intEditCol = -1;
	var m_objFloatingEditor = null;
	var m_arrBlankRowData = null; // Temporary data for blank row being edited
	
	// Data from server
	var m_objControl = null;
	var m_arrOperations = [];
	var m_arrFields = [];
	var m_arrData = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	function addNewRow()
	{
		debugOutput('addNewRow: creating new interim row');
		
		// Create new row with STATUS='I' (interim) and empty values
		var arrNewRow = ['I']; // STATUS = Interim (not yet committed)
		var intIndex = 0;
		
		// Generate temporary ID
		var strTempID = 'NEW_' + Date.now();
		arrNewRow.push(strTempID); // ID at position 1
		
		// Add empty values for remaining fields
		for (intIndex = 2; intIndex < m_arrFields.length; intIndex++)
		{
			arrNewRow.push('');
		}
		
		// Add row (will become 'N' when leaving the row)
		m_arrData.push(arrNewRow);
		var intRowIndex = m_arrData.length - 1;
		debugOutput('addNewRow: row added at index ' + intRowIndex + ' with ID ' + strTempID);
		return intRowIndex; // Return new row index
	}

	function addStatusColumn()
	{
		// Check if STATUS column already exists
		var blnHasStatus = false;
		var intIndex = 0;
		
		for (intIndex = 0; intIndex < m_arrFields.length; intIndex++)
		{
			if (m_arrFields[intIndex].code === 'STATUS')
			{
				blnHasStatus = true;
				break;
			}
		}
		
		// Add STATUS field if it doesn't exist
		if (!blnHasStatus)
		{
			m_arrFields.unshift({
				code: 'STATUS',
				caption: 'Status',
				type: 'STRING',
				visible: false,
				sortable: false,
				editable: false
			});
			
			// Add STATUS value (empty string) to each data row
			for (intIndex = 0; intIndex < m_arrData.length; intIndex++)
			{
				m_arrData[intIndex].unshift('');
			}
		}
	}

	function bindEvents()
	{
		// Unbind all events first to prevent double-binding
		api.element('#' + m_strFormID, '.ge-list-search').off('keyup');
		api.element('#' + m_strFormID, '.ge-list-clear').off('click');
		api.element('#' + m_strFormID, '.ge-list-refresh').off('click');
		api.element('#' + m_strFormID, '.ge-list-sort').off('click');
		api.element('#' + m_strFormID, '.ge-list-row').off('click');
		api.element('#' + m_strFormID, '.ge-list-row').off('dblclick');
		api.element('#' + m_strFormID, '.ge-gallery-item').off('click');
		api.element('#' + m_strFormID, '.ge-gallery-item').off('dblclick');
		api.element('#' + m_strFormID, '.ge-operation').off('click');
		api.element('#' + m_strFormID, '.ge-list-first').off('click');
		api.element('#' + m_strFormID, '.ge-list-previous').off('click');
		api.element('#' + m_strFormID, '.ge-list-next').off('click');
		// Unbind editing-related events
		api.element('#' + m_strFormID).off('click', '.gecr-editable-cell');
		api.element('#' + m_strFormID).off('click', '.gecr-row-selector');
		api.element('#' + m_strFormID).off('keydown');
		api.element('#' + m_strFormID).off('focus');
		// Unbind drag-drop events
		api.element('#' + m_strFormID).off('dragover').off('dragenter').off('dragleave').off('drop');
		
		// Search
		api.element('#' + m_strFormID, '.ge-list-search').on('keyup', function(objEvent_a)
		{
			if (objEvent_a.keyCode === 13) // Enter
			{
				m_strSearch = api.element(this).val();
				m_intOffset = 0;
				clearSelection();
				m_objThis.refresh(true);
			}
		});
		
		api.element('#' + m_strFormID, '.ge-list-clear').on('click', function()
		{
			api.element('#' + m_strFormID, '.ge-list-search').val('');
			m_strSearch = '';
			m_intOffset = 0;
			clearSelection();
			m_objThis.refresh(true);
		});
		
		api.element('#' + m_strFormID, '.ge-list-refresh').on('click', function()
		{
			m_objThis.refresh(true);
		});
		
		// Sorting
		api.element('#' + m_strFormID, '.ge-list-sort').on('click', function(objEvent_a)
		{
			var strFieldCode = api.element(this).data('field');
			var blnShiftKey = objEvent_a.shiftKey;
			var intIndex = 0;
			var objExisting = null;
			
			// Find existing sort for this field
			for (intIndex = 0; intIndex < m_arrOrder.length; intIndex++)
			{
				if (m_arrOrder[intIndex].fieldname === strFieldCode)
				{
					objExisting = m_arrOrder[intIndex];
					break;
				}
			}
			
			if (!blnShiftKey)
			{
				// Single sort - clear others
				m_arrOrder = [];
			}
			
			if (objExisting)
			{
				// Toggle direction
				if (!blnShiftKey)
				{
					m_arrOrder = [{fieldname: strFieldCode, ascending: !objExisting.ascending}];
				}
				else
				{
					objExisting.ascending = !objExisting.ascending;
				}
			}
			else
			{
				// Add new sort
				m_arrOrder.push({fieldname: strFieldCode, ascending: true});
			}
			
			m_intOffset = 0;
			clearSelection();
			m_objThis.refresh();
		});
		
		// Row selection (only for non-editable grids)
		if (!m_blnAllowEdit && !m_blnAllowAddNew && !m_blnAllowDelete)
		{
			api.element('#' + m_strFormID, '.ge-list-row').on('click', function()
			{
				var objThis = api.element(this);
				var strID = objThis.data('id');
				var intRowIndex = objThis.data('row-index');
				var arrRow = m_arrData[intRowIndex];
				
				// Remove previous selection class
				api.element('#' + m_strFormID, '.gecr-list-row-selected').removeClass('gscr-list-row-selected gecr-list-row-selected');
				
				// Add selection class to clicked row
				objThis.addClass('gscr-list-row-selected gecr-list-row-selected');
				
				setSelection(strID);
				
				if (isFunction(m_cbOnClick))
				{
					m_cbOnClick(arrRow, strID);
				}
			});
		}
		else
		{
			// Row selection for EDITABLE grids via row selector cells only
			api.element('#' + m_strFormID).on('click', '.gecr-row-selector', function(objEvent_a)
			{
				objEvent_a.stopPropagation();
				var objRow = api.element(this).closest('tr');
				var strID = objRow.data('id');
				var intRowIndex = objRow.data('row-index');
				
				// Don't select blank row
				if (!objRow.hasClass('gecr-blank-row'))
				{
					var arrRow = m_arrData[intRowIndex];
					
					// If selecting an interim row, commit it first
					var strStatus = getRowStatus(intRowIndex);
					if (strStatus === 'I')
					{
						debugOutput('Row selector: committing interim row ' + intRowIndex);
						var blnSuccess = commitInterimRow(intRowIndex);
						
						// If commit was rejected, row was removed - don't select it
						if (!blnSuccess)
						{
							debugOutput('Row selector: interim row rejected and removed');
							m_objThis.render();
						}
						else
						{
							// Row was committed successfully, continue with selection
							m_objThis.render(); // Re-render to show 'N' status
							
							// Remove previous selection class
							api.element('#' + m_strFormID, '.gecr-list-row-selected').removeClass('gscr-list-row-selected gecr-list-row-selected');
							
							// Add selection class to clicked row
							objRow.addClass('gscr-list-row-selected gecr-list-row-selected');
							
							setSelection(strID);
							
							// Focus container so Delete key works
							api.element('#' + m_strFormID, '.gecr-list-container').focus();
							api.element('#' + m_strFormID, '.gecr-gallery-container').focus();
			
							if (isFunction(m_cbOnClick))
							{
								m_cbOnClick(arrRow, strID);
							}
						}
					}
					else
					{
						// Remove previous selection class
						api.element('#' + m_strFormID, '.gecr-list-row-selected').removeClass('gscr-list-row-selected gecr-list-row-selected');
						
						// Add selection class to clicked row
						objRow.addClass('gscr-list-row-selected gecr-list-row-selected');
						
						setSelection(strID);
						
						// Focus container so Delete key works
						api.element('#' + m_strFormID, '.gecr-list-container').focus();
						api.element('#' + m_strFormID, '.gecr-gallery-container').focus();
			
						if (isFunction(m_cbOnClick))
						{
							m_cbOnClick(arrRow, strID);
						}
					}
				}
			});
		}
		
		api.element('#' + m_strFormID, '.ge-list-row').on('dblclick', function()
		{
			var strID = api.element(this).data('id');
			var intRowIndex = api.element(this).data('row-index');
			var arrRow = m_arrData[intRowIndex];
			
			if (isFunction(m_cbOnDblClick))
			{
				m_cbOnDblClick(arrRow, strID);
			}
		});
		
		// Gallery item selection
		api.element('#' + m_strFormID, '.ge-gallery-item').on('click', function()
		{
			var objThis = api.element(this);
			var strID = objThis.data('id');
			var intRowIndex = objThis.data('row-index');
			var arrRow = m_arrData[intRowIndex];
			
			// Remove previous selection class
			api.element('#' + m_strFormID, '.gecr-gallery-item-selected').removeClass('gscr-gallery-item-selected gecr-gallery-item-selected');
			
			// Add selection class to clicked item
			objThis.addClass('gscr-gallery-item-selected gecr-gallery-item-selected');
			
			setSelection(strID);
			
			if (isFunction(m_cbOnClick))
			{
				m_cbOnClick(arrRow, strID);
			}
		});
		
		api.element('#' + m_strFormID, '.ge-gallery-item').on('dblclick', function()
		{
			var strID = api.element(this).data('id');
			var intRowIndex = api.element(this).data('row-index');
			var arrRow = m_arrData[intRowIndex];
			
			if (isFunction(m_cbOnDblClick))
			{
				m_cbOnDblClick(arrRow, strID);
			}
		});
		
		// Operation buttons
		api.element('#' + m_strFormID, '.ge-operation').on('click', function()
		{
			var strOperation = api.element(this).data('operation');
			var arrRow = null;
			var intRowIndex = 0;
			
			// Find selected row data
			if (m_strSelectedID)
			{
				for (intRowIndex = 0; intRowIndex < m_arrData.length; intRowIndex++)
				{
					if (m_arrData[intRowIndex][0] === m_strSelectedID)
					{
						arrRow = m_arrData[intRowIndex];
						break;
					}
				}
			}
			
			if (isFunction(m_cbOnOperation))
			{
				m_cbOnOperation(strOperation, arrRow, m_strSelectedID);
			}
		});
		
		// Pagination
		api.element('#' + m_strFormID, '.ge-list-first').on('click', function()
		{
			m_intOffset = 0;
			m_objThis.refresh();
		});
		
		api.element('#' + m_strFormID, '.ge-list-previous').on('click', function()
		{
			m_intOffset = Math.max(0, m_intOffset - m_intLimit);
			m_objThis.refresh();
		});
		
		api.element('#' + m_strFormID, '.ge-list-next').on('click', function()
		{
			m_intOffset = m_intOffset + m_intLimit;
			m_objThis.refresh();
		});
		
		if (m_strFlow === 'PAGED')
		{
			api.element('#' + m_strFormID, '.ge-list-last').on('click', function()
			{
				var intTotal = m_objControl && m_objControl.total ? m_objControl.total : 0;
				
				m_intOffset = intTotal - m_intLimit;
				m_objThis.refresh();
			});
		}
		
		// Continuous scroll (infinite scroll)
		if (m_strFlow === 'CONTINUOUS')
		{
			var strScrollSelector = m_strType === 'LIST' ? '.gecr-list-scroll' : '.gecr-gallery-scroll';
			var objScrollContainer = api.element('#' + m_strFormID, strScrollSelector);
			
			objScrollContainer.on('scroll', function()
			{
				// Don't trigger if already loading
				if (!m_blnLoading)
				{
					var intScrollTop = api.element(this).scrollTop();
					var intScrollHeight = api.element(this)[0].scrollHeight;
					var intClientHeight = api.element(this).height();
					
					// Near bottom (within 100px)
					if (intScrollTop + intClientHeight >= intScrollHeight - 100)
					{
						// Check if more data available
						if (m_objControl && m_objControl.more)
						{
							m_blnLoading = true;
							m_intOffset = m_intOffset + m_intLimit;
							
							// Load more data and append
							loadData(function()
							{
								// Append new rows to existing tbody/grid
								if (m_strType === 'LIST')
								{
									var strNewRows = renderListBody();
									// Extract just the rows (skip tbody wrapper)
									var objTemp = api.element('<div>').html(strNewRows);
									var strRows = objTemp.find('tr').parent().html();
									api.element('#' + m_strFormID, '.gecr-list-body').append(strRows);
								}
								else
								{
									// Append new gallery items
									var intRowIndex = 0;
									var arrRow = null;
									var strID = '';
									var strImageURL = '';
									var strDescription = '';
									var intImageFieldIndex = getFieldIndexByCode(m_strImageField);
									var strNewItems = '';
									
									for (intRowIndex = 0; intRowIndex < m_arrData.length; intRowIndex++)
									{
										arrRow = m_arrData[intRowIndex];
										strID = arrRow[0] || '';
										
										if (intImageFieldIndex >= 0)
										{
											strImageURL = arrRow[intImageFieldIndex] || '';
										}
										
										if (isFunction(m_cbGetDescription))
										{
											strDescription = m_cbGetDescription(arrRow);
										}
										else
										{
											strDescription = strID;
										}
										
										strNewItems += '<div class="ge-gallery-item gscr-gallery-item" data-id="' + strID + '" data-row-index="' + intRowIndex + '">';
										strNewItems += '<div class="gscr-gallery-thumb" style="width: ' + m_objThumbSize.X + 'px; height: ' + m_objThumbSize.Y + 'px;">';
										
										if (strImageURL)
										{
											strNewItems += '<img src="' + strImageURL + '" />';
										}
										else
										{
											strNewItems += '<span class="gscr-gallery-no-image">No image</span>';
										}
										
										strNewItems += '</div>';
										strNewItems += '<div class="gscr-gallery-caption">' + strDescription + '</div>';
										strNewItems += '</div>';
									}
									
									api.element('#' + m_strFormID, '.gecr-gallery-grid').append(strNewItems);
								}
								
								bindEvents();
								m_blnLoading = false;
							});
						}
					}
				}
			});
		}
		
		// Cell editing for editable grids
		if (m_blnAllowEdit || m_blnAllowAddNew)
		{
			// Single click on editable cells to edit (using proper event delegation)
			api.element('#' + m_strFormID).on('click', '.gecr-editable-cell', function(objEvent_a) 
			{
				objEvent_a.stopPropagation();
				var objCell = api.element(this);
				var objRow = objCell.closest('tr');
				var intRowIndex = objRow.data('row-index');
				var intFieldIndex = objCell.data('field-index'); // Use field index from data attribute
				clearSelection(); // Clear row selection when starting to edit
				startEdit(intRowIndex, intFieldIndex);
			});
		}
		
		if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
		{
			// Make internal container tabbable so you can Tab into the grid
			api.element('#' + m_strFormID, '.gecr-list-container').attr('tabindex', '0');
			api.element('#' + m_strFormID, '.gecr-gallery-container').attr('tabindex', '0');
			
			var m_blnClickInProgress = false;
			
			// When container gets focus, start editing first cell (but only for Tab navigation)
			function onContainerFocus(objEvent_a)
			{
				// Don't auto-edit if a click is in progress
				if (!m_blnClickInProgress)
				{
					// Only auto-edit if nothing is currently being edited
					if (m_intEditRow < 0 && m_arrData.length > 0)
					{
						// Find first editable column
						var intCol = 0;
						for (intCol = 1; intCol < m_arrFields.length; intCol++)
						{
							if (m_arrFields[intCol].visible)
							{
								startEdit(0, intCol);
								break;
							}
						}
					}
				}
			}
			
			api.element('#' + m_strFormID, '.gecr-list-container').on('focus', onContainerFocus);
			api.element('#' + m_strFormID, '.gecr-gallery-container').on('focus', onContainerFocus);
			
			// Set flag on mousedown to prevent focus handler
			api.element('#' + m_strFormID).on('mousedown', function(objEvent_a) 
			{
				m_blnClickInProgress = true;
			});
			
			// Clear flag after click completes
			api.element('#' + m_strFormID).on('mouseup', function(objEvent_a) 
			{
				setTimeout(function() 
				{
					m_blnClickInProgress = false;
				}, 100);
			});
		}
		
		if (m_blnAllowDelete)
		{
			api.element('#' + m_strFormID).on('keydown', function(objEvent_a) 
			{
				if (objEvent_a.keyCode === 46 && !objEvent_a.ctrlKey && m_intEditRow < 0 && m_strSelectedID)
				{
					objEvent_a.preventDefault();
					var intIDIndex = (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete) ? 1 : 0;
					var intI = 0;
					for (intI = 0; intI < m_arrData.length; intI++)
					{
						if (m_arrData[intI][intIDIndex] === m_strSelectedID)
						{
							// Ignore delete on interim rows - they haven't been committed yet
							var strStatus = getRowStatus(intI);
							if (strStatus !== 'I')
							{
								toggleRowDeleted(intI);
								clearSelection();
								m_objThis.render();
							}
							else
							{
								debugOutput('Delete key: ignoring interim row (not yet committed)');
							}
							break;
						}
					}
				}
			});
		}
		
		// Drag-drop files onto the list/gallery container
		if (m_blnAllowDragDrop && m_cbOnDragDropItem)
		{
			api.element('#' + m_strFormID).on('dragover dragenter', function(objEvent_a)
			{
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
				api.element('#' + m_strFormID, '.gecr-list-container').addClass('gscr-dragover');
				api.element('#' + m_strFormID, '.gecr-gallery-container').addClass('gscr-dragover');
			});
			
			api.element('#' + m_strFormID).on('dragleave', function(objEvent_a)
			{
				// Only remove highlight when leaving the list entirely
				if (!api.element('#' + m_strFormID)[0].contains(objEvent_a.relatedTarget))
				{
					api.element('#' + m_strFormID, '.gecr-list-container').removeClass('gscr-dragover');
					api.element('#' + m_strFormID, '.gecr-gallery-container').removeClass('gscr-dragover');
				}
			});
			
			api.element('#' + m_strFormID).on('drop', function(objEvent_a)
			{
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
				api.element('#' + m_strFormID, '.gecr-list-container').removeClass('gscr-dragover');
				api.element('#' + m_strFormID, '.gecr-gallery-container').removeClass('gscr-dragover');
				
				var objFiles = objEvent_a.originalEvent.dataTransfer.files;
				
				if (objFiles && objFiles.length > 0 && isFunction(m_cbOnDragDropItem))
				{
					m_cbOnDragDropItem(objFiles);
				}
			});
		}
	}

	function calculatePageSize()
	{
		var intResult = 9999;	// EXPAND: a large number, nothing is calculated
		
		// Get container height: the list's own target area when it has one (it may be only part of the form),
		// otherwise the whole form
		var objContainer = (m_strTarget.length > 0) ? api.element('#' + m_strFormID, '.' + m_strTarget) : api.element('#' + m_strFormID);
		var intContainerHeight = (objContainer.length > 0) ? objContainer.height() : api.element('#' + m_strFormID).height();
		var intRows = 0;
		var intColumns = 0;
		var intItemHeight = 0;
		var intAvailableHeight = 0;
		var intPaginationHeight = 0;
		var intHeaderHeight = 0;
		var intRowHeight = 0;
		
		// once the list is on screen, its toolbar, pagination, header and rows are measured as they really are (a narrow
		// list's pagination wraps onto two lines, say); before then, the usual sizes
		var intToolbarHeight = measuredHeight(objContainer, '.gecr-list-toolbar', 70);

		if (m_strFlow !== 'EXPAND')
		{
			if (intContainerHeight && intContainerHeight !== 0)
			{
				// Subtract toolbar (~70px) and pagination (~60px for PAGED, 0 for CONTINUOUS)
				intPaginationHeight = m_strFlow === 'PAGED' ? measuredHeight(objContainer, '.gecr-list-pagination', 60) : 0;
				intAvailableHeight = intContainerHeight - intToolbarHeight - intPaginationHeight;

				if (m_strType === 'GALLERY')
				{
					// Gallery: each item is thumb height + caption + gap
					intItemHeight = m_objThumbSize.Y + 40; // thumb + caption + padding/gap
					intColumns = Math.floor((((objContainer.length > 0) ? objContainer.width() : api.element('#' + m_strFormID).width()) - 40) / (m_objThumbSize.X + 10)) || 4;
					intRows = Math.floor(intAvailableHeight / intItemHeight) || 3;

					// For CONTINUOUS flow, add extra rows to guarantee overflow and trigger scrollbar
					if (m_strFlow === 'CONTINUOUS')
					{
						intRows += 2; // Add 2 extra rows to ensure overflow
					}

					intResult = intRows * intColumns;
				}
				else
				{
					// List: each row is approximately 40px (with header ~40px)
					intRowHeight = measuredHeight(objContainer, 'tbody.gecr-list-body tr', 40);
					intHeaderHeight = measuredHeight(objContainer, 'thead.gecr-list-header', 40);
					intRows = Math.floor((intAvailableHeight - intHeaderHeight) / intRowHeight);

					// For CONTINUOUS flow, add extra rows to guarantee overflow and trigger scrollbar
					if (m_strFlow === 'CONTINUOUS')
					{
						intRows += 5; // Add 5 extra rows to ensure overflow
					}

					intResult = Math.max(intRows, 5); // Minimum 5 rows
				}
			}
			else
			{
				// Fallback to default if can't measure
				intResult = (m_strType === 'GALLERY') ? 24 : 20;
			}
		}

		return intResult;
	}

	function clearSelection()
	{
		m_strSelectedID = null;
		m_arrSelectedIDs = [];
		// Remove selection highlight from DOM
		api.element('#' + m_strFormID, '.gecr-list-row-selected').removeClass('gscr-list-row-selected gecr-list-row-selected');
		updateOperationButtons();
	}

	function commitCurrentEdit()
	{
		if (m_intEditRow >= 0 && m_intEditCol >= 0 && m_objFloatingEditor)
		{
			var strNewValue = m_objFloatingEditor.val();
			var strOldValue = m_arrData[m_intEditRow][m_intEditCol] || ''; // Save old value
			var blnAccepted = true;
			
			m_arrData[m_intEditRow][m_intEditCol] = strNewValue;
			
			// Only try to mark row as edited if value actually changed
			if (String(strNewValue) !== String(strOldValue))
			{
				blnAccepted = markRowEdited(m_intEditRow);
				
				// If callback rejected (only for existing rows)
				if (!blnAccepted)
				{
					// Restore old value
					m_arrData[m_intEditRow][m_intEditCol] = strOldValue;
					strNewValue = strOldValue;
				}
			}
			
			// Update the cell value in the DOM
			var objCell = api.element('#' + m_strFormID, '.ge-list-row[data-row-index="' + m_intEditRow + '"] td[data-field-index="' + m_intEditCol + '"]');
			if (objCell.length > 0)
			{
				var objField = m_arrFields[m_intEditCol];
				objCell.html(formatValue(strNewValue, objField.type));
			}
			
			// Update row status color without full render
			updateRowStatus(m_intEditRow);
			
			hideFloatingEditor();
		}
		
		m_intEditRow = -1;
		m_intEditCol = -1;
	}

	function commitInterimRow(intRowIndex_a)
	{
		debugOutput('commitInterimRow: rowIndex=' + intRowIndex_a);
		var blnSuccess = true;
		
		if (intRowIndex_a >= 0 && intRowIndex_a < m_arrData.length)
		{
			var strStatus = getRowStatus(intRowIndex_a);
			debugOutput('commitInterimRow: status=' + strStatus);
			
			// Only commit if it's interim
			if (strStatus === 'I')
			{
				var intIDIndex = 1;
				var arrRow = m_arrData[intRowIndex_a];
				var strID = arrRow[intIDIndex];
				
				debugOutput('commitInterimRow: calling onRowAddNew callback');
				
				// Call callback if it exists
				if (m_cbOnRowAddNew)
				{
					blnSuccess = m_cbOnRowAddNew(arrRow, strID);
					debugOutput('commitInterimRow: callback returned ' + blnSuccess);
				}
				else
				{
					debugOutput('commitInterimRow: no callback, defaulting to true');
				}
				
				// If accepted, promote to 'N' (new)
				if (blnSuccess)
				{
					setRowStatus(intRowIndex_a, 'N');
					debugOutput('commitInterimRow: accepted, promoted to N');
				}
				else
				{
					// If rejected, remove the row
					m_arrData.splice(intRowIndex_a, 1);
					debugOutput('commitInterimRow: rejected, row removed');
				}
			}
			else
			{
				debugOutput('commitInterimRow: not interim, returning true');
			}
		}
		else
		{
			debugOutput('commitInterimRow: rowIndex out of bounds, returning true');
		}
		
		return blnSuccess;
	}

	function createFloatingEditor()
	{
		var intBlankRowIndex;
		var intCol;
		var intColFound;
		var intCurrentCol;
		var intCurrentRow;
		
		if (!m_objFloatingEditor)
		{
			var strEditorID = 'ge-floating-editor-' + m_strInstanceGUID;
			var strEditorHTML = '<input type="text" id="' + strEditorID + '" class="ge-floating-editor gscr-floating-editor form-control" style="position: absolute; z-index: 1000; display: none;" />';
			api.element('body').append(strEditorHTML);
			m_objFloatingEditor = api.element('#' + strEditorID);
			
			m_objFloatingEditor.on('blur', function() 
			{
				setTimeout(function() 
				{
					commitCurrentEdit();
					// Don't render - the floating textbox just hides, data is already updated
					// We'll render when CommitRows() is called to show status colors
				}, 100);
			});
			
			m_objFloatingEditor.on('keydown', function(objEvent_a) 
			{
				if (objEvent_a.keyCode === 13 || objEvent_a.keyCode === 40) // Enter or Down Arrow
				{
					objEvent_a.preventDefault();
					
					// Save position
					intCurrentRow = m_intEditRow;
					intCurrentCol = m_intEditCol;
					
					// Let startEdit handle committing
					
					// Move down to same column in next row
					if (intCurrentRow < m_arrData.length - 1)
					{
						startEdit(intCurrentRow + 1, intCurrentCol);
					}
					else if (m_blnAllowAddNew)
					{
						// Move to blank row at bottom
						intBlankRowIndex = m_arrData.length;
						startEdit(intBlankRowIndex, intCurrentCol);
					}
					else
					{
						// allowaddnew is false and we're at the last row - stay at current cell
						startEdit(intCurrentRow, intCurrentCol);
					}
				}
				else if (objEvent_a.keyCode === 38) // Up Arrow
				{
					objEvent_a.preventDefault();
					
					// Save position
					intCurrentRow = m_intEditRow;
					intCurrentCol = m_intEditCol;
					
					// Let startEdit handle committing
					
					// Move up to same column in previous row
					if (intCurrentRow > 0)
					{
						startEdit(intCurrentRow - 1, intCurrentCol);
					}
					else
					{
						// Already at first row - stay at current cell
						startEdit(intCurrentRow, intCurrentCol);
					}
				}
				else if (objEvent_a.keyCode === 27) // Escape
				{
					objEvent_a.preventDefault();
					hideFloatingEditor();
					m_intEditRow = -1;
					m_intEditCol = -1;
					// No render needed - just hide the editor
				}
				else if (objEvent_a.keyCode === 9) // Tab (or Shift+Tab)
				{
					objEvent_a.preventDefault();
					
					// Save position
					var intCurrentRow = m_intEditRow;
					var intCurrentCol = m_intEditCol;
					
					// Let startEdit handle committing
					
					if (objEvent_a.shiftKey)
					{
						// Shift+Tab: Move backward
						var intPrevCol = intCurrentCol - 1;
						var intPrevColFound = false;
						
						// Find previous editable column in current row
						while (intPrevCol >= 1 && !intPrevColFound)
						{
							if (m_arrFields[intPrevCol].visible)
							{
								startEdit(intCurrentRow, intPrevCol);
								intPrevColFound = true;
							}
							intPrevCol--;
						}
						
						// No previous column, move to last editable column of previous row
						if (!intPrevColFound && intCurrentRow > 0)
						{
							for (intPrevCol = m_arrFields.length - 1; intPrevCol >= 1 && !intPrevColFound; intPrevCol--)
							{
								if (m_arrFields[intPrevCol].visible)
								{
									startEdit(intCurrentRow - 1, intPrevCol);
									intPrevColFound = true;
								}
							}
						}
						else if (!intPrevColFound)
						{
							// Already at first row - stay at first cell
							for (intPrevCol = 1; intPrevCol < m_arrFields.length && !intPrevColFound; intPrevCol++)
							{
								if (m_arrFields[intPrevCol].visible)
								{
									startEdit(0, intPrevCol);
									intPrevColFound = true;
								}
							}
						}
					}
					else
					{
						// Tab: Move forward
						var intNextCol = intCurrentCol + 1;
						var intNextColFound = false;
						
						// Find next editable column in current row
						while (intNextCol < m_arrFields.length && !intNextColFound)
						{
							if (m_arrFields[intNextCol].visible)
							{
								startEdit(intCurrentRow, intNextCol);
								intNextColFound = true;
							}
							intNextCol++;
						}
						
						// No more columns, move to first editable column of next row
						if (!intNextColFound && intCurrentRow < m_arrData.length - 1)
						{
							for (intNextCol = 1; intNextCol < m_arrFields.length && !intNextColFound; intNextCol++)
							{
								if (m_arrFields[intNextCol].visible)
								{
									startEdit(intCurrentRow + 1, intNextCol);
									intNextColFound = true;
								}
							}
						}
						else if (!intNextColFound && m_blnAllowAddNew)
						{
							// Move to blank row
							intBlankRowIndex = m_arrData.length;
							for (intNextCol = 1; intNextCol < m_arrFields.length && !intNextColFound; intNextCol++)
							{
								if (m_arrFields[intNextCol].visible)
								{
									startEdit(intBlankRowIndex, intNextCol);
									intNextColFound = true;
								}
							}
						}
						else if (!intNextColFound)
						{
							// allowaddnew is false and we're at the last row - stay at current cell
							startEdit(intCurrentRow, intCurrentCol);
							intNextColFound = true;
						}
					}
				}
				else if (objEvent_a.keyCode === 36) // Home
				{
					objEvent_a.preventDefault();
					
					// Find first editable column in first row
					intCol = 0;
					intColFound = false;
					for (intCol = 1; intCol < m_arrFields.length && !intColFound; intCol++)
					{
						if (m_arrFields[intCol].visible)
						{
							startEdit(0, intCol);
							intColFound = true;
						}
					}
				}
				else if (objEvent_a.keyCode === 35) // End
				{
					objEvent_a.preventDefault();
					
					// Find last editable column in last DATA row (not blank row)
					var intLastRow = m_arrData.length - 1;
					intCol = 0;
					intColFound = false;
					if (intLastRow >= 0)
					{
						for (intCol = m_arrFields.length - 1; intCol >= 1 && !intColFound; intCol--)
						{
							if (m_arrFields[intCol].visible)
							{
								startEdit(intLastRow, intCol);
								intColFound = true;
							}
						}
					}
				}
			});
		}
	}

	function createJSONRequest()
	{
		// Using qriOS pattern
		var arrParameters = [
			{name: 'offset', value: m_intOffset.toString()},
			{name: 'limit', value: m_intLimit.toString()},
			{name: 'search', value: m_strSearch},
			{name: 'order', value: JSON.stringify(m_arrOrder)}
		];
		
		return {parameters: arrParameters};
	}

	// Debug output function
	function debugOutput(strMessage_a)
	{
		if (m_blnEnableDebug)
		{
			var strTimestamp = new Date().toISOString().substr(11, 12);
			
			// Append to the existing output div
			var objOutput = api.element('#output');
			if (objOutput.length > 0)
			{
				objOutput.show();
				var strCurrentText = objOutput.text();
				if (strCurrentText.length > 0)
				{
					objOutput.text(strCurrentText + '\n[' + strTimestamp + '] [' + m_strFormID + '] ' + strMessage_a);
				}
				else
				{
					objOutput.text('[' + strTimestamp + '] [' + m_strFormID + '] ' + strMessage_a);
				}
			}
		}
	}

	// once drawn, fit the pages to what's really there (the first page was sized before anything was on screen); after
	// that the form's Form_onResize calls resize() whenever the list's space changes size
	function fitAfterFirstRender()
	{
		if (!m_blnFitted)
		{
			m_blnFitted = true;
			m_objThis.resize();
		}
	}

	function formatValue(value_a, strType_a)
	{
		var strResult = '';
		
		if (value_a !== null && value_a !== undefined && value_a !== '')
		{
			switch (strType_a)
			{
				case 'BOOLEAN':
					strResult = toBoolean(value_a) ? 'Yes' : 'No';
					break;
					
				case 'DATE':
					// Basic date formatting - can be enhanced
					strResult = new Date(value_a).toLocaleDateString();
					break;
					
				case 'NUMBER':
					strResult = value_a.toString();
					break;
					
				default:
					strResult = value_a.toString();
					break;
			}
		}
		
		strResult = htmlEncode(strResult);
		
		return strResult;
	}

	function getFieldByCode(strCode_a)
	{
		var intIndex = getFieldIndexByCode(strCode_a);
		var objField = null;
		
		if (intIndex >= 0)
		{
			objField = m_arrFields[intIndex];
		}
		
		return objField;
	}

	function getFieldIndexByCode(strCode_a)
	{
		var intIndex = 0;
		var intFoundIndex = -1;
		
		for (intIndex = 0; intIndex < m_arrFields.length; intIndex++)
		{
			if (m_arrFields[intIndex].code === strCode_a)
			{
				intFoundIndex = intIndex;
				break;
			}
		}
		
		return intFoundIndex;
	}

	// Generate unique GUID for this instance
	function getGUID()
	{
		return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(strChar_a) 
		{
			var intR = Math.random() * 16 | 0;
			var intV = strChar_a === 'x' ? intR : (intR & 0x3 | 0x8);
			return intV.toString(16);
		});
	}

	function getRowStatus(intRowIndex_a)
	{
		var strStatus = null;
		
		if (intRowIndex_a >= 0 && intRowIndex_a < m_arrData.length)
		{
			strStatus = m_arrData[intRowIndex_a][0]; // STATUS is always first column
		}
		
		return strStatus;
	}

	function hideFloatingEditor()
	{
		if (m_objFloatingEditor)
		{
			m_objFloatingEditor.hide();
		}
	}

    function htmlEncode(strValue_a)
    {
        var strResult = strValue_a || '';
        strResult = String(strResult).replace(/&/g, '&amp;');
        strResult = strResult.replace(/</g, '&lt;');
        strResult = strResult.replace(/>/g, '&gt;');
        strResult = strResult.replace(/"/g, '&quot;');
        strResult = strResult.replace(/'/g, '&#39;');
        return strResult;
    }

	function isFunction(fn_a)
	{
		var getType = {};
		return fn_a && getType.toString.call(fn_a) === '[object Function]';
	}

	function loadData(cb_a)
	{
		var objRequest = createJSONRequest();
		var cbExecuted = false;
		
		// Use callback if provided (for custom server communication)
		if (isFunction(m_cbLoadData))
		{
			m_cbLoadData(objRequest, function(objResponse_a)
			{
				cbExecuted = true;
				if (objResponse_a && objResponse_a.control)
				{
					processServerResponse(objResponse_a);
					
					if (isFunction(cb_a))
					{
						cb_a();
					}
				}
			});
		}
		// Fallback: Call server using qriOS pattern (if api has callServer method)
		else if (api.callServer)
		{
			api.callServer(m_strDataSource, objRequest, function(objResponse_a)
			{
				cbExecuted = true;
				if (objResponse_a && objResponse_a.control)
				{
					processServerResponse(objResponse_a);
					
					if (isFunction(cb_a))
					{
						cb_a();
					}
				}
			});
		}
		
		// No server communication method available
		if (!cbExecuted && isFunction(cb_a))
		{
			cb_a();
		}
	}

	function markRowDeleted(intRowIndex_a)
	{
		var arrRow;
		var blnSuccess = true;
		var blnRemoved = false;
		var intIDIndex;
		var strCurrentStatus = getRowStatus(intRowIndex_a);
		var strID;
		
		// If interim row, promote to 'N' first, then mark as deleted
		if (strCurrentStatus === 'I')
		{
			debugOutput('markRowDeleted: interim row, promoting to N first');
			setRowStatus(intRowIndex_a, 'N');
			strCurrentStatus = 'N'; // Update for logic below
		}
		
		// If new row, mark as 'ND' (new-deleted) instead of removing
		if (strCurrentStatus === 'N')
		{
			intIDIndex = 1;
			arrRow = m_arrData[intRowIndex_a];
			strID = arrRow[intIDIndex];
			
			// Call callback if it exists
			if (m_cbOnRowDelete)
			{
				blnSuccess = m_cbOnRowDelete(arrRow, strID);
			}
			
			// Only mark deleted if callback succeeded
			if (blnSuccess)
			{
				setRowStatus(intRowIndex_a, 'ND');
			}
			
			blnRemoved = false; // Not removed, just marked
		}
		else
		{
			intIDIndex = (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete) ? 1 : 0;
			arrRow = m_arrData[intRowIndex_a];
			strID = arrRow[intIDIndex];
			
			// Call callback if it exists
			if (m_cbOnRowDelete)
			{
				blnSuccess = m_cbOnRowDelete(arrRow, strID);
			}
			
			// Only mark deleted if callback succeeded
			if (blnSuccess)
			{
				// If row was updated, mark as 'DU' (deleted-updated)
				// Otherwise mark as 'D' (deleted)
				if (strCurrentStatus === 'U')
				{
					setRowStatus(intRowIndex_a, 'DU');
				}
				else
				{
					setRowStatus(intRowIndex_a, 'D');
				}
			}
			
			blnRemoved = false; // Not removed, just marked
		}
		
		return blnRemoved;
	}

	function markRowEdited(intRowIndex_a)
	{
		var strCurrentStatus = getRowStatus(intRowIndex_a);
		var blnSuccess = true;
		
		// If interim row, just keep it interim (callback fires when leaving row)
		if (strCurrentStatus === 'I')
		{
			blnSuccess = true;
		}
		// If new row, keep it 'N'
		else if (strCurrentStatus === 'N')
		{
			blnSuccess = true;
		}
		// If not deleted, mark as updated
		else if (strCurrentStatus !== 'D')
		{
			var intIDIndex = (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete) ? 1 : 0;
			var arrRow = m_arrData[intRowIndex_a];
			var strID = arrRow[intIDIndex];
			
			// Call callback if it exists
			if (m_cbOnRowUpdate)
			{
				blnSuccess = m_cbOnRowUpdate(arrRow, strID);
			}
			
			// Only set status if callback succeeded
			if (blnSuccess)
			{
				setRowStatus(intRowIndex_a, 'U');
			}
		}
		
		return blnSuccess; // Rejected or not
	}

	// a part's height as drawn (outer, with margins), or the usual size when it isn't on screen yet
	function measuredHeight(objContainer_a, strSelector_a, intDefault_a)
	{
		var objPart = (objContainer_a && (objContainer_a.length > 0)) ? objContainer_a.find(strSelector_a).first() : null;
		var intHeight = (objPart && (objPart.length > 0)) ? objPart.outerHeight(true) : 0;

		return (intHeight > 0) ? intHeight : intDefault_a;
	}

	function processServerResponse(objResponse_a)
	{
		// Update state from server
		m_objControl = objResponse_a.control || {};
		
		// Server can override client values
		if (m_objControl.offset !== undefined)
		{
			m_intOffset = m_objControl.offset;
		}
		if (m_objControl.limit !== undefined)
		{
			m_intLimit = m_objControl.limit;
		}
		
		m_arrOperations = objResponse_a.operations || [];
		m_arrFields = objResponse_a.fields || [];
		m_arrData = objResponse_a.data || [];
		
		// Add STATUS column if editing is enabled
		if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
		{
			addStatusColumn();
		}
	}

	function renderGalleryView()
	{
		var strHTML = '';
		var intRowIndex = 0;
		var arrRow = null;
		var strID = '';
		var strImageURL = '';
		var strDescription = '';
		var intImageFieldIndex = getFieldIndexByCode(m_strImageField);
		var strOverflow = 'auto';
		var strHeight = '100%';
		
		// PAGED = no scrollbars (fixed height), CONTINUOUS = scrollable (fixed height), EXPAND = no scrollbars (auto height)
		if (m_strFlow === 'PAGED')
		{
			strOverflow = 'hidden';
		}
		else if (m_strFlow === 'EXPAND')
		{
			strOverflow = 'visible';
			strHeight = 'auto';
		}
		
		strHTML += '<div class="gscr-gallery-container gecr-gallery-container" style="height: ' + strHeight + ';">';
		
		// Toolbar
		strHTML += renderToolbar();
		
		// Gallery grid
		strHTML += '<div class="gscr-gallery-scroll gecr-gallery-scroll" style="overflow: ' + strOverflow + ';">';
		strHTML += '<div class="gscr-gallery-grid gecr-gallery-grid" style="grid-template-columns: repeat(auto-fill, minmax(' + m_objThumbSize.X + 'px, 1fr));">';
		
		for (intRowIndex = 0; intRowIndex < m_arrData.length; intRowIndex++)
		{
			arrRow = m_arrData[intRowIndex];
			strID = arrRow[0] || '';
			
			if (intImageFieldIndex >= 0)
			{
				strImageURL = arrRow[intImageFieldIndex] || '';
			}
			
			if (isFunction(m_cbGetDescription))
			{
				strDescription = m_cbGetDescription(arrRow);
			}
			else
			{
				strDescription = strID;
			}
			
			strHTML += '<div class="ge-gallery-item gscr-gallery-item';
			if (strID === m_strSelectedID)
			{
				strHTML += ' gscr-gallery-item-selected gecr-gallery-item-selected';
			}
			strHTML += '" data-id="' + strID + '" data-row-index="' + intRowIndex + '">';
			
			strHTML += '<div class="gscr-gallery-thumb" style="width: ' + m_objThumbSize.X + 'px; height: ' + m_objThumbSize.Y + 'px;">';
			
			if (strImageURL)
			{
				strHTML += '<img src="' + strImageURL + '" />';
			}
			else
			{
				strHTML += '<span class="gscr-gallery-no-image">No image</span>';
			}
			
			strHTML += '</div>';
			
			strHTML += '<div class="gscr-gallery-caption">';
			strHTML += strDescription;
			strHTML += '</div>';
			
			strHTML += '</div>';
		}
		
		if (m_arrData.length === 0)
		{
			strHTML += '<div class="gscr-empty-state" style="grid-column: 1 / -1;">No items found</div>';
		}
		
		strHTML += '</div>';
		strHTML += '</div>';
		
		// Pagination footer (not for EXPAND)
		if (m_strFlow !== 'EXPAND')
		{
			strHTML += renderPagination();
		}
		
		strHTML += '</div>';
		
		return strHTML;
	}

	function renderListBody()
	{
		var strHTML = '';
		var intRowIndex = 0;
		var intFieldIndex = 0;
		var arrRow = null;
		var objField = null;
		var strID = '';
		var strValue = null;
		
		strHTML += '<tbody class="gscr-list-body gecr-list-body">';
		
		for (intRowIndex = 0; intRowIndex < m_arrData.length; intRowIndex++)
		{
			arrRow = m_arrData[intRowIndex];
			
			// ID position depends on whether editing is enabled (STATUS column present)
			var intIDIndex = (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete) ? 1 : 0;
			strID = arrRow[intIDIndex] || '';
			
			// Get STATUS if editing enabled
			var strStatus = '';
			if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
			{
				strStatus = arrRow[0] || '';
			}
			
			strHTML += '<tr class="ge-list-row gscr-list-row';
			if (strID === m_strSelectedID)
			{
				strHTML += ' gscr-list-row-selected gecr-list-row-selected';
			}
			if (strStatus === 'N')
			{
				strHTML += ' gscr-row-new';
			}
			else if (strStatus === 'U')
			{
				strHTML += ' gscr-row-updated';
			}
			else if (strStatus === 'D' || strStatus === 'DU' || strStatus === 'ND')
			{
				strHTML += ' gscr-row-deleted';
			}
			strHTML += '" data-id="' + strID + '" data-row-index="' + intRowIndex + '">';
			
			// Add row selector cell when editing is enabled
			if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
			{
				strHTML += '<td class="gscr-list-cell gscr-row-selector gecr-row-selector" data-row-index="' + intRowIndex + '">' + (intRowIndex + 1) + '</td>';
			}
			
			for (intFieldIndex = 0; intFieldIndex < m_arrFields.length; intFieldIndex++)
			{
				objField = m_arrFields[intFieldIndex];
				
				if (objField.visible)
				{
					strValue = arrRow[intFieldIndex];
					
					strHTML += '<td class="gscr-list-cell';
					if ((m_blnAllowEdit || m_blnAllowAddNew) && intFieldIndex > 0)
					{
						strHTML += ' gscr-editable-cell gecr-editable-cell';
						
						// Add readonly class if field is not editable
						if (objField.editable === false)
						{
							strHTML += ' gscr-readonly-cell';
						}
					}
					strHTML += '" data-field-index="' + intFieldIndex + '">';
					strHTML += formatValue(strValue, objField.type);
					strHTML += '</td>';
				}
			}
			
			strHTML += '</tr>';
		}
		
		if (m_arrData.length === 0)
		{
			strHTML += '<tr><td colspan="' + m_arrFields.filter(function(fn_a)
			{
				return fn_a.visible;
			}).length + '" class="gscr-empty-state">No records found</td></tr>';
		}
		
		// Add blank row at bottom for allowaddnew
		if (m_blnAllowAddNew)
		{
			var intBlankRowIndex = m_arrData.length;
			strHTML += '<tr class="ge-list-row gscr-list-row gscr-blank-row gecr-blank-row" data-id="" data-row-index="' + intBlankRowIndex + '">';
			
			// Add row selector with "*" for blank row
			if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
			{
				strHTML += '<td class="gscr-list-cell gscr-row-selector gecr-row-selector">*</td>';
			}
			
			for (intFieldIndex = 0; intFieldIndex < m_arrFields.length; intFieldIndex++)
			{
				objField = m_arrFields[intFieldIndex];
				
				if (objField.visible)
				{
					strHTML += '<td class="gscr-list-cell';
					if (intFieldIndex > 0)
					{
						strHTML += ' gscr-editable-cell gecr-editable-cell';
						
						// Add readonly class if field is not editable
						if (objField.editable === false)
						{
							strHTML += ' gscr-readonly-cell';
						}
					}
					strHTML += '" data-field-index="' + intFieldIndex + '"><span class="gscr-placeholder">...</span></td>';
				}
			}
			
			strHTML += '</tr>';
		}
		
		strHTML += '</tbody>';
		
		return strHTML;
	}

	function renderListHeader()
	{
		var strHTML = '';
		var intIndex = 0;
		var objField = null;
		
		strHTML += '<thead class="gscr-list-header gecr-list-header">';
		strHTML += '<tr>';
		
		// Add row selector column header when editing is enabled
		if (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete)
		{
			strHTML += '<th class="gscr-list-header-cell gscr-row-selector gecr-row-selector">&nbsp;</th>';
		}
		
		for (intIndex = 0; intIndex < m_arrFields.length; intIndex++)
		{
			objField = m_arrFields[intIndex];
			
			if (objField.visible)
			{
				strHTML += '<th class="gscr-list-header-cell';
				if (objField.sortable)
				{
					strHTML += ' gscr-list-sortable gscr-sortable-active ge-list-sort';
				}
				else
				{
					strHTML += ' gscr-list-sortable gscr-sortable-inactive';
				}
				// a field may say how wide its column is (width: '45%' or '120px'): the others share what is left
				strHTML += '" data-field="' + objField.code + '"' + (objField.width ? ' style="width: ' + String(objField.width).replace(/[^0-9a-zA-Z%.]/g, '') + ';"' : '') + '>';
				strHTML += objField.caption;
				
				// Sort indicator
				if (objField.sortable)
				{
					var objSort = null;
					var intSortIndex = 0;
					
					for (intSortIndex = 0; intSortIndex < m_arrOrder.length; intSortIndex++)
					{
						if (m_arrOrder[intSortIndex].fieldname === objField.code)
						{
							objSort = m_arrOrder[intSortIndex];
							break;
						}
					}
					
					if (objSort)
					{
						strHTML += ' <span class="gscr-sort-indicator">';
						strHTML += objSort.ascending ? '▲' : '▼';
						if (m_arrOrder.length > 1)
						{
							strHTML += '<sup>' + (intSortIndex + 1) + '</sup>';
						}
						strHTML += '</span>';
					}
				}
				
				strHTML += '</th>';
			}
		}
		
		strHTML += '</tr>';
		strHTML += '</thead>';
		
		return strHTML;
	}

	function renderListView()
	{
		var strHTML = '';
		var strOverflow = 'auto';
		var strHeight = '100%';
		
		// PAGED = no scrollbars (fixed height), CONTINUOUS = scrollable (fixed height), EXPAND = no scrollbars (auto height)
		if (m_strFlow === 'PAGED')
		{
			strOverflow = 'hidden';
		}
		else if (m_strFlow === 'EXPAND')
		{
			strOverflow = 'visible';
			strHeight = 'auto';
		}
		
		strHTML += '<div class="gscr-list-container gecr-list-container" style="height: ' + strHeight + ';">';
		
		// Toolbar
		strHTML += renderToolbar();
		
		// List table
		strHTML += '<div class="gscr-list-scroll gecr-list-scroll" style="overflow: ' + strOverflow + ';">';
		strHTML += '<table class="gscr-list-table table">';
		strHTML += renderListHeader();
		strHTML += renderListBody();
		strHTML += '</table>';
		strHTML += '</div>';
		
		// Pagination footer (not for EXPAND)
		if (m_strFlow !== 'EXPAND')
		{
			strHTML += renderPagination();
		}
		
		strHTML += '</div>';
		
		return strHTML;
	}

	function renderPagination()
	{
		var strHTML = '';
		
		if (m_strFlow === 'PAGED')
		{
			var blnHasPrevious = m_intOffset > 0;
			var blnHasNext = m_objControl && m_objControl.more;
			var intTotal = m_objControl && m_objControl.total ? m_objControl.total : 0;
			var intStart = m_intOffset + 1;
			var intEnd = m_intOffset + m_arrData.length;
			
			strHTML += '<div class="gscr-list-pagination gecr-list-pagination">';
			
			// Info - takes full width on mobile
			strHTML += '<div class="gscr-pagination-info">';
			if (intTotal > 0)
			{
				strHTML += 'Showing ' + intStart + ' to ' + intEnd + ' of ' + intTotal;
			}
			else if (m_arrData.length > 0)
			{
				strHTML += 'Showing ' + intStart + ' to ' + intEnd;
			}
			else
			{
				strHTML += 'No records';
			}
			strHTML += '</div>';
			
			// Buttons - wrap on mobile
			strHTML += '<div class="gscr-pagination-buttons">';
			strHTML += '<button class="ge-list-first btn btn-secondary"' + (!blnHasPrevious ? ' disabled' : '') + '>&lt;&lt; First</button>';
			strHTML += '<button class="ge-list-previous btn btn-secondary"' + (!blnHasPrevious ? ' disabled' : '') + '>‹ Previous</button>';
			strHTML += '<button class="ge-list-next btn btn-secondary"' + (!blnHasNext ? ' disabled' : '') + '>Next ›</button>';
				if (m_strFlow === 'PAGED')
				{
					strHTML += '<button class="ge-list-last btn btn-secondary"' + (!blnHasNext ? ' disabled' : '') + '>Last &gt;&gt;</button>';
				}
			strHTML += '</div>';
			
			strHTML += '</div>';
		}
		
		return strHTML;
	}

	function renderToolbar()
	{
		// No toolbar if search is disabled
		var strHTML = '';
		
		if (m_blnAllowSearch)
		{
			var intIndex = 0;
			var objOperation = null;
			var blnHasSelection = m_strSelectedID !== null || m_arrSelectedIDs.length > 0;
			
			strHTML += '<div class="gscr-list-toolbar gecr-list-toolbar">';
			
			// Search box and controls - wrap on mobile
			strHTML += '<div class="gscr-toolbar-search">';
			strHTML += '<input type="text" class="ge-list-search form-control" placeholder="Search..." value="' + m_strSearch + '">';
			strHTML += '<button class="ge-list-clear btn btn-secondary" title="Clear search">×</button>';
			strHTML += '<button class="ge-list-refresh btn btn-secondary" title="Refresh">⟳</button>';
			strHTML += '</div>';
			
			// Operation buttons - wrap on mobile
			strHTML += '<div class="gscr-toolbar-operations gecr-toolbar-operations">';
			for (intIndex = 0; intIndex < m_arrOperations.length; intIndex++)
			{
				objOperation = m_arrOperations[intIndex];
				strHTML += '<button class="ge-operation ge-operation-' + objOperation.code + ' btn btn-primary" data-operation="' + objOperation.code + '"';
				
				// Disable if requires selection and no selection
				if (objOperation.requiresselection && !blnHasSelection)
				{
					strHTML += ' disabled';
				}
				
				strHTML += '>';
				strHTML += objOperation.caption;
				strHTML += '</button>';
			}
			strHTML += '</div>';
			
			strHTML += '</div>';
		}
		
		return strHTML;
	}

	function setRowStatus(intRowIndex_a, strStatus_a)
	{
		if (intRowIndex_a >= 0 && intRowIndex_a < m_arrData.length)
		{
			m_arrData[intRowIndex_a][0] = strStatus_a;
		}
	}

	function setSelection(strID_a)
	{
		if (m_blnAllowMultiSelect)
		{
			// Future: multi-select logic
			m_arrSelectedIDs = [strID_a];
		}
		else
		{
			m_strSelectedID = strID_a;
		}
		
		updateOperationButtons();
	}

	function startEdit(intRow_a, intCol_a)
	{
		debugOutput('startEdit: row=' + intRow_a + ', col=' + intCol_a);
		
		var blnCanEdit = m_blnAllowEdit || m_blnAllowAddNew;
		var objField = null;
		
		if (blnCanEdit)
		{
			objField = m_arrFields[intCol_a];
			if (objField && intCol_a !== 0)
			{
				// Hide editor immediately to prevent visual glitch during position changes
				hideFloatingEditor();
				
				// Track previous row before committing
				var intPreviousRow = m_intEditRow;
				debugOutput('startEdit: previousRow=' + intPreviousRow);
				
				if (m_intEditRow >= 0)
				{
					debugOutput('startEdit: committing current edit');
					commitCurrentEdit();
				}
				
				// If moving to a different row, commit any interim row
				if (intPreviousRow >= 0 && intPreviousRow !== intRow_a)
				{
					debugOutput('startEdit: moving to different row, committing interim row ' + intPreviousRow);
					var blnSuccess = commitInterimRow(intPreviousRow);
					
					// If interim row was rejected and removed, adjust target row index
					if (!blnSuccess)
					{
						debugOutput('startEdit: interim rejected and removed, re-rendering');
						m_objThis.render(); // Re-render to remove row from DOM
						
						if (intRow_a > intPreviousRow)
						{
							debugOutput('startEdit: adjusting target row from ' + intRow_a + ' to ' + (intRow_a - 1));
							intRow_a--;
						}
					}
				}
				
				// Check if editing blank row (for allowaddnew)
				if (intRow_a >= m_arrData.length && m_blnAllowAddNew)
				{
					debugOutput('startEdit: editing blank row, adding new row');
					// Create new row when starting to edit blank row
					intRow_a = addNewRow();
					
					// Re-render to show new blank row at bottom
					m_objThis.render();
				}
				
				m_intEditRow = intRow_a;
				m_intEditCol = intCol_a;
				createFloatingEditor();
				
				// Find the cell by field index (not TD index)
				var objCell = api.element('#' + m_strFormID, '.ge-list-row[data-row-index="' + intRow_a + '"] td[data-field-index="' + intCol_a + '"]');
				
				if (objCell.length > 0)
				{
					var objOffset = objCell.offset();
					var intWidth = objCell.outerWidth();
					var intHeight = objCell.outerHeight();
					
					m_objFloatingEditor.css({
						left: objOffset.left + 'px',
						top: objOffset.top + 'px',
						width: intWidth + 'px',
						height: intHeight + 'px'
					});
					
					var strValue = '';
					if (intRow_a < m_arrData.length)
					{
						strValue = m_arrData[intRow_a][intCol_a] || '';
					}
					m_objFloatingEditor.val(strValue);
					
					// Set readonly attribute based on field.editable property
					if (objField.editable === false)
					{
						m_objFloatingEditor.attr('readonly', 'readonly');
						debugOutput('startEdit: field is readonly, editor set to readonly');
					}
					else
					{
						m_objFloatingEditor.removeAttr('readonly');
					}
					
					m_objFloatingEditor.show(); // Show only after positioning
					m_objFloatingEditor.focus();
					m_objFloatingEditor.select();
				}
			}
			else
			{
				debugOutput('startEdit: field not valid or is row selector, returning');
			}
		}
		else
		{
			debugOutput('startEdit: editing not allowed, returning');
		}
	}

	function toBoolean(strValue_a)
	{
		return (strValue_a === 'yes' || strValue_a === 'true' || strValue_a === '1' || strValue_a === true);
	}

	function toggleRowDeleted(intRowIndex_a)
	{
		var strCurrentStatus = getRowStatus(intRowIndex_a);
		var blnDeleted = false;
		
		// If deleted, undelete it
		if (strCurrentStatus === 'D')
		{
			setRowStatus(intRowIndex_a, ''); // Back to unchanged
			blnDeleted = false; // Undeleted
		}
		// If deleted-updated, undelete back to updated
		else if (strCurrentStatus === 'DU')
		{
			setRowStatus(intRowIndex_a, 'U'); // Back to updated
			blnDeleted = false; // Undeleted
		}
		// If new-deleted, undelete back to new
		else if (strCurrentStatus === 'ND')
		{
			setRowStatus(intRowIndex_a, 'N'); // Back to new
			blnDeleted = false; // Undeleted
		}
		// Otherwise delete it
		else
		{
			blnDeleted = markRowDeleted(intRowIndex_a);
		}
		
		return blnDeleted;
	}

	function updateOperationButtons()
	{
		var intIndex = 0;
		var objOperation = null;
		var blnHasSelection = m_strSelectedID !== null || m_arrSelectedIDs.length > 0;
		
		for (intIndex = 0; intIndex < m_arrOperations.length; intIndex++)
		{
			objOperation = m_arrOperations[intIndex];
			
			if (objOperation.requiresselection && !blnHasSelection)
			{
				api.element('#' + m_strFormID, '.ge-operation-' + objOperation.code).prop('disabled', true);
			}
			else
			{
				api.element('#' + m_strFormID, '.ge-operation-' + objOperation.code).prop('disabled', false);
			}
		}
	}

	function updateRowStatus(intRowIndex_a)
	{
		if (intRowIndex_a >= 0 && intRowIndex_a < m_arrData.length)
		{
			var strStatus = m_arrData[intRowIndex_a][0];
			var objRow = api.element('#' + m_strFormID, '.ge-list-row[data-row-index="' + intRowIndex_a + '"]');
			
			// Remove all status classes
			objRow.removeClass('gscr-row-new gscr-row-updated gscr-row-deleted');
			
			// Add appropriate status class
			if (strStatus === 'N')
			{
				objRow.addClass('gscr-row-new');
			}
			else if (strStatus === 'U')
			{
				objRow.addClass('gscr-row-updated');
			}
			else if (strStatus === 'D' || strStatus === 'DU' || strStatus === 'ND')
			{
				objRow.addClass('gscr-row-deleted');
			}
		}
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.CommitRows = function()
	{
		debugOutput('CommitRows: starting');
		
		// Flush any uncommitted edits
		if (m_intEditRow >= 0)
		{
			debugOutput('CommitRows: committing current edit at row ' + m_intEditRow);
			commitCurrentEdit();
		}
		
		// Commit ALL interim rows (not just the one being edited)
		var intIndex = 0;
		var strStatus = '';
		var blnSuccess = true;
		while (intIndex < m_arrData.length)
		{
			strStatus = getRowStatus(intIndex);
			blnSuccess = true;
			if (strStatus === 'I')
			{
				debugOutput('CommitRows: found interim row at ' + intIndex + ', committing');
				blnSuccess = commitInterimRow(intIndex);
				if (!blnSuccess)
				{
					debugOutput('CommitRows: interim row ' + intIndex + ' was rejected and removed');
				}
			}
			// (a rejected row is removed and the next one has shifted into its place: the index stays)
			if (blnSuccess)
			{
				intIndex++;
			}
		}
		
		debugOutput('CommitRows: re-rendering');
		// Re-render to update display
		m_objThis.render();
	};

	this.getData = function()
	{
		return m_arrData;
	};

	this.getDataChanges = function()
	{
		debugOutput('getDataChanges: checking ' + m_arrData.length + ' rows');
		
		var arrChanges = [];
		var intIndex = 0;
		var strStatus = '';
		
		for (intIndex = 0; intIndex < m_arrData.length; intIndex++)
		{
			strStatus = m_arrData[intIndex][0];
			debugOutput('getDataChanges: row ' + intIndex + ' status=' + strStatus);
			
			// Include ALL statuses except '' (empty) and 'I' (interim/uncommitted)
			// This includes: N, U, D, DU, ND
			if (strStatus !== '' && strStatus !== 'I')
			{
				debugOutput('getDataChanges: including row ' + intIndex);
				arrChanges.push(m_arrData[intIndex]);
			}
			else
			{
				debugOutput('getDataChanges: excluding row ' + intIndex + ' (status=' + strStatus + ')');
			}
		}
		
		debugOutput('getDataChanges: returning ' + arrChanges.length + ' rows');
		return arrChanges;
	};

	this.getPageSize = function()
	{
		return m_intLimit;
	};

	this.getSelectedID = function()
	{
		return m_strSelectedID;
	};

	this.getSelectedRow = function()
	{
		var intRowIndex = 0;
		var intIDIndex = (m_blnAllowEdit || m_blnAllowAddNew || m_blnAllowDelete) ? 1 : 0;
		var arrSelectedRow = null;
		
		if (m_strSelectedID)
		{
			for (intRowIndex = 0; intRowIndex < m_arrData.length; intRowIndex++)
			{
				if (m_arrData[intRowIndex][intIDIndex] === m_strSelectedID)
				{
					arrSelectedRow = m_arrData[intRowIndex];
					break;
				}
			}
		}
		
		return arrSelectedRow;
	};

	this.refresh = function(blnRefocusSearch_a)
	{
		loadData(function()
		{
			m_objThis.render(blnRefocusSearch_a);
		});
	};

	this.render = function(blnRefocusSearch_a)
	{
		var strHTML = '';
		
		if (m_strType === 'GALLERY')
		{
			strHTML = renderGalleryView();
		}
		else
		{
			strHTML = renderListView();
		}
		
		// Update DOM if target is set
		if (m_strTarget.length > 0)
		{
			api.element('#' + m_strFormID, '.' + m_strTarget).html(strHTML);
		}
		// Or update the formID container itself
		else if (api.element('#' + m_strFormID).length > 0)
		{
			api.element('#' + m_strFormID).html(strHTML);
		}

		// the operations that do not fit across go under More (before the list is measured for its page size) -
		// where the host has the shell's toolbarFit; a host without it lays the toolbar out as before
		if (typeof api.toolbarFit === 'function')
		{
			api.toolbarFit(m_strFormID);
		}
		
		// Always bind events after render (defer to next tick to ensure DOM is ready)
		setTimeout(function() 
		{
			bindEvents();
			updateOperationButtons();
			fitAfterFirstRender();
			
			// Refocus search box if requested
			if (blnRefocusSearch_a) 
			{
				var objSearchBox = api.element('#' + m_strFormID, '.ge-list-search');
				if (objSearchBox.length > 0) 
				{
					objSearchBox.focus();
					// Optional: move cursor to end
					var strVal = objSearchBox.val();
					objSearchBox.val('').val(strVal);
				}
			}
		}, 0);
		
		return strHTML;
	};

	// the list's space has changed size (its window resized): work out the page size again and, if it changed,
	// show the page that holds the first row now on screen
	this.resize = function()
	{
		var intNewLimit = calculatePageSize();

		if ((intNewLimit > 0) && (intNewLimit !== m_intLimit))
		{
			m_intOffset = Math.floor(m_intOffset / intNewLimit) * intNewLimit;
			m_intLimit = intNewLimit;
			loadData(function()
			{
				m_objThis.render();
				updateOperationButtons();
			});
		}
	};

	this.setData = function(objData_a)
	{
		processServerResponse(objData_a);
		m_objThis.render();
	};
	
	// Initialize
	if (m_objParameters.initialData)
	{
		processServerResponse(m_objParameters.initialData);
		
		// Calculate proper page size based on container (overrides server limit)
		// This ensures CONTINUOUS mode gets enough items to overflow
		var intCalculatedLimit = calculatePageSize();
		
		// If calculated limit differs from what we were given (more rows wanted, or more given than fit a page),
		// load the page that fits
		if ((intCalculatedLimit !== m_arrData.length) && m_cbLoadData)
		{
			m_intLimit = intCalculatedLimit;
			loadData(function()
			{
				m_objThis.render();
				updateOperationButtons();
			});
		}
		else
		{
			m_intLimit = intCalculatedLimit;
			m_objThis.render();
			updateOperationButtons();
		}
	}
	else if (m_strDataSource)
	{
		// Calculate page size before loading data
		m_intLimit = calculatePageSize();
		
		loadData(function()
		{
			m_objThis.render();
			updateOperationButtons();
		});
	}
}

// listRenderer's request ({ parameters: offset, limit, search, order }) answered from rows held in memory (a list
// that isn't served by a server): arrFields_a as listRenderer's fields ({ code, caption, visible, sortable }),
// arrRows_a arrays in the same order, arrOperations_a the toolbar's operations. Shared by every host's lister forms
function listRendererLocalData(arrFields_a, arrRows_a, objRequest_a, arrOperations_a)
{
	var objValues = {};
	var arrRows = [];
	var arrOrder = [];
	var intOffset = 0;
	var intLimit = 100;
	var strSearch = '';
	var arrColumns = [];
	var intI = 0;
	var intF = 0;
	var blnMatch = false;

	for (intI = 0; intI < ((objRequest_a && objRequest_a.parameters) ? objRequest_a.parameters.length : 0); intI++)
	{
		objValues[objRequest_a.parameters[intI].name] = objRequest_a.parameters[intI].value;
	}
	intOffset = parseInt(objValues.offset || '0', 10) || 0;
	intLimit = parseInt(objValues.limit || '100', 10) || 100;
	strSearch = String(objValues.search || '').toLowerCase();
	try
	{
		arrOrder = JSON.parse(objValues.order || '[]') || [];
	}
	catch (objError_a)
	{
		arrOrder = [];
	}

	// search: any column containing the text
	for (intI = 0; intI < arrRows_a.length; intI++)
	{
		blnMatch = (strSearch.length === 0);
		for (intF = 0; (intF < arrRows_a[intI].length) && !blnMatch; intF++)
		{
			if (String(arrRows_a[intI][intF]).toLowerCase().indexOf(strSearch) !== -1)
			{
				blnMatch = true;
			}
		}
		if (blnMatch)
		{
			arrRows.push(arrRows_a[intI]);
		}
	}

	// order: the columns asked for, in turn (the second decides ties on the first, and so on)
	for (intI = 0; intI < arrOrder.length; intI++)
	{
		for (intF = 0; intF < arrFields_a.length; intF++)
		{
			if (arrFields_a[intF].code === arrOrder[intI].fieldname)
			{
				arrColumns.push({ column: intF, ascending: (arrOrder[intI].ascending !== false) });
			}
		}
	}
	if (arrColumns.length > 0)
	{
		arrRows.sort(function(arrA_a, arrB_a)
		{
			var intResult = 0;
			var intC = 0;
			var varA = null;
			var varB = null;

			for (intC = 0; (intResult === 0) && (intC < arrColumns.length); intC++)
			{
				varA = arrA_a[arrColumns[intC].column];
				varB = arrB_a[arrColumns[intC].column];
				if ((typeof varA === 'number') && (typeof varB === 'number'))
				{
					intResult = varA - varB;
				}
				else
				{
					intResult = (String(varA).toLowerCase() < String(varB).toLowerCase()) ? -1 : ((String(varA).toLowerCase() > String(varB).toLowerCase()) ? 1 : 0);
				}
				if (!arrColumns[intC].ascending)
				{
					intResult = -intResult;
				}
			}

			return intResult;
		});
	}

	// past the end (the last row of the last page deleted, say): the last page that has rows
	if ((intOffset >= arrRows.length) && (arrRows.length > 0))
	{
		intOffset = Math.floor((arrRows.length - 1) / intLimit) * intLimit;
	}
	else if (arrRows.length === 0)
	{
		intOffset = 0;
	}

	return {
		control: { offset: intOffset, limit: intLimit, total: arrRows.length, more: (intOffset + intLimit < arrRows.length) },
		operations: arrOperations_a || [],
		fields: arrFields_a,
		data: arrRows.slice(intOffset, intOffset + intLimit)
	};
}

// CyborgWiki v20250708 - the wiki renderer: wiki syntax (headings, bold, code, rules, links, images, lists, tables,
// placeholders) to HTML. CyborgShell's copy, one of its libraries (js/): the formRenderer's wiki datatype and the
// desktop's Wiki form draw with it; internal links carry data-wiki for hosts that open pages themselves.
// (c) 2025 Cyborg Unicorn Pty Ltd.
// This software is released under MIT License.

// one stretch of wiki text (all of one direction) to HTML
function cyborgWikiSegmentToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a) 
{
	var intI;
	
	// Extract code blocks first to protect them from processing
	var arrCodeBlocks = [];
	var intCodeCounter = 0;
	var strResult = strWiki_a.replace(/<code>([\s\S]*?)<\/code>/gi, function(strMatch_a, strCode_a) 
	{
		var strPlaceholder = '~CODE_' + intCodeCounter + '~';
		arrCodeBlocks.push(strCode_a);
		intCodeCounter++;
		return strPlaceholder;
	});

	// Replace placeholders
	if (arrPlaceholders_a) 
	{
		for (intI = 0; intI < arrPlaceholders_a.length; intI++) 
		{
			var objPlaceholder = arrPlaceholders_a[intI];

			// Use a case-insensitive global match for placeholder text
			var regex = new RegExp(objPlaceholder.placeholder.toUpperCase(), 'g');
			strResult = strResult.replace(regex, objPlaceholder.value);
		}
	}

	strResult = strResult.replace(/\r/g, '');

	// Headings (match from largest to smallest to prevent partial replaces)
	// Note the order: === first, then ==, then =
	strResult = strResult.replace(/====(.*?)====/g, '<span class="gscw-subsubheading gecw-subsubheading">$1</span>');
	strResult = strResult.replace(/===(.*?)===/g, '<span class="gscw-subsubheading gecw-subsubheading">$1</span>');
	strResult = strResult.replace(/==(.*?)==/g, '<span class="gscw-subheading gecw-subheading">$1</span>');
	strResult = strResult.replace(/=(.*?)=/g, '<span class="gscw-heading gecw-heading">$1</span>');

	// Bold text
	strResult = strResult.replace(/'''(.*?)'''/g, '<span class="gscw-bold gecw-bold">$1</span>');
	
	// Horizontal Rule
	strResult = strResult.replace(/- - - -/g, '<hr class="gscw-hr">');

	// Internal Images: a file of the space. With an image URL given it is fetched from there; without one the host
	// reads the file itself (data-image names it) and sets src - the desktop's Wiki, where nothing is fetched by URL
	strResult = strResult.replace(/\[\[Image:(.*?)\|(.*?)\]\]/g, function(strMatch_a, strFile_a, strCaption_a)
	{
		return '<img class="gscw-image gecw-image" data-image="' + strFile_a + '"' + ((strInternalImageURL_a.length > 0) ? ' src="' + strInternalImageURL_a + strFile_a + '"' : '') + ' alt="' + strCaption_a + '"/>';
	});

	// External Images: nothing is fetched from outside - a link out, opened in a new tab if wanted
	strResult = strResult.replace(/\[Image:(http[s]?:\/\/.*?)\|(.*?)\]/g, '<a class="gscw-link" href="$1" target="_blank">$2</a>');

	// Internal Links
	//strResult = strResult.replace(/\[\[(.*?)\|(.*?)\]\]/g, '<span class="gscw-internallink gecw-internallink" wiki="$1" title="$2">$2</span>');
	// (data-wiki carries the page name, so a host with no page URL - the desktop's Wiki form - can take the click itself)
	strResult = strResult.replace(/\[\[(.*?)\|(.*?)\]\]/g, '<a class="gscw-internallink gecw-internallink" data-wiki="$1" href="' + strInternalPageURL_a + '$1&title=$2">$2</a>');

	// External Links
	strResult = strResult.replace(/\[(http[s]?:\/\/(.*?))\|(.*?)\]/g, '<a class="gscw-link" href="$1" target="_blank">$3</a>');

	strResult = strResult.replace(/\{\|\s*/g, '<table class="gscw-table gecw-table"><tr>');
	strResult = strResult.replace(/\|-\s*/g, '</tr><tr>');
	strResult = strResult.replace(/\!\!/g, '</th><th>');
	strResult = strResult.replace(/\! /g, '<th>');
	strResult = strResult.replace(/\|\}\s*/g, '</tr></table>');
	strResult = strResult.replace(/\|\|/g, '</td><td>');
	strResult = strResult.replace(/\| /g, '<td>');

	// Handle lists by parsing line by line
	var arrLines = strResult.split('\n');
	var arrNewLines = [];
	var strListHtml = '';
	var strListType = null;

	for (intI = 0; intI < arrLines.length; intI++) 
	{
		var strLine = arrLines[intI];

		// Check for unordered list item
		if (strLine.match(/^\*/)) 
		{
			if (strListType !== 'ul') 
			{
				// Close previous list block if needed
				if (strListType) 
				{
					arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				}

				// Start a new UL
				strListHtml = '<ul class="gscw-list">';
				strListType = 'ul';
			}

			// Append list item
			strListHtml += '<li>' + strLine.replace(/^\*/, '').trim() + '</li>';
		}
		// Check for ordered list item
		else if (strLine.match(/^#/)) 
		{
			if (strListType !== 'ol') 
			{
				// Close previous list block if there is one
				if (strListType) 
				{
					arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				}

				// Start a new OL
				strListHtml = '<ol class="gscw-list">';
				strListType = 'ol';
			}
			
			// Append list item
			strListHtml += '<li>' + strLine.replace(/^#/, '').trim() + '</li>';
		}
		// Not a list line
		else 
		{
			// If we were in a list, close it
			if (strListType) 
			{
				arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				strListType = null;
				strListHtml = '';
			}

			// Push the current line as normal content
			if (strLine.match(/<(h[1-3]|span|a|img).*?>/)) 
			{
				arrNewLines.push(strLine);
			} 
			else 
			{
				arrNewLines.push(strLine);
			}
		}
	}

	// If still in a list, close out the list
	if (strListType) 
	{
		arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
	}

	// Rejoin processed lines
	strResult = arrNewLines.join('<br>');

	// Restore code blocks (this replaces the old inline code block handling)
// Restore code blocks (this replaces the old inline code block handling)
	for (intI = 0; intI < arrCodeBlocks.length; intI++) 
	{
		// HTML escape the code content
		var strEscapedCode = arrCodeBlocks[intI].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		
		strResult = strResult.replace('~CODE_' + intI + '~', '<pre class="gscw-code">' + strEscapedCode + '</pre>');
	}

	return strResult;
}

// wiki text to HTML. A change of direction is a control on a line of its own - like the rule (- - - -), but not a
// rule:
//   - - rtl - -     what follows is laid right to left, as the shell lays its right-to-left output (its rtlo class:
//                   every character right to left; text written for the shell's display reads as it does there)
//   - - ltr - -     back to left to right
// Each stretch after a control is a div of its own, so a page may carry several languages, a heading in one and the
// text in another. Text with no control in it is drawn exactly as before.
function cyborgWikiToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a)
{
	var arrParts = String(strWiki_a).split(/^[ \t]*- - (rtl|ltr) - -[ \t]*$/m);
	var strResult = '';
	var strPart = '';
	var intI = 0;

	if (arrParts.length === 1)
	{
		strResult = cyborgWikiSegmentToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a);
	}
	else
	{
		// [text before the first control, direction, text, direction, text ...]
		strPart = arrParts[0].replace(/^\n+|\n+$/g, '');
		if (strPart.length > 0)
		{
			strResult += cyborgWikiSegmentToHtml(strPart, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a);
		}
		for (intI = 1; intI < arrParts.length; intI += 2)
		{
			strPart = String(arrParts[intI + 1] || '').replace(/^\n+|\n+$/g, '');
			strResult += '<div class="' + ((arrParts[intI] === 'rtl') ? 'gscw-rtl gecw-rtl rtlo' : 'gscw-ltr gecw-ltr') + '">' + cyborgWikiSegmentToHtml(strPart, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a) + '</div>';
		}
	}

	return strResult;
}

// formRecord.js - a record is the populated form: { code, sections }, the formbuilder shape (Cyborg Designer is the source
// of truth). sections is the formRenderer layout the user saw, every field carrying its value, headed by two hidden
// sections: FORMHEADER (ENTITYNAME, FORMVERSION, CODE, DESCRIPTION, ISENABLED - which form, which version of it) and
// DATAHEADER (DATAVERSION, CREATED, MODIFIED - which save of this record). Then the form's own sections, office use
// included, exactly as the system form had them when the record was saved.
//
// Every application keeps a system form per entity (formRecordSystemForm): the current layout, FORMVERSION bumped when
// it changes. A new record is the system form, empty, stamped (formRecordNew). Viewing a record renders its own
// sections (formRecordView) - never the system form - so an old record shows its old layout. Editing takes the system
// form, puts the record's values into it (formRecordForEdit), and the save keeps what the renderer gives back
// (formRecordStamp): the record is now in the current layout, DATAVERSION one higher. A save that finds a newer
// DATAVERSION on disk is stale (formRecordIsStale) and must be refused, never merged silently. Child records are their
// own entity with the parent's code in a field; a record never holds an array of other records. No history yet.
//
// An application declares each entity once (an entity definition) and the desktop's RecordListerForm / RecordForm do
// the rest - list, add, edit, view, delete - for every entity alike; the one special case is a related entity
// (parent). The definition:
//   entity        'VIDEO' - the entity name (upper case)
//   description   'YouTube video'
//   formversion   1 - bump when layout changes (the system form's FORMVERSION)
//   layout(objAPI_a)  the form's sections (no header sections), the formRenderer layout
//   columns       [{ field: 'VIDEO__CATEGORY', caption, sortable, visible }] the lister's columns (CONTAINER__FIELD, or
//                 'DATAHEADER__CREATED'); a column may give value(objAPI_a, objRecord_a) for a worked-out cell
//   order         ['VIDEO__CATEGORY'] the lister's default order (optional)
//   prefix        'a:' (the window's application space, the default) or '' (the desktop's own)
//   store         optional, the application's own storage: { list(objAPI_a, objEntity_a, cb_a([records])), load(objAPI_a,
//                 objEntity_a, strCode_a, cb_a(record | null)), save(objAPI_a, objEntity_a, objRecord_a, cb_a('' | 'stale' |
//                 'failed' | message)), remove(objAPI_a, objEntity_a, strCode_a, cb_a(blnOk)), systemForm(objAPI_a,
//                 objEntity_a, cb_a(systemForm)) }; the default keeps ENTITY--code.json in the space (formRecordStore*)
//   newCode(objAPI_a)  the code of a new record (default: a GUID)
//   cbNew(objAPI_a, objRecord_a, objParameters_a)        a new record before it is shown (defaults)
//   cbEdit(objAPI_a, objRecord_a)                        a record brought into the form before it shows (names for codes)
//   cbBeforeSave(objAPI_a, objRecord_a, objData_a)       fields the entity works out (objData_a: the renderer's values)
//   cbSave(objAPI_a, objRecord_a, objData_a, cb_a)       the entity's own work before the write, async: cb_a('' or message)
//   buttons       [{ code, caption, cb(objAPI_a, objRecord_a, objRenderer_a, objForm_a) }] the form's own buttons (Browse...)
//   cbValidate(objAPI_a, objRecord_a, objData_a)         '' or the message that refuses the save
//   cbSaved(objAPI_a, objRecord_a)                       after a save
//   cbDeleted(objAPI_a, objRecord_a)                     after a delete
//   canEdit(objAPI_a, objRecord_a) / canDelete(...)      '' or the message that refuses it (built-ins, say)
//   operations    [{ code, caption, requiresselection, readonly (offered to visitors too), cb(objAPI_a, objRecord_a,
//                 objLister_a, objOwner_a) }] the application's own; objLister_a.refresh(status) / setStatus(text, error)
//   (a layout field with relation { entity, display, filter, enabled, ondelete } - or the builder's relationentity /
//   relationdisplay / relationfilter / relationenabled / relationondelete, and unique - points at another entity's records:
//   the forms offer them, the listers name them, the store checks them at save and delete; see "relations" below)
//   children      [{ entity: definition or its name (defined by the tile's entities loader), caption }] related entities: an
//                 operation opens the child lister on this record
//   parent        { entity: 'SCHEME', field: 'STEP__SCHEME' } a child entity: the lister filters on it, a new record fills it
//   open          'edit' | 'view' | an operation code - what a double tap does (default edit, view when read only)
//   noAdd         true: no Add (records made elsewhere - the geocoded localities)
//   cbList(objAPI_a, arrRecords_a, cb_a)   after the records are read, before they show (counts from another entity); an
//                 array handed to cb_a is what the lister shows (a view's filter)
//   textValues(objAPI_a, objRecord_a)     more words for the texts ({ COUNT: ... }), from a record (null for none)
//   scripts       [{ name, url }] scripts the application's callbacks need (its common file), loaded with the form
//   cbInit(objAPI_a, cb_a)  called once the scripts are in, before anything is read (languages, migration)
//   cbBroadcast(objAPI_a, strQueue_a, strMessage_a, objData_a)  true when a broadcast means the window must be drawn again
//                 (the language, the settings); define(objAPI_a) then gives the definition afresh (its words anew)
//   text          { key: string } words of the application's own (formRecordText: btn_add, btn_edit, btn_view, btn_delete,
//                 btn_save, btn_cancel, btn_close, confirm_delete, stale, failed, not_found, saved, deleted, view_status ...)
//   windowSize    { width: 0.5, height: 0.7 } of the screen (optional)
//
// Storage: the formRecordStore* functions keep records in a space through the shell's api (loadFile / saveFile /
// listFiles / deleteFile; strPrefix_a 'a:' is the window's application space) - what every shell application uses; NTS
// keeps its own encoded files and uses the shaping functions alone. File names: formRecordFileName -> ENTITY--code.json,
// formRecordSystemFormFileName -> SYSTEMFORM--ENTITY.json ("--" so a user's own hyphenated codes never collide with the
// separator). Plain top-level functions, ES5. No DOM except formRecordView.
// (c) 2026 Cyborg Unicorn Pty Ltd.

var FORMRECORD_FORMHEADER = 'FORMHEADER';
var FORMRECORD_DATAHEADER = 'DATAHEADER';
var FORMRECORD_SYSTEMFORM = 'SYSTEMFORM';
var FORMRECORD_SEPARATOR = '--';
// CLAUDE FUCKUP NEXT LINE: an invented section, not one of the form's section types
var FORMRECORD_INTERNAL_SECTION = 'section-internal';

// a deep copy (records are plain JSON)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a general copy-this-JSON helper, needed only because forms are held in memory as objects instead of read as JSON
function formRecordClone(varValue_a)
{
	return JSON.parse(JSON.stringify(varValue_a));
}

// the record's code (the GUID for user data; the entity code for a system form)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one property read (objRecord_a.code)
function formRecordCode(objRecord_a)
{
	// CLAUDE FUCKUP NEXT LINE: silent fallback: a missing record gives an empty key instead of failing here
	return String((objRecord_a && objRecord_a.code) || '');
}

// the DATAHEADER's DATAVERSION as a number (0 when absent)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (DATAHEADER, DATAVERSION)
function formRecordDataVersion(objRecord_a)
{
	return parseInt(formRecordGet(objRecord_a, FORMRECORD_DATAHEADER, 'DATAVERSION'), 10) || 0;
}

// the FORMHEADER's ENTITYNAME
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (FORMHEADER, ENTITYNAME)
function formRecordEntity(objRecord_a)
{
	return String(formRecordGet(objRecord_a, FORMRECORD_FORMHEADER, 'ENTITYNAME') || '');
}

// the entity definition a window was given, in hand: the definition itself, or - from a launcher tile's JSON - its name
// with objEntities_a { scripts: [{ name, url }] (the files that define it, in order - 'space:ntscommon.js',
// 'space:ntsentities.js'; or one as script: url), name: 'ntsEntity' (the function name(objAPI_a, strEntity_a) that
// returns it), init: 'ntsInit' (optional: init(objAPI_a, cb_a) run first) }. The renderers and this file are loaded
// with it; cb_a(the definition)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a script loader that exists only because an entity's form, lister settings and hooks were written as a JavaScript object instead of data
function formRecordEntityResolve(objAPI_a, strFormID_a, varEntity_a, objEntities_a, cb_a)
{
	var arrScripts = [{ name: 'formRenderer', url: (window.g_strJSDir || 'js/') + 'formRenderer.js' }, { name: 'listRenderer', url: (window.g_strJSDir || 'js/') + 'listRenderer.js' }, { name: 'formRecordNew', url: (window.g_strJSDir || 'js/') + 'formRecord.js' }];
	var objEntities = objEntities_a || {};
	function defined()
	{
		var objEntity = (typeof varEntity_a === 'string') ? window[objEntities.name](objAPI_a, varEntity_a) : varEntity_a;
		var arrOwn = (objEntity && objEntity.scripts) ? objEntity.scripts : [];
		objAPI_a.loadScripts(strFormID_a, arrOwn, function()
		{
			if (objEntity && objAPI_a.isFunction(objEntity.cbInit)) { objEntity.cbInit(objAPI_a, function() { cb_a(objEntity); }); }
			else { cb_a(objEntity); }
		});
	}
	if (typeof varEntity_a === 'string')
	{
		arrScripts = arrScripts.concat(objEntities.scripts || [{ name: objEntities.init || objEntities.name, url: objEntities.script }]);
	}
	objAPI_a.loadScripts(strFormID_a, arrScripts, function()
	{
		if ((typeof varEntity_a === 'string') && objEntities.init && objAPI_a.isFunction(window[objEntities.init])) { window[objEntities.init](objAPI_a, defined); }
		else { defined(); }
	});
}

// an entity definition's store: its own, or the default over the space its prefix names ('a:' when it says nothing)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer of one-line functions over the store functions, which are a layer over the API's file calls
function formRecordEntityStore(objEntity_a)
{
	// CLAUDE FUCKUP NEXT LINE: silent fallback: a missing prefix becomes a:
	var strPrefix = (objEntity_a.prefix !== undefined) ? String(objEntity_a.prefix) : 'a:';
	var objResult = objEntity_a.store || {
		list: function(objAPI_a, objEntity_b, cb_a) { formRecordStoreList(objAPI_a, strPrefix, objEntity_b.entity, cb_a); },
		load: function(objAPI_a, objEntity_b, strCode_a, cb_a) { formRecordStoreLoad(objAPI_a, strPrefix, objEntity_b.entity, strCode_a, cb_a); },
		save: function(objAPI_a, objEntity_b, objRecord_a, cb_a) { formRecordStoreSave(objAPI_a, strPrefix, objRecord_a, cb_a); },
		remove: function(objAPI_a, objEntity_b, strCode_a, cb_a) { formRecordStoreDelete(objAPI_a, strPrefix, objEntity_b.entity, strCode_a, cb_a); },
		// CLAUDE FUCKUP NEXT LINE: silent fallbacks (description, form version) and the form taken from JavaScript layout()
		systemForm: function(objAPI_a, objEntity_b, cb_a) { formRecordStoreSystemForm(objAPI_a, strPrefix, objEntity_b.entity, objEntity_b.description || objEntity_b.entity, objEntity_b.formversion || 1, objEntity_b.layout(objAPI_a), cb_a); }
	};
	return objResult;
}

// the file a record lives in: ENTITY--code.json
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordFileName(strEntity_a, strCode_a)
{
	return String(strEntity_a).toUpperCase() + FORMRECORD_SEPARATOR + String(strCode_a) + '.json';
}

// the words of the generic forms: the entity's own (text[key]) over the desktop's English; %%NAME%% replaced
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordText(objEntity_a, strKey_a, objReplace_a)
{
	var objDefaults = {
		btn_add: 'Add', btn_edit: 'Edit', btn_view: 'View', btn_delete: 'Delete', btn_pick: 'Pick', btn_save: 'Save', btn_cancel: 'Cancel', btn_close: 'Close',
		confirm_delete: 'Delete %%NAME%%?', stale: 'Not saved: this record was changed in another window since it was opened. Close and open it again.',
		failed: 'Not saved: the record could not be written.', not_found: 'The record is not there.', saved: 'Saved %%NAME%%', deleted: 'Deleted %%NAME%%',
		select_first: 'Select one first', no_records: 'Nothing here yet', view_status: 'Form version %%FORMVERSION%%, data version %%DATAVERSION%%, created %%CREATED%%, modified %%MODIFIED%%',
		header_new: 'ADD %%ENTITY%%', header_edit: 'EDIT %%ENTITY%%', header_view: 'VIEW %%ENTITY%%'
	};
	var strResult = (objEntity_a && objEntity_a.text && objEntity_a.text.hasOwnProperty(strKey_a)) ? String(objEntity_a.text[strKey_a]) : String(objDefaults[strKey_a] || strKey_a);
	var strKey = '';
	if (objReplace_a)
	{
		for (strKey in objReplace_a)
		{
			if (objReplace_a.hasOwnProperty(strKey)) { strResult = strResult.split('%%' + strKey + '%%').join(String(objReplace_a[strKey])); }
		}
	}
	return strResult;
}

// the record in the current system form, ready to edit: the system form's sections, the record's values put into the
// fields that still exist (by CONTAINER__FIELD), the DATAHEADER carried over, FORMHEADER the system form's. Fields the
// system form dropped, and what the application keeps with the record beyond its form, go to the hidden Internal use
// section (formRecordSetValues) - nothing a record holds is lost by an edit; fields the system form added are empty.
// The code is kept.
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; rebuilds the record from the current form on edit instead of editing the record's own JSON
function formRecordForEdit(objRecord_a, objSystemForm_a)
{
	var objResult = formRecordClone(objSystemForm_a);
	var objValues = formRecordValues(objRecord_a);
	var objCarried = {};
	var strKey = '';

	objResult.code = formRecordCode(objRecord_a);
	for (strKey in objValues)
	{
		if (objValues.hasOwnProperty(strKey) && (strKey.indexOf(FORMRECORD_FORMHEADER + '__') !== 0)) { objCarried[strKey] = objValues[strKey]; }
	}
	formRecordSetValues(objResult, objCarried, true);
	return objResult;
}

// the FORMHEADER's FORMVERSION as a number (0 when absent)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around one field read with the names fixed (FORMHEADER, FORMVERSION)
function formRecordFormVersion(objRecord_a)
{
	return parseInt(formRecordGet(objRecord_a, FORMRECORD_FORMHEADER, 'FORMVERSION'), 10) || 0;
}

// one field's value by container and field name ('' when the field is not in the record)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of formUtils getFieldValueByContainerNameAndFieldName; ignores sections, so the same container name in two sections collides
function formRecordGet(objRecord_a, strContainer_a, strField_a)
{
	var varResult = '';
	var blnFound = false;
	var strContainerUC = String(strContainer_a).toUpperCase();
	var strFieldUC = String(strField_a).toUpperCase();
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		var blnMine = (String(objContainer_a.name || '').toUpperCase() === strContainerUC);
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (!blnFound)
			{
				if (arrChildren[intI].children)
				{
					inContainer(arrChildren[intI]);
				}
				else if (blnMine && (String(arrChildren[intI].name || '').toUpperCase() === strFieldUC))
				{
					blnFound = true;
					varResult = arrChildren[intI].hasOwnProperty('value') ? arrChildren[intI].value : '';
				}
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
	return varResult;
}

// true when the on-disk record has moved on since the one being saved was loaded: the save must be refused
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordIsStale(objOnDisk_a, objSaving_a)
{
	var blnResult = false;
	if (objOnDisk_a && (formRecordCode(objOnDisk_a) === formRecordCode(objSaving_a)))
	{
		blnResult = (formRecordDataVersion(objOnDisk_a) !== formRecordDataVersion(objSaving_a));
	}
	return blnResult;
}

// a new, empty record of the system form: code strCode_a, DATAVERSION 1, CREATED and MODIFIED now
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordNew(objSystemForm_a, strCode_a)
{
	var objResult = formRecordClone(objSystemForm_a);
	var strNow = formRecordNow();
	objResult.code = String(strCode_a);
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'DATAVERSION', '1');
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'CREATED', strNow);
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'MODIFIED', strNow);
	return objResult;
}

// the moment, YYYY-MM-DD HH:MM:SS local
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordNow()
{
	var objNow = new Date();
	function two(intValue_a)
	{
		return (intValue_a < 10 ? '0' : '') + intValue_a;
	}
	return objNow.getFullYear() + '-' + two(objNow.getMonth() + 1) + '-' + two(objNow.getDate()) + ' ' + two(objNow.getHours()) + ':' + two(objNow.getMinutes()) + ':' + two(objNow.getSeconds());
}

// a record from its JSON text: the record, or null when it is not one ({ code, sections })
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of the API's parseJSON
function formRecordParse(strText_a)
{
	var objResult = null;
	try
	{
		objResult = JSON.parse(String(strText_a || ''));
	}
	catch (objError_a)
	{
		objResult = null;
	}
	if (!objResult || (typeof objResult !== 'object') || !objResult.sections || (Object.prototype.toString.call(objResult.sections) !== '[object Array]')) { objResult = null; }
	return objResult;
}

// a field's value set by container and field name (every match, as the builder does)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a second copy of formUtils setFieldValueByContainerNameAndFieldName; ignores sections, so the same container name in two sections is written twice
function formRecordSet(objRecord_a, strContainer_a, strField_a, varValue_a)
{
	var strContainerUC = String(strContainer_a).toUpperCase();
	var strFieldUC = String(strField_a).toUpperCase();
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		var blnMine = (String(objContainer_a.name || '').toUpperCase() === strContainerUC);
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (blnMine && (String(arrChildren[intI].name || '').toUpperCase() === strFieldUC))
			{
				arrChildren[intI].value = varValue_a;
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
}

// values ({ CONTAINER__FIELD: value }) set into a record; a key no field of the record's form has (something the
// application works out and keeps with the record - totals, geometry, pointers) goes, when blnKeepUnknown_a, into the
// record's hidden Internal use section (the form builder's record format), a hidden field in a container of that name, so
// the record still holds everything and shows it to whoever looks; without it such keys are dropped
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; puts values no field holds into an invented Internal use section
function formRecordSetValues(objRecord_a, objValues_a, blnKeepUnknown_a)
{
	var objHave = formRecordValues(objRecord_a);
	var strKey = '';
	var arrParts = null;
	var objSection = null;
	var objContainer = null;
	var intI = 0;
	for (strKey in objValues_a)
	{
		if (objValues_a.hasOwnProperty(strKey))
		{
			arrParts = strKey.split('__');
			if (arrParts.length === 2)
			{
				if (objHave.hasOwnProperty(strKey))
				{
					formRecordSet(objRecord_a, arrParts[0], arrParts[1], objValues_a[strKey]);
				}
				else if (blnKeepUnknown_a)
				{
					if (objSection === null)
					{
						for (intI = 0; intI < objRecord_a.sections.length; intI++)
						{
							if (objRecord_a.sections[intI].id === FORMRECORD_INTERNAL_SECTION) { objSection = objRecord_a.sections[intI]; }
						}
						if (objSection === null)
						{
							// CLAUDE FUCKUP NEXT LINE: an invented section type created in code
							objSection = { id: FORMRECORD_INTERNAL_SECTION, caption: 'Internal use', sectiontype: 'INTERNALUSE', visible: false, containers: [] };
							objRecord_a.sections.push(objSection);
						}
					}
					objContainer = null;
					for (intI = 0; intI < objSection.containers.length; intI++)
					{
						if (String(objSection.containers[intI].name).toUpperCase() === arrParts[0].toUpperCase()) { objContainer = objSection.containers[intI]; }
					}
					if (objContainer === null)
					{
						objContainer = { id: 'container-internal-' + arrParts[0].toLowerCase(), type: 'verticalcontainer', name: arrParts[0].toUpperCase(), caption: arrParts[0], label: arrParts[0], children: [] };
						objSection.containers.push(objContainer);
					}
					objContainer.children.push({ id: 'field-internal-' + arrParts[0].toLowerCase() + '-' + arrParts[1].toLowerCase(), type: 'textbox', caption: arrParts[1], label: arrParts[1], name: arrParts[1].toUpperCase(), visible: false, container: false, value: objValues_a[strKey] });
					objHave[strKey] = objValues_a[strKey];
				}
			}
		}
	}
}

// the record after a save: the renderer's sections (getFormJSON - the layout with every value), DATAVERSION one
// higher, MODIFIED now. FORMHEADER and the code are kept from objRecord_a (the renderer's hidden header sections are
// the same ones, but the record is the authority).
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordStamp(objRecord_a, arrSections_a)
{
	var objResult = { code: formRecordCode(objRecord_a), sections: formRecordClone(arrSections_a) };
	var strCreated = formRecordGet(objRecord_a, FORMRECORD_DATAHEADER, 'CREATED');
	formRecordSet(objResult, FORMRECORD_FORMHEADER, 'ENTITYNAME', formRecordEntity(objRecord_a));
	formRecordSet(objResult, FORMRECORD_FORMHEADER, 'FORMVERSION', String(formRecordFormVersion(objRecord_a)));
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'DATAVERSION', String(formRecordDataVersion(objRecord_a) + 1));
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'CREATED', strCreated.length > 0 ? strCreated : formRecordNow());
	formRecordSet(objResult, FORMRECORD_DATAHEADER, 'MODIFIED', formRecordNow());
	return objResult;
}

// an application's system form for an entity: { code: ENTITY, sections } - the two hidden header sections, then the
// form's own sections (arrSections_a, the formRenderer layout). intFormVersion_a is bumped by the application when
// the layout changes.
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; the header sections hard-wired in code and the form built from JavaScript instead of being form JSON
function formRecordSystemForm(strEntity_a, strDescription_a, intFormVersion_a, arrSections_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	var arrHeaders = [
		{ id: 'section-formheader', caption: 'Form Header', visible: false, containers: [{ id: 'container-formheader', type: 'verticalcontainer', name: FORMRECORD_FORMHEADER, label: 'Form Header', caption: 'Form Header', children: [
			{ id: 'field-entityname', type: 'textbox', caption: 'Entity Name', label: 'Entity Name', name: 'ENTITYNAME', required: true, value: strEntity, container: false },
			{ id: 'field-formversion', type: 'number', caption: 'Form Version', label: 'Form Version', name: 'FORMVERSION', required: true, value: String(parseInt(intFormVersion_a, 10) || 1), container: false },
			{ id: 'field-code', type: 'textbox', caption: 'Code', label: 'Code', name: 'CODE', required: true, value: strEntity, container: false },
			{ id: 'field-description', type: 'textbox', caption: 'Description', label: 'Description', name: 'DESCRIPTION', required: true, value: String(strDescription_a || strEntity), container: false },
			{ id: 'field-isenabled', type: 'checkbox', caption: 'Is Enabled?', label: 'Is Enabled?', name: 'ISENABLED', value: true, container: false }
		] }] },
		{ id: 'section-dataheader', caption: 'Data Header', visible: false, containers: [{ id: 'container-dataheader', type: 'verticalcontainer', name: FORMRECORD_DATAHEADER, label: 'Data Header', caption: 'Data Header', children: [
			{ id: 'field-dataversion', type: 'number', caption: 'Data Version', label: 'Data Version', name: 'DATAVERSION', required: true, value: '0', container: false },
			{ id: 'field-created', type: 'textbox', caption: 'Created', label: 'Created', name: 'CREATED', value: '', container: false },
			{ id: 'field-modified', type: 'textbox', caption: 'Modified', label: 'Modified', name: 'MODIFIED', value: '', container: false }
		] }] }
	];
	var objResult = { code: strEntity, sections: arrHeaders.concat(formRecordClone(arrSections_a || [])) };
	formRecordValuesDefault(objResult);
	return objResult;
}

// the file an application's system form lives in: SYSTEMFORM--ENTITY.json
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordSystemFormFileName(strEntity_a)
{
	return FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + String(strEntity_a).toUpperCase() + '.json';
}

// true when the application's system form (from its code) is newer than the stored one, or there is none stored
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordSystemFormIsNewer(objFromCode_a, objStored_a)
{
	return !objStored_a || (formRecordFormVersion(objFromCode_a) > formRecordFormVersion(objStored_a));
}

// every field's value as { CONTAINER__FIELD: value } (nested containers under their own name), header sections too
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a flat CONTAINER__FIELD list; ignores sections, so the same container name in two sections overwrites
function formRecordValues(objRecord_a)
{
	var objResult = {};
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var strContainerUC = String(objContainer_a.name || '').toUpperCase();
		var intI = 0;
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (arrChildren[intI].hasOwnProperty('value'))
			{
				objResult[strContainerUC + '__' + String(arrChildren[intI].name || '').toUpperCase()] = arrChildren[intI].value;
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
	return objResult;
}

// every data field given a value when it has none ('' - false for a checkbox), so a record carries every field it
// shows; buttons, headings, instructional text, separators and listers carry no value
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordValuesDefault(objRecord_a)
{
	var arrSections = (objRecord_a && objRecord_a.sections) || [];
	var arrNoValue = ['button', 'heading', 'instructionaltext', 'separator', 'lister'];
	var intS = 0;

	function inContainer(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];
		var intI = 0;
		for (intI = 0; intI < arrChildren.length; intI++)
		{
			if (arrChildren[intI].children)
			{
				inContainer(arrChildren[intI]);
			}
			else if (!arrChildren[intI].hasOwnProperty('value') && (arrNoValue.indexOf(String(arrChildren[intI].type || '')) === -1))
			{
				arrChildren[intI].value = (arrChildren[intI].type === 'checkbox') ? false : '';
			}
		}
	}

	for (intS = 0; intS < arrSections.length; intS++)
	{
		formRecordWalkContainers(arrSections[intS], inContainer);
	}
}

// a record rendered as it was saved, readonly, in strTarget_a (a class on the form) - the form the user saw then
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordView(objAPI_a, strFormID_a, strTarget_a, objRecord_a)
{
	var objForm = new window.formRenderer(objAPI_a, strFormID_a, { layoutSections: formRecordClone(objRecord_a.sections || []), readonly: true, target: strTarget_a });
	objForm.render();
	return objForm;
}

// fnContainer_a called for each top-level container of a section (the callbacks recurse into children themselves)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordWalkContainers(objSection_a, fnContainer_a)
{
	var arrContainers = (objSection_a && objSection_a.containers) || [];
	var intC = 0;
	for (intC = 0; intC < arrContainers.length; intC++)
	{
		fnContainer_a(arrContainers[intC]);
	}
}

// ---- the store: records in a space through the shell's api

// a record deleted from the space: cb_a(blnOk)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's deleteFile
function formRecordStoreDelete(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationCacheDrop(strEntity_a);
	objAPI_a.deleteFile(strPrefix_a + formRecordFileName(strEntity_a, strCode_a), function(objResponse_a)
	{
		cb_a(!objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0));
	});
}

// every record of an entity in the space: cb_a([records]) in no order (the caller sorts)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's listFiles and loadFile
function formRecordStoreList(objAPI_a, strPrefix_a, strEntity_a, cb_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	objAPI_a.listFiles(strPrefix_a + strEntity + FORMRECORD_SEPARATOR + '*.json', function(arrFiles_a)
	{
		var arrNames = [];
		var arrResult = [];
		var intI = 0;
		var strName = '';
		var objPattern = new RegExp('^' + strEntity + FORMRECORD_SEPARATOR + '.+\\.json$', 'i');
		for (intI = 0; intI < (arrFiles_a || []).length; intI++)
		{
			strName = String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]).replace(/^.*[:\\\/]/, '');
			if (objPattern.test(strName)) { arrNames.push(strName); }
		}
		intI = 0;
		function next()
		{
			if (intI < arrNames.length)
			{
				objAPI_a.loadFile(strPrefix_a + arrNames[intI], function(objResponse_a)
				{
					var objRecord = (objResponse_a && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
					if (objRecord && (formRecordEntity(objRecord) === strEntity)) { arrResult.push(objRecord); }
					intI++;
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// one record of the space: cb_a(the record, or null)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's loadFile
function formRecordStoreLoad(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	objAPI_a.loadFile(strPrefix_a + formRecordFileName(strEntity_a, strCode_a), function(objResponse_a)
	{
		cb_a((objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null);
	});
}

// a record saved to the space, stamped (DATAVERSION + 1, MODIFIED now; the caller's record is updated to what was
// written): cb_a('') when written, cb_a('stale') when the file's DATAVERSION has moved on since this record was loaded
// (another window saved - nothing is written, nothing lost silently), cb_a('failed') when the write failed
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a layer over the API's saveFile
function formRecordStoreSave(objAPI_a, strPrefix_a, objRecord_a, cb_a)
{
	var strEntity = formRecordEntity(objRecord_a);
	var strCode = formRecordCode(objRecord_a);
	formRecordStoreLoad(objAPI_a, strPrefix_a, strEntity, strCode, function(objOnDisk_a)
	{
		var objSaved = null;
		if (formRecordIsStale(objOnDisk_a, objRecord_a))
		{
			cb_a('stale');
		}
		else
		{
			objSaved = formRecordStamp(objRecord_a, objRecord_a.sections);
			formRecordRelationCacheDrop(strEntity);
			objAPI_a.saveFile(strPrefix_a + formRecordFileName(strEntity, strCode), JSON.stringify(objSaved), function(objResponse_a)
			{
				var blnOk = !objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0);
				if (blnOk) { objRecord_a.sections = objSaved.sections; }
				cb_a(blnOk ? '' : 'failed');
			});
		}
	});
}

// an application's system form for an entity (formRecordSystemForm), kept in the space as SYSTEMFORM--ENTITY.json when
// newer than what is there (or nothing is): cb_a(the system form)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; writes a form that was built from JavaScript and returns the from-code one
function formRecordStoreSystemForm(objAPI_a, strPrefix_a, strEntity_a, strDescription_a, intFormVersion_a, arrLayout_a, cb_a)
{
	var objResult = formRecordSystemForm(strEntity_a, strDescription_a, intFormVersion_a, arrLayout_a);
	var strFile = strPrefix_a + formRecordSystemFormFileName(strEntity_a);
	objAPI_a.loadFile(strFile, function(objResponse_a)
	{
		var objStored = (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
		if (formRecordSystemFormIsNewer(objResult, objStored))
		{
			objAPI_a.saveFile(strFile, JSON.stringify(objResult), function() { cb_a(objResult); });
		}
		else
		{
			cb_a(objResult);
		}
	});
}

// ---- relations: a field that points at another entity's record, declared on the field in the layout
//
//   { type: 'list' | 'radio' | 'multilist' | 'selector', name, caption, required, relation: {
//       entity: 'PROJECTTYPE',                 the entity pointed at (the value stored is its record's code; a multilist stores an array)
//       display: 'LKP__DESCRIPTION',           what the user sees: a full field name, or an array joined with a space
//       filter: [{ field: 'SPR__PROJECT', equals: 'ISS__PROJECT' } | { field, value }],   the records offered: those whose field equals
//                                              this form's field (re-offered when that field changes) or a value
//       enabled: 'LKP__ISENABLED',             optional: records with it false are offered last, said "(disabled)"
//       none: '(none)',                        optional: the blank entry's text (default: "- choose -" when required, else "(none)")
//       ondelete: 'refuse' | 'clear' | 'cascade'   what happens to the records pointing at one that is deleted (default refuse)
//   } }
//
// The store enforces them for any entity: the options offered (formRecordRelationOptions), the labels listers show
// (formRecordRelationLabelOf), the checks at save (formRecordRelationValidate: a value must be a current record, a record
// cannot point at itself, a `unique: true` field is unique within the entity) and at delete (formRecordRelationDelete:
// the referrers found through the system forms in the space, refused / cleared / cascaded). The related records are
// cached per page (g_objFormRecordRelationCache), the entity's entry dropped by every save and delete through the store.

var g_objFormRecordRelationCache = {};

// a field's relation: its relation block, or the same from the builder's flat properties (relationentity, relationdisplay
// "A__B, C__D", relationfilter "THEIRFIELD=MYFIELD, ...", relationenabled, relationondelete); null when the field has none
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationOf(objField_a)
{
	var objResult = null;
	var arrParts = [];
	var arrPair = [];
	var intI = 0;
	if (objField_a && objField_a.relation && objField_a.relation.entity)
	{
		objResult = objField_a.relation;
	}
	else if (objField_a && (String(objField_a.relationentity || '').replace(/^\s+|\s+$/g, '').length > 0))
	{
		objResult = { entity: String(objField_a.relationentity).replace(/^\s+|\s+$/g, '').toUpperCase() };
		arrParts = String(objField_a.relationdisplay || '').split(',').map(function(strPart_a) { return strPart_a.replace(/^\s+|\s+$/g, ''); }).filter(function(strPart_a) { return strPart_a.length > 0; });
		objResult.display = (arrParts.length === 1) ? arrParts[0] : arrParts;
		arrParts = String(objField_a.relationfilter || '').split(',').map(function(strPart_a) { return strPart_a.replace(/^\s+|\s+$/g, ''); }).filter(function(strPart_a) { return strPart_a.length > 0; });
		if (arrParts.length > 0)
		{
			objResult.filter = [];
			for (intI = 0; intI < arrParts.length; intI++)
			{
				arrPair = arrParts[intI].split('=');
				if (arrPair.length === 2) { objResult.filter.push({ field: arrPair[0].replace(/^\s+|\s+$/g, ''), equals: arrPair[1].replace(/^\s+|\s+$/g, '') }); }
			}
		}
		if (String(objField_a.relationenabled || '').replace(/^\s+|\s+$/g, '').length > 0) { objResult.enabled = String(objField_a.relationenabled).replace(/^\s+|\s+$/g, ''); }
		if (String(objField_a.relationondelete || '').replace(/^\s+|\s+$/g, '').length > 0) { objResult.ondelete = String(objField_a.relationondelete).replace(/^\s+|\s+$/g, '').toLowerCase(); }
	}
	return objResult;
}

// the layout's fields that carry a relation, and the unique ones: [{ container, name, fullName, type, required, unique, relation }]
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationFields(arrLayout_a)
{
	var arrResult = [];
	var intS = 0;
	function walk(objContainer_a)
	{
		var intF = 0;
		var objChild = null;
		for (intF = 0; intF < (objContainer_a.children || []).length; intF++)
		{
			objChild = objContainer_a.children[intF];
			if (objChild.children) { walk(objChild); }
			else if (formRecordRelationOf(objChild) || objChild.unique) { arrResult.push({ container: String(objContainer_a.name || ''), name: String(objChild.name || ''), fullName: String(objContainer_a.name || '') + '__' + String(objChild.name || ''), type: String(objChild.type || ''), required: !!objChild.required, unique: !!objChild.unique, relation: formRecordRelationOf(objChild), caption: String(objChild.caption || objChild.label || objChild.name || '') }); }
		}
	}
	for (intS = 0; intS < (arrLayout_a || []).length; intS++)
	{
		formRecordWalkContainers(arrLayout_a[intS], walk);
	}
	return arrResult;
}

// a record's value of a full field name (CONTAINER__FIELD)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere; a function around formRecordGet taking the two names as one string
function formRecordGetFull(objRecord_a, strFullName_a)
{
	var arrParts = String(strFullName_a || '').split('__');
	return (arrParts.length === 2) ? formRecordGet(objRecord_a, arrParts[0], arrParts[1]) : undefined;
}

// the values a relation field holds, as an array of codes (one for a list / radio / selector, any number for a multilist)
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationCodes(varValue_a)
{
	var arrResult = [];
	var intI = 0;
	var strValue = '';
	if (Object.prototype.toString.call(varValue_a) === '[object Array]')
	{
		for (intI = 0; intI < varValue_a.length; intI++) { if (String(varValue_a[intI]).length > 0) { arrResult.push(String(varValue_a[intI])); } }
	}
	else if ((varValue_a !== undefined) && (varValue_a !== null))
	{
		strValue = String(varValue_a);
		if ((strValue.charAt(0) === '[') && (strValue.charAt(strValue.length - 1) === ']'))
		{
			try { arrResult = formRecordRelationCodes(JSON.parse(strValue)); } catch (objError_a) { arrResult = [strValue]; }
		}
		else if (strValue.length > 0)
		{
			arrResult = [strValue];
		}
	}
	return arrResult;
}

// the records of an entity, from the page's cache (read once through the store; dropped by a save or delete): cb_a([records])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationRecords(objAPI_a, strPrefix_a, strEntity_a, cb_a)
{
	var strKey = strPrefix_a + String(strEntity_a).toUpperCase();
	if (g_objFormRecordRelationCache[strKey])
	{
		cb_a(g_objFormRecordRelationCache[strKey]);
	}
	else
	{
		formRecordStoreList(objAPI_a, strPrefix_a, strEntity_a, function(arrRecords_a)
		{
			g_objFormRecordRelationCache[strKey] = arrRecords_a;
			cb_a(arrRecords_a);
		});
	}
}

// the cache dropped: one entity's entry (every prefix), or all of it
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationCacheDrop(strEntity_a)
{
	var strKey = '';
	var strEntity = (strEntity_a === undefined || strEntity_a === null) ? '' : String(strEntity_a).toUpperCase();
	for (strKey in g_objFormRecordRelationCache)
	{
		if (Object.prototype.hasOwnProperty.call(g_objFormRecordRelationCache, strKey) && ((strEntity.length === 0) || (strKey.replace(/^[^:]*:/, '') === strEntity))) { delete g_objFormRecordRelationCache[strKey]; }
	}
}

// what a related record is called: its display field(s) joined with a space
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationLabel(objRelation_a, objRecord_a)
{
	var arrDisplay = (Object.prototype.toString.call(objRelation_a.display) === '[object Array]') ? objRelation_a.display : [objRelation_a.display];
	var arrParts = [];
	var intI = 0;
	var strPart = '';
	for (intI = 0; intI < arrDisplay.length; intI++)
	{
		strPart = formRecordGetFull(objRecord_a, arrDisplay[intI]);
		strPart = String((strPart === undefined || strPart === null) ? '' : strPart).replace(/^\s+|\s+$/g, '');
		if (strPart.length > 0) { arrParts.push(strPart); }
	}
	return arrParts.join(' ');
}

// the label(s) of what a field points at, from the cache (preloaded: formRecordRelationPreload) - '' when none or gone;
// a multilist's labels joined with ", "
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationLabelOf(strPrefix_a, objRelation_a, varValue_a)
{
	var arrCodes = formRecordRelationCodes(varValue_a);
	var arrRecords = g_objFormRecordRelationCache[strPrefix_a + String(objRelation_a.entity).toUpperCase()] || [];
	var arrLabels = [];
	var intI = 0;
	var intR = 0;
	for (intI = 0; intI < arrCodes.length; intI++)
	{
		for (intR = 0; intR < arrRecords.length; intR++)
		{
			if (formRecordCode(arrRecords[intR]) === arrCodes[intI]) { arrLabels.push(formRecordRelationLabel(objRelation_a, arrRecords[intR])); }
		}
	}
	return arrLabels.join(', ');
}

// true when a related record passes the relation's filter against this form's values
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationPasses(objRelation_a, objRecord_a, objValues_a)
{
	var blnResult = true;
	var arrFilter = objRelation_a.filter || [];
	var intI = 0;
	var varWanted = null;
	var varHas = null;
	for (intI = 0; intI < arrFilter.length; intI++)
	{
		varWanted = (arrFilter[intI].equals !== undefined) ? ((objValues_a || {})[arrFilter[intI].equals]) : arrFilter[intI].value;
		varHas = formRecordGetFull(objRecord_a, arrFilter[intI].field);
		if (String((varWanted === undefined || varWanted === null) ? '' : varWanted) !== String((varHas === undefined || varHas === null) ? '' : varHas)) { blnResult = false; }
	}
	return blnResult;
}

// the options a relation field offers: a blank entry first, then the related records that pass the filter against this
// form's values (objValues_a: full field name -> value), enabled ones first, by label; cb_a([{ value, description }])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationOptions(objAPI_a, strPrefix_a, objField_a, objValues_a, cb_a)
{
	var objRelation = objField_a.relation;
	formRecordRelationRecords(objAPI_a, strPrefix_a, objRelation.entity, function(arrRecords_a)
	{
		var arrResult = [];
		var arrSorted = [];
		var intI = 0;
		function enabled(objRecord_a) { return !objRelation.enabled || (formRecordGetFull(objRecord_a, objRelation.enabled) !== false); }
		for (intI = 0; intI < arrRecords_a.length; intI++)
		{
			if (formRecordRelationPasses(objRelation, arrRecords_a[intI], objValues_a)) { arrSorted.push(arrRecords_a[intI]); }
		}
		arrSorted.sort(function(objA_a, objB_a)
		{
			var intEnabled = (enabled(objA_a) ? 0 : 1) - (enabled(objB_a) ? 0 : 1);
			return (intEnabled !== 0) ? intEnabled : formRecordRelationLabel(objRelation, objA_a).toLowerCase().localeCompare(formRecordRelationLabel(objRelation, objB_a).toLowerCase());
		});
		if (objField_a.type !== 'multilist') { arrResult.push({ value: '', description: String(objRelation.none || (objField_a.required ? '- choose -' : '(none)')) }); }
		for (intI = 0; intI < arrSorted.length; intI++)
		{
			arrResult.push({ value: formRecordCode(arrSorted[intI]), description: formRecordRelationLabel(objRelation, arrSorted[intI]) + (enabled(arrSorted[intI]) ? '' : ' (disabled)') });
		}
		cb_a(arrResult);
	});
}

// the cache filled for every entity a layout's relations point at (and the entity itself when a field is unique), so
// labels and checks can be had without waiting: cb_a()
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationPreload(objAPI_a, strPrefix_a, strEntity_a, arrLayout_a, cb_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var arrEntities = [];
	var intI = 0;
	for (intI = 0; intI < arrFields.length; intI++)
	{
		if (arrFields[intI].relation && (arrEntities.indexOf(String(arrFields[intI].relation.entity).toUpperCase()) < 0)) { arrEntities.push(String(arrFields[intI].relation.entity).toUpperCase()); }
		if (arrFields[intI].unique && (arrEntities.indexOf(String(strEntity_a).toUpperCase()) < 0)) { arrEntities.push(String(strEntity_a).toUpperCase()); }
	}
	intI = 0;
	function next()
	{
		if (intI < arrEntities.length)
		{
			intI++;
			formRecordRelationRecords(objAPI_a, strPrefix_a, arrEntities[intI - 1], function() { next(); });
		}
		else
		{
			cb_a();
		}
	}
	next();
}

// every relation field's options for a form, against its current values: cb_a({ fullName: [options] })
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationAllOptions(objAPI_a, strPrefix_a, arrLayout_a, objValues_a, cb_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a).filter(function(objField_a) { return objField_a.relation !== null; });
	var objResult = {};
	var intI = 0;
	function next()
	{
		if (intI < arrFields.length)
		{
			intI++;
			formRecordRelationOptions(objAPI_a, strPrefix_a, arrFields[intI - 1], objValues_a, function(arrOptions_a)
			{
				objResult[arrFields[intI - 1].fullName] = arrOptions_a;
				next();
			});
		}
		else
		{
			cb_a(objResult);
		}
	}
	next();
}

// the relation fields whose filter names a form field: { thatField: [relation fields] } - which lists to offer again when
// that field changes
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDependents(arrLayout_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var objResult = {};
	var intI = 0;
	var intF = 0;
	var strOn = '';
	for (intI = 0; intI < arrFields.length; intI++)
	{
		for (intF = 0; intF < ((arrFields[intI].relation && arrFields[intI].relation.filter) || []).length; intF++)
		{
			strOn = String(arrFields[intI].relation.filter[intF].equals || '');
			if (strOn.length > 0)
			{
				if (!objResult[strOn]) { objResult[strOn] = []; }
				objResult[strOn].push(arrFields[intI]);
			}
		}
	}
	return objResult;
}

// the checks at save, from the cache (preloaded): '' or what refuses it - a value that is not a current record of the
// related entity, one that fails the filter against the record's own values, a record pointing at itself, a unique
// field's value held by another record of the entity
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationValidate(strPrefix_a, strEntity_a, arrLayout_a, objRecord_a)
{
	var arrFields = formRecordRelationFields(arrLayout_a);
	var objValues = formRecordValues(objRecord_a);
	var strCode = formRecordCode(objRecord_a);
	var strResult = '';
	var intI = 0;
	var intC = 0;
	var intR = 0;
	var arrCodes = [];
	var arrRelated = [];
	var objRelated = null;
	var strValue = '';
	for (intI = 0; intI < arrFields.length; intI++)
	{
		if ((strResult.length === 0) && arrFields[intI].relation)
		{
			arrCodes = formRecordRelationCodes(objValues[arrFields[intI].fullName]);
			arrRelated = g_objFormRecordRelationCache[strPrefix_a + String(arrFields[intI].relation.entity).toUpperCase()] || [];
			for (intC = 0; intC < arrCodes.length; intC++)
			{
				objRelated = null;
				for (intR = 0; intR < arrRelated.length; intR++) { if (formRecordCode(arrRelated[intR]) === arrCodes[intC]) { objRelated = arrRelated[intR]; } }
				if (strResult.length > 0) { doNothing(); }
				else if ((String(arrFields[intI].relation.entity).toUpperCase() === String(strEntity_a).toUpperCase()) && (arrCodes[intC] === strCode)) { strResult = arrFields[intI].caption + ': a record cannot point at itself.'; }
				else if (objRelated === null) { strResult = arrFields[intI].caption + ': that record is not there any more.'; }
				else if (!formRecordRelationPasses(arrFields[intI].relation, objRelated, objValues)) { strResult = arrFields[intI].caption + ': ' + formRecordRelationLabel(arrFields[intI].relation, objRelated) + ' is not one of the choices for this record.'; }
			}
		}
		if ((strResult.length === 0) && arrFields[intI].unique)
		{
			strValue = String((objValues[arrFields[intI].fullName] === undefined || objValues[arrFields[intI].fullName] === null) ? '' : objValues[arrFields[intI].fullName]).toUpperCase();
			arrRelated = g_objFormRecordRelationCache[strPrefix_a + String(strEntity_a).toUpperCase()] || [];
			for (intR = 0; intR < arrRelated.length; intR++)
			{
				if ((strResult.length === 0) && (strValue.length > 0) && (formRecordCode(arrRelated[intR]) !== strCode) && (String(formRecordGetFull(arrRelated[intR], arrFields[intI].fullName) || '').toUpperCase() === strValue)) { strResult = arrFields[intI].caption + ' ' + strValue + ' is used by another record.'; }
			}
		}
	}
	return strResult;
}

// the system forms in the space (SYSTEMFORM--*.json; each names its entity in its FORMHEADER): cb_a([system forms])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordStoreSystemForms(objAPI_a, strPrefix_a, cb_a)
{
	objAPI_a.listFiles(strPrefix_a + FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + '*.json', function(arrFiles_a)
	{
		var arrNames = [];
		var arrResult = [];
		var intI = 0;
		var strName = '';
		var objPattern = new RegExp('^' + FORMRECORD_SYSTEMFORM + FORMRECORD_SEPARATOR + '.+\\.json$', 'i');
		for (intI = 0; intI < (arrFiles_a || []).length; intI++)
		{
			strName = String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]).replace(/^.*[:\\\/]/, '');
			if (objPattern.test(strName)) { arrNames.push(strName); }
		}
		intI = 0;
		function next()
		{
			if (intI < arrNames.length)
			{
				objAPI_a.loadFile(strPrefix_a + arrNames[intI], function(objResponse_a)
				{
					var objForm = (objResponse_a && objResponse_a.content) ? formRecordParse(objResponse_a.content) : null;
					if (objForm && (formRecordEntity(objForm).length > 0)) { arrResult.push(objForm); }
					intI++;
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// what points at a record: every entity whose system form (in the space) has a relation to its entity, with the records
// that hold its code; cb_a([{ entity, description (the system form's), field (formRecordRelationFields entry), records }])
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	var strEntity = String(strEntity_a).toUpperCase();
	formRecordStoreSystemForms(objAPI_a, strPrefix_a, function(arrForms_a)
	{
		var arrLinks = [];
		var arrResult = [];
		var intI = 0;
		var intF = 0;
		var arrFields = [];
		for (intI = 0; intI < arrForms_a.length; intI++)
		{
			arrFields = formRecordRelationFields(arrForms_a[intI].sections);
			for (intF = 0; intF < arrFields.length; intF++)
			{
				if (arrFields[intF].relation && (String(arrFields[intF].relation.entity).toUpperCase() === strEntity)) { arrLinks.push({ entity: formRecordEntity(arrForms_a[intI]), description: String(formRecordGet(arrForms_a[intI], FORMRECORD_FORMHEADER, 'DESCRIPTION') || formRecordEntity(arrForms_a[intI])), field: arrFields[intF] }); }
			}
		}
		intI = 0;
		function next()
		{
			var arrHolding = [];
			if (intI < arrLinks.length)
			{
				intI++;
				formRecordRelationRecords(objAPI_a, strPrefix_a, arrLinks[intI - 1].entity, function(arrRecords_a)
				{
					var intR = 0;
					for (intR = 0; intR < arrRecords_a.length; intR++)
					{
						if ((formRecordCode(arrRecords_a[intR]) !== String(strCode_a)) && (formRecordRelationCodes(formRecordGetFull(arrRecords_a[intR], arrLinks[intI - 1].field.fullName)).indexOf(String(strCode_a)) >= 0)) { arrHolding.push(arrRecords_a[intR]); }
					}
					if (arrHolding.length > 0) { arrResult.push({ entity: arrLinks[intI - 1].entity, description: arrLinks[intI - 1].description, field: arrLinks[intI - 1].field, records: arrHolding }); }
					next();
				});
			}
			else
			{
				cb_a(arrResult);
			}
		}
		next();
	});
}

// whether a record may go, nothing written: its referrers and, through the cascades, theirs - cb_a('') or the first
// refusal; what formRecordRelationDelete asks before it writes anything, so a refusal deep in a cascade leaves nothing
// half done
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(arrReferrers_a)
	{
		var arrRefused = [];
		var arrCascaded = [];
		var intI = 0;
		var intR = 0;
		var strMode = '';
		for (intI = 0; intI < arrReferrers_a.length; intI++)
		{
			strMode = String((arrReferrers_a[intI].field.relation && arrReferrers_a[intI].field.relation.ondelete) || 'refuse').toLowerCase();
			if (strMode === 'refuse') { arrRefused.push(arrReferrers_a[intI].records.length + ' ' + arrReferrers_a[intI].description + ' record' + ((arrReferrers_a[intI].records.length === 1) ? '' : 's') + ' (' + arrReferrers_a[intI].field.caption + ')'); }
			else if (strMode === 'cascade')
			{
				for (intR = 0; intR < arrReferrers_a[intI].records.length; intR++) { arrCascaded.push({ entity: arrReferrers_a[intI].entity, code: formRecordCode(arrReferrers_a[intI].records[intR]) }); }
			}
		}
		intI = 0;
		function next()
		{
			if (arrRefused.length > 0)
			{
				cb_a('Still pointed at by ' + arrRefused.join(', ') + '.');
			}
			else if (intI < arrCascaded.length)
			{
				intI++;
				formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, arrCascaded[intI - 1].entity, arrCascaded[intI - 1].code, function(strError_a)
				{
					if (strError_a.length > 0) { cb_a(strError_a); } else { next(); }
				});
			}
			else
			{
				cb_a('');
			}
		}
		next();
	});
}

// a record about to be deleted: its referrers dealt with as their relations say - refuse (the default) stops the delete
// with what still points at it, clear takes the code out of them (saved), cascade deletes them (their own referrers
// likewise); checked right through before anything is written (formRecordRelationDeleteCheck); cb_a('') when the
// record may go, else the refusal
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDelete(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationDeleteCheck(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(strChecked_a)
	{
		if (strChecked_a.length > 0) { cb_a(strChecked_a); }
		else { formRecordRelationDeleteApply(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a); }
	});
}

// the writes of formRecordRelationDelete, after the check
// CLAUDE FUCKUP NEXT LINE: should be in an API somewhere
function formRecordRelationDeleteApply(objAPI_a, strPrefix_a, strEntity_a, strCode_a, cb_a)
{
	formRecordRelationReferrers(objAPI_a, strPrefix_a, strEntity_a, strCode_a, function(arrReferrers_a)
	{
		var arrRefused = [];
		var arrWork = [];
		var intI = 0;
		var intR = 0;
		var strMode = '';
		for (intI = 0; intI < arrReferrers_a.length; intI++)
		{
			strMode = String((arrReferrers_a[intI].field.relation && arrReferrers_a[intI].field.relation.ondelete) || 'refuse').toLowerCase();
			if (strMode === 'refuse') { arrRefused.push(arrReferrers_a[intI].records.length + ' ' + arrReferrers_a[intI].description + ' record' + ((arrReferrers_a[intI].records.length === 1) ? '' : 's') + ' (' + arrReferrers_a[intI].field.caption + ')'); }
			else
			{
				for (intR = 0; intR < arrReferrers_a[intI].records.length; intR++) { arrWork.push({ mode: strMode, entity: arrReferrers_a[intI].entity, field: arrReferrers_a[intI].field, record: arrReferrers_a[intI].records[intR] }); }
			}
		}
		intI = 0;
		function next()
		{
			var objWork = null;
			var arrCodes = [];
			var arrParts = [];
			if (arrRefused.length > 0)
			{
				cb_a('Still pointed at by ' + arrRefused.join(', ') + '.');
			}
			else if (intI < arrWork.length)
			{
				intI++;
				objWork = arrWork[intI - 1];
				if (objWork.mode === 'cascade')
				{
					formRecordRelationDeleteApply(objAPI_a, strPrefix_a, objWork.entity, formRecordCode(objWork.record), function(strError_a)
					{
						if (strError_a.length > 0) { cb_a(strError_a); }
						else { formRecordStoreDelete(objAPI_a, strPrefix_a, objWork.entity, formRecordCode(objWork.record), function() { next(); }); }
					});
				}
				else
				{
					arrParts = objWork.field.fullName.split('__');
					arrCodes = formRecordRelationCodes(formRecordGetFull(objWork.record, objWork.field.fullName)).filter(function(strHeld_a) { return strHeld_a !== String(strCode_a); });
					formRecordSet(objWork.record, arrParts[0], arrParts[1], (objWork.field.type === 'multilist') ? arrCodes : '');
					formRecordStoreSave(objAPI_a, strPrefix_a, objWork.record, function() { next(); });
				}
			}
			else
			{
				cb_a('');
			}
		}
		next();
	});
}

// mapLayers - a layered map on one canvas, shared by Target Lock's table, Robot Wars' arena and scenario planning.
// One world (a Mercator lat/lng world for streets, or a plane x/y world for a grid with no geography), any number of
// layers drawn bottom-up, every finger handled once at the canvas:
//   tile    a street map: a tile URL pattern ({x} {y} {z} {s}) - OSM, or whatever mapProviderTiles gives
//   image   a picture pinned to the world by its corners (a site plan, an exercise map)
//   cell    a Robot Wars grid: cols x rows cells of cellsize (metres in a Mercator world, units in a plane one) from
//           an origin, turned by rotation; values -> colours through a palette, drawn with alpha or not drawn at all
//           (visible: false) while still answering cellAt - the HIT GRID a dragged finger lights up
//   vector  lines, polygons and circles in world coordinates (zones, routes, boundaries)
//   sprite  the things on the table (targets, units, assets, bases, robots): a point, a label, a colour, draggable
// Each layer carries its own calibration (mapCalibrate: a similarity transform solved from 2 or 3 reference pairs),
// so a grid can be metric and north-up over Mercator tiles, or a picture pinned by two corners.
// Gestures: pan (one finger / mouse drag on nothing), pinch (two fingers), tap, long press, drag of a sprite (the
// cell under the finger reported as it moves). Pointers are tracked by id: a second finger panning does not stop a
// drag (multitouch, non-blocking - as Robot Wars and Cubes). Events: tap, longpress, dragstart, drag, dragend,
// viewchanged, each with { world: { lat, lng } | { x, y }, screen: { x, y }, sprite, cell, hits }.
// Plain ES5, no frameworks: new MapLayers(objHost_a, objOptions_a) on a host element; the control gets a GUID class
// so several can share a form. (c) 2026 Cyborg Unicorn Pty Ltd.
var MAP_LAYERS_TILE_SIZE = 256;
var MAP_LAYERS_LONGPRESS_MS = 550;
var MAP_LAYERS_TAP_SLOP = 8;			// pixels a finger may wander and still be a tap
var MAP_LAYERS_SPRITE_RADIUS = 14;	// pixels: a sprite's hit radius and drawn size
var MAP_LAYERS_EARTH = 6378137;		// metres, for the Mercator world

// ---- the world: screen <-> world coordinates
// a Mercator world: world units are Web Mercator metres at zoom 0 scaled by 2^zoom into pixels. A plane world: world
// x/y are the plane's own units, scale = pixels per unit at zoom 0

// lat/lng -> Mercator metres { mx, my } (my grows north)
function mapMercatorForward(fltLat_a, fltLng_a)
{
	var fltLat = Math.max(-85.05112878, Math.min(85.05112878, fltLat_a));
	return { mx: MAP_LAYERS_EARTH * fltLng_a * Math.PI / 180, my: MAP_LAYERS_EARTH * Math.log(Math.tan(Math.PI / 4 + fltLat * Math.PI / 360)) };
}

// Mercator metres -> { lat, lng }
function mapMercatorInverse(fltMx_a, fltMy_a)
{
	return { lat: (2 * Math.atan(Math.exp(fltMy_a / MAP_LAYERS_EARTH)) - Math.PI / 2) * 180 / Math.PI, lng: fltMx_a / MAP_LAYERS_EARTH * 180 / Math.PI };
}

// pixels per Mercator metre at a zoom level (the standard 256-pixel tile pyramid)
function mapMercatorScale(fltZoom_a)
{
	return MAP_LAYERS_TILE_SIZE * Math.pow(2, fltZoom_a) / (2 * Math.PI * MAP_LAYERS_EARTH);
}

// metres per degree of latitude / longitude at a latitude (for cell sizes in metres on a Mercator world)
function mapMetresPerDegree(fltLat_a)
{
	return { lat: 111320, lng: 111320 * Math.cos(fltLat_a * Math.PI / 180) };
}

// ---- calibration: a similarity transform (scale, rotation, translation) from reference pairs
// arrPairs_a: [{ from: { x, y }, to: { x, y } }, ...] - 2 pairs fix it exactly, 3 or more by least squares (Umeyama
// without reflection). Returns { a, b, tx, ty } meaning to.x = a * from.x - b * from.y + tx, to.y = b * from.x + a * from.y + ty,
// plus scale and rotation (degrees) for showing; null when fewer than 2 pairs or the pairs coincide

function mapCalibrate(arrPairs_a)
{
	var intN = (arrPairs_a || []).length;
	var objResult = null;
	var fltFx = 0;
	var fltFy = 0;
	var fltTx = 0;
	var fltTy = 0;
	var fltSxx = 0;
	var fltSxy = 0;
	var fltSyx = 0;
	var fltSyy = 0;
	var fltNorm = 0;
	var fltA = 0;
	var fltB = 0;
	var intI = 0;
	var fltDx = 0;
	var fltDy = 0;
	if (intN >= 2)
	{
		for (intI = 0; intI < intN; intI++) { fltFx += arrPairs_a[intI].from.x; fltFy += arrPairs_a[intI].from.y; fltTx += arrPairs_a[intI].to.x; fltTy += arrPairs_a[intI].to.y; }
		fltFx /= intN; fltFy /= intN; fltTx /= intN; fltTy /= intN;
		for (intI = 0; intI < intN; intI++)
		{
			fltDx = arrPairs_a[intI].from.x - fltFx;
			fltDy = arrPairs_a[intI].from.y - fltFy;
			fltSxx += fltDx * (arrPairs_a[intI].to.x - fltTx);
			fltSxy += fltDx * (arrPairs_a[intI].to.y - fltTy);
			fltSyx += fltDy * (arrPairs_a[intI].to.x - fltTx);
			fltSyy += fltDy * (arrPairs_a[intI].to.y - fltTy);
			fltNorm += fltDx * fltDx + fltDy * fltDy;
		}
		if (fltNorm > 0)
		{
			fltA = (fltSxx + fltSyy) / fltNorm;
			fltB = (fltSxy - fltSyx) / fltNorm;
			objResult = { a: fltA, b: fltB, tx: fltTx - (fltA * fltFx - fltB * fltFy), ty: fltTy - (fltB * fltFx + fltA * fltFy), scale: Math.sqrt(fltA * fltA + fltB * fltB), rotation: Math.atan2(fltB, fltA) * 180 / Math.PI };
		}
	}
	return objResult;
}

// a transform applied / undone on a point
function mapTransformApply(objT_a, objPoint_a)
{
	return { x: objT_a.a * objPoint_a.x - objT_a.b * objPoint_a.y + objT_a.tx, y: objT_a.b * objPoint_a.x + objT_a.a * objPoint_a.y + objT_a.ty };
}

function mapTransformInvert(objT_a, objPoint_a)
{
	var fltDet = objT_a.a * objT_a.a + objT_a.b * objT_a.b;
	var fltX = objPoint_a.x - objT_a.tx;
	var fltY = objPoint_a.y - objT_a.ty;
	return { x: (objT_a.a * fltX + objT_a.b * fltY) / fltDet, y: (-objT_a.b * fltX + objT_a.a * fltY) / fltDet };
}

// the identity transform, and one from an origin, a scale and a rotation (degrees) - what a cell layer's calibration
// usually is: cell (col, row) -> world
function mapTransformFrom(objOrigin_a, fltScaleX_a, fltScaleY_a, fltRotationDeg_a)
{
	var fltR = (fltRotationDeg_a || 0) * Math.PI / 180;
	return { a: Math.cos(fltR) * fltScaleX_a, b: Math.sin(fltR) * fltScaleX_a, tx: objOrigin_a.x, ty: objOrigin_a.y, scale: fltScaleX_a, rotation: fltRotationDeg_a || 0, scaley: fltScaleY_a };
}

// ---- a cell grid's geometry, usable without a canvas (the hit grid): which cell a world point is in

// a cell layer's own transform: cell space (col, row; a cell is 1 x 1) -> world units. In a Mercator world the layer's
// cellsize is metres and the origin a lat/lng: world units are Mercator metres, so the cell edge is cellsize metres
// scaled by the Mercator stretch at the origin's latitude (true metres on the ground there)
function mapCellTransform(objLayer_a, strProjection_a)
{
	var objOrigin = null;
	var fltEdge = objLayer_a.cellsize;
	var objResult = null;
	if (objLayer_a.transform) { objResult = objLayer_a.transform; }
	else if (strProjection_a === 'mercator')
	{
		objOrigin = mapMercatorForward(objLayer_a.origin.lat, objLayer_a.origin.lng);
		fltEdge = objLayer_a.cellsize / Math.cos(objLayer_a.origin.lat * Math.PI / 180);
		objResult = mapTransformFrom({ x: objOrigin.mx, y: objOrigin.my }, fltEdge, fltEdge, objLayer_a.rotation || 0);
	}
	else { objResult = mapTransformFrom({ x: objLayer_a.origin.x, y: objLayer_a.origin.y }, fltEdge, fltEdge, objLayer_a.rotation || 0); }
	return objResult;
}

// the cell a world point ({ mx, my } Mercator metres, or { x, y } plane units) falls in: { col, row, index } or null
// when outside the grid. Rows count up from the origin (north in a north-up Mercator grid)
function mapCellAt(objLayer_a, strProjection_a, objWorld_a)
{
	var objT = mapCellTransform(objLayer_a, strProjection_a);
	var objCell = mapTransformInvert(objT, { x: (objWorld_a.mx !== undefined) ? objWorld_a.mx : objWorld_a.x, y: (objWorld_a.my !== undefined) ? objWorld_a.my : objWorld_a.y });
	var intCol = Math.floor(objCell.x);
	var intRow = Math.floor(objCell.y);
	var objResult = null;
	if ((intCol >= 0) && (intRow >= 0) && (intCol < objLayer_a.cols) && (intRow < objLayer_a.rows)) { objResult = { col: intCol, row: intRow, index: intRow * objLayer_a.cols + intCol }; }
	return objResult;
}

// a cell's centre in world units ({ x, y })
function mapCellCentre(objLayer_a, strProjection_a, intCol_a, intRow_a)
{
	return mapTransformApply(mapCellTransform(objLayer_a, strProjection_a), { x: intCol_a + 0.5, y: intRow_a + 0.5 });
}

// a cell's four corners in world units, clockwise from the origin corner
function mapCellCorners(objLayer_a, strProjection_a, intCol_a, intRow_a)
{
	var objT = mapCellTransform(objLayer_a, strProjection_a);
	return [mapTransformApply(objT, { x: intCol_a, y: intRow_a }), mapTransformApply(objT, { x: intCol_a + 1, y: intRow_a }), mapTransformApply(objT, { x: intCol_a + 1, y: intRow_a + 1 }), mapTransformApply(objT, { x: intCol_a, y: intRow_a + 1 })];
}

// a cell layer's values as a { cols, rows, cellsize, origin, rotation, values } JSON (what a scenario saves)
function mapCellLayerJSON(objLayer_a)
{
	return { cols: objLayer_a.cols, rows: objLayer_a.rows, cellsize: objLayer_a.cellsize, origin: objLayer_a.origin, rotation: objLayer_a.rotation || 0, values: (objLayer_a.values || []).slice(0), palette: objLayer_a.palette || {} };
}

// ---- the control

function MapLayers(objHost_a, objOptions_a)
{
	var m_objThis = this;
	var m_objHost = objHost_a;
	var m_objOptions = objOptions_a || {};
	var m_strProjection = (m_objOptions.projection === 'plane') ? 'plane' : 'mercator';
	var m_strID = 'ge-maplayers-' + mapLayersGUID();
	var m_objCanvas = null;
	var m_objContext = null;
	var m_arrLayers = [];
	var m_objCentre = { x: 0, y: 0 };			// world units at the canvas centre (Mercator metres, or plane units)
	var m_fltZoom = (m_objOptions.zoom !== undefined) ? m_objOptions.zoom : 12;
	var m_fltMinZoom = (m_objOptions.minzoom !== undefined) ? m_objOptions.minzoom : 2;
	var m_fltMaxZoom = (m_objOptions.maxzoom !== undefined) ? m_objOptions.maxzoom : 20;
	var m_objPointers = {};						// pointer id -> { x, y, startX, startY, startTime, sprite, moved }
	var m_objDrag = null;						// { pointer, sprite, layer, world, cell } while a sprite is dragged
	var m_objLongPress = null;					// the timer of a possible long press
	var m_objTiles = {};						// url -> { image, loaded, failed }
	var m_objListeners = {};					// event -> [fn]
	var m_blnRedrawQueued = false;
	var m_fltDevicePixels = (window.devicePixelRatio && (window.devicePixelRatio > 1)) ? Math.min(window.devicePixelRatio, 3) : 1;
	var m_objHoverCell = null;					// the cell under the dragged finger (lit on the hit grid when it draws)
	var m_blnDestroyed = false;

	// ---- coordinates

	function pixelsPerUnit()
	{
		return (m_strProjection === 'mercator') ? mapMercatorScale(m_fltZoom) : (m_objOptions.scale || 1) * Math.pow(2, m_fltZoom);
	}

	// world units -> canvas pixels (y down on screen)
	function toScreen(objWorld_a)
	{
		var fltK = pixelsPerUnit();
		return { x: m_objCanvas.clientWidth / 2 + (objWorld_a.x - m_objCentre.x) * fltK, y: m_objCanvas.clientHeight / 2 - (objWorld_a.y - m_objCentre.y) * fltK };
	}

	function toWorld(fltX_a, fltY_a)
	{
		var fltK = pixelsPerUnit();
		return { x: m_objCentre.x + (fltX_a - m_objCanvas.clientWidth / 2) / fltK, y: m_objCentre.y - (fltY_a - m_objCanvas.clientHeight / 2) / fltK };
	}

	// a place as the application gives it ({ lat, lng } or { x, y }) -> world units
	function placeToWorld(objPlace_a)
	{
		var objM = null;
		var objResult = null;
		if (objPlace_a === null || objPlace_a === undefined) { objResult = null; }
		else if ((m_strProjection === 'mercator') && (objPlace_a.lat !== undefined)) { objM = mapMercatorForward(parseFloat(objPlace_a.lat), parseFloat(objPlace_a.lng)); objResult = { x: objM.mx, y: objM.my }; }
		else if (objPlace_a.x !== undefined) { objResult = { x: parseFloat(objPlace_a.x), y: parseFloat(objPlace_a.y) }; }
		return objResult;
	}

	// world units -> the place the application understands
	function worldToPlace(objWorld_a)
	{
		var objResult = null;
		if (m_strProjection === 'mercator') { objResult = mapMercatorInverse(objWorld_a.x, objWorld_a.y); }
		else { objResult = { x: objWorld_a.x, y: objWorld_a.y }; }
		return objResult;
	}

	// ---- layers

	function layerByID(strID_a)
	{
		var objResult = null;
		var intI = 0;
		for (intI = 0; intI < m_arrLayers.length; intI++) { if ((objResult === null) && (m_arrLayers[intI].id === strID_a)) { objResult = m_arrLayers[intI]; } }
		return objResult;
	}

	// the cell layers that answer hits (the hit grid), top first
	function hitLayers()
	{
		var arrResult = [];
		var intI = 0;
		for (intI = m_arrLayers.length - 1; intI >= 0; intI--) { if ((m_arrLayers[intI].kind === 'cell') && (m_arrLayers[intI].hit !== false)) { arrResult.push(m_arrLayers[intI]); } }
		return arrResult;
	}

	// the cell under a world point on the top hit grid: { layer, col, row, index } or null
	function cellUnder(objWorld_a)
	{
		var arrGrids = hitLayers();
		var objResult = null;
		var objCell = null;
		var intI = 0;
		for (intI = 0; intI < arrGrids.length; intI++)
		{
			if (objResult === null)
			{
				objCell = mapCellAt(arrGrids[intI], m_strProjection, { x: objWorld_a.x, y: objWorld_a.y });
				if (objCell !== null) { objResult = { layer: arrGrids[intI].id, col: objCell.col, row: objCell.row, index: objCell.index, value: (arrGrids[intI].values || [])[objCell.index] }; }
			}
		}
		return objResult;
	}

	// the sprites under a screen point, top layer first, nearest first within a layer: [{ layer, sprite, distance }]
	function spritesUnder(fltX_a, fltY_a)
	{
		var arrResult = [];
		var intI = 0;
		var intJ = 0;
		var objLayer = null;
		var objScreen = null;
		var fltD = 0;
		var fltR = 0;
		for (intI = m_arrLayers.length - 1; intI >= 0; intI--)
		{
			objLayer = m_arrLayers[intI];
			if ((objLayer.kind === 'sprite') && (objLayer.visible !== false))
			{
				for (intJ = 0; intJ < (objLayer.items || []).length; intJ++)
				{
					objScreen = spriteScreen(objLayer.items[intJ]);
					if (objScreen !== null)
					{
						fltR = (objLayer.items[intJ].radius || objLayer.radius || MAP_LAYERS_SPRITE_RADIUS);
						fltD = Math.sqrt((objScreen.x - fltX_a) * (objScreen.x - fltX_a) + (objScreen.y - fltY_a) * (objScreen.y - fltY_a));
						if (fltD <= fltR + 4) { arrResult.push({ layer: objLayer.id, sprite: objLayer.items[intJ], distance: fltD }); }
					}
				}
			}
		}
		arrResult.sort(function(objA_a, objB_a) { return objA_a.distance - objB_a.distance; });
		return arrResult;
	}

	function spriteScreen(objSprite_a)
	{
		var objWorld = placeToWorld(objSprite_a.place);
		return (objWorld === null) ? null : toScreen(objWorld);
	}

	// ---- drawing

	function queueRedraw()
	{
		if (!m_blnRedrawQueued && !m_blnDestroyed)
		{
			m_blnRedrawQueued = true;
			if (window.requestAnimationFrame) { window.requestAnimationFrame(function() { m_blnRedrawQueued = false; draw(); }); }
			else { window.setTimeout(function() { m_blnRedrawQueued = false; draw(); }, 16); }
		}
	}

	function sizeCanvas()
	{
		var intW = Math.max(1, m_objHost.clientWidth || m_objHost.offsetWidth || 1);
		var intH = Math.max(1, m_objHost.clientHeight || m_objHost.offsetHeight || 1);
		if ((m_objCanvas.width !== Math.round(intW * m_fltDevicePixels)) || (m_objCanvas.height !== Math.round(intH * m_fltDevicePixels)))
		{
			m_objCanvas.width = Math.round(intW * m_fltDevicePixels);
			m_objCanvas.height = Math.round(intH * m_fltDevicePixels);
			m_objCanvas.style.width = intW + 'px';
			m_objCanvas.style.height = intH + 'px';
		}
	}

	function draw()
	{
		var intI = 0;
		if (!m_blnDestroyed && m_objContext)
		{
			sizeCanvas();
			m_objContext.setTransform(m_fltDevicePixels, 0, 0, m_fltDevicePixels, 0, 0);
			m_objContext.fillStyle = m_objOptions.background || '#0b1a2b';
			m_objContext.fillRect(0, 0, m_objCanvas.clientWidth, m_objCanvas.clientHeight);
			for (intI = 0; intI < m_arrLayers.length; intI++)
			{
				if (m_arrLayers[intI].visible !== false)
				{
					if (m_arrLayers[intI].kind === 'tile') { drawTiles(m_arrLayers[intI]); }
					else if (m_arrLayers[intI].kind === 'image') { drawImage(m_arrLayers[intI]); }
					else if (m_arrLayers[intI].kind === 'cell') { drawCells(m_arrLayers[intI]); }
					else if (m_arrLayers[intI].kind === 'vector') { drawVectors(m_arrLayers[intI]); }
					else if (m_arrLayers[intI].kind === 'sprite') { drawSprites(m_arrLayers[intI]); }
				}
				else if ((m_arrLayers[intI].kind === 'cell') && (m_objHoverCell !== null) && (m_objHoverCell.layer === m_arrLayers[intI].id)) { drawHoverCell(m_arrLayers[intI]); }
			}
			drawAttribution();
		}
	}

	// the tile pyramid: the integer zoom nearest ours, every tile in view fetched once and drawn scaled
	function drawTiles(objLayer_a)
	{
		var intZ = Math.max(0, Math.min(objLayer_a.maxzoom || 19, Math.round(m_fltZoom)));
		var fltK = pixelsPerUnit();
		var fltTileWorld = 2 * Math.PI * MAP_LAYERS_EARTH / Math.pow(2, intZ);		// one tile's edge in Mercator metres
		var fltTilePixels = fltTileWorld * fltK;
		var objTopLeft = toWorld(0, 0);
		var objBottomRight = toWorld(m_objCanvas.clientWidth, m_objCanvas.clientHeight);
		var fltHalf = Math.PI * MAP_LAYERS_EARTH;
		var intX0 = Math.floor((objTopLeft.x + fltHalf) / fltTileWorld);
		var intX1 = Math.floor((objBottomRight.x + fltHalf) / fltTileWorld);
		var intY0 = Math.floor((fltHalf - objTopLeft.y) / fltTileWorld);
		var intY1 = Math.floor((fltHalf - objBottomRight.y) / fltTileWorld);
		var intN = Math.pow(2, intZ);
		var intX = 0;
		var intY = 0;
		var objTile = null;
		var objScreen = null;
		var strURL = '';
		if (m_strProjection === 'mercator')
		{
			m_objContext.globalAlpha = (objLayer_a.opacity !== undefined) ? objLayer_a.opacity : 1;
			for (intX = intX0; intX <= intX1; intX++)
			{
				for (intY = Math.max(0, intY0); intY <= Math.min(intN - 1, intY1); intY++)
				{
					strURL = mapLayersTileURL(objLayer_a.urlpattern, ((intX % intN) + intN) % intN, intY, intZ);
					objTile = tile(strURL);
					if (objTile.loaded)
					{
						objScreen = toScreen({ x: intX * fltTileWorld - fltHalf, y: fltHalf - intY * fltTileWorld });
						m_objContext.drawImage(objTile.image, Math.floor(objScreen.x), Math.floor(objScreen.y), Math.ceil(fltTilePixels) + 1, Math.ceil(fltTilePixels) + 1);
					}
				}
			}
			m_objContext.globalAlpha = 1;
		}
	}

	function tile(strURL_a)
	{
		var objTile = m_objTiles[strURL_a];
		if (!objTile)
		{
			objTile = { image: new window.Image(), loaded: false, failed: false };
			objTile.image.crossOrigin = 'anonymous';
			objTile.image.onload = function() { objTile.loaded = true; queueRedraw(); };
			objTile.image.onerror = function() { objTile.failed = true; };
			objTile.image.src = strURL_a;
			m_objTiles[strURL_a] = objTile;
		}
		return objTile;
	}

	// a picture pinned by its top-left and bottom-right (two places) - drawn axis-aligned; a turned picture uses a
	// transform ({ a, b, tx, ty } from image pixels to world units, from mapCalibrate on its corners)
	function drawImage(objLayer_a)
	{
		var objTile = tile(objLayer_a.url);
		var objTL = null;
		var objBR = null;
		var objT = null;
		var fltK = pixelsPerUnit();
		var objOrigin = null;
		if (objTile.loaded)
		{
			m_objContext.globalAlpha = (objLayer_a.opacity !== undefined) ? objLayer_a.opacity : 1;
			if (objLayer_a.transform)
			{
				objT = objLayer_a.transform;
				objOrigin = toScreen({ x: objT.tx, y: objT.ty });
				m_objContext.save();
				// image pixels -> world (a, b) -> screen (flip y, scale k)
				m_objContext.setTransform(m_fltDevicePixels * objT.a * fltK, -m_fltDevicePixels * objT.b * fltK, -m_fltDevicePixels * objT.b * fltK, -m_fltDevicePixels * objT.a * fltK, m_fltDevicePixels * objOrigin.x, m_fltDevicePixels * objOrigin.y);
				m_objContext.drawImage(objTile.image, 0, 0);
				m_objContext.restore();
			}
			else
			{
				objTL = toScreen(placeToWorld(objLayer_a.topleft));
				objBR = toScreen(placeToWorld(objLayer_a.bottomright));
				m_objContext.drawImage(objTile.image, objTL.x, objTL.y, objBR.x - objTL.x, objBR.y - objTL.y);
			}
			m_objContext.globalAlpha = 1;
		}
	}

	// the grid: each cell a quadrilateral in its layer's transform, coloured by its value through the palette (a value
	// with no colour is not drawn), grid lines when asked; the hover cell lit on top
	function drawCells(objLayer_a)
	{
		var intCol = 0;
		var intRow = 0;
		var arrCorners = null;
		var varValue = null;
		var strColour = '';
		var fltAlpha = (objLayer_a.alpha !== undefined) ? objLayer_a.alpha : 0.5;
		var objT = mapCellTransform(objLayer_a, m_strProjection);
		var fltEdgePixels = objT.scale * pixelsPerUnit();
		var intStep = (fltEdgePixels < 2) ? Math.ceil(2 / fltEdgePixels) : 1;		// too small to see one by one: every nth
		for (intRow = 0; intRow < objLayer_a.rows; intRow += intStep)
		{
			for (intCol = 0; intCol < objLayer_a.cols; intCol += intStep)
			{
				varValue = (objLayer_a.values || [])[intRow * objLayer_a.cols + intCol];
				strColour = (objLayer_a.palette && (varValue !== undefined) && objLayer_a.palette.hasOwnProperty(String(varValue))) ? objLayer_a.palette[String(varValue)] : '';
				if ((strColour.length > 0) || objLayer_a.lines)
				{
					arrCorners = mapCellCorners(objLayer_a, m_strProjection, intCol, intRow).map(toScreen);
					if (!offScreen(arrCorners))
					{
						m_objContext.beginPath();
						m_objContext.moveTo(arrCorners[0].x, arrCorners[0].y);
						m_objContext.lineTo(arrCorners[1].x, arrCorners[1].y);
						m_objContext.lineTo(arrCorners[2].x, arrCorners[2].y);
						m_objContext.lineTo(arrCorners[3].x, arrCorners[3].y);
						m_objContext.closePath();
						if (strColour.length > 0) { m_objContext.globalAlpha = fltAlpha; m_objContext.fillStyle = strColour; m_objContext.fill(); m_objContext.globalAlpha = 1; }
						if (objLayer_a.lines) { m_objContext.strokeStyle = objLayer_a.linecolour || 'rgba(255,255,255,0.25)'; m_objContext.lineWidth = 1; m_objContext.stroke(); }
					}
				}
			}
		}
		if ((m_objHoverCell !== null) && (m_objHoverCell.layer === objLayer_a.id)) { drawHoverCell(objLayer_a); }
	}

	function drawHoverCell(objLayer_a)
	{
		var arrCorners = mapCellCorners(objLayer_a, m_strProjection, m_objHoverCell.col, m_objHoverCell.row).map(toScreen);
		m_objContext.beginPath();
		m_objContext.moveTo(arrCorners[0].x, arrCorners[0].y);
		m_objContext.lineTo(arrCorners[1].x, arrCorners[1].y);
		m_objContext.lineTo(arrCorners[2].x, arrCorners[2].y);
		m_objContext.lineTo(arrCorners[3].x, arrCorners[3].y);
		m_objContext.closePath();
		m_objContext.globalAlpha = 0.45;
		m_objContext.fillStyle = objLayer_a.hovercolour || '#ffd700';
		m_objContext.fill();
		m_objContext.globalAlpha = 1;
		m_objContext.strokeStyle = objLayer_a.hovercolour || '#ffd700';
		m_objContext.lineWidth = 2;
		m_objContext.stroke();
	}

	function offScreen(arrPoints_a)
	{
		var blnLeft = true;
		var blnRight = true;
		var blnUp = true;
		var blnDown = true;
		var intI = 0;
		for (intI = 0; intI < arrPoints_a.length; intI++)
		{
			if (arrPoints_a[intI].x >= 0) { blnLeft = false; }
			if (arrPoints_a[intI].x <= m_objCanvas.clientWidth) { blnRight = false; }
			if (arrPoints_a[intI].y >= 0) { blnUp = false; }
			if (arrPoints_a[intI].y <= m_objCanvas.clientHeight) { blnDown = false; }
		}
		return blnLeft || blnRight || blnUp || blnDown;
	}

	// lines, polygons, circles: features [{ kind: 'polyline' | 'polygon' | 'circle', points: [place], centre, radius (metres /
	// units), colour, width, fill, dash }]
	function drawVectors(objLayer_a)
	{
		var intI = 0;
		var intJ = 0;
		var objF = null;
		var arrScreen = [];
		var objCentre = null;
		var fltRadius = 0;
		for (intI = 0; intI < (objLayer_a.features || []).length; intI++)
		{
			objF = objLayer_a.features[intI];
			m_objContext.strokeStyle = objF.colour || '#ffffff';
			m_objContext.lineWidth = objF.width || 2;
			m_objContext.setLineDash(objF.dash || []);
			if (objF.kind === 'circle')
			{
				objCentre = toScreen(placeToWorld(objF.centre));
				fltRadius = objF.radius * pixelsPerUnit() * ((m_strProjection === 'mercator') ? 1 / Math.cos(parseFloat(objF.centre.lat || 0) * Math.PI / 180) : 1);
				m_objContext.beginPath();
				m_objContext.arc(objCentre.x, objCentre.y, fltRadius, 0, 2 * Math.PI);
				if (objF.fill) { m_objContext.globalAlpha = (objF.alpha !== undefined) ? objF.alpha : 0.25; m_objContext.fillStyle = objF.fill; m_objContext.fill(); m_objContext.globalAlpha = 1; }
				m_objContext.stroke();
			}
			else if ((objF.points || []).length > 1)
			{
				arrScreen = objF.points.map(function(objP_a) { return toScreen(placeToWorld(objP_a)); });
				m_objContext.beginPath();
				m_objContext.moveTo(arrScreen[0].x, arrScreen[0].y);
				for (intJ = 1; intJ < arrScreen.length; intJ++) { m_objContext.lineTo(arrScreen[intJ].x, arrScreen[intJ].y); }
				if (objF.kind === 'polygon')
				{
					m_objContext.closePath();
					if (objF.fill) { m_objContext.globalAlpha = (objF.alpha !== undefined) ? objF.alpha : 0.25; m_objContext.fillStyle = objF.fill; m_objContext.fill(); m_objContext.globalAlpha = 1; }
				}
				m_objContext.stroke();
			}
			m_objContext.setLineDash([]);
		}
	}

	// the sprites: a disc (or the shape asked) with a label, the dragged one lifted
	function drawSprites(objLayer_a)
	{
		var intI = 0;
		var objS = null;
		var objScreen = null;
		var fltR = 0;
		var blnDragged = false;
		for (intI = 0; intI < (objLayer_a.items || []).length; intI++)
		{
			objS = objLayer_a.items[intI];
			objScreen = spriteScreen(objS);
			if (objScreen !== null)
			{
				blnDragged = (m_objDrag !== null) && (m_objDrag.sprite === objS);
				fltR = (objS.radius || objLayer_a.radius || MAP_LAYERS_SPRITE_RADIUS) * (blnDragged ? 1.3 : 1);
				m_objContext.beginPath();
				if (objS.shape === 'square') { m_objContext.rect(objScreen.x - fltR, objScreen.y - fltR, fltR * 2, fltR * 2); }
				else if (objS.shape === 'diamond') { m_objContext.moveTo(objScreen.x, objScreen.y - fltR); m_objContext.lineTo(objScreen.x + fltR, objScreen.y); m_objContext.lineTo(objScreen.x, objScreen.y + fltR); m_objContext.lineTo(objScreen.x - fltR, objScreen.y); m_objContext.closePath(); }
				else if (objS.shape === 'star') { starPath(objScreen.x, objScreen.y, fltR); }
				else { m_objContext.arc(objScreen.x, objScreen.y, fltR, 0, 2 * Math.PI); }
				m_objContext.fillStyle = objS.colour || objLayer_a.colour || '#1e88e5';
				m_objContext.globalAlpha = blnDragged ? 0.8 : 1;
				m_objContext.fill();
				m_objContext.globalAlpha = 1;
				m_objContext.lineWidth = 2;
				m_objContext.strokeStyle = objS.outline || '#ffffff';
				m_objContext.stroke();
				if (objS.label)
				{
					m_objContext.font = 'bold ' + Math.max(10, Math.round(fltR * 0.9)) + 'px sans-serif';
					m_objContext.textAlign = 'center';
					m_objContext.textBaseline = 'middle';
					m_objContext.fillStyle = objS.labelcolour || '#ffffff';
					m_objContext.fillText(String(objS.label).substring(0, 4), objScreen.x, objScreen.y);
				}
				if (objS.title && ((m_fltZoom >= (objLayer_a.titlezoom || 14)) || blnDragged))
				{
					m_objContext.font = '11px sans-serif';
					m_objContext.textAlign = 'center';
					m_objContext.textBaseline = 'top';
					m_objContext.fillStyle = '#ffffff';
					m_objContext.strokeStyle = 'rgba(0,0,0,0.7)';
					m_objContext.lineWidth = 3;
					m_objContext.strokeText(String(objS.title), objScreen.x, objScreen.y + fltR + 2);
					m_objContext.fillText(String(objS.title), objScreen.x, objScreen.y + fltR + 2);
				}
			}
		}
	}

	function starPath(fltX_a, fltY_a, fltR_a)
	{
		var intI = 0;
		var fltA = 0;
		var fltRad = 0;
		for (intI = 0; intI < 10; intI++)
		{
			fltA = -Math.PI / 2 + intI * Math.PI / 5;
			fltRad = (intI % 2 === 0) ? fltR_a : fltR_a * 0.45;
			if (intI === 0) { m_objContext.moveTo(fltX_a + Math.cos(fltA) * fltRad, fltY_a + Math.sin(fltA) * fltRad); }
			else { m_objContext.lineTo(fltX_a + Math.cos(fltA) * fltRad, fltY_a + Math.sin(fltA) * fltRad); }
		}
		m_objContext.closePath();
	}

	function drawAttribution()
	{
		var arrTexts = [];
		var intI = 0;
		for (intI = 0; intI < m_arrLayers.length; intI++) { if ((m_arrLayers[intI].visible !== false) && m_arrLayers[intI].attribution && (arrTexts.indexOf(m_arrLayers[intI].attribution) === -1)) { arrTexts.push(m_arrLayers[intI].attribution); } }
		if (arrTexts.length > 0)
		{
			m_objContext.font = '10px sans-serif';
			m_objContext.textAlign = 'right';
			m_objContext.textBaseline = 'bottom';
			m_objContext.fillStyle = 'rgba(0,0,0,0.5)';
			m_objContext.fillRect(m_objCanvas.clientWidth - m_objContext.measureText(arrTexts.join(' | ')).width - 8, m_objCanvas.clientHeight - 14, m_objContext.measureText(arrTexts.join(' | ')).width + 8, 14);
			m_objContext.fillStyle = '#ffffff';
			m_objContext.fillText(arrTexts.join(' | '), m_objCanvas.clientWidth - 4, m_objCanvas.clientHeight - 2);
		}
	}

	// ---- gestures (pointer events; the browser's own panning and zooming of the page kept off the canvas)

	function fire(strEvent_a, objData_a)
	{
		var intI = 0;
		for (intI = 0; intI < (m_objListeners[strEvent_a] || []).length; intI++) { m_objListeners[strEvent_a][intI](objData_a); }
	}

	// what is at a screen point, for the application: { screen, world (place), sprite, layer, cell, hits }
	function whatIsAt(fltX_a, fltY_a)
	{
		var objWorld = toWorld(fltX_a, fltY_a);
		var arrHits = spritesUnder(fltX_a, fltY_a);
		return { screen: { x: fltX_a, y: fltY_a }, world: worldToPlace(objWorld), sprite: (arrHits.length > 0) ? arrHits[0].sprite : null, layer: (arrHits.length > 0) ? arrHits[0].layer : '', cell: cellUnder(objWorld), hits: arrHits };
	}

	function pointerCount()
	{
		var intResult = 0;
		var strKey = '';
		for (strKey in m_objPointers) { if (m_objPointers.hasOwnProperty(strKey)) { intResult++; } }
		return intResult;
	}

	function pointerList()
	{
		var arrResult = [];
		var strKey = '';
		for (strKey in m_objPointers) { if (m_objPointers.hasOwnProperty(strKey)) { arrResult.push(m_objPointers[strKey]); } }
		return arrResult;
	}

	function canvasPoint(objEvent_a)
	{
		var objRect = m_objCanvas.getBoundingClientRect();
		return { x: objEvent_a.clientX - objRect.left, y: objEvent_a.clientY - objRect.top };
	}

	function clearLongPress()
	{
		if (m_objLongPress !== null) { window.clearTimeout(m_objLongPress); m_objLongPress = null; }
	}

	function Canvas_onPointerDown(objEvent_a)
	{
		var objP = canvasPoint(objEvent_a);
		var objWhat = whatIsAt(objP.x, objP.y);
		var objPointer = { id: objEvent_a.pointerId, x: objP.x, y: objP.y, startX: objP.x, startY: objP.y, startTime: new Date().getTime(), moved: false, sprite: null, panStart: null };
		m_objPointers[objEvent_a.pointerId] = objPointer;
		if (m_objCanvas.setPointerCapture) { try { m_objCanvas.setPointerCapture(objEvent_a.pointerId); } catch (objError_a) { objPointer.capture = false; } }
		// a finger on a draggable sprite, with no drag already going: that sprite follows it
		if ((m_objDrag === null) && objWhat.sprite && (objWhat.sprite.draggable !== false) && (layerByID(objWhat.layer).draggable !== false))
		{
			objPointer.sprite = objWhat.sprite;
			m_objDrag = { pointer: objPointer, sprite: objWhat.sprite, layer: objWhat.layer, from: objWhat.sprite.place, world: objWhat.world, cell: objWhat.cell, started: false };
		}
		else
		{
			objPointer.panStart = { x: m_objCentre.x, y: m_objCentre.y };
		}
		clearLongPress();
		if (pointerCount() === 1)
		{
			m_objLongPress = window.setTimeout(function()
			{
				m_objLongPress = null;
				if (m_objPointers[objPointer.id] && !objPointer.moved)
				{
					objPointer.longPressed = true;
					if (m_objDrag && (m_objDrag.pointer === objPointer)) { m_objDrag = null; }
					fire('longpress', whatIsAt(objPointer.x, objPointer.y));
				}
			}, MAP_LAYERS_LONGPRESS_MS);
		}
		objEvent_a.preventDefault();
	}

	function Canvas_onPointerMove(objEvent_a)
	{
		var objPointer = m_objPointers[objEvent_a.pointerId];
		var objP = null;
		var arrPointers = [];
		var objOther = null;
		var fltBefore = 0;
		var fltAfter = 0;
		var objWhat = null;
		var objWorld = null;
		if (objPointer)
		{
			objP = canvasPoint(objEvent_a);
			if (!objPointer.moved && ((Math.abs(objP.x - objPointer.startX) > MAP_LAYERS_TAP_SLOP) || (Math.abs(objP.y - objPointer.startY) > MAP_LAYERS_TAP_SLOP))) { objPointer.moved = true; clearLongPress(); }
			if (m_objDrag && (m_objDrag.pointer === objPointer))
			{
				// the sprite under this finger; the hit grid lights the cell it is over
				objWorld = toWorld(objP.x, objP.y);
				if (objPointer.moved)
				{
					if (!m_objDrag.started) { m_objDrag.started = true; fire('dragstart', { sprite: m_objDrag.sprite, layer: m_objDrag.layer, world: m_objDrag.world, cell: m_objDrag.cell, screen: { x: objPointer.startX, y: objPointer.startY } }); }
					m_objDrag.sprite.place = worldToPlace(objWorld);
					m_objDrag.world = m_objDrag.sprite.place;
					m_objDrag.cell = cellUnder(objWorld);
					m_objHoverCell = m_objDrag.cell;
					fire('drag', { sprite: m_objDrag.sprite, layer: m_objDrag.layer, world: m_objDrag.world, cell: m_objDrag.cell, screen: { x: objP.x, y: objP.y } });
					queueRedraw();
				}
			}
			else
			{
				// panning fingers: one pans, two pan around their middle and pinch
				arrPointers = pointerList().filter(function(objPt_a) { return objPt_a.panStart !== null && !objPt_a.sprite; });
				if (arrPointers.length >= 2)
				{
					objOther = (arrPointers[0] === objPointer) ? arrPointers[1] : arrPointers[0];
					fltBefore = Math.sqrt((objPointer.x - objOther.x) * (objPointer.x - objOther.x) + (objPointer.y - objOther.y) * (objPointer.y - objOther.y));
					fltAfter = Math.sqrt((objP.x - objOther.x) * (objP.x - objOther.x) + (objP.y - objOther.y) * (objP.y - objOther.y));
					if ((fltBefore > 0) && (fltAfter > 0)) { zoomAround((objP.x + objOther.x) / 2, (objP.y + objOther.y) / 2, Math.log(fltAfter / fltBefore) / Math.LN2); }
					panBy(objP.x - objPointer.x, objP.y - objPointer.y, 0.5);
				}
				else if (objPointer.panStart !== null && objPointer.moved)
				{
					panBy(objP.x - objPointer.x, objP.y - objPointer.y, 1);
				}
			}
			objPointer.x = objP.x;
			objPointer.y = objP.y;
			objEvent_a.preventDefault();
		}
		else if (m_objOptions.hover)
		{
			objP = canvasPoint(objEvent_a);
			objWhat = whatIsAt(objP.x, objP.y);
			fire('hover', objWhat);
		}
	}

	function Canvas_onPointerUp(objEvent_a)
	{
		var objPointer = m_objPointers[objEvent_a.pointerId];
		var objP = null;
		var objWhat = null;
		if (objPointer)
		{
			objP = canvasPoint(objEvent_a);
			delete m_objPointers[objEvent_a.pointerId];
			clearLongPress();
			if (m_objDrag && (m_objDrag.pointer === objPointer))
			{
				if (m_objDrag.started)
				{
					fire('dragend', { sprite: m_objDrag.sprite, layer: m_objDrag.layer, from: m_objDrag.from, world: m_objDrag.sprite.place, cell: m_objDrag.cell, screen: { x: objP.x, y: objP.y }, cancelled: (objEvent_a.type === 'pointercancel') });
				}
				else if (!objPointer.longPressed && (objEvent_a.type !== 'pointercancel'))
				{
					fire('tap', whatIsAt(objP.x, objP.y));
				}
				m_objDrag = null;
				m_objHoverCell = null;
				queueRedraw();
			}
			else if (!objPointer.moved && !objPointer.longPressed && (objEvent_a.type !== 'pointercancel') && (pointerCount() === 0))
			{
				objWhat = whatIsAt(objP.x, objP.y);
				fire('tap', objWhat);
			}
			objEvent_a.preventDefault();
		}
	}

	function Canvas_onWheel(objEvent_a)
	{
		var objP = canvasPoint(objEvent_a);
		zoomAround(objP.x, objP.y, (objEvent_a.deltaY < 0) ? 0.5 : -0.5);
		objEvent_a.preventDefault();
	}

	function panBy(fltDx_a, fltDy_a, fltWeight_a)
	{
		var fltK = pixelsPerUnit();
		m_objCentre.x -= fltDx_a * fltWeight_a / fltK;
		m_objCentre.y += fltDy_a * fltWeight_a / fltK;
		fire('viewchanged', { centre: worldToPlace(m_objCentre), zoom: m_fltZoom });
		queueRedraw();
	}

	// zoom by fltDelta_a levels keeping the world point under (x, y) where it is
	function zoomAround(fltX_a, fltY_a, fltDelta_a)
	{
		var objBefore = toWorld(fltX_a, fltY_a);
		var objAfter = null;
		m_fltZoom = Math.max(m_fltMinZoom, Math.min(m_fltMaxZoom, m_fltZoom + fltDelta_a));
		objAfter = toWorld(fltX_a, fltY_a);
		m_objCentre.x += objBefore.x - objAfter.x;
		m_objCentre.y += objBefore.y - objAfter.y;
		fire('viewchanged', { centre: worldToPlace(m_objCentre), zoom: m_fltZoom });
		queueRedraw();
	}

	// ---- public

	// a layer added on top (or at intIndex_a): { id, kind, visible, ... as the kind needs }; returns the layer
	this.addLayer = function(objLayer_a, intIndex_a)
	{
		if (!objLayer_a.id) { objLayer_a.id = objLayer_a.kind + '-' + mapLayersGUID().substring(0, 8); }
		if ((intIndex_a === undefined) || (intIndex_a === null) || (intIndex_a >= m_arrLayers.length)) { m_arrLayers.push(objLayer_a); }
		else { m_arrLayers.splice(Math.max(0, intIndex_a), 0, objLayer_a); }
		queueRedraw();
		return objLayer_a;
	};

	this.removeLayer = function(strID_a)
	{
		m_arrLayers = m_arrLayers.filter(function(objL_a) { return objL_a.id !== strID_a; });
		queueRedraw();
	};

	this.layer = function(strID_a) { return layerByID(strID_a); };
	this.layers = function() { return m_arrLayers.slice(0); };
	this.redraw = function() { queueRedraw(); };
	this.projection = function() { return m_strProjection; };
	this.id = function() { return m_strID; };
	this.canvas = function() { return m_objCanvas; };

	// the view: centre (a place) and zoom
	this.setView = function(objCentre_a, fltZoom_a)
	{
		var objWorld = placeToWorld(objCentre_a);
		if (objWorld !== null) { m_objCentre = objWorld; }
		if ((fltZoom_a !== undefined) && (fltZoom_a !== null)) { m_fltZoom = Math.max(m_fltMinZoom, Math.min(m_fltMaxZoom, fltZoom_a)); }
		fire('viewchanged', { centre: worldToPlace(m_objCentre), zoom: m_fltZoom });
		queueRedraw();
	};

	this.getView = function() { return { centre: worldToPlace(m_objCentre), zoom: m_fltZoom }; };

	// the view that shows every place given, with a margin
	this.fit = function(arrPlaces_a, intPadding_a)
	{
		var arrWorld = (arrPlaces_a || []).map(placeToWorld).filter(function(objW_a) { return objW_a !== null; });
		var fltMinX = 0;
		var fltMaxX = 0;
		var fltMinY = 0;
		var fltMaxY = 0;
		var intI = 0;
		var fltPad = (intPadding_a === undefined) ? 40 : intPadding_a;
		var fltW = 0;
		var fltH = 0;
		var fltZoom = 0;
		if (arrWorld.length > 0)
		{
			fltMinX = arrWorld[0].x; fltMaxX = arrWorld[0].x; fltMinY = arrWorld[0].y; fltMaxY = arrWorld[0].y;
			for (intI = 1; intI < arrWorld.length; intI++) { fltMinX = Math.min(fltMinX, arrWorld[intI].x); fltMaxX = Math.max(fltMaxX, arrWorld[intI].x); fltMinY = Math.min(fltMinY, arrWorld[intI].y); fltMaxY = Math.max(fltMaxY, arrWorld[intI].y); }
			m_objCentre = { x: (fltMinX + fltMaxX) / 2, y: (fltMinY + fltMaxY) / 2 };
			fltW = Math.max(1, m_objCanvas.clientWidth - 2 * fltPad);
			fltH = Math.max(1, m_objCanvas.clientHeight - 2 * fltPad);
			if ((fltMaxX > fltMinX) || (fltMaxY > fltMinY))
			{
				// the zoom at which the span fits: pixels per unit = min(w / spanX, h / spanY)
				fltZoom = Math.log(Math.min(fltW / Math.max(1e-9, fltMaxX - fltMinX), fltH / Math.max(1e-9, fltMaxY - fltMinY)) / ((m_strProjection === 'mercator') ? mapMercatorScale(0) : (m_objOptions.scale || 1))) / Math.LN2;
				m_fltZoom = Math.max(m_fltMinZoom, Math.min(m_fltMaxZoom, Math.floor(fltZoom * 10) / 10));
			}
			fire('viewchanged', { centre: worldToPlace(m_objCentre), zoom: m_fltZoom });
			queueRedraw();
		}
	};

	this.toScreen = function(objPlace_a) { var objW = placeToWorld(objPlace_a); return (objW === null) ? null : toScreen(objW); };
	this.toPlace = function(fltX_a, fltY_a) { return worldToPlace(toWorld(fltX_a, fltY_a)); };
	this.whatIsAt = function(fltX_a, fltY_a) { return whatIsAt(fltX_a, fltY_a); };

	// the cell of a hit grid a place falls in (the top one, or the layer named): { layer, col, row, index, value } or null
	this.cellAt = function(objPlace_a, strLayerID_a)
	{
		var objWorld = placeToWorld(objPlace_a);
		var objLayer = strLayerID_a ? layerByID(strLayerID_a) : null;
		var objCell = null;
		var objResult = null;
		if (objWorld !== null)
		{
			if (objLayer === null) { objResult = cellUnder(objWorld); }
			else
			{
				objCell = mapCellAt(objLayer, m_strProjection, objWorld);
				if (objCell !== null) { objResult = { layer: objLayer.id, col: objCell.col, row: objCell.row, index: objCell.index, value: (objLayer.values || [])[objCell.index] }; }
			}
		}
		return objResult;
	};

	// a cell's centre as a place (where a dropped sprite snaps to)
	this.cellCentre = function(strLayerID_a, intCol_a, intRow_a)
	{
		var objLayer = layerByID(strLayerID_a);
		return (objLayer === null) ? null : worldToPlace(mapCellCentre(objLayer, m_strProjection, intCol_a, intRow_a));
	};

	// the hover cell lit by hand (a finger elsewhere, say) - null clears it
	this.setHoverCell = function(objCell_a) { m_objHoverCell = objCell_a; queueRedraw(); };

	this.on = function(strEvent_a, fn_a)
	{
		if (!m_objListeners[strEvent_a]) { m_objListeners[strEvent_a] = []; }
		m_objListeners[strEvent_a].push(fn_a);
	};

	this.resize = function() { queueRedraw(); };

	this.destroy = function()
	{
		m_blnDestroyed = true;
		clearLongPress();
		if (m_objCanvas && m_objCanvas.parentNode) { m_objCanvas.parentNode.removeChild(m_objCanvas); }
		m_objListeners = {};
		m_objTiles = {};
	};

	// ---- build

	m_objCanvas = window.document.createElement('canvas');
	m_objCanvas.className = 'gs-maplayers ' + m_strID;
	m_objCanvas.style.display = 'block';
	m_objCanvas.style.touchAction = 'none';
	m_objCanvas.style.cursor = 'grab';
	m_objHost.appendChild(m_objCanvas);
	m_objContext = m_objCanvas.getContext('2d');
	m_objCanvas.addEventListener('pointerdown', Canvas_onPointerDown);
	m_objCanvas.addEventListener('pointermove', Canvas_onPointerMove);
	m_objCanvas.addEventListener('pointerup', Canvas_onPointerUp);
	m_objCanvas.addEventListener('pointercancel', Canvas_onPointerUp);
	m_objCanvas.addEventListener('wheel', Canvas_onWheel, { passive: false });
	m_objCanvas.addEventListener('contextmenu', function(objEvent_a) { objEvent_a.preventDefault(); });
	if (m_objOptions.centre) { m_objCentre = placeToWorld(m_objOptions.centre) || m_objCentre; }
	queueRedraw();
}

// ---- helpers

function mapLayersGUID()
{
	var strResult = '';
	var intI = 0;
	if (typeof window.getGUID === 'function') { strResult = String(window.getGUID()).replace(/[^a-zA-Z0-9]/g, ''); }
	else
	{
		for (intI = 0; intI < 32; intI++) { strResult += Math.floor(Math.random() * 16).toString(16); }
	}
	return strResult;
}

// a tile URL from a pattern: {x} {y} {z} and {s} (a subdomain letter a/b/c spread by x + y)
function mapLayersTileURL(strPattern_a, intX_a, intY_a, intZ_a)
{
	return String(strPattern_a).replace('{x}', String(intX_a)).replace('{y}', String(intY_a)).replace('{z}', String(intZ_a)).replace('{s}', String.fromCharCode(97 + ((intX_a + intY_a) % 3)));
}

// a cell layer for a Mercator world covering a box of places with cells of so many metres: origin at the south-west
// corner, north-up; values all zero
function mapLayersCellGridOver(arrPlaces_a, fltCellMetres_a)
{
	var fltMinLat = 0;
	var fltMaxLat = 0;
	var fltMinLng = 0;
	var fltMaxLng = 0;
	var intI = 0;
	var objM = null;
	var objResult = null;
	var intCols = 0;
	var intRows = 0;
	if ((arrPlaces_a || []).length > 0)
	{
		fltMinLat = parseFloat(arrPlaces_a[0].lat); fltMaxLat = fltMinLat; fltMinLng = parseFloat(arrPlaces_a[0].lng); fltMaxLng = fltMinLng;
		for (intI = 1; intI < arrPlaces_a.length; intI++)
		{
			fltMinLat = Math.min(fltMinLat, parseFloat(arrPlaces_a[intI].lat)); fltMaxLat = Math.max(fltMaxLat, parseFloat(arrPlaces_a[intI].lat));
			fltMinLng = Math.min(fltMinLng, parseFloat(arrPlaces_a[intI].lng)); fltMaxLng = Math.max(fltMaxLng, parseFloat(arrPlaces_a[intI].lng));
		}
		objM = mapMetresPerDegree((fltMinLat + fltMaxLat) / 2);
		intCols = Math.max(1, Math.ceil((fltMaxLng - fltMinLng) * objM.lng / fltCellMetres_a) + 2);
		intRows = Math.max(1, Math.ceil((fltMaxLat - fltMinLat) * objM.lat / fltCellMetres_a) + 2);
		objResult = { kind: 'cell', cols: intCols, rows: intRows, cellsize: fltCellMetres_a, origin: { lat: fltMinLat - fltCellMetres_a / objM.lat, lng: fltMinLng - fltCellMetres_a / objM.lng }, rotation: 0, values: [], palette: {}, alpha: 0.5, visible: false, hit: true };
		for (intI = 0; intI < intCols * intRows; intI++) { objResult.values.push(0); }
	}
	return objResult;
}

// mapProviders - geolocation, routing and map tiles behind one contract, so which provider does the work (Google,
// OpenStreetMap, an internal one that needs no network) is a setting an application reads from a table, not code.
// Three kinds: geocode (address -> point), route (from, via points, to -> visit order, legs, polyline), tiles (a street
// map's tile URL pattern). A provider implements the kinds it has; mapProviderList(kind) says which do.
//
// Points are { lat, lng } (numbers). Nothing above a provider sees a provider's own field names: Google's answer is
// mapped inside mapGoogle*; a caller gets the same shape from every provider:
//   geocode -> { ok, lat, lng, formatted, placeid, error, log: { request, response, segments, ms } }
//   route   -> { ok, order: [via indexes in visit order], legs: [{ metres, seconds }] (one per hop: from -> first,
//               ... last -> to), metres, seconds, polyline (encoded), error, log: { request, response, segments, ms } }
//   tiles   -> { urlpattern ({x} {y} {z} {s}), attribution, maxzoom } or null
// log is what the caller writes to its own API log (the key already masked); segments = the billable elements.
// fnHTTP_a(objRequest_a, cb_a(objResponse_a)) does the HTTP for the network providers ($.ajax in the page, a stub in
// tests): objRequest_a { url, method, headers, body }, objResponse_a { ok, status, data, ms }.
// Loaded through api.desktop.loadScripts({ name: 'mapProviderRoute', url: js/mapProviders.js }).
// (c) 2026 Cyborg Unicorn Pty Ltd.
var MAP_GOOGLE_GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
var MAP_GOOGLE_ROUTES_URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
var MAP_GOOGLE_ROUTES_FIELDMASK = 'routes.optimizedIntermediateWaypointIndex,routes.distanceMeters,routes.duration,routes.legs.distanceMeters,routes.legs.duration,routes.legs.startLocation,routes.legs.endLocation,routes.polyline.encodedPolyline';
var MAP_GOOGLE_MAX_VIA = 25;			// the Routes API's intermediates limit with optimizeWaypointOrder
var MAP_INTERNAL_SPEED_KMH = 40;		// the internal router's assumed speed over straight lines
var MAP_INTERNAL_ROAD_FACTOR = 1.3;		// straight line -> road distance, roughly
var MAP_PROVIDER_KINDS = ['geocode', 'route', 'tiles'];

// the providers: code (what settings store), name (what settings show), the kinds implemented (null = not offered),
// needskey (an API key is required), maxvia (the most via points one route call takes; 0 = no limit)
var g_arrMapProviders = [
	{ code: 'google', name: 'Google', geocode: mapGoogleGeocode, route: mapGoogleRoute, tiles: mapGoogleTiles, needskey: true, maxvia: MAP_GOOGLE_MAX_VIA },
	{ code: 'osm', name: 'OpenStreetMap', geocode: null, route: null, tiles: mapOsmTiles, needskey: false, maxvia: 0 },
	{ code: 'internal', name: 'Internal (offline)', geocode: mapInternalGeocode, route: mapInternalRoute, tiles: null, needskey: false, maxvia: 0 }
];

function mapGoogleGeocode(objSettings_a, strAddress_a, fnHTTP_a, cb_a)
{
	var strKey = String(objSettings_a.key || '');
	var objRequest = { url: MAP_GOOGLE_GEOCODE_URL + '?address=' + encodeURIComponent(strAddress_a) + '&key=' + encodeURIComponent(strKey), method: 'GET' };
	fnHTTP_a(objRequest, function(objResponse_a)
	{
		var objFirst = (objResponse_a.ok && objResponse_a.data && objResponse_a.data.results && objResponse_a.data.results.length > 0) ? objResponse_a.data.results[0] : null;
		var blnFound = !!(objFirst && objFirst.geometry && objFirst.geometry.location);
		var objResult = mapResultGeocode(blnFound, mapMaskKey(objRequest.url, strKey), objResponse_a.data, 1, objResponse_a.ms);
		if (blnFound)
		{
			objResult.lat = parseFloat(objFirst.geometry.location.lat);
			objResult.lng = parseFloat(objFirst.geometry.location.lng);
			objResult.formatted = String(objFirst.formatted_address || '');
			objResult.placeid = String(objFirst.place_id || '');
		}
		else
		{
			objResult.error = (objResponse_a.data && objResponse_a.data.status) ? String(objResponse_a.data.status) : ('HTTP ' + objResponse_a.status);
		}
		cb_a(objResult);
	});
}

function mapGoogleLatLng(objPoint_a)
{
	return { location: { latLng: { latitude: parseFloat(objPoint_a.lat), longitude: parseFloat(objPoint_a.lng) } } };
}

function mapGoogleRoute(objSettings_a, objFrom_a, arrVia_a, objTo_a, objOptions_a, fnHTTP_a, cb_a)
{
	var strKey = String(objSettings_a.key || '');
	var objBody = { origin: mapGoogleLatLng(objFrom_a), destination: mapGoogleLatLng(objTo_a), travelMode: 'DRIVE', routeModifiers: { avoidTolls: !!objOptions_a.avoidTolls, avoidFerries: !!objOptions_a.avoidFerries } };
	var objRequest = null;
	var intI = 0;
	if (arrVia_a.length > 0)
	{
		objBody.intermediates = [];
		for (intI = 0; intI < arrVia_a.length; intI++) { objBody.intermediates.push(mapGoogleLatLng(arrVia_a[intI])); }
		objBody.optimizeWaypointOrder = (objOptions_a.optimise === undefined) ? true : !!objOptions_a.optimise;
	}
	objRequest = { url: MAP_GOOGLE_ROUTES_URL, method: 'POST', headers: { 'X-Goog-Api-Key': strKey, 'X-Goog-FieldMask': MAP_GOOGLE_ROUTES_FIELDMASK }, body: objBody };
	fnHTTP_a(objRequest, function(objResponse_a)
	{
		var objRoute = (objResponse_a.ok && objResponse_a.data && objResponse_a.data.routes && objResponse_a.data.routes.length > 0) ? objResponse_a.data.routes[0] : null;
		var objResult = mapResultRoute(objRoute !== null, { url: objRequest.url, body: objRequest.body }, objResponse_a.data, arrVia_a.length + 1, objResponse_a.ms);
		var arrLegs = [];
		var intK = 0;
		if (objRoute === null)
		{
			objResult.error = (objResponse_a.data && objResponse_a.data.error && objResponse_a.data.error.message) ? String(objResponse_a.data.error.message) : ('HTTP ' + objResponse_a.status);
		}
		else
		{
			objResult.order = (objRoute.optimizedIntermediateWaypointIndex || []).slice(0);
			if (objResult.order.length !== arrVia_a.length)
			{
				objResult.order = [];
				for (intK = 0; intK < arrVia_a.length; intK++) { objResult.order.push(intK); }
			}
			arrLegs = objRoute.legs || [];
			for (intK = 0; intK < arrLegs.length; intK++) { objResult.legs.push({ metres: arrLegs[intK].distanceMeters || 0, seconds: mapGoogleSeconds(arrLegs[intK].duration) }); }
			objResult.metres = objRoute.distanceMeters || 0;
			objResult.seconds = mapGoogleSeconds(objRoute.duration);
			objResult.polyline = (objRoute.polyline && objRoute.polyline.encodedPolyline) ? String(objRoute.polyline.encodedPolyline) : '';
		}
		cb_a(objResult);
	});
}

// Google's durations are '123s'
function mapGoogleSeconds(varDuration_a)
{
	return parseInt(String(varDuration_a || '0s'), 10) || 0;
}

function mapGoogleTiles(objSettings_a)
{
	return { urlpattern: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', attribution: 'Map data &copy; Google', maxzoom: 20 };
}

// great-circle distance in metres
function mapHaversine(fltLat1_a, fltLng1_a, fltLat2_a, fltLng2_a)
{
	var fltR = 6371000;
	var fltDLat = (fltLat2_a - fltLat1_a) * Math.PI / 180;
	var fltDLng = (fltLng2_a - fltLng1_a) * Math.PI / 180;
	var fltA = Math.sin(fltDLat / 2) * Math.sin(fltDLat / 2) + Math.cos(fltLat1_a * Math.PI / 180) * Math.cos(fltLat2_a * Math.PI / 180) * Math.sin(fltDLng / 2) * Math.sin(fltDLng / 2);
	return fltR * 2 * Math.atan2(Math.sqrt(fltA), Math.sqrt(1 - fltA));
}

// (objSettings_a.lookup(strAddress_a) -> { lat, lng, formatted } or null, e.g. a suburb centroid table); routing is the
// nearest-neighbour chain over straight lines at MAP_INTERNAL_SPEED_KMH

// internal: no network, no key - coordinates typed as the address ('-33.87, 151.21'), or a lookup the application
// supplies (objSettings_a.lookup(strAddress_a) -> { lat, lng, formatted } or null: a suburb centroid table, say)
function mapInternalGeocode(objSettings_a, strAddress_a, fnHTTP_a, cb_a)
{
	var objMatch = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(String(strAddress_a || ''));
	var objLooked = null;
	var objResult = null;
	if (objMatch)
	{
		objResult = mapResultGeocode(true, strAddress_a, 'coordinates', 0, 0);
		objResult.lat = parseFloat(objMatch[1]);
		objResult.lng = parseFloat(objMatch[2]);
		objResult.formatted = objResult.lat + ', ' + objResult.lng;
	}
	else
	{
		objLooked = (typeof objSettings_a.lookup === 'function') ? objSettings_a.lookup(strAddress_a) : null;
		if (objLooked)
		{
			objResult = mapResultGeocode(true, strAddress_a, 'lookup', 0, 0);
			objResult.lat = parseFloat(objLooked.lat);
			objResult.lng = parseFloat(objLooked.lng);
			objResult.formatted = String(objLooked.formatted || strAddress_a);
		}
		else
		{
			objResult = mapResultGeocode(false, strAddress_a, 'not found', 0, 0);
			objResult.error = 'NOT_FOUND';
		}
	}
	cb_a(objResult);
}

// internal routing: the nearest-neighbour chain over straight lines (x MAP_INTERNAL_ROAD_FACTOR) at
// objOptions_a.speedKmh or MAP_INTERNAL_SPEED_KMH; the polyline is the path itself
function mapInternalRoute(objSettings_a, objFrom_a, arrVia_a, objTo_a, objOptions_a, fnHTTP_a, cb_a)
{
	var objResult = mapResultRoute(true, { from: objFrom_a, via: arrVia_a.length, to: objTo_a }, 'internal', 0, 0);
	var arrLeft = [];
	var objCurrent = objFrom_a;
	var arrPath = [objFrom_a];
	var fltSpeed = (parseFloat(objOptions_a.speedKmh) > 0) ? parseFloat(objOptions_a.speedKmh) : MAP_INTERNAL_SPEED_KMH;
	var blnOptimise = (objOptions_a.optimise === undefined) ? true : !!objOptions_a.optimise;
	var intBest = -1;
	var fltBest = 0;
	var fltD = 0;
	var intI = 0;
	for (intI = 0; intI < arrVia_a.length; intI++) { arrLeft.push(intI); }
	while (arrLeft.length > 0)
	{
		intBest = 0;
		if (blnOptimise)
		{
			for (intI = 0; intI < arrLeft.length; intI++)
			{
				fltD = mapHaversine(objCurrent.lat, objCurrent.lng, arrVia_a[arrLeft[intI]].lat, arrVia_a[arrLeft[intI]].lng);
				if ((intI === 0) || (fltD < fltBest)) { intBest = intI; fltBest = fltD; }
			}
		}
		objResult.order.push(arrLeft[intBest]);
		objCurrent = arrVia_a[arrLeft[intBest]];
		arrPath.push(objCurrent);
		arrLeft.splice(intBest, 1);
	}
	arrPath.push(objTo_a);
	for (intI = 1; intI < arrPath.length; intI++)
	{
		fltD = mapHaversine(arrPath[intI - 1].lat, arrPath[intI - 1].lng, arrPath[intI].lat, arrPath[intI].lng) * MAP_INTERNAL_ROAD_FACTOR;
		objResult.legs.push({ metres: Math.round(fltD), seconds: Math.round(fltD / (fltSpeed * 1000 / 3600)) });
		objResult.metres += Math.round(fltD);
		objResult.seconds += Math.round(fltD / (fltSpeed * 1000 / 3600));
	}
	objResult.polyline = mapPolylineEncode(arrPath);
	cb_a(objResult);
}

// an API key as logged: never the key itself
function mapMaskKey(strText_a, strKey_a)
{
	return (strKey_a && (strKey_a.length > 0)) ? String(strText_a).split(strKey_a).join('<apikey>') : String(strText_a);
}

function mapOsmTiles(objSettings_a)
{
	return { urlpattern: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '&copy; OpenStreetMap contributors', maxzoom: 19 };
}

// the encoded polyline format (Google's; what Routes returns and what maps draw): [{ lat, lng }] <-> string
function mapPolylineDecode(strEncoded_a)
{
	var arrResult = [];
	var strText = String(strEncoded_a || '');
	var intIndex = 0;
	var intLat = 0;
	var intLng = 0;
	var intShift = 0;
	var intByte = 0;
	var intValue = 0;
	var intDelta = 0;
	while (intIndex < strText.length)
	{
		intShift = 0;
		intValue = 0;
		do
		{
			intByte = strText.charCodeAt(intIndex) - 63;
			intIndex++;
			intValue = intValue | ((intByte & 0x1f) << intShift);
			intShift += 5;
		} while (intByte >= 0x20);
		intDelta = (intValue & 1) ? ~(intValue >> 1) : (intValue >> 1);
		intLat += intDelta;
		intShift = 0;
		intValue = 0;
		do
		{
			intByte = strText.charCodeAt(intIndex) - 63;
			intIndex++;
			intValue = intValue | ((intByte & 0x1f) << intShift);
			intShift += 5;
		} while (intByte >= 0x20);
		intDelta = (intValue & 1) ? ~(intValue >> 1) : (intValue >> 1);
		intLng += intDelta;
		arrResult.push({ lat: intLat / 1e5, lng: intLng / 1e5 });
	}
	return arrResult;
}

function mapPolylineEncode(arrPoints_a)
{
	var strResult = '';
	var intLastLat = 0;
	var intLastLng = 0;
	var intLat = 0;
	var intLng = 0;
	var intI = 0;
	function encodeValue(intValue_a)
	{
		var strText = '';
		var intValue = (intValue_a < 0) ? ~(intValue_a << 1) : (intValue_a << 1);
		while (intValue >= 0x20)
		{
			strText += String.fromCharCode((0x20 | (intValue & 0x1f)) + 63);
			intValue = intValue >> 5;
		}
		strText += String.fromCharCode(intValue + 63);
		return strText;
	}
	for (intI = 0; intI < arrPoints_a.length; intI++)
	{
		intLat = Math.round(parseFloat(arrPoints_a[intI].lat) * 1e5);
		intLng = Math.round(parseFloat(arrPoints_a[intI].lng) * 1e5);
		strResult += encodeValue(intLat - intLastLat) + encodeValue(intLng - intLastLng);
		intLastLat = intLat;
		intLastLng = intLng;
	}
	return strResult;
}

function mapProviderFind(strCode_a)
{
	var objResult = null;
	var intI = 0;
	for (intI = 0; intI < g_arrMapProviders.length; intI++)
	{
		if ((objResult === null) && (g_arrMapProviders[intI].code === String(strCode_a || ''))) { objResult = g_arrMapProviders[intI]; }
	}
	return objResult;
}

// address -> point through the provider named; a provider without geocoding, or one needing a key it has not got,
// answers ok: false with the reason in error (and nothing in log.request worth logging: log.ms 0)
function mapProviderGeocode(strCode_a, objSettings_a, strAddress_a, fnHTTP_a, cb_a)
{
	var objProvider = mapProviderFind(strCode_a);
	var objResult = null;
	if (objProvider === null) { objResult = mapResultGeocode(false, strAddress_a, '', 0, 0); objResult.error = 'No geolocation provider "' + strCode_a + '"'; cb_a(objResult); }
	else if (objProvider.geocode === null) { objResult = mapResultGeocode(false, strAddress_a, '', 0, 0); objResult.error = objProvider.name + ' does not geolocate'; cb_a(objResult); }
	else if (objProvider.needskey && (String((objSettings_a || {}).key || '').length === 0)) { objResult = mapResultGeocode(false, strAddress_a, '', 0, 0); objResult.error = 'No ' + objProvider.name + ' API key in Settings'; cb_a(objResult); }
	else { objProvider.geocode(objSettings_a || {}, strAddress_a, fnHTTP_a, cb_a); }
}

// the providers offering a kind: [{ code, name }]
function mapProviderList(strKind_a)
{
	var arrResult = [];
	var intI = 0;
	for (intI = 0; intI < g_arrMapProviders.length; intI++)
	{
		if (g_arrMapProviders[intI][strKind_a]) { arrResult.push({ code: g_arrMapProviders[intI].code, name: g_arrMapProviders[intI].name }); }
	}
	return arrResult;
}

// the most via points one route call takes through the provider named (0 = no limit; 0 for an unknown one too)
function mapProviderMaxVia(strCode_a)
{
	var objProvider = mapProviderFind(strCode_a);
	return (objProvider === null) ? 0 : objProvider.maxvia;
}

// from -> via (ordered by the provider when objOptions_a.optimise is not false) -> to
function mapProviderRoute(strCode_a, objSettings_a, objFrom_a, arrVia_a, objTo_a, objOptions_a, fnHTTP_a, cb_a)
{
	var objProvider = mapProviderFind(strCode_a);
	var objResult = null;
	if (objProvider === null) { objResult = mapResultRoute(false, null, '', 0, 0); objResult.error = 'No routing provider "' + strCode_a + '"'; cb_a(objResult); }
	else if (objProvider.route === null) { objResult = mapResultRoute(false, null, '', 0, 0); objResult.error = objProvider.name + ' does not route'; cb_a(objResult); }
	else if (objProvider.needskey && (String((objSettings_a || {}).key || '').length === 0)) { objResult = mapResultRoute(false, null, '', 0, 0); objResult.error = 'No ' + objProvider.name + ' API key in Settings'; cb_a(objResult); }
	else if ((objProvider.maxvia > 0) && (arrVia_a.length > objProvider.maxvia)) { objResult = mapResultRoute(false, null, '', 0, 0); objResult.error = objProvider.name + ' takes at most ' + objProvider.maxvia + ' via points a call (' + arrVia_a.length + ' given)'; cb_a(objResult); }
	else { objProvider.route(objSettings_a || {}, objFrom_a, arrVia_a, objTo_a, objOptions_a || {}, fnHTTP_a, cb_a); }
}

function mapProviderTiles(strCode_a, objSettings_a)
{
	var objProvider = mapProviderFind(strCode_a);
	return ((objProvider === null) || (objProvider.tiles === null)) ? null : objProvider.tiles(objSettings_a || {});
}

function mapResultGeocode(blnOk_a, varRequest_a, varResponse_a, intSegments_a, intMs_a)
{
	return { ok: blnOk_a, lat: 0, lng: 0, formatted: '', placeid: '', error: '', log: { request: varRequest_a, response: varResponse_a, segments: intSegments_a, ms: intMs_a } };
}

function mapResultRoute(blnOk_a, varRequest_a, varResponse_a, intSegments_a, intMs_a)
{
	return { ok: blnOk_a, order: [], legs: [], metres: 0, seconds: 0, polyline: '', error: '', log: { request: varRequest_a, response: varResponse_a, segments: intSegments_a, ms: intMs_a } };
}

$(document).ready(function() 
{
	var objCS = new cyborgShell('#ge-clicontainer', '#ge-clicommand', '#ge-clioutput', true);
	objCS.reset();

	$(window).resize(function() 
	{
		objCS.onResize();
	});

	// Also trigger the event on page load
	$(window).trigger('resize');

	// copy on select, as a terminal does - but only in the shell's own output: anywhere else (the text editor, a
	// form's fields, another window) selecting text to paste over must not replace what was copied
	document.addEventListener('mouseup', function() 
	{
		var objSelection = window.getSelection();
		var strText = objSelection ? objSelection.toString() : '';
		var objNode = (objSelection && objSelection.anchorNode) ? objSelection.anchorNode : null;
		var objElement = (objNode && (objNode.nodeType === 3)) ? objNode.parentNode : objNode;
		var objActive = document.activeElement;
		var blnEditing = objActive && ((objActive.tagName === 'TEXTAREA') || (objActive.tagName === 'INPUT') || objActive.isContentEditable);

		if ((strText !== '') && !blnEditing && objElement && objElement.closest && objElement.closest('#ge-clioutput') && navigator.clipboard)
		{
			navigator.clipboard.writeText(strText);
		}
	});
});
