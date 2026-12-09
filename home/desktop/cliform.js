function CLIForm(strFormID_a, objAPI_a, objParameters_a) 
{ 
	var m_objThis = this;

	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a;

    var m_objOriginalCLI = null;
    var m_strOriginalCLIID = objParameters_a.originalCLIID || "ge-clicontainer";

	// helpers
	
	// rendering
	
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
        // Restore CLI to original state BEFORE form closes
        if (m_objOriginalCLI) 
		{
            m_objOriginalCLI.css({
                'position': '',
                'width': '',
                'height': '',
                'border': ''
            });
            
            m_objOriginalCLI.find('.ge-clicommand').css({
                'background-color': 'blue',
                'color': 'yellow'
            });
			
            // Put CLI back in desktop
            api.element('#ge-clidesktop').append(m_objOriginalCLI);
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
        // Move CLI into this form
        m_objOriginalCLI = api.element('#' + m_strOriginalCLIID);
        
        if (m_objOriginalCLI.length > 0) 
		{
            var objFormBody = api.element('#' + m_strFormID, '.ge-formbody');
            
            // Style CLI for window integration
            m_objOriginalCLI.css({
                'position': 'relative',
                'width': '100%',
                'height': '100%',
                'border': 'none'
            });
            
            m_objOriginalCLI.find('.ge-clicontent').css({
                'background-color': 'transparent',
                'color': 'yellow'
            });

            m_objOriginalCLI.find('.ge-clicommand').css({
                'background-color': 'transparent',
                'color': 'yellow'
            });
            
			// m_objOriginalCLI.off('click').on('click', function(objEvent_a)
			// {
				// m_objOriginalCLI.focus();
			// });
            
            objFormBody.append(m_objOriginalCLI);
        }
	};

	this.Form_onResize = function (intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
