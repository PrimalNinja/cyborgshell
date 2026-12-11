// ====================================================================
// Robot Battle rules: the board, the pieces and what may happen; no drawing (the form below draws it)
// ====================================================================
// objOptions_a: { cols, rows, mode: 'defeat' | 'teams' | 'flag', seed, players: [{ id, name, colour, team, edge, base: [{ c, r }, ...] }],
//		blocked: [{ c, r }, ...] squares out of play (e.g. under a player's dock) }
function RobotBattleRules(objOptions_a)
{
	var m_objThis = this;

	// energy: what an attack costs under the energy rules (classic rules ignore it); energyRules: only under them;
	// line: straight lines only (8 directions), stopped by rock and pieces; area: every enemy within range; nuke: needs
	// a nuke from a stockpile, splash damage to everything (yours too) round where it lands
	var m_objAttacks = {
		strike: { title: 'Strike', range: 1, damage: 2, ammo: false, energy: 0 },
		blaster: { title: 'Blaster', range: 3, damage: 1, ammo: false, energy: 1 },
		missile: { title: 'Missile', range: 5, damage: 2, ammo: true, energy: 0 },
		laser: { title: 'Laser', range: 6, damage: 2, ammo: false, energy: 3, line: true, energyRules: true },
		tesla: { title: 'Tesla', range: 2, damage: 1, ammo: false, energy: 4, area: true, energyRules: true },
		nuke: { title: 'Nuke', range: 4, damage: 4, ammo: false, energy: 0, nuke: true, splash: 2, splashDamage: 2, energyRules: true }
	};
	var m_INTMOVE = 3;			// squares a robot moves in a turn (also how far from base it is deployed)
	var m_INTROBOTS = 6;		// robots each player has (options.robots: 1 - 99)
	var m_INTMAXFIELD = 5;		// most a player may have on the field at once
	var m_INTHP = Math.max(3, Math.min(30, parseInt(objOptions_a.strength, 10) || 3));	// robot strength: hits it takes
	var m_INTMISSILES = 2;
	var m_INTFLAGSTOWIN = 2;
	var m_INTMAXENERGY = 10;		// energy rules: a robot's most energy (and what it starts with)
	var m_INTRECHARGE = 3;		// back at the end of its turn
	var m_INTWAITCHARGE = 6;		// instead, when it waited it out (didn't move or attack)
	var m_INTCELL = 5;			// an energy cell
	var m_INTNUKESTOCK = 3;		// nukes in each stockpile
	var m_arrPickupTypes = ['health', 'range', 'ammo', 'health', 'range', 'ammo', 'revive'];

	var m_intSeed = objOptions_a.seed || 1;
	var m_objState = null;

	// helpers

	function random()
	{
		var intT = 0;

		m_intSeed = (m_intSeed + 0x6D2B79F5) | 0;
		intT = Math.imul(m_intSeed ^ (m_intSeed >>> 15), 1 | m_intSeed);
		intT = (intT + Math.imul(intT ^ (intT >>> 7), 61 | intT)) ^ intT;

		return ((intT ^ (intT >>> 14)) >>> 0) / 4294967296;
	}

	function randomInt(intMax_a)
	{
		return Math.floor(random() * intMax_a);
	}

	function distance(intC1_a, intR1_a, intC2_a, intR2_a)
	{
		return Math.max(Math.abs(intC1_a - intC2_a), Math.abs(intR1_a - intR2_a));
	}

	function inBounds(intC_a, intR_a)
	{
		return ((intC_a >= 0) && (intR_a >= 0) && (intC_a < m_objState.cols) && (intR_a < m_objState.rows));
	}

	function isBaseCell(intPlayer_a, intC_a, intR_a)
	{
		var blnResult = false;
		var arrBase = m_objState.players[intPlayer_a].base;
		var intI = 0;

		for (intI = 0; intI < arrBase.length; intI++)
		{
			if ((arrBase[intI].c === intC_a) && (arrBase[intI].r === intR_a))
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	function nearAnyBase(intC_a, intR_a, intDistance_a)
	{
		var blnResult = false;
		var intP = 0;
		var intI = 0;
		var arrBase = null;

		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			arrBase = m_objState.players[intP].base;
			for (intI = 0; intI < arrBase.length; intI++)
			{
				if (distance(intC_a, intR_a, arrBase[intI].c, arrBase[intI].r) <= intDistance_a)
				{
					blnResult = true;
				}
			}
		}

		return blnResult;
	}

	function itemAt(arrItems_a, intC_a, intR_a)
	{
		var objResult = null;
		var intI = 0;

		for (intI = 0; intI < arrItems_a.length; intI++)
		{
			if ((arrItems_a[intI].c === intC_a) && (arrItems_a[intI].r === intR_a))
			{
				objResult = arrItems_a[intI];
			}
		}

		return objResult;
	}

	function removeItem(arrItems_a, objItem_a)
	{
		var intIndex = arrItems_a.indexOf(objItem_a);

		if (intIndex !== -1)
		{
			arrItems_a.splice(intIndex, 1);
		}
	}

	function findRobot(strRobotID_a)
	{
		var objResult = null;
		var intP = 0;
		var intR = 0;

		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
			{
				if (m_objState.players[intP].robots[intR].id === strRobotID_a)
				{
					objResult = m_objState.players[intP].robots[intR];
				}
			}
		}

		return objResult;
	}

	function areAllies(intPlayer1_a, intPlayer2_a)
	{
		var blnResult = (intPlayer1_a === intPlayer2_a);

		if (!blnResult && (m_objState.mode === 'teams'))
		{
			blnResult = (m_objState.players[intPlayer1_a].team === m_objState.players[intPlayer2_a].team);
		}

		return blnResult;
	}

	function isFree(intC_a, intR_a)
	{
		return (m_objThis.isPassable(intC_a, intR_a) && (m_objThis.occupantAt(intC_a, intR_a) === null));
	}

	// squares a piece can reach in up to intSteps_a steps (8 directions), not through rock, water or other pieces
	function reach(intC_a, intR_a, intSteps_a, arrStarts_a)
	{
		var arrResult = [];
		var objSeen = {};
		var arrQueue = [];
		var objNode = null;
		var intDC = 0;
		var intDR = 0;
		var intC = 0;
		var intR = 0;
		var strKey = '';
		var intI = 0;
		var arrStarts = arrStarts_a || [{ c: intC_a, r: intR_a }];

		for (intI = 0; intI < arrStarts.length; intI++)
		{
			objSeen[arrStarts[intI].c + ',' + arrStarts[intI].r] = true;
			arrQueue.push({ c: arrStarts[intI].c, r: arrStarts[intI].r, steps: 0 });
		}

		while (arrQueue.length > 0)
		{
			objNode = arrQueue.shift();
			if (objNode.steps < intSteps_a)
			{
				for (intDC = -1; intDC <= 1; intDC++)
				{
					for (intDR = -1; intDR <= 1; intDR++)
					{
						intC = objNode.c + intDC;
						intR = objNode.r + intDR;
						strKey = intC + ',' + intR;
						if (!objSeen[strKey] && isFree(intC, intR))
						{
							objSeen[strKey] = true;
							arrResult.push({ c: intC, r: intR });
							arrQueue.push({ c: intC, r: intR, steps: objNode.steps + 1 });
						}
					}
				}
			}
		}

		return arrResult;
	}

	function containsCell(arrCells_a, intC_a, intR_a)
	{
		return (itemAt(arrCells_a, intC_a, intR_a) !== null);
	}

	// a free square at least intAwayFromBases_a from every base if the board has room, closer if not (never in a base)
	function randomFreeCell(intAwayFromBases_a)
	{
		var objResult = null;
		var intAway = intAwayFromBases_a;

		while ((objResult === null) && (intAway >= 0))
		{
			objResult = tryRandomFreeCell(intAway);
			intAway--;
		}

		return objResult;
	}

	function tryRandomFreeCell(intAwayFromBases_a)
	{
		var objResult = null;
		var intTries = 0;
		var intC = 0;
		var intR = 0;

		while ((objResult === null) && (intTries < 500))
		{
			intC = randomInt(m_objState.cols);
			intR = randomInt(m_objState.rows);
			if (isFree(intC, intR) && !nearAnyBase(intC, intR, intAwayFromBases_a) && !itemAt(m_objState.pickups, intC, intR) && !itemAt(m_objState.scrap, intC, intR))
			{
				objResult = { c: intC, r: intR };
			}
			intTries++;
		}

		return objResult;
	}

	function playerAlive(objPlayer_a)
	{
		var blnResult = false;
		var intI = 0;

		for (intI = 0; intI < objPlayer_a.robots.length; intI++)
		{
			if (!objPlayer_a.robots[intI].destroyed)
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	function countRobots(objPlayer_a, strWhat_a)
	{
		var intResult = 0;
		var intI = 0;
		var objRobot = null;

		for (intI = 0; intI < objPlayer_a.robots.length; intI++)
		{
			objRobot = objPlayer_a.robots[intI];
			if (((strWhat_a === 'field') && objRobot.onField) || ((strWhat_a === 'reserve') && !objRobot.onField && !objRobot.destroyed) || ((strWhat_a === 'destroyed') && objRobot.destroyed))
			{
				intResult++;
			}
		}

		return intResult;
	}

	// setup

	function generateTerrain()
	{
		var intBlobs = Math.max(4, Math.round(m_objState.cols * m_objState.rows / 22));
		var intB = 0;
		var intC = 0;
		var intR = 0;
		var intType = 0;
		var intDC = 0;
		var intDR = 0;

		for (intR = 0; intR < m_objState.rows; intR++)
		{
			m_objState.terrain.push([]);
			for (intC = 0; intC < m_objState.cols; intC++)
			{
				m_objState.terrain[intR].push(0);
			}
		}

		for (intB = 0; intB < intBlobs; intB++)
		{
			intC = randomInt(m_objState.cols);
			intR = randomInt(m_objState.rows);
			intType = (random() < 0.6) ? 1 : 2;
			for (intDC = 0; intDC <= randomInt(2); intDC++)
			{
				for (intDR = 0; intDR <= randomInt(2); intDR++)
				{
					if (inBounds(intC + intDC, intR + intDR) && !nearAnyBase(intC + intDC, intR + intDR, 1))
					{
						m_objState.terrain[intR + intDR][intC + intDC] = intType;
					}
				}
			}
		}
	}

	function createState()
	{
		var intP = 0;
		var intR = 0;
		var objPlayer = null;
		var objCell = null;
		var intI = 0;
		var objCentre = null;

		m_objState = {
			cols: objOptions_a.cols,
			rows: objOptions_a.rows,
			mode: objOptions_a.mode || 'defeat',
			terrain: [],
			players: [],
			drones: [],
			pickups: [],
			scrap: [],
			flags: [],
			stockpiles: [],
			energy: energyRules(),
			rounds: (objOptions_a.rounds === true),		// round based: everyone plays at once, attacks fire together
			pending: [],								// round based: attacks aimed this round, fired when it ends
			current: 0,
			round: 1,
			winner: null,
			nextDrone: 0
		};

		for (intP = 0; intP < objOptions_a.players.length; intP++)
		{
			objPlayer = {
				index: intP,
				id: objOptions_a.players[intP].id,
				name: objOptions_a.players[intP].name,
				colour: objOptions_a.players[intP].colour,
				team: objOptions_a.players[intP].team || (intP % 2) + 1,
				edge: objOptions_a.players[intP].edge,
				base: objOptions_a.players[intP].base,
				robots: [],
				points: 0,
				captures: 0,
				turns: 0,
				deployedThisTurn: false,
				roundDone: false,							// round based: has ended this round
				npc: (objOptions_a.players[intP].npc === true)
			};
			for (intR = 0; intR < robotsEach(); intR++)
			{
				objPlayer.robots.push({ id: 'p' + intP + 'r' + (intR + 1), number: intR + 1, player: intP, hp: m_INTHP, maxhp: m_INTHP, c: -1, r: -1, onField: false, destroyed: false, moved: false, attacked: false, ammo: m_INTMISSILES, rangeBonus: 0, carrying: -1, energy: m_INTMAXENERGY, nukes: 0, cloak: 0 });
			}
			m_objState.players.push(objPlayer);
		}

		generateTerrain();

		// squares out of play (terrain 3): nothing stands on them, nothing moves through them
		for (intI = 0; intI < (objOptions_a.blocked || []).length; intI++)
		{
			objCell = objOptions_a.blocked[intI];
			if (inBounds(objCell.c, objCell.r))
			{
				m_objState.terrain[objCell.r][objCell.c] = 3;
			}
		}

		// energy rules: nuke stockpiles in the middle of the board (two on a big one)
		if (energyRules())
		{
			placeStockpile(Math.floor(m_objState.cols / ((m_objState.cols * m_objState.rows > 400) ? 3 : 2)), Math.floor(m_objState.rows / 2));
			if (m_objState.cols * m_objState.rows > 400)
			{
				placeStockpile(Math.floor(m_objState.cols * 2 / 3), Math.floor(m_objState.rows / 2));
			}
		}

		if (m_objState.mode === 'flag')
		{
			for (intP = 0; intP < m_objState.players.length; intP++)
			{
				objCentre = m_objState.players[intP].base[Math.floor(m_objState.players[intP].base.length / 2)];
				m_objState.flags.push({ owner: intP, home: { c: objCentre.c, r: objCentre.r }, c: objCentre.c, r: objCentre.r, carrier: '' });
			}
		}

		for (intI = 0; intI < 2 + Math.floor(m_objState.players.length / 2); intI++)
		{
			objCell = randomFreeCell(4);
			if (objCell)
			{
				m_objState.drones.push({ id: 'd' + m_objState.nextDrone, c: objCell.c, r: objCell.r, hp: 2, maxhp: 2 });
				m_objState.nextDrone++;
			}
		}

		for (intI = 0; intI < 4; intI++)
		{
			spawnPickup();
		}
	}

	function energyRules()
	{
		return (objOptions_a.energy === true);
	}

	// a stockpile at the nearest clear square to (c, r): ground under it
	function placeStockpile(intC_a, intR_a)
	{
		var intRing = 0;
		var intDC = 0;
		var intDR = 0;
		var objCell = null;

		for (intRing = 0; (intRing < 6) && (objCell === null); intRing++)
		{
			for (intDC = -intRing; intDC <= intRing; intDC++)
			{
				for (intDR = -intRing; intDR <= intRing; intDR++)
				{
					if ((objCell === null) && inBounds(intC_a + intDC, intR_a + intDR) && (m_objState.terrain[intR_a + intDR][intC_a + intDC] !== 3) && !nearAnyBase(intC_a + intDC, intR_a + intDR, 2) && !itemAt(m_objState.stockpiles, intC_a + intDC, intR_a + intDR))
					{
						objCell = { c: intC_a + intDC, r: intR_a + intDR };
					}
				}
			}
		}
		if (objCell)
		{
			m_objState.terrain[objCell.r][objCell.c] = 0;
			m_objState.stockpiles.push({ c: objCell.c, r: objCell.r, nukes: m_INTNUKESTOCK });
		}
	}

	function spawnPickup()
	{
		var objCell = randomFreeCell(2);
		var arrTypes = energyRules() ? m_arrPickupTypes.concat(['cell', 'cell', 'cell']) : m_arrPickupTypes;

		if (objCell && !itemAt(m_objState.stockpiles, objCell.c, objCell.r))
		{
			m_objState.pickups.push({ c: objCell.c, r: objCell.r, type: arrTypes[randomInt(arrTypes.length)] });
		}
	}

	// what a robot finds on the square it lands on
	function collect(objRobot_a, arrEvents_a)
	{
		var objPlayer = m_objState.players[objRobot_a.player];
		var objPickup = itemAt(m_objState.pickups, objRobot_a.c, objRobot_a.r);
		var objScrap = itemAt(m_objState.scrap, objRobot_a.c, objRobot_a.r);
		var objStock = null;
		var objFlag = null;
		var intI = 0;
		var objRevived = null;

		if (objPickup)
		{
			removeItem(m_objState.pickups, objPickup);
			if (objPickup.type === 'health')
			{
				objRobot_a.hp = Math.min(objRobot_a.maxhp, objRobot_a.hp + 2);
			}
			else if (objPickup.type === 'range')
			{
				objRobot_a.rangeBonus++;
			}
			else if (objPickup.type === 'ammo')
			{
				objRobot_a.ammo += 2;
			}
			else if (objPickup.type === 'cell')
			{
				objRobot_a.energy = Math.min(m_INTMAXENERGY, objRobot_a.energy + m_INTCELL);
			}
			else if (objPickup.type === 'revive')
			{
				for (intI = 0; intI < objPlayer.robots.length; intI++)
				{
					if (objPlayer.robots[intI].destroyed && (objRevived === null))
					{
						objRevived = objPlayer.robots[intI];
						objRevived.destroyed = false;
						objRevived.hp = objRevived.maxhp;
					}
				}
			}
			arrEvents_a.push({ type: 'pickup', player: objRobot_a.player, robot: objRobot_a.id, pickup: objPickup.type, c: objRobot_a.c, r: objRobot_a.r, revived: objRevived ? objRevived.id : '' });
		}

		if (objScrap)
		{
			removeItem(m_objState.scrap, objScrap);
			objPlayer.points++;
			arrEvents_a.push({ type: 'points', player: objRobot_a.player, points: 1, reason: 'scrap', c: objRobot_a.c, r: objRobot_a.r });
			// pillage: what the destroyed robot left
			if (objScrap.loot)
			{
				objRobot_a.ammo += objScrap.loot.ammo;
				objRobot_a.energy = Math.min(m_INTMAXENERGY, objRobot_a.energy + objScrap.loot.energy);
				if ((objScrap.loot.nukes > 0) && (objRobot_a.nukes === 0))
				{
					objRobot_a.nukes = 1;
				}
				arrEvents_a.push({ type: 'pillaged', player: objRobot_a.player, robot: objRobot_a.id, ammo: objScrap.loot.ammo, energy: objScrap.loot.energy, nukes: objScrap.loot.nukes, c: objRobot_a.c, r: objRobot_a.r });
			}
		}

		// a nuke from a stockpile (one at a time)
		objStock = itemAt(m_objState.stockpiles, objRobot_a.c, objRobot_a.r);
		if (objStock && (objStock.nukes > 0) && (objRobot_a.nukes === 0))
		{
			objStock.nukes--;
			objRobot_a.nukes = 1;
			arrEvents_a.push({ type: 'nukepicked', player: objRobot_a.player, robot: objRobot_a.id, left: objStock.nukes, c: objRobot_a.c, r: objRobot_a.r });
		}

		if (m_objState.mode === 'flag')
		{
			for (intI = 0; intI < m_objState.flags.length; intI++)
			{
				objFlag = m_objState.flags[intI];
				if ((objFlag.carrier === '') && (objFlag.c === objRobot_a.c) && (objFlag.r === objRobot_a.r))
				{
					if (objFlag.owner === objRobot_a.player)
					{
						if ((objFlag.c !== objFlag.home.c) || (objFlag.r !== objFlag.home.r))
						{
							objFlag.c = objFlag.home.c;
							objFlag.r = objFlag.home.r;
							arrEvents_a.push({ type: 'flagreturned', player: objRobot_a.player });
						}
					}
					else if ((objRobot_a.carrying === -1) && playerAlive(m_objState.players[objFlag.owner]))
					{
						objFlag.carrier = objRobot_a.id;
						objRobot_a.carrying = objFlag.owner;
						arrEvents_a.push({ type: 'flagtaken', player: objRobot_a.player, owner: objFlag.owner, robot: objRobot_a.id });
					}
				}
			}

			if ((objRobot_a.carrying !== -1) && isBaseCell(objRobot_a.player, objRobot_a.c, objRobot_a.r))
			{
				objFlag = m_objState.flags[objRobot_a.carrying];
				objFlag.carrier = '';
				objFlag.c = objFlag.home.c;
				objFlag.r = objFlag.home.r;
				objPlayer.captures++;
				objPlayer.points += 3;
				arrEvents_a.push({ type: 'captured', player: objRobot_a.player, owner: objRobot_a.carrying, captures: objPlayer.captures });
				arrEvents_a.push({ type: 'points', player: objRobot_a.player, points: 3, reason: 'flag', c: objRobot_a.c, r: objRobot_a.r });
				objRobot_a.carrying = -1;
			}
		}
	}

	function destroyRobot(objRobot_a, arrEvents_a)
	{
		var objFlag = null;
		var intC = objRobot_a.c;
		var intR = objRobot_a.r;
		var intNukes = 0;

		arrEvents_a.push({ type: 'destroyed', kind: 'robot', player: objRobot_a.player, robot: objRobot_a.id, c: objRobot_a.c, r: objRobot_a.r });
		if (objRobot_a.carrying !== -1)
		{
			objFlag = m_objState.flags[objRobot_a.carrying];
			objFlag.carrier = '';
			objFlag.c = objRobot_a.c;
			objFlag.r = objRobot_a.r;
			arrEvents_a.push({ type: 'flagdropped', owner: objRobot_a.carrying, c: objRobot_a.c, r: objRobot_a.r });
			objRobot_a.carrying = -1;
		}
		intNukes = objRobot_a.nukes;
		objRobot_a.nukes = 0;
		if (energyRules())
		{
			m_objState.scrap.push({ c: intC, r: intR, loot: { ammo: Math.min(objRobot_a.ammo, 1), energy: Math.floor(objRobot_a.energy / 2), nukes: 0 } });
		}
		else
		{
			m_objState.scrap.push({ c: intC, r: intR });
		}
		objRobot_a.onField = false;
		objRobot_a.destroyed = true;
		objRobot_a.cloak = 0;
		objRobot_a.c = -1;
		objRobot_a.r = -1;

		// a robot carrying a nuke takes it with it: it goes off where it stood
		if (intNukes > 0)
		{
			nukeBlast(intC, intR, -1, true, arrEvents_a);
		}
	}

	// a nuke going off at (c, r): splash damage to everything round it, any side; bIncludeCentre for a carrier's
	// (nothing is left in the middle) - an aimed nuke has already hit the middle
	function nukeBlast(intC_a, intR_a, intAttacker_a, blnCarried_a, arrEvents_a)
	{
		var arrVictims = [];
		var intDC = 0;
		var intDR = 0;
		var intI = 0;
		var objOccupant = null;

		arrEvents_a.push({ type: 'nukeblast', c: intC_a, r: intR_a, carried: blnCarried_a });
		for (intDC = -m_objAttacks.nuke.splash; intDC <= m_objAttacks.nuke.splash; intDC++)
		{
			for (intDR = -m_objAttacks.nuke.splash; intDR <= m_objAttacks.nuke.splash; intDR++)
			{
				if (((intDC !== 0) || (intDR !== 0)) && inBounds(intC_a + intDC, intR_a + intDR))
				{
					objOccupant = m_objThis.occupantAt(intC_a + intDC, intR_a + intDR);
					if (objOccupant)
					{
						arrVictims.push({ c: intC_a + intDC, r: intR_a + intDR });
					}
				}
			}
		}
		for (intI = 0; intI < arrVictims.length; intI++)
		{
			if (m_objThis.occupantAt(arrVictims[intI].c, arrVictims[intI].r))
			{
				damage(arrVictims[intI], m_objAttacks.nuke.splashDamage, intAttacker_a, arrEvents_a);
			}
		}
	}

	// a hit on a robot or a drone; intAttacker_a is the player (-1 for a drone)
	function damage(objTarget_a, intDamage_a, intAttacker_a, arrEvents_a)
	{
		var objOccupant = m_objThis.occupantAt(objTarget_a.c, objTarget_a.r);

		arrEvents_a.push({ type: 'hit', c: objTarget_a.c, r: objTarget_a.r, damage: intDamage_a, attacker: intAttacker_a });
		if (objOccupant.kind === 'robot')
		{
			objOccupant.robot.hp -= intDamage_a;
			if (objOccupant.robot.hp <= 0)
			{
				if (intAttacker_a !== -1)
				{
					m_objState.players[intAttacker_a].points += 3;
					arrEvents_a.push({ type: 'points', player: intAttacker_a, points: 3, reason: 'robot', c: objTarget_a.c, r: objTarget_a.r });
				}
				destroyRobot(objOccupant.robot, arrEvents_a);
			}
		}
		else
		{
			objOccupant.drone.hp -= intDamage_a;
			if (objOccupant.drone.hp <= 0)
			{
				arrEvents_a.push({ type: 'destroyed', kind: 'drone', c: objOccupant.drone.c, r: objOccupant.drone.r });
				m_objState.scrap.push({ c: objOccupant.drone.c, r: objOccupant.drone.r });
				removeItem(m_objState.drones, objOccupant.drone);
				if (intAttacker_a !== -1)
				{
					m_objState.players[intAttacker_a].points += 2;
					arrEvents_a.push({ type: 'points', player: intAttacker_a, points: 2, reason: 'drone', c: objTarget_a.c, r: objTarget_a.r });
				}
			}
		}
	}

	// the rendered enemies: after each round every drone closes in on the nearest robot and strikes when next to one
	function dronesAct(arrEvents_a)
	{
		var arrDrones = m_objState.drones.slice(0);
		var objDrone = null;
		var objTarget = null;
		var intBest = 0;
		var intD = 0;
		var intStep = 0;
		var intP = 0;
		var intR = 0;
		var intDC = 0;
		var intDR = 0;
		var objRobot = null;
		var objMove = null;
		var intMoveDistance = 0;

		for (intD = 0; intD < arrDrones.length; intD++)
		{
			objDrone = arrDrones[intD];
			if (m_objState.drones.indexOf(objDrone) !== -1)
			{
				objTarget = null;
				intBest = 9999;
				for (intP = 0; intP < m_objState.players.length; intP++)
				{
					for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
					{
						objRobot = m_objState.players[intP].robots[intR];
						if (objRobot.onField && !(objRobot.cloak > 0) && (distance(objDrone.c, objDrone.r, objRobot.c, objRobot.r) < intBest))
						{
							intBest = distance(objDrone.c, objDrone.r, objRobot.c, objRobot.r);
							objTarget = objRobot;
						}
					}
				}

				if (objTarget)
				{
					for (intStep = 0; (intStep < 2) && (distance(objDrone.c, objDrone.r, objTarget.c, objTarget.r) > 1); intStep++)
					{
						objMove = null;
						intMoveDistance = distance(objDrone.c, objDrone.r, objTarget.c, objTarget.r);
						for (intDC = -1; intDC <= 1; intDC++)
						{
							for (intDR = -1; intDR <= 1; intDR++)
							{
								if (isFree(objDrone.c + intDC, objDrone.r + intDR) && (distance(objDrone.c + intDC, objDrone.r + intDR, objTarget.c, objTarget.r) < intMoveDistance))
								{
									intMoveDistance = distance(objDrone.c + intDC, objDrone.r + intDR, objTarget.c, objTarget.r);
									objMove = { c: objDrone.c + intDC, r: objDrone.r + intDR };
								}
							}
						}
						if (objMove)
						{
							arrEvents_a.push({ type: 'dronemoved', c: objMove.c, r: objMove.r, fromc: objDrone.c, fromr: objDrone.r });
							objDrone.c = objMove.c;
							objDrone.r = objMove.r;
						}
					}

					if (objTarget.onField && (distance(objDrone.c, objDrone.r, objTarget.c, objTarget.r) <= 1))
					{
						arrEvents_a.push({ type: 'dronestrike', c: objTarget.c, r: objTarget.r, fromc: objDrone.c, fromr: objDrone.r });
						damage(objTarget, 1, -1, arrEvents_a);
					}
				}
			}
		}
	}

	// robots each player has: the game's choice (1 - 99), 6 if it made none
	function robotsEach()
	{
		var intResult = m_INTROBOTS;
		var intChosen = (objOptions_a && (objOptions_a.robots !== undefined)) ? parseInt(objOptions_a.robots, 10) : 0;

		if (intChosen >= 1)
		{
			intResult = Math.min(99, intChosen);
		}

		return intResult;
	}

	function checkWinner()
	{
		var arrAlive = [];
		var objTeams = {};
		var arrTeams = [];
		var intP = 0;
		var objResult = null;

		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			if (playerAlive(m_objState.players[intP]))
			{
				arrAlive.push(intP);
				if (!objTeams[m_objState.players[intP].team])
				{
					objTeams[m_objState.players[intP].team] = true;
					arrTeams.push(m_objState.players[intP].team);
				}
			}
			if ((m_objState.mode === 'flag') && (m_objState.players[intP].captures >= m_INTFLAGSTOWIN))
			{
				objResult = { players: [intP], reason: 'flags' };
			}
		}

		if (objResult === null)
		{
			if (m_objState.players.length === 1)
			{
				if (arrAlive.length === 0)
				{
					objResult = { players: [], reason: 'drones' };
				}
				else if (m_objState.drones.length === 0)
				{
					objResult = { players: [0], reason: 'cleared' };
				}
			}
			else if (m_objState.mode === 'teams')
			{
				if (arrTeams.length <= 1)
				{
					objResult = { players: arrAlive, team: arrTeams[0] || 0, reason: 'team' };
				}
			}
			else if (arrAlive.length <= 1)
			{
				objResult = { players: arrAlive, reason: 'last' };
			}
		}

		m_objState.winner = objResult;
	}

	// who may act now: turn based, the player whose turn it is; round based, anyone still in who hasn't ended the round
	function canAct(intPlayer_a)
	{
		var blnResult = false;

		if (m_objState.winner === null)
		{
			if (m_objState.rounds)
			{
				blnResult = playerAlive(m_objState.players[intPlayer_a]) && !m_objState.players[intPlayer_a].roundDone;
			}
			else
			{
				blnResult = (intPlayer_a === m_objState.current);
			}
		}

		return blnResult;
	}

	function currentPlayerOwns(objRobot_a)
	{
		return (objRobot_a && canAct(objRobot_a.player));
	}

	// public

	this.attacks = m_objAttacks;

	this.getState = function()
	{
		return m_objState;
	};

	this.isPassable = function(intC_a, intR_a)
	{
		return (inBounds(intC_a, intR_a) && (m_objState.terrain[intR_a][intC_a] === 0));
	};

	// what stands on a square: a robot, a drone, or null
	this.occupantAt = function(intC_a, intR_a)
	{
		var objResult = null;
		var intP = 0;
		var intR = 0;
		var objRobot = null;
		var objDrone = itemAt(m_objState.drones, intC_a, intR_a);

		if (objDrone)
		{
			objResult = { kind: 'drone', drone: objDrone };
		}
		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
			{
				objRobot = m_objState.players[intP].robots[intR];
				if (objRobot.onField && (objRobot.c === intC_a) && (objRobot.r === intR_a))
				{
					objResult = { kind: 'robot', robot: objRobot, player: intP };
				}
			}
		}

		return objResult;
	};

	this.isBaseCell = isBaseCell;
	this.areAllies = areAllies;
	this.countRobots = countRobots;
	this.findRobot = findRobot;

	this.allowedOnField = function(intPlayer_a)
	{
		return Math.min(m_INTMAXFIELD, robotsEach(), 1 + Math.floor(m_objState.players[intPlayer_a].turns / 2));
	};

	this.canDeploy = function(intPlayer_a)
	{
		var objPlayer = m_objState.players[intPlayer_a];

		return (canAct(intPlayer_a) && !objPlayer.deployedThisTurn && (countRobots(objPlayer, 'reserve') > 0) && (countRobots(objPlayer, 'field') < m_objThis.allowedOnField(intPlayer_a)));
	};

	this.deployCells = function(intPlayer_a)
	{
		var arrResult = [];
		var arrBase = m_objState.players[intPlayer_a].base;
		var intI = 0;

		if (m_objThis.canDeploy(intPlayer_a))
		{
			for (intI = 0; intI < arrBase.length; intI++)
			{
				if (isFree(arrBase[intI].c, arrBase[intI].r))
				{
					arrResult.push({ c: arrBase[intI].c, r: arrBase[intI].r });
				}
			}
			arrResult = arrResult.concat(reach(0, 0, m_INTMOVE - 1, arrBase));
		}

		return arrResult;
	};

	this.deploy = function(intPlayer_a, intC_a, intR_a)
	{
		var objResult = { ok: false, events: [] };
		var objPlayer = m_objState.players[intPlayer_a];
		var objRobot = null;
		var intI = 0;

		if (containsCell(m_objThis.deployCells(intPlayer_a), intC_a, intR_a))
		{
			for (intI = 0; intI < objPlayer.robots.length; intI++)
			{
				if ((objRobot === null) && !objPlayer.robots[intI].onField && !objPlayer.robots[intI].destroyed)
				{
					objRobot = objPlayer.robots[intI];
				}
			}
			objRobot.onField = true;
			objRobot.c = intC_a;
			objRobot.r = intR_a;
			objRobot.moved = true;
			objPlayer.deployedThisTurn = true;
			objResult.ok = true;
			objResult.events.push({ type: 'deployed', player: intPlayer_a, robot: objRobot.id, c: intC_a, r: intR_a });
			collect(objRobot, objResult.events);
			checkWinner();
		}

		return objResult;
	};

	this.moveCells = function(strRobotID_a)
	{
		var arrResult = [];
		var objRobot = findRobot(strRobotID_a);

		if (currentPlayerOwns(objRobot) && objRobot.onField && !objRobot.moved && (moveSteps(objRobot) > 0))
		{
			arrResult = reach(objRobot.c, objRobot.r, moveSteps(objRobot));
		}

		return arrResult;
	};

	// how far a robot can go now: 3, or under the energy rules as far as its energy lasts (a square each)
	function moveSteps(objRobot_a)
	{
		return energyRules() ? Math.min(m_INTMOVE, objRobot_a.energy) : m_INTMOVE;
	}

	// the fewest steps from a robot to a square it can reach
	function stepsTo(objRobot_a, intC_a, intR_a)
	{
		var intResult = moveSteps(objRobot_a);
		var intK = 0;

		for (intK = moveSteps(objRobot_a); intK >= 1; intK--)
		{
			if (containsCell(reach(objRobot_a.c, objRobot_a.r, intK), intC_a, intR_a))
			{
				intResult = intK;
			}
		}

		return intResult;
	}

	this.move = function(strRobotID_a, intC_a, intR_a)
	{
		var objResult = { ok: false, events: [] };
		var objRobot = findRobot(strRobotID_a);

		if (containsCell(m_objThis.moveCells(strRobotID_a), intC_a, intR_a))
		{
			if (energyRules())
			{
				objRobot.energy -= stepsTo(objRobot, intC_a, intR_a);
			}
			objResult.events.push({ type: 'moved', player: objRobot.player, robot: objRobot.id, c: intC_a, r: intR_a, fromc: objRobot.c, fromr: objRobot.r });
			objRobot.c = intC_a;
			objRobot.r = intR_a;
			objRobot.moved = true;
			objResult.ok = true;
			collect(objRobot, objResult.events);
			checkWinner();
		}

		return objResult;
	};

	// enemy squares (robots of other sides, drones) an attack of this robot can reach
	this.attackTargets = function(strRobotID_a, strAttack_a)
	{
		var arrResult = [];
		var objRobot = findRobot(strRobotID_a);
		var objAttack = m_objAttacks[strAttack_a];
		var intRange = 0;
		var intP = 0;
		var intR = 0;
		var intD = 0;
		var objOther = null;

		if (currentPlayerOwns(objRobot) && objRobot.onField && !objRobot.attacked && objAttack && (!objAttack.ammo || (objRobot.ammo > 0)) && attackAllowed(objRobot, objAttack))
		{
			intRange = objAttack.range + (objAttack.nuke ? 0 : objRobot.rangeBonus);
			for (intP = 0; intP < m_objState.players.length; intP++)
			{
				if (!areAllies(intP, objRobot.player))
				{
					for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
					{
						objOther = m_objState.players[intP].robots[intR];
						if (objOther.onField && !(objOther.cloak > 0) && (distance(objRobot.c, objRobot.r, objOther.c, objOther.r) <= intRange) && (!objAttack.line || inLine(objRobot.c, objRobot.r, objOther.c, objOther.r)))
						{
							arrResult.push({ c: objOther.c, r: objOther.r });
						}
					}
				}
			}
			for (intD = 0; intD < m_objState.drones.length; intD++)
			{
				if ((distance(objRobot.c, objRobot.r, m_objState.drones[intD].c, m_objState.drones[intD].r) <= intRange) && (!objAttack.line || inLine(objRobot.c, objRobot.r, m_objState.drones[intD].c, m_objState.drones[intD].r)))
				{
					arrResult.push({ c: m_objState.drones[intD].c, r: m_objState.drones[intD].r });
				}
			}
		}

		return arrResult;
	};

	// can this robot use this attack at all: classic rules have only the classic ones; under the energy rules it needs
	// the energy (and a nuke for the nuke)
	function attackAllowed(objRobot_a, objAttack_a)
	{
		var blnResult = true;

		if (!energyRules())
		{
			blnResult = !objAttack_a.energyRules;
		}
		else
		{
			blnResult = (objRobot_a.energy >= objAttack_a.energy) && (!objAttack_a.nuke || (objRobot_a.nukes > 0));
		}

		return blnResult;
	}

	// a straight line (8 directions) with nothing in between: no rock, nothing out of play, no pieces
	function inLine(intC1_a, intR1_a, intC2_a, intR2_a)
	{
		var intDC = intC2_a - intC1_a;
		var intDR = intR2_a - intR1_a;
		var intSteps = Math.max(Math.abs(intDC), Math.abs(intDR));
		var blnResult = ((intDC === 0) || (intDR === 0) || (Math.abs(intDC) === Math.abs(intDR)));
		var intI = 0;
		var intC = 0;
		var intR = 0;

		for (intI = 1; blnResult && (intI < intSteps); intI++)
		{
			intC = intC1_a + Math.round(intDC / intSteps * intI);
			intR = intR1_a + Math.round(intDR / intSteps * intI);
			if ((m_objState.terrain[intR][intC] === 1) || (m_objState.terrain[intR][intC] === 3) || (m_objThis.occupantAt(intC, intR) !== null))
			{
				blnResult = false;
			}
		}

		return blnResult;
	}

	// the attacks this robot can make, each with its targets; with a square, only those that reach that square
	this.attackOptions = function(strRobotID_a, intC_a, intR_a)
	{
		var arrResult = [];
		var strAttack = '';
		var arrTargets = null;

		for (strAttack in m_objAttacks)
		{
			if (m_objAttacks.hasOwnProperty(strAttack))
			{
				arrTargets = m_objThis.attackTargets(strRobotID_a, strAttack);
				if ((arrTargets.length > 0) && ((intC_a === undefined) || containsCell(arrTargets, intC_a, intR_a)))
				{
					arrResult.push({ attack: strAttack, title: m_objAttacks[strAttack].title + ((energyRules() && (m_objAttacks[strAttack].energy > 0)) ? ' ' + m_objAttacks[strAttack].energy + 'E' : ''), targets: arrTargets, energy: energyRules() ? m_objAttacks[strAttack].energy : 0 });
				}
			}
		}

		return arrResult;
	};

	// an attack lands: tesla hits every enemy in reach (from where the robot is now), anything else the square aimed at
	function fire(objRobot_a, strAttack_a, intC_a, intR_a, arrEvents_a)
	{
		var objRobot = objRobot_a;
		var objAttack = m_objAttacks[strAttack_a];
		var objResult = { events: arrEvents_a };
		var arrHits = null;
		var intI = 0;

		if (objAttack.area)
		{
			// tesla: every enemy within range, cloaked or not
			arrHits = areaTargets(objRobot, objAttack.range);
			objResult.events.push({ type: 'attack', player: objRobot.player, robot: objRobot.id, attack: strAttack_a, c: intC_a, r: intR_a, fromc: objRobot.c, fromr: objRobot.r, targets: arrHits });
			for (intI = 0; intI < arrHits.length; intI++)
			{
				if (m_objThis.occupantAt(arrHits[intI].c, arrHits[intI].r))
				{
					damage(arrHits[intI], objAttack.damage, objRobot.player, objResult.events);
				}
			}
		}
		else
		{
			objResult.events.push({ type: 'attack', player: objRobot.player, robot: objRobot.id, attack: strAttack_a, c: intC_a, r: intR_a, fromc: objRobot.c, fromr: objRobot.r });
			// round based the square may be empty by now (the target went first): the shot flies and hits nothing
			if (m_objThis.occupantAt(intC_a, intR_a))
			{
				damage({ c: intC_a, r: intR_a }, objAttack.damage, objRobot.player, objResult.events);
			}
			if (objAttack.nuke)
			{
				nukeBlast(intC_a, intR_a, objRobot.player, false, objResult.events);
			}
		}
	}

	this.attack = function(strRobotID_a, strAttack_a, intC_a, intR_a)
	{
		var objResult = { ok: false, events: [] };
		var objRobot = findRobot(strRobotID_a);

		var objAttack = m_objAttacks[strAttack_a];
		var arrHits = null;
		var intI = 0;

		if (containsCell(m_objThis.attackTargets(strRobotID_a, strAttack_a), intC_a, intR_a))
		{
			objRobot.attacked = true;
			if (objAttack.ammo)
			{
				objRobot.ammo--;
			}
			if (energyRules())
			{
				objRobot.energy -= objAttack.energy;
			}
			if (objAttack.nuke)
			{
				objRobot.nukes--;
			}
			if (objRobot.cloak > 0)
			{
				objRobot.cloak = 0;
				objResult.events.push({ type: 'revealed', player: objRobot.player, robot: objRobot.id, c: objRobot.c, r: objRobot.r });
			}
			objResult.ok = true;
			if (m_objState.rounds)
			{
				// round based: aimed now, fired with everyone else's when the round ends
				m_objState.pending.push({ player: objRobot.player, robot: objRobot.id, attack: strAttack_a, c: intC_a, r: intR_a });
				objResult.events.push({ type: 'aimed', player: objRobot.player, robot: objRobot.id, attack: strAttack_a, c: intC_a, r: intR_a, fromc: objRobot.c, fromr: objRobot.r });
			}
			else
			{
				fire(objRobot, strAttack_a, intC_a, intR_a, objResult.events);
			}
			checkWinner();
		}

		return objResult;
	};

	// enemies (robots of other sides, cloaked too, and drones) within range of a robot
	function areaTargets(objRobot_a, intRange_a)
	{
		var arrResult = [];
		var intP = 0;
		var intR = 0;
		var intD = 0;
		var objOther = null;

		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			if (!areAllies(intP, objRobot_a.player))
			{
				for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
				{
					objOther = m_objState.players[intP].robots[intR];
					if (objOther.onField && (distance(objRobot_a.c, objRobot_a.r, objOther.c, objOther.r) <= intRange_a))
					{
						arrResult.push({ c: objOther.c, r: objOther.r });
					}
				}
			}
		}
		for (intD = 0; intD < m_objState.drones.length; intD++)
		{
			if (distance(objRobot_a.c, objRobot_a.r, m_objState.drones[intD].c, m_objState.drones[intD].r) <= intRange_a)
			{
				arrResult.push({ c: m_objState.drones[intD].c, r: m_objState.drones[intD].r });
			}
		}

		return arrResult;
	}

	// invisibility (energy rules): a quarter of the robot's energy, until its owner's next turn ends; it can't be
	// targeted and drones ignore it, but tesla and nukes still catch it; attacking ends it
	this.cloakCost = function(strRobotID_a)
	{
		var objRobot = findRobot(strRobotID_a);

		return Math.max(1, Math.ceil(objRobot.energy / 4));
	};

	this.canCloak = function(strRobotID_a)
	{
		var objRobot = findRobot(strRobotID_a);

		return (energyRules() && (m_objState.winner === null) && currentPlayerOwns(objRobot) && objRobot.onField && !objRobot.attacked && (objRobot.cloak === 0) && (objRobot.energy >= 1));
	};

	this.cloak = function(strRobotID_a)
	{
		var objResult = { ok: false, events: [] };
		var objRobot = findRobot(strRobotID_a);
		var intCost = 0;

		if (m_objThis.canCloak(strRobotID_a))
		{
			intCost = m_objThis.cloakCost(strRobotID_a);
			objRobot.energy -= intCost;
			objRobot.cloak = 2;
			objResult.ok = true;
			objResult.events.push({ type: 'cloaked', player: objRobot.player, robot: objRobot.id, cost: intCost, c: objRobot.c, r: objRobot.r });
		}

		return objResult;
	};

	// a player's turn (or round) over: its count, energy back, cloaks wear off, its robots free to move and fire again
	function finishTurnFor(objPlayer_a, arrEvents_a)
	{
		var objRobot = null;
		var intI = 0;

		objPlayer_a.turns++;
		objPlayer_a.deployedThisTurn = false;
		for (intI = 0; intI < objPlayer_a.robots.length; intI++)
		{
			objRobot = objPlayer_a.robots[intI];
			if (energyRules() && objRobot.onField)
			{
				objRobot.energy = Math.min(m_INTMAXENERGY, objRobot.energy + ((!objRobot.moved && !objRobot.attacked) ? m_INTWAITCHARGE : m_INTRECHARGE));
			}
			if (objRobot.cloak > 0)
			{
				objRobot.cloak--;
				if ((objRobot.cloak === 0) && objRobot.onField)
				{
					arrEvents_a.push({ type: 'revealed', player: objRobot.player, robot: objRobot.id, c: objRobot.c, r: objRobot.r });
				}
			}
			objRobot.moved = false;
			objRobot.attacked = false;
		}
	}

	// everyone has played: the drones move, the round count goes on, pickups and new drones may appear
	function stepWorld(arrEvents_a)
	{
		var objCell = null;

		dronesAct(arrEvents_a);
		m_objState.round++;
		if (random() < 0.5)
		{
			spawnPickup();
		}
		if ((m_objState.round % 3) === 0)
		{
			objCell = randomFreeCell(4);
			if (objCell)
			{
				m_objState.drones.push({ id: 'd' + m_objState.nextDrone, c: objCell.c, r: objCell.r, hp: 2, maxhp: 2 });
				m_objState.nextDrone++;
				arrEvents_a.push({ type: 'dronearrived', c: objCell.c, r: objCell.r });
			}
		}
		arrEvents_a.push({ type: 'round', round: m_objState.round });
	}

	// next player still in the game; after everyone has had a turn the drones move and new pickups may appear
	this.endTurn = function()
	{
		var objResult = { ok: false, events: [] };
		var intNext = m_objState.current;
		var intTries = 0;

		if ((m_objState.winner === null) && !m_objState.rounds)
		{
			finishTurnFor(m_objState.players[m_objState.current], objResult.events);
			intNext = (intNext + 1) % m_objState.players.length;
			while (!playerAlive(m_objState.players[intNext]) && (intTries < m_objState.players.length))
			{
				intNext = (intNext + 1) % m_objState.players.length;
				intTries++;
			}
			if (intNext <= m_objState.current)
			{
				stepWorld(objResult.events);
			}
			m_objState.current = intNext;
			objResult.ok = true;
			objResult.events.push({ type: 'turn', player: intNext });
			checkWinner();
		}
		return objResult;
	};

	// round based: a player is done for this round; when everyone still in is, the round is fought out
	this.endRound = function(intPlayer_a)
	{
		var objResult = { ok: false, events: [] };
		var blnAllDone = true;
		var intP = 0;

		if (m_objState.rounds && canAct(intPlayer_a))
		{
			m_objState.players[intPlayer_a].roundDone = true;
			objResult.ok = true;
			objResult.events.push({ type: 'roundended', player: intPlayer_a });
			for (intP = 0; intP < m_objState.players.length; intP++)
			{
				if (playerAlive(m_objState.players[intP]) && !m_objState.players[intP].roundDone)
				{
					blnAllDone = false;
				}
			}
			if (blnAllDone)
			{
				fightRound(objResult.events);
			}
		}
		return objResult;
	};

	// the round's attacks fire in a random order: one whose robot has gone by then doesn't fire, and what it aimed at
	// may already be gone (so whoever fires first may take the points); then everyone's turn ends and the world moves
	function fightRound(arrEvents_a)
	{
		var arrPending = m_objState.pending.slice(0);
		var objAttack = null;
		var objRobot = null;
		var intI = 0;
		var intJ = 0;

		for (intI = arrPending.length - 1; intI > 0; intI--)
		{
			intJ = Math.floor(random() * (intI + 1));
			objAttack = arrPending[intI];
			arrPending[intI] = arrPending[intJ];
			arrPending[intJ] = objAttack;
		}
		m_objState.pending = [];
		arrEvents_a.push({ type: 'fight', attacks: arrPending.length });
		for (intI = 0; intI < arrPending.length; intI++)
		{
			objAttack = arrPending[intI];
			objRobot = findRobot(objAttack.robot);
			if (objRobot && objRobot.onField && !objRobot.destroyed && (m_objState.winner === null))
			{
				fire(objRobot, objAttack.attack, objAttack.c, objAttack.r, arrEvents_a);
				checkWinner();
			}
			else if (m_objState.winner === null)
			{
				arrEvents_a.push({ type: 'fizzled', player: objAttack.player, robot: objAttack.robot, attack: objAttack.attack, c: objAttack.c, r: objAttack.r });
			}
		}
		if (m_objState.winner === null)
		{
			for (intI = 0; intI < m_objState.players.length; intI++)
			{
				if (playerAlive(m_objState.players[intI]))
				{
					finishTurnFor(m_objState.players[intI], arrEvents_a);
				}
				m_objState.players[intI].roundDone = false;
			}
			stepWorld(arrEvents_a);
			checkWinner();
		}
	}

	// round based: who can still act this round (true for the player whose turn it is, turn based)
	this.canAct = function(intPlayer_a)
	{
		return canAct(intPlayer_a);
	};

	// ---- computer players --------------------------------------------------------------------------------
	// chooseAction(player): the next thing a computer player does, one step at a time:
	// { type: 'deploy', c, r } | { type: 'attack', robot, attack, c, r } | { type: 'move', robot, c, r } | { type: 'end' }
	// It brings a robot out towards the fight, attacks when something's in range (a kill first, a flag carrier, its
	// best damage), and otherwise moves towards what it wants: the nearest enemy, health when it's hurt, the enemy's
	// flag, or home with a flag it's carrying

	function enemiesOf(intPlayer_a)
	{
		var arrResult = [];
		var intP = 0;
		var intR = 0;
		var intD = 0;
		var objRobot = null;

		for (intP = 0; intP < m_objState.players.length; intP++)
		{
			if (!areAllies(intP, intPlayer_a))
			{
				for (intR = 0; intR < m_objState.players[intP].robots.length; intR++)
				{
					objRobot = m_objState.players[intP].robots[intR];
					if (objRobot.onField)
					{
						arrResult.push({ c: objRobot.c, r: objRobot.r });
					}
				}
			}
		}
		for (intD = 0; intD < m_objState.drones.length; intD++)
		{
			arrResult.push({ c: m_objState.drones[intD].c, r: m_objState.drones[intD].r });
		}

		return arrResult;
	}

	function nearestTo(intC_a, intR_a, arrCells_a)
	{
		var objResult = null;
		var intBest = 99999;
		var intI = 0;
		var intD = 0;

		for (intI = 0; intI < arrCells_a.length; intI++)
		{
			intD = distance(intC_a, intR_a, arrCells_a[intI].c, arrCells_a[intI].r);
			if (intD < intBest)
			{
				intBest = intD;
				objResult = arrCells_a[intI];
			}
		}

		return objResult;
	}

	// where a robot wants to go
	function goalFor(objRobot_a)
	{
		var objResult = energyGoalFor(objRobot_a);
		var arrFlags = [];
		var arrHealth = [];
		var intI = 0;
		var objFlag = null;

		if ((m_objState.mode === 'flag') && (objRobot_a.carrying !== -1))
		{
			objResult = nearestTo(objRobot_a.c, objRobot_a.r, m_objState.players[objRobot_a.player].base);
		}
		else if (objResult === null)
		{
			if (objRobot_a.hp <= 1)
			{
				for (intI = 0; intI < m_objState.pickups.length; intI++)
				{
					if (m_objState.pickups[intI].type === 'health')
					{
						arrHealth.push(m_objState.pickups[intI]);
					}
				}
				objResult = nearestTo(objRobot_a.c, objRobot_a.r, arrHealth);
			}
			if ((objResult === null) && (m_objState.mode === 'flag'))
			{
				for (intI = 0; intI < m_objState.flags.length; intI++)
				{
					objFlag = m_objState.flags[intI];
					if ((objFlag.carrier === '') && !areAllies(objFlag.owner, objRobot_a.player) && playerAlive(m_objState.players[objFlag.owner]))
					{
						arrFlags.push({ c: objFlag.c, r: objFlag.r });
					}
				}
				objResult = nearestTo(objRobot_a.c, objRobot_a.r, arrFlags);
			}
			if (objResult === null)
			{
				objResult = nearestTo(objRobot_a.c, objRobot_a.r, enemiesOf(objRobot_a.player));
			}
		}

		return objResult;
	}

	// energy rules: what's worth going for before the fight: a cell when low, a nuke (one robot of a player fetches
	// it), a wreck to pillage close by
	function energyGoalFor(objRobot_a)
	{
		var objResult = null;
		var arrCells = [];
		var arrStocks = [];
		var arrWrecks = [];
		var intI = 0;
		var intR = 0;
		var blnFetching = false;
		var objNearest = null;

		if (energyRules())
		{
			for (intI = 0; intI < m_objState.pickups.length; intI++)
			{
				if (m_objState.pickups[intI].type === 'cell')
				{
					arrCells.push(m_objState.pickups[intI]);
				}
			}
			for (intI = 0; intI < m_objState.stockpiles.length; intI++)
			{
				if (m_objState.stockpiles[intI].nukes > 0)
				{
					arrStocks.push(m_objState.stockpiles[intI]);
				}
			}
			for (intI = 0; intI < m_objState.scrap.length; intI++)
			{
				if (m_objState.scrap[intI].loot && (distance(objRobot_a.c, objRobot_a.r, m_objState.scrap[intI].c, m_objState.scrap[intI].r) <= 4))
				{
					arrWrecks.push(m_objState.scrap[intI]);
				}
			}
			// one nuke carrier at a time for a player: the first robot without one goes for the stockpile
			for (intR = 0; intR < m_objState.players[objRobot_a.player].robots.length; intR++)
			{
				if (m_objState.players[objRobot_a.player].robots[intR].onField && (m_objState.players[objRobot_a.player].robots[intR].nukes > 0))
				{
					blnFetching = true;
				}
			}

			if ((objRobot_a.energy <= 4) && (arrCells.length > 0))
			{
				objNearest = nearestTo(objRobot_a.c, objRobot_a.r, arrCells);
				if (distance(objRobot_a.c, objRobot_a.r, objNearest.c, objNearest.r) <= 6)
				{
					objResult = objNearest;
				}
			}
			if ((objResult === null) && (arrWrecks.length > 0))
			{
				objResult = nearestTo(objRobot_a.c, objRobot_a.r, arrWrecks);
			}
			if ((objResult === null) && !blnFetching && (objRobot_a.nukes === 0) && (arrStocks.length > 0) && (firstRobotWithout(objRobot_a.player) === objRobot_a))
			{
				objResult = nearestTo(objRobot_a.c, objRobot_a.r, arrStocks);
			}
		}

		return objResult;
	}

	function firstRobotWithout(intPlayer_a)
	{
		var objResult = null;
		var intR = 0;
		var objRobot = null;

		for (intR = 0; intR < m_objState.players[intPlayer_a].robots.length; intR++)
		{
			objRobot = m_objState.players[intPlayer_a].robots[intR];
			if ((objResult === null) && objRobot.onField && (objRobot.nukes === 0))
			{
				objResult = objRobot;
			}
		}

		return objResult;
	}

	// what an attack would do: (enemy damage, enemy kills) against (own side's damage, own side's kills)
	function hitValue(objRobot_a, intC_a, intR_a, intDamage_a)
	{
		var objResult = { score: 0, own: 0 };
		var objOccupant = m_objThis.occupantAt(intC_a, intR_a);
		var intHP = 0;
		var blnOwn = false;

		if (objOccupant)
		{
			intHP = (objOccupant.kind === 'robot') ? objOccupant.robot.hp : objOccupant.drone.hp;
			blnOwn = (objOccupant.kind === 'robot') && areAllies(objOccupant.robot.player, objRobot_a.player);
			if (blnOwn)
			{
				objResult.own = Math.min(intDamage_a, intHP) * 10 + ((intHP <= intDamage_a) ? 100 : 0);
			}
			else
			{
				objResult.score = Math.min(intDamage_a, intHP) * 10 + ((intHP <= intDamage_a) ? 100 : 0) + ((objOccupant.kind === 'robot') ? 5 + ((objOccupant.robot.carrying !== -1) ? 50 : 0) + ((objOccupant.robot.nukes > 0) ? 60 : 0) : 0);
			}
		}

		return objResult;
	}

	// a nuke landing at (c, r): what it does to everyone round it
	function nukeValue(objRobot_a, intC_a, intR_a)
	{
		var intScore = hitValue(objRobot_a, intC_a, intR_a, m_objAttacks.nuke.damage).score;
		var intOwn = 0;
		var intDC = 0;
		var intDR = 0;
		var objValue = null;

		for (intDC = -m_objAttacks.nuke.splash; intDC <= m_objAttacks.nuke.splash; intDC++)
		{
			for (intDR = -m_objAttacks.nuke.splash; intDR <= m_objAttacks.nuke.splash; intDR++)
			{
				if (((intDC !== 0) || (intDR !== 0)) && inBounds(intC_a + intDC, intR_a + intDR))
				{
					if ((objRobot_a.c === intC_a + intDC) && (objRobot_a.r === intR_a + intDR))
					{
						intOwn += 100;
					}
					else
					{
						objValue = hitValue(objRobot_a, intC_a + intDC, intR_a + intDR, m_objAttacks.nuke.splashDamage);
						intScore += objValue.score;
						intOwn += objValue.own;
					}
				}
			}
		}

		return intScore - intOwn * 2;
	}

	function bestAttack(objRobot_a)
	{
		var objResult = null;
		var intBest = -1;
		var arrOptions = m_objThis.attackOptions(objRobot_a.id);
		var intO = 0;
		var intT = 0;
		var objTarget = null;
		var objOccupant = null;
		var intHP = 0;
		var intScore = 0;

		for (intO = 0; intO < arrOptions.length; intO++)
		{
			for (intT = 0; intT < arrOptions[intO].targets.length; intT++)
			{
				objTarget = arrOptions[intO].targets[intT];
				objOccupant = m_objThis.occupantAt(objTarget.c, objTarget.r);
				intHP = (objOccupant.kind === 'robot') ? objOccupant.robot.hp : objOccupant.drone.hp;
				intScore = m_objAttacks[arrOptions[intO].attack].damage * 10;
				if (intHP <= m_objAttacks[arrOptions[intO].attack].damage)
				{
					intScore += 100;
				}
				if (objOccupant.kind === 'robot')
				{
					intScore += 5 + ((objOccupant.robot.carrying !== -1) ? 50 : 0) + ((objOccupant.robot.nukes > 0) ? 60 : 0);
				}
				if (m_objAttacks[arrOptions[intO].attack].ammo)
				{
					intScore -= 3;
				}
				if (energyRules())
				{
					intScore = energyScore(objRobot_a, arrOptions[intO].attack, objTarget, intScore);
				}
				if ((intScore > intBest) && (intScore >= 0))
				{
					intBest = intScore;
					objResult = { type: 'attack', robot: objRobot_a.id, attack: arrOptions[intO].attack, c: objTarget.c, r: objTarget.r };
				}
			}
		}

		return objResult;
	}

	// an attack's worth under the energy rules: tesla counts everyone it hits, a nuke its whole blast (and only if it's
	// well worth it), energy spent costs a little (cheaper is better when it does as much)
	function energyScore(objRobot_a, strAttack_a, objTarget_a, intScore_a)
	{
		var intResult = intScore_a;
		var arrHits = null;
		var intI = 0;

		if (strAttack_a === 'tesla')
		{
			arrHits = areaTargets(objRobot_a, m_objAttacks.tesla.range);
			intResult = 0;
			for (intI = 0; intI < arrHits.length; intI++)
			{
				intResult += hitValue(objRobot_a, arrHits[intI].c, arrHits[intI].r, m_objAttacks.tesla.damage).score;
			}
			if (arrHits.length < 2)
			{
				intResult -= 40;
			}
		}
		else if (strAttack_a === 'nuke')
		{
			intResult = nukeValue(objRobot_a, objTarget_a.c, objTarget_a.r);
			if (intResult < 90)
			{
				intResult = -1;
			}
		}
		intResult -= m_objAttacks[strAttack_a].energy * 3;

		return intResult;
	}

	function bestMove(objRobot_a)
	{
		var objResult = null;
		var objGoal = goalFor(objRobot_a);
		var arrCells = (energyRules() && (objRobot_a.energy <= 2) && !enemyWithin(objRobot_a, 4)) ? [] : m_objThis.moveCells(objRobot_a.id);
		var intNow = 0;
		var intBest = 0;
		var intI = 0;
		var intD = 0;

		if (objGoal !== null)
		{
			intNow = distance(objRobot_a.c, objRobot_a.r, objGoal.c, objGoal.r);
			intBest = intNow;
			for (intI = 0; intI < arrCells.length; intI++)
			{
				intD = distance(arrCells[intI].c, arrCells[intI].r, objGoal.c, objGoal.r) - (itemAt(m_objState.pickups, arrCells[intI].c, arrCells[intI].r) ? 1 : 0);
				if (intD < intBest)
				{
					intBest = intD;
					objResult = { type: 'move', robot: objRobot_a.id, c: arrCells[intI].c, r: arrCells[intI].r };
				}
			}
		}

		return objResult;
	}

	function enemyWithin(objRobot_a, intDistance_a)
	{
		var arrEnemies = enemiesOf(objRobot_a.player);
		var blnResult = false;
		var intI = 0;

		for (intI = 0; intI < arrEnemies.length; intI++)
		{
			if (distance(objRobot_a.c, objRobot_a.r, arrEnemies[intI].c, arrEnemies[intI].r) <= intDistance_a)
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	this.chooseAction = function(intPlayer_a)
	{
		var objResult = null;
		var objPlayer = m_objState.players[intPlayer_a];
		var arrCells = null;
		var arrTargets = null;
		var objTarget = null;
		var intBest = 99999;
		var intI = 0;
		var intD = 0;
		var objRobot = null;

		if (canAct(intPlayer_a))
		{
			if (m_objThis.canDeploy(intPlayer_a))
			{
				arrCells = m_objThis.deployCells(intPlayer_a);
				arrTargets = (m_objState.mode === 'flag') ? [] : enemiesOf(intPlayer_a);
				for (intI = 0; intI < m_objState.flags.length; intI++)
				{
					if (!areAllies(m_objState.flags[intI].owner, intPlayer_a))
					{
						arrTargets.push({ c: m_objState.flags[intI].c, r: m_objState.flags[intI].r });
					}
				}
				for (intI = 0; intI < arrCells.length; intI++)
				{
					objTarget = nearestTo(arrCells[intI].c, arrCells[intI].r, arrTargets);
					intD = objTarget ? distance(arrCells[intI].c, arrCells[intI].r, objTarget.c, objTarget.r) : 0;
					if (intD < intBest)
					{
						intBest = intD;
						objResult = { type: 'deploy', c: arrCells[intI].c, r: arrCells[intI].r };
					}
				}
			}

			for (intI = 0; (intI < objPlayer.robots.length) && (objResult === null); intI++)
			{
				objRobot = objPlayer.robots[intI];
				if (objRobot.onField && !objRobot.attacked)
				{
					objResult = bestAttack(objRobot);
				}
			}

			for (intI = 0; (intI < objPlayer.robots.length) && (objResult === null); intI++)
			{
				objRobot = objPlayer.robots[intI];
				if (objRobot.onField && (objRobot.hp <= 1) && (objRobot.energy >= 4) && m_objThis.canCloak(objRobot.id) && enemyWithin(objRobot, 5))
				{
					objResult = { type: 'cloak', robot: objRobot.id };
				}
			}

			for (intI = 0; (intI < objPlayer.robots.length) && (objResult === null); intI++)
			{
				objRobot = objPlayer.robots[intI];
				if (objRobot.onField && !objRobot.moved)
				{
					objResult = bestMove(objRobot);
				}
			}
		}

		if (objResult === null)
		{
			objResult = { type: 'end' };
		}

		return objResult;
	};

	// one computer step done: what it did, as the other actions report it
	this.playAction = function(intPlayer_a)
	{
		var objAction = m_objThis.chooseAction(intPlayer_a);
		var objResult = null;

		if (objAction.type === 'deploy')
		{
			objResult = m_objThis.deploy(intPlayer_a, objAction.c, objAction.r);
		}
		else if (objAction.type === 'attack')
		{
			objResult = m_objThis.attack(objAction.robot, objAction.attack, objAction.c, objAction.r);
		}
		else if (objAction.type === 'cloak')
		{
			objResult = m_objThis.cloak(objAction.robot);
		}
		else if (objAction.type === 'move')
		{
			objResult = m_objThis.move(objAction.robot, objAction.c, objAction.r);
		}
		else
		{
			objResult = m_objState.rounds ? m_objThis.endRound(intPlayer_a) : m_objThis.endTurn();
		}
		objResult.action = objAction;

		return objResult;
	};
	// ---- end of computer players -------------------------------------------------------------------------

	createState();
}

// ====================================================================
// Robot Battle form: draws the board over the whole table and plays it by touch
// ====================================================================
function RobotBattleForm(strFormID_a, objAPI_a, objParameters_a) 
{ 
	var m_objThis = this;

	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;

	var m_STRCONFIGKEY = 'cyborgshell-config-robotbattle';	// written by Game Setup
	var m_arrColours = ['#FFD700', '#00E5FF', '#FF4FD8', '#7CFF4F', '#FF8C1A', '#B388FF'];
	var m_INTMAXPLAYERS = 26;			// A to Z
	var m_objModeTitles = { defeat: 'Defeat all', teams: 'Team play', flag: 'Capture the flag' };

	var m_objConfig = null;
	var m_objRules = null;
	var m_objLayer = null;
	var m_objOverlay = null;		// above the docks (their user spaces are 2001 - 2003): panels, menus, the winner
	var m_INTOVERLAYZ = 2100;
	var m_INTDOCKSTRIP = 90;			// the band along each edge the docks and name labels use (80) and a little more
	var m_INTPANELOUTER = 100;		// a player's panel: its outer edge (the side by its player) this far in, past the dock strip
	var m_INTPANELDEPTH = 106;		// its depth when it can't be measured (it sizes itself to what's in it)
	var m_INTBUTTONTOP = 40;			// End turn's top from the panel's outer edge: padding 8, border 2, the button 30
	var m_INTBASEREACH = 140;			// a base's top lines up with the top of End turn (m_INTPANELOUTER + m_INTBUTTONTOP)
	var m_objCanvas = null;
	var m_objContext = null;
	var m_objTerrain = null;
	var m_intSquare = 64;			// size pieces are drawn at (the smaller side of a square)
	var m_fltCellW = 64;			// a square's width and height: the board fills the screen exactly, so these can
	var m_fltCellH = 64;			// differ from the calibrated size (and each other) by a fraction
	var m_intOffsetX = 0;
	var m_intOffsetY = 0;
	var m_arrPlayerUsers = [];
	var m_arrHUDs = [];
	var m_arrEffects = [];
	var m_arrScorches = [];			// scorch marks where things were destroyed (this game)
	var m_objDrags = {};			// pointer id: { kind: 'deploy' | 'robot', robot, start, hover, cells }
	var m_arrTargetings = [];		// aims being chosen: { robot, attack, targets } (round based, several people at once)
	var m_arrMenus = [];			// open attack menus, each { element, owner } (round based several people at once)
	var m_arrLog = [];
	var m_intAnimation = 0;
	var m_blnClosed = false;
	var m_fnResize = null;
	var m_intResizeTimer = 0;
	var m_intNpcTimer = 0;			// the computer player's next step
	var m_intGameStart = 0;			// the game clock: when it started, when it ended (0 while it runs)
	var m_intGameEnd = 0;
	var m_intClockTimer = 0;
	var m_objSound = null;			// JSound (jsound.js, from the space), loaded on first use
	var m_blnSoundLoading = false;

	// settings

	function loadConfig()
	{
		var objResult = null;

		try
		{
			objResult = JSON.parse(window.localStorage.getItem(m_STRCONFIGKEY) || 'null');
		}
		catch (objException_a)
		{
			objResult = null;
		}

		if ((objResult === null) || (typeof objResult !== 'object'))
		{
			objResult = {};
		}
		if (!objResult.squarePx)
		{
			objResult.squarePx = getDefaultSquare(objResult.diagonal || 65, objResult.squareMM || 80);
		}
		objResult.pieces = objResult.pieces || 'real';
		objResult.mode = objResult.mode || 'defeat';
		objResult.npcUsers = objResult.npcUsers || [];			// users played by the computer
		objResult.npcExtra = objResult.npcExtra || 0;			// computer players at empty seats
		objResult.robots = Math.max(1, Math.min(99, parseInt(objResult.robots, 10) || 6));	// robots each player has
		objResult.strength = Math.max(3, Math.min(30, parseInt(objResult.strength, 10) || 3));	// robot strength: 3 - 30
		objResult.speed = Math.max(1, Math.min(3, parseInt(objResult.speed, 10) || 1));	// 1 normal; 2, 3: the computer waits a half, a third as long
		objResult.glassPanels = (objResult.glassPanels === true);	// players' panels see-through, like the desktop's forms
		objResult.rules = (objResult.rules === 'energy') ? 'energy' : 'classic';	// classic, or energy and the extra weapons
		// turn based; round based with the aims shown on the table; or round based with the aims kept secret until they fire
		objResult.play = ((objResult.play === 'rounds') || (objResult.play === 'roundshidden')) ? objResult.play : 'turns';
		objResult.npcDelay = (objResult.npcDelay !== undefined) ? objResult.npcDelay : 650;	// ms between its steps
		objResult.sound = (objResult.sound !== false);

		return objResult;
	}

	// square size in screen pixels for a screen of this diagonal (inches) and squares of this size (mm)
	function getDefaultSquare(fltDiagonal_a, fltSquareMM_a)
	{
		var fltScreenPx = Math.sqrt(window.screen.width * window.screen.width + window.screen.height * window.screen.height);

		return Math.max(24, Math.round(fltSquareMM_a / (fltDiagonal_a * 25.4 / fltScreenPx)));
	}

	// players: the users around the table, each based on their own side

	function getUserEdge(objUser_a)
	{
		return objUser_a.side ? arrangementEdge(objUser_a) : getDockEdge(objUser_a);
	}

	// a seat at the table: the edge its place (its dock) is nearest
	function getDockEdge(objUser_a)
	{
		var strResult = 'bottom';
		var objSpace = document.getElementById(objUser_a.spaceID);
		var objRect = null;
		var fltX = window.innerWidth / 2;
		var fltY = window.innerHeight;
		var arrDistances = null;
		var intI = 0;
		var fltBest = 0;

		if (objSpace)
		{
			objRect = objSpace.getBoundingClientRect();
			fltX = objRect.left + objRect.width / 2;
			fltY = objRect.top + objRect.height / 2;
		}

		arrDistances = [
			{ edge: 'top', distance: fltY },
			{ edge: 'bottom', distance: window.innerHeight - fltY },
			{ edge: 'left', distance: fltX },
			{ edge: 'right', distance: window.innerWidth - fltX }
		];
		fltBest = arrDistances[1].distance + 1;
		for (intI = 0; intI < arrDistances.length; intI++)
		{
			if (arrDistances[intI].distance < fltBest)
			{
				fltBest = arrDistances[intI].distance;
				strResult = arrDistances[intI].edge;
			}
		}

		return rootTablePosition(objUser_a, { edge: strResult, x: fltX, y: fltY });
	}

	// the game's seats: its arrangement (Game Setup) when it has one, the table's own seats otherwise
	function gameSeats()
	{
		var arrResult = null;

		if (m_objConfig && m_objConfig.table && api.tableSetups && (typeof api.tableSetups.seats === 'function'))
		{
			arrResult = api.tableSetups.seats(m_objConfig.table);
		}
		if (!arrResult)
		{
			arrResult = (typeof api.getSeatsClockwise === 'function') ? api.getSeatsClockwise() : (api.users || []);
		}

		return arrResult;
	}

	// a seat of the game's arrangement (not at the table, so no dock to go by): on its side, at its place along it,
	// spaced as the table spaces its places
	// An arrangement is drawn with Root along the bottom (a long side). Root at an End means the short edge, and
	// in landscape that is the left edge: the whole table turns a quarter turn to the right - Root bottom -> left,
	// the opposite seat top -> right, and so on - so everyone's place and facing move together. Portrait is the
	// other way round (the bottom already is a short edge), so there a Side asks for the turn.
	function quarterTurnRight()
	{
		var arrSeats = gameSeats() || [];
		var blnLandscape = (window.innerWidth >= window.innerHeight);
		var blnEnd = false;
		var blnRootSeat = false;
		var intI = 0;

		for (intI = 0; intI < arrSeats.length; intI++)
		{
			if (arrSeats[intI] && (arrSeats[intI].type === 'root') && arrSeats[intI].side)
			{
				blnRootSeat = true;
				blnEnd = (arrSeats[intI].tablePosition === 'End');
			}
		}

		return blnRootSeat && (blnLandscape === blnEnd);
	}

	function turnedSide(strSide_a)
	{
		var objTurn = { 'bottom' : 'left', 'left' : 'top', 'top' : 'right', 'right' : 'bottom' };

		return objTurn[strSide_a] ? objTurn[strSide_a] : strSide_a;
	}

	function turnedOrientation(strOrientation_a)
	{
		var objTurn = { '^' : '>', '>' : 'v', 'v' : '<', '<' : '^' };

		return objTurn[strOrientation_a] ? objTurn[strOrientation_a] : strOrientation_a;
	}

	function arrangementEdge(objSeat_a)
	{
		var fltW = window.innerWidth;
		var fltH = window.innerHeight;
		var fltAlong = (objSeat_a.index + 1) / (objSeat_a.count + 1);
		var strSide = objSeat_a.side;
		var strOrientation = objSeat_a.orientation || '';
		var objResult = null;

		if (quarterTurnRight())
		{
			strSide = turnedSide(strSide);
			strOrientation = (strOrientation.length > 0) ? turnedOrientation(strOrientation) : '';
		}

		if (strSide === 'top')
		{
			objResult = { edge: 'top', x: fltW * fltAlong, y: 40, orientation: strOrientation || 'v' };
		}
		else if (strSide === 'left')
		{
			objResult = { edge: 'left', x: 40, y: fltH * fltAlong, orientation: strOrientation || '>' };
		}
		else if (strSide === 'right')
		{
			objResult = { edge: 'right', x: fltW - 40, y: fltH * fltAlong, orientation: strOrientation || '<' };
		}
		else
		{
			objResult = { edge: 'bottom', x: fltW * fltAlong, y: fltH - 40, orientation: strOrientation || '^' };
		}

		return objResult;
	}

	// Root sits where Table Setup says: at an End (a short edge of the screen) or a Side (a long one) - whichever way
	// round the screen is. Landscape, the End is the left edge and the Side the bottom; portrait, the other way round.
	// Anyone else keeps the edge their place is on
	function rootTablePosition(objUser_a, objEdge_a)
	{
		var objResult = objEdge_a;
		var blnLandscape = (window.innerWidth >= window.innerHeight);
		var blnEnd = false;

		if (objUser_a && (objUser_a.type === 'root') && objUser_a.tablePosition)
		{
			blnEnd = (objUser_a.tablePosition === 'End');
			if (blnLandscape === blnEnd)
			{
				objResult = { edge: 'left', x: 40, y: window.innerHeight / 2, orientation: '>' };
			}
			else
			{
				objResult = { edge: 'bottom', x: window.innerWidth / 2, y: window.innerHeight - 40, orientation: '^' };
			}
		}

		return objResult;
	}

	// a base's squares: 3 along the edge from intAlong_a, 2 deep, intInset_a squares in from the edge
	function baseCells(strEdge_a, intAlong_a, intInset_a, intCols_a, intRows_a)
	{
		var arrResult = [];
		var intAcross = 0;
		var intDeep = 0;

		for (intAcross = 0; intAcross < 3; intAcross++)
		{
			for (intDeep = 0; intDeep < 2; intDeep++)
			{
				if (strEdge_a === 'top')
				{
					arrResult.push({ c: intAlong_a + intAcross, r: intInset_a + intDeep });
				}
				else if (strEdge_a === 'bottom')
				{
					arrResult.push({ c: intAlong_a + intAcross, r: intRows_a - 2 - intInset_a + intDeep });
				}
				else if (strEdge_a === 'left')
				{
					arrResult.push({ c: intInset_a + intDeep, r: intAlong_a + intAcross });
				}
				else
				{
					arrResult.push({ c: intCols_a - 2 - intInset_a + intDeep, r: intAlong_a + intAcross });
				}
			}
		}

		return arrResult;
	}

	function baseFits(arrCells_a, arrTaken_a)
	{
		var blnResult = true;
		var intI = 0;

		for (intI = 0; intI < arrCells_a.length; intI++)
		{
			if (hasCell(arrTaken_a, arrCells_a[intI].c, arrCells_a[intI].r))
			{
				blnResult = false;
			}
		}

		return blnResult;
	}

	// a base of 3 x 2 squares centred on the user's seat (the middle of their space: centred on an end, evenly spaced
	// when two share a side). Its top lines up with the top of its player's End turn button (to the nearest square) and it hangs down towards the edge from there, so some of every base always sticks out past the
	// dock to drag from: flush against the edge with big squares (deeper than that line), level with the button with
	// small ones. It only moves along the edge if another base is already there
	function createBase(objEdge_a, intCols_a, intRows_a, arrTaken_a)
	{
		var arrResult = null;
		var blnAlongWidth = ((objEdge_a.edge === 'top') || (objEdge_a.edge === 'bottom'));
		var fltDepth = blnAlongWidth ? m_fltCellH : m_fltCellW;
		var intInset = Math.max(0, Math.min(Math.round(m_INTBASEREACH / fltDepth) - 2, Math.floor((blnAlongWidth ? intRows_a : intCols_a) / 2) - 3));
		var intLength = blnAlongWidth ? intCols_a : intRows_a;
		var fltCentre = blnAlongWidth ? (objEdge_a.x - m_intOffsetX) / m_fltCellW : (objEdge_a.y - m_intOffsetY) / m_fltCellH;
		var intAlong = Math.min(Math.max(Math.round(fltCentre - 1.5), 0), intLength - 3);
		var intShift = 0;
		var intSide = 0;
		var arrCells = null;

		for (intShift = 0; (intShift < intLength) && (arrResult === null); intShift++)
		{
			for (intSide = -1; (intSide <= 1) && (arrResult === null); intSide += 2)
			{
				if (((intShift > 0) || (intSide === -1)) && (intAlong + intShift * intSide >= 0) && (intAlong + intShift * intSide <= intLength - 3))
				{
					arrCells = baseCells(objEdge_a.edge, intAlong + intShift * intSide, intInset, intCols_a, intRows_a);
					if (baseFits(arrCells, arrTaken_a))
					{
						arrResult = arrCells;
					}
				}
			}
		}

		if (arrResult === null)
		{
			arrResult = baseCells(objEdge_a.edge, intAlong, intInset, intCols_a, intRows_a);
		}

		return arrResult;
	}

	// a player's colour: the six first, then round the colour wheel by the golden angle (neighbours never alike)
	function playerColour(intIndex_a)
	{
		var strResult = '';
		var fltHue = 0;
		var fltS = 0.85;
		var fltL = 0.62;
		var fltC = 0;
		var fltX = 0;
		var fltM = 0;
		var arrRGB = null;
		var intI = 0;
		var strPart = '';

		if (intIndex_a < m_arrColours.length)
		{
			strResult = m_arrColours[intIndex_a];
		}
		else
		{
			fltHue = ((intIndex_a - m_arrColours.length) * 137.508 + 20) % 360;
			fltC = (1 - Math.abs(2 * fltL - 1)) * fltS;
			fltX = fltC * (1 - Math.abs((fltHue / 60) % 2 - 1));
			fltM = fltL - fltC / 2;
			if (fltHue < 60) { arrRGB = [fltC, fltX, 0]; }
			else if (fltHue < 120) { arrRGB = [fltX, fltC, 0]; }
			else if (fltHue < 180) { arrRGB = [0, fltC, fltX]; }
			else if (fltHue < 240) { arrRGB = [0, fltX, fltC]; }
			else if (fltHue < 300) { arrRGB = [fltX, 0, fltC]; }
			else { arrRGB = [fltC, 0, fltX]; }
			strResult = '#';
			for (intI = 0; intI < 3; intI++)
			{
				strPart = Math.round((arrRGB[intI] + fltM) * 255).toString(16).toUpperCase();
				strResult += (strPart.length < 2) ? '0' + strPart : strPart;
			}
		}

		return strResult;
	}

	// seats for extra computer players: one at a time, the spot along any edge furthest from everyone already seated
	// (across from a lone player first, then the ends; on a full table, the biggest gaps between people)
	function getNpcSeats(intCount_a, arrTaken_a)
	{
		var arrResult = [];
		var fltW = window.innerWidth;
		var fltH = window.innerHeight;
		var arrCandidates = [];
		var arrUsed = arrTaken_a.slice(0);
		var fltStep = 40;
		var fltPos = 0;
		var intC = 0;
		var intU = 0;
		var intN = 0;
		var fltNearest = 0;
		var fltBest = -1;
		var objBest = null;
		var fltDistance = 0;

		for (fltPos = m_INTDOCKSTRIP + 100; fltPos <= fltW - m_INTDOCKSTRIP - 100; fltPos += fltStep)
		{
			arrCandidates.push({ edge: 'top', x: fltPos, y: 40, orientation: 'v' });
			arrCandidates.push({ edge: 'bottom', x: fltPos, y: fltH - 40, orientation: '^' });
		}
		for (fltPos = m_INTDOCKSTRIP + 100; fltPos <= fltH - m_INTDOCKSTRIP - 100; fltPos += fltStep)
		{
			arrCandidates.push({ edge: 'left', x: 40, y: fltPos, orientation: '>' });
			arrCandidates.push({ edge: 'right', x: fltW - 40, y: fltPos, orientation: '<' });
		}

		for (intN = 0; intN < intCount_a; intN++)
		{
			fltBest = -1;
			objBest = null;
			for (intC = 0; intC < arrCandidates.length; intC++)
			{
				fltNearest = 999999;
				for (intU = 0; intU < arrUsed.length; intU++)
				{
					fltDistance = Math.sqrt(Math.pow(arrUsed[intU].x - arrCandidates[intC].x, 2) + Math.pow(arrUsed[intU].y - arrCandidates[intC].y, 2));
					fltNearest = Math.min(fltNearest, fltDistance);
				}
				if (fltNearest > fltBest)
				{
					fltBest = fltNearest;
					objBest = arrCandidates[intC];
				}
			}
			if (objBest)
			{
				arrResult.push(objBest);
				arrUsed.push(objBest);
			}
		}

		return arrResult;
	}

	function getOrientationRadians(strOrientation_a)
	{
		var fltResult = 0;

		switch (strOrientation_a)
		{
			case 'v':
				fltResult = Math.PI;
				break;
			case '>':
				fltResult = Math.PI / 2;
				break;
			case '<':
				fltResult = Math.PI * 1.5;
				break;
			default:
				fltResult = 0;
				break;
		}

		return fltResult;
	}

	// geometry

	function cellCentre(intC_a, intR_a)
	{
		return { x: m_intOffsetX + (intC_a + 0.5) * m_fltCellW, y: m_intOffsetY + (intR_a + 0.5) * m_fltCellH };
	}

	function cellAt(fltX_a, fltY_a)
	{
		var objResult = null;
		var intC = Math.floor((fltX_a - m_intOffsetX) / m_fltCellW);
		var intR = Math.floor((fltY_a - m_intOffsetY) / m_fltCellH);
		var objState = m_objRules.getState();

		if ((intC >= 0) && (intR >= 0) && (intC < objState.cols) && (intR < objState.rows))
		{
			objResult = { c: intC, r: intR };
		}

		return objResult;
	}

	function hasCell(arrCells_a, intC_a, intR_a)
	{
		var blnResult = false;
		var intI = 0;

		for (intI = 0; intI < arrCells_a.length; intI++)
		{
			if ((arrCells_a[intI].c === intC_a) && (arrCells_a[intI].r === intR_a))
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	// setting up a game

	function newGame()
	{
		var intCols = 0;
		var intRows = 0;
		var arrPlayers = [];
		var objEdge = null;
		var intI = 0;
		// the seats in turn order: round the table, clockwise from Root - the arrangement chosen for the game in Game
		// Setup (the game's own; the table itself isn't touched), or the table as it is
		var arrUsers = [];
		var intCPU = 0;
		var blnNpc = false;
		var strName = '';
		var arrBase = null;
		var arrTaken = [];
		var arrSeats = [];
		var arrNpcSeats = null;
		var intExtra = 0;

		closeMenu();
		stopNpc();
		m_arrTargetings = [];
		m_objDrags = {};
		m_arrEffects = [];
		m_arrScorches = [];
		removeCoins();
		m_objConfig = loadConfig();
		arrUsers = gameSeats();		// after the settings (which say which table the game is played at)
		ensureSound();
		// as many calibrated squares as fit most nearly, stretched a fraction so the board meets every edge of the screen
		intCols = Math.max(Math.round(window.innerWidth / m_objConfig.squarePx), 8);
		intRows = Math.max(Math.round(window.innerHeight / m_objConfig.squarePx), 6);
		m_fltCellW = window.innerWidth / intCols;
		m_fltCellH = window.innerHeight / intRows;
		m_intSquare = Math.floor(Math.min(m_fltCellW, m_fltCellH));
		m_intOffsetX = 0;
		m_intOffsetY = 0;

		m_arrPlayerUsers = [];
		// the game's own names for seats go back to the seats' names first (a new game may play them differently)
		if ((typeof api.clearSeatNames === 'function'))
		{
			api.clearSeatNames(m_strFormID);
		}
		for (intI = 0; (intI < arrUsers.length) && (intI < m_INTMAXPLAYERS); intI++)
		{
			objEdge = getUserEdge(arrUsers[intI]);
			arrSeats.push(objEdge);
			m_arrPlayerUsers.push(objEdge.orientation ? { id: arrUsers[intI].id, name: arrUsers[intI].name, type: arrUsers[intI].type, spaceID: arrUsers[intI].spaceID, orientation: objEdge.orientation } : arrUsers[intI]);
			arrBase = createBase(objEdge, intCols, intRows, arrTaken);
			arrTaken = arrTaken.concat(arrBase);
			// a seat the computer plays is "CPU n" while the game runs (its label too); a person's seat keeps its name
			blnNpc = (m_objConfig.npcUsers.indexOf(arrUsers[intI].id) !== -1);
			// an arrangement's seat goes by the arrangement's name; a seat at the table by its OS name
			strName = arrUsers[intI].side ? arrUsers[intI].name : ((typeof api.getSeatOSName === 'function') ? api.getSeatOSName(arrUsers[intI].id) : arrUsers[intI].name);
			if (blnNpc)
			{
				intCPU++;
				strName = 'CPU ' + intCPU;
				if ((typeof api.setSeatName === 'function'))
				{
					api.setSeatName(arrUsers[intI].id, strName, m_strFormID);
				}
			}
			arrPlayers.push({ id: arrUsers[intI].id, name: strName || arrUsers[intI].name, colour: playerColour(intI), team: (intI % 2) + 1, edge: objEdge.edge, base: arrBase, npc: blnNpc });
		}

		// computer players at empty seats (a lone player can take on up to five)
		arrNpcSeats = getNpcSeats(Math.min(m_objConfig.npcExtra, m_INTMAXPLAYERS - arrPlayers.length), arrSeats);
		for (intExtra = 0; intExtra < arrNpcSeats.length; intExtra++)
		{
			// numbered on from the seats the computer plays
			intCPU++;
			m_arrPlayerUsers.push({ id: 'cpu' + (intExtra + 1), name: 'CPU ' + intCPU, orientation: arrNpcSeats[intExtra].orientation });
			arrBase = createBase(arrNpcSeats[intExtra], intCols, intRows, arrTaken);
			arrTaken = arrTaken.concat(arrBase);
			arrPlayers.push({ id: 'cpu' + (intExtra + 1), name: 'CPU ' + intCPU, colour: playerColour(arrPlayers.length), team: (arrPlayers.length % 2) + 1, edge: arrNpcSeats[intExtra].edge, base: arrBase, npc: true });
		}
		if (arrPlayers.length === 0)
		{
			m_arrPlayerUsers.push({ id: 'player', name: 'Player', orientation: '^' });
			arrPlayers.push({ id: 'player', name: 'Player', colour: playerColour(0), team: 1, edge: 'bottom', base: createBase({ edge: 'bottom', x: window.innerWidth / 2, y: window.innerHeight }, intCols, intRows, []) });
		}

		m_objRules = new RobotBattleRules({ cols: intCols, rows: intRows, mode: m_objConfig.mode, seed: (new Date().getTime() % 100000) + 1, players: arrPlayers, robots: m_objConfig.robots, strength: m_objConfig.strength, energy: (m_objConfig.rules === 'energy'), rounds: (m_objConfig.play !== 'turns') });
		startClock();

		m_arrLog = [];
		addLog(m_objModeTitles[m_objConfig.mode] + ((m_objConfig.rules === 'energy') ? ' (energy rules)' : '') + ', ' + arrPlayers.length + ' player' + ((arrPlayers.length === 1) ? '' : 's') + ', ' + m_objConfig.robots + ' robot' + ((m_objConfig.robots === 1) ? '' : 's') + ' each, ' + intCols + ' x ' + intRows + ' squares');
		if (m_objRules.getState().rounds)
		{
			addLog('Round based' + ((m_objConfig.play === 'roundshidden') ? ' (targets hidden)' : '') + ': everyone plays at once - move, aim, then End round; the attacks fire together');
		}
		else
		{
			addLog(m_objRules.getState().players[0].name + ' to play' + (m_objRules.getState().players[0].npc ? '' : ': drag from your base to bring out a robot'));
		}

		createLayer();
		renderTerrain();
		createHUDs();
		refreshPanel();
		draw();
		scheduleNpc();
	}

	// the same board (columns, rows, game) fitted to the window as it is now
	function fitBoard()
	{
		var objState = null;

		if (m_objRules && m_objCanvas && !m_blnClosed)
		{
			objState = m_objRules.getState();
			closeMenu();
			m_arrTargetings = [];
			m_objDrags = {};
			m_fltCellW = window.innerWidth / objState.cols;
			m_fltCellH = window.innerHeight / objState.rows;
			m_intSquare = Math.floor(Math.min(m_fltCellW, m_fltCellH));
			sizeCanvas(m_objCanvas, window.innerWidth, window.innerHeight);
			renderTerrain();
			createHUDs();
			draw();
		}
	}

	// the board: a layer over the whole table, under the forms and docks

	function createLayer()
	{
		if (m_objLayer && m_objLayer.parentNode)
		{
			m_objLayer.parentNode.removeChild(m_objLayer);
		}
		if (m_objOverlay && m_objOverlay.parentNode)
		{
			m_objOverlay.parentNode.removeChild(m_objOverlay);
		}

		// what players press (panels, attack menus) sits above the docks so a dock never takes the touch;
		// elsewhere touches go through it to the board
		m_objOverlay = document.createElement('div');
		m_objOverlay.className = 'ge-robotbattleoverlay gs-robotbattleoverlay';
		m_objOverlay.style.cssText = 'position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: ' + m_INTOVERLAYZ + '; pointer-events: none;';
		document.body.appendChild(m_objOverlay);

		m_objLayer = document.createElement('div');
		m_objLayer.className = 'ge-robotbattle gs-robotbattle';
		m_objLayer.style.cssText = 'position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: ' + (api.isFunction(api.desktopLayerZ) ? api.desktopLayerZ('robotwars') : 1601) + '; touch-action: none; user-select: none;';

		m_objCanvas = document.createElement('canvas');
		m_objCanvas.style.cssText = 'position: absolute; left: 0; top: 0; width: 100%; height: 100%; touch-action: none;';
		m_objLayer.appendChild(m_objCanvas);
		document.body.appendChild(m_objLayer);

		sizeCanvas(m_objCanvas, window.innerWidth, window.innerHeight);
		m_objContext = m_objCanvas.getContext('2d');
		bindBoard();
	}

	function sizeCanvas(objCanvas_a, intWidth_a, intHeight_a)
	{
		var fltRatio = window.devicePixelRatio || 1;

		objCanvas_a.width = Math.round(intWidth_a * fltRatio);
		objCanvas_a.height = Math.round(intHeight_a * fltRatio);
		if (objCanvas_a.getContext && objCanvas_a.getContext('2d'))
		{
			objCanvas_a.getContext('2d').setTransform(fltRatio, 0, 0, fltRatio, 0, 0);
		}
	}

	// fixed landscape: ground, rock and water, drawn once per game
	function renderTerrain()
	{
		var objState = m_objRules.getState();
		var objContext = null;
		var intC = 0;
		var intR = 0;
		var objCentre = null;
		var intI = 0;
		var fltShade = 0;

		m_objTerrain = document.createElement('canvas');
		sizeCanvas(m_objTerrain, window.innerWidth, window.innerHeight);
		objContext = m_objTerrain.getContext('2d');
		if (objContext)
		{
			objContext.fillStyle = '#1b2218';
			objContext.fillRect(0, 0, window.innerWidth, window.innerHeight);

			for (intR = 0; intR < objState.rows; intR++)
			{
				for (intC = 0; intC < objState.cols; intC++)
				{
					objCentre = cellCentre(intC, intR);
					fltShade = ((intC * 7 + intR * 13) % 5) / 40;
					objContext.fillStyle = 'rgba(120, 140, 90, ' + (0.08 + fltShade) + ')';
					objContext.fillRect(objCentre.x - m_fltCellW / 2, objCentre.y - m_fltCellH / 2, m_fltCellW, m_fltCellH);

					if (objState.terrain[intR][intC] === 1)
					{
						objContext.fillStyle = '#4a4a4f';
						objContext.beginPath();
						objContext.moveTo(objCentre.x - m_intSquare * 0.42, objCentre.y + m_intSquare * 0.3);
						objContext.lineTo(objCentre.x - m_intSquare * 0.25, objCentre.y - m_intSquare * 0.35);
						objContext.lineTo(objCentre.x + m_intSquare * 0.15, objCentre.y - m_intSquare * 0.42);
						objContext.lineTo(objCentre.x + m_intSquare * 0.42, objCentre.y - m_intSquare * 0.05);
						objContext.lineTo(objCentre.x + m_intSquare * 0.35, objCentre.y + m_intSquare * 0.4);
						objContext.closePath();
						objContext.fill();
						objContext.fillStyle = 'rgba(255, 255, 255, 0.12)';
						objContext.fillRect(objCentre.x - m_intSquare * 0.2, objCentre.y - m_intSquare * 0.3, m_intSquare * 0.3, m_intSquare * 0.12);
					}
					else if (objState.terrain[intR][intC] === 3)
					{
						objContext.fillStyle = 'rgba(0, 0, 0, 0.6)';
						objContext.fillRect(objCentre.x - m_fltCellW / 2, objCentre.y - m_fltCellH / 2, m_fltCellW, m_fltCellH);
					}
					else if (objState.terrain[intR][intC] === 2)
					{
						objContext.fillStyle = '#123a5c';
						objContext.fillRect(objCentre.x - m_fltCellW / 2, objCentre.y - m_fltCellH / 2, m_fltCellW, m_fltCellH);
						objContext.strokeStyle = 'rgba(120, 190, 255, 0.35)';
						objContext.lineWidth = 2;
						for (intI = -1; intI <= 1; intI++)
						{
							objContext.beginPath();
							objContext.moveTo(objCentre.x - m_intSquare * 0.3, objCentre.y + intI * m_intSquare * 0.22);
							objContext.quadraticCurveTo(objCentre.x, objCentre.y + intI * m_intSquare * 0.22 - m_intSquare * 0.08, objCentre.x + m_intSquare * 0.3, objCentre.y + intI * m_intSquare * 0.22);
							objContext.stroke();
						}
					}
				}
			}
		}
	}

	function drawBases(objContext_a, objState_a)
	{
		var intP = 0;
		var intI = 0;
		var objPlayer = null;
		var objCentre = null;
		var blnCurrent = false;

		for (intP = 0; intP < objState_a.players.length; intP++)
		{
			objPlayer = objState_a.players[intP];
			blnCurrent = (intP === objState_a.current);
			for (intI = 0; intI < objPlayer.base.length; intI++)
			{
				objCentre = cellCentre(objPlayer.base[intI].c, objPlayer.base[intI].r);
				objContext_a.fillStyle = objPlayer.colour;
				objContext_a.globalAlpha = blnCurrent ? 0.32 : 0.18;
				objContext_a.fillRect(objCentre.x - m_fltCellW / 2, objCentre.y - m_fltCellH / 2, m_fltCellW, m_fltCellH);
				objContext_a.globalAlpha = 1;
				objContext_a.strokeStyle = objPlayer.colour;
				objContext_a.lineWidth = blnCurrent ? 3 : 1.5;
				objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 2, objCentre.y - m_fltCellH / 2 + 2, m_fltCellW - 4, m_fltCellH - 4);
			}
		}
	}

	// the grid is always shown, over the terrain
	function drawGrid(objContext_a, objState_a)
	{
		var intI = 0;

		objContext_a.strokeStyle = 'rgba(230, 230, 210, 0.38)';
		objContext_a.lineWidth = 1;
		objContext_a.beginPath();
		for (intI = 0; intI <= objState_a.cols; intI++)
		{
			objContext_a.moveTo(m_intOffsetX + Math.round(intI * m_fltCellW) + 0.5, m_intOffsetY);
			objContext_a.lineTo(m_intOffsetX + Math.round(intI * m_fltCellW) + 0.5, m_intOffsetY + objState_a.rows * m_fltCellH);
		}
		for (intI = 0; intI <= objState_a.rows; intI++)
		{
			objContext_a.moveTo(m_intOffsetX, m_intOffsetY + Math.round(intI * m_fltCellH) + 0.5);
			objContext_a.lineTo(m_intOffsetX + objState_a.cols * m_fltCellW, m_intOffsetY + Math.round(intI * m_fltCellH) + 0.5);
		}
		objContext_a.stroke();
	}

	function drawPickups(objContext_a, objState_a)
	{
		var objLetters = { health: 'H', range: 'R', ammo: 'A', revive: '+', cell: 'E' };
		var objColours = { health: '#3ddc84', range: '#00E5FF', ammo: '#FF8C1A', revive: '#ffffff', cell: '#4fc3ff' };
		var objStock = null;
		var intI = 0;
		var objCentre = null;
		var objPickup = null;

		objContext_a.textAlign = 'center';
		objContext_a.textBaseline = 'middle';
		for (intI = 0; intI < objState_a.pickups.length; intI++)
		{
			objPickup = objState_a.pickups[intI];
			objCentre = cellCentre(objPickup.c, objPickup.r);
			objContext_a.fillStyle = objColours[objPickup.type];
			objContext_a.globalAlpha = 0.85;
			objContext_a.beginPath();
			objContext_a.arc(objCentre.x, objCentre.y, m_intSquare * 0.22, 0, Math.PI * 2);
			objContext_a.fill();
			objContext_a.globalAlpha = 1;
			objContext_a.fillStyle = '#111';
			objContext_a.font = 'bold ' + Math.round(m_intSquare * 0.24) + 'px monospace';
			objContext_a.fillText(objLetters[objPickup.type], objCentre.x, objCentre.y + 1);
		}

		for (intI = 0; intI < objState_a.scrap.length; intI++)
		{
			objCentre = cellCentre(objState_a.scrap[intI].c, objState_a.scrap[intI].r);
			objContext_a.fillStyle = 'rgba(150, 150, 150, 0.8)';
			objContext_a.fillRect(objCentre.x - m_intSquare * 0.28, objCentre.y + m_intSquare * 0.05, m_intSquare * 0.18, m_intSquare * 0.12);
			objContext_a.fillRect(objCentre.x + m_intSquare * 0.05, objCentre.y - m_intSquare * 0.2, m_intSquare * 0.16, m_intSquare * 0.16);
			objContext_a.fillRect(objCentre.x - m_intSquare * 0.05, objCentre.y + m_intSquare * 0.2, m_intSquare * 0.22, m_intSquare * 0.08);
			// something worth pillaging: a glint
			if (objState_a.scrap[intI].loot && ((objState_a.scrap[intI].loot.ammo > 0) || (objState_a.scrap[intI].loot.energy > 0)))
			{
				objContext_a.fillStyle = '#ffe14d';
				objContext_a.fillRect(objCentre.x + m_intSquare * 0.22, objCentre.y + m_intSquare * 0.12, Math.max(3, m_intSquare * 0.06), Math.max(3, m_intSquare * 0.06));
			}
		}

		// nuke stockpiles: a hazard square, the sign, what's left
		for (intI = 0; intI < (objState_a.stockpiles || []).length; intI++)
		{
			objStock = objState_a.stockpiles[intI];
			objCentre = cellCentre(objStock.c, objStock.r);
			objContext_a.fillStyle = (objStock.nukes > 0) ? 'rgba(255, 235, 59, 0.22)' : 'rgba(120, 120, 120, 0.2)';
			objContext_a.fillRect(objCentre.x - m_fltCellW / 2 + 3, objCentre.y - m_fltCellH / 2 + 3, m_fltCellW - 6, m_fltCellH - 6);
			objContext_a.strokeStyle = (objStock.nukes > 0) ? '#ffeb3b' : '#777';
			objContext_a.lineWidth = Math.max(2, m_intSquare * 0.04);
			objContext_a.setLineDash([m_intSquare * 0.12, m_intSquare * 0.08]);
			objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 3, objCentre.y - m_fltCellH / 2 + 3, m_fltCellW - 6, m_fltCellH - 6);
			objContext_a.setLineDash([]);
			if (objStock.nukes > 0)
			{
				drawNukeSign(objContext_a, objCentre.x, objCentre.y - m_intSquare * 0.06, m_intSquare * 0.22);
			}
			objContext_a.fillStyle = (objStock.nukes > 0) ? '#ffeb3b' : '#999';
			objContext_a.font = 'bold ' + Math.round(m_intSquare * 0.2) + 'px monospace';
			objContext_a.fillText('x' + objStock.nukes, objCentre.x, objCentre.y + m_intSquare * 0.32);
		}
	}

	function drawFlag(objContext_a, fltX_a, fltY_a, strColour_a, fltScale_a)
	{
		objContext_a.strokeStyle = '#ddd';
		objContext_a.lineWidth = 2;
		objContext_a.beginPath();
		objContext_a.moveTo(fltX_a - m_intSquare * 0.15 * fltScale_a, fltY_a + m_intSquare * 0.3 * fltScale_a);
		objContext_a.lineTo(fltX_a - m_intSquare * 0.15 * fltScale_a, fltY_a - m_intSquare * 0.3 * fltScale_a);
		objContext_a.stroke();
		objContext_a.fillStyle = strColour_a;
		objContext_a.beginPath();
		objContext_a.moveTo(fltX_a - m_intSquare * 0.15 * fltScale_a, fltY_a - m_intSquare * 0.3 * fltScale_a);
		objContext_a.lineTo(fltX_a + m_intSquare * 0.25 * fltScale_a, fltY_a - m_intSquare * 0.18 * fltScale_a);
		objContext_a.lineTo(fltX_a - m_intSquare * 0.15 * fltScale_a, fltY_a - m_intSquare * 0.05 * fltScale_a);
		objContext_a.closePath();
		objContext_a.fill();
	}

	function drawFlags(objContext_a, objState_a)
	{
		var intI = 0;
		var objFlag = null;
		var objCentre = null;

		for (intI = 0; intI < objState_a.flags.length; intI++)
		{
			objFlag = objState_a.flags[intI];
			if (objFlag.carrier === '')
			{
				objCentre = cellCentre(objFlag.c, objFlag.r);
				drawFlag(objContext_a, objCentre.x, objCentre.y, objState_a.players[objFlag.owner].colour, 1);
			}
		}
	}

	// explosions: drawn under the pieces (real robots stand over them)
	// ---- pyrotechnics -----------------------------------------------------------------------------------------
	// 8-bit fireworks on the board, under the pieces (so real robots stand over them): homing missiles with flame and
	// smoke, blaster bolts, strikes, fireballs, shockwaves, pixel sparks, tumbling debris, smoke, flashes, a shake and a
	// scorch mark. A destroyed piece is still seen until what hit it arrives. Only the picture: the rules are untouched

	var m_arrFirePalette = ['#ffffff', '#fff3a0', '#ffd21f', '#ff9a1f', '#ff5a1f', '#ff2a00'];
	var m_INTMISSILETIME = 950;
	var m_INTBOLTTIME = 260;
	var m_INTSTRIKETIME = 140;
	var m_objTravel = { missile: 950, blaster: 260, strike: 140, laser: 180, tesla: 220, nuke: 1150 };

	function now()
	{
		return new Date().getTime();
	}

	function makeParticles(intCount_a, fltSpeedMin_a, fltSpeedMax_a, arrColours_a)
	{
		var arrResult = [];
		var intI = 0;

		for (intI = 0; intI < intCount_a; intI++)
		{
			arrResult.push({
				angle: Math.random() * Math.PI * 2,
				speed: fltSpeedMin_a + Math.random() * (fltSpeedMax_a - fltSpeedMin_a),
				size: 0.04 + Math.random() * 0.06,
				spin: (Math.random() * 2 - 1) * 12,
				colour: arrColours_a[Math.floor(Math.random() * arrColours_a.length)]
			});
		}

		return arrResult;
	}

	// a blast at a point: big for something destroyed (debris in its colour, smoke, a flash, a shake, a scorch mark)
	function addExplosion(fltX_a, fltY_a, blnBig_a, strColour_a, intStart_a, fltScale_a)
	{
		var intStart = intStart_a || now();
		var strColour = strColour_a || '#888888';
		var fltScale = fltScale_a || 1;

		m_arrEffects.push({ kind: 'explosion', x: fltX_a, y: fltY_a, big: blnBig_a, scale: fltScale, start: intStart, duration: (blnBig_a ? 1100 : 650) * Math.sqrt(fltScale),
			sparks: makeParticles(Math.round((blnBig_a ? 34 : 14) * fltScale), 0.8, (blnBig_a ? 2.6 : 1.5) * fltScale, m_arrFirePalette),
			debris: blnBig_a ? makeParticles(Math.round(10 * fltScale), 0.6, 1.8 * fltScale, [strColour, strColour, '#555555', '#333333']) : [] });
		if (blnBig_a)
		{
			m_arrEffects.push({ kind: 'smoke', x: fltX_a, y: fltY_a, scale: fltScale, start: intStart + 120, duration: 2400 * Math.sqrt(fltScale), puffs: makeParticles(Math.round(8 * fltScale), 0.2, 0.7 * fltScale, ['#3a3a3a', '#555555', '#6b6b6b']) });
			m_arrEffects.push({ kind: 'flash', start: intStart, duration: 160 * fltScale, strength: (fltScale > 1) ? 0.3 : 0.12 });
			m_arrEffects.push({ kind: 'scorch', x: fltX_a, y: fltY_a, scale: fltScale, start: intStart, duration: 1 });
			m_arrEffects.push({ kind: 'shake', start: intStart, duration: 360 * fltScale, strength: Math.max(4, m_intSquare * 0.07) * fltScale });
		}
	}

	// the picture for one thing that happened; returns how long until what it fired arrives (impacts wait for it)
	function addEffectsFor(objEvent_a, objState_a, intDelay_a)
	{
		var intResult = intDelay_a;
		var objFrom = null;
		var objTo = null;
		var intTravel = 0;
		var objPlayer = null;
		var intI = 0;

		if (objEvent_a.type === 'attack')
		{
			objFrom = cellCentre(objEvent_a.fromc, objEvent_a.fromr);
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			intTravel = m_objTravel[objEvent_a.attack] || m_INTSTRIKETIME;
			objPlayer = objState_a.players[objEvent_a.player];
			if (objEvent_a.attack === 'tesla')
			{
				// lightning to every enemy it reaches
				for (intI = 0; intI < (objEvent_a.targets || []).length; intI++)
				{
					objTo = cellCentre(objEvent_a.targets[intI].c, objEvent_a.targets[intI].r);
					m_arrEffects.push({ kind: 'tesla', x0: objFrom.x, y0: objFrom.y, x1: objTo.x, y1: objTo.y, start: now(), duration: intTravel + 160, travel: intTravel });
				}
			}
			else
			{
				m_arrEffects.push({ kind: (objEvent_a.attack === 'nuke') ? 'missile' : objEvent_a.attack, x0: objFrom.x, y0: objFrom.y, x1: objTo.x, y1: objTo.y, start: now(), duration: intTravel + (((objEvent_a.attack === 'missile') || (objEvent_a.attack === 'nuke')) ? 700 : 0), travel: intTravel,
					colour: (objEvent_a.attack === 'nuke') ? '#ffeb3b' : (objPlayer ? objPlayer.colour : '#ffffff'), side: (Math.random() < 0.5) ? -1 : 1, big: (objEvent_a.attack === 'nuke') });
			}
			intResult = intTravel;
		}
		else if (objEvent_a.type === 'dronestrike')
		{
			objFrom = cellCentre(objEvent_a.fromc, objEvent_a.fromr);
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			m_arrEffects.push({ kind: 'zap', x0: objFrom.x, y0: objFrom.y, x1: objTo.x, y1: objTo.y, start: now(), duration: 260, travel: 160 });
			intResult = 160;
		}
		else if (objEvent_a.type === 'hit')
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			addExplosion(objTo.x, objTo.y, false, '', now() + intDelay_a);
		}
		else if (objEvent_a.type === 'destroyed')
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			objPlayer = (objEvent_a.kind === 'robot') ? objState_a.players[objEvent_a.player] : null;
			// still seen until it's hit
			m_arrEffects.push({ kind: 'ghost', c: objEvent_a.c, r: objEvent_a.r, robot: (objEvent_a.kind === 'robot'), colour: objPlayer ? objPlayer.colour : '#b3202a', start: now(), duration: intDelay_a + 60 });
			addExplosion(objTo.x, objTo.y, true, objPlayer ? objPlayer.colour : '#b3202a', now() + intDelay_a + 40);
		}
		else if (objEvent_a.type === 'nukeblast')
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			addExplosion(objTo.x, objTo.y, true, '#ffeb3b', now() + intDelay_a + 40, 2.6);
		}
		else if ((objEvent_a.type === 'cloaked') || (objEvent_a.type === 'revealed'))
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			m_arrEffects.push({ kind: 'teleport', x: objTo.x, y: objTo.y, colour: '#b3e5fc', start: now() + intDelay_a, duration: 420, sparks: makeParticles(12, 0.3, 0.8, ['#b3e5fc', '#ffffff']) });
		}
		else if ((objEvent_a.type === 'nukepicked') || (objEvent_a.type === 'pillaged'))
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			m_arrEffects.push({ kind: 'sparkle', x: objTo.x, y: objTo.y, start: now(), duration: 700, sparks: makeParticles(18, 0.4, 1.3, (objEvent_a.type === 'nukepicked') ? ['#ffeb3b', '#111111', '#ffffff'] : ['#ffe14d', '#c0c0c0', '#ffffff']) });
		}
		else if (objEvent_a.type === 'deployed')
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			objPlayer = objState_a.players[objEvent_a.player];
			m_arrEffects.push({ kind: 'teleport', x: objTo.x, y: objTo.y, colour: objPlayer.colour, start: now(), duration: 520, sparks: makeParticles(16, 0.3, 0.9, [objPlayer.colour, '#ffffff']) });
		}
		else if ((objEvent_a.type === 'pickup') || (objEvent_a.type === 'captured') || (objEvent_a.type === 'flagtaken'))
		{
			objTo = cellCentre(objEvent_a.c, objEvent_a.r);
			m_arrEffects.push({ kind: 'sparkle', x: objTo.x, y: objTo.y, start: now(), duration: 700, sparks: makeParticles(18, 0.4, 1.3, ['#7CFF4F', '#00E5FF', '#ffffff', '#ffe14d']) });
		}

		return intResult;
	}

	// a square a finger has just dragged over: it glows in the player's colour and fades away
	function addTrail(intC_a, intR_a, intPlayer_a)
	{
		var objState = m_objRules.getState();
		var intPlayer = ((typeof intPlayer_a === 'number') && (intPlayer_a >= 0)) ? intPlayer_a : objState.current;

		m_arrEffects.push({ kind: 'trail', c: intC_a, r: intR_a, colour: objState.players[intPlayer].colour, start: now(), duration: 650 });
	}

	function drawTrail(objContext_a, objEffect_a, fltAge_a)
	{
		var objCentre = cellCentre(objEffect_a.c, objEffect_a.r);
		var fltFade = 1 - fltAge_a;

		objContext_a.globalAlpha = 0.38 * fltFade;
		objContext_a.fillStyle = objEffect_a.colour;
		objContext_a.fillRect(objCentre.x - m_fltCellW / 2 + 2, objCentre.y - m_fltCellH / 2 + 2, m_fltCellW - 4, m_fltCellH - 4);
		objContext_a.globalAlpha = 0.9 * fltFade;
		objContext_a.strokeStyle = objEffect_a.colour;
		objContext_a.lineWidth = Math.max(2, m_intSquare * 0.04);
		objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 3, objCentre.y - m_fltCellH / 2 + 3, m_fltCellW - 6, m_fltCellH - 6);
		objContext_a.globalAlpha = 1;
	}

	// anything still flying or blowing up (the computer waits for it before its next step)
	function effectsBusy()
	{
		var blnResult = false;
		var intI = 0;
		var objEffect = null;
		var intNow = now();

		for (intI = 0; intI < m_arrEffects.length; intI++)
		{
			objEffect = m_arrEffects[intI];
			// a shot until it lands; an explosion until it has mostly played out
			if (((objEffect.kind === 'missile') || (objEffect.kind === 'blaster') || (objEffect.kind === 'strike') || (objEffect.kind === 'zap') || (objEffect.kind === 'laser') || (objEffect.kind === 'tesla')) && (intNow < objEffect.start + objEffect.travel))
			{
				blnResult = true;
			}
			else if ((objEffect.kind === 'explosion') && (intNow < objEffect.start + Math.min(objEffect.duration, Math.round(700 / m_objConfig.speed))))
			{
				blnResult = true;
			}
		}

		return blnResult;
	}

	function pixel(objContext_a, fltX_a, fltY_a, fltSize_a, strColour_a)
	{
		var intSize = Math.max(2, Math.round(fltSize_a));

		objContext_a.fillStyle = strColour_a;
		objContext_a.fillRect(Math.round(fltX_a - intSize / 2), Math.round(fltY_a - intSize / 2), intSize, intSize);
	}

	// the missile's path: off to one side, round and in (a homing curve), faster as it goes
	function missileAt(objEffect_a, fltT_a)
	{
		var fltDX = objEffect_a.x1 - objEffect_a.x0;
		var fltDY = objEffect_a.y1 - objEffect_a.y0;
		var fltLength = Math.max(Math.sqrt(fltDX * fltDX + fltDY * fltDY), 1);
		var fltNX = -fltDY / fltLength * objEffect_a.side;
		var fltNY = fltDX / fltLength * objEffect_a.side;
		var fltBend = Math.max(m_intSquare * 1.6, fltLength * 0.55);
		var fltCX1 = objEffect_a.x0 + fltNX * fltBend - fltDX * 0.15;
		var fltCY1 = objEffect_a.y0 + fltNY * fltBend - fltDY * 0.15;
		var fltCX2 = objEffect_a.x1 + fltNX * fltBend * 0.6 - fltDX * 0.25;
		var fltCY2 = objEffect_a.y1 + fltNY * fltBend * 0.6 - fltDY * 0.25;
		var fltT = Math.pow(Math.max(0, Math.min(1, fltT_a)), 1.5);
		var fltU = 1 - fltT;

		return {
			x: fltU * fltU * fltU * objEffect_a.x0 + 3 * fltU * fltU * fltT * fltCX1 + 3 * fltU * fltT * fltT * fltCX2 + fltT * fltT * fltT * objEffect_a.x1,
			y: fltU * fltU * fltU * objEffect_a.y0 + 3 * fltU * fltU * fltT * fltCY1 + 3 * fltU * fltT * fltT * fltCY2 + fltT * fltT * fltT * objEffect_a.y1
		};
	}

	function drawMissile(objContext_a, objEffect_a, intAge_a)
	{
		var fltT = intAge_a / objEffect_a.travel;
		var fltS = m_intSquare;
		var objHead = null;
		var objBack = null;
		var fltAngle = 0;
		var fltFade = 1;
		var fltTrail = 0;
		var objPuff = null;
		var intI = 0;
		var fltFlicker = 0;

		// the smoke trail (it lingers and fades once the missile has arrived)
		fltFade = (fltT <= 1) ? 1 : Math.max(0, 1 - (intAge_a - objEffect_a.travel) / 700);
		for (intI = 0; intI <= 22; intI++)
		{
			fltTrail = Math.min(fltT, 1) * intI / 22;
			if (fltTrail > 0.03)
			{
				objPuff = missileAt(objEffect_a, fltTrail);
				objContext_a.globalAlpha = 0.32 * fltFade * (0.4 + 0.6 * intI / 22);
				objContext_a.fillStyle = (intI % 3 === 0) ? '#9a9a9a' : '#cfcfcf';
				objContext_a.beginPath();
				objContext_a.arc(objPuff.x, objPuff.y, fltS * (0.05 + 0.1 * (1 - intI / 22) * Math.min(fltT, 1) + 0.04 * (1 - fltFade)), 0, Math.PI * 2);
				objContext_a.fill();
			}
		}
		objContext_a.globalAlpha = 1;

		if (fltT < 1)
		{
			objHead = missileAt(objEffect_a, fltT);
			objBack = missileAt(objEffect_a, Math.max(0, fltT - 0.03));
			fltAngle = Math.atan2(objHead.y - objBack.y, objHead.x - objBack.x);
			fltFlicker = 0.75 + Math.random() * 0.5;
			objContext_a.save();
			objContext_a.translate(objHead.x, objHead.y);
			objContext_a.rotate(fltAngle);
			if (objEffect_a.big)
			{
				objContext_a.scale(1.7, 1.7);
			}
			// flame
			objContext_a.fillStyle = '#ff5a1f';
			objContext_a.beginPath();
			objContext_a.moveTo(-fltS * 0.14, -fltS * 0.06);
			objContext_a.lineTo(-fltS * (0.14 + 0.28 * fltFlicker), 0);
			objContext_a.lineTo(-fltS * 0.14, fltS * 0.06);
			objContext_a.fill();
			objContext_a.fillStyle = '#ffe14d';
			objContext_a.beginPath();
			objContext_a.moveTo(-fltS * 0.14, -fltS * 0.035);
			objContext_a.lineTo(-fltS * (0.14 + 0.15 * fltFlicker), 0);
			objContext_a.lineTo(-fltS * 0.14, fltS * 0.035);
			objContext_a.fill();
			// body, fins, its side's nose
			objContext_a.fillStyle = '#e8e8e8';
			objContext_a.fillRect(-fltS * 0.14, -fltS * 0.045, fltS * 0.24, fltS * 0.09);
			objContext_a.fillStyle = '#9aa0a6';
			objContext_a.fillRect(-fltS * 0.15, -fltS * 0.09, fltS * 0.07, fltS * 0.18);
			objContext_a.fillStyle = objEffect_a.colour;
			objContext_a.beginPath();
			objContext_a.moveTo(fltS * 0.1, -fltS * 0.045);
			objContext_a.lineTo(fltS * 0.17, 0);
			objContext_a.lineTo(fltS * 0.1, fltS * 0.045);
			objContext_a.fill();
			objContext_a.restore();
		}
	}

	function drawBolt(objContext_a, objEffect_a, intAge_a, strCore_a, strGlow_a, fltWidth_a)
	{
		var fltT = Math.min(intAge_a / objEffect_a.travel, 1);
		var fltDX = objEffect_a.x1 - objEffect_a.x0;
		var fltDY = objEffect_a.y1 - objEffect_a.y0;
		var fltLength = Math.max(Math.sqrt(fltDX * fltDX + fltDY * fltDY), 1);
		var fltTail = Math.max(0, fltT - Math.min(0.5, m_intSquare * 0.9 / fltLength));
		var fltS = m_intSquare;

		if (intAge_a < objEffect_a.travel)
		{
			// muzzle flash
			if (intAge_a < 90)
			{
				objContext_a.globalAlpha = 1 - intAge_a / 90;
				objContext_a.fillStyle = strGlow_a;
				objContext_a.beginPath();
				objContext_a.arc(objEffect_a.x0, objEffect_a.y0, fltS * 0.28, 0, Math.PI * 2);
				objContext_a.fill();
				objContext_a.globalAlpha = 1;
			}
			objContext_a.lineCap = 'round';
			objContext_a.strokeStyle = strGlow_a;
			objContext_a.globalAlpha = 0.45;
			objContext_a.lineWidth = fltWidth_a * 3;
			objContext_a.beginPath();
			objContext_a.moveTo(objEffect_a.x0 + fltDX * fltTail, objEffect_a.y0 + fltDY * fltTail);
			objContext_a.lineTo(objEffect_a.x0 + fltDX * fltT, objEffect_a.y0 + fltDY * fltT);
			objContext_a.stroke();
			objContext_a.globalAlpha = 1;
			objContext_a.strokeStyle = strCore_a;
			objContext_a.lineWidth = fltWidth_a;
			objContext_a.beginPath();
			objContext_a.moveTo(objEffect_a.x0 + fltDX * fltTail, objEffect_a.y0 + fltDY * fltTail);
			objContext_a.lineTo(objEffect_a.x0 + fltDX * fltT, objEffect_a.y0 + fltDY * fltT);
			objContext_a.stroke();
			objContext_a.lineCap = 'butt';
		}
	}

	// a laser: the whole beam at once, flaring then fading
	function drawLaser(objContext_a, objEffect_a, intAge_a)
	{
		var fltFade = Math.max(0, 1 - intAge_a / objEffect_a.duration);
		var fltS = m_intSquare;

		objContext_a.lineCap = 'round';
		objContext_a.globalAlpha = 0.45 * fltFade;
		objContext_a.strokeStyle = '#ff2a2a';
		objContext_a.lineWidth = Math.max(8, fltS * 0.2);
		objContext_a.beginPath();
		objContext_a.moveTo(objEffect_a.x0, objEffect_a.y0);
		objContext_a.lineTo(objEffect_a.x1, objEffect_a.y1);
		objContext_a.stroke();
		objContext_a.globalAlpha = fltFade;
		objContext_a.strokeStyle = '#ffffff';
		objContext_a.lineWidth = Math.max(2, fltS * 0.05);
		objContext_a.beginPath();
		objContext_a.moveTo(objEffect_a.x0, objEffect_a.y0);
		objContext_a.lineTo(objEffect_a.x1, objEffect_a.y1);
		objContext_a.stroke();
		objContext_a.globalAlpha = 1;
		objContext_a.lineCap = 'butt';
	}

	// tesla: jagged lightning, redrawn every frame so it crackles
	function drawLightning(objContext_a, objEffect_a, intAge_a)
	{
		var fltFade = Math.max(0, 1 - intAge_a / objEffect_a.duration);
		var fltDX = objEffect_a.x1 - objEffect_a.x0;
		var fltDY = objEffect_a.y1 - objEffect_a.y0;
		var fltLength = Math.max(Math.sqrt(fltDX * fltDX + fltDY * fltDY), 1);
		var fltNX = -fltDY / fltLength;
		var fltNY = fltDX / fltLength;
		var intSegments = 9;
		var intPass = 0;
		var intI = 0;
		var fltT = 0;
		var fltJitter = 0;

		for (intPass = 0; intPass < 2; intPass++)
		{
			objContext_a.globalAlpha = fltFade * ((intPass === 0) ? 0.4 : 1);
			objContext_a.strokeStyle = (intPass === 0) ? '#40c4ff' : '#e0f7ff';
			objContext_a.lineWidth = (intPass === 0) ? Math.max(6, m_intSquare * 0.12) : Math.max(2, m_intSquare * 0.035);
			objContext_a.beginPath();
			objContext_a.moveTo(objEffect_a.x0, objEffect_a.y0);
			for (intI = 1; intI < intSegments; intI++)
			{
				fltT = intI / intSegments;
				fltJitter = (Math.random() * 2 - 1) * m_intSquare * 0.22;
				objContext_a.lineTo(objEffect_a.x0 + fltDX * fltT + fltNX * fltJitter, objEffect_a.y0 + fltDY * fltT + fltNY * fltJitter);
			}
			objContext_a.lineTo(objEffect_a.x1, objEffect_a.y1);
			objContext_a.stroke();
		}
		objContext_a.globalAlpha = 1;
	}

	function drawStrike(objContext_a, objEffect_a, intAge_a)
	{
		var fltT = Math.min(intAge_a / objEffect_a.travel, 1);
		var fltAngle = Math.atan2(objEffect_a.y1 - objEffect_a.y0, objEffect_a.x1 - objEffect_a.x0);
		var fltS = m_intSquare;
		var fltFrom = fltAngle + Math.PI - 1.1 + fltT * 0.4;
		var fltTo = fltAngle + Math.PI - 1.1 + fltT * 2.2;

		if (intAge_a < objEffect_a.travel + 120)
		{
			objContext_a.globalAlpha = Math.max(0, 1 - Math.max(0, intAge_a - objEffect_a.travel) / 120);
			objContext_a.strokeStyle = '#ffffff';
			objContext_a.lineWidth = Math.max(3, fltS * 0.08);
			objContext_a.beginPath();
			objContext_a.arc(objEffect_a.x1, objEffect_a.y1, fltS * 0.42, fltFrom, fltTo);
			objContext_a.stroke();
			objContext_a.strokeStyle = objEffect_a.colour;
			objContext_a.lineWidth = Math.max(2, fltS * 0.04);
			objContext_a.beginPath();
			objContext_a.arc(objEffect_a.x1, objEffect_a.y1, fltS * 0.34, fltFrom, fltTo);
			objContext_a.stroke();
			objContext_a.globalAlpha = 1;
		}
	}

	function drawExplosion(objContext_a, objEffect_a, fltAge_a)
	{
		var fltS = m_intSquare;
		var fltRadius = fltS * (objEffect_a.big ? 0.95 : 0.5) * (objEffect_a.scale || 1) * (0.25 + Math.sqrt(fltAge_a));
		var fltDistance = 0;
		var objParticle = null;
		var intI = 0;
		var fltEase = 1 - Math.pow(1 - fltAge_a, 2.4);

		// shockwave ring
		objContext_a.globalAlpha = Math.max(0, 1 - fltAge_a * 1.4);
		objContext_a.strokeStyle = '#fff3a0';
		objContext_a.lineWidth = Math.max(2, fltS * 0.07 * (1 - fltAge_a));
		objContext_a.beginPath();
		objContext_a.arc(objEffect_a.x, objEffect_a.y, fltS * (objEffect_a.big ? 2.3 : 1.1) * (objEffect_a.scale || 1) * fltEase, 0, Math.PI * 2);
		objContext_a.stroke();
		if ((objEffect_a.scale || 1) > 1)
		{
			// a nuke: a second, slower ring
			objContext_a.globalAlpha = Math.max(0, 1 - fltAge_a);
			objContext_a.strokeStyle = '#ffeb3b';
			objContext_a.beginPath();
			objContext_a.arc(objEffect_a.x, objEffect_a.y, fltS * 1.4 * objEffect_a.scale * Math.sqrt(fltEase), 0, Math.PI * 2);
			objContext_a.stroke();
		}

		// fireball: rings white in the middle out to red, cooling as it grows
		if (fltAge_a < 0.75)
		{
			for (intI = 0; intI < 4; intI++)
			{
				objContext_a.globalAlpha = Math.max(0, 1 - fltAge_a / 0.75) * (0.55 + intI * 0.15);
				objContext_a.fillStyle = m_arrFirePalette[Math.max(0, Math.min(5, 5 - intI - ((fltAge_a > 0.4) ? 1 : 0)))];
				objContext_a.beginPath();
				objContext_a.arc(objEffect_a.x, objEffect_a.y, fltRadius * (1 - intI * 0.22), 0, Math.PI * 2);
				objContext_a.fill();
			}
		}

		// sparks: 8-bit squares flying out and dying away
		for (intI = 0; intI < objEffect_a.sparks.length; intI++)
		{
			objParticle = objEffect_a.sparks[intI];
			fltDistance = fltS * objParticle.speed * fltEase;
			objContext_a.globalAlpha = Math.max(0, 1 - fltAge_a * 1.1);
			pixel(objContext_a, objEffect_a.x + Math.cos(objParticle.angle) * fltDistance, objEffect_a.y + Math.sin(objParticle.angle) * fltDistance, fltS * objParticle.size * (1.2 - fltAge_a), m_arrFirePalette[Math.min(5, Math.floor(intI % 3 + fltAge_a * 4))]);
		}

		// debris: tumbling chunks of what was destroyed
		for (intI = 0; intI < objEffect_a.debris.length; intI++)
		{
			objParticle = objEffect_a.debris[intI];
			fltDistance = fltS * objParticle.speed * fltEase;
			objContext_a.save();
			objContext_a.globalAlpha = Math.max(0, 1 - fltAge_a * 0.9);
			objContext_a.translate(objEffect_a.x + Math.cos(objParticle.angle) * fltDistance, objEffect_a.y + Math.sin(objParticle.angle) * fltDistance);
			objContext_a.rotate(objParticle.spin * fltAge_a);
			objContext_a.fillStyle = objParticle.colour;
			objContext_a.fillRect(-fltS * objParticle.size * 1.4, -fltS * objParticle.size, fltS * objParticle.size * 2.8, fltS * objParticle.size * 2);
			objContext_a.restore();
		}
		objContext_a.globalAlpha = 1;
	}

	function drawSmoke(objContext_a, objEffect_a, fltAge_a)
	{
		var fltS = m_intSquare;
		var intI = 0;
		var objPuff = null;
		var fltDistance = 0;

		for (intI = 0; intI < objEffect_a.puffs.length; intI++)
		{
			objPuff = objEffect_a.puffs[intI];
			fltDistance = fltS * objPuff.speed * Math.sqrt(fltAge_a);
			objContext_a.globalAlpha = 0.45 * (1 - fltAge_a);
			objContext_a.fillStyle = objPuff.colour;
			objContext_a.beginPath();
			objContext_a.arc(objEffect_a.x + Math.cos(objPuff.angle) * fltDistance, objEffect_a.y + Math.sin(objPuff.angle) * fltDistance - fltS * 0.3 * fltAge_a, fltS * (0.18 + 0.35 * fltAge_a) * (0.7 + objPuff.size * 4) * Math.sqrt(objEffect_a.scale || 1), 0, Math.PI * 2);
			objContext_a.fill();
		}
		objContext_a.globalAlpha = 1;
	}

	function drawTeleport(objContext_a, objEffect_a, fltAge_a)
	{
		var fltS = m_intSquare;
		var intI = 0;
		var objParticle = null;
		var fltDistance = 0;

		objContext_a.globalAlpha = 1 - fltAge_a;
		objContext_a.strokeStyle = objEffect_a.colour;
		objContext_a.lineWidth = Math.max(2, fltS * 0.05);
		for (intI = 0; intI < 3; intI++)
		{
			objContext_a.beginPath();
			objContext_a.arc(objEffect_a.x, objEffect_a.y, fltS * (0.9 - fltAge_a * 0.6) * (1 - intI * 0.25), 0, Math.PI * 2);
			objContext_a.stroke();
		}
		for (intI = 0; intI < objEffect_a.sparks.length; intI++)
		{
			objParticle = objEffect_a.sparks[intI];
			fltDistance = fltS * objParticle.speed * (1 - fltAge_a);
			pixel(objContext_a, objEffect_a.x + Math.cos(objParticle.angle) * fltDistance, objEffect_a.y + Math.sin(objParticle.angle) * fltDistance, fltS * 0.06, objParticle.colour);
		}
		objContext_a.globalAlpha = 1;
	}

	function drawSparkle(objContext_a, objEffect_a, fltAge_a)
	{
		var fltS = m_intSquare;
		var intI = 0;
		var objParticle = null;
		var fltDistance = 0;

		for (intI = 0; intI < objEffect_a.sparks.length; intI++)
		{
			objParticle = objEffect_a.sparks[intI];
			fltDistance = fltS * objParticle.speed * (1 - Math.pow(1 - fltAge_a, 2));
			objContext_a.globalAlpha = 1 - fltAge_a;
			pixel(objContext_a, objEffect_a.x + Math.cos(objParticle.angle) * fltDistance, objEffect_a.y + Math.sin(objParticle.angle) * fltDistance - fltS * 0.3 * fltAge_a, fltS * 0.07 * ((intI % 2) ? 1 : 0.6), objParticle.colour);
		}
		objContext_a.globalAlpha = 1;
	}

	// scorch marks stay on the board for the rest of the game, under everything that moves
	function drawScorches(objContext_a)
	{
		var intI = 0;
		var objScorch = null;
		var objGradient = null;

		for (intI = 0; intI < m_arrScorches.length; intI++)
		{
			objScorch = m_arrScorches[intI];
			objGradient = objContext_a.createRadialGradient(objScorch.x, objScorch.y, 0, objScorch.x, objScorch.y, m_intSquare * 0.62 * (objScorch.scale || 1));
			objGradient.addColorStop(0, 'rgba(10, 8, 6, 0.75)');
			objGradient.addColorStop(0.6, 'rgba(20, 14, 8, 0.4)');
			objGradient.addColorStop(1, 'rgba(20, 14, 8, 0)');
			objContext_a.fillStyle = objGradient;
			objContext_a.beginPath();
			objContext_a.arc(objScorch.x, objScorch.y, m_intSquare * 0.62 * (objScorch.scale || 1), 0, Math.PI * 2);
			objContext_a.fill();
		}
	}

	// a piece already destroyed, still shown until whatever hit it arrives
	function drawGhost(objContext_a, objEffect_a)
	{
		var objCentre = cellCentre(objEffect_a.c, objEffect_a.r);

		if (objEffect_a.robot)
		{
			drawRobotShape(objContext_a, objCentre.x, objCentre.y, m_intSquare, objEffect_a.colour, (m_objConfig.pieces === 'rendered'));
		}
		else
		{
			drawDrone(objContext_a, { c: objEffect_a.c, r: objEffect_a.r, hp: 0, maxhp: 2 });
		}
	}

	function drawEffects(objContext_a)
	{
		var arrKeep = [];
		var intI = 0;
		var objEffect = null;
		var intNow = now();
		var intAge = 0;
		var fltAge = 0;

		for (intI = 0; intI < m_arrEffects.length; intI++)
		{
			objEffect = m_arrEffects[intI];
			intAge = intNow - objEffect.start;
			fltAge = intAge / objEffect.duration;
			if ((objEffect.kind === 'scorch') && (intAge >= 0))
			{
				m_arrScorches.push({ x: objEffect.x, y: objEffect.y, scale: objEffect.scale || 1 });
			}
			else if (fltAge < 1)
			{
				if (intAge >= 0)
				{
					switch (objEffect.kind)
					{
						case 'missile':
							drawMissile(objContext_a, objEffect, intAge);
							break;
						case 'blaster':
							drawBolt(objContext_a, objEffect, intAge, '#ffffff', objEffect.colour, Math.max(3, m_intSquare * 0.06));
							break;
						case 'zap':
							drawBolt(objContext_a, objEffect, intAge, '#fff3a0', '#ff2a00', Math.max(2, m_intSquare * 0.04));
							break;
						case 'laser':
							drawLaser(objContext_a, objEffect, intAge);
							break;
						case 'tesla':
							drawLightning(objContext_a, objEffect, intAge);
							break;
						case 'strike':
							drawStrike(objContext_a, objEffect, intAge);
							break;
						case 'explosion':
							drawExplosion(objContext_a, objEffect, fltAge);
							break;
						case 'smoke':
							drawSmoke(objContext_a, objEffect, fltAge);
							break;
						case 'teleport':
							drawTeleport(objContext_a, objEffect, fltAge);
							break;
						case 'sparkle':
							drawSparkle(objContext_a, objEffect, fltAge);
							break;
						case 'ghost':
							drawGhost(objContext_a, objEffect);
							break;
						case 'trail':
							drawTrail(objContext_a, objEffect, fltAge);
							break;
						default:
							break;
					}
				}
				arrKeep.push(objEffect);
			}
		}
		m_arrEffects = arrKeep;
	}

	// a white flash over the board and a shake, for big explosions
	function screenEffects(objContext_a, blnBefore_a)
	{
		var intI = 0;
		var objEffect = null;
		var intNow = now();
		var fltAge = 0;

		for (intI = 0; intI < m_arrEffects.length; intI++)
		{
			objEffect = m_arrEffects[intI];
			fltAge = (intNow - objEffect.start) / objEffect.duration;
			if ((fltAge >= 0) && (fltAge < 1))
			{
				if (blnBefore_a && (objEffect.kind === 'shake'))
				{
					objContext_a.translate((Math.random() * 2 - 1) * objEffect.strength * (1 - fltAge), (Math.random() * 2 - 1) * objEffect.strength * (1 - fltAge));
				}
				else if (!blnBefore_a && (objEffect.kind === 'flash'))
				{
					objContext_a.globalAlpha = (objEffect.strength || 0.12) * (1 - fltAge);
					objContext_a.fillStyle = '#fff6d8';
					objContext_a.fillRect(0, 0, window.innerWidth, window.innerHeight);
					objContext_a.globalAlpha = 1;
				}
			}
		}
	}
	// ---- end of pyrotechnics ------------------------------------------------------------------------------


	function drawHighlights(objContext_a)
	{
		var intT = 0;
		var strDrag = '';
		var objDrag = null;
		var intI = 0;
		var objCentre = null;
		var objStart = null;

		function shade(arrCells_a, strColour_a)
		{
			var intJ = 0;
			var objCell = null;

			for (intJ = 0; intJ < arrCells_a.length; intJ++)
			{
				objCell = cellCentre(arrCells_a[intJ].c, arrCells_a[intJ].r);
				objContext_a.fillStyle = strColour_a;
				objContext_a.fillRect(objCell.x - m_fltCellW / 2 + 3, objCell.y - m_fltCellH / 2 + 3, m_fltCellW - 6, m_fltCellH - 6);
			}
		}

		for (strDrag in m_objDrags)
		{
			if (m_objDrags.hasOwnProperty(strDrag))
			{
				objDrag = m_objDrags[strDrag];
				shade(objDrag.cells, 'rgba(255, 255, 255, 0.16)');
				shade(objDrag.targets, 'rgba(255, 40, 40, 0.28)');
				if (objDrag.hover)
				{
					objCentre = cellCentre(objDrag.hover.c, objDrag.hover.r);
					objStart = cellCentre(objDrag.start.c, objDrag.start.r);
					objContext_a.strokeStyle = 'rgba(255, 255, 255, 0.7)';
					objContext_a.lineWidth = 3;
					objContext_a.setLineDash([8, 6]);
					objContext_a.beginPath();
					objContext_a.moveTo(objStart.x, objStart.y);
					objContext_a.lineTo(objCentre.x, objCentre.y);
					objContext_a.stroke();
					objContext_a.setLineDash([]);
					objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 2, objCentre.y - m_fltCellH / 2 + 2, m_fltCellW - 4, m_fltCellH - 4);
				}
			}
		}

		for (intT = 0; intT < m_arrTargetings.length; intT++)
		{
			for (intI = 0; intI < m_arrTargetings[intT].targets.length; intI++)
			{
				objCentre = cellCentre(m_arrTargetings[intT].targets[intI].c, m_arrTargetings[intT].targets[intI].r);
				objContext_a.strokeStyle = '#ff3030';
				objContext_a.lineWidth = 4;
				objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 3, objCentre.y - m_fltCellH / 2 + 3, m_fltCellW - 6, m_fltCellH - 6);
			}
		}
		// shown only when the targets are (round based, show targets)
		if (m_objConfig.play === 'rounds')
		{
			drawAims(objContext_a);
		}
	}

	// round based: the attacks aimed this round, dashed lines in their players' colours until they fire together
	function drawAims(objContext_a)
	{
		var objState = m_objRules.getState();
		var arrPending = objState.pending || [];
		var objRobot = null;
		var objFrom = null;
		var objTo = null;
		var intI = 0;
		var intR = 0;

		for (intI = 0; intI < arrPending.length; intI++)
		{
			objRobot = null;
			for (intR = 0; intR < objState.players[arrPending[intI].player].robots.length; intR++)
			{
				if (objState.players[arrPending[intI].player].robots[intR].id === arrPending[intI].robot)
				{
					objRobot = objState.players[arrPending[intI].player].robots[intR];
				}
			}
			if (objRobot && objRobot.onField)
			{
				objFrom = cellCentre(objRobot.c, objRobot.r);
				objTo = cellCentre(arrPending[intI].c, arrPending[intI].r);
				objContext_a.save();
				objContext_a.strokeStyle = objState.players[arrPending[intI].player].colour;
				objContext_a.globalAlpha = 0.85;
				objContext_a.lineWidth = Math.max(2, m_intSquare * 0.05);
				if (objContext_a.setLineDash)
				{
					objContext_a.setLineDash([m_intSquare * 0.18, m_intSquare * 0.12]);
				}
				objContext_a.beginPath();
				objContext_a.moveTo(objFrom.x, objFrom.y);
				objContext_a.lineTo(objTo.x, objTo.y);
				objContext_a.stroke();
				objContext_a.beginPath();
				objContext_a.arc(objTo.x, objTo.y, m_intSquare * 0.22, 0, Math.PI * 2);
				objContext_a.stroke();
				objContext_a.restore();
			}
		}
	}

	// health: a pip for each hit it can take (up to 6), a bar that drains for the stronger robots
	function drawHealth(objContext_a, fltX_a, fltY_a, intHP_a, intMax_a)
	{
		var intI = 0;
		var fltWidth = m_intSquare * 0.14;
		var fltBar = fltWidth * 6;

		if (intMax_a <= 6)
		{
			for (intI = 0; intI < intMax_a; intI++)
			{
				objContext_a.fillStyle = (intI < intHP_a) ? '#3ddc84' : 'rgba(255, 255, 255, 0.2)';
				objContext_a.fillRect(fltX_a - (intMax_a * fltWidth) / 2 + intI * fltWidth + 1, fltY_a + m_intSquare * 0.36, fltWidth - 2, m_intSquare * 0.07);
			}
		}
		else
		{
			objContext_a.fillStyle = 'rgba(255, 255, 255, 0.2)';
			objContext_a.fillRect(fltX_a - fltBar / 2, fltY_a + m_intSquare * 0.36, fltBar, m_intSquare * 0.07);
			objContext_a.fillStyle = (intHP_a * 3 <= intMax_a) ? '#ff5050' : '#3ddc84';
			objContext_a.fillRect(fltX_a - fltBar / 2, fltY_a + m_intSquare * 0.36, fltBar * Math.max(0, intHP_a) / intMax_a, m_intSquare * 0.07);
		}
	}

	// a robot: a ring to stand a real robot in, or a drawn robot when pieces are rendered
	function drawRobotShape(objContext_a, fltX_a, fltY_a, fltS_a, strColour_a, blnRendered_a)
	{
		if (blnRendered_a)
		{
			objContext_a.fillStyle = strColour_a;
			objContext_a.fillRect(fltX_a - fltS_a * 0.2, fltY_a - fltS_a * 0.12, fltS_a * 0.4, fltS_a * 0.3);
			objContext_a.fillRect(fltX_a - fltS_a * 0.12, fltY_a - fltS_a * 0.3, fltS_a * 0.24, fltS_a * 0.16);
			objContext_a.fillRect(fltX_a - fltS_a * 0.32, fltY_a - fltS_a * 0.1, fltS_a * 0.1, fltS_a * 0.24);
			objContext_a.fillRect(fltX_a + fltS_a * 0.22, fltY_a - fltS_a * 0.1, fltS_a * 0.1, fltS_a * 0.24);
			objContext_a.fillRect(fltX_a - fltS_a * 0.16, fltY_a + fltS_a * 0.18, fltS_a * 0.1, fltS_a * 0.14);
			objContext_a.fillRect(fltX_a + fltS_a * 0.06, fltY_a + fltS_a * 0.18, fltS_a * 0.1, fltS_a * 0.14);
			objContext_a.fillStyle = '#111';
			objContext_a.fillRect(fltX_a - fltS_a * 0.08, fltY_a - fltS_a * 0.25, fltS_a * 0.16, fltS_a * 0.05);
		}
		else
		{
			objContext_a.strokeStyle = strColour_a;
			objContext_a.lineWidth = Math.max(3, fltS_a * 0.06);
			objContext_a.beginPath();
			objContext_a.arc(fltX_a, fltY_a, fltS_a * 0.43, 0, Math.PI * 2);
			objContext_a.stroke();
		}
	}

	function drawRobot(objContext_a, objRobot_a, objPlayer_a, blnRendered_a, blnCurrent_a)
	{
		var objCentre = cellCentre(objRobot_a.c, objRobot_a.r);
		var fltS = m_intSquare;
		var blnEnergy = m_objRules.getState().energy;

		// cloaked: a faint shimmer, all anyone sees of it
		if (objRobot_a.cloak > 0)
		{
			objContext_a.globalAlpha = 0.28 + 0.12 * Math.sin(new Date().getTime() / 140);
		}
		drawRobotShape(objContext_a, objCentre.x, objCentre.y, fltS, objPlayer_a.colour, blnRendered_a);
		if (blnEnergy)
		{
			// energy: a blue bar under the health
			objContext_a.fillStyle = 'rgba(255, 255, 255, 0.18)';
			objContext_a.fillRect(objCentre.x - fltS * 0.3, objCentre.y + fltS * 0.45, fltS * 0.6, Math.max(2, fltS * 0.035));
			objContext_a.fillStyle = (objRobot_a.energy <= 2) ? '#ff5252' : '#4fc3ff';
			objContext_a.fillRect(objCentre.x - fltS * 0.3, objCentre.y + fltS * 0.45, fltS * 0.6 * Math.max(0, objRobot_a.energy) / 10, Math.max(2, fltS * 0.035));
		}
		if (objRobot_a.nukes > 0)
		{
			drawNukeSign(objContext_a, objCentre.x - fltS * 0.33, objCentre.y - fltS * 0.33, fltS * 0.12);
		}

		objContext_a.fillStyle = objPlayer_a.colour;
		objContext_a.font = 'bold ' + Math.round(fltS * 0.2) + 'px monospace';
		objContext_a.textAlign = 'center';
		objContext_a.textBaseline = 'middle';
		objContext_a.fillText(String(objRobot_a.number), objCentre.x + fltS * 0.34, objCentre.y - fltS * 0.34);
		drawHealth(objContext_a, objCentre.x, objCentre.y, objRobot_a.hp, objRobot_a.maxhp);

		if (blnCurrent_a && (!objRobot_a.moved || !objRobot_a.attacked))
		{
			objContext_a.strokeStyle = 'rgba(255, 255, 255, 0.55)';
			objContext_a.lineWidth = 1;
			objContext_a.strokeRect(objCentre.x - m_fltCellW / 2 + 5, objCentre.y - m_fltCellH / 2 + 5, m_fltCellW - 10, m_fltCellH - 10);
		}
		if (objRobot_a.carrying !== -1)
		{
			drawFlag(objContext_a, objCentre.x - fltS * 0.3, objCentre.y - fltS * 0.28, m_objRules.getState().players[objRobot_a.carrying].colour, 0.6);
		}
		objContext_a.globalAlpha = 1;
	}

	// the radiation sign: yellow disc, three black blades
	function drawNukeSign(objContext_a, fltX_a, fltY_a, fltR_a)
	{
		var intI = 0;
		var fltA = 0;

		objContext_a.fillStyle = '#ffeb3b';
		objContext_a.beginPath();
		objContext_a.arc(fltX_a, fltY_a, fltR_a, 0, Math.PI * 2);
		objContext_a.fill();
		objContext_a.fillStyle = '#111';
		for (intI = 0; intI < 3; intI++)
		{
			fltA = -Math.PI / 2 + intI * Math.PI * 2 / 3;
			objContext_a.beginPath();
			objContext_a.moveTo(fltX_a, fltY_a);
			objContext_a.arc(fltX_a, fltY_a, fltR_a * 0.85, fltA - 0.5, fltA + 0.5);
			objContext_a.closePath();
			objContext_a.fill();
		}
		objContext_a.fillStyle = '#ffeb3b';
		objContext_a.beginPath();
		objContext_a.arc(fltX_a, fltY_a, fltR_a * 0.22, 0, Math.PI * 2);
		objContext_a.fill();
	}

	function drawDrone(objContext_a, objDrone_a)
	{
		var objCentre = cellCentre(objDrone_a.c, objDrone_a.r);
		var fltS = m_intSquare;

		objContext_a.fillStyle = '#b3202a';
		objContext_a.beginPath();
		objContext_a.moveTo(objCentre.x, objCentre.y - fltS * 0.36);
		objContext_a.lineTo(objCentre.x + fltS * 0.34, objCentre.y);
		objContext_a.lineTo(objCentre.x, objCentre.y + fltS * 0.3);
		objContext_a.lineTo(objCentre.x - fltS * 0.34, objCentre.y);
		objContext_a.closePath();
		objContext_a.fill();
		objContext_a.fillStyle = '#ffe14d';
		objContext_a.beginPath();
		objContext_a.arc(objCentre.x, objCentre.y - fltS * 0.03, fltS * 0.08, 0, Math.PI * 2);
		objContext_a.fill();
		drawHealth(objContext_a, objCentre.x, objCentre.y, objDrone_a.hp, objDrone_a.maxhp);
	}

	function draw()
	{
		var objState = null;
		var objContext = m_objContext;
		var intP = 0;
		var intR = 0;
		var intD = 0;
		var objRobot = null;

		if (objContext && m_objRules)
		{
			objState = m_objRules.getState();
			objContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
			objContext.save();
			screenEffects(objContext, true);
			if (m_objTerrain)
			{
				objContext.drawImage(m_objTerrain, 0, 0, window.innerWidth, window.innerHeight);
			}
			drawScorches(objContext);
			drawBases(objContext, objState);
			drawGrid(objContext, objState);
			drawPickups(objContext, objState);
			drawFlags(objContext, objState);
			drawEffects(objContext);
			drawHighlights(objContext);
			for (intD = 0; intD < objState.drones.length; intD++)
			{
				drawDrone(objContext, objState.drones[intD]);
			}
			for (intP = 0; intP < objState.players.length; intP++)
			{
				for (intR = 0; intR < objState.players[intP].robots.length; intR++)
				{
					objRobot = objState.players[intP].robots[intR];
					if (objRobot.onField)
					{
						drawRobot(objContext, objRobot, objState.players[intP], (m_objConfig.pieces === 'rendered'), m_objRules.canAct(intP));
					}
				}
			}
			screenEffects(objContext, false);
			objContext.restore();
		}
	}

	function animate()
	{
		if (!m_blnClosed)
		{
			if (m_arrEffects.length > 0)
			{
				draw();
				if (m_arrEffects.length === 0)
				{
					draw();
				}
			}
			if (m_objSound)
			{
				m_objSound.update();
			}
			m_intAnimation = window.requestAnimationFrame(animate);
		}
	}

	// each player's panel by their base, turned to face them: robots, points, captures, end of turn

	function createHUDs()
	{
		var fltWidth = 200;
		var objState = m_objRules.getState();
		var intP = 0;
		var objHUD = null;
		var objBase = null;
		var fltX = 0;
		var fltY = 0;
		var intI = 0;
		var fltRotation = 0;

		removeHUDs();
		for (intP = 0; intP < objState.players.length; intP++)
		{
			fltX = 0;
			fltY = 0;
			objBase = objState.players[intP].base;
			for (intI = 0; intI < objBase.length; intI++)
			{
				fltX += cellCentre(objBase[intI].c, objBase[intI].r).x / objBase.length;
				fltY += cellCentre(objBase[intI].c, objBase[intI].r).y / objBase.length;
			}
			fltRotation = getOrientationRadians(m_arrPlayerUsers[intP].orientation);
			fltWidth = panelWidth(objState, intP);
			fltX += Math.cos(fltRotation) * (m_intSquare * 1.5 + fltWidth / 2 + 10);
			fltY += Math.sin(fltRotation) * (m_intSquare * 1.5 + fltWidth / 2 + 10);

			// along the edge: beside the base, kept clear of the corners' dock strips (the depth is set in positionHUDs)
			fltX = Math.min(Math.max(fltX, m_INTDOCKSTRIP + fltWidth / 2), window.innerWidth - m_INTDOCKSTRIP - fltWidth / 2);
			fltY = Math.min(Math.max(fltY, m_INTDOCKSTRIP + fltWidth / 2), window.innerHeight - m_INTDOCKSTRIP - fltWidth / 2);

			objHUD = document.createElement('div');
			objHUD.className = 'ge-battlehud gs-battlehud';
			objHUD.style.cssText = 'position: absolute; pointer-events: auto; left: ' + fltX + 'px; top: ' + fltY + 'px; width: ' + fltWidth + 'px; box-sizing: border-box; transform: translate(-50%, -50%) rotate(' + fltRotation + 'rad); background: ' + (m_objConfig.glassPanels ? 'rgba(0, 0, 0, 0.3); backdrop-filter: blur(0.7px); -webkit-backdrop-filter: blur(0.7px); box-shadow: 0 2px 12px 2px rgba(0, 0, 0, 0.18)' : 'rgba(0, 0, 0, 0.78)') + '; border: 2px solid ' + objState.players[intP].colour + '; border-radius: 10px; padding: 8px 10px; color: ' + objState.players[intP].colour + '; font-family: monospace; font-size: 12px; z-index: 2;';
			m_objOverlay.appendChild(objHUD);
			m_arrHUDs.push({ element: objHUD, player: intP, edge: objState.players[intP].edge, x: fltX, y: fltY, rotation: fltRotation, width: fltWidth, coins: [] });
		}
		refreshHUDs();
	}

	function refreshHUDs()
	{
		var blnCompact = false;
		var objState = m_objRules.getState();
		var intH = 0;
		var objHUD = null;
		var objPlayer = null;
		var strHTML = '';
		var blnCurrent = false;
		var objButton = null;

		for (intH = 0; intH < m_arrHUDs.length; intH++)
		{
			objHUD = m_arrHUDs[intH];
			objPlayer = objState.players[objHUD.player];
			blnCurrent = m_objRules.canAct(objHUD.player);
			blnCompact = (objHUD.width < 170);
			strHTML = '<div style="font-weight: bold; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">' + objPlayer.name + (objPlayer.npc ? ' (CPU)' : '') + ((objState.mode === 'teams') ? ' (team ' + objPlayer.team + ')' : '') + (blnCurrent ? ' &#9654;' : '') + '</div>';
			if (blnCompact)
			{
				// a crowded table: the numbers on one line (Field, Reserve, Lost, Points)
				strHTML += '<div style="white-space: nowrap; overflow: hidden;" title="Field, Reserve, Lost, Points">F' + m_objRules.countRobots(objPlayer, 'field') + ' R' + m_objRules.countRobots(objPlayer, 'reserve') + ' L' + m_objRules.countRobots(objPlayer, 'destroyed') + ' P' + objPlayer.points + ((objState.mode === 'flag') ? ' C' + objPlayer.captures : '') + '</div>';
			}
			else
			{
				strHTML += '<div>Field ' + m_objRules.countRobots(objPlayer, 'field') + '/' + m_objRules.allowedOnField(objHUD.player) + ' &nbsp; Reserve ' + m_objRules.countRobots(objPlayer, 'reserve') + ' &nbsp; Lost ' + m_objRules.countRobots(objPlayer, 'destroyed') + '</div>';
				strHTML += '<div>Points ' + objPlayer.points + ((objState.mode === 'flag') ? ' &nbsp; Flags ' + objPlayer.captures + '/2' : '') + '</div>';
			}
			if (blnCurrent && !objPlayer.npc)
			{
				strHTML += '<button class="ge-endturn" data-player="' + objHUD.player + '" style="display: block; margin-top: 6px; width: 100%; height: 30px; box-sizing: border-box; padding: 0 6px; background: ' + objPlayer.colour + '; color: #000; border: 0; border-radius: 6px; font-family: monospace; font-weight: bold; font-size: 13px;">' + (blnCompact ? 'End' : (objState.rounds ? 'End round' : 'End turn')) + '</button>';
			}
			else if (objState.rounds && objPlayer.roundDone && (objState.winner === null))
			{
				strHTML += '<div style="margin-top: 6px; height: 30px; line-height: 30px; text-align: center; border: 1px dashed ' + objPlayer.colour + '; border-radius: 6px; font-weight: bold;">' + (blnCompact ? '&#10003;' : 'Ended &#10003;') + '</div>';
			}
			objHUD.element.innerHTML = strHTML;
			objHUD.element.style.boxShadow = blnCurrent ? '0 0 18px ' + objPlayer.colour : 'none';

			objButton = objHUD.element.querySelector('.ge-endturn');
			if (objButton)
			{
				// a finger directly (several people may be touching at once), a mouse by its click
				objButton.addEventListener('touchstart', function(objEvent_a)
				{
					objEvent_a.stopPropagation();
				});
				objButton.addEventListener('touchend', onEndTurn);
				objButton.addEventListener('click', onEndTurn);
			}
		}
		positionHUDs();
	}

	// a panel's width: up to 200, or the room its seat has along its edge (the gap to the next seat, less its base) on
	// a crowded table, at least 110
	function panelWidth(objState_a, intPlayer_a)
	{
		var strEdge = objState_a.players[intPlayer_a].edge;
		var blnAcross = ((strEdge === 'top') || (strEdge === 'bottom'));
		var intOnEdge = 0;
		var intP = 0;
		var fltRoom = 0;

		for (intP = 0; intP < objState_a.players.length; intP++)
		{
			if (objState_a.players[intP].edge === strEdge)
			{
				intOnEdge++;
			}
		}
		fltRoom = ((blnAcross ? window.innerWidth : window.innerHeight) - 2 * m_INTDOCKSTRIP) / Math.max(intOnEdge, 1) - m_intSquare * 3 - 24;

		return Math.round(Math.max(110, Math.min(200, fltRoom)));
	}

	// each panel's outer edge (the side by its player) m_INTPANELOUTER in from the screen edge, past the docks; it grows
	// inwards to fit what's in it, so nothing is cut off and End turn's top is always m_INTBUTTONTOP from that edge
	function positionHUDs()
	{
		var intH = 0;
		var objHUD = null;
		var fltDepth = 0;
		var fltIn = 0;

		for (intH = 0; intH < m_arrHUDs.length; intH++)
		{
			objHUD = m_arrHUDs[intH];
			fltDepth = objHUD.element.offsetHeight || m_INTPANELDEPTH;
			fltIn = m_INTPANELOUTER + fltDepth / 2;
			if (objHUD.edge === 'top')
			{
				objHUD.y = fltIn;
			}
			else if (objHUD.edge === 'left')
			{
				objHUD.x = fltIn;
			}
			else if (objHUD.edge === 'right')
			{
				objHUD.x = window.innerWidth - fltIn;
			}
			else
			{
				objHUD.y = window.innerHeight - fltIn;
			}
			objHUD.element.style.left = objHUD.x + 'px';
			objHUD.element.style.top = objHUD.y + 'px';
		}
	}

	function removeHUDs()
	{
		var intH = 0;

		for (intH = 0; intH < m_arrHUDs.length; intH++)
		{
			if (m_arrHUDs[intH].element.parentNode)
			{
				m_arrHUDs[intH].element.parentNode.removeChild(m_arrHUDs[intH].element);
			}
		}
		m_arrHUDs = [];
	}

	// points are little coloured squares by your panel: yours to push around, like a gambler's chips
	function addCoins(intPlayer_a, intCount_a)
	{
		var objHUD = null;
		var objCoin = null;
		var intI = 0;
		var intH = 0;
		var arrCoinColours = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ffffff'];

		for (intH = 0; intH < m_arrHUDs.length; intH++)
		{
			if (m_arrHUDs[intH].player === intPlayer_a)
			{
				objHUD = m_arrHUDs[intH];
			}
		}

		if (objHUD)
		{
			for (intI = 0; intI < intCount_a; intI++)
			{
				objCoin = document.createElement('div');
				objCoin.className = 'ge-battlecoin gs-battlecoin';
				objCoin.style.cssText = 'position: absolute; width: 16px; height: 16px; background: ' + arrCoinColours[Math.floor(Math.random() * arrCoinColours.length)] + '; border: 1px solid rgba(0, 0, 0, 0.5); box-shadow: 0 2px 4px rgba(0, 0, 0, 0.6); z-index: 3; touch-action: none; cursor: grab;';
				objCoin.style.left = (objHUD.x + Math.cos(objHUD.rotation) * 120 - Math.sin(objHUD.rotation) * (Math.random() * 60 - 30) - 8) + 'px';
				objCoin.style.top = (objHUD.y + Math.sin(objHUD.rotation) * 120 + Math.cos(objHUD.rotation) * (Math.random() * 60 - 30) - 8) + 'px';
				objCoin.style.transform = 'rotate(' + (Math.random() * 90) + 'deg)';
				bindCoin(objCoin);
				m_objLayer.appendChild(objCoin);
				objHUD.coins.push(objCoin);
			}
		}
	}

	function bindCoin(objCoin_a)
	{
		var objPointers = {};

		function onCoinDown(objEvent_a)
		{
			objPointers[objEvent_a.pointerId] = { x: objEvent_a.clientX, y: objEvent_a.clientY };
			if (objCoin_a.setPointerCapture && (typeof objEvent_a.pointerId === 'number'))
			{
				objCoin_a.setPointerCapture(objEvent_a.pointerId);
			}
			objEvent_a.stopPropagation();
			objEvent_a.preventDefault();
		}

		function onCoinMove(objEvent_a)
		{
			var objPointer = objPointers[objEvent_a.pointerId];

			if (objPointer)
			{
				objCoin_a.style.left = Math.min(Math.max(parseFloat(objCoin_a.style.left) + objEvent_a.clientX - objPointer.x, 0), window.innerWidth - 16) + 'px';
				objCoin_a.style.top = Math.min(Math.max(parseFloat(objCoin_a.style.top) + objEvent_a.clientY - objPointer.y, 0), window.innerHeight - 16) + 'px';
				objPointer.x = objEvent_a.clientX;
				objPointer.y = objEvent_a.clientY;
			}
		}

		function onCoinUp(objEvent_a)
		{
			delete objPointers[objEvent_a.pointerId];
		}

		objCoin_a.addEventListener('pointerdown', notTouch(onCoinDown));
		objCoin_a.addEventListener('pointermove', notTouch(onCoinMove));
		objCoin_a.addEventListener('pointerup', notTouch(onCoinUp));
		objCoin_a.addEventListener('touchstart', function(objEvent_a)
		{
			objEvent_a.stopPropagation();
			eachTouch(onCoinDown)(objEvent_a);
		}, { passive: false });
		objCoin_a.addEventListener('touchmove', eachTouch(onCoinMove), { passive: false });
		objCoin_a.addEventListener('touchend', eachTouch(onCoinUp), { passive: false });
		objCoin_a.addEventListener('touchcancel', eachTouch(onCoinUp), { passive: false });
	}

	function removeCoins()
	{
		var arrCoins = m_objLayer ? m_objLayer.querySelectorAll('.ge-battlecoin') : [];
		var intI = 0;

		for (intI = 0; intI < arrCoins.length; intI++)
		{
			arrCoins[intI].parentNode.removeChild(arrCoins[intI]);
		}
	}

	// actions around a robot: the attacks it can make, laid out around its square, facing the player whose turn it is

	// menus closed: those of one player (round based: only your own), or all of them
	function closeMenu(intOwner_a)
	{
		var arrKept = [];
		var intI = 0;

		for (intI = 0; intI < m_arrMenus.length; intI++)
		{
			if ((typeof intOwner_a === 'number') && (m_arrMenus[intI].owner !== intOwner_a))
			{
				arrKept.push(m_arrMenus[intI]);
			}
			else if (m_arrMenus[intI].element.parentNode)
			{
				m_arrMenus[intI].element.parentNode.removeChild(m_arrMenus[intI].element);
			}
		}
		m_arrMenus = arrKept;
	}

	// a robot's attacks round it, facing its owner; several people may have one open at once (round based), each
	// button answering its own finger (a touch only becomes a click when it's the only finger on the screen)
	function openMenu(intC_a, intR_a, arrOptions_a, fnChoose_a)
	{
		var objState = m_objRules.getState();
		var objCentre = cellCentre(intC_a, intR_a);
		var objOccupant = m_objRules.occupantAt(intC_a, intR_a);
		var intFacing = (objOccupant && (objOccupant.kind === 'robot')) ? objOccupant.player : objState.current;
		var fltRotation = getOrientationRadians(m_arrPlayerUsers[intFacing].orientation);
		var fltRadius = m_intSquare * 0.5 + 48;
		var intI = 0;
		var objButton = null;
		var fltAngle = 0;
		var arrOptions = arrOptions_a.concat([{ attack: '', title: 'Cancel' }]);
		var objMenu = null;

		// turn based one menu at a time; round based only your own goes
		if (objState.rounds)
		{
			closeMenu(intFacing);
		}
		else
		{
			closeMenu();
		}
		objMenu = document.createElement('div');
		objMenu.className = 'ge-battlemenu gs-battlemenu';
		objMenu.style.cssText = 'position: absolute; left: ' + objCentre.x + 'px; top: ' + objCentre.y + 'px; width: 0; height: 0; z-index: 4;';

		for (intI = 0; intI < arrOptions.length; intI++)
		{
			fltAngle = fltRotation - Math.PI / 2 + (intI / arrOptions.length) * Math.PI * 2;
			objButton = document.createElement('button');
			objButton.className = 'ge-battleoption';
			objButton.setAttribute('data-attack', arrOptions[intI].attack);
			objButton.textContent = arrOptions[intI].title;
			objButton.style.cssText = 'position: absolute; left: ' + (Math.cos(fltAngle) * fltRadius) + 'px; top: ' + (Math.sin(fltAngle) * fltRadius) + 'px; transform: translate(-50%, -50%) rotate(' + fltRotation + 'rad); padding: 10px 12px; min-width: 84px; background: ' + (arrOptions[intI].attack ? 'rgba(180, 20, 20, 0.92)' : 'rgba(40, 40, 40, 0.92)') + '; color: #fff; border: 2px solid ' + objState.players[intFacing].colour + '; border-radius: 22px; font-family: monospace; font-weight: bold; font-size: 13px; touch-action: none;';
			// CLAUDE FUCKUP NEXT LINE: a self-running function
			(function(objOption_a, objMenu_a)
			{
				function choose()
				{
					closeMenu(intFacing);
					if (objOption_a.attack)
					{
						fnChoose_a(objOption_a);
					}
					draw();
				}

				objButton.addEventListener('pointerdown', function(objEvent_a)
				{
					objEvent_a.stopPropagation();
				});
				objButton.addEventListener('touchstart', function(objEvent_a)
				{
					objEvent_a.stopPropagation();
				});
				// a finger: chosen when it lifts (and the browser's click, if it makes one, held back)
				objButton.addEventListener('touchend', function(objEvent_a)
				{
					objEvent_a.preventDefault();
					objEvent_a.stopPropagation();
					choose();
				});
				objButton.addEventListener('click', function(objEvent_a)
				{
					objEvent_a.stopPropagation();
					choose();
				});
			})(arrOptions[intI], objMenu);
			objMenu.appendChild(objButton);
		}

		objMenu.style.pointerEvents = 'auto';
		m_objOverlay.appendChild(objMenu);
		m_arrMenus.push({ element: objMenu, owner: intFacing });
	}

	// touch on the board: drag from your base to bring a robot out, drag a robot to move it or onto an enemy to
	// attack it, tap a robot for its attacks; every finger is followed on its own

	// fingers come in as touch events (as the desktop's windows take them: each touch followed by its identifier,
	// held by the board wherever it goes); mouse and pen as pointer events. A touch pointer event is left alone, so
	// nothing is handled twice
	function notTouch(fn_a)
	{
		return function(objEvent_a)
		{
			if (objEvent_a.pointerType !== 'touch')
			{
				fn_a(objEvent_a);
			}
		};
	}

	// each finger of a touch event as one pointer of its own ('t' and its identifier), for the same handlers
	function eachTouch(fn_a)
	{
		return function(objEvent_a)
		{
			var intT = 0;
			var objTouch = null;

			for (intT = 0; intT < objEvent_a.changedTouches.length; intT++)
			{
				objTouch = objEvent_a.changedTouches[intT];
				fn_a({ pointerId: 't' + objTouch.identifier, pointerType: 'touch', clientX: objTouch.clientX, clientY: objTouch.clientY,
					preventDefault: function() {}, stopPropagation: function() {} });
			}
			objEvent_a.preventDefault();
		};
	}

	function cancelDrag(objEvent_a)
	{
		delete m_objDrags[objEvent_a.pointerId];
		draw();
	}

	function bindBoard()
	{
		m_objCanvas.addEventListener('pointerdown', notTouch(onPointerDown));
		m_objCanvas.addEventListener('pointermove', notTouch(onPointerMove));
		m_objCanvas.addEventListener('pointerup', notTouch(onPointerUp));
		m_objCanvas.addEventListener('pointercancel', notTouch(cancelDrag));
		m_objCanvas.addEventListener('touchstart', eachTouch(onPointerDown), { passive: false });
		m_objCanvas.addEventListener('touchmove', eachTouch(onPointerMove), { passive: false });
		m_objCanvas.addEventListener('touchend', eachTouch(onPointerUp), { passive: false });
		m_objCanvas.addEventListener('touchcancel', eachTouch(cancelDrag), { passive: false });
	}

	function onPointerDown(objEvent_a)
	{
		var intAim = -1;
		var intT = 0;
		var intOwner = -1;
		var objState = m_objRules.getState();
		var objCell = cellAt(objEvent_a.clientX, objEvent_a.clientY);
		var objOccupant = null;
		var objResult = null;

		objEvent_a.preventDefault();
		if (!objState.rounds)
		{
			closeMenu();
		}

		if (objCell && (objState.winner === null) && (objState.rounds || !objState.players[objState.current].npc))
		{
			// an aim being chosen: the newest that can reach this square fires (round based, several people may be aiming)
			intAim = -1;
			for (intT = 0; intT < m_arrTargetings.length; intT++)
			{
				if (hasCell(m_arrTargetings[intT].targets, objCell.c, objCell.r))
				{
					intAim = intT;
				}
			}
			if (intAim >= 0)
			{
				objResult = m_objRules.attack(m_arrTargetings[intAim].robot, m_arrTargetings[intAim].attack, objCell.c, objCell.r);
				m_arrTargetings.splice(intAim, 1);
				handleEvents(objResult.events);
			}
			else if ((m_arrTargetings.length > 0) && !objState.rounds)
			{
				// turn based: a tap anywhere else lets go of the aim
				m_arrTargetings = [];
			}
			else
			{
				objOccupant = m_objRules.occupantAt(objCell.c, objCell.r);
				intOwner = playerAtBase(objState, objCell);
				if (objOccupant && (objOccupant.kind === 'robot') && m_objRules.canAct(objOccupant.player) && !objState.players[objOccupant.player].npc)
				{
					m_objDrags[objEvent_a.pointerId] = { kind: 'robot', player: objOccupant.player, robot: objOccupant.robot.id, start: objCell, hover: null, cells: m_objRules.moveCells(objOccupant.robot.id), targets: allTargets(objOccupant.robot.id) };
					addTrail(objCell.c, objCell.r, objOccupant.player);
				}
				else if ((intOwner >= 0) && m_objRules.canDeploy(intOwner) && !objState.players[intOwner].npc)
				{
					m_objDrags[objEvent_a.pointerId] = { kind: 'deploy', player: intOwner, robot: '', start: objCell, hover: null, cells: m_objRules.deployCells(intOwner), targets: [] };
					addTrail(objCell.c, objCell.r, intOwner);
				}
			}
			if (m_objCanvas.setPointerCapture && (typeof objEvent_a.pointerId === 'number'))
			{
				m_objCanvas.setPointerCapture(objEvent_a.pointerId);
			}
		}
		draw();
	}

	// whose base a square is part of, among those who may act now (-1 if none)
	function playerAtBase(objState_a, objCell_a)
	{
		var intResult = -1;
		var intP = 0;

		for (intP = 0; intP < objState_a.players.length; intP++)
		{
			if ((intResult < 0) && m_objRules.canAct(intP) && m_objRules.isBaseCell(intP, objCell_a.c, objCell_a.r))
			{
				intResult = intP;
			}
		}

		return intResult;
	}

	function onPointerMove(objEvent_a)
	{
		var objDrag = m_objDrags[objEvent_a.pointerId];
		var objCell = null;

		if (objDrag)
		{
			objCell = cellAt(objEvent_a.clientX, objEvent_a.clientY);
			if (objCell && (!objDrag.hover || (objDrag.hover.c !== objCell.c) || (objDrag.hover.r !== objCell.r)))
			{
				objDrag.hover = objCell;
				addTrail(objCell.c, objCell.r, objDrag.player);
				draw();
			}
		}
	}

	function onPointerUp(objEvent_a)
	{
		var objDrag = m_objDrags[objEvent_a.pointerId];
		var objCell = cellAt(objEvent_a.clientX, objEvent_a.clientY);
		var objResult = null;
		var arrOptions = null;

		delete m_objDrags[objEvent_a.pointerId];
		if (objDrag && objCell)
		{
			if (objDrag.kind === 'deploy')
			{
				if (hasCell(objDrag.cells, objCell.c, objCell.r))
				{
					objResult = m_objRules.deploy(objDrag.player, objCell.c, objCell.r);
					handleEvents(objResult.events);
				}
			}
			else if ((objCell.c === objDrag.start.c) && (objCell.r === objDrag.start.r))
			{
				arrOptions = m_objRules.attackOptions(objDrag.robot);
				if (m_objRules.canCloak(objDrag.robot))
				{
					arrOptions.push({ attack: 'cloak', title: 'Cloak ' + m_objRules.cloakCost(objDrag.robot) + 'E', targets: [] });
				}
				if (arrOptions.length > 0)
				{
					openMenu(objCell.c, objCell.r, arrOptions, function(objOption_a)
					{
						if (objOption_a.attack === 'cloak')
						{
							handleEvents(m_objRules.cloak(objDrag.robot).events);
						}
						else
						{
							// round based several people may be aiming at once; turn based it replaces any other aim
							if (!m_objRules.getState().rounds)
							{
								m_arrTargetings = [];
							}
							m_arrTargetings.push({ robot: objDrag.robot, attack: objOption_a.attack, targets: objOption_a.targets });
							addLog(objOption_a.title + ((objOption_a.attack === 'tesla') ? ': tap any enemy in reach (it hits them all)' : ': tap a target'));
						}
					});
				}
				else
				{
					addLog('Nothing in range to attack');
				}
			}
			else if (hasCell(objDrag.cells, objCell.c, objCell.r))
			{
				objResult = m_objRules.move(objDrag.robot, objCell.c, objCell.r);
				handleEvents(objResult.events);
			}
			else
			{
				arrOptions = m_objRules.attackOptions(objDrag.robot, objCell.c, objCell.r);
				if (arrOptions.length > 0)
				{
					openMenu(objCell.c, objCell.r, arrOptions, function(objOption_a)
					{
						handleEvents(m_objRules.attack(objDrag.robot, objOption_a.attack, objCell.c, objCell.r).events);
					});
				}
			}
		}
		draw();
	}

	function allTargets(strRobotID_a)
	{
		var arrResult = [];
		var arrOptions = m_objRules.attackOptions(strRobotID_a);
		var intI = 0;

		for (intI = 0; intI < arrOptions.length; intI++)
		{
			arrResult = arrResult.concat(arrOptions[intI].targets);
		}

		return arrResult;
	}

	function onEndTurn(objEvent_a)
	{
		var intPlayer = (objEvent_a && objEvent_a.currentTarget && objEvent_a.currentTarget.getAttribute) ? parseInt(objEvent_a.currentTarget.getAttribute('data-player'), 10) : -1;

		if (objEvent_a)
		{
			objEvent_a.stopPropagation();
			if (objEvent_a.type === 'touchend')
			{
				objEvent_a.preventDefault();
			}
		}
		if (m_objRules.getState().rounds)
		{
			closeMenu(intPlayer);
		}
		else
		{
			closeMenu();
		}
		if (m_objRules.getState().rounds)
		{
			// round based: that player is done; the round is fought when everyone is
			handleEvents(m_objRules.endRound(intPlayer).events);
		}
		else
		{
			m_arrTargetings = [];
			handleEvents(m_objRules.endTurn().events);
		}
	}

	// computer players: one step at a time, a pause between, so the table can watch what it does
	function stopNpc()
	{
		if (m_intNpcTimer)
		{
			clearTimeout(m_intNpcTimer);
			m_intNpcTimer = 0;
		}
	}

	// how long the computer thinks before each step: game speed 1 as set, 2 half that, 3 a third
	function npcDelay()
	{
		return Math.round(m_objConfig.npcDelay / m_objConfig.speed);
	}

	this.getNpcDelay = function()
	{
		return npcDelay();
	};

	function scheduleNpc()
	{
		var objState = m_objRules ? m_objRules.getState() : null;

		if (!m_blnClosed && objState && (objState.winner === null) && (npcToPlay(objState) >= 0) && !m_intNpcTimer)
		{
			m_intNpcTimer = setTimeout(npcStep, npcDelay());
		}
	}

	// the computer player to make the next move: the one whose turn it is, or (round based) one still in the round
	function npcToPlay(objState_a)
	{
		var intResult = -1;
		var intP = 0;

		if (objState_a.rounds)
		{
			for (intP = 0; intP < objState_a.players.length; intP++)
			{
				if ((intResult < 0) && objState_a.players[intP].npc && m_objRules.canAct(intP))
				{
					intResult = intP;
				}
			}
		}
		else if (objState_a.players[objState_a.current].npc)
		{
			intResult = objState_a.current;
		}

		return intResult;
	}

	function npcStep()
	{
		var objState = m_objRules.getState();

		m_intNpcTimer = 0;
		if (!m_blnClosed && (objState.winner === null) && (npcToPlay(objState) >= 0))
		{
			// the computer waits for its volley to land, so the table sees it
			if (effectsBusy())
			{
				m_intNpcTimer = setTimeout(npcStep, Math.round(120 / m_objConfig.speed));
			}
			else
			{
				handleEvents(m_objRules.playAction(npcToPlay(objState)).events);
			}
		}
	}

	// sound: 8-bit chip sounds from JSound (jsound.js in the space, nothing else to load); silent if it can't be had
	function createSound()
	{
		if (!m_objSound && (typeof window.JSound === 'function'))
		{
			m_objSound = new window.JSound({ channels: 3 });
			m_objSound.addSoundsToLibrary([
				{ name: 'deploy', period: 300, slide: -12, volume: 12, frames: 10 },
				{ name: 'move', period: 500, slide: -20, volume: 8, frames: 4 },
				{ name: 'strike', period: 12, slide: 2, volume: 14, frames: 6, noise: true },
				{ name: 'blaster', period: 80, slide: 14, volume: 13, frames: 10 },
				{ name: 'missile', period: 6, slide: 1, volume: 12, frames: 18, noise: true },
				{ name: 'hit', period: 20, slide: 3, volume: 14, frames: 8, noise: true },
				{ name: 'explode', period: 28, slide: 2, volume: 15, frames: 30, noise: true },
				{ name: 'pickup', period: 220, slide: -15, volume: 12, frames: 8 },
				{ name: 'turn', period: 160, slide: 0, volume: 9, frames: 6 },
				{ name: 'laser', period: 36, slide: 5, volume: 13, frames: 12 },
				{ name: 'tesla', period: 3, slide: 0, volume: 12, frames: 14, noise: true },
				{ name: 'nuke', period: 14, slide: 1, volume: 14, frames: 26, noise: true },
				{ name: 'cloak', period: 120, slide: -8, volume: 9, frames: 10 }
			]);
			m_objSound.addTunesToLibrary([{ name: 'win', channel: 0, volume: 12, loop: false, notes: [[319, 8], [253, 8], [213, 8], [159, 8], [0, 4], [213, 6], [159, 20]] }]);
		}
	}

	function ensureSound()
	{

		if (m_objConfig.sound && !m_objSound)
		{
			if (typeof window.JSound === 'function')
			{
				createSound();
			}
			else if (!m_blnSoundLoading)
			{
				// JSound, an application library: from the space, as the desktop loads its forms
				m_blnSoundLoading = true;
				api.loadFile('jsound.js', function(objResponse_a)
				{
					if (objResponse_a && !objResponse_a.error && objResponse_a.content)
					{
						$.globalEval(objResponse_a.content);
						if (!m_blnClosed)
						{
							createSound();
						}
					}
				});
			}
		}
	}

	function playSound(strName_a, intChannel_a)
	{
		if (m_objSound && m_objConfig.sound)
		{
			m_objSound.playSoundByName(strName_a, intChannel_a);
		}
	}

	function soundFor(objEvent_a, intDelay_a)
	{
		var strLater = '';

		switch (objEvent_a.type)
		{
			case 'deployed':
				playSound('deploy', 0);
				break;
			case 'moved':
				playSound('move', 0);
				break;
			case 'attack':
				playSound(objEvent_a.attack, 1);
				break;
			case 'hit':
				strLater = 'hit';
				break;
			case 'destroyed':
				strLater = 'explode';
				break;
			case 'dronestrike':
				playSound('blaster', 1);
				break;
			case 'nukeblast':
				strLater = 'explode';
				break;
			case 'cloaked':
			case 'revealed':
				playSound('cloak', 0);
				break;
			case 'nukepicked':
			case 'pillaged':
				playSound('pickup', 0);
				break;
			case 'pickup':
			case 'captured':
			case 'flagtaken':
				playSound('pickup', 0);
				break;
			case 'turn':
			case 'fight':
				playSound('turn', 0);
				break;
			case 'aimed':
				playSound('move', 0);
				break;
			default:
				break;
		}
		// hits and explosions are heard when whatever was fired arrives
		if (strLater !== '')
		{
			setTimeout(function()
			{
				if (!m_blnClosed)
				{
					playSound(strLater, 2);
				}
			}, intDelay_a || 0);
		}
	}

	// what happened: explosions, chips, the log, the panels

	function handleEvents(arrEvents_a)
	{
		var objState = m_objRules.getState();
		var intI = 0;
		var objEvent = null;
		var intDelay = 0;			// until what was fired arrives: the hits after it wait

		for (intI = 0; intI < arrEvents_a.length; intI++)
		{
			objEvent = arrEvents_a[intI];
			intDelay = addEffectsFor(objEvent, objState, intDelay);
			if (objEvent.type === 'points')
			{
				addCoins(objEvent.player, objEvent.points);
			}
			soundFor(objEvent, intDelay);
			describe(objEvent, objState);
		}

		if (objState.winner)
		{
			showWinner(objState);
			if (m_objSound && m_objConfig.sound)
			{
				m_objSound.playTune('win');
			}
		}
		refreshHUDs();
		refreshPanel();
		draw();
		scheduleNpc();
	}

	function describe(objEvent_a, objState_a)
	{
		var objPlayers = objState_a.players;
		var strText = '';

		switch (objEvent_a.type)
		{
			case 'deployed':
				strText = objPlayers[objEvent_a.player].name + ' brings out robot ' + objEvent_a.robot.replace(/^p\d+r/, '');
				break;
			case 'attack':
				strText = objPlayers[objEvent_a.player].name + ' fires ' + m_objRules.attacks[objEvent_a.attack].title;
				break;
			case 'destroyed':
				strText = (objEvent_a.kind === 'drone') ? 'A drone is destroyed' : objPlayers[objEvent_a.player].name + ' loses robot ' + objEvent_a.robot.replace(/^p\d+r/, '');
				break;
			case 'pickup':
				strText = objPlayers[objEvent_a.player].name + ' picks up ' + objEvent_a.pickup + (objEvent_a.revived ? ' (a robot is back in reserve)' : '');
				break;
			case 'flagtaken':
				strText = objPlayers[objEvent_a.player].name + ' takes ' + objPlayers[objEvent_a.owner].name + '\'s flag';
				break;
			case 'captured':
				strText = objPlayers[objEvent_a.player].name + ' captures a flag (' + objEvent_a.captures + ')';
				break;
			case 'flagdropped':
				strText = objPlayers[objEvent_a.owner].name + '\'s flag is dropped';
				break;
			case 'round':
				strText = 'Round ' + objEvent_a.round + (objState_a.rounds ? ': everyone plays at once' : ': the drones move');
				break;
			case 'aimed':
				// hidden targets: nothing that gives the aim away
				strText = objPlayers[objEvent_a.player].name + ((m_objConfig.play === 'roundshidden') ? ' takes aim' : ' aims ' + m_objRules.attacks[objEvent_a.attack].title);
				break;
			case 'roundended':
				strText = objPlayers[objEvent_a.player].name + ' has ended the round';
				break;
			case 'fight':
				strText = (objEvent_a.attacks > 0) ? 'Everyone fires!' : 'Nobody fired this round';
				break;
			case 'fizzled':
				strText = objPlayers[objEvent_a.player].name + '\'s robot ' + objEvent_a.robot.replace(/^p\d+r/, '') + ' is gone before it can fire';
				break;
			case 'turn':
				strText = objPlayers[objEvent_a.player].name + ' to play';
				break;
			case 'cloaked':
				strText = objPlayers[objEvent_a.player].name + '\'s robot ' + objEvent_a.robot.replace(/^p\d+r/, '') + ' cloaks';
				break;
			case 'revealed':
				strText = objPlayers[objEvent_a.player].name + '\'s robot ' + objEvent_a.robot.replace(/^p\d+r/, '') + ' is seen again';
				break;
			case 'nukepicked':
				strText = objPlayers[objEvent_a.player].name + ' takes a nuke (' + objEvent_a.left + ' left there)';
				break;
			case 'nukeblast':
				strText = objEvent_a.carried ? 'A nuke carrier goes up - and its nuke with it!' : 'NUKE!';
				break;
			case 'pillaged':
				strText = objPlayers[objEvent_a.player].name + ' pillages a wreck' + ((objEvent_a.ammo > 0) ? ' (a missile)' : '') + ((objEvent_a.energy > 0) ? ' (' + objEvent_a.energy + ' energy)' : '');
				break;
			default:
				strText = '';
				break;
		}

		if (strText)
		{
			addLog(strText);
		}
	}

	function showWinner(objState_a)
	{
		var strText = 'Game over';
		var arrNames = [];
		var intI = 0;
		var objBanner = document.createElement('div');

		for (intI = 0; intI < objState_a.winner.players.length; intI++)
		{
			arrNames.push(objState_a.players[objState_a.winner.players[intI]].name);
		}
		if (arrNames.length > 0)
		{
			strText = arrNames.join(' & ') + ' win' + ((arrNames.length === 1) ? 's' : '') + '!';
		}
		else if (objState_a.winner.reason === 'drones')
		{
			strText = 'The drones win';
		}

		stopClock();
		strText += ' in ' + formatTime(gameTime());

		objBanner.className = 'ge-battlewinner';
		objBanner.style.cssText = 'position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 24px 40px; background: rgba(0, 0, 0, 0.85); border: 3px solid #FFD700; border-radius: 16px; color: #FFD700; font-family: monospace; font-size: 36px; font-weight: bold; text-align: center; z-index: 5;';
		objBanner.textContent = strText;
		objBanner.style.pointerEvents = 'auto';
		m_objOverlay.appendChild(objBanner);
		addLog(strText);
	}

	// the form window: what is going on, and a new game

	function addLog(strText_a)
	{
		m_arrLog.unshift(strText_a);
		if (m_arrLog.length > 40)
		{
			m_arrLog.pop();
		}
		refreshPanel();
	}

	// the game clock: m:ss, or h:mm:ss past an hour
	function formatTime(intMS_a)
	{
		var intSeconds = Math.max(0, Math.floor(intMS_a / 1000));
		var intHours = Math.floor(intSeconds / 3600);
		var intMinutes = Math.floor((intSeconds % 3600) / 60);
		var intSecs = intSeconds % 60;
		var strResult = '';

		if (intHours > 0)
		{
			strResult = intHours + ':' + ((intMinutes < 10) ? '0' : '') + intMinutes;
		}
		else
		{
			strResult = String(intMinutes);
		}
		strResult += ':' + ((intSecs < 10) ? '0' : '') + intSecs;

		return strResult;
	}

	function gameTime()
	{
		return (m_intGameEnd || new Date().getTime()) - m_intGameStart;
	}

	function showClock()
	{
		var objClock = api.element('#' + m_strFormID, '.ge-battletime');

		if (objClock.length > 0)
		{
			objClock.text('Game time ' + formatTime(gameTime()) + (m_intGameEnd ? ' (finished)' : ''));
		}
	}

	function stopClockTimer()
	{
		if (m_intClockTimer)
		{
			clearInterval(m_intClockTimer);
			m_intClockTimer = 0;
		}
	}

	function startClock()
	{
		stopClockTimer();
		m_intGameStart = new Date().getTime();
		m_intGameEnd = 0;
		showClock();
		m_intClockTimer = setInterval(showClock, 1000);
	}

	function stopClock()
	{
		if (!m_intGameEnd)
		{
			m_intGameEnd = new Date().getTime();
		}
		stopClockTimer();
		showClock();
	}

	this.getGameTime = function()
	{
		return gameTime();
	};

	function refreshPanel()
	{
		var objLog = api.element('#' + m_strFormID, '.ge-battlelog');

		if (objLog.length > 0)
		{
			objLog.html(m_arrLog.join('<br>'));
		}
	}

	function populateForm()
	{
		var strHTML = '<div style="display: flex; flex-direction: column; height: 100%; padding: 10px; gap: 8px; color: yellow; font-family: monospace; font-size: 12px;">';

		strHTML += '<div><button type="button" class="btn btn-primary ge-newgame">New game</button> <span style="opacity: 0.7;">mode, pieces and square size: Game Setup</span></div>';
		strHTML += '<div class="ge-battletime" style="font-weight: bold;"></div>';
		strHTML += '<div class="ge-battlelog" style="flex: 1; overflow-y: auto; line-height: 1.5;"></div>';
		strHTML += '</div>';
		api.element('#' + m_strFormID, '.ge-formbody').html(strHTML);
		api.element('#' + m_strFormID, '.ge-newgame').on('click', function()
		{
			newGame();
		});
	}

	// form events

	this.Form_allowMultipleInstances = function()
	{
		return false;
	};

	this.Form_canClose = function()
	{
		return true;
	};

	this.Form_isDirty = function()
	{
		return false;
	};

	this.redraw = function()
	{
		draw();
	};

	this.getEffects = function()
	{
		return m_arrEffects;
	};

	// show what happened (as a move made on the board would): for tests and pictures
	this.showEvents = function(arrEvents_a)
	{
		handleEvents(arrEvents_a);
	};

	this.Form_onBeforeClose = function() 
	{
		m_blnClosed = true;
		stopNpc();
		stopClockTimer();
		if (m_objSound)
		{
			m_objSound.destroy();
			m_objSound = null;
		}
		if (m_intAnimation)
		{
			window.cancelAnimationFrame(m_intAnimation);
		}
		if (m_fnResize)
		{
			window.removeEventListener('resize', m_fnResize);
		}
		if (m_intResizeTimer)
		{
			clearTimeout(m_intResizeTimer);
		}
		closeMenu();
		removeHUDs();
		if (m_objLayer && m_objLayer.parentNode)
		{
			m_objLayer.parentNode.removeChild(m_objLayer);
		}
		if (m_objOverlay && m_objOverlay.parentNode)
		{
			m_objOverlay.parentNode.removeChild(m_objOverlay);
		}
	};

	this.Form_onBroadcast = function (strQueue_a, strMessage_a, objMessageData_a)
	{
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function (objThis_a, objElement_a, objEvent_a)
	{
	};

	this.Form_onFocus = function (objParameters_a)
	{
	};

	this.Form_onLoad = function()
	{
		populateForm();
		newGame();
		// a resized window (maximised, say) keeps the game and re-fits the same board to it, once resizing settles
		m_fnResize = function()
		{
			if (m_intResizeTimer)
			{
				clearTimeout(m_intResizeTimer);
			}
			m_intResizeTimer = setTimeout(function()
			{
				m_intResizeTimer = 0;
				fitBoard();
			}, 150);
		};
		window.addEventListener('resize', m_fnResize);
		animate();
	};

	// a modest window by default: at the start it holds the toolbar, the game time and a few messages (the board is
	// the whole table behind it). Its height is the desktop's minimum window height (300); still resizable for when
	// the messages pile up
	this.Form_getWindowSize = function()
	{
		return { width: Math.min(600, Math.round((window.innerWidth || 1024) * 0.9)), height: 300 };
	};

	this.Form_onResize = function (intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};

	// for tests and tools: the rules of the game being played
	// for tests: whether the aims are shown on the table (round based, show targets)
	this.showsTargets = function()
	{
		return (m_objConfig.play === 'rounds');
	};

	this.getRules = function()
	{
		return m_objRules;
	};
}
