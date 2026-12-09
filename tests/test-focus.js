// focus test: a click puts focus back on the command line only when no other editable element has it and nothing is selected
// usage: node test-focus.js <repository dir>
// ES5

var g_fs = require('fs');
var g_vm = require('vm');
var g_path = require('path');
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function createChain()
{
	var objProxy = null;
	var fnTarget = function() { return objProxy; };
	objProxy = new Proxy(fnTarget, {
		get: function(objTarget_a, varKey_a)
		{
			var varResult = objProxy;
			if (varKey_a === Symbol.toPrimitive) { varResult = function() { return ''; }; }
			else if (varKey_a === 'length') { varResult = 0; }
			else if (varKey_a === 'then') { varResult = undefined; }
			return varResult;
		},
		apply: function() { return objProxy; }
	});
	return objProxy;
}

var objState = { bodyClick: null, focusCount: 0, inputElement: { tagName: 'INPUT', isContentEditable: false } };
var objDocument = { body: { tagName: 'BODY', isContentEditable: false }, activeElement: null, cookie: '', querySelector: function() { return { scrollTop: 0, scrollHeight: 0, clientHeight: 0 }; } };

// $(x): the body records its click handler, the command line counts focus() calls, elements answer .is()
var $ = function(varSelector_a)
{
	var varResult = null;
	if (varSelector_a === objDocument.body)
	{
		varResult = { on: function(strEvent_a, fn_a) { if (strEvent_a === 'click') { objState.bodyClick = fn_a; } return varResult; }, is: function() { return false; } };
	}
	else if (varSelector_a === '#in')
	{
		var objChain = createChain();
		varResult = new Proxy(objChain, { get: function(t, k)
		{
			var v = objChain[k];
			if (k === 'focus') { v = function() { objState.focusCount++; return varResult; }; }
			else if (k === '0') { v = objState.inputElement; }
			return v;
		} });
	}
	else if (varSelector_a && typeof varSelector_a === 'object' && varSelector_a.tagName)
	{
		varResult = { is: function(strSel_a) { return (strSel_a.toUpperCase().indexOf(varSelector_a.tagName) !== -1); } };
	}
	else
	{
		varResult = createChain();
	}
	return varResult;
};
$.isFunction = function(fn_a) { return typeof fn_a === 'function'; };
$.ajax = function() {};

var objContext = { $: $, jQuery: $, console: { log: function() {}, error: function() {} }, setTimeout: setTimeout, clearTimeout: clearTimeout, setInterval: function() {},
	navigator: createChain(), document: objDocument, localStorage: { getItem: function() { return null; }, setItem: function() {}, removeItem: function() {} } };
objContext.window = objContext;
g_vm.createContext(objContext);
g_vm.runInContext(g_fs.readFileSync(g_path.join(process.argv[2], 'js', 'cyborgShell_API.js'), 'utf8'), objContext);
g_vm.runInContext(g_fs.readFileSync(g_path.join(process.argv[2], 'js', 'cyborgShell.js'), 'utf8') + '\nthis.cyborgShell = cyborgShell;', objContext);
var objShell = new objContext.cyborgShell('#c', '#in', '#out', false);
objShell.reset();

console.log('Focus');

function clickWith(objActive_a)
{
	objDocument.activeElement = objActive_a;
	objState.focusCount = 0;
	objState.bodyClick();
	return objState.focusCount;
}

check(typeof objState.bodyClick === 'function', 'the shell registers its body click handler', typeof objState.bodyClick);
check(clickWith({ tagName: 'INPUT', isContentEditable: false }) === 0, 'click into a form field: focus stays in the field', '');
check(clickWith({ tagName: 'TEXTAREA', isContentEditable: false }) === 0, 'click into a textarea: focus stays', '');
check(clickWith({ tagName: 'SELECT', isContentEditable: false }) === 0, 'click into a select: focus stays', '');
check(clickWith({ tagName: 'DIV', isContentEditable: true }) === 0, 'click into a contenteditable element: focus stays', '');
check(clickWith({ tagName: 'DIV', isContentEditable: false }) === 1, 'click on something not editable: the command line gets focus, as before', '');
check(clickWith(objDocument.body) === 1, 'click with nothing focused: the command line gets focus, as before', '');
check(clickWith(objState.inputElement) === 1, 'click while the command line has focus: it keeps it', '');

// a selection on the page (text the user is about to copy) must survive the click: no focus grab while one exists
objContext.getSelection = function() { return { toString: function() { return 'selected text'; } }; };
check(clickWith({ tagName: 'DIV', isContentEditable: false }) === 0, 'click that ends a text selection: the selection is kept, no focus grab', '');
check(clickWith(objDocument.body) === 0, 'click on the body with text selected: the selection is kept', '');
objContext.getSelection = function() { return { toString: function() { return ''; } }; };
check(clickWith({ tagName: 'DIV', isContentEditable: false }) === 1, 'click with an empty selection: the command line gets focus again', '');

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exitCode = (g_intFailed > 0) ? 1 : 0;
