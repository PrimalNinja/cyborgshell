// YouTubePlayerForm - one YouTube video filling its own window (move it, resize it, open several), opened from the
// YouTube library with parameters { videoid, description }
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License
function YouTubePlayerForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_strVideo = /^[A-Za-z0-9_-]{11}$/.test(String(m_objParameters.videoid || '')) ? String(m_objParameters.videoid) : '';

	function getBody()
	{
		return api.element('#' + m_strFormID, '.ge-formbody');
	}

	this.Form_getWindowSize = function()
	{
		var intScreenWidth = window.innerWidth || 1024;
		var intScreenHeight = window.innerHeight || 768;
		var intWidth = Math.round(Math.min(intScreenWidth * 0.6, (intScreenHeight * 0.7 - 56) * 16 / 9, 1280));

		return { width: intWidth, height: Math.round(intWidth * 9 / 16) + 56 };
	};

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
		// stop it playing as the window goes
		getBody().html('');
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
		if (m_strVideo.length > 0)
		{
			getBody().css({ 'padding': '0', 'overflow': 'hidden', 'background': '#000' }).html('<iframe class="ge-ytplayerframe" title="' + String(m_objParameters.description || 'YouTube video').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" ' +
				'src="https://www.youtube.com/embed/' + m_strVideo + '?autoplay=1&playsinline=1&rel=0" style="display: block; width: 100%; height: 100%; border: 0;" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>');
		}
		else
		{
			getBody().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">No video to play</div>');
		}
	};

	this.Form_onResize = function(intWidth_a, intHeight_a)
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}
