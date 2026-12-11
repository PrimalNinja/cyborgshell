// the Wiki viewer (a core form) and the formRenderer's wiki datatype on js/cyborgWiki.js, in a DOM (jsdom)
// usage: node test-wiki.js <repository dir>      needs jsdom (NODE_PATH)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var JSDOM = require('jsdom').JSDOM;

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

console.log('Wiki: the renderer, the wiki datatype, the Wiki form');

// CLAUDE FUCKUP NEXT LINE: a self-running function
(function()
{
	var objWindow = new JSDOM('<!DOCTYPE html><html><body><div id="W1" style="width: 700px; height: 500px;"><div class="ge-formbody"></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
	var objFiles = {
		'pic.jpg': '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//2Q==',
		'default.wiki': '= Home =\n\nWelcome. See [[page2|the second page]] and [https://example.com|the web].\n\n[[Image:pic.jpg|A picture]]\n\n* one\n* two\n\n<code>print("<b>")</code>',
		'page2.wiki': '== Page two ==\n\nBack to [[default|home]].'
	};
	var arrLoaded = [];
	var arrOpened = [];
	var arrAlerts = [];
	var objForm = null;
	var objAPI = null;
	var strHTML = '';
	var arrLinks = [];

	function q(strSelector_a) { return objWindow.document.querySelector(strSelector_a); }
	function click(objElement_a) { objElement_a.dispatchEvent(new objWindow.Event('click', { bubbles: true })); }

	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, '3p', 'jquery-2.2.4.js'), 'utf8'));
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'formRenderer.js'), 'utf8') + '\nwindow.formRenderer = formRenderer;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'js', 'cyborgWiki.js'), 'utf8') + '\nwindow.cyborgWikiToHtml = cyborgWikiToHtml;');
	objWindow.eval(g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'wikiform.js'), 'utf8') + '\nwindow.WikiForm = WikiForm;');

	// the renderer on its own
	strHTML = objWindow.cyborgWikiToHtml(objFiles['default.wiki'], '', 'files/', [{ placeholder: '%X%', value: 'y' }]);
	check(/<span class="gscw-heading gecw-heading">\s*Home\s*<\/span>/.test(strHTML) && /data-wiki="page2"/.test(strHTML) && /class="gscw-link" href="https:\/\/example.com" target="_blank"/.test(strHTML) && /<img class="gscw-image gecw-image" data-image="pic.jpg" src="files\/pic.jpg"/.test(strHTML) && /<ul class="gscw-list"><li>one<\/li><li>two<\/li><\/ul>/.test(strHTML) && /<pre class="gscw-code">print\("&lt;b&gt;"\)<\/pre>/.test(strHTML), 'renderer: heading, internal link (data-wiki), external link, internal image (data-image, src from the folder given), list, escaped code', strHTML);

	objAPI = {
		toolbarFit: function() { }, element: function(a_a, b_a) { return b_a ? objWindow.$(a_a).find(b_a) : objWindow.$(a_a); },
		isFunction: function(f_a) { return typeof f_a === 'function'; },
		// an image comes back base64 with the load's encoding metadata, as the shell's load answers
		loadFile: function(strFile_a, cb_a) { arrLoaded.push(strFile_a); setTimeout(function() { cb_a(objFiles.hasOwnProperty(strFile_a) ? (/\.jpg$/.test(strFile_a) ? { error: '', content: objFiles[strFile_a], encoding: 'base64' } : { error: '', content: objFiles[strFile_a] }) : { error: 'File does not exist.', content: '' }); }, 0); },
		listFiles: function(strPattern_a, cb_a) { setTimeout(function() { cb_a([{ filename: 'default.wiki' }, { filename: 'page2.wiki' }, { filename: 'pic.jpg' }], { folder: '/home/demo/' }); }, 0); },
		openApplication: function(strForm_a, strO_a, strU_a, objParams_a) { arrOpened.push({ form: strForm_a, parameters: objParams_a }); },
		getOpener: function() { return { userID: 'root1', orientation: '^' }; },
		dialogAlert: function(strMessage_a) { arrAlerts.push(strMessage_a); }
	};

	// the datatype inside a form of its own
	objForm = new objWindow.formRenderer(objAPI, 'W1', { fill: true, readonly: true, target: 'ge-formbody', layoutSections: [
		{ id: 's', caption: '', containers: [{ id: 'c', type: 'verticalcontainer', name: 'PAGE', caption: '', label: '', children: [
			{ id: 'f', type: 'wiki', name: 'TEXT', caption: '', label: '', container: false, imageurl: '/img/', value: 'start [[a|A]]', cbOnLink: function(strPage_a, strContainer_a, strField_a) { arrLinks.push(strPage_a + ':' + strContainer_a + ':' + strField_a); } }
		] }] }
	] });
	check(q('#W1 .gecr-wiki.ge-field-PAGE__TEXT') !== null && /start/.test(q('#W1 .gecr-wiki').textContent) && objForm.getData().PAGE__TEXT === 'start [[a|A]]', 'wiki datatype: drawn in a white box; its value is the wiki text', JSON.stringify(objForm.getData()));
	click(q('#W1 .gecr-wiki .gecw-internallink'));
	check(arrLinks.join(',') === 'a:PAGE:TEXT', 'wiki datatype: an internal link goes to cbOnLink with the page name, not to a URL', arrLinks.join(','));
	objForm.setFieldValue('PAGE', 'TEXT', "'''bold''' [[Image:x.png|X]] [[b|B]]");
	check(/<span class="gscw-bold gecw-bold">bold<\/span>/.test(q('#W1 .gecr-wiki').innerHTML) && /src="\/img\/x.png"/.test(q('#W1 .gecr-wiki').innerHTML) && objForm.getFieldValue('PAGE', 'TEXT') === "'''bold''' [[Image:x.png|X]] [[b|B]]", 'wiki datatype: setFieldValue draws again (images from imageurl); getFieldValue gives the text', q('#W1 .gecr-wiki').innerHTML);
	click(q('#W1 .gecr-wiki .gecw-internallink'));
	objForm.setData({ PAGE__TEXT: 'plain' });
	check(arrLinks[1] === 'b:PAGE:TEXT' && q('#W1 .gecr-wiki').textContent.trim() === 'plain', 'wiki datatype: links bound again after a redraw; setData too', arrLinks.join(','));

	// the Wiki form: default.wiki from the space, links, back, home, open, edit
	objWindow.$('#W1 .ge-formbody').html('');
	objForm = new objWindow.WikiForm('W1', objAPI, {});
	objForm.Form_onLoad();
	setTimeout(function()
	{
		check(/Welcome/.test(q('#W1 .gecr-wiki').textContent) && arrLoaded.indexOf('default.wiki') !== -1 && arrLoaded.indexOf('pic.jpg') !== -1 && /src="data:image\/jpeg;base64,/.test(q('#W1 .gecr-wiki').innerHTML) && q('#W1 .ge-wkstatus').textContent === 'default.wiki', 'wiki form: opens default.wiki of the space, images from the space\'s folder, the page named in the status', arrLoaded.join(','));
		click(q('#W1 .gecr-wiki .gecw-internallink'));
		setTimeout(function()
		{
			check(/Page two/.test(q('#W1 .gecr-wiki').textContent) && arrLoaded[arrLoaded.length - 1] === 'page2.wiki', 'wiki form: an internal link opens that page (.wiki added)', arrLoaded.join(','));
			click(q('#W1 .ge-wkback'));
			setTimeout(function()
			{
				check(/Welcome/.test(q('#W1 .gecr-wiki').textContent), 'wiki form: Back', q('#W1 .ge-wkstatus').textContent);
				click(q('#W1 .ge-wkopen'));
				check(arrOpened.length === 1 && arrOpened[0].form === 'FileListerForm' && arrOpened[0].parameters.extensions[0] === 'wiki', 'wiki form: Open lists the space\'s .wiki files', JSON.stringify(arrOpened));
				arrOpened[0].parameters.cbOnChoose('page2.wiki');
				setTimeout(function()
				{
					check(/Page two/.test(q('#W1 .gecr-wiki').textContent), 'wiki form: the page chosen opens', '');
					click(q('#W1 .ge-wkedit'));
					check(arrOpened.length === 2 && arrOpened[1].form === 'TextEditorForm' && arrOpened[1].parameters.filename === 'page2.wiki', 'wiki form: Edit opens the page in the Text Editor', JSON.stringify(arrOpened[1]));
					click(q('#W1 .ge-wkhome'));
					setTimeout(function()
					{
						check(/Welcome/.test(q('#W1 .gecr-wiki').textContent), 'wiki form: Home', '');
						// a page that is not there
						objForm.getFormRenderer().setFieldValue('PAGE', 'TEXT', '[[nowhere|Nowhere]]');
						click(q('#W1 .gecr-wiki .gecw-internallink'));
						setTimeout(function()
						{
							check(arrAlerts.length === 1 && /no page nowhere.wiki/.test(arrAlerts[0]), 'wiki form: a missing page is said in a dialog', arrAlerts.join('|'));
							// text given instead of a file (an application's help), no Open / Edit
							objWindow.$('#W1 .ge-formbody').html('');
							objForm = new objWindow.WikiForm('W1', objAPI, { text: '= Help =\nhello', title: 'Help' });
							objForm.Form_onLoad();
							setTimeout(function()
							{
								check(/hello/.test(q('#W1 .gecr-wiki').textContent) && q('#W1 .ge-wkopen') === null && q('#W1 .ge-wkedit') === null, 'wiki form: shows wiki text given to it (help pages), without Open / Edit', q('#W1 .ge-formbody').innerHTML.substring(0, 200));
								// nothing in the space: CyborgWiki's demo page from d: (its pictures and page 2 from d: too)
								delete objFiles['default.wiki'];
								objFiles['d:cyborgwiki.wiki'] = g_fs.readFileSync(g_path.join(g_strRootDir, 'home', 'desktop', 'cyborgwiki.wiki'), 'utf8');
								objFiles['d:cyborgwiki-example.jpg'] = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//2Q==';
								objWindow.$('#W1 .ge-formbody').html('');
								objForm = new objWindow.WikiForm('W1', objAPI, {});
								objForm.Form_onLoad();
								setTimeout(function()
								{
									check(/Summary Of Features/.test(q('#W1 .gecr-wiki').textContent) && q('#W1 .gecr-wiki table.gecw-table') !== null && arrLoaded.indexOf('d:cyborgwiki.wiki') !== -1 && arrLoaded.indexOf('d:cyborgwiki-example.jpg') !== -1 && /CyborgWiki demo page/.test(q('#W1 .ge-wkstatus').textContent), 'wiki form: with no default.wiki it shows CyborgWiki\'s demo page from d:, its picture read from d: too', arrLoaded.join(','));
									console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
									process.exit((g_intFailed > 0) ? 1 : 0);
								}, 50);
							}, 50);
						}, 50);
					}, 50);
				}, 50);
			}, 50);
		}, 50);
	}, 100);
})();
