// CyborgShell v20250307 ===========================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.

/*jsl:ignore*/

function YouTubePlayerForm(e,f,g){function a(){return h.element("#"+k,".ge-formbody")}var k=e,h=f,c=g||{},d=/^[A-Za-z0-9_-]{11}$/.test(String(c.videoid||""))?String(c.videoid):"";this.Form_getWindowSize=function(){var b=Math.round(Math.min(0.6*(window.innerWidth||1024),16*(0.7*(window.innerHeight||768)-56)/9,1280));return{width:b,height:Math.round(9*b/16)+56}};this.Form_allowMultipleInstances=function(){return!0};this.Form_canClose=function(){return!0};this.Form_isDirty=function(){return!1};this.Form_onBeforeClose=
function(){a().html("")};this.Form_onBroadcast=function(b,a,c){};this.Form_onClick=function(){};this.Form_onDblClick=function(b,a,c){};this.Form_onFocus=function(b){};this.Form_onLoad=function(){0<d.length?a().css({padding:"0",overflow:"hidden",background:"#000"}).html('<iframe class="ge-ytplayerframe" title="'+String(c.description||"YouTube video").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")+'" src="https://www.youtube.com/embed/'+d+'?autoplay=1&playsinline=1&rel=0" style="display: block; width: 100%; height: 100%; border: 0;" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>'):
a().html('<div style="padding: 40px; text-align: center; color: yellow; font-family: monospace;">No video to play</div>')};this.Form_onResize=function(b,a){};this.FormTitle_onClick=function(){}};
