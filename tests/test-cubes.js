// cubes tests: the desktop's star drag (bind_StarCT in the desktop source) and CubesForm, in a DOM (jsdom) with the
// page's jQuery and a stand-in for three.js (no WebGL here)
// usage: node test-cubes.js <shell checkout> <space dir holding the forms (home/desktop here)>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_strSpaceDir = process.argv[3];		// the bundle's application space (its forms and libraries)
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function createWindow()
{
	var objDOM = new JSDOM('<!DOCTYPE html><html><body>' +
		'<div id="space-root"></div><div id="space-anna"></div><div id="space-ben"></div>' +
		'<div id="ge-clidesktop"><div id="F1" class="ge-form"><div class="ge-formbody"></div></div></div>' +
		'</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
	var objWindow = objDOM.window;

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));

	// screen areas: root along the bottom, anna along the top, ben down the left; the form's canvas in the middle
	setRect(objWindow.document.getElementById('space-root'), 0, 700, 1000, 100);
	setRect(objWindow.document.getElementById('space-anna'), 0, 0, 1000, 80);
	setRect(objWindow.document.getElementById('space-ben'), 0, 80, 80, 620);
	objWindow.document.elementFromPoint = function() { return objWindow.__elementAt || null; };

	return objWindow;
}

function setRect(objElement_a, intLeft_a, intTop_a, intWidth_a, intHeight_a)
{
	objElement_a.getBoundingClientRect = function()
	{
		return { left: intLeft_a, top: intTop_a, width: intWidth_a, height: intHeight_a, right: intLeft_a + intWidth_a, bottom: intTop_a + intHeight_a };
	};
	Object.defineProperty(objElement_a, 'clientWidth', { value: intWidth_a, configurable: true });
	Object.defineProperty(objElement_a, 'clientHeight', { value: intHeight_a, configurable: true });
}

function pointer(objWindow_a, objTarget_a, strType_a, intID_a, intX_a, intY_a)
{
	var objEvent = new objWindow_a.Event(strType_a, { bubbles: true, cancelable: true });
	objEvent.pointerId = intID_a;
	objEvent.clientX = intX_a;
	objEvent.clientY = intY_a;
	objTarget_a.dispatchEvent(objEvent);
}

function starDrop(objWindow_a, strUserID_a, intX_a, intY_a)
{
	objWindow_a.document.dispatchEvent(new objWindow_a.CustomEvent('cyborgdesktop-stardrop', { detail: { userID: strUserID_a, x: intX_a, y: intY_a } }));
}

// three.js stand-in: enough for the form; the raycaster hits whatever mesh the test names
function installThree(objWindow_a)
{
	function Colour() { this.r = 0.6; this.g = 0.3; this.b = 0.9; }
	Colour.prototype.setHSL = function() { return this; };
	Colour.prototype.clone = function() { var objC = new Colour(); objC.r = this.r; objC.g = this.g; objC.b = this.b; return objC; };
	Colour.prototype.multiplyScalar = function(f_a) { this.r *= f_a; this.g *= f_a; this.b *= f_a; return this; };
	Colour.prototype.getHexString = function() { return 'a0a0a0'; };
	function Vec() { this.x = 0; this.y = 0; this.z = 0; }
	Vec.prototype.set = function(x_a, y_a, z_a) { this.x = x_a; this.y = y_a; this.z = z_a; };
	objWindow_a.__renders = 0;
	objWindow_a.THREE = {
		Color: Colour,
		Vector2: function(x_a, y_a) { this.x = x_a; this.y = y_a; },
		WebGLRenderer: function() { this.setPixelRatio = function() {}; this.setSize = function() {}; this.render = function() { objWindow_a.__renders++; }; this.dispose = function() { objWindow_a.__disposed = true; }; },
		Scene: function() { this.children = []; this.add = function(o_a) { this.children.push(o_a); }; },
		PerspectiveCamera: function() { this.position = new Vec(); this.aspect = 1; this.updateProjectionMatrix = function() {}; },
		Raycaster: function() { this.setFromCamera = function(v_a) { objWindow_a.__ray = v_a; }; this.intersectObjects = function(arr_a) { return (objWindow_a.__hit && arr_a.indexOf(objWindow_a.__hit) !== -1) ? [{ object: objWindow_a.__hit }] : []; }; },
		AmbientLight: function() {},
		DirectionalLight: function() { this.position = new Vec(); },
		BoxGeometry: function() {},
		MeshPhongMaterial: function() {},
		Mesh: function() { this.position = new Vec(); this.scale = new Vec(); this.rotation = new Vec(); this.visible = true; }
	};
}

console.log('Cubes');

// ---- the desktop's star (closed desktop source; skipped where it is not present)
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strDesktop = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var objWindow = null;
	var strSource = '';
	var intStart = 0;
	var intEnd = 0;
	var arrDrops = [];
	var objStar = null;
	var objMarkers = null;

	if (!g_fs.existsSync(strDesktop))
	{
		console.log('  (desktop source not here, star drag not tested)');
	}
	else
	{
		objWindow = createWindow();
		strSource = g_fs.readFileSync(strDesktop, 'utf8').replace(/\r\n/g, '\n');
		intStart = strSource.indexOf('\tfunction bind_StarCT(');
		intEnd = strSource.indexOf('\n\tfunction onClick_CenterCard(', intStart);
		objWindow.eval('var element = function(x_a) { return $(x_a); };' +
			strSource.substring(strSource.indexOf('\tvar m_STARDROPEVENT'), strSource.indexOf('\n', strSource.indexOf('\tvar m_EDITORICON'))) + '\n' +
			strSource.substring(intStart, intEnd) + '\nwindow.bind_StarCT = bind_StarCT;');

		objWindow.document.body.insertAdjacentHTML('beforeend', '<div id="star-anna"></div><div id="star-ben"></div>');
		objWindow.bind_StarCT(objWindow.$('#star-anna'), 'anna');
		objWindow.bind_StarCT(objWindow.$('#star-ben'), 'ben');
		objWindow.document.addEventListener('cyborgdesktop-stardrop', function(objEvent_a) { arrDrops.push(objEvent_a.detail); });

		objStar = objWindow.document.getElementById('star-anna');
		pointer(objWindow, objStar, 'pointerdown', 1, 500, 30);
		objMarkers = objWindow.document.querySelectorAll('.ge-stardrag');
		check(objMarkers.length === 1, 'star: pressing it shows a star under the finger', objMarkers.length + ' markers');
		pointer(objWindow, objWindow.document, 'pointermove', 1, 420, 300);
		check(objMarkers[0].style.left === '384px' && objMarkers[0].style.top === '264px' && objMarkers[0].style.borderRadius === '50%', 'star: the ring follows the finger, centred on the touch', objMarkers[0].style.left + ',' + objMarkers[0].style.top);

		// a second user drags at the same time
		pointer(objWindow, objWindow.document.getElementById('star-ben'), 'pointerdown', 2, 40, 400);
		pointer(objWindow, objWindow.document, 'pointermove', 2, 300, 350);
		pointer(objWindow, objWindow.document, 'pointerup', 2, 310, 360);
		pointer(objWindow, objWindow.document, 'pointerup', 1, 420, 300);
		check(arrDrops.length === 2 && arrDrops[0].userID === 'ben' && arrDrops[0].x === 310 && arrDrops[1].userID === 'anna' && arrDrops[1].y === 300,
			'star: two users drag at once, each drop says whose star and where', JSON.stringify(arrDrops));
		check(objWindow.document.querySelectorAll('.ge-stardrag').length === 0, 'star: the markers go when let go', '');

		pointer(objWindow, objStar, 'pointerdown', 3, 500, 30);
		pointer(objWindow, objWindow.document, 'pointercancel', 3, 500, 30);
		check(arrDrops.length === 2 && objWindow.document.querySelectorAll('.ge-stardrag').length === 0, 'star: a cancelled touch drops nothing', arrDrops.length + ' drops');
	}
})();

// ---- CubesForm
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = createWindow();
	var objAPI = null;
	var objForm = null;
	var objCanvas = null;
	var strLeft = '';

	installThree(objWindow);
	objAPI = {
		users: [
			{ id: 'root', name: 'Root', type: 'root', orientation: '^', spaceID: 'space-root' },
			{ id: 'anna', name: 'Anna', type: 'user', orientation: 'v', spaceID: 'space-anna' },
			{ id: 'ben', name: 'Ben', type: 'user', orientation: '>', spaceID: 'space-ben' }
		],
		element: function(strSelector_a, strSub_a) { return strSub_a ? objWindow.$(strSelector_a).find(strSub_a) : objWindow.$(strSelector_a); }
	};

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strSpaceDir, 'cubesform.js'), 'utf8') + '\nwindow.CubesForm = CubesForm;');
	objForm = new objWindow.CubesForm('F1', objAPI, {});
	objForm.Form_onLoad();

	objCanvas = objWindow.document.querySelector('#F1 .ge-cubescanvas');
	check(objCanvas !== null, 'form: the cube scene is drawn in the form', 'no canvas');
	setRect(objCanvas, 300, 200, 400, 300);

	objWindow.__hit = null;

	setTimeout(function()
	{
		check(objWindow.__renders > 0, 'form: the scene animates', objWindow.__renders + ' frames');

		// a star dropped beside the form, or on empty space in it, does nothing
		starDrop(objWindow, 'anna', 100, 400);
		starDrop(objWindow, 'anna', 500, 350);
		check(objWindow.document.querySelectorAll('.ge-ownedcube').length === 0, 'form: a star that misses the cubes takes nothing', '');
		check(objWindow.__ray && Math.abs(objWindow.__ray.x) < 0.01 && Math.abs(objWindow.__ray.y) < 0.01, 'form: a drop in the middle of the canvas aims at its centre', JSON.stringify(objWindow.__ray));

		next();
	}, 50);

	function next()
	{
		// make the raycaster report a hit on a real mesh from the form: patch intersectObjects to remember and hit the first
		var arrOwnedEls = null;
		var objEl = null;
		var objEl2 = null;

		objWindow.__hitFirst = true;
		objWindow.THREE.Raycaster = function()
		{
			this.setFromCamera = function(v_a) { objWindow.__ray = v_a; };
			this.intersectObjects = function(arr_a) { objWindow.__meshes = arr_a; return (objWindow.__hitFirst && arr_a.length > 0) ? [{ object: arr_a[0] }] : []; };
		};

		// the form made its raycaster at load; reach it by reloading the form with the new stand-in
		objForm.Form_onBeforeClose();
		objWindow.document.querySelector('#F1 .ge-formbody').innerHTML = '';
		objForm = new objWindow.CubesForm('F1', objAPI, {});
		objForm.Form_onLoad();
		objCanvas = objWindow.document.querySelector('#F1 .ge-cubescanvas');
		setRect(objCanvas, 300, 200, 400, 300);

		setTimeout(function()
		{
			var intVisibleBefore = 0;
			var intI = 0;

			starDrop(objWindow, 'anna', 500, 350);
			arrOwnedEls = objWindow.document.querySelectorAll('#ge-clidesktop .ge-ownedcube');
			check(arrOwnedEls.length === 1 && arrOwnedEls[0].textContent === 'Anna', 'claim: Anna\'s star on a cube takes it out of the centre for Anna', arrOwnedEls.length + ' / ' + (arrOwnedEls[0] ? arrOwnedEls[0].textContent : ''));
			check(objWindow.__meshes.length === 40, 'claim: the drop was tested against the 40 cubes in the centre', objWindow.__meshes.length);
			check(arrOwnedEls[0].style.transform.indexOf('rotate(3.14') !== -1, 'claim: the cube turns to face Anna (she sits opposite)', arrOwnedEls[0].style.transform);
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objCubeEl = arrOwnedEls[0].firstChild;
				var arrFaces = objCubeEl.children;
				var blnFiltered = (arrOwnedEls[0].style.filter !== '' || objCubeEl.style.filter !== '');
				var blnGlow = (arrFaces.length === 6);
				var intF = 0;
				for (intF = 0; intF < arrFaces.length; intF++)
				{
					blnFiltered = blnFiltered || (arrFaces[intF].style.filter !== '');
					blnGlow = blnGlow && (arrFaces[intF].style.boxShadow.indexOf('10px') !== -1);
				}
				check(objCubeEl.style.transformStyle === 'preserve-3d' && !blnFiltered && blnGlow, 'claim: it stays a 3D cube (6 faces, preserve-3d, nothing that flattens it), the owner\'s glow on its faces', 'preserve: ' + objCubeEl.style.transformStyle + ', filtered: ' + blnFiltered + ', glow: ' + blnGlow);
			})();

			starDrop(objWindow, 'anna', 500, 350);
			check(objWindow.__meshes.length === 39, 'claim: a taken cube is no longer in the centre', objWindow.__meshes.length);
			arrOwnedEls = objWindow.document.querySelectorAll('#ge-clidesktop .ge-ownedcube');
			check(arrOwnedEls.length === 2, 'claim: Anna now has two cubes', arrOwnedEls.length);

			objEl = arrOwnedEls[0];
			objEl2 = arrOwnedEls[1];

			// one finger drags (and rolls) the first cube
			pointer(objWindow, objEl, 'pointerdown', 11, 500, 350);
			pointer(objWindow, objEl, 'pointermove', 11, 540, 330);
			check(objEl.style.left !== '' && /rotateX\(-4/.test(objEl.firstChild.style.transform) && /rotateY\(62/.test(objEl.firstChild.style.transform),
				'drag: one finger moves the cube, and it rolls as it moves', objEl.style.left + ' ' + objEl.firstChild.style.transform);

			// a second finger on the second cube at the same time: both move on their own
			strLeft = objEl.style.left;
			pointer(objWindow, objEl2, 'pointerdown', 12, 500, 350);
			pointer(objWindow, objEl2, 'pointermove', 12, 460, 380);
			pointer(objWindow, objEl, 'pointermove', 11, 560, 330);
			check(objEl.style.left !== strLeft && objEl2.style.left !== '' && objEl.style.left !== objEl2.style.left, 'multi-touch: two fingers move two cubes independently', objEl.style.left + ' / ' + objEl2.style.left);
			pointer(objWindow, objEl2, 'pointerup', 12, 460, 380);

			// two fingers on one cube twist it
			pointer(objWindow, objEl, 'pointerdown', 13, 600, 330);
			pointer(objWindow, objEl, 'pointermove', 13, 560, 370);
			check(!/rotate\(3\.14159265358979\d*rad\)/.test(objEl.style.transform) && /rotate\(/.test(objEl.style.transform), 'twist: two fingers on one cube rotate it', objEl.style.transform);
			pointer(objWindow, objEl, 'pointerup', 13, 560, 370);

			// throw it off the screen: it stops at the edge, still reachable
			pointer(objWindow, objEl, 'pointermove', 11, -3000, 9000);
			check(parseFloat(objEl.style.left) >= 35 && parseFloat(objEl.style.top) <= objWindow.innerHeight - 35 && parseFloat(objEl.style.top) >= 35,
				'edges: a cube dragged off the screen stays on it', 'left ' + objEl.style.left + ', top ' + objEl.style.top + ' (screen ' + objWindow.innerWidth + 'x' + objWindow.innerHeight + ')');
			pointer(objWindow, objEl, 'pointerup', 11, -3000, 9000);
			pointer(objWindow, objEl, 'pointerdown', 11, parseFloat(objEl.style.left), parseFloat(objEl.style.top));

			// drag it into Ben's space down the left: it becomes Ben's and turns to face him
			pointer(objWindow, objEl, 'pointermove', 11, 40, 400);
			check(objEl.textContent === 'Ben' && Math.abs(parseFloat(objEl.style.transform.replace('rotate(', '')) - Math.PI) < 0.01, 'ownership: touching Ben\'s side hands the cube to Ben, turned to face him (keeping its twist: a quarter turn + a quarter twist)', objEl.textContent + ' ' + objEl.style.transform);
			pointer(objWindow, objEl, 'pointerup', 11, 40, 400);

			// root's star on Anna's remaining cube takes it over
			objWindow.__elementAt = objEl2.firstChild.firstChild;
			starDrop(objWindow, 'root', 470, 380);
			objWindow.__elementAt = null;
			check(objEl2.textContent === 'Root', 'takeover: a star dropped on someone\'s cube takes it over', objEl2.textContent);

			// double-tap sends a cube back to the centre
			intVisibleBefore = objWindow.__meshes.length;
			objEl2.dispatchEvent(new objWindow.Event('dblclick', { bubbles: true }));
			starDrop(objWindow, 'anna', 900, 900);
			starDrop(objWindow, 'anna', 500, 350);
			check(objWindow.document.querySelectorAll('#ge-clidesktop .ge-ownedcube').length === 2 && objWindow.__meshes.length === 39,
				'return: double-tap puts the cube back in the centre (and it can be taken again)', objWindow.__meshes.length + ' in centre');

			// idle: the cubes on the table keep turning like the ones in the centre, but not while held
			var objIdle = objWindow.document.querySelectorAll('#ge-clidesktop .ge-ownedcube')[0];
			var strIdleBefore = objIdle.firstChild.style.transform;
			setTimeout(function()
			{
				var strIdleAfter = objIdle.firstChild.style.transform;
				check(strIdleAfter !== strIdleBefore, 'idle: a cube nobody holds keeps turning', strIdleBefore + ' -> ' + strIdleAfter);

				pointer(objWindow, objIdle, 'pointerdown', 21, 500, 350);
				var strHeld = objIdle.firstChild.style.transform;
				setTimeout(function()
				{
					check(objIdle.firstChild.style.transform === strHeld, 'idle: a held cube stops turning and follows the finger only', strHeld + ' -> ' + objIdle.firstChild.style.transform);
					pointer(objWindow, objIdle, 'pointerup', 21, 500, 350);
					var strLetGo = objIdle.firstChild.style.transform;
					setTimeout(function()
					{
						check(objIdle.firstChild.style.transform !== strLetGo, 'idle: let go, it turns again', strLetGo + ' -> ' + objIdle.firstChild.style.transform);
						finish();
					}, 120);
				}, 120);
			}, 120);
		}, 50);
	}

	function finish()
	{
		{
			// closing the form clears the table and stops listening
			objForm.Form_onBeforeClose();
			check(objWindow.document.querySelectorAll('.ge-ownedcube').length === 0 && objWindow.__disposed === true, 'close: the cubes on the table go with the form', '');
			starDrop(objWindow, 'anna', 500, 350);
			check(objWindow.document.querySelectorAll('.ge-ownedcube').length === 0, 'close: stars do nothing after the form is closed', '');

			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 50);
		}
	}
})();
