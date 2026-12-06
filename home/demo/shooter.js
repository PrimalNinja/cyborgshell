function main()
{
	var URLTHREEJS = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

	// ====================================================================
	// UTILITY FUNCTIONS
	// ====================================================================

	/**
	* Dynamically includes a script via AJAX, ensuring it's only loaded once.
	* Note: This function requires jQuery.
	*/
	function includeScript(strURL_a, cbSuccess_a, cbFailure_a)
	{
		if (!globals.loadedScripts)
		{
			globals.loadedScripts = {};
		}

		if (globals.loadedScripts[strURL_a])
		{
			cbSuccess_a();
		}
		else
		{
			$.ajax(
			{
				url: strURL_a,
				dataType: 'script',
				cache: true,
				success: function()
				{
					globals.loadedScripts[strURL_a] = true;
					cbSuccess_a();
				},
				error: function(jqXHR, settings, exception) {
					console.error("Failed to load script:", strURL_a, exception);
					if (cbFailure_a) cbFailure_a();
				}
			});
		}
	}

	/**
	* Generates a random RGB color (hexadecimal number) for THREE.Color constructor.
	*/
	function getRandomColor()
	{
		return Math.random() * 0xffffff;
	}

	// ====================================================================
	// HELPER FACTORIES
	// ====================================================================

	/**
	* Creates a single randomized 3D cube object.
	* @param {number} id - Unique ID for the cube.
	* @returns {Object} A single cube object containing mesh and state properties.
	*/
	function createSingleCube(id)
	{
		var geometry = new THREE.BoxGeometry(1, 1, 1);
		var material = new THREE.MeshPhongMaterial({
			color: getRandomColor(),
			specular: 0x555555,
			shininess: 30
		});

		var objCube = new THREE.Mesh(geometry, material);

		// Adjusted cube positions to be clustered near the origin so they are visible on startup.
		objCube.position.x = Math.random() * 40 - 20;
		objCube.position.y = Math.random() * 40 - 20;
		objCube.position.z = Math.random() * 30 - 15; // Range -15 to 15 (near the camera)

		// Scale them randomly for variety
		var scale = Math.random() * 5 + 1;
		objCube.scale.set(scale, scale, scale);

		// Store the ID and original position on the mesh for easy identification and reset
		objCube.userData.id = id;
		objCube.userData.originalPosition = objCube.position.clone();

		var obj = {
			id: id,
			tag: 'cube',
			mesh: objCube,
			add: true,
			discard: false
		};

		return obj;
	}


	/**
	* Creates an array of 100 randomized 3D cube objects.
	*/
	function createObjects()
	{
		var arrObjects = [];
		for (var i = 0; i < 100; i++)
		{
			arrObjects.push(createSingleCube(i));
		}
		return arrObjects;
	}

	/**
	* Camera management object.
	*/
	function JCamera()
	{
		var objCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
		// Moved camera closer to the action
		objCamera.position.z = 50;
		return objCamera;
	}

	/**
	* Renderer setup and management object.
	* @param {function} [cbCleanup_a] - Optional callback to run when the renderer is closed.
	* @param {JScene} objScene_a - Reference to the scene to display its score.
	*/
	function JRenderer(cbCleanup_a, objScene_a)
	{
		var m_objCloseButton;
		var m_objWebGLRenderer;
		var m_objCrosshair;
		var m_objScoreDisplay;
		var m_objStatusDisplay;

		// new renderer
		m_objWebGLRenderer = new THREE.WebGLRenderer(
		{
			canvas: document.createElement('canvas'),
			antialias: true
		});

		// renderer CSS, full screen (using jQuery to apply styles)
		$(m_objWebGLRenderer.domElement).css(
		{
			position: 'fixed',
			top: 0,
			left: 0,
			width: '100%',
			height: '100%',
			zIndex: 10
		});

		// add the renderer to body
		$('body').append(m_objWebGLRenderer.domElement);

		// Add Crosshair
		m_objCrosshair = $('<div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 20px; height: 20px; border: 2px solid white; border-radius: 50%; box-shadow: 0 0 5px rgba(255, 255, 255, 0.8); pointer-events: none; z-index: 101;"></div>');
		$('body').append(m_objCrosshair);

		// Add Score Display
		m_objScoreDisplay = $('<div id="scoreDisplay" style="position: fixed; top: 20px; left: 20px; font-size: 24px; color: white; background: rgba(0,0,0,0.5); padding: 10px 15px; border-radius: 8px; z-index: 100;">Score: 0</div>');
		$('body').append(m_objScoreDisplay);

		// Add Status Display for selected object
		// Updated instructions for key usage are included here.
		var instructions = `
		<div style="font-size: 14px; margin-top: 10px;">
		<strong>Camera (Flight):</strong>
		<br>Forward/Back: W/S
		<br>Strafe Left/Right: A/D
		<br>Strafe Up/Down: &uarr; / &darr; (Arrow Keys)
		<br>Roll: &larr; / &rarr; (Arrow Keys)
		<br>Shoot/Select: SPACEBAR
		</div>
		<div style="font-size: 14px; margin-top: 5px;">
		<strong>Selected Cube:</strong>
		<br>Move Y/X: I J K L
		<br>Move Z: G / H
		<br>Rotate X/Y/Z: T/Y, F/V, O/P
		<br>Speed: 1 / SHIFT+1, Reset: R
		</div>
		`;
		m_objStatusDisplay = $(`<div id="statusDisplay" style="position: fixed; top: 80px; left: 20px; font-size: 18px; color: #ccf; background: rgba(0,0,0,0.5); padding: 10px 15px; border-radius: 8px; z-index: 100; min-width: 250px;">Selected: None<br>Obj Speed: 0.5 ${instructions}</div>`);
		$('body').append(m_objStatusDisplay);


		// add the "X" button to body (for exiting the immersive view)
		m_objCloseButton = $('<div class="close-button" style="position: fixed; top: 10px; right: 10px; font-size: 24px; color: white; background: rgba(0,0,0,0.5); padding: 8px 14px; border-radius: 8px; cursor: pointer; z-index: 100;">X</div>');
		$('body').append(m_objCloseButton);

		m_objCloseButton.click(function()
		{
			// 1. Remove the elements first
			$(m_objWebGLRenderer.domElement).remove();
			$(m_objCloseButton).remove();
			$(m_objCrosshair).remove();
			$(m_objScoreDisplay).remove();
			$(m_objStatusDisplay).remove();

			// 2. Execute the scene cleanup function to stop the animation loop
			if (cbCleanup_a) {
				cbCleanup_a();
			}

			// 3. Null the reference
			m_objWebGLRenderer = null;
		});

		/**
		* Getter for the underlying THREE.WebGLRenderer object, needed for rendering.
		*/
		this.getThreeRenderer = function() {
			return m_objWebGLRenderer;
		};

		// Update the score display element
		this.updateScore = function() {
			m_objScoreDisplay.text('Score: ' + objScene_a.getScore());
		};

		// Update the status display (This is the method that caused the error)
		this.updateStatus = function(selectedId, objectSpeed) {
			// We update only the dynamic parts here and keep the instructions static
			var currentStatusHtml = m_objStatusDisplay.html();
			var statusText = `Selected: ${selectedId !== null ? 'Cube ' + selectedId : 'None'}<br>Obj Speed: ${objectSpeed.toFixed(2)}`;

			// Find the index of the start of the instructions block (or just re-inject the status text)
			var instructionsStartIndex = currentStatusHtml.indexOf('<div style="font-size: 14px;');
			if (instructionsStartIndex !== -1) {
				m_objStatusDisplay.html(statusText + currentStatusHtml.substring(instructionsStartIndex));
				} else {
					// Fallback if instructions were not found (shouldn't happen)
					m_objStatusDisplay.html(statusText);
				}
			};

			// Handle resizing
			function onWindowResize() {
				if (m_objWebGLRenderer) {
					m_objWebGLRenderer.setSize(window.innerWidth, window.innerHeight);
				}
			}
			window.addEventListener('resize', onWindowResize);


			m_objWebGLRenderer.setSize(window.innerWidth, window.innerHeight);

			// FIX: Ensure 'this' is returned so objRenderer holds the methods
		}

		/**
		* Scene management and animation loop object.
		*/
		function JScene()
		{
			var m_objThis = this;
			var m_arrCameras = [];
			var m_objRenderer;
			var m_objScene;
			var m_isRunning = true;
			var m_intScore = 0; // New: Score tracking

			function initScene()
			{
				m_objScene = new THREE.Scene();
				m_objScene.background = new THREE.Color(0x333333); // Made background slightly lighter for contrast

				// Add lighting for materials other than Basic
				// Increased ambient light to 1.0 for better visibility
				var objAmbientLight = new THREE.AmbientLight(0xffffff, 1.0);
				m_objScene.add(objAmbientLight);

				var objPointLight = new THREE.PointLight(0xffffff, 1, 1000);
				objPointLight.position.set(0, 50, 200);
				m_objScene.add(objPointLight);
			}

			/**
			* The main animation loop using requestAnimationFrame.
			*/
			this.animate = function(cb_a)
			{
				if (m_objRenderer && m_arrCameras.length > 0 && m_isRunning)
				{
					requestAnimationFrame(function()
					{
						m_objThis.animate(cb_a);
					});

					cb_a(); // Execute the update logic

					for (var i = 0; i < m_arrCameras.length; i++)
					{
						// Update camera aspect ratio and projection matrix on resize
						m_arrCameras[i].aspect = window.innerWidth / window.innerHeight;
						m_arrCameras[i].updateProjectionMatrix();

						// FIX: Use the getter on the JRenderer object to get the THREE renderer instance
						m_objRenderer.getThreeRenderer().render(m_objScene, m_arrCameras[i]);
					}
				}
			};

			this.stop = function() {
				m_isRunning = false;
			};

			this.getScene = function()
			{
				return m_objScene;
			};

			this.addCamera = function(objCamera_a)
			{
				m_arrCameras.push(objCamera_a);
			};

			this.addObjects = function(arr_a)
			{
				for (var i = 0; i < arr_a.length; i++)
				{
					if (arr_a[i].add)
					{
						m_objScene.add(arr_a[i].mesh);
					}
				}
			};

			this.removeObjectMesh = function(objMesh_a)
			{
				m_objScene.remove(objMesh_a);
			};

			this.setRenderer = function(objRenderer_a)
			{
				m_objRenderer = objRenderer_a;
			};

			// New: Score methods
			this.getScore = function() {
				return m_intScore;
			};

			this.incrementScore = function() {
				m_intScore++;
			};

			initScene();
		}

		// ====================================================================
		// MAIN EXECUTION LOGIC
		// ====================================================================

		// Load Three.js library before initializing scene elements
		includeScript(URLTHREEJS, function()
		{
			// GLOBAL STATE FOR OBJECT MANIPULATION
			var g_selectedObjectMesh = null;
			var g_originalMaterial = new THREE.MeshPhongMaterial({ color: 0x444444, specular: 0x555555, shininess: 30 }); // Placeholder for resetting material
			var g_selectionMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true }); // Highlight selected object in red wireframe
			var g_objectMoveSpeed = 0.5; // Base speed for object translation

			// GLOBAL RAYCASTING STATE: Moved initialization here where THREE is defined.
			var raycaster = new THREE.Raycaster();
			var mouse = new THREE.Vector2();

			// Global keyboard state and movement speed
			var keyboard = {};
			var moveSpeed = 0.5; // Ship movement speed
			var rotationSpeed = 0.02; // Ship rotation speed

			var objScene = new JScene();

			/**
			* Event handler for key presses. Stores key state in the keyboard object.
			*/
			function onKeyDown(event) {
				// Convert to uppercase to handle both cases easily
				keyboard[event.key.toUpperCase()] = true;

				// --- Object Speed Acceleration (Key 1 / SHIFT+1) ---
				if (event.key === '1') {
					if (event.shiftKey) {
						g_objectMoveSpeed = Math.max(0.1, g_objectMoveSpeed - 0.2); // Decrease, min 0.1
						} else {
							g_objectMoveSpeed = Math.min(5.0, g_objectMoveSpeed + 0.2); // Increase, max 5.0
						}
						// Update status display
						objRenderer.updateStatus(g_selectedObjectMesh ? g_selectedObjectMesh.userData.id : null, g_objectMoveSpeed);
					}

					// --- SHOOT/SELECT (SPACEBAR) ---
					if (event.key === ' ') {
						shootCube();
						// Prevent the page from scrolling when space is pressed
						event.preventDefault();
					}
				}

				/**
				* Event handler for key releases. Updates key state in the keyboard object.
				*/
				function onKeyUp(event) {
					keyboard[event.key.toUpperCase()] = false;
				}

				// Attach keyboard listeners
				document.addEventListener('keydown', onKeyDown, false);
				document.addEventListener('keyup', onKeyUp, false);

				// Define a cleanup function that stops the scene animation
				var sceneCleanup = function() {
					objScene.stop();
					// Removed mouse listener as requested
					document.removeEventListener('keydown', onKeyDown, false);
					document.removeEventListener('keyup', onKeyUp, false);
					removeCubeTouch();
				};

				// Pass the cleanup function and the scene reference to the renderer
				var objRenderer = new JRenderer(sceneCleanup, objScene);

				var objCamera = new JCamera();
				var arrObjects = createObjects();
				var intNextCubeID = 100;

				objScene.setRenderer(objRenderer);
				objScene.addCamera(objCamera);
				objScene.addObjects(arrObjects);

				// Initialize status display
				objRenderer.updateStatus(null, g_objectMoveSpeed);

				// ---- taking cubes by touch: everyone at once ----------------------------------------------
				// Touch events on the 3D canvas, each touch followed by its identifier (as the desktop's windows do):
				// touch a cube and it's yours, glowing in a colour of its own; drag and it follows your finger at its
				// own depth; let go and it stays where you put it. Nobody can take a cube someone else is holding.
				var m_objHeld = {};			// touch identifier: { mesh, material, depth }
				var m_arrTouchColours = [0xffd700, 0x00e5ff, 0xff4fd8, 0x7cff4f, 0xff8c1a, 0xb388ff, 0xff5252, 0xffffff];
				var m_intTouchColour = 0;
				var m_objTouchCanvas = objRenderer.getThreeRenderer().domElement;

				function touchToScreen(objTouch_a)
				{
					var objRect = m_objTouchCanvas.getBoundingClientRect();

					return new THREE.Vector2(((objTouch_a.clientX - objRect.left) / objRect.width) * 2 - 1, -((objTouch_a.clientY - objRect.top) / objRect.height) * 2 + 1);
				}

				function isHeld(objMesh_a)
				{
					var blnResult = false;
					var strID = '';

					for (strID in m_objHeld)
					{
						if (m_objHeld.hasOwnProperty(strID) && (m_objHeld[strID].mesh === objMesh_a))
						{
							blnResult = true;
						}
					}

					return blnResult;
				}

				function cubeMeshes()
				{
					var arrResult = [];
					var intI = 0;

					for (intI = 0; intI < arrObjects.length; intI++)
					{
						arrResult.push(arrObjects[intI].mesh);
					}

					return arrResult;
				}

				function onCubeTouchStart(objEvent_a)
				{
					var intT = 0;
					var intH = 0;
					var objTouch = null;
					var arrHits = null;
					var objMesh = null;

					for (intT = 0; intT < objEvent_a.changedTouches.length; intT++)
					{
						objTouch = objEvent_a.changedTouches[intT];
						raycaster.setFromCamera(touchToScreen(objTouch), objCamera);
						arrHits = raycaster.intersectObjects(cubeMeshes(), false);
						objMesh = null;
						for (intH = 0; (intH < arrHits.length) && (objMesh === null); intH++)
						{
							if (!isHeld(arrHits[intH].object) && (arrHits[intH].object !== g_selectedObjectMesh))
							{
								objMesh = arrHits[intH].object;
							}
						}
						if (objMesh !== null)
						{
							m_objHeld[objTouch.identifier] = { mesh: objMesh, material: objMesh.material, depth: objMesh.getWorldPosition(new THREE.Vector3()).project(objCamera).z };
							objMesh.material = new THREE.MeshBasicMaterial({ color: m_arrTouchColours[m_intTouchColour % m_arrTouchColours.length], wireframe: true });
							m_intTouchColour++;
						}
					}
					objEvent_a.preventDefault();
				}

				function onCubeTouchMove(objEvent_a)
				{
					var intT = 0;
					var objTouch = null;
					var objHeld = null;
					var objScreen = null;
					var objPoint = null;

					for (intT = 0; intT < objEvent_a.changedTouches.length; intT++)
					{
						objTouch = objEvent_a.changedTouches[intT];
						objHeld = m_objHeld[objTouch.identifier];
						if (objHeld)
						{
							// the finger's point at the cube's depth, into the (slowly turning) scene's own coordinates
							objScreen = touchToScreen(objTouch);
							objPoint = new THREE.Vector3(objScreen.x, objScreen.y, objHeld.depth).unproject(objCamera);
							objHeld.mesh.parent.worldToLocal(objPoint);
							objHeld.mesh.position.copy(objPoint);
						}
					}
					objEvent_a.preventDefault();
				}

				function onCubeTouchEnd(objEvent_a)
				{
					var intT = 0;
					var objTouch = null;
					var objHeld = null;

					for (intT = 0; intT < objEvent_a.changedTouches.length; intT++)
					{
						objTouch = objEvent_a.changedTouches[intT];
						objHeld = m_objHeld[objTouch.identifier];
						if (objHeld)
						{
							objHeld.mesh.material.dispose();
							objHeld.mesh.material = objHeld.material;
							delete m_objHeld[objTouch.identifier];
						}
					}
					objEvent_a.preventDefault();
				}

				function removeCubeTouch()
				{
					m_objTouchCanvas.removeEventListener('touchstart', onCubeTouchStart);
					m_objTouchCanvas.removeEventListener('touchmove', onCubeTouchMove);
					m_objTouchCanvas.removeEventListener('touchend', onCubeTouchEnd);
					m_objTouchCanvas.removeEventListener('touchcancel', onCubeTouchEnd);
				}

				m_objTouchCanvas.style.touchAction = 'none';
				m_objTouchCanvas.addEventListener('touchstart', onCubeTouchStart, { passive: false });
				m_objTouchCanvas.addEventListener('touchmove', onCubeTouchMove, { passive: false });
				m_objTouchCanvas.addEventListener('touchend', onCubeTouchEnd, { passive: false });
				m_objTouchCanvas.addEventListener('touchcancel', onCubeTouchEnd, { passive: false });
				// ---- end of taking cubes by touch -------------------------------------------------------------

				/**
				* Handles the raycasting and cube destruction/selection logic.
				* Triggered by the SPACEBAR.
				*/
				function shootCube()
				{
					// The crosshair is always at the center of the screen (0, 0 in normalized device coordinates)
					mouse.x = 0;
					mouse.y = 0;

					raycaster.setFromCamera(mouse, objCamera);

					// Only check intersection against the meshes currently in the scene
					var intersects = raycaster.intersectObjects(objScene.getScene().children);

					if (intersects.length > 0)
					{
						var hitObject = intersects[0].object;

						// If the currently selected object is 'hit' (spacebar pressed) again, we destroy/replace it.
						if (g_selectedObjectMesh === hitObject) {

							// --- DESTRUCTION/REPLACEMENT LOGIC ---

							var hitIndex = arrObjects.findIndex(obj => obj.mesh.userData.id === hitObject.userData.id);

							if (hitIndex !== -1) {
								// 1. Remove from scene and array
								objScene.removeObjectMesh(hitObject);
								arrObjects.splice(hitIndex, 1);

								// 2. Clear selection
								g_selectedObjectMesh = null;

								// 3. Update score and display
								objScene.incrementScore();
								objRenderer.updateScore();
								objRenderer.updateStatus(null, g_objectMoveSpeed);

								// 4. Spawn a replacement cube
								var newCube = createSingleCube(intNextCubeID);
								intNextCubeID++;
								arrObjects.push(newCube);
								objScene.addObjects([newCube]);
							}
							} else {
								// --- SELECTION LOGIC ---

								// 1. Deselect previous object (restore its original material)
								if (g_selectedObjectMesh) {
									g_selectedObjectMesh.material = g_originalMaterial;
								}

								// 2. Select new object (highlight it)
								g_selectedObjectMesh = hitObject;

								// Cache the original material before replacing it
								g_originalMaterial = g_selectedObjectMesh.material;
								g_selectedObjectMesh.material = g_selectionMaterial;

								// 3. Update status display
								objRenderer.updateStatus(g_selectedObjectMesh.userData.id, g_objectMoveSpeed);
							}
							} else {
								// Hit nothing, deselect current object
								if (g_selectedObjectMesh) {
									g_selectedObjectMesh.material = g_originalMaterial;
									g_selectedObjectMesh = null;
									objRenderer.updateStatus(null, g_objectMoveSpeed);
								}
							}
						}

						objScene.animate(function()
						{
							// === CAMERA MOVEMENT (6DOF: W/S/A/D + ARROW KEYS for Strafe/Roll) ===

							// W/S: Forward/Backward Movement (Local Z-axis translation)
							if (keyboard['W']) {
								objCamera.translateZ(-moveSpeed); // Forward
							}
							if (keyboard['S']) {
								objCamera.translateZ(moveSpeed); // Backward
							}

							// A/D: Strafe Left/Right Movement (Local X-axis translation - Screen fixed horizontal movement)
							if (keyboard['A']) {
								objCamera.translateX(-moveSpeed); // Strafe Left
							}
							if (keyboard['D']) {
								objCamera.translateX(moveSpeed); // Strafe Right
							}

							// ARROWUP/ARROWDOWN: Vertical Strafe Up/Down Movement (Local Y-axis translation)
							if (keyboard['ARROWUP']) {
								objCamera.translateY(moveSpeed); // Strafe Up (Moved from E)
							}
							if (keyboard['ARROWDOWN']) {
								objCamera.translateY(-moveSpeed); // Strafe Down (Moved from Q)
							}

							// ARROWLEFT/ARROWRIGHT: Camera Roll (Z-Rotation)
							if (keyboard['ARROWLEFT']) {
								// Rotate counter-clockwise (Roll around the Z axis) (Moved from ,)
								objCamera.rotation.z += rotationSpeed;
							}
							if (keyboard['ARROWRIGHT']) {
								// Rotate clockwise (Roll around the Z axis) (Moved from .)
								objCamera.rotation.z -= rotationSpeed;
							}
							// =======================================================

							// === SELECTED CUBE MANIPULATION LOGIC (New Key Bindings) ===
							if (g_selectedObjectMesh) {

								// Determine object movement speed based on modifier keys
								var currentObjectSpeed = g_objectMoveSpeed;
								if (keyboard['CONTROL']) {
									currentObjectSpeed *= 20; // CTRL for much faster
									} else if (keyboard['SHIFT']) {
										currentObjectSpeed *= 5;  // SHIFT for faster
									}

									// Object Rotation Speed (Constant)
									var objectRotationSpeed = 0.05;

									// 1. Translation (IJKL for X/Y, G/H for Z)

									// Y-axis (Up/Down)
									if (keyboard['I']) { // Up (Replaced ARROWUP)
									g_selectedObjectMesh.position.y += currentObjectSpeed;
								}
								if (keyboard['K']) { // Down (Replaced ARROWDOWN)
								g_selectedObjectMesh.position.y -= currentObjectSpeed;
							}

							// X-axis (Left/Right)
							if (keyboard['J']) { // Left (Replaced ARROWLEFT)
							g_selectedObjectMesh.position.x -= currentObjectSpeed;
						}
						if (keyboard['L']) { // Right (Replaced ARROWRIGHT)
						g_selectedObjectMesh.position.x += currentObjectSpeed;
					}

					// Z-axis (Forward/Backward)
					if (keyboard['G']) { // Forward (Replaced SPACE)
					g_selectedObjectMesh.position.z -= currentObjectSpeed;
				}
				if (keyboard['H']) { // Backward (Replaced Z) - Using H to replace Z
				g_selectedObjectMesh.position.z += currentObjectSpeed;
			}

			// 2. Rotation (T/Y for Pitch, F/V for Yaw, O/P for Roll)

			// Pitch (X-rotation)
			if (keyboard['T']) { // Up (Replaced I)
			g_selectedObjectMesh.rotation.x += objectRotationSpeed;
		}
		if (keyboard['Y']) { // Down (Replaced K)
		g_selectedObjectMesh.rotation.x -= objectRotationSpeed;
	}

	// Yaw (Y-rotation)
	if (keyboard['F']) { // Left (Replaced J)
	g_selectedObjectMesh.rotation.y += objectRotationSpeed;
}
if (keyboard['V']) { // Right (Replaced L) - Using V
g_selectedObjectMesh.rotation.y -= objectRotationSpeed;
}

// Roll (Z-rotation) - Keep O/P
if (keyboard['O']) {
g_selectedObjectMesh.rotation.z += objectRotationSpeed;
}
if (keyboard['P']) {
g_selectedObjectMesh.rotation.z -= objectRotationSpeed;
}

// 3. Reset Position (R) - Keep R
if (keyboard['R']) {
g_selectedObjectMesh.position.copy(g_selectedObjectMesh.userData.originalPosition);
g_selectedObjectMesh.rotation.set(0, 0, 0); // Also reset rotation
keyboard['R'] = false; // Prevent continuous reset
}

}
// =======================================================

// animate the objects (rotation) - only rotate if not selected
for (var i = 0; i < arrObjects.length; i++)
{
if ((arrObjects[i].mesh !== g_selectedObjectMesh) && !isHeld(arrObjects[i].mesh)) {
// Regular, predictable rotation
arrObjects[i].mesh.rotation.x += 0.01;
arrObjects[i].mesh.rotation.y += 0.01;

// Add subtle random 'jiggle' to some cubes
if (Math.random() < 0.01)
{
	arrObjects[i].mesh.rotation.x += Math.random() * 0.05 - 0.025;
	arrObjects[i].mesh.rotation.y += Math.random() * 0.05 - 0.025;
}
}
}

// Animate the entire scene (slow rotation around Y-axis) - Keep this for background movement
objScene.getScene().rotation.y += 0.005;
});
});
}

// This is the immediate execution call, typical of the "cyborgshell" style.
main();