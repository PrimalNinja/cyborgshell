// the JS folder can be renamed (RELEASEDIRSUFFIX): the page says where it is (g_strJSDir) and the forms and programs
// load their helpers from there, not a fixed js/
// usage: node test-jsdir.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('JS folder');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strHTML = g_fs.readFileSync(g_path.join(g_strRootDir, 'inc-html.php'), 'utf8');
	var arrFixed = [];
	var arrDirs = [g_path.join(g_strRootDir, 'home', 'desktop'), g_path.join(g_strRootDir, 'd'), g_path.join(g_strRootDir, 'c'), g_path.join(g_strRootDir, 'home', 'julian'), g_path.join(g_strRootDir, 'public'), g_path.join(g_strRootDir, 'home', 'demo')];
	var objWindow = null;
	var arrAjax = [];

	check((g_fs.readFileSync(g_path.join(g_strRootDir, 'inc-jsconfig.php'), 'utf8').indexOf("echo('var g_strJSDir = \"js' . ((assetsDelivery() == 'static') ? RELEASEDIRSUFFIX : '') . '/\";'") > 0) && (strHTML.indexOf('g_strJSDir') < 0) && /"file": "js\{release\}\/formRenderer\{min\}\.js"/.test(g_fs.readFileSync(g_path.join(g_strRootDir, 'docs', 'assets.json.example'), 'utf8')), 'page: g_strJSDir is the logical JS folder (js/), given by config.js before the shell loads - the real folder (js + RELEASEDIRSUFFIX) is the asset list\'s business - and the real folder itself under the static delivery, where scripts are asked for by address');

	arrDirs.forEach(function(strDir_a)
	{
		g_fs.readdirSync(strDir_a).forEach(function(strFile_a)
		{
			var strText = '';

			if (/\.js$/.test(strFile_a))
			{
				strText = g_fs.readFileSync(g_path.join(strDir_a, strFile_a), 'utf8');
				// a fixed 'js/...' path, not the g_strJSDir fall-back
				if (/['"]js\/[A-Za-z]/.test(strText.replace(/\(window\.g_strJSDir \|\| 'js\/'\)/g, '').replace(/\|\|"js\/"\)/g, '').replace(/\|\|'js\/'\)/g, '')))
				{
					arrFixed.push(g_path.relative(g_strRootDir, g_path.join(strDir_a, strFile_a)));
				}
			}
		});
	});
	check(arrFixed.length === 0, 'forms and programs: none loads a helper from a fixed js/ (all through g_strJSDir)', arrFixed.join(', '));

	// with the folder renamed, the Config window asks for its helpers there
	objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="C1"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', url: 'http://localhost/' }).window;
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.g_strJSDir = 'js20261106/';
	objWindow.$.ajax = function(objOptions_a) { arrAjax.push(objOptions_a.url); };
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'd', 'csconfigform.js'), 'utf8').replace(/^\uFEFF/, '') + '\nwindow.CSConfigForm = CSConfigForm;');
	new objWindow.CSConfigForm('C1', { element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); }, isFunction: function(f_a) { return typeof f_a === 'function'; } }, {}).Form_onLoad();
	check(arrAjax.length > 0 && arrAjax[0].indexOf('js20261106/') === 0, 'config (built): with the folder renamed, its helpers load from the renamed folder', arrAjax.join(', '));

	// js/ is CyborgShell's own libraries only: the desktop is an application, its libraries live in the spaces
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var arrShell = ['cyborgShell', 'cyborgShell_API', 'startup', 'formRenderer', 'listRenderer', 'cyborgWiki', 'formRecord', 'mapLayers', 'mapProviders', 'trits', 'zoscii', 'jsconnect', 'lss', 'assets', 'bundle', 'cyborgUI'];	// cyborgUI: a window resized by its edges, in jQuery UI's place (4 Dec)
		// (the note on the rest:)	// formRecord (records = the populated form), mapLayers / mapProviders (the mapping foundation) are the shell's since 18 Nov; trits / zoscii / jsconnect (the sealed connection) and lss (the key login's local scheme) since 30 Nov
		var arrApp = ['fileChooser', 'textEditor'];	// (csbundles is a c: tool now; the games' libraries went with them into their bundles)
		var arrOther = g_fs.readdirSync(g_path.join(g_strRootDir, 'js')).filter(function(s_a) { return arrShell.indexOf(s_a.replace(/(\.min)?\.js$/, '')) === -1; });
		var arrMissing = [];
		var objFormWindow = null;
		var arrLoaded = [];

		check(arrOther.length === 0, 'js/: only CyborgShell\'s own libraries (shell, API, startup, form and list renderers, the wiki renderer)', arrOther.join(', '));
		// the desktop's libraries: readable sources in the desktop project, the builds everyone runs on d: (smaller)
		arrApp.forEach(function(strLib_a)
		{
			var strSource = g_path.join(g_strRootDir, 'home', 'desktop', strLib_a + '.js');
			var strBuilt = g_path.join(g_strRootDir, 'd', strLib_a + '.js');

			if (!g_fs.existsSync(strSource) || !g_fs.existsSync(strBuilt) || (g_fs.statSync(strBuilt).size >= g_fs.statSync(strSource).size))
			{
				arrMissing.push(strLib_a + '.js');
			}
		});
		check(arrMissing.length === 0, 'd: the desktop\'s libraries - sources in the desktop project, minified builds on d:', arrMissing.join(', '));
		check(['home/julian', 'home/demo', 'public'].every(function(strDir_a) { return !arrApp.some(function(strLib_a) { return g_fs.existsSync(g_path.join(g_strRootDir, strDir_a, strLib_a + '.js')); }); }), 'spaces: no copies of the desktop\'s libraries left in the spaces (julian, demo, public)', '');

		// a built form asks the desktop for its library from the space
		objFormWindow = new JSDOM('<!DOCTYPE html><html><body><div id="F1"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', url: 'http://localhost/' }).window;
		objFormWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
		objFormWindow.formRenderer = function() {};
		objFormWindow.listRenderer = function() {};
		objFormWindow.$.ajax = function(objOptions_a) { arrLoaded.push('url:' + objOptions_a.url); };
		objFormWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'd', 'filelisterform.js'), 'utf8').replace(/^\uFEFF/, '') + '\nwindow.FileListerForm = FileListerForm;');
		new objFormWindow.FileListerForm('F1', { element: function(a_a, b_a) { return b_a ? objFormWindow.$(a_a).find(b_a) : objFormWindow.$(a_a); }, isFunction: function(f_a) { return typeof f_a === 'function'; },
			loadFile: function(strName_a, cb_a) { arrLoaded.push('space:' + strName_a); }, listFiles: function() {} }, {}).Form_onLoad();
		check(arrLoaded.indexOf('space:fileChooser.js') !== -1 && !arrLoaded.some(function(s_a) { return /fileChooser/.test(s_a) && s_a.indexOf('url:') === 0; }), 'forms (built): the file lister loads fileChooser.js from the space, not by URL', arrLoaded.join(', '));
	})();

	// text handed to eval in a minified build must not name local variables (the minifier renames them): any
	// eval('...xxx_a...') in a built file is a ReferenceError waiting to happen
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var arrBad = [];

		[g_path.join(g_strRootDir, 'd'), g_path.join(g_strRootDir, 'js')].forEach(function(strDir_a)
		{
			g_fs.readdirSync(strDir_a).forEach(function(strFile_a)
			{
				var strText = '';
				var intAt = 0;
				var intDepth = 0;
				var intEnd = 0;
				var strExpression = '';
				var arrStrings = null;

				if (/\.js$/.test(strFile_a))
				{
					strText = g_fs.readFileSync(g_path.join(strDir_a, strFile_a), 'utf8');
					intAt = strText.indexOf('eval(');
					while (intAt !== -1)
					{
						// the whole argument of eval(...), however it's split and joined
						intDepth = 0;
						intEnd = intAt + 4;
						do
						{
							if (strText.charAt(intEnd) === '(')
							{
								intDepth++;
							}
							else if (strText.charAt(intEnd) === ')')
							{
								intDepth--;
							}
							intEnd++;
						}
						while ((intDepth > 0) && (intEnd < strText.length) && (intEnd - intAt < 2000));
						strExpression = strText.substring(intAt + 5, intEnd - 1);
						arrStrings = strExpression.match(/(["'])(?:\\.|(?!\1).)*\1/g) || [];
						if (/\b[a-z][A-Za-z0-9]*_a\b/.test(arrStrings.join(' ')))
						{
							arrBad.push(g_path.relative(g_strRootDir, g_path.join(strDir_a, strFile_a)) + ': ' + strExpression.substring(0, 90));
						}
						intAt = strText.indexOf('eval(', intEnd);
					}
				}
			});
		});
		check(arrBad.length === 0, 'builds: no eval text names a local variable (renamed by the minifier, it would not exist)', arrBad.join(' | '));
	})();

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
})();
