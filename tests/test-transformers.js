// transformer tests: runs the provider code of chatgpt.xfrm, rpggpt.js and translate.xfrm against scripted replies
// usage: node test-transformers.js <repository dir>
// ES5
var fs = require('fs'), vm = require('vm'), path = require('path');
var ROOT = process.argv[2];
var intPass = 0, intFail = 0;
console.log('Transformers');
function check(b, name, detail) { if (b) { intPass++; console.log('  PASS  ' + name); } else { intFail++; console.log('  FAIL  ' + name + '\n        ' + detail); } }

function extract(src, header)
{
	var a = src.indexOf(header), i = src.indexOf('{', a), d = 0, j = i, c, q;
	while (j < src.length)
	{
		c = src[j];
		if (c === '"' || c === "'") { q = c; j++; while (src[j] !== q) { if (src[j] === '\\') { j++; } j++; } }
		else if (src.substr(j, 2) === '//') { j = src.indexOf('\n', j); }
		else if (c === '/' && /replace\($/.test(src.substring(j - 8, j))) { j = src.indexOf('/,', j + 1); }
		else if (c === '{') { d++; }
		else if (c === '}') { d--; if (d === 0) { return src.substring(a, j + 1); } }
		j++;
	}
}

// file, function header, how to call it
var arrFiles = [
	{ f: 'c/chatgpt.xfrm', h: '\tfunction invokeChatGPT(strPrompt_a, strSessionContext_a, cbInternal_a)', call: 'invokeChatGPT(P, CTX, CB)', outer: false },
	{ f: 'c/rpggpt.js', h: '\t\tfunction callChatGPT(strPrompt_a, strSessionContext_a, cbInternal_a)', call: 'callChatGPT(P, CTX, CB)', outer: true },
	{ f: 'c/translate.xfrm', h: '\t\t\tfunction callAI(strPrompt_a, cbInternal_a)', call: 'callAI(P, CB)', outer: true }
];

function run(objFile, objCfg, objReply, cb)
{
	var src = fs.readFileSync(path.join(ROOT, objFile.f), 'utf8').replace(/\r\n/g, '\n');
	var strFn = extract(src, objFile.h.replace(/\r\n/g, '\n'));
	var objSent = null;
	var ctx = {
		console: { log: function() {}, error: function() {} }, JSON: JSON, P: 'hello', CTX: objCfg.context || '',
		m_strProvider: objCfg.provider, m_strFlavour: objCfg.flavour, m_strModel: objCfg.model, m_strAPIKey: 'KEY',
		m_strEndpoint: objCfg.endpoint, m_strMaxTokens: '2000', m_strTemperature: objCfg.temperature, m_strProxy: '', m_strJSONBearer: 'N',
		m_DEFAULTTIMEOUT: 120, toBoolean: function() { return false; },
		$: { ajax: function(o) { objSent = { url: o.url, payload: JSON.parse(o.data) }; var p = { done: function(fn) { setTimeout(function() { fn(objReply); }, 0); return p; }, fail: function() { return p; } }; return p; } },
		CB: function(err, txt) { cb(objSent, err, txt); }
	};
	// the programs call api.ajax (the shell's queue), which hands the request to $.ajax
	ctx.api = { ajax: function(o) { return ctx.$.ajax(o); } };
	// the inner functions (rpggpt, translate) use these from the function around them, set as invokeChatGPT / executeTransform do
	var strOuter = objFile.outer ? 'var strFlavour = m_strFlavour || "chatgpt"; var strMaxTokens = m_strMaxTokens; var strTemperature = m_strTemperature; if (!strTemperature || strTemperature.length === 0) { strTemperature = ""; } var strEndpoint = m_strEndpoint;' : '';
	vm.createContext(ctx);
	vm.runInContext(strOuter + strFn + '\n' + objFile.call + ';', ctx);
}

var arrCases = [
	{ name: 'claude: context as top-level system, blank temperature left out, text blocks joined', cfg: { provider: 'claude', flavour: 'claude', model: 'claude-sonnet-5-5', endpoint: 'https://api.anthropic.com/v1/messages', temperature: '', context: 'earlier' },
	  reply: { content: [{ type: 'text', text: 'Hel' }, { type: 'text', text: 'lo' }] },
	  test: function(s, e, t, f) { var p = s.payload; var blnSys = (f.f === 'c/translate.xfrm') ? (p.system === undefined) : (p.system === 'Context:\nearlier'); return blnSys && p.temperature === undefined && p.messages.every(function(m) { return m.role !== 'system'; }) && t === 'Hello'; } },
	{ name: 'claude: a set temperature is still sent', cfg: { provider: 'claude', flavour: 'claude', model: 'm', endpoint: 'https://api.anthropic.com/v1/messages', temperature: '0.3' },
	  reply: { content: [{ type: 'text', text: 'ok' }] }, test: function(s) { return s.payload.temperature === 0.3; } },
	{ name: 'openai: api.openai.com gets max_completion_tokens, blank temperature left out', cfg: { provider: 'openai', flavour: 'chatgpt', model: 'gpt-6-luna', endpoint: 'https://api.openai.com/v1/chat/completions', temperature: '' },
	  reply: { choices: [{ message: { content: 'hi' } }] }, test: function(s, e, t) { return s.payload.max_completion_tokens === 2000 && s.payload.max_tokens === undefined && s.payload.temperature === undefined && t === 'hi'; } },
	{ name: 'ollama: max_tokens and temperature as before', cfg: { provider: 'ollama', flavour: 'chatgpt', model: 'llama3.2', endpoint: 'http://localhost:11434/v1/chat/completions', temperature: '0.7' },
	  reply: { choices: [{ message: { content: 'hi' } }] }, test: function(s) { return s.payload.max_tokens === 2000 && s.payload.max_completion_tokens === undefined && s.payload.temperature === 0.7; } },
	{ name: 'gemini: model setting goes into the endpoint, thinking parts skipped', cfg: { provider: 'gemini', flavour: 'gemini', model: 'gemini-3.8-flash', endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', temperature: '' },
	  reply: { candidates: [{ content: { parts: [{ text: 'thinking...', thought: true }, { text: 'Answer' }] } }] },
	  test: function(s, e, t) { return s.url === 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=KEY' && s.payload.generationConfig.temperature === undefined && s.payload.generationConfig.maxOutputTokens === 2000 && t === 'Answer'; } }
];

var arrJobs = [];
arrFiles.forEach(function(f) { arrCases.forEach(function(c) { arrJobs.push([f, c]); }); });
(function next() {
	var job = arrJobs.shift();
	if (!job) { console.log('\n' + intPass + ' passed, ' + intFail + ' failed'); process.exitCode = intFail ? 1 : 0; return; }
	run(job[0], job[1].cfg, job[1].reply, function(s, e, t) { check(job[1].test(s, e, t, job[0]), job[1].name + ' [' + job[0].f + ']', JSON.stringify({ sent: s, err: e, text: t })); next(); });
})();
