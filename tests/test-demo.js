// the Amiga-style demo: the form in a page (jsdom) with three.js r128 and JObj3D; WebGL stood in for
// usage: node test-demo.js <repository dir>      needs jsdom and three (NODE_PATH)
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

console.log('Demo');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="F9"><div class="ge-formbody" style="width: 800px; height: 500px;"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var objForm = null;
	var objWorld = null;
	var objStage = null;
	var arrBefore = null;
	var fltSpreadEight = 0;
	var fltSpreadHelix = 0;
	var strDesktop = '';
	var intDebris = 0;

	function positions()
	{
		return objWorld.objects.filter(function(o_a) { return o_a.cls === objWorld.CL_SCENERY; }).map(function(o_a) { return { x: o_a.x, y: o_a.y, z: o_a.z }; });
	}

	function spread(arrPoints_a, strAxis_a)
	{
		var arrValues = arrPoints_a.map(function(o_a) { return o_a[strAxis_a]; });

		return Math.max.apply(null, arrValues) - Math.min.apply(null, arrValues);
	}

	objWindow.HTMLCanvasElement.prototype.getContext = function()
	{
		var objGradient = { addColorStop: function() {} };

		return { setTransform: function() {}, fillRect: function() {}, clearRect: function() {}, fillText: function() {}, createLinearGradient: function() { return objGradient; }, globalAlpha: 1, fillStyle: '', font: '', textAlign: '', textBaseline: '' };
	};
	objWindow.THREE = THREE;
	THREE.WebGLRenderer = function()
	{
		this.domElement = objWindow.document.createElement('canvas');
		this.setPixelRatio = function() {};
		this.setSize = function() {};
		this.setClearColor = function() {};
		this.render = function() {};
		this.dispose = function() {};
	};
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'jobj3d.js'), 'utf8') + '\nwindow.JObj3D = JObj3D;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'amigademoform.js'), 'utf8') + '\nwindow.AmigaDemoForm = AmigaDemoForm;');

	objForm = new objWindow.AmigaDemoForm('F9', { element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); } }, { still: true });
	objForm.Form_onLoad();
	objWorld = objForm.getWorld();
	objStage = objWindow.document.querySelector('#F9 .ge-demostage');
	check(objStage && objWindow.document.querySelectorAll('#F9 canvas').length >= 2 && objWorld && (objWorld.count(objWorld.CL_SCENERY) === 30), 'demo: the stage (copper bars behind, scroller in front) and a flock of 30 in JObj3D', objWorld ? objWorld.count(objWorld.CL_SCENERY) : 'no world');

	objForm.frameAt(1);
	arrBefore = positions();
	objForm.frameAt(1.5);
	check(positions().some(function(o_a, intI_a) { return Math.abs(o_a.x - arrBefore[intI_a].x) > 1; }), 'demo: the flock moves, frame by frame', '');

	objForm.frameAt(6);
	fltSpreadEight = spread(positions(), 'y');
	objForm.frameAt(20);
	fltSpreadHelix = spread(positions(), 'y');
	check(fltSpreadEight < 1000 && fltSpreadHelix > 1200, 'demo: formations change (a flat figure of eight, then a tall double helix)', 'heights ' + Math.round(fltSpreadEight) + ' then ' + Math.round(fltSpreadHelix));
	objForm.frameAt(29);
	check(spread(positions(), 'x') > 1800, 'demo: and a wide spinning ring', 'width ' + Math.round(spread(positions(), 'x')));

	objStage.dispatchEvent(new objWindow.Event('pointerdown', { bubbles: true, cancelable: true }));
	intDebris = objWorld.count(objWorld.CL_DEBRIS);
	check(objWorld.count(objWorld.CL_SCENERY) === 29 && intDebris > 0, 'demo: a tap blows one up (fireball and debris)', objWorld.count(objWorld.CL_SCENERY) + ' left, ' + intDebris + ' bits');
	objForm.frameAt(1000);
	check(objWorld.count(objWorld.CL_SCENERY) === 30, 'demo: and it comes back', objWorld.count(objWorld.CL_SCENERY));

	objForm.Form_onBeforeClose();
	check(objForm.getWorld() === null, 'demo: closing the window lets everything go', '');

	strDesktop = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js'), 'utf8');
	check(/title: 'Demo', form: 'AmigaDemoForm'/.test(strDesktop), 'demo: on root\'s options pane (Demo, after Cubes)', '');
})();

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exitCode = (g_intFailed > 0) ? 1 : 0;
