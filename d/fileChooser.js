// CyborgShell v20250307 ===========================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.

/*jsl:ignore*/

function localListData(d,k,c,f){return listRendererLocalData(d,k,c,f)}
function fileChooser(d,k,c){function f(d){var c=!0,a="",a=d.lastIndexOf("."),e=0;if(b.extensions&&0<b.extensions.length){c=!1;a=0<=a?d.substring(a+1).toLowerCase():"";for(e=0;e<b.extensions.length;e++)b.extensions[e].toLowerCase()===a&&(c=!0)}return c}var b=c||{},m=[{code:"ID",caption:"File",visible:!1},{code:"NAME",caption:"Name",visible:!0,sortable:!0},{code:"SIZE",caption:"Size (bytes)",visible:!0,sortable:!0},{code:"MODIFIED",caption:"Modified",visible:!0,sortable:!0}],g=[],h=null,n="";this.show=
function(){d.listFiles("",function(c,l){var a=0,e=c||[],a=null;n=l&&l.folder?String(l.folder):"";g=[];for(a=0;a<e.length;a++)f(String(e[a].filename))&&g.push([String(e[a].filename),String(e[a].filename),Number(e[a].filesize)||0,String(e[a].modified||"")]);a={listtype:"LIST",flow:"PAGED",allowsearch:!0,initialData:localListData(m,g,null,[]),cbLoadData:function(a,b){b(localListData(m,g,a,[]))},cbOnClick:function(a,c){d.isFunction(b.cbOnChoose)&&b.cbOnChoose(c||a[0],n)}};d.isFunction(b.listForm)?h=b.listForm(a):
(a.target=b.target,a.type=a.listtype,h=new window.listRenderer(d,k,a),h.render());0===g.length&&d.isFunction(b.cbOnEmpty)&&b.cbOnEmpty()})};this.getRows=function(){return g};this.resize=function(){h&&"function"===typeof h.resize&&h.resize()}}function fileChooserLoad(d,k){function c(){b<f.length?$.ajax({url:f[b],dataType:"script",cache:!0,success:function(){b++;c()},error:function(){b++;c()}}):k()}var f=[],b=0;"function"!==typeof window.listRenderer&&f.push(d+"listRenderer.js");c()};
