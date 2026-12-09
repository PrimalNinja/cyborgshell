// css/cyborgBootstrap.css against the real thing (3p/bootstrap.min.css, kept in the repo for this): one page of every
// element and every class name the shell, the desktop, the forum and the applications use, drawn twice in chromium -
// once with each stylesheet - and every computed style of every element (and its ::before, ::after, ::placeholder)
// compared, at three window widths, then again hovered, focused, pressed. Any difference fails.
// It also reads the sources for Bootstrap class names that cyborgBootstrap.css does not have.
// usage: node test-cyborgbootstrap.js <repo root>      needs playwright (NODE_PATH); skipped without it or without
// 3p/bootstrap.min.css. ES5 but for the promises playwright hands back.

var g_fs = require('fs');
var g_path = require('path');
var g_os = require('os');

var g_strRoot = process.argv[2] || g_path.join(__dirname, '..');
var g_intPassed = 0;
var g_intFailed = 0;
var g_objPlaywright = null;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

// every class name the real stylesheet has a rule for
function realClasses(strCSS_a)
{
	var objResult = {};
	var arrFound = strCSS_a.replace(/\{[^{}]*\}/g, '{}').replace(/url\([^)]*\)/g, '').match(/\.[a-zA-Z][a-zA-Z0-9_-]*/g) || [];
	var intI = 0;

	for (intI = 0; intI < arrFound.length; intI++)
	{
		objResult[arrFound[intI].substring(1)] = true;
	}

	return objResult;
}

// the class names the sources use where classes are written (class="", addClass(''), classes: '', a 'btn ...' string)
function usedClasses(strDir_a, objReal_a, objFound_a)
{
	var arrNames = g_fs.readdirSync(strDir_a);
	var arrPatterns = [/class\s*=\s*\\?["']([^"'\\>]*)/g, /(?:addClass|removeClass|toggleClass|hasClass)\(\s*["']([^"']*)/g, /(?:classes|className|cssclass|buttonclass)\s*[:=]\s*["']([^"']*)["']/g, /["'](btn[ -][^"']*)["']/g];
	var objStat = null;
	var strSource = '';
	var arrMatch = null;
	var arrTokens = null;
	var intI = 0;
	var intP = 0;
	var intT = 0;

	for (intI = 0; intI < arrNames.length; intI++)
	{
		objStat = g_fs.statSync(g_path.join(strDir_a, arrNames[intI]));
		if (objStat.isDirectory())
		{
			if (['3p', 'lib', 'node_modules', 'tests', 'dist', 'd', '_resources', 'docs', 'traineddata', 'sessions', 'users', 'help'].indexOf(arrNames[intI]) < 0)
			{
				usedClasses(g_path.join(strDir_a, arrNames[intI]), objReal_a, objFound_a);
			}
		}
		else if (/\.(js|html|php)$/.test(arrNames[intI]) && !/\.min\.|^bundle/.test(arrNames[intI]))
		{
			strSource = g_fs.readFileSync(g_path.join(strDir_a, arrNames[intI]), 'utf8');
			for (intP = 0; intP < arrPatterns.length; intP++)
			{
				arrPatterns[intP].lastIndex = 0;
				arrMatch = arrPatterns[intP].exec(strSource);
				while (arrMatch !== null)
				{
					arrTokens = arrMatch[1].match(/[A-Za-z][A-Za-z0-9_-]*/g) || [];
					for (intT = 0; intT < arrTokens.length; intT++)
					{
						if (objReal_a[arrTokens[intT]] === true)
						{
							objFound_a[arrTokens[intT]] = g_path.relative(g_strRoot, g_path.join(strDir_a, arrNames[intI]));
						}
					}
					arrMatch = arrPatterns[intP].exec(strSource);
				}
			}
		}
	}
}

// the page: every element the base styles, every class in use, in the states markup can give (disabled, checked,
// active, show)
function samplePage(strCSS_a)
{
	var arrButtons = ['', 'btn-primary', 'btn-secondary', 'btn-success', 'btn-danger', 'btn-outline-primary', 'btn-outline-secondary'];
	var strHTML = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' + strCSS_a + '</style></head><body>';
	var intI = 0;

	strHTML += '<h1>Heading 1</h1><h2>Heading 2</h2><h3>Heading 3</h3><h4>Heading 4</h4><h5>Heading 5</h5><h6>Heading 6</h6>';
	strHTML += '<div class="h1">h1</div><div class="h2">h2</div><div class="h3">h3</div><div class="h4">h4</div><div class="h5">h5</div><div class="h6">h6</div>';
	strHTML += '<p>Text with <a href="#x" class="ge-hover">a link</a>, <a>no link</a>, <b>bold</b>, <strong>strong</strong>, <small>small</small>, <span class="small">small</span>, <mark>mark</mark>, <sub>sub</sub>, <sup>sup</sup>, <code>code</code>, <kbd>kbd</kbd>, <abbr title="t">abbr</abbr>, <em>em</em>, <samp>samp</samp>.</p>';
	strHTML += '<hr><ul><li>one<ul><li>inner</li></ul></li></ul><ol><li>two</li></ol><dl><dt>term</dt><dd>data</dd></dl><blockquote>quote</blockquote><address>address</address><figure>figure</figure>';
	strHTML += '<pre>pre <code>code</code></pre><a href="#y"><code>linked code</code></a><img alt="i" width="10" height="10"><svg width="10" height="10"></svg><iframe width="20" height="20"></iframe>';
	strHTML += '<table><caption>caption</caption><thead><tr><th>th</th></tr></thead><tbody><tr><td>td</td></tr></tbody><tfoot><tr><td>foot</td></tr></tfoot></table>';
	strHTML += '<label>label</label><button class="ge-hover ge-focus">button</button><button disabled>dimmed</button><input type="text" value="text" class="ge-focus"><input type="button" value="b"><input type="submit" value="s"><input type="search"><input type="checkbox"><input type="radio"><input type="file"><input type="date"><input type="number"><input type="color">';
	strHTML += '<select><option>a</option></select><select disabled><option>a</option></select><textarea>t</textarea><fieldset><legend>legend</legend><input type="text"></fieldset><output>o</output><summary>summary</summary><progress value="1" max="2"></progress><div hidden>hidden</div><div role="button">role</div>';
	strHTML += '<div class="container">container<div class="row"><div class="col">col</div><div class="col">col</div></div><div class="row"><div class="col-md-6">half</div><div class="col-md-6">half</div><div>bare</div></div></div>';
	strHTML += '<table class="table"><thead><tr><th>th</th><th>th</th></tr></thead><tbody><tr><td>td</td><td>td</td></tr></tbody></table>';
	strHTML += '<table class="table table-sm"><thead><tr><th>th</th></tr></thead><tbody><tr><td>td</td></tr></tbody></table>';
	strHTML += '<label class="form-label">label</label><input type="text" class="form-control ge-hover ge-focus" placeholder="placeholder"><input type="text" class="form-control" disabled value="d"><input type="text" class="form-control" readonly value="r"><input type="password" class="form-control form-control-sm ge-focus"><input type="file" class="form-control ge-hover"><input type="file" class="form-control form-control-sm"><input type="date" class="form-control"><input type="number" class="form-control form-control-sm">';
	strHTML += '<textarea class="form-control ge-focus" placeholder="p"></textarea><textarea class="form-control form-control-sm"></textarea><div class="form-control" contenteditable="true">rich</div>';
	strHTML += '<select class="form-select ge-focus"><option>a</option></select><select class="form-select form-select-sm"><option>a</option></select><select class="form-select" disabled><option>a</option></select><select class="form-select" multiple><option>a</option></select><select class="form-select" size="3"><option>a</option></select>';
	strHTML += '<div class="form-check"><input type="checkbox" class="form-check-input ge-focus ge-press" id="c1"><label class="form-check-label" for="c1">check</label></div>';
	strHTML += '<div class="form-check"><input type="checkbox" class="form-check-input" checked id="c2"><label class="form-check-label" for="c2">checked</label></div>';
	strHTML += '<div class="form-check"><input type="checkbox" class="form-check-input" disabled id="c3"><label class="form-check-label" for="c3">dimmed</label></div>';
	strHTML += '<div class="form-check"><input type="radio" class="form-check-input ge-focus" id="r1"><label class="form-check-label" for="r1">radio</label></div>';
	strHTML += '<div class="form-check"><input type="radio" class="form-check-input" checked id="r2"><label class="form-check-label" for="r2">picked</label></div><input type="checkbox" class="form-check-input">';
	for (intI = 0; intI < arrButtons.length; intI++)
	{
		strHTML += '<div><button type="button" class="btn ' + arrButtons[intI] + ' ge-hover ge-focus ge-press">Button</button><button type="button" class="btn ' + arrButtons[intI] + ' ge-hover ge-focus ge-press">Second</button><button type="button" class="btn btn-sm ' + arrButtons[intI] + ' ge-hover">Small</button>';
		strHTML += '<button type="button" class="btn ' + arrButtons[intI] + '" disabled>Dimmed</button><a class="btn ' + arrButtons[intI] + ' disabled">Dimmed link</a><button type="button" class="btn ' + arrButtons[intI] + ' active ge-focus">Active</button><button type="button" class="btn ' + arrButtons[intI] + ' show">Show</button><a href="#b" class="btn ' + arrButtons[intI] + ' ge-hover">Link</a><input type="button" class="btn ' + arrButtons[intI] + '" value="Input"></div>';
	}
	strHTML += '<fieldset disabled><button type="button" class="btn btn-primary">In a dimmed set</button></fieldset><div style="color: #ff0000;"><button type="button" class="btn ge-hover ge-press">Plain in red</button><button type="button" class="btn" disabled>Plain dimmed in red</button></div>';
	strHTML += '<div class="fade">fade</div><div class="fade show">fade show</div><div class="collapse">collapse</div><div class="collapse show">collapse show</div><div class="collapsing">collapsing</div>';
	strHTML += '<ul class="nav nav-tabs"><li class="nav-item"><a class="nav-link active" href="#1">Active</a></li><li class="nav-item"><a class="nav-link ge-hover ge-focus" href="#2">Tab</a></li><li class="nav-item"><button class="nav-link ge-hover">Button tab</button></li><li class="nav-item"><a class="nav-link disabled">Dimmed</a></li><li class="nav-item show"><a class="nav-link" href="#3">Shown</a></li></ul>';
	strHTML += '<div class="tab-content"><div class="tab-pane active">pane</div><div class="tab-pane">hidden pane</div><div class="tab-pane fade show active">faded pane</div></div><ul class="nav"><li class="nav-item"><a class="nav-link ge-hover" href="#4">Plain nav</a></li></ul>';
	strHTML += '<div class="card shadow-lg"><div class="card-header d-flex justify-content-between align-items-center">header<button type="button" class="btn-close btn-close-white ge-hover ge-focus"></button><button type="button" class="btn-close ge-hover"></button><button type="button" class="btn-close" disabled></button></div><div class="card-body p-0">body<hr></div><hr></div><div class="card"><div class="card-body">body</div><div class="card-header">not first</div></div>';
	strHTML += '<div class="alert">alert</div><div class="alert alert-success">success <a href="#a">link</a></div><div class="alert alert-warning">warning</div><div class="alert alert-danger">danger</div>';
	strHTML += '<div class="d-flex flex-wrap border">flex<span class="me-2">a</span><span class="p-1">b</span><span class="p-2">c</span></div><div class="border-top border-bottom my-3">borders</div><div class="mt-2 mb-2">m2</div><div class="mt-3 mb-3">m3</div><div class="mt-4 mb-4">m4</div><div class="text-center text-muted">muted</div><p class="text-muted small">muted small</p>';
	strHTML += '</body></html>';

	return strHTML;
}

// (in the page) every element's computed styles, and its pseudo elements'; the keys are the element's place in the page
function pageStyles(strOnly_a)
{
	var arrElements = Array.prototype.slice.call(document.querySelectorAll(strOnly_a || 'html, body, body *'));
	var arrPseudo = ['', '::before', '::after', '::placeholder', '::file-selector-button'];
	var objResult = {};
	var objStyle = null;
	var strKey = '';
	var objOne = null;
	var intE = 0;
	var intP = 0;
	var intS = 0;

	for (intE = 0; intE < arrElements.length; intE++)
	{
		for (intP = 0; intP < arrPseudo.length; intP++)
		{
			if ((intP < 3) || (/^(INPUT|TEXTAREA)$/.test(arrElements[intE].tagName)))
			{
				objStyle = window.getComputedStyle(arrElements[intE], arrPseudo[intP] || null);
				strKey = Array.prototype.indexOf.call(document.querySelectorAll('*'), arrElements[intE]) + ' <' + arrElements[intE].tagName.toLowerCase() + (arrElements[intE].className ? (' class="' + arrElements[intE].className + '"') : '') + (arrElements[intE].type ? (' type=' + arrElements[intE].type) : '') + '>' + arrPseudo[intP];
				objOne = {};
				for (intS = 0; intS < objStyle.length; intS++)
				{
					objOne[objStyle[intS]] = objStyle.getPropertyValue(objStyle[intS]);
				}
				objResult[strKey] = objOne;
			}
		}
	}

	return objResult;
}

function differences(objReal_a, objOurs_a, strWhen_a, arrInto_a)
{
	var strKey = '';
	var strProperty = '';

	for (strKey in objReal_a)
	{
		if (objReal_a.hasOwnProperty(strKey))
		{
			for (strProperty in objReal_a[strKey])
			{
				// (the custom properties are the original's own machinery, not a look)
				if (objReal_a[strKey].hasOwnProperty(strProperty) && (strProperty.indexOf('--') !== 0) && (!objOurs_a[strKey] || (objOurs_a[strKey][strProperty] !== objReal_a[strKey][strProperty])))
				{
					arrInto_a.push(strWhen_a + ' ' + strKey + ' ' + strProperty + ': real "' + objReal_a[strKey][strProperty] + '" ours "' + (objOurs_a[strKey] ? objOurs_a[strKey][strProperty] : '(no element)') + '"');
				}
			}
		}
	}
}

// one page's styles: as it stands at each width, then each .ge-hover hovered, each .ge-focus focused (after a key, so
// it is focus the eye is shown), each .ge-press held down
function measure(objBrowser_a, strFile_a)
{
	var objResult = {};
	var objPage = null;
	var arrWidths = [1450, 1250, 800, 500];

	function width(intIndex_a)
	{
		var objPromise = Promise.resolve();
		if (intIndex_a < arrWidths.length)
		{
			objPromise = objPage.setViewportSize({ width: arrWidths[intIndex_a], height: 900 }).then(function() { return objPage.evaluate(pageStyles, ''); }).then(function(objStyles_a)
			{
				objResult['at ' + arrWidths[intIndex_a] + ' wide:'] = objStyles_a;
				return width(intIndex_a + 1);
			});
		}
		return objPromise;
	}

	function state(strClass_a, strWhat_a, intIndex_a, intCount_a)
	{
		var objPromise = Promise.resolve();
		var objHandle = null;
		if (intIndex_a < intCount_a)
		{
			objPromise = objPage.evaluateHandle(function(arr_a) { return document.querySelectorAll('.' + arr_a[0])[arr_a[1]]; }, [strClass_a, intIndex_a]).then(function(objHandle_a)
			{
				objHandle = objHandle_a.asElement();
				return objHandle.scrollIntoViewIfNeeded();
			}).then(function()
			{
				var objDone = null;
				if (strWhat_a === 'hovered') { objDone = objHandle.hover(); }
				else if (strWhat_a === 'focused') { objDone = objPage.keyboard.press('Tab').then(function() { return objHandle.focus(); }); }
				else { objDone = objHandle.hover().then(function() { return objPage.mouse.down(); }); }
				return objDone;
			}).then(function() { return objPage.waitForTimeout(450); })
			.then(function() { return objHandle.evaluate(function(objElement_a) { objElement_a.setAttribute('data-measured', '1'); }); })
			.then(function() { return objPage.evaluate(pageStyles, '[data-measured]'); })
			.then(function(objStyles_a)
			{
				objResult[strWhat_a + ' (' + strClass_a + ' ' + intIndex_a + '):'] = objStyles_a;
				return objHandle.evaluate(function(objElement_a) { objElement_a.removeAttribute('data-measured'); });
			}).then(function() { return (strWhat_a === 'pressed') ? objPage.mouse.up() : null; })
			.then(function() { return objPage.mouse.move(1, 1); })
			.then(function() { return objPage.evaluate(function() { if (document.activeElement) { document.activeElement.blur(); } }); })
			.then(function() { return state(strClass_a, strWhat_a, intIndex_a + 1, intCount_a); });
		}
		return objPromise;
	}

	function states(strClass_a, strWhat_a)
	{
		return objPage.evaluate(function(strClass_b) { return document.querySelectorAll('.' + strClass_b).length; }, strClass_a).then(function(intCount_a) { return state(strClass_a, strWhat_a, 0, intCount_a); });
	}

	return objBrowser_a.newPage().then(function(objPage_a)
	{
		objPage = objPage_a;
		return objPage.goto('file://' + strFile_a);
	}).then(function() { return width(0); })
	.then(function() { return objPage.setViewportSize({ width: 1250, height: 900 }); })
	.then(function() { return states('ge-hover', 'hovered'); })
	.then(function() { return states('ge-focus', 'focused'); })
	.then(function() { return states('ge-press', 'pressed'); })
	.then(function() { return objPage.close(); })
	.then(function() { return objResult; });
}

function run()
{
	var strReal = g_fs.readFileSync(g_path.join(g_strRoot, '3p', 'bootstrap.min.css'), 'utf8');
	var strOurs = g_fs.readFileSync(g_path.join(g_strRoot, 'css', 'cyborgBootstrap.css'), 'utf8');
	var strWork = g_fs.mkdtempSync(g_path.join(g_os.tmpdir(), 'cyborgbootstrap-'));
	var objReal = realClasses(strReal);
	var objOurs = realClasses(strOurs);
	var objUsed = {};
	var arrMissing = [];
	var arrDifferent = [];
	var objBrowser = null;
	var objRealStyles = null;
	var strName = '';
	// names the real one has rules for that are ours or plain words here, not its classes
	var arrNotIts = ['container', 'active', 'show', 'disabled', 'visible', 'invisible', 'collapse', 'dropdown', 'border', 'placeholder', 'tooltip', 'progress', 'badge', 'small', 'modal', 'table', 'row', 'col', 'nav', 'card', 'alert', 'btn', 'fade'];

	console.log('cyborgBootstrap.css: the same look as the real one, for what is used');

	usedClasses(g_strRoot, objReal, objUsed);
	for (strName in objUsed)
	{
		if (objUsed.hasOwnProperty(strName) && (objOurs[strName] !== true) && (arrNotIts.indexOf(strName) < 0))
		{
			arrMissing.push(strName + ' (' + objUsed[strName] + ')');
		}
	}
	check(arrMissing.length === 0, 'every Bootstrap class name the sources use has its rule in cyborgBootstrap.css', arrMissing.join(', '));
	check((strOurs.indexOf('--bs-') < 0) && (strOurs.length < strReal.length / 8), 'it is its own small file: none of the original\'s variables, under an eighth of its size (' + strOurs.length + ' against ' + strReal.length + ' bytes)', '');

	g_fs.writeFileSync(g_path.join(strWork, 'real.html'), samplePage(strReal));
	g_fs.writeFileSync(g_path.join(strWork, 'ours.html'), samplePage(strOurs));

	return g_objPlaywright.chromium.launch().then(function(objBrowser_a)
	{
		objBrowser = objBrowser_a;
		return measure(objBrowser, g_path.join(strWork, 'real.html'));
	}).then(function(objStyles_a)
	{
		objRealStyles = objStyles_a;
		return measure(objBrowser, g_path.join(strWork, 'ours.html'));
	}).then(function(objOursStyles_a)
	{
		var strWhen = '';
		var intElements = 0;
		var intStates = 0;

		for (strWhen in objRealStyles)
		{
			if (objRealStyles.hasOwnProperty(strWhen))
			{
				differences(objRealStyles[strWhen], objOursStyles_a[strWhen] || {}, strWhen, arrDifferent);
				if (strWhen.indexOf('at ') === 0) { intElements = Object.keys(objRealStyles[strWhen]).length; } else { intStates++; }
			}
		}
		check(arrDifferent.length === 0, 'every computed style of every element is the same under both (' + intElements + ' elements and pseudo elements at 4 widths, ' + intStates + ' hovered / focused / pressed)', arrDifferent.length + ' differences:\n        ' + arrDifferent.slice(0, 60).join('\n        '));
		return objBrowser.close();
	});
}

try { g_objPlaywright = require('playwright'); } catch (objError) { g_objPlaywright = null; }

if (g_objPlaywright === null)
{
	console.log('test-cyborgbootstrap.js skipped: no playwright');
}
else if (!g_fs.existsSync(g_path.join(g_strRoot, '3p', 'bootstrap.min.css')))
{
	console.log('test-cyborgbootstrap.js skipped: 3p/bootstrap.min.css (the one compared against) is not here');
}
else
{
	run().then(function()
	{
		console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
		process.exitCode = (g_intFailed > 0) ? 1 : 0;
	}, function(objError_a)
	{
		console.log('FAILED ' + objError_a.stack);
		process.exitCode = 1;
	});
}
