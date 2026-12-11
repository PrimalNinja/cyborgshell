// Settings, the file lister form, and the YouTube library (a lister form) with its video form and player
// usage: node test-settings-youtube.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Settings, file lister and YouTube');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var arrForms = ['S1', 'F1', 'F2', 'Y1', 'Y2', 'Y3', 'Y4', 'V1', 'V2', 'P1'];
	var objWindow = new JSDOM('<!DOCTYPE html><html><body>' + arrForms.map(function(s_a) { return '<div id="' + s_a + '"><div class="ge-formbody"></div></div>'; }).join('') + '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objFiles = { 'sunset.png': 'x', 'notes.txt': 'hello', 'stars.jpg': 'y' };
	var intApplied = 0;
	var arrOpened = [];
	var arrClosed = [];
	var arrAlerts = [];
	var arrFitted = [];
	var objAPI = null;
	var objSettings = null;
	var objLister = null;
	var objTube = null;
	var objVideoForm = null;
	var arrChosen = [];
	var arrSaved = [];
	var arrSteps = [];
	var strVideo = 'dQw4w9WgXcQ';

	function q(strSelector_a)
	{
		return objWindow.document.querySelector(strSelector_a);
	}

	// a change on one input, as typing does: the record form's Save follows it
	function changed(strFormID_a)
	{
		q('#' + strFormID_a + ' .ge-input').dispatchEvent(new objWindow.Event('change', { bubbles: true }));
	}

	function click(objElement_a)
	{
		objElement_a.dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	}

	function ids(strSelector_a)
	{
		return Array.prototype.map.call(objWindow.document.querySelectorAll(strSelector_a), function(o_a) { return o_a.getAttribute('data-id'); }).filter(function(s_a) { return s_a; });
	}

	function step()
	{
		var fnNext = arrSteps.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(step, 150);
		}
		else
		{
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 20);
		}
	}

	function youTubeID(strText_a)
	{
		var arrMatch = String(strText_a || '').match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);

		return arrMatch ? arrMatch[1] : (/^[A-Za-z0-9_-]{11}$/.test(String(strText_a || '')) ? String(strText_a) : '');
	}

	function opened(strForm_a)
	{
		return arrOpened.filter(function(o_a) { return o_a.form === strForm_a; });
	}

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.fileChooser = fileChooser; window.localListData = localListData;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRecord.js'), 'utf8') + '\nwindow.formRecordNew = formRecordNew;');
	['settingsform', 'filelisterform', 'youtubeform', 'youtubeplayerform', 'recordform', 'recordlisterform'].forEach(function(s_a)
	{
		var strName = { settingsform: 'SettingsForm', filelisterform: 'FileListerForm', youtubeform: 'YouTubeForm', youtubeplayerform: 'YouTubePlayerForm', recordform: 'RecordForm', recordlisterform: 'RecordListerForm' }[s_a];

		objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', s_a + '.js'), 'utf8') + '\nwindow.' + strName + ' = ' + strName + ';');
	});
	// list areas are measured: the lister windows' list areas 600px tall
	objWindow.__listHeight = 600;
	objWindow.$.fn.height = (function(fnHeight_a)
	{
		return function()
		{
			var strClass = (this.length && this[0].className) ? String(this[0].className) : '';

			return (/gscr-lister\b/.test(strClass)) ? objWindow.__listHeight : ((this.length && /^[SFYVP]\d$/.test(this[0].id || '')) ? 2000 : fnHeight_a.apply(this, arguments));
		};
	})(objWindow.$.fn.height);
	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		listForm: null,
		applyBackground: function() { intApplied++; },
		youTubeID: youTubeID,
		getOpener: function() { return { userID: 'root1', orientation: 'bottom' }; },
		openApplication: function(strForm_a, strOrientation_a, strUser_a, objParameters_a) { arrOpened.push({ form: strForm_a, orientation: strOrientation_a, user: strUser_a, parameters: objParameters_a }); },
		closeForm: function(strID_a) { arrClosed.push(strID_a); },
		dialogAlert: function(strMessage_a, cb_a) { arrAlerts.push(strMessage_a); if (cb_a) { cb_a(); } },
		fitToContent: function(strID_a, strSelector_a) { arrFitted.push(strID_a + ':' + strSelector_a); },
		listFiles: function(strPattern_a, cb_a) { setTimeout(function() { cb_a(Object.keys(objFiles).filter(function(s_a) { return (/^u:/.test(String(strPattern_a || '')) === /^u:/.test(s_a)); }).map(function(s_a) { return { filename: s_a.replace(/^u:/, ''), filesize: objFiles[s_a].length, modified: '2026-11-06 10:00:00', extension: s_a.split('.').pop() }; }), { folder: 'home/julian/' }); }, 0); },
		loadFile: function(strName_a, cb_a) { setTimeout(function() { cb_a(objFiles.hasOwnProperty(strName_a) ? { error: '', content: objFiles[strName_a] } : { error: 'File does not exist.', content: '' }); }, 0); },
		saveFile: function(strName_a, strContent_a, cb_a) { objFiles[strName_a] = strContent_a; setTimeout(function() { cb_a({ error: '' }); }, 0); },
		deleteFile: function(strName_a, cb_a) { var blnWas = objFiles.hasOwnProperty(strName_a); delete objFiles[strName_a]; setTimeout(function() { cb_a({ error: blnWas ? '' : 'File does not exist.' }); }, 0); },
		dialogConfirm: function(strMessage_a, cb_a) { arrAlerts.push(strMessage_a); cb_a(true); },
		setStatus: function(strID_a, strText_a) { objWindow.$('#' + strID_a + ' .ge-formstatus').text(strText_a); },
		escapeHTML: function(strText_a) { return String(strText_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); },
		loadScripts: function(strID_a, arrScripts_a, fnDone_a) { setTimeout(fnDone_a, 0); },
		openApplicationForm: function(objOwner_a, strForm_a, strTitle_a, objParameters_a) { objParameters_a.title = strTitle_a; arrOpened.push({ form: strForm_a, user: 'root1', parameters: objParameters_a }); },
		getGUID: function() { return 'g' + new Date().getTime() + Math.floor(Math.random() * 1000); }
	};

	objAPI.listForm = require('./fixtures/listform-stub.js')(objWindow, objAPI);
	objSettings = new objWindow.SettingsForm('S1', objAPI, {});
	objSettings.Form_onLoad();
	objTube = new objWindow.YouTubeForm('Y1', objAPI, {});
	objTube.Form_onLoad();

	arrSteps = [
		// ---- Settings
		function()
		{
			check(q('#S1 [name="BACKGROUND__IMAGE"]') && q('#S1 [name="BACKGROUND__FIT"]') && q('#S1 [name="BACKGROUND__YOUTUBE"]') && q('#S1 [name="BACKGROUND__YOUTUBEURL"]'), 'settings: the background fields, laid out by formRenderer', '');
			check(/video's sound/.test(q('#S1 .ge-stform').textContent) && !/&#39;|&amp;/.test(q('#S1 .ge-stform').textContent), 'settings: labels read properly (an apostrophe, not &#39;)', (q('#S1 .ge-stform').textContent.match(/Play the video[^(]*/) || [''])[0]);
			check(q('#S1 [name="TOUCH__FORMKEYBOARD"]') && !objSettings.getFormRenderer().getData().TOUCH__FORMKEYBOARD, 'settings: Touch - the table keyboard for text boxes, off to start with', '');
			check(arrFitted.length > 0 && arrFitted[arrFitted.length - 1] === 'S1:.ge-stcontent', 'settings: the window is fitted to what\'s in it by the desktop\'s shared measure', JSON.stringify(arrFitted));
			check(q('#S1 .ge-stchoose') === null && q('#S1 .ge-stclear') === null && q('#S1 .ge-imagepicker-browse') !== null && q('#S1 .ge-imagepicker-clear') !== null, 'settings: no Choose/Clear image buttons - the background image is an imagepicker field (Projly\'s way)', '');
			check(q('#S1 .ge-stsave').textContent === 'Commit to Disk' && q('#S1 .ge-stcancel') !== null && q('#S1 .ge-ststatus') === null, 'settings: Cancel and Commit to Disk at the bottom, no status line', q('#S1 .ge-stsave').textContent);
			click(q('#S1 .ge-imagepicker-browse'));
		},
		function()
		{
			var arrThumbs = Array.prototype.map.call(objWindow.document.querySelectorAll('#S1 .gecr-imagepicker-popup [data-id]'), function(o_a) { return o_a.getAttribute('data-id'); });

			check(q('#S1 .gecr-imagepicker-popup') !== null && arrThumbs.length === 2 && arrThumbs.indexOf('home/julian/sunset.png') !== -1 && arrThumbs.indexOf('home/julian/notes.txt') === -1, 'settings: the picker\'s gallery holds the space\'s image files only, by web path', JSON.stringify(arrThumbs));
			click(q('#S1 .gecr-imagepicker-popup [data-id="home/julian/sunset.png"]'));
			check(objSettings.getFormRenderer().getData().BACKGROUND__IMAGE === 'home/julian/sunset.png' && q('#S1 .gecr-imagepicker-popup') === null && q('#S1 .ge-field-BACKGROUND__IMAGE-thumb img') !== null, 'settings: the image chosen there fills in its web path, shows in the thumbnail, and the gallery closes', objSettings.getFormRenderer().getData().BACKGROUND__IMAGE);
			click(q('#S1 .ge-stsave'));
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-desktop')).backgroundImage === 'home/julian/sunset.png' && intApplied === 1 && arrClosed.indexOf('S1') !== -1, 'settings: Commit to Disk keeps it, puts it on the desktop straight away and closes', objWindow.localStorage.getItem('cyborgshell-config-desktop'));
			objSettings.getFormRenderer().setData({ BACKGROUND__YOUTUBE: true, BACKGROUND__YOUTUBEURL: 'not a link' });
			click(q('#S1 .ge-stsave'));
			check(arrAlerts.length === 1 && /YouTube/.test(arrAlerts[0]) && intApplied === 1, 'settings: a YouTube background with a bad link is refused in a dialog (no red text)', JSON.stringify(arrAlerts));
			objSettings.getFormRenderer().setData({ BACKGROUND__YOUTUBE: true, BACKGROUND__YOUTUBEURL: 'https://www.youtube.com/watch?v=' + strVideo });
			click(q('#S1 .ge-stsave'));
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-desktop')).youtube === true && intApplied === 2, 'settings: tick the box with a YouTube link and it plays as the background', objWindow.localStorage.getItem('cyborgshell-config-desktop'));
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-desktop')).youtubeSound === false && q('#S1 [name="BACKGROUND__YOUTUBESOUND"]') !== null, 'settings: the video\'s sound is a tickbox, off unless ticked', objWindow.localStorage.getItem('cyborgshell-config-desktop'));
			objSettings.getFormRenderer().setData({ BACKGROUND__YOUTUBE: true, BACKGROUND__YOUTUBEURL: 'https://www.youtube.com/watch?v=' + strVideo, TOUCH__FORMKEYBOARD: true });
			click(q('#S1 .ge-stsave'));
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-desktop')).formKeyboard === true, 'settings: Touch - the table keyboard for text boxes, saved when ticked (where the windows read it)', objWindow.localStorage.getItem('cyborgshell-config-desktop'));
			objSettings.getFormRenderer().setData({ BACKGROUND__YOUTUBE: true, BACKGROUND__YOUTUBEURL: 'https://www.youtube.com/watch?v=' + strVideo, BACKGROUND__YOUTUBESOUND: true });
			click(q('#S1 .ge-stsave'));
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-desktop')).youtubeSound === true, 'settings: tick it and the sound setting is kept', objWindow.localStorage.getItem('cyborgshell-config-desktop'));

			// ---- the file lister form: the images only, filling its window
			objLister = new objWindow.FileListerForm('F1', objAPI, { extensions: ['png', 'jpg'], cbOnChoose: function(s_a, f_a) { arrChosen.push(f_a + s_a); } });
			objLister.Form_onLoad();
		},
		function()
		{
			var arrIDs = ids('#F1 tr.ge-list-row[data-id]');

			check(arrIDs.length === 2 && arrIDs.indexOf('notes.txt') === -1 && q('#F1 .ge-list-search') !== null, 'file lister: a form of its own, the files filling it (listRenderer, search), filtered to images', arrIDs.join(','));
			click(q('#F1 tr.ge-list-row[data-id="stars.jpg"]'));
			check(arrChosen[0] === 'home/julian/stars.jpg' && arrClosed.indexOf('F1') !== -1, 'file lister: tap one and it goes back to the window that asked, and the lister closes', JSON.stringify(arrChosen) + ' closed ' + JSON.stringify(arrClosed));

			// a big space: the lister pages it to fit
			for (var intN = 0; intN < 40; intN++)
			{
				objFiles['file' + (intN < 10 ? '0' : '') + intN + '.txt'] = 'x';
			}
			objLister = new objWindow.FileListerForm('F2', objAPI, { cbOnChoose: function() {} });
			objLister.Form_onLoad();
		},
		function()
		{
			check(ids('#F2 tr.ge-list-row[data-id]').length === 10 && !q('#F2 .ge-list-next').disabled, 'file lister: a big space is paged to fit the window (not scrolled), Next on', ids('#F2 tr.ge-list-row[data-id]').length + ' rows');
			click(q('#F2 .ge-list-next'));
		},
		function()
		{
			check(ids('#F2 tr.ge-list-row[data-id]').length === 10 && !q('#F2 .ge-list-previous').disabled, 'file lister: Next shows the next page, Previous on', '');
			objWindow.__listHeight = 1000;
			objLister.Form_onResize(900, 1200);
		},
		function()
		{
			check(ids('#F2 tr.ge-list-row[data-id]').length === 20, 'file lister: resizing its window fits the pages again', ids('#F2 tr.ge-list-row[data-id]').length + ' rows');
			objWindow.__listHeight = 600;
			Object.keys(objFiles).forEach(function(s_a) { if (/^file\d+\.txt$/.test(s_a)) { delete objFiles[s_a]; } });

			// ---- YouTube: the library, the generic lister on VIDEO records
			check(/No videos yet/.test(q('#Y1 .ge-formstatus').textContent) && objTube.getLister().getRecords().length === 0, 'youtube: opens with an empty library', q('#Y1 .ge-formstatus').textContent);
			check(q('#Y1 .ge-operation-RECORD-ADD') !== null && q('#Y1 .ge-operation-PLAY') !== null && q('#Y1 .ge-operation-RECORD-VIEW') !== null, 'youtube: Add, Play, View are lister toolbar buttons', '');
			click(q('#Y1 .ge-operation-RECORD-ADD'));
			check(opened('RecordForm').length === 1 && opened('RecordForm')[0].parameters.mode === 'new' && opened('RecordForm')[0].parameters.title === 'Add YouTube Video', 'youtube: Add opens the generic record form, new, titled Add YouTube Video', JSON.stringify(opened('RecordForm').map(function(o_a) { return o_a.parameters.title; })));
			objVideoForm = new objWindow.RecordForm('V1', objAPI, opened('RecordForm')[0].parameters);
			objVideoForm.Form_onLoad();
		},
		function()
		{
			check(q('#V1 [name="VIDEO__URL"]') && q('#V1 .ge-rftoolbar .ge-rfclose') && q('#V1 .ge-rftoolbar .ge-rfsave') && q('#V1 .ge-rfsave').disabled && q('#V1 .ge-formbuttons') === null && q('#V1 [name="FORMHEADER__ENTITYNAME"]') === null, 'record form: the VIDEO system form laid out by formRenderer (its header sections hidden); Close / Save in the toolbar at the top (Save dimmed until something changes), no button row', '');
			changed('V1');
			check(!q('#V1 .ge-rfsave').disabled, 'record form: a change lights Save', '');
			check(objVideoForm.getRecord() && objVideoForm.getRecord().code.indexOf('v') === 0 && objWindow.formRecordEntity(objVideoForm.getRecord()) === 'VIDEO' && !objFiles.hasOwnProperty('SYSTEMFORM--VIDEO.json'), 'record form: a new VIDEO record with a code of its own; no system form file is written', JSON.stringify(Object.keys(objFiles)));
			objVideoForm.getFormRenderer().setData({ VIDEO__URL: 'nonsense', VIDEO__CATEGORY: 'Music', VIDEO__DESCRIPTION: '' });
			changed('V1');
			click(q('#V1 .ge-rfsave'));
			check(/YouTube link/.test(arrAlerts[arrAlerts.length - 1]) && arrClosed.indexOf('V1') === -1, 'record form: a bad link is refused in a dialog (the window stays open to fix it)', JSON.stringify(arrAlerts));
			objVideoForm.getFormRenderer().setData({ VIDEO__URL: 'https://youtu.be/' + strVideo, VIDEO__CATEGORY: 'Music', VIDEO__DESCRIPTION: 'A classic' });
			changed('V1');
			click(q('#V1 .ge-rfsave'));
		},
		function()
		{
			var strCode = objVideoForm.getRecord().code;
			var objSaved = (function() { var o = JSON.parse(objFiles['u:youtube-library.json'] || '{"videos":[]}'); var r = null; o.videos.forEach(function(v_a) { if (v_a.id === strCode) { r = objWindow.youTubeVideoRecord(objWindow.youTubeVideoSystemForm(objAPI), v_a); } }); return r; })();
			var objRow = q('#Y1 .ge-rllist tr.ge-list-row[data-id="' + strCode + '"]');

			check(arrClosed.indexOf('V1') !== -1, 'record form: Commit to Disk saves and closes', JSON.stringify(arrClosed));
			check(objSaved && objSaved.sections && objWindow.formRecordGet(objSaved, 'VIDEO', 'VIDEOID') === strVideo && objWindow.formRecordGet(objSaved, 'VIDEO', 'CATEGORY') === 'Music' && objWindow.formRecordGet(objSaved, 'VIDEO', 'DESCRIPTION') === 'A classic' && objWindow.formRecordDataVersion(objSaved) === 2, 'youtube: the video is saved (link, category, description, the ID worked out, data version 2)', JSON.stringify(objSaved).substring(0, 200));
			check(Object.keys(objFiles).filter(function(s_a) { return /youtube|VIDEO/.test(s_a); }).join(',') === 'u:youtube-library.json' && JSON.parse(objFiles['u:youtube-library.json']).videos.length === 1 && JSON.parse(objFiles['u:youtube-library.json']).videos[0].videoid === strVideo, 'youtube: the library is ONE file in the data folder (u:youtube-library.json) - nothing in the home', JSON.stringify(Object.keys(objFiles)));
			check(objTube.getLister().getRecords().length === 1 && objRow && /Music/.test(objRow.textContent) && /A classic/.test(objRow.textContent), 'youtube: and lists it', objRow ? objRow.textContent : 'no row');
			click(objRow);
			check(opened('YouTubePlayerForm').length === 0, 'youtube: one tap only selects it (no playing)', JSON.stringify(opened('YouTubePlayerForm')));
			click(q('#Y1 .ge-rllist tr.ge-list-row[data-id="' + strCode + '"]'));
			check(opened('YouTubePlayerForm').length === 1 && opened('YouTubePlayerForm')[0].user === 'root1' && opened('YouTubePlayerForm')[0].parameters.videoid === strVideo, 'youtube: double-tap it and it plays in a window of its own, facing whoever tapped', JSON.stringify(opened('YouTubePlayerForm')));
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objPlayer = new objWindow.YouTubePlayerForm('P1', objAPI, opened('YouTubePlayerForm')[0].parameters);
				var objSize = objPlayer.Form_getWindowSize();

				objPlayer.Form_onLoad();
				check(q('#P1 .ge-ytplayerframe') && q('#P1 .ge-ytplayerframe').getAttribute('src').indexOf('/embed/' + strVideo) !== -1 && q('#P1 .ge-ytplayerframe').style.width === '100%' && q('#P1 .ge-ytplayerframe').style.height === '100%', 'player: only the video, filling the window', '');
				check(Math.abs((objSize.height - 56) / objSize.width - 9 / 16) < 0.01, 'player: its window opens 16:9 (resizable like any window)', JSON.stringify(objSize));
				objPlayer.Form_onBeforeClose();
				check(q('#P1 .ge-ytplayerframe') === null, 'player: closing it stops the video', '');
			})();
			// View: the record as it was saved, read only
			click(q('#Y1 .ge-operation-RECORD-VIEW'));
			check(opened('RecordForm').length === 2 && opened('RecordForm')[1].parameters.mode === 'view' && opened('RecordForm')[1].parameters.code === strCode, 'youtube: View opens the record form on the record, view mode', '');
			objVideoForm = new objWindow.RecordForm('V2', objAPI, opened('RecordForm')[1].parameters);
			objVideoForm.Form_onLoad();
		},
		function()
		{
			check(q('#V2 [name="VIDEO__DESCRIPTION"]') && q('#V2 [name="VIDEO__DESCRIPTION"]').value === 'A classic' && q('#V2 [name="VIDEO__DESCRIPTION"]').hasAttribute('readonly') && q('#V2 .ge-rfclose') && q('#V2 .ge-rfsave').disabled && /data version 2/.test(q('#V2 .ge-formstatus').textContent), 'record form: View shows the saved record read only (Save dimmed), its versions in the status', q('#V2 .ge-formstatus').textContent);
			objVideoForm.Form_onBeforeClose();
			// Edit: the record's values in the current system form
			click(q('#Y1 .ge-operation-RECORD-EDIT'));
			objVideoForm = new objWindow.RecordForm('V2', objAPI, opened('RecordForm')[2].parameters);
			objVideoForm.Form_onLoad();
		},
		function()
		{
			check(opened('RecordForm')[2].parameters.title === 'Edit YouTube Video' && objVideoForm.getFormRenderer().getData().VIDEO__DESCRIPTION === 'A classic' && objVideoForm.getFormRenderer().getData().VIDEO__URL.indexOf(strVideo) !== -1, 'record form: Edit opens the record\'s values in the form', JSON.stringify(objVideoForm.getFormRenderer().getData()));
			objVideoForm.getFormRenderer().setData({ VIDEO__URL: 'https://youtu.be/' + strVideo, VIDEO__CATEGORY: 'Music', VIDEO__DESCRIPTION: 'A real classic' });
			changed('V2');
			click(q('#V2 .ge-rfsave'));
		},
		function()
		{
			var strCode = objVideoForm.getRecord().code;
			var objSaved = (function() { var o = JSON.parse(objFiles['u:youtube-library.json'] || '{"videos":[]}'); var r = null; o.videos.forEach(function(v_a) { if (v_a.id === strCode) { r = objWindow.youTubeVideoRecord(objWindow.youTubeVideoSystemForm(objAPI), v_a); } }); return r; })();

			check(objTube.getLister().getRecords().length === 1 && objWindow.formRecordGet(objSaved, 'VIDEO', 'DESCRIPTION') === 'A real classic' && objWindow.formRecordDataVersion(objSaved) === 3 && objWindow.formRecordGet(objSaved, 'DATAHEADER', 'CREATED') === objWindow.formRecordGet(objVideoForm.getRecord(), 'DATAHEADER', 'CREATED'), 'youtube: Save changes it in place (still one, data version 3, same date created)', JSON.stringify(objSaved).substring(0, 100));
			// a stale save: an older copy of the record saved again is refused
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objOld = (function() { var o = JSON.parse(objFiles['u:youtube-library.json'] || '{"videos":[]}'); var r = null; o.videos.forEach(function(v_a) { if (v_a.id === strCode) { r = objWindow.youTubeVideoRecord(objWindow.youTubeVideoSystemForm(objAPI), v_a); } }); return r; })();
				objWindow.formRecordSet(objOld, 'DATAHEADER', 'DATAVERSION', '2');
				objWindow.youTubeLibraryStore().save(objAPI, null, objOld, function(strError_a) { objWindow.__staleResult = strError_a; });
			})();
		},
		function()
		{
			check(objWindow.__staleResult === 'stale', 'records: a save of a record that moved on in another window is refused (stale)', String(objWindow.__staleResult));
			click(q('#Y1 .ge-rllist tr.ge-list-row[data-id="' + objVideoForm.getRecord().code + '"]'));
			click(q('#Y1 .ge-operation-RECORD-DELETE'));
		},
		function()
		{
			check(objTube.getLister().getRecords().length === 0 && JSON.parse(objFiles['u:youtube-library.json']).videos.length === 0, 'youtube: Delete (confirmed) removes it from the list and the library file', JSON.stringify(Object.keys(objFiles)));
			objTube.Form_onBeforeClose();

			// a big library left in the HOME by earlier versions (the old file, two one-file-a-video records, their system form): folded into the one library file on opening, then paged to fit, Next / Previous / Last, and resizing
			var arrMany = [];
			for (var intV = 0; intV < 28; intV++)
			{
				arrMany.push({ id: 'm' + intV, videoid: strVideo, category: 'Cat ' + intV, description: 'Video ' + intV, added: '2026-11-06' });
			}
			objFiles['youtube-library.json'] = JSON.stringify({ videos: arrMany });
			[28, 29].forEach(function(intV_a)
			{
				objFiles['VIDEO--m' + intV_a + '.json'] = JSON.stringify(objWindow.youTubeVideoRecord(objWindow.youTubeVideoSystemForm(objAPI), { id: 'm' + intV_a, videoid: strVideo, category: 'Cat ' + intV_a, description: 'Video ' + intV_a, added: '2026-11-06' }));
			});
			objFiles['SYSTEMFORM--VIDEO.json'] = JSON.stringify(objWindow.youTubeVideoSystemForm(objAPI));
			objTube = new objWindow.YouTubeForm('Y3', objAPI, {});
			objTube.Form_onLoad();
		},
		function()
		{
			check(!objFiles.hasOwnProperty('youtube-library.json') && Object.keys(objFiles).filter(function(s_a) { return /VIDEO/.test(s_a); }).length === 0 && JSON.parse(objFiles['u:youtube-library.json']).videos.length === 30 && JSON.parse(objFiles['u:youtube-library.json']).videos.filter(function(v_a) { return v_a.id === 'm29'; })[0].category === 'Cat 29' && JSON.parse(objFiles['u:youtube-library.json']).videos[3].added.indexOf('2026-11-06') === 0, 'youtube: what was in the home (the old file, VIDEO records, the system form) is folded into the one library file (30 videos; ids, categories, dates kept) and gone from the home', Object.keys(objFiles).join(','));
		},
		function()
		{
			check(objTube.getLister().getList().getPageSize() === 10 && ids('#Y3 tr.ge-list-row[data-id^="m"]').length === 10, 'youtube: the list fills the window, paged to fit it', objTube.getLister().getList().getPageSize() + ' a page');
			check(!q('#Y3 .ge-list-next').disabled && !q('#Y3 .ge-list-last').disabled && q('#Y3 .ge-list-previous').disabled, 'paging: page one has Next and Last on, Previous off', '');
			click(q('#Y3 .ge-list-next'));
		},
		function()
		{
			var arrIDs = ids('#Y3 tr.ge-list-row[data-id^="m"]');

			check(arrIDs[0] === 'm10' && !q('#Y3 .ge-list-previous').disabled, 'paging: Next shows videos 11 to 20, Previous on', arrIDs.join(','));
			click(q('#Y3 .ge-list-last'));
		},
		function()
		{
			var arrIDs = ids('#Y3 tr.ge-list-row[data-id^="m"]');

			check(arrIDs[arrIDs.length - 1] === 'm29' && q('#Y3 .ge-list-next').disabled, 'paging: Last shows the last page, Next off', arrIDs.join(','));
			click(q('#Y3 .ge-list-first'));
		},
		function()
		{
			objWindow.__listHeight = 1000;
			objTube.Form_onResize(1200, 1100);
		},
		function()
		{
			check(objTube.getLister().getList().getPageSize() === 20 && ids('#Y3 tr.ge-list-row[data-id^="m"]').length === 20, 'youtube: resizing the window fits the pages again', objTube.getLister().getList().getPageSize() + ' a page');
			// the pagination drawn on two lines (a narrow list): measured as it is, so the rows still fit
			objWindow.__outerHeight = objWindow.$.fn.outerHeight;
			objWindow.$.fn.outerHeight = (function(fnOuter_a)
			{
				return function()
				{
					return (this.length && /gscr-list-pagination/.test(String(this[0].className))) ? 120 : fnOuter_a.apply(this, arguments);
				};
			})(objWindow.$.fn.outerHeight);
			objTube.getLister().getList().resize();
			check(objTube.getLister().getList().getPageSize() === 19, 'lists: the toolbar, pagination and rows measured as drawn (a two-line pagination leaves room for one fewer row)', objTube.getLister().getList().getPageSize() + ' a page');
			objWindow.$.fn.outerHeight = objWindow.__outerHeight;
			objTube.getLister().getList().resize();
		},
		function()
		{
			// curated (an exhibit's videos): visitors can only play
			var objCurated = new objWindow.YouTubeForm('Y4', objAPI, { curated: true });

			objCurated.Form_onLoad();
			objWindow.__curated = objCurated;

			// a search, then a video added: the search stays
			var objSearch = q('#Y3 .ge-list-search');
			var objKey = new objWindow.Event('keyup', { bubbles: true });

			objSearch.value = 'Cat 2';
			objKey.keyCode = 13;
			objSearch.dispatchEvent(objKey);
		},
		function()
		{
			var arrRows = Array.prototype.map.call(objWindow.document.querySelectorAll('#Y3 tr.ge-list-row[data-id]'), function(o_a) { return o_a.textContent; }).filter(function(s_a) { return /Cat/.test(s_a); });

			check(arrRows.length === 11 && arrRows.every(function(s_a) { return /Cat 2/.test(s_a); }), 'youtube: a search (Cat 2) shows just those', arrRows.length + ' rows');
			click(q('#Y3 .ge-operation-RECORD-ADD'));
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function()
			{
				var objAdd = new objWindow.RecordForm('V1', objAPI, opened('RecordForm').slice(-1)[0].parameters);
				objAdd.Form_onLoad();
				setTimeout(function()
				{
					objAdd.getFormRenderer().setData({ VIDEO__URL: 'https://youtu.be/' + strVideo, VIDEO__CATEGORY: 'Cat 2 new', VIDEO__DESCRIPTION: 'Brand new' });
					changed('V1');
					click(q('#V1 .ge-rfsave'));
				}, 50);
			})();
		},
		function()
		{
			var arrRows = Array.prototype.map.call(objWindow.document.querySelectorAll('#Y3 tr.ge-list-row[data-id]'), function(o_a) { return o_a.textContent; }).filter(function(s_a) { return /Cat/.test(s_a); });

			var intPlayersBefore = opened('YouTubePlayerForm').length;

			check(q('#Y4 .ge-operation-RECORD-ADD') === null && q('#Y4 .ge-operation-PLAY') !== null && q('#Y4 .ge-operation-RECORD-VIEW') !== null && q('#Y4 .ge-operation-RECORD-EDIT') === null && q('#Y4 .ge-operation-RECORD-DELETE') === null, 'curated videos: Play and View only (no Add, Edit or Delete)', '');
			click(q('#Y4 tr.ge-list-row[data-id="m0"]'));
			click(q('#Y4 tr.ge-list-row[data-id="m0"]'));
			check(opened('YouTubePlayerForm').length === intPlayersBefore + 1, 'curated videos: double-tap still plays', '');
			objWindow.__curated.Form_onBeforeClose();
			check(q('#Y3 .ge-list-search').value === 'Cat 2' && arrRows.length === 12 && arrRows.every(function(s_a) { return /Cat 2/.test(s_a); }) && arrRows.some(function(s_a) { return /Brand new/.test(s_a); }), 'youtube: adding a video keeps the search (the new one shown within it)', q('#Y3 .ge-list-search').value + ' / ' + arrRows.length + ' rows');
			objTube.Form_onBeforeClose();

			// the last page's only video deleted: back to the page before, not an empty one
			var objResult = objWindow.localListData([{ code: 'ID' }], [['a'], ['b'], ['c']], { parameters: [{ name: 'offset', value: '2' }, { name: 'limit', value: '2' }, { name: 'search', value: '' }, { name: 'order', value: '[]' }] }, []);
			var objAfter = objWindow.localListData([{ code: 'ID' }], [['a'], ['b']], { parameters: [{ name: 'offset', value: '2' }, { name: 'limit', value: '2' }, { name: 'search', value: '' }, { name: 'order', value: '[]' }] }, []);

			check(objResult.data.length === 1 && objAfter.control.offset === 0 && objAfter.data.length === 2, 'lists: delete the last page\'s only row and the page before shows (not an empty one)', JSON.stringify(objAfter.control));
		}
	];
	setTimeout(step, 150);
})();
