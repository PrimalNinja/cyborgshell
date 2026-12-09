// the layered map (js/mapLayers.js): the Mercator world, calibration from reference pairs, the cell grid as a hit grid
// (which cell a point is in, centres and corners), tile URLs, a grid laid over places - the parts with no canvas
// usage: node test-maplayers.js <repository dir>
// ES5

var g_fs = require('fs');
var g_path = require('path');
var g_vm = require('vm');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + (strDetail_a || '')); }
}

function near(fltA_a, fltB_a, fltTolerance_a) { return Math.abs(fltA_a - fltB_a) <= fltTolerance_a; }

console.log('Map layers');

var ctx = { console: console, window: {} };
g_vm.createContext(ctx);
g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'mapLayers.js'), 'utf8'), ctx);

// the Mercator world
var objM = ctx.mapMercatorForward(-33.8688, 151.2093);
var objBack = ctx.mapMercatorInverse(objM.mx, objM.my);
check(near(objM.mx, 16832542, 5) && near(objM.my, -4011199, 5) && near(objBack.lat, -33.8688, 1e-6) && near(objBack.lng, 151.2093, 1e-6), 'mercator: Sydney forward and back', JSON.stringify(objM));
check(near(ctx.mapMercatorScale(0) * 2 * Math.PI * 6378137, 256, 1e-6) && near(ctx.mapMercatorScale(10), ctx.mapMercatorScale(0) * 1024, 1e-12), 'mercator: 256 pixels round the world at zoom 0, doubling per level', '');
check(near(ctx.mapMetresPerDegree(0).lng, 111320, 1) && near(ctx.mapMetresPerDegree(-33.87).lng, 92420, 100), 'metres per degree: 111 km at the equator, 92 km at Sydney', String(ctx.mapMetresPerDegree(-33.87).lng));

// calibration: two pairs fix a similarity; three by least squares; the inverse undoes it
var objT = ctx.mapCalibrate([{ from: { x: 0, y: 0 }, to: { x: 100, y: 200 } }, { from: { x: 10, y: 0 }, to: { x: 100, y: 220 } }]);
var objP = ctx.mapTransformApply(objT, { x: 5, y: 5 });
var objQ = ctx.mapTransformInvert(objT, objP);
check(objT !== null && near(objT.scale, 2, 1e-9) && near(objT.rotation, 90, 1e-9) && near(objP.x, 90, 1e-9) && near(objP.y, 210, 1e-9) && near(objQ.x, 5, 1e-9) && near(objQ.y, 5, 1e-9), 'calibration: two pairs give scale 2, rotation 90 degrees; apply and invert agree', JSON.stringify([objT, objP, objQ]));
var objT3 = ctx.mapCalibrate([{ from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }, { from: { x: 1, y: 0 }, to: { x: 2, y: 1 } }, { from: { x: 0, y: 1 }, to: { x: 1, y: 2.02 } }]);
check(objT3 !== null && near(objT3.scale, 1, 0.02) && near(objT3.rotation, 0, 1) && near(objT3.tx, 1, 0.02), 'calibration: three pairs by least squares (one a little off) still give the near-identity shift', JSON.stringify(objT3));
check(ctx.mapCalibrate([{ from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }]) === null && ctx.mapCalibrate([{ from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }, { from: { x: 0, y: 0 }, to: { x: 2, y: 2 } }]) === null, 'calibration: one pair, or two at the same point, is no calibration', '');
var objF = ctx.mapTransformFrom({ x: 10, y: 20 }, 3, 3, 0);
check(near(ctx.mapTransformApply(objF, { x: 1, y: 1 }).x, 13, 1e-9) && near(ctx.mapTransformApply(objF, { x: 1, y: 1 }).y, 23, 1e-9), 'transform from origin + scale: (1,1) -> (13,23)', '');

// the cell grid as a hit grid, plane world
var objGrid = { kind: 'cell', cols: 10, rows: 5, cellsize: 20, origin: { x: 100, y: 100 }, rotation: 0, values: [] };
var intI = 0;
for (intI = 0; intI < 50; intI++) { objGrid.values.push(intI); }
var objC = ctx.mapCellAt(objGrid, 'plane', { x: 150, y: 130 });
check(objC !== null && objC.col === 2 && objC.row === 1 && objC.index === 12 && ctx.mapCellAt(objGrid, 'plane', { x: 99, y: 100 }) === null && ctx.mapCellAt(objGrid, 'plane', { x: 299.9, y: 199.9 }).index === 49 && ctx.mapCellAt(objGrid, 'plane', { x: 300, y: 150 }) === null, 'hit grid (plane): (150,130) is col 2 row 1 index 12; outside the grid is null; the far corner is the last cell', JSON.stringify(objC));
var objCentre = ctx.mapCellCentre(objGrid, 'plane', 2, 1);
var arrCorners = ctx.mapCellCorners(objGrid, 'plane', 0, 0);
check(near(objCentre.x, 150, 1e-9) && near(objCentre.y, 130, 1e-9) && arrCorners.length === 4 && arrCorners[0].x === 100 && arrCorners[2].x === 120 && arrCorners[2].y === 120, 'hit grid: a cell\'s centre and corners', JSON.stringify([objCentre, arrCorners]));
var objTurned = { kind: 'cell', cols: 4, rows: 4, cellsize: 10, origin: { x: 0, y: 0 }, rotation: 90, values: [] };
var objCT = ctx.mapCellAt(objTurned, 'plane', { x: -15, y: 25 });
check(objCT !== null && objCT.col === 2 && objCT.row === 1, 'hit grid: a grid turned 90 degrees - its columns run up the y axis, its rows along -x', JSON.stringify(objCT));

// the cell grid on a Mercator world: cells in metres from a lat/lng origin, north-up
var objGeo = { kind: 'cell', cols: 100, rows: 100, cellsize: 100, origin: { lat: -33.9, lng: 151.2 }, rotation: 0, values: [] };
var objO = ctx.mapMercatorForward(-33.9, 151.2);
var objOneKmEast = ctx.mapMercatorForward(-33.9, 151.2 + 1050 / ctx.mapMetresPerDegree(-33.9).lng);
var objOneKmNorth = ctx.mapMercatorForward(-33.9 + 1050 / ctx.mapMetresPerDegree(-33.9).lat, 151.2);
var objCE = ctx.mapCellAt(objGeo, 'mercator', { mx: objOneKmEast.mx, my: objOneKmEast.my });
var objCN = ctx.mapCellAt(objGeo, 'mercator', { mx: objOneKmNorth.mx, my: objOneKmNorth.my });
check(objCE !== null && objCE.col === 10 && objCE.row === 0 && objCN !== null && objCN.row === 10 && objCN.col === 0 && ctx.mapCellAt(objGeo, 'mercator', { mx: objO.mx - 1, my: objO.my }) === null, 'hit grid (mercator): 100 m cells - a point 1.05 km east is col 10, 1.05 km north row 10 (true metres on the ground at that latitude)', JSON.stringify([objCE, objCN]));
var objJSON = ctx.mapCellLayerJSON(objGeo);
check(objJSON.cols === 100 && objJSON.cellsize === 100 && objJSON.origin.lat === -33.9 && objJSON.values.length === 0, 'cell layer JSON: what a scenario saves', '');

// tiles and a grid laid over places
check(ctx.mapLayersTileURL('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', 5, 7, 3) === 'https://a.tile.openstreetmap.org/3/5/7.png' && ctx.mapLayersTileURL('{s}', 1, 1, 0) === 'c', 'tile URL: x y z filled, the subdomain letter spread by x + y', '');
var objOver = ctx.mapLayersCellGridOver([{ lat: -33.9, lng: 151.2 }, { lat: -33.8, lng: 151.3 }], 500);
var objSW = ctx.mapMercatorForward(-33.9, 151.2);
var objNE = ctx.mapMercatorForward(-33.8, 151.3);
check(objOver !== null && objOver.kind === 'cell' && objOver.cellsize === 500 && objOver.visible === false && objOver.hit === true && objOver.values.length === objOver.cols * objOver.rows && ctx.mapCellAt(objOver, 'mercator', { mx: objSW.mx, my: objSW.my }) !== null && ctx.mapCellAt(objOver, 'mercator', { mx: objNE.mx, my: objNE.my }) !== null && objOver.cols >= 20 && objOver.rows >= 23, 'grid over places: a hidden hit grid of 500 m cells that covers both corners with a margin', JSON.stringify([objOver.cols, objOver.rows, objOver.origin]));
check(ctx.mapLayersCellGridOver([], 100) === null, 'grid over no places: nothing', '');

console.log(g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exit(g_intFailed > 0 ? 1 : 0);
