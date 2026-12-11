/**
 * PlainText - a rich text document editor for CyborgDesktop forms
 * (c) 2026 Cyborg Unicorn Pty Ltd.
 * MIT License
 *
 * Began as a separate copy of the textEditor component's RICH mode (textEditor.js is unchanged) and is a word
 * processor in its own right.
 *
 * Design philosophy:
 * - Command line first, as Protext: the bottom lines of the window are a command line, turned on and off with Esc.
 *   A command such as   replace "hello" "gidday"   is typed there and done.
 * - Every button is the GUI for a command line: a button holds the command it types (data-command) and pressing it
 *   runs that line, shown in the command area as if it had been typed.
 * - A command line ultimately fires a JS function: the command  replace  is the member  command_replace  of this
 *   object, called with the line's arguments. A member added to the object ( objWP.command_mine = function... )
 *   is a new command at once, with no registration.
 * - Three real uses: a letter, a document, a book.  new letter | new document | new book  start each one.
 * - The titles down the side (the structure panel) are the document's headings; one is tapped to go to it. For a
 *   book, each Heading 1 is a chapter, and  epub  makes the e-book from it in one step (title, author, chapters,
 *   contents) - from the eBook creator example of CyborgDesigner's text editor, as are the Markdown and wiki
 *   conversions and pasting as plain text.
 * - File formats, by the name's extension:  .cdoc (its own: JSON, everything kept), .txt, .md (Markdown), .wiki (CyborgWiki)
 *   load and save;  .doc  saves a document Microsoft Word opens. No extension given means .cdoc.
 * - No hidden magic, no auto-save.
 *
 * Parameters: target, initialvalue, name, readonly, commandlines (5), commandline (true = showing at the start),
 *             cbOnChange(), cbOnLoad(strName_a, fnDone_a(strError_a, strContent_a)),
 *             cbOnSave(strName_a, strContent_a, fnDone_a(strError_a)), cbOnChoose(fnChosen_a(strName_a)),
 *             cbOnPrompt(strQuestion_a, strDefault_a, fnAnswer_a(strText_a)), cbOnConfirm(strQuestion_a, fnAnswer_a(blnYes_a)),
 *             cbOnQuit(), cbOnTitle(strName_a, blnModified_a), cbOnDownload(objBlob_a, strFilename_a)
 */

var PLAINTEXT_FORMAT = 'cyborg-document';
var PLAINTEXT_VERSION = 1;
var PLAINTEXT_EXTENSION = '.cdoc';

function plainText(objAPI_a, strFormID_a, objParameters_a)
{
	var m_objThis = this;
	var api = objAPI_a;
	var m_strFormID = strFormID_a;
	var m_objParameters = objParameters_a;

	// Parameters
	var m_strTarget = m_objParameters.target || '';
	var m_blnReadOnly = m_objParameters.readonly === true;
	var m_intCommandLines = m_objParameters.commandlines || 5;
	var m_blnCommandLine = m_objParameters.commandline !== false;

	// Callbacks (the host: files, dialogs, the window)
	var m_cbOnChange = m_objParameters.cbOnChange || null;
	var m_cbOnChoose = m_objParameters.cbOnChoose || null;
	var m_cbOnConfirm = m_objParameters.cbOnConfirm || null;
	var m_cbOnDownload = m_objParameters.cbOnDownload || null;
	var m_cbOnLoad = m_objParameters.cbOnLoad || null;
	var m_cbOnPrompt = m_objParameters.cbOnPrompt || null;
	var m_cbOnQuit = m_objParameters.cbOnQuit || null;
	var m_cbOnSave = m_objParameters.cbOnSave || null;
	var m_cbOnTitle = m_objParameters.cbOnTitle || null;
	var m_cbOnViewLoad = m_objParameters.cbOnViewLoad || null;
	var m_cbOnViewSave = m_objParameters.cbOnViewSave || null;

	// State
	var m_strName = m_objParameters.name || '';
	var m_strSaved = '';				// the document as last loaded or saved (to know what has changed)
	var m_strSavedProperties = '';		// and its title, author and kind then
	var m_objProperties = { kind: 'document', title: '', author: '' };	// what the document is, and for a book its title and author
	var m_blnStructure = m_objParameters.structure !== false;	// the titles down the side are showing
	var m_blnFormat = true;				// the format buttons are showing
	var m_blnRuler = true;				// the ruler is showing
	var m_objViewSaved = { format: true, ruler: true, structure: true, commandline: true };	// the View menu's ticks as the user keeps them
	var m_blnViewWarned = false;		// the ticks could not be kept, and that has been said once
	var m_blnPastePlain = true;			// pasting brings text only (paste rich: its formatting too, cleaned)
	var m_strTyped = '';				// the document as it was after the last key (what typing's undo goes back to)
	var m_objRange = null;				// where the caret or selection was in the document when it last had it
	var m_arrUndo = [];					// the document before each change, newest last
	var m_arrRedo = [];
	var m_intUndoTime = 0;				// when typing last put the document on the undo list
	var m_arrOutput = [];				// the command area's lines
	var m_arrHistory = [];				// the command lines run, oldest first
	var m_intHistory = 0;				// where Up / Down are in them
	var m_UNDOMAX = 50;
	var m_OUTPUTMAX = 200;
	var m_TYPINGUNDOMS = 1500;
	var m_HELPPERLINE = 9;
	var m_objMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

	// the short names Protext users type, and other spellings
	var m_objAliases = { b: 'bold', c: 'count', center: 'centre', color: 'colour', f: 'find', h: 'help', i: 'italic', l: 'load', n: 'new', numbered: 'numbers',
		o: 'load', open: 'load', p: 'print', para: 'paragraph', q: 'quit', r: 'replace', s: 'save', u: 'underline', '?': 'help' };

	// the buttons: each is the GUI for the command line it holds. ask: the question put first (its answer goes where
	// the ? is); choose: a file is picked first (its name goes where the ? is)
	var m_arrFileButtons = [
		{ code: 'close', caption: 'Close', command: 'quit', title: 'Close the window (quit)' },
		{ code: 'load', caption: 'Open', command: 'load ?', choose: true, title: 'Open a document (load "name")' },
		{ code: 'save', caption: 'Save', command: 'save', title: 'Save the document (save)' },
		{ code: 'saveas', caption: 'Save As', command: 'save ?', ask: 'Save as', title: 'Save under another name (save "name")' },
		{ code: 'print', caption: 'Print', command: 'print', title: 'Print the document (print)' },
		{ code: 'undo', caption: 'Undo', command: 'undo', title: 'Undo (undo)' },
		{ code: 'redo', caption: 'Redo', command: 'redo', title: 'Redo (redo)' },
		{ code: 'find', caption: 'Find', command: 'find ?', ask: 'Find', title: 'Find text (find "text")' },
		{ code: 'replace', caption: 'Replace', command: 'replace ? ?', ask: 'Replace', ask2: 'With', title: 'Replace text (replace "old" "new")' },
		{ code: 'newletter', caption: 'New Letter', command: 'new letter', title: 'A new letter (new letter)' },
		{ code: 'newdocument', caption: 'New Document', command: 'new document', title: 'A new document (new document)' },
		{ code: 'newbook', caption: 'New Book', command: 'new book', title: 'A new book (new book)' },
		{ code: 'count', caption: 'Count', command: 'count', title: 'Count words (count)' },
		{ code: 'epub', caption: 'Make eBook', command: 'epub', title: 'Make the e-book: an EPUB, a chapter for each Heading 1 (epub)' }
	];
	var m_arrFormatButtons = [
		{ code: 'bold', caption: 'B', command: 'bold', title: 'Bold (bold)' },
		{ code: 'italic', caption: 'I', command: 'italic', title: 'Italic (italic)' },
		{ code: 'underline', caption: 'U', command: 'underline', title: 'Underline (underline)' },
		{ code: 'paragraph', caption: 'Normal', command: 'paragraph', title: 'Normal paragraph (paragraph)' },
		{ code: 'heading1', caption: 'H1', command: 'heading 1', title: 'Heading 1 (heading 1)' },
		{ code: 'heading2', caption: 'H2', command: 'heading 2', title: 'Heading 2 (heading 2)' },
		{ code: 'heading3', caption: 'H3', command: 'heading 3', title: 'Heading 3 (heading 3)' },
		{ code: 'bullets', caption: 'Bullets', command: 'bullets', title: 'Bullet list (bullets)' },
		{ code: 'numbers', caption: 'Numbers', command: 'numbers', title: 'Numbered list (numbers)' },
		{ code: 'outdent', caption: 'Outdent', command: 'outdent', title: 'Less indent (outdent)' },
		{ code: 'indent', caption: 'Indent', command: 'indent', title: 'More indent (indent)' },
		{ code: 'left', caption: 'Left', command: 'align left', title: 'Align left (align left)' },
		{ code: 'centre', caption: 'Centre', command: 'align centre', title: 'Centre (align centre)' },
		{ code: 'right', caption: 'Right', command: 'align right', title: 'Align right (align right)' },
		{ code: 'justify', caption: 'Justify', command: 'align justify', title: 'Justify (align justify)' },
		{ code: 'size', caption: 'Size', command: 'size ?', ask: 'Size in points', title: 'Text size (size 14)' },
		{ code: 'font', caption: 'Font', command: 'font ?', ask: 'Font', title: 'Font (font "Georgia")' },
		{ code: 'colour', caption: 'Colour', command: 'colour ?', ask: 'Colour', title: 'Text colour (colour red)' },
		{ code: 'chapter', caption: 'Chapter', command: 'chapter ?', ask: 'Chapter title', title: 'A new chapter: a Heading 1 at the end (chapter "title")' },
		{ code: 'table', caption: 'Table', command: 'table ? ?', ask: 'Rows', ask2: 'Columns', title: 'Insert a table (table 3 4)' },
		{ code: 'rule', caption: 'Rule', command: 'rule', title: 'Insert a line across (rule)' },
		{ code: 'pagebreak', caption: 'Page Break', command: 'pagebreak', title: 'Insert a page break (pagebreak)' },
		{ code: 'clear', caption: 'Clear', command: 'clear', title: 'Remove formatting (clear)' }
	];

	// the parts of the window the View menu shows or hides (a tick: showing). Each entry is the command line  view
	// <part> , and each part has a little x that runs  view <part> off
	var m_arrViewParts = [
		{ code: 'format', caption: 'Format buttons', element: 'ge-wpformatbar' },
		{ code: 'ruler', caption: 'Ruler', element: 'ge-wpruler' },
		{ code: 'structure', caption: 'Structure', element: 'ge-wpstructure' },
		{ code: 'commandline', caption: 'Command line', element: 'ge-wpcommandline' }
	];

	// ============================================
	// PRIVATE
	// ============================================

	// a button's command line with its ? places filled: a file chosen, or one or two questions asked, by the host
	function askAndRun(objButton_a)
	{
		if (objButton_a.choose === true)
		{
			if (m_cbOnChoose)
			{
				m_cbOnChoose(function(strName_a)
				{
					runFilled(objButton_a.command, [strName_a]);
				});
			}
			else
			{
				output('No file chooser here: type  ' + objButton_a.command.replace('?', '"name"'), true);
			}
		}
		else if (objButton_a.ask)
		{
			if (m_cbOnPrompt)
			{
				m_cbOnPrompt(objButton_a.ask, '', function(strFirst_a)
				{
					if ((strFirst_a !== null) && objButton_a.ask2)
					{
						m_cbOnPrompt(objButton_a.ask2, '', function(strSecond_a)
						{
							if (strSecond_a !== null)
							{
								runFilled(objButton_a.command, [strFirst_a, strSecond_a]);
							}
						});
					}
					else if (strFirst_a !== null)
					{
						runFilled(objButton_a.command, [strFirst_a]);
					}
				});
			}
			else
			{
				// no dialogs here: the command line is opened with the command waiting for its arguments
				showCommandLine(true);
				getInput().val(objButton_a.command.replace(/\s*\?/g, '') + ' ').focus();
			}
		}
		else
		{
			m_objThis.execute(objButton_a.command);
		}
	}

	function bindEvents()
	{
		var objDocument = getPage();
		var objInput = getInput();

		api.element('#' + m_strFormID, '.ge-wpcommand').off('click').on('click', m_objThis.CommandButton_onClick);
		api.element('#' + m_strFormID, '.ge-wpviewbutton').off('click').on('click', m_objThis.ViewButton_onClick);
		objDocument.off('input keyup mouseup blur keydown');
		objDocument.on('input', m_objThis.Document_onInput);
		objDocument.on('keyup mouseup blur', m_objThis.Document_onSelect);
		objDocument.on('keydown', m_objThis.Document_onKeyDown);
		objDocument.off('paste').on('paste', m_objThis.Document_onPaste);
		objInput.off('keydown').on('keydown', m_objThis.CommandInput_onKeyDown);
	}

	// the book as an EPUB (a zip, stored): a chapter for each Heading 1, what comes before the first as the opening
	// pages, the contents made from the chapter titles
	function buildEpub(strTitle_a, strAuthor_a)
	{
		var objZip = new window.zipStore();
		var arrChapters = chapters();
		var strUUID = api.getGUID();
		var strNow = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
		var strManifest = '';
		var strSpine = '';
		var strNav = '';
		var strID = '';
		var strChapterTitle = '';
		var intI = 0;

		// (the mimetype is the archive's first entry and is not compressed, as an EPUB must have it)
		objZip.add('mimetype', 'application/epub+zip');
		objZip.add('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n' +
			'  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>\n</container>');
		objZip.add('OEBPS/css/style.css', 'body{font-family:serif;font-size:1em;line-height:1.8;margin:1em 2em}\n' +
			'h1{font-size:1.6em;font-weight:bold;margin:2em 0 1em;text-align:center;page-break-before:always}\n' +
			'h1:first-child{page-break-before:avoid}\n' +
			'h2{font-size:1.2em;font-weight:bold;margin:1.5em 0 .5em}\n' +
			'h3{font-size:1em;font-style:italic;font-weight:normal;margin:1em 0 .5em}\n' +
			'p{margin:0;text-indent:1.5em}\nh1+p,h2+p,h3+p{text-indent:0}\n' +
			'hr{border:none;border-top:1px solid #000;margin:1.5em 0}\n' +
			'table{border-collapse:collapse}td,th{border:1px solid #000;padding:.2em .5em}\n' +
			'pre{font-family:monospace;font-size:.9em;white-space:pre-wrap;border:1px solid #ccc;padding:.5em}\n' +
			'ol,ul{margin:.4em 0 .4em 1.6em}\n');
		for (intI = 0; intI < arrChapters.length; intI++)
		{
			strID = 'chapter' + (intI + 1);
			strChapterTitle = (arrChapters[intI].title.length > 0) ? arrChapters[intI].title : strTitle_a;
			objZip.add('OEBPS/chapters/' + strID + '.xhtml', '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n' +
				'<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en"><head>\n' +
				'  <meta charset="UTF-8"/><title>' + escapeXML(strChapterTitle) + '</title>\n' +
				'  <link rel="stylesheet" type="text/css" href="../css/style.css"/>\n' +
				'</head><body>\n' + ((arrChapters[intI].title.length > 0) ? ('<h1>' + escapeXML(arrChapters[intI].title) + '</h1>\n') : '') + arrChapters[intI].xhtml + '\n</body></html>');
			strManifest += '    <item id="' + strID + '" href="chapters/' + strID + '.xhtml" media-type="application/xhtml+xml"/>\n';
			strSpine += '    <itemref idref="' + strID + '"/>\n';
			strNav += '    <navPoint id="nav' + (intI + 1) + '" playOrder="' + (intI + 1) + '">\n' +
				'      <navLabel><text>' + escapeXML(strChapterTitle) + '</text></navLabel>\n' +
				'      <content src="chapters/' + strID + '.xhtml"/>\n    </navPoint>\n';
		}
		objZip.add('OEBPS/content.opf', '<?xml version="1.0" encoding="UTF-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">\n' +
			'  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n' +
			'    <dc:identifier id="bookid">urn:uuid:' + strUUID + '</dc:identifier>\n' +
			'    <dc:title>' + escapeXML(strTitle_a) + '</dc:title>\n' +
			'    <dc:creator>' + escapeXML(strAuthor_a) + '</dc:creator>\n' +
			'    <dc:language>en</dc:language>\n' +
			'    <meta property="dcterms:modified">' + strNow + '</meta>\n' +
			'  </metadata>\n  <manifest>\n' +
			'    <item id="css" href="css/style.css" media-type="text/css"/>\n' +
			'    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>\n' +
			strManifest + '  </manifest>\n  <spine toc="ncx">\n' + strSpine + '  </spine>\n</package>');
		objZip.add('OEBPS/toc.ncx', '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">\n' +
			'<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">\n' +
			'  <head><meta name="dtb:uid" content="urn:uuid:' + strUUID + '"/></head>\n' +
			'  <docTitle><text>' + escapeXML(strTitle_a) + '</text></docTitle>\n' +
			'  <navMap>\n' + strNav + '  </navMap>\n</ncx>');

		return { zip: objZip, chapters: arrChapters.length };
	}

	function buttonByCode(strCode_a)
	{
		var objResult = null;
		var arrAll = m_arrFileButtons.concat(m_arrFormatButtons);
		var intI = 0;

		for (intI = 0; intI < m_arrViewParts.length; intI++)
		{
			arrAll.push({ code: 'view-' + m_arrViewParts[intI].code, command: 'view ' + m_arrViewParts[intI].code, title: m_arrViewParts[intI].caption + ' shown or hidden (view ' + m_arrViewParts[intI].code + ')' });
			arrAll.push({ code: 'x-' + m_arrViewParts[intI].code, command: 'view ' + m_arrViewParts[intI].code + ' off', title: 'Hide (view ' + m_arrViewParts[intI].code + ' off)' });
		}
		for (intI = 0; intI < arrAll.length; intI++)
		{
			if (arrAll[intI].code === strCode_a)
			{
				objResult = arrAll[intI];
			}
		}

		return objResult;
	}

	// the caret at the end of the document (after the document was put back whole, its old place is gone)
	function caretToEnd()
	{
		var objElement = getPage()[0];
		var objRange = null;

		if (objElement)
		{
			objRange = document.createRange();
			objRange.selectNodeContents(objElement);
			objRange.collapse(false);
			m_objRange = objRange;
		}
	}

	// the document was changed by a command or by typing: counted, and the host told
	function changed()
	{
		updateStatus();
		updateStructure();
		if (m_cbOnChange)
		{
			m_cbOnChange();
		}
	}

	// the book's chapters: a new one at each Heading 1; whatever is before the first is an untitled opening
	function chapters()
	{
		var arrResult = [];
		var objElement = getPage()[0];
		var objSerializer = (typeof window.XMLSerializer === 'function') ? new window.XMLSerializer() : null;
		var objCurrent = { title: '', xhtml: '', text: '' };
		var objNode = null;
		var intI = 0;

		for (intI = 0; intI < objElement.childNodes.length; intI++)
		{
			objNode = objElement.childNodes[intI];
			if ((objNode.nodeType === 1) && (objNode.tagName === 'H1'))
			{
				if ((objCurrent.title.length > 0) || (objCurrent.text.replace(/\s/g, '').length > 0))
				{
					arrResult.push(objCurrent);
				}
				objCurrent = { title: String(objNode.textContent).replace(/^\s+|\s+$/g, ''), xhtml: '', text: '' };
			}
			else if (objNode.nodeType === 1)
			{
				// (as XML, which is what an e-book's pages are: <br/> not <br>)
				objCurrent.xhtml += objSerializer ? objSerializer.serializeToString(objNode).replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '') : objNode.outerHTML;
				objCurrent.text += objNode.textContent;
			}
			else if (objNode.nodeType === 3)
			{
				objCurrent.xhtml += escapeXML(objNode.nodeValue);
				objCurrent.text += objNode.nodeValue;
			}
		}
		if ((objCurrent.title.length > 0) || (objCurrent.text.replace(/\s/g, '').length > 0))
		{
			arrResult.push(objCurrent);
		}

		return arrResult;
	}

	// the document's text nodes, in order
	function collectTextNodes(objNode_a, arrNodes_a)
	{
		var intI = 0;

		for (intI = 0; intI < objNode_a.childNodes.length; intI++)
		{
			if (objNode_a.childNodes[intI].nodeType === 3)
			{
				arrNodes_a.push(objNode_a.childNodes[intI]);
			}
			else if (objNode_a.childNodes[intI].nodeType === 1)
			{
				collectTextNodes(objNode_a.childNodes[intI], arrNodes_a);
			}
		}
	}

	// before the document is replaced or the window goes: changes not saved are asked about (as Protext asks)
	function confirmLose(fnGo_a, fnDone_a)
	{
		if (isModified() && m_cbOnConfirm)
		{
			m_cbOnConfirm('The document has changes that are not saved. Lose them?', function(blnYes_a)
			{
				if (blnYes_a)
				{
					fnGo_a();
				}
				else
				{
					fnDone_a('Kept.', false);
				}
			});
		}
		else
		{
			fnGo_a();
		}
	}

	function counts()
	{
		var objElement = getPage()[0];
		var strText = '';
		var arrWords = null;
		var objResult = { words: 0, characters: 0, paragraphs: getPage().children().length };
		var intI = 0;

		// (a paragraph's last word and the next one's first are two words)
		for (intI = 0; objElement && (intI < objElement.childNodes.length); intI++)
		{
			strText += objElement.childNodes[intI].textContent + '\n';
			objResult.characters += objElement.childNodes[intI].textContent.length;
		}
		arrWords = strText.replace(/\s+/g, ' ').replace(/^ | $/g, '').split(' ');

		if ((arrWords.length > 0) && (arrWords[0].length > 0))
		{
			objResult.words = arrWords.length;
		}

		return objResult;
	}

	// one of the browser's editing commands on the selection in the document (bold, formatBlock, insertHTML...)
	function edit(strCommand_a, strValue_a)
	{
		var blnResult = false;

		restoreSelection();
		if (typeof document.execCommand === 'function')
		{
			snapshot();
			blnResult = document.execCommand(strCommand_a, false, strValue_a) !== false;
			saveSelection();
			changed();
		}

		return blnResult;
	}

	function editDone(blnOk_a, strDone_a, fnDone_a)
	{
		if (blnOk_a)
		{
			fnDone_a(strDone_a, false);
		}
		else
		{
			fnDone_a('This browser would not do that.', true);
		}
	}

	function escapeXML(strText_a)
	{
		return String(strText_a).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
	}

	// the kind of file a name is, by its extension: cdoc (the word processor's own), txt, md, wiki, doc
	function formatOf(strName_a)
	{
		var strResult = 'cdoc';
		var strExtension = (strName_a.lastIndexOf('.') >= 0) ? strName_a.substring(strName_a.lastIndexOf('.') + 1).toLowerCase() : '';

		if ((strExtension === 'txt') || (strExtension === 'md') || (strExtension === 'wiki') || (strExtension === 'doc'))
		{
			strResult = strExtension;
		}
		else if (strExtension === 'markdown')
		{
			strResult = 'md';
		}

		return strResult;
	}

	function getInput()
	{
		return api.element('#' + m_strFormID, '.ge-wpinput');
	}

	// the page: the element the document is typed in
	function getPage()
	{
		return api.element('#' + m_strFormID, '.ge-wpdocument');
	}

	// the headings (1 to 3), in order: the titles down the side, and where  goto  goes
	function headings()
	{
		return getPage().find('h1, h2, h3');
	}

	function isModified()
	{
		return (getPage().html() !== m_strSaved) || (JSON.stringify(m_objProperties) !== m_strSavedProperties);
	}

	// Markdown, a line at a time, as the document's HTML (from the eBook creator example)
	function markdownInline(strText_a)
	{
		var strResult = api.escapeHTML(strText_a);

		strResult = strResult.replace(/`([^`]+)`/g, '<code>$1</code>');
		strResult = strResult.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
		strResult = strResult.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
		strResult = strResult.replace(/__(.+?)__/g, '<strong>$1</strong>');
		strResult = strResult.replace(/\*(.+?)\*/g, '<em>$1</em>');
		strResult = strResult.replace(/\b_(.+?)_\b/g, '<em>$1</em>');

		return strResult;
	}

	function markdownToHTML(strMarkdown_a)
	{
		var arrLines = String(strMarkdown_a).split(/\r?\n/);
		var strResult = '';
		var strList = '';			// the list that is open: 'ol', 'ul' or none
		var blnCode = false;
		var strLine = '';
		var strWant = '';
		var intI = 0;

		for (intI = 0; intI < arrLines.length; intI++)
		{
			strLine = arrLines[intI].replace(/^\s+|\s+$/g, '');
			if (/^```/.test(strLine))
			{
				strResult += (strList.length > 0) ? ('</' + strList + '>') : '';
				strList = '';
				strResult += blnCode ? '</pre>' : '<pre>';
				blnCode = !blnCode;
			}
			else if (blnCode)
			{
				strResult += api.escapeHTML(arrLines[intI]) + '\n';
			}
			else
			{
				strWant = /^\d+\.\s+/.test(strLine) ? 'ol' : (/^[-*+]\s+/.test(strLine) ? 'ul' : '');
				if (strWant !== strList)
				{
					strResult += (strList.length > 0) ? ('</' + strList + '>') : '';
					strResult += (strWant.length > 0) ? ('<' + strWant + '>') : '';
					strList = strWant;
				}
				if (strWant.length > 0)
				{
					strResult += '<li>' + markdownInline(strLine.replace(/^(\d+\.|[-*+])\s+/, '')) + '</li>';
				}
				else if (/^#{3,} /.test(strLine))
				{
					strResult += '<h3>' + markdownInline(strLine.replace(/^#+ /, '')) + '</h3>';
				}
				else if (/^## /.test(strLine))
				{
					strResult += '<h2>' + markdownInline(strLine.substring(3)) + '</h2>';
				}
				else if (/^# /.test(strLine))
				{
					strResult += '<h1>' + markdownInline(strLine.substring(2)) + '</h1>';
				}
				else if (/^(-{3,}|\*{3,}|_{3,})$/.test(strLine))
				{
					strResult += '<hr>';
				}
				else if (strLine.length > 0)
				{
					strResult += '<p>' + markdownInline(strLine) + '</p>';
				}
			}
		}
		strResult += (strList.length > 0) ? ('</' + strList + '>') : '';
		strResult += blnCode ? '</pre>' : '';

		return strResult;
	}

	// a part of the document as Markdown
	function nodeToMarkdown(objNode_a)
	{
		var strResult = '';
		var strTag = (objNode_a.nodeType === 1) ? objNode_a.tagName.toUpperCase() : '';
		var strInner = '';
		var strText = '';
		var arrRows = null;
		var arrCells = null;
		var arrValues = null;
		var arrDashes = null;
		var intI = 0;
		var intC = 0;

		if (objNode_a.nodeType === 3)
		{
			strResult = objNode_a.nodeValue;
		}
		else if (objNode_a.nodeType === 1)
		{
			strText = String(objNode_a.textContent).replace(/^\s+|\s+$/g, '');
			if ((strTag !== 'UL') && (strTag !== 'OL') && (strTag !== 'TABLE') && (strTag !== 'PRE'))
			{
				for (intI = 0; intI < objNode_a.childNodes.length; intI++)
				{
					strInner += nodeToMarkdown(objNode_a.childNodes[intI]);
				}
			}
			if ((strTag === 'H1') || (strTag === 'H2') || (strTag === 'H3'))
			{
				strResult = '###'.substring(0, parseInt(strTag.charAt(1), 10)) + ' ' + strText;
			}
			else if ((strTag === 'H4') || (strTag === 'H5') || (strTag === 'H6'))
			{
				strResult = '#### ' + strText;
			}
			else if ((strTag === 'B') || (strTag === 'STRONG'))
			{
				strResult = '**' + strInner + '**';
			}
			else if ((strTag === 'I') || (strTag === 'EM'))
			{
				strResult = '*' + strInner + '*';
			}
			else if (strTag === 'CODE')
			{
				strResult = '`' + strText + '`';
			}
			else if (strTag === 'PRE')
			{
				strResult = '```\n' + String(objNode_a.textContent).replace(/\n$/, '') + '\n```';
			}
			else if (strTag === 'HR')
			{
				strResult = '---';
			}
			else if (strTag === 'BR')
			{
				strResult = '  \n';
			}
			else if (strTag === 'A')
			{
				strResult = '[' + strText + '](' + String(objNode_a.getAttribute('href') || '') + ')';
			}
			else if ((strTag === 'UL') || (strTag === 'OL'))
			{
				arrRows = objNode_a.querySelectorAll('li');
				arrValues = [];
				for (intI = 0; intI < arrRows.length; intI++)
				{
					arrValues.push(((strTag === 'UL') ? '- ' : ((intI + 1) + '. ')) + String(arrRows[intI].textContent).replace(/^\s+|\s+$/g, ''));
				}
				strResult = arrValues.join('\n');
			}
			else if (strTag === 'TABLE')
			{
				arrRows = objNode_a.querySelectorAll('tr');
				for (intI = 0; intI < arrRows.length; intI++)
				{
					arrCells = arrRows[intI].querySelectorAll('td, th');
					arrValues = [];
					arrDashes = [];
					for (intC = 0; intC < arrCells.length; intC++)
					{
						arrValues.push(String(arrCells[intC].textContent).replace(/^\s+|\s+$/g, ''));
						arrDashes.push('---');
					}
					strResult += '| ' + arrValues.join(' | ') + ' |\n' + ((intI === 0) ? ('| ' + arrDashes.join(' | ') + ' |\n') : '');
				}
				strResult = strResult.replace(/\n$/, '');
			}
			else
			{
				strResult = strInner.replace(/^\s+|\s+$/g, '');
			}
		}

		return strResult;
	}

	// a part of the document as CyborgWiki text (from the eBook creator example)
	function nodeToWiki(objNode_a)
	{
		var strResult = '';
		var strTag = (objNode_a.nodeType === 1) ? objNode_a.tagName.toUpperCase() : '';
		var strInner = '';
		var strText = '';
		var arrRows = null;
		var arrCells = null;
		var arrValues = null;
		var intI = 0;
		var intC = 0;

		if (objNode_a.nodeType === 3)
		{
			strResult = objNode_a.nodeValue;
		}
		else if (objNode_a.nodeType === 1)
		{
			strText = String(objNode_a.textContent).replace(/^\s+|\s+$/g, '');
			if ((strTag !== 'UL') && (strTag !== 'OL') && (strTag !== 'TABLE'))
			{
				for (intI = 0; intI < objNode_a.childNodes.length; intI++)
				{
					strInner += nodeToWiki(objNode_a.childNodes[intI]);
				}
			}
			if (strTag === 'H1')
			{
				strResult = '= ' + strText + ' =';
			}
			else if (strTag === 'H2')
			{
				strResult = '== ' + strText + ' ==';
			}
			else if (strTag === 'H3')
			{
				strResult = '=== ' + strText + ' ===';
			}
			else if ((strTag === 'H4') || (strTag === 'H5') || (strTag === 'H6'))
			{
				strResult = '==== ' + strText + ' ====';
			}
			else if ((strTag === 'B') || (strTag === 'STRONG'))
			{
				strResult = '\'\'\'' + strInner + '\'\'\'';
			}
			else if ((strTag === 'I') || (strTag === 'EM'))
			{
				strResult = '\'\'' + strInner + '\'\'';
			}
			else if (strTag === 'HR')
			{
				strResult = '- - - -';
			}
			else if ((strTag === 'PRE') || (strTag === 'CODE'))
			{
				strResult = '<code>' + objNode_a.textContent + '</code>';
			}
			else if (strTag === 'A')
			{
				strResult = '[' + String(objNode_a.getAttribute('href') || '') + '|' + strText + ']';
			}
			else if ((strTag === 'UL') || (strTag === 'OL'))
			{
				arrRows = objNode_a.querySelectorAll('li');
				arrValues = [];
				for (intI = 0; intI < arrRows.length; intI++)
				{
					arrValues.push(((strTag === 'UL') ? '*' : '#') + String(arrRows[intI].textContent).replace(/^\s+|\s+$/g, ''));
				}
				strResult = arrValues.join('\n');
			}
			else if (strTag === 'TABLE')
			{
				arrRows = objNode_a.querySelectorAll('tr');
				strResult = '{|\n';
				for (intI = 0; intI < arrRows.length; intI++)
				{
					arrCells = arrRows[intI].querySelectorAll('td, th');
					arrValues = [];
					for (intC = 0; intC < arrCells.length; intC++)
					{
						arrValues.push(String(arrCells[intC].textContent).replace(/^\s+|\s+$/g, ''));
					}
					if (arrCells.length > 0)
					{
						strResult += ((intI > 0) ? '|-\n' : '') + ((arrCells[0].tagName === 'TH') ? ('! ' + arrValues.join(' !! ')) : ('| ' + arrValues.join(' || '))) + '\n';
					}
				}
				strResult += '|}';
			}
			else if (strTag !== 'BR')
			{
				strResult = strInner.replace(/^\s+|\s+$/g, '');
			}
		}

		return strResult;
	}

	// a line in the command area (the last few show; the rest scroll up out of sight)
	function output(strText_a, blnError_a)
	{
		var objOutput = api.element('#' + m_strFormID, '.ge-wpoutput');
		var strHTML = '';
		var intI = 0;

		m_arrOutput.push({ text: strText_a, error: blnError_a });
		if (m_arrOutput.length > m_OUTPUTMAX)
		{
			m_arrOutput.shift();
		}
		for (intI = Math.max(0, m_arrOutput.length - (m_intCommandLines - 1)); intI < m_arrOutput.length; intI++)
		{
			strHTML += '<div class="' + (m_arrOutput[intI].error ? 'gs-wpoutputerror' : 'gs-wpoutputline') + '">' + api.escapeHTML(m_arrOutput[intI].text) + '</div>';
		}
		objOutput.html(strHTML);
	}

	// a command line as its words:  replace "hello there" 'gidday'  ->  ['replace', 'hello there', 'gidday']
	function parse(strLine_a)
	{
		var arrResult = [];
		var strWord = '';
		var strQuote = '';
		var blnWord = false;
		var strChar = '';
		var intI = 0;

		for (intI = 0; intI < strLine_a.length; intI++)
		{
			strChar = strLine_a.charAt(intI);
			if (strQuote.length > 0)
			{
				if (strChar === strQuote)
				{
					strQuote = '';
				}
				else
				{
					strWord += strChar;
				}
			}
			else if ((strChar === '"') || (strChar === '\''))
			{
				strQuote = strChar;
				blnWord = true;
			}
			else if ((strChar === ' ') || (strChar === '\t'))
			{
				if (blnWord)
				{
					arrResult.push(strWord);
				}
				strWord = '';
				blnWord = false;
			}
			else
			{
				strWord += strChar;
				blnWord = true;
			}
		}
		if (blnWord)
		{
			arrResult.push(strWord);
		}

		return arrResult;
	}

	// an argument as it is typed on a command line (quoted when it needs to be)
	function quote(strText_a)
	{
		var strResult = String(strText_a);

		if ((strResult.length === 0) || (/[\s"']/).test(strResult))
		{
			strResult = (strResult.indexOf('"') < 0) ? ('"' + strResult + '"') : ('\'' + strResult + '\'');
		}

		return strResult;
	}

	function renderAll()
	{
		var strResult = '';

		strResult += '<div class="ge-wp gs-wp">';
		// the top row never goes: the View menu (not a button: it is never moved under More), then the most used
		// buttons - as many as fit, the rest under More (api.toolbarFit)
		strResult += '<div class="gs-formbar ge-formbar gs-wpbar ge-wptoolbar">' + renderView() + renderButtons(m_arrFileButtons) + '</div>';
		strResult += '<div class="gs-formbar ge-formbar gs-wpbar ge-wpformatbar">' + renderButtons(m_arrFormatButtons) + renderX('format') + '</div>';
		strResult += '<div class="ge-wpstatus gs-wpstatus"></div>';
		strResult += '<div class="ge-wpruler gs-wpruler"><div class="gs-wprulerline"></div>' + renderX('ruler') + '</div>';
		strResult += '<div class="ge-wpmiddle gs-wpmiddle"><div class="ge-wppagearea gs-wppagearea"><div class="ge-wpdocument gs-wpdocument" contenteditable="' + (m_blnReadOnly ? 'false' : 'true') + '" spellcheck="true"></div></div>' +
			'<div class="ge-wpstructure gs-wpstructure"><div class="gs-wpstructuretitle"><span>Structure <span class="ge-wpstructurecount"></span></span>' + renderX('structure') + '</div><div class="ge-wpstructurelist gs-wpstructurelist"></div></div></div>';
		strResult += '<div class="ge-wpcommandbar gs-wpcommandbar"><span class="ge-wpcommandbartext gs-wpcommandbartext"></span>' + renderX('commandline') + '</div>';
		strResult += '<div class="ge-wpcommandline gs-wpcommandline"><div class="ge-wpoutput gs-wpoutput"></div>' +
			'<div class="gs-wpprompt"><span class="gs-wppromptmark">&gt;</span><input type="text" class="ge-wpinput gs-wpinput" autocomplete="off" spellcheck="false" /></div></div>';
		strResult += '</div>';

		return strResult;
	}

	function renderButtons(arrButtons_a)
	{
		var strResult = '';
		var intI = 0;

		for (intI = 0; intI < arrButtons_a.length; intI++)
		{
			strResult += '<button type="button" class="btn btn-primary ge-wpcommand ge-wp-' + arrButtons_a[intI].code + '" data-code="' + arrButtons_a[intI].code + '" data-command="' +
				api.escapeHTML(arrButtons_a[intI].command) + '" title="' + api.escapeHTML(arrButtons_a[intI].title) + '"' + (m_blnReadOnly && (arrButtons_a[intI].code !== 'close') ? ' disabled="disabled"' : '') + '>' +
				api.escapeHTML(arrButtons_a[intI].caption) + '</button>';
		}

		return strResult;
	}

	// the View menu: a tick beside each part of the window that is showing; an entry is the command line  view <part>
	function renderView()
	{
		var strResult = '';
		var intI = 0;

		strResult += '<div class="ge-wpview gs-wpview"><button type="button" class="ge-wpviewbutton gs-wpviewbutton" title="Show or hide parts of the window (view)">View \u25BE</button>';
		strResult += '<div class="ge-wpviewmenu gs-wpviewmenu">';
		for (intI = 0; intI < m_arrViewParts.length; intI++)
		{
			strResult += '<button type="button" class="ge-wpcommand ge-wpviewitem gs-wpviewitem ge-wpview-' + m_arrViewParts[intI].code + '" data-code="view-' + m_arrViewParts[intI].code + '" data-command="view ' + m_arrViewParts[intI].code + '">' +
				'<span class="ge-wptick gs-wptick"></span>' + api.escapeHTML(m_arrViewParts[intI].caption) + '</button>';
		}
		strResult += '</div></div>';

		return strResult;
	}

	// the little x on a part of the window: it hides the part (the View menu's tick brings it back)
	function renderX(strPart_a)
	{
		return '<button type="button" class="ge-wpcommand ge-wpx ge-wpx-' + strPart_a + ' gs-wpx gb-toolbarkeep" data-code="x-' + strPart_a + '" data-command="view ' + strPart_a + ' off" title="Hide (view ' + strPart_a + ' off)">\u00D7</button>';
	}

	// the selection goes back to where it was in the document (a button or the command line took the focus from it)
	function restoreSelection()
	{
		var objSelection = window.getSelection ? window.getSelection() : null;
		var objElement = getPage()[0];

		if (objElement)
		{
			objElement.focus();
			if (objSelection && m_objRange)
			{
				objSelection.removeAllRanges();
				objSelection.addRange(m_objRange);
			}
		}
	}

	// a button's command line with each ? replaced by an answer, then run
	function runFilled(strCommand_a, arrAnswers_a)
	{
		var strLine = strCommand_a;
		var intI = 0;

		for (intI = 0; intI < arrAnswers_a.length; intI++)
		{
			strLine = strLine.replace('?', quote(arrAnswers_a[intI]));
		}
		m_objThis.execute(strLine);
	}

	// only what a document may hold comes in: no scripts, no frames, no handlers, no script addresses
	function sanitise(strHTML_a)
	{
		var objHolder = document.createElement('div');
		var arrBad = null;
		var arrAll = null;
		var arrAttributes = null;
		var strName = '';
		var strValue = '';
		var intI = 0;
		var intA = 0;

		objHolder.innerHTML = strHTML_a;
		arrBad = objHolder.querySelectorAll('script, style, iframe, object, embed, link, meta, form, input, button, textarea, select');
		for (intI = arrBad.length - 1; intI >= 0; intI--)
		{
			arrBad[intI].parentNode.removeChild(arrBad[intI]);
		}
		arrAll = objHolder.querySelectorAll('*');
		for (intI = 0; intI < arrAll.length; intI++)
		{
			arrAttributes = arrAll[intI].attributes;
			for (intA = arrAttributes.length - 1; intA >= 0; intA--)
			{
				strName = arrAttributes[intA].name.toLowerCase();
				strValue = String(arrAttributes[intA].value).replace(/\s+/g, '').toLowerCase();
				if ((strName.indexOf('on') === 0) || (strValue.indexOf('javascript:') === 0) || ((strName === 'contenteditable') && (String(arrAll[intI].className).indexOf('ge-wppagebreak') < 0)))
				{
					arrAll[intI].removeAttribute(arrAttributes[intA].name);
				}
			}
		}

		return objHolder.innerHTML;
	}

	// where the caret or selection is, kept while it is inside the document
	function saveSelection()
	{
		var objSelection = window.getSelection ? window.getSelection() : null;
		var objElement = getPage()[0];
		var objRange = null;

		if (objSelection && objElement && (objSelection.rangeCount > 0))
		{
			objRange = objSelection.getRangeAt(0);
			if (objElement.contains(objRange.commonAncestorContainer))
			{
				m_objRange = objRange.cloneRange();
			}
		}
	}

	function showCommandLine(blnShow_a)
	{
		m_blnCommandLine = blnShow_a;
		viewApply();
		updateStatus();
	}

	// the document as it is now goes on the undo list (before a change)
	function snapshot()
	{
		var strHTML = getPage().html();

		if ((m_arrUndo.length === 0) || (m_arrUndo[m_arrUndo.length - 1] !== strHTML))
		{
			m_arrUndo.push(strHTML);
			if (m_arrUndo.length > m_UNDOMAX)
			{
				m_arrUndo.shift();
			}
			m_arrRedo = [];
		}
	}

	// what a new letter, document or book starts as
	function starter(strKind_a)
	{
		var objNow = new Date();
		var strResult = '';

		if (strKind_a === 'letter')
		{
			strResult = '<p>Your name<br>Your address</p><p>' + objNow.getDate() + ' ' + m_objMonths[objNow.getMonth()] + ' ' + objNow.getFullYear() + '</p><p>Their name<br>Their address</p>' +
				'<p>Dear ,</p><p><br></p><p>Yours sincerely,</p><p><br></p><p>Your name</p>';
		}
		else if (strKind_a === 'book')
		{
			strResult = '<h1>Chapter 1</h1><p><br></p>';
		}
		else
		{
			strResult = '<h1>Title</h1><p><br></p>';
		}

		return strResult;
	}

	// the status lines (as Protext's: the document, its state, where the caret is) and the command bar
	function updateStatus()
	{
		var objCounts = counts();
		var objWhere = where();
		var blnModified = isModified();
		var strStatus = '';

		strStatus += '<span class="gs-wpstatusitem">Document <b>' + api.escapeHTML(m_strName.length > 0 ? m_strName : '<< No File >>') + '</b></span>';
		strStatus += '<span class="gs-wpstatusitem ge-wpkind">' + m_objProperties.kind.charAt(0).toUpperCase() + m_objProperties.kind.substring(1) + ((m_objProperties.title.length > 0) ? (' <b>' + api.escapeHTML(m_objProperties.title) + '</b>') : '') + '</span>';
		strStatus += '<span class="gs-wpstatusitem ge-wpstate">' + (blnModified ? 'Modified' : 'OK') + '</span>';
		strStatus += '<span class="gs-wpstatusitem">Para ' + objWhere.paragraph + '</span>';
		strStatus += '<span class="gs-wpstatusitem">Col ' + objWhere.column + '</span>';
		strStatus += '<span class="gs-wpstatusitem ge-wpwords">Words ' + objCounts.words + '</span>';
		strStatus += '<span class="gs-wpstatusitem">' + (m_blnReadOnly ? 'Read only' : 'Insert') + '</span>';
		api.element('#' + m_strFormID, '.ge-wpstatus').html(strStatus);
		api.element('#' + m_strFormID, '.ge-wpcommandbartext').html('<span>PlainText</span><span>' + (m_blnCommandLine ? 'Esc: back to the document' : 'Esc: command line') + '</span><span>help: the commands</span>');
		api.element('#' + m_strFormID, '.ge-wp-save').prop('disabled', m_blnReadOnly || !blnModified);
		api.element('#' + m_strFormID, '.ge-wp-undo').prop('disabled', m_blnReadOnly || (m_arrUndo.length === 0));
		api.element('#' + m_strFormID, '.ge-wp-redo').prop('disabled', m_blnReadOnly || (m_arrRedo.length === 0));
		if (m_cbOnTitle)
		{
			m_cbOnTitle(m_strName, blnModified);
		}
	}

	// the titles down the side: the document's headings, each one the command line that goes to it
	function updateStructure()
	{
		var arrHeadings = headings();
		var strHTML = '';
		var intI = 0;

		for (intI = 0; intI < arrHeadings.length; intI++)
		{
			strHTML += '<div class="ge-wpstructureitem gs-wpstructureitem gs-wpstructure' + arrHeadings[intI].tagName.toLowerCase() + '" data-command="goto ' + (intI + 1) + '">' +
				api.escapeHTML(String(arrHeadings[intI].textContent).replace(/^\s+|\s+$/g, '') || '(no title)') + '</div>';
		}
		api.element('#' + m_strFormID, '.ge-wpstructurelist').html((strHTML.length > 0) ? strHTML : '<div class="gs-wpstructurenone">No headings yet. Heading 1 is a chapter.</div>');
		api.element('#' + m_strFormID, '.ge-wpstructurecount').text((arrHeadings.length > 0) ? String(arrHeadings.length) : '');
		api.element('#' + m_strFormID, '.ge-wpstructure').toggleClass('gs-wphidden', !m_blnStructure);
		api.element('#' + m_strFormID, '.ge-wpstructureitem').off('click').on('click', m_objThis.StructureItem_onClick);
	}

	// the window as the View ticks have it: each part showing or hidden, its tick, and the toolbars fitted to their
	// width again (a row that was hidden has its room now)
	function viewApply()
	{
		var objStates = viewStates();
		var intI = 0;

		for (intI = 0; intI < m_arrViewParts.length; intI++)
		{
			api.element('#' + m_strFormID, '.' + m_arrViewParts[intI].element).toggleClass('gs-wphidden', !objStates[m_arrViewParts[intI].code]);
			api.element('#' + m_strFormID, '.ge-wpview-' + m_arrViewParts[intI].code + ' .ge-wptick').text(objStates[m_arrViewParts[intI].code] ? '\u2713' : '');
		}
		// the command line's band stays when its lines are hidden: its x has nothing to hide then (dimmed)
		api.element('#' + m_strFormID, '.ge-wpx-commandline').prop('disabled', !m_blnCommandLine);
		api.toolbarFit(m_strFormID);
	}

	// the ticks are kept for the user by the host (not for a reader); if they cannot be, that is said once
	function viewKeep()
	{
		if (!m_blnReadOnly && m_cbOnViewSave)
		{
			m_cbOnViewSave({ format: m_objViewSaved.format, ruler: m_objViewSaved.ruler, structure: m_objViewSaved.structure, commandline: m_objViewSaved.commandline }, function(strError_a)
			{
				if ((String(strError_a || '').length > 0) && !m_blnViewWarned)
				{
					m_blnViewWarned = true;
					output('The View ticks were not kept: ' + strError_a, true);
				}
			});
		}
	}

	// the View menu opened or closed; while it is open a press anywhere else closes it
	function viewMenuShow(blnShow_a)
	{
		var strEvents = 'mousedown.wpview' + m_strFormID + ' touchstart.wpview' + m_strFormID;

		api.element('#' + m_strFormID, '.ge-wpview').toggleClass('gs-wpview-open ge-wpview-open', blnShow_a);
		api.element(document).off(strEvents);
		if (blnShow_a)
		{
			api.element(document).on(strEvents, function(objEvent_a)
			{
				if (api.element(objEvent_a.target).closest('#' + m_strFormID + ' .ge-wpview').length === 0)
				{
					viewMenuShow(false);
				}
			});
		}
	}

	function viewSet(strPart_a, blnShow_a)
	{
		if (strPart_a === 'format')
		{
			m_blnFormat = blnShow_a;
		}
		else if (strPart_a === 'ruler')
		{
			m_blnRuler = blnShow_a;
		}
		else if (strPart_a === 'structure')
		{
			m_blnStructure = blnShow_a;
		}
		else if (strPart_a === 'commandline')
		{
			m_blnCommandLine = blnShow_a;
		}
	}

	function viewStates()
	{
		return { format: m_blnFormat, ruler: m_blnRuler, structure: m_blnStructure, commandline: m_blnCommandLine };
	}

	// the paragraph the caret is in (1 is the first) and how far along it the caret is
	function where()
	{
		var objResult = { paragraph: 1, column: 1 };
		var objElement = getPage()[0];
		var objNode = m_objRange ? m_objRange.startContainer : null;
		var objBlock = null;
		var objBefore = null;
		var intI = 0;

		if (objElement && objNode && objElement.contains(objNode) && (objNode !== objElement))
		{
			objBlock = objNode;
			while (objBlock.parentNode !== objElement)
			{
				objBlock = objBlock.parentNode;
			}
			for (intI = 0; intI < objElement.childNodes.length; intI++)
			{
				if (objElement.childNodes[intI] === objBlock)
				{
					objResult.paragraph = intI + 1;
				}
			}
			objBefore = document.createRange();
			objBefore.setStart(objBlock, 0);
			objBefore.setEnd(m_objRange.startContainer, m_objRange.startOffset);
			objResult.column = objBefore.toString().length + 1;
		}

		return objResult;
	}

	// wiki text to the document's own elements: cyborgWiki.js draws headings and bold as classed spans and lines as
	// breaks; a document wants real headings (the titles down the side, the chapters of a book) and paragraphs
	function wikiToHTML(strWiki_a)
	{
		var objHolder = document.createElement('div');
		var objOut = document.createElement('div');
		// (what a span is, told by its element class - never by its style)
		var objMap = { 'gecw-heading': 'h1', 'gecw-subheading': 'h2', 'gecw-subsubheading': 'h3', 'gecw-bold': 'strong' };
		var strKind = '';
		var arrSpans = null;
		var arrClassed = null;
		var objNew = null;
		var objNode = null;
		var objParagraph = null;
		var strTag = '';
		var strName = '';
		var intI = 0;

		objHolder.innerHTML = window.cyborgWikiToHtml(String(strWiki_a), '', '', []);
		arrSpans = objHolder.querySelectorAll('span');
		for (intI = arrSpans.length - 1; intI >= 0; intI--)
		{
			strTag = '';
			for (strKind in objMap)
			{
				if (objMap.hasOwnProperty(strKind) && ((' ' + String(arrSpans[intI].className) + ' ').indexOf(' ' + strKind + ' ') >= 0))
				{
					strTag = objMap[strKind];
				}
			}
			if (strTag.length > 0)
			{
				objNew = document.createElement(strTag);
				objNew.innerHTML = (strTag === 'strong') ? arrSpans[intI].innerHTML : arrSpans[intI].innerHTML.replace(/^\s+|\s+$/g, '');
				arrSpans[intI].parentNode.replaceChild(objNew, arrSpans[intI]);
			}
		}
		arrClassed = objHolder.querySelectorAll('[class]');
		for (intI = 0; intI < arrClassed.length; intI++)
		{
			arrClassed[intI].removeAttribute('class');
		}
		while (objHolder.firstChild)
		{
			objNode = objHolder.firstChild;
			strName = (objNode.nodeType === 1) ? objNode.nodeName.toLowerCase() : '';
			if ((strName === 'h1') || (strName === 'h2') || (strName === 'h3') || (strName === 'ul') || (strName === 'ol') || (strName === 'table') || (strName === 'hr') || (strName === 'p') || (strName === 'pre') || (strName === 'div'))
			{
				objParagraph = null;
				objOut.appendChild(objNode);
			}
			else if (strName === 'br')
			{
				objParagraph = null;
				objHolder.removeChild(objNode);
			}
			else if ((objNode.nodeType === 3) && (objParagraph === null) && (String(objNode.nodeValue).replace(/\s/g, '').length === 0))
			{
				objHolder.removeChild(objNode);
			}
			else
			{
				if (objParagraph === null)
				{
					objParagraph = document.createElement('p');
					objOut.appendChild(objParagraph);
				}
				objParagraph.appendChild(objNode);
			}
		}

		return objOut.innerHTML;
	}

	// ============================================
	// PUBLIC
	// ============================================

	this.CommandButton_onClick = function(objEvent_a)
	{
		var objButton = buttonByCode(String(objEvent_a.currentTarget.getAttribute('data-code')));

		viewMenuShow(false);
		if (objButton)
		{
			askAndRun(objButton);
		}
	};

	this.CommandInput_onKeyDown = function(objEvent_a)
	{
		var objInput = getInput();
		var strLine = '';

		if (objEvent_a.key === 'Enter')
		{
			objEvent_a.preventDefault();
			strLine = String(objInput.val());
			objInput.val('');
			if (strLine.replace(/\s/g, '').length > 0)
			{
				m_objThis.execute(strLine);
			}
			// the command line keeps the keyboard: several commands are usually typed one after another
			getInput().focus();
		}
		else if (objEvent_a.key === 'ArrowUp')
		{
			objEvent_a.preventDefault();
			if (m_intHistory > 0)
			{
				m_intHistory--;
				objInput.val(m_arrHistory[m_intHistory]);
			}
		}
		else if (objEvent_a.key === 'ArrowDown')
		{
			objEvent_a.preventDefault();
			if (m_intHistory < m_arrHistory.length)
			{
				m_intHistory++;
				objInput.val(m_intHistory < m_arrHistory.length ? m_arrHistory[m_intHistory] : '');
			}
		}
		else if ((objEvent_a.key === 'Escape') || (objEvent_a.keyCode === 27))
		{
			// Esc: the command line off, back to the document (not the desktop's "close the window")
			objEvent_a.preventDefault();
			objEvent_a.stopPropagation();
			showCommandLine(false);
			restoreSelection();
		}
	};

	this.Document_onInput = function()
	{
		var intNow = new Date().getTime();

		// typing goes on the undo list a burst at a time, not a key at a time
		if ((intNow - m_intUndoTime) > m_TYPINGUNDOMS)
		{
			m_intUndoTime = intNow;
			if ((m_arrUndo.length === 0) || (m_arrUndo[m_arrUndo.length - 1] !== m_strTyped))
			{
				m_arrUndo.push(m_strTyped);
				if (m_arrUndo.length > m_UNDOMAX)
				{
					m_arrUndo.shift();
				}
				m_arrRedo = [];
			}
		}
		m_strTyped = getPage().html();
		saveSelection();
		changed();
	};

	this.Document_onKeyDown = function(objEvent_a)
	{
		var strKey = String(objEvent_a.key || '').toLowerCase();

		if ((objEvent_a.key === 'Escape') || (objEvent_a.keyCode === 27))
		{
			// Esc: the command line on, and the keyboard goes to it
			objEvent_a.preventDefault();
			objEvent_a.stopPropagation();
			saveSelection();
			showCommandLine(true);
			getInput().focus();
		}
		else if ((objEvent_a.ctrlKey || objEvent_a.metaKey) && !objEvent_a.altKey)
		{
			// the usual keys are command lines too
			if ((strKey === 'b') || (strKey === 'i') || (strKey === 'u') || (strKey === 's') || (strKey === 'z') || (strKey === 'y') || (strKey === 'p'))
			{
				objEvent_a.preventDefault();
				saveSelection();
				m_objThis.execute({ b: 'bold', i: 'italic', u: 'underline', s: 'save', z: 'undo', y: 'redo', p: 'print' }[strKey]);
			}
		}
	};

	// pasting: the text alone (the usual choice: what comes from elsewhere brings its own fonts and clutter), or
	// with its formatting, cleaned, after  paste rich
	this.Document_onPaste = function(objEvent_a)
	{
		var objClipboard = (objEvent_a.originalEvent || objEvent_a).clipboardData;
		var strHTML = '';

		if (objClipboard)
		{
			objEvent_a.preventDefault();
			saveSelection();
			strHTML = m_blnPastePlain ? '' : String(objClipboard.getData('text/html') || '');
			if (strHTML.length > 0)
			{
				edit('insertHTML', sanitise(strHTML));
			}
			else
			{
				edit('insertText', String(objClipboard.getData('text/plain') || ''));
			}
		}
	};

	this.Document_onSelect = function()
	{
		saveSelection();
		updateStatus();
	};

	this.StructureItem_onClick = function(objEvent_a)
	{
		m_objThis.execute(String(objEvent_a.currentTarget.getAttribute('data-command')));
	};

	this.ViewButton_onClick = function()
	{
		viewMenuShow(!api.element('#' + m_strFormID, '.ge-wpview').hasClass('ge-wpview-open'));
	};

	// ------------------------------------------------------------------------------------------------
	// THE COMMANDS: command_<name>(arrArgs_a, fnDone_a). arrArgs_a: the command line's words after the command;
	// fnDone_a(strMessage_a, blnError_a): what to say in the command area when it is done.

	this.command_align = function(arrArgs_a, fnDone_a)
	{
		var objWays = { left: 'justifyLeft', centre: 'justifyCenter', center: 'justifyCenter', right: 'justifyRight', justify: 'justifyFull', full: 'justifyFull' };
		var strWay = String(arrArgs_a[0] || '').toLowerCase();

		if (objWays.hasOwnProperty(strWay))
		{
			editDone(edit(objWays[strWay], null), 'Aligned ' + strWay + '.', fnDone_a);
		}
		else
		{
			fnDone_a('align left | centre | right | justify', true);
		}
	};

	this.command_author = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			m_objProperties.author = arrArgs_a[0];
			changed();
			fnDone_a('Author: ' + arrArgs_a[0], false);
		}
		else
		{
			fnDone_a((m_objProperties.author.length > 0) ? ('Author: ' + m_objProperties.author) : 'author "name"', m_objProperties.author.length === 0);
		}
	};

	this.command_bold = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('bold', null), 'Bold.', fnDone_a);
	};

	this.command_bullets = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('insertUnorderedList', null), 'Bullets.', fnDone_a);
	};

	// chapter "title": a new chapter (a Heading 1 and a paragraph to write in) at the end of the book
	this.command_chapter = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			snapshot();
			getPage().append('<h1>' + api.escapeHTML(arrArgs_a[0]) + '</h1><p><br></p>');
			m_strTyped = getPage().html();
			caretToEnd();
			changed();
			restoreSelection();
			fnDone_a('Chapter ' + getPage().find('h1').length + ': ' + arrArgs_a[0], false);
		}
		else
		{
			fnDone_a('chapter "title"', true);
		}
	};

	this.command_clear = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('removeFormat', null), 'Formatting removed.', fnDone_a);
	};

	this.command_colour = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			editDone(edit('foreColor', arrArgs_a[0]), 'Colour ' + arrArgs_a[0] + '.', fnDone_a);
		}
		else
		{
			fnDone_a('colour <name or #rrggbb>', true);
		}
	};

	this.command_commandline = function(arrArgs_a, fnDone_a)
	{
		var strTo = String(arrArgs_a[0] || '').toLowerCase();

		if ((strTo.length > 0) && (strTo !== 'on') && (strTo !== 'off'))
		{
			fnDone_a('commandline [on|off]', true);
		}
		else
		{
			showCommandLine((strTo.length === 0) ? !m_blnCommandLine : (strTo === 'on'));
			if (m_blnCommandLine)
			{
				getInput().focus();
			}
			else
			{
				restoreSelection();
			}
			fnDone_a('', false);
		}
	};

	this.command_count = function(arrArgs_a, fnDone_a)
	{
		var objCounts = counts();

		fnDone_a(objCounts.words + ' words, ' + objCounts.characters + ' characters, ' + objCounts.paragraphs + ' paragraphs.', false);
	};

	// epub: the e-book made and handed over - a chapter for each Heading 1, the title and author from  title  and
	// author  (asked for when they have not been given)
	this.command_epub = function(arrArgs_a, fnDone_a)
	{
		var objBook = null;
		var strFilename = '';

		if (typeof window.zipStore !== 'function')
		{
			fnDone_a('The zip writer (zipstore.js) is not loaded.', true);
		}
		else if (getPage().text().replace(/\s/g, '').length === 0)
		{
			fnDone_a('Nothing to make a book from.', true);
		}
		else if (m_objProperties.title.length === 0)
		{
			fnDone_a('The book needs a title first:  title "name"  (and  author "name")', true);
		}
		else
		{
			objBook = buildEpub(m_objProperties.title, (m_objProperties.author.length > 0) ? m_objProperties.author : 'Unknown Author');
			strFilename = m_objProperties.title.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').toLowerCase() + '.epub';
			if (m_cbOnDownload)
			{
				m_cbOnDownload(new Blob([objBook.zip.toBytes()], { type: 'application/epub+zip' }), strFilename);
				fnDone_a('Made ' + strFilename + ': ' + objBook.chapters + ' chapter' + ((objBook.chapters === 1) ? '' : 's') + '.', false);
			}
			else
			{
				fnDone_a('Nowhere to hand the e-book to here.', true);
			}
		}
	};

	// find "text": the next place it is, from the caret on (round to the top after the last)
	this.command_find = function(arrArgs_a, fnDone_a)
	{
		var arrNodes = [];
		var arrFound = [];
		var objSelection = window.getSelection ? window.getSelection() : null;
		var objRange = null;
		var intAt = 0;
		var intStart = -1;
		var intPick = 0;
		var intI = 0;

		if ((arrArgs_a.length !== 1) || (arrArgs_a[0].length === 0))
		{
			fnDone_a('find "text"', true);
		}
		else
		{
			collectTextNodes(getPage()[0], arrNodes);
			for (intI = 0; intI < arrNodes.length; intI++)
			{
				intAt = arrNodes[intI].nodeValue.indexOf(arrArgs_a[0]);
				while (intAt >= 0)
				{
					arrFound.push({ node: arrNodes[intI], at: intAt, order: intI });
					// the one after where the caret is now is the one to show
					if ((intStart < 0) && m_objRange && (arrNodes[intI] === m_objRange.endContainer) && (intAt >= m_objRange.endOffset))
					{
						intStart = arrFound.length - 1;
					}
					intAt = arrNodes[intI].nodeValue.indexOf(arrArgs_a[0], intAt + arrArgs_a[0].length);
				}
				if ((intStart < 0) && m_objRange && (arrNodes[intI] === m_objRange.endContainer))
				{
					// none later in the caret's own text: the first in whatever follows
					intStart = arrFound.length;
				}
			}
			if (arrFound.length === 0)
			{
				fnDone_a('"' + arrArgs_a[0] + '" not found.', true);
			}
			else
			{
				intPick = ((intStart >= 0) && (intStart < arrFound.length)) ? intStart : 0;
				objRange = document.createRange();
				objRange.setStart(arrFound[intPick].node, arrFound[intPick].at);
				objRange.setEnd(arrFound[intPick].node, arrFound[intPick].at + arrArgs_a[0].length);
				m_objRange = objRange;
				if (objSelection)
				{
					objSelection.removeAllRanges();
					objSelection.addRange(objRange);
				}
				if (arrFound[intPick].node.parentNode && (typeof arrFound[intPick].node.parentNode.scrollIntoView === 'function'))
				{
					arrFound[intPick].node.parentNode.scrollIntoView(false);
				}
				updateStatus();
				fnDone_a('Found ' + (intPick + 1) + ' of ' + arrFound.length + '.', false);
			}
		}
	};

	this.command_font = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			editDone(edit('fontName', arrArgs_a[0]), 'Font ' + arrArgs_a[0] + '.', fnDone_a);
		}
		else
		{
			fnDone_a('font "name"', true);
		}
	};

	// goto <n>: to the nth heading (what a title down the side does when it is tapped)
	this.command_goto = function(arrArgs_a, fnDone_a)
	{
		var arrHeadings = headings();
		var intNumber = parseInt(arrArgs_a[0], 10);
		var objRange = null;

		if ((intNumber >= 1) && (intNumber <= arrHeadings.length))
		{
			objRange = document.createRange();
			objRange.selectNodeContents(arrHeadings[intNumber - 1]);
			objRange.collapse(true);
			m_objRange = objRange;
			restoreSelection();
			if (typeof arrHeadings[intNumber - 1].scrollIntoView === 'function')
			{
				arrHeadings[intNumber - 1].scrollIntoView(true);
			}
			updateStatus();
			fnDone_a(String(arrHeadings[intNumber - 1].textContent).replace(/^\s+|\s+$/g, ''), false);
		}
		else
		{
			fnDone_a((arrHeadings.length > 0) ? ('goto 1..' + arrHeadings.length) : 'No headings to go to.', true);
		}
	};

	this.command_heading = function(arrArgs_a, fnDone_a)
	{
		var intLevel = parseInt(arrArgs_a[0], 10);

		if ((intLevel >= 1) && (intLevel <= 6))
		{
			editDone(edit('formatBlock', '<h' + intLevel + '>'), 'Heading ' + intLevel + '.', fnDone_a);
		}
		else
		{
			fnDone_a('heading 1..6', true);
		}
	};

	// help: every command there is (the members named command_...), or  help <command>  for the button's note on one
	this.command_help = function(arrArgs_a, fnDone_a)
	{
		var arrNames = [];
		var objButton = null;
		var strName = '';
		var strLine = '';

		if (arrArgs_a.length === 1)
		{
			objButton = buttonByCode(arrArgs_a[0].toLowerCase());
			fnDone_a(objButton ? objButton.title : ('No note on ' + arrArgs_a[0] + '.'), !objButton);
		}
		else
		{
			for (strName in m_objThis)
			{
				if ((strName.indexOf('command_') === 0) && (typeof m_objThis[strName] === 'function'))
				{
					arrNames.push(strName.substring(8));
				}
			}
			arrNames.sort();
			// a few lines of them, so they fit the command area
			while (arrNames.length > 0)
			{
				strLine = arrNames.splice(0, m_HELPPERLINE).join(' ');
				fnDone_a(strLine, false);
			}
		}
	};

	this.command_indent = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('indent', null), 'Indented.', fnDone_a);
	};

	this.command_insert = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			editDone(edit('insertText', arrArgs_a[0]), 'Inserted.', fnDone_a);
		}
		else
		{
			fnDone_a('insert "text"', true);
		}
	};

	this.command_italic = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('italic', null), 'Italic.', fnDone_a);
	};

	this.command_load = function(arrArgs_a, fnDone_a)
	{
		var strName = (arrArgs_a.length === 1) ? m_objThis.fileName(arrArgs_a[0]) : '';

		if (strName.length === 0)
		{
			fnDone_a('load "name"', true);
		}
		else if (!m_cbOnLoad)
		{
			fnDone_a('Nowhere to load from here.', true);
		}
		else
		{
			confirmLose(function()
			{
				m_cbOnLoad(strName, function(strError_a, strContent_a)
				{
					if (strError_a.length > 0)
					{
						fnDone_a(strError_a, true);
					}
					else
					{
						if ((formatOf(strName) === 'doc') && (strContent_a.indexOf('<') < 0))
						{
							fnDone_a('That is a Word file as Word writes it, which is not read yet. A .doc saved from here is.', true);
						}
						else
						{
							m_strName = strName;
							m_objThis.setDocument(strContent_a, formatOf(strName));
							fnDone_a('Loaded ' + strName + '.', false);
						}
					}
				});
			}, fnDone_a);
		}
	};

	// markdown: the document's text, typed or pasted as Markdown, becomes headings, lists and emphasis
	this.command_markdown = function(arrArgs_a, fnDone_a)
	{
		var objElement = getPage()[0];
		var arrLines = [];
		var intI = 0;

		for (intI = 0; intI < objElement.childNodes.length; intI++)
		{
			arrLines.push(String(objElement.childNodes[intI].textContent));
		}
		if (arrLines.join('').replace(/\s/g, '').length === 0)
		{
			fnDone_a('Nothing to convert.', true);
		}
		else
		{
			snapshot();
			getPage().html(sanitise(markdownToHTML(arrLines.join('\n'))));
			m_strTyped = getPage().html();
			caretToEnd();
			changed();
			fnDone_a('Markdown converted: ' + headings().length + ' headings.', false);
		}
	};

	// new, or  new letter | document | book
	this.command_new = function(arrArgs_a, fnDone_a)
	{
		var strKind = String(arrArgs_a[0] || 'document').toLowerCase();

		if ((strKind === 'letter') || (strKind === 'document') || (strKind === 'book'))
		{
			confirmLose(function()
			{
				m_strName = '';
				m_objProperties = { kind: strKind, title: '', author: '' };
				// (a letter has no headings to show down the side; a book is all about them)
				m_blnStructure = (strKind !== 'letter') && m_objViewSaved.structure;
				m_objThis.setValue(starter(strKind));
				fnDone_a('New ' + strKind + '.', false);
			}, fnDone_a);
		}
		else
		{
			fnDone_a('new letter | document | book', true);
		}
	};

	this.command_numbers = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('insertOrderedList', null), 'Numbers.', fnDone_a);
	};

	this.command_outdent = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('outdent', null), 'Outdented.', fnDone_a);
	};

	this.command_pagebreak = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('insertHTML', '<div class="ge-wppagebreak gs-wppagebreak" contenteditable="false"></div><p><br></p>'), 'Page break.', fnDone_a);
	};

	this.command_paragraph = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('formatBlock', '<p>'), 'Normal paragraph.', fnDone_a);
	};

	this.command_paste = function(arrArgs_a, fnDone_a)
	{
		var strHow = String(arrArgs_a[0] || '').toLowerCase();

		if ((strHow === 'plain') || (strHow === 'rich'))
		{
			m_blnPastePlain = (strHow === 'plain');
			fnDone_a('Pasting brings ' + (m_blnPastePlain ? 'the text only.' : 'the formatting too.'), false);
		}
		else
		{
			fnDone_a('paste plain | rich', true);
		}
	};

	// print: the document alone in a frame of its own, printed, and the frame gone
	this.command_print = function(arrArgs_a, fnDone_a)
	{
		var objFrame = document.createElement('iframe');
		var objFrameDocument = null;

		objFrame.className = 'gs-wpprintframe';
		document.body.appendChild(objFrame);
		objFrameDocument = objFrame.contentWindow ? objFrame.contentWindow.document : null;
		if (objFrameDocument && (typeof objFrame.contentWindow.print === 'function'))
		{
			objFrameDocument.open();
			objFrameDocument.write('<!DOCTYPE html><html><head><title>' + api.escapeHTML(m_strName) + '</title><style>body { font-family: Georgia, serif; font-size: 12pt; } ' +
				'table { border-collapse: collapse; } td, th { border: 1px solid #000; padding: 4px 8px; } .gs-wppagebreak { page-break-after: always; }</style></head><body>' +
				getPage().html() + '</body></html>');
			objFrameDocument.close();
			objFrame.contentWindow.focus();
			objFrame.contentWindow.print();
			fnDone_a('Sent to the printer.', false);
		}
		else
		{
			fnDone_a('Nothing to print with here.', true);
		}
		setTimeout(function()
		{
			if (objFrame.parentNode)
			{
				objFrame.parentNode.removeChild(objFrame);
			}
		}, 1000);
	};

	this.command_quit = function(arrArgs_a, fnDone_a)
	{
		confirmLose(function()
		{
			fnDone_a('', false);
			if (m_cbOnQuit)
			{
				m_cbOnQuit();
			}
		}, fnDone_a);
	};

	this.command_redo = function(arrArgs_a, fnDone_a)
	{
		if (m_arrRedo.length > 0)
		{
			m_arrUndo.push(getPage().html());
			getPage().html(m_arrRedo.pop());
			m_strTyped = getPage().html();
			caretToEnd();
			changed();
			fnDone_a('Redone.', false);
		}
		else
		{
			fnDone_a('Nothing to redo.', true);
		}
	};

	// replace "old" "new": every place the old text is (within a run of text of one format), and how many
	this.command_replace = function(arrArgs_a, fnDone_a)
	{
		var arrNodes = [];
		var arrParts = null;
		var intCount = 0;
		var intI = 0;

		if ((arrArgs_a.length !== 2) || (arrArgs_a[0].length === 0))
		{
			fnDone_a('replace "old" "new"', true);
		}
		else
		{
			collectTextNodes(getPage()[0], arrNodes);
			for (intI = 0; intI < arrNodes.length; intI++)
			{
				arrParts = arrNodes[intI].nodeValue.split(arrArgs_a[0]);
				if (arrParts.length > 1)
				{
					if (intCount === 0)
					{
						snapshot();
					}
					intCount += arrParts.length - 1;
					arrNodes[intI].nodeValue = arrParts.join(arrArgs_a[1]);
				}
			}
			if (intCount > 0)
			{
				m_objRange = null;
				m_strTyped = getPage().html();
				changed();
				fnDone_a(intCount + ' replaced.', false);
			}
			else
			{
				fnDone_a('"' + arrArgs_a[0] + '" not found.', true);
			}
		}
	};

	this.command_rule = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('insertHorizontalRule', null), 'Rule.', fnDone_a);
	};

	// save, or  save "name"  to save under that name from now on
	this.command_save = function(arrArgs_a, fnDone_a)
	{
		var strName = (arrArgs_a.length === 1) ? m_objThis.fileName(arrArgs_a[0]) : m_strName;

		if (strName.length === 0)
		{
			fnDone_a('save "name"', true);
		}
		else if (!m_cbOnSave)
		{
			fnDone_a('Nowhere to save to here.', true);
		}
		else
		{
			m_cbOnSave(strName, m_objThis.getDocument(formatOf(strName)), function(strError_a)
			{
				if (strError_a.length > 0)
				{
					fnDone_a(strError_a, true);
				}
				else
				{
					m_strName = strName;
					m_strSaved = getPage().html();
					m_strSavedProperties = JSON.stringify(m_objProperties);
					updateStatus();
					fnDone_a('Saved ' + strName + '.', false);
				}
			});
		}
	};

	// size <points>: the browser only knows seven sizes, so the selection is marked with the biggest and the mark
	// is then turned into the size asked for
	this.command_size = function(arrArgs_a, fnDone_a)
	{
		var intPoints = parseInt(arrArgs_a[0], 10);
		var blnOk = false;

		if ((intPoints >= 6) && (intPoints <= 144))
		{
			blnOk = edit('fontSize', '7');
			getPage().find('font[size="7"]').removeAttr('size').css('font-size', intPoints + 'pt');
			m_strTyped = getPage().html();
			editDone(blnOk, intPoints + ' point.', fnDone_a);
		}
		else
		{
			fnDone_a('size 6..144', true);
		}
	};

	this.command_strike = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('strikeThrough', null), 'Struck through.', fnDone_a);
	};

	this.command_structure = function(arrArgs_a, fnDone_a)
	{
		var strTo = String(arrArgs_a[0] || '').toLowerCase();

		if ((strTo.length > 0) && (strTo !== 'on') && (strTo !== 'off'))
		{
			fnDone_a('structure [on|off]', true);
		}
		else
		{
			m_blnStructure = (strTo.length === 0) ? !m_blnStructure : (strTo === 'on');
			updateStructure();
			viewApply();
			fnDone_a(m_blnStructure ? (headings().length + ' headings.') : '', false);
		}
	};

	this.command_table = function(arrArgs_a, fnDone_a)
	{
		var intRows = parseInt(arrArgs_a[0], 10);
		var intColumns = parseInt(arrArgs_a[1], 10);
		var strHTML = '';
		var intR = 0;
		var intC = 0;

		if ((intRows >= 1) && (intRows <= 100) && (intColumns >= 1) && (intColumns <= 20))
		{
			strHTML = '<table class="gs-wptable"><tbody>';
			for (intR = 0; intR < intRows; intR++)
			{
				strHTML += '<tr>';
				for (intC = 0; intC < intColumns; intC++)
				{
					strHTML += '<td><br></td>';
				}
				strHTML += '</tr>';
			}
			strHTML += '</tbody></table><p><br></p>';
			editDone(edit('insertHTML', strHTML), 'Table ' + intRows + ' by ' + intColumns + '.', fnDone_a);
		}
		else
		{
			fnDone_a('table <rows 1..100> <columns 1..20>', true);
		}
	};

	this.command_title = function(arrArgs_a, fnDone_a)
	{
		if (arrArgs_a.length === 1)
		{
			m_objProperties.title = arrArgs_a[0];
			changed();
			fnDone_a('Title: ' + arrArgs_a[0], false);
		}
		else
		{
			fnDone_a((m_objProperties.title.length > 0) ? ('Title: ' + m_objProperties.title) : 'title "name"', m_objProperties.title.length === 0);
		}
	};

	// towiki: the document as CyborgWiki text (to paste into a wiki page)
	this.command_towiki = function(arrArgs_a, fnDone_a)
	{
		var objElement = getPage()[0];
		var arrLines = [];
		var intI = 0;

		for (intI = 0; intI < objElement.childNodes.length; intI++)
		{
			arrLines.push(nodeToWiki(objElement.childNodes[intI]));
		}
		snapshot();
		getPage().html('<p>' + api.escapeHTML(arrLines.join('\n')).split('\n').join('</p><p>') + '</p>');
		m_strTyped = getPage().html();
		caretToEnd();
		changed();
		fnDone_a('The document is now wiki text (undo puts it back).', false);
	};

	this.command_underline = function(arrArgs_a, fnDone_a)
	{
		editDone(edit('underline', null), 'Underlined.', fnDone_a);
	};

	this.command_undo = function(arrArgs_a, fnDone_a)
	{
		if (m_arrUndo.length > 0)
		{
			m_arrRedo.push(getPage().html());
			getPage().html(m_arrUndo.pop());
			m_strTyped = getPage().html();
			caretToEnd();
			changed();
			fnDone_a('Undone.', false);
		}
		else
		{
			fnDone_a('Nothing to undo.', true);
		}
	};

	// view: the parts of the window shown or hidden - the View menu's ticks and each part's little x run this.
	// view  alone says how they stand;  view ruler  flips one;  view ruler off  sets it. What is set here is kept
	// for the user (Esc and  commandline / structure  are for the moment only)
	this.command_view = function(arrArgs_a, fnDone_a)
	{
		var strPart = String(arrArgs_a[0] || '').toLowerCase();
		var strTo = String(arrArgs_a[1] || '').toLowerCase();
		var objStates = viewStates();
		var arrSaid = [];
		var strCaption = '';
		var blnShow = false;
		var intI = 0;

		for (intI = 0; intI < m_arrViewParts.length; intI++)
		{
			arrSaid.push(m_arrViewParts[intI].code + ' ' + (objStates[m_arrViewParts[intI].code] ? 'on' : 'off'));
			if (m_arrViewParts[intI].code === strPart)
			{
				strCaption = m_arrViewParts[intI].caption;
			}
		}
		if (arrArgs_a.length === 0)
		{
			fnDone_a(arrSaid.join(', '), false);
		}
		else if ((strCaption.length === 0) || ((strTo.length > 0) && (strTo !== 'on') && (strTo !== 'off')))
		{
			fnDone_a('view format|ruler|structure|commandline [on|off]', true);
		}
		else
		{
			blnShow = (strTo.length === 0) ? !objStates[strPart] : (strTo === 'on');
			viewSet(strPart, blnShow);
			m_objViewSaved[strPart] = blnShow;
			updateStructure();
			viewApply();
			updateStatus();
			viewKeep();
			if ((strPart === 'commandline') && blnShow)
			{
				getInput().focus();
			}
			fnDone_a(strCaption + (blnShow ? ' shown.' : ' hidden.'), false);
		}
	};

	// wiki: the document's text, typed or pasted as CyborgWiki text, becomes the formatted document
	this.command_wiki = function(arrArgs_a, fnDone_a)
	{
		var objElement = getPage()[0];
		var arrLines = [];
		var intI = 0;

		for (intI = 0; intI < objElement.childNodes.length; intI++)
		{
			arrLines.push(String(objElement.childNodes[intI].textContent));
		}
		if (typeof window.cyborgWikiToHtml !== 'function')
		{
			fnDone_a('The wiki (cyborgWiki.js) is not loaded.', true);
		}
		else if (arrLines.join('').replace(/\s/g, '').length === 0)
		{
			fnDone_a('Nothing to convert.', true);
		}
		else
		{
			snapshot();
			getPage().html(sanitise(wikiToHTML(arrLines.join('\n'))));
			m_strTyped = getPage().html();
			caretToEnd();
			changed();
			fnDone_a('Wiki text converted.', false);
		}
	};

	// ------------------------------------------------------------------------------------------------

	// a command line run: its first word names the member  command_<word>  (or a short name for one), which is
	// called with the rest of the words. Every button and key comes through here.
	this.execute = function(strLine_a)
	{
		var arrWords = parse(String(strLine_a));
		var strCommand = (arrWords.length > 0) ? arrWords[0].toLowerCase() : '';
		var blnResult = false;

		if (m_objAliases.hasOwnProperty(strCommand))
		{
			strCommand = m_objAliases[strCommand];
		}
		if (strCommand.length > 0)
		{
			m_arrHistory.push(String(strLine_a));
			m_intHistory = m_arrHistory.length;
			output('> ' + strLine_a, false);
			if (m_blnReadOnly && (strCommand !== 'quit') && (strCommand !== 'find') && (strCommand !== 'count') && (strCommand !== 'help') && (strCommand !== 'print') && (strCommand !== 'commandline') && (strCommand !== 'structure') && (strCommand !== 'goto') && (strCommand !== 'epub') && (strCommand !== 'load') && (strCommand !== 'view'))
			{
				output('The document is read only.', true);
			}
			else if (typeof m_objThis['command_' + strCommand] === 'function')
			{
				blnResult = true;
				m_objThis['command_' + strCommand](arrWords.slice(1), function(strMessage_a, blnError_a)
				{
					if (strMessage_a.length > 0)
					{
						output(strMessage_a, blnError_a);
					}
				});
			}
			else
			{
				output('No such command: ' + strCommand + '  (help lists them)', true);
			}
		}

		return blnResult;
	};

	// a document's file name: the extension added when none was given
	this.fileName = function(strName_a)
	{
		var strResult = String(strName_a).replace(/^\s+|\s+$/g, '');

		if ((strResult.length > 0) && (strResult.lastIndexOf('.') <= strResult.lastIndexOf(':')))
		{
			strResult += PLAINTEXT_EXTENSION;
		}

		return strResult;
	};

	this.focus = function()
	{
		getPage().focus();
	};

	// the document as it is kept in a file of that kind: its own (JSON, the text as HTML in it, with what it is and
	// its title and author), plain text, Markdown, wiki text, or a page Microsoft Word opens as a document
	this.getDocument = function(strFormat_a)
	{
		var strResult = '';
		var objElement = getPage()[0];
		var arrLines = [];
		var intI = 0;

		if ((strFormat_a === 'txt') || (strFormat_a === 'md') || (strFormat_a === 'wiki'))
		{
			for (intI = 0; intI < objElement.childNodes.length; intI++)
			{
				if (strFormat_a === 'md')
				{
					arrLines.push(nodeToMarkdown(objElement.childNodes[intI]));
				}
				else if (strFormat_a === 'wiki')
				{
					arrLines.push(nodeToWiki(objElement.childNodes[intI]));
				}
				else
				{
					arrLines.push(String(objElement.childNodes[intI].textContent));
				}
			}
			// (Markdown wants a blank line between paragraphs; wiki and plain text a line each)
			strResult = arrLines.join((strFormat_a === 'md') ? '\n\n' : '\n') + '\n';
		}
		else if (strFormat_a === 'doc')
		{
			strResult = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">' +
				'<title>' + api.escapeHTML(m_objProperties.title) + '</title><style>body { font-family: Georgia, serif; font-size: 12pt; } table { border-collapse: collapse; } td, th { border: 1px solid #000; padding: 4px 8px; }</style></head><body>' +
				getPage().html().replace(/<div class="ge-wppagebreak[^>]*><\/div>/g, '<br clear="all" style="page-break-before: always">') + '</body></html>';
		}
		else
		{
			strResult = JSON.stringify({ format: PLAINTEXT_FORMAT, version: PLAINTEXT_VERSION, name: m_strName, kind: m_objProperties.kind, title: m_objProperties.title, author: m_objProperties.author, html: getPage().html() });
		}

		return strResult;
	};

	this.getName = function()
	{
		return m_strName;
	};

	this.getOutput = function()
	{
		return m_arrOutput;
	};

	this.getProperties = function()
	{
		return m_objProperties;
	};

	this.getValue = function()
	{
		return getPage().html();
	};

	this.isCommandLineShown = function()
	{
		return m_blnCommandLine;
	};

	this.isModified = function()
	{
		return isModified();
	};

	this.render = function()
	{
		var strHTML = renderAll();

		if (m_strTarget.length > 0)
		{
			api.element('#' + m_strFormID, '.' + m_strTarget).html(strHTML);
		}
		else
		{
			api.element('#' + m_strFormID).html(strHTML);
		}
		bindEvents();
		m_objThis.setValue(m_objParameters.initialvalue || '');
		showCommandLine(m_blnCommandLine);
		output('PlainText. Esc turns this command line on and off; help lists the commands.', false);
		if (!m_blnReadOnly && m_cbOnViewLoad)
		{
			// the View ticks as the user left them
			m_cbOnViewLoad(function(objSaved_a)
			{
				var intI = 0;

				if (objSaved_a)
				{
					for (intI = 0; intI < m_arrViewParts.length; intI++)
					{
						if (typeof objSaved_a[m_arrViewParts[intI].code] === 'boolean')
						{
							m_objViewSaved[m_arrViewParts[intI].code] = objSaved_a[m_arrViewParts[intI].code];
						}
					}
					m_blnFormat = m_objViewSaved.format;
					m_blnRuler = m_objViewSaved.ruler;
					m_blnStructure = m_objViewSaved.structure && (m_objProperties.kind !== 'letter');
					m_blnCommandLine = m_objViewSaved.commandline;
					updateStructure();
					viewApply();
					updateStatus();
				}
			});
		}

		return strHTML;
	};

	// a file's content becomes the document: by its kind - its own (JSON), Markdown, wiki text, a page (.doc as saved
	// here, or any HTML), plain text
	this.setDocument = function(strContent_a, strFormat_a)
	{
		var objSaved = null;
		var strHTML = '';

		try
		{
			objSaved = JSON.parse(strContent_a);
		}
		catch (objError_a)
		{
			objSaved = null;
		}
		m_objProperties = { kind: 'document', title: '', author: '' };
		if (objSaved && (objSaved.format === PLAINTEXT_FORMAT) && (typeof objSaved.html === 'string'))
		{
			strHTML = objSaved.html;
			m_objProperties = { kind: String(objSaved.kind || 'document'), title: String(objSaved.title || ''), author: String(objSaved.author || '') };
			m_blnStructure = (m_objProperties.kind !== 'letter') && m_objViewSaved.structure;
		}
		else if (strFormat_a === 'md')
		{
			strHTML = markdownToHTML(strContent_a);
		}
		else if ((strFormat_a === 'wiki') && (typeof window.cyborgWikiToHtml === 'function'))
		{
			strHTML = wikiToHTML(strContent_a);
		}
		else if ((strFormat_a !== 'txt') && (/<\w+[^>]*>/).test(strContent_a))
		{
			// a page: what is in its body
			strHTML = /<body[^>]*>([\s\S]*)<\/body>/i.test(strContent_a) ? (/<body[^>]*>([\s\S]*)<\/body>/i).exec(strContent_a)[1] : strContent_a;
		}
		else
		{
			// plain text: a paragraph a line
			strHTML = '<p>' + api.escapeHTML(strContent_a).split(/\r?\n/).join('</p><p>') + '</p>';
			strHTML = strHTML.replace(/<p><\/p>/g, '<p><br></p>');
		}
		m_objThis.setValue(strHTML);
	};

	// the document set (and this is what "unchanged" means from now on)
	this.setValue = function(strHTML_a)
	{
		var strHTML = sanitise(String(strHTML_a));

		getPage().html(strHTML.length > 0 ? strHTML : '<p><br></p>');
		m_strSaved = getPage().html();
		m_strSavedProperties = JSON.stringify(m_objProperties);
		m_strTyped = m_strSaved;
		m_arrUndo = [];
		m_arrRedo = [];
		m_objRange = null;
		updateStatus();
		updateStructure();
	};

	// ============================================
	// INITIALIZATION
	// ============================================

	m_objThis.render();
}
