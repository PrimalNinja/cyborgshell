// parent/child tab handlers end to end in one process: a parent creates a tab, the "child" page attaches with the id,
// pings, and re-attaches after a refresh (fake windows; the real browser keeps the same window proxy across a refresh,
// the fake gives a new one, which exercises the re-take of the window from the ping's source)
// usage: node test-tabs.js <repository dir>
var fs=require('fs'), vm=require('vm');
function makeWin(name){ var w={ name:name, listeners:{}, opener:null, closed:false, location:{search:''},
  addEventListener:function(e,f){ (this.listeners[e]=this.listeners[e]||[]).push(f); },
  postMessage:function(data, origin){ var self=this; var src=globalThis.__sender; setTimeout(function(){ (self.listeners.message||[]).forEach(function(f){ f({data:data, origin:'http://localhost', source:src}); }); },1); },
  setInterval:function(f,ms){ return setInterval(f,ms); }, clearInterval:clearInterval, setTimeout:setTimeout, open:null }; return w; }
var $ = function(w){ return { bind:function(e,f){ w.addEventListener(e, function(ev){ f({originalEvent:ev}); }); }, unbind:function(){} }; }; $.isFunction=function(f){return typeof f==='function';};
function makeCtx(w){ var ctx={ window:w, $:$, jQuery:$, console:console, setTimeout:setTimeout, setInterval:setInterval, clearInterval:clearInterval, JSON:JSON, Math:Math, Date:Date, String:String, Array:Array, Object:Object }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(require('path').join(process.argv[2], 'js', 'cyborgShell_API.js'),'utf8')+'\nthis.cyborgShell_API=cyborgShell_API; this.parentTabHandler=parentTabHandler;', ctx); return ctx; }
var parentWin=makeWin('parent'); var pctx=makeCtx(parentWin); var papi=new pctx.cyborgShell_API({});
var childWin=null;
parentWin.open=function(url,caption){ childWin=makeWin('child'); childWin.opener=parentWin; childWin.location.search=url.substring(url.indexOf('?')); return childWin; };
var received=[]; var ph=papi.getTabHandler(function(q,m,d){ received.push(q+':'+m); });
var w=ph.createTab('/index.php');
console.log('createTab opened a window with tabid:', /tabid=/.test(childWin.location.search), 'tabs known (parent + child):', ph.getTabs().length);
var cctx=makeCtx(childWin); var capi=new cctx.cyborgShell_API({});
var id=decodeURIComponent(/tabid=([^&]+)/.exec(childWin.location.search)[1]);
globalThis.__sender=childWin; console.log('child attaches:', capi.attachAsChildTab(id), 'isChildTab:', capi.isChildTab());
setTimeout(function(){ console.log('parent got the ping:', received.indexOf('system:ping')!==-1, 'tab window set:', !!ph.getTabInfo(1).window);
  // "refresh": a new child page with the same id attaches again
  var childWin2=makeWin('child2'); childWin2.opener=parentWin; childWin2.location.search=childWin.location.search; var c2=makeCtx(childWin2); var capi2=new c2.cyborgShell_API({}); globalThis.__sender=childWin2; capi2.attachAsChildTab(id);
  setTimeout(function(){ console.log('after refresh still parent + one child:', ph.getTabs().length===2, 'reattached (window replaced):', ph.getTabInfo(1).window===childWin2); var ok = ph.getTabs().length===2 && ph.getTabInfo(1).window===childWin2; console.log('\n' + (ok ? '1 passed, 0 failed' : '0 passed, 1 failed')); process.exit(ok?0:1); }, 30);
}, 30);
