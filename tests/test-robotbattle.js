// Robot Battle tests: the rules on their own, then Game Setup and the game by touch in a DOM (jsdom)
// usage: node test-robotbattle.js <shell checkout> <space dir holding the forms (home/desktop here)>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var g_vm = require('vm');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_strSpaceDir = process.argv[3];		// the bundle's application space (its forms and libraries)
var g_strGame = g_fs.readFileSync(g_path.join(g_strSpaceDir, 'robotbattleform.js'), 'utf8');
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

function baseRow(intC_a, intR_a)
{
	return [{ c: intC_a, r: intR_a }, { c: intC_a, r: intR_a + 1 }, { c: intC_a + 1, r: intR_a }, { c: intC_a + 1, r: intR_a + 1 }, { c: intC_a + 2, r: intR_a }, { c: intC_a + 2, r: intR_a + 1 }];
}

// a 16 x 10 board, player 0 at the bottom, player 1 at the top; terrain and drones cleared so each test sets its own
function createRules(strMode_a, intPlayers_a, blnRounds_a, intStrength_a)
{
	var objContext = { Math: Math };
	var arrPlayers = [
		{ id: 'a', name: 'Anna', colour: '#ff0', edge: 'bottom', base: baseRow(6, 7) },
		{ id: 'b', name: 'Ben', colour: '#0ff', edge: 'top', base: baseRow(6, 1) },
		{ id: 'c', name: 'Cat', colour: '#f0f', edge: 'left', base: [{ c: 1, r: 4 }, { c: 2, r: 4 }, { c: 1, r: 5 }, { c: 2, r: 5 }, { c: 1, r: 6 }, { c: 2, r: 6 }] }
	];
	var objRules = null;
	var objState = null;
	var intR = 0;
	var intC = 0;

	g_vm.createContext(objContext);
	g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
	objRules = new objContext.RobotBattleRules({ cols: 16, rows: 10, mode: strMode_a, seed: 42, players: arrPlayers.slice(0, intPlayers_a || 2), rounds: (blnRounds_a === true), strength: intStrength_a });
	objState = objRules.getState();
	for (intR = 0; intR < objState.rows; intR++)
	{
		for (intC = 0; intC < objState.cols; intC++)
		{
			objState.terrain[intR][intC] = 0;
		}
	}
	objState.drones.length = 0;
	objState.pickups.length = 0;

	return objRules;
}

function place(objRules_a, intPlayer_a, intRobot_a, intC_a, intR_a)
{
	var objRobot = objRules_a.getState().players[intPlayer_a].robots[intRobot_a];

	objRobot.onField = true;
	objRobot.c = intC_a;
	objRobot.r = intR_a;

	return objRobot;
}

console.log('Robot Battle');

// ---- robot strength: how many hits a robot takes, 3 to 30 (3 as before)
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objStrong = createRules('defeat', 2, false, 10).getState().players[0].robots[0];

	check(objStrong.hp === 10 && objStrong.maxhp === 10 && createRules('defeat', 2).getState().players[0].robots[0].hp === 3 && createRules('defeat', 2, false, 99).getState().players[0].robots[0].hp === 30 && createRules('defeat', 2, false, 1).getState().players[0].robots[0].hp === 3,
		'strength: robots take as many hits as set (10 here), 3 to start with, never more than 30 or fewer than 3', objStrong.hp + '/' + objStrong.maxhp);
})();

// ---- round based: everyone plays at once, attacks fire together (in a random order) when everyone has ended
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createRules('defeat', 3, true);
	var objState = objRules.getState();
	var objResult = null;
	var arrEvents = [];
	var objTarget = null;
	var arrCats = null;
	var intNpcSteps = 0;

	check(objState.rounds && objRules.canAct(0) && objRules.canAct(1) && objRules.canAct(2), 'rounds: everyone may act at once', '');
	check(objRules.deploy(0, objRules.deployCells(0)[0].c, objRules.deployCells(0)[0].r).ok && objRules.deploy(1, objRules.deployCells(1)[0].c, objRules.deployCells(1)[0].r).ok, 'rounds: two players bring out robots in the same round', '');

	// two attackers on one target that one shot destroys
	objRules = createRules('defeat', 3, true);
	objState = objRules.getState();
	place(objRules, 0, 0, 5, 5);
	objTarget = place(objRules, 1, 0, 5, 7);
	objTarget.hp = 1;
	place(objRules, 2, 0, 7, 7);
	objResult = objRules.attack('p0r1', 'blaster', 5, 7);
	check(objResult.ok && (objResult.events[0].type === 'aimed') && (objTarget.hp === 1) && (objState.pending.length === 1), 'rounds: an attack is aimed, not fired (nothing hit yet)', JSON.stringify(objResult.events));
	objRules.attack('p2r1', 'blaster', 5, 7);
	check(objRules.endRound(0).ok && !objRules.canAct(0) && objRules.canAct(1) && (objState.pending.length === 2), 'rounds: ending the round one at a time (the rest still play; nothing fires yet)', '');
	arrEvents = objRules.endRound(1).events.concat(objRules.endRound(2).events);
	check(arrEvents.filter(function(o_a) { return o_a.type === 'fight'; }).length === 1 && arrEvents.filter(function(o_a) { return o_a.type === 'attack'; }).length === 2 && objTarget.destroyed && arrEvents.filter(function(o_a) { return (o_a.type === 'destroyed') && (o_a.robot === 'p1r1'); }).length === 1,
		'rounds: when everyone has ended, both attacks fire - the target is destroyed once', JSON.stringify(arrEvents.map(function(o_a) { return o_a.type; })));
	check(((objState.players[0].points > 0) ? 1 : 0) + ((objState.players[2].points > 0) ? 1 : 0) === 1, 'rounds: only whoever fired first scores (the second hits an empty square)', objState.players[0].points + ' / ' + objState.players[2].points);
	check(objRules.canAct(0) && objRules.canAct(1) && objRules.canAct(2) && (objState.round === 2) && (objState.pending.length === 0) && !objState.players[0].robots[0].attacked, 'rounds: then a new round - everyone plays again, nothing left aimed', 'round ' + objState.round);

	// two that can each destroy the other: whoever fires first wins, the other never fires
	objRules = createRules('defeat', 2, true);
	place(objRules, 0, 0, 5, 5).hp = 1;
	place(objRules, 1, 0, 5, 7).hp = 1;
	objRules.attack('p0r1', 'blaster', 5, 7);
	objRules.attack('p1r1', 'blaster', 5, 5);
	objRules.endRound(0);
	arrEvents = objRules.endRound(1).events;
	check(arrEvents.filter(function(o_a) { return o_a.type === 'attack'; }).length === 1 && arrEvents.filter(function(o_a) { return o_a.type === 'fizzled'; }).length === 1 && arrEvents.filter(function(o_a) { return o_a.type === 'destroyed'; }).length === 1,
		'rounds: a robot destroyed first never fires ("gone before it can fire")', JSON.stringify(arrEvents.map(function(o_a) { return o_a.type; })));

	// computer players play their round and end it themselves
	objRules = createRules('defeat', 2, true);
	objState = objRules.getState();
	objState.players[1].npc = true;
	while (objRules.canAct(1) && (intNpcSteps < 50))
	{
		objRules.playAction(1);
		intNpcSteps++;
	}
	check(objState.players[1].roundDone && objRules.canAct(0) && (intNpcSteps < 50), 'rounds: a computer player plays its round and ends it (the human still to play)', intNpcSteps + ' steps');
})();

// ---- the rules
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createRules('defeat');
	var objState = objRules.getState();
	var objFresh = null;
	var objResult = null;
	var objRobot = null;
	var objEnemy = null;
	var arrCells = null;
	var intI = 0;

	// setup
	check(objState.players.length === 2 && objState.players[0].robots.length === 6 && objRules.countRobots(objState.players[0], 'reserve') === 6, 'rules: 2 players, 6 robots each, all in reserve to start', '');
	objFresh = (function()
	{
		var objContext = { Math: Math };
		g_vm.createContext(objContext);
		g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
		return new objContext.RobotBattleRules({ cols: 16, rows: 10, mode: 'flag', seed: 7, players: [{ id: 'a', name: 'A', colour: '#f00', base: baseRow(6, 7) }, { id: 'b', name: 'B', colour: '#00f', base: baseRow(6, 1) }] }).getState();
	})();
	check(objFresh.flags.length === 2 && objFresh.flags[0].home.c >= 6 && objFresh.flags[0].home.c <= 8 && objFresh.drones.length >= 3 && objFresh.pickups.length > 0, 'rules: capture the flag puts a flag in each base, drones and pickups on the board', JSON.stringify({ flags: objFresh.flags.length, drones: objFresh.drones.length, pickups: objFresh.pickups.length }));

	// bringing robots out
	check(objRules.canDeploy(0) && !objRules.canDeploy(1), 'deploy: only the player whose turn it is brings robots out', '');
	arrCells = objRules.deployCells(0);
	check(arrCells.length > 6 && arrCells.every(function(o_a) { return o_a.r >= 5; }), 'deploy: from the base to squares up to 2 beyond it', arrCells.length + ' squares');
	check(!objRules.deploy(0, 6, 2).ok, 'deploy: not to a square far from the base', '');
	objResult = objRules.deploy(0, 7, 6);
	check(objResult.ok && objRules.countRobots(objState.players[0], 'field') === 1, 'deploy: drag from your base to a square: a robot comes out', JSON.stringify(objResult.events));
	check(!objRules.deploy(0, 8, 6).ok, 'deploy: one a turn, and only 1 on the field at the start', '');

	objState.players[0].turns = 2;
	check(objRules.allowedOnField(0) === 2, 'deploy: after 2 turns a second robot may come out', objRules.allowedOnField(0));
	objState.players[0].turns = 40;
	check(objRules.allowedOnField(0) === 5, 'deploy: never more than 5 on the field', objRules.allowedOnField(0));
	objState.players[0].turns = 0;

	// moving
	objRobot = objState.players[0].robots[0];
	objRobot.moved = false;
	objState.terrain[5][7] = 1;
	arrCells = objRules.moveCells(objRobot.id);
	check(arrCells.length > 0 && arrCells.every(function(o_a) { return Math.max(Math.abs(o_a.c - 7), Math.abs(o_a.r - 6)) <= 3; }) && !arrCells.some(function(o_a) { return o_a.c === 7 && o_a.r === 5; }), 'move: up to 3 squares, never onto rock', arrCells.length + ' squares');
	objResult = objRules.move(objRobot.id, 7, 3);
	check(objResult.ok && objRobot.c === 7 && objRobot.r === 3, 'move: drag the robot to a square in reach', JSON.stringify(objResult.events));
	check(!objRules.move(objRobot.id, 7, 2).ok, 'move: once a turn', '');
	objState.terrain[5][7] = 0;

	// attacks
	objEnemy = place(objRules, 1, 0, 7, 2);
	check(objRules.attackOptions(objRobot.id).length === 3, 'attack: next to an enemy, all three attacks reach it', JSON.stringify(objRules.attackOptions(objRobot.id).map(function(o_a) { return o_a.attack; })));
	objEnemy.r = 0;
	check(objRules.attackOptions(objRobot.id).map(function(o_a) { return o_a.attack; }).join(',') === 'blaster,missile', 'attack: 3 squares away, Strike no longer reaches', JSON.stringify(objRules.attackOptions(objRobot.id).map(function(o_a) { return o_a.attack; })));
	objResult = objRules.attack(objRobot.id, 'missile', 7, 0);
	check(objResult.ok && objEnemy.hp === 1 && objRobot.ammo === 1, 'attack: a missile does 2 damage and uses ammo', 'hp ' + objEnemy.hp + ', ammo ' + objRobot.ammo);
	check(!objRules.attack(objRobot.id, 'blaster', 7, 0).ok, 'attack: once a turn per robot', '');

	objRobot.attacked = false;
	objResult = objRules.attack(objRobot.id, 'blaster', 7, 0);
	check(objResult.ok && objEnemy.destroyed && !objEnemy.onField && objState.scrap.length === 1 && objState.players[0].points === 3 && objResult.events.some(function(o_a) { return o_a.type === 'destroyed'; }),
		'destroyed: off the field, scrap left behind, 3 points to the attacker', JSON.stringify(objResult.events));

	// pickups and scrap
	objRobot.moved = false;
	objState.pickups.push({ c: 7, r: 1, type: 'range' });
	objRules.move(objRobot.id, 7, 1);
	check(objRobot.rangeBonus === 1, 'pickup: moving onto it collects it (range +1)', objRobot.rangeBonus);
	objRobot.moved = false;
	objRules.move(objRobot.id, 7, 0);
	check(objState.scrap.length === 0 && objState.players[0].points === 4, 'scrap: moving onto it is worth a point', objState.players[0].points);
	objRobot.moved = false;
	objState.pickups.push({ c: 8, r: 0, type: 'revive' });
	objRules.move(objRobot.id, 8, 0);
	objState.pickups.push({ c: 9, r: 0, type: 'health' });
	objRobot.hp = 1;
	objRobot.moved = false;
	objRules.move(objRobot.id, 9, 0);
	check(objRobot.hp === 3, 'pickup: health', objRobot.hp);

	// turns and drones
	objResult = objRules.endTurn();
	check(objState.current === 1 && objResult.events.some(function(o_a) { return o_a.type === 'turn' && o_a.player === 1; }), 'turns: End turn passes to the next player', JSON.stringify(objResult.events));
	place(objRules, 1, 1, 12, 5);
	objState.drones.push({ id: 'dx', c: 14, r: 5, hp: 2, maxhp: 2 });
	objResult = objRules.endTurn();
	check(objState.round === 2 && objResult.events.some(function(o_a) { return o_a.type === 'dronemoved'; }) && objResult.events.some(function(o_a) { return o_a.type === 'hit' && o_a.attacker === -1; }),
		'drones: after the round they close in and strike', JSON.stringify(objResult.events));

	// winner: defeat all
	for (intI = 0; intI < 6; intI++)
	{
		objState.players[1].robots[intI].destroyed = true;
		objState.players[1].robots[intI].onField = false;
	}
	objRules.endTurn();
	check(objState.winner && objState.winner.players.join(',') === '0', 'defeat all: the last player with robots wins', JSON.stringify(objState.winner));
})();

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createRules('teams', 3);
	var objState = objRules.getState();
	var objA = place(objRules, 0, 0, 7, 5);
	var objFriend = place(objRules, 2, 0, 7, 4);
	var objFoe = place(objRules, 1, 0, 8, 5);
	var intI = 0;

	objState.players[2].team = 1;
	objState.players[0].team = 1;
	objState.players[1].team = 2;
	check(objRules.attackTargets(objA.id, 'strike').length === 1 && objRules.attackTargets(objA.id, 'strike')[0].c === 8, 'team play: teammates can\'t be attacked, the other team can', JSON.stringify(objRules.attackTargets(objA.id, 'strike')));
	for (intI = 0; intI < 6; intI++)
	{
		objState.players[1].robots[intI].destroyed = true;
		objState.players[1].robots[intI].onField = false;
	}
	objRules.endTurn();
	check(objState.winner && objState.winner.team === 1 && objState.winner.players.length === 2, 'team play: the last team standing wins together', JSON.stringify(objState.winner));
})();

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createRules('flag');
	var objState = objRules.getState();
	var objRobot = place(objRules, 0, 0, 7, 4);
	var objResult = null;
	var objFlag = objState.flags[1];

	objFlag.c = 7;
	objFlag.r = 3;
	objResult = objRules.move(objRobot.id, 7, 3);
	check(objRobot.carrying === 1 && objFlag.carrier === objRobot.id, 'flag: moving onto an enemy flag picks it up', JSON.stringify(objResult.events));
	objRobot.moved = false;
	objRobot.c = 7;
	objRobot.r = 5;
	objRobot.moved = false;
	objResult = objRules.move(objRobot.id, 7, 7);
	check(objState.players[0].captures === 1 && objRobot.carrying === -1 && objFlag.c === objFlag.home.c && objState.players[0].points === 3, 'flag: carried back into your base it scores, the flag goes home', JSON.stringify(objResult.events));

	objFlag.c = 7;
	objFlag.r = 6;
	objRobot.c = 7;
	objRobot.r = 5;
	objRobot.moved = false;
	objRules.move(objRobot.id, 7, 6);
	objState.current = 1;
	place(objRules, 1, 0, 7, 5).moved = true;
	objRobot.hp = 1;
	objResult = objRules.attack('p1r1', 'strike', objRobot.c, objRobot.r);
	check(objFlag.carrier === '' && objFlag.c === 7 && objFlag.r === 6 && objResult.events.some(function(o_a) { return o_a.type === 'flagdropped'; }), 'flag: when the carrier is destroyed the flag drops where it fell', JSON.stringify(objResult.events));
	objState.players[0].captures = 2;
	objRules.endTurn();
	check(objState.winner && objState.winner.players.join(',') === '0' && objState.winner.reason === 'flags', 'flag: 2 captures win', JSON.stringify(objState.winner));
})();


// ---- the energy rules
function createEnergyRules(strMode_a, intPlayers_a)
{
	var objContext = { Math: Math };
	var arrPlayers = [
		{ id: 'a', name: 'Anna', colour: '#ff0', edge: 'bottom', base: baseRow(6, 7) },
		{ id: 'b', name: 'Ben', colour: '#0ff', edge: 'top', base: baseRow(6, 1) },
		{ id: 'c', name: 'Cat', colour: '#f0f', edge: 'left', base: [{ c: 1, r: 4 }, { c: 2, r: 4 }, { c: 1, r: 5 }, { c: 2, r: 5 }, { c: 1, r: 6 }, { c: 2, r: 6 }] }
	];
	var objRules = null;
	var objState = null;
	var intR = 0;
	var intC = 0;

	g_vm.createContext(objContext);
	g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
	objRules = new objContext.RobotBattleRules({ cols: 16, rows: 10, mode: strMode_a || 'defeat', seed: 42, energy: true, players: arrPlayers.slice(0, intPlayers_a || 2) });
	objState = objRules.getState();
	for (intR = 0; intR < objState.rows; intR++)
	{
		for (intC = 0; intC < objState.cols; intC++)
		{
			objState.terrain[intR][intC] = 0;
		}
	}
	objState.drones.length = 0;
	objState.pickups.length = 0;

	return objRules;
}

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createEnergyRules();
	var objState = objRules.getState();
	var objMine = null;
	var objFoe = null;
	var objFoe2 = null;
	var objMate = null;
	var arrOptions = null;
	var objResult = null;
	var objClassic = createRules('defeat');
	var intHP = 0;

	console.log('Robot Battle: energy rules');
	check(objState.energy === true && objState.stockpiles.length === 1 && objState.stockpiles[0].nukes === 3 && objState.players[0].robots[0].energy === 10 && objState.players[0].robots[0].nukes === 0,
		'energy: robots start with 10 energy, a nuke stockpile (3) in the middle', JSON.stringify(objState.stockpiles));
	place(objClassic, 0, 0, 5, 5);
	place(objClassic, 1, 0, 6, 5);
	check(objClassic.getState().stockpiles.length === 0 && objClassic.attackOptions('p0r1').every(function(o_a) { return ['strike', 'blaster', 'missile'].indexOf(o_a.attack) !== -1; }) && !objClassic.canCloak('p0r1'),
		'classic rules: no stockpiles, no new weapons, no cloaking', JSON.stringify(objClassic.attackOptions('p0r1').map(function(o_a) { return o_a.attack; })));
	objState.stockpiles.length = 0;

	// moving costs a square each
	objMine = place(objRules, 0, 0, 3, 5);
	objRules.move('p0r1', 6, 5);
	check(objMine.energy === 7 && objMine.c === 6, 'energy: moving costs 1 a square (3 squares: 10 to 7)', 'energy ' + objMine.energy);
	objMine.moved = false;
	objMine.energy = 2;
	check(objRules.moveCells('p0r1').every(function(o_a) { return Math.max(Math.abs(o_a.c - 6), Math.abs(o_a.r - 5)) <= 2; }), 'energy: with 2 left it can only go 2', '');
	objMine.energy = 0;
	objFoe = place(objRules, 1, 0, 7, 5);
	arrOptions = objRules.attackOptions('p0r1').map(function(o_a) { return o_a.attack; });
	check(objRules.moveCells('p0r1').length === 0 && arrOptions.indexOf('strike') !== -1 && arrOptions.indexOf('missile') !== -1 && arrOptions.indexOf('laser') === -1 && arrOptions.indexOf('blaster') === -1,
		'energy: at 0 it can\'t move, but Strike and Missile still work (not the energy weapons)', JSON.stringify(arrOptions));

	// recharge: +3 after acting, +6 for waiting it out, cells +5
	objMine.energy = 2;
	objMine.moved = true;
	objMate = place(objRules, 0, 1, 2, 2);
	objMate.energy = 2;
	objRules.endTurn();
	check(objMine.energy === 5 && objMate.energy === 8, 'energy: back +3 after acting, +6 for waiting it out', objMine.energy + ' / ' + objMate.energy);
	objRules.endTurn();
	objState.pickups.push({ c: 3, r: 2, type: 'cell' });
	objRules.move('p0r2', 3, 2);
	check(objMate.energy === 10, 'energy: a cell gives +5 (up to 10)', 'energy ' + objMate.energy);

	// laser: straight lines only, stopped by rock
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objMine = place(objRules, 0, 0, 2, 5);
	objFoe = place(objRules, 1, 0, 7, 5);
	objFoe2 = place(objRules, 1, 1, 5, 7);
	check(objRules.attackTargets('p0r1', 'laser').length === 1 && objRules.attackTargets('p0r1', 'laser')[0].c === 7, 'laser: range 6 in straight lines only (the robot off the line is not a target)', JSON.stringify(objRules.attackTargets('p0r1', 'laser')));
	objState.terrain[5][4] = 1;
	check(objRules.attackTargets('p0r1', 'laser').length === 0, 'laser: rock in the way stops it', '');
	objState.terrain[5][4] = 0;
	objResult = objRules.attack('p0r1', 'laser', 7, 5);
	check(objResult.ok && objFoe.hp === 1 && objMine.energy === 7, 'laser: 2 damage for 3 energy', 'hp ' + objFoe.hp + ', energy ' + objMine.energy);

	// tesla: every enemy within 2, cloaked ones too
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objMine = place(objRules, 0, 0, 7, 5);
	objFoe = place(objRules, 1, 0, 8, 5);
	objFoe2 = place(objRules, 1, 1, 6, 7);
	objFoe2.cloak = 2;
	objState.drones.push({ id: 'dt', c: 9, r: 4, hp: 2, maxhp: 2 });
	objResult = objRules.attack('p0r1', 'tesla', 8, 5);
	check(objResult.ok && objFoe.hp === 2 && objFoe2.hp === 2 && objState.drones[0].hp === 1 && objMine.energy === 6, 'tesla: 1 damage to every enemy within 2 (cloaked one and drone too), 4 energy', objFoe.hp + ' ' + objFoe2.hp + ' ' + objState.drones[0].hp);

	// nukes: from a stockpile, one at a time; splash hits your own too
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objState.stockpiles.push({ c: 5, r: 5, nukes: 3 });
	objMine = place(objRules, 0, 0, 4, 5);
	objRules.move('p0r1', 5, 5);
	check(objMine.nukes === 1 && objState.stockpiles[0].nukes === 2, 'nuke: moving onto a stockpile takes one (one at a time)', objMine.nukes + ' / ' + objState.stockpiles[0].nukes);
	objMine.moved = false;
	objFoe = place(objRules, 1, 0, 9, 5);
	objFoe2 = place(objRules, 1, 1, 10, 6);
	objMate = place(objRules, 0, 1, 8, 4);
	objResult = objRules.attack('p0r1', 'nuke', 9, 5);
	check(objResult.ok && objFoe.destroyed && objFoe2.hp === 1 && objMate.hp === 1 && objMine.hp === 3 && objMine.nukes === 0 && objResult.events.some(function(o_a) { return o_a.type === 'nukeblast'; }),
		'nuke: 4 to the target, 2 to everything within 2 - your own robots too', 'mate hp ' + objMate.hp + ', foe2 hp ' + objFoe2.hp);

	// a destroyed carrier: its nuke goes off where it stood
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objMine = place(objRules, 0, 0, 4, 5);
	objFoe = place(objRules, 1, 0, 5, 5);
	objFoe.hp = 1;
	objFoe.nukes = 1;
	objFoe2 = place(objRules, 1, 1, 6, 6);
	objResult = objRules.attack('p0r1', 'strike', 5, 5);
	check(objFoe.destroyed && objMine.hp === 1 && objFoe2.hp === 1 && objResult.events.some(function(o_a) { return (o_a.type === 'nukeblast') && o_a.carried; }),
		'nuke: destroy a carrier and its nuke goes off where it stood (everyone round it takes 2)', 'attacker hp ' + objMine.hp);

	// cloaking
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objMine = place(objRules, 0, 0, 7, 5);
	objMine.energy = 9;
	objMate = place(objRules, 0, 1, 5, 3);
	objResult = objRules.cloak('p0r1');
	check(objResult.ok && objMine.cloak > 0 && objMine.energy === 6, 'cloak: costs a quarter of its energy (9: 3)', 'energy ' + objMine.energy);
	objRules.endTurn();
	objFoe = place(objRules, 1, 0, 8, 5);
	check(objRules.attackTargets('p1r1', 'strike').length === 0 && objRules.attackTargets('p1r1', 'missile').length === 1, 'cloak: it can\'t be targeted (only the other, visible robot can)', JSON.stringify(objRules.attackTargets('p1r1', 'missile')));
	objState.drones.push({ id: 'dc', c: 7, r: 6, hp: 2, maxhp: 2 });
	objResult = objRules.endTurn();
	check(!objResult.events.some(function(o_a) { return (o_a.type === 'dronestrike') && (o_a.c === 7) && (o_a.r === 5); }), 'cloak: drones ignore it', JSON.stringify(objResult.events.filter(function(o_a) { return o_a.type === 'dronestrike'; })));
	check(objMine.cloak > 0, 'cloak: it lasts through the others\' turns', 'cloak ' + objMine.cloak);
	objState.drones.length = 0;
	intHP = objFoe.hp;
	objRules.attack('p0r1', 'strike', 8, 5);
	check(objMine.cloak === 0 && objFoe.hp < intHP, 'cloak: attacking ends it', 'cloak ' + objMine.cloak);
	objMine.cloak = 2;
	objRules.endTurn();
	objRules.endTurn();
	check(objMine.cloak > 0, 'cloak: still on through the other side\'s turn', 'cloak ' + objMine.cloak);
	objRules.endTurn();
	check(objMine.cloak === 0, 'cloak: it wears off when its owner\'s next turn ends', 'cloak ' + objMine.cloak);

	// pillage
	objRules = createEnergyRules();
	objState = objRules.getState();
	objState.stockpiles.length = 0;
	objMine = place(objRules, 0, 0, 4, 5);
	objFoe = place(objRules, 1, 0, 5, 5);
	objFoe.hp = 1;
	objFoe.ammo = 3;
	objFoe.energy = 8;
	objRules.attack('p0r1', 'strike', 5, 5);
	check(objState.scrap.length === 1 && objState.scrap[0].loot.ammo === 1 && objState.scrap[0].loot.energy === 4, 'pillage: the wreck holds a missile and half its energy', JSON.stringify(objState.scrap[0]));
	objMine.energy = 3;
	objMine.ammo = 0;
	objResult = objRules.move('p0r1', 5, 5);
	check(objMine.ammo === 1 && objMine.energy === 6 && objResult.events.some(function(o_a) { return o_a.type === 'pillaged'; }), 'pillage: moving onto it takes the lot (the missile, the energy: 3 - 1 to move + 4)', 'ammo ' + objMine.ammo + ', energy ' + objMine.energy);

	// computer players under the energy rules play games out
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var arrModes = ['defeat', 'teams', 'flag'];
		var intM = 0;
		var intSeed = 0;
		var objContext = null;
		var objGame = null;
		var objGameState = null;
		var intSteps = 0;
		var strStuck = '';

		for (intM = 0; intM < arrModes.length; intM++)
		{
			for (intSeed = 1; intSeed <= 3; intSeed++)
			{
				objContext = { Math: Math };
				g_vm.createContext(objContext);
				g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
				objGame = new objContext.RobotBattleRules({ cols: 30, rows: 17, mode: arrModes[intM], seed: intSeed * 977, energy: true, players: [
					{ id: 'a', name: 'A', colour: '#f00', npc: true, base: baseRow(13, 15) },
					{ id: 'b', name: 'B', colour: '#00f', npc: true, base: baseRow(13, 0) },
					{ id: 'c', name: 'C', colour: '#0f0', npc: true, base: [{ c: 0, r: 7 }, { c: 1, r: 7 }, { c: 0, r: 8 }, { c: 1, r: 8 }, { c: 0, r: 9 }, { c: 1, r: 9 }] }] });
				objGameState = objGame.getState();
				intSteps = 0;
				while ((objGameState.winner === null) && (intSteps < 8000))
				{
					objGame.playAction(objGameState.current);
					intSteps++;
				}
				if (objGameState.winner === null)
				{
					strStuck += arrModes[intM] + ' seed ' + intSeed + '; ';
				}
			}
		}
		check(strStuck === '', 'energy CPU: games of computers alone play out to a winner in every mode', strStuck);
	})();
})();

// ---- computer players (the rules)
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objRules = createRules('defeat');
	var objState = objRules.getState();
	var objAction = null;
	var objMine = null;
	var objFoe = null;
	var intSteps = 0;
	var arrModes = ['defeat', 'teams', 'flag'];
	var intM = 0;
	var intSeed = 0;
	var blnAllFinished = true;
	var strStuck = '';
	var objContext = null;
	var objGame = null;
	var objGameState = null;

	objAction = objRules.chooseAction(0);
	check(objAction.type === 'deploy' && objRules.deploy(0, objAction.c, objAction.r).ok, 'CPU: brings a robot out first', JSON.stringify(objAction));

	objMine = objState.players[0].robots[0];
	objMine.moved = false;
	objState.drones.push({ id: 'd1', c: objMine.c + 1, r: objMine.r, hp: 2, maxhp: 2 });
	objFoe = place(objRules, 1, 0, objMine.c - 1, objMine.r);
	objFoe.hp = 3;
	objAction = objRules.chooseAction(0);
	check(objAction.type === 'attack' && objAction.attack === 'strike' && objAction.c === objMine.c + 1, 'CPU: takes the kill (Strike on the 2 hp drone, not the 3 hp robot)', JSON.stringify(objAction));
	objFoe.hp = 2;
	objAction = objRules.chooseAction(0);
	check(objAction.type === 'attack' && objAction.attack === 'strike' && objAction.c === objMine.c - 1, 'CPU: with two kills on offer, the robot first', JSON.stringify(objAction));
	objRules.attack(objAction.robot, objAction.attack, objAction.c, objAction.r);

	objState.drones.length = 0;
	objFoe = place(objRules, 1, 1, 7, 0);
	objAction = objRules.chooseAction(0);
	check(objAction.type === 'move' && Math.max(Math.abs(objAction.c - 7), Math.abs(objAction.r)) < Math.max(Math.abs(objMine.c - 7), Math.abs(objMine.r)), 'CPU: closes in on the nearest enemy', JSON.stringify(objAction) + ' from ' + objMine.c + ',' + objMine.r);
	objRules.move(objAction.robot, objAction.c, objAction.r);
	check(objRules.chooseAction(0).type === 'end', 'CPU: ends its turn when it has nothing left to do', JSON.stringify(objRules.chooseAction(0)));

	objRules = createRules('teams', 3);
	objState = objRules.getState();
	objState.players[0].team = 1; objState.players[2].team = 1; objState.players[1].team = 2;
	objMine = place(objRules, 0, 0, 7, 5);
	place(objRules, 2, 0, 7, 4);
	objState.players[0].turns = 0; objState.players[0].deployedThisTurn = true;
	objAction = objRules.chooseAction(0);
	check(objAction.type !== 'attack', 'CPU: never attacks a teammate', JSON.stringify(objAction));

	objRules = createRules('flag');
	objState = objRules.getState();
	objMine = place(objRules, 0, 0, 7, 3);
	objMine.carrying = 1;
	objState.flags[1].carrier = objMine.id;
	objState.players[0].deployedThisTurn = true;
	objAction = objRules.chooseAction(0);
	check(objAction.type === 'move' && objAction.r > 3, 'CPU: carrying a flag, it heads home', JSON.stringify(objAction));

	// robots each: the game's choice, 1 - 99 (6 if it made none or nonsense)
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		function robotsWith(varRobots_a)
		{
			var objContext = { Math: Math };
			var objGame = null;

			g_vm.createContext(objContext);
			g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
			objGame = new objContext.RobotBattleRules({ cols: 18, rows: 10, mode: 'defeat', seed: 5, robots: varRobots_a, players: [{ id: 'a', name: 'A', colour: '#f00', base: baseRow(7, 8) }, { id: 'b', name: 'B', colour: '#00f', base: baseRow(7, 0) }] });
			return objGame;
		}
		var objGame99 = robotsWith(99);
		var objGame1 = robotsWith(1);

		objGame1.getState().players[0].turns = 10;
		check(objGame99.getState().players[0].robots.length === 99 && objGame99.getState().players[1].robots.length === 99 && objGame1.getState().players[0].robots.length === 1 && objGame1.allowedOnField(0) === 1,
			'rules: robots each as chosen (99 each; with 1, only 1 can be on the field)', objGame99.getState().players[0].robots.length + ' / ' + objGame1.allowedOnField(0));
		check(robotsWith(150).getState().players[0].robots.length === 99 && robotsWith('abc').getState().players[0].robots.length === 6 && robotsWith(0).getState().players[0].robots.length === 6 && robotsWith(undefined).getState().players[0].robots.length === 6,
			'rules: over 99 is 99; nonsense, 0 or none is 6', '');
	})();

	// the rules say which drone strikes whom (for the picture)
	objRules = createRules('defeat');
	objState = objRules.getState();
	objMine = place(objRules, 0, 0, 7, 5);
	objState.drones.length = 0;
	objState.drones.push({ id: 'dz', c: 8, r: 5, hp: 2, maxhp: 2 });
	objRules.endTurn();
	objAction = objRules.endTurn();
	check(objAction.events.some(function(o_a) { return (o_a.type === 'dronestrike') && (o_a.fromc === 8) && (o_a.c === 7); }), 'rules: a drone striking says from where to whom (for its zap)', JSON.stringify(objAction.events.map(function(o_a) { return o_a.type; })));

	// whole games, computer against computer
	for (intM = 0; intM < arrModes.length; intM++)
	{
		for (intSeed = 1; intSeed <= 3; intSeed++)
		{
			objContext = { Math: Math };
			g_vm.createContext(objContext);
			g_vm.runInContext(g_strGame + '\nthis.RobotBattleRules = RobotBattleRules;', objContext);
			objGame = new objContext.RobotBattleRules({ cols: 18, rows: 10, mode: arrModes[intM], seed: intSeed * 977, players: [
				{ id: 'a', name: 'A', colour: '#f00', npc: true, base: baseRow(7, 8) },
				{ id: 'b', name: 'B', colour: '#00f', npc: true, base: baseRow(7, 0) },
				{ id: 'c', name: 'C', colour: '#0f0', npc: true, base: [{ c: 0, r: 4 }, { c: 1, r: 4 }, { c: 0, r: 5 }, { c: 1, r: 5 }, { c: 0, r: 6 }, { c: 1, r: 6 }] }] });
			objGameState = objGame.getState();
			intSteps = 0;
			while ((objGameState.winner === null) && (intSteps < 6000))
			{
				objGame.playAction(objGameState.current);
				intSteps++;
			}
			if (objGameState.winner === null)
			{
				blnAllFinished = false;
				strStuck += arrModes[intM] + ' seed ' + intSeed + '; ';
			}
		}
	}
	check(blnAllFinished, 'CPU: games of computers alone play out to a winner in every mode', strStuck);
})();

// ---- in a page

function createWindow()
{
	var objDOM = new JSDOM('<!DOCTYPE html><html><body><div id="space-anna"></div><div id="space-ben"></div><div id="ge-clidesktop">' +
		'<div id="F1"><div class="ge-formbody"></div></div><div id="F2"><div class="ge-formbody"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' });
	var objWindow = objDOM.window;

	objWindow.HTMLCanvasElement.prototype.getContext = function() { return null; };	// no drawing here; the game checks for a context
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	Object.defineProperty(objWindow.screen, 'width', { value: 1920, configurable: true });
	Object.defineProperty(objWindow.screen, 'height', { value: 1080, configurable: true });
	setRect(objWindow.document.getElementById('space-anna'), 312, 718, 400, 50);
	setRect(objWindow.document.getElementById('space-ben'), 312, 0, 400, 50);

	return objWindow;
}

function setRect(objElement_a, intLeft_a, intTop_a, intWidth_a, intHeight_a)
{
	objElement_a.getBoundingClientRect = function()
	{
		return { left: intLeft_a, top: intTop_a, width: intWidth_a, height: intHeight_a, right: intLeft_a + intWidth_a, bottom: intTop_a + intHeight_a };
	};
}

function pointer(objWindow_a, objTarget_a, strType_a, intID_a, intX_a, intY_a, strPointerType_a)
{
	var objEvent = new objWindow_a.Event(strType_a, { bubbles: true, cancelable: true });
	objEvent.pointerId = intID_a;
	objEvent.pointerType = strPointerType_a || 'mouse';
	objEvent.clientX = intX_a;
	objEvent.clientY = intY_a;
	objTarget_a.dispatchEvent(objEvent);
}

function createAPI(objWindow_a)
{
	return {
		users: [
			{ id: 'anna', name: 'Anna', type: 'root', orientation: '^', spaceID: 'space-anna' },
			{ id: 'ben', name: 'Ben', type: 'user', orientation: 'v', spaceID: 'space-ben' }
		],
		element: function(strSelector_a, strSub_a) { return strSub_a ? objWindow_a.$(strSelector_a).find(strSub_a) : objWindow_a.$(strSelector_a); },
		// (the desktop's api always has isFunction; the game asks it whether the desktop has a layer order to give)
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		// files from the space, as the desktop gives them (JSound lives with the desktop's files)
		loadFile: function(strName_a, cb_a) { var strPath = g_path.join(g_strSpaceDir, strName_a.replace(/^a:/, '')); setTimeout(function() { cb_a(g_fs.existsSync(strPath) ? { error: '', content: g_fs.readFileSync(strPath, 'utf8') } : { error: 'File does not exist.', content: '' }); }, 0); }
	};
}

// Game Setup
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = createWindow();
	var objForm = null;
	var objSaved = null;

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strSpaceDir, 'gamesetupform.js'), 'utf8') + '\nwindow.GameSetupForm = GameSetupForm;');
	objForm = new objWindow.GameSetupForm('F1', createAPI(objWindow), {});
	objForm.Form_onLoad();

	check(objWindow.document.querySelector('.ge-gamesetupgrid canvas') !== null, 'setup: the calibration grid covers the table', '');
	check(objWindow.$('#F1 .ge-setupsquare').val() === '107' && objWindow.$('#F1 .ge-setupinfo').html().indexOf('80 mm') !== -1, 'setup: a 65" screen with 80 mm squares starts at 107 px a square', objWindow.$('#F1 .ge-setupsquare').val() + ' / ' + objWindow.$('#F1 .ge-setupinfo').html());
	objWindow.$('#F1 .ge-setupplus').trigger('click');
	objWindow.$('#F1 .ge-setupplus').trigger('click');
	check(objWindow.$('#F1 .ge-setupsquare').val() === '109', 'setup: + makes the squares a pixel bigger', objWindow.$('#F1 .ge-setupsquare').val());
	check(objWindow.document.querySelector('#F1 .ge-setupcontent').style.gridTemplateColumns === '1fr 1fr' && objWindow.document.querySelector('#F1 .ge-setupcontent').style.overflowY === '' && objWindow.document.getElementById('F1').style.width === '920px',
		'setup: two columns, wide not tall, sized so nothing scrolls', objWindow.document.getElementById('F1').style.cssText);
	check(objWindow.document.getElementById('F1').style.top === '318px' && objWindow.document.getElementById('F1').style.left === '94px',
		'setup: top half way up the screen (kept above the docks), right of the banner (kept on screen on a small window)', objWindow.document.getElementById('F1').style.top + ' / ' + objWindow.document.getElementById('F1').style.left);
	check(objWindow.document.querySelectorAll('#F1 .ge-setupnpc').length === 2, 'setup: each player at the table can be Human or CPU', '');
	check(objWindow.$('#F1 .ge-setupnpcall').val() === 'human', 'setup: Players shows All human when everyone is human', objWindow.$('#F1 .ge-setupnpcall').val());
	objWindow.$('#F1 .ge-setupnpcall').val('cpu').trigger('change');
	check(objWindow.$('#F1 .ge-setupnpc[data-user-id="anna"]').val() === 'cpu' && objWindow.$('#F1 .ge-setupnpc[data-user-id="ben"]').val() === 'cpu', 'setup: All CPU sets every player to CPU at once', '');
	objWindow.$('#F1 .ge-setupnpc[data-user-id="anna"]').val('human').trigger('change');
	check(objWindow.$('#F1 .ge-setupnpcall').val() === 'mixed', 'setup: then one back to Human: Players shows Mixture', objWindow.$('#F1 .ge-setupnpcall').val());
	objWindow.$('#F1 .ge-setupnpcall').val('human').trigger('change');
	objWindow.$('#F1 .ge-setupnpc[data-user-id="ben"]').val('cpu');
	objWindow.$('#F1 .ge-setupnpcextra').val('2').trigger('change');
	objWindow.$('#F1 .ge-setupsound').prop('checked', false).trigger('change');
	objWindow.$('#F1 .ge-setuprobots').val('150');
	objWindow.$('#F1 .ge-setupspeed').val('3');
	objWindow.$('#F1 .ge-setuprules').val('energy');
	objWindow.$('#F1 .ge-setupglass').prop('checked', true);
	objWindow.$('#F1 .ge-setupmode').val('flag').trigger('change');
	objWindow.$('#F1 .ge-setuppieces').val('rendered').trigger('change');
	objWindow.$('#F1 .ge-setupsave').trigger('click');
	objSaved = JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-robotbattle'));
	check(objSaved.squarePx === 109 && objSaved.mode === 'flag' && objSaved.pieces === 'rendered' && objSaved.diagonal === 65, 'setup: Save keeps square size, mode and pieces for Robot Battle', JSON.stringify(objSaved));
	check(objSaved.npcUsers.join(',') === 'ben' && objSaved.npcExtra === 2 && objSaved.sound === false, 'setup: Save keeps who the computer plays, the extra CPUs and sound', JSON.stringify(objSaved));
	check(objSaved.robots === 99 && objWindow.$('#F1 .ge-setuprobots').val() === '99', 'setup: robots each saved, kept to 1 - 99 (150 becomes 99)', JSON.stringify(objSaved.robots));
	check(objSaved.speed === 3 && objSaved.glassPanels === true, 'setup: game speed and see-through panels saved', JSON.stringify({ speed: objSaved.speed, glass: objSaved.glassPanels }));
	check(objSaved.rules === 'energy', 'setup: the energy rules choice saved', JSON.stringify(objSaved.rules));
	check(objWindow.document.querySelector('#F1 .ge-setupplay') && objWindow.$('#F1 .ge-setupplay').val() === 'turns', 'setup: Play - turn based to start with', '');
	check(objWindow.$('#F1 .ge-setupstrength').val() === '3', 'setup: Robot strength - 3 to start with', objWindow.$('#F1 .ge-setupstrength').val());
	objWindow.$('#F1 .ge-setupstrength').val('12');
	objWindow.$('#F1 .ge-setupsave').trigger('click');
	check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-robotbattle')).strength === 12, 'setup: Robot strength saved (12)', objWindow.localStorage.getItem('cyborgshell-config-robotbattle'));
	objWindow.$('#F1 .ge-setupstrength').val('99');
	objWindow.$('#F1 .ge-setupsave').trigger('click');
	check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-robotbattle')).strength === 30 && objWindow.$('#F1 .ge-setupstrength').val() === '30', 'setup: Robot strength kept to 3 - 30 (99 becomes 30)', objWindow.$('#F1 .ge-setupstrength').val());
	check(Array.prototype.map.call(objWindow.document.querySelectorAll('#F1 .ge-setupplay option'), function(o_a) { return o_a.textContent; }).join(' | ') === 'Turn based (one at a time) | Round based (show targets) | Round based (hide targets)', 'setup: Play - turn based, round based showing targets, round based hiding them', '');
	objWindow.$('#F1 .ge-setupplay').val('roundshidden');
	objWindow.$('#F1 .ge-setupsave').trigger('click');
	check(JSON.parse(objWindow.localStorage.getItem('cyborgshell-config-robotbattle')).play === 'roundshidden', 'setup: Play - round based (hide targets) saved for Robot Battle', objWindow.localStorage.getItem('cyborgshell-config-robotbattle'));
	objForm.Form_onBeforeClose();
	check(objWindow.document.querySelector('.ge-gamesetupgrid') === null, 'setup: closing it takes the grid away', '');
})();

// Robot Battle by touch
// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = createWindow();
	var objForm = null;
	var objRules = null;
	var objState = null;
	var objCanvas = null;
	var objBase = null;
	var objRobot = null;
	var arrHUDs = null;
	var arrButtons = null;
	var intSquare = 64;

	function centre(intC_a, intR_a)
	{
		var intCols = Math.floor(objWindow.innerWidth / intSquare);
		var intRows = Math.floor(objWindow.innerHeight / intSquare);

		return { x: Math.floor((objWindow.innerWidth - intCols * intSquare) / 2) + (intC_a + 0.5) * intSquare, y: Math.floor((objWindow.innerHeight - intRows * intSquare) / 2) + (intR_a + 0.5) * intSquare };
	}

	// Anna's dock: 300 px wide, at the bottom middle, where her base would otherwise go
	objWindow.document.getElementById('space-anna').insertAdjacentHTML('beforeend', '<div class="gs-clidesktoptaskbar ge-clidesktoptaskbar"></div>');
	setRect(objWindow.document.querySelector('#space-anna .ge-clidesktoptaskbar'), 362, 718, 300, 48);
	objWindow.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: intSquare, mode: 'defeat', pieces: 'real', diagonal: 65, squareMM: 80 }));
	objWindow.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
	objForm = new objWindow.RobotBattleForm('F2', createAPI(objWindow), {});
	objForm.Form_onLoad();
	objRules = objForm.getRules();
	objState = objRules.getState();
	objCanvas = objWindow.document.querySelector('.ge-robotbattle canvas');

	check(objCanvas !== null && objState.cols === 16 && objState.rows === 12, 'game: the board covers the table, 64 px squares make 16 x 12', objState.cols + ' x ' + objState.rows);
	objWindow.__size = objForm.Form_getWindowSize();
	check(objWindow.__size.width === Math.min(600, Math.round(objWindow.innerWidth * 0.9)) && objWindow.__size.height === 300, 'window: opens modest (600 wide, the desktop\'s minimum 300 high), not the big default - it is nearly empty at the start', JSON.stringify(objWindow.__size));
	check(objState.players.length === 2 && objState.players[0].base[0].r >= 8 && objState.players[1].base[0].r <= 2, 'game: the users around the table are the players, each based on their own side', JSON.stringify(objState.players.map(function(o_a) { return o_a.base[0]; })));
	// 64 px squares: a base's top at the top of End turn (140 px in), to the nearest square, hanging down to the edge
	check((function()
	{
		var intBottomInner = (objState.rows - Math.min.apply(null, objState.players[0].base.map(function(o_a) { return o_a.r; }))) * intSquare;
		var intTopInner = (Math.max.apply(null, objState.players[1].base.map(function(o_a) { return o_a.r; })) + 1) * intSquare;
		return (Math.abs(intBottomInner - 140) <= intSquare / 2) && (Math.abs(intTopInner - 140) <= intSquare / 2);
	})(), 'game: a base\'s top lines up with the top of End turn (to the nearest square), the base hanging down to the edge', JSON.stringify(objState.players.map(function(o_a) { return o_a.base; })));
	check((function() { var arrC = objState.players[0].base.map(function(o_a) { return o_a.c; }); return Math.abs(((Math.min.apply(null, arrC) + Math.max.apply(null, arrC) + 1) / 2) * intSquare - 512) <= intSquare / 2; })(), 'game: the base is centred on its player\'s seat', JSON.stringify(objState.players[0].base));
	check(objState.terrain[objState.rows - 1].indexOf(3) === -1, 'game: squares under a dock stay in play', JSON.stringify(objState.terrain[objState.rows - 1]));
	arrHUDs = objWindow.document.querySelectorAll('.ge-battlehud');
	check(arrHUDs.length === 2 && arrHUDs[0].querySelector('.ge-endturn') !== null && arrHUDs[1].querySelector('.ge-endturn') === null && /rotate\(3\.14/.test(arrHUDs[1].style.transform),
		'game: a panel for each player facing them, End turn only for whoever is playing', arrHUDs.length + ' panels');
	check(arrHUDs[0].parentNode.className.indexOf('ge-robotbattleoverlay') !== -1 && parseInt(arrHUDs[0].parentNode.style.zIndex, 10) > 2003 && parseInt(arrHUDs[0].parentNode.style.zIndex, 10) < 5000 && arrHUDs[0].style.pointerEvents === 'auto' && arrHUDs[0].parentNode.style.pointerEvents === 'none',
		'panels: above the docks (z ' + arrHUDs[0].parentNode.style.zIndex + ', the docks are 2001 - 2003), below the forms, touchable; the rest of that layer lets touches through', '');
	check(parseFloat(arrHUDs[0].style.top) === objWindow.innerHeight - 153 && parseFloat(arrHUDs[1].style.top) === 153 && arrHUDs[0].style.height === '' && arrHUDs[0].style.overflow === '',
		'panels: outer edge 100 px in (past the docks), sized to what\'s in them (nothing cut off)', arrHUDs[0].style.top + ' / ' + arrHUDs[1].style.top + ' height ' + arrHUDs[0].style.height);
	check(arrHUDs[0].querySelector('.ge-endturn') !== null && arrHUDs[0].querySelector('.ge-endturn').style.height === '30px', 'panels: End turn is there for the player whose turn it is (30 px, its top 40 px from the panel\'s outer edge)', '');

	// drag from the base to a square: a robot comes out (terrain, drones and pickups cleared: the board is random)
	objState.drones.length = 0;
	objState.pickups.length = 0;
	objState.terrain.forEach(function(arrRow_a) { for (var intC = 0; intC < arrRow_a.length; intC++) { arrRow_a[intC] = 0; } });
	objBase = objState.players[0].base[0];
	pointer(objWindow, objCanvas, 'pointerdown', 1, centre(objBase.c, objBase.r).x, centre(objBase.c, objBase.r).y);
	pointer(objWindow, objCanvas, 'pointermove', 1, centre(objBase.c, objBase.r - 2).x, centre(objBase.c, objBase.r - 2).y);
	pointer(objWindow, objCanvas, 'pointerup', 1, centre(objBase.c, objBase.r - 2).x, centre(objBase.c, objBase.r - 2).y);
	objRobot = objState.players[0].robots[0];
	check(objRobot.onField && objRobot.c === objBase.c && objRobot.r === objBase.r - 2 && arrHUDs[0].textContent.indexOf('Field 1/1') !== -1, 'touch: drag from your base to a square brings a robot out there', JSON.stringify({ c: objRobot.c, r: objRobot.r }) + ' ' + arrHUDs[0].textContent);

	// tap the robot: its attacks appear around it; choose one, tap the target
	objState.drones.push({ id: 'dt', c: objRobot.c + 1, r: objRobot.r - 1, hp: 2, maxhp: 2 });
	pointer(objWindow, objCanvas, 'pointerdown', 2, centre(objRobot.c, objRobot.r).x, centre(objRobot.c, objRobot.r).y);
	pointer(objWindow, objCanvas, 'pointerup', 2, centre(objRobot.c, objRobot.r).x, centre(objRobot.c, objRobot.r).y);
	arrButtons = objWindow.document.querySelectorAll('.ge-battlemenu .ge-battleoption');
	check(arrButtons.length === 4 && arrButtons[0].textContent === 'Strike' && arrButtons[3].textContent === 'Cancel', 'touch: tap your robot and its attacks appear around it', Array.prototype.map.call(arrButtons, function(o_a) { return o_a.textContent; }).join(','));
	arrButtons[0].dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	pointer(objWindow, objCanvas, 'pointerdown', 3, centre(objRobot.c + 1, objRobot.r - 1).x, centre(objRobot.c + 1, objRobot.r - 1).y);
	pointer(objWindow, objCanvas, 'pointerup', 3, centre(objRobot.c + 1, objRobot.r - 1).x, centre(objRobot.c + 1, objRobot.r - 1).y);
	check(objState.drones.length === 0 && objState.players[0].points === 2 && objWindow.document.querySelectorAll('.ge-battlecoin').length === 2, 'touch: Strike, tap the drone: destroyed, 2 points as coloured chips by your panel', 'drones ' + objState.drones.length + ', points ' + objState.players[0].points);

	// drag onto an enemy: the attacks that reach it appear around it
	objRobot.attacked = false;
	objState.drones.push({ id: 'du', c: objRobot.c, r: objRobot.r - 3, hp: 2, maxhp: 2 });
	pointer(objWindow, objCanvas, 'pointerdown', 4, centre(objRobot.c, objRobot.r).x, centre(objRobot.c, objRobot.r).y);
	pointer(objWindow, objCanvas, 'pointerup', 4, centre(objRobot.c, objRobot.r - 3).x, centre(objRobot.c, objRobot.r - 3).y);
	arrButtons = objWindow.document.querySelectorAll('.ge-battlemenu .ge-battleoption');
	check(Array.prototype.map.call(arrButtons, function(o_a) { return o_a.textContent; }).join(',') === 'Blaster,Missile,Cancel', 'touch: drag your robot onto an enemy and the attacks that reach it appear', Array.prototype.map.call(arrButtons, function(o_a) { return o_a.textContent; }).join(','));
	arrButtons[1].dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	check(objState.drones.length === 0 && objRobot.ammo === 1, 'touch: choosing Missile fires it', 'drones ' + objState.drones.length + ', ammo ' + objRobot.ammo);

	// End turn
	arrHUDs[0].querySelector('.ge-endturn').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	check(objState.current === 1 && arrHUDs[1].querySelector('.ge-endturn') !== null && arrHUDs[0].querySelector('.ge-endturn') === null, 'touch: End turn hands over to the next player', 'current ' + objState.current);
	check(objWindow.$('#F2 .ge-battlelog').html().indexOf('Ben to play') !== -1, 'game: the form window keeps a log of the game', objWindow.$('#F2 .ge-battlelog').html().substring(0, 120));

	// maximise: same game, the board fills the new window
	var intRobotsOut = objRules.countRobots(objState.players[0], 'field');
	Object.defineProperty(objWindow, 'innerWidth', { value: 1600, configurable: true });
	Object.defineProperty(objWindow, 'innerHeight', { value: 900, configurable: true });
	objWindow.dispatchEvent(new objWindow.Event('resize'));
	objWindow.dispatchEvent(new objWindow.Event('resize'));
	setTimeout(function()
	{
		var arrHUDsNow = objWindow.document.querySelectorAll('.ge-battlehud');
		var objHUD = arrHUDsNow[0];
		check(objForm.getRules() === objRules && objRules.countRobots(objState.players[0], 'field') === intRobotsOut && objState.cols === 16 && objState.rows === 12,
			'resize: the game carries on, same board', objState.cols + ' x ' + objState.rows + ', ' + intRobotsOut + ' out');
		check(arrHUDsNow.length === 2 && parseFloat(objHUD.style.top) === 747, 'resize: the board and panels fit the new window (1600 x 900: squares 100 x 75), panels still clear of the docks', 'panel top ' + objHUD.style.top);
		objForm.Form_onBeforeClose();
		check(objWindow.document.querySelector('.ge-robotbattle') === null && objWindow.document.querySelector('.ge-robotbattleoverlay') === null, 'game: closing the form clears the table (board and panels)', '');
		nextAfterGame();
	}, 250);
	return;
})();


// a game with computer players: Ben is played by the computer, and one extra CPU joins at an empty seat
function npcFormTests(fnNext_a)
{
	// fingers: touch events, each finger on its own (as the desktop's windows take them)
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowT = createWindow();
		var objFormT = null;
		var objRulesT = null;
		var objStateT = null;
		var objCanvasT = null;
		var fltCellW = 0;
		var fltCellH = 0;
		var objBase = null;
		var objTarget = null;
		var objR1 = null;
		var objR2 = null;
		var arrTrail = null;
		var intFieldBefore = 0;

		function finger(strType_a, intID_a, intC_a, intR_a)
		{
			var objEvent = new objWindowT.Event(strType_a, { bubbles: true, cancelable: true });

			objEvent.changedTouches = [{ identifier: intID_a, clientX: (intC_a + 0.5) * fltCellW, clientY: (intR_a + 0.5) * fltCellH }];
			objCanvasT.dispatchEvent(objEvent);
		}

		objWindowT.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'rendered', npcDelay: 100000, sound: false }));
		objWindowT.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		objFormT = new objWindowT.RobotBattleForm('F2', createAPI(objWindowT), {});
		objFormT.Form_onLoad();
		objRulesT = objFormT.getRules();
		objStateT = objRulesT.getState();
		objStateT.terrain.forEach(function(arrRow_a) { for (var intC = 0; intC < arrRow_a.length; intC++) { arrRow_a[intC] = 0; } });
		objStateT.drones.length = 0;
		objStateT.pickups.length = 0;
		objCanvasT = objWindowT.document.querySelector('.ge-robotbattle canvas');
		fltCellW = objWindowT.innerWidth / objStateT.cols;
		fltCellH = objWindowT.innerHeight / objStateT.rows;

		// a finger drags from the base to a square: a robot comes out there
		objBase = objStateT.players[0].base[0];
		objTarget = objRulesT.deployCells(0).filter(function(o_a) { return !objStateT.players[0].base.some(function(b_a) { return (b_a.c === o_a.c) && (b_a.r === o_a.r); }); })[0];
		intFieldBefore = objRulesT.countRobots(objStateT.players[0], 'field');
		finger('touchstart', 7, objBase.c, objBase.r);
		finger('touchmove', 7, objTarget.c, objTarget.r);
		arrTrail = objFormT.getEffects().filter(function(o_a) { return o_a.kind === 'trail'; });
		finger('touchend', 7, objTarget.c, objTarget.r);
		check(objRulesT.countRobots(objStateT.players[0], 'field') === intFieldBefore + 1 && objStateT.players[0].robots.some(function(o_a) { return o_a.onField && (o_a.c === objTarget.c) && (o_a.r === objTarget.r); }),
			'fingers: drag from your base to a square and a robot comes out there', JSON.stringify(objTarget));
		check(arrTrail.length >= 2 && arrTrail.every(function(o_a) { return o_a.colour === objStateT.players[0].colour; }) && arrTrail.some(function(o_a) { return (o_a.c === objTarget.c) && (o_a.r === objTarget.r); }),
			'fingers: the squares a finger passes over glow in the player\'s colour', arrTrail.length + ' glowing');
		check(arrTrail.every(function(o_a) { return (o_a.duration > 0) && (o_a.duration < 1500); }), 'fingers: and fade away (well under two seconds)', '');

		// two fingers move two robots at the same time, their moves interleaved
		objR1 = objStateT.players[0].robots[1];
		objR2 = objStateT.players[0].robots[2];
		objR1.onField = true; objR1.c = 3; objR1.r = 4; objR1.moved = false;
		objR2.onField = true; objR2.c = 10; objR2.r = 4; objR2.moved = false;
		finger('touchstart', 1, 3, 4);
		finger('touchstart', 2, 10, 4);
		finger('touchmove', 1, 4, 4);
		finger('touchmove', 2, 11, 4);
		finger('touchmove', 1, 5, 4);
		finger('touchmove', 2, 12, 4);
		finger('touchend', 2, 12, 4);
		finger('touchend', 1, 5, 4);
		check(objR1.c === 5 && objR1.r === 4 && objR2.c === 12 && objR2.r === 4, 'fingers: two fingers move two robots at the same time, each to its own square', objR1.c + ',' + objR1.r + ' / ' + objR2.c + ',' + objR2.r);

		// a finger drags a robot onto an enemy: the attacks that reach it appear; tap one and it fires
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function()
		{
			var objFoe = objStateT.players[1].robots[0];
			var arrButtons = null;
			var objStrike = null;
			var intTrailBefore = objFormT.getEffects().filter(function(o_a) { return o_a.kind === 'trail'; }).length;

			objFoe.onField = true; objFoe.c = 6; objFoe.r = 4; objFoe.hp = 3;
			objR1.attacked = false;
			finger('touchstart', 4, 5, 4);
			finger('touchmove', 4, 6, 4);
			finger('touchend', 4, 6, 4);
			arrButtons = objWindowT.document.querySelectorAll('.ge-battleoption');
			Array.prototype.forEach.call(arrButtons, function(o_a) { if (o_a.getAttribute('data-attack') === 'strike') { objStrike = o_a; } });
			check(objStrike !== null && objFormT.getEffects().filter(function(o_a) { return o_a.kind === 'trail'; }).length > intTrailBefore,
				'fingers: drag your robot onto an enemy and the attacks that reach it appear (the trail glowing on the way)', arrButtons.length + ' options');
			if (objStrike)
			{
				objStrike.dispatchEvent(new objWindowT.Event('click', { bubbles: true }));
			}
			check(objFoe.hp === 1 && objR1.attacked, 'fingers: tap Strike and the enemy takes the hit', 'enemy hp ' + objFoe.hp);
		})();

		// the browser also sends touches as pointer events: those are left alone, so a finger never acts twice
		objR1.moved = false;
		pointer(objWindowT, objCanvasT, 'pointerdown', 9, (5 + 0.5) * fltCellW, (4 + 0.5) * fltCellH, 'touch');
		pointer(objWindowT, objCanvasT, 'pointerup', 9, (6 + 0.5) * fltCellW, (4 + 0.5) * fltCellH, 'touch');
		check(objR1.c === 5, 'fingers: a finger\'s duplicate pointer events are ignored (nothing happens twice)', objR1.c + ',' + objR1.r);
		objFormT.Form_onBeforeClose();
	})();

	// extra CPU players always get a seat and a whole base, however many: 5 extras at a 2-person table
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowX = createWindow();
		var objFormX = null;
		var objStateX = null;
		var objSeen = {};
		var intShared = 0;
		var blnBases = true;

		objWindowX.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', npcExtra: 5, npcDelay: 100000, sound: false }));
		objWindowX.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		objFormX = new objWindowX.RobotBattleForm('F2', createAPI(objWindowX), {});
		objFormX.Form_onLoad();
		objStateX = objFormX.getRules().getState();
		objStateX.players.forEach(function(o_a)
		{
			blnBases = blnBases && (o_a.base.length === 6);
			o_a.base.forEach(function(objCell_a)
			{
				if (objSeen[objCell_a.c + ',' + objCell_a.r])
				{
					intShared++;
				}
				objSeen[objCell_a.c + ',' + objCell_a.r] = true;
			});
		});
		check(objStateX.players.length === 7 && blnBases && (intShared === 0) && (objStateX.players.filter(function(o_a) { return /^CPU \d$/.test(o_a.name); }).length === 5),
			'extra CPU players: every one seated with a whole base of its own (5 extras at a 2-person table)', objStateX.players.map(function(o_a) { return o_a.name + '@' + o_a.edge; }).join(', ') + ', shared squares ' + intShared);
		objFormX.Form_onBeforeClose();
	})();

	// round based in the window: End round for every human player; ended shows a tick; the round is fought when all have
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowR = createWindow();
		var objFormR = null;
		var arrButtons = null;

		objWindowR.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', play: 'rounds', npcDelay: 100000, sound: false }));
		objWindowR.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		objFormR = new objWindowR.RobotBattleForm('F2', createAPI(objWindowR), {});
		objFormR.Form_onLoad();
		arrButtons = objWindowR.document.querySelectorAll('.ge-endturn');
		check(objFormR.getRules().getState().rounds && arrButtons.length === 2 && /End round|End/.test(arrButtons[0].textContent) && /End round|End/.test(arrButtons[1].textContent), 'rounds (window): every human player has End round at once', arrButtons.length + ' buttons');
		arrButtons[0].dispatchEvent(new objWindowR.Event('click'));
		arrButtons = objWindowR.document.querySelectorAll('.ge-endturn');
		check(arrButtons.length === 1 && /Ended|\u2713/.test(objWindowR.document.querySelector('.ge-battlehud').textContent + objWindowR.document.querySelectorAll('.ge-battlehud')[1].textContent), 'rounds (window): one ends - a tick for them, the other still has End round', arrButtons.length + ' buttons');
		arrButtons[0].dispatchEvent(new objWindowR.Event('click'));
		check(objFormR.getRules().getState().round === 2 && objWindowR.document.querySelectorAll('.ge-endturn').length === 2, 'rounds (window): when both have ended the round is fought and the next begins', 'round ' + objFormR.getRules().getState().round);
		check(objFormR.showsTargets(), 'rounds (show targets): the aims are shown on the table', '');

		// two people tap their robots: both menus open at once (each closes only itself)
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function()
		{
			var objStateR = objFormR.getRules().getState();
			var objCanvasR = objWindowR.document.querySelector('.ge-robotbattle canvas');
			var intSquareR = 64;
			var arrMenus = null;

			function centreR(intC_a, intR_a)
			{
				var intCols = Math.floor(objWindowR.innerWidth / intSquareR);
				var intRows = Math.floor(objWindowR.innerHeight / intSquareR);

				return { x: Math.floor((objWindowR.innerWidth - intCols * intSquareR) / 2) + (intC_a + 0.5) * intSquareR, y: Math.floor((objWindowR.innerHeight - intRows * intSquareR) / 2) + (intR_a + 0.5) * intSquareR };
			}

			objStateR.drones.length = 0;
			objStateR.terrain.forEach(function(arrRow_a) { for (var intC = 0; intC < arrRow_a.length; intC++) { arrRow_a[intC] = 0; } });
			[[0, 4, 6], [1, 9, 6]].forEach(function(a_a)
			{
				var objRobot = objStateR.players[a_a[0]].robots[0];

				objRobot.onField = true;
				objRobot.c = a_a[1];
				objRobot.r = a_a[2];
			});
			objStateR.drones.push({ id: 'dm', c: 5, r: 6, hp: 2, maxhp: 2 });
			objStateR.drones.push({ id: 'dn', c: 10, r: 6, hp: 2, maxhp: 2 });
			pointer(objWindowR, objCanvasR, 'pointerdown', 11, centreR(4, 6).x, centreR(4, 6).y);
			pointer(objWindowR, objCanvasR, 'pointerup', 11, centreR(4, 6).x, centreR(4, 6).y);
			pointer(objWindowR, objCanvasR, 'pointerdown', 12, centreR(9, 6).x, centreR(9, 6).y);
			pointer(objWindowR, objCanvasR, 'pointerup', 12, centreR(9, 6).x, centreR(9, 6).y);
			arrMenus = objWindowR.document.querySelectorAll('.ge-battlemenu');
			check(arrMenus.length === 2, 'rounds (window): two people tap their robots - both menus are open at once', arrMenus.length + ' menu(s)');
			// a finger chooses Cancel on the first: only that one closes
			var objCancel = arrMenus[0].querySelectorAll('.ge-battleoption')[arrMenus[0].querySelectorAll('.ge-battleoption').length - 1];
			var objTouchEnd = new objWindowR.Event('touchend', { bubbles: true, cancelable: true });

			objCancel.dispatchEvent(objTouchEnd);
			check(objWindowR.document.querySelectorAll('.ge-battlemenu').length === 1 && objTouchEnd.defaultPrevented, 'rounds (window): a menu button answers a finger directly (and closes only its own menu)', objWindowR.document.querySelectorAll('.ge-battlemenu').length + ' menu(s) left');
		})();
		objFormR.Form_onBeforeClose();
	})();

	// round based, targets hidden: played the same, but no aim lines and the log doesn't give the aim away
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowH = createWindow();
		var objFormH = null;
		var strLog = '';

		objWindowH.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', play: 'roundshidden', npcDelay: 100000, sound: false }));
		objWindowH.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		objFormH = new objWindowH.RobotBattleForm('F2', createAPI(objWindowH), {});
		objFormH.Form_onLoad();
		objFormH.showEvents([{ type: 'aimed', player: 0, robot: 'p0r1', attack: 'blaster', c: 2, r: 2, fromc: 1, fromr: 1 }]);
		strLog = objWindowH.document.querySelector('#F2 .ge-formbody').textContent;
		check(objFormH.getRules().getState().rounds && !objFormH.showsTargets() && /takes aim/.test(strLog) && !/aims Blaster/.test(strLog), 'rounds (hide targets): played round based, no aim lines, the log just says "takes aim"', strLog.substring(0, 200));
		objFormH.Form_onBeforeClose();
	})();

	// the game's own table: an arrangement chosen in Game Setup is played - the desktop's seats stay as they are
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowA = createWindow();
		var objAPIA = createAPI(objWindowA);
		var objFormA = null;
		var objStateA = null;
		var arrSides = { bottom: 3, top: 3, left: 2, right: 2 };
		var arrTen = [{ id: 'anna', name: 'Root', type: 'root', side: 'bottom', index: 1, count: 3, orientation: '^', tablePosition: 'Side' }];
		var intN = 0;

		['bottom', 'left', 'top', 'right'].forEach(function(strSide_a)
		{
			var intI = 0;

			for (intI = 0; intI < arrSides[strSide_a]; intI++)
			{
				if (!((strSide_a === 'bottom') && (intI === 1)))
				{
					intN++;
					arrTen.push({ id: 's' + intN, name: 'CPU', type: 'user', side: strSide_a, index: intI, count: arrSides[strSide_a], orientation: { bottom: '^', left: '>', top: 'v', right: '<' }[strSide_a], tablePosition: '' });
				}
			}
		});
		objAPIA.tableSetups = { seats: function(strName_a) { return (strName_a === '10 Participants') ? arrTen : null; } };
		objWindowA.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', table: '10 Participants', npcDelay: 100000, sound: false }));
		objWindowA.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		objFormA = new objWindowA.RobotBattleForm('F2', objAPIA, {});
		objFormA.Form_onLoad();
		objStateA = objFormA.getRules().getState();
		check(objStateA.players.length === 10 && objAPIA.users.length === 2 && objStateA.players.filter(function(o_a) { return o_a.edge === 'top'; }).length === 3 && objStateA.players.filter(function(o_a) { return o_a.edge === 'left'; }).length === 2 && objStateA.players.filter(function(o_a) { return o_a.edge === 'right'; }).length === 2,
			'table: the game plays the arrangement chosen for it (10 seats round the board) - the desktop keeps its 2', objStateA.players.length + ' players: ' + objStateA.players.map(function(o_a) { return o_a.edge; }).join(','));
		objFormA.Form_onBeforeClose();
	})();

	// Root's End (a short edge of the screen) or Side (a long one): landscape, End is the left edge, Side the bottom
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		['End', 'Side'].forEach(function(strPosition_a)
		{
			var objWindowE = createWindow();
			var objAPIE = createAPI(objWindowE);
			var objFormE = null;
			var objRoot = null;

			objAPIE.users[0].tablePosition = strPosition_a;
			objWindowE.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', npcDelay: 100000, sound: false }));
			objWindowE.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
			objFormE = new objWindowE.RobotBattleForm('F2', objAPIE, {});
			objFormE.Form_onLoad();
			objRoot = objFormE.getRules().getState().players[0];
			check((strPosition_a === 'End') ? ((objRoot.edge === 'left') && objRoot.base.every(function(o_a) { return o_a.c <= 3; })) : ((objRoot.edge === 'bottom') && objRoot.base.every(function(o_a) { return o_a.r >= objFormE.getRules().getState().rows - 4; })),
				'root ' + strPosition_a + ': ' + ((strPosition_a === 'End') ? 'a short edge - the left, on a landscape screen' : 'a long edge - the bottom, on a landscape screen'), objRoot.edge + ' ' + JSON.stringify(objRoot.base.slice(0, 2)));
			objFormE.Form_onBeforeClose();
		});
	})();

	// an arrangement with Root at an End turns the whole table a quarter turn right: Root bottom -> left, the seat
	// opposite top -> right (and their facing with them); at a Side it is played as arranged
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		['End', 'Side'].forEach(function(strPosition_a)
		{
			var objWindowT = createWindow();
			var objAPIT = createAPI(objWindowT);
			var objFormT = null;
			var arrTwo = [{ id: 'anna', name: 'Root', type: 'root', side: 'bottom', index: 0, count: 1, orientation: '^', tablePosition: strPosition_a },
						  { id: 'p1', name: 'P1', type: 'user', side: 'top', index: 0, count: 1, orientation: 'v', tablePosition: '' }];
			var arrPlayers = null;

			objAPIT.tableSetups = { seats: function(strName_a) { return (strName_a === '2 Participants ' + strPosition_a + 's') ? arrTwo : null; } };
			objWindowT.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', npcDelay: 100000, sound: false, table: '2 Participants ' + strPosition_a + 's' }));
			objWindowT.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
			objFormT = new objWindowT.RobotBattleForm('F2', objAPIT, {});
			objFormT.Form_onLoad();
			arrPlayers = objFormT.getRules().getState().players;
			check((strPosition_a === 'End') ? (arrPlayers[0].edge === 'left' && arrPlayers[1].edge === 'right') : (arrPlayers[0].edge === 'bottom' && arrPlayers[1].edge === 'top'),
				'2 Participants ' + strPosition_a + 's: ' + ((strPosition_a === 'End') ? 'the table turns a quarter turn right - Root on the left end, P1 on the right end' : 'played as arranged - Root bottom, P1 top'), arrPlayers.map(function(o_a) { return o_a.name + '@' + o_a.edge; }).join(','));
			objFormT.Form_onBeforeClose();
		});
	})();

	// seats in turn order clockwise from Root (the desktop's order); a seat the computer plays is "CPU 1" while the
	// game runs (its label named through the desktop), a person's seat keeps its name; extras number on from them
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var objWindowS = createWindow();
		var objAPIS = createAPI(objWindowS);
		var objNamed = {};
		var objStateS = null;

		objAPIS.isFunction = function(f_a) { return typeof f_a === 'function'; };
		objAPIS.getSeatsClockwise = function() { return [objAPIS.users[1], objAPIS.users[0]]; };
		objAPIS.getSeatOSName = function(s_a) { return { anna: 'Anna', ben: 'Ben' }[s_a]; };
		objAPIS.setSeatName = function(s_a, n_a, o_a) { objNamed[s_a] = { name: n_a, owner: o_a }; };
		objAPIS.clearSeatNames = function(o_a) { Object.keys(objNamed).forEach(function(s_a) { if (objNamed[s_a].owner === o_a) { delete objNamed[s_a]; } }); };
		objWindowS.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', npcUsers: ['anna'], npcExtra: 1, npcDelay: 100000, sound: false }));
		objWindowS.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
		var objFormS = new objWindowS.RobotBattleForm('F2', objAPIS, {});

		objFormS.Form_onLoad();
		objStateS = objFormS.getRules().getState();
		check(objStateS.players.map(function(o_a) { return o_a.name; }).join(',') === 'Ben,CPU 1,CPU 2' && objNamed.anna && objNamed.anna.name === 'CPU 1' && objNamed.anna.owner === 'F2' && !objNamed.ben,
			'seats: turn order clockwise from Root; the computer\'s seat is CPU 1 (named on the table), a person\'s keeps its name, extras number on', objStateS.players.map(function(o_a) { return o_a.name; }).join(',') + ' / ' + JSON.stringify(objNamed));
		objFormS.Form_onBeforeClose();
	})();

	var objWindow = createWindow();
	var objForm = null;
	var objRules = null;
	var objState = null;
	var arrHUDs = null;
	var arrPlayed = [];
	var blnDestroyed = false;
	var intWaited = 0;
	var objCanvas = null;

	objWindow.JSound = function()
	{
		this.addSoundsToLibrary = function() {};
		this.addTunesToLibrary = function() {};
		this.playSoundByName = function(strName_a) { arrPlayed.push(strName_a); };
		this.playTune = function(strName_a) { arrPlayed.push('tune:' + strName_a); };
		this.update = function() {};
		this.destroy = function() { blnDestroyed = true; };
	};
	objWindow.localStorage.setItem('cyborgshell-config-robotbattle', JSON.stringify({ squarePx: 64, mode: 'defeat', pieces: 'real', diagonal: 65, squareMM: 80, npcUsers: ['ben'], npcExtra: 1, npcDelay: 10, sound: true, speed: 2, glassPanels: true }));
	objWindow.eval(g_strGame + '\nwindow.RobotBattleForm = RobotBattleForm;');
	objForm = new objWindow.RobotBattleForm('F2', createAPI(objWindow), {});
	objForm.Form_onLoad();
	objRules = objForm.getRules();
	objState = objRules.getState();
	objCanvas = objWindow.document.querySelector('.ge-robotbattle canvas');
	arrHUDs = objWindow.document.querySelectorAll('.ge-battlehud');

	check(objState.players.length === 3 && !objState.players[0].npc && objState.players[1].npc && (objState.players[1].name === 'CPU 1') && objState.players[2].npc && objState.players[2].name === 'CPU 2' && objState.players[2].edge === 'left',
		'CPU game: Ben\'s seat played by the computer (CPU 1 while the game runs), an extra CPU 2 at an empty seat (the left end)', JSON.stringify(objState.players.map(function(o_a) { return o_a.name + (o_a.npc ? '/cpu' : '') + '@' + o_a.edge; })));
	check(arrHUDs[1].textContent.indexOf('(CPU)') !== -1 && arrHUDs[2].textContent.indexOf('(CPU)') !== -1 && arrHUDs[0].textContent.indexOf('(CPU)') === -1, 'CPU game: the computer players\' panels say (CPU)', '');
	check(objForm.getNpcDelay() === 5, 'game speed 2: the computer thinks half as long (10 ms set, 5 ms)', String(objForm.getNpcDelay()));
	check(arrHUDs[0].style.background === 'rgba(0, 0, 0, 0.3)', 'see-through panels: glass like the desktop\'s forms (30% dark; the blur is for real browsers)', arrHUDs[0].style.background);

	// pyrotechnics: what each thing that happens puts on the board
	// CLAUDE FUCKUP NEXT LINE: a self-running function
	(function()
	{
		var arrKinds = null;
		var objMissile = null;
		var objGhost = null;
		var objBlast = null;
		var objStart = 0;

		objForm.showEvents([
			{ type: 'attack', player: 0, robot: 'x', attack: 'missile', c: 5, r: 2, fromc: 2, fromr: 6 },
			{ type: 'hit', c: 5, r: 2, damage: 2, attacker: 0 },
			{ type: 'destroyed', kind: 'robot', player: 1, robot: 'y', c: 5, r: 2 },
			{ type: 'attack', player: 0, robot: 'z', attack: 'blaster', c: 6, r: 4, fromc: 6, fromr: 6 },
			{ type: 'deployed', player: 0, robot: 'w', c: 3, r: 6 }
		]);
		arrKinds = objForm.getEffects().map(function(o_a) { return o_a.kind; });
		objMissile = objForm.getEffects().filter(function(o_a) { return o_a.kind === 'missile'; })[0];
		objGhost = objForm.getEffects().filter(function(o_a) { return o_a.kind === 'ghost'; })[0];
		objBlast = objForm.getEffects().filter(function(o_a) { return (o_a.kind === 'explosion') && o_a.big; })[0];
		check(objMissile && (objMissile.travel === 950) && (arrKinds.indexOf('blaster') !== -1) && (arrKinds.indexOf('teleport') !== -1), 'effects: a homing missile, a blaster bolt, a robot beaming in', JSON.stringify(arrKinds));
		check(objGhost && objBlast && (objBlast.start >= objMissile.start + 950) && (objGhost.start + objGhost.duration >= objMissile.start + 950) && (objBlast.debris.length === 10) && (arrKinds.indexOf('smoke') !== -1) && (arrKinds.indexOf('scorch') !== -1) && (arrKinds.indexOf('shake') !== -1),
			'effects: the destroyed robot is seen until the missile lands, then blows up (debris, smoke, shake, a scorch mark)', JSON.stringify(arrKinds));
		objForm.getEffects().length = 0;
	})();

	// Anna brings a robot out, then ends her turn: the computer players take theirs by themselves
	objState.terrain.forEach(function(arrRow_a) { for (var intC = 0; intC < arrRow_a.length; intC++) { arrRow_a[intC] = 0; } });
	objRules.deploy(0, objState.players[0].base[0].c, objState.players[0].base[0].r - 2);
	arrHUDs[0].querySelector('.ge-endturn').dispatchEvent(new objWindow.Event('click', { bubbles: true }));
	check(objState.current === 1 && arrHUDs[1].querySelector('.ge-endturn') === null, 'CPU game: on the computer\'s turn there\'s no End turn button', 'current ' + objState.current);

	// the table can't move the computer's pieces
	pointer(objWindow, objCanvas, 'pointerdown', 7, 40, 40);
	pointer(objWindow, objCanvas, 'pointerup', 7, 40, 40);

	function waitForAnna()
	{
		intWaited += 20;
		if ((objState.current !== 0) && (objState.winner === null) && (intWaited < 10000))
		{
			setTimeout(waitForAnna, 20);
		}
		else
		{
			check(objState.current === 0 && objState.players[1].turns === 1 && objState.players[2].turns === 1, 'CPU game: both computer players play their turns, then it\'s Anna\'s again', 'current ' + objState.current + ' after ' + intWaited + ' ms');
			check(objRules.countRobots(objState.players[1], 'field') === 1 && objRules.countRobots(objState.players[2], 'field') === 1, 'CPU game: each computer player brought a robot out', '');
			check(arrPlayed.indexOf('deploy') !== -1 && arrPlayed.indexOf('turn') !== -1, 'sound: what happens is heard (bringing out, turns, ...)', JSON.stringify(arrPlayed.slice(0, 12)));
			check(/^Game time \d+:\d\d$/.test(objWindow.$('#F2 .ge-battletime').text()), 'game time: the clock runs in the window', objWindow.$('#F2 .ge-battletime').text());
			objState.winner = { players: [0], reason: 'defeat' };
			objForm.showEvents([]);
			check(/Anna wins! in \d+:\d\d$/.test(objWindow.document.querySelector('.ge-battlewinner').textContent) && /\(finished\)$/.test(objWindow.$('#F2 .ge-battletime').text()),
				'game time: the winner banner says how long it took, and the clock stops', objWindow.document.querySelector('.ge-battlewinner').textContent + ' / ' + objWindow.$('#F2 .ge-battletime').text());
			objForm.Form_onBeforeClose();
			check(blnDestroyed, 'sound: let go when the form closes', '');
			fnNext_a();
		}
	}
	setTimeout(waitForAnna, 20);
}

// the root launcher (closed desktop source; skipped where it is not present)
function nextAfterGame()
{
npcFormTests(function()
{
	finish();
});
}

function finish()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
	setTimeout(function() { process.exit(process.exitCode); }, 50);
}
