// test-formrecord.js - formRecord.js: system forms, new / view / edit / stamp, stale detection, values, file names
// run: node cs/tests/test-formrecord.js
var fs = require('fs');
var vm = require('vm');
var intPass = 0;
var intFail = 0;
function check(strName_a, blnOk_a) { if (blnOk_a) { intPass++; } else { intFail++; console.log('FAIL ' + strName_a); } }
var objSandbox = { window: {}, console: console, setTimeout: setTimeout };
vm.createContext(objSandbox);
vm.runInContext(fs.readFileSync(__dirname + '/../js/formRecord.js', 'utf8'), objSandbox);
var S = objSandbox;

var arrLayout = [{ id: 's-app', caption: 'Application', containers: [{ id: 'c-app', type: 'verticalcontainer', name: 'APPLICATION', children: [
	{ id: 'f-name', type: 'textbox', name: 'NAME', label: 'Name', container: false },
	{ id: 'f-kind', type: 'dropdown', name: 'KIND', label: 'Kind', container: false, value: 'custom' },
	{ id: 'c-inner', type: 'horizontalcontainer', name: 'MORE', children: [{ id: 'f-icon', type: 'textbox', name: 'ICON', container: false }] }
] }] }];
var objSF1 = S.formRecordSystemForm('application', 'Application', 1, arrLayout);
check('systemform code', objSF1.code === 'APPLICATION');
check('systemform 3 sections', objSF1.sections.length === 3);
check('systemform headers hidden', objSF1.sections[0].visible === false && objSF1.sections[1].visible === false);
check('systemform entity', S.formRecordEntity(objSF1) === 'APPLICATION');
check('systemform version', S.formRecordFormVersion(objSF1) === 1);
check('systemform filename', S.formRecordSystemFormFileName('application') === 'SYSTEMFORM--APPLICATION.json');
check('record filename', S.formRecordFileName('application', 'abc-1') === 'APPLICATION--abc-1.json');
check('layout untouched', !arrLayout[0].containers[0].children[0].hasOwnProperty('value'));

var objNew = S.formRecordNew(objSF1, 'g1');
check('new code', objNew.code === 'g1');
check('new dataversion 1', S.formRecordDataVersion(objNew) === 1);
check('new created set', String(S.formRecordGet(objNew, 'DATAHEADER', 'CREATED')).length === 19);
check('new value default', S.formRecordGet(objNew, 'APPLICATION', 'KIND') === 'custom');
check('new nested get', S.formRecordGet(objNew, 'MORE', 'ICON') === '');
check('new missing get', S.formRecordGet(objNew, 'APPLICATION', 'NOPE') === '');

// the renderer gives back the layout with values (simulate getFormJSON)
var arrRendered = S.formRecordClone(objNew.sections);
var objTmp = { code: 'g1', sections: arrRendered };
S.formRecordSet(objTmp, 'APPLICATION', 'NAME', 'Freight');
S.formRecordSet(objTmp, 'MORE', 'ICON', 'f.jpg');
var objSaved = S.formRecordStamp(objNew, arrRendered);
check('stamp dataversion 2', S.formRecordDataVersion(objSaved) === 2);
check('stamp keeps code', objSaved.code === 'g1');
check('stamp keeps entity', S.formRecordEntity(objSaved) === 'APPLICATION');
check('stamp keeps created', S.formRecordGet(objSaved, 'DATAHEADER', 'CREATED') === S.formRecordGet(objNew, 'DATAHEADER', 'CREATED'));
check('stamp value', S.formRecordGet(objSaved, 'APPLICATION', 'NAME') === 'Freight');
var objValues = S.formRecordValues(objSaved);
check('values flat', objValues.APPLICATION__NAME === 'Freight' && objValues.MORE__ICON === 'f.jpg' && objValues.DATAHEADER__DATAVERSION === '2' && objValues.FORMHEADER__ENTITYNAME === 'APPLICATION');

// stale: on disk moved on
check('not stale same', !S.formRecordIsStale(objSaved, objSaved));
check('stale older', S.formRecordIsStale(objSaved, objNew));
check('not stale other code', !S.formRecordIsStale(objSaved, { code: 'g2', sections: [] }));
check('not stale no disk', !S.formRecordIsStale(null, objNew));

// system form v2: NAME kept, KIND dropped, OFFICE USE added
var arrLayout2 = [{ id: 's-app', caption: 'Application', containers: [{ id: 'c-app', type: 'verticalcontainer', name: 'APPLICATION', children: [
	{ id: 'f-name', type: 'textbox', name: 'NAME', container: false },
	{ id: 'c-inner', type: 'horizontalcontainer', name: 'MORE', children: [{ id: 'f-icon', type: 'textbox', name: 'ICON', container: false }] }
] }] }, { id: 's-office', caption: 'Office use', containers: [{ id: 'c-office', type: 'verticalcontainer', name: 'OFFICEUSE', children: [{ id: 'f-appr', type: 'textbox', name: 'APPROVEDBY', container: false }] }] }];
var objSF2 = S.formRecordSystemForm('APPLICATION', 'Application', 2, arrLayout2);
check('sf2 newer', S.formRecordSystemFormIsNewer(objSF2, objSF1));
check('sf1 not newer', !S.formRecordSystemFormIsNewer(objSF1, objSF2));
check('none stored newer', S.formRecordSystemFormIsNewer(objSF1, null));
var objEdit = S.formRecordForEdit(objSaved, objSF2);
check('edit code', objEdit.code === 'g1');
check('edit formversion 2', S.formRecordFormVersion(objEdit) === 2);
check('edit keeps name', S.formRecordGet(objEdit, 'APPLICATION', 'NAME') === 'Freight');
check('edit keeps nested', S.formRecordGet(objEdit, 'MORE', 'ICON') === 'f.jpg');
check('edit keeps a dropped field in Internal use', S.formRecordValues(objEdit).APPLICATION__KIND === 'custom' && objEdit.sections[objEdit.sections.length - 1].id === 'section-internal');
check('edit adds office', S.formRecordValues(objEdit).hasOwnProperty('OFFICEUSE__APPROVEDBY'));
check('edit carries dataversion', S.formRecordDataVersion(objEdit) === 2);
check('edit carries created', S.formRecordGet(objEdit, 'DATAHEADER', 'CREATED') === S.formRecordGet(objSaved, 'DATAHEADER', 'CREATED'));
check('old record still old layout', objSaved.sections.length === 3 && S.formRecordGet(objSaved, 'APPLICATION', 'KIND') === 'custom');
var objSaved2 = S.formRecordStamp(objEdit, objEdit.sections);
check('second save dataversion 3', S.formRecordDataVersion(objSaved2) === 3 && S.formRecordFormVersion(objSaved2) === 2);
check('stale after second save', S.formRecordIsStale(objSaved2, objSaved));


// values set, the unknown ones kept in the hidden Internal use section
var objI = S.formRecordNew(objSF1, 'i1');
S.formRecordSetValues(objI, { APPLICATION__NAME: 'Set', ROUTE__POLYLINES: [[1, 2], [3, 4]], ROUTE__TOTAL: 12, APPLICATION__GHOST: 'x' }, true);
check('setvalues known', S.formRecordGet(objI, 'APPLICATION', 'NAME') === 'Set');
check('setvalues internal kept', objI.sections[objI.sections.length - 1].id === 'section-internal' && objI.sections[objI.sections.length - 1].visible === false && S.formRecordGet(objI, 'ROUTE', 'TOTAL') === 12 && S.formRecordGet(objI, 'ROUTE', 'POLYLINES')[1][0] === 3 && S.formRecordValues(objI).APPLICATION__GHOST === 'x');
S.formRecordSetValues(objI, { ROUTE__TOTAL: 13 }, true);
check('setvalues internal updated not doubled', S.formRecordGet(objI, 'ROUTE', 'TOTAL') === 13 && objI.sections[objI.sections.length - 1].containers[0].children.length === 2);
var objI2 = S.formRecordNew(objSF1, 'i2');
S.formRecordSetValues(objI2, { ROUTE__TOTAL: 1 }, false);
check('setvalues unknown dropped', !S.formRecordValues(objI2).hasOwnProperty('ROUTE__TOTAL'));

// the store over a fake space api
var objFiles = {};
var objAPI = {
	listFiles: function(strPattern_a, cb_a) { var arr = []; var k; var re = new RegExp('^' + strPattern_a.replace(/^a:/, '').replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$', 'i'); for (k in objFiles) { if (objFiles.hasOwnProperty(k) && re.test(k)) { arr.push({ filename: k, filesize: objFiles[k].length }); } } setTimeout(function() { cb_a(arr, {}); }, 0); },
	loadFile: function(strName_a, cb_a) { var k = strName_a.replace(/^a:/, ''); setTimeout(function() { cb_a(objFiles.hasOwnProperty(k) ? { error: '', content: objFiles[k] } : { error: 'File does not exist.', content: '' }); }, 0); },
	saveFile: function(strName_a, strContent_a, cb_a) { objFiles[strName_a.replace(/^a:/, '')] = strContent_a; setTimeout(function() { cb_a({ error: '' }); }, 0); },
	deleteFile: function(strName_a, cb_a) { var k = strName_a.replace(/^a:/, ''); var bln = objFiles.hasOwnProperty(k); delete objFiles[k]; setTimeout(function() { cb_a({ error: bln ? '' : 'File does not exist.' }); }, 0); }
};
S.formRecordStoreSystemForm(objAPI, 'a:', 'video', 'Video', 1, arrLayout, function(objSF_a)
{
	check('store systemform file', objFiles.hasOwnProperty('SYSTEMFORM--VIDEO.json') && objSF_a.code === 'VIDEO');
	var objV1 = S.formRecordNew(objSF_a, 'v1');
	S.formRecordSet(objV1, 'APPLICATION', 'NAME', 'One');
	S.formRecordStoreSave(objAPI, 'a:', objV1, function(strError_a)
	{
		check('store save ok', strError_a === '' && objFiles.hasOwnProperty('VIDEO--v1.json') && S.formRecordDataVersion(objV1) === 2);
		var objV1Old = S.formRecordClone(objV1);
		S.formRecordSet(objV1, 'APPLICATION', 'NAME', 'One again');
		S.formRecordStoreSave(objAPI, 'a:', objV1, function(strError2_a)
		{
			check('store second save ok', strError2_a === '' && S.formRecordDataVersion(objV1) === 3);
			S.formRecordStoreSave(objAPI, 'a:', objV1Old, function(strError3_a)
			{
				check('store stale refused', strError3_a === 'stale');
				var objV2 = S.formRecordNew(objSF_a, 'v2');
				objFiles['VIDEO--junk.json'] = '{not json';
				objFiles['OTHER--x.json'] = JSON.stringify(S.formRecordNew(S.formRecordSystemForm('OTHER', 'Other', 1, []), 'x'));
				S.formRecordStoreSave(objAPI, 'a:', objV2, function()
				{
					S.formRecordStoreList(objAPI, 'a:', 'video', function(arrRecords_a)
					{
						check('store list two of the entity', arrRecords_a.length === 2 && arrRecords_a.every(function(r_a) { return S.formRecordEntity(r_a) === 'VIDEO'; }));
						S.formRecordStoreLoad(objAPI, 'a:', 'VIDEO', 'v1', function(objLoaded_a)
						{
							check('store load', objLoaded_a !== null && S.formRecordGet(objLoaded_a, 'APPLICATION', 'NAME') === 'One again');
							S.formRecordStoreDelete(objAPI, 'a:', 'VIDEO', 'v2', function(blnOk_a)
							{
								check('store delete', blnOk_a && !objFiles.hasOwnProperty('VIDEO--v2.json'));
								S.formRecordStoreLoad(objAPI, 'a:', 'VIDEO', 'v2', function(objGone_a)
								{
									check('store load gone is null', objGone_a === null);
									console.log('formRecord: ' + intPass + ' passed, ' + intFail + ' failed');
									process.exit(intFail > 0 ? 1 : 0);
								});
							});
						});
					});
				});
			});
		});
	});
});
