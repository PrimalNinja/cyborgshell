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
