// AmigaDemoForm - a demo in the old Amiga spirit, in a desktop window: copper bars, a starfield, a flock of 3D
// objects (JObj3D on three.js) chasing one another through formations, and a sine-wave scroller. Tap it and one of
// them goes up in a burst of debris, back again a moment later.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function AmigaDemoForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;
	var m_URLTHREEJS = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
	var m_URLJOBJ3D = 'space:jobj3d.js';
	var m_INTOBJECTS = 30;
	var m_FLTFORMATIONTIME = 12;		// seconds each formation lasts
	var m_FLTBLENDTIME = 2.5;			// seconds to change from one to the next
	var m_STRSCROLL = '          CYBORG UNICORN PRESENTS ... THE CYBORGSHELL DESKTOP DEMO ... COPPER BARS, STARS AND A FLOCK OF ' +
		'POLYGONS ON JOBJ3D, NTC3D\'S OBJECTS ON THREE.JS ... TAP THE SCREEN TO BLOW ONE UP ... GREETINGS TO EVERYONE AROUND THE TABLE, ' +
		'TO THE ROBOTS ON IT, AND TO ALL THE CODERS WHO MADE THE OLD MACHINES SING ... ROBOT BATTLE, CUBES AND MORE IN THE APPLICATIONS MENU ...          ';

	var m_objWorld = null;
	var m_objStage = null;
	var m_objBack = null;
	var m_objFront = null;
	var m_objView = null;
	var m_arrObjects = [];			// { slot, kind, colour, back (when to come back after a boom) }
	var m_arrStars = [];
	var m_intAnimation = 0;
	var m_fltLastTime = 0;
	var m_fltStart = 0;
	var m_blnClosed = false;
	var m_fnResize = null;
	var m_intWidth = 640;
	var m_intHeight = 400;

	// ================================================================================================
	// LOADING

	function getBody()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function loadScript(strURL_a, fnDone_a)
	{
		if (strURL_a.indexOf('space:') === 0)
		{
			// an application library: from the space, as the desktop loads its forms
			api.loadFile(strURL_a.substring(6), function(objResponse_a)
			{
				if (objResponse_a && !objResponse_a.error && objResponse_a.content)
				{
					$.globalEval(objResponse_a.content);
					fnDone_a();
				}
				else
				{
					getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Could not load ' + strURL_a.substring(6) + '</div>');
				}
			});
		}
		else
		{
			loadURL(strURL_a, fnDone_a);
		}
	}

	function loadURL(strURL_a, fnDone_a)
	{
		$.ajax(
		{
			url: strURL_a,
			dataType: 'script',
			cache: true,
			success: function()
			{
				fnDone_a();
			},
			error: function()
			{
				getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Could not load ' + strURL_a + '</div>');
			}
		});
	}

	function loadScripts(fnDone_a)
	{
		if (!window.THREE)
		{
			loadScript(m_URLTHREEJS, function()
			{
				loadScripts(fnDone_a);
			});
		}
		else if (typeof window.JObj3D !== 'function')
		{
			loadScript(m_URLJOBJ3D, function()
			{
				loadScripts(fnDone_a);
			});
		}
		else
		{
			fnDone_a();
		}
	}

	// ================================================================================================
	// THE STAGE: copper bars and stars behind, the 3D flock, the scroller in front

	function hsl(fltHue_a, fltS_a, fltL_a)
	{
		var fltC = (1 - Math.abs(2 * fltL_a - 1)) * fltS_a;
		var fltH = ((fltHue_a % 360) + 360) % 360 / 60;
		var fltX = fltC * (1 - Math.abs(fltH % 2 - 1));
		var fltM = fltL_a - fltC / 2;
		var arrRGB = [0, 0, 0];

		if (fltH < 1) { arrRGB = [fltC, fltX, 0]; }
		else if (fltH < 2) { arrRGB = [fltX, fltC, 0]; }
		else if (fltH < 3) { arrRGB = [0, fltC, fltX]; }
		else if (fltH < 4) { arrRGB = [0, fltX, fltC]; }
		else if (fltH < 5) { arrRGB = [fltX, 0, fltC]; }
		else { arrRGB = [fltC, 0, fltX]; }

		return (Math.round((arrRGB[0] + fltM) * 255) << 16) + (Math.round((arrRGB[1] + fltM) * 255) << 8) + Math.round((arrRGB[2] + fltM) * 255);
	}

	function css(intColour_a)
	{
		var strHex = intColour_a.toString(16);

		while (strHex.length < 6)
		{
			strHex = '0' + strHex;
		}

		return '#' + strHex;
	}

	function buildStage()
	{
		var objBody = getBody();
		var objRenderer = null;
		var arrKinds = null;
		var intI = 0;

		objBody.html('<div class="ge-demostage" style="position: relative; width: 100%; height: 100%; overflow: hidden; background: #000; touch-action: none; cursor: pointer;">' +
			'<canvas class="ge-demoback" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%;"></canvas>' +
			'<div class="ge-demoview" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%;"></div>' +
			'<canvas class="ge-demofront" style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none;"></canvas></div>');
		m_objStage = objBody.find('.ge-demostage')[0];
		m_objBack = objBody.find('.ge-demoback')[0];
		m_objFront = objBody.find('.ge-demofront')[0];
		m_objView = objBody.find('.ge-demoview')[0];

		// the flock: JObj3D with a see-through picture, so the copper bars show behind it
		objRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		if (objRenderer.setClearColor)
		{
			objRenderer.setClearColor(0x000000, 0);
		}
		m_objWorld = new window.JObj3D({ container: m_objView, renderer: objRenderer, nobj: m_INTOBJECTS + 20, far: 20000, sun: { x: 0.5, y: 0.8, z: -0.6 } });
		m_objWorld.getScene().background = null;
		m_objWorld.debrisModel(m_objWorld.K_DEBRIS, 3, 0xffd21f, 0);
		arrKinds = [m_objWorld.K_CUBE, m_objWorld.K_SHIP, m_objWorld.K_DART, m_objWorld.K_ROCK];
		for (intI = 0; intI < m_INTOBJECTS; intI++)
		{
			m_arrObjects.push({ kind: arrKinds[intI % arrKinds.length], colour: hsl(intI * 360 / m_INTOBJECTS, 0.9, 0.58), slot: -1, back: 0 });
			spawnObject(intI);
		}

		for (intI = 0; intI < 160; intI++)
		{
			m_arrStars.push({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8 });
		}

		m_objStage.addEventListener('pointerdown', onTap);
		sizeStage();
	}

	function spawnObject(intI_a)
	{
		var objObject = m_arrObjects[intI_a];

		objObject.slot = m_objWorld.spawn(objObject.kind, 3, m_objWorld.CL_SCENERY, 0, 0, 3000, objObject.colour);
		if (objObject.slot !== -1)
		{
			m_objWorld.spin(objObject.slot, 3 + (intI_a % 5), 2 + (intI_a % 3));
		}

		return objObject.slot;
	}

	function sizeStage()
	{
		var fltRatio = window.devicePixelRatio || 1;

		m_intWidth = (m_objStage && m_objStage.clientWidth) ? m_objStage.clientWidth : 640;
		m_intHeight = (m_objStage && m_objStage.clientHeight) ? m_objStage.clientHeight : 400;
		if (m_objBack)
		{
			m_objBack.width = Math.round(m_intWidth * fltRatio);
			m_objBack.height = Math.round(m_intHeight * fltRatio);
			m_objFront.width = Math.round(m_intWidth * fltRatio);
			m_objFront.height = Math.round(m_intHeight * fltRatio);
		}
		if (m_objWorld)
		{
			m_objWorld.resize();
		}
	}

	// a tap: one of the flock goes up, and comes back a moment later
	function onTap(objEvent_a)
	{
		var intTries = 0;
		var intI = Math.floor(Math.random() * m_INTOBJECTS);

		objEvent_a.preventDefault();
		while ((m_arrObjects[intI].slot === -1) && (intTries < m_INTOBJECTS))
		{
			intI = (intI + 1) % m_INTOBJECTS;
			intTries++;
		}
		if (m_arrObjects[intI].slot !== -1)
		{
			m_objWorld.boom(m_arrObjects[intI].slot, 5);
			m_arrObjects[intI].slot = -1;
			m_arrObjects[intI].back = elapsed() + 1.6;
		}
	}

	// ================================================================================================
	// WHERE EVERYTHING IS: three formations, blended from one to the next

	function formation(intWhich_a, intI_a, fltT_a)
	{
		var fltA = 0;
		var fltStrand = 0;
		var objResult = null;

		if (intWhich_a === 0)
		{
			// a figure of eight, each one a step behind the one in front
			fltA = fltT_a * 0.9 - intI_a * 0.21;
			objResult = { x: Math.sin(fltA) * 950, y: Math.sin(fltA * 2) * 430, z: 2500 + Math.cos(fltA) * 550 };
		}
		else if (intWhich_a === 1)
		{
			// a double helix, turning
			fltStrand = (intI_a % 2) ? Math.PI : 0;
			fltA = fltT_a * 1.4 + Math.floor(intI_a / 2) * 0.55 + fltStrand;
			objResult = { x: Math.sin(fltA) * 700, y: (Math.floor(intI_a / 2) / (m_INTOBJECTS / 2) - 0.5) * 1500 + Math.sin(fltT_a) * 120, z: 2400 + Math.cos(fltA) * 700 };
		}
		else
		{
			// a ring, tilted and spinning, rippling
			fltA = fltT_a * 0.8 + intI_a * Math.PI * 2 / m_INTOBJECTS;
			objResult = { x: Math.cos(fltA) * 1050, y: Math.sin(fltA) * 380 + Math.sin(fltT_a * 1.3 + intI_a) * 70, z: 2700 + Math.sin(fltA) * 700 };
		}

		return objResult;
	}

	function placeFlock(fltT_a)
	{
		var intNow = Math.floor(fltT_a / m_FLTFORMATIONTIME) % 3;
		var intBefore = (intNow + 2) % 3;
		var fltInto = fltT_a % m_FLTFORMATIONTIME;
		var fltBlend = Math.min(1, fltInto / m_FLTBLENDTIME);
		var objFrom = null;
		var objTo = null;
		var intI = 0;

		fltBlend = fltBlend * fltBlend * (3 - 2 * fltBlend);
		for (intI = 0; intI < m_INTOBJECTS; intI++)
		{
			if ((m_arrObjects[intI].slot === -1) && (m_arrObjects[intI].back > 0) && (fltT_a >= m_arrObjects[intI].back))
			{
				m_arrObjects[intI].back = 0;
				spawnObject(intI);
			}
			if (m_arrObjects[intI].slot !== -1)
			{
				objTo = formation(intNow, intI, fltT_a);
				objFrom = (fltT_a < m_FLTFORMATIONTIME) ? objTo : formation(intBefore, intI, fltT_a);
				m_objWorld.move(m_arrObjects[intI].slot, objFrom.x + (objTo.x - objFrom.x) * fltBlend, objFrom.y + (objTo.y - objFrom.y) * fltBlend, objFrom.z + (objTo.z - objFrom.z) * fltBlend);
			}
		}
	}

	// ================================================================================================
	// DRAWING

	function drawBack(fltT_a)
	{
		var objContext = m_objBack.getContext('2d');
		var fltRatio = m_objBack.width / m_intWidth;
		var fltW = m_intWidth;
		var fltH = m_intHeight;
		var intI = 0;
		var fltY = 0;
		var fltBar = Math.max(14, fltH * 0.06);
		var objGradient = null;
		var intColour = 0;
		var objStar = null;
		var fltX = 0;

		objContext.setTransform(fltRatio, 0, 0, fltRatio, 0, 0);
		objContext.fillStyle = '#000';
		objContext.fillRect(0, 0, fltW, fltH);

		// copper bars, the back ones first
		for (intI = 0; intI < 7; intI++)
		{
			fltY = fltH * 0.5 + Math.sin(fltT_a * 1.25 + intI * 0.55) * fltH * 0.36;
			intColour = hsl(intI * 51 + fltT_a * 20, 0.95, 0.55);
			objGradient = objContext.createLinearGradient(0, fltY - fltBar / 2, 0, fltY + fltBar / 2);
			objGradient.addColorStop(0, '#000');
			objGradient.addColorStop(0.5, css(intColour));
			objGradient.addColorStop(0.62, '#ffffff');
			objGradient.addColorStop(1, '#000');
			objContext.globalAlpha = 0.85;
			objContext.fillStyle = objGradient;
			objContext.fillRect(0, fltY - fltBar / 2, fltW, fltBar);
		}
		objContext.globalAlpha = 1;

		// stars streaming past, the near ones faster and brighter
		for (intI = 0; intI < m_arrStars.length; intI++)
		{
			objStar = m_arrStars[intI];
			fltX = (((objStar.x - fltT_a * 0.06 * objStar.z) % 1) + 1) % 1;
			objContext.fillStyle = (objStar.z > 0.7) ? '#ffffff' : ((objStar.z > 0.45) ? '#9aa4b8' : '#4c5466');
			objContext.fillRect(Math.round(fltX * fltW), Math.round(objStar.y * fltH), (objStar.z > 0.7) ? 2 : 1, (objStar.z > 0.7) ? 2 : 1);
		}
	}

	function drawFront(fltT_a)
	{
		var objContext = m_objFront.getContext('2d');
		var fltRatio = m_objFront.width / m_intWidth;
		var fltW = m_intWidth;
		var fltH = m_intHeight;
		var intSize = Math.max(18, Math.round(fltH * 0.11));
		var fltChar = intSize * 0.62;
		var fltOffset = (fltT_a * fltW * 0.22) % (m_STRSCROLL.length * fltChar);
		var intFirst = Math.floor(fltOffset / fltChar);
		var intI = 0;
		var fltX = 0;
		var fltY = 0;
		var strChar = '';
		var intLogo = Math.max(16, Math.round(fltH * 0.085));
		var objGradient = null;

		objContext.setTransform(fltRatio, 0, 0, fltRatio, 0, 0);
		objContext.clearRect(0, 0, fltW, fltH);

		// the logo, chrome, bobbing
		objContext.font = 'bold ' + intLogo + 'px monospace';
		objContext.textAlign = 'center';
		objContext.textBaseline = 'middle';
		objGradient = objContext.createLinearGradient(0, fltH * 0.1 - intLogo / 2, 0, fltH * 0.1 + intLogo / 2);
		objGradient.addColorStop(0, '#ffffff');
		objGradient.addColorStop(0.45, '#9ad8ff');
		objGradient.addColorStop(0.55, '#1e4a8c');
		objGradient.addColorStop(1, '#cfe8ff');
		objContext.fillStyle = '#000';
		objContext.fillText('CYBORGSHELL', fltW / 2 + 3, fltH * 0.1 + Math.sin(fltT_a * 2) * 4 + 3);
		objContext.fillStyle = objGradient;
		objContext.fillText('CYBORGSHELL', fltW / 2, fltH * 0.1 + Math.sin(fltT_a * 2) * 4);

		// the scroller: every letter on the wave, coloured by where it is
		objContext.font = 'bold ' + intSize + 'px monospace';
		objContext.textAlign = 'left';
		for (intI = intFirst; (intI - intFirst) * fltChar < fltW + fltChar * 2; intI++)
		{
			strChar = m_STRSCROLL.charAt(intI % m_STRSCROLL.length);
			fltX = intI * fltChar - fltOffset;
			fltY = fltH * 0.84 + Math.sin(fltT_a * 3 + fltX * 0.013) * fltH * 0.05;
			objContext.fillStyle = '#000';
			objContext.fillText(strChar, fltX + 3, fltY + 3);
			objContext.fillStyle = css(hsl(fltX * 0.4 + fltT_a * 90, 1, 0.62));
			objContext.fillText(strChar, fltX, fltY);
		}
	}

	function elapsed()
	{
		return (new Date().getTime() - m_fltStart) / 1000;
	}

	// one frame at a time t (seconds from the start)
	function frame(fltT_a)
	{
		var intDt = (m_fltLastTime === 0) ? 1 : Math.max(1, Math.round((fltT_a - m_fltLastTime) * 50));

		m_fltLastTime = fltT_a;
		m_objWorld.update(intDt);
		placeFlock(fltT_a);
		drawBack(fltT_a);
		m_objWorld.draw();
		drawFront(fltT_a);
	}

	function animate()
	{
		if (!m_blnClosed)
		{
			frame(elapsed());
			m_intAnimation = window.requestAnimationFrame(animate);
		}
	}

	// for tests and pictures: one frame at a given time
	this.frameAt = function(fltT_a)
	{
		frame(fltT_a);
	};

	this.getWorld = function()
	{
		return m_objWorld;
	};

	// ================================================================================================
	// FORM EVENTS

	this.Form_allowMultipleInstances = function()
	{
		return true;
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
		m_blnClosed = true;
		if (m_intAnimation)
		{
			window.cancelAnimationFrame(m_intAnimation);
			m_intAnimation = 0;
		}
		if (m_fnResize)
		{
			window.removeEventListener('resize', m_fnResize);
		}
		if (m_objStage)
		{
			m_objStage.removeEventListener('pointerdown', onTap);
		}
		if (m_objWorld)
		{
			m_objWorld.destroy();
			m_objWorld = null;
		}
	};

	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a)
	{
	};

	this.Form_onClick = function()
	{
	};

	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a)
	{
	};

	this.Form_onFocus = function(objParameters_a)
	{
	};

	this.Form_onLoad = function()
	{
		getBody().html('<div style="padding: 40px; text-align: center; color: #9ad8ff; font-family: monospace;">Loading the demo...</div>');
		loadScripts(function()
		{
			if (!m_blnClosed)
			{
				buildStage();
				m_fltStart = new Date().getTime();
				m_fnResize = function()
				{
					sizeStage();
				};
				window.addEventListener('resize', m_fnResize);
				if (!(m_objParameters && m_objParameters.still))
				{
					m_intAnimation = window.requestAnimationFrame(animate);
				}
			}
		});
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
		sizeStage();
	};

	this.FormTitle_onClick = function()
	{
	};
}
