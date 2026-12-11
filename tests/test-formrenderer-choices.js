// formRenderer's choice datatypes: list (its own blank kept, read-only shows the text), radio, multilist (an array),
// selector (a popup pick through onSelect); setOptions after the render (a dependent list) and setData / getData / validate
// usage: node test-formrenderer-choices.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('formRenderer datatypes: list, radio, multilist, selector');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="F1"><div class="ge-formbody"><div class="ge-target"></div></div></div><div id="F2"><div class="ge-formbody"><div class="ge-target"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objAPI = null;
	var objForm = null;
	var objView = null;
	var arrChanges = [];
	var arrPicks = [];
	var objData = null;
	var arrErrors = [];
	var arrTypes = [{ value: 'BUG', description: 'Bug' }, { value: 'REQ', description: 'Requirement' }, { value: 'SUP', description: 'Support' }];
	var arrTags = [{ value: 't1', description: 'Urgent' }, { value: 't2', description: 'Customer' }, { value: 't3', description: 'Internal' }];
	function layout()
	{
		return [{ id: 's1', caption: 'One', containers: [{ id: 'c1', type: 'verticalcontainer', name: 'ISS', caption: '', children: [
			{ id: 'f1', type: 'list', name: 'PROJECT', caption: 'Project', required: true, container: false, options: [{ value: '', description: '- choose -' }, { value: 'p1', description: 'Cyborg NTS' }, { value: 'p2', description: 'Projly' }], value: 'p2' },
			{ id: 'f2', type: 'radio', name: 'TYPE', caption: 'Issue type', required: true, container: false, options: arrTypes, value: 'REQ' },
			{ id: 'f3', type: 'multilist', name: 'TAGS', caption: 'Tags', container: false, options: arrTags, value: ['t1', 't3'] },
			{ id: 'f4', type: 'selector', name: 'OWNER', caption: 'Owner', container: false, value: 'u7', text: 'Alice' },
			{ id: 'f5', type: 'list', name: 'SPRINT', caption: 'Sprint', container: false, options: [{ value: 'sp1', description: 'Sprint 1' }, { value: 'sp2', description: 'Sprint 2' }], value: 'sp2' }
		] }] }];
	}

	function q(strSelector_a) { return objWindow.document.querySelector(strSelector_a); }
	function qa(strSelector_a) { return Array.prototype.slice.call(objWindow.document.querySelectorAll(strSelector_a)); }
	function click(objElement_a) { objElement_a.dispatchEvent(new objWindow.Event('click', { bubbles: true })); }
	function tick(objElement_a, blnOn_a) { objElement_a.checked = blnOn_a; objElement_a.dispatchEvent(new objWindow.Event('change', { bubbles: true })); }

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; }
	};

	objForm = new objWindow.formRenderer(objAPI, 'F1', { layoutSections: layout(), readonly: false, target: 'ge-target',
		onFieldChange: function(strContainer_a, strField_a, varValue_a) { arrChanges.push(strContainer_a + '.' + strField_a + '=' + JSON.stringify(varValue_a)); },
		onSelect: function(strFieldClass_a, objField_a, strValue_a, fnSet_a) { arrPicks.push(objField_a.name + ':' + strValue_a); fnSet_a('u9', 'Bob'); } });
	objForm.render();

	// the render
	check(qa('#F1 .ge-field-ISS__PROJECT option').length === 3 && qa('#F1 .ge-field-ISS__PROJECT option')[0].textContent === '- choose -' && q('#F1 .ge-field-ISS__PROJECT').value === 'p2', 'list: the options\' own blank is kept (no second "-- Select --"), the value selected', qa('#F1 .ge-field-ISS__PROJECT option').map(function(o_a) { return o_a.textContent; }).join('|'));
	check(qa('#F1 .ge-field-ISS__SPRINT option').length === 3 && qa('#F1 .ge-field-ISS__SPRINT option')[0].value === '', 'list without a blank of its own gets -- Select --', '');
	check(qa('#F1 .ge-field-ISS__TYPE-item').length === 3 && qa('#F1 .ge-field-ISS__TYPE-item').every(function(o_a) { return o_a.type === 'radio'; }) && qa('#F1 .ge-field-ISS__TYPE-item').filter(function(o_a) { return o_a.checked; }).map(function(o_a) { return o_a.value; }).join() === 'REQ' && q('#F1 .ge-field-ISS__TYPE').value === 'REQ', 'radio: one radio per option, the value\'s checked, the hidden input carries it', '');
	check(qa('#F1 .ge-field-ISS__TAGS-item').length === 3 && qa('#F1 .ge-field-ISS__TAGS-item').every(function(o_a) { return o_a.type === 'checkbox'; }) && qa('#F1 .ge-field-ISS__TAGS-item').filter(function(o_a) { return o_a.checked; }).map(function(o_a) { return o_a.value; }).join() === 't1,t3', 'multilist: a checkbox per option, the array\'s values checked', '');
	check(q('#F1 .ge-field-ISS__OWNER').value === 'u7' && q('#F1 .ge-field-ISS__OWNER-text').value === 'Alice' && q('#F1 .ge-field-ISS__OWNER-text').readOnly && q('#F1 .ge-selector-browse[data-fieldclass="ge-field-ISS__OWNER"]') !== null && !q('#F1 .ge-selector-clear[data-fieldclass="ge-field-ISS__OWNER"]').disabled, 'selector: the value hidden, its text read only, pick and clear buttons', '');

	// getData
	objData = objForm.getData();
	check(objData.ISS__PROJECT === 'p2' && objData.ISS__TYPE === 'REQ' && JSON.stringify(objData.ISS__TAGS) === '["t1","t3"]' && objData.ISS__OWNER === 'u7', 'getData: the list and radio values, the multilist as an array, the selector\'s code', JSON.stringify(objData));

	// the user: a radio picked, a tag off and one on, the owner picked, cleared
	tick(qa('#F1 .ge-field-ISS__TYPE-item')[0], true);
	tick(qa('#F1 .ge-field-ISS__TAGS-item')[0], false);
	tick(qa('#F1 .ge-field-ISS__TAGS-item')[1], true);
	click(q('#F1 .ge-selector-browse[data-fieldclass="ge-field-ISS__OWNER"]'));
	objData = objForm.getData();
	check(objData.ISS__TYPE === 'BUG' && JSON.stringify(objData.ISS__TAGS) === '["t2","t3"]' && objData.ISS__OWNER === 'u9' && q('#F1 .ge-field-ISS__OWNER-text').value === 'Bob' && arrPicks.join() === 'OWNER:u7', 'clicks: the radio moves the value, the tags follow the boxes, the pick asked the form with the current value and took Bob back', JSON.stringify(objData) + ' ' + arrPicks.join());
	check(arrChanges.join('|') === 'ISS.TYPE="BUG"|ISS.TAGS="[\\"t3\\"]"|ISS.TAGS="[\\"t2\\",\\"t3\\"]"|ISS.OWNER="u9"' && objForm.isDirty(), 'every one of them reached onFieldChange and dirtied the form', arrChanges.join('|'));
	click(q('#F1 .ge-selector-clear[data-fieldclass="ge-field-ISS__OWNER"]'));
	check(objForm.getData().ISS__OWNER === '' && q('#F1 .ge-field-ISS__OWNER-text').value === '', 'x clears the selector', '');

	// setData
	objForm.setData({ ISS__PROJECT: 'p1', ISS__TYPE: 'SUP', ISS__TAGS: 't1,t2', ISS__OWNER: 'u7', ISS__SPRINT: '' });
	check(q('#F1 .ge-field-ISS__PROJECT').value === 'p1' && qa('#F1 .ge-field-ISS__TYPE-item').filter(function(o_a) { return o_a.checked; }).map(function(o_a) { return o_a.value; }).join() === 'SUP' && qa('#F1 .ge-field-ISS__TAGS-item').filter(function(o_a) { return o_a.checked; }).map(function(o_a) { return o_a.value; }).join() === 't1,t2' && JSON.stringify(objForm.getData().ISS__TAGS) === '["t1","t2"]' && q('#F1 .ge-field-ISS__OWNER').value === 'u7' && !objForm.isDirty(), 'setData: list, radio, multilist (a comma string accepted) and selector redrawn, the form clean', JSON.stringify(objForm.getData()));

	// setOptions: the sprints filtered by the project; the value kept when still there, cleared (and told) when not
	arrChanges.length = 0;
	objForm.setFieldValue('ISS', 'SPRINT', 'sp2');
	objForm.setOptions('ISS', 'SPRINT', [{ value: 'sp2', description: 'Sprint 2' }, { value: 'sp3', description: 'Sprint 3' }]);
	check(qa('#F1 .ge-field-ISS__SPRINT option').map(function(o_a) { return o_a.value; }).join() === ',sp2,sp3' && q('#F1 .ge-field-ISS__SPRINT').value === 'sp2' && arrChanges.length === 0, 'setOptions on a list: the options replaced, the value kept, no change reported', qa('#F1 .ge-field-ISS__SPRINT option').map(function(o_a) { return o_a.value; }).join() + ' ' + q('#F1 .ge-field-ISS__SPRINT').value);
	objForm.setOptions('ISS', 'SPRINT', [{ value: 'sp5', description: 'Sprint 5' }]);
	check(q('#F1 .ge-field-ISS__SPRINT').value === '' && arrChanges.join() === 'ISS.SPRINT=""', 'setOptions dropping the value clears it and tells the form', q('#F1 .ge-field-ISS__SPRINT').value + ' ' + arrChanges.join());
	objForm.setOptions('ISS', 'TAGS', [{ value: 't2', description: 'Customer' }, { value: 't9', description: 'New' }]);
	check(qa('#F1 .ge-field-ISS__TAGS-item').map(function(o_a) { return o_a.value; }).join() === 't2,t9' && JSON.stringify(objForm.getData().ISS__TAGS) === '["t2"]', 'setOptions on a multilist: redrawn, the values still offered kept', JSON.stringify(objForm.getData().ISS__TAGS));
	tick(qa('#F1 .ge-field-ISS__TAGS-item')[1], true);
	check(JSON.stringify(objForm.getData().ISS__TAGS) === '["t2","t9"]', 'the redrawn items are wired', JSON.stringify(objForm.getData().ISS__TAGS));
	objForm.setOptions('ISS', 'TYPE', [{ value: 'BUG', description: 'Bug' }]);
	check(qa('#F1 .ge-field-ISS__TYPE-item').length === 1 && objForm.getData().ISS__TYPE === '', 'setOptions on a radio: redrawn, a value no longer offered cleared', objForm.getData().ISS__TYPE);

	// validate: a required radio / multilist / selector
	objForm.setData({ ISS__PROJECT: '', ISS__TYPE: '', ISS__TAGS: [], ISS__OWNER: '' });
	arrErrors = objForm.validate();
	check(arrErrors.join('|') === 'Project is required.|Issue type is required.', 'validate: an empty required list and radio are refused (tags and owner are optional)', arrErrors.join('|'));

	// read only: the list shows the option's text, the items are disabled, the selector has no pick
	objView = new objWindow.formRenderer(objAPI, 'F2', { layoutSections: layout(), readonly: true, target: 'ge-target' });
	objView.render();
	check(q('#F2 .ge-field-ISS__PROJECT').value === 'Projly' && q('#F2 .ge-field-ISS__PROJECT').readOnly && objView.getData().ISS__PROJECT === 'p2', 'read only list: the text shown, the value still in getData', q('#F2 .ge-field-ISS__PROJECT').value);
	check(qa('#F2 .ge-field-ISS__TYPE-item').every(function(o_a) { return o_a.disabled; }) && qa('#F2 .ge-field-ISS__TAGS-item').every(function(o_a) { return o_a.disabled; }) && q('#F2 .ge-selector-browse[data-fieldclass="ge-field-ISS__OWNER"]').disabled && q('#F2 .ge-selector-clear[data-fieldclass="ge-field-ISS__OWNER"]').disabled, 'read only radio / multilist / selector: everything dimmed, nothing hidden', '');

	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exit((g_intFailed > 0) ? 1 : 0);
})();
