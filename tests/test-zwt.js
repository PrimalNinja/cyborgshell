// the page side of the single login (ZWT, inc-zwt.php): the token kept in localStorage for the site, sent with every
// request, taken from a related site's link (#zwt=...) and dropped from the address, the startup choosing zwtlogin
// over validatecookie when a token is there, and logout / a dead token clearing it; sites is a plain server command
// (the server answers a redirect with the link built - the page composes nothing)
// usage: node test-zwt.js <repository dir>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function slice(strSource_a, strFrom_a, strTo_a)
{
	var intFrom = strSource_a.indexOf(strFrom_a);
	var intTo = strSource_a.indexOf(strTo_a, intFrom);
	if ((intFrom < 0) || (intTo < 0)) { throw new Error('not found: ' + strFrom_a + ' .. ' + strTo_a); }
	return strSource_a.substring(intFrom, intTo);
}

console.log('ZWT: the page side of the single login');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strSource = g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgShell.js'), 'utf8').replace(/\r\n/g, '\n');
	var strToken = 'AAECAwQFBgcICQoLDA0ODw==';
	var objWindow = new JSDOM('<!DOCTYPE html><html><body></body></html>', { runScripts: 'outside-only', url: 'http://a.example/index.php#zwt=' + encodeURIComponent(strToken) }).window;
	var objLS = objWindow.localStorage;
	var arrPosted = [];
	var arrOutput = [];
	var arrCommands = [];

	// the pieces under test, with stand-ins for what they lean on
	objWindow.eval('var m_blnLocalStorageAvailable = true;\n' +
		slice(strSource, '\tvar m_COOKIENAME = ', '\tvar m_FILENUMBERWIDTH') +
		'var g_arrPosted = []; var g_arrOutput = []; var g_arrCommands = []; var g_strCookie = "";\n' +
		'function getCookie(n) { return g_strCookie; }\nfunction setCookie(n, v, d) { g_strCookie = v; }\nfunction deleteCookie(n) { g_strCookie = ""; }\n' +
		'function appendOutput(s, a, b, c) { g_arrOutput.push({ text: s, html: !!c }); }\nfunction escapeHTML(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }\n' +
		'function processCommand(s, x, y) { g_arrCommands.push(s); }\nfunction startsWith(s, p) { return String(s).indexOf(p) === 0; }\n' +
		'var g_objNextResponse = { error: "", sites: [] };\n' +
		'function handleServerCommands(s, n, cb, a, b) { g_arrCommands.push(s); if (cb) { cb(g_objNextResponse); } }\n' +
		slice(strSource, '\tfunction zwtClear()', '\tfunction str_match(') +
		slice(strSource, '\tfunction cbLogin(objResponse_a)', '\tfunction cbSpaces(') +
		slice(strSource, '\tfunction cmdValidateCookie(blnSuppressReady_a)', '\tfunction cmdWidth()') +
		'function startup(blnSuppressReady_a) {\nvar strReturn = "";\n' + slice(strSource, '\t\tif (zwtFromHash().length > 0)', '\tfunction cmdRTL(') + '\n' +
		'var g_arrGone = [];\nzwtGo = function(u) { g_arrGone.push(u); };\n' +
		'window.T = { zwtGet: zwtGet, zwtSet: zwtSet, zwtClear: zwtClear, zwtFromHash: zwtFromHash, zwtDropHash: zwtDropHash, cbLogin: cbLogin, cmdZwtLogin: cmdZwtLogin, startup: startup, commands: g_arrCommands, output: g_arrOutput, gone: g_arrGone, cookie: function() { return g_strCookie; }, respond: function(o) { g_objNextResponse = o; } };');

	var T = objWindow.T;

	check(T.zwtFromHash() === strToken, 'a related site\'s link brings the token in the fragment', T.zwtFromHash());
	T.respond({ error: 'dead', sites: [] });
	T.startup();
	check(objWindow.location.hash === '', 'startup drops the token from the address', objWindow.location.hash);
	check(T.commands[0] === 'zwtlogin ' + strToken, 'and logs in by token instead of validating a cookie', JSON.stringify(T.commands));
	check((T.cookie() === '') && (T.commands[1] === 'validatecookie '), 'zwtlogin that answers with an error leaves no cookie and falls back to the cookie check', T.cookie() + ' ' + JSON.stringify(T.commands));
	check(T.zwtGet() === '', 'a token no related site knows is dropped', T.zwtGet());

	// a good zwtlogin reply: this site's device key, the token again, then the cookie validated as after a login
	T.commands.length = 0;
	T.zwtSet(strToken);
	T.respond({ error: '', devicekey: 'dev-b', zwt: strToken });
	T.cmdZwtLogin(false);
	check(T.cookie() === 'dev-b' && T.commands[1] === 'validatecookie dev-b', 'a good reply sets the site\'s device cookie and validates it (the greeting)', JSON.stringify(T.commands) + ' ' + T.cookie());

	// startup with a token held and no cookie: by token; with a cookie: the cookie
	T.commands.length = 0;
	objWindow.eval('g_strCookie = "";');
	T.startup();
	check(T.commands[0] === 'zwtlogin ' + strToken, 'startup with a token held and no device cookie logs in by token', JSON.stringify(T.commands));
	T.commands.length = 0;
	objWindow.eval('g_strCookie = "dev-b";');
	T.startup();
	check(T.commands[0] === 'validatecookie dev-b', 'startup with a device cookie validates it as always', JSON.stringify(T.commands));
	T.commands.length = 0;
	T.zwtClear();
	objWindow.eval('g_strCookie = "";');
	T.startup();
	check(T.commands[0] === 'validatecookie ', 'startup with nothing held validates the (empty) cookie as before', JSON.stringify(T.commands));

	// login's reply carries a token: kept
	T.cbLogin({ devicekey: 'dev-a', zwt: 'TOKEN-A' });
	check(T.zwtGet() === 'TOKEN-A' && T.cookie() === 'dev-a', 'login keeps the token the server minted', T.zwtGet());
	T.cbLogin({ devicekey: 'dev-c' });
	check(T.zwtGet() === 'TOKEN-A', 'a login reply without a token (single login off) leaves what is held', T.zwtGet());

	// the request carries the token (the metadata line in postJSONServer)
	check(/arrMetadata\.push\(\{ "name" : "zwt", "value" : zwtGet\(\) \}\)/.test(strSource), 'every request carries the token in its metadata (so logout ends it everywhere)');
	check(/startsWith\(strInput_a, 'logout'\) \|\| startsWith\(strInput_a, 'zwtlogin'\)[\s\S]{0,80}zwtClear\(\)/.test(strSource), 'an invalidate after logout or a dead token clears it');
	check(/case 'sites':[\s\S]{0,120}handleServerCommands\(strInput, 0\)/.test(strSource), 'sites is a plain server command: the page builds no links');
	check(strSource.indexOf('zwtLink') < 0, 'nothing in the page composes a link with the token');
	check(/objResponse\.result === 3[\s\S]{0,60}window\.location\.href = objResult\.url/.test(strSource), 'a redirect result sends the page to the url the server gave (the hop)');

	// ---- hub and spokes
	var strHub = 'http://hub.example/index.php';
	var strSelf = 'http://a.example/index.php';
	function role(strRole_a) { objWindow.g_objCyborgShellConfig = { zwthub: strHub, zwtrole: strRole_a }; }
	function reset() { T.commands.length = 0; T.gone.length = 0; T.output.length = 0; objWindow.sessionStorage.clear(); objWindow.eval('g_strCookie = "";'); T.zwtClear(); }

	// a spoke with nothing: to the hub, saying where to come back to
	role('spoke'); reset();
	T.startup();
	check((T.gone.length === 1) && (T.gone[0] === strHub + '#zwtfor=' + encodeURIComponent(strSelf)), 'a spoke with no login sends the browser to the hub with its own address to return to', JSON.stringify(T.gone));
	check(T.commands.length === 0, 'and asks the server nothing first', JSON.stringify(T.commands));
	// back again without a login (the hub did not accept, or the user left): stays, says so, no loop
	T.gone.length = 0;
	T.startup();
	check((T.gone.length === 0) && (T.commands[0] === 'validatecookie ') && (T.output.length === 1) && (T.output[0].text.indexOf(strHub) >= 0), 'a second visit in the same browser session stays put and names the hub (no bouncing for ever)', JSON.stringify(T.gone) + ' ' + JSON.stringify(T.output));
	// a token the spoke's server refuses: dropped and off to the hub
	reset();
	T.zwtSet(strToken);
	T.respond({ error: 'dead', sites: [] });
	T.startup();
	check((T.commands[0] === 'zwtlogin ' + strToken) && (T.zwtGet() === '') && (T.gone.length === 1) && (T.gone[0].indexOf(strHub + '#zwtfor=') === 0), 'a spoke whose token is refused drops it and goes to the hub', JSON.stringify(T.commands) + ' ' + JSON.stringify(T.gone));
	// a token the spoke accepts: logged in, no hop
	reset();
	T.zwtSet(strToken);
	T.respond({ error: '', devicekey: 'dev-s', zwt: strToken });
	T.startup();
	check((T.gone.length === 0) && (T.cookie() === 'dev-s'), 'a spoke whose token is accepted logs in and stays', JSON.stringify(T.gone) + ' ' + T.cookie());
	// the device cookie later refused (logged out elsewhere): the token goes and the browser goes to the hub
	reset();
	objWindow.eval('g_strCookie = "dev-s";');
	T.zwtSet(strToken);
	check(/startsWith\(strInput_a, 'validatecookie'\) && zwtIsSpoke\(\)[\s\S]{0,120}zwtClear\(\);[\s\S]{0,40}zwtToHub\(false\)/.test(strSource), 'a spoke whose device cookie is refused (logged out elsewhere) clears the token and goes to the hub');

	// the hub: a spoke asked and the login is held: straight back with it
	role('hub'); reset();
	T.zwtSet('TOKEN-H');
	objWindow.location.hash = '#zwtfor=' + encodeURIComponent(strSelf);
	T.startup();
	check((T.gone.length === 1) && (T.gone[0] === strSelf + '#zwt=' + encodeURIComponent('TOKEN-H')) && (objWindow.location.hash === ''), 'the hub with a login held sends the browser back to the spoke with the token', JSON.stringify(T.gone) + ' ' + objWindow.location.hash);
	// the hub: a spoke asked and there is no login: remembered, the login sends the browser back
	reset();
	objWindow.location.hash = '#zwtfor=' + encodeURIComponent(strSelf);
	T.startup();
	check((T.gone.length === 0) && (T.commands[0] === 'validatecookie ') && (objWindow.sessionStorage.getItem('cyborgshell-zwtreturn') === strSelf), 'the hub without a login remembers the spoke and shows its own login', JSON.stringify(T.commands) + ' ' + objWindow.sessionStorage.getItem('cyborgshell-zwtreturn'));
	T.cbLogin({ devicekey: 'dev-h', zwt: 'TOKEN-H2' });
	check((T.gone.length === 1) && (T.gone[0] === strSelf + '#zwt=' + encodeURIComponent('TOKEN-H2')) && (objWindow.sessionStorage.getItem('cyborgshell-zwtreturn') === ''), 'the login at the hub sends the browser back to the spoke with the new token', JSON.stringify(T.gone));
	T.gone.length = 0;
	T.cbLogin({ devicekey: 'dev-h', zwt: 'TOKEN-H3' });
	check((T.gone.length === 0) && (T.commands[T.commands.length - 1] === 'validatecookie dev-h'), 'a login at the hub with no spoke waiting stays at the hub', JSON.stringify(T.gone));
	// the hub never sends itself away
	reset();
	T.startup();
	check((T.gone.length === 0) && (T.commands[0] === 'validatecookie '), 'the hub with nothing held shows its own login', JSON.stringify(T.gone));

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
