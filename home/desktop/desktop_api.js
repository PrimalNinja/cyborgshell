function DesktopAPI(objDesktop_a) 
{
	// desktop layers (1501-2000): the z-order each full-desktop application's layer sits at (api.desktopLayerZ)
	var m_objDesktopLayers = { map: 1501, robotwars: 1601 };
	var ENABLEDRAGVISUALIZER = false;
	var USEJQUERYUIROTATABLE = false;
	var DRAGHEADERONLY = true;
	var DEFAULTWINDOWWIDTH = 400;
	var DEFAULTWINDOWHEIGHT = 300;
	var MINWINDOWWIDTH = 400;
	var MINWINDOWHEIGHT = 300;

	var EPSILON = 0.02;
	var PI = Math.PI;
	
    var m_objThis = this;

    var m_objCLIWindow = null;
	var m_objDesktop = objDesktop_a;
    var m_objOriginalCLI = null;

	// helpers

	function addDragAreaVisualizer(objFormHeader_a, objForm_a) 
	{
		// Remove existing visualizers
		api.desktop.element('.ge-dragareavisualizer').remove();
		
		var fltRotation = getCurrentRotation(objForm_a);
		var objOffset = objFormHeader_a.offset();
		
		// Get the ACTUAL dimensions the hit detection is using
		var intActualWidth = objFormHeader_a.width();
		var intActualHeight = objFormHeader_a.height();
		var intVisualWidth, intVisualHeight;
		
		if (is90or270(fltRotation)) 
		{
			// When rotated 90/270 degrees, width becomes height and vice versa (from your hit detection logic)
			intVisualWidth = intActualHeight * 2;  // Make twice as WIDE
			intVisualHeight = intActualWidth;
		} 
		else 
		{
			// 0/180 degrees
			intVisualWidth = intActualWidth;
			intVisualHeight = intActualHeight * 2;  // Make twice as TALL
		}
		
		// Adjust the offset based on which direction we're expanding
		var intAdjustedLeft = objOffset.left;
		var intAdjustedTop = objOffset.top;
		
		//if (is90or270(fltRotation)) {
			// For 90/270 degrees - expanding WIDTH to the RIGHT, so no left adjustment needed
			// intAdjustedLeft stays the same
		//} 
		//else 
		//{
			// For 0/180 degrees - expanding HEIGHT DOWN, so no top adjustment needed  
			// intAdjustedTop stays the same
		//}
		
		console.log('Header actual dimensions:', intActualWidth, 'x', intActualHeight);
		console.log('Header hit detection dimensions:', intVisualWidth, 'x', intVisualHeight);
		console.log('Header offset:', intAdjustedLeft, ',', intAdjustedTop);
		console.log('Form rotation:', fltRotation);
		
		// Create a visualizer that shows the EXACT hit detection area
		var objVisualizer = api.desktop.element('<div class="drag-area-visualizer ge-dragareavisualizer" style="position: fixed; left: ' + intAdjustedLeft + 'px; top: ' + intAdjustedTop + 'px; width: ' + intVisualWidth + 'px; height: ' + intVisualHeight + 'px; background: rgba(255,0,0,0.3); border: 2px dashed red; pointer-events: none; z-index: 10001;">');
		
		// Add text showing what this represents
		var intDragArea = Math.round(fltRotation * 180 / PI);
		var objLabel = api.desktop.element('<div style="position: absolute; top: -25px; left: 0px; background: red; color: white; padding: 2px 6px; font-size: 10px; font-family: monospace; white-space: nowrap;">DRAG AREA (' + intDragArea + '&#176;)</div>');
		objVisualizer.append(objLabel);
		
		api.desktop.element('body').append(objVisualizer);
		
		// Auto-remove after 5 seconds so it doesn't clutter
		setTimeout(function() 
		{
			objVisualizer.fadeOut(1000, function() 
			{
				objVisualizer.remove();
			});
		}, 5000);
		
		// Store reference for manual cleanup
		objForm_a.data('dragVisualizer', objVisualizer);
	}

    function applyBoundsChecking(objPosition_a, objBoundingDimensions_a) 
	{
        var intScreenWidth = api.desktop.element(window).width();
        var intScreenHeight = api.desktop.element(window).height();
        
        // a window can be dragged partly off any edge, out of the way, but a sliver of it always stays on the screen
        // to double-click or double-tap, which brings it fully back (bringFormIntoView)
        // (measured on what is seen: a turned window's shape sits offsetX / offsetY from its left / top)
        var intKeep = 60;
        var fltOffsetX = objBoundingDimensions_a.offsetX || 0;
        var fltOffsetY = objBoundingDimensions_a.offsetY || 0;

        if (objPosition_a.left + fltOffsetX < intKeep - objBoundingDimensions_a.width)
		{
            objPosition_a.left = intKeep - objBoundingDimensions_a.width - fltOffsetX;
        }
        if (objPosition_a.top + fltOffsetY < intKeep - objBoundingDimensions_a.height)
		{
            objPosition_a.top = intKeep - objBoundingDimensions_a.height - fltOffsetY;
        }
        if (objPosition_a.left + fltOffsetX > intScreenWidth - intKeep) 
		{
            objPosition_a.left = intScreenWidth - intKeep - fltOffsetX;
        }
        if (objPosition_a.top + fltOffsetY > intScreenHeight - intKeep) 
		{
            objPosition_a.top = intScreenHeight - intKeep - fltOffsetY;
        }
    }

	// a window fully back on the screen, 20px in from the edges, however far it was dragged out and whichever way it
	// is turned (measured as it is on the screen, so a side seat's window, turned 90 degrees, comes back right too)
	function bringFormIntoView(strFormID_a) 
	{
		var objForm = api.desktop.element('#' + strFormID_a);
		var intScreenWidth = api.desktop.element(window).width();
		var intScreenHeight = api.desktop.element(window).height();
		var intMargin = 20;
		var objRect = null;
		var fltShiftX = 0;
		var fltShiftY = 0;

		if ((objForm.length > 0) && objForm[0].getBoundingClientRect)
		{
			objRect = objForm[0].getBoundingClientRect();
			if ((objRect.width + intMargin * 2 > intScreenWidth) || (objRect.left < intMargin))
			{
				fltShiftX = intMargin - objRect.left;
			}
			else if (objRect.right > intScreenWidth - intMargin)
			{
				fltShiftX = (intScreenWidth - intMargin) - objRect.right;
			}
			if ((objRect.height + intMargin * 2 > intScreenHeight) || (objRect.top < intMargin))
			{
				fltShiftY = intMargin - objRect.top;
			}
			else if (objRect.bottom > intScreenHeight - intMargin)
			{
				fltShiftY = (intScreenHeight - intMargin) - objRect.bottom;
			}
			if ((fltShiftX !== 0) || (fltShiftY !== 0))
			{
				objForm.css({
					'left': ((parseFloat(objForm.css('left')) || 0) + fltShiftX) + 'px',
					'top': ((parseFloat(objForm.css('top')) || 0) + fltShiftY) + 'px'
				});
			}
		}
	}

	function callFormEvent(objFormInstance_a, strEventName_a /* ...variable parameters */) 
	{
		var objResult = null;
		var strEventName = 'Form_' + strEventName_a;
		
		// Check if the form instance has this method
		if (objFormInstance_a && typeof objFormInstance_a[strEventName] === 'function') 
		{
			// Extract parameters after the first two using arguments
			var arrParameters = Array.prototype.slice.call(arguments, 2);
			
			// Call the method with the parameters using apply()
			objResult = objFormInstance_a[strEventName].apply(objFormInstance_a, arrParameters);
		}
		
		return objResult;
	}

	// one dialog over the page (gs-dtdialog-* in desktop.css); cb_a as the api's dialog functions describe
	function showDialog(strKind_a, strMessage_a, strDefault_a, cb_a)
	{
		var strHTML = '';
		var objDialog = null;
		var arrLines = String(strMessage_a === undefined || strMessage_a === null ? '' : strMessage_a).split('\n');
		var intI = 0;

		function text(strValue_a)
		{
			return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
		}

		strHTML += '<div class="gs-dtdialog-overlay ge-dtdialog">';
		strHTML += '<div class="gs-dtdialog" role="dialog">';
		strHTML += '<div class="gs-dtdialog-message">';
		for (intI = 0; intI < arrLines.length; intI++)
		{
			strHTML += '<div>' + text(arrLines[intI]) + '</div>';
		}
		strHTML += '</div>';
		if (strKind_a === 'prompt')
		{
			strHTML += '<input type="text" class="gs-dtdialog-input ge-dtdialog-input" value="' + text(strDefault_a) + '">';
		}
		strHTML += '<div class="gs-dtdialog-buttons">';
		if (strKind_a !== 'alert')
		{
			strHTML += '<button type="button" class="gs-dtdialog-button ge-dtdialog-cancel">Cancel</button>';
		}
		strHTML += '<button type="button" class="gs-dtdialog-button ge-dtdialog-ok">OK</button>';
		strHTML += '</div></div></div>';

		$('body').append(strHTML);
		objDialog = $('.ge-dtdialog').last();

		function finish(varResult_a)
		{
			objDialog.remove();
			if (typeof cb_a === 'function')
			{
				cb_a(varResult_a);
			}
		}

		objDialog.find('.ge-dtdialog-ok').on('click', function()
		{
			if (strKind_a === 'prompt')
			{
				finish(String(objDialog.find('.ge-dtdialog-input').val() || ''));
			}
			else if (strKind_a === 'confirm')
			{
				finish(true);
			}
			else
			{
				finish(undefined);
			}
		});
		objDialog.find('.ge-dtdialog-cancel').on('click', function()
		{
			finish((strKind_a === 'prompt') ? null : false);
		});
		objDialog.on('keydown', function(objEvent_a)
		{
			if ((objEvent_a.key === 'Escape') || (objEvent_a.keyCode === 27))
			{
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
				objDialog.find('.ge-dtdialog-cancel, .ge-dtdialog-ok').last().trigger('click');
			}
			else if (((objEvent_a.key === 'Enter') || (objEvent_a.keyCode === 13)) && (strKind_a === 'prompt'))
			{
				objEvent_a.preventDefault();
				objDialog.find('.ge-dtdialog-ok').trigger('click');
			}
		});
		if (strKind_a === 'prompt')
		{
			objDialog.find('.ge-dtdialog-input').trigger('focus').select();
		}
		else
		{
			objDialog.find('.ge-dtdialog-ok').trigger('focus');
		}
	}

	function closeForm(strFormID_a, blnForceClose_a) 
	{
		var blnForceClose = blnForceClose_a || false;
		var objFormToClose = null;

		var objForm = api.desktop.element('#' + strFormID_a);
		var objIndicator = objForm.data('dragIndicator');
		if (objIndicator) 
		{
			objIndicator.remove();
		}
	
		// Find the form
		for (var intI = 0; intI < api.desktop.forms.length; intI++) 
		{
			if (api.desktop.forms[intI].formID === strFormID_a) 
			{
				objFormToClose = api.desktop.forms[intI];
				break;
			}
		}
		
		if (objFormToClose) 
		{
			var objFormInstance = objFormToClose.formInstance;
			
			// Check if form can be closed
			if (blnForceClose || objFormInstance.Form_canClose()) 
			{
				// Call onBeforeClose for cleanup
				callFormEvent(objFormInstance, 'onBeforeClose');

				// any seats it named show their own names again
				if (api.desktop.isFunction(api.desktop.clearSeatNames))
				{
					api.desktop.clearSeatNames(strFormID_a);
				}
					
				// Remove DOM element
				api.desktop.element('#' + strFormID_a).remove();
				
				// Remove from forms array
				api.desktop.forms.splice(intI, 1);
				
				// Handle application closure if needed
				if (!blnForceClose) 
				{
					var objApplication = isMainForm(strFormID_a);
					if (objApplication) 
					{
						api.desktop.closeApplication(objApplication.applicationID);
					}
				}
			}
		}

		debugForms('closeForm');
	}
	
	function debugForms(strFrom_a)
	{
		console.log(strFrom_a + ' forms:');
		for (var intI = 0; intI < api.desktop.forms.length; intI++) 
		{
			console.log('  ' + api.desktop.forms[intI].formID);
		}
	}
	
	function findApplicationIDByID(strID_a)
	{
		var intI;
		var strResult = "";

		if (!strID_a) 
		{
			strResult = getGUID();
		} 
		else 
		{
			// Check applications by applicationID
			for (intI = 0; intI < api.desktop.applications.length; intI++) 
			{
				if (api.desktop.applications[intI].applicationID === strID_a) 
				{
					strResult = strID_a;
					break;
				}
			}
			// If not found, check forms by formID
			if (!strResult) 
			{
				for (intI = 0; intI < api.desktop.forms.length; intI++) 
				{
					if (api.desktop.forms[intI].formID === strID_a) 
					{
						strResult = api.desktop.forms[intI].applicationID;
						break;
					}
				}
			}

			// Still not found, make a new one
			if (!strResult) 
			{
				strResult = strID_a;
			}
		}

		return strResult;
	}

	function getBoundingDimensions(objElement_a, fltRotation_a) 
	{
        var intCurrentWidth = objElement_a.width();
        var intCurrentHeight = objElement_a.height();
        var intBoundingWidth, intBoundingHeight;
        
        if (is90or270(fltRotation_a)) 
		{
            intBoundingWidth = intCurrentHeight;
            intBoundingHeight = intCurrentWidth;
        } 
		else 
		{
            intBoundingWidth = intCurrentWidth;
            intBoundingHeight = intCurrentHeight;
        }
        
        // offsetX / offsetY: where the turned shape appears on the screen relative to the window's left / top
        return { width: intBoundingWidth, height: intBoundingHeight, offsetX: (intCurrentWidth - intBoundingWidth) / 2, offsetY: (intCurrentHeight - intBoundingHeight) / 2 };
    }

	function getCurrentRotation(objElement_a) 
	{
		var str = objElement_a.css('transform');
		var fltRotation = 0;
		
		if (str && str !== 'none') 
		{
			
			// Handle matrix() transforms 
			if (str.includes('matrix')) 
			{
				var arrValues = str.match(/matrix.*\((.+)\)/);
				if (arrValues) 
				{
					var arrParts = arrValues[1].split(', ');
					if (arrParts.length >= 4) 
					{
						var a = parseFloat(arrParts[0]);
						var b = parseFloat(arrParts[1]);
						// Calculate rotation in radians from matrix values
						fltRotation = Math.atan2(b, a);
					}
				}
			} 
			else if (str.includes('rotate')) 
			{
				// Extract the rotation value - should be in radians
				var strRotation = str.replace(/.*rotate\(/, '').replace(/\).*/, '').replace('rad', '');
				fltRotation = parseFloat(strRotation);
			}
		}
		
		
		// Ensure we return a valid number
		if (isNaN(fltRotation)) {
			console.warn('Rotation calculation returned NaN, defaulting to 0');
			fltRotation = 0;
		}
		
		return fltRotation;
	}

	function getRotationByOrientation(strOrientation_a)
	{
		var fltResult = 0;
		
		if (strOrientation_a) 
		{
			switch(strOrientation_a) 
			{
				case '^': fltResult = 0; break;	// 0 degrees
				case 'v': fltResult = 3.1416; break;	// 180 degrees
				case '>': fltResult = 1.5708; break;	// 90 degrees
				case '<': fltResult = 4.7124; break;	// 270 degrees
				default: fltResult = 0; break;	// 0 degrees
			}
		}
		
		return fltResult;
	}

	function handleUserSpaceRotation(objElement_a, intMouseX_a, intMouseY_a) 
	{
		var objUserAtPosition = m_objDesktop.getUserSpaceAtPosition(intMouseX_a, intMouseY_a);
		
		if (objUserAtPosition) 
		{
			var fltRotation = getRotationByOrientation(objUserAtPosition.orientation);

			// the window is now held by whoever's space it was dragged into (it is still owned by whoever opened
			// it): dragged to Root's dock it faces Root and Root's keyboard types into it, until it is dragged back
			objElement_a.data('heldBy', String(objUserAtPosition.id));
			
			objElement_a.css({
				'transform': 'rotate(' + fltRotation + 'rad)',
				'transition': 'transform 0.3s ease'
			});
			resizeCursors(objElement_a);
			
			if (USEJQUERYUIROTATABLE)
			{
				objElement_a.rotatable('angle', fltRotation);
			}
			else
			{
				if (ENABLEDRAGVISUALIZER)
				{
					// Show drag area after rotation completes
					setTimeout(function() {
						var objFormHeader = objElement_a.find('.ge-formheader');
						if (objFormHeader.length > 0) {
							addDragAreaVisualizer(objFormHeader, objElement_a);
						}
					}, 400); // Wait for transition to complete
				}
			}
		}
	}

	// the resize of a rotated window, part one: jQuery UI reads the pointer in screen axes and hands dx, dy to the
	// handle's own rule (_change[axis]). On a rotated window that is the wrong frame, so the instance's rules are
	// wrapped once to turn the pointer's movement into the window's own axes first (the rotation undone). Done here,
	// before jQuery UI works out the size, because its resize callback only fires when its own sums changed something:
	// pulling the visual bottom of a 90° window straight down has dx = 0 for its east handle, so nothing happened
	function rotateResizeInput(objInstance_a, objForm_a)
	{
		var objRules = objInstance_a._change;
		var objRotated = {};
		var strAxis = '';

		function wrap(fnRule_a)
		{
			return function(objEvent_a, intDX_a, intDY_a)
			{
				var objStart = objForm_a.data('ge-resize');
				var fltCos = 1;
				var fltSin = 0;

				if (objStart && (Math.abs(objStart.rotation) > EPSILON))
				{
					fltCos = Math.cos(objStart.rotation);
					fltSin = Math.sin(objStart.rotation);
				}

				return fnRule_a.call(objInstance_a, objEvent_a, intDX_a * fltCos + intDY_a * fltSin, -intDX_a * fltSin + intDY_a * fltCos);
			};
		}

		if (!objInstance_a._geRotatedInput)
		{
			// the four edges only: the corner rules (ne, sw...) call this._change.n and .e themselves, so they get the
			// turned movement through those, and wrapping them too would turn it twice
			for (strAxis in objRules)
			{
				if (typeof objRules[strAxis] === 'function')
				{
					objRotated[strAxis] = (strAxis.length === 1) ? wrap(objRules[strAxis]) : objRules[strAxis];
				}
			}
			objInstance_a._change = objRotated;
			objInstance_a._geRotatedInput = true;
		}
	}

	// the resize of a rotated window, part two: the size is right now (rotateResizeInput), but jQuery UI moves css left/top
	// as if the window were upright, so the wrong visual edge stays put. The box rotates about its centre, so the centre is
	// what is moved: by half the size change towards the edge being pulled, in the window's axes, turned back into screen
	// axes. ui.size and ui.position are jQuery UI's own objects, so what is set here is what it applies
	function resizeRotated(objForm_a, objUI_a)
	{
		var objStart = objForm_a.data('ge-resize');
		var fltCos = 0;
		var fltSin = 0;
		var intDWidth = 0;
		var intDHeight = 0;
		var fltCentreX = 0;
		var fltCentreY = 0;

		if (objStart && (Math.abs(objStart.rotation) > EPSILON))
		{
			fltCos = Math.cos(objStart.rotation);
			fltSin = Math.sin(objStart.rotation);
			intDWidth = objUI_a.size.width - objStart.width;
			intDHeight = objUI_a.size.height - objStart.height;
			if (objStart.axis.indexOf('e') >= 0) { fltCentreX = intDWidth / 2; }
			if (objStart.axis.indexOf('w') >= 0) { fltCentreX = -intDWidth / 2; }
			if (objStart.axis.indexOf('s') >= 0) { fltCentreY = intDHeight / 2; }
			if (objStart.axis.indexOf('n') >= 0) { fltCentreY = -intDHeight / 2; }
			objUI_a.position.left = Math.round(objStart.left + (fltCentreX * fltCos - fltCentreY * fltSin) - intDWidth / 2);
			objUI_a.position.top = Math.round(objStart.top + (fltCentreX * fltSin + fltCentreY * fltCos) - intDHeight / 2);
		}
	}

	// the resize cursors of a rotated window: jQuery UI's are for an upright one, so the handle at the visual bottom of a
	// 90° window showed the left-right cursor and the corners the wrong diagonal. Each handle's own direction is turned
	// by the rotation and the cursor of the nearest screen direction set on it
	function resizeCursors(objForm_a)
	{
		var fltRotation = getCurrentRotation(objForm_a);
		var fltCos = Math.cos(fltRotation);
		var fltSin = Math.sin(fltRotation);
		var objDirections = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [1, -1], nw: [-1, -1], se: [1, 1], sw: [-1, 1] };
		var arrCursors = ['n-resize', 'ne-resize', 'e-resize', 'se-resize', 's-resize', 'sw-resize', 'w-resize', 'nw-resize'];
		var strAxis = '';
		var fltX = 0;
		var fltY = 0;
		var intIndex = 0;

		for (strAxis in objDirections)
		{
			if (objDirections.hasOwnProperty(strAxis))
			{
				fltX = objDirections[strAxis][0] * fltCos - objDirections[strAxis][1] * fltSin;
				fltY = objDirections[strAxis][0] * fltSin + objDirections[strAxis][1] * fltCos;
				// the angle clockwise from straight up (screen y points down), in eighths of a turn
				intIndex = ((Math.round(Math.atan2(fltX, -fltY) / (PI / 4)) % 8) + 8) % 8;
				objForm_a.find('.ge-resizehandle-' + strAxis).css('cursor', arrCursors[intIndex]);
			}
		}
	}

	function is90or270(rad) 
	{
		var a = ((rad % (2 * PI)) + 2 * PI) % (2 * PI);
		return (Math.abs(a - PI/2) < EPSILON || Math.abs(a - 3*PI/2) < EPSILON);
	}

	function isMainForm(strFormID_a)
	{
		var objResult = null;
		
		for (var intI = 0; intI < api.desktop.applications.length; intI++) 
		{
			var objApplication = api.desktop.applications[intI];
			if (objApplication.primaryForm.m_strFormID === strFormID_a) 
			{
				objResult = objApplication;
				break;
			}
		}
		
		return objResult;
	}

	function makeFormDraggable(objForm_a, objFormHeader_a) 
	{
		// Local enclosed functions for common drag operations
		function updateFormPosition(intX_a, intY_a, intStartX_a, intStartY_a) 
		{
			var intNewLeft = intX_a - intStartX_a;
			var intNewTop = intY_a - intStartY_a;
			
			var intCurrentRotation = getCurrentRotation(objForm_a);
			var objBoundingDimensions = getBoundingDimensions(objForm_a, intCurrentRotation);
			var objPosition = { left: intNewLeft, top: intNewTop };
			
			applyBoundsChecking(objPosition, objBoundingDimensions);
			
			objForm_a.css({
				'left': objPosition.left + 'px',
				'top': objPosition.top + 'px'
			});
			
			handleUserSpaceRotation(objForm_a, intX_a, intY_a);
		}
		
		function cleanupDrag() 
		{
			objForm_a.css('transition', '');
			api.desktop.element('body').removeClass('gs-dragging');
		}

		// where the window is: its css left/top, which is what updateFormPosition sets. Not offset(): for a rotated
		// window offset() is the rotated bounding box, so a drag started from it jumped the window on the first move,
		// out from under the pointer (and over an iframe, which swallows the mouseup - the window then stayed in drag)
		function formPosition()
		{
			return { left: parseFloat(objForm_a.css('left')) || 0, top: parseFloat(objForm_a.css('top')) || 0 };
		}

		// while a drag is on, nothing underneath takes the pointer: iframes (a video player) would eat the mouseup
		function beginDrag()
		{
			api.desktop.element('body').addClass('gs-dragging');
			if (api.desktop.element('#gs-dragging-style').length === 0)
			{
				api.desktop.element('head').append('<style id="gs-dragging-style">body.gs-dragging iframe, body.gs-dragging embed, body.gs-dragging object { pointer-events: none !important; }</style>');
			}
		}
		
		var objDragObject = objForm_a;
		if (DRAGHEADERONLY)
		{
			objDragObject = objFormHeader_a;
		}
		
		function isPointInHeader(intX_a, intY_a) 
		{
			var objOffset = objDragObject.offset();
			var fltRotation = getCurrentRotation(objForm_a);
			
			// Get the VISUAL bounding dimensions (what user sees) - EXPANDED
			var intActualWidth = objDragObject.width();
			var intActualHeight = objDragObject.height();
			var intVisualWidth, intVisualHeight;
			
			if (is90or270(fltRotation)) 
			{
				// When rotated 90/270 degrees, make drag area twice as WIDE to the right
				intVisualWidth = intActualHeight * 2;
				intVisualHeight = intActualWidth;
			} 
			else 
			{
				// 0/180 degrees, make drag area twice as TALL down
				intVisualWidth = intActualWidth;
				intVisualHeight = intActualHeight * 2;
			}
			
			// Use expanded dimensions for hit detection
			return (intX_a >= objOffset.left && 
					intX_a <= objOffset.left + intVisualWidth &&
					intY_a >= objOffset.top && 
					intY_a <= objOffset.top + intVisualHeight);
		}
		
		// Mouse drag handlers
		objDragObject.on('mousedown', function(objEvent_a) 
		{
			// Don't start mouse drag if touch drag is active
			if (!objForm_a.data('dragging')) 
			{
				var objOffset = formPosition();
				var strFormID = objForm_a.attr('id');
				
				beginDrag();
				objForm_a.data('mouseDragging', 
				{
					startX: objEvent_a.clientX - objOffset.left,
					startY: objEvent_a.clientY - objOffset.top,
					isDragging: true
				});
				
				api.desktop.element(document).on('mousemove.drag' + strFormID, function(objEvent_a)  
				{
					var objDragData = objForm_a.data('mouseDragging');
					if (objDragData && objDragData.isDragging) 
					{
						updateFormPosition(objEvent_a.clientX, objEvent_a.clientY, objDragData.startX, objDragData.startY);
					}
				});
				
				api.desktop.element(document).on('mouseup.drag' + strFormID, function(objEvent_a)  
				{
					objForm_a.removeData('mouseDragging');
					cleanupDrag();
					api.desktop.element(document).off('mousemove.drag' + strFormID);
					api.desktop.element(document).off('mouseup.drag' + strFormID);
				});
				
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
			}
		});

		// Touch event handlers - properly multi-touch aware
		objDragObject.on('touchstart', function(objEvent_a)  
		{
			// Don't start touch drag if mouse drag is active
			if (!objForm_a.data('mouseDragging')) 
			{
				var objOffset = formPosition();
				var objRelevantTouch = null;
				
				// Find the touch that actually hit THIS form's header
				for (var intI = 0; intI < objEvent_a.originalEvent.touches.length; intI++) 
				{
					var objTouch = objEvent_a.originalEvent.touches[intI];
					
					if (isPointInHeader(objTouch.clientX, objTouch.clientY)) 
					{
						objRelevantTouch = objTouch;
						break;
					}
				}
				
				if (objRelevantTouch) 
				{
					beginDrag();
					objForm_a.data('dragging', 
					{
						touchId: objRelevantTouch.identifier,
						startX: objRelevantTouch.clientX - objOffset.left,
						startY: objRelevantTouch.clientY - objOffset.top,
						isDragging: true
					});
					
					objEvent_a.preventDefault();
					objEvent_a.stopPropagation();
				}
			}
		});

		objForm_a.on('touchmove', function(objEvent_a)  
		{
			var objDragData = objForm_a.data('dragging');
			if (objDragData && objDragData.isDragging) 
			{
				// Find OUR specific touch by ID
				var objTouch = null;
				for (var intI = 0; intI < objEvent_a.originalEvent.touches.length; intI++) 
				{
					if (objEvent_a.originalEvent.touches[intI].identifier === objDragData.touchId) 
					{
						objTouch = objEvent_a.originalEvent.touches[intI];
						break;
					}
				}
				
				if (objTouch) 
				{
					updateFormPosition(objTouch.clientX, objTouch.clientY, objDragData.startX, objDragData.startY);
				}
				
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
			}
		});

		objForm_a.on('touchend', function(objEvent_a)  
		{
			var objDragData = objForm_a.data('dragging');
			if (objDragData && objDragData.isDragging) 
			{
				// Check if OUR touch ended
				var blnTouchEnded = true;
				for (var intI = 0; intI < objEvent_a.originalEvent.touches.length; intI++) 
				{
					if (objEvent_a.originalEvent.touches[intI].identifier === objDragData.touchId) 
					{
						blnTouchEnded = false;
						break;
					}
				}
				
				if (blnTouchEnded) 
				{
					objForm_a.removeData('dragging');
					cleanupDrag();
				}

				// only a touch that was dragging the window is kept from the browser (any other touch in the window -
				// a button, a list, a field - goes on to become its click)
				objEvent_a.preventDefault();
				objEvent_a.stopPropagation();
			}
		});
	}

	// ---- taps in windows: the browser makes a click of a touch only when it's the only finger on the screen, so at
	// a table where several people touch at once their taps would come to nothing. Each finger is followed here: a
	// touch that starts and ends on a control, without moving much, is a tap - a click for buttons, rows and the
	// rest, focus for a text field (or the table's keyboard, if that's set), the list for a drop-down. Handled here,
	// the browser's own click is held back so nothing happens twice
	var m_objTaps = {};

	function tapControl(objElement_a, objForm_a)
	{
		var objResult = null;
		var objElement = objElement_a;

		while (objElement && (objElement !== objForm_a) && !objResult)
		{
			if ((objElement.nodeType === 1) && (/^(BUTTON|A|SELECT|INPUT|TEXTAREA|LABEL|TR|LI)$/.test(objElement.tagName)))
			{
				objResult = objElement;
			}
			else if ((objElement.nodeType === 1) && objElement.getAttribute && (objElement.getAttribute('role') === 'button'))
			{
				objResult = objElement;
			}
			else if ((objElement.nodeType === 1) && hasClickHandler(objElement))
			{
				// anything with a click of its own (a tile, a span in a popup, a parent handling its children's)
				objResult = objElement;
			}
			objElement = objElement.parentNode;
		}

		return objResult;
	}

	function hasClickHandler(objElement_a)
	{
		var objEvents = (window.jQuery && window.jQuery._data) ? window.jQuery._data(objElement_a, 'events') : null;

		return !!(objEvents && objEvents.click && (objEvents.click.length > 0)) || (typeof objElement_a.onclick === 'function');
	}

	function isTextField(objElement_a)
	{
		return (objElement_a.tagName === 'TEXTAREA') || ((objElement_a.tagName === 'INPUT') && (/^(text|search|email|url|tel|password|number|)$/.test(String(objElement_a.getAttribute('type') || '').toLowerCase())));
	}

	// the root participant: the one at the physical keyboard
	function isRootUserID(strUserID_a)
	{
		var arrUsers = api.desktop.users || [];
		var intI = 0;
		var blnResult = false;

		for (intI = 0; intI < arrUsers.length; intI++)
		{
			if ((arrUsers[intI].type === 'root') && (String(arrUsers[intI].id) === String(strUserID_a)))
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	// a text field tapped. Windows are open to many people round the table at once and only Root has the physical
	// keyboard. A window is owned by whoever opened it and held by whoever's dock it was last dragged to (the owner
	// until then): held by Root - Fred dragged his window to Root's dock for help - the field takes the focus and
	// Root's physical keyboard types into it, and the on-screen keyboard opens as well when the Table keyboard
	// setting is on (both work); held by anyone else, the table's on-screen keyboard opens facing them. Which side
	// of the table they sit on does not come into it.
	function tapTextField(objField_a, strUserID_a)
	{
		var objSettings = null;
		var blnOnScreen = false;
		var objWindow = api.desktop.element(objField_a).closest('.ge-form');
		var strHolderID = (objWindow.length > 0 && objWindow.data('heldBy')) ? String(objWindow.data('heldBy')) : String(strUserID_a);

		try
		{
			objSettings = JSON.parse(window.localStorage.getItem('cyborgshell-config-desktop') || '{}') || {};
		}
		catch (objError_a)
		{
			objSettings = {};
		}

		blnOnScreen = isRootUserID(strHolderID) ? !!objSettings.formKeyboard : true;

		// held by root: the field takes the focus, so root's physical keyboard types into it whatever else happens
		if (isRootUserID(strHolderID))
		{
			objField_a.focus();
		}

		if (blnOnScreen && !objField_a.readOnly && !objField_a.disabled && (objField_a.getAttribute('type') !== 'password') && api.desktop.isFunction(api.desktop.openKeyboard))
		{
			api.desktop.openKeyboard({
				userID: strHolderID,
				prompt: objField_a.getAttribute('placeholder') || objField_a.getAttribute('name') || 'Type',
				text: objField_a.value,
				done: function(strText_a)
				{
					objField_a.value = String(strText_a);
					api.desktop.element(objField_a).trigger('input').trigger('change');
				}
			});
		}
		else
		{
			objField_a.focus();
		}
	}

	// for anything else that should take taps from several fingers at once (the desktop's popups, its launcher)
	api.desktop.bindTaps = function(objElement_a, strUserID_a)
	{
		bindTaps(api.desktop.element(objElement_a), strUserID_a);
	};

	function bindTaps(objForm_a, strUserID_a)
	{
		objForm_a[0].addEventListener('touchstart', function(objEvent_a)
		{
			var intI = 0;
			var objTouch = null;

			for (intI = 0; intI < objEvent_a.changedTouches.length; intI++)
			{
				objTouch = objEvent_a.changedTouches[intI];
				m_objTaps[objTouch.identifier] = { x: objTouch.clientX, y: objTouch.clientY, time: Date.now(), target: objTouch.target };
			}
		}, true);
		objForm_a[0].addEventListener('touchend', function(objEvent_a)
		{
			var intI = 0;
			var objTouch = null;
			var objTap = null;
			var objControl = null;
			var blnHandled = false;

			for (intI = 0; intI < objEvent_a.changedTouches.length; intI++)
			{
				objTouch = objEvent_a.changedTouches[intI];
				objTap = m_objTaps[objTouch.identifier];
				delete m_objTaps[objTouch.identifier];
				if (objTap && !objForm_a.data('dragging') && (Math.abs(objTouch.clientX - objTap.x) < 14) && (Math.abs(objTouch.clientY - objTap.y) < 14) && (Date.now() - objTap.time < 800))
				{
					objControl = tapControl(objTap.target, objForm_a[0]);
					if (objControl && !objControl.disabled)
					{
						blnHandled = true;
						if (isTextField(objControl))
						{
							tapTextField(objControl, strUserID_a);
						}
						else if (objControl.tagName === 'SELECT')
						{
							objControl.focus();
							if (typeof objControl.showPicker === 'function')
							{
								try
								{
									objControl.showPicker();
								}
								catch (objError_a)
								{
									// the browser opens it its own way
								}
							}
						}
						else
						{
							// the click goes to what was touched, so a row's or a button's own handlers see it
							objTap.target.click();
						}
					}
				}
			}
			if (blnHandled)
			{
				objEvent_a.preventDefault();
			}
		}, true);
		objForm_a[0].addEventListener('touchcancel', function(objEvent_a)
		{
			var intI = 0;

			for (intI = 0; intI < objEvent_a.changedTouches.length; intI++)
			{
				delete m_objTaps[objEvent_a.changedTouches[intI].identifier];
			}
		}, true);
	}

	// how big a new window opens: the form's own Form_getWindowSize() if it has one, otherwise big - about three
	// quarters of the screen (capped), so programs open ready to use rather than as a small box
	function getWindowSize(objFormInstance_a)
	{
		var objResult = null;
		var objAsked = null;
		var intScreenWidth = api.desktop.element(window).width() || 1024;
		var intScreenHeight = api.desktop.element(window).height() || 768;

		if (objFormInstance_a && api.desktop.isFunction(objFormInstance_a.Form_getWindowSize))
		{
			objAsked = objFormInstance_a.Form_getWindowSize();
		}
		if (objAsked && objAsked.width && objAsked.height)
		{
			objResult = { width: Math.round(objAsked.width), height: Math.round(objAsked.height) };
		}
		else
		{
			objResult = {
				width: Math.max(DEFAULTWINDOWWIDTH, Math.min(1400, Math.round(intScreenWidth * 0.72))),
				height: Math.max(DEFAULTWINDOWHEIGHT, Math.min(950, Math.round(intScreenHeight * 0.7)))
			};
		}
		// the screen is the ceiling: a window never opens wider than the screen, or taller than the room between the
		// docks (a form that asks for 900 x 680 on a phone opened 900 wide, its close button off the right edge and
		// its toolbars with nothing to fit to)
		// (and no smaller than the least a window may be: a form that asks for a share of a small screen gets that
		// least, or all the screen has)
		objResult.width = Math.min(Math.max(objResult.width, MINWINDOWWIDTH), Math.max(240, intScreenWidth - 16));
		objResult.height = Math.min(Math.max(objResult.height, MINWINDOWHEIGHT), Math.max(200, intScreenHeight - 160));

		return objResult;
	}

	function positionFormForUser(objForm_a, strUserID_a, fltRotation_a, intWindowWidth_a, intWindowHeight_a) 
	{
		var intScreenWidth = api.desktop.element(window).width();
		var intScreenHeight = api.desktop.element(window).height();
		var intWindowWidth = intWindowWidth_a || DEFAULTWINDOWWIDTH;
		var intWindowHeight = intWindowHeight_a || DEFAULTWINDOWHEIGHT;
		var intTop = 100;
		var intLeft = 100;
		
		if (strUserID_a) 
		{
			var objUser = m_objDesktop.findUserByID(strUserID_a);
			var objDimensions = m_objDesktop.calculateSpaceForUser(strUserID_a);
			
			if (objUser && objDimensions) 
			{
				// Center horizontally within user's space
				intLeft = objDimensions.left + (objDimensions.width - intWindowWidth) / 2;
				
				// Position close to user based on their table side
				// centred vertically on the screen, in front of them (side seats are placed along their side below)
				intTop = (intScreenHeight - intWindowHeight) / 2;
				if (api.desktop.leftorder.indexOf(strUserID_a) !== -1) 
				{
					// Left user - position at right of their space (close to them)
					intLeft = objDimensions.left + objDimensions.width - intWindowWidth - 20;
					intTop = objDimensions.top + (objDimensions.height - intWindowHeight) / 2;
				} 
				else if (api.desktop.rightorder.indexOf(strUserID_a) !== -1) 
				{
					// Right user - position at left of their space (close to them)
					intLeft = objDimensions.left + 20;
					intTop = objDimensions.top + (objDimensions.height - intWindowHeight) / 2;
				}
				
				// Ensure window stays within screen bounds, clear of the docks at the top and bottom edges
				// (a window as wide as the screen allows sits in the middle of it)
				intLeft = Math.max(Math.min(20, (intScreenWidth - intWindowWidth) / 2), Math.min(intLeft, intScreenWidth - intWindowWidth - 20));
				intTop = Math.max(Math.min(100, (intScreenHeight - intWindowHeight) / 2), Math.min(intTop, intScreenHeight - intWindowHeight - 100));
			}
		}
		
		// Apply calculated position
		objForm_a.css({
			'top': intTop + 'px',
			'left': intLeft + 'px'
		});
		
		// Apply rotation to the form
		objForm_a.css('transform', 'rotate(' + fltRotation_a + 'rad)');
		objForm_a.css('transform-origin', 'center center');
	}

	// whether an on-screen keyboard is up (one that isn't hidden)
	function keyboardOpen()
	{
		var blnResult = false;

		api.desktop.element('.ge-keyboard').each(function()
		{
			if (api.desktop.element(this).css('display') !== 'none')
			{
				blnResult = true;
			}
		});

		return blnResult;
	}

	// the window at the front that can be closed ('' if none)
	function frontFormID()
	{
		var strResult = '';
		var intTop = -1;
		var intZ = 0;
		var objElement = null;
		var intI = 0;

		for (intI = 0; intI < api.desktop.forms.length; intI++)
		{
			objElement = api.desktop.element('#' + api.desktop.forms[intI].formID);
			intZ = parseInt(objElement.css('z-index'), 10) || 0;
			if (api.desktop.forms[intI].closable && (objElement.length > 0) && (objElement.css('display') !== 'none') && (intZ >= intTop))
			{
				intTop = intZ;
				strResult = api.desktop.forms[intI].formID;
			}
		}

		return strResult;
	}

	// the screen less the places' docks at its edges and a margin: where an almost full screen window goes
	function freeArea()
	{
		var intMargin = 10;
		var fltWidth = window.innerWidth;
		var fltHeight = window.innerHeight;
		var objInsets = { top: 0, right: 0, bottom: 0, left: 0 };
		var arrUsers = api.desktop.users || [];
		var objSpace = null;
		var objRect = null;
		var intI = 0;

		for (intI = 0; intI < arrUsers.length; intI++)
		{
			objSpace = arrUsers[intI].spaceID ? document.getElementById(arrUsers[intI].spaceID) : null;
			if (objSpace)
			{
				objRect = objSpace.getBoundingClientRect();
				if ((objRect.width > 0) && (objRect.height > 0))
				{
					if (objRect.width >= objRect.height)
					{
						if ((objRect.top + objRect.height / 2) > (fltHeight / 2))
						{
							objInsets.bottom = Math.max(objInsets.bottom, fltHeight - objRect.top);
						}
						else
						{
							objInsets.top = Math.max(objInsets.top, objRect.bottom);
						}
					}
					else if ((objRect.left + objRect.width / 2) > (fltWidth / 2))
					{
						objInsets.right = Math.max(objInsets.right, fltWidth - objRect.left);
					}
					else
					{
						objInsets.left = Math.max(objInsets.left, objRect.right);
					}
				}
			}
		}
		// a dock never takes more than a third of the screen from the window
		objInsets.top = Math.min(objInsets.top, fltHeight / 3);
		objInsets.bottom = Math.min(objInsets.bottom, fltHeight / 3);
		objInsets.left = Math.min(objInsets.left, fltWidth / 3);
		objInsets.right = Math.min(objInsets.right, fltWidth / 3);

		return { left: objInsets.left + intMargin, top: objInsets.top + intMargin, width: fltWidth - objInsets.left - objInsets.right - intMargin * 2, height: fltHeight - objInsets.top - objInsets.bottom - intMargin * 2 };
	}

	// a window between its own size and almost full screen (turned as it is: a window facing a side is as long as the
	// screen is tall), then told its new size (Form_onResize) as when it's resized by hand
	function toggleFormSize(strFormID_a)
	{
		var objForm = api.desktop.element('#' + strFormID_a);
		var objNormal = objForm.data('ge-normalsize');
		var objArea = null;
		var blnSideways = false;
		var fltWidth = 0;
		var fltHeight = 0;
		var objFormInstance = null;
		var intI = 0;

		if (objNormal)
		{
			objForm.css(objNormal);
			objForm.removeData('ge-normalsize');
			objForm.removeClass('gs-zoomed ge-zoomed');
		}
		else
		{
			objForm.data('ge-normalsize', { left: objForm.css('left'), top: objForm.css('top'), width: objForm.css('width'), height: objForm.css('height') });
			objArea = freeArea();
			blnSideways = Math.abs(Math.sin(getCurrentRotation(objForm))) > 0.5;
			fltWidth = blnSideways ? objArea.height : objArea.width;
			fltHeight = blnSideways ? objArea.width : objArea.height;
			objForm.css({
				left: (objArea.left + objArea.width / 2 - fltWidth / 2) + 'px',
				top: (objArea.top + objArea.height / 2 - fltHeight / 2) + 'px',
				width: fltWidth + 'px',
				height: fltHeight + 'px'
			});
			objForm.addClass('gs-zoomed ge-zoomed');
		}
		for (intI = 0; intI < api.desktop.forms.length; intI++)
		{
			if (api.desktop.forms[intI].formID === strFormID_a)
			{
				objFormInstance = api.desktop.forms[intI].formInstance;
			}
		}
		if (objFormInstance && (typeof objFormInstance.Form_onResize === 'function'))
		{
			objFormInstance.Form_onResize(parseFloat(objForm.css('width')) || objForm.outerWidth(), parseFloat(objForm.css('height')) || objForm.outerHeight());
		}
		api.toolbarFit(strFormID_a);
	}

	function registerApplication(objApplication_a) 
	{
		api.desktop.applications.push(objApplication_a);
	}

	function registerForm(strApplicationID_a, objForm_a) 
	{
		api.desktop.forms.push(objForm_a);
	}

	// initialisation
	
    this.initialise = function() 
    {
		// event handlers
		function CloseButton_onClick(objEvent_a)
		{
			var objDiv = api.desktop.element(objEvent_a.target).closest('.ge-form');
			var strFormID = objDiv.attr('id');
			
			if (strFormID) 
			{
				closeForm(strFormID, false);
			}
		}
		
		// the double square: a window between its own size and almost full screen
		function ZoomButton_onClick(objEvent_a)
		{
			var strFormID = api.desktop.element(objEvent_a.target).closest('.ge-form').attr('id');

			objEvent_a.stopPropagation();
			if (objEvent_a.type === 'touchend')
			{
				// the finger's own click held back (it would toggle it straight back)
				objEvent_a.preventDefault();
			}
			if (strFormID)
			{
				toggleFormSize(strFormID);
			}
		}

		// desktop api creation for forms
		
		api.desktop.bringFormToFront = function(strFormID_a)
		{
			var objTargetForm = api.desktop.element('#' + strFormID_a);
			if (objTargetForm.length > 0) 
			{
				var arrAllForms = [];
				var objTargetFormData = null;
				
				// Collect all forms with their current z-index
				api.desktop.element('.ge-form').each(function() 
				{
					var objForm = api.desktop.element(this);
					var strFormID = objForm.attr('id');
					var intCurrentZ = parseInt(objForm.css('z-index'), 10);
					
					var objFormData = {
						element: objForm,
						formID: strFormID,
						zIndex: intCurrentZ
					};
					
					if (strFormID === strFormID_a) 
					{
						objTargetFormData = objFormData;
					} 
					else 
					{
						arrAllForms.push(objFormData);
					}
				});
				
				// Sort remaining forms by current z-index to maintain order
				arrAllForms.sort(function(a, b) 
				{
					return a.zIndex - b.zIndex;
				});
				
				// Reassign z-indexes starting from 5001, maintaining order
				for (var intI = 0; intI < arrAllForms.length; intI++) 
				{
					arrAllForms[intI].element.css('z-index', 5001 + intI);
				}
				
				// Bring target form to front
				if (objTargetFormData) 
				{
					objTargetFormData.element.css('z-index', 5001 + arrAllForms.length);
				}
			}
		};

		api.desktop.after = function(intMilliseconds_a, cb_a) 
		{
			setTimeout(cb_a, intMilliseconds_a);
		};
		
		api.desktop.closeApplication = function(strApplicationID_a)
		{
			var arrFormIDs = [];
			var intI;
			

			for (intI = 0; intI < api.desktop.forms.length; intI++) 
			{
				console.log('comparing:' + api.desktop.forms[intI].applicationID + ' : ' + strApplicationID_a);
				if (api.desktop.forms[intI].applicationID === strApplicationID_a) 
				{
					arrFormIDs.push(api.desktop.forms[intI].formID);
				}
			}
			
			console.log('forms to close:' + JSON.stringify(arrFormIDs));

			// forcefully close all forms that still remain open
			for (intI = 0; intI < arrFormIDs.length; intI++) 
			{
				closeForm(arrFormIDs[intI], true);
			}
			
			// close application
			for (intI = 0; intI < api.desktop.applications.length; intI++) 
			{
				if (api.desktop.applications[intI].applicationID === strApplicationID_a) 
				{
					// Remove the application
					api.desktop.applications.splice(intI, 1);
					break;
				}
			}
			debugForms('closeApplication');
		};
		
		api.desktop.closeForm = function(strFormID_a)
		{
			closeForm(strFormID_a, false);
		};

		// the desktop's dialogs, as Projly's: a modal over the page with the standard buttons. dialogAlert(message, cb)
		// - several lines (one per error) separated by newlines; dialogConfirm(message, cb(true|false));
		// dialogPrompt(message, default, cb(text|null)). The browser's own dialogs are not used: they look wrong on the
		// table and are blocked in some hosts
		// the desktop layers: an application that takes the whole desktop (the robot arena, the Target Lock table) puts its
		// full-screen layer on the body at the z-order its name has here - above the desktop (1001), below the windows
		// (5001+). 1501-2000 are desktop layers; the table of names is what a user will reorder in real time one day
		api.desktop.desktopLayerZ = function(strLayer_a)
		{
			var intResult = (m_objDesktopLayers.hasOwnProperty(String(strLayer_a))) ? m_objDesktopLayers[String(strLayer_a)] : 1501;
			return intResult;
		};

		api.desktop.setDesktopLayerZ = function(strLayer_a, intZ_a)
		{
			m_objDesktopLayers[String(strLayer_a)] = Math.max(1501, Math.min(2000, parseInt(intZ_a, 10) || 1501));
		};

		api.desktop.dialogAlert = function(strMessage_a, cb_a)
		{
			showDialog('alert', strMessage_a, '', cb_a);
		};

		api.desktop.dialogConfirm = function(strMessage_a, cb_a)
		{
			showDialog('confirm', strMessage_a, '', cb_a);
		};

		api.desktop.dialogPrompt = function(strMessage_a, strDefault_a, cb_a)
		{
			showDialog('prompt', strMessage_a, strDefault_a, cb_a);
		};

		// a window as tall as what's in it: strContentSelector_a is the form's root element inside .ge-formbody, measured
		// at its natural height, plus what the window adds around the body (title bar, borders) - measured, not guessed,
		// so the gap under the last row is the content's own padding. Never taller than the screen allows
		api.desktop.fitToContent = function(strFormID_a, strContentSelector_a)
		{
			var objContent = api.desktop.element('#' + strFormID_a, strContentSelector_a);
			var objWindow = api.desktop.element('#' + strFormID_a);
			var objBody = api.desktop.element('#' + strFormID_a, '.ge-formbody');
			var intHeight = 0;
			var intChrome = 0;
			var intTop = 0;
			var intMax = (window.innerHeight || 768) - 120;

			if ((objContent.length > 0) && (objWindow.length > 0) && (objBody.length > 0))
			{
				objContent.css('height', 'auto');
				intHeight = objContent[0].scrollHeight;
				objContent.css('height', '');
				intChrome = objWindow.outerHeight() - objBody.innerHeight();
				objWindow.css('height', Math.min(intHeight + intChrome, intMax) + 'px');
				objBody.css('overflow-y', (intHeight + intChrome > intMax) ? 'auto' : 'hidden');
				// the window was placed for its first height: grown, it stays on the screen (the bottom row reachable)
				intTop = parseInt(objWindow.css('top'), 10) || 0;
				if (intTop + objWindow.outerHeight() > (window.innerHeight || 768) - 60)
				{
					objWindow.css('top', Math.max(8, (window.innerHeight || 768) - 60 - objWindow.outerHeight()) + 'px');
				}
			}
		};

		// a lister form's formbuilder layout (as the NTS and DBMS applications' listForm): one section, one container (LIST),
		// one lister field (ITEMS) filling the form's box, the list's shape and callbacks given as objLister_a (listtype,
		// flow, allowsearch, defaultorder, initialData, cbLoadData, cbOnClick, cbOnDblClick, cbOnOperation);
		// arrBefore_a, optional, fields above the list. Returns the formRenderer; its lister is getLister('LIST', 'ITEMS').
		// Needs window.formRenderer and window.listRenderer loaded by the form
		api.desktop.listForm = function(strFormID_a, strTarget_a, objLister_a, arrBefore_a)
		{
			var objForm = null;
			var arrChildren = (arrBefore_a || []).slice();
			var objField = { id: 'field-list-items', type: 'lister', caption: '', label: '', name: 'ITEMS', container: false };
			var strKey = '';

			for (strKey in objLister_a)
			{
				if (objLister_a.hasOwnProperty(strKey))
				{
					objField[strKey] = objLister_a[strKey];
				}
			}
			arrChildren.push(objField);
			objForm = new window.formRenderer(api.desktop, strFormID_a, { fill: true, readonly: false, target: strTarget_a, layoutSections: [
				{ id: 'section-list', caption: '', containers: [{ id: 'container-list', type: 'verticalcontainer', name: 'LIST', caption: '', label: '', children: arrChildren }] }
			] });
			// (formRenderer draws itself when made)

			return objForm;
		};

		api.desktop.element = function(strScope_a, strElement_a)
		{
			var objResult = null;
			var strElement = strElement_a;
			var strScope = strScope_a;

			if (strElement === undefined)
			{
				objResult = $(strScope);
			}
			else
			{
				objResult = $(strElement, strScope);
			}
			
			return objResult;
		};

		// Esc closes the window at the front - if it may close (Form_canClose, as its X); not while a keyboard's up,
		// nor when something on the page has used the Esc itself
		api.desktop.element(document).off('keydown.gecloseform').on('keydown.gecloseform', function(objEvent_a)
		{
			var strFormID = '';

			if (((objEvent_a.key === 'Escape') || (objEvent_a.keyCode === 27)) && !objEvent_a.isDefaultPrevented() && !keyboardOpen())
			{
				strFormID = frontFormID();
				if (strFormID.length > 0)
				{
					objEvent_a.preventDefault();
					closeForm(strFormID, false);
				}
			}
		});


		api.desktop.every = function(intMilliseconds_a, cb_a) 
		{
			return setInterval(cb_a, intMilliseconds_a);
		};

		api.desktop.isFunction = function(fn_a)
		{
			var getType = {};
			return fn_a && getType.toString.call(fn_a) === '[object Function]';
		};
		
		api.desktop.loadFile = function(strFormFile_a, cb_a)
		{
			api.loadFile(strFormFile_a, cb_a);
		};

		// a command line with content to the server (an application's own server side: "app <key> <operation>")
		api.desktop.serverCommand = function(strCommandLine_a, strContent_a, cb_a)
		{
			api.serverCommand(strCommandLine_a, strContent_a, cb_a);
		};

		// the generic helpers are the shell api's own
		api.desktop.escapeHTML = api.escapeHTML;
		api.desktop.toolbarFit = api.toolbarFit;
		api.desktop.getGUID = api.getGUID;
		api.desktop.getGUIDHex = api.getGUIDHex;
		api.desktop.isGUID = api.isGUID;
		api.desktop.parseJSON = api.parseJSON;

		// ---- language ------------------------------------------------------------------------------------------
		// One language for everything: the shell's session language (its "language" command). A form's text is its
		// layout file, one per language (<name>.<language>.json - the layout IS the translation, as the original NTS
		// did it: forms/en-note.json, fr-note.json...), english behind it; what the code itself says comes from
		// lang-<language>.json in the same space (sections > keys), english behind it. Nothing in a form is
		// translated in code. The current name is read from the shell once and kept; setLanguage changes it on
		// the shell, re-reads, and broadcasts system / language so open windows reload their layout and text.
		api.desktop.language = '';			// the shell's current language name ("english", "french"...); '' until read
		api.desktop.languageStrings = {};	// per space: { english: {sections}, <language>: {sections} } as loaded

		// the shell's current language into api.desktop.language: cb_a(name)
		api.desktop.languageRead = function(cb_a)
		{
			api.language(function(objResponse_a)
			{
				var strName = (objResponse_a && objResponse_a.content) ? String(objResponse_a.content).trim() : '';
				if (strName.length > 0) { api.desktop.language = strName; }
				if (api.desktop.language.length === 0) { api.desktop.language = 'english'; }
				if (api.desktop.isFunction(cb_a)) { cb_a(api.desktop.language); }
			});
		};

		// the shell's languages: cb_a([names])
		api.desktop.languageList = function(cb_a)
		{
			api.languages(function(objResponse_a)
			{
				var strText = (objResponse_a && objResponse_a.message) ? String(objResponse_a.message) : '';
				var arrNames = [];
				var arrParts = strText.split(',');
				var intI = 0;
				for (intI = 0; intI < arrParts.length; intI++)
				{
					if (arrParts[intI].trim().length > 0) { arrNames.push(arrParts[intI].trim()); }
				}
				cb_a(arrNames);
			});
		};

		// change the shell's language; every open window hears system / language and reloads its layout and text;
		// the desktop redraws its launcher; cb_a(name) with what the shell now says
		api.desktop.setLanguage = function(strName_a, cb_a)
		{
			api.desktop.languageStrings = {};
			api.setLanguage(String(strName_a || '').trim(), function()
			{
				api.desktop.languageRead(function(strName_a)
				{
					api.desktop.broadcast('system', 'language', { language: strName_a });
					if (api.desktop.isFunction(window.g_fnCyborgDesktopRefreshApplications)) { window.g_fnCyborgDesktopRefreshApplications(); }
					if (api.desktop.isFunction(cb_a)) { cb_a(strName_a); }
				});
			});
		};

		// a message to every open window's Form_onBroadcast(queue, message, data)
		api.desktop.broadcast = function(strQueue_a, strMessage_a, objData_a)
		{
			var intI = 0;
			for (intI = 0; intI < api.desktop.forms.length; intI++)
			{
				if (api.desktop.forms[intI] && api.desktop.forms[intI].formInstance)
				{
					callFormEvent(api.desktop.forms[intI].formInstance, 'onBroadcast', strQueue_a, strMessage_a, objData_a);
				}
			}
		};

		// a form layout of this window's space in the current language: a:<name>.<language>.json, else
		// a:<name>.english.json; cb_a(the sections, or null when neither is there)
		api.desktop.loadLayout = function(strName_a, cb_a)
		{
			var objThisAPI = this;
			var strLanguage = api.desktop.language || 'english';
			objThisAPI.loadJSON('a:' + strName_a + '.' + strLanguage + '.json', function(varLayout_a)
			{
				if ((varLayout_a !== null) || (strLanguage === 'english'))
				{
					cb_a(varLayout_a);
				}
				else
				{
					objThisAPI.loadJSON('a:' + strName_a + '.english.json', cb_a);
				}
			});
		};

		// this window's space's code strings for the current language, loaded once per space (english always, so
		// a missing key shows the english): cb_a() when ready; then T(section, key, replacements)
		api.desktop.loadStrings = function(cb_a)
		{
			var objThisAPI = this;
			var strSpace = String(objThisAPI.application || 'desktop');
			var strLanguage = api.desktop.language || 'english';
			var objSpace = api.desktop.languageStrings[strSpace] || {};

			function loadOne(strName_a, cbDone_a)
			{
				if (objSpace[strName_a]) { cbDone_a(); }
				else
				{
					objThisAPI.loadJSON('a:lang-' + strName_a + '.json', function(varStrings_a)
					{
						objSpace[strName_a] = varStrings_a || {};
						cbDone_a();
					});
				}
			}

			api.desktop.languageStrings[strSpace] = objSpace;
			loadOne('english', function()
			{
				if (strLanguage === 'english') { cb_a(); }
				else { loadOne(strLanguage, cb_a); }
			});
		};

		// a code string: the current language's, else english's, else the key itself (a gap shows as its name);
		// {name} in the text replaced from objReplace_a
		api.desktop.T = function(strSection_a, strKey_a, objReplace_a)
		{
			var strSpace = String(this.application || 'desktop');
			var strLanguage = api.desktop.language || 'english';
			var objSpace = api.desktop.languageStrings[strSpace] || {};
			var strResult = null;
			var strName = '';
			if (objSpace[strLanguage] && objSpace[strLanguage][strSection_a] && (objSpace[strLanguage][strSection_a][strKey_a] !== undefined)) { strResult = String(objSpace[strLanguage][strSection_a][strKey_a]); }
			else if (objSpace.english && objSpace.english[strSection_a] && (objSpace.english[strSection_a][strKey_a] !== undefined)) { strResult = String(objSpace.english[strSection_a][strKey_a]); }
			else { strResult = strKey_a; }
			if (objReplace_a)
			{
				for (strName in objReplace_a)
				{
					if (Object.prototype.hasOwnProperty.call(objReplace_a, strName)) { strResult = strResult.split('{' + strName + '}').join(String(objReplace_a[strName])); }
				}
			}
			return strResult;
		};

		// a file of the window's space read as JSON: cb_a(the value, or null when missing or not JSON)
		api.desktop.loadJSON = function(strFilename_a, cb_a)
		{
			this.loadFile(strFilename_a, function(objResponse_a)
			{
				cb_a((objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content) ? api.parseJSON(objResponse_a.content, null) : null);
			});
		};

		// a value written to the window's space as JSON: cb_a(blnOk)
		api.desktop.saveJSON = function(strFilename_a, varValue_a, cb_a)
		{
			this.saveFile(strFilename_a, JSON.stringify(varValue_a), function(objResponse_a)
			{
				cb_a(!objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0));
			});
		};

		// the scripts a form needs, loaded once: [{ name: the global it defines, url: (window.g_strJSDir || 'js/') + 'x.js', 'space:x.js' (a file of the
		// window's space) or 'desktop:x.js' (a file of the desktop's own space, such as textEditor.js), version: the least
		// version wanted (optional, window[name].version) }], then fnDone_a(); a script that will not load leaves a message in
		// the form and does not call back
		api.desktop.loadScripts = function(strFormID_a, arrNeeded_a, fnDone_a)
		{
			var objThisAPI = this;
			var arrScripts = [];
			var intI = 0;

			for (intI = 0; intI < arrNeeded_a.length; intI++)
			{
				if (!window[arrNeeded_a[intI].name] || (arrNeeded_a[intI].version && !(window[arrNeeded_a[intI].name].version >= arrNeeded_a[intI].version)))
				{
					arrScripts.push(arrNeeded_a[intI].url);
				}
			}
			intI = 0;

			function failed(strURL_a)
			{
				objThisAPI.element('#' + strFormID_a, '.ge-formbody').html('<div class="gs-formmessage">Could not load ' + api.escapeHTML(strURL_a) + '</div>');
			}

			function next()
			{
				if (intI < arrScripts.length)
				{
					if ((arrScripts[intI].indexOf('space:') === 0) || (arrScripts[intI].indexOf('desktop:') === 0))
					{
						// space: the window's own space (an application's a:, or the desktop's); desktop: always the desktop's
						objThisAPI.loadFile(((arrScripts[intI].indexOf('space:') === 0) && objThisAPI.application ? 'a:' : '') + arrScripts[intI].substring(arrScripts[intI].indexOf(':') + 1), function(objResponse_a)
						{
							if (objResponse_a && !objResponse_a.error && objResponse_a.content)
							{
								$.globalEval(objResponse_a.content);
								intI++;
								next();
							}
							else
							{
								failed(arrScripts[intI]);
							}
						});
					}
					else
					{
						$.ajax({ url: arrScripts[intI], dataType: 'script', cache: true, success: function() { intI++; next(); }, error: function() { failed(arrScripts[intI]); } });
					}
				}
				else
				{
					fnDone_a();
				}
			}
			next();
		};

		// the host's bridge (shell.exe's objNative, the synchronous WebView2 host object): null in a plain browser
		api.desktop.hostNative = function()
		{
			var objResult = null;

			if (window.chrome && window.chrome.webview && window.chrome.webview.hostObjects && window.chrome.webview.hostObjects.sync)
			{
				objResult = window.chrome.webview.hostObjects.sync.objNative || null;
			}

			return objResult;
		};

		// the same bridge as WebView2's asynchronous proxy (its calls return promises): null where there is none
		api.desktop.hostNativeAsync = function()
		{
			var objResult = null;

			if (window.chrome && window.chrome.webview && window.chrome.webview.hostObjects)
			{
				objResult = window.chrome.webview.hostObjects.objNative || null;
			}

			return objResult;
		};

		// a stylesheet of the window's space (an application's own css), put in the page once; fnDone_a() either way
		api.desktop.loadStyle = function(strFilename_a, fnDone_a)
		{
			var strID = 'ge-style-' + (this.application || 'desktop') + '-' + strFilename_a.replace(/[^a-zA-Z0-9]/g, '');

			if ($('#' + strID).length > 0)
			{
				fnDone_a();
			}
			else
			{
				this.loadFile((this.application ? 'a:' : '') + strFilename_a, function(objResponse_a)
				{
					if (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content)
					{
						$('head').append('<style id="' + strID + '">' + objResponse_a.content + '</style>');
					}
					fnDone_a();
				});
			}
		};

		// a form of the same application opened from objOwnerForm_a's window, titled strTitle_a, with objParameters_a
		api.desktop.openApplicationForm = function(objOwnerForm_a, strFormName_a, strTitle_a, objParameters_a)
		{
			var objOpener = this.getOpener(objOwnerForm_a);
			var objParameters = objParameters_a || {};
			objParameters.space = this.application || '';
			objParameters.title = strTitle_a;
			this.openApplication(strFormName_a, objOpener.orientation, objOpener.userID, objParameters, function() {});
		};

		// a window opened by an application's service (no owner window: a background sync that must show something - an
		// idle prompt, say), for the root seat, facing them; parameters.space is the service's application
		api.desktop.openServiceForm = function(strFormName_a, strTitle_a, objParameters_a)
		{
			var objParameters = objParameters_a || {};
			var objRoot = null;
			var intI = 0;
			for (intI = 0; intI < api.desktop.users.length; intI++)
			{
				if ((objRoot === null) && (api.desktop.users[intI].type === 'root')) { objRoot = api.desktop.users[intI]; }
			}
			objParameters.space = this.application || '';
			objParameters.title = strTitle_a;
			if (objRoot !== null) { this.openApplication(strFormName_a, objRoot.orientation, objRoot.id, objParameters, function() {}); }
		};

		// the form's status line (its .gs-formstatus)
		// a window's title while it is open (the document's name in an editor): the title in its header - the first span;
		// the header's buttons are the second
		api.desktop.setFormTitle = function(strFormID_a, strTitle_a)
		{
			this.element('#' + strFormID_a, '.ge-formheader').children('span').first().text(strTitle_a);
		};

		api.desktop.setStatus = function(strFormID_a, strText_a)
		{
			this.element('#' + strFormID_a, '.ge-formstatus').text(strText_a);
		};

		// the api a window of an installed application gets: the same api.desktop, with "a:" in a file name meaning that
		// application's space (a:lang.json -> <space>:lang.json). Resolved here, per window, so several
		// applications open at once never share a "current application"; nothing is remembered on the server
		api.desktop.forApplication = function(strSpace_a)
		{
			var objResult = Object.create(api.desktop);

			function applicationName(strFile_a)
			{
				var strResult = String(strFile_a || '');
				if (strResult.substring(0, 2).toLowerCase() === 'a:')
				{
					strResult = strSpace_a + ':' + strResult.substring(2);
				}
				return strResult;
			}

			objResult.application = strSpace_a;
			objResult.loadFile = function(strFile_a, cb_a) { api.desktop.loadFile(applicationName(strFile_a), cb_a); };
			objResult.saveFile = function(strFile_a, objData_a, cb_a) { api.desktop.saveFile(applicationName(strFile_a), objData_a, cb_a); };
			objResult.listFiles = function(strPattern_a, cb_a) { api.desktop.listFiles(applicationName(strPattern_a), cb_a); };
			objResult.deleteFile = function(strFile_a, cb_a) { api.desktop.deleteFile(applicationName(strFile_a), cb_a); };

			return objResult;
		};

		// who a form's window was opened for: { userID, orientation }, so it can open more windows facing them
		api.desktop.getOpener = function(objFormInstance_a)
		{
			var objResult = { userID: '', orientation: '' };
			var intI = 0;

			for (intI = 0; intI < api.desktop.applications.length; intI++)
			{
				if (api.desktop.applications[intI].primaryForm === objFormInstance_a)
				{
					objResult = { userID: api.desktop.applications[intI].userName, orientation: api.desktop.applications[intI].originalOrientation };
				}
			}

			return objResult;
		};

		// the shell's current space's files as data: cb_a([{ filename, filesize, modified, extension }, ...], response with its space)
		api.desktop.listFiles = function(strPattern_a, cb_a)
		{
			api.listFiles(strPattern_a, cb_a);
		};

		// a file in the shell's current space deleted, through CyborgShell's normal delete
		api.desktop.deleteFile = function(strFilename_a, cb_a)
		{
			api.deleteFile(strFilename_a, cb_a);
		};

		// a file saved through CyborgShell's normal save (the JSON interface), into the shell's current space
		api.desktop.saveFile = function(strFilename_a, strContent_a, cb_a)
		{
			api.saveFile(strFilename_a, strContent_a, cb_a);
		};
		
		// a window's caption: the title the opener gave (a launcher tile's title, a form opening a sub-form), else the form's
		// name read as words - "SchemeStepsForm" is "Scheme Steps" - never the class name itself
		function formTitle(strFormName_a, objParameters_a)
		{
			var strResult = (objParameters_a && objParameters_a.title) ? String(objParameters_a.title) : '';
			if (strResult.length === 0)
			{
				strResult = String(strFormName_a || '').replace(/Form$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
			}
			return strResult;
		}

		api.desktop.openApplication = function(strFormName_a, strUserOrientation_a, strUserID_a, objParameters_a, cb_a) 
		{
			var strApplicationID = getGUID();
			var blnExists = false;
			var objExistingForm = null;
			var objFormInstance = null;
			var objApplication = null;
			
			// Check if forms of this type already exist
			for (var intI = 0; intI < api.desktop.forms.length; intI++) 
			{
				var objForm = api.desktop.forms[intI];
				// (an entry without a form instance - one that failed while opening - is passed over, not tripped on)
				if (objForm && objForm.formInstance && (objForm.formInstance.constructor.name === strFormName_a)) 
				{
					blnExists = true;
					objExistingForm = objForm.formInstance;
					break;
				}
			}
			
			function formOpened(objFormInstance_a, strError_a)
			{
				if (!objFormInstance_a && api.desktop.isFunction(cb_a))
				{
					cb_a(null, strError_a || (strFormName_a + ' could not be opened'));
				}
				else if (objFormInstance_a) 
				{
					// Create and register application
					objApplication = {
						applicationID: strApplicationID,
						name: strFormName_a,
						parameters: objParameters_a,
						originalOrientation: strUserOrientation_a,
						primaryForm: objFormInstance_a,
						userName: strUserID_a
					};

					registerApplication(objApplication);
					
					api.desktop.after(100, function()
					{
						var intF = 0;

						callFormEvent(objFormInstance_a, 'onLoad');
						// the toolbars the form drew while loading: the buttons that do not fit go under More
						for (intF = 0; intF < api.desktop.forms.length; intF++)
						{
							if (api.desktop.forms[intF].formInstance === objFormInstance_a)
							{
								api.toolbarFit(api.desktop.forms[intF].formID);
							}
						}
					});

					if (api.desktop.isFunction(cb_a))
					{
						debugForms('formOpened');
						cb_a(objApplication);
					}
				}
			}
			
			if (blnExists) 
			{
				if (callFormEvent(objExistingForm, 'allowMultipleInstances'))
				{
					api.desktop.openForm(strApplicationID, strFormName_a, strUserOrientation_a, strUserID_a, objParameters_a, formOpened);
				}
			} 
			else 
			{
				api.desktop.openForm(strApplicationID, strFormName_a, strUserOrientation_a, strUserID_a, objParameters_a, formOpened);
			}
		};

		api.desktop.openForm = function(strOpenerID_a, strFormName_a, strUserOrientation_a, strUserID_a, objParameters_a, cb_a) 
		{
			var strFormID = getGUID();
			var objFormInstance = null;
			
			// Load form dynamically based on form name; an installed application's form comes from its space
			// (parameters.space, set by the launcher from the application's manifest) and gets that application's api
			var strFormFile = strFormName_a.toLowerCase() + ".js";
			var strSpace = (objParameters_a && objParameters_a.space) ? String(objParameters_a.space) : '';
			if (strSpace.length > 0)
			{
				strFormFile = strSpace + ':' + strFormFile;
			}
			
			// an application's form comes from its space; one the space does not have (the desktop's own, such as
			// RecordForm and RecordListerForm, that any application opens) comes from the desktop, still with the
			// application's api
			function loadFormFile(cbLoaded_a)
			{
				api.loadFile(strFormFile, function(objResponse_a)
				{
					if ((objResponse_a.error.length > 0) && (strSpace.length > 0))
					{
						api.loadFile(strFormName_a.toLowerCase() + ".js", cbLoaded_a);
					}
					else
					{
						cbLoaded_a(objResponse_a);
					}
				});
			}

			loadFormFile(function(objResponse_a) 
			{
				if (objResponse_a.error.length === 0) 
				{
					// Load the form code
					eval(objResponse_a.content);
					
					// Create form instance
					//objFormInstance = new window[strFormName_a](strFormID, api.desktop, {});
					eval('system_dapi = {}');
					system_dapi.formid = strFormID;
					// everything the new form needs is handed over on system_dapi: text given to eval mustn't name local
					// variables, which the minifier renames (objParameters_a would not exist in the minified build)
					system_dapi.parameters = objParameters_a;
					system_dapi.desktopapi = (strSpace.length > 0) ? api.desktop.forApplication(strSpace) : api.desktop;
					eval('system_dapi.newinstance = new ' + strFormName_a + '(system_dapi.formid, system_dapi.desktopapi, system_dapi.parameters);');
					objFormInstance = system_dapi.newinstance;
					
					if (objFormInstance) 
					{
						// Create DOM form window
						var objWindowSize = getWindowSize(objFormInstance);
						// (the least a window may be made is no more than it opens at: on a phone that is under 400 wide)
						var intMinWidth = Math.min(MINWINDOWWIDTH, objWindowSize.width);
						var intMinHeight = Math.min(MINWINDOWHEIGHT, objWindowSize.height);
						var objForm = api.desktop.element('<div class="ge-form gs-form gb-closable gb-draggable gb-resizable gs-user-space-glass card shadow-lg" id="' + strFormID + '" style="position: absolute; width: ' + objWindowSize.width + 'px; height: ' + objWindowSize.height + 'px; z-index: 5001; resize: both; overflow: none; min-width: ' + intMinWidth + 'px; min-height: ' + intMinHeight + 'px;">');
						
						// behaviours
						var blnClosable = objForm.hasClass('gb-closable');
						var blnDraggable = objForm.hasClass('gb-draggable');
						var blnResizable = objForm.hasClass('gb-resizable');

						var intDefaultRotation = getRotationByOrientation(strUserOrientation_a);
						positionFormForUser(objForm, strUserID_a, intDefaultRotation, objWindowSize.width, objWindowSize.height);

						// Create Bootstrap card header (title bar)
						var objFormHeader = api.desktop.element('<div class="ge-formheader gs-formheader card-header d-flex justify-content-between align-items-center" style="cursor: move; background: transparent; border-bottom: 1px solid yellow; color: yellow !important; font-family: monospace; font-weight: bold; padding: 8px 12px;">');

						var strClosable = "";
						if (blnClosable)
						{
							strClosable = '<button type="button" class="ge-closebutton btn-close btn-close-white" aria-label="Close"></button>';
						}
						
						// a resizable window: the double square (as on the Amiga) between normal size and almost full screen
						var strZoom = '';
						if (blnResizable)
						{
							strZoom = '<button type="button" class="ge-zoombutton gs-zoombutton" title="Full size / normal size" aria-label="Full size or normal size" style="width: 28px; height: 28px; padding: 2px; background: transparent; border: 0; color: rgba(255, 255, 255, 0.75); line-height: 0; cursor: pointer;"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="13" height="13"/><rect x="8" y="8" width="13" height="13" fill="rgba(0, 0, 0, 0.25)"/></svg></button>';
						}

						objFormHeader.html('<span>' + formTitle(strFormName_a, objParameters_a) + '</span><span class="ge-formbuttons" style="display: flex; align-items: center; gap: 10px;">' + strZoom + strClosable + '</span>');
						
						// Create Bootstrap card body
						var objFormBody = api.desktop.element('<div class="ge-formbody gs-formbody card-body p-0" style="height: calc(100% - 56px); overflow: hidden; background: transparent;">');
						
						// Build the window structure
						objForm.append(objFormHeader);
						objForm.append(objFormBody);
						
						// Add the window to the page
						api.desktop.element('#ge-clidesktop').append(objForm);
						// a window just opened is in front of the others (even ones brought forward since)
						api.desktop.bringFormToFront(strFormID);

						if (!USEJQUERYUIROTATABLE && ENABLEDRAGVISUALIZER)
						{
							setTimeout(function() 
							{
								addDragAreaVisualizer(objFormHeader, objForm);
							}, 100);
						}
						
						if (blnClosable)
						{
							api.desktop.element('#' + strFormID, '.ge-closebutton').on('click', CloseButton_onClick);
							api.desktop.element('#' + strFormID, '.ge-closebutton').on('touchend', CloseButton_onClick);
						}
						if (blnResizable)
						{
							api.desktop.element('#' + strFormID, '.ge-zoombutton').on('click', ZoomButton_onClick);
							api.desktop.element('#' + strFormID, '.ge-zoombutton').on('touchend', ZoomButton_onClick);
							// (a press on it isn't the start of dragging the window)
							api.desktop.element('#' + strFormID, '.ge-zoombutton').on('mousedown touchstart', function(objEvent_a)
							{
								objEvent_a.stopPropagation();
							});
						}

						if (blnDraggable) 
						{
							makeFormDraggable(objForm, objFormHeader);
						}

						if (blnResizable)
						{
							var objFormOptions = {
								minWidth: intMinWidth,
								minHeight: intMinHeight,
								handles: 'all',
								start: function(event, ui) {
									// while the resize is on, iframes (a video player) ignore the pointer, or they eat the
									// mousemove / mouseup the moment an edge is dragged across them
									api.desktop.element('body').addClass('gs-dragging');
									if (api.desktop.element('#gs-dragging-style').length === 0)
									{
										api.desktop.element('head').append('<style id="gs-dragging-style">body.gs-dragging iframe, body.gs-dragging embed, body.gs-dragging object { pointer-events: none !important; }</style>');
									}
									// what the rotated resize needs: the handle, the window's size, place and rotation as it started
									rotateResizeInput(api.desktop.element(this).data('ge-resizable'), objForm);
									objForm.data('ge-resize', {
										axis: String(api.desktop.element(this).data('ge-resizable').axis || ''),
										width: ui.originalSize.width,
										height: ui.originalSize.height,
										left: parseFloat(objForm.css('left')) || 0,
										top: parseFloat(objForm.css('top')) || 0,
										rotation: getCurrentRotation(objForm)
									});
								},
								resize: function(event, ui) {
									// on a rotated window the edge you pull would go the wrong way (pulling the visual bottom of a
									// 180° window down shrinks it; left and right swap at 90° / 270°): rotateResizeInput has put
									// the size right, this moves the window so the opposite edge stays where it is
									resizeRotated(objForm, ui);

									// Call Form_onResize during resize
									var intWidth = ui.size.width;
									var intHeight = ui.size.height;
									
									if (objFormInstance && typeof objFormInstance.Form_onResize === 'function') {
										objFormInstance.Form_onResize(intWidth, intHeight);
									}
									// every form's toolbars: the buttons that no longer fit go under More
									api.toolbarFit(objForm.attr('id'));
								},
								stop: function(event, ui) {
									// Call Form_onResize when resize completes
									var intWidth = ui.size.width;
									var intHeight = ui.size.height;

									api.desktop.element('body').removeClass('gs-dragging');

									// resized by hand: it's this size now (the double square makes it full size again)
									objForm.removeData('ge-normalsize');
									
									if (objFormInstance && typeof objFormInstance.Form_onResize === 'function') {
										objFormInstance.Form_onResize(intWidth, intHeight);
									}
									api.toolbarFit(objForm.attr('id'));
								}
							};
							
							if (USEJQUERYUIROTATABLE)
							{
								var objRotateOptions = {
									radians: intDefaultRotation
								};								
								
								objForm.resizable(objFormOptions).rotatable(objRotateOptions);
							}
							else
							{
								objForm.resizable(objFormOptions);
							}
							resizeCursors(objForm);
						}
						
						var strApplicationID = findApplicationIDByID(strOpenerID_a);
						
						// Register the form
						registerForm(strApplicationID, 
						{
							applicationID: strApplicationID,
							formID: strFormID,
							formInstance: objFormInstance,
							closable: blnClosable,
							draggable: blnDraggable,
							resizable: blnResizable
						});

						// a window comes to the front only when double-clicked or double-tapped (anywhere on it): a single
						// click, tap or drag leaves the stacking alone, so working in one window doesn't reshuffle the table
						objForm.on('dblclick', function(objEvent_a) 
						{
							bringFormIntoView(strFormID);
							api.desktop.bringFormToFront(strFormID);
						});

						bindTaps(objForm, strUserID_a);

						objForm.on('touchstart', function(objEvent_a) 
						{
							var objFormData = objForm.data('touch') || {};
							var intNow = Date.now();
							
							if (objFormData.lastTouchTime && (intNow - objFormData.lastTouchTime) < 300 && !tapControl(objEvent_a.target, objForm[0])) 
							{
								// Double tap detected
								bringFormIntoView(strFormID);
								api.desktop.bringFormToFront(strFormID);
								objEvent_a.preventDefault();
								objEvent_a.stopPropagation();
								
								// Clear touch data to prevent triple taps
								objForm.removeData('touch');
							} 
							else 
							{
								// Store touch time for double tap detection
								objForm.data('touch', { lastTouchTime: intNow });
							}
						});
						
						if (api.desktop.isFunction(cb_a))
						{
							debugForms('openForm');
							cb_a(objFormInstance);
						}
					}
				}
				else 
				{
					api.print('Form file not found: ' + strFormFile);
					// the one who asked is told (not left waiting for a window that won't come)
					if (api.desktop.isFunction(cb_a))
					{
						cb_a(null, strFormFile + ' not found');
					}
				}
			});
		};
	};
}
