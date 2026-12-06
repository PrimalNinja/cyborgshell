# CyborgShell Release Notes

**RELEASE CANDIDATE 13**

## 6th December 2026

### Fixes
- The status line at the bottom of the terminal sits under its rule again (the title bar had lost its padding)
- The scripts pass JavaScript Lint again: a branch that is meant to be empty calls doNothing()

### Sealed Connection
- The sealed connection's exchanges are settable: how many (exchanges, 1 to 256) and in a group of what size (groupbytes: 32 to 512 bytes) in system/jsconnect.json
- As shipped: 64 exchanges, each in a 256-bit group (exchanges 64, groupbytes 32)

### ZOSCII
- Decoders never refuse: every address is used as read and wraps round the ROM
- Whether a decode is right is the scheme's integrity step's job, not the decoder's

## 4th December 2026

### Without Bootstrap and jQuery UI
- The page no longer loads Bootstrap, jQuery UI or its rotatable
- css/cyborgBootstrap.css and js/cyborgUI.js (with css/cyborgUI.css) take their place under the same class and call names
- jQuery itself stays

## 3rd December 2026

### Assets Through The Entry Point
- The page the server gives is a stub; scripts, style sheets and the body are fetched by name from index.php
- The list is system/assets.json (stages: connect, page, ondemand)
- New commands:

```bash
fetchassets - Lists the page's assets
fetchasset <name> - Fetches one asset
```

### Delivery And Bundles
- ASSETDELIVERY in inc-env.php: SEALED, PLAIN or STATIC
- BUNDLED in inc-env.php: TRUE serves js/bundle.js, 3p/bundle3p.js and css/bundle.css (system/assets-bundled.json)
- An asset marked "cache": true is kept while the page is open and not asked for twice

### Switches
- The on / off switches are now in inc-env.php: JSCONNECT, JSCONNECTREQUIRED, KEYLOGIN, ASSETDELIVERY, BUNDLED
- The JSON files in system/ keep only details and lists

### User Data Folder
- New u: volume: home-data/<user>, beside home, for what applications keep for the logged-in user
- Works with load, save, del, dir and filelist for one command, like c: and d:

```bash
load u:youtube-library.json
```

### Toolbars
- A toolbar is one row; the buttons that do not fit go under a More button
- api.toolbarFit(formID) fits every toolbar in a form

## 30th November 2026

### Sealed Connection (jsconnect)
- JSCONNECT in inc-env.php: the page exchanges keys, then every command and reply is sealed under a session ROM
- JSCONNECTREQUIRED refuses any request that is not sealed
- The spec is docs/JSCONNECT.md

### Key Login
- KEYLOGIN in inc-env.php: a gated site's members log in with two pictures of their own in place of a password
- The server is sent only a signature; the pictures never leave the browser
- New commands: keyregister, keylogin, keyverify
- The description is docs/KEYLOGIN.md

## 29th November 2026

### Locking A Site Down
- system/lockdown.json narrows a hosted shell without touching the code
- commands - the only commands anyone but a maintainer may run
- autorun - every login runs it
- gate - a login / sign-up panel over the terminal until logged in
- terms - a terms file shown at sign-up; the terms command shows it

### Application Server Side
- An installed application may have a server side of its own (<key>/app.php)
- New command:

```bash
app <key> <operation> [p3] [r]
```

## 24th November 2026

### Single Login Across Related Sites (ZWT)
- A login on one CyborgShell site is a login on every related site, with no third party
- logout revokes it everywhere
- Setup is system/zwt/zwt.json (docs/zwt.json.example)
- New commands:

```bash
sites - Lists the related sites, numbered
sites <n> - Goes to that site, logged in
```

## November 2026

### Google Drive Space
- Google Drive as the current space: dir, load, save, type, era, rename and run work on My Drive/CyborgShell
- Sign-in is Google's own in the browser; set GOOGLE_CLIENT_ID in inc-env.php

```bash
space google
cd google
```

## 28th November 2025

### Langues:
- Added support for the 3 Nigerian languages: Hausa, Igbo and Yoruba.

## 27th October 2025

### Documentation
- Online documentation now available at [https://cyborgshell.com/docs](https://cyborgshell.com/docs)

### ChatGPT Enhancements
New train command for loading session data into new sessions with support for mixing previous sessions and files:

```bash
train transport: cars.txt,trucks.txt
train mammals: cats.txt,dogs.txt
train insects: ants.txt,bugs.txt
train creatures: mammals:,insects:
```

### Multiple Source Files
Transformers now support multiple input files:
```bash
link 3 1,2 <transformer>
```
**Note:** No spaces allowed in file number lists

### New Transformers

- **csvmerge.xfrm** - Appends multiple CSV files with same structure
- **jsonmerge.xfrm** - Merges one or more JSON files
- **filediff.xfrm** - Outputs differences between 2 source files
- **filejoin.xfrm** - Joins multiple files (similar to passthrough)
- **filestats.xfrm** - Outputs statistics of multiple input files
- **session.xfrm** - Allows session commands (load, save, train) in transformer chains
- **template.xfrm** - Populates template with JSON values using `{{key}}` syntax
  ```bash
  link 4 1,2,3 template  # file 1=template, files 2,3=JSON data
  ```
- **trigger.xfrm** - Returns 'GO' to trigger downstream files
  ```bash
  link 1 5 trigger  # triggers file 1 after file 5 is dirty
  ```

## 20th October 2025

### Service Management
Switch AI services on the fly from within ChatGPT and RPGGPT:

```bash
services                    # Lists configured services
service <servicename>       # Changes to specified service (claude, gemini, ollama, openai)
```

## 18th August 2025

### Provider Configuration
- Transformers can run in parallel or sequential mode (for provider rate limits)
- New mandatory provider parameter for chatgpt and translate transformers
- Use `%PROVIDER%` placeholder for configured provider
- Session selection added to chatgpt commandline

Examples:
```bash
link 2 1 chatgpt %PROVIDER% all provided text is a prompt
link 2 1 chatgpt openai all provided text is a prompt
link 2 1 chatgpt %PROVIDER% maths: all provided text is a prompt
link 2 1 chatgpt openai maths: all provided text is a prompt
```

## 29th July 2025

### File Drop Events
Link transformers to file drop events for batch processing:

```bash
link drop <transformer> [<args>]
```

**Use cases:**
```bash
link drop ocr
link drop chatgpt %PROVIDER% analyse the code and list bugs
link drop chatgpt %PROVIDER% document functions with comments
```
💡 **Tip:** Use `saveall` after dropping files

### New Transformers

**speak.xfrm** - Text-to-speech with accent support

Example translator chain:
```bash
link 2 1 translate %PROVIDER% japanese
link 3 1 speak accent:ja-jp
```

## 28th July 2025

### Spaces
- New public demo space created
- Files moved from public area to demo space

## 27th July 2025

### Configuration
- New **csconfig** utility for handler/provider/service configuration

### New Transformers
- **ocr.xfrm** - OCR for PDFs and images
- **blocker.xfrm** - Returns nothing if no input
- **passthrough.xfrm** - Returns all input unchanged

## 26th July 2025

### API Key Storage
Store API keys securely in local storage:

```bash
config save <identifier> <value>
config delete <identifier>
```

**Provider Configuration Examples:**
```bash
config save openai-apikey <APIKEY>
config save openai-endpoint https://api.openai.com/v1/chat/completions
config save openai-model gpt-4o-mini

config save ollama-endpoint http://localhost:11434/v1/chat/completions
config save ollama-model llama3.2:latest
```

**Provider Selection:**
```bash
config save chatgpt-provider ollama
config save translate-provider ollama
config save ai-provider ollama
config save ai-handler chatgpt
```

### Local Space
- New `local` space for configuration files
- Access with `cd local` and `dir` commands
- Switch back with `cd home` or `cd public`

### AI Handler
- Use `!` prefix for AI commands (e.g., `!what is the meaning of life?`)
- Enter `!` alone for help with session management
- Multiple sessions supported with load, save, clear commands
- Sessions saved in currently selected space

## 25th July 2025

### Core Features
- Run JS files by typing filename (e.g., type `bm` to run `bm.js`)
- Transient programs load into file space 0
- Command-line history with up/down arrow navigation
- Dynamic real-time transformers for linked files
- Transformers loaded as editable files
- Project save/load system for files and links
- ChatGPT integration via `chatgpt.js`

### AI Transformers

#### chatgpt.xfrm
AI processing with session management

**Commands:**
- `AI IGNORE` - Prevents AI processing
- `AI SESSION CLEAR [<sessionname>]` - Clears session memory
- `AI SESSION START <sessionname>` - Begins session block
- `AI SESSION END <sessionname>` - Ends session block
- `AI PROMPT <sessionname> <prompt>` - Creates AI prompt block
- `AI PROMPT END <sessionname>` - Ends prompt block

#### translate.xfrm
Language translation transformer

#### null.xfrm
Returns nothing

### Enhanced Commands

```bash
file <filenumber>                                          # Creates files up to specified number
linkto <sourcefilenumber> <plugin> <arguments>
link <targetfilenumber> <sourcefilenumber> <plugin> <arguments>
newfile [<filename>]                                       # Creates file without switching to it
touch <filenumber>                                         # Manually triggers transformers
project <projectname>                                      # Creates project
project load <projectname>                                 # Loads project
project save <projectname>                                 # Saves project
```

**Examples:**
- Type `ai-example1.txt` or `ai-example2.txt` for transformer chain examples

## 16th June 2025

### Authentication
- Login with hidden password entry
- Command: `login yourusername`

## 15th June 2025

### File Type Support
- MIME type support for text and non-text files
- OCR support for images and PDFs
- OCR creates new files with extracted text
- Type `ocr` after loading file via drag-and-drop

## 9th March 2025

### File Operations
- Drag and drop files from computer
- Paste text into line editor
- Auto-numbering for pasted text (preserves existing line numbers)
- File listing shows dirty files (marked with `D`)
- `saveall` command saves all named files

### Programming API

```javascript
api.input()  // Get user input

// Example:
api.cls();
api.print('enter your name:');
api.input("", function(str_a) {
    api.print('hello ' + str_a);
    api.stop();
});
```

## Security Notes

⚠️ **Important Security Guidelines:**
- **DO NOT** put API keys directly in transformer code
- Fetch API keys from local storage instead
- Consider using local Ollama installation for full security control
- Only run trusted programs to protect API keys
- Permission prompting system coming soon

---

**CyborgShell** - AI-Agent-First Collaboration/Orchestration/JavaScript Development Environment
## Google Drive space (November 2026)

`space google` (or `cd google`) makes Google Drive the current space: `dir`, `load`, `save`, `type`, `era`, `rename`
and `run` work on the `My Drive/CyborgShell` folder of the signed-in account, through the Drive API from the
browser (scope `drive.file`: only files the shell created are visible). Listings are formatted by the server
(`dirformat`) so they follow the current language, right-to-left included.

Sign-in is Google's token client in the browser (`accounts.google.com/gsi/client`, loaded on first use): the
token comes straight from Google, there is no redirect page, no server exchange and no client secret. Setup, once
per server: a Web application OAuth client in Google Auth Platform (Clients) with the site's origin under
*Authorized JavaScript origins* (no redirect URI needed); the app published on the Audience page (home page and
privacy links required - `policy.php` serves the shell's own `help privacy` / `help terms` texts for that); and
the client id as `GOOGLE_CLIENT_ID` in `inc-env.php` (`inc-jsconfig.php` serves it to the page as a JavaScript
include). Notes: `_resources/google/oauth.txt`.

## Single login across related sites - ZWT (November 2026)

A login on one CyborgShell site is a login on every related site, with no third party: the sites are peers that
tell each other. The token is a ZWT (ZOSCII Web Token, bare same-party form - see the ZWT spec): a session id and a
little JSON put through a scheme (rolling hash, microBRICS, BRICS over ROM files the sites share), kept in the
browser's localStorage for the site, never a cookie, never sent on its own. `inc-zwt.php` holds it; `inc-zoscii.php`
is the port of the UNINTELLIGENCE codecs it needs (wire-compatible with the nuget, checked both ways).

- `login` mints a token (the session on this site, fanned to the peers with the account record) and the page keeps
  it; `logout` revokes it everywhere; `register` fans the account out when the site is set to (`registerfanout`),
  the user key kept, a taken name refused (first wins).
- `sites` lists the related sites, numbered; `sites <n>` answers `RESULT_REDIRECT` with the link the server built,
  the login in its fragment (`#zwt=...`), and the page goes there as with any redirect. The landing page takes the
  token off its own address, drops it, and `zwtlogin` logs the user in there with that site's own device key - the
  greeting is the one from `validatecookie`, as after a login. The page never composes anything with the token: it
  stores it, sends it with each request, and acts on the response's `result` and `actions` like every other reply. A site that missed a fan-out asks the peers
  (`askpeers`) and accepts what one of them answers. A session for a user the site lacks makes the account from the
  record; one for a name the site already holds under another key maps to the local account.
- Hub and spokes (`hub` in the config: the hub is the site whose `hub` is itself, a spoke any other site that names
  it; no `hub` = every site logs in for itself as above). A spoke never logs in or registers locally (`login` and
  `register` answer `ERR_ZWTHUBONLY` naming the hub): a browser at a spoke with no token, or one the spoke refuses,
  or whose device cookie stops validating (logged out elsewhere), is sent to the hub with `#zwtfor=<its own address>`
  - once per browser session (sessionStorage `cyborgshell-zwtasked`), a second refusal stays and says so rather
  than bouncing for ever. The hub answers with `<spoke>#zwt=<token>` when it holds a login, else shows its own login
  with the spoke remembered (sessionStorage `cyborgshell-zwtreturn`) and goes back after it. A device key made by
  a login (at the hub) or by `zwtlogin` (at a spoke) is tagged with the session guid, so a logout anywhere removes
  every device key that session made: logged out everywhere, not only where the token was. The page config carries
  `zwthub` and `zwtrole` (`hub` / `spoke` / empty). Spokes can be copies of one site behind a balancer when they share
  the sessions folder, or peers in their own right - the hub does not care.
- `zwtpeer` is the wire between sites: the whole JSON message sealed under the intersite scheme, base64, in
  `content`, posted with curl (server to server only - the curl extension is required); a peer that cannot decode
  it drops it and says nothing (no oracle).

Setup, per site: `system/zwt/zwt.json` (absent = the feature is off; `docs/zwt.json.example` shows it) with the
site's own URL, the list of all related sites, the hub (optional), the two schemes as Saturn publishes them (`SCHEMEDETAILS__GUID`,
`SCHEMEDETAILS__NAME`, `STEPS[{ ENCODING, ROMS, POSITIONS, TANGO, INTEGRITY }]` (POSITIONS: where in its key file each ROM starts, 0 to 100 - `docs/KEYLOGIN.md`); the token scheme's last step BRICS) and the
ROM files under `system/zwt/roms/`. Sessions are one file per guid in `system/zwt/sessions/`. The same ROMs and
schemes on every related site; the intersite scheme never leaves the servers. Help: `help account` (sites).
Tests: `tests/test-zwt.php` (three sites in-process, 38 checks), `tests/test-zwt-sites.php` (a hub and a spoke, two
servers over HTTP, 18), `tests/test-zwt.js` (the page side, 27).

## Locking a site down - configuration, not a fork (November 2026)

`system/lockdown.json` (absent = nothing locked; `docs/lockdown.json.example`; `inc-lockdown.php`) narrows a hosted
shell to what a site wants without touching the code: `commands` (the only commands anyone but a maintainer in
`READONLY_MAINTAINERS` may run - the rest answer ERR_COMMANDLOCKED; a maintainer is never bound, so the site is looked
after from its own terminal), `autorun` (every login runs it, the browser's own autorun setting is not consulted),
`gate` (the page shows a login / sign-up panel over the terminal until logged in, driving the login and register
commands), `terms` (a file under the data root shown at sign-up; `terms` shows it with its version, the text's md5;
`register` is refused unless the request's metadata `terms` quotes that version, and the account records it), and
`desktop` for the desktop (`tiles`: the desktop's own tiles that stay - installed applications always do; `table`:
false = no Table Setup; `terminal`: false = no Terminal; `open`: installed applications' tiles opened as the desktop
comes up; `settings`: desktop settings defaults such as a background image). The page gets it all in
`g_objCyborgShellConfig.lockdown`.

An installed application may have a server side of its own: `app <key> <operation> [p3] [r]` runs
`<key>Command($op, $p3, $r, $content)` from `<key>/app.php` in the application space (`cmdApp`); the reply is the
shell's shape. The page reaches it with `api.serverCommand(commandLine, content, cb)` (also on the desktop's api). The
Forum (the cyborgforums product: a copy of this shell with `forum/` at its root) is the first use of both: its boards,
posts, messages and attachments are its own app.php; the site is a locked shell with the Forum window opened at the start.

Messages: ERR_COMMANDLOCKED, ERR_TERMSREQUIRED, MSG_TERMSNONE in all 31 languages; help general (terms, app). Tests:
`tests/test-lockdown.php` (14); the Forum's tests cover the gate and the launcher under the lockdown end to end.

## jsconnect - the sealed connection (November 2026)

`JSCONNECT` in `inc-env.php` (its details in `system/jsconnect.json`, `docs/jsconnect.json.example`; the spec is `docs/JSCONNECT.md`) makes the page's
traffic private end to end whatever carries it: the page runs a Diffie-Hellman handshake in trits (`js/trits.js`;
as shipped 64 exchanges, each in a 256-bit group - `exchanges` and `groupbytes` in `system/jsconnect.json` say how many
and how large, up to the 4096-bit group of RFC 3526), interleaves the shared secrets into a micro ROM, receives a 128 KB session
ROM under microBRICS (`js/zoscii.js`, the codecs of `inc-zoscii.php` on the page), and from then on every request is
the command `s` carrying BRICS of the real request under that ROM and every reply comes back the same way
(`js/jsconnect.js`, `inc-jsconnect.php`, `inc-trits.php` - gmp, else bcmath, else trits in PHP). `JSCONNECTREQUIRED` refuses any
plain POST but the handshake. The page shows "Securing the connection..." for a few seconds on its first load; every
load of the page handshakes (the session is in the page's memory only, never in the browser's storage). Message ERR_JSCONNECT in all 31 languages. Tests: `tests/test-jsconnect.js` (36,
the page's scripts against a live server with the wire checked for plaintext), `tests/test-trits.php` (8).

## The key login - a signature in place of a password (November 2026)

`KEYLOGIN` in `inc-env.php` (its details in `system/keylogin.json`, `docs/keylogin.json.example`; the description is `docs/KEYLOGIN.md`) changes a
gated site's login: the gate takes two pictures of the member's own, which open the login the browser keeps under
them (`js/lss.js`: rolling hash + microBRICS + BRICS), and the server is sent only the signature kept with it -
`keyregister`, `keylogin`, `keyverify` (`inc-keylogin.php`). Signatures are kept and checked through a key store of
two functions, `keystoreStore` and `keystoreVerify` (`inc-keystore.php`), for now a stub on the same server and later
the key validation server. `passwordlogin` leaves the `login` command for accounts that have a password; `register`
by password is refused while the key login is on. What a login grants is now `cmdLoginGrant`, shared by both ways in.
Messages ERR_KEYINVALID, ERR_KEYSIGNATURE, MSG_KEYREGISTERED in all 31 languages. Tests: `tests/test-keylogin.js` (76).

## Assets through the entry point (December 2026)

The page the server gives is a stub: one line of plain text ("Securing connection...") and a few lines of script.
Everything else the page is made of - scripts, style sheets, the body's markup - is fetched from `index.php`, the
same single entry point the commands use, by name. Nothing is loaded by address.

- `system/assets.json` (`docs/assets.json.example`): the list, in page order. Each entry: `name` (a logical name, may
  look like a path), `file` (where it really is: a file under the install - `{release}` and `{min}` are filled in - or
  a `.php` page whose output is the asset), `type` (`js`, `css`, `html`, `image`), `stage`, and optionally `when`
  (`jsconnect`, `keylogin`: listed only when the site has that on). The page never sees `file`.
- Stages: `connect` is fetched in the clear before there is a session (config.js, `js/assets.js`, and the sealed
  connection's own scripts - served as the readable source, never minified, so anyone can see what is happening);
  `page` is fetched after it, sealed where the site seals, and put in the page in order; `ondemand` is fetched when
  something asks for it.
- Commands: `fetchassets` (the list: name, type, stage, and whether the site seals) and `fetchasset <name>` (one
  asset; metadata `type` and `encoding`). Where `JSCONNECTREQUIRED` is `TRUE`, only the connect stage is served in the clear.
  A name the list does not have is refused - a path is not a name.
- The stub's line changes to "Fetching assets... n/m name" and goes when the page is complete.
- A style sheet's `url(...)` files are carried inside it (data URIs). A script a form asks jQuery for by address
  (`js/formRenderer.js`) is fetched by name when the list has it (`assetsTransport` in `js/assets.js`). A desktop
  background the list has is fetched the same way.
- Still by address: `childtab.php` (its own page), the pdf / tesseract worker files in `3p`, the Google sign-in
  library, pictures and attachments a page shows with a plain address, and a background picture the list does not have.
- Once a site runs this way the `js`, `css` and `3p` folders need not be served to browsers at all.
- Cost: nothing is cached by the browser, so every page load fetches about 1.1 MB again; sealed, the server spends
  about 3.5 to 4 seconds encoding it (measured here), on top of the exchange. One bundle of script and one of style is
  the later step.
- The cache is opt-in and for the site's own assets only: an entry marked `"cache": true` is kept while the page is
  open and not asked for twice (never a `.php` page's output, even when marked). The on-demand scripts ship marked.
  HTML is kept once, pristine, in a hidden div (`#ge-assetcache`, one child per name); `assetInstance(name, container,
  cb)` puts a copy of it in the caller's container under a new GUID and answers the GUID - one cached form, any number
  of instances, addressed by class under the GUID. Scripts, style sheets and pictures are kept in memory. A reload
  starts empty. A user's program or data is not an asset, never goes through here, and is never kept.
- Bundles: `_resources/tools/bundle.bat`, run after `obfuscateminify-runme.bat`, concatenates the page's files (the way
  AWAF's createbundles does: `inc-deletebundle.bat`, `inc-appendbundle.bat`) into `js/bundle.js` (in-house script as
  written), `js/bundle.min.js` (the same minified - `MINIFIED` in `inc-env.php` still chooses), `3p/bundle3p.js`
  (third-party script: jQuery) and `css/bundle.css`. The connection's own scripts are not bundled. To serve
  them, set `BUNDLED` to `TRUE` in `inc-env.php` (the list is then `system/assets-bundled.json`): four page requests where there were fourteen.
- Delivery: `ASSETDELIVERY` in `inc-env.php` - `SEALED` (the default: the stub, every page asset
  through the web service under the session), `PLAIN` (the stub, every asset through the web service by name but
  never sealed) or `STATIC` (the ordinary page: script and style tags built from the same list, the files by address
  and cached by the browser; `RELEASEDIRSUFFIX` renames the folders per release). Commands and data are sealed the
  same in all three. Measured here, sealed shell, to a ready terminal: sealed about 17 s, plain about 4.5 s, static
  under 1 s to the page plus the exchange (about 3.5 s) before the first command.
- Tests: `tests/test-assets.js` (38).
- With `JSCONNECT` `TRUE` and `JSCONNECTREQUIRED` `FALSE` the page boots as the forum's does - the exchange, then
  everything sealed - while callers that do not seal (shell.exe, the node client, API callers) are still answered.
  `JSCONNECT` `FALSE` is the shell as it always was; `JSCONNECTREQUIRED` `TRUE` refuses the callers that do not seal.

## The user's data folder - `home-data/<user>`, the `u:` volume (December 2026)

A user has two folders:

- `home/<user>` - the user's own files: what they wrote, loaded, saved by name. Nothing else writes there.
- `home-data/<user>` - what the desktop's applications keep for that user. Reached as the `u:` volume
  (`u:youtube-library.json`), made the first time it is written.

`home-data` is beside `home`, never inside it, so no login name (`data`, `user-data`, anything) can collide with it.
`HOMEDATA_DIRNAME` in `inc-env.php` names the folder.

`u:` needs a login and always means the logged-in user's own folder - there is no way to name another user's. It works
with the ordinary commands (`load`, `save`, `del`, `dir`, `filelist`) for one command, like `c:` and `d:`.

What is kept there now:

| File | What | Before |
|---|---|---|
| `u:youtube-library.json` | the YouTube library, ONE file (`{ videos: [...] }`) | `youtube-library.json`, then one `VIDEO--*.json` per video plus `SYSTEMFORM--VIDEO.json`, in the home |
| `u:<app>-dev.data.json`, `u:<app>-prod.data.json` | a built application's data | the same names in the home |
| `u:desktop.json` | the desktop's configuration (not used yet) | `desktop.json` in the home |

What an earlier version left in the home is folded into the data folder and removed from the home the first time the
application opens (only once the data folder's file is written).

`home-data/` is data made while the site runs, like `users/` and `system/forum/`: keep it when replacing the site's files.

## Without Bootstrap and jQuery UI - cyborgBootstrap, cyborgUI (December 2026)

The page no longer loads Bootstrap (233 KB of style), jQuery UI (255 KB of script, 37 KB of style) or jQuery UI's
rotatable. In their place, three small files of our own under the same class and call names, so nothing that uses them
changed:

- `css/cyborgBootstrap.css` (25 KB) - the page's base look and the class names in use: `btn` with `btn-primary`,
  `-secondary`, `-success`, `-danger`, `-outline-primary`, `-outline-secondary`, `btn-sm`; `form-control`,
  `form-select`, `form-check`, `form-label`; `table`, `table-sm`; `alert`; `card`; `nav`, `nav-tabs`, `tab-content`;
  `btn-close`; `row`, `col`, `col-md-6`, `container`; `fade`, `collapse`; and the utilities (`d-flex`, `border`,
  `mb-3`, `p-2`, `text-muted`...). No variables, nothing that is not used. **A class that is not in the file does
  nothing: add its rule there when a form starts to use it** - `tests/test-cyborgbootstrap.js` fails when the sources
  use a Bootstrap class name the file has no rule for.
- `js/cyborgUI.js` (6 KB minified) with `css/cyborgUI.css` - a window resized by its edges and corners, the one thing
  the desktop used of jQuery UI: `objForm.resizable({ minWidth, minHeight, handles: 'all', start, resize, stop })`,
  the same handles (`ui-resizable-n` ... `-se`), the same instance on the element (data `ui-resizable`, its `axis`
  and `_change` rules, which the desktop wraps for a rotated window), the same events. It adds `resizable` to jQuery
  only where there is none, so a page that still loads the real jQuery UI keeps the real one. jQuery itself stays.
- The look is held to the original's: `tests/test-cyborgbootstrap.js` draws one page of every element and class in
  use twice in chromium, once with each stylesheet, and compares every computed style of every element at four
  window widths and hovered, focused and pressed; `tests/test-cyborgui.js` drags every handle of a window, upright and
  rotated, under the real jQuery UI and under cyborgUI and compares where the window ends up after each.
- The originals stay in `3p/` (the tests compare against them; `tools/applicationbuilder` is a page of its own and
  still links its Bootstrap). To go back, put their lines back in `system/assets.json` as `git` or an earlier drop has
  them - nothing else names them.
- Not done: the NTS hosts' own pages (`shell/index.html`, Saturn, Chat) still load their `lib/` copies of both.

## Toolbars fitted to their width - More (December 2026)

A toolbar is one row. The buttons that do not fit across go under a More button at the end of the row, AWAF's way: on
a phone a form shows Close and More; on a wide window every button is on the row and there is no More. The buttons
themselves are moved, so what is bound to them and their dimming go with them - nothing is hidden, only moved.

- `api.toolbarFit(formID)` (the shell's API, handed on as the desktop API's) fits every toolbar in a form: rows of
  class `gs-formbar`, the form renderer's toolbar, the list renderer's operations, and any row marked `gb-toolbar`.
- The desktop asks for it when a form has loaded and whenever its window changes size. The form renderer, the list
  renderer, the text editor and the word processor ask each time they draw a toolbar. A form that draws a button row
  of its own later than that calls `api.toolbarFit(m_strFormID)` after drawing it.
- What stays on the row whatever the width: its first button (Close, by convention) and any button marked
  `gb-toolbarkeep`. What is not a button (a status, a select) is never moved.
- A host that gives the renderers an API without `toolbarFit` gets its toolbars as before (wrapping).
- The styles are in `css/shell.css`.

## PlainText (December 2026)

A desktop application (Applications, PlainText) for three jobs: letters, documents and books. It is its own
component (`home/desktop/plainText.js`, with its window `home/desktop/plaintextform.js`); the Text Editor is
untouched.

The command line comes first. The bottom of the window is a command area (four lines of output and a prompt). Esc in
the document shows it and puts the keyboard there; Esc in the command line hides it and goes back to the document.
Every button is a command line: pressing B runs `bold`, Replace asks its two questions and runs
`replace "hello" "gidday"`, and what ran is shown in the command area as if it had been typed.

The top row never goes: the View menu, then the most used buttons in order (Close, Open, Save, Save As, Print, Undo,
Redo, Find, Replace, New Letter, New Document, New Book, Count, Make eBook) - as many as fit, the rest under More. The
View menu's ticks show or hide the Format buttons, the Ruler, Structure and the Command line; each of those has a
little x that hides it. A tick and an x are command lines too (`view ruler`, `view format off`); `view` alone says how
they stand. What `view` sets is kept for the user in `u:plaintext.json`; Esc, `structure` and `commandline` are
for the moment only.

Every command is a member function of the component, `command_<name>(arrArgs_a, fnDone_a)`. A member added to the
object is a command at once, with no registration:

```js
objPlainText.command_shout = function(arrArgs_a, fnDone_a)
{
	fnDone_a(String(arrArgs_a[0]).toUpperCase() + '!', false);
};
```

Commands: align author bold bullets chapter clear colour commandline count epub find font goto heading help indent
insert italic load markdown new numbers outdent pagebreak paste paragraph print quit redo replace rule save size strike
structure table title towiki underline undo view wiki. `help` lists them. `open` is another word for `load`.

- `new letter`, `new document`, `new book` start each kind with what it needs.
- The titles down the side are the document's headings; one tapped runs `goto <n>`. `structure` shows or hides them.
- `chapter "name"` starts a chapter (a Heading 1). `title "..."`, `author "..."`, then `epub` makes the eBook, one
  chapter per Heading 1, and hands it to the browser to keep.
- Files go by the name's ending: `.cdoc` (the document as JSON, with its kind, title and author; the default), `.txt`,
  `.md` (Markdown), `.wiki` (CyborgWiki), `.doc` (written as a page Microsoft Word opens). `markdown` and `wiki` turn
  text typed or pasted in those forms into the formatted document; `towiki` turns the document into wiki text.
- Pasting brings text only; `paste rich` lets formatting through (cleaned), `paste plain` goes back.

Not there yet: reading a Word 97 `.doc` (a binary file), and `.docx` either way.

## Where the switches are (December 2026)

The on / off switches are in `inc-env.php`, with the server's other settings:

| `inc-env.php` | Values | What it does |
|---|---|---|
| `JSCONNECT` | `TRUE` / `FALSE` | the sealed connection for commands and data |
| `JSCONNECTREQUIRED` | `TRUE` / `FALSE` | `TRUE` refuses any command that is not sealed (shell.exe and API callers too) |
| `KEYLOGIN` | `TRUE` / `FALSE` | members log in with two pictures |
| `ASSETDELIVERY` | `SEALED` / `PLAIN` / `STATIC` | how the page's files reach the browser |
| `BUNDLED` | `TRUE` / `FALSE` | `TRUE` serves the bundles (`system/assets-bundled.json`) in place of the files one by one (`system/assets.json`) |
| `MINIFIED`, `RELEASEDIRSUFFIX` | as before | minified files; the per-release folder suffix (what `STATIC` relies on for caching) |

The JSON files in `system/` keep only details and lists: `jsconnect.json` (material folder, exchanges, session life),
`keylogin.json` (signature size, whether password login stays), `assets.json` / `assets-bundled.json` (the lists),
`lockdown.json`, `zwt.json`. The last two have no switch: each is on when its file is there and off when it is not.

## Lint, the title bar, decoders (6 December 2026)

- JavaScript Lint: a branch that is meant to be empty calls `doNothing()`, a top-level function in
  `js/cyborgShell_API.js` (the shell's forms and the desktop's reach it; `js/formRenderer.js` keeps its own). The
  chained `.replace` calls in `js/cyborgWiki.js` are on one line. What the lint still reports is its "regular
  expressions should be preceded by..." warning, which stays.
- The stub (`inc-html.php`) puts the page's body in front of its own script, so the title bar is the body's first
  element once the stub's line has gone and `css/shell.css` pads it (`body > div:first-child`); the status text at
  the bottom sits under its line again. `tests/test-assets.js` checks it.
- ZOSCII decoders never refuse (`inc-zoscii.php`, `js/zoscii.js`): every address is used as read and wraps round the
  ROM, a block takes what is there, a position above 100 wraps round the key file; the only null is no ROM or no key
  file. What says whether a decode is right is the scheme's integrity step, not the decoder (`docs/KEYLOGIN.md`).