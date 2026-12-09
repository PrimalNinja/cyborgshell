// CyborgShell v20250307 ===========================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.

/*jsl:ignore*/

function CyborgAppChildForm(g,h,e){function b(a,b){var d=null;null!==c&&"function"===typeof c[a]&&(d=c[a].apply(c,b||[]));return d}e=e||{};var f=e.formName||"",k=e.host||null,c=null;this.CyborgApp_getInner=function(){return c};this.CyborgApp_getFormName=function(){return f};this.Form_allowMultipleInstances=function(){var a=b("Form_allowMultipleInstances");return null===a?!0:a};this.Form_canClose=function(){var a=b("Form_canClose");return null===a?!0:a};this.Form_isDirty=function(){var a=b("Form_isDirty");
return null===a?!1:a};this.Form_onBeforeClose=function(){b("Form_onBeforeClose")};this.Form_onBroadcast=function(a,c,d){b("Form_onBroadcast",[a,c,d])};this.Form_onClick=function(){b("Form_onClick")};this.Form_onDblClick=function(a,c,d){b("Form_onDblClick",[a,c,d])};this.Form_onFocus=function(a){b("Form_onFocus",[a])};this.Form_getWindowSize=function(){return b("Form_getWindowSize")};this.Form_onLoad=function(){null===c?h.element("#"+g,".ge-formbody").html('<div style="padding: 40px; color: yellow; font-family: monospace;">Application form not found: '+
f+"</div>"):(h.element("#"+g,".ge-formbody").css({background:"#fff",color:"#333"}),b("Form_onLoad"))};this.Form_onResize=function(a,c){b("Form_onResize",[a,c])};this.FormTitle_onClick=function(){b("FormTitle_onClick")};null!==k&&(0<f.length&&"function"===typeof window[f])&&(c=new window[f](g,k,e.parameters||{}))};
