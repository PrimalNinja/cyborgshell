// CyborgShell v20250307 ===========================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.

/*jsl:ignore*/

function CLIForm(c,b,d){var a=null,e=d.originalCLIID||"ge-clicontainer";this.Form_allowMultipleInstances=function(){return!1};this.Form_canClose=function(){return!0};this.Form_isDirty=function(){return!1};this.Form_onBeforeClose=function(){a&&(a.css({position:"",width:"",height:"",border:""}),a.find(".ge-clicommand").css({"background-color":"blue",color:"yellow"}),b.element("#ge-clidesktop").append(a))};this.Form_onBroadcast=function(a,b,c){};this.Form_onClick=function(){};this.Form_onDblClick=function(a,
b,c){};this.Form_onFocus=function(a){};this.Form_onLoad=function(){a=b.element("#"+e);if(0<a.length){var f=b.element("#"+c,".ge-formbody");a.css({position:"relative",width:"100%",height:"100%",border:"none"});a.find(".ge-clicontent").css({"background-color":"transparent",color:"yellow"});a.find(".ge-clicommand").css({"background-color":"transparent",color:"yellow"});f.append(a)}};this.Form_onResize=function(a,b){};this.FormTitle_onClick=function(){}};
