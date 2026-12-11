// formRenderer's fileselecter, texteditor and lister datatypes, and collapsible sections
// usage: node test-formrenderer-types.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('formRenderer datatypes: fileselecter, texteditor, lister; collapsible sections');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="F1" style="width: 600px; height: 500px;"><div class="ge-formbody"><div class="ge-target"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objAPI = null;
	var objForm = null;
	var arrBrowsed = [];
	var arrOperations = [];
	var arrLoads = [];
	var arrRows = [['a', 'Alpha'], ['b', 'Beta'], ['c', 'Gamma']];
	var arrFields = [{ code: 'ID', caption: 'ID', visible: false }, { code: 'NAME', caption: 'Name', visible: true, sortable: true }];
	var arrLayout = [
		{ id: 'section-one', caption: 'One', collapsible: true, containers: [{ id: 'c1', type: 'verticalcontainer', name: 'MAIN', caption: 'Main', children: [
			{ id: 'f1', type: 'fileselecter', name: 'FILE', caption: 'The file', buttoncaption: 'Pick', container: false },
			{ id: 'f2', type: 'texteditor', name: 'CODE', caption: 'Code', language: 'javascript', lines: 5, container: false },
			{ id: 'f3', type: 'texteditor', name: 'NOTES', caption: 'Notes', lines: 3, container: false },
			{ id: 'f4', type: 'textbox', name: 'TITLE', caption: 'Title', container: false }
		] }] },
		{ id: 'section-two', caption: 'Two', collapsible: true, collapsed: true, containers: [{ id: 'c2', type: 'verticalcontainer', name: 'LIST', caption: 'List', children: [
			{ id: 'f5', type: 'lister', name: 'ITEMS', caption: 'Items', height: 240, container: false,
				cbLoadData: function(objRequest_a, cb_a) { arrLoads.push(objRequest_a); cb_a({ control: { offset: 0, limit: 10, total: arrRows.length, more: false }, operations: [{ code: 'add', caption: 'Add', requiresselection: false }, { code: 'edit', caption: 'Edit', requiresselection: true }], fields: arrFields, data: arrRows }); },
				cbOnOperation: function(strOperation_a, arrRow_a, strID_a) { arrOperations.push(strOperation_a + ':' + (strID_a || '')); } }
		] }] }
	];

	function q(strSelector_a)
	{
		return objWindow.document.querySelector(strSelector_a);
	}

	function click(objElement_a)
	{
		objElement_a.dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'textEditor.js'), 'utf8') + '\nwindow.textEditor = textEditor;');
	// list boxes measured: 240px tall
	objWindow.$.fn.height = (function(fnHeight_a)
	{
		return function()
		{
			return (this.length && /gscr-lister/.test(String(this[0].className || ''))) ? 240 : fnHeight_a.apply(this, arguments);
		};
	})(objWindow.$.fn.height);
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; }
	};

	objForm = new objWindow.formRenderer(objAPI, 'F1', { layoutSections: arrLayout, readonly: false, target: 'ge-target', accordion: false,
		cbOnBrowse: function(strFieldClass_a, strClasses_a, fnSet_a) { arrBrowsed.push(strFieldClass_a); fnSet_a('c:\\data\\in.bin'); } });
	objForm.render();

	setTimeout(function()
	{
		var strTwoID = q('#F1 .gecr-section[data-sectionid="section-two"] .gecr-lister').id;
		var strOneID = q('#F1 .ge-field-MAIN__CODE').id;

		check(q('#F1 .ge-fileselecter-browse') !== null && q('#F1 .ge-fileselecter-browse').textContent === 'Pick' && q('#F1 input.ge-field-MAIN__FILE') !== null, 'fileselecter: a path box with its button beside it, the caption the layout gives', '');
		click(q('#F1 .ge-fileselecter-browse'));
		check(arrBrowsed.length === 1 && objForm.getData().MAIN__FILE === 'c:\\data\\in.bin' && objForm.isDirty(), 'fileselecter: the button asks the host (onBrowse) and the path it gives fills the box (the form dirty)', JSON.stringify(objForm.getData()));
		check(/^gehost[0-9a-f]+$/.test(strOneID) && q('#F1 .ge-field-MAIN__NOTES').id !== strOneID && q('#' + strOneID + ' .ge-texteditor-code') !== null && q('#F1 .ge-field-MAIN__NOTES .ge-texteditor-textarea') !== null, 'texteditor: two in one form, each in a host with a GUID id of its own - code mode and plain mode', strOneID);
		objForm.setData({ MAIN__CODE: 'var intA = 1;', MAIN__NOTES: 'plain', MAIN__TITLE: 'T' });
		check(objForm.getData().MAIN__CODE === 'var intA = 1;' && objForm.getData().MAIN__NOTES === 'plain' && objForm.getEditor('MAIN', 'CODE').getValue() === 'var intA = 1;', 'texteditor: setData / getData go through the component (its value is the field\'s)', JSON.stringify(objForm.getData()));
		objForm.setFieldValue('MAIN', 'NOTES', 'changed');
		check(objForm.getFieldValue('MAIN', 'NOTES') === 'changed' && q('#F1 .ge-field-MAIN__NOTES .ge-texteditor-textarea').value === 'changed', 'texteditor: setFieldValue / getFieldValue too', '');
		check(!objForm.getData().hasOwnProperty('LIST__ITEMS') && /^gehost/.test(strTwoID) && objForm.getLister('LIST', 'ITEMS') !== null, 'lister: no data of its own; a GUID host; the listRenderer reachable by name', JSON.stringify(Object.keys(objForm.getData())));
		check(q('#F1 .gecr-section[data-sectionid="section-two"]').className.indexOf('gecr-section-collapsed') !== -1 && q('#F1 .gecr-section[data-sectionid="section-one"]').className.indexOf('gecr-section-collapsed') === -1, 'sections: collapsible ones start open or collapsed as the layout says', '');
		click(q('#F1 .gecr-section[data-sectionid="section-two"] .ge-section-toggle'));
		check(q('#F1 .gecr-section[data-sectionid="section-two"]').className.indexOf('gecr-section-collapsed') === -1, 'sections: tapping the header unfolds it', '');
		setTimeout(function()
		{
			var arrIDs = Array.prototype.map.call(objWindow.document.querySelectorAll('#' + strTwoID + ' tr.ge-list-row[data-id]'), function(o_a) { return o_a.getAttribute('data-id'); });

			check(arrIDs.join(',') === 'a,b,c' && q('#' + strTwoID + ' .ge-operation-add') !== null && q('#' + strTwoID + ' .ge-list-search') !== null, 'lister: rows, toolbar operations and search from the data callback, inside its host', arrIDs.join(','));
			click(q('#' + strTwoID + ' .ge-operation-add'));
			check(arrOperations[0] === 'add:', 'lister: an operation goes to the field\'s cbOnOperation', JSON.stringify(arrOperations));
			objForm.expandSection('section-one');
			click(q('#F1 .gecr-section[data-sectionid="section-one"] .ge-section-toggle'));
			check(q('#F1 .gecr-section[data-sectionid="section-one"]').className.indexOf('gecr-section-collapsed') !== -1, 'sections: tapping it again folds it', '');
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exit((g_intFailed > 0) ? 1 : 0);
		}, 200);
	}, 100);
})();
