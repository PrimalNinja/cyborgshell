// throttle tests: AI calls through api.ajax run at most "maxparallel" at once (default 4), queued in order,
// while the shell's own requests (load, save, commands) are not held up behind them
// usage: node test-throttle.js <base url> <repository dir>
// ES5

var g_http = require('http');
var g_os = require('os');
var g_fs = require('fs');
var g_path = require('path');

var g_strBaseURL = process.argv[2];
var g_strRootDir = process.argv[3];
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a) { g_intPassed++; console.log('  PASS  ' + strName_a); }
	else { g_intFailed++; console.log('  FAIL  ' + strName_a + '\n        ' + strDetail_a); }
}

// a pretend AI provider: holds each request open for a while, counts how many are open at once
var objProvider = { open: 0, maxOpen: 0, order: [], started: [], holdMs: 300 };
var objServer = g_http.createServer(function(objRequest_a, objResponse_a)
{
	var strBody = '';
	objRequest_a.on('data', function(str_a) { strBody += str_a; });
	objRequest_a.on('end', function()
	{
		var objIn = JSON.parse(strBody || '{}');
		objProvider.open++;
		objProvider.maxOpen = Math.max(objProvider.maxOpen, objProvider.open);
		objProvider.order.push(objIn.n);
		setTimeout(function()
		{
			objProvider.open--;
			objResponse_a.statusCode = (objIn.fail ? 500 : 200);
			objResponse_a.setHeader('Content-Type', 'application/json');
			objResponse_a.end(JSON.stringify({ n: objIn.n }));
		}, objProvider.holdMs);
	});
});

function runBatch(objShell_a, intCount_a, fnFail_a, cb_a)
{
	var objAPI = new global.cyborgShell_API({ console: objShell_a });
	var intDone = 0;
	var arrDone = [];
	var arrFailed = [];
	var intI = 0;

	objProvider.open = 0;
	objProvider.maxOpen = 0;
	objProvider.order = [];
	objProvider.started = [];

	for (intI = 0; intI < intCount_a; intI++)
	{
		// CLAUDE FUCKUP NEXT LINE: a self-running function
		(function(intN_a)
		{
			objAPI.ajax({ url: 'http://127.0.0.1:' + objServer.address().port + '/v1/chat', type: 'POST', contentType: 'application/json', dataType: 'json',
				data: JSON.stringify({ n: intN_a, fail: fnFail_a(intN_a) }) })
			.done(function(objData_a) { arrDone.push(objData_a.n); })
			.fail(function() { arrFailed.push(intN_a); })
			.always(function() { intDone++; if (intDone === intCount_a) { cb_a(arrDone, arrFailed); } });
		})(intI);
	}
}

console.log('Throttle');

objServer.listen(0, '127.0.0.1', function()
{
	var objCSNode = require(g_path.join(g_strRootDir, 'node', 'cyborgshell-node.js'));
	var strState = g_fs.mkdtempSync(g_path.join(g_os.tmpdir(), 'csthrottle-'));
	var objTerminal = objCSNode.createTerminal({ url: g_strBaseURL, statedir: strState, startup: false });
	var arrLines = [];

	objTerminal.on('output', function(strText_a) { arrLines.push(strText_a); });

	setTimeout(function()
	{
		var objShell = objTerminal.getShell();
		var fnAjax = global.$.ajax;
		global.$.ajax = function(objOptions_a)
		{
			var objIn = JSON.parse(objOptions_a.data || '{}');
			if (objIn.n !== undefined)
			{
				objProvider.started.push(objIn.n);
			}
			return fnAjax(objOptions_a);
		};
		var objAPI = new global.cyborgShell_API({ console: objShell });

		check(typeof objAPI.ajax === 'function' && typeof objShell.ajax === 'function', 'api.ajax is there for programs', typeof objAPI.ajax);

		runBatch(objShell, 10, function() { return false; }, function(arrDone_a, arrFailed_a)
		{
			check(objProvider.maxOpen === 4, 'default: at most 4 AI calls at once', 'max at once: ' + objProvider.maxOpen);
			check(arrDone_a.length === 10 && arrFailed_a.length === 0, 'all 10 queued calls complete', arrDone_a.length + ' done, ' + arrFailed_a.length + ' failed');
			check(objProvider.started.join(',') === '0,1,2,3,4,5,6,7,8,9', 'the queue starts them in the order they were made', objProvider.started.join(','));

			objShell.saveLocalData('maxparallel', '2', function()
			{
				runBatch(objShell, 6, function(intN_a) { return (intN_a === 1 || intN_a === 4); }, function(arrDone_a, arrFailed_a)
				{
					check(objProvider.maxOpen === 2, 'maxparallel 2: at most 2 at once', 'max at once: ' + objProvider.maxOpen);
					check(arrDone_a.length === 4 && arrFailed_a.sort().join(',') === '1,4', 'failed calls report failure and free their slot, the rest carry on', 'done ' + arrDone_a.length + ', failed ' + arrFailed_a.join(','));

					// the shell's own requests do not wait behind queued AI calls
					objShell.saveLocalData('maxparallel', '1', function()
					{
						var intStart = 0;
						objProvider.holdMs = 1500;
						runBatch(objShell, 3, function() { return false; }, function()
						{
							objServer.close();
							console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
							process.exitCode = (g_intFailed > 0) ? 1 : 0;
							setTimeout(function() { process.exit(process.exitCode); }, 100);
						});
						intStart = Date.now();
						objTerminal.on('ready', function()
						{
							var intTook = Date.now() - intStart;
							if (intStart > 0)
							{
								check(intTook < 1500 && arrLines.join('\n').indexOf('english') !== -1, 'with AI calls queued (4.5s of work), a shell command still answers straight away', 'took ' + intTook + 'ms');
								intStart = 0;
							}
						});
						objTerminal.input('languages');
					});
				});
			});
		});
	}, 1000);
});
