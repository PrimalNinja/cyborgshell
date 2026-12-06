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
