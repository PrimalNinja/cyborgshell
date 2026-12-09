// tests/builder-smoke.js - the Cyborg App Builder (builder/, the PHP host) driven in a headless browser: what every
// form must keep - the toolbar at the top (Close / Save, Delete dimmed when there is nothing to delete), no yellow
// buttons and no button row at the bottom, toolbar buttons dimmed never hidden, the code editor filling its window,
// Code on an entity loading js/frmEntity.js renamed frmEntity_<ENTITY>, Save writing formlayout/<entity>.js beside
// the layout, the lister then opening that form, Delete removing it. Fails loudly; nothing is left in ws/ after.
//
// Needs node + playwright (chromium) and php on the path. Run from the repo root (cyborgdesigner: builder/; CyborgShell:
// tools/applicationbuilder):
//   node tests/builder-smoke.js
// (c) 2026 Cyborg Unicorn Pty Ltd.

var g_path = require('path');
var g_fs = require('fs');
var g_childProcess = require('child_process');
var g_playwright = require('playwright');

var PORT = 8123;
// the standalone builder: cyborgdesigner's builder/, or CyborgShell's master copy tools/applicationbuilder
var g_strBuilderDir = g_fs.existsSync(g_path.join(__dirname, '..', 'builder')) ? g_path.join(__dirname, '..', 'builder') : g_path.join(__dirname, '..', 'tools', 'applicationbuilder');
// the PHP host keeps its documents as files under ws/ (checked on disk); CyborgShell's master copy keeps the project in
// the browser (projectStore), so there the same facts are checked through the page
var g_blnFiles = g_fs.existsSync(g_path.join(g_strBuilderDir, 'ws', 'entity'));
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnOk_a, strWhat_a, strDetail_a)
{
	if (blnOk_a)
	{
		g_intPassed++;
		console.log('PASS ' + strWhat_a);
	}
	else
	{
		g_intFailed++;
		console.log('FAIL ' + strWhat_a + (strDetail_a ? '  ' + strDetail_a : ''));
	}
}

function wait(intMs_a)
{
	return new Promise(function(fnResolve_a) { setTimeout(fnResolve_a, intMs_a); });
}

// the lister's row with exactly this code, clicked
function pickRow(objPage_a, strCode_a)
{
	return objPage_a.evaluate(function(strCode_b)
	{
		var arrCells = Array.prototype.filter.call(document.querySelectorAll('td'), function(objCell_a) { return objCell_a.textContent.trim() === strCode_b; });
		if (arrCells.length > 0) { arrCells[0].click(); }
		return arrCells.length;
	}, strCode_a);
}

// the toolbar button with this caption, in the topmost form that has one, clicked
function clickToolbar(objPage_a, strCaption_a)
{
	return objPage_a.evaluate(function(strCaption_b)
	{
		var arrButtons = Array.prototype.filter.call(document.querySelectorAll('.ge-formtoolbar-btn'), function(objButton_a) { return objButton_a.textContent.trim() === strCaption_b; });
		if (arrButtons.length > 0) { arrButtons[arrButtons.length - 1].click(); }
		return arrButtons.length;
	}, strCaption_a);
}

function listerButton(objPage_a, strCaption_a)
{
	return objPage_a.evaluate(function(strCaption_b)
	{
		var arrButtons = Array.prototype.filter.call(document.querySelectorAll('.ge-operation'), function(objButton_a) { return objButton_a.textContent.trim() === strCaption_b; });
		if (arrButtons.length > 0) { arrButtons[arrButtons.length - 1].click(); }
		return arrButtons.length;
	}, strCaption_a);
}

// what the page looks like: the toolbars, any yellow button, any bottom button row, dimmed buttons
function chrome(objPage_a)
{
	return objPage_a.evaluate(function()
	{
		var arrToolbars = Array.prototype.map.call(document.querySelectorAll('.ge-form-toolbar'), function(objBar_a)
		{
			return Array.prototype.map.call(objBar_a.querySelectorAll('.ge-formtoolbar-btn'), function(objButton_a) { return objButton_a.textContent.trim() + (objButton_a.disabled ? '(dim)' : ''); }).join(',');
		});
		var intYellow = Array.prototype.filter.call(document.querySelectorAll('button'), function(objButton_a) { return getComputedStyle(objButton_a).backgroundColor === 'rgb(255, 215, 0)'; }).length;
		var intBottomRows = document.querySelectorAll('.ge-form-buttons').length;
		var arrOps = Array.prototype.map.call(document.querySelectorAll('.ge-operation'), function(objButton_a) { return objButton_a.textContent.trim() + (objButton_a.disabled ? '(dim)' : '') + (getComputedStyle(objButton_a).display === 'none' ? '(hidden)' : ''); });
		var objDim = document.querySelector('.ge-formtoolbar-btn:disabled, .ge-operation:disabled');
		return { toolbars: arrToolbars, yellow: intYellow, bottomRows: intBottomRows, ops: arrOps, dimOpacity: objDim ? getComputedStyle(objDim).opacity : '' };
	});
}

function editor(objPage_a)
{
	return objPage_a.evaluate(function()
	{
		var objCode = document.querySelector('.ge-texteditor-code');
		var objContent = objCode ? objCode.closest('.ge-form-content') : null;
		var objStatus = document.querySelector('.ge-texteditor-status');
		var arrMatch = objCode ? /\nfunction ([A-Za-z0-9_$]+)\(/.exec(objCode.value) : null;
		return objCode ? { lines: objCode.value.split('\n').length, ctor: arrMatch ? arrMatch[1] : '', first: objCode.value.split('\n')[0], gap: (objContent && objStatus) ? Math.round(objContent.getBoundingClientRect().bottom - objStatus.getBoundingClientRect().bottom) : -1, width: Math.round(objCode.getBoundingClientRect().width), contentWidth: objContent ? Math.round(objContent.getBoundingClientRect().width) : 0 } : null;
	});
}

// the run: one step after another, each a function returning a promise (ES5, no async / await)
function run()
{
	var objServer = g_childProcess.spawn('php', ['-S', '127.0.0.1:' + PORT], { cwd: g_strBuilderDir, stdio: 'ignore' });
	var objBrowser = null;
	var objPage = null;
	var arrErrors = [];
	var objChrome = null;
	var objEditor = null;
	var strCustomFile = g_path.join(g_strBuilderDir, 'ws', 'formlayout', 'entityoperation.js');
	var strTestEntity = g_path.join(g_strBuilderDir, 'ws', 'entity', 'zzsmoke.json');
	var arrSteps = [];
	var intStep = 0;

	function finish()
	{
		var fnExit = function()
		{
			objServer.kill();
			console.log((g_intFailed === 0) ? 'ALL PASS (' + g_intPassed + ')' : 'FAILS ' + g_intFailed + ' of ' + (g_intPassed + g_intFailed));
			process.exit((g_intFailed === 0) ? 0 : 1);
		};
		// nothing left behind
		if (g_fs.existsSync(strCustomFile)) { g_fs.unlinkSync(strCustomFile); }
		if (g_fs.existsSync(strTestEntity)) { g_fs.unlinkSync(strTestEntity); }
		if (objBrowser !== null) { objBrowser.close().then(fnExit, fnExit); } else { fnExit(); }
	}

	function next()
	{
		var objResult = null;
		if (intStep < arrSteps.length)
		{
			intStep++;
			try
			{
				objResult = arrSteps[intStep - 1]();
			}
			catch (objError_a)
			{
				objResult = Promise.reject(objError_a);
			}
			Promise.resolve(objResult).then(next, function(objError_a)
			{
				check(false, 'the run (step ' + intStep + ')', String(objError_a && objError_a.stack ? objError_a.stack : objError_a));
				finish();
			});
		}
		else
		{
			check(arrErrors.length === 0, 'no page errors', arrErrors.join(' | '));
			finish();
		}
	}

	arrSteps.push(function() { return wait(800); });
	arrSteps.push(function() { return g_playwright.chromium.launch().then(function(objBrowser_a) { objBrowser = objBrowser_a; return objBrowser.newPage({ viewport: { width: 1400, height: 1000 } }); }).then(function(objPage_a) { objPage = objPage_a; objPage.on('pageerror', function(objError_a) { arrErrors.push(String(objError_a)); }); }); });
	arrSteps.push(function() { return objPage.goto('http://127.0.0.1:' + PORT + '/index.html'); });
	arrSteps.push(function() { return wait(1500); });

	// ---- the Entities lister: its operations dimmed with no row selected, never hidden
	arrSteps.push(function() { return objPage.$('text=Entities').then(function(objElement_a) { return objElement_a.click(); }); });
	arrSteps.push(function() { return wait(800); });
	arrSteps.push(function()
	{
		return chrome(objPage).then(function(objChrome_a)
		{
			objChrome = objChrome_a;
			check(objChrome.ops.indexOf('Edit(dim)') >= 0 && objChrome.ops.indexOf('Code(dim)') >= 0 && objChrome.ops.indexOf('Delete(dim)') >= 0 && objChrome.ops.indexOf('Add') >= 0, 'lister: Edit / Code / Delete dimmed with no row selected, Add live', objChrome.ops.join(' '));
			check(objChrome.ops.every(function(strOp_a) { return strOp_a.indexOf('(hidden)') < 0; }), 'lister: no operation hidden', objChrome.ops.join(' '));
			check(objChrome.yellow === 0 && objChrome.bottomRows === 0, 'lister: no yellow buttons, no bottom button row', JSON.stringify(objChrome));
		});
	});

	// ---- the entity form: Close / Save toolbar at the top, no bottom row, Code dimmed on the default copy
	arrSteps.push(function() { return listerButton(objPage, 'Add'); });
	arrSteps.push(function() { return wait(1000); });
	arrSteps.push(function()
	{
		return chrome(objPage).then(function(objChrome_a)
		{
			objChrome = objChrome_a;
			check(objChrome.toolbars.indexOf('Close,Save') >= 0, 'entity form: Close / Save toolbar at the top', JSON.stringify(objChrome.toolbars));
			check(objChrome.yellow === 0 && objChrome.bottomRows === 0, 'entity form: no yellow buttons, no bottom button row', JSON.stringify(objChrome));
		});
	});
	arrSteps.push(function() { return objPage.fill('input[name="FORMDATA__CODE"]', 'ZZSMOKE'); });
	arrSteps.push(function() { return objPage.fill('input[name="FORMDATA__DESCRIPTION"]', 'Smoke test entity'); });
	arrSteps.push(function() { return clickToolbar(objPage, 'Save'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function()
	{
		check(!g_blnFiles || g_fs.existsSync(strTestEntity), 'entity form: Save writes ws/entity/zzsmoke.json');
		return pickRow(objPage, 'ZZSMOKE').then(function(intRows_a) { check(intRows_a === 1, 'lister: the saved entity listed'); });
	});
	arrSteps.push(function() { return listerButton(objPage, 'View'); });
	arrSteps.push(function() { return wait(1000); });
	arrSteps.push(function() { return chrome(objPage).then(function(objChrome_a) { check(objChrome_a.toolbars.indexOf('Close') >= 0, 'entity form (view): Close only', JSON.stringify(objChrome_a.toolbars)); }); });
	arrSteps.push(function() { return clickToolbar(objPage, 'Close'); });
	arrSteps.push(function() { return wait(500); });

	// ---- Code on an entity with no js of its own: js/frmEntity.js renamed, the editor filling its window
	arrSteps.push(function() { return pickRow(objPage, 'ENTITYOPERATION'); });
	arrSteps.push(function() { return listerButton(objPage, 'Code'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function()
	{
		return chrome(objPage).then(function(objChrome_a) { objChrome = objChrome_a; return editor(objPage); }).then(function(objEditor_a)
		{
			objEditor = objEditor_a;
			check(objChrome.toolbars.indexOf('Close,Save,Delete(dim)') >= 0, 'code editor: Close / Save / Delete, Delete dimmed on the default copy', JSON.stringify(objChrome.toolbars));
			check(objChrome.dimOpacity === '0.65', 'dimmed buttons at the listers\' 65%', objChrome.dimOpacity);
			check(objEditor !== null && objEditor.ctor === 'frmEntity_ENTITYOPERATION' && objEditor.lines > 300, 'code editor: js/frmEntity.js renamed frmEntity_ENTITYOPERATION', JSON.stringify(objEditor));
			check(objEditor !== null && objEditor.gap >= 0 && objEditor.gap <= 24 && objEditor.width >= objEditor.contentWidth - 40, 'code editor: the editor fills its window', JSON.stringify(objEditor));
		});
	});

	// ---- Save: formlayout/entityoperation.js beside entityoperation.json; the operations lister then opens
	// frmEntity_ENTITYOPERATION for its records
	arrSteps.push(function()
	{
		return objPage.evaluate(function()
		{
			var objCode = document.querySelector('.ge-texteditor-code');
			objCode.value = objCode.value.replace("os.setFormTitle(m_strFormID, 'New ' + (m_objFormLayout.title || m_strEntity));", "os.setFormTitle(m_strFormID, 'SMOKE New ' + (m_objFormLayout.title || m_strEntity));");
			objCode.dispatchEvent(new Event('input', { bubbles: true }));
		});
	});
	arrSteps.push(function() { return clickToolbar(objPage, 'Save'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function()
	{
		check(!g_blnFiles || (g_fs.existsSync(strCustomFile) && /function frmEntity_ENTITYOPERATION\(/.test(g_fs.readFileSync(strCustomFile, 'utf8'))), 'code editor: Save writes ws/formlayout/entityoperation.js beside entityoperation.json');
		return pickRow(objPage, 'ENTITYOPERATION');
	});
	arrSteps.push(function() { return listerButton(objPage, 'List Operations'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function() { return listerButton(objPage, 'Add'); });
	arrSteps.push(function() { return wait(1500); });
	arrSteps.push(function()
	{
		return objPage.evaluate(function()
		{
			var arrTitles = Array.prototype.map.call(document.querySelectorAll('.ge-form-title'), function(objHeader_a) { return objHeader_a.textContent.trim(); });
			return { smoke: arrTitles.some(function(strTitle_a) { return /SMOKE New/.test(strTitle_a); }), detail: arrTitles.join(' | ') + ' custom=' + typeof window.frmEntity_ENTITYOPERATION };
		}).then(function(objResult_a)
		{
			check(objResult_a.smoke, 'lister: Add on an ENTITYOPERATION opens the saved frmEntity_ENTITYOPERATION', objResult_a.detail);
		});
	});
	arrSteps.push(function() { return clickToolbar(objPage, 'Close'); });
	arrSteps.push(function() { return wait(500); });
	arrSteps.push(function() { return objPage.evaluate(function() { var arrClose = Array.prototype.filter.call(document.querySelectorAll('.ge-formheader .ge-close, .ge-formclose, .ge-closeform'), function() { return true; }); if (arrClose.length > 0) { arrClose[arrClose.length - 1].click(); } }); });
	arrSteps.push(function() { return wait(300); });

	// ---- Delete on the code editor: the js gone, the default form back
	arrSteps.push(function() { return pickRow(objPage, 'ENTITYOPERATION'); });
	arrSteps.push(function() { return listerButton(objPage, 'Code'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function() { return chrome(objPage).then(function(objChrome_a) { check(objChrome_a.toolbars.indexOf('Close,Save,Delete') >= 0, 'code editor: Delete live when the entity has js', JSON.stringify(objChrome_a.toolbars)); }); });
	arrSteps.push(function() { return clickToolbar(objPage, 'Delete'); });
	arrSteps.push(function() { return wait(500); });
	arrSteps.push(function() { return objPage.evaluate(function() { var arrOk = Array.prototype.filter.call(document.querySelectorAll('button'), function(objButton_a) { return objButton_a.textContent.trim() === 'OK'; }); if (arrOk.length > 0) { arrOk[arrOk.length - 1].click(); } }); });
	arrSteps.push(function() { return wait(1000); });
	arrSteps.push(function()
	{
		check(!g_fs.existsSync(strCustomFile), 'code editor: Delete removes ws/formlayout/entityoperation.js');
		return pickRow(objPage, 'ENTITYOPERATION');
	});
	arrSteps.push(function() { return listerButton(objPage, 'Code'); });
	arrSteps.push(function() { return wait(1200); });
	arrSteps.push(function() { return chrome(objPage).then(function(objChrome_a) { check(objChrome_a.toolbars.indexOf('Close,Save,Delete(dim)') >= 0, 'code editor: after Delete the default copy again (Delete dimmed)', JSON.stringify(objChrome_a.toolbars)); }); });
	arrSteps.push(function() { return clickToolbar(objPage, 'Close'); });
	arrSteps.push(function() { return wait(300); });

	next();
}

run();
