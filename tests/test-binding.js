// The naming rule, held: gs- (gscr-, gscw-, gscd- ...) is a style and nothing but a style; code finds, binds and tests
// elements by their ge- class only (gb- for a behaviour). So any gs- class can be taken out or replaced at any time and
// only the look changes. This reads every script of ours (not 3p, not minified copies, not tests) and fails on any
// lookup, binding or class test that names a class which is not a ge* or gb* class:
//   - a class in a selector string:  element('#' + id, '.gs-formbar'), find('tr.add-row'), on('click', '.btn')
//   - a class asked after:           hasClass('gs-x'), classList.contains('x'), className.indexOf('x')
// What a script may still do with a style class is write it and switch it (class="...", addClass, removeClass).
// usage: node test-binding.js <repo root> [more roots...]      ES5.

var g_fs = require('fs');
var g_path = require('path');

var g_arrRoots = process.argv.slice(2);
var g_intPassed = 0;
var g_intFailed = 0;
var g_arrTags = 'a b i p div span button input select textarea label img li ul ol td tr th table thead tbody form option pre canvas section body html h1 h2 h3 h4 h5 h6 hr br svg iframe video audio nav header footer main article fieldset legend small strong em code'.split(' ');
// written as '.name' but not classes: file extensions and event namespaces
var g_arrNotClasses = 'js json sig enc cdpkg txt prj hfd xfrm bin rom cdp bak cdoc xhtml epub doc docx zip signature jpg jpeg png gif data wiki zoc dec csv html htm mp3 wav css php md min pub key tmp log dat list bat exe svg ico pdf cyborgresizable toolbarmore resize drag binary record application english'.split(' ');
var g_arrSkip = ['3p', 'lib', 'node_modules', 'tests', 'dist', 'd', '_resources', 'docs', 'traineddata', 'sessions', 'users', 'help', 'google', 'setup', 'images', 'languages', '_originals', 'demo', 'node'];	// node: the node client, no page

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a)
	{
		g_intPassed++;
		console.log('  PASS  ' + strName_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a);
	}
}

// the source with its comments blanked (line numbers kept), strings left as they are
function withoutComments(strSource_a)
{
	var strResult = '';
	var intI = 0;
	var intEnd = 0;
	var strChar = '';

	while (intI < strSource_a.length)
	{
		strChar = strSource_a.charAt(intI);
		if ((strChar === '"') || (strChar === '\''))
		{
			intEnd = intI + 1;
			while ((intEnd < strSource_a.length) && (strSource_a.charAt(intEnd) !== strChar) && (strSource_a.charAt(intEnd) !== '\n'))
			{
				intEnd += (strSource_a.charAt(intEnd) === '\\') ? 2 : 1;
			}
			strResult += strSource_a.substring(intI, intEnd + 1);
			intI = intEnd + 1;
		}
		else if (strSource_a.substr(intI, 2) === '//')
		{
			intEnd = strSource_a.indexOf('\n', intI);
			intEnd = (intEnd < 0) ? strSource_a.length : intEnd;
			strResult += strSource_a.substring(intI, intEnd).replace(/[^\n]/g, ' ');
			intI = intEnd;
		}
		else if (strSource_a.substr(intI, 2) === '/*')
		{
			intEnd = strSource_a.indexOf('*/', intI);
			intEnd = (intEnd < 0) ? (strSource_a.length - 2) : intEnd;
			strResult += strSource_a.substring(intI, intEnd + 2).replace(/[^\n]/g, ' ');
			intI = intEnd + 2;
		}
		else
		{
			strResult += strChar;
			intI++;
		}
	}

	return strResult;
}

function isElementClass(strClass_a)
{
	return (/^g[eb]([a-z]{0,2}-|[A-Z])/).test(strClass_a);
}

// what one script binds to that is not an element class: [{ line, name, how }]
function scan(strSource_a)
{
	var arrResult = [];
	var strSource = withoutComments(strSource_a);
	var objString = /(["'])((?:\\.|(?!\1)[^\\\n])*)\1/g;
	var objSelector = /(?:^|[\s,>+~(])([a-zA-Z][a-zA-Z0-9]*)?((?:\.[A-Za-z_][\w-]*)+)(?![\w\/])/g;
	var objTest = /(?:hasClass|contains)\(\s*(["'])([A-Za-z_][\w-]*(?:\s+[A-Za-z_][\w-]*)*)\1|indexOf\(\s*(["'])\s*(gs[a-z]{0,2}-[\w-]*)\s*\3/g;
	var arrString = objString.exec(strSource);
	var arrSelector = null;
	var arrTest = null;
	var arrNames = null;
	var strBody = '';
	var strBefore = '';
	var intLine = 0;
	var intN = 0;

	while (arrString !== null)
	{
		strBody = arrString[2];
		if ((strBody.indexOf('{') < 0) && (strBody.indexOf('/') < 0) && !((strBody.indexOf('<') >= 0) && (strBody.indexOf('>') >= 0)))
		{
			strBefore = strSource.substring(Math.max(0, arrString.index - 40), arrString.index);
			intLine = strSource.substring(0, arrString.index).split('\n').length;
			objSelector.lastIndex = 0;
			arrSelector = objSelector.exec(strBody);
			while (arrSelector !== null)
			{
				// (a tag before the dot must be a tag: 'os.css' is a file; a lone '.ext' handed to a string function is text)
				if ((!arrSelector[1] || (g_arrTags.indexOf(arrSelector[1].toLowerCase()) >= 0)) &&
					!(!arrSelector[1] && (/(substr|substring|lastIndexOf|indexOf|split|endsWith|replace|test|match|join)\(\s*$/).test(strBefore) && (strBody.replace(/^\s+|\s+$/g, '') === arrSelector[2])))
				{
					arrNames = arrSelector[2].split('.').slice(1);
					for (intN = 0; intN < arrNames.length; intN++)
					{
						if (!isElementClass(arrNames[intN]) && (g_arrNotClasses.indexOf(arrNames[intN]) < 0))
						{
							arrResult.push({ line: intLine, name: arrNames[intN], how: 'looked up' });
						}
					}
				}
				arrSelector = objSelector.exec(strBody);
			}
		}
		arrString = objString.exec(strSource);
	}
	arrTest = objTest.exec(strSource);
	while (arrTest !== null)
	{
		arrNames = String(arrTest[2] || arrTest[4] || '').split(/\s+/);
		for (intN = 0; intN < arrNames.length; intN++)
		{
			if ((arrNames[intN].length > 0) && !isElementClass(arrNames[intN]))
			{
				arrResult.push({ line: strSource.substring(0, arrTest.index).split('\n').length, name: arrNames[intN], how: 'asked after' });
			}
		}
		arrTest = objTest.exec(strSource);
	}

	return arrResult;
}

function scripts(strDir_a, arrInto_a)
{
	var arrNames = g_fs.readdirSync(strDir_a);
	var objStat = null;
	var intI = 0;

	for (intI = 0; intI < arrNames.length; intI++)
	{
		objStat = g_fs.statSync(g_path.join(strDir_a, arrNames[intI]));
		if (objStat.isDirectory())
		{
			if (g_arrSkip.indexOf(arrNames[intI]) < 0)
			{
				scripts(g_path.join(strDir_a, arrNames[intI]), arrInto_a);
			}
		}
		else if ((/\.js$/).test(arrNames[intI]) && !(/\.min\.|^bundle/).test(arrNames[intI]))
		{
			arrInto_a.push(g_path.join(strDir_a, arrNames[intI]));
		}
	}
}

function run()
{
	var arrFiles = [];
	var arrFound = [];
	var arrOne = null;
	var intR = 0;
	var intF = 0;
	var intI = 0;

	console.log('Naming: code binds to ge- (and gb-) only, never to a style');
	for (intR = 0; intR < g_arrRoots.length; intR++)
	{
		arrFiles = [];
		arrFound = [];
		scripts(g_arrRoots[intR], arrFiles);
		for (intF = 0; intF < arrFiles.length; intF++)
		{
			arrOne = scan(g_fs.readFileSync(arrFiles[intF], 'utf8'));
			for (intI = 0; intI < arrOne.length; intI++)
			{
				arrFound.push(g_path.relative(g_arrRoots[intR], arrFiles[intF]) + ':' + arrOne[intI].line + ' ' + arrOne[intI].name + ' (' + arrOne[intI].how + ')');
			}
		}
		check(arrFound.length === 0, g_path.basename(g_path.resolve(g_arrRoots[intR])) + ': ' + arrFiles.length + ' scripts, none finds, binds or tests an element by a style class', arrFound.length + ':\n        ' + arrFound.slice(0, 40).join('\n        '));
	}
	// the scan itself sees what it should
	check(scan('x.find(".g' + 's-formbar"); y.hasClass("btn"); z.on("click", "tr.add-row", f); var s = "os.css"; q.find(".ge-ok .gb-ok"); // .gs-comment').length === 3, 'the scan catches a style in a selector, a class test and a tag.class, and passes ge-, gb-, file names and comments', JSON.stringify(scan('x.find(".g' + 's-formbar"); y.hasClass("btn"); z.on("click", "tr.add-row", f); var s = "os.css"; q.find(".ge-ok .gb-ok");')));
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
}

if (g_arrRoots.length === 0)
{
	g_arrRoots = [g_path.join(__dirname, '..')];
}
run();
