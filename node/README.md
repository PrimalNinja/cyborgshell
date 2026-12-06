# CyborgShell for Node.js

Node.js can include CyborgShell's JavaScript and use it as a terminal: lines go in as typed at the
prompt, the shell's output comes out as plain text. No dependencies beyond Node.js.

    node node/cyborgshell-terminal.js <cyborgshell url> [--state <dir>] [--echo] [--no-startup] [--columns <n>]

    var objTerminal = require('./node/cyborgshell-node.js').createTerminal({ url : '<cyborgshell url>' });
    objTerminal.on('output', function(strText_a) { console.log(strText_a); });
    objTerminal.on('ready', function() { objTerminal.input('dir'); });

createTerminal options: url (required), statedir (cookies and localStorage, default
~/.cyborgshell-node/<host>), startup (default true), echo (default false), columns (default 80).

Terminal: input(line) at any time (re-entrant, as typing in the page: a program waiting for input
gets the line, otherwise it runs as a command); events output (text), ready, input (a program asks
for input), password (true / false), clear, redirect (url); isBusy(), isPasswordMode(), getShell(),
getStateDir().

Keep the state folder private, it holds the login. All terminals in one process share one server.
