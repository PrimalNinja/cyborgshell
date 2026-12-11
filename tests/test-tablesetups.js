// saved table setups: the desktop's store (save, use, rename, remove), the Table Setup bar, the TableSetupsForm lister,
// and Game Setup's drop-down
// usage: node test-tablesetups.js <repository dir>      needs jsdom (NODE_PATH)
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

console.log('Table setups');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var strFile = g_path.join(g_strRootDir, 'home', 'desktop', 'desktop.js');
	var strSource = '';
	var objWindow = null;
	var objD = null;
	var arrSteps = [];

	function step()
	{
		var fnNext = arrSteps.shift();

		if (fnNext)
		{
			fnNext();
			setTimeout(step, 120);
		}
		else
		{
			console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
			process.exitCode = (g_intFailed > 0) ? 1 : 0;
			setTimeout(function() { process.exit(process.exitCode); }, 20);
		}
	}

	function seat(strID_a)
	{
		return objD.users.filter(function(o_a) { return o_a.id === strID_a; })[0];
	}

	if (!g_fs.existsSync(strFile))
	{
		console.log('  (desktop source not here, table setups not tested)');
		return;
	}
	strSource = g_fs.readFileSync(strFile, 'utf8').replace(/\r\n/g, '\n');
	objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="POP"><div class="ge-popcontainer"></div></div><div id="T1"><div class="ge-formbody"></div></div><div id="G1"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'listRenderer.js'), 'utf8') + '\nwindow.listRenderer = listRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'fileChooser.js'), 'utf8') + '\nwindow.localListData = localListData;');
	objWindow.__keyboards = [];
	objWindow.__opened = [];
	objWindow.__guid = 0;
	objWindow.eval('var element = function(x_a) { return $(x_a); };' +
		'var api = { desktop: { users: [{ id: "root1", name: "Root", type: "root", orientation: "^", tablePosition: "End" }, { id: "u1", name: "Anna", type: "user", orientation: "v" }, { id: "u2", name: "Ben", type: "user", orientation: ">" }],' +
		'  toporder: ["u1"], rightorder: [], bottomorder: ["root1"], leftorder: ["u2"],' +
		'  openKeyboard: function(o_a) { window.__keyboards.push(o_a); }, openApplication: function(f_a, o_a, u_a, p_a) { window.__opened.push({ form: f_a, user: u_a }); } } };' +
		'var m_objThis = { findUserByID: function(s_a) { return api.desktop.users.filter(function(o_a) { return o_a.id === s_a; })[0] || null; } };' +
		'var m_strSpacePopup = "POP";' +
		'function escapeHTML(s_a) { return String(s_a).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }' +
		'function findRootUser() { return api.desktop.users.filter(function(o_a) { return o_a.type === "root"; })[0]; }' +
		'function getGUID() { window.__guid++; return "g" + window.__guid; }' +
		'function getRotationByOrientation() { return 0; }' +
		'function createUserSpace(s_a, e_a) { $("body").append("<div id=\\"ge-user-space-" + s_a + "\\" data-edge=\\"" + e_a + "\\"></div><div id=\\"ge-label-" + s_a + "\\"></div>"); }' +
		'function recalculateAllSpaces() {} function renderUsers() { window.__rendered = (window.__rendered || 0) + 1; }' +
		strSource.substring(strSource.indexOf('\t// orientation shown as an arrow'), strSource.indexOf('\tfunction createUserSpacePopup()')) +
		'\nwindow.objD = api.desktop; window.labelText = labelText; window.createSetupBar = createSetupBar; window.restoreCurrentTable = restoreCurrentTable; window.saveCurrentTable = saveCurrentTable;');
	objD = objWindow.objD;
	['u1', 'u2'].forEach(function(s_a) { objWindow.$('body').append('<div id="ge-user-space-' + s_a + '"></div><div id="ge-label-' + s_a + '"></div>'); });

	arrSteps = [
		function()
		{
			var arrList = null;

			check(objWindow.labelText({ name: 'Root', orientation: '^' }) === 'Root &#8593;', 'labels: the name and an arrow (Root \u2191), not (^)', objWindow.labelText({ name: 'Root', orientation: '^' }));
			// seats round the table, clockwise from Root: Root (bottom), then the left side, then the top
			check(objD.getSeatsClockwise().map(function(o_a) { return o_a.name; }).join(',') === 'Root,Ben,Anna', 'seats: clockwise from Root (Root, the left side, the top)', objD.getSeatsClockwise().map(function(o_a) { return o_a.name; }).join(','));
			// an application's name for a seat shows while it runs; the OS name stays beneath; names stack
			objD.setSeatName('u1', 'CPU 1', 'GAME');
			check(objWindow.document.getElementById('ge-label-u1').textContent.indexOf('CPU 1') === 0 && objD.getSeatName('u1') === 'CPU 1' && objD.getSeatOSName('u1') === 'Anna', 'seats: a game names a seat (its label shows it), the OS name stays beneath', objWindow.document.getElementById('ge-label-u1').textContent);
			objD.setSeatName('u1', 'Hero', 'STORY');
			objD.clearSeatNames('STORY');
			check(objD.getSeatName('u1') === 'CPU 1', 'seats: names stack - taking the newest away shows the one beneath', objD.getSeatName('u1'));
			objD.clearSeatNames('GAME');
			check(objD.getSeatName('u1') === 'Anna' && objWindow.document.getElementById('ge-label-u1').textContent.indexOf('Anna') === 0, 'seats: when the game goes, the seat shows its OS name again', objWindow.document.getElementById('ge-label-u1').textContent);

			check(objD.tableSetups.save('Class A') === true, 'setups: the table saved under a name', '');
			arrList = objD.tableSetups.list();
			check(arrList.length === 1 && arrList[0].name === 'Class A' && arrList[0].seats === 3, 'setups: listed with how many places', JSON.stringify(arrList));

			// the table changed: Anna gone, someone else on the right, Root renamed
			objD.users.splice(1, 1); objD.toporder.length = 0; objWindow.$('#ge-user-space-u1, #ge-label-u1').remove();
			objD.users.push({ id: 'u3', name: 'Cara', type: 'user', orientation: '<' }); objD.rightorder.push('u3'); objWindow.$('body').append('<div id="ge-user-space-u3"></div>');
			objD.users[0].name = 'Teacher';
			check(objD.tableSetups.use('Class A') === true, 'setups: use one', '');
			var objTop = seat(objD.toporder[0]);
			var objLeft = seat(objD.leftorder[0]);
			check(objD.users.length === 3 && objTop && objTop.name === 'Anna' && objTop.orientation === 'v' && objLeft && objLeft.name === 'Ben' && objLeft.orientation === '>' && objD.rightorder.length === 0, 'setups: the places come back as saved (side, position, name, orientation)', JSON.stringify(objD.users));
			check(objD.users[0].name === 'Root' && objD.bottomorder[0] === 'root1' && objWindow.document.getElementById('ge-user-space-u3') === null && objWindow.document.getElementById('ge-user-space-' + objD.toporder[0]) !== null, 'setups: Root keeps its place and name; the extra place goes, the saved ones get their spaces', '');

			check(objD.toporder[0] === 'u1' && objD.leftorder[0] === 'u2', 'setups: the seats come back with the ids they were saved with (so a game\'s human/CPU choice stays with them)', objD.toporder[0] + ', ' + objD.leftorder[0]);

			// a setup saved before seats kept ids: made the first time it's used, kept from then on
			var arrStored = JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-tablesetups'));
			arrStored.push({ name: 'Old one', seats: { top: [{ name: 'Dee', orientation: 'v' }], right: [], bottom: [{ root: true }], left: [] }, root: { name: 'Root', orientation: '^', tablePosition: 'End' } });
			objWindow.localStorage.setItem('cyborgshell-config-tablesetups', JSON.stringify(arrStored));
			objD.tableSetups.use('Old one');
			var strMade = objD.toporder[0];
			var objOld = JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-tablesetups')).filter(function(o_a) { return o_a.name === 'Old one'; })[0];
			objD.tableSetups.use('Class A');
			objD.tableSetups.use('Old one');
			check(objOld.seats.top[0].id === strMade && objD.toporder[0] === strMade, 'setups: one saved before seats kept ids gets them the first time, and keeps them', strMade + ' / ' + objOld.seats.top[0].id + ' / ' + objD.toporder[0]);
			objD.tableSetups.remove('Old one');
			objD.tableSetups.use('Class A');

			check(objD.tableSetups.rename('Class A', 'Class B') === true && objD.tableSetups.list()[0].name === 'Class B', 'setups: rename', '');

			// an arrangement's seats, for a game to play with - the table itself left as it is
			var intSeatsBefore = objD.users.length;
			var arrSeats = objD.tableSetups.seats('Class B');
			// the arrangements as saved at the table: 10 Participants, Default and 2 Participants
			var strSaved = objWindow.localStorage.getItem('cyborgshell-config-tablesetups');
			objWindow.localStorage.setItem('cyborgshell-config-tablesetups', g_fs.readFileSync(g_path.join(g_strRootDir, 'tests', 'fixtures', 'tablesetups-10.json'), 'utf8'));
			var arrTen = objD.tableSetups.seats('10 Participants');
			check(arrTen.map(function(o_a) { return o_a.name; }).join(',') === 'Root,P1,P2,P3,P4,P5,P6,P7,P8,P9' && arrTen.map(function(o_a) { return o_a.side; }).join(',') === 'bottom,bottom,left,left,top,top,top,right,right,bottom' && arrTen[0].tablePosition === 'Side',
				'setups: 10 Participants, as saved at the table, comes round clockwise from Root: P1 to P9 (Root at the Side)', arrTen.map(function(o_a) { return o_a.name + '@' + o_a.side; }).join(','));
			check(objD.tableSetups.seats('Default').map(function(o_a) { return o_a.name + '@' + o_a.side + '/' + o_a.tablePosition; }).join(',') === 'Root@bottom/Side', 'setups: Default is Root alone, at the Side', '');
			objWindow.localStorage.setItem('cyborgshell-config-tablesetups', strSaved);
			check(/tablePosition: 'Side'\t\/\/ at the long side/.test(strSource), 'desktop: Root starts at the Side (the usual screen is a monitor)', '');

			check(arrSeats && arrSeats.map(function(o_a) { return o_a.name + '@' + o_a.side; }).join(',') === 'Root@bottom,Ben@left,Anna@top' && arrSeats[0].id === 'root1' && arrSeats[0].type === 'root' && (arrSeats[2].index === 0) && (arrSeats[2].count === 1) && arrSeats[2].orientation === 'v' && objD.users.length === intSeatsBefore,
				'setups: an arrangement\'s seats, clockwise from Root (side, place, facing) - without touching the table', JSON.stringify(arrSeats));
			objD.tableSetups.save('Evening');
			check(objD.tableSetups.rename('Class B', 'Evening') === false, 'setups: renaming onto a name already used is refused', '');

			// the table kept across reloads: nothing saved until it's back (so a fresh desktop can't overwrite it)
			objWindow.saveCurrentTable();
			check(objWindow.localStorage.getItem('cyborgshell-config-tablecurrent') === null, 'reloads: nothing kept before the last table is back (a fresh desktop can\'t overwrite it)', '');
			objWindow.localStorage.setItem('cyborgshell-config-tablecurrent', JSON.stringify(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-tablesetups')).filter(function(o_a) { return o_a.name === 'Class B'; })[0]));
			// the desktop starting again: Root alone
			objD.users.splice(1, objD.users.length - 1); objD.toporder.length = 0; objD.leftorder.length = 0; objD.rightorder.length = 0; objD.bottomorder.length = 0; objD.bottomorder.push('root1');
			objWindow.restoreCurrentTable();
			check(objD.users.length === 3 && objD.toporder[0] === 'u1' && objD.leftorder[0] === 'u2', 'reloads: the desktop starts with the table it had (every seat, with its id)', objD.users.length + ' seats, top ' + objD.toporder[0] + ', left ' + objD.leftorder[0]);
			objD.users.filter(function(o_a) { return o_a.id === 'u1'; })[0].name = 'Annabel';
			objWindow.saveCurrentTable();
			check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-tablecurrent')).seats.top[0].name === 'Annabel', 'reloads: from then on each change is kept', objWindow.localStorage.getItem('cyborgshell-config-tablecurrent').substring(0, 120));
			objD.users.filter(function(o_a) { return o_a.id === 'u1'; })[0].name = 'Anna';

			// the Table Setup bar: choose, save (named on the keyboard), manage
			objWindow.createSetupBar(objWindow.$('#POP .ge-popcontainer'));
			var arrOptions = Array.prototype.map.call(objWindow.document.querySelectorAll('#POP .ge-setupselect option'), function(o_a) { return o_a.value; });
			check(arrOptions.indexOf('Class B') !== -1 && arrOptions.indexOf('Evening') !== -1, 'bar: the drop-down lists the saved setups', arrOptions.join(','));
			objD.tableSetups.save('10 Participants');
			objD.tableSetups.save('2 Participants');
			check(objD.tableSetups.list().map(function(o_a) { return o_a.name; }).join(',') === '2 Participants,10 Participants,Class B,Evening', 'setups: in name order, numbers as numbers (2 before 10)', objD.tableSetups.list().map(function(o_a) { return o_a.name; }).join(','));
			objD.tableSetups.remove('10 Participants');
			objD.tableSetups.remove('2 Participants');
			objD.users[0].name = 'Changed';
			objWindow.$('#POP .ge-setupselect').val('Class B').trigger('change');
			check(objD.users[0].name === 'Root', 'bar: choosing one puts it on the table', objD.users[0].name);
			objWindow.$('#POP .ge-setupsave').trigger('click');
			check(objWindow.__keyboards.length === 1 && /Name this table setup/.test(objWindow.__keyboards[0].prompt), 'bar: save asks for a name on the table\'s keyboard', '');
			objWindow.__keyboards[0].done('Saturday club');
			check(objD.tableSetups.list().some(function(o_a) { return o_a.name === 'Saturday club'; }) && objWindow.$('#POP .ge-setupselect').val() === 'Saturday club', 'bar: and saves it under that name', objWindow.$('#POP .ge-setupselect').val());
			objWindow.$('#POP .ge-setupmanage').trigger('click');
			check(objWindow.__opened.length === 1 && objWindow.__opened[0].form === 'TableSetupsForm', 'bar: \u2026 opens the saved setups lister', JSON.stringify(objWindow.__opened));

			// the lister form
			objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'tablesetupsform.js'), 'utf8') + '\nwindow.TableSetupsForm = TableSetupsForm;');
			objWindow.__closed = [];
			objWindow.__api = { toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); }, isFunction: function(f_a) { return typeof f_a === 'function'; },
				tableSetups: objD.tableSetups, openKeyboard: function(o_a) { objWindow.__keyboards.push(o_a); }, getOpener: function() { return { userID: 'root1' }; }, closeForm: function(s_a) { objWindow.__closed.push(s_a); } };
			objWindow.__api.listForm = require('./fixtures/listform-stub.js')(objWindow, objWindow.__api);
			objWindow.__lister = new objWindow.TableSetupsForm('T1', objWindow.__api, {});
			objWindow.__lister.Form_onLoad();
		},
		function()
		{
			var arrIDs = Array.prototype.map.call(objWindow.document.querySelectorAll('#T1 tr.ge-list-row[data-id]'), function(o_a) { return o_a.getAttribute('data-id'); }).filter(function(s_a) { return s_a; });

			check(arrIDs.length === 3 && arrIDs.indexOf('Saturday club') !== -1, 'lister: the saved setups in a lister form of their own', arrIDs.join(','));
			objWindow.$('#T1 tr.ge-list-row[data-id="Evening"]').trigger('click');
			objWindow.$('#T1 .ge-operation-rename').trigger('click');
			objWindow.__keyboards[objWindow.__keyboards.length - 1].done('Night');
			check(objD.tableSetups.list().some(function(o_a) { return o_a.name === 'Night'; }), 'lister: Rename (typed on the table\'s keyboard)', '');
		},
		function()
		{
			objWindow.$('#T1 tr.ge-list-row[data-id="Night"]').trigger('click');
			objWindow.$('#T1 .ge-operation-delete').trigger('click');
			check(!objD.tableSetups.list().some(function(o_a) { return o_a.name === 'Night'; }), 'lister: Delete', JSON.stringify(objD.tableSetups.list()));
		},
		function()
		{
			objD.users[0].name = 'Changed again';
			objWindow.$('#T1 tr.ge-list-row[data-id="Class B"]').trigger('click');
			objWindow.$('#T1 tr.ge-list-row[data-id="Class B"]').trigger('click');
			check(objD.users[0].name === 'Root' && objWindow.__closed.indexOf('T1') !== -1, 'lister: a double-tap puts it on the table and the lister closes', objD.users[0].name);
		}
	];
	setTimeout(step, 50);
})();
