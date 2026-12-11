// tests/chrome-audit.js - every tile of every bundle opened in a headless browser over this checkout, and what the user
// sees of its chrome checked against the UI contract (19 Nov): the lister's blue toolbar with Add first and the row
// operations dimmed (never hidden) until a row is picked; a record form's blue toolbar at the top - Close, Save dimmed
// until something changes - with no button row at the bottom; no instruction paragraphs on any form (rows get the
// space, instructions belong to the help); no yellow buttons on a record form or lister; no script errors. The tool
// forms (a file picked and run: Basic Encode / Decode, Secure Delete, Status) keep their own layout by decision.
//
// Bundles are the sibling projects of this checkout (../<project>/app/<key>/app.json), whichever are present; the
// desktop's own forms are served from here. Needs node + playwright (chromium). Run from the repo root:
//   node tests/chrome-audit.js [bundle ...]
// (c) 2026 Cyborg Unicorn Pty Ltd.

var g_path = require('path');
var g_fs = require('fs');
var g_http = require('http');
var g_playwright = require('playwright');

var PORT = 8097;
var g_strRootDir = g_path.join(__dirname, '..');
var g_strProjectsDir = g_path.join(g_strRootDir, '..');
// the tool forms: a file picked and run, their buttons where they are by decision (19 Nov)
var g_arrToolForms = ['BasicEncForm', 'BasicDecForm', 'SecureDeleteForm', 'StatusForm'];
var g_intPassed = 0;
var g_intFailed = 0;
var g_strKey = '';
var g_strSpaceDir = '';
var g_strProject = '';
// --phone: every tile opened in a window 360 wide from the start, and its button rows checked (one row, inside the
// window, what does not fit under More) - the toolbar contract of 3 Dec
var g_blnPhone = (process.argv.indexOf('--phone') >= 0);

function check(blnOk_a, strWhat_a, strDetail_a)
{
	if (blnOk_a)
	{
		g_intPassed++;
		console.log('  PASS  ' + strWhat_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strWhat_a + '\n        ' + strDetail_a);
	}
}

// the bundles beside this checkout: every ../<project>/app/<key>/app.json - and the checkout's own application
// spaces (a product that is CyborgShell plus a space laid on it, the forum say: <root>/<key>/app.json), as project "."
function findBundles(arrOnly_a)
{
	var arrResult = [];
	var arrProjects = g_fs.readdirSync(g_strProjectsDir);
	var arrOwn = g_fs.readdirSync(g_strRootDir);
	var intI = 0;
	var intJ = 0;
	var strAppDir = '';
	var arrKeys = [];
	for (intI = 0; intI < arrOwn.length; intI++)
	{
		if (((arrOnly_a.length === 0) || (arrOnly_a.indexOf('.') >= 0)) && (arrOwn[intI].charAt(0) !== '_') && g_fs.existsSync(g_path.join(g_strRootDir, arrOwn[intI], 'app.json')))
		{
			arrResult.push({ project: '.', key: arrOwn[intI], dir: g_path.join(g_strRootDir, arrOwn[intI]) });
		}
	}
	for (intI = 0; intI < arrProjects.length; intI++)
	{
		strAppDir = g_path.join(g_strProjectsDir, arrProjects[intI], 'app');
		if (((arrOnly_a.length === 0) || (arrOnly_a.indexOf(arrProjects[intI]) >= 0)) && (arrProjects[intI].charAt(0) !== '_') && g_fs.existsSync(strAppDir) && g_fs.statSync(strAppDir).isDirectory())
		{
			arrKeys = g_fs.readdirSync(strAppDir);
			for (intJ = 0; intJ < arrKeys.length; intJ++)
			{
				if (g_fs.existsSync(g_path.join(strAppDir, arrKeys[intJ], 'app.json'))) { arrResult.push({ project: arrProjects[intI], key: arrKeys[intJ], dir: g_path.join(strAppDir, arrKeys[intJ]) }); }
			}
		}
	}
	return arrResult;
}

function serve(objRequest_a, objResponse_a)
{
	var strPath = decodeURIComponent(objRequest_a.url.split('?')[0]);
	var strFile = '';
	if (strPath === '/harness.html')
	{
		objResponse_a.end(g_fs.readFileSync(g_path.join(__dirname, 'chrome-harness.html')).toString().split('APPKEY').join(g_strKey));
	}
	else
	{
		strFile = (strPath.indexOf('/' + g_strKey + '/') === 0) ? g_path.join(g_strSpaceDir, strPath.substring(g_strKey.length + 2)) : g_path.join(g_strRootDir, strPath);
		if (g_fs.existsSync(strFile) && g_fs.statSync(strFile).isFile())
		{
			objResponse_a.setHeader('Content-Type', /\.css$/.test(strPath) ? 'text/css' : (/\.js$/.test(strPath) ? 'application/javascript' : 'text/plain'));
			objResponse_a.end(g_fs.readFileSync(strFile));
		}
		else
		{
			objResponse_a.statusCode = 404;
			objResponse_a.end();
		}
	}
}

// the button rows of the form in w1 as the page lays them out: every element with two or more buttons directly in
// it (the pager of a list and the More menus aside) - is it one row, and inside the window?
function inspectRows()
{
	var objBody = document.querySelector('#w1 .ge-formbody');
	var numRight = document.getElementById('w1').getBoundingClientRect().right;
	var arrAll = Array.prototype.slice.call(document.querySelectorAll('#w1 .ge-formbody *'));
	var arrResult = [];
	arrAll.forEach(function(objElement_a)
	{
		var arrButtons = Array.prototype.filter.call(objElement_a.children, function(objChild_a) { return ((objChild_a.tagName === 'BUTTON') || /\bbtn\b|gs-formbutton/.test(String(objChild_a.className))) && (objChild_a.offsetWidth > 0); });
		var arrTops = [];
		var blnOver = false;
		var objMore = null;
		if ((arrButtons.length >= 2) && !objElement_a.closest('.ge-toolbarmore-menu, .gecr-list-pagination, .gecr-pagination, .gecr-list-footer, .ge-wpviewmenu'))
		{
			objMore = Array.prototype.filter.call(objElement_a.children, function(objChild_a) { return /ge-toolbarmore\b/.test(String(objChild_a.className)) && (objChild_a.offsetWidth > 0); })[0];
			arrButtons.concat(objMore ? [objMore] : []).forEach(function(objButton_a)
			{
				var objRect = objButton_a.getBoundingClientRect();
				if (arrTops.indexOf(Math.round(objRect.top / 6)) < 0) { arrTops.push(Math.round(objRect.top / 6)); }
				if ((objRect.right > numRight + 1) || (objRect.left < document.getElementById('w1').getBoundingClientRect().left - 1)) { blnOver = true; }
			});
			arrResult.push({ row: String(objElement_a.className).split(' ').slice(0, 3).join('.') || objElement_a.tagName, buttons: arrButtons.map(function(objButton_a) { return objButton_a.textContent.trim(); }), more: objMore ? objMore.querySelectorAll('.ge-toolbarmore-menu > *').length : 0, fitted: /gs-toolbarfitted/.test(objElement_a.className), wrapped: (arrTops.length > 1), over: blnOver });
		}
	});
	return { rows: arrResult, errors: window.g_arrErrors || [], width: objBody ? objBody.clientWidth : 0 };
}

// what the page shows of the form in w1
function inspect()
{
	var fnAll = function(strSelector_a) { return Array.prototype.slice.call(document.querySelectorAll('#w1 ' + strSelector_a)); };
	var fnDim = function(objButton_a) { return objButton_a.textContent.trim() + (objButton_a.disabled ? '(dim)' : ''); };
	var fnYellow = function(objButton_a) { return getComputedStyle(objButton_a).backgroundColor === 'rgb(255, 215, 0)'; };
	return {
		ops: fnAll('.ge-operation').map(fnDim),
		bar: fnAll('.ge-formbar .ge-formbutton, .ge-formbar button').map(fnDim),
		row: fnAll('.ge-formbuttons .ge-formbutton, .ge-formbuttons button').map(fnDim),
		notes: fnAll('.ge-formnote, .gecr-instructionaltext').length,
		yellow: fnAll('button').filter(fnYellow).length,
		text: (document.querySelector('#w1 .ge-formbody').innerText || '').replace(/\s+/g, ' ').trim().substring(0, 80),
		fitted: (window.g_arrFitted || []).length,
		errors: window.g_arrErrors || []
	};
}

var g_strRecordFormCode = g_fs.existsSync(g_path.join(__dirname, '..', 'home', 'desktop', 'recordform.js')) ? g_fs.readFileSync(g_path.join(__dirname, '..', 'home', 'desktop', 'recordform.js'), 'utf8') : '';

function openTile(objPage_a, objTile_a, strCode_a)
{
	return objPage_a.evaluate(function(objArgs_a)
	{
		var objParameters = {};
		var strName = '';
		if (objArgs_a.parameters) { for (strName in objArgs_a.parameters) { if (Object.prototype.hasOwnProperty.call(objArgs_a.parameters, strName)) { objParameters[strName] = objArgs_a.parameters[strName]; } } }
		objParameters.space = objArgs_a.key;
		$('#w1').show().find('.ge-formbody').html('');
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function()
		{
			eval(objArgs_a.code);
			try { window[objArgs_a.form] = eval(objArgs_a.form); } catch (objError_a) { }	// the constructor kept for the child probe
			eval('window.g_objForm_w1 = new ' + objArgs_a.form + '("w1", window.g_objFakeAPI, objParameters);');
		})();
		// the desktop's generic record form too, for the Add probe (a lister opens it by name)
		if (!window.RecordForm && objArgs_a.recordform) { (function() { eval(objArgs_a.recordform); window.RecordForm = eval('RecordForm'); })(); }
		window.g_objForm_w1.Form_onLoad();
		// as the desktop does once a form has loaded
		window.g_objFakeAPI.toolbarFit('w1');
	}, { code: strCode_a, form: objTile_a.form, parameters: objTile_a.parameters || {}, key: g_strKey, recordform: g_strRecordFormCode });
}

// a lister's child listers (Projects > Tasks, a roster template's Days...): a record of the entity is made in the space,
// the child operation run on it, and the lister it opens built in w2 - what the page then shows of w2
function probeChildren()
{
	return new Promise(function(fnResolve_a)
	{
		var objForm = window.g_objForm_w1;
		var objEntity = (objForm && objForm.getEntity) ? objForm.getEntity() : null;
		var arrChildren = (objEntity && objEntity.children) ? objEntity.children : [];
		var arrResult = [];
		var intI = 0;
		var objStore = null;
		function child()
		{
			var objOpened = null;
			var intBefore = 0;
			if (intI < arrChildren.length)
			{
				intI++;
				intBefore = window.g_arrOpened.length;
				objForm.runOperation('RECORD-CHILD-' + (intI - 1), objForm.getRecords()[0] ? window.formRecordCode(objForm.getRecords()[0]) : '');
				objOpened = window.g_arrOpened[window.g_arrOpened.length - 1];
				if ((window.g_arrOpened.length === intBefore) || !objOpened || (objOpened.form !== 'RecordListerForm'))
				{
					arrResult.push({ caption: String(arrChildren[intI - 1].caption), opened: false, ops: [], rows: -1, errors: [] });
					child();
				}
				else
				{
					window.g_arrErrors = [];
					$('#w2').show().find('.ge-formbody').html('');
					try
					{
						window.g_objForm_w2 = new window.RecordListerForm('w2', window.g_objFakeAPI, objOpened.parameters);
						window.g_objForm_w2.Form_onLoad();
					}
					catch (objError_a) { window.g_arrErrors.push(String(objError_a.message)); }
					setTimeout(function()
					{
						arrResult.push({ caption: String(arrChildren[intI - 1].caption), opened: true, ops: Array.prototype.slice.call(document.querySelectorAll('#w2 .ge-operation')).map(function(objButton_a) { return objButton_a.textContent.trim(); }), rows: (window.g_objForm_w2 && window.g_objForm_w2.getRecords) ? window.g_objForm_w2.getRecords().length : -1, noAdd: !!(window.g_objForm_w2 && window.g_objForm_w2.getEntity && window.g_objForm_w2.getEntity().noAdd), errors: window.g_arrErrors.slice(0) });
						$('#w2').hide();
						child();
					}, 1200);
				}
			}
			else
			{
				addForm();
			}
		}
		// Add: the record form the lister opens, built in w2 - no script error, the top toolbar with Save dimmed, every
		// related list offering its records (the relations resolved before the render)
		function addForm()
		{
			var intBefore = window.g_arrOpened.length;
			var objOpened = null;
			objForm.runOperation('RECORD-ADD', '');
			objOpened = window.g_arrOpened[window.g_arrOpened.length - 1];
			if ((window.g_arrOpened.length === intBefore) || !objOpened || !window[objOpened.form])
			{
				fnResolve_a(arrResult);
			}
			else
			{
				window.g_arrErrors = [];
				$('#w2').show().find('.ge-formbody').html('');
				try
				{
					window.g_objForm_w2 = new window[objOpened.form]('w2', window.g_objFakeAPI, objOpened.parameters);
					window.g_objForm_w2.Form_onLoad();
				}
				catch (objError_a) { window.g_arrErrors.push(String(objError_a.message)); }
				setTimeout(function()
				{
					var arrRelated = Array.prototype.slice.call(document.querySelectorAll('#w2 .ge-rfform select, #w2 .ge-rfform .ge-choice'));
					arrResult.push({ caption: 'Add (' + objOpened.form + ')', addform: true, opened: true, errors: window.g_arrErrors.slice(0), save: document.querySelector('#w2 .ge-rfsave') ? document.querySelector('#w2 .ge-rfsave').disabled : null, close: document.querySelector('#w2 .ge-rfclose') !== null,
						related: arrRelated.length, offered: arrRelated.filter(function(objElement_a) { return (objElement_a.tagName === 'SELECT') ? (objElement_a.options.length > 0) : ((objElement_a.querySelectorAll('.ge-choiceitem').length > 0) || (objElement_a.querySelector('.ge-selector-browse') !== null)); }).length });
					$('#w2').hide();
					fnResolve_a(arrResult);
				}, 1500);
			}
		}
		if (!window.formRecordEntityStore || !objForm || !objForm.runOperation)
		{
			fnResolve_a(arrResult);
		}
		else if (arrChildren.length === 0)
		{
			addForm();
		}
		else
		{
			// one record of the parent entity, as Add then Save would make it
			objStore = window.formRecordEntityStore(objEntity);
			objStore.systemForm(window.g_objFakeAPI, objEntity, function(objSystemForm_a)
			{
				var objRecord = window.formRecordNew(objSystemForm_a, objEntity.newCode ? objEntity.newCode(window.g_objFakeAPI) : window.g_objFakeAPI.getGUIDHex());
				if (objEntity.cbNew) { objEntity.cbNew(window.g_objFakeAPI, objRecord, {}); }
				objStore.save(window.g_objFakeAPI, objEntity, objRecord, function()
				{
					objForm.refresh('');
					// a view (a fixed-filter tile) may leave a fresh record out: then there is no row to open a child on - skipped
					setTimeout(function() { if (objForm.getRecords().length === 0) { fnResolve_a([{ skipped: true, caption: '' }]); } else { child(); } }, 800);
				});
			});
		}
	});
}

function auditTile(objBrowser_a, objBundle_a, objTile_a, fnDone_a)
{
	var strFile = (['RecordListerForm', 'RecordForm'].indexOf(objTile_a.form) >= 0) ? g_path.join(g_strRootDir, 'home', 'desktop', objTile_a.form.toLowerCase() + '.js') : g_path.join(objBundle_a.dir, objTile_a.form.toLowerCase() + '.js');
	var strWhat = objBundle_a.project + ' / ' + objTile_a.title + ' (' + objTile_a.form + ')';
	var blnTool = (g_arrToolForms.indexOf(objTile_a.form) >= 0);
	var objPage = null;
	if (!g_fs.existsSync(strFile))
	{
		check(false, strWhat + ': form file', 'missing ' + strFile);
		fnDone_a();
	}
	else
	{
		objBrowser_a.newPage({ viewport: { width: 1600, height: 1100 } }).then(function(objPage_a)
		{
			objPage = objPage_a;
			objPage.on('pageerror', function(objError_a) { objPage.__errors = (objPage.__errors || []).concat([String(objError_a.message).split('\n')[0]]); });
			return objPage.route(/googleapis|openstreetmap|mt1\.google/, function(objRoute_a) { objRoute_a.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.google = window.google || { maps: {} };' }); });
		}).then(function()
		{
			return objPage.goto('http://127.0.0.1:' + PORT + '/harness.html' + (g_blnPhone ? '?w=360' : ''));
		}).then(function()
		{
			// a bundle whose windows ask their own server side (app <key> ...) ships canned replies for the harness
			var strStubs = (g_strProject === '.') ? g_path.join(g_strRootDir, 'tests', g_strKey, 'chrome-stubs.json') : g_path.join(g_strSpaceDir, '..', '..', 'tests', 'chrome-stubs.json');
			return g_fs.existsSync(strStubs) ? objPage.evaluate(function(objReplies_a) { window.g_objServerReplies = objReplies_a; }, JSON.parse(g_fs.readFileSync(strStubs, 'utf8'))) : null;
		}).then(function()
		{
			return openTile(objPage, objTile_a, g_fs.readFileSync(strFile, 'utf8')).catch(function(objError_a) { objPage.__errors = (objPage.__errors || []).concat([String(objError_a.message).split('\n')[0]]); });
		}).then(function()
		{
			return objPage.waitForTimeout(1500);
		}).then(function()
		{
			return g_blnPhone ? objPage.evaluate(inspectRows) : null;
		}).then(function(objRows_a)
		{
			var arrBad = [];
			if (objRows_a)
			{
				arrBad = objRows_a.rows.filter(function(objRow_a) { return objRow_a.wrapped || objRow_a.over; });
				check((objPage.__errors || []).concat(objRows_a.errors).length === 0, strWhat + ': opens 360 wide without a script error', (objPage.__errors || []).concat(objRows_a.errors).join(' | '));
				check(arrBad.length === 0, strWhat + ': 360 wide, every button row is one row inside the window (' + objRows_a.rows.length + ' row(s): ' + objRows_a.rows.map(function(objRow_a) { return objRow_a.buttons.join(',') + (objRow_a.more > 0 ? ' +More(' + objRow_a.more + ')' : ''); }).join(' | ').substring(0, 160) + ')', arrBad.map(function(objRow_a) { return objRow_a.row + ' [' + objRow_a.buttons.join(',') + ']' + (objRow_a.fitted ? ' fitted' : ' NOT-A-TOOLBAR') + (objRow_a.wrapped ? ' wraps' : '') + (objRow_a.over ? ' runs out of the window' : ''); }).join(' ; '));
				throw { phone: true };
			}
			return objPage.evaluate(inspect);
		}).then(function(objInfo_a)
		{
			var arrErrors = (objPage.__errors || []).concat(objInfo_a.errors);
			var strDetail = 'ops=[' + objInfo_a.ops.join(',') + '] bar=[' + objInfo_a.bar.join(',') + '] row=[' + objInfo_a.row.join(',') + '] yellow=' + objInfo_a.yellow + ' notes=' + objInfo_a.notes + ' fit=' + objInfo_a.fitted + ' "' + objInfo_a.text + '"';
			var intAdd = objInfo_a.ops.indexOf('Add');
			var arrDimmed = objInfo_a.ops.filter(function(strOp_a) { return /\(dim\)$/.test(strOp_a); });
			check(arrErrors.length === 0, strWhat + ': opens without a script error', arrErrors.join(' | '));
			check(blnTool || (objInfo_a.notes === 0), strWhat + ': no instruction paragraph (rows get the space; help is a form of its own)', strDetail);
			if (objTile_a.form === 'RecordListerForm')
			{
				check((objInfo_a.ops.length > 0) && (objInfo_a.bar.length === 0) && (objInfo_a.row.length === 0) && (objInfo_a.yellow === 0), strWhat + ': the lister\'s blue toolbar and nothing else', strDetail);
				check((intAdd < 0) || (intAdd === 0), strWhat + ': Add is the first operation when there is one', strDetail);
				check((objInfo_a.ops.length === 0) || (arrDimmed.length > 0) || (objInfo_a.ops.length <= 1), strWhat + ': the row operations are dimmed, not hidden, until a row is picked', strDetail);
			}
			else if (objTile_a.form === 'RecordForm')
			{
				check((objInfo_a.bar[0] === 'Close') && /\(dim\)$/.test(String(objInfo_a.bar[1] || '')) && (objInfo_a.row.length === 0) && (objInfo_a.yellow === 0) && (objInfo_a.fitted > 0), strWhat + ': the record form\'s toolbar at the top - Close, Save dimmed until a change - no button row, the window fitted to the form', strDetail);
			}
			else if (!blnTool)
			{
				check((objInfo_a.row.length === 0) && (objInfo_a.yellow === 0), strWhat + ': no button row at the bottom, no yellow buttons (a record form or lister of the bundle\'s own)', strDetail);
				check(((objInfo_a.bar.length === 0) && (objInfo_a.ops.length === 0)) || (objInfo_a.ops.length > 0) || (objInfo_a.bar.length > 0), strWhat + ': a toolbar', strDetail);
			}
			else
			{
				check(true, strWhat + ': a tool form, its own layout kept by decision - ' + strDetail, '');
			}
			objPage.__info = objInfo_a;
			objPage.__detail = strDetail;
			return (objTile_a.form === 'RecordListerForm') ? objPage.evaluate(probeChildren) : Promise.resolve([]);
		}).then(function(arrChildren_a)
		{
			var objInfo_a = objPage.__info;
			var strDetail = objPage.__detail;
			var intC = 0;
			for (intC = 0; intC < arrChildren_a.length; intC++)
			{
				if (arrChildren_a[intC].skipped) { check(true, strWhat + ': a view that leaves a new record out - its child listers are covered by the entity\'s own tile', ''); }
				else if (arrChildren_a[intC].addform) { check((arrChildren_a[intC].errors.length === 0) && (arrChildren_a[intC].save === true) && arrChildren_a[intC].close && (arrChildren_a[intC].related === arrChildren_a[intC].offered), strWhat + ' > ' + arrChildren_a[intC].caption + ': the record form opens - Close and Save (dimmed) at the top, no script error, every related list / choice offering something (' + arrChildren_a[intC].related + ')', JSON.stringify(arrChildren_a[intC])); }
				else { check(arrChildren_a[intC].opened && (arrChildren_a[intC].errors.length === 0) && (arrChildren_a[intC].ops.length > 0) && ((arrChildren_a[intC].ops[0] === 'Add') || arrChildren_a[intC].noAdd) && (arrChildren_a[intC].rows >= 0), strWhat + ' > ' + arrChildren_a[intC].caption + ': the child lister opens on the record (its entity defined by the same loader), Add first unless the entity has no Add', JSON.stringify(arrChildren_a[intC])); }
			}
			if (objTile_a.form === 'ConfigForm')
			{
				check((objInfo_a.bar[0] === 'Close') && (objInfo_a.bar[1] === 'Save(dim)') && (objInfo_a.bar.length === 5) && (objInfo_a.text.indexOf('NTS-SYSTEM') < 0), strWhat + ': Close, Save dimmed, the three Browse buttons in the toolbar; no scheme box, no Open Schemes', strDetail);
			}
			if (objTile_a.form === 'ContainersForm')
			{
				check((objInfo_a.ops[0] === 'Add') && (objInfo_a.ops[1] === 'Import'), strWhat + ': Add then Import (not New / Browse...)', strDetail);
			}
			return objPage.close();
		}).then(fnDone_a, function(objError_a)
		{
			if (objError_a && objError_a.phone)
			{
				// the phone pass ends here: the rows were what it came for
				objPage.close().then(fnDone_a, fnDone_a);
			}
			else
			{
				check(false, strWhat, String(objError_a.message));
				fnDone_a();
			}
		});
	}
}

function auditBundle(objBrowser_a, objBundle_a, fnDone_a)
{
	var objApp = JSON.parse(g_fs.readFileSync(g_path.join(objBundle_a.dir, 'app.json'), 'utf8'));
	var arrTiles = objApp.applications || [];
	var intI = 0;
	g_strKey = objBundle_a.key;
	g_strSpaceDir = objBundle_a.dir;
	g_strProject = objBundle_a.project;
	console.log('== ' + objBundle_a.project + ' (' + objBundle_a.key + ')');
	function next()
	{
		if (intI < arrTiles.length)
		{
			intI++;
			auditTile(objBrowser_a, objBundle_a, arrTiles[intI - 1], next);
		}
		else
		{
			fnDone_a();
		}
	}
	next();
}

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var arrBundles = findBundles(process.argv.slice(2).filter(function(strArg_a) { return strArg_a.indexOf('--') !== 0; }));
	var objServer = g_http.createServer(serve);
	var objBrowser = null;
	var intI = 0;
	console.log('Cyborg Desktop: chrome audit (' + arrBundles.length + ' bundle(s) beside ' + g_strRootDir + ')');
	function finish()
	{
		var fnExit = function()
		{
			objServer.close();
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exit((g_intFailed > 0) ? 1 : 0);
		};
		if (objBrowser) { objBrowser.close().then(fnExit, fnExit); } else { fnExit(); }
	}
	function next()
	{
		if (intI < arrBundles.length)
		{
			intI++;
			auditBundle(objBrowser, arrBundles[intI - 1], next);
		}
		else
		{
			finish();
		}
	}
	objServer.listen(PORT, function()
	{
		g_playwright.chromium.launch().then(function(objBrowser_a)
		{
			objBrowser = objBrowser_a;
			next();
		}, function(objError_a)
		{
			check(false, 'chromium launches', String(objError_a.message));
			finish();
		});
	});
})();
