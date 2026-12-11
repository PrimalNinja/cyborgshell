// formRecord's relations over a space in memory: the relation fields of a layout, the options a related list offers (the
// blank entry, the filter against the form's values, disabled ones last), the labels listers show, the checks at save
// (a record that is gone, the filter, pointing at itself, a unique field), what points at a record and the delete
// rules (refuse / clear / cascade), the cache dropped by a save
// usage: node test-formrecord-relations.js      (no DOM, no jsdom)
// ES5

var g_fs = require('fs');
var g_vm = require('vm');
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

console.log('formRecord relations');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objSandbox = { console: console, setTimeout: setTimeout, JSON: JSON };
	var objFiles = {};
	var S = null;
	var objAPI = null;
	var arrSteps = [];
	var intStep = 0;
	var objForms = {};
	var objIDs = {};
	var intGuid = 0;

	function name(strFile_a) { return String(strFile_a).replace(/^a:/, ''); }
	objAPI = {
		loadFile: function(strFile_a, cb_a) { var strN = name(strFile_a); setTimeout(function() { cb_a(objFiles.hasOwnProperty(strN) ? { error: '', content: objFiles[strN] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strFile_a, strContent_a, cb_a) { objFiles[name(strFile_a)] = String(strContent_a); setTimeout(function() { cb_a({ error: '' }); }, 0); },
		deleteFile: function(strFile_a, cb_a) { delete objFiles[name(strFile_a)]; setTimeout(function() { cb_a({ error: '' }); }, 0); },
		listFiles: function(strPattern_a, cb_a) { var objRE = new RegExp('^' + name(strPattern_a).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'); setTimeout(function() { cb_a(Object.keys(objFiles).filter(function(k_a) { return objRE.test(k_a); }).map(function(k_a) { return { filename: k_a }; })); }, 0); },
		getGUIDHex: function() { intGuid++; return 'g' + intGuid; }
	};
	objSandbox.window = objSandbox;
	g_vm.createContext(objSandbox);
	g_vm.runInContext(g_fs.readFileSync(__dirname + '/../js/formRecord.js', 'utf8'), objSandbox);
	S = objSandbox;

	// the layouts: TYPE (a lookup), PROJECT (type: list), SPRINT (project: list), ISSUE (project: list, sprint: list filtered by
	// the project, type: radio, tags from TAG: multilist, owner from PERSON: selector), PERSON, TAG
	var objLayouts = {
		TYPE: [{ id: 's', caption: 'Type', containers: [{ id: 'c', type: 'verticalcontainer', name: 'LKP', children: [{ id: 'f1', type: 'textbox', name: 'CODE', caption: 'Code', unique: true, container: false }, { id: 'f2', type: 'textbox', name: 'DESCRIPTION', caption: 'Description', container: false }, { id: 'f3', type: 'checkbox', name: 'ISENABLED', caption: 'Enabled', container: false }] }] }],
		PERSON: [{ id: 's', caption: 'Person', containers: [{ id: 'c', type: 'verticalcontainer', name: 'PER', children: [{ id: 'f1', type: 'textbox', name: 'NAME', caption: 'Name', container: false }] }] }],
		TAG: [{ id: 's', caption: 'Tag', containers: [{ id: 'c', type: 'verticalcontainer', name: 'TAG', children: [{ id: 'f1', type: 'textbox', name: 'NAME', caption: 'Name', container: false }] }] }],
		PROJECT: [{ id: 's', caption: 'Project', containers: [{ id: 'c', type: 'verticalcontainer', name: 'PRJ', children: [{ id: 'f1', type: 'textbox', name: 'NAME', caption: 'Name', container: false }, { id: 'f2', type: 'list', name: 'TYPE', caption: 'Type', required: true, container: false, relation: { entity: 'TYPE', display: 'LKP__DESCRIPTION', enabled: 'LKP__ISENABLED' } }, { id: 'f3', type: 'list', name: 'PARENT', caption: 'Parent project', container: false, relation: { entity: 'PROJECT', display: 'PRJ__NAME' } }] }] }],
		SPRINT: [{ id: 's', caption: 'Sprint', containers: [{ id: 'c', type: 'verticalcontainer', name: 'SPR', children: [{ id: 'f1', type: 'list', name: 'PROJECT', caption: 'Project', required: true, container: false, relation: { entity: 'PROJECT', display: 'PRJ__NAME', ondelete: 'cascade' } }, { id: 'f2', type: 'textbox', name: 'NAME', caption: 'Name', container: false }] }] }],
		ISSUE: [{ id: 's', caption: 'Issue', containers: [{ id: 'c', type: 'verticalcontainer', name: 'ISS', children: [
			{ id: 'f1', type: 'list', name: 'PROJECT', caption: 'Project', required: true, container: false, relation: { entity: 'PROJECT', display: 'PRJ__NAME' } },
			{ id: 'f2', type: 'list', name: 'SPRINT', caption: 'Sprint', container: false, relation: { entity: 'SPRINT', display: 'SPR__NAME', filter: [{ field: 'SPR__PROJECT', equals: 'ISS__PROJECT' }], ondelete: 'clear' } },
			{ id: 'f3', type: 'radio', name: 'TYPE', caption: 'Type', required: true, container: false, relation: { entity: 'TYPE', display: ['LKP__CODE', 'LKP__DESCRIPTION'] } },
			{ id: 'f4', type: 'multilist', name: 'TAGS', caption: 'Tags', container: false, relation: { entity: 'TAG', display: 'TAG__NAME', ondelete: 'clear' } },
			{ id: 'f5', type: 'selector', name: 'OWNER', caption: 'Owner', container: false, relation: { entity: 'PERSON', display: 'PER__NAME' } },
			{ id: 'f6', type: 'textbox', name: 'TITLE', caption: 'Title', container: false }
		] }] }]
	};

	function step() { if (intStep < arrSteps.length) { intStep++; arrSteps[intStep - 1](); } else { console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed'); process.exit((g_intFailed > 0) ? 1 : 0); } }
	function make(strEntity_a, objValues_a, cb_a)
	{
		var objRecord = S.formRecordNew(objForms[strEntity_a], objAPI.getGUIDHex());
		S.formRecordSetValues(objRecord, objValues_a, false);
		S.formRecordStoreSave(objAPI, 'a:', objRecord, function(strError_a) { cb_a(objRecord, strError_a); });
	}
	function stored(strEntity_a) { return Object.keys(objFiles).filter(function(k_a) { return k_a.indexOf(strEntity_a + '--') === 0; }).map(function(k_a) { return JSON.parse(objFiles[k_a]); }); }

	arrSteps.push(function()
	{
		// the relation fields of a layout
		var arrFields = S.formRecordRelationFields(objLayouts.ISSUE);
		check(arrFields.map(function(f_a) { return f_a.fullName + ':' + f_a.type + '>' + f_a.relation.entity; }).join(',') === 'ISS__PROJECT:list>PROJECT,ISS__SPRINT:list>SPRINT,ISS__TYPE:radio>TYPE,ISS__TAGS:multilist>TAG,ISS__OWNER:selector>PERSON', 'formRecordRelationFields: the five relation fields of the issue layout, in order, with their types', arrFields.map(function(f_a) { return f_a.fullName; }).join());
		check(S.formRecordRelationFields(objLayouts.TYPE).length === 1 && S.formRecordRelationFields(objLayouts.TYPE)[0].unique && S.formRecordRelationFields(objLayouts.TYPE)[0].relation === null, 'a unique field is listed too, without a relation', '');
		check(JSON.stringify(S.formRecordRelationDependents(objLayouts.ISSUE).ISS__PROJECT.map(function(f_a) { return f_a.fullName; })) === '["ISS__SPRINT"]', 'formRecordRelationDependents: the sprint list depends on the project field', JSON.stringify(S.formRecordRelationDependents(objLayouts.ISSUE)));
		check(JSON.stringify(S.formRecordRelationOf({ type: 'list', name: 'X', relationentity: ' sprint ', relationdisplay: 'SPR__NAME', relationfilter: 'SPR__PROJECT = ISS__PROJECT, SPR__OPEN=ISS__OPEN', relationenabled: 'SPR__ISENABLED', relationondelete: 'Clear' })) === '{"entity":"SPRINT","display":"SPR__NAME","filter":[{"field":"SPR__PROJECT","equals":"ISS__PROJECT"},{"field":"SPR__OPEN","equals":"ISS__OPEN"}],"enabled":"SPR__ISENABLED","ondelete":"clear"}' && JSON.stringify(S.formRecordRelationOf({ relationentity: 'TYPE', relationdisplay: 'LKP__CODE, LKP__DESCRIPTION' }).display) === '["LKP__CODE","LKP__DESCRIPTION"]' && S.formRecordRelationOf({ type: 'list', options: [] }) === null, 'formRecordRelationOf: the builder\'s flat properties (entity, display list, THEIRS=MINE filters, enabled, on delete) become the relation block; a plain list has none', JSON.stringify(S.formRecordRelationOf({ relationentity: 'sprint', relationdisplay: 'SPR__NAME', relationfilter: 'SPR__PROJECT = ISS__PROJECT' })));
		check(JSON.stringify(S.formRecordRelationCodes(['a', '', 'b'])) === '["a","b"]' && JSON.stringify(S.formRecordRelationCodes('["x","y"]')) === '["x","y"]' && JSON.stringify(S.formRecordRelationCodes('one')) === '["one"]' && JSON.stringify(S.formRecordRelationCodes('')) === '[]', 'formRecordRelationCodes: an array, its JSON, one code, nothing', '');
		// the system forms into the space (as the forms do on open)
		var arrNames = ['TYPE', 'PERSON', 'TAG', 'PROJECT', 'SPRINT', 'ISSUE'];
		var intI = 0;
		function next()
		{
			if (intI < arrNames.length)
			{
				intI++;
				S.formRecordStoreSystemForm(objAPI, 'a:', arrNames[intI - 1], arrNames[intI - 1], 1, objLayouts[arrNames[intI - 1]], function(objForm_a) { objForms[arrNames[intI - 1]] = objForm_a; next(); });
			}
			else
			{
				S.formRecordStoreSystemForms(objAPI, 'a:', function(arrForms_a)
				{
					check(arrForms_a.length === 6 && arrForms_a.map(function(f_a) { return S.formRecordEntity(f_a); }).sort().join() === 'ISSUE,PERSON,PROJECT,SPRINT,TAG,TYPE', 'formRecordStoreSystemForms: the six system forms in the space, each naming its entity', arrForms_a.map(function(f_a) { return S.formRecordEntity(f_a); }).join());
					step();
				});
			}
		}
		next();
	});
	arrSteps.push(function()
	{
		// the data
		make('TYPE', { LKP__CODE: 'BUG', LKP__DESCRIPTION: 'Bug', LKP__ISENABLED: true }, function(objBug_a)
		{
			objIDs.bug = S.formRecordCode(objBug_a);
			make('TYPE', { LKP__CODE: 'OLD', LKP__DESCRIPTION: 'Archived type', LKP__ISENABLED: false }, function(objOld_a)
			{
				objIDs.old = S.formRecordCode(objOld_a);
				make('TYPE', { LKP__CODE: 'REQ', LKP__DESCRIPTION: 'Requirement', LKP__ISENABLED: true }, function(objReq_a)
				{
					objIDs.req = S.formRecordCode(objReq_a);
					make('PERSON', { PER__NAME: 'Alice' }, function(objAlice_a)
					{
						objIDs.alice = S.formRecordCode(objAlice_a);
						make('TAG', { TAG__NAME: 'Urgent' }, function(objT1_a)
						{
							objIDs.t1 = S.formRecordCode(objT1_a);
							make('TAG', { TAG__NAME: 'Customer' }, function(objT2_a)
							{
								objIDs.t2 = S.formRecordCode(objT2_a);
								make('PROJECT', { PRJ__NAME: 'NTS', PRJ__TYPE: objIDs.bug }, function(objP1_a)
								{
									objIDs.p1 = S.formRecordCode(objP1_a);
									make('PROJECT', { PRJ__NAME: 'Projly', PRJ__TYPE: objIDs.req }, function(objP2_a)
									{
										objIDs.p2 = S.formRecordCode(objP2_a);
										make('SPRINT', { SPR__PROJECT: objIDs.p1, SPR__NAME: 'S1' }, function(objS1_a)
										{
											objIDs.s1 = S.formRecordCode(objS1_a);
											make('SPRINT', { SPR__PROJECT: objIDs.p2, SPR__NAME: 'S2' }, function(objS2_a)
											{
												objIDs.s2 = S.formRecordCode(objS2_a);
												step();
											});
										});
									});
								});
							});
						});
					});
				});
			});
		});
	});
	arrSteps.push(function()
	{
		// the options
		var arrFields = S.formRecordRelationFields(objLayouts.PROJECT);
		S.formRecordRelationOptions(objAPI, 'a:', arrFields[0], {}, function(arrTypes_a)
		{
			check(arrTypes_a.map(function(o_a) { return o_a.description; }).join('|') === '- choose -|Bug|Requirement|Archived type (disabled)' && arrTypes_a[1].value === objIDs.bug, 'options of a required list: "- choose -" first, enabled by label, the disabled one last and said', arrTypes_a.map(function(o_a) { return o_a.description; }).join('|'));
			S.formRecordRelationOptions(objAPI, 'a:', arrFields[1], {}, function(arrParents_a)
			{
				check(arrParents_a.map(function(o_a) { return o_a.description; }).join('|') === '(none)|NTS|Projly', 'options of an optional list: "(none)" first', arrParents_a.map(function(o_a) { return o_a.description; }).join('|'));
				S.formRecordRelationAllOptions(objAPI, 'a:', objLayouts.ISSUE, { ISS__PROJECT: objIDs.p2 }, function(objAll_a)
				{
					check(objAll_a.ISS__SPRINT.map(function(o_a) { return o_a.description; }).join('|') === '(none)|S2' && objAll_a.ISS__TAGS.map(function(o_a) { return o_a.description; }).join('|') === 'Customer|Urgent' && objAll_a.ISS__TYPE[1].description === 'BUG Bug' && objAll_a.ISS__OWNER.length === 2, 'all of a form\'s options: the sprints filtered by the chosen project, a multilist with no blank, a two-field display, the selector\'s too', JSON.stringify(objAll_a.ISS__SPRINT) + JSON.stringify(objAll_a.ISS__TAGS));
					S.formRecordRelationAllOptions(objAPI, 'a:', objLayouts.ISSUE, { ISS__PROJECT: '' }, function(objNone_a)
					{
						check(objNone_a.ISS__SPRINT.length === 1, 'no project chosen: no sprints offered', JSON.stringify(objNone_a.ISS__SPRINT));
						step();
					});
				});
			});
		});
	});
	arrSteps.push(function()
	{
		// labels (after a preload) and validation
		S.formRecordRelationPreload(objAPI, 'a:', 'ISSUE', objLayouts.ISSUE, function()
		{
			var objIssue = S.formRecordNew(objForms.ISSUE, 'i1');
			var strWhy = '';
			check(S.formRecordRelationLabelOf('a:', { entity: 'TYPE', display: ['LKP__CODE', 'LKP__DESCRIPTION'] }, objIDs.req) === 'REQ Requirement' && S.formRecordRelationLabelOf('a:', { entity: 'TAG', display: 'TAG__NAME' }, [objIDs.t1, objIDs.t2]) === 'Urgent, Customer' && S.formRecordRelationLabelOf('a:', { entity: 'TAG', display: 'TAG__NAME' }, 'gone') === '', 'formRecordRelationLabelOf: one label, a multilist\'s joined, nothing for a code that is not there', '');
			S.formRecordSetValues(objIssue, { ISS__PROJECT: objIDs.p2, ISS__SPRINT: objIDs.s2, ISS__TYPE: objIDs.bug, ISS__TAGS: [objIDs.t1], ISS__OWNER: objIDs.alice, ISS__TITLE: 'ok' }, false);
			check(S.formRecordRelationValidate('a:', 'ISSUE', objLayouts.ISSUE, objIssue) === '', 'validate: a sound record passes', S.formRecordRelationValidate('a:', 'ISSUE', objLayouts.ISSUE, objIssue));
			S.formRecordSet(objIssue, 'ISS', 'SPRINT', objIDs.s1);
			strWhy = S.formRecordRelationValidate('a:', 'ISSUE', objLayouts.ISSUE, objIssue);
			check(strWhy === 'Sprint: S1 is not one of the choices for this record.', 'validate: a sprint of another project fails the filter', strWhy);
			S.formRecordSet(objIssue, 'ISS', 'SPRINT', 'nothere');
			strWhy = S.formRecordRelationValidate('a:', 'ISSUE', objLayouts.ISSUE, objIssue);
			check(strWhy === 'Sprint: that record is not there any more.', 'validate: a code of no record', strWhy);
			S.formRecordSet(objIssue, 'ISS', 'SPRINT', '');
			S.formRecordSet(objIssue, 'ISS', 'TAGS', [objIDs.t1, 'gone']);
			strWhy = S.formRecordRelationValidate('a:', 'ISSUE', objLayouts.ISSUE, objIssue);
			check(strWhy === 'Tags: that record is not there any more.', 'validate: every code of a multilist is checked', strWhy);
			S.formRecordRelationPreload(objAPI, 'a:', 'PROJECT', objLayouts.PROJECT, function()
			{
				var objProject = S.formRecordNew(objForms.PROJECT, objIDs.p1);
				S.formRecordSetValues(objProject, { PRJ__NAME: 'NTS', PRJ__TYPE: objIDs.bug, PRJ__PARENT: objIDs.p1 }, false);
				strWhy = S.formRecordRelationValidate('a:', 'PROJECT', objLayouts.PROJECT, objProject);
				check(strWhy === 'Parent project: a record cannot point at itself.', 'validate: a record pointing at itself', strWhy);
				S.formRecordRelationPreload(objAPI, 'a:', 'TYPE', objLayouts.TYPE, function()
				{
					var objType = S.formRecordNew(objForms.TYPE, 'newtype');
					S.formRecordSetValues(objType, { LKP__CODE: 'bug', LKP__DESCRIPTION: 'Again' }, false);
					strWhy = S.formRecordRelationValidate('a:', 'TYPE', objLayouts.TYPE, objType);
					check(strWhy === 'Code BUG is used by another record.', 'validate: a unique field held by another record (any case)', strWhy);
					step();
				});
			});
		});
	});
	arrSteps.push(function()
	{
		// an issue in the space, then what points at things and the delete rules
		make('ISSUE', { ISS__PROJECT: objIDs.p1, ISS__SPRINT: objIDs.s1, ISS__TYPE: objIDs.bug, ISS__TAGS: [objIDs.t1, objIDs.t2], ISS__OWNER: objIDs.alice, ISS__TITLE: 'Crash' }, function(objIssue_a)
		{
			objIDs.i1 = S.formRecordCode(objIssue_a);
			S.formRecordRelationReferrers(objAPI, 'a:', 'TYPE', objIDs.bug, function(arrRefs_a)
			{
				check(arrRefs_a.map(function(r_a) { return r_a.entity + '.' + r_a.field.name + ':' + r_a.records.length; }).sort().join() === 'ISSUE.TYPE:1,PROJECT.TYPE:1', 'referrers of the Bug type: a project and an issue', JSON.stringify(arrRefs_a.map(function(r_a) { return r_a.entity + '.' + r_a.field.name + ':' + r_a.records.length; })));
				S.formRecordRelationDelete(objAPI, 'a:', 'TYPE', objIDs.bug, function(strError_a)
				{
					check(/^Still pointed at by /.test(strError_a) && /1 PROJECT record \(Type\)/.test(strError_a) && /1 ISSUE record \(Type\)/.test(strError_a), 'delete refused (the default): says what still points at it', strError_a);
					S.formRecordRelationDelete(objAPI, 'a:', 'TAG', objIDs.t1, function(strError_b)
					{
						var objIssue = stored('ISSUE')[0];
						check(strError_b === '' && JSON.stringify(S.formRecordGet(objIssue, 'ISS', 'TAGS')) === JSON.stringify([objIDs.t2]), 'ondelete clear on a multilist: the tag taken out of the issue, the other kept', strError_b + ' ' + JSON.stringify(S.formRecordGet(objIssue, 'ISS', 'TAGS')));
						S.formRecordRelationDelete(objAPI, 'a:', 'SPRINT', objIDs.s1, function(strError_c)
						{
							check(strError_c === '' && S.formRecordGet(stored('ISSUE')[0], 'ISS', 'SPRINT') === '', 'ondelete clear on a list: the issue\'s sprint blanked', strError_c);
							S.formRecordRelationDelete(objAPI, 'a:', 'PROJECT', objIDs.p2, function(strError_d)
							{
								check(strError_d === '' && stored('SPRINT').length === 1 && S.formRecordGet(stored('SPRINT')[0], 'SPR', 'NAME') === 'S1' && stored('PROJECT').length === 2, 'ondelete cascade: the referrers of Projly are cleared - its sprint S2 goes, S1 stays (the record itself is the caller\'s to delete)', strError_d + ' ' + stored('SPRINT').length);
								S.formRecordRelationDelete(objAPI, 'a:', 'PROJECT', objIDs.p1, function(strError_e)
								{
									check(/Still pointed at by 1 ISSUE record \(Project\)/.test(strError_e) && stored('SPRINT').length === 1, 'a refusal stops everything: NTS stays (its issue points at it) and its sprint is not cascaded away first', strError_e + ' ' + stored('SPRINT').length);
									// a refusal two levels down: a sprint of NTS pointed at by the issue (refuse) - deleting NTS (cascade to its sprints)
									// must write nothing, not even the cascade of the sprint that has no issue
									make('SPRINT', { SPR__PROJECT: objIDs.p1, SPR__NAME: 'S3' }, function()
									{
										var objIssue = stored('ISSUE')[0];
										S.formRecordSet(objIssue, 'ISS', 'PROJECT', objIDs.p2);
										S.formRecordSet(objIssue, 'ISS', 'SPRINT', objIDs.s1);
										objLayouts.ISSUE[0].containers[0].children[1].relation.ondelete = 'refuse';
										S.formRecordStoreSave(objAPI, 'a:', objIssue, function()
										{
											S.formRecordStoreSystemForm(objAPI, 'a:', 'ISSUE', 'ISSUE', 2, objLayouts.ISSUE, function()
											{
												S.formRecordRelationDelete(objAPI, 'a:', 'PROJECT', objIDs.p1, function(strError_f)
												{
													check(/Still pointed at by 1 ISSUE record \(Sprint\)/.test(strError_f) && stored('SPRINT').length === 2 && stored('PROJECT').length === 2, 'a refusal below a cascade (the issue holds S1, ISSUE.SPRINT now refuses): checked before any write - both sprints and the project still there', strError_f + ' sprints ' + stored('SPRINT').length);
													step();
												});
											});
										});
									});
								});
							});
						});
					});
				});
			});
		});
	});
	arrSteps.push(function()
	{
		// the cache
		S.formRecordRelationRecords(objAPI, 'a:', 'PERSON', function(arrBefore_a)
		{
			make('PERSON', { PER__NAME: 'Bob' }, function()
			{
				S.formRecordRelationRecords(objAPI, 'a:', 'PERSON', function(arrAfter_a)
				{
					check(arrBefore_a.length === 1 && arrAfter_a.length === 2, 'the cache: a save through the store drops the entity\'s entry, the next read sees the new record', arrBefore_a.length + ' -> ' + arrAfter_a.length);
					step();
				});
			});
		});
	});
	step();
})();
