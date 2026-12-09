// the desktop API's listForm for tests that stub the API: the same formbuilder lister form the desktop makes
// (desktop_api.js api.desktop.listForm), built with the window's formRenderer (load js/formRenderer.js first)
// ES5
module.exports = function(objWindow_a, objAPI_a)
{
	return function(strFormID_a, strTarget_a, objLister_a, arrBefore_a)
	{
		var objForm = null;
		var arrChildren = (arrBefore_a || []).slice();
		var objField = { id: 'field-list-items', type: 'lister', caption: '', label: '', name: 'ITEMS', container: false };
		var strKey = '';

		for (strKey in objLister_a)
		{
			if (objLister_a.hasOwnProperty(strKey))
			{
				objField[strKey] = objLister_a[strKey];
			}
		}
		arrChildren.push(objField);
		objForm = new objWindow_a.formRenderer(objAPI_a, strFormID_a, { fill: true, readonly: false, target: strTarget_a, layoutSections: [
			{ id: 'section-list', caption: '', containers: [{ id: 'container-list', type: 'verticalcontainer', name: 'LIST', caption: '', label: '', children: arrChildren }] }
		] });
		// (formRenderer draws itself when made)

		return objForm;
	};
};
