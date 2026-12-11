// shooter.js (the cubes demo program): everyone can take cubes by touch at the same time
// usage: node test-shooter.js <repository dir>      needs jsdom and three (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;
var THREE = require('three');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

console.log('Shooter');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var fnFrame = null;
	var objScene = null;
	var objCamera = null;
	var objCanvas = null;
	var arrCubes = [];
	var objA = null;
	var objB = null;
	var objMaterialA = null;
	var objScreenA = null;
	var objScreenB = null;
	var objAfter = null;
	var fltRotation = 0;
	var intFrame = 0;

	function screenOf(objMesh_a)
	{
		var objPoint = objMesh_a.getWorldPosition(new THREE.Vector3()).project(objCamera);

		return { x: (objPoint.x + 1) / 2 * 800, y: (1 - objPoint.y) / 2 * 600 };
	}

	function touch(strType_a, intID_a, fltX_a, fltY_a)
	{
		var objEvent = new objWindow.Event(strType_a, { bubbles: true, cancelable: true });

		objEvent.changedTouches = [{ identifier: intID_a, clientX: fltX_a, clientY: fltY_a }];
		objCanvas.dispatchEvent(objEvent);
	}

	function frame()
	{
		var fnNow = fnFrame;

		fnFrame = null;
		if (fnNow)
		{
			fnNow();
		}
		objScene.updateMatrixWorld(true);
	}

	objWindow.THREE = THREE;
	objWindow.globals = { loadedScripts: { 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js': true } };
	objWindow.requestAnimationFrame = function(fn_a) { fnFrame = fn_a; return 1; };
	objWindow.HTMLCanvasElement.prototype.getBoundingClientRect = function() { return { left: 0, top: 0, width: 800, height: 600, right: 800, bottom: 600 }; };
	Object.defineProperty(objWindow, 'innerWidth', { value: 800 });
	Object.defineProperty(objWindow, 'innerHeight', { value: 600 });
	THREE.WebGLRenderer = function(objOptions_a)
	{
		this.domElement = objOptions_a.canvas;
		this.setSize = function() {};
		this.setPixelRatio = function() {};
		this.render = function(objScene_a, objCamera_a) { objScene = objScene_a; objCamera = objCamera_a; };
		this.dispose = function() {};
	};
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'demo', 'shooter.js'), 'utf8'));
	for (intFrame = 0; intFrame < 3; intFrame++)
	{
		frame();
	}
	objCanvas = objWindow.document.querySelector('canvas');
	objScene.traverse(function(o_a) { if (o_a.isMesh && o_a.userData && (o_a.userData.id !== undefined)) { arrCubes.push(o_a); } });
	objCamera.updateMatrixWorld();
	// two cubes in view, well apart on screen
	arrCubes = arrCubes.filter(function(o_a) { var p = screenOf(o_a); return (p.x > 60) && (p.x < 740) && (p.y > 60) && (p.y < 540) && (o_a.getWorldPosition(new THREE.Vector3()).project(objCamera).z < 1); });
	// only cubes nothing hides: a ray through each one's middle hits it first (the layout is random)
	arrCubes = arrCubes.filter(function(o_a)
	{
		var objRay = new THREE.Raycaster();
		var objPoint = o_a.getWorldPosition(new THREE.Vector3()).project(objCamera);
		var arrHits = null;

		objRay.setFromCamera(new THREE.Vector2(objPoint.x, objPoint.y), objCamera);
		arrHits = objRay.intersectObjects(arrCubes.concat([]), false);
		return (arrHits.length > 0) && (arrHits[0].object === o_a);
	});
	arrCubes.sort(function(a_a, b_a) { return screenOf(a_a).x - screenOf(b_a).x; });
	objA = arrCubes[0];
	objB = arrCubes[arrCubes.length - 1];
	check(objCanvas && objA && objB && (objA !== objB), 'shooter: two cubes on screen to take', arrCubes.length + ' in view');

	objMaterialA = objA.material;
	objScreenA = screenOf(objA);
	objScreenB = screenOf(objB);
	touch('touchstart', 1, objScreenA.x, objScreenA.y);
	touch('touchstart', 2, objScreenB.x, objScreenB.y);
	check(objA.material.wireframe && objB.material.wireframe && (objA.material.color.getHex() !== objB.material.color.getHex()), 'shooter: two people take two cubes at the same time, each glowing their own colour', objA.material.color.getHexString() + ' / ' + objB.material.color.getHexString());

	touch('touchstart', 3, objScreenA.x, objScreenA.y);
	touch('touchmove', 3, objScreenA.x + 200, objScreenA.y);
	objScene.updateMatrixWorld(true);
	check(Math.abs(screenOf(objA).x - objScreenA.x) < 2, 'shooter: nobody can take a cube someone else is holding', 'moved to ' + screenOf(objA).x);
	touch('touchend', 3, objScreenA.x + 200, objScreenA.y);

	fltRotation = objA.rotation.x;
	frame();
	frame();
	check(objA.rotation.x === fltRotation, 'shooter: a held cube stops spinning', fltRotation + ' -> ' + objA.rotation.x);

	touch('touchmove', 1, 400, 300);
	objScene.updateMatrixWorld(true);
	objAfter = screenOf(objA);
	check(Math.abs(objAfter.x - 400) < 3 && Math.abs(objAfter.y - 300) < 3, 'shooter: the held cube follows its finger (the scene turning underneath)', Math.round(objAfter.x) + ',' + Math.round(objAfter.y));

	touch('touchend', 1, 400, 300);
	check(objA.material === objMaterialA && objB.material.wireframe, 'shooter: letting go puts it down (the other cube still held)', '');
	touch('touchend', 2, objScreenB.x, objScreenB.y);
})();

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exitCode = (g_intFailed > 0) ? 1 : 0;
