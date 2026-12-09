function TaskerForm(strFormID_a, objAPI_a, objParameters_a) 
{ 
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;
	
	// helpers
	
	// rendering
	function populateForm()
	{
		var objFormBody = api.element('#' + m_strFormID, '.ge-formbody');
		
		// Create main layout container
		var strHTML = '<div style="display: flex; width: 100%; height: 100%; background: transparent;">';
		
		// LEFT: File lister (20%)
		strHTML += '<div style="width: 20%; height: 100%; border-right: 1px solid yellow; padding: 10px; overflow-y: auto;">';
		strHTML += '<div style="color: yellow; font-family: monospace; font-size: 14px; margin-bottom: 10px; font-weight: bold;">Files</div>';
		strHTML += '<div id="tasker-file-list" style="font-family: monospace; font-size: 12px; color: #ccc;">';
		strHTML += '<div style="padding: 5px; cursor: pointer;" class="tasker-file-item ge-taskerfile">example1.txt</div>';
		strHTML += '<div style="padding: 5px; cursor: pointer;" class="tasker-file-item ge-taskerfile">example2.js</div>';
		strHTML += '<div style="padding: 5px; cursor: pointer;" class="tasker-file-item ge-taskerfile">data.csv</div>';
		strHTML += '</div>';
		strHTML += '</div>';
		
		// RIGHT: 16 Drop boxes (80%)
		strHTML += '<div style="width: 80%; height: 100%; padding: 10px; overflow-y: auto;">';
		strHTML += '<div style="display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(4, 1fr); gap: 10px; height: 100%;">';
		
		// Create 16 drop boxes
		for (var i = 1; i <= 16; i++) {
			strHTML += '<div class="tasker-dropbox ge-taskerbox" data-box-id="' + i + '" style="';
			strHTML += 'border: 2px dashed rgba(255, 215, 0, 0.3); ';
			strHTML += 'border-radius: 8px; ';
			strHTML += 'background: rgba(0, 0, 0, 0.2); ';
			strHTML += 'display: flex; ';
			strHTML += 'flex-direction: column; ';
			strHTML += 'align-items: center; ';
			strHTML += 'justify-content: center; ';
			strHTML += 'color: rgba(255, 215, 0, 0.5); ';
			strHTML += 'font-family: monospace; ';
			strHTML += 'font-size: 12px; ';
			strHTML += 'transition: all 0.2s; ';
			strHTML += 'cursor: pointer; ';
			strHTML += 'position: relative; ';
			strHTML += 'overflow: hidden;';
			strHTML += '">';
			strHTML += '<div style="font-size: 24px; margin-bottom: 5px;">📦</div>';
			strHTML += '<div>Drop Box ' + i + '</div>';
			strHTML += '<div style="font-size: 10px; margin-top: 5px; opacity: 0.5;">Empty</div>';
			strHTML += '</div>';
		}
		
		strHTML += '</div>'; // close grid
		strHTML += '</div>'; // close right panel
		strHTML += '</div>'; // close main container
		
		objFormBody.html(strHTML);
		
		// Bind events
		bindDropBoxes();
		bindFileList();
	}
	
	function bindDropBoxes()
	{
		api.element('#' + m_strFormID, '.ge-taskerbox').on('mouseenter', function() {
			api.element(this).css({
				'border-color': 'rgba(255, 215, 0, 0.8)',
				'background': 'rgba(255, 215, 0, 0.1)',
				'transform': 'scale(1.02)'
			});
		});
		
		api.element('#' + m_strFormID, '.ge-taskerbox').on('mouseleave', function() {
			api.element(this).css({
				'border-color': 'rgba(255, 215, 0, 0.3)',
				'background': 'rgba(0, 0, 0, 0.2)',
				'transform': 'scale(1)'
			});
		});
		
		api.element('#' + m_strFormID, '.ge-taskerbox').on('click', function() {
			var intBoxID = api.element(this).attr('data-box-id');
			console.log('Drop box ' + intBoxID + ' clicked');
			// TODO: Configure orchestration for this box
		});
	}
	
	function bindFileList()
	{
		api.element('#' + m_strFormID, '.ge-taskerfile').on('mouseenter', function() {
			api.element(this).css({
				'background': 'rgba(255, 215, 0, 0.2)',
				'color': 'yellow'
			});
		});
		
		api.element('#' + m_strFormID, '.ge-taskerfile').on('mouseleave', function() {
			api.element(this).css({
				'background': 'transparent',
				'color': '#ccc'
			});
		});
		
		api.element('#' + m_strFormID, '.ge-taskerfile').on('click', function() {
			var strFileName = api.element(this).text();
			console.log('File clicked: ' + strFileName);
			// TODO: Load file or show file actions
		});
	}
	
	// form events
	
	this.Form_allowMultipleInstances = function()
	{
		return false; // Only one TaskerForm at a time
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
		// Cleanup if needed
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
		// Resize form to 80% of screen, positioned at 10%, 10%
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();
		
		var intFormWidth = Math.floor(intScreenWidth * 0.96);
		var intFormHeight = Math.floor(intScreenHeight * 0.9);
		var intFormLeft = Math.floor(intScreenWidth * 0.02);
		var intFormTop = Math.floor(intScreenHeight * 0.02);
		
		var objForm = api.element('#' + m_strFormID);
		objForm.css({
			'width': intFormWidth + 'px',
			'height': intFormHeight + 'px',
			'left': intFormLeft + 'px',
			'top': intFormTop + 'px'
		});
		
		populateForm();
	};
	
	this.Form_onResize = function (intWidth_a, intHeight_a)
	{
		// Handle resize if needed
	};
	
	this.FormTitle_onClick = function()
	{
	};
}