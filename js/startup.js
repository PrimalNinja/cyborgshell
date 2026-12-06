$(document).ready(function() 
{
	var objCS = new cyborgShell('#ge-clicontainer', '#ge-clicommand', '#ge-clioutput', true);
	objCS.reset();

	$(window).resize(function() 
	{
		objCS.onResize();
	});

	// Also trigger the event on page load
	$(window).trigger('resize');

	// copy on select, as a terminal does - but only in the shell's own output: anywhere else (the text editor, a
	// form's fields, another window) selecting text to paste over must not replace what was copied
	document.addEventListener('mouseup', function() 
	{
		var objSelection = window.getSelection();
		var strText = objSelection ? objSelection.toString() : '';
		var objNode = (objSelection && objSelection.anchorNode) ? objSelection.anchorNode : null;
		var objElement = (objNode && (objNode.nodeType === 3)) ? objNode.parentNode : objNode;
		var objActive = document.activeElement;
		var blnEditing = objActive && ((objActive.tagName === 'TEXTAREA') || (objActive.tagName === 'INPUT') || objActive.isContentEditable);

		if ((strText !== '') && !blnEditing && objElement && objElement.closest && objElement.closest('#ge-clioutput') && navigator.clipboard)
		{
			navigator.clipboard.writeText(strText);
		}
	});
});