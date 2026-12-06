// js/frmFormDesigner.js
// Form Designer - wraps cyborgDesigner full screen
// (c) 2025 Cyborg Unicorn Pty Ltd.

function frmFormDesigner(strFormID_a, objOS_a, objParameters_a)
{
	var m_strFormID     = strFormID_a;
	var api             = objOS_a;
	var m_objParameters = objParameters_a || {};

	var m_strEntity = m_objParameters.entity || 'formlayout';
	var m_strCode   = m_objParameters.code   || '';
	var m_cbOnSave  = m_objParameters.onSave || null;

	var m_blnIsNew    = (m_strCode.length === 0);
	var m_blnDirty    = false;
	var m_blnInitialised = false;
	var m_arrSections = [];

	var m_strTargetID = 'ge-frmFormDesigner-' + m_strFormID.replace(/[^a-zA-Z0-9]/g, '');

	// ============================================================
	// DATATYPES
	// ============================================================

	var m_arrNativeDatatypes = [
		{ type: 'nativetextbox', caption: 'Native Text', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'length', label: 'Length', datatype: 'nativetextbox' },
			{ name: 'qty', label: 'Qty', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'searchable', label: 'Searchable', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'nativemultilinetextbox', caption: 'Native Multiline Text', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'length', label: 'Length', datatype: 'nativetextbox' },
			{ name: 'lines', label: 'Total Lines', datatype: 'nativetextbox' },
			{ name: 'qty', label: 'Qty', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'searchable', label: 'Searchable', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'nativelist', caption: 'Native List', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'length', label: 'Length', datatype: 'nativetextbox' },
			{ name: 'qty', label: 'Qty', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativelistoption', showinbuilder: true },
			{ name: 'options', label: 'Option List', datatype: [ 'nativelistoption' ] },
			{ name: 'datasource', label: 'Data Source', datatype: 'nativetextbox' },
			{ name: 'datafilter', label: 'Data Filter', datatype: 'nativetextbox' },
			{ name: 'datafields', label: 'Data Fields', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'searchable', label: 'Searchable', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'nativemultilist', caption: 'Native Multi List', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'length', label: 'Length', datatype: 'nativetextbox' },
			{ name: 'qty', label: 'Qty', datatype: 'nativetextbox' },
			{ name: 'values', label: 'Value List', datatype: [ 'nativelistoption' ], showinbuilder: true },
			{ name: 'options', label: 'Option List', datatype: [ 'nativelistoption' ] },
			{ name: 'datasource', label: 'Data Source', datatype: 'nativetextbox' },
			{ name: 'datafilter', label: 'Data Filter', datatype: 'nativetextbox' },
			{ name: 'datafields', label: 'Data Fields', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'searchable', label: 'Searchable', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'nativelistoption', caption: 'Native List Option', container: false, properties: [
			{ name: 'value', label: 'Value', datatype: 'nativetextbox' },
			{ name: 'code', label: 'Code', datatype: 'nativetextbox' },
			{ name: 'description', label: 'Description', datatype: 'nativetextbox' }
		]},
		{ type: 'nativeyesno', caption: 'Native Yes/No', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'searchable', label: 'Searchable', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]}
	];

	var m_arrDatatypes = [
		{ type: '--', caption: 'Controls', container: false, properties: [] },
		{ type: 'button', caption: 'Button', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'checkbox', caption: 'Checkbox', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'date', caption: 'Date', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'heading', caption: 'Heading', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'image', caption: 'Image', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'instructionaltext', caption: 'Instructional Text', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'label', caption: 'Label', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'list', caption: 'List', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativelistoption', showinbuilder: true },
			{ name: 'options', label: 'Option List', datatype: [ 'nativelistoption' ] },
			{ name: 'relationentity', label: 'Related Entity', datatype: 'nativetextbox' },
			{ name: 'relationdisplay', label: 'Related Display Fields (CONTAINER__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationfilter', label: 'Related Filter (THEIR__FIELD=MY__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationenabled', label: 'Related Enabled Field (disabled ones offered last)', datatype: 'nativetextbox' },
			{ name: 'relationondelete', label: 'Related On Delete (refuse, clear or cascade)', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'multilist', caption: 'Multi List', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'values', label: 'Value List', datatype: [ 'nativelistoption' ], showinbuilder: true },
			{ name: 'options', label: 'Option List', datatype: [ 'nativelistoption' ] },
			{ name: 'relationentity', label: 'Related Entity', datatype: 'nativetextbox' },
			{ name: 'relationdisplay', label: 'Related Display Fields (CONTAINER__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationfilter', label: 'Related Filter (THEIR__FIELD=MY__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationenabled', label: 'Related Enabled Field (disabled ones offered last)', datatype: 'nativetextbox' },
			{ name: 'relationondelete', label: 'Related On Delete (refuse, clear or cascade)', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'multilinetextbox', caption: 'Multiline Text', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativemultilinetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'number', caption: 'Number', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'password', caption: 'Password', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'radio', caption: 'Radio Buttons', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativelistoption', showinbuilder: true },
			{ name: 'options', label: 'Option List', datatype: [ 'nativelistoption' ] },
			{ name: 'relationentity', label: 'Related Entity', datatype: 'nativetextbox' },
			{ name: 'relationdisplay', label: 'Related Display Fields (CONTAINER__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationfilter', label: 'Related Filter (THEIR__FIELD=MY__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationenabled', label: 'Related Enabled Field (disabled ones offered last)', datatype: 'nativetextbox' },
			{ name: 'relationondelete', label: 'Related On Delete (refuse, clear or cascade)', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'selector', caption: 'Selector (picked in a popup)', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'relationentity', label: 'Related Entity', datatype: 'nativetextbox' },
			{ name: 'relationdisplay', label: 'Related Display Fields (CONTAINER__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationfilter', label: 'Related Filter (THEIR__FIELD=MY__FIELD, comma separated)', datatype: 'nativetextbox' },
			{ name: 'relationenabled', label: 'Related Enabled Field (disabled ones offered last)', datatype: 'nativetextbox' },
			{ name: 'relationondelete', label: 'Related On Delete (refuse, clear or cascade)', datatype: 'nativetextbox' },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'spacer', caption: 'Spacer', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'textbox', caption: 'Text', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'unique', label: 'Unique (no two records share the value)', datatype: 'nativeyesno' },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'time', caption: 'Time', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'url', caption: 'URL', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'yesno', caption: 'Yes / No', container: false, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'value', label: 'Value', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'required', label: 'Required', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'readonly', label: 'Read Only', datatype: 'nativeyesno', showinbuilder: true },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]}
	];

	var m_arrContainers = [
		{ type: '--', caption: 'Containers', container: false, properties: [] },
		{ type: 'horizontalcontainer', caption: 'Horizontal Container', container: true, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: 'verticalcontainer', caption: 'Vertical Container', container: true, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]},
		{ type: '--', caption: 'Sections', container: false, properties: [] },
		{ type: 'layoutsection', caption: 'Form Section', container: true, properties: [
			{ name: 'name', label: 'Name', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'label', label: 'Label', datatype: 'nativetextbox', showinbuilder: true },
			{ name: 'classes', label: 'Classes', datatype: 'nativetextbox' },
			{ name: 'tooltip', label: 'Tool Tip', datatype: 'nativetextbox' },
			{ name: 'metadata', label: 'Meta Data', datatype: 'nativemultilinetextbox' }
		]}
	];

	// ============================================================
	// PRIVATE
	// ============================================================

	function doClose()
	{
		api.closeForm(m_strFormID);
	}

	function doSave()
	{
		var strCode = (getFieldValueByContainerNameAndFieldName(m_arrSections, 'FORMHEADER', 'CODE') || '').toLowerCase().replace(/[^a-z0-9_\-]/g, '');

		if (strCode.length === 0)
		{
			api.dialogAlert('Code is required in the Form Header.');
		}
		else
		{
			var intVersion = parseInt(getFieldValueByContainerNameAndFieldName(m_arrSections, 'FORMHEADER', 'FORMVERSION') || '1', 10);
			setFieldValueByContainerNameAndFieldName(m_arrSections, 'FORMHEADER', 'FORMVERSION', String(intVersion + 1));

			var objRecord = {
				code:     strCode,
				sections: m_arrSections
			};

			api.saveFile(m_strEntity, strCode, objRecord, function(objResponse_a)
			{
				if (objResponse_a.error && objResponse_a.error.length > 0)
				{
					api.dialogAlert('Save failed: ' + objResponse_a.error);
				}
				else
				{
					m_blnDirty = false;

					if (api.isFunction(m_cbOnSave))
					{
						m_cbOnSave(objRecord);
					}

					api.closeForm(m_strFormID);
				}
			});
		}
	}

	function getDefaultSections()
	{
		return [
			{
				id: getGUID('section-'),
				caption: 'Form Header',
				visible: false,
				containers: [
					{
						id: getGUID('container-'),
						type: 'verticalcontainer',
						name: 'FORMHEADER',
						label: 'Form Header',
						caption: 'Form Header',
						children: [
							{ 
								id: getGUID('field-'), 
								type: 'textbox', 
								caption: 'Entity Name', 
								label: 'Entity Name', 
								name: 'ENTITYNAME', 
								required: true,
								value: '', 
								container: false 
							},
							{ 
								id: getGUID('field-'), 
								type: 'number', 
								caption: 'Form Version', 
								label: 'Form Version', 
								name: 'FORMVERSION', 
								required: true,
								value: '1', 
								container: false 
							},
							{ 
								id: getGUID('field-'), 
								type: 'textbox', 
								caption: 'Code', 
								label: 'Code', 
								name: 'CODE', 
								required: true,
								value: '', 
								container: false 
							},
							{ 
								id: getGUID('field-'), 
								type: 'textbox', 
								caption: 'Description', 
								label: 'Description', 
								name: 'DESCRIPTION', 
								required: true,
								value: '', 
								container: false 
							},
							{ 
								id: getGUID('field-'), 
								type: 'checkbox', 
								caption: 'Is Enabled?', 
								label: 'Is Enabled?', 
								name: 'ISENABLED', 
								value: true, 
								container: false 
							}
						]
					}
				]
			},
			{
				id: getGUID('section-'),
				caption: 'Data Header',
				visible: false,
				containers: [
					{
						id: getGUID('container-'),
						type: 'verticalcontainer',
						name: 'DATAHEADER',
						label: 'Data Header',
						caption: 'Data Header',
						children: [
							{ 
								id: getGUID('field-'), 
								type: 'number', 
								caption: 'Data Version', 
								label: 'Data Version', 
								name: 'DATAVERSION', 
								required: true,
								value: '1', 
								container: false 
							}
						]
					}
				]
			},
			{
				id: getGUID('section-'),
				caption: 'Form Data',
				visible: true,
				containers: [
                {
                    id: getGUID('container-'),
                    type: "verticalcontainer",
                    name: "FORMDATA",
                    label: "Form Data",
                    caption: "Form Data",
                    children: [
                        {
                            id: getGUID('field-'),
                            type: "textbox",
                            caption: "Code",
                            label: "Code",
                            name: "CODE",
                            required: true,
                            value: "",
                            container: false
                        },
                        {
                            id: getGUID('field-'),
                            type: "textbox",
                            caption: "Description",
                            label: "Description",
                            name: "DESCRIPTION",
                            required: true,
                            value: "",
                            container: false
                        },
                        {
                            id: getGUID('field-'),
                            type: "checkbox",
                            caption: "Is Enabled?",
                            label: "Is Enabled?",
                            name: "ISENABLED",
                            value: true,
                            container: false
                        },
                        {
                            id: getGUID('field-'),
                            type: "multilinetextbox",
                            caption: "Notes",
                            label: "Notes",
                            name: "NOTES",
                            value: "",
                            container: false
                        }
                    ]
                }
            ]
			}
		];
	}

	// ============================================================
	// PUBLIC
	// ============================================================

	this.Form_allowMultipleInstances = function()
	{
		return true;
	};

	this.Form_canClose = function()
	{
		var blnCanClose = true;

		if (m_blnDirty)
		{
			// the host closes only on a yes: ask, and close again with the dirty flag cleared
			blnCanClose = false;
			api.dialogConfirm('Changes are unsaved. Close and discard?', function(blnYes_a)
			{
				if (blnYes_a)
				{
					m_blnDirty = false;
					api.closeForm(m_strFormID);
				}
			});
		}

		return blnCanClose;
	};

	// how big a window this form wants (the host sizes and places it)
	this.Form_getWindowSize = function()
	{
		var intScreenWidth = api.element(window).width();
		var intScreenHeight = api.element(window).height();

		return { width: Math.floor(intScreenWidth * 0.9), height: Math.floor(intScreenHeight * 0.9) };
	};

	this.Form_isDirty    = function()
	{
		return m_blnDirty;
	};

	this.Form_onBeforeClose = function()
	{
	};

	this.Form_onBroadcast   = function()
	{
	};

	this.Form_onClick       = function()
	{
	};

	this.Form_onDblClick    = function()
	{
	};

	this.Form_onFocus       = function()
	{
	};

	this.Form_onLoad = function()
	{
		api.setFormTitle(m_strFormID, m_blnIsNew ? 'New Form Layout' : 'Edit Form Layout: ' + m_strCode);

		console.log('frmFormDesigner Form_onLoad isNew=' + m_blnIsNew + ' entity=' + m_strEntity + ' code=' + m_strCode);

		// Designer fills the entire form body
		api.element('#' + m_strFormID, '.ge-formbody').html(
			'<div class="gs-form-root">' +
			'<div class="gs-form-toolbar ge-form-toolbar">' +
			'<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="CLOSE">Close</button>' +
			'<button type="button" class="gs-toolbar-btn ge-formtoolbar-btn" data-operation="SAVE">Save</button>' +
			'</div>' +
			'<div id="' + m_strTargetID + '" class="gscd gs-form-content ge-form-content" style="overflow:hidden; position:relative;"></div>' +
			'</div>');

		api.element('#' + m_strFormID, '.ge-formtoolbar-btn').on('click', function()
		{
			var strOperation = api.element(this).attr('data-operation');
			if (strOperation === 'CLOSE')
			{
				doClose();
			}
			if (strOperation === 'SAVE')
			{
				doSave();
			}
		});

		function launchDesigner(arrSections_a)
		{
			m_arrSections = arrSections_a;
			new cyborgDesigner(
			{
				cbElement: api.element,
				//            api.element,
				cbTransformer:        function(objRaw_a)
				{
					return objRaw_a;
				},
				cbDataRenderer:       function(objRaw_a)
				{
					m_arrSections = objRaw_a;

					if (m_blnInitialised)
					{
						m_blnDirty = true;
					}

					m_blnInitialised = true;

					var strMinified = JSON.stringify(objRaw_a);
					var strPretty    = JSON.stringify(objRaw_a, null, 4);
					var strDataHTML  = '';

					strDataHTML += '<div style="padding:8px;border-bottom:1px solid #dee2e6;background:#f8f9fa;">';
					strDataHTML += '<button class="gs-toolbar-btn ge-formtoolbar-btn ge-data-tab-btn" data-subtab="minified" style="margin-right:4px;">Data</button>';
					strDataHTML += '<button class="gs-toolbar-btn ge-formtoolbar-btn ge-data-tab-btn" data-subtab="pretty">Pretty</button>';
					strDataHTML += '</div>';
					strDataHTML += '<div class="ge-data-subtab-minified" style="padding:8px;overflow:auto;display:block;word-break:break-all;"><code>' + strMinified + '</code></div>';
					strDataHTML += '<div class="ge-data-subtab-pretty" style="padding:8px;overflow:auto;display:none;"><pre>' + strPretty + '</pre></div>';

					api.element('#' + m_strTargetID, '.gecd-layoutdata').html(strDataHTML);

					api.element('#' + m_strTargetID, '.ge-data-tab-btn').off('click').on('click', function()
					{
						var strSubTab = api.element(this).attr('data-subtab');
						api.element('#' + m_strTargetID, '.ge-data-subtab-minified, .ge-data-subtab-pretty').hide();
						api.element('#' + m_strTargetID, '.ge-data-subtab-' + strSubTab).show();
					});
				},
				cbPreviewRenderer:    function(objRaw_a)
				{
					var objPreviewTarget = api.element('#' + m_strTargetID, '.gecd-layoutpreview');
					objPreviewTarget.html('');

					new formRenderer(api, m_strFormID,
					{
						layoutSections: objRaw_a,
						readonly:       false,
						target:         'gecd-layoutpreview'
					});
				},
				cbSave:               function()
				{
					doSave();
				},
				cbClose:              function()
				{
					doClose();
				},
				target:               '#' + m_strTargetID,
				datatypes:            m_arrDatatypes,
				containers:           m_arrContainers,
				allowNativeDatatypes: false,
				nativeDatatypes:      m_arrNativeDatatypes,
				layoutSections:       arrSections_a
			});
		}

		if (!m_blnIsNew)
		{
			api.loadFile(m_strEntity, m_strCode, function(objResponse_a)
			{
				var arrSections = [];
				if (objResponse_a.error.length === 0 && objResponse_a.data)
				{
					arrSections = objResponse_a.data.sections || [];
				}
				launchDesigner(arrSections);
			});
		}
		else
		{
			launchDesigner(getDefaultSections());
		}
	};

	this.Form_onResize     = function()
	{
	};

	this.FormTitle_onClick = function()
	{
	};
}