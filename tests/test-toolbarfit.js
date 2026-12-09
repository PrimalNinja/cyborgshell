// toolbars fitted to their width (api.toolbarFit in js/cyborgShell_API.js): the buttons that do not fit across go
// under More, AWAF's way - which stay, the order they come back in, that the buttons themselves are moved (their
// handlers and dimming with them), and where the fit is asked for (the desktop, the renderers)
// usage: node test-toolbarfit.js <repository dir>      needs jsdom (NODE_PATH)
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

function source(strPath_a)
{
	return g_fs.readFileSync(g_path.join(g_strRootDir, strPath_a), 'utf8');
}

console.log('Toolbars fitted to their width (More)');

function testFit()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="F1"><div class="ge-formbody"></div></div><div id="F2"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true }).window;
	var objProto = objWindow.HTMLElement.prototype;
	var objAPI = null;
	var arrClicked = [];
	var objBar = null;

	// a layout for jsdom (it has none): a toolbar is as wide as its data-width says, a button 80 wide (or its
	// data-w), anything else its data-w; things on a bar sit side by side from its left edge
	function widthOf(objElement_a)
	{
		var intResult = 0;

		if (/gs-toolbarmore-none/.test(objElement_a.className))
		{
			intResult = 0;
		}
		else if (objElement_a.hasAttribute('data-w'))
		{
			intResult = parseInt(objElement_a.getAttribute('data-w'), 10);
		}
		else if ((objElement_a.tagName === 'BUTTON') || /ge-toolbarmore\b/.test(objElement_a.className))
		{
			intResult = 80;
		}

		return intResult;
	}
	Object.defineProperty(objProto, 'clientWidth', { get: function() { return this.hasAttribute('data-width') ? parseInt(this.getAttribute('data-width'), 10) : 0; } });
	Object.defineProperty(objProto, 'offsetWidth', { get: function() { return widthOf(this); } });
	Object.defineProperty(objProto, 'offsetLeft', { get: function()
	{
		var intResult = 0;
		var objBefore = this.previousElementSibling;

		while (objBefore)
		{
			intResult += widthOf(objBefore);
			objBefore = objBefore.previousElementSibling;
		}

		return intResult;
	} });

	function bar(strForm_a, strSelector_a)
	{
		return objWindow.document.querySelector('#' + strForm_a + ' ' + strSelector_a);
	}

	function onBar(objBar_a)
	{
		return Array.prototype.filter.call(objBar_a.children, function(o_a) { return !/ge-toolbarmore\b/.test(o_a.className); }).map(function(o_a) { return o_a.textContent; }).join(',');
	}

	function underMore(objBar_a)
	{
		var objMore = objBar_a.querySelector('.ge-toolbarmore');

		return (objMore && !/gs-toolbarmore-none/.test(objMore.className)) ? Array.prototype.map.call(objMore.querySelectorAll('.ge-toolbarmore-menu > *'), function(o_a) { return o_a.textContent; }).join(',') : null;
	}

	objWindow.eval(source('3p/jquery-2.2.4.js'));
	objWindow.eval(source('js/cyborgShell_API.js') + '\nwindow.cyborgShell_API = cyborgShell_API;');
	objAPI = new objWindow.cyborgShell_API({});

	bar('F1', '.ge-formbody').innerHTML = '<div class="gs-formbar ge-formbar" data-width="1000"><button class="btn btn-primary ge-close">Close</button><button class="btn btn-primary ge-a">A</button><button class="btn btn-primary ge-b" disabled="disabled">B</button><button class="btn btn-primary ge-c">C</button><button class="btn btn-primary ge-d">D</button></div>';
	bar('F2', '.ge-formbody').innerHTML = '<div class="gs-formbar ge-formbar" data-width="200"><button>Close</button><button>X</button><button>Y</button><button>Z</button></div>';
	objBar = bar('F1', '.ge-formbar');
	objWindow.$(objBar).children('button').on('click', function() { arrClicked.push(this.textContent); });

	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close,A,B,C,D' && objBar.querySelector('.ge-toolbarmore') === null, 'a toolbar with room for all its buttons is left as it is: no More', onBar(objBar));
	check(onBar(bar('F2', '.ge-formbar')) === 'Close,X,Y,Z' && bar('F2', '.ge-toolbarmore') === null, 'only the form asked for is fitted', onBar(bar('F2', '.ge-formbar')));

	objBar.setAttribute('data-width', '250');
	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close,A' && underMore(objBar) === 'B,C,D' && objBar.lastElementChild === objBar.querySelector('.ge-toolbarmore'), 'too narrow: as many as fit, then More at the end with the rest under it in their order', onBar(objBar) + ' / ' + underMore(objBar));
	check(/\bbtn\b/.test(objBar.querySelector('.ge-toolbarmore-button').className) && /\bbtn-primary\b/.test(objBar.querySelector('.ge-toolbarmore-button').className) && !/ge-close/.test(objBar.querySelector('.ge-toolbarmore-button').className) && /^More/.test(objBar.querySelector('.ge-toolbarmore-button').textContent), 'More has the look of the bar\'s buttons (not their element names)', objBar.querySelector('.ge-toolbarmore-button').className);
	check(objBar.querySelector('.ge-toolbarmore-menu .ge-b').disabled && !objBar.querySelector('.ge-toolbarmore-menu .ge-c').disabled, 'a dimmed button is dimmed under More too (it is the same button, moved)', '');

	objWindow.$(objBar.querySelector('.ge-toolbarmore-button')).trigger('click');
	check(/gs-toolbarmore-open/.test(objBar.querySelector('.ge-toolbarmore').className), 'More pressed: its menu opens', '');
	objWindow.$(objBar.querySelector('.ge-c')).trigger('click');
	check(arrClicked.join(',') === 'C' && !/gs-toolbarmore-open/.test(objBar.querySelector('.ge-toolbarmore').className), 'a button pressed under More does what it was bound to do, and the menu closes', arrClicked.join(','));
	objWindow.$(objBar.querySelector('.ge-toolbarmore-button')).trigger('click');
	objWindow.$(bar('F2', '.ge-formbar')).trigger('mousedown');
	check(!/gs-toolbarmore-open/.test(objBar.querySelector('.ge-toolbarmore').className), 'a press anywhere else closes the menu', '');

	objBar.setAttribute('data-width', '100');
	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close' && underMore(objBar) === 'A,B,C,D', 'a phone: Close stays whatever the width (the first button of a bar), More holds the rest', onBar(objBar) + ' / ' + underMore(objBar));

	objBar.setAttribute('data-width', '1000');
	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close,A,B,C,D' && underMore(objBar) === null && objBar.querySelector('.ge-toolbarmore-menu').children.length === 0, 'wide again: every button back on the bar in its own order, More gone', onBar(objBar));
	objWindow.$(objBar.querySelector('.ge-d')).trigger('click');
	check(arrClicked.join(',') === 'C,D', 'a button back on the bar still does its work', arrClicked.join(','));

	// what stays: anything marked gb-toolbarkeep; what is not a button is never moved and keeps its place
	bar('F1', '.ge-formbody').innerHTML = '<div class="gb-toolbar" data-width="330"><button>Close</button><button>A</button><div class="ge-status" data-w="50">st</div><button>B</button><button class="gb-toolbarkeep">Keep</button><button>C</button></div>';
	objBar = bar('F1', '.gb-toolbar');
	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close,st,Keep' && underMore(objBar) === 'A,B,C', 'a row marked gb-toolbar is a toolbar; a button marked gb-toolbarkeep stays on it, and what is not a button is never moved', onBar(objBar) + ' / ' + underMore(objBar));
	objBar.setAttribute('data-width', '900');
	objAPI.toolbarFit('F1');
	check(onBar(objBar) === 'Close,A,st,B,Keep,C', 'and everything comes back to its own place around them', onBar(objBar));

	// drawn again (a renderer's toolbar): fitted afresh
	bar('F1', '.ge-formbody').innerHTML = '<div class="gscr-toolbar gecr-toolbar" data-width="170"><button>Close</button><button>Save</button><button>Delete</button></div><div class="gscr-toolbar-operations gecr-toolbar-operations" data-width="1000"><button>New</button><button>Edit</button></div><div class="gs-formbar ge-formbar"><button>Hidden</button><button>Row</button></div>';
	objAPI.toolbarFit('F1');
	check(onBar(bar('F1', '.gecr-toolbar')) === 'Close' && underMore(bar('F1', '.gecr-toolbar')) === 'Save,Delete' && onBar(bar('F1', '.gecr-toolbar-operations')) === 'New,Edit' && underMore(bar('F1', '.gecr-toolbar-operations')) === null, 'the form renderer\'s toolbar and the list renderer\'s operations are toolbars too, each fitted on its own', onBar(bar('F1', '.gecr-toolbar')) + ' / ' + underMore(bar('F1', '.gecr-toolbar')));
	check(!/gs-toolbarfitted/.test(bar('F1', '.ge-formbar').className) && bar('F1', '.ge-formbar .ge-toolbarmore') === null, 'a toolbar that is not showing (no width) is left alone', bar('F1', '.ge-formbar').className);
}

function testWhereAsked()
{
	var strDesktop = source('home/desktop/desktop_api.js');
	var strCSS = source('css/shell.css');

	check((strDesktop.match(/api\.toolbarFit\(/g) || []).length === 4 && /callFormEvent\(objFormInstance_a, 'onLoad'\);[\s\S]{0,400}api\.toolbarFit\(api\.desktop\.forms\[intF\]\.formID\)/.test(strDesktop) && /api\.desktop\.toolbarFit = api\.toolbarFit;/.test(strDesktop),
		'the desktop fits every form\'s toolbars when the form has loaded and whenever its window changes size (resized by hand, during and after; made full size), and hands toolbarFit to its forms', String((strDesktop.match(/api\.toolbarFit\(/g) || []).length));
	check(/os\.toolbarFit\(m_strFormID\)/.test(source('js/formRenderer.js')) && /api\.toolbarFit\(m_strFormID\)/.test(source('js/listRenderer.js')) && /api\.toolbarFit\(m_strFormID\)/.test(source('home/desktop/textEditor.js')) && /api\.toolbarFit\(m_strFormID\)/.test(source('home/desktop/plainText.js')),
		'the form renderer, the list renderer, the text editor and the word processor fit their toolbars each time they draw them', '');
	check(/os\.toolbarFit\(m_strFormID\)/.test(source('home/builder/formRenderer.js')) && /api\.toolbarFit\(m_strFormID\)/.test(source('home/builder/listRenderer.js')), 'the builder\'s copies of the renderers do the same', '');
	check(/\.gs-toolbarfitted \{[^}]*flex-wrap: nowrap !important/.test(strCSS) && /\.gs-toolbarmore-none \{[^}]*display: none/.test(strCSS) && /\.gs-toolbarmore-open \.gs-toolbarmore-menu \{[^}]*display: block/.test(strCSS) && source('css/bundle.css').indexOf('.gs-toolbarmore-menu') >= 0,
		'the styles are the shell\'s own (css/shell.css, and in the bundle): a fitted bar is one row, More\'s menu shows when open', '');
	check(['csapikeysform.js', 'settingsform.js', 'wikiform.js', 'texteditorform.js', 'textEditor.js'].every(function(strFile_a) { return /gb-toolbar\b/.test(source('home/desktop/' + strFile_a)); }),
		'the desktop forms whose button rows are not gs-formbar are marked gb-toolbar (API keys, Settings, Wiki, Text Editor)', '');
}

testFit();
testWhereAsked();

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exit((g_intFailed > 0) ? 1 : 0);
