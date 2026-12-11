// YouTubeForm - the YouTube library: ONE file, youtube-library.json in the user's data folder (u: = home-data/<user>,
// never the home), its videos handed to the desktop's generic RecordListerForm / RecordForm as VIDEO records through
// the entity's own store (youTubeLibraryStore) - listed, added, changed, viewed and deleted there; nothing of the video
// is coded as a form here, only the entity definition (youTubeVideoEntity): the layout (the link, the category, the
// description, the video's ID worked out from the link), the columns, Play (a YouTubePlayerForm window of its own; a
// double tap too), and the words. Parameters: { curated: true } lists for visitors - Play and View only. What an
// earlier version left in the home (youtube-library.json, VIDEO--*.json, SYSTEMFORM--VIDEO.json) is folded into the
// library and removed from the home when the library opens.
// (c) 2026 Cyborg Unicorn Pty Ltd - MIT License

var YOUTUBE_VIDEO_FORMVERSION = 1;	// bump when youTubeVideoLayout changes
var YOUTUBE_LIBRARY_FILE = 'u:youtube-library.json';	// the library: one file in the user's data folder (home-data)
var YOUTUBE_LIBRARY_OLDFILE = 'youtube-library.json';	// where it was before: the user's home
var g_strYouTubeLastCategory = '';	// the category of the last video added, offered for the next

// a YouTube link or a bare ID as the 11-character video ID, '' when it is neither
function youTubeVideoID(strText_a)
{
	var strText = String(strText_a || '').trim();
	var arrMatch = strText.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/);
	var strResult = '';

	if (arrMatch)
	{
		strResult = arrMatch[1];
	}
	else if (/^[A-Za-z0-9_-]{11}$/.test(strText))
	{
		strResult = strText;
	}

	return strResult;
}

// the VIDEO form: the link, the category, the description, and the video's ID worked out from the link, hidden
function youTubeVideoLayout(objAPI_a)
{
	return [
		{
			id: 'section-youtubevideo',
			caption: 'Video details',
			containers: [
				{
					id: 'container-youtubevideo',
					type: 'verticalcontainer',
					caption: 'Video details',
					name: 'VIDEO',
					label: 'Video details',
					children: [
						{ id: 'field-youtubevideo-url', type: 'url', caption: 'Link', label: 'YouTube link (or its ID)', name: 'URL', container: false },
						{ id: 'field-youtubevideo-category', type: 'textbox', caption: 'Category', label: 'Category', name: 'CATEGORY', container: false },
						{ id: 'field-youtubevideo-description', type: 'textbox', caption: 'Description', label: 'Description', name: 'DESCRIPTION', container: false },
						{ id: 'field-youtubevideo-videoid', type: 'textbox', caption: 'Video ID', label: 'Video ID', name: 'VIDEOID', visible: false, container: false }
					]
				}
			]
		}
	];
}

// what was kept in the user's home before the library had its own folder (the old library file, the one-file-a-video
// records and their system form) folded into the library and taken out of the home: cb_a() when done. Nothing is
// deleted from the home unless the library was written.
function youTubeLibraryFold(objAPI_a, cb_a)
{
	youTubeLibraryLoad(objAPI_a, function(objLibrary_a, blnOk_a)
	{
		if (!blnOk_a)
		{
			cb_a();
		}
		else
		{
			objAPI_a.listFiles('*.json', function(arrFiles_a)
			{
				var arrOld = [];
				var objKnown = {};
				var intAdded = 0;
				var intI = 0;
				var strName = '';

				function add(objVideo_a)
				{
					var strID = String((objVideo_a && objVideo_a.id) || '');
					if ((strID.length > 0) && !objKnown[strID])
					{
						objKnown[strID] = true;
						objLibrary_a.videos.push(objVideo_a);
						intAdded++;
					}
				}

				function remove()
				{
					if (intI < arrOld.length)
					{
						objAPI_a.deleteFile(arrOld[intI], function()
						{
							intI++;
							remove();
						});
					}
					else
					{
						cb_a();
					}
				}

				function next()
				{
					if (intI < arrOld.length)
					{
						objAPI_a.loadFile(arrOld[intI], function(objResponse_a)
						{
							var objOld = null;
							var objRecord = null;
							var intV = 0;
							try { objOld = (objResponse_a && objResponse_a.content) ? JSON.parse(objResponse_a.content) : null; } catch (objError_a) { objOld = null; }
							if (objOld && (Object.prototype.toString.call(objOld.videos) === '[object Array]'))
							{
								for (intV = 0; intV < objOld.videos.length; intV++)
								{
									add(objOld.videos[intV]);
								}
							}
							else if (objOld && objOld.sections && (arrOld[intI].indexOf('VIDEO--') === 0))
							{
								objRecord = formRecordParse(objResponse_a.content);
								if (objRecord) { add(youTubeVideoOf(objRecord)); }
							}
							intI++;
							next();
						});
					}
					else if (intAdded > 0)
					{
						youTubeLibrarySave(objAPI_a, objLibrary_a, function(blnSaved_a)
						{
							intI = blnSaved_a ? 0 : arrOld.length;
							remove();
						});
					}
					else
					{
						intI = 0;
						remove();
					}
				}

				for (intI = 0; intI < objLibrary_a.videos.length; intI++)
				{
					objKnown[String(objLibrary_a.videos[intI].id || '')] = true;
				}
				for (intI = 0; intI < (arrFiles_a || []).length; intI++)
				{
					strName = String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]).replace(/^.*[:\\\/]/, '');
					if ((strName === YOUTUBE_LIBRARY_OLDFILE) || (/^VIDEO--.+\.json$/).test(strName) || (strName === 'SYSTEMFORM--VIDEO.json'))
					{
						arrOld.push(strName);
					}
				}
				intI = 0;
				if (arrOld.length === 0)
				{
					cb_a();
				}
				else
				{
					next();
				}
			});
		}
	});
}

// the library ({ videos: [{ id, videoid, url, category, description, added, modified, version }] }), ONE file in the
// user's data folder: cb_a(the library, blnOk). blnOk says it may be written back: the file was read, or there is none
// yet (the folder lists without it). Not logged in, or a read that failed with the file there: an empty library and
// blnOk false, so nothing is written over what could not be read.
function youTubeLibraryLoad(objAPI_a, cb_a)
{
	objAPI_a.loadFile(YOUTUBE_LIBRARY_FILE, function(objResponse_a)
	{
		var objResult = null;
		var strError = String((objResponse_a && objResponse_a.error) || '');
		try { objResult = (objResponse_a && (strError.length === 0) && objResponse_a.content) ? JSON.parse(objResponse_a.content) : null; } catch (objError_a) { objResult = null; }
		if (objResult && (Object.prototype.toString.call(objResult.videos) === '[object Array]'))
		{
			cb_a(objResult, true);
		}
		else
		{
			objAPI_a.listFiles(YOUTUBE_LIBRARY_FILE, function(arrFiles_a, objListing_a)
			{
				var blnThere = false;
				var blnListed = !objListing_a || !objListing_a.error || (objListing_a.error.length === 0);
				var intI = 0;
				for (intI = 0; intI < (arrFiles_a || []).length; intI++)
				{
					if (String((arrFiles_a[intI] && (arrFiles_a[intI].filename !== undefined)) ? arrFiles_a[intI].filename : arrFiles_a[intI]) === YOUTUBE_LIBRARY_FILE.replace(/^.*:/, ''))
					{
						blnThere = true;
					}
				}
				cb_a({ videos: [] }, blnListed && !blnThere);
			});
		}
	});
}

// the library written: cb_a(blnOk)
function youTubeLibrarySave(objAPI_a, objLibrary_a, cb_a)
{
	objAPI_a.saveFile(YOUTUBE_LIBRARY_FILE, JSON.stringify(objLibrary_a), function(objResponse_a)
	{
		cb_a(!objResponse_a || !objResponse_a.error || (objResponse_a.error.length === 0));
	});
}

// the VIDEO entity's store for the generic forms: the videos of the one library file as records (what
// formRecordEntityStore gives over a file a record, here over one file for them all)
function youTubeLibraryStore()
{
	var objResult = {
		list: function(objAPI_a, objEntity_a, cb_a)
		{
			youTubeLibraryLoad(objAPI_a, function(objLibrary_a)
			{
				var objSystemForm = youTubeVideoSystemForm(objAPI_a);
				var arrRecords = [];
				var intI = 0;
				for (intI = 0; intI < objLibrary_a.videos.length; intI++)
				{
					arrRecords.push(youTubeVideoRecord(objSystemForm, objLibrary_a.videos[intI]));
				}
				cb_a(arrRecords);
			});
		},
		load: function(objAPI_a, objEntity_a, strCode_a, cb_a)
		{
			youTubeLibraryLoad(objAPI_a, function(objLibrary_a)
			{
				var objRecord = null;
				var intI = 0;
				for (intI = 0; intI < objLibrary_a.videos.length; intI++)
				{
					if (String(objLibrary_a.videos[intI].id) === String(strCode_a))
					{
						objRecord = youTubeVideoRecord(youTubeVideoSystemForm(objAPI_a), objLibrary_a.videos[intI]);
					}
				}
				cb_a(objRecord);
			});
		},
		remove: function(objAPI_a, objEntity_a, strCode_a, cb_a)
		{
			youTubeLibraryLoad(objAPI_a, function(objLibrary_a, blnOk_a)
			{
				var arrKept = [];
				var intI = 0;
				for (intI = 0; intI < objLibrary_a.videos.length; intI++)
				{
					if (String(objLibrary_a.videos[intI].id) !== String(strCode_a))
					{
						arrKept.push(objLibrary_a.videos[intI]);
					}
				}
				objLibrary_a.videos = arrKept;
				if (blnOk_a)
				{
					youTubeLibrarySave(objAPI_a, objLibrary_a, cb_a);
				}
				else
				{
					cb_a(false);
				}
			});
		},
		save: function(objAPI_a, objEntity_a, objRecord_a, cb_a)
		{
			youTubeLibraryLoad(objAPI_a, function(objLibrary_a, blnOk_a)
			{
				var objSystemForm = youTubeVideoSystemForm(objAPI_a);
				var strCode = formRecordCode(objRecord_a);
				var objSaved = null;
				var intAt = -1;
				var intI = 0;
				for (intI = 0; intI < objLibrary_a.videos.length; intI++)
				{
					if (String(objLibrary_a.videos[intI].id) === strCode)
					{
						intAt = intI;
					}
				}
				if (!blnOk_a)
				{
					cb_a('failed');
				}
				else if ((intAt >= 0) && formRecordIsStale(youTubeVideoRecord(objSystemForm, objLibrary_a.videos[intAt]), objRecord_a))
				{
					cb_a('stale');
				}
				else
				{
					objSaved = formRecordStamp(objRecord_a, objRecord_a.sections);
					if (intAt >= 0)
					{
						objLibrary_a.videos[intAt] = youTubeVideoOf(objSaved);
					}
					else
					{
						objLibrary_a.videos.push(youTubeVideoOf(objSaved));
					}
					youTubeLibrarySave(objAPI_a, objLibrary_a, function(blnSaved_a)
					{
						if (blnSaved_a) { objRecord_a.sections = objSaved.sections; }
						cb_a(blnSaved_a ? '' : 'failed');
					});
				}
			});
		},
		systemForm: function(objAPI_a, objEntity_a, cb_a)
		{
			cb_a(youTubeVideoSystemForm(objAPI_a));
		}
	};
	return objResult;
}

// a VIDEO record as the library's line for it
function youTubeVideoOf(objRecord_a)
{
	var objResult = {
		id: formRecordCode(objRecord_a),
		videoid: String(formRecordGet(objRecord_a, 'VIDEO', 'VIDEOID') || ''),
		url: String(formRecordGet(objRecord_a, 'VIDEO', 'URL') || ''),
		category: String(formRecordGet(objRecord_a, 'VIDEO', 'CATEGORY') || ''),
		description: String(formRecordGet(objRecord_a, 'VIDEO', 'DESCRIPTION') || ''),
		added: String(formRecordGet(objRecord_a, 'DATAHEADER', 'CREATED') || ''),
		modified: String(formRecordGet(objRecord_a, 'DATAHEADER', 'MODIFIED') || ''),
		version: formRecordDataVersion(objRecord_a)
	};
	return objResult;
}

// a line of the library as the VIDEO record the generic forms work on (the old file's lines too: no url, a date only)
function youTubeVideoRecord(objSystemForm_a, objVideo_a)
{
	var strVideo = String(objVideo_a.videoid || '');
	var strAdded = String(objVideo_a.added || '');
	var objResult = formRecordNew(objSystemForm_a, String(objVideo_a.id || ''));
	formRecordSet(objResult, 'VIDEO', 'URL', String(objVideo_a.url || ('https://youtu.be/' + strVideo)));
	formRecordSet(objResult, 'VIDEO', 'VIDEOID', strVideo);
	formRecordSet(objResult, 'VIDEO', 'CATEGORY', String(objVideo_a.category || 'General'));
	formRecordSet(objResult, 'VIDEO', 'DESCRIPTION', String(objVideo_a.description || strVideo));
	formRecordSet(objResult, 'DATAHEADER', 'DATAVERSION', String(parseInt(objVideo_a.version, 10) || 1));
	if (strAdded.length > 0)
	{
		formRecordSet(objResult, 'DATAHEADER', 'CREATED', (strAdded.length <= 10) ? (strAdded + ' 00:00:00') : strAdded);
		formRecordSet(objResult, 'DATAHEADER', 'MODIFIED', String(objVideo_a.modified || ((strAdded.length <= 10) ? (strAdded + ' 00:00:00') : strAdded)));
	}
	return objResult;
}

// the VIDEO system form, made from the layout (nothing of it is kept in a file)
function youTubeVideoSystemForm(objAPI_a)
{
	return formRecordSystemForm('VIDEO', 'YouTube video', YOUTUBE_VIDEO_FORMVERSION, youTubeVideoLayout(objAPI_a));
}

// the VIDEO entity for the generic forms (blnCurated_a: the visitors' words)
function youTubeVideoEntity(blnCurated_a)
{
	var objEntity = {
		entity: 'VIDEO',
		description: 'YouTube video',
		formversion: YOUTUBE_VIDEO_FORMVERSION,
		store: youTubeLibraryStore(),
		layout: youTubeVideoLayout,
		columns: [
			{ field: 'VIDEO__CATEGORY', caption: 'Category', sortable: true },
			{ field: 'VIDEO__DESCRIPTION', caption: 'Description', sortable: true },
			{ field: 'VIDEO__VIDEOID', caption: 'Video', sortable: false },
			{ field: 'DATAHEADER__CREATED', caption: 'Added', sortable: true, value: function(objAPI_a, objRecord_a) { return String(formRecordGet(objRecord_a, 'DATAHEADER', 'CREATED') || '').substring(0, 10); } }
		],
		newCode: function(objAPI_a) { return 'v' + new Date().getTime() + Math.floor(Math.random() * 1000); },
		cbInit: function(objAPI_a, cb_a) { if (blnCurated_a) { cb_a(); } else { youTubeLibraryFold(objAPI_a, cb_a); } },
		cbNew: function(objAPI_a, objRecord_a, objParameters_a) { formRecordSet(objRecord_a, 'VIDEO', 'CATEGORY', g_strYouTubeLastCategory); },
		cbBeforeSave: function(objAPI_a, objRecord_a, objData_a)
		{
			var strVideo = youTubeVideoID(objData_a.VIDEO__URL);
			formRecordSet(objRecord_a, 'VIDEO', 'VIDEOID', strVideo);
			formRecordSet(objRecord_a, 'VIDEO', 'CATEGORY', String(objData_a.VIDEO__CATEGORY || '').trim() || 'General');
			formRecordSet(objRecord_a, 'VIDEO', 'DESCRIPTION', String(objData_a.VIDEO__DESCRIPTION || '').trim() || strVideo);
		},
		cbValidate: function(objAPI_a, objRecord_a, objData_a) { return (youTubeVideoID(objData_a.VIDEO__URL).length === 0) ? 'That doesn\'t look like a YouTube link' : ''; },
		cbSaved: function(objAPI_a, objRecord_a) { g_strYouTubeLastCategory = String(formRecordGet(objRecord_a, 'VIDEO', 'CATEGORY') || ''); },
		operations: [{ code: 'PLAY', caption: 'Play', requiresselection: true, readonly: true, cb: function(objAPI_a, objRecord_a, objLister_a, objOwner_a)
		{
			var objOpener = objAPI_a.isFunction(objAPI_a.getOpener) ? objAPI_a.getOpener(objOwner_a) : { userID: '', orientation: '' };
			var strVideo = String(formRecordGet(objRecord_a, 'VIDEO', 'VIDEOID') || '');
			var strDescription = String(formRecordGet(objRecord_a, 'VIDEO', 'DESCRIPTION') || '');
			var strCategory = String(formRecordGet(objRecord_a, 'VIDEO', 'CATEGORY') || '');
			objAPI_a.openApplication('YouTubePlayerForm', objOpener.orientation, objOpener.userID, { videoid: strVideo, description: strDescription }, null);
			objLister_a.setStatus('Playing: ' + (strDescription || strVideo) + (strCategory ? ' (' + strCategory + ')' : ''), false);
		} }],
		open: 'PLAY',
		text: { header_new: 'Add YouTube Video', header_edit: 'Edit YouTube Video', header_view: 'View YouTube Video', btn_save: 'Commit to Disk', no_records: blnCurated_a ? 'No videos here yet' : 'No videos yet - press Add', confirm_delete: 'Delete %%NAME%%?' },
		listerWindowSize: { width: 0.6, height: 0.6 }
	};
	return objEntity;
}

// the library window: the generic lister on the VIDEO entity (RecordListerForm, brought in if it is not yet), every
// window event handed on to it
function YouTubeForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;
	var m_objParameters = objParameters_a || {};
	var m_blnCurated = !!m_objParameters.curated;		// curated: visitors play only (no Add, Edit, Delete)
	var m_objLister = null;
	var m_blnClosed = false;

	function listerParameters()
	{
		return { entity: youTubeVideoEntity(m_blnCurated), readonly: m_blnCurated, owner: m_objThis, title: m_objParameters.title || (m_blnCurated ? 'Videos' : 'YouTube') };
	}

	// for tests
	this.getLister = function()
	{
		return m_objLister;
	};

	this.Form_getWindowSize = function()
	{
		return { width: Math.round(Math.min((window.innerWidth || 1024) * 0.6, 900)), height: Math.round(Math.min((window.innerHeight || 768) * 0.6, 600)) };
	};

	this.Form_allowMultipleInstances = function() { return true; };
	this.Form_canClose = function() { return true; };
	this.Form_isDirty = function() { return false; };
	this.Form_onBeforeClose = function() { m_blnClosed = true; if (m_objLister) { m_objLister.Form_onBeforeClose(); } };
	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a) { if (m_objLister) { m_objLister.Form_onBroadcast(strQueue_a, strMessage_a, objMessageData_a); } };
	this.Form_onClick = function() { };
	this.Form_onDblClick = function(objThis_a, objElement_a, objEvent_a) { };
	this.Form_onFocus = function(objParameters_a) { };
	this.Form_onLoad = function()
	{
		api.loadScripts(m_strFormID, [{ name: 'formRecordNew', url: (window.g_strJSDir || 'js/') + 'formRecord.js' }, { name: 'RecordListerForm', url: 'desktop:recordlisterform.js' }], function()
		{
			if (!m_blnClosed)
			{
				m_objLister = new window.RecordListerForm(m_strFormID, api, listerParameters());
				m_objLister.Form_onLoad();
			}
		});
	};
	this.Form_onResize = function(intWidth_a, intHeight_a) { if (m_objLister) { m_objLister.Form_onResize(intWidth_a, intHeight_a); } };
	this.FormTitle_onClick = function() { };
}
