// Modern form renderer for Cyborg Designer forms v20260512
// (c) 2026 Cyborg Unicorn Pty Ltd.
// This software is released under MIT License.

function formRenderer(objOS_a, strFormID_a, objParameters_a)
{
    var m_objThis = this;
    var m_strFormID = strFormID_a;
    var os = objOS_a;
    var m_objParameters = objParameters_a || {};
    
    // Configuration
    var m_arrLayoutSections = m_objParameters.layoutSections || [];
    var m_blnReadOnly = m_objParameters.readonly || false;
    var m_strMode = m_objParameters.mode || 'edit'; // add, edit, view
	var m_strTarget = m_objParameters.target || '';
    var m_cbOnChange = m_objParameters.onChange || null;
    var m_cbOnFieldChange = m_objParameters.onFieldChange || null;	// (strContainerName, strFieldName, varValue) on every input change
    var m_cbOnValidate = m_objParameters.onValidate || null;
    var m_cbOnOperation = m_objParameters.onOperation || null;
    var m_cbOnSelect = m_objParameters.onSelect || null;	// (strFieldClass, objField, strValue, fnSet(value, text)) a selector's pick (...) - the form opens its picker
    var m_objEditors = {};			// texteditor fields: field class -> textEditor instance
    var m_objWikiText = {};			// wiki fields: field class -> the wiki text shown (their value)
    var m_objListers = {};			// lister fields: field class -> listRenderer instance
    var m_cbOnBrowse = m_objParameters.cbOnBrowse || null;

    // State
    var m_objData = {};
    var m_blnDirty = false;
    var m_arrDataSources = [];

	// ============================================================
	// PRIVATE
	// ============================================================

	// the radio / multilist items of a field (every field when strFieldClass_a is '') wired: a change puts the chosen
	// value(s) on the field's hidden input, which then changes as any input does
	function bindChoiceItems(strFieldClass_a)
	{
		os.element('#' + m_strFormID, (strFieldClass_a.length > 0) ? ('.' + strFieldClass_a + '-item') : '.ge-choiceitem').on('change', function()
		{
			var objGroup = os.element(this).closest('.ge-choice');
			var strFieldClass = objGroup.attr('data-fieldclass');
			var arrChecked = [];
			os.element('#' + m_strFormID, '.' + strFieldClass + '-item').each(function()
			{
				if (this.checked)
				{
					arrChecked.push(String(this.value));
				}
			});
			os.element('#' + m_strFormID, '.' + strFieldClass).val((objGroup.attr('data-fieldtype') === 'multilist') ? JSON.stringify(arrChecked) : (arrChecked[0] || '')).trigger('change');
		});
	}

    function bindEvents()
    {
        // Bind change events to all inputs
        os.element('#' + m_strFormID, '.ge-input').on('change', function()
        {
            var objInput = os.element(this);

            setDirty(true);

            if (m_cbOnFieldChange && typeof m_cbOnFieldChange === 'function')
            {
                m_cbOnFieldChange(objInput.attr('data-containername') || '', objInput.attr('data-fieldname') || '', objInput.is(':checkbox') ? objInput.is(':checked') : objInput.val());
            }
        });

        // radio / multilist items: the chosen value(s) onto the field's hidden input, which then changes as any input
        bindChoiceItems('');

        // selector: the pick (...) asks the form (onSelect) and takes what it hands back; x clears
        os.element('#' + m_strFormID, '.ge-selector-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            if (m_cbOnSelect && typeof m_cbOnSelect === 'function')
            {
                m_cbOnSelect(strFieldClass, fieldByClass(strFieldClass), String(os.element('#' + m_strFormID, '.' + strFieldClass).val() || ''), function(strValue_a, strText_a)
                {
                    m_objThis.setSelectorValue(strFieldClass, strValue_a, strText_a);
                });
            }
        });
        os.element('#' + m_strFormID, '.ge-selector-clear').on('click', function()
        {
            m_objThis.setSelectorValue(os.element(this).attr('data-fieldclass'), '', '');
        });

        // Bind toolbar button clicks
        os.element('#' + m_strFormID, '.ge-toolbar-btn').on('click', function()
        {
            var strOperation = os.element(this).attr('data-operation');
            if (m_cbOnOperation && typeof m_cbOnOperation === 'function')
            {
                m_cbOnOperation(strOperation);
            }
        });
        
        // collapsible sections: the header folds and unfolds its section (one open at a time when accordion)
        os.element('#' + m_strFormID, '.ge-section-toggle').on('click', function()
        {
            var objSection = os.element(this).closest('.gecr-section');
            var blnOpen = objSection.hasClass('gecr-section-collapsed');

            if (blnOpen && m_objParameters.accordion)
            {
                os.element('#' + m_strFormID, '.gecr-section-collapsible').addClass('gscr-section-collapsed gecr-section-collapsed');
            }
            objSection.toggleClass('gscr-section-collapsed gecr-section-collapsed', !blnOpen);
            resizeListers();
        });

        // fileselecter: the host's chooser (onBrowse) fills in the path - at once if it answers with a string, or
        // later through the setter it is given
        os.element('#' + m_strFormID, '.ge-fileselecter-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';
            var varPath = null;
            var fnSet = function(strPath_a)
            {
                if (strPath_a && (String(strPath_a).length > 0))
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(String(strPath_a)).trigger('change');
                }
            };

            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                varPath = m_cbOnBrowse(strFieldClass, strClasses, fnSet);
                if (typeof varPath === 'string')
                {
                    fnSet(varPath);
                }
            }
        });

        createEditors();
        createListers();
        bindWikis();

        // Bind GPS button clicks
        os.element('#' + m_strFormID, '.ge-gps-button').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            getGPSLocation(strFieldClass);
        });
        
        // Bind Folder browse button clicks
        os.element('#' + m_strFormID, '.ge-folder-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';

            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                var strPath = m_cbOnBrowse(strFieldClass, strClasses);
                if (strPath && strPath.length > 0)
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(strPath);
                    setDirty(true);
                }
            }
        });

        // Bind Document browse button clicks
        os.element('#' + m_strFormID, '.ge-document-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var strClasses = os.element(this).attr('data-classes') || '';
            
            if (m_cbOnBrowse && typeof m_cbOnBrowse === 'function')
            {
                var strPath = m_cbOnBrowse(strFieldClass, strClasses);
                if (strPath && strPath.length > 0)
                {
                    os.element('#' + m_strFormID, '.' + strFieldClass).val(strPath);
                    setDirty(true);
                }
            }
            else
            {
                var objFileInput = os.element('#' + m_strFormID, '.' + strFieldClass + '-fileinput');
                objFileInput.val('');
                objFileInput.trigger('click');
            }
        });
        
        // Bind Document file input change (fallback when no onBrowse callback)
        os.element('#' + m_strFormID, '.ge-document-fileinput').on('change', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            var arrFiles = this.files;
            if (arrFiles.length > 0)
            {
                os.element('#' + m_strFormID, '.' + strFieldClass).val(arrFiles[0].name);
                setDirty(true);
            }
        });

        // Bind ImagePicker browse buttons
        os.element('#' + m_strFormID, '.ge-imagepicker-browse').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            openImagePickerPopup(strFieldClass);
        });

        // Bind ImagePicker clear buttons
        os.element('#' + m_strFormID, '.ge-imagepicker-clear').on('click', function()
        {
            var strFieldClass = os.element(this).attr('data-fieldclass');
            setImagePickerValue(strFieldClass, '', '', '');
            setDirty(true);
        });
    }

    // [[page|title]] links of a wiki field go to the field's cbOnLink (the page name from data-wiki), not to a URL
    function bindWikiLinks(objField_a, strFieldClass_a)
    {
        os.element('#' + m_strFormID, '.' + strFieldClass_a + ' .gecw-internallink').on('click', function(objEvent_a)
        {
            objEvent_a.preventDefault();
            if (typeof objField_a.cbOnLink === 'function')
            {
                objField_a.cbOnLink(String(os.element(this).attr('data-wiki') || ''), objField_a.containerName || '', objField_a.name);
            }
        });
    }

    // the wiki fields' links bound and their images read once the form's HTML is in place
    function bindWikis()
    {
        var arrWikis = fieldsOfType('wiki');
        var intI = 0;
        for (intI = 0; intI < arrWikis.length; intI++)
        {
            arrWikis[intI].field.containerName = arrWikis[intI].containerName;
            bindWikiLinks(arrWikis[intI].field, arrWikis[intI].fieldClass);
            wikiImages(arrWikis[intI].field, arrWikis[intI].fieldClass);
        }
    }

	// the items of a radio or multilist field: one input per option (a radio, or a checkbox when blnMulti_a), the ones in
	// arrValues_a checked; what setOptions redraws
	function choiceItemsHTML(strFieldClass_a, arrOptions_a, arrValues_a, blnMulti_a, blnReadOnly_a)
	{
		var strHTML = '';
		var intI = 0;
		var strOptionValue = '';
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			strOptionValue = optionValue(arrOptions_a[intI]);
			if (strOptionValue.length > 0)
			{
				strHTML += '<label class="gscr-form-check gscr-choiceitem">';
				strHTML += '<input type="' + (blnMulti_a ? 'checkbox' : 'radio') + '" class="ge-choiceitem ' + strFieldClass_a + '-item form-check-input" name="' + strFieldClass_a + '-items" value="' + htmlEncode(strOptionValue) + '"' + ((arrValues_a.indexOf(strOptionValue) >= 0) ? ' checked' : '') + (blnReadOnly_a ? ' disabled' : '') + ' />';
				strHTML += ' <span class="gscr-form-check-label">' + htmlEncode(String(arrOptions_a[intI].description || arrOptions_a[intI].value || '')) + '</span>';
				strHTML += '</label>';
			}
		}
		return strHTML;
	}

	// Helper to collect all data fields from layout sections (nested containers included)
	function collectDataFields()
	{
		var arrFields = [];
		walkFields(function(objField_a, objContainer_a)
		{
			// Only include data fields (not buttons, headings, etc.)
			if (objField_a.type !== 'button' && objField_a.type !== 'heading' && objField_a.type !== 'instructionaltext' && objField_a.type !== 'lister' && objField_a.type !== 'separator')
			{
				arrFields.push({
					containerName: objContainer_a.name,
					fieldName: objField_a.name,
					fieldType: objField_a.type,
					fieldClass: makeFieldClass(objContainer_a.name, objField_a.name),
					fullName: getFullName(objContainer_a.name, objField_a.name)
				});
			}
		});
		return arrFields;
	}

    // the texteditor fields' components, made once the form's HTML is in place
    function createEditors()
    {
        var arrEditors = fieldsOfType('texteditor');
        var intI = 0;
        var objField = null;
        var objHost = null;

        m_objEditors = {};
        for (intI = 0; intI < arrEditors.length; intI++)
        {
            objField = arrEditors[intI].field;
            objHost = os.element('#' + m_strFormID, '.' + arrEditors[intI].fieldClass);
            if ((typeof window.textEditor === 'function') && (objHost.length > 0))
            {
                m_objEditors[arrEditors[intI].fieldClass] = new window.textEditor(os, objHost.attr('id'),
                {
                    mode: objField.mode || (objField.language ? 'CODE' : 'TEXTAREA'),
                    language: objField.language || 'javascript',
                    readonly: !!(objField.readonly || m_blnReadOnly),
                    initialvalue: objField.value || '',
                    rows: objField.lines || 20,
                    allowload: false,
                    allowsave: false,
                    showstatus: objField.showstatus !== false,
                    showlinenumbers: objField.showlinenumbers !== false,
                    placeholder: objField.placeholder || '',
                    allowformatting: !!objField.allowformatting,
                    operations: objField.operations || [],
                    cbOnOperation: objField.cbOnOperation || null,
                    cbOnChange: function()
                    {
                        setDirty(true);
                    }
                });
            }
        }
    }

    function createLister(objField_a, strFieldClass_a)
    {
        var objHost = os.element('#' + m_strFormID, '.' + strFieldClass_a);
        var objLister = null;

        if ((typeof window.listRenderer === 'function') && (objHost.length > 0))
        {
            objLister = new window.listRenderer(os, objHost.attr('id'),
            {
                type: objField_a.listtype || 'LIST',
                flow: objField_a.flow || 'PAGED',
                allowsearch: objField_a.allowsearch !== false,
                defaultorder: objField_a.defaultorder || [],
                thumbsize: objField_a.thumbsize,
                imagefield: objField_a.imagefield || '',
                initialData: objField_a.initialData || null,
                cbLoadData: objField_a.cbLoadData || null,
                cbGetDescription: objField_a.cbGetDescription || null,
                cbOnOperation: objField_a.cbOnOperation || null,
                cbOnClick: objField_a.cbOnClick || null,
                cbOnDblClick: objField_a.cbOnDblClick || null
            });
            m_objListers[strFieldClass_a] = objLister;
            objLister.render();
        }
    }

    // the lister fields' listRenderers, each in its box (listRenderer watches the box itself: its pages fit it after
    // any resize)
    function createListers()
    {
        var arrListers = fieldsOfType('lister');
        var intI = 0;

        m_objListers = {};
        for (intI = 0; intI < arrListers.length; intI++)
        {
            createLister(arrListers[intI].field, arrListers[intI].fieldClass);
        }
    }

    function doNothing()
    {
    }

    // a layout field (of any type) by its field class, with containerName set on it; null when there is none
    function fieldByClass(strFieldClass_a)
    {
        var objResult = null;
        walkFields(function(objField_a, objContainer_a)
        {
            if ((objResult === null) && (makeFieldClass(objContainer_a.name, objField_a.name) === strFieldClass_a))
            {
                objResult = objField_a;
                objResult.containerName = objContainer_a.name;
            }
        });
        return objResult;
    }

    // every field of a type, with its container and class (the layout walked as collectDataFields does)
    function fieldsOfType(strType_a)
    {
        var arrResult = [];
        walkFields(function(objField_a, objContainer_a)
        {
            if (objField_a.type === strType_a)
            {
                arrResult.push({ field: objField_a, containerName: objContainer_a.name, fieldClass: makeFieldClass(objContainer_a.name, objField_a.name) });
            }
        });
        return arrResult;
    }

	function getFormJSON_container(objContainer_a)
	{
		var arrChildren = objContainer_a.children || [];

		for (var intI = 0; intI < arrChildren.length; intI++)
		{
			var objChild = arrChildren[intI];

			if (objChild.children)
			{
				getFormJSON_container(objChild);
			}
			else
			{
				var strName    = getFullName(objContainer_a.name, objChild.name);
				var objElement = os.element('#' + m_strFormID, '[name="' + strName + '"]');

				if (objElement.length > 0)
				{
					if (objChild.type === 'checkbox')
					{
						objChild.value = objElement.is(':checked') ? true : false;
					}
					else if (objChild.type === 'multilist')
					{
						objChild.value = multiValues(objElement.val());
					}
					else if ((objChild.type === 'list') && objElement.hasClass('ge-listtext'))
					{
						objChild.value = objElement.attr('data-value') || '';
					}
					else
					{
						objChild.value = objElement.val();
					}
					// a related field's options and text were put there for the render: not part of the record
					if (objChild.relation || objChild.relationentity)
					{
						delete objChild.options;
						delete objChild.text;
					}
				}
				else if (objChild.type === 'checkbox')
				{
					objChild.value = toBoolean(objChild.value) ? true : false;
				}
			}
		}
	}

    function getFullName(strContainerName_a, strFieldName_a)
    {
		return strContainerName_a.toUpperCase() + getNameSeparator() + strFieldName_a.toUpperCase();
    }

    function getGPSLocation(strFieldClass_a)
    {
        if (navigator.geolocation)
        {
            navigator.geolocation.getCurrentPosition(
                function(objPosition)
                {
                    var strCoords = objPosition.coords.latitude + ',' + objPosition.coords.longitude;
                    os.element('#' + m_strFormID, '.' + strFieldClass_a).val(strCoords);
                    setDirty(true);
                },
                function(objError)
                {
                    alert('Error getting location: ' + objError.message);
                }
            );
        }
        else
        {
            alert('Geolocation is not supported by this browser.');
        }
    }

	function getNameSeparator()
	{
		return '__';
	}

	function hasBlankOption(arrOptions_a)
	{
		var blnResult = false;
		var intI = 0;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (optionValue(arrOptions_a[intI]).length === 0)
			{
				blnResult = true;
			}
		}
		return blnResult;
	}

	function hasOptionValue(arrOptions_a, strValue_a)
	{
		var blnResult = false;
		var intI = 0;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (optionValue(arrOptions_a[intI]) === String(strValue_a))
			{
				blnResult = true;
			}
		}
		return blnResult;
	}

    // a component that finds its parts by "the form" is given a host of its own instead: the host gets a GUID for its
    // id and the component is built on that id, so its lookups stay inside the host and several can share a form
    function hostID()
    {
        var strResult = '';
        var intI = 0;

        if (typeof window.getGUID === 'function')
        {
            strResult = String(window.getGUID()).replace(/[^a-zA-Z0-9]/g, '');
        }
        else
        {
            for (intI = 0; intI < 32; intI++)
            {
                strResult += Math.floor(Math.random() * 16).toString(16);
            }
        }

        return 'gehost' + strResult;
    }

    function htmlEncode(strValue_a)
    {
        var strResult = strValue_a || '';
        strResult = String(strResult).replace(/&/g, '&amp;');
        strResult = strResult.replace(/</g, '&lt;');
        strResult = strResult.replace(/>/g, '&gt;');
        strResult = strResult.replace(/"/g, '&quot;');
        strResult = strResult.replace(/'/g, '&#39;');
        return strResult;
    }

    function initialise()
    {
        // Render form on load
        m_objThis.render();
    }

    function makeFieldClass(strContainerName_a, strFieldName_a)
    {
		var strFullName = getFullName(strContainerName_a, strFieldName_a);
		
        // Create a consistent field class from field name
        return 'ge-field-' + strFullName.replace(/[^A-Za-z0-9_]/g, '-');
    }

	// the values of a multilist field as an array (stored as an array; its JSON, a comma-separated string or one value
	// accepted)
	function multiValues(varValue_a)
	{
		var arrResult = [];
		var intI = 0;
		var strValue = '';
		if (Object.prototype.toString.call(varValue_a) === '[object Array]')
		{
			for (intI = 0; intI < varValue_a.length; intI++)
			{
				arrResult.push((varValue_a[intI] !== null && typeof varValue_a[intI] === 'object') ? optionValue(varValue_a[intI]) : String(varValue_a[intI]));
			}
		}
		else if ((varValue_a !== undefined) && (varValue_a !== null) && (String(varValue_a).length > 0))
		{
			strValue = String(varValue_a);
			if ((strValue.charAt(0) === '[') && (strValue.charAt(strValue.length - 1) === ']'))
			{
				try
				{
					arrResult = multiValues(JSON.parse(strValue));
				}
				catch (objError_a)
				{
					arrResult = [strValue];
				}
			}
			else
			{
				arrResult = strValue.split(',');
				for (intI = 0; intI < arrResult.length; intI++)
				{
					arrResult[intI] = arrResult[intI].replace(/^\s+|\s+$/g, '');
				}
			}
		}
		return arrResult;
	}

    function openImagePickerPopup(strFieldClass_a)
    {
        // Find the field definition to get cbLoadData
        var objFieldDef = null;
        var arrSections = m_arrLayoutSections;

        for (var intS = 0; intS < arrSections.length; intS++)
        {
            var objSection = arrSections[intS];
            if (objSection.containers)
            {
                for (var intC = 0; intC < objSection.containers.length; intC++)
                {
                    var objContainer = objSection.containers[intC];
                    if (objContainer.children)
                    {
                        for (var intF = 0; intF < objContainer.children.length; intF++)
                        {
                            var objField = objContainer.children[intF];
                            if (objField.type === 'imagepicker')
                            {
                                var strFC = makeFieldClass(objContainer.name, objField.name);
                                if (strFC === strFieldClass_a)
                                {
                                    objFieldDef = objField;
                                }
                            }
                        }
                    }
                }
            }
        }

        if (!(!objFieldDef || typeof objFieldDef.cbLoadData !== 'function'))
        {
            // Build popup HTML
            var strPopupID = 'imagepicker-popup-' + strFieldClass_a;
            var strListID  = 'imagepicker-list-' + strFieldClass_a;

            var strHTML = '';
            strHTML += '<div id="' + strPopupID + '" class="gscr-imagepicker-overlay">';
            strHTML += '  <div class="gscr-imagepicker-popup gecr-imagepicker-popup">';
            strHTML += '    <div class="gscr-imagepicker-popup-header">';
            strHTML += '      <span class="gscr-imagepicker-popup-title">Choose</span>';
            strHTML += '      <button class="ge-imagepicker-popupclose gscr-imagepicker-popupclose btn btn-outline-secondary" type="button">&#x2715;</button>';
            strHTML += '    </div>';
            strHTML += '    <div id="' + strListID + '" class="gscr-imagepicker-popup-body"></div>';
            strHTML += '  </div>';
            strHTML += '</div>';

            // Remove any existing popup
            var objExisting = document.getElementById(strPopupID);
            if (objExisting)
            {
                objExisting.parentNode.removeChild(objExisting);
            }

            // Inject into form
            var objFormEl = document.getElementById(m_strFormID);
            if (!objFormEl)
            {
                objFormEl = document.querySelector('#' + m_strFormID);
            }
            if (objFormEl)
            {
                objFormEl.insertAdjacentHTML('beforeend', strHTML);
            }
            else
            {
                document.body.insertAdjacentHTML('beforeend', strHTML);
            }

            // Close button
            os.element('#' + strPopupID, '.ge-imagepicker-popupclose').on('click', function()
            {
                var objPopup = document.getElementById(strPopupID);
                if (objPopup)
                {
                    objPopup.parentNode.removeChild(objPopup);
                }
            });

            // Build gallery using listRenderer
            var objInitialData = null;
            objFieldDef.cbLoadData({ parameters: [] }, function(objResponse_a)
            {
                objInitialData = objResponse_a;
            });

            var objGallery = new listRenderer(os, strListID,
            {
                type: 'GALLERY',
                flow: 'CONTINUOUS',
                thumbsize: { X: 100, Y: 100 },
                imagefield: 'IMAGEURL',
                allowsearch: true,
                initialData: objInitialData,
                cbLoadData: function(objRequest_a, cb_a)
                {
                    objFieldDef.cbLoadData(objRequest_a, cb_a);
                },
                cbGetDescription: function(arrRow_a)
                {
                    return arrRow_a[0];
                },
                cbOnClick: function(arrRow_a)
                {
                    var strValue    = arrRow_a[0] || '';
                    var strImageURL = arrRow_a[1] || '';
                    var strCaption  = arrRow_a[2] || arrRow_a[0] || '';
                    setImagePickerValue(strFieldClass_a, strValue, strCaption, strImageURL);
                    setDirty(true);
                    var objPopup = document.getElementById(strPopupID);
                    if (objPopup)
                    {
                        objPopup.parentNode.removeChild(objPopup);
                    }
                }
            });

            setTimeout(function()
            {
                objGallery.render();
            }, 50);
        }
    }

	// a choice's text for a value: the option's description (the value itself when no option has it)
	function optionText(arrOptions_a, strValue_a)
	{
		var strResult = String((strValue_a === undefined || strValue_a === null) ? '' : strValue_a);
		var intI = 0;
		var blnFound = false;
		for (intI = 0; intI < (arrOptions_a || []).length; intI++)
		{
			if (!blnFound && (optionValue(arrOptions_a[intI]) === strResult))
			{
				blnFound = true;
				strResult = String(arrOptions_a[intI].description || arrOptions_a[intI].value || '');
			}
		}
		return strResult;
	}

	function optionValue(objOption_a)
	{
		return String((objOption_a.value !== undefined) ? objOption_a.value : (objOption_a.code || ''));
	}

    function renderContainer(objContainer_a, blnShowCaption_a)
    {
        var strHTML = '';
        var strType = objContainer_a.type || 'verticalcontainer';
        var strCaption = htmlEncode(objContainer_a.caption || objContainer_a.label || '');
        var arrChildren = objContainer_a.children || [];
        var strContainerName = objContainer_a.name || '';

        if (objContainer_a.visible === undefined || toBoolean(objContainer_a.visible))
        {
            if (strType === 'horizontalcontainer')
            {
                strHTML += '<div class="gscr-container gscr-containerHorizontal">';

                if (blnShowCaption_a && strCaption.length > 0)
                {
                    strHTML += '<div class="gscr-container-caption">' + strCaption + '</div>';
                }

                strHTML += '<div class="gscr-row">';

                for (var intI = 0; intI < arrChildren.length; intI++)
                {
                    var objChild = arrChildren[intI];
                    // flex: a column's share of the row (1 each when not given) - a 1 / 3 / 1 chat layout, say
                    // a column that is one button takes the button's own width: a row of buttons, not columns of them
                    strHTML += '<div class="gscr-col' + ((!objChild.children && (objChild.type === 'button')) ? ' gscr-col-auto' : '') + '"' + (objChild.flex ? ' style="flex: ' + (parseFloat(objChild.flex) || 1) + ' 1 0;"' : '') + '>';

                    if (objChild.children)
                    {
                        strHTML += renderContainer(objChild, true);
                    }
                    else
                    {
                        strHTML += renderField(objChild, strContainerName, blnShowCaption_a);
                    }

                    strHTML += '</div>';
                }

                strHTML += '</div>';
                strHTML += '</div>';
            }
            else
            {
                strHTML += '<div class="gscr-container gscr-containerVertical">';

                if (blnShowCaption_a && strCaption.length > 0)
                {
                    strHTML += '<div class="gscr-container-caption">' + strCaption + '</div>';
                }

                for (var intJ = 0; intJ < arrChildren.length; intJ++)
                {
                    var objChild2 = arrChildren[intJ];

                    if (objChild2.children)
                    {
                        strHTML += renderContainer(objChild2, true);
                    }
                    else
                    {
                        strHTML += renderField(objChild2, strContainerName);
                    }
                }

                strHTML += '</div>';
            }
        }

        return strHTML;
    }

    function renderField(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strType = objField_a.type || 'textbox';

        if (objField_a.visible === undefined || toBoolean(objField_a.visible))
        {
            switch (strType)
            {
                case 'textbox':
                    strHTML = renderField_Textbox(objField_a, strContainerName_a);
                    break;
                case 'number':
                    strHTML = renderField_Number(objField_a, strContainerName_a);
                    break;
                case 'date':
                    strHTML = renderField_Date(objField_a, strContainerName_a);
                    break;
                case 'checkbox':
                case 'yesno':
                    strHTML = renderField_Checkbox(objField_a, strContainerName_a);
                    break;
                case 'multilinetextbox':
                    strHTML = renderField_MultilineTextbox(objField_a, strContainerName_a);
                    break;
                case 'list':
                    strHTML = renderField_List(objField_a, strContainerName_a);
                    break;
                case 'radio':
                    strHTML = renderField_Radio(objField_a, strContainerName_a);
                    break;
                case 'multilist':
                    strHTML = renderField_MultiList(objField_a, strContainerName_a);
                    break;
                case 'selector':
                    strHTML = renderField_Selector(objField_a, strContainerName_a);
                    break;
                case 'button':
                    strHTML = renderField_Button(objField_a, strContainerName_a);
                    break;
                case 'heading':
                    strHTML = renderField_Heading(objField_a, strContainerName_a);
                    break;
                case 'instructionaltext':
                    strHTML = renderField_InstructionalText(objField_a, strContainerName_a);
                    break;
                case 'url':
                    strHTML = renderField_URL(objField_a, strContainerName_a);
                    break;
                case 'gps':
                    strHTML = renderField_GPS(objField_a, strContainerName_a);
                    break;
                case 'document':
                    strHTML = renderField_Document(objField_a, strContainerName_a);
                    break;
                case 'toolbarbutton':
                    strHTML = renderField_ToolbarButton(objField_a);
                    break;
                case 'folder':
                    strHTML = renderField_Folder(objField_a, strContainerName_a);
                    break;
                case 'imagepicker':
                    strHTML = renderField_ImagePicker(objField_a, strContainerName_a);
                    break;
                case 'fileselecter':
                    strHTML = renderField_FileSelecter(objField_a, strContainerName_a);
                    break;
                case 'texteditor':
                    strHTML = renderField_TextEditor(objField_a, strContainerName_a);
                    break;
                case 'lister':
                    strHTML = renderField_Lister(objField_a, strContainerName_a);
                    break;
                case 'wiki':
                    strHTML = renderField_Wiki(objField_a, strContainerName_a);
                    break;
                case 'separator':
                    strHTML = '<hr class="gs-form-separator">';
                    break;
                case 'password':
                    strHTML = renderField_Password(objField_a, strContainerName_a);
                    break;
                case 'time':
                    strHTML = renderField_Time(objField_a, strContainerName_a);
                    break;
                case 'label':
                    strHTML = renderField_Label(objField_a, strContainerName_a);
                    break;
                default:
                    strHTML = renderField_Textbox(objField_a, strContainerName_a);
                    break;
            }
        }

        return strHTML;
    }

    function renderField_Button(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <button type="button" ';
        strHTML += '    class="gscr-button ' + strFieldClass + ' ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        strHTML += '  >';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </button>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Checkbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var blnChecked = toBoolean(strValue);
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group gscr-form-check">';
        strHTML += '  <input type="checkbox" ';
        strHTML += '    class="ge-input ge-checkbox ' + strFieldClass + ' form-check-input ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="yes" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnChecked)
        {
            strHTML += '    checked ';
        }
        if (blnReadOnly)
        {
            strHTML += '    disabled ';
        }
        strHTML += '  />';
        strHTML += '  <label class="gscr-form-label gscr-form-check-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Date(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="date" ';
        strHTML += '    class="ge-input ge-date ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Document(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-document ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + htmlEncode(strValue) + '" ';
        strHTML += '      placeholder="File path..." ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-document-browse btn btn-outline-secondary" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + htmlEncode(strClasses) + '">Browse</button>';
        strHTML += '    </div>';
        strHTML += '    <input type="file" class="ge-document-fileinput ' + strFieldClass + '-fileinput" style="display:none;" data-fieldclass="' + strFieldClass + '">';
        strHTML += '  </div>';
        strHTML += '</div>';
        
        return strHTML;
    }

    // fileselecter: a file's path with a button beside it that opens the host's chooser (onBrowse) - the formbuilder's
    // way of asking for a file, in place of a bare text box and a button of the form's own
    function renderField_FileSelecter(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');
        var strButton     = htmlEncode(objField_a.buttoncaption || 'Browse');
        var blnReadOnly   = objField_a.readonly || m_blnReadOnly;
        var blnRequired   = objField_a.required;

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">' + strLabel;
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '</label>';
        strHTML += '  <div class="gscr-input-group gscr-fileselecter">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-fileselecter ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + strValue + '" ';
        strHTML += '      placeholder="' + htmlEncode(objField_a.placeholder || '') + '" ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-fileselecter-browse gscr-fileselecter-btn" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + strClasses + '">' + strButton + '</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_Folder(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var blnReadOnly   = objField_a.readonly || false;

        strHTML += '<div class="gscr-field-group">';
        strHTML += '  <label class="gscr-form-label">' + htmlEncode(objField_a.caption || objField_a.label || '') + '</label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-folder ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + strValue + '" ';
        strHTML += '      placeholder="Folder path..." ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-folder-browse btn btn-outline-secondary" type="button" data-fieldclass="' + strFieldClass + '" data-classes="' + htmlEncode(strClasses) + '">Browse</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_GPS(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <div class="gscr-input-group">';
        strHTML += '    <input type="text" ';
        strHTML += '      class="ge-input ge-gps ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '      name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '      value="' + htmlEncode(strValue) + '" ';
        strHTML += '      placeholder="latitude,longitude" ';
        strHTML += '      data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '      data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '      readonly ';
        }
        strHTML += '    />';
        strHTML += '    <div class="gscr-input-group-append">';
        strHTML += '      <button class="ge-gps-button btn btn-outline-secondary ' + strFieldClass + '-gps" type="button" data-fieldclass="' + strFieldClass + '">Get Location</button>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_Heading(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <h4 class="gscr-heading ' + strClasses + '">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </h4>';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_ImagePicker(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strValue      = htmlEncode(objField_a.value || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        strHTML += '  <input type="hidden"';
        strHTML += '    class="ge-input ge-imagepicker-value ' + strFieldClass + ' ' + strClasses + '"';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '"';
        strHTML += '    value="' + strValue + '"';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '"';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '"';
        strHTML += '  />';
        strHTML += '  <div class="gscr-imagepicker-row">';
        strHTML += '    <div class="ge-imagepicker-thumb gscr-imagepicker-thumb ' + strFieldClass + '-thumb">';
        strHTML += '      <span class="gscr-imagepicker-noimage">&#x25A1;</span>';
        strHTML += '    </div>';
        strHTML += '    <div class="gscr-imagepicker-info">';
        strHTML += '      <span class="ge-imagepicker-caption ' + strFieldClass + '-caption gscr-imagepicker-caption">(none)</span>';
        strHTML += '      <div class="gscr-imagepicker-buttons">';
        strHTML += '        <button class="ge-imagepicker-browse gscr-imagepicker-btn btn btn-outline-secondary" type="button"';
        strHTML += '          data-fieldclass="' + strFieldClass + '">&#x1F50D;</button>';
        strHTML += '        <button class="ge-imagepicker-clear gscr-imagepicker-btn btn btn-outline-secondary" type="button"';
        strHTML += '          data-fieldclass="' + strFieldClass + '">&#x2715;</button>';
        strHTML += '      </div>';
        strHTML += '    </div>';
        strHTML += '  </div>';
        strHTML += '</div>';

        return strHTML;
    }

    // instructional text: a paragraph of guidance (the designer's "Instructional Text"); it carries no data
    function renderField_InstructionalText(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';

        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <p class="gscr-instructionaltext gecr-instructionaltext ' + strClasses + '">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </p>';
        strHTML += '</div>';

        return strHTML;
    }

    // a label: the field's value shown as text (not an input: it is not part of getData)
    function renderField_Label(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        strHTML += '  </label>';
        strHTML += '  <span class="ge-label ' + strFieldClass + ' gscr-label ' + strClasses + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '">';
        strHTML += htmlEncode(strValue);
        strHTML += '  </span>';
        strHTML += '</div>';
        
        return strHTML;
    }

	function renderField_List(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = objField_a.value || '';
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		var arrOptions = objField_a.options || [];
		
		// If read-only, render as textbox instead of dropdown (the option's text shown; the value kept on data-value)
		if (blnReadOnly)
		{
			strHTML += '<div class="gscr-form-group">';
			strHTML += '  <label class="gscr-form-label">';
			strHTML += htmlEncode(strLabel);
			if (blnRequired)
			{
				strHTML += ' <span class="gscr-text-danger">*</span>';
			}
			strHTML += '  </label>';
			strHTML += '  <input type="text" ';
			strHTML += '    class="ge-input ge-textbox ge-listtext ' + strFieldClass + ' form-control ' + strClasses + '" ';
			strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
			strHTML += '    value="' + htmlEncode(optionText(arrOptions, strValue)) + '" ';
			strHTML += '    data-value="' + htmlEncode(strValue) + '" ';
			strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
			strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
			strHTML += '    readonly ';
			strHTML += '  />';
			strHTML += '</div>';
		}
		else
		{
			// Register datasource if provided
			if (objField_a.datasource)
			{
				m_arrDataSources.push({
					fieldName: objField_a.name,
					source: objField_a.datasource,
					filter: objField_a.datafilter || ''
				});
			}
			
			strHTML += '<div class="gscr-form-group">';
			strHTML += '  <label class="gscr-form-label">';
			strHTML += htmlEncode(strLabel);
			if (blnRequired)
			{
				strHTML += ' <span class="gscr-text-danger">*</span>';
			}
			strHTML += '  </label>';
			strHTML += '  <select ';
			strHTML += '    class="ge-input ge-select ' + strFieldClass + ' form-control ' + strClasses + '" ';
			strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
			strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
			strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
			strHTML += '  >';
			
			// Add blank option (unless the options bring their own)
			if (!hasBlankOption(arrOptions))
			{
				strHTML += '<option value="">-- Select --</option>';
			}
			
			// Add options
			for (var intI = 0; intI < arrOptions.length; intI++)
			{
				var objOption = arrOptions[intI];
				var strOptionValue = objOption.value || objOption.code || '';
				var strOptionText = objOption.description || objOption.value || '';
				var blnSelected = (strOptionValue === strValue);
				
				strHTML += '<option value="' + htmlEncode(strOptionValue) + '"';
				if (blnSelected)
				{
					strHTML += ' selected';
				}
				strHTML += '>';
				strHTML += htmlEncode(strOptionText);
				strHTML += '</option>';
			}
			
			strHTML += '  </select>';
			strHTML += '</div>';
		}
		
		return strHTML;
	}

    // lister: a listRenderer as a field - the lister pattern inside a JSON form layout. The field gives the list's
    // shape (listtype LIST/GALLERY, flow, allowsearch, height) and its data through callbacks (cbLoadData, as the
    // imagepicker's; cbOnOperation, cbOnClick, cbOnDblClick); fields and operations come with the data, as always.
    // It carries no data of its own
    function renderField_Lister(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');
        var intHeight     = parseInt(objField_a.height, 10) || 0;

        strHTML += '<div class="gscr-form-group gscr-lister-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div id="' + hostID() + '" class="ge-lister-host gscr-lister gecr-lister ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '"' + ((intHeight > 0) ? ' style="height: ' + intHeight + 'px;"' : '') + '></div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_MultilineTextbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        var intRows = objField_a.lines || 4;
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <textarea ';
        strHTML += '    class="ge-input ge-textarea ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    rows="' + intRows + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  >';
        strHTML += htmlEncode(strValue);
        strHTML += '</textarea>';
        strHTML += '</div>';
        
        return strHTML;
    }

	// multilist: any number of the options, drawn as checkboxes; the value is an array of the chosen values (the hidden
	// input holds it as JSON; getData hands back the array)
	function renderField_MultiList(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var arrValues = multiValues((objField_a.value !== undefined) ? objField_a.value : objField_a.values);	// the builder's property is "values"
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice" data-fieldtype="multilist" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(JSON.stringify(arrValues)) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '  <div class="gscr-choiceitems ' + strFieldClass + '-items">' + choiceItemsHTML(strFieldClass, objField_a.options || [], arrValues, true, blnReadOnly) + '</div>';
		strHTML += '</div>';
		return strHTML;
	}

    function renderField_Number(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="number" ';
        strHTML += '    class="ge-input ge-number ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    // texteditor: the textEditor component as a field (plain text, code with line numbers when a language is
    // given, or rich text with mode: 'RICH' - allowformatting gives it Bold and Italic, operations / cbOnOperation
    // its own buttons); its value is the field's value in getData/setData. One per form (the component finds its parts by
    // the form). Needs window.textEditor loaded by the form
    function renderField_Password(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="password" ';
        strHTML += '    class="ge-input ge-password ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

	// radio: one of the options, drawn as radio buttons. The value lives on a hidden input of the field's class (so
	// getData / setData / validate / onChange see it as any input); the buttons are its items (choiceItemsHTML)
	function renderField_Radio(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = String(objField_a.value || '');
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice" data-fieldtype="radio" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(strValue) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '  <div class="gscr-choiceitems ' + strFieldClass + '-items">' + choiceItemsHTML(strFieldClass, objField_a.options || [], [strValue], false, blnReadOnly) + '</div>';
		strHTML += '</div>';
		return strHTML;
	}

	// selector: one record picked in a popup (for the related entities too big for a dropdown) - the value on a hidden
	// input of the field's class, its text in a read-only box beside the pick (...) and clear (x) buttons; the pick asks
	// the form through onSelect(fieldClass, field, value, fnSet(value, text)). The text comes from objField_a.text, else
	// from the options when there are any (the form resolves the related record's label before rendering)
	function renderField_Selector(objField_a, strContainerName_a)
	{
		var strHTML = '';
		var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
		var strValue = String(objField_a.value || '');
		var strText = (objField_a.text !== undefined) ? String(objField_a.text) : ((strValue.length > 0) ? optionText(objField_a.options || [], strValue) : '');
		var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
		var blnRequired = objField_a.required;
		var blnReadOnly = objField_a.readonly || m_blnReadOnly;
		var strClasses = objField_a.classes || '';
		strHTML += '<div class="gscr-form-group ge-choice ge-selector" data-fieldtype="selector" data-fieldclass="' + strFieldClass + '">';
		strHTML += '  <label class="gscr-form-label">' + htmlEncode(strLabel);
		if (blnRequired)
		{
			strHTML += ' <span class="gscr-text-danger">*</span>';
		}
		strHTML += '</label>';
		strHTML += '  <div class="gscr-input-group gscr-selector">';
		strHTML += '    <input type="hidden" class="ge-input ge-choicevalue ' + strFieldClass + ' ' + strClasses + '" name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" value="' + htmlEncode(strValue) + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '" />';
		strHTML += '    <input type="text" class="ge-selectortext ' + strFieldClass + '-text form-control" value="' + htmlEncode(strText) + '" readonly />';
		strHTML += '    <div class="gscr-input-group-append">';
		strHTML += '      <button class="ge-selector-browse gscr-selector-btn" type="button" data-fieldclass="' + strFieldClass + '" title="Pick"' + (blnReadOnly ? ' disabled' : '') + '>...</button>';
		strHTML += '      <button class="ge-selector-clear gscr-selector-btn" type="button" data-fieldclass="' + strFieldClass + '" title="Clear"' + ((blnReadOnly || blnRequired) ? ' disabled' : '') + '>x</button>';
		strHTML += '    </div>';
		strHTML += '  </div>';
		strHTML += '</div>';
		return strHTML;
	}

    function renderField_Textbox(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="text" ';
        strHTML += '    class="ge-input ge-textbox ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        if (objField_a.length)
        {
            strHTML += '    maxlength="' + objField_a.length + '" ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_TextEditor(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        strHTML += '<div class="gscr-form-group gscr-texteditor-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div id="' + hostID() + '" class="ge-texteditor-host gscr-texteditor ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '"></div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderField_Time(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="time" ';
        strHTML += '    class="ge-input ge-time ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    function renderField_ToolbarButton(objField_a)
    {
        var strHTML      = '';
        var strCaption   = htmlEncode(objField_a.caption || objField_a.label || '');
        var strOperation = objField_a.operation || '';
        var strClasses   = objField_a.classes || '';

        strHTML += '<button type="button" ';
        strHTML += '  class="ge-toolbar-btn btn btn-primary ' + strClasses + '" ';
        strHTML += '  data-operation="' + htmlEncode(strOperation) + '" ';
        strHTML += '>';
        strHTML += strCaption;
        strHTML += '</button>';

        return strHTML;
    }

    function renderField_URL(objField_a, strContainerName_a)
    {
        var strHTML = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strValue = objField_a.value || '';
        var strLabel = objField_a.label || objField_a.caption || '';	// plain: encoded once where it's written
        var blnRequired = objField_a.required;
        var blnReadOnly = objField_a.readonly || m_blnReadOnly;
        var strClasses = objField_a.classes || '';
        
        strHTML += '<div class="gscr-form-group">';
        strHTML += '  <label class="gscr-form-label">';
        strHTML += htmlEncode(strLabel);
        if (blnRequired)
        {
            strHTML += ' <span class="gscr-text-danger">*</span>';
        }
        strHTML += '  </label>';
        strHTML += '  <input type="url" ';
        strHTML += '    class="ge-input ge-url ' + strFieldClass + ' form-control ' + strClasses + '" ';
        strHTML += '    name="' + htmlEncode(getFullName(strContainerName_a, objField_a.name)) + '" ';
        strHTML += '    value="' + htmlEncode(strValue) + '" ';
        strHTML += '    data-fieldname="' + htmlEncode(objField_a.name) + '" ';
        strHTML += '    data-containername="' + htmlEncode(strContainerName_a) + '" ';
        if (blnReadOnly)
        {
            strHTML += '    readonly ';
        }
        strHTML += '  />';
        strHTML += '</div>';
        
        return strHTML;
    }

    // wiki: wiki text (CyborgWiki's syntax: headings, bold, code, rules, links, images, lists, tables) shown as HTML
    // by cyborgWikiToHtml (js/cyborgWiki.js, loaded by the form); the text is the field's value. Options: imageurl
    // (where [[Image:x]] files are), placeholders ([{ placeholder, value }]), cbOnLink(strPage, strContainer, strField)
    // for [[page|title]] links (without it they go nowhere), fill (the box takes the room left and scrolls)
    function renderField_Wiki(objField_a, strContainerName_a)
    {
        var strHTML       = '';
        var strFieldClass = makeFieldClass(strContainerName_a, objField_a.name);
        var strClasses    = htmlEncode(objField_a.classes || '');
        var strLabel      = htmlEncode(objField_a.caption || objField_a.label || '');

        m_objWikiText[strFieldClass] = String(objField_a.value || '');
        strHTML += '<div class="gscr-form-group gscr-wiki-group ' + strClasses + '">';
        if (strLabel.length > 0)
        {
            strHTML += '  <label class="gscr-form-label">' + strLabel + '</label>';
        }
        strHTML += '  <div class="gscr-wiki gecr-wiki gscw-content ' + strFieldClass + '" data-fieldname="' + htmlEncode(objField_a.name) + '" data-containername="' + htmlEncode(strContainerName_a) + '">' + wikiHTML(objField_a, m_objWikiText[strFieldClass]) + '</div>';
        strHTML += '</div>';

        return strHTML;
    }

    function renderForm()
    {
		var intI;
		var intVisibleCount = 0;
        var strBodyHTML    = '';
        var strHTML        = '';
        var strToolbarHTML = '';
	
		for (intI = 0; intI < m_arrLayoutSections.length; intI++)
		{
			if ((m_arrLayoutSections[intI].visible === undefined || toBoolean(m_arrLayoutSections[intI].visible)) && m_arrLayoutSections[intI].type !== 'toolbar')
			{ 
				intVisibleCount++; 
			}
		}

        for (intI = 0; intI < m_arrLayoutSections.length; intI++)
        {
            var objSection = m_arrLayoutSections[intI];
			if (objSection.visible === undefined || toBoolean(objSection.visible))
			{
				if (objSection.type === 'toolbar')
				{
					strToolbarHTML += renderToolbar(objSection);
				}
				else
				{
					strBodyHTML += renderSection(objSection, intVisibleCount > 1);
				}
			}
        }

        // fill: the form stretches to its box and a lister / texteditor field inside takes the room left (a lister form)
        strHTML += '<div class="gscr-formrenderer gecr-formrenderer' + (m_objParameters.fill ? ' gscr-fill gecr-fill' : '') + '">';
        if (strToolbarHTML.length > 0)
        {
            strHTML += strToolbarHTML;
        }
        strHTML += '<div class="gscr-formbody">';
        strHTML += strBodyHTML;
        strHTML += '</div>';
        strHTML += '</div>';
        
        return strHTML;
    }

	function renderSection(objSection_a, blnShowCaption_a)
	{
		var strHTML       = '';
		var strCaption    = htmlEncode(objSection_a.caption || '');
		var arrContainers = objSection_a.containers || [];

		// a collapsible section (collapsible: true in the layout) folds to its header when the header is tapped; collapsed:
		// true starts it folded. Tabs are only one way of drawing such sections - here they stack, one open at a time if
		// the form wants (accordion: true on the renderer)
		var blnCollapsible = toBoolean(objSection_a.collapsible);
		var blnCollapsed = blnCollapsible && toBoolean(objSection_a.collapsed);

		strHTML += '<div class="gscr-section gecr-section gscr-card gscr-mb-3' + (blnCollapsible ? ' gscr-section-collapsible gecr-section-collapsible' : '') + (blnCollapsed ? ' gscr-section-collapsed gecr-section-collapsed' : '') + '" data-sectionid="' + htmlEncode(objSection_a.id || '') + '">';

		if (strCaption.length > 0)
		{
			strHTML += '<div class="gscr-section-header gecr-section-header gscr-card-header' + (blnCollapsible ? ' ge-section-toggle' : '') + '">';
			strHTML += '  <h5 class="gsMb-0">' + (blnCollapsible ? '<span class="gscr-section-chevron"></span>' : '') + strCaption + '</h5>';
			strHTML += '</div>';
		}

		strHTML += '<div class="gscr-section-content gscr-card-body">';

		for (var intI = 0; intI < arrContainers.length; intI++)
		{
			strHTML += renderContainer(arrContainers[intI], blnShowCaption_a);
		}

		strHTML += '</div>';
		strHTML += '</div>';

		return strHTML;
	}

    function renderToolbar(objSection_a)
    {
        var strHTML      = '';
        var arrContainers = objSection_a.containers || [];

        strHTML += '<div class="gscr-toolbar gecr-toolbar">';

        for (var intI = 0; intI < arrContainers.length; intI++)
        {
            var arrChildren = arrContainers[intI].children || [];
            for (var intJ = 0; intJ < arrChildren.length; intJ++)
            {
                var objBtn = arrChildren[intJ];
                if (objBtn.type === 'toolbarbutton')
                {
                    strHTML += renderField_ToolbarButton(objBtn, true);
                }
            }
        }

        strHTML += '</div>';

        return strHTML;
    }

    function resizeListers()
    {
        var strKey = '';

        for (strKey in m_objListers)
        {
            if (m_objListers.hasOwnProperty(strKey) && (typeof m_objListers[strKey].resize === 'function'))
            {
                m_objListers[strKey].resize();
            }
        }
    }

	// a choice field's value set in place: the list's selection (or the read-only text), the radio / multilist items
	// checked, the selector's text
	function setChoiceValue(strFieldClass_a, strType_a, varValue_a)
	{
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass_a);
		var arrValues = (strType_a === 'multilist') ? multiValues(varValue_a) : [String((varValue_a === undefined || varValue_a === null) ? '' : varValue_a)];
		var objField = fieldByClass(strFieldClass_a);
		var arrOptions = (objField && objField.options) || [];
		var strStored = (strType_a === 'multilist') ? JSON.stringify(arrValues) : arrValues[0];
		if ((strType_a === 'list') && objInput.hasClass('ge-listtext'))
		{
			objInput.val(optionText(arrOptions, arrValues[0]));
			objInput.attr('data-value', arrValues[0]);
		}
		else
		{
			objInput.val(strStored);
			objInput.attr('value', strStored);
		}
		if ((strType_a === 'radio') || (strType_a === 'multilist'))
		{
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-item').each(function()
			{
				this.checked = (arrValues.indexOf(String(this.value)) >= 0);
			});
		}
		else if (strType_a === 'selector')
		{
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-text').val((arrValues[0].length > 0) ? optionText(arrOptions, arrValues[0]) : '');
		}
	}

    function setDirty(blnDirty_a)
    {
        m_blnDirty = blnDirty_a;
        
        if (m_cbOnChange && typeof m_cbOnChange === 'function')
        {
            m_cbOnChange(m_blnDirty);
        }
    }

    function setImagePickerValue(strFieldClass_a, strValue_a, strCaption_a, strImageURL_a)
    {
        // Update hidden input
        os.element('#' + m_strFormID, '.' + strFieldClass_a).val(strValue_a);

        // Update caption
        var objCaption = os.element('#' + m_strFormID, '.' + strFieldClass_a + '-caption');
        if (objCaption.length > 0)
        {
            objCaption.text(strCaption_a.length > 0 ? strCaption_a : '(none)');
        }

        // Update thumb
        var objThumb = os.element('#' + m_strFormID, '.' + strFieldClass_a + '-thumb');
        if (objThumb.length > 0)
        {
            if (strImageURL_a && strImageURL_a.length > 0)
            {
                objThumb.html('<img src="' + strImageURL_a + '" style="width:100%;height:100%;object-fit:contain;" />');
            }
            else
            {
                objThumb.html('<span class="gscr-imagepicker-noimage">&#x25A1;</span>');
            }
        }
    }

    // a wiki field's text changed: drawn again, its internal links bound
    function setWikiText(strFieldClass_a, strText_a)
    {
        var objField = fieldByClass(strFieldClass_a);
        m_objWikiText[strFieldClass_a] = String(strText_a === undefined || strText_a === null ? '' : strText_a);
        if (objField !== null)
        {
            os.element('#' + m_strFormID, '.' + strFieldClass_a).html(wikiHTML(objField, m_objWikiText[strFieldClass_a]));
            bindWikiLinks(objField, strFieldClass_a);
            wikiImages(objField, strFieldClass_a);
        }
    }

	function toBoolean(strValue_a)
	{
		return (strValue_a === 'yes' || strValue_a === 'true' || strValue_a === '1' || strValue_a === true);
	}

	// every field of the layout, with the container it is in: the sections' containers and the containers nested in
	// them (a horizontal container's columns), as renderContainer draws them. fnVisit_a(objField, objContainer)
	function walkFields(fnVisit_a)
	{
		var intS = 0;
		var intC = 0;
		function walk(objContainer_a)
		{
			var intF = 0;
			var objChild = null;
			if (objContainer_a.children)
			{
				for (intF = 0; intF < objContainer_a.children.length; intF++)
				{
					objChild = objContainer_a.children[intF];
					if (objChild.children)
					{
						walk(objChild);
					}
					else
					{
						fnVisit_a(objChild, objContainer_a);
					}
				}
			}
		}
		for (intS = 0; intS < m_arrLayoutSections.length; intS++)
		{
			if (m_arrLayoutSections[intS].containers)
			{
				for (intC = 0; intC < m_arrLayoutSections[intS].containers.length; intC++)
				{
					walk(m_arrLayoutSections[intS].containers[intC]);
				}
			}
		}
	}

    // a wiki field's text as HTML (the renderer missing: the text itself, escaped)
    function wikiHTML(objField_a, strText_a)
    {
        var strResult = '';
        if (typeof window.cyborgWikiToHtml === 'function')
        {
            strResult = window.cyborgWikiToHtml(String(strText_a || ''), '#', String(objField_a.imageurl || ''), objField_a.placeholders || []);
            // (the images of a field without an imageurl are read from the space by wikiImages once the HTML is in place)
        }
        else
        {
            strResult = '<pre class="gscw-code">' + htmlEncode(String(strText_a || '')) + '</pre>';
        }
        return strResult;
    }

    // a wiki field's [[Image:file|caption]] pictures without an imageurl: each file read from the space through the api
    // (imageprefix in front of the name: 'a:' for an application's space, '' for the current one) - images come back
    // base64 (the load's encoding metadata) and are shown as data: URLs; nothing of a space is fetched by URL, and a
    // file that is not there shows its caption
    function wikiImages(objField_a, strFieldClass_a)
    {
        var strPrefix = String(objField_a.imageprefix || '');

        if ((String(objField_a.imageurl || '').length === 0) && os.isFunction(os.loadFile))
        {
            os.element('#' + m_strFormID, '.' + strFieldClass_a + ' img.gecw-image').each(function()
            {
                var objImage = os.element(this);
                var strFile = String(objImage.attr('data-image') || '');
                var strExtension = strFile.replace(/^.*\./, '').toLowerCase();

                if (strFile.length > 0)
                {
                    os.loadFile(strPrefix + strFile, function(objResponse_a)
                    {
                        if (objResponse_a && (!objResponse_a.error || (objResponse_a.error.length === 0)) && objResponse_a.content && wikiIsBase64(objResponse_a))
                        {
                            objImage.attr('src', 'data:image/' + ((strExtension === 'jpg') ? 'jpeg' : ((strExtension === 'svg') ? 'svg+xml' : strExtension)) + ';base64,' + objResponse_a.content);
                        }
                    });
                }
            });
        }
    }

    // whether a load's response says its content is base64 (an image): the shell hands the response's metadata over as
    // properties (encoding = 'base64'); a raw response (a test's) still carries the metadata array
    function wikiIsBase64(objResponse_a)
    {
        var blnResult = (objResponse_a.encoding === 'base64');
        var intI = 0;
        var arrMetadata = objResponse_a.metadata || [];

        for (intI = 0; intI < arrMetadata.length; intI++)
        {
            if ((arrMetadata[intI].name === 'encoding') && (arrMetadata[intI].value === 'base64'))
            {
                blnResult = true;
            }
        }

        return blnResult;
    }

	// ============================================================
	// PUBLIC
	// ============================================================

    this.clearDirty = function()
    {
        setDirty(false);
    };

	// a collapsible section opened (its id from the layout), folding the others when accordion
	this.expandSection = function(strSectionID_a)
	{
		if (m_objParameters.accordion)
		{
			os.element('#' + m_strFormID, '.gecr-section-collapsible').addClass('gscr-section-collapsed gecr-section-collapsed');
		}
		os.element('#' + m_strFormID, '.gecr-section[data-sectionid="' + strSectionID_a + '"]').removeClass('gscr-section-collapsed gecr-section-collapsed');
		resizeListers();
	};

	this.getData = function()
	{
		var objData = {};
		var arrFields = collectDataFields();
		
		for (var intI = 0; intI < arrFields.length; intI++)
		{
			var objField = arrFields[intI];
			var objElement = os.element('#' + m_strFormID, '.' + objField.fieldClass);
			
			if (objElement.length > 0)
			{
				var strValue = '';
				
				if (objField.fieldType === 'checkbox')
				{
					strValue = objElement.is(':checked');
				}
				else if (objField.fieldType === 'texteditor')
				{
					strValue = m_objEditors[objField.fieldClass] ? m_objEditors[objField.fieldClass].getValue() : '';
				}
				else if (objField.fieldType === 'wiki')
				{
					strValue = m_objWikiText[objField.fieldClass] || '';
				}
				else if (objField.fieldType === 'multilist')
				{
					strValue = multiValues(objElement.val());
				}
				else if ((objField.fieldType === 'list') && objElement.hasClass('ge-listtext'))
				{
					strValue = objElement.attr('data-value') || '';
				}
				else
				{
					strValue = objElement.val();
				}
				
				objData[objField.fullName] = strValue;
			}
		}
		
		return objData;
	};

    this.getDataSources = function()
    {
        return m_arrDataSources;
    };

	// a texteditor field's component (focus, clear), by container and field name
	this.getEditor = function(strContainerName_a, strFieldName_a)
	{
		return m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)] || null;
	};

	// the input element of a field, for anything else code-behind wants to do to it (show, hide, enable, style)
	this.getFieldElement = function(strContainerName_a, strFieldName_a)
	{
		return os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));
	};

	// one field's value, by container and field name (checkboxes as true/false)
	this.getFieldValue = function(strContainerName_a, strFieldName_a)
	{
		var objElement = os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));
		var varResult = null;

		if (m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)])
		{
			varResult = m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)].getValue();
		}
		else if (m_objWikiText.hasOwnProperty(makeFieldClass(strContainerName_a, strFieldName_a)))
		{
			varResult = m_objWikiText[makeFieldClass(strContainerName_a, strFieldName_a)];
		}
		else if (objElement.length > 0)
		{
			varResult = objElement.is(':checkbox') ? objElement.is(':checked') : objElement.val();
		}

		return varResult;
	};

	this.getFormJSON = function()
	{
		var arrSections = JSON.parse(JSON.stringify(m_arrLayoutSections));

		for (var intS = 0; intS < arrSections.length; intS++)
		{
			var arrContainers = arrSections[intS].containers || [];

			for (var intC = 0; intC < arrContainers.length; intC++)
			{
				getFormJSON_container(arrContainers[intC]);
			}
		}

		return arrSections;
	};

	// a lister field's listRenderer (refresh, resize, the selection), by container and field name
	this.getLister = function(strContainerName_a, strFieldName_a)
	{
		return m_objListers[makeFieldClass(strContainerName_a, strFieldName_a)] || null;
	};

	// a field's options as they stand (the layout's, or what setOptions put there)
	this.getOptions = function(strContainerName_a, strFieldName_a)
	{
		var objField = fieldByClass(makeFieldClass(strContainerName_a, strFieldName_a));
		return (objField && objField.options) || [];
	};

    this.isDirty = function()
    {
        return m_blnDirty;
    };

    this.render = function()
    {
        var strHTML = renderForm();
		if (m_strTarget.length > 0)
		{
			os.element('#' + m_strFormID, '.' + m_strTarget).html(strHTML);
			bindEvents();
			// the toolbar's buttons that do not fit across go under More (where the host has the shell's toolbarFit;
			// a host without it lays the toolbar out as before)
			if (typeof os.toolbarFit === 'function')
			{
				os.toolbarFit(m_strFormID);
			}
		}
    };

	// the listers' pages fitted to their boxes again (the window resized)
	this.resize = function()
	{
		resizeListers();
	};

	this.setData = function(objData_a)
	{
		var arrFields = collectDataFields();
		
		for (var intI = 0; intI < arrFields.length; intI++)
		{
			var objField = arrFields[intI];
			
			if (objData_a.hasOwnProperty(objField.fullName))
			{
				var strValue = objData_a[objField.fullName];
				var objInput = os.element('#' + m_strFormID, '.' + objField.fieldClass);
				
				if (objInput.length > 0)
				{
					if (objField.fieldType === 'checkbox')
					{
						objInput.prop('checked', toBoolean(strValue));
						objInput.attr('checked', toBoolean(strValue) ? 'checked' : null);
					}
					else if (objField.fieldType === 'texteditor')
					{
						if (m_objEditors[objField.fieldClass])
						{
							m_objEditors[objField.fieldClass].setValue(strValue);
						}
					}
					else if (objField.fieldType === 'wiki')
					{
						setWikiText(objField.fieldClass, strValue);
					}
					else if ((objField.fieldType === 'radio') || (objField.fieldType === 'multilist') || (objField.fieldType === 'selector') || (objField.fieldType === 'list'))
					{
						setChoiceValue(objField.fieldClass, objField.fieldType, strValue);
					}
					else if (objField.fieldType === 'imagepicker')
					{
						objInput.val(strValue);
						objInput.attr('value', strValue);
						// Update caption - no image URL available from setData so just show filename
						var strCaption = strValue && strValue.length > 0 ? strValue : '(none)';
						os.element('#' + m_strFormID, '.' + objField.fieldClass + '-caption').text(strCaption);
					}
					else
					{
						objInput.val(strValue);
						objInput.attr('value', strValue);
					}
				}
			}
		}
		
		setDirty(false);
	};

	this.setFieldValue = function(strContainerName_a, strFieldName_a, varValue_a)
	{
		var objElement = os.element('#' + m_strFormID, '.' + makeFieldClass(strContainerName_a, strFieldName_a));

		if (m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)])
		{
			m_objEditors[makeFieldClass(strContainerName_a, strFieldName_a)].setValue(varValue_a);
			setDirty(true);
		}
		else if (m_objWikiText.hasOwnProperty(makeFieldClass(strContainerName_a, strFieldName_a)))
		{
			setWikiText(makeFieldClass(strContainerName_a, strFieldName_a), varValue_a);
			setDirty(true);
		}
		else if (objElement.length > 0)
		{
			if (objElement.is(':checkbox'))
			{
				objElement.prop('checked', toBoolean(varValue_a));
			}
			else
			{
				objElement.val(varValue_a);
			}

			setDirty(true);
		}
	};

	this.setFormJSON = function(arrSections_a)
	{
		m_arrLayoutSections = JSON.parse(JSON.stringify(arrSections_a));
		m_objThis.render();
	};

	// a choice field's options replaced after the render (a related list filtered by another field's value): the list's
	// options, the radio / multilist items redrawn; the value kept when it is still among them, else cleared and the
	// form told (change)
	this.setOptions = function(strContainerName_a, strFieldName_a, arrOptions_a)
	{
		var strFieldClass = makeFieldClass(strContainerName_a, strFieldName_a);
		var objField = fieldByClass(strFieldClass);
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass);
		var arrValues = [];
		var arrKept = [];
		var strHTML = '';
		var intI = 0;
		var blnReadOnly = false;
		if (objField && (objInput.length > 0))
		{
			blnReadOnly = objField.readonly || m_blnReadOnly;
			objField.options = arrOptions_a || [];
			arrValues = (objField.type === 'multilist') ? multiValues(objInput.val()) : [String(((objField.type === 'list') && objInput.hasClass('ge-listtext')) ? (objInput.attr('data-value') || '') : (objInput.val() || ''))];
			for (intI = 0; intI < arrValues.length; intI++)
			{
				if ((arrValues[intI].length > 0) && hasOptionValue(objField.options, arrValues[intI]))
				{
					arrKept.push(arrValues[intI]);
				}
			}
			if ((objField.type === 'list') && !objInput.hasClass('ge-listtext'))
			{
				if (!hasBlankOption(objField.options))
				{
					strHTML += '<option value="">-- Select --</option>';
				}
				for (intI = 0; intI < objField.options.length; intI++)
				{
					strHTML += '<option value="' + htmlEncode(optionValue(objField.options[intI])) + '">' + htmlEncode(String(objField.options[intI].description || objField.options[intI].value || '')) + '</option>';
				}
				objInput.html(strHTML);
			}
			else if ((objField.type === 'radio') || (objField.type === 'multilist'))
			{
				os.element('#' + m_strFormID, '.' + strFieldClass + '-items').html(choiceItemsHTML(strFieldClass, objField.options, arrKept, objField.type === 'multilist', blnReadOnly));
				bindChoiceItems(strFieldClass);
			}
			setChoiceValue(strFieldClass, objField.type, (objField.type === 'multilist') ? arrKept : (arrKept[0] || ''));
			if (arrKept.length !== arrValues.filter(function(strValue_a)
			{
				return strValue_a.length > 0;
			}).length)
			{
				objInput.trigger('change');
			}
		}
	};

	// a selector's pick: the value on its hidden input, the text in its box, the form told (change)
	this.setSelectorValue = function(strFieldClass_a, strValue_a, strText_a)
	{
		var objInput = os.element('#' + m_strFormID, '.' + strFieldClass_a);
		if (objInput.length > 0)
		{
			objInput.val(String(strValue_a || ''));
			objInput.attr('value', String(strValue_a || ''));
			os.element('#' + m_strFormID, '.' + strFieldClass_a + '-text').val(String(strText_a || ''));
			objInput.trigger('change');
		}
	};

	this.validate = function()
	{
		var arrErrors = [];
		var strLabel;
		

		
		// Loop through all sections
		for (var intS = 0; intS < m_arrLayoutSections.length; intS++)
		{
			var objSection = m_arrLayoutSections[intS];

			if (objSection.containers)
			{
				for (var intC = 0; intC < objSection.containers.length; intC++)
				{
					var objContainer = objSection.containers[intC];

					if (objContainer.children)
					{
						traverseChildren(objContainer.children, objContainer.name);
					}
				}
			}
		}

		function findFieldElement(strContainerName_a, strFieldName_a)
		{
			var strClass = makeFieldClass(strContainerName_a, strFieldName_a);
			return os.element('#' + m_strFormID, '.' + strClass);
		}

		function getFieldValue(objField_a, objElement_a)
		{
			var varResult = null;

			if (objField_a.type === 'texteditor')
			{
				varResult = m_objEditors[makeFieldClass(objField_a.containerName || '', objField_a.name)] ? m_objEditors[makeFieldClass(objField_a.containerName || '', objField_a.name)].getValue() : '';
			}
			else if (objField_a.type === 'wiki')
			{
				varResult = m_objWikiText[makeFieldClass(objField_a.containerName || '', objField_a.name)] || '';
			}
			else if (objField_a.type === 'checkbox')
			{
				varResult = objElement_a.is(':checked');
			}
			else if (objField_a.type === 'multilist')
			{
				varResult = (multiValues(objElement_a.val()).length > 0) ? 'chosen' : '';
			}
			else
			{
				varResult = $.trim(objElement_a.val());
			}

			return varResult;
		}

		function traverseChildren(arrChildren_a, strContainerName_a)
		{
			for (var intF = 0; intF < arrChildren_a.length; intF++)
			{
				var objField = arrChildren_a[intF];

				if (objField.children)
				{
					// a nested container names its own fields (as renderContainer draws them)
					traverseChildren(objField.children, objField.name || strContainerName_a);
				}
				else if (objField.type !== 'button' && objField.type !== 'heading' && objField.type !== 'instructionaltext' && objField.type !== 'separator' && objField.type !== 'lister' && toBoolean(objField.required))
				{
					var objElement = findFieldElement(strContainerName_a, objField.name);

					if (objElement.length > 0)
					{
						var strValue = getFieldValue(objField, objElement);

						if (objField.type === 'checkbox')
						{
							if (!toBoolean(strValue))
							{
								strLabel = objField.label || objField.caption || objField.name;
								arrErrors.push(strLabel + ' must be checked.');
							}
						}
						else
						{
							if (strValue === null || strValue === undefined || strValue === '')
							{
								strLabel = objField.label || objField.caption || objField.name;
								arrErrors.push(strLabel + ' is required.');
							}
						}
					}
				}
			}
		}
		
		// Custom validation callback
		if (m_cbOnValidate && typeof m_cbOnValidate === 'function')
		{
			var arrCustomErrors = m_cbOnValidate(m_objThis.getData());
			if (arrCustomErrors && arrCustomErrors.length > 0)
			{
				arrErrors = arrErrors.concat(arrCustomErrors);
			}
		}
		
		return arrErrors;
	};
    
    initialise();
    return m_objThis;
}