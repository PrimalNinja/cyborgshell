// CyborgWiki v20250708 - the wiki renderer: wiki syntax (headings, bold, code, rules, links, images, lists, tables,
// placeholders) to HTML. CyborgShell's copy, one of its libraries (js/): the formRenderer's wiki datatype and the
// desktop's Wiki form draw with it; internal links carry data-wiki for hosts that open pages themselves.
// (c) 2025 Cyborg Unicorn Pty Ltd.
// This software is released under MIT License.

// one stretch of wiki text (all of one direction) to HTML
function cyborgWikiSegmentToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a) 
{
	var intI;
	
	// Extract code blocks first to protect them from processing
	var arrCodeBlocks = [];
	var intCodeCounter = 0;
	var strResult = strWiki_a.replace(/<code>([\s\S]*?)<\/code>/gi, function(strMatch_a, strCode_a) 
	{
		var strPlaceholder = '~CODE_' + intCodeCounter + '~';
		arrCodeBlocks.push(strCode_a);
		intCodeCounter++;
		return strPlaceholder;
	});

	// Replace placeholders
	if (arrPlaceholders_a) 
	{
		for (intI = 0; intI < arrPlaceholders_a.length; intI++) 
		{
			var objPlaceholder = arrPlaceholders_a[intI];

			// Use a case-insensitive global match for placeholder text
			var regex = new RegExp(objPlaceholder.placeholder.toUpperCase(), 'g');
			strResult = strResult.replace(regex, objPlaceholder.value);
		}
	}

	strResult = strResult.replace(/\r/g, '');

	// Headings (match from largest to smallest to prevent partial replaces)
	// Note the order: === first, then ==, then =
	strResult = strResult.replace(/====(.*?)====/g, '<span class="gscw-subsubheading gecw-subsubheading">$1</span>');
	strResult = strResult.replace(/===(.*?)===/g, '<span class="gscw-subsubheading gecw-subsubheading">$1</span>');
	strResult = strResult.replace(/==(.*?)==/g, '<span class="gscw-subheading gecw-subheading">$1</span>');
	strResult = strResult.replace(/=(.*?)=/g, '<span class="gscw-heading gecw-heading">$1</span>');

	// Bold text
	strResult = strResult.replace(/'''(.*?)'''/g, '<span class="gscw-bold gecw-bold">$1</span>');
	
	// Horizontal Rule
	strResult = strResult.replace(/- - - -/g, '<hr class="gscw-hr">');

	// Internal Images: a file of the space. With an image URL given it is fetched from there; without one the host
	// reads the file itself (data-image names it) and sets src - the desktop's Wiki, where nothing is fetched by URL
	strResult = strResult.replace(/\[\[Image:(.*?)\|(.*?)\]\]/g, function(strMatch_a, strFile_a, strCaption_a)
	{
		return '<img class="gscw-image gecw-image" data-image="' + strFile_a + '"' + ((strInternalImageURL_a.length > 0) ? ' src="' + strInternalImageURL_a + strFile_a + '"' : '') + ' alt="' + strCaption_a + '"/>';
	});

	// External Images: nothing is fetched from outside - a link out, opened in a new tab if wanted
	strResult = strResult.replace(/\[Image:(http[s]?:\/\/.*?)\|(.*?)\]/g, '<a class="gscw-link" href="$1" target="_blank">$2</a>');

	// Internal Links
	//strResult = strResult.replace(/\[\[(.*?)\|(.*?)\]\]/g, '<span class="gscw-internallink gecw-internallink" wiki="$1" title="$2">$2</span>');
	// (data-wiki carries the page name, so a host with no page URL - the desktop's Wiki form - can take the click itself)
	strResult = strResult.replace(/\[\[(.*?)\|(.*?)\]\]/g, '<a class="gscw-internallink gecw-internallink" data-wiki="$1" href="' + strInternalPageURL_a + '$1&title=$2">$2</a>');

	// External Links
	strResult = strResult.replace(/\[(http[s]?:\/\/(.*?))\|(.*?)\]/g, '<a class="gscw-link" href="$1" target="_blank">$3</a>');

	strResult = strResult.replace(/\{\|\s*/g, '<table class="gscw-table gecw-table"><tr>');
	strResult = strResult.replace(/\|-\s*/g, '</tr><tr>');
	strResult = strResult.replace(/\!\!/g, '</th><th>');
	strResult = strResult.replace(/\! /g, '<th>');
	strResult = strResult.replace(/\|\}\s*/g, '</tr></table>');
	strResult = strResult.replace(/\|\|/g, '</td><td>');
	strResult = strResult.replace(/\| /g, '<td>');

	// Handle lists by parsing line by line
	var arrLines = strResult.split('\n');
	var arrNewLines = [];
	var strListHtml = '';
	var strListType = null;

	for (intI = 0; intI < arrLines.length; intI++) 
	{
		var strLine = arrLines[intI];

		// Check for unordered list item
		if (strLine.match(/^\*/)) 
		{
			if (strListType !== 'ul') 
			{
				// Close previous list block if needed
				if (strListType) 
				{
					arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				}

				// Start a new UL
				strListHtml = '<ul class="gscw-list">';
				strListType = 'ul';
			}

			// Append list item
			strListHtml += '<li>' + strLine.replace(/^\*/, '').trim() + '</li>';
		}
		// Check for ordered list item
		else if (strLine.match(/^#/)) 
		{
			if (strListType !== 'ol') 
			{
				// Close previous list block if there is one
				if (strListType) 
				{
					arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				}

				// Start a new OL
				strListHtml = '<ol class="gscw-list">';
				strListType = 'ol';
			}
			
			// Append list item
			strListHtml += '<li>' + strLine.replace(/^#/, '').trim() + '</li>';
		}
		// Not a list line
		else 
		{
			// If we were in a list, close it
			if (strListType) 
			{
				arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
				strListType = null;
				strListHtml = '';
			}

			// Push the current line as normal content
			if (strLine.match(/<(h[1-3]|span|a|img).*?>/)) 
			{
				arrNewLines.push(strLine);
			} 
			else 
			{
				arrNewLines.push(strLine);
			}
		}
	}

	// If still in a list, close out the list
	if (strListType) 
	{
		arrNewLines.push(strListHtml + (strListType === 'ol' ? '</ol>' : '</ul>'));
	}

	// Rejoin processed lines
	strResult = arrNewLines.join('<br>');

	// Restore code blocks (this replaces the old inline code block handling)
// Restore code blocks (this replaces the old inline code block handling)
	for (intI = 0; intI < arrCodeBlocks.length; intI++) 
	{
		// HTML escape the code content
		var strEscapedCode = arrCodeBlocks[intI].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		
		strResult = strResult.replace('~CODE_' + intI + '~', '<pre class="gscw-code">' + strEscapedCode + '</pre>');
	}

	return strResult;
}

// wiki text to HTML. A change of direction is a control on a line of its own - like the rule (- - - -), but not a
// rule:
//   - - rtl - -     what follows is laid right to left, as the shell lays its right-to-left output (its rtlo class:
//                   every character right to left; text written for the shell's display reads as it does there)
//   - - ltr - -     back to left to right
// Each stretch after a control is a div of its own, so a page may carry several languages, a heading in one and the
// text in another. Text with no control in it is drawn exactly as before.
function cyborgWikiToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a)
{
	var arrParts = String(strWiki_a).split(/^[ \t]*- - (rtl|ltr) - -[ \t]*$/m);
	var strResult = '';
	var strPart = '';
	var intI = 0;

	if (arrParts.length === 1)
	{
		strResult = cyborgWikiSegmentToHtml(strWiki_a, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a);
	}
	else
	{
		// [text before the first control, direction, text, direction, text ...]
		strPart = arrParts[0].replace(/^\n+|\n+$/g, '');
		if (strPart.length > 0)
		{
			strResult += cyborgWikiSegmentToHtml(strPart, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a);
		}
		for (intI = 1; intI < arrParts.length; intI += 2)
		{
			strPart = String(arrParts[intI + 1] || '').replace(/^\n+|\n+$/g, '');
			strResult += '<div class="' + ((arrParts[intI] === 'rtl') ? 'gscw-rtl gecw-rtl rtlo' : 'gscw-ltr gecw-ltr') + '">' + cyborgWikiSegmentToHtml(strPart, strInternalPageURL_a, strInternalImageURL_a, arrPlaceholders_a) + '</div>';
		}
	}

	return strResult;
}
