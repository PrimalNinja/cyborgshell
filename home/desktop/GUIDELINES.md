# CyborgDesktop - programming guidelines

CyborgDesktop is the windowed desktop that runs inside CyborgShell: a table that several people sit round, each
with their own seat, facing, dock and on-screen keyboard; windows are opened for a person and face them. This file
is the rule book for anyone changing it or writing a form for it. Where it says "the shell" it means CyborgShell's
command line and its JSON interface, which the desktop is a client of.

## 1. Where things are

| Folder / file | What |
|---|---|
| `home/desktop/` | The desktop's readable sources: `desktop.js` (the desktop), `desktop_api.js` (`api.desktop`, windows, taps), `desktop.css`, one `<name>form.js` per form, helpers (`fileChooser.js`, `textEditor.js`, `jsound.js`, `jmusic.js`, `jobj3d.js`, `zipstore.js`). A private project, readable by the maintainers. |
| `d/` | The same files minified by `tools/build-desktop.sh`: the `d:` volume everyone runs. Never edit `d/` by hand; build it. |
| `js/cyborgShell.js`, `js/cyborgShell_API.js` | The shell and its API (`api`): file commands, spaces, tabs, broadcasts. The desktop is built on `api`. |
| `js/formRenderer.js`, `js/listRenderer.js` | The renderers the desktop's forms and the Application Builder share. The builder's copies in `tools/applicationbuilder/js/` must stay identical. |
| `home/builder/` | The Application Builder as installed (the `b:` volume), from `tools/applicationbuilder/` by `tools/build-builder.sh`. |
| `packages/dev/`, `packages/prod/` | Built applications: `n:` (developers) and `p:` (everyone). |
| `tests/` | Node tests (jsdom and plain vm). `sh tests/run-tests.sh` runs them all. |

A change to a desktop file is not finished until `d/` is rebuilt (`sh tools/build-desktop.sh <compiler.jar>
tools/copyright.txt`, Closure Compiler with `--language_out=ECMASCRIPT5`) and the tests pass.

## 2. Code standards

These hold for every line, in every file, no exceptions:

- **ES5 only.** No `let`, `const`, arrow functions, classes, template strings, default parameters, spread,
  `for...of`. Browsers that run CyborgShell include old ones, and `tests/test-es5.js` fails the build on any of them.
- **Names say what they are.** Datatype prefixes: `str`, `int`, `flt`, `bln`, `arr`, `obj`, `fn`/`cb`, `bin`,
  `var` (really anything). Scope prefixes: `m_` module-level (inside a form or class), `g_` global, `_a` suffix on
  every argument (`strFormID_a`, `objEvent_a`). Loop counters are `intI`, `intJ`, `intK` - never bare `i`.
- **CSS and element prefixes**: `gs-` for style classes, `ge-` for element ids and classes that code looks up,
  `gb-` for behaviour classes (`gb-draggable`, `gb-closable`).
- **Braces** always, `{` on its own line, including one-line `if`s. No `continue`; use an `if` block. One exit per
  function: build the result in a variable and `return` it at the end, no early returns.
- **No self-running functions (IIFEs) and no module objects.** A file is plain top-level functions and `g_` globals,
  as the shell's own libraries are. What an application's forms share (`tlcommon.js`, `ntscommon.js`,
  `dbmscommon.js`, `scifcommon.js`, `coscommon.js`) is a prefix on every name - `tlRecordList`, `TL_SETTINGS_FILE`,
  `g_objTlSettings` - loaded once per page through `api.loadScripts(formID, [{ name, url }], cb)` (`name` is a global
  the script defines, so a page loads it once; `url` is `(window.g_strJSDir || 'js/') + 'x.js'` for the shell's
  renderers, `space:x.js` for a file of the window's space, `desktop:x.js` for the desktop's own, such as
  `textEditor.js`), ending in that module's `<prefix>Init(api, cb)`. Anything generic - a GUID, JSON parsing, HTML
  escaping, the status line, a dialog, opening another form of the same application, loading a space's stylesheet -
  is the API (`api.getGUID`, `api.parseJSON`, `api.escapeHTML`, `api.setStatus`, `api.dialogAlert / dialogConfirm /
  dialogPrompt`, `api.openApplicationForm`, `api.loadJSON / saveJSON`, `api.loadStyle`, `api.listForm`,
  `api.fitToContent`, `listRendererLocalData`), called directly: never a wrapper over the API in a module.
- **Optional parameters are rare** and only where the default is the only sane value. A missing or wrong argument
  should fail where it happens, not be papered over.
- **Fail loudly.** A fault is reported (`api.print`, `errorOutput`, a console error with the form's name) rather
  than swallowed; `try/catch` only around things that legitimately throw (JSON.parse of stored data, eval of a
  loaded form) and then the catch reports.
- **Comments say why**, in plain English, and are kept true when the code changes. A comment that narrates the
  obvious is noise.
- **No encryption** anywhere in the designs (plain http, plain ws); "secure" means who may connect and that data
  arrives intact, not that it is scrambled.
- Line endings and indentation match the file you are in (the desktop files are tab-indented, CRLF).

## 3. Forms

A form is one constructor function in one file named `<form name in lower case>.js` - `SettingsForm` lives in
`settingsform.js` - loaded on demand from the desktop volume when `api.desktop.openApplication('SettingsForm', ...)`
is called, and instantiated as `new SettingsForm(strFormID_a, objAPI_a, objParameters_a)`. `settingsform.js` (a
formRenderer form) and `youtubeform.js` (a lister form) are the templates to copy.

```js
function ExampleForm(strFormID_a, objAPI_a, objParameters_a)
{
	var m_objThis = this;
	var m_strFormID = strFormID_a;
	var api = objAPI_a;				// api.desktop: windows, files, keyboards, seats
	var m_objParameters = objParameters_a;

	this.Form_allowMultipleInstances = function() { return true; };
	this.Form_canClose = function() { return true; };
	this.Form_isDirty = function() { return false; };
	this.Form_onBeforeClose = function() { };
	this.Form_onBroadcast = function(strQueue_a, strMessage_a, objMessageData_a) { };
	this.Form_onFocus = function(objParameters_a) { };
	this.Form_onLoad = function() { /* render into api.element('#' + m_strFormID, '.ge-formbody') */ };
	this.Form_onResize = function(intWidth_a, intHeight_a) { };
	this.Form_getWindowSize = function() { return { width: 640, height: 480 }; };	// optional: the window's opening size
	this.FormTitle_onClick = function() { };
}
```

Rules for forms:

- **Everything is scoped to the form's window.** Look elements up with `api.element('#' + m_strFormID,
  '.controlname')` and nothing else - never a bare `$('.x')`, never `document.getElementById` for something inside
  the window. Several instances of a form can be open at once (for different people round the table), so nothing
  may assume it is the only one: no globals for form state, no element ids without the form id in them.
- **Events are bound the usual way**, scoped to the form: `api.element('#' + m_strFormID,
  '.ge-save').on('click', m_objThis.SaveButton_onClick)`, with handlers named `Element_onEvent` taking the three
  optional parameters `(objThis_a, objElement_a, objEvent_a)`, and only the events the form wants bound. A form
  never binds on `document` or `window` unless it unbinds in `Form_onBeforeClose`.
- **`Form_on...` methods are the lifecycle**, called by the desktop: `onLoad` once the window exists (render here),
  `onResize` while the window is sized or rotated, `onBeforeClose` when it goes (undo every binding and timer the
  form made), `canClose` asked before closing (the X and Escape), `allowMultipleInstances` asked when the same
  form is opened again, `onBroadcast` for messages on the tab/desktop bus.
- **State the user cares about is saved**, in the shell's local data for settings (`cyborgshell-config-<form>`)
  or in the user's space through `api.desktop.saveFile`, never in a global.
- **Layout**: the window gives the form `.ge-formheader` and `.ge-formbody`; the body is a block with `height:
  calc(100% - header)` and `overflow: hidden`, so a form that scrolls uses its own flex column inside the body: the
  desktop's form classes in `desktop.css` - `gs-formroot` (the column), `gs-formbar` (a row: the status line and
  buttons), `gs-formstatus` (the status line, written by `api.setStatus`), `gs-formbutton` (the gold button),
  `gs-formpanel` (white), `gs-formfill` (the part that grows and scrolls), `gs-formlist` (the lister's white box),
  `gs-formtext` / `gs-formheading`, `gs-formmessage` (a message in place of a form) - never style strings in JS.
  (`gs-formbuttons`, the gold row at the bottom, and `gs-formnote`, a paragraph above a lister, are no longer used
  on record forms and listers - see the chrome contract below; the tool forms keep their own layout.)
  Don't restyle the page body or the window chrome from a form.
- **Touch and taps**: `api.desktop.bindTaps(objForm, strUserID)` is wired by the desktop when the window opens;
  controls respond to taps from any direction. Don't add your own touch emulation.
- **Form conventions** (the formbuilder look, which works on a phone): every form is laid out by `formRenderer` from a
  JSON layout - there are no hand-built forms (help text is an `instructionaltext` field in the layout, not text
  outside the form; a file to pick is a `fileselecter` field, its button asking the host through `cbOnBrowse`; a text
  or code document is a `texteditor` field; wiki text (CyborgWiki's syntax, `js/cyborgWiki.js`) is a `wiki` field - its
  `[[page|title]]` links go to `cbOnLink`, its images come from `imageurl` - and the Wiki viewer (`wikiform.js`, a core
  form in every shell: pages are `*.wiki` files of the space, or `{ text }` for an application's help) is one wiki
  field filling the window; a list is a `lister` field, and a lister form is one lister field filling
  the window: `api.listForm(formID, target, { listtype, flow, cbLoadData, cbOnOperation... })`). Sections fold
  (`collapsible: true`, `collapsed: true`, `accordion: true` on the renderer for one open at a time) - tabs are only
  another way of drawing that. Lists are paged (`flow: 'PAGED'` - pages that fit the window, never a scrollbar) and
  re-paged from `Form_onResize` (no observers or watches in JS), and their actions - including
  Add, which needs no selection (`requiresselection: false`) - are the lister toolbar's buttons; errors and
  confirmations are the desktop's dialogs (`api.dialogAlert(message, cb)`, one line
  per error, `api.dialogConfirm(message, cb(bool))`, `api.dialogPrompt(message, default, cb(text))`), never red
  text in the form or the browser's own dialogs; a form that isn't a workspace sizes its window to what's in it
  with `api.fitToContent(m_strFormID, '.its-root')` after rendering.
- **The chrome contract (19 Nov; `tests/chrome-audit.js` asserts it on every tile of every bundle)**: a lister's
  actions are its blue toolbar (listRenderer's Bootstrap `btn btn-primary`), **Add** first (never "New"), the row
  operations **dimmed** (`disabled`, the 65% look) until a row is picked - a button is never hidden unless the user
  has no permission for it. A record form (the desktop's `RecordForm`, a bundle's own record editor, the Data
  Manager's) has the same blue toolbar at the **top** - `gs-formbar`: **Close**, **Save** dimmed until something
  changed (formRenderer's `onChange`), then the entity's own buttons - and **no button row at the bottom**. No
  instruction paragraphs on listers or forms (an entity's `note` is not drawn; rows get the space - instructions
  belong to the help, a form of its own). The tool forms - a file picked and run: Saturn's Basic Encode / Decode,
  Secure Delete, Status - keep their own layout by decision. Every form is still laid out by formRenderer.
- **Relations (19 Nov)**: a field that points at another entity's records declares it on the field in the layout -
  `relation: { entity, display, filter, enabled, ondelete }` (or the builder's flat `relationentity` /
  `relationdisplay` / `relationfilter` / `relationenabled` / `relationondelete` properties; `unique: true` for a
  field no two records may share), and nothing else: no option lists in the bundle, no label lookups in its
  columns, no "in use" checks, no copied-in text. The desktop does all of it from the declaration: `RecordForm`
  offers the related records (a `list` dropdown, `radio` buttons, a `multilist` of checkboxes storing an array, or
  a `selector` - a read-only box with ... that opens the related entity's lister in pick mode, for the sets too big
  for a dropdown), offers a filtered list again when the field it depends on changes, and refuses a save that
  points at a record that is gone, fails the filter, is the record itself or repeats a unique value;
  `RecordListerForm` shows the related record's name in the column and, on a delete, deals with what still points
  at the record as each relation says - refuse (the default, naming what points), clear, or cascade. All of it in
  `js/formRecord.js` ("relations") over the system forms stored in the space, so it works for any entity, old
  records keep the knowledge of what they pointed at, and there is no foreign-key identifier to invent: the field is
  the relation. The stored value is always the related record's code (a multilist's an array of codes), never its
  text; the related records are cached per page (`g_objFormRecordRelationCache`), the entry dropped by every save
  and delete through the store.

### Launcher entries

A form appears in the launcher through `m_arrApplicationList` in `desktop.js`: `{ title, form, parameters, icon }`,
optionally `requires: 'builder'` for entries only shown when the user has that volume; the `heading` entries in that
list (`Development`, `System`) say which section the entries after them belong to. The launcher itself is one list of
every application in alphabetical order (the desktop's own, the installed groups' and the built packages on `p:`,
which are added at runtime - don't hard-code them), then a Development section, then a System section, each
alphabetical - with two pinned system tiles that every desktop has whatever bundle is loaded: **Instructions** first
in Applications (`pin: 'first'`) and **Exit** last in System (`pin: 'last'`). Exit asks ("Exit ...?") and, in the
shell host, ends the whole program through the host's `exitShell()` (the embedded browser's cache cleared first - the
host's `clearCache` shim); in a browser it shuts the desktop down to the terminal as before. An installed application group (a top-level space with an `app.json`: `{ key, title, applications:
[{ id, title, form, icon, category }] }`) is listed by the server's `applications` command; each of its applications
joins the list, or the System / Development section when its `category` says `"system"` / `"development"`. Its forms
load from its space (`parameters.space`) with `api.desktop.forApplication(space)`, so `a:` in their file names means
their own space. That is how an application is installed into a container without touching the desktop. A bundle that must do
something with no window open (TimeRunner: take the agent's captures, show the idle prompt) declares a **service** in
its app.json - `"service": { "script": "trservice.js", "init": "trServiceStart" }` - and the desktop loads that
script from the bundle's space once per page and calls `init(api)` with the application's api
(`startApplicationService`) - only inside shell.exe, the host that stays up in the tray; in a browser a declared
service is not started (a tab is no place for background work). `api.openServiceForm(form, title, parameters)` opens
a window for the root seat from such a service, which has no owner window.

## 4. The table: people, seats, windows

- **Users** (`api.desktop.users`): every seat round the table, `{ id, name, type ('root' | 'user'), orientation
  ('^' '>' 'v' '<'), side, index, count, tablePosition ('Side' | 'End') }`. Root is the person at the physical
  keyboard; there is exactly one. `api.desktop.getSeatsClockwise()` gives them in turn order from Root.
- **Windows are owned by whoever opened them**, and face that person. A window dragged into another person's dock
  turns to face them and is *held* by them (`heldBy`) until dragged elsewhere; the owner never changes.
- **The physical keyboard is root's.** A text box tapped in a window held by root takes the focus, so root types,
  and (if the *Table keyboard* setting is on) the on-screen keyboard opens as well. A text box in a window held by
  anyone else opens the table's on-screen keyboard facing them. Any on-screen keyboard's *Take keyboard* button
  routes the physical keyboard's keys into that keyboard while pressed - one holder at a time, released on close -
  so a wireless keyboard can be handed round. The mouse belongs to nobody: a click is a click wherever it lands.
- **Arrangements** (Table Setup, `api.desktop.tableSetups`): named seat layouts; root along the bottom (a long side)
  by default, `tablePosition: 'End'` meaning the short edge. A game that places players from an arrangement turns
  the whole table a quarter turn right when Root is at an End (bottom -> left, top -> right, and the facing with it)
  so everyone moves together - see `quarterTurnRight()` in `robotbattleform.js`.
- **Orientation is per window and per seat, never global.** Anything positioned for a person uses
  `getRotationByOrientation(strOrientation)` and the seat's edge; never assume the screen's bottom is "down" for
  everyone.

## 5. Messaging

- **Broadcasts**: a message is `(strQueue, strMessage, objMessageData)` - the queue a name (`'system'`, a form's
  own name, a feature), the message a short verb, the data JSON. Every form declares `Form_onBroadcast(strQueue_a,
  strMessage_a, objMessageData_a)`, handles what it recognises and ignores the rest. Today the bus runs between
  tabs: the tab handlers' `broadcast(...)` (`js/cyborgShell_API.js`) carries messages parent <-> child, and the
  desktop's parent handler callback (`openNewTab` in `desktop.js`) is where arriving messages will be fanned out to
  the open forms' `Form_onBroadcast`; that fan-out, and the server-side ESB that extends the bus across devices, are
  the next steps. Projly's convention holds: a message is a command line first and JSON data where the command line
  isn't enough.
- **Tabs**: a desktop can open another tab of itself (the taskbar's new-tab icon) through the shell's tab handler
  (`api.getTabHandler().createTab(url)`). The new page gets `?tabid=<id>` and attaches to its opener as a child
  tab (`api.attachAsChildTab`); a refreshed tab comes back with the same id and reattaches. A child tab knows it is
  one (`api.isChildTab()`): its launcher shows *Close* instead of *Exit*, and it opens no tabs of its own.
  Broadcasts travel the same bus between tabs; a server-side ESB extends it across devices later.
- **Notifications inside the builder's forms** (`api.notify('entitychanged', { entity, code })`) tell every lister
  of an entity to refresh; use this for data changes, broadcasts for everything else.

## 6. Files, spaces, settings

- Forms read and write through `api.desktop.loadFile / saveFile / listFiles / deleteFile`, which go to the current
  space: a server space, `local` (browser storage) or `drive.google.com` (the user's Google Drive). A form must
  not care which. Volumes: `b:` the builder, `c:` the shell's tools, `d:` the desktop, `n:`/`p:` packages.
- Settings are in local data under `cyborgshell-config-<name>`; `settingsform.js` is the UI for the desktop's own
  and is the pattern for a form's settings (a `formRenderer` layout, saved on change).
- Never put a credential in a file the browser can fetch. Server configuration lives in `inc-env.php`
  (`GOOGLE_CLIENT_ID` is an example of a value that is public by nature and is handed to the page by
  `inc-jsconfig.php`).

## 7. The shell side (PHP)

The desktop never talks to the server except through `index.php` and the shell's JSON interface. If a change needs
the server: PHP 5.4 compatible, one more `case` in `inc-routing.php` and one function in `inc-commands.php`, named
uniquely across all `inc-*.php` files (they are written so they can be concatenated into one file), nothing relying
on file order, no stray `<?php ... ?>` pairs. Standalone endpoints (`policy.php`, `inc-jsconfig.php`,
`childtab.php`) are the exception and output directly.

## 8. Testing

- Every behaviour change gets a check in `tests/`. The desktop tests run the real files in jsdom or a vm context
  with the shell's API stubbed (`test-windows.js`, `test-taskbar.js`, `test-keyboard.js`, `test-taps.js`,
  `test-tablesetups.js`, `test-robotbattle.js`, `test-tabs.js`, `test-settings-youtube.js`); the builder has
  `test-appbuilder.js`, `test-packages.js`, `test-todo.js`; the shell `test-drive-space.js`, `test-focus.js`,
  `test-apikeys.js`, ... and `test-es5.js` parses everything. Two run in a headless browser (playwright):
  `builder-smoke.js` (the standalone builder under php) and `chrome-audit.js` (every tile of every bundle beside this
  checkout - `../<project>/app/<key>/app.json` - against the chrome contract above: toolbars, Add first, dimming, no
  bottom rows, no notes, no script errors, for every lister with children a record seeded and each child lister
  opened on it, and the Add form opened with every related list / choice offering something; `tests/chrome-harness.html`
  is its page, with the desktop api and the hosts' natives stood in). `test-formrenderer-choices.js` holds the
  choice types (list, radio, multilist, selector) and `test-formrecord-relations.js` the store's relation rules.
- A test asserts outcomes the user would see (a window where it should be, text on a keyboard's screen, a file in
  the right space), not internals.
- `sh tests/run-tests.sh` before handing anything over; a change that breaks a suite isn't done.

## 9. Changing things

- Small, local changes; nothing restructured because it could be. A design or architecture change (a different
  login flow, moving where data lives, removing a file another system is configured to use) is proposed first and
  made after a yes.
- Hand over the whole tree (every folder, built `d/`, `home/builder`), zipped with a `yyyymmddhhnnss` suffix.
- Keep the owner's name out of titles, credits and code comments; the copyright line is Cyborg Unicorn Pty Ltd.

## The application registry

Every exposed surface - the shell (`SHELL`), the desktop (`DESKTOP`) and each installed application - has one entry
in the registry (`g_objApplications`, in `js/cyborgShell_API.js`): `{ name, code, version, api }`. The shell builds it
at page load with the two core surfaces and registers its own api; the desktop registers its own, and registers the
installed applications when it has their list. What `registerApplications` refuses or cannot compare is printed in the
shell, starting `Applications:`.

An application's `app.json` gives the registry four things: `title` (its name), `code`, `version` and `scripts`.

- `code`: declared, unique, uppercase letters and digits, up to 10, and it does not change when the title does.
  `SHELL` and `DESKTOP` are reserved. An application with no code, or a code or title already taken, is not registered
  (it still runs as before).
- `version`: compared as a plain string in the `vYYYYMMDD` form. A version in another form is reported; it can be used
  with no range but not checked against one.
- `scripts`: the script files `loadApplication` loads, in the loader's own shape
  `[{ "name": a global the file defines, "url": "space:file.js" }]` - the name is how the loader knows not to run a
  file twice. `app.json` does not list function names.

A surface's public api is declared in its own code: as its script runs it calls
`registerAPI({ code: 'ITSCODE', api: objItsAPI })`, once. What it does not put on that object is private. Registering
twice, or for a code that is not registered, throws.

The entry points, all global:

- `getApplicationByCode(code [, min [, max]])`, `getApplicationByName(name [, min [, max]])`: the api, or null when
  there is no such surface, its version is outside the range, or it has registered no api.
- `registerAPI(one { code (or name), api } or an array of them)`.
- `loadApplication(code [, min [, max]], cb)`: `cb(api, result)`. The callback is found by its type; the others are
  min then max (max only: `loadApplication(code, '', max, cb)`).
- `loadApplicationsByJSON([{ code (or name), minversion, maxversion }], cb)`: `cb(results)`, one result per request in
  order.

A result is `{ code, name, loaded, api, reason, message }`; `reason` is `''`, `'no api'`, `'not registered'`,
`'version outside range'`, `'version not comparable'` or `'not loaded'`. In a range, null, `''` or 0 is no bound, and
no range is no gate: `installed v20270115 is outside [,v20261231]`.
