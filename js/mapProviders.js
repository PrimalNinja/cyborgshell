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
