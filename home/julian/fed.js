function main()
{
    var m_objTextarea;
    var m_objToolbar;
    var m_objSearchDialog;
    var m_objCloseButton;
    var strCurrentFont = 'mono'; // default to monospace

    function createGUID()
    {
        var strGUID = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c)
        {
            var intR = Math.random() * 16 | 0, intV = c === 'x' ? intR : (intR & 0x3 | 0x8);
            return intV.toString(16);
        });
        return strGUID;
    }

    function createEditor()
    {
        var strGUIDContainer = 'container-' + createGUID();
        var strGUIDSearch = 'search-' + createGUID();

        // full-screen container
        var m_objContainer = $('<div></div>');
        $(m_objContainer).css({
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: '#0000aa', // blue background
            color: 'yellow',            // yellow text
            fontFamily: 'monospace',    // default monospace
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column'
        });
        $('body').append(m_objContainer);

        // toolbar
        m_objToolbar = $('<div class="gbToolbar"></div>');
        $(m_objToolbar).css({
            padding: '5px',
            backgroundColor: '#333',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap'
        });
        var arrToolbarHTML = [
            '<button class="gbBtn" data-action="load">Load</button>',
            '<button class="gbBtn" data-action="save">Save</button>',
            '<button class="gbBtn" data-action="search">Find</button>',
            '<button class="gbBtn" data-action="clear">Clear</button>',
            '<select class="gbSelect" data-action="font" style="display:none;">',
            '<option value="sans">Arial</option>',
            '<option value="mono" selected>Monospace</option>',
            '<option value="serif">Georgia</option>',
            '</select>'
        ];
        m_objToolbar.html(arrToolbarHTML.join(' '));
        $(m_objContainer).append(m_objToolbar);

        // textarea
        m_objTextarea = $('<textarea autocapitalize="none" spellcheck="false"></textarea>');
        $(m_objTextarea).attr('inputmode','email'); // avoid auto-capitalization on phones
        $(m_objTextarea).css({
            flex: '1',
            width: '100%',
            backgroundColor: 'blue',
            color: 'yellow',
            border: 'none',
            outline: 'none',
            resize: 'none',
            fontFamily: 'monospace',
            fontSize: '16px',
            padding: '10px'
        });
        $(m_objContainer).append(m_objTextarea);

        // search dialog (hidden)
        m_objSearchDialog = $('<div></div>');
        $(m_objSearchDialog).css({
            position: 'absolute',
            top: '10px',
            right: '10px',
            backgroundColor: '#333',
            color: '#fff',
            padding: '10px',
            borderRadius: '5px',
            display: 'none',
            zIndex: 10000
        });
        var arrSearchHTML = [
            '<label>Find:&nbsp;&nbsp;&nbsp;</label><input type="text" class="gbSearchInput" style="margin-right:5px;"><br/>',
            '<label>Replace:</label><input type="text" class="gbReplaceInput" style="margin-right:5px;"><br/>',
            '<button class="gbBtn" data-action="find-next">Next</button>',
            '<button class="gbBtn" data-action="find-prev">Prev</button>',
            '<button class="gbBtn" data-action="replace">Replace</button>',
            '<button class="gbBtn" data-action="replace-all">Replace All</button>',
            '<button class="gbBtn" data-action="close-search">X</button>'
        ];
        m_objSearchDialog.html(arrSearchHTML.join(' '));
        $(m_objContainer).append(m_objSearchDialog);

        // close button
        m_objCloseButton = $('<div>X</div>');
        $(m_objCloseButton).css({
            position: 'fixed',
            top: '10px',
            right: '10px',
            fontSize: '24px',
            color: 'yellow',
            cursor: 'pointer',
            zIndex: 10001
        });
        $('body').append(m_objCloseButton);

        m_objCloseButton.click(function()
        {
            $(m_objContainer).remove();
            $(m_objCloseButton).remove();
            $('#ge-clicontainer').show();
        });

        bindEvents();

        // autofocus on textarea
        m_objTextarea.focus();
    }

    function bindEvents()
    {
        // toolbar click
        m_objToolbar.on('click', '.gbBtn', function()
        {
            var strAction = $(this).data('action');
            handleToolbarAction(strAction);
        });

        // font change
        m_objToolbar.on('change', '.gbSelect', function()
        {
            var strAction = $(this).data('action');
            if (strAction === 'font')
            {
                strCurrentFont = $(this).val();
                updateFont();
            }
        });

        // search dialog click
        m_objSearchDialog.on('click', '.gbBtn', function()
        {
            var strAction = $(this).data('action');
            handleSearchAction(strAction);
        });

        // textarea keydown
        m_objTextarea.on('keydown', function(objEvent)
        {
            if (objEvent.keyCode === 9)
            {
                objEvent.preventDefault();
                insertTab();
            }
            if (objEvent.ctrlKey && objEvent.keyCode === 70) // Ctrl+F
            {
                objEvent.preventDefault();
                showSearchDialog();
            }
            if (objEvent.ctrlKey && objEvent.keyCode === 83) // Ctrl+S
            {
                objEvent.preventDefault();
                handleToolbarAction('save');
            }
        });
    }

    function handleToolbarAction(strAction)
    {
        switch (strAction)
        {
            case 'load':
                api.loadFile('fed.js', function(objResponse_a)
                {
                    if (objResponse_a && objResponse_a.content)
                    {
                        m_objTextarea.val(objResponse_a.content);
                        m_objTextarea.focus();
                    }
                    else
                    {
                        alert('Failed to load file');
                    }
                });
                break;

            case 'save':
                var objData_a = { content: m_objTextarea.val() };
                api.saveFile('fed.js', objData_a, function(objResponse_a)
                {
                    if (objResponse_a && objResponse_a.success)
                    {
                        alert('Saved successfully');
                    }
                    else
                    {
                        alert('Save failed');
                    }
                });
                break;

            case 'search':
                showSearchDialog();
                break;

            case 'clear':
                clearContent();
                break;
        }
    }

    function handleSearchAction(strAction)
    {
        switch (strAction)
        {
            case 'close-search': hideSearchDialog(); break;
            case 'find-next': findNext(); break;
            case 'find-prev': findPrevious(); break;
            case 'replace': replaceText(); break;
            case 'replace-all': replaceAllText(); break;
        }
    }

    function insertTab()
    {
        var intStart = m_objTextarea[0].selectionStart;
        var intEnd = m_objTextarea[0].selectionEnd;
        var strText = m_objTextarea.val();
        m_objTextarea.val(strText.substring(0, intStart) + '\t' + strText.substring(intEnd));
        m_objTextarea[0].selectionStart = m_objTextarea[0].selectionEnd = intStart + 1;
    }

    function updateFont()
    {
        m_objTextarea.css('font-family', strCurrentFont === 'mono' ? 'monospace' : (strCurrentFont === 'serif' ? 'serif' : 'Arial'));
    }

    function showSearchDialog() { m_objSearchDialog.show(); m_objSearchDialog.find('.gbSearchInput').focus(); }
    function hideSearchDialog() { m_objSearchDialog.hide(); m_objTextarea.focus(); }

    function findNext() {}
    function findPrevious() {}
    function replaceText() {}
    function replaceAllText() {}

    function clearContent()
    {
        if (confirm('Clear all content?')) { m_objTextarea.val(''); m_objTextarea.focus(); }
    }

    createEditor();
}

$('#ge-clicontainer').hide();
main();
