// js/dialogs.js
// In-page dialogs for the designer's forms: alert, confirm and prompt as a modal over the page, with callbacks.
// The browser's own dialogs are blocked in some hosts (a published artifact's frame) and look wrong inside
// CyborgDesktop, so the hosts expose these as api.dialogAlert / api.dialogConfirm / api.dialogPrompt.
// (c) 2026 Cyborg Unicorn Pty Ltd.

function dialogs(cbElement_a)
{
	var m_objThis = this;
	var element = cbElement_a;
	var m_intCounter = 0;

	// ============================================================
	// PRIVATE
	// ============================================================

	function htmlEncode(strValue_a)
	{
		return String(strValue_a === undefined || strValue_a === null ? '' : strValue_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>');
	}

	function isFunction(fn_a)
	{
		return typeof fn_a === 'function';
	}

	// strKind_a: alert | confirm | prompt; cb_a(varResult) - true/false for confirm, string or null for prompt
	function show(strKind_a, strMessage_a, strDefault_a, cb_a)
	{
		var strID = '';
		var strHTML = '';
		var objDialog = null;

		m_intCounter++;
		strID = 'ge-dialog-' + m_intCounter;

		strHTML += '<div class="gs-dialog-overlay" id="' + strID + '">';
		strHTML += '<div class="gs-dialog" role="dialog">';
		strHTML += '<div class="gs-dialog-message">' + htmlEncode(strMessage_a) + '</div>';

		if (strKind_a === 'prompt')
		{
			strHTML += '<input type="text" class="form-control ge-dialog-input" value="' + htmlEncode(strDefault_a) + '" />';
		}

		strHTML += '<div class="gs-dialog-buttons">';

		if (strKind_a !== 'alert')
		{
			strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn ge-dialog-cancel">Cancel</button>';
		}

		strHTML += '<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn gs-dialog-ok ge-dialog-ok">OK</button>';
		strHTML += '</div></div></div>';

		element('body').append(strHTML);
		objDialog = element('#' + strID);

		function finish(varResult_a)
		{
			objDialog.remove();

			if (isFunction(cb_a))
			{
				cb_a(varResult_a);
			}
		}

		objDialog.find('.ge-dialog-ok').on('click', function()
		{
			if (strKind_a === 'prompt')
			{
				finish(String(objDialog.find('.ge-dialog-input').val() || ''));
			}
			else if (strKind_a === 'confirm')
			{
				finish(true);
			}
			else
			{
				finish(undefined);
			}
		});

		objDialog.find('.ge-dialog-cancel').on('click', function()
		{
			finish((strKind_a === 'prompt') ? null : false);
		});

		objDialog.on('keydown', function(objEvent_a)
		{
			if (objEvent_a.key === 'Escape')
			{
				objEvent_a.stopPropagation();
				objDialog.find('.ge-dialog-cancel, .ge-dialog-ok').last().trigger('click');
			}
			else if ((objEvent_a.key === 'Enter') && (strKind_a === 'prompt'))
			{
				objEvent_a.preventDefault();
				objDialog.find('.ge-dialog-ok').trigger('click');
			}
		});

		if (strKind_a === 'prompt')
		{
			objDialog.find('.ge-dialog-input').trigger('focus').select();
		}
		else
		{
			objDialog.find('.ge-dialog-ok').trigger('focus');
		}
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.alert = function(strMessage_a, cb_a)
	{
		show('alert', strMessage_a, '', cb_a);
	};

	// cb_a(blnYes)
	this.confirm = function(strMessage_a, cb_a)
	{
		show('confirm', strMessage_a, '', cb_a);
	};

	// cb_a(strValue or null when cancelled)
	this.prompt = function(strMessage_a, strDefault_a, cb_a)
	{
		show('prompt', strMessage_a, strDefault_a, cb_a);
	};
}
