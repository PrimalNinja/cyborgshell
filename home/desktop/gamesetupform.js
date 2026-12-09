function GameSetupForm(strFormID_a, objAPI_a, objParameters_a) 
{ 
	var m_objThis = this;

	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;

	var m_STRCONFIGKEY = 'cyborgshell-config-robotbattle';	// read by Robot Battle
	var m_INTMINSQUARE = 24;
	var m_INTMAXSQUARE = 260;

	var m_objConfig = null;
	var m_strTable = '';		// the arrangement the game is played with ('' - the table as it is)
	var m_objLayer = null;
	var m_objCanvas = null;
	var m_fnResize = null;

	// settings

	function getScreenDiagonalPx()
	{
		return Math.sqrt(window.screen.width * window.screen.width + window.screen.height * window.screen.height);
	}

	function getMMPerPx(fltDiagonal_a)
	{
		return (fltDiagonal_a * 25.4) / getScreenDiagonalPx();
	}

	function squareFromMM(fltDiagonal_a, fltSquareMM_a)
	{
		return clampSquare(Math.round(fltSquareMM_a / getMMPerPx(fltDiagonal_a)));
	}

	function clampSquare(intSquare_a)
	{
		return Math.min(Math.max(intSquare_a, m_INTMINSQUARE), m_INTMAXSQUARE);
	}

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
		objResult.diagonal = objResult.diagonal || 65;
		objResult.squareMM = objResult.squareMM || 80;
		objResult.squarePx = objResult.squarePx || squareFromMM(objResult.diagonal, objResult.squareMM);
		objResult.mode = objResult.mode || 'defeat';
		objResult.pieces = objResult.pieces || 'real';
		objResult.npcUsers = objResult.npcUsers || [];
		objResult.npcExtra = objResult.npcExtra || 0;
		objResult.robots = Math.max(1, Math.min(99, parseInt(objResult.robots, 10) || 6));
		objResult.strength = Math.max(3, Math.min(30, parseInt(objResult.strength, 10) || 3));
		objResult.table = objResult.table || '';		// the table arrangement last chosen here
		objResult.speed = Math.max(1, Math.min(3, parseInt(objResult.speed, 10) || 1));
		objResult.glassPanels = (objResult.glassPanels === true);
		objResult.rules = (objResult.rules === 'energy') ? 'energy' : 'classic';
		objResult.play = ((objResult.play === 'rounds') || (objResult.play === 'roundshidden')) ? objResult.play : 'turns';
		objResult.sound = (objResult.sound !== false);

		return objResult;
	}

	function saveConfig()
	{
		window.localStorage.setItem(m_STRCONFIGKEY, JSON.stringify(m_objConfig));
	}

	// the calibration grid over the whole table: lines always, the middle square marked for a robot to stand in

	function createLayer()
	{
		m_objLayer = document.createElement('div');
		m_objLayer.className = 'ge-gamesetupgrid gs-gamesetupgrid';
		m_objLayer.style.cssText = 'position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: 1400; pointer-events: none;';
		m_objCanvas = document.createElement('canvas');
		m_objCanvas.style.cssText = 'position: absolute; left: 0; top: 0; width: 100%; height: 100%;';
		m_objLayer.appendChild(m_objCanvas);
		document.body.appendChild(m_objLayer);
	}

	function getGrid()
	{
		var intSquare = m_objConfig.squarePx;
		var intCols = Math.floor(window.innerWidth / intSquare);
		var intRows = Math.floor(window.innerHeight / intSquare);

		return {
			square: intSquare,
			cols: intCols,
			rows: intRows,
			x: Math.floor((window.innerWidth - intCols * intSquare) / 2),
			y: Math.floor((window.innerHeight - intRows * intSquare) / 2)
		};
	}

	function drawGrid()
	{
		var objGrid = getGrid();
		var fltRatio = window.devicePixelRatio || 1;
		var objContext = null;
		var intI = 0;
		var intMidC = 0;
		var intMidR = 0;

		m_objCanvas.width = Math.round(window.innerWidth * fltRatio);
		m_objCanvas.height = Math.round(window.innerHeight * fltRatio);
		objContext = m_objCanvas.getContext('2d');
		if (objContext)
		{
			objContext.setTransform(fltRatio, 0, 0, fltRatio, 0, 0);
			objContext.fillStyle = 'rgba(0, 0, 0, 0.55)';
			objContext.fillRect(0, 0, window.innerWidth, window.innerHeight);

			intMidC = Math.floor(objGrid.cols / 2);
			intMidR = Math.floor(objGrid.rows / 2);
			objContext.fillStyle = 'rgba(255, 215, 0, 0.35)';
			objContext.fillRect(objGrid.x + intMidC * objGrid.square, objGrid.y + intMidR * objGrid.square, objGrid.square, objGrid.square);

			objContext.strokeStyle = 'rgba(255, 255, 255, 0.75)';
			objContext.lineWidth = 1;
			objContext.beginPath();
			for (intI = 0; intI <= objGrid.cols; intI++)
			{
				objContext.moveTo(objGrid.x + intI * objGrid.square + 0.5, objGrid.y);
				objContext.lineTo(objGrid.x + intI * objGrid.square + 0.5, objGrid.y + objGrid.rows * objGrid.square);
			}
			for (intI = 0; intI <= objGrid.rows; intI++)
			{
				objContext.moveTo(objGrid.x, objGrid.y + intI * objGrid.square + 0.5);
				objContext.lineTo(objGrid.x + objGrid.cols * objGrid.square, objGrid.y + intI * objGrid.square + 0.5);
			}
			objContext.stroke();

			objContext.strokeStyle = '#FFD700';
			objContext.lineWidth = 3;
			objContext.strokeRect(objGrid.x + intMidC * objGrid.square, objGrid.y + intMidR * objGrid.square, objGrid.square, objGrid.square);
		}
	}

	// the form window

	function setField(strClass_a, varValue_a)
	{
		api.element('#' + m_strFormID, '.' + strClass_a).val(varValue_a);
	}

	function getField(strClass_a)
	{
		return api.element('#' + m_strFormID, '.' + strClass_a).val();
	}

	function refresh()
	{
		var objGrid = getGrid();
		var fltSquareMM = objGrid.square * getMMPerPx(m_objConfig.diagonal);
		var intUsers = gameSeats().length;

		setField('ge-setupsquare', objGrid.square);
		api.element('#' + m_strFormID, '.ge-setupinfo').html(
			'Square ' + objGrid.square + ' px &asymp; ' + Math.round(fltSquareMM) + ' mm on a ' + m_objConfig.diagonal + '&quot; screen<br>' +
			'Grid ' + objGrid.cols + ' x ' + objGrid.rows + ' squares<br>' +
			'Players: ' + Math.min(intUsers, 26) + ' at the table (add them with Table Setup, up to 26), plus any extra CPU players' +
			((m_objConfig.pieces === 'real') ? '' : '<br>Rendered pieces: good for a small tablet, 2 players'));
		drawGrid();
	}

	function populateForm()
	{
		var strStyle = 'background: #111; color: yellow; border: 1px solid #FFD700; border-radius: 4px; padding: 4px; font-family: monospace;';
		var strColumn = 'display: flex; flex-direction: column; gap: 10px; min-width: 0;';
		var strHTML = '<div class="ge-setupcontent" style="padding: 12px 14px; color: yellow; font-family: monospace; font-size: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px 28px; align-items: start;">';

		// two columns, wide rather than tall, so nothing scrolls: measuring on the left, players and the rest on the right
		strHTML += '<div style="' + strColumn + '">';
		strHTML += '<div>Stand a robot in the marked square and size the squares until it fits.</div>';
		strHTML += '<div>Screen <input class="ge-setupdiagonal" type="number" min="7" max="120" step="1" style="width: 60px; ' + strStyle + '"> inches &nbsp; Square <input class="ge-setupmm" type="number" min="10" max="300" step="1" style="width: 60px; ' + strStyle + '"> mm <button class="ge-setupfrommm" class="btn btn-primary">Use</button></div>';
		strHTML += '<div><button class="ge-setupminus" class="btn btn-primary">&minus;</button> <input class="ge-setupslider" type="range" min="' + m_INTMINSQUARE + '" max="' + m_INTMAXSQUARE + '" style="width: 180px; vertical-align: middle;"> <button class="ge-setupplus" class="btn btn-primary">+</button> <input class="ge-setupsquare" type="number" min="' + m_INTMINSQUARE + '" max="' + m_INTMAXSQUARE + '" style="width: 60px; ' + strStyle + '"> px</div>';
		strHTML += '<div>Mode <select class="ge-setupmode" style="' + strStyle + '"><option value="defeat">Defeat all</option><option value="teams">Team play</option><option value="flag">Capture the flag</option></select>';
		strHTML += ' &nbsp; Pieces <select class="ge-setuppieces" style="' + strStyle + '"><option value="real">Real robots on the table</option><option value="rendered">Rendered pieces</option></select></div>';
		strHTML += '</div>';
		strHTML += '<div style="' + strColumn + '">';
		strHTML += '<div>Rules <select class="ge-setuprules" style="' + strStyle + '"><option value="classic">Classic</option><option value="energy">Energy: lasers, tesla, nukes, cloaking</option></select></div>';
		// turn based: one player at a time; round based: everyone at once, and the attacks fire together at the end
		strHTML += '<div>Play <select class="ge-setupplay" style="' + strStyle + '"><option value="turns">Turn based (one at a time)</option><option value="rounds">Round based (show targets)</option><option value="roundshidden">Round based (hide targets)</option></select></div>';
		strHTML += '<div>Robots each <input class="ge-setuprobots" type="number" min="1" max="99" step="1" style="width: 56px; ' + strStyle + '"> (1 - 99)</div>';
		strHTML += '<div>Robot strength <input class="ge-setupstrength" type="number" min="3" max="30" step="1" style="width: 56px; ' + strStyle + '"> (3 - 30 hits)</div>';
		strHTML += '<div>Game speed <select class="ge-setupspeed" style="' + strStyle + '"><option value="1">1 (normal)</option><option value="2">2 (CPU waits half as long)</option><option value="3">3 (CPU waits a third as long)</option></select>';
		strHTML += ' &nbsp; <label><input class="ge-setupglass" type="checkbox"> See-through panels</label></div>';
		strHTML += '<div>Extra CPU players <select class="ge-setupnpcextra" style="' + strStyle + '"><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5</option></select>';
		strHTML += ' &nbsp; <label><input class="ge-setupsound" type="checkbox"> Sound</label></div>';
		if (api.tableSetups && api.isFunction(api.tableSetups.list))
		{
			// the table's saved arrangements (made in Table Setup): choose one and the players below follow
			strHTML += '<div>Table <select class="ge-setuptable" style="' + strStyle + '"></select></div>';
		}
		strHTML += '<div class="ge-setupplayers" style="display: flex; flex-wrap: wrap; gap: 6px 14px;"></div>';
		strHTML += '<div class="ge-setupinfo" style="line-height: 1.5;"></div>';
		strHTML += '<div><button class="ge-setupsave" class="btn btn-primary">Save</button> <span class="ge-setupsaved"></span></div>';
		strHTML += '</div>';
		strHTML += '</div>';

		api.element('#' + m_strFormID, '.ge-formbody').html(strHTML);

		setField('ge-setupdiagonal', m_objConfig.diagonal);
		setField('ge-setupmm', m_objConfig.squareMM);
		setField('ge-setupslider', m_objConfig.squarePx);
		setField('ge-setupmode', m_objConfig.mode);
		setField('ge-setuppieces', m_objConfig.pieces);
		setField('ge-setupnpcextra', String(m_objConfig.npcExtra));
		setField('ge-setuprobots', m_objConfig.robots);
		setField('ge-setupstrength', m_objConfig.strength);
		setField('ge-setupspeed', String(m_objConfig.speed));
		setField('ge-setuprules', m_objConfig.rules);
		setField('ge-setupplay', m_objConfig.play);
		api.element('#' + m_strFormID, '.ge-setupglass').prop('checked', m_objConfig.glassPanels);
		api.element('#' + m_strFormID, '.ge-setupsound').prop('checked', m_objConfig.sound);
		populatePlayers(strStyle);
		populateTables(strStyle);

		bindForm();
		refresh();
	}

	// the saved table arrangements to choose from; the one chosen goes on the table and the players follow
	// the table the game is played at: the table as it is, or a saved arrangement (for the game only - choosing one
	// never moves anyone at the table itself)
	function populateTables(strStyle_a)
	{
		var objSelect = api.element('#' + m_strFormID, '.ge-setuptable');
		var arrSetups = (api.tableSetups && api.isFunction(api.tableSetups.list)) ? api.tableSetups.list() : [];
		var strHTML = '<option value="">This table (as it is)</option>';
		var intI = 0;

		for (intI = 0; intI < arrSetups.length; intI++)
		{
			strHTML += '<option value="' + String(arrSetups[intI].name).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '">' + String(arrSetups[intI].name).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</option>';
		}
		objSelect.html(strHTML);
		objSelect.val('');
		objSelect.find('option').each(function()
		{
			if ((m_strTable.length > 0) && (this.value === m_strTable))
			{
				objSelect.val(m_strTable);
			}
		});
		if (objSelect.val() !== m_strTable)
		{
			m_strTable = '';
		}
		objSelect.off('change').on('change', function()
		{
			m_strTable = String(this.value || '');
			populatePlayers(strStyle_a);
			refresh();
			fitHeight();
		});
	}

	// each player at the table: played by a person or by the computer
	// the game's seats: the arrangement chosen for it (only the game plays with it - the table itself stays as it is),
	// or the table as it is; clockwise from Root
	function gameSeats()
	{
		var arrResult = null;

		if ((m_strTable.length > 0) && api.tableSetups && (typeof api.tableSetups.seats === 'function'))
		{
			arrResult = api.tableSetups.seats(m_strTable);
		}
		if (!arrResult)
		{
			arrResult = (typeof api.getSeatsClockwise === 'function') ? api.getSeatsClockwise() : (api.users || []);
		}

		return arrResult;
	}

	function seatName(objSeat_a)
	{
		// an arrangement's seat has its own name; the table's seats their OS names
		return objSeat_a.side ? objSeat_a.name : ((typeof api.getSeatOSName === 'function') ? api.getSeatOSName(objSeat_a.id) : objSeat_a.name);
	}

	function populatePlayers(strStyle_a)
	{
		// the seats round the table, clockwise from Root (numbered, so seats with the same name can be told apart)
		var arrUsers = gameSeats();
		var strHTML = '';
		var intI = 0;

		// everyone at once: all human, all CPU, or a mixture (which it becomes when one is changed on its own)
		strHTML += '<span>Players <select class="ge-setupnpcall" style="' + strStyle_a + '"><option value="mixed">Mixture</option><option value="human">All human</option><option value="cpu">All CPU</option></select></span>';
		for (intI = 0; (intI < arrUsers.length) && (intI < 26); intI++)
		{
			strHTML += '<span><b>' + (intI + 1) + '</b> ' + String(seatName(arrUsers[intI])).replace(/</g, '&lt;') + ' <select class="ge-setupnpc" data-user-id="' + String(arrUsers[intI].id).replace(/"/g, '') + '" style="' + strStyle_a + '"><option value="human">Human</option><option value="cpu"' + ((m_objConfig.npcUsers.indexOf(arrUsers[intI].id) !== -1) ? ' selected' : '') + '>CPU</option></select></span>';
		}
		api.element('#' + m_strFormID, '.ge-setupplayers').html(strHTML);
		showPlayersAll();

		api.element('#' + m_strFormID, '.ge-setupnpcall').on('change', function()
		{
			var strAll = this.value;

			if (strAll !== 'mixed')
			{
				api.element('#' + m_strFormID, '.ge-setupnpc').each(function()
				{
					this.value = strAll;
				});
			}
			showPlayersAll();
		});
		api.element('#' + m_strFormID, '.ge-setupnpc').on('change', function()
		{
			showPlayersAll();
		});
	}

	// the "everyone" choice shows what the players are: all human, all CPU, or a mixture
	function showPlayersAll()
	{
		var intHuman = 0;
		var intCPU = 0;
		var strResult = 'mixed';

		api.element('#' + m_strFormID, '.ge-setupnpc').each(function()
		{
			if (this.value === 'cpu')
			{
				intCPU++;
			}
			else
			{
				intHuman++;
			}
		});
		if ((intCPU === 0) && (intHuman > 0))
		{
			strResult = 'human';
		}
		else if ((intHuman === 0) && (intCPU > 0))
		{
			strResult = 'cpu';
		}
		setField('ge-setupnpcall', strResult);
	}

	// who the computer plays: the seats shown, as chosen now; seats not on the table now (another arrangement's) keep
	// what was saved for them, so each arrangement keeps its own choices
	function readPlayers()
	{
		var arrResult = [];
		var arrShown = [];
		var intI = 0;

		api.element('#' + m_strFormID, '.ge-setupnpc').each(function()
		{
			arrShown.push(this.getAttribute('data-user-id'));
			if (this.value === 'cpu')
			{
				arrResult.push(this.getAttribute('data-user-id'));
			}
		});
		for (intI = 0; intI < m_objConfig.npcUsers.length; intI++)
		{
			if ((arrShown.indexOf(m_objConfig.npcUsers[intI]) === -1) && (arrResult.indexOf(m_objConfig.npcUsers[intI]) === -1))
			{
				arrResult.push(m_objConfig.npcUsers[intI]);
			}
		}

		return arrResult;
	}

	function setSquare(intSquare_a)
	{
		m_objConfig.squarePx = clampSquare(intSquare_a);
		setField('ge-setupslider', m_objConfig.squarePx);
		api.element('#' + m_strFormID, '.ge-setupsaved').html('');
		refresh();
	}

	function bindForm()
	{
		api.element('#' + m_strFormID, '.ge-setupslider').on('input change', function()
		{
			setSquare(parseInt(getField('ge-setupslider'), 10));
		});
		api.element('#' + m_strFormID, '.ge-setupsquare').on('change', function()
		{
			setSquare(parseInt(getField('ge-setupsquare'), 10) || m_objConfig.squarePx);
		});
		api.element('#' + m_strFormID, '.ge-setupminus').on('click', function()
		{
			setSquare(m_objConfig.squarePx - 1);
		});
		api.element('#' + m_strFormID, '.ge-setupplus').on('click', function()
		{
			setSquare(m_objConfig.squarePx + 1);
		});
		api.element('#' + m_strFormID, '.ge-setupfrommm').on('click', function()
		{
			m_objConfig.diagonal = parseFloat(getField('ge-setupdiagonal')) || 65;
			m_objConfig.squareMM = parseFloat(getField('ge-setupmm')) || 80;
			setSquare(squareFromMM(m_objConfig.diagonal, m_objConfig.squareMM));
		});
		api.element('#' + m_strFormID, '.ge-setupdiagonal').on('change', function()
		{
			m_objConfig.diagonal = parseFloat(getField('ge-setupdiagonal')) || 65;
			refresh();
		});
		api.element('#' + m_strFormID, '.ge-setupmode').on('change', function()
		{
			m_objConfig.mode = getField('ge-setupmode');
		});
		api.element('#' + m_strFormID, '.ge-setuppieces').on('change', function()
		{
			m_objConfig.pieces = getField('ge-setuppieces');
			refresh();
		});
		api.element('#' + m_strFormID, '.ge-setupnpcextra').on('change', function()
		{
			m_objConfig.npcExtra = parseInt(getField('ge-setupnpcextra'), 10) || 0;
		});
		api.element('#' + m_strFormID, '.ge-setupsound').on('change', function()
		{
			m_objConfig.sound = this.checked;
		});
		api.element('#' + m_strFormID, '.ge-setupsave').on('click', function()
		{
			m_objConfig.npcUsers = readPlayers();
			m_objConfig.npcExtra = parseInt(getField('ge-setupnpcextra'), 10) || 0;
			m_objConfig.robots = Math.max(1, Math.min(99, parseInt(getField('ge-setuprobots'), 10) || 6));
			m_objConfig.strength = Math.max(3, Math.min(30, parseInt(getField('ge-setupstrength'), 10) || 3));
			m_objConfig.table = m_strTable;	// the game's table: an arrangement, or '' for the table as it is
			m_objConfig.speed = Math.max(1, Math.min(3, parseInt(getField('ge-setupspeed'), 10) || 1));
			m_objConfig.rules = (getField('ge-setuprules') === 'energy') ? 'energy' : 'classic';
			m_objConfig.play = ((getField('ge-setupplay') === 'rounds') || (getField('ge-setupplay') === 'roundshidden')) ? getField('ge-setupplay') : 'turns';
			m_objConfig.glassPanels = api.element('#' + m_strFormID, '.ge-setupglass').prop('checked');
			setField('ge-setuprobots', m_objConfig.robots);
			setField('ge-setupstrength', m_objConfig.strength);
			m_objConfig.sound = api.element('#' + m_strFormID, '.ge-setupsound').prop('checked');
			saveConfig();
			api.element('#' + m_strFormID, '.ge-setupsaved').html('Saved: start a New game in Robot Battle');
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

	this.Form_onBeforeClose = function() 
	{
		if (m_fnResize)
		{
			window.removeEventListener('resize', m_fnResize);
		}
		if (m_objLayer && m_objLayer.parentNode)
		{
			m_objLayer.parentNode.removeChild(m_objLayer);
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

	// the window: big enough that nothing scrolls, its top half way up the screen, its left edge to the right of the
	// winner banner (in the middle of the screen) by half of how far the player's panel overlaps the banner. When the
	// banner or panel aren't up, the same place from their usual sizes. On screen and above the docks either way.
	// Only placed for an upright window (root's); anyone else's keeps where the desktop turned it to them
	// the window as tall as what's in it (Save included), never past the screen: on a small screen it scrolls; if it
	// would run off the bottom where it is, it moves up just enough. Gives the height.
	function fitHeight()
	{
		var objWindow = document.getElementById(m_strFormID);
		var objContent = objWindow ? objWindow.querySelector('.ge-setupcontent') : null;
		var intMax = window.innerHeight - 100;
		var intHeight = 0;
		var objRect = null;

		if (objWindow && objContent)
		{
			intHeight = Math.min((objContent.scrollHeight || 300) + 60, intMax);
			objWindow.style.height = intHeight + 'px';
			api.element('#' + m_strFormID, '.ge-formbody').css('overflow-y', ((objContent.scrollHeight || 300) + 60 > intMax) ? 'auto' : 'hidden');
			objRect = objWindow.getBoundingClientRect();
			if (objRect.bottom > window.innerHeight - 10)
			{
				objWindow.style.top = ((parseFloat(objWindow.style.top) || 0) - (objRect.bottom - (window.innerHeight - 10))) + 'px';
			}
		}

		return intHeight;
	}

	function fitWindow()
	{
		var objWindow = document.getElementById(m_strFormID);
		var objContent = objWindow ? objWindow.querySelector('.ge-setupcontent') : null;
		var fltScreenW = window.innerWidth;
		var fltScreenH = window.innerHeight;
		var intWidth = Math.min(920, fltScreenW - 40);
		var intHeight = 0;
		var objBanner = document.querySelector('.ge-battlewinner');
		var arrPanels = document.querySelectorAll('.ge-battlehud');
		var fltBannerRight = fltScreenW / 2 + 190;
		var fltOverlap = 100;
		var fltBest = 999999;
		var objRect = null;
		var objPanelRect = null;
		var fltLeft = 0;
		var fltTop = 0;
		var objRotation = null;
		var intI = 0;

		if (objWindow && objContent)
		{
			objWindow.style.width = intWidth + 'px';
			intHeight = fitHeight();

			objRotation = /rotate\(([-\d.]+)/.exec(objWindow.style.transform || '');
			if (!objRotation || (Math.abs(parseFloat(objRotation[1])) < 0.01))
			{
				if (objBanner && (objBanner.getBoundingClientRect().width > 0))
				{
					objRect = objBanner.getBoundingClientRect();
					fltBannerRight = objRect.right;
					for (intI = 0; intI < arrPanels.length; intI++)
					{
						objPanelRect = arrPanels[intI].getBoundingClientRect();
						if ((objPanelRect.top > fltScreenH / 2) && (Math.abs(objPanelRect.left - fltBannerRight) < fltBest))
						{
							fltBest = Math.abs(objPanelRect.left - fltBannerRight);
							fltOverlap = Math.max(0, fltBannerRight - objPanelRect.left);
						}
					}
				}
				fltLeft = Math.max(10, Math.min(fltBannerRight + fltOverlap / 2, fltScreenW - intWidth - 10));
				fltTop = Math.max(10, Math.min(fltScreenH / 2, fltScreenH - 90 - intHeight));

				// in the window's own coordinates (whatever it's placed inside)
				objRect = objWindow.getBoundingClientRect();
				objWindow.style.left = ((parseFloat(objWindow.style.left) || 0) + fltLeft - objRect.left) + 'px';
				objWindow.style.top = ((parseFloat(objWindow.style.top) || 0) + fltTop - objRect.top) + 'px';
			}
		}
	}

	this.Form_onLoad = function()
	{
		m_objConfig = loadConfig();
		m_strTable = m_objConfig.table || '';
		createLayer();
		populateForm();
		fitWindow();
		m_fnResize = function()
		{
			refresh();
			fitWindow();
		};
		window.addEventListener('resize', m_fnResize);
	};

	this.Form_onResize = function (intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
