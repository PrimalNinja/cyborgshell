// CyborgShell terminal for Node.js ====================================================
// by PrimalNinja of Cyborg Unicorn Pty Ltd. Copyright 2025. All Rights Reserved.
//
// A pass-through terminal: stdin lines go to CyborgShell as typed at its prompt, its output comes
// back on stdout. Lines are passed on as they arrive, the shell being re-entrant like the page
// (commands can run side by side; a program waiting for input gets the next line). Interactive at
// a console; when stdin is a pipe (another program, a service on the Pi, a script) the terminal
// ends once stdin has ended and nothing is still waiting on the server.
//
//	node node/cyborgshell-terminal.js https://cyborgshell.com/
//	printf 'dir\nlanguages\n' | node node/cyborgshell-terminal.js http://localhost/cyborgshell/
//
// options: --state <dir>   cookies and localStorage (default ~/.cyborgshell-node/<host>)
//          --echo          show each typed line again in the output, as the page does
//          --no-startup    skip the startup text
//          --columns <n>   width for commands that format to it (default 80)
// ES5.

var g_readline = require('readline');
var g_stream = require('stream');
var g_csnode = require('./cyborgshell-node.js');

function getArguments(arrArgs_a)
{
	var objResult = { url : '', statedir : '', echo : false, startup : true, columns : 0, help : false };
	var intI = 0;

	for (intI = 0; intI < arrArgs_a.length; intI++)
	{
		if (arrArgs_a[intI] === '--state')
		{
			objResult.statedir = arrArgs_a[intI + 1] || '';
			intI++;
		}
		else if (arrArgs_a[intI] === '--columns')
		{
			objResult.columns = parseInt(arrArgs_a[intI + 1], 10) || 0;
			intI++;
		}
		else if (arrArgs_a[intI] === '--echo')
		{
			objResult.echo = true;
		}
		else if (arrArgs_a[intI] === '--no-startup')
		{
			objResult.startup = false;
		}
		else if ((arrArgs_a[intI] === '--help') || (arrArgs_a[intI] === '-h'))
		{
			objResult.help = true;
		}
		else if (objResult.url.length === 0)
		{
			objResult.url = arrArgs_a[intI];
		}
	}

	return objResult;
}

function main()
{
	var objArgs = getArguments(process.argv.slice(2));
	var blnInteractive = !!(process.stdin.isTTY && process.stdout.isTTY);
	var intIdleChecks = 0;
	var blnMuted = false;		// hides a password as it is typed
	var blnPasswordPrompt = false;	// the shell is asking for a password
	var objTerminal = null;
	var objReadline = null;
	var objOutput = null;
	var objOptions = null;

	if (objArgs.help || (objArgs.url.length === 0))
	{
		process.stdout.write('usage: node cyborgshell-terminal.js <cyborgshell url> [--state <dir>] [--echo] [--no-startup] [--columns <n>]\n');
		process.exitCode = (objArgs.help ? 0 : 2);
	}
	else
	{
		objOptions = { url : objArgs.url, echo : objArgs.echo, startup : objArgs.startup };
		if (objArgs.statedir.length > 0)
		{
			objOptions.statedir = objArgs.statedir;
		}
		if (objArgs.columns > 0)
		{
			objOptions.columns = objArgs.columns;
		}
		else if (blnInteractive && process.stdout.columns)
		{
			objOptions.columns = process.stdout.columns;
		}

		objTerminal = g_csnode.createTerminal(objOptions);

		// readline writes through this so a password can be hidden while typed
		objOutput = new g_stream.Writable(
		{
			write : function(byChunk_a, strEncoding_a, cbDone_a)
			{
				if (!blnMuted)
				{
					process.stdout.write(byChunk_a);
				}
				cbDone_a();
			}
		});

		objReadline = g_readline.createInterface({ input : process.stdin, output : objOutput, terminal : blnInteractive });

		// after stdin ends: finish once nothing has been in flight for a moment
		var finishWhenIdle = function()
		{
			if (objTerminal.isBusy())
			{
				intIdleChecks = 0;
			}
			else
			{
				intIdleChecks++;
			}

			if (intIdleChecks >= 5)
			{
				process.exit(0);
			}
			else
			{
				setTimeout(finishWhenIdle, 50);
			}
		};

		// the prompt is written before muting, so it shows while the password does not
		var prompt = function()
		{
			if (blnInteractive)
			{
				blnMuted = false;
				objReadline.setPrompt(blnPasswordPrompt ? 'Password: ' : '> ');
				objReadline.prompt();
				blnMuted = blnPasswordPrompt;
			}
		};

		objTerminal.on('output', function(strText_a)
		{
			if (blnInteractive)
			{
				g_readline.clearLine(process.stdout, 0);
				g_readline.cursorTo(process.stdout, 0);
			}
			process.stdout.write(strText_a + '\n');
		});

		objTerminal.on('clear', function()
		{
			if (blnInteractive)
			{
				process.stdout.write('\u001b[2J\u001b[H');
			}
		});

		objTerminal.on('ready', prompt);
		objTerminal.on('input', prompt);
		objTerminal.on('password', function(blnPassword_a)
		{
			blnPasswordPrompt = blnPassword_a;
			if (blnPassword_a)
			{
				prompt();
			}
			else
			{
				blnMuted = false;
			}
		});

		objTerminal.on('redirect', function(strURL_a)
		{
			process.stdout.write('(redirect: ' + strURL_a + ')\n');
		});

		objReadline.on('line', function(strLine_a)
		{
			if (blnMuted && blnInteractive)
			{
				process.stdout.write('\n');
			}
			objTerminal.input(strLine_a);
		});

		objReadline.on('close', function()
		{
			if (blnInteractive)
			{
				process.exit(0);
			}
			setTimeout(finishWhenIdle, 50);
		});
	}
}

main();
