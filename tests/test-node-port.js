// Node port tests: node/cyborgshell-node.js includes js/cyborgShell.js and drives it as a terminal,
// node/cyborgshell-terminal.js passes stdin/stdout through; both against the running test site
// usage: node test-node-port.js <base url> <repository dir>
// ES5

var g_fs = require('fs');
var g_os = require('os');
var g_path = require('path');
var g_http = require('http');
var g_child = require('child_process');

var g_strBaseURL = process.argv[2];
var g_strRootDir = process.argv[3];
var g_strStateDir = g_fs.mkdtempSync(g_path.join(g_os.tmpdir(), 'csnode-'));
var g_strTerminal = g_path.join(g_strRootDir, 'node', 'cyborgshell-terminal.js');
var g_strUser = 'nodetest' + Date.now();
var g_intPassed = 0;
var g_intFailed = 0;

function check(blnCondition_a, strName_a, strDetail_a)
{
	if (blnCondition_a)
	{
		g_intPassed++;
		console.log('  PASS  ' + strName_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strName_a);
		if (strDetail_a)
		{
			console.log('        ' + String(strDetail_a).split('\n').join('\n        '));
		}
	}
}

function runSteps(arrSteps_a, cbDone_a)
{
	var intI = 0;

	function next()
	{
		if (intI < arrSteps_a.length)
		{
			intI++;
			arrSteps_a[intI - 1](next);
		}
		else
		{
			cbDone_a();
		}
	}

	next();
}

// runs the pass-through terminal with stdin lines, returns its output
function runTerminal(arrLines_a, arrArgs_a)
{
	var objResult = g_child.spawnSync(process.execPath, [g_strTerminal, g_strBaseURL, '--state', g_strStateDir].concat(arrArgs_a || []),
		{ input : arrLines_a.join('\n') + '\n', encoding : 'utf8', timeout : 30000 });

	return { status : objResult.status, out : String(objResult.stdout || ''), err : String(objResult.stderr || '') };
}

// a terminal that collects output; waitFor(text) resolves on the next ready/input after text appears
function openTerminal(objCSNode_a, objOptions_a)
{
	var objResult = { lines : [], events : [], terminal : null, waiter : null };

	objResult.terminal = objCSNode_a.createTerminal(objOptions_a);
	objResult.terminal.on('output', function(strText_a)
	{
		objResult.lines.push(strText_a);
	});

	['ready', 'input', 'password', 'clear'].forEach(function(strEvent_a)
	{
		objResult.terminal.on(strEvent_a, function(varValue_a)
		{
			var fnWaiter = objResult.waiter;

			objResult.events.push(strEvent_a + ':' + varValue_a);
			if ((strEvent_a !== 'clear') && (varValue_a !== false) && fnWaiter)
			{
				objResult.waiter = null;
				fnWaiter(strEvent_a);
			}
		});
	});

	// sends a line, calls back with the output it produced once the shell waits again
	objResult.send = function(strLine_a, cb_a)
	{
		var intFrom = objResult.lines.length;
		var objTimer = setTimeout(function()
		{
			objResult.waiter = null;
			cb_a('(timeout)', 'timeout');
		}, 15000);

		// the next line is typed after the screen has updated, as a person would; typing inside the
		// shell's own call is re-entrant and goes to whatever is waiting (tested separately)
		objResult.waiter = function(strEvent_a)
		{
			clearTimeout(objTimer);
			setTimeout(function()
			{
				cb_a(objResult.lines.slice(intFrom).join('\n'), strEvent_a);
			}, 0);
		};
		objResult.terminal.input(strLine_a);
	};

	objResult.started = function(cb_a)
	{
		var objTimer = setTimeout(function()
		{
			cb_a('timeout');
		}, 15000);

		objResult.waiter = function(strEvent_a)
		{
			clearTimeout(objTimer);
			setTimeout(function()
			{
				cb_a(strEvent_a);
			}, 0);
		};
	};

	return objResult;
}

console.log('Node port (' + g_strBaseURL + ')');

// in a browser there is no module, so the files must still define their globals and nothing else
var objAPIModule = require(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.js'));
var fnShell = require(g_path.join(g_strRootDir, 'js', 'cyborgShell.js'));
check(typeof objAPIModule.cyborgShell_API === 'function' && typeof fnShell === 'function', 'js/cyborgShell.js and js/cyborgShell_API.js can be included with require()', typeof fnShell);

var objMinAPI = require(g_path.join(g_strRootDir, 'js', 'cyborgShell_API.min.js'));
var fnMinShell = require(g_path.join(g_strRootDir, 'js', 'cyborgShell.min.js'));
check(typeof objMinAPI.cyborgShell_API === 'function' && typeof fnMinShell === 'function', 'the .min.js builds can be included too', typeof fnMinShell);

var g_csnode = require(g_path.join(g_strRootDir, 'node', 'cyborgshell-node.js'));

check(g_csnode.htmlToText('a &lt;b&gt; &amp; &#x2329;x&#x232A; &quot;q&quot; &#39;s&#39;<br>line2\r\n') === 'a <b> & \u2329x\u232A "q" \'s\'\nline2', 'output HTML becomes plain text', JSON.stringify(g_csnode.htmlToText('a &lt;b&gt; &amp; &#x2329;x&#x232A; &quot;q&quot; &#39;s&#39;<br>line2\r\n')));
check(JSON.stringify(g_csnode.splitOutputLines('<div class="">one</div><div class="rtlo">two <div>inner</div> end</div>')) === JSON.stringify(['one', 'two <div>inner</div> end']), 'output lines with nested divs are split correctly', JSON.stringify(g_csnode.splitOutputLines('<div class="">one</div><div class="rtlo">two <div>inner</div> end</div>')));

var g_objTerm = openTerminal(g_csnode, { url : g_strBaseURL, statedir : g_strStateDir });
var g_objTerm2 = null;

runSteps([
	function(next)
	{
		g_objTerm.started(function(strEvent_a)
		{
			var strAll = g_objTerm.lines.join('\n');
			check(strEvent_a === 'ready' && strAll.indexOf('Local storage is available.') !== -1 && strAll.indexOf('Languages:') !== -1 && g_objTerm.lines[g_objTerm.lines.length - 1] === 'Ready', 'starts like the page: startup text, then Ready', strAll.slice(-300));
			next();
		});
	},
	function(next)
	{
		g_objTerm.send('languages', function(strOut_a)
		{
			check(strOut_a.indexOf('english') !== -1 && /Ready$/.test(strOut_a) && strOut_a.indexOf('languages\n') !== 0, 'a server command runs and its output comes back (typed line not echoed by default)', strOut_a);
			next();
		});
	},
	function(next)
	{
		g_objTerm.send('10 hello <from> node & co', function()
		{
			g_objTerm.send('save ' + g_strUser + '.txt', function(strSaved_a)
			{
				g_objTerm.send('new', function()
				{
					g_objTerm.send('load ' + g_strUser + '.txt', function()
					{
						g_objTerm.send('list', function(strOut_a)
						{
							check(strSaved_a.indexOf('File saved.') !== -1 && strOut_a.indexOf('10\thello <from> node & co') !== -1, 'line editor, save, new, load, list round trip (text with < > &)', strSaved_a + '\n' + strOut_a);
							next();
						});
					});
				});
			});
		});
	},
	function(next)
	{
		g_objTerm.send('register ' + g_strUser + ' Password123 tester', function(strOut_a)
		{
			check(strOut_a.indexOf("User '" + g_strUser + "' registered") !== -1, 'register', strOut_a);
			g_objTerm.events = [];
			g_objTerm.send('login ' + g_strUser, function(strPrompt_a, strEvent_a)
			{
				check(strEvent_a === 'password' && g_objTerm.terminal.isPasswordMode(), 'login without a password asks for one (password mode)', strEvent_a + ' ' + g_objTerm.events.join(','));
				g_objTerm.send('Password123', function(strLogin_a)
				{
					var objCookies = JSON.parse(g_fs.readFileSync(g_path.join(g_strStateDir, 'cookies.json'), 'utf8'));
					check(strLogin_a.indexOf("You are logged in as '" + g_strUser + "'.") !== -1 && strLogin_a.indexOf('Password123') === -1 && !g_objTerm.terminal.isPasswordMode(), 'the password logs in, is not shown, password mode ends', strLogin_a);
					check(typeof objCookies.csdevicekey === 'string' && objCookies.csdevicekey.length > 0 && typeof objCookies.PHPSESSID === 'string', 'the device key cookie and session are kept in the state folder', JSON.stringify(objCookies));
					next();
				});
			});
		});
	},
	function(next)
	{
		g_objTerm.send('10 api.input("", function(s) { api.print("you said " + s); api.stop(); });', function()
		{
			g_objTerm.send('run', function(strRun_a, strEvent_a)
			{
				check(strEvent_a === 'input', 'a program asking for input raises input', strEvent_a + ' ' + strRun_a);
				g_objTerm.send('hello there', function(strAnswer_a)
				{
					g_objTerm.send('username', function(strNext_a)
					{
						check(strAnswer_a.indexOf('you said hello there') !== -1 && strNext_a.indexOf(g_strUser) !== -1 && strNext_a.indexOf('you said') === -1, 'the answer goes to the program, the next line is a command again', strAnswer_a + '\n' + strNext_a);
						next();
					});
				});
			});
		});
	},
	function(next)
	{
		// re-entrant: lines sent back to back reach nested inputs of a running program
		g_objTerm.send('10 api.input("", function(a) { api.input("", function(b) { api.print("got " + a + "+" + b); api.stop(); }); });', function()
		{
			g_objTerm.send('run', function(strRun_a, strEvent_a)
			{
				var intFrom = g_objTerm.lines.length;
				g_objTerm.terminal.input('first');
				g_objTerm.terminal.input('second');
				setTimeout(function()
				{
					var strOut = g_objTerm.lines.slice(intFrom).join('\n');
					check(strEvent_a === 'input' && strOut.indexOf('got first+second') !== -1, 'lines sent back to back reach a program\'s nested inputs', strOut);
					next();
				}, 300);
			});
		});
	},
	function(next)
	{
		// re-entrant: when the program asks again from inside its own callback, a line typed right
		// there (inside the shell's call) goes to that nested input
		var intFrom = 0;
		var blnArmed = false;
		g_objTerm.terminal.on('input', function()
		{
			if (blnArmed)
			{
				blnArmed = false;
				g_objTerm.terminal.input('typed inside');
			}
		});
		g_objTerm.send('10 api.input("", function(a) { api.print("step one"); api.input("", function(b) { api.print("then " + b); api.stop(); }); });', function()
		{
			g_objTerm.send('run', function()
			{
				intFrom = g_objTerm.lines.length;
				blnArmed = true;
				g_objTerm.terminal.input('go');
				setTimeout(function()
				{
					var strOut = g_objTerm.lines.slice(intFrom).join('\n');
					check(strOut === 'step one\nthen typed inside\nReady', 'a line typed inside the program\'s callback goes to its nested input', strOut);
					next();
				}, 300);
			});
		});
	},
	function(next)
	{
		// multitasking: commands sent without waiting run side by side
		var intFrom = g_objTerm.lines.length;
		var intReady = 0;
		var fnReady = function()
		{
			intReady++;
		};
		g_objTerm.terminal.on('ready', fnReady);
		g_objTerm.terminal.input('languages');
		g_objTerm.terminal.input('username');
		g_objTerm.terminal.input('spaces');
		setTimeout(function()
		{
			var strOut = g_objTerm.lines.slice(intFrom).join('\n');
			check(strOut.indexOf('english') !== -1 && strOut.indexOf(g_strUser) !== -1 && strOut.indexOf('home') !== -1 && intReady >= 3, 'commands sent without waiting all run (side by side)', intReady + ' ready\n' + strOut);
			next();
		}, 1500);
	},
	function(next)
	{
		// a second terminal in the same process is like a second tab: same login
		g_objTerm2 = openTerminal(g_csnode, { url : g_strBaseURL, statedir : g_strStateDir, startup : false, echo : true });
		g_objTerm2.started(function()
		{
			g_objTerm2.send('username', function(strOut_a)
			{
				check(strOut_a.indexOf('username\n') === 0 && strOut_a.indexOf(g_strUser) !== -1, 'a second terminal shares the login, echo option shows the typed line', strOut_a);
				next();
			});
		});
	},
	function(next)
	{
		var strError = '';
		try
		{
			g_csnode.createTerminal({ url : 'http://example.invalid/' });
		}
		catch (objException_a)
		{
			strError = objException_a.message;
		}
		check(strError.indexOf('one server per process') !== -1, 'a different server in the same process is refused', strError);
		next();
	},
	function(next)
	{
		// AI providers called by transformers must never see CyborgShell's cookies
		var strCookie = 'unset';
		var objServer = g_http.createServer(function(objRequest_a, objResponse_a)
		{
			strCookie = objRequest_a.headers.cookie || '';
			objResponse_a.setHeader('Content-Type', 'application/json');
			objResponse_a.end('{"ok":true}');
		});
		objServer.listen(0, '127.0.0.1', function()
		{
			global.$.ajax({ url : 'http://127.0.0.1:' + objServer.address().port + '/v1/chat', type : 'POST', data : '{}', contentType : 'application/json' }).done(function(objData_a)
			{
				check(strCookie === '' && objData_a.ok === true, 'requests to other hosts carry no CyborgShell cookies', 'cookie sent: ' + strCookie);
				objServer.close();
				next();
			}).fail(function(objXHR_a, strStatus_a)
			{
				check(false, 'requests to other hosts carry no CyborgShell cookies', strStatus_a);
				objServer.close();
				next();
			});
		});
	},
	function(next)
	{
		var objRun = runTerminal(['username', 'cd'], ['--no-startup']);
		check(objRun.status === 0 && objRun.out.indexOf("You are logged in as '" + g_strUser + "'.") !== -1 && objRun.out.indexOf('\n' + g_strUser + '\n') !== -1 && objRun.out.indexOf('\nhome\n') !== -1, 'pass-through terminal: lines passed straight on, logged in from the saved cookies, ends with stdin', objRun.out + objRun.err);
		next();
	},
	function(next)
	{
		var strCookies = g_path.join(g_strStateDir, 'cookies.json');
		var objCookies = JSON.parse(g_fs.readFileSync(strCookies, 'utf8'));
		var objScript = '';
		var objRun = null;

		// an expired session: the terminal's start-up validatecookie logs back in from csdevicekey
		delete objCookies.PHPSESSID;
		g_fs.writeFileSync(strCookies, JSON.stringify(objCookies));
		objScript = "var t = require(" + JSON.stringify(g_path.join(g_strRootDir, 'node', 'cyborgshell-node.js')) + ").createTerminal({ url : " + JSON.stringify(g_strBaseURL) + ", statedir : " + JSON.stringify(g_strStateDir) + ", startup : false });" +
			"var blnAsked = false; t.on('output', function(s) { console.log(s); });" +
			"t.on('ready', function() { if (!blnAsked) { blnAsked = true; t.input('username'); } else { process.exit(0); } });";
		objRun = g_child.spawnSync(process.execPath, ['-e', objScript], { encoding : 'utf8', timeout : 30000 });
		check(objRun.status === 0 && String(objRun.stdout).indexOf("You are logged in as '" + g_strUser + "'.") !== -1 && String(objRun.stdout).indexOf('\n' + g_strUser + '\nReady') !== -1, 'an expired session is logged in again by the start-up validatecookie', String(objRun.stdout) + String(objRun.stderr));
		next();
	},
	function(next)
	{
		var objRun = runTerminal(['login ' + g_strUser, 'Password123'], ['--no-startup']);
		check(objRun.status === 0 && objRun.out.indexOf("You are logged in as '" + g_strUser + "'.\nReady") !== -1 && objRun.out.indexOf('Password123') === -1, 'pass-through terminal: a piped password answers the prompt and is not shown', objRun.out + objRun.err);
		next();
	},
	function(next)
	{
		var objRun = g_child.spawnSync(process.execPath, [g_strTerminal], { encoding : 'utf8' });
		check(objRun.status === 2 && String(objRun.stdout).indexOf('usage:') === 0, 'pass-through terminal: usage without a url', String(objRun.stdout));
		next();
	}
], function()
{
	console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
	process.exitCode = (g_intFailed > 0) ? 1 : 0;
	setTimeout(function()
	{
		process.exit(process.exitCode);
	}, 100);
});
