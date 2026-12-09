function CubesForm(strFormID_a, objAPI_a, objParameters_a) 
{ 
	var m_objThis = this;

	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;

	var m_URLTHREEJS = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
	var m_STARDROPEVENT = 'cyborgdesktop-stardrop';	// raised by the desktop when a star is dropped: detail { userID, x, y }
	var m_INTCUBES = 40;
	var m_INTOWNEDSIZE = 70;						// px, a cube taken out of the centre
	var m_FLTSPIN = 0.01;							// radians per frame each cube turns about x and y when nobody holds it
	var m_arrOwnerColours = ['#FFD700', '#00E5FF', '#FF4FD8', '#7CFF4F', '#FF8C1A', '#B388FF', '#FF5252', '#FFFFFF'];

	var m_objRenderer = null;
	var m_objScene = null;
	var m_objCamera = null;
	var m_objRaycaster = null;
	var m_objCanvas = null;
	var m_arrCubes = [];		// { id, mesh, colour, owned }
	var m_arrOwned = [];		// cubes on the table: { cube, element, inner, label, owner, x, y, rx, ry, rz, pointers }
	var m_intAnimation = 0;
	var m_blnClosed = false;
	var m_fnStarDrop = null;
	var m_fnWindowResize = null;

	// helpers

	function loadThree(cb_a)
	{
		if (window.THREE)
		{
			cb_a();
		}
		else
		{
			$.ajax(
			{
				url: m_URLTHREEJS,
				dataType: 'script',
				cache: true,
				success: function()
				{
					cb_a();
				},
				error: function()
				{
					getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Could not load three.js</div>');
				}
			});
		}
	}

	function getBody()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	function getDesktopContainer()
	{
		var objResult = document.getElementById('ge-clidesktop');

		if (!objResult)
		{
			objResult = document.body;
		}

		return objResult;
	}

	function getRandomColour()
	{
		var objColour = new THREE.Color();

		objColour.setHSL(Math.random(), 0.75, 0.55);

		return objColour;
	}

	function findUser(strUserID_a)
	{
		var objResult = null;
		var intI = 0;

		for (intI = 0; intI < api.users.length; intI++)
		{
			if (api.users[intI].id === strUserID_a)
			{
				objResult = api.users[intI];
			}
		}

		return objResult;
	}

	// the user whose space contains the point: the same area that turns a form to face that user
	function getUserAtPoint(intX_a, intY_a)
	{
		var objResult = null;
		var objSpace = null;
		var objRect = null;
		var intI = 0;

		for (intI = 0; intI < api.users.length; intI++)
		{
			objSpace = document.getElementById(api.users[intI].spaceID);
			if (objSpace && (objResult === null))
			{
				objRect = objSpace.getBoundingClientRect();
				if ((intX_a >= objRect.left) && (intX_a <= objRect.right) && (intY_a >= objRect.top) && (intY_a <= objRect.bottom))
				{
					objResult = api.users[intI];
				}
			}
		}

		return objResult;
	}

	function getOwnerColour(objUser_a)
	{
		var strResult = m_arrOwnerColours[0];
		var intI = 0;

		for (intI = 0; intI < api.users.length; intI++)
		{
			if (api.users[intI].id === objUser_a.id)
			{
				strResult = m_arrOwnerColours[intI % m_arrOwnerColours.length];
			}
		}

		return strResult;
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

	// the rotation the form has on screen (it turns to face the user it is dragged to)
	function getElementRotation(objElement_a)
	{
		var fltResult = 0;
		var strTransform = window.getComputedStyle(objElement_a).transform;
		var arrMatch = null;

		if (strTransform && (strTransform !== 'none'))
		{
			arrMatch = strTransform.match(/matrix\(([^,]+),\s*([^,]+)/);
			if (arrMatch)
			{
				fltResult = Math.atan2(parseFloat(arrMatch[2]), parseFloat(arrMatch[1]));
			}
		}

		return fltResult;
	}

	// a screen point as a point on the canvas, allowing for the form being rotated
	function getCanvasPoint(intX_a, intY_a)
	{
		var objResult = { x: 0, y: 0, inside: false };
		var objRect = m_objCanvas.getBoundingClientRect();
		var fltAngle = -getElementRotation(document.getElementById(m_strFormID));
		var fltDX = intX_a - (objRect.left + objRect.width / 2);
		var fltDY = intY_a - (objRect.top + objRect.height / 2);
		var intWidth = m_objCanvas.clientWidth;
		var intHeight = m_objCanvas.clientHeight;

		objResult.x = (fltDX * Math.cos(fltAngle) - fltDY * Math.sin(fltAngle)) + intWidth / 2;
		objResult.y = (fltDX * Math.sin(fltAngle) + fltDY * Math.cos(fltAngle)) + intHeight / 2;
		objResult.inside = ((objResult.x >= 0) && (objResult.x <= intWidth) && (objResult.y >= 0) && (objResult.y <= intHeight));

		return objResult;
	}

	// the cube in the centre under a screen point, if any
	function getCubeAtPoint(intX_a, intY_a)
	{
		var objResult = null;
		var objPoint = null;
		var arrMeshes = [];
		var arrHits = null;
		var intI = 0;

		if (m_objCanvas && m_objCamera)
		{
			objPoint = getCanvasPoint(intX_a, intY_a);
			if (objPoint.inside)
			{
				for (intI = 0; intI < m_arrCubes.length; intI++)
				{
					if (!m_arrCubes[intI].owned)
					{
						arrMeshes.push(m_arrCubes[intI].mesh);
					}
				}

				m_objRaycaster.setFromCamera(new THREE.Vector2((objPoint.x / m_objCanvas.clientWidth) * 2 - 1, -(objPoint.y / m_objCanvas.clientHeight) * 2 + 1), m_objCamera);
				arrHits = m_objRaycaster.intersectObjects(arrMeshes);
				if (arrHits.length > 0)
				{
					for (intI = 0; intI < m_arrCubes.length; intI++)
					{
						if (m_arrCubes[intI].mesh === arrHits[0].object)
						{
							objResult = m_arrCubes[intI];
						}
					}
				}
			}
		}

		return objResult;
	}

	// the cube on the table under a screen point, if any
	function getOwnedAtPoint(intX_a, intY_a)
	{
		var objResult = null;
		var objElement = document.elementFromPoint(intX_a, intY_a);
		var intI = 0;

		while (objElement && (objResult === null))
		{
			for (intI = 0; intI < m_arrOwned.length; intI++)
			{
				if (m_arrOwned[intI].element === objElement)
				{
					objResult = m_arrOwned[intI];
				}
			}
			objElement = objElement.parentElement;
		}

		return objResult;
	}

	// rendering

	function populateForm()
	{
		getBody().html('<div class="ge-cubesloading" style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">Loading cubes...</div>');

		loadThree(function()
		{
			if (!m_blnClosed)
			{
				createScene();
				animate();
			}
		});
	}

	function createScene()
	{
		var objLight = null;
		var objCube = null;
		var fltScale = 0;
		var intI = 0;

		getBody().html('<canvas class="ge-cubescanvas" style="width: 100%; height: 100%; display: block; touch-action: none;"></canvas>');
		m_objCanvas = getBody().find('.ge-cubescanvas')[0];

		m_objRenderer = new THREE.WebGLRenderer({ canvas: m_objCanvas, antialias: true, alpha: true });
		m_objRenderer.setPixelRatio(window.devicePixelRatio || 1);
		m_objScene = new THREE.Scene();
		m_objCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
		m_objCamera.position.z = 40;
		m_objRaycaster = new THREE.Raycaster();

		m_objScene.add(new THREE.AmbientLight(0x666666));
		objLight = new THREE.DirectionalLight(0xffffff, 0.9);
		objLight.position.set(10, 20, 30);
		m_objScene.add(objLight);

		for (intI = 0; intI < m_INTCUBES; intI++)
		{
			objCube = { id: intI, colour: getRandomColour(), owned: false, mesh: null };
			objCube.mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhongMaterial({ color: objCube.colour, specular: 0x555555, shininess: 30 }));
			objCube.mesh.position.set(Math.random() * 30 - 15, Math.random() * 20 - 10, Math.random() * 16 - 8);
			fltScale = Math.random() * 2.5 + 1.5;
			objCube.mesh.scale.set(fltScale, fltScale, fltScale);
			objCube.mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
			m_objScene.add(objCube.mesh);
			m_arrCubes.push(objCube);
		}

		resizeScene();
	}

	function resizeScene()
	{
		var intWidth = 0;
		var intHeight = 0;

		if (m_objRenderer && m_objCanvas)
		{
			intWidth = Math.max(m_objCanvas.clientWidth, 1);
			intHeight = Math.max(m_objCanvas.clientHeight, 1);
			m_objRenderer.setSize(intWidth, intHeight, false);
			m_objCamera.aspect = intWidth / intHeight;
			m_objCamera.updateProjectionMatrix();
		}
	}

	function animate()
	{
		var intI = 0;

		if (!m_blnClosed)
		{
			for (intI = 0; intI < m_arrCubes.length; intI++)
			{
				m_arrCubes[intI].mesh.rotation.x += m_FLTSPIN;
				m_arrCubes[intI].mesh.rotation.y += m_FLTSPIN;
			}

			// the cubes on the table keep turning the same way, unless someone has a finger on them
			for (intI = 0; intI < m_arrOwned.length; intI++)
			{
				if (getPointerIDs(m_arrOwned[intI]).length === 0)
				{
					m_arrOwned[intI].rx += m_FLTSPIN * 180 / Math.PI;
					m_arrOwned[intI].ry += m_FLTSPIN * 180 / Math.PI;
					applyCubeRotation(m_arrOwned[intI]);
				}
			}

			m_objRenderer.render(m_objScene, m_objCamera);
			m_intAnimation = window.requestAnimationFrame(animate);
		}
	}

	// cubes on the table

	function getFaceColour(objColour_a, fltLight_a)
	{
		var objColour = objColour_a.clone();

		objColour.multiplyScalar(fltLight_a);

		return '#' + objColour.getHexString();
	}

	function createOwnedElement(objCube_a)
	{
		var intHalf = m_INTOWNEDSIZE / 2;
		var arrFaces = [
			{ transform: 'translateZ(' + intHalf + 'px)', light: 1.0 },
			{ transform: 'rotateY(180deg) translateZ(' + intHalf + 'px)', light: 0.55 },
			{ transform: 'rotateY(90deg) translateZ(' + intHalf + 'px)', light: 0.8 },
			{ transform: 'rotateY(-90deg) translateZ(' + intHalf + 'px)', light: 0.7 },
			{ transform: 'rotateX(90deg) translateZ(' + intHalf + 'px)', light: 0.9 },
			{ transform: 'rotateX(-90deg) translateZ(' + intHalf + 'px)', light: 0.6 }
		];
		var objElement = document.createElement('div');
		var objInner = document.createElement('div');
		var objLabel = document.createElement('div');
		var arrFaceElements = [];
		var objFace = null;
		var intI = 0;

		objElement.className = 'ge-ownedcube gs-ownedcube';
		objElement.style.cssText = 'position: absolute; width: ' + (m_INTOWNEDSIZE + 40) + 'px; height: ' + (m_INTOWNEDSIZE + 60) + 'px; z-index: 6000; touch-action: none; perspective: 500px; cursor: grab; user-select: none;';

		objInner.style.cssText = 'position: absolute; left: 20px; top: 20px; width: ' + m_INTOWNEDSIZE + 'px; height: ' + m_INTOWNEDSIZE + 'px; transform-style: preserve-3d;';
		for (intI = 0; intI < arrFaces.length; intI++)
		{
			objFace = document.createElement('div');
			objFace.style.cssText = 'position: absolute; width: ' + m_INTOWNEDSIZE + 'px; height: ' + m_INTOWNEDSIZE + 'px; background: ' + getFaceColour(objCube_a.colour, arrFaces[intI].light) + '; border: 1px solid rgba(0, 0, 0, 0.35); transform: ' + arrFaces[intI].transform + '; backface-visibility: hidden;';
			objInner.appendChild(objFace);
			arrFaceElements.push(objFace);
		}

		objLabel.style.cssText = 'position: absolute; left: 0; right: 0; bottom: 0; text-align: center; font-family: monospace; font-size: 12px; font-weight: bold; pointer-events: none;';

		objElement.appendChild(objInner);
		objElement.appendChild(objLabel);

		return { element: objElement, inner: objInner, label: objLabel, faces: arrFaceElements };
	}

	// a cube on the table can't leave the screen: its centre stays at least half a cube in from every edge
	function keepOnScreen(objOwned_a)
	{
		var intMargin = m_INTOWNEDSIZE / 2;

		objOwned_a.x = Math.min(Math.max(objOwned_a.x, intMargin), Math.max(window.innerWidth - intMargin, intMargin));
		objOwned_a.y = Math.min(Math.max(objOwned_a.y, intMargin), Math.max(window.innerHeight - intMargin, intMargin));
	}

	function applyOwnedTransform(objOwned_a)
	{
		var fltBase = getOrientationRadians(objOwned_a.owner.orientation);

		keepOnScreen(objOwned_a);

		objOwned_a.element.style.left = (objOwned_a.x - objOwned_a.element.offsetWidth / 2) + 'px';
		objOwned_a.element.style.top = (objOwned_a.y - objOwned_a.element.offsetHeight / 2) + 'px';
		objOwned_a.element.style.transform = 'rotate(' + (fltBase + objOwned_a.rz) + 'rad)';
		applyCubeRotation(objOwned_a);
	}

	function applyCubeRotation(objOwned_a)
	{
		objOwned_a.inner.style.transform = 'rotateX(' + objOwned_a.rx + 'deg) rotateY(' + objOwned_a.ry + 'deg)';
	}

	// a cube changes hands: label, colour, and it turns to face its new owner, as forms do.
	// The glow goes on each face (box-shadow): a filter on the cube would flatten it into a square
	function setOwner(objOwned_a, objUser_a)
	{
		var strColour = getOwnerColour(objUser_a);
		var intI = 0;

		objOwned_a.owner = objUser_a;
		objOwned_a.label.textContent = objUser_a.name;
		objOwned_a.label.style.color = strColour;
		for (intI = 0; intI < objOwned_a.faces.length; intI++)
		{
			objOwned_a.faces[intI].style.boxShadow = '0 0 10px ' + strColour;
		}
		objOwned_a.element.style.transition = 'transform 0.3s ease';
		applyOwnedTransform(objOwned_a);
	}

	function claimCube(objCube_a, objUser_a, intX_a, intY_a)
	{
		var objParts = createOwnedElement(objCube_a);
		var objOwned = {
			cube: objCube_a,
			element: objParts.element,
			inner: objParts.inner,
			label: objParts.label,
			faces: objParts.faces,
			owner: objUser_a,
			x: intX_a,
			y: intY_a,
			rx: -20,
			ry: 30,
			rz: 0,
			pointers: {}
		};

		objCube_a.owned = true;
		objCube_a.mesh.visible = false;

		getDesktopContainer().appendChild(objOwned.element);
		bindOwned(objOwned);
		m_arrOwned.push(objOwned);
		setOwner(objOwned, objUser_a);
	}

	// back to the centre
	function returnCube(objOwned_a)
	{
		var intI = 0;
		var arrOwned = [];

		if (objOwned_a.element.parentNode)
		{
			objOwned_a.element.parentNode.removeChild(objOwned_a.element);
		}
		objOwned_a.cube.owned = false;
		objOwned_a.cube.mesh.visible = true;

		for (intI = 0; intI < m_arrOwned.length; intI++)
		{
			if (m_arrOwned[intI] !== objOwned_a)
			{
				arrOwned.push(m_arrOwned[intI]);
			}
		}
		m_arrOwned = arrOwned;
	}

	// touching another user's space hands the cube to that user
	function checkOwnership(objOwned_a)
	{
		var objUser = getUserAtPoint(objOwned_a.x, objOwned_a.y);

		if (objUser && (objUser.id !== objOwned_a.owner.id))
		{
			setOwner(objOwned_a, objUser);
		}
	}

	function getPointerIDs(objOwned_a)
	{
		var arrResult = [];
		var strKey = '';

		for (strKey in objOwned_a.pointers)
		{
			if (objOwned_a.pointers.hasOwnProperty(strKey))
			{
				arrResult.push(strKey);
			}
		}

		return arrResult;
	}

	// every cube follows its own pointers: one drags it (it rolls as it moves), two twist it,
	// so a user can move several cubes at once with several fingers
	function bindOwned(objOwned_a)
	{
		objOwned_a.element.addEventListener('pointerdown', function(objEvent_a)
		{
			objOwned_a.element.style.transition = '';
			objOwned_a.element.style.cursor = 'grabbing';
			if (objOwned_a.element.setPointerCapture)
			{
				objOwned_a.element.setPointerCapture(objEvent_a.pointerId);
			}
			objOwned_a.pointers[objEvent_a.pointerId] = { x: objEvent_a.clientX, y: objEvent_a.clientY };
			objEvent_a.preventDefault();
			objEvent_a.stopPropagation();
		});

		objOwned_a.element.addEventListener('pointermove', function(objEvent_a)
		{
			var objPointer = objOwned_a.pointers[objEvent_a.pointerId];
			var arrIDs = null;
			var objOther = null;
			var fltBefore = 0;
			var fltAfter = 0;
			var fltDX = 0;
			var fltDY = 0;

			if (objPointer)
			{
				arrIDs = getPointerIDs(objOwned_a);
				fltDX = objEvent_a.clientX - objPointer.x;
				fltDY = objEvent_a.clientY - objPointer.y;

				if (arrIDs.length === 1)
				{
					objOwned_a.x += fltDX;
					objOwned_a.y += fltDY;
					objOwned_a.rx -= fltDY * 0.8;
					objOwned_a.ry += fltDX * 0.8;
				}
				else
				{
					objOther = objOwned_a.pointers[(arrIDs[0] === String(objEvent_a.pointerId)) ? arrIDs[1] : arrIDs[0]];
					fltBefore = Math.atan2(objPointer.y - objOther.y, objPointer.x - objOther.x);
					fltAfter = Math.atan2(objEvent_a.clientY - objOther.y, objEvent_a.clientX - objOther.x);
					objOwned_a.rz += fltAfter - fltBefore;
					objOwned_a.x += fltDX / 2;
					objOwned_a.y += fltDY / 2;
				}

				objPointer.x = objEvent_a.clientX;
				objPointer.y = objEvent_a.clientY;
				applyOwnedTransform(objOwned_a);
				checkOwnership(objOwned_a);
				objEvent_a.preventDefault();
			}
		});

		function onPointerEnd(objEvent_a)
		{
			delete objOwned_a.pointers[objEvent_a.pointerId];
			if (getPointerIDs(objOwned_a).length === 0)
			{
				objOwned_a.element.style.cursor = 'grab';
			}
		}

		objOwned_a.element.addEventListener('pointerup', onPointerEnd);
		objOwned_a.element.addEventListener('pointercancel', onPointerEnd);

		objOwned_a.element.addEventListener('dblclick', function(objEvent_a)
		{
			returnCube(objOwned_a);
			objEvent_a.stopPropagation();
		});
	}

	// a star dropped by a user: on a cube in the centre takes it out for that user, on a cube on the table takes it over
	function onStarDrop(objEvent_a)
	{
		var objDetail = objEvent_a.detail || {};
		var objUser = findUser(objDetail.userID);
		var objOwned = null;
		var objCube = null;

		if (objUser && !m_blnClosed)
		{
			objOwned = getOwnedAtPoint(objDetail.x, objDetail.y);
			if (objOwned)
			{
				setOwner(objOwned, objUser);
			}
			else
			{
				objCube = getCubeAtPoint(objDetail.x, objDetail.y);
				if (objCube)
				{
					claimCube(objCube, objUser, objDetail.x, objDetail.y);
				}
			}
		}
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
		var intI = 0;

		m_blnClosed = true;
		if (m_intAnimation)
		{
			window.cancelAnimationFrame(m_intAnimation);
		}
		if (m_fnStarDrop)
		{
			document.removeEventListener(m_STARDROPEVENT, m_fnStarDrop);
		}
		if (m_fnWindowResize)
		{
			window.removeEventListener('resize', m_fnWindowResize);
		}
		for (intI = 0; intI < m_arrOwned.length; intI++)
		{
			if (m_arrOwned[intI].element.parentNode)
			{
				m_arrOwned[intI].element.parentNode.removeChild(m_arrOwned[intI].element);
			}
		}
		m_arrOwned = [];
		if (m_objRenderer)
		{
			m_objRenderer.dispose();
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
		m_fnStarDrop = onStarDrop;
		document.addEventListener(m_STARDROPEVENT, m_fnStarDrop);

		// a smaller screen brings cubes near the edge back in
		m_fnWindowResize = function()
		{
			var intI = 0;

			for (intI = 0; intI < m_arrOwned.length; intI++)
			{
				applyOwnedTransform(m_arrOwned[intI]);
			}
		};
		window.addEventListener('resize', m_fnWindowResize);
		populateForm();
	};

	this.Form_onResize = function (intWidth_a, intHeight_a)
	{
		resizeScene();
	};

	this.FormTitle_onClick = function()
	{
	};
}
