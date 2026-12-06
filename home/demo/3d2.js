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
	* Creates an array of 100 randomized 3D cube objects.
	*/
	function createObjects()
	{
		var arrObjects = [];

		// create objects
		for (var i = 0; i < 100; i++)
		{
			var geometry = new THREE.BoxGeometry(1, 1, 1);

			// Using MeshPhongMaterial for realistic lighting and shading
			var material = new THREE.MeshPhongMaterial({
				color: getRandomColor(),
				specular: 0x555555,
				shininess: 30
			});

			var objCube = new THREE.Mesh(geometry, material);

			// Position cubes randomly in a 200x200x200 box
			objCube.position.x = Math.random() * 200 - 100;
			objCube.position.y = Math.random() * 200 - 100;
			objCube.position.z = Math.random() * 200 - 100;

			// Scale them randomly for variety
			var scale = Math.random() * 5 + 1;
			objCube.scale.set(scale, scale, scale);

			var obj = {
				id: i,
				tag: 'cube',
				mesh: objCube,
				add: true,
				discard: false
			};

			arrObjects.push(obj);
		}

		return arrObjects;
	}

	/**
	* Camera management object.
	*/
	function JCamera()
	{
		var objCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
		objCamera.position.z = 100; // move the camera back a bit
		return objCamera;
	}

	/**
	* Renderer setup and management object.
	* @param {function} [cbCleanup_a] - Optional callback to run when the renderer is closed.
	*/
	function JRenderer(cbCleanup_a)
	{
		var m_objCloseButton;
		var m_objWebGLRenderer;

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

		// add the "X" button to body (for exiting the immersive view)
		m_objCloseButton = $('<div class="close-button" style="position: fixed; top: 10px; right: 10px; font-size: 24px; color: white; background: rgba(0,0,0,0.5); padding: 8px 14px; border-radius: 8px; cursor: pointer; z-index: 100;">X</div>');
		$('body').append(m_objCloseButton);

		m_objCloseButton.click(function()
		{
			// 1. Remove the elements first (fixed crash)
			$(m_objWebGLRenderer.domElement).remove();
			$(m_objCloseButton).remove();

			// 2. Execute the scene cleanup function to stop the animation loop
			if (cbCleanup_a) {
				cbCleanup_a();
			}

			// 3. Null the reference
			m_objWebGLRenderer = null;
		});

		// Handle resizing
		function onWindowResize() {
			if (m_objWebGLRenderer) {
				m_objWebGLRenderer.setSize(window.innerWidth, window.innerHeight);
			}
		}
		window.addEventListener('resize', onWindowResize);


		m_objWebGLRenderer.setSize(window.innerWidth, window.innerHeight);

		return m_objWebGLRenderer;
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

		function initScene()
		{
			m_objScene = new THREE.Scene();
			m_objScene.background = new THREE.Color(0x1a1a2e); // Dark blue background

			// Add lighting for materials other than Basic
			var objAmbientLight = new THREE.AmbientLight(0xffffff, 0.5);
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

					m_objRenderer.render(m_objScene, m_arrCameras[i]);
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

		this.removeObjects = function(arr_a)
		{
			for (var i = 0; i < arr_a.length; i++)
			{
				if (arr_a[i].discard)
				{
					m_objScene.remove(arr_a[i].mesh);
				}
			}
		};

		this.setRenderer = function(objRenderer_a)
		{
			m_objRenderer = objRenderer_a;
		};

		initScene();
	}

	// ====================================================================
	// MAIN EXECUTION LOGIC
	// ====================================================================

	// Load Three.js library before initializing scene elements
	includeScript(URLTHREEJS, function()
	{
		var objScene = new JScene();

		// Define a cleanup function that stops the scene animation
		var sceneCleanup = function() {
			objScene.stop();
		};

		// Pass the cleanup function to the renderer so it can stop the animation on 'X' click
		var objRenderer = new JRenderer(sceneCleanup);

		var objCamera = new JCamera();
		var arrObjects = createObjects();

		objScene.setRenderer(objRenderer);
		objScene.addCamera(objCamera);
		objScene.addObjects(arrObjects);

		// animation variables for camera movement
		var intCameraZ = 100;
		var intCameraDirection = -1; // -1 means moving inward, 1 means moving outward

		objScene.animate(function()
		{
			// animate the objects (rotation)
			for (var i = 0; i < arrObjects.length; i++)
			{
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

			// Animate the entire scene (slow rotation around Y-axis)
			objScene.getScene().rotation.y += 0.005;

			// Animate the camera (moving back and forth)
			intCameraZ += intCameraDirection * 0.1;

			if (intCameraZ < 50 || intCameraZ > 150)
			{
				intCameraDirection *= -1;
			}

			objCamera.position.z = intCameraZ;
		});
	});
}

// This is the immediate execution call, typical of the "cyborgshell" style.
main();