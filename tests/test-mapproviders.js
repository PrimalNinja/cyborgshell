// the mapping library (js/mapProviders.js): the provider contract - geocode / route / tiles through Google (HTTP
// stubbed) and the internal offline provider, the polyline codec, keys masked in what gets logged, refusals named
// usage: node test-mapproviders.js <repository dir>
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

console.log('Map providers');

var ctx = { console: console };
g_vm.createContext(ctx);
g_vm.runInContext(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'mapProviders.js'), 'utf8'), ctx);
var pts=[{lat:-33.8688,lng:151.2093},{lat:-33.9,lng:151.25},{lat:-33.95,lng:151.1}];
var enc=ctx.mapPolylineEncode(pts);var dec=ctx.mapPolylineDecode(enc);
check(dec.length===3&&Math.abs(dec[1].lat+33.9)<1e-5&&Math.abs(dec[2].lng-151.1)<1e-5,'polyline round trip '+enc);
check(ctx.mapPolylineDecode('_p~iF~ps|U_ulLnnqC_mqNvxq`@').length===3,'google reference polyline decodes to 3 points');
check(JSON.stringify(ctx.mapProviderList('route'))==='[{"code":"google","name":"Google"},{"code":"internal","name":"Internal (offline)"}]','route providers: google, internal');
check(ctx.mapProviderList('tiles').length===2&&ctx.mapProviderTiles('osm',{}).urlpattern.indexOf('openstreetmap')>0,'tiles: google + osm');
ctx.mapProviderRoute('internal',{},{lat:-33.8,lng:151.2},[{lat:-33.95,lng:151.1},{lat:-33.82,lng:151.21},{lat:-33.9,lng:151.25}],{lat:-33.8,lng:151.2},{},null,function(r){
 check(r.ok&&JSON.stringify(r.order)==='[1,2,0]'&&r.legs.length===4&&r.metres>20000&&r.seconds>0&&r.polyline.length>0,'internal route: nearest first order [1,2,0], 4 legs, '+r.metres+'m '+r.seconds+'s');});
ctx.mapProviderRoute('internal',{},{lat:0,lng:0},[{lat:1,lng:0},{lat:0.5,lng:0}],{lat:0,lng:0},{optimise:false},null,function(r){check(JSON.stringify(r.order)==='[0,1]','internal route optimise:false keeps given order');});
ctx.mapProviderRoute('google',{},{lat:0,lng:0},[],{lat:1,lng:1},{},null,function(r){check(!r.ok&&/API key/.test(r.error),'google without key: '+r.error);});
ctx.mapProviderRoute('google',{key:'K'},{lat:0,lng:0},new Array(26).join(',').split(',').map(function(){return {lat:0,lng:0};}),{lat:1,lng:1},{},null,function(r){check(!r.ok&&/at most 25/.test(r.error),'google 26 via refused: '+r.error);});
var sentReq=null;
function http(req,cb){sentReq=req;cb({ok:true,status:200,ms:12,data:{routes:[{distanceMeters:5000,duration:'600s',optimizedIntermediateWaypointIndex:[1,0],legs:[{distanceMeters:1000,duration:'100s'},{distanceMeters:2000,duration:'200s'},{distanceMeters:2000,duration:'300s'}],polyline:{encodedPolyline:enc}}]}});}
ctx.mapProviderRoute('google',{key:'SECRET'},{lat:0,lng:0},[{lat:1,lng:1},{lat:2,lng:2}],{lat:3,lng:3},{avoidTolls:true},http,function(r){
 check(r.ok&&JSON.stringify(r.order)==='[1,0]'&&r.legs.length===3&&r.legs[2].seconds===300&&r.metres===5000&&r.seconds===600&&r.polyline===enc&&r.log.segments===3,'google route mapped: order, legs, totals, polyline, segments');
 check(sentReq.headers['X-Goog-Api-Key']==='SECRET'&&sentReq.body.optimizeWaypointOrder===true&&sentReq.body.routeModifiers.avoidTolls===true&&sentReq.body.intermediates.length===2,'google request: key header, optimise, avoid tolls, 2 intermediates');});
function httpGeo(req,cb){sentReq=req;cb({ok:true,status:200,ms:5,data:{status:'OK',results:[{formatted_address:'F',place_id:'P',geometry:{location:{lat:-33.1,lng:151.1}}}]}});}
ctx.mapProviderGeocode('google',{key:'SECRET'},'1 George St',httpGeo,function(r){check(r.ok&&r.lat===-33.1&&r.placeid==='P'&&r.log.request.indexOf('SECRET')<0&&r.log.request.indexOf('<apikey>')>0,'google geocode mapped, key masked in log');});
ctx.mapProviderGeocode('google',{key:'K'},'x',function(req,cb){cb({ok:true,status:200,ms:1,data:{status:'ZERO_RESULTS',results:[]}});},function(r){check(!r.ok&&r.error==='ZERO_RESULTS','google geocode miss: '+r.error);});
ctx.mapProviderGeocode('internal',{},' -33.5 , 151.0 ',null,function(r){check(r.ok&&r.lat===-33.5,'internal geocode: coordinates typed');});
ctx.mapProviderGeocode('internal',{lookup:function(a){return /Bondi/.test(a)?{lat:-33.89,lng:151.27,formatted:'Bondi NSW'}:null;}},'Bondi',null,function(r){check(r.ok&&r.formatted==='Bondi NSW','internal geocode: lookup');});
ctx.mapProviderGeocode('internal',{},'nowhere',null,function(r){check(!r.ok&&r.error==='NOT_FOUND','internal geocode miss');});
ctx.mapProviderGeocode('osm',{},'x',null,function(r){check(!r.ok&&/does not geolocate/.test(r.error),'osm geocode: '+r.error);});
ctx.mapProviderGeocode('nope',{},'x',null,function(r){check(!r.ok,'unknown provider: '+r.error);});


console.log('');
console.log(g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exit(g_intFailed > 0 ? 1 : 0);
