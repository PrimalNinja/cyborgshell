// js/cyborgUI.js and css/cyborgUI.css against the real thing (3p/jquery-ui-1.13.2.min.js and 3p/jquery-ui.css, kept in
// the repo for this): one window (a box placed absolutely, a border around it, as the desktop's are) made resizable
// the way the desktop does it, in chromium, twice - once under each. Every handle is dragged out, in, and in past the
// least size, upright and then with the desktop's own treatment of a rotated window (its rules wrapped, its place
// corrected in the resize callback); after every drag the window's place and size, everything the callbacks were
// handed, the events heard on the window, the cursor and the classes while an edge is held are compared, and so are
// the handles themselves (where they sit, their cursors, the grip's pixels). Ours go by our own names (styles gs-resizable
// / gs-resizehandle-*, elements ge-resizehandle-*, the instance as data 'ge-resizable'); the page here reads either.
// usage: node test-cyborgui.js <repo root>      needs playwright (NODE_PATH); skipped without it or without the
// originals in 3p. ES5 but for the promises playwright hands back.

var g_fs = require('fs');
var g_path = require('path');
var g_os = require('os');

var g_strRoot = process.argv[2] || g_path.join(__dirname, '..');
var g_intPassed = 0;
var g_intFailed = 0;
var g_objPlaywright = null;
var g_arrAxes = ['n', 'e', 's', 'w', 'se', 'sw', 'ne', 'nw'];

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function read(strName_a)
{
	return g_fs.readFileSync(g_path.join(g_strRoot, strName_a), 'utf8');
}

// (in the page) the window made resizable as the desktop makes its windows, everything it is told kept in g_arrLog
function pageSetup()
{
	var objForm = jQuery('#form');

	window.g_arrLog = [];
	window.g_fltRotation = 0;
	jQuery(window).on('resize', function() { window.g_arrLog.push('window heard resize'); });
	jQuery(document).on('resizestart resizestop', function(objEvent_a) { window.g_arrLog.push('document heard ' + objEvent_a.type); });

	function said(strWhat_a, objThis_a, objUI_a)
	{
		var objInstance = (jQuery(objThis_a).data('ge-resizable') || jQuery(objThis_a).data('ui-resizable'));
		window.g_arrLog.push(strWhat_a + ' this=' + objThis_a.id + ' axis=' + objInstance.axis + ' size=' + objUI_a.size.width + 'x' + objUI_a.size.height + ' at=' + objUI_a.position.left + ',' + objUI_a.position.top +
			' was=' + objUI_a.originalSize.width + 'x' + objUI_a.originalSize.height + ' at=' + objUI_a.originalPosition.left + ',' + objUI_a.originalPosition.top + ' cursor=' + document.body.style.cursor + ' class=' + objThis_a.className.replace(/\s+/g, ' ').replace(/gs-resizable/g, 'ui-resizable'));
	}

	objForm.resizable({
		minWidth: 200,
		minHeight: 120,
		handles: 'all',
		start: function(objEvent_a, objUI_a)
		{
			var objInstance = (jQuery(this).data('ge-resizable') || jQuery(this).data('ui-resizable'));
			var objRules = objInstance._change;
			var objTurned = {};
			var strAxis = '';

			// the desktop's own: the edges' rules wrapped once, to turn the pointer's movement into the window's axes
			function wrap(fnRule_a)
			{
				return function(objEvent_b, intDX_a, intDY_a)
				{
					var fltCos = Math.cos(window.g_fltRotation);
					var fltSin = Math.sin(window.g_fltRotation);
					return fnRule_a.call(objInstance, objEvent_b, intDX_a * fltCos + intDY_a * fltSin, -intDX_a * fltSin + intDY_a * fltCos);
				};
			}
			if (!objInstance._geRotatedInput)
			{
				for (strAxis in objRules)
				{
					if (typeof objRules[strAxis] === 'function')
					{
						objTurned[strAxis] = (strAxis.length === 1) ? wrap(objRules[strAxis]) : objRules[strAxis];
					}
				}
				objInstance._change = objTurned;
				objInstance._geRotatedInput = true;
			}
			window.g_objStart = { axis: String(objInstance.axis || ''), width: objUI_a.originalSize.width, height: objUI_a.originalSize.height, left: parseFloat(objForm.css('left')) || 0, top: parseFloat(objForm.css('top')) || 0 };
			said('start', this, objUI_a);
		},
		resize: function(objEvent_a, objUI_a)
		{
			var objStart = window.g_objStart;
			var fltCos = Math.cos(window.g_fltRotation);
			var fltSin = Math.sin(window.g_fltRotation);
			var intDWidth = objUI_a.size.width - objStart.width;
			var intDHeight = objUI_a.size.height - objStart.height;
			var fltX = 0;
			var fltY = 0;

			// the desktop's own: a rotated window's place corrected so the opposite edge stays where it is
			if (Math.abs(window.g_fltRotation) > 0.0001)
			{
				if (objStart.axis.indexOf('e') >= 0) { fltX = intDWidth / 2; }
				if (objStart.axis.indexOf('w') >= 0) { fltX = -intDWidth / 2; }
				if (objStart.axis.indexOf('s') >= 0) { fltY = intDHeight / 2; }
				if (objStart.axis.indexOf('n') >= 0) { fltY = -intDHeight / 2; }
				objUI_a.position.left = Math.round(objStart.left + (fltX * fltCos - fltY * fltSin) - intDWidth / 2);
				objUI_a.position.top = Math.round(objStart.top + (fltX * fltSin + fltY * fltCos) - intDHeight / 2);
			}
			said('resize', this, objUI_a);
		},
		stop: function(objEvent_a, objUI_a)
		{
			said('stop', this, objUI_a);
		}
	});

	return (typeof objForm.resizable('instance')) + ' ' + objForm[0].className.replace(/gs-resizable/g, 'ui-resizable');
}

// (in the page) the handles: their classes, where they sit about the window, their cursors, their stacking
function pageHandles()
{
	var objForm = document.getElementById('form');
	var objBox = objForm.getBoundingClientRect();
	var arrResult = [];

	Array.prototype.forEach.call(objForm.querySelectorAll('.ui-resizable-handle, .ge-resizehandle'), function(objHandle_a)
	{
		var objRect = objHandle_a.getBoundingClientRect();
		var objStyle = window.getComputedStyle(objHandle_a);
		var arrAxis = objHandle_a.className.match(/(?:ui-resizable|ge-resizehandle)-(se|sw|ne|nw|n|e|s|w)\b/);
		arrResult.push(arrAxis[1] + ' ' + Math.round(objRect.left - objBox.left) + ',' + Math.round(objRect.top - objBox.top) + ' ' + Math.round(objRect.width) + 'x' + Math.round(objRect.height) + ' ' + objStyle.cursor + ' z' + objStyle.zIndex + ' ' + objStyle.position + ' ' + objStyle.display + ' ' + objStyle.touchAction + ' parent=' + objHandle_a.parentNode.id);
	});

	return arrResult.join('\n');
}

function pageState()
{
	var objForm = document.getElementById('form');
	var strResult = 'style left=' + objForm.style.left + ' top=' + objForm.style.top + ' width=' + objForm.style.width + ' height=' + objForm.style.height + ' box=' + objForm.offsetWidth + 'x' + objForm.offsetHeight + ' class=' + objForm.className.replace(/\s+/g, ' ').replace(/gs-resizable/g, 'ui-resizable') + ' body cursor=' + document.body.style.cursor + '\n' + window.g_arrLog.join('\n');
	window.g_arrLog = [];
	return strResult;
}

// one run under one of the two: the page made, the handles described, then every drag; answers what was seen
function runUnder(objBrowser_a, strWork_a, strName_a, strScript_a, strStyle_a)
{
	var objResult = { handles: '', drags: [], setup: '', grip: null, errors: [] };
	var objPage = null;
	var strHTML = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body { margin: 0; } * { box-sizing: border-box; }\n' + strStyle_a + '\n#form { position: absolute; left: 300px; top: 200px; width: 400px; height: 300px; border: 1px solid #000; padding: 4px; background: #fff; }</style></head>' +
		'<body><div id="form"><input id="inside" type="text"></div><script>' + read('3p/jquery-2.2.4.min.js') + '</script><script>' + strScript_a + '</script></body></html>';
	// each drag: the handle, then the pointer's steps from the handle's middle (the last one is where it is let go)
	var arrMoves = [[30, 20], [-60, -45], [-400, -400], [250, 260], [0, 0]];
	var arrDrags = [];
	var intA = 0;
	var intM = 0;

	for (intA = 0; intA < g_arrAxes.length; intA++)
	{
		for (intM = 0; intM < arrMoves.length; intM++)
		{
			arrDrags.push({ axis: g_arrAxes[intA], dx: arrMoves[intM][0], dy: arrMoves[intM][1], rotation: 0 });
		}
	}
	// rotated a quarter and a half turn: the desktop's wrapped rules and corrected place
	for (intA = 0; intA < g_arrAxes.length; intA++)
	{
		arrDrags.push({ axis: g_arrAxes[intA], dx: 40, dy: 25, rotation: Math.PI / 2 });
		arrDrags.push({ axis: g_arrAxes[intA], dx: -35, dy: -30, rotation: Math.PI });
	}

	function drag(intIndex_a)
	{
		var objPromise = Promise.resolve();
		var objDrag = arrDrags[intIndex_a];
		var objFrom = null;

		if (intIndex_a < arrDrags.length)
		{
			objPromise = objPage.evaluate(function(obj_a)
			{
				var objRect = (document.querySelector('#form > .ge-resizehandle-' + obj_a.axis) || document.querySelector('#form > .ui-resizable-' + obj_a.axis)).getBoundingClientRect();
				window.g_fltRotation = obj_a.rotation;
				return { x: Math.round(objRect.left + objRect.width / 2), y: Math.round(objRect.top + objRect.height / 2) };
			}, objDrag).then(function(objFrom_a)
			{
				objFrom = objFrom_a;
				return objPage.mouse.move(objFrom.x, objFrom.y);
			}).then(function() { return objPage.mouse.down(); })
			.then(function() { return objPage.mouse.move(objFrom.x + Math.round(objDrag.dx / 2), objFrom.y + Math.round(objDrag.dy / 2)); })
			.then(function() { return objPage.mouse.move(objFrom.x + objDrag.dx, objFrom.y + objDrag.dy); })
			.then(function() { return objPage.evaluate(pageState); })
			.then(function(strHeld_a)
			{
				objResult.drags.push(objDrag.axis + ' by ' + objDrag.dx + ',' + objDrag.dy + ' rotation ' + objDrag.rotation.toFixed(2) + ' held:\n' + strHeld_a);
				return objPage.mouse.up();
			}).then(function() { return objPage.evaluate(pageState); })
			.then(function(strAfter_a)
			{
				objResult.drags.push(objDrag.axis + ' by ' + objDrag.dx + ',' + objDrag.dy + ' rotation ' + objDrag.rotation.toFixed(2) + ' let go:\n' + strAfter_a);
				// the window back where it was, for the next one
				return objPage.evaluate(function() { var objForm = document.getElementById('form'); objForm.style.left = '300px'; objForm.style.top = '200px'; objForm.style.width = '400px'; objForm.style.height = '300px'; });
			}).then(function() { return drag(intIndex_a + 1); });
		}

		return objPromise;
	}

	g_fs.writeFileSync(g_path.join(strWork_a, strName_a + '.html'), strHTML);

	return objBrowser_a.newPage({ viewport: { width: 1200, height: 900 } }).then(function(objPage_a)
	{
		objPage = objPage_a;
		objPage.on('pageerror', function(objError_a) { objResult.errors.push(String(objError_a.message)); });
		return objPage.goto('file://' + g_path.join(strWork_a, strName_a + '.html'));
	}).then(function() { return objPage.evaluate(pageSetup); })
	.then(function(strSetup_a)
	{
		objResult.setup = strSetup_a;
		return objPage.evaluate(pageHandles);
	}).then(function(strHandles_a)
	{
		objResult.handles = strHandles_a;
		// the grip in the bottom right corner, as it is drawn
		return objPage.screenshot({ clip: { x: 300 + 400 - 22, y: 200 + 300 - 22, width: 22, height: 22 } });
	}).then(function(objShot_a)
	{
		objResult.grip = objShot_a;
		return drag(0);
	}).then(function()
	{
		// a press on a handle that does not move is no resize; a press inside the window is not the handles' business
		return objPage.mouse.move(300 + 400 + 1, 350);
	}).then(function() { return objPage.mouse.down(); })
	.then(function() { return objPage.mouse.up(); })
	.then(function() { return objPage.mouse.click(450, 350); })
	.then(function() { return objPage.evaluate(pageState); })
	.then(function(strStill_a)
	{
		objResult.drags.push('a press without a move, a click inside:\n' + strStill_a);
		return objPage.close();
	}).then(function() { return objResult; });
}

function run()
{
	var strWork = g_fs.mkdtempSync(g_path.join(g_os.tmpdir(), 'cyborgui-'));
	var strOurs = read('js/cyborgUI.js');
	var objBrowser = null;
	var objReal = null;

	console.log('cyborgUI: a window resized by its edges, the same as under the real jQuery UI');
	check((strOurs.length < read('3p/jquery-ui-1.13.2.min.js').length / 10) && !/\$\.widget|jQuery\.widget|ui\.mouse/.test(strOurs), 'it is its own small file: no widget factory, under a tenth of the original minified (' + strOurs.length + ' bytes as written)', '');

	return g_objPlaywright.chromium.launch().then(function(objBrowser_a)
	{
		objBrowser = objBrowser_a;
		// (the original's picture file sits beside its stylesheet: given by address so the grip is drawn)
		return runUnder(objBrowser, strWork, 'real', read('3p/jquery-ui-1.13.2.min.js'), read('3p/jquery-ui.css').replace(/url\("ui-icons_/g, 'url("file://' + g_path.join(g_strRoot, '3p') + '/ui-icons_'));
	}).then(function(objReal_a)
	{
		objReal = objReal_a;
		return runUnder(objBrowser, strWork, 'ours', strOurs, read('css/cyborgUI.css'));
	}).then(function(objOurs_a)
	{
		var arrDifferent = [];
		var intI = 0;

		for (intI = 0; intI < objReal.drags.length; intI++)
		{
			if (objReal.drags[intI] !== objOurs_a.drags[intI])
			{
				arrDifferent.push('REAL ' + objReal.drags[intI] + '\n        OURS ' + objOurs_a.drags[intI]);
			}
		}
		if (process.env.SHOWDRAGS) { console.log(objOurs_a.drags.slice(4, 6).join("\n") + "\n" + objOurs_a.drags[objOurs_a.drags.length - 1]); }
		check((objOurs_a.errors.length === 0) && (objReal.setup === objOurs_a.setup) && (objOurs_a.setup === 'object ui-resizable'), 'resizable() is there, the element gets its class and the instance is on it', objOurs_a.setup + ' / ' + objReal.setup + ' ' + objOurs_a.errors.join(' | '));
		check((objReal.handles === objOurs_a.handles) && (objReal.handles.split('\n').length === 8), 'the eight handles sit in the same places with the same cursors', 'REAL\n' + objReal.handles + '\nOURS\n' + objOurs_a.handles);
		check(objReal.grip.equals(objOurs_a.grip), 'the grip in the bottom right corner is drawn the same, pixel for pixel', 'the two pictures differ');
		check((arrDifferent.length === 0) && (objReal.drags.length === 113), 'every drag ends the same: ' + objReal.drags.length + ' looks (8 handles x 5 pulls upright, 8 x 2 rotated, held and let go; a press without a move) - place, size, what the callbacks were handed, the events heard, cursor, classes', arrDifferent.length + ' differ:\n        ' + arrDifferent.slice(0, 6).join('\n        '));
		return objBrowser.close();
	});
}

try { g_objPlaywright = require('playwright'); } catch (objError) { g_objPlaywright = null; }

if (g_objPlaywright === null)
{
	console.log('test-cyborgui.js skipped: no playwright');
}
else if (!g_fs.existsSync(g_path.join(g_strRoot, '3p', 'jquery-ui-1.13.2.min.js')))
{
	console.log('test-cyborgui.js skipped: 3p/jquery-ui-1.13.2.min.js (the one compared against) is not here');
}
else
{
	run().then(function()
	{
		console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
		process.exitCode = (g_intFailed > 0) ? 1 : 0;
	}, function(objError_a)
	{
		console.log('FAILED ' + objError_a.stack);
		process.exitCode = 1;
	});
}
