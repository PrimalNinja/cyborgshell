Application Builder (formerly Cyborg Designer)
===============================================

A VB6-style application builder for the web, 100% JavaScript (ES5). No server, no database, no security:
it is a tool. The design is a single JSON project; the builder's own metadata is a project too (the
built-in one), so the builder is built with itself.

Two layers, two menu bars
-------------------------
  DEVELOPER bar  the builder: Entities, Form Layouts, Menus, Project
  MAIN bar       the application being designed: its menus open its listers and forms, and data can be
                 entered as metadata straight away - no build step needed to try the application

Menus
-----
  A menu is a menulayout document made in the Menu Designer (Menus on the DEVELOPER bar; one designer
  window per menu). The layout IS the menu: a hidden MENUHEADER (code, description, enabled - edited in
  the designer's toolbar) and a Menu section whose MENUITEMS container ("Top level", locked) is the bar.
  Every other container in that section is a submenu; an item with action SUBMENU and actiondata
  { submenu: 'NAME' } drops that container down, to any depth (containers link by name; their order in
  the editor is irrelevant). Menu items and separators go in any container; they are reordered by
  dragging and moved between top level and submenus by dragging between containers; their properties
  (name, action, action data, permissions, icon, tip, enabled) are edited on the Properties tab.
  Item actions: ENTITYLISTER, LAYOUTLISTER, OPENENTITYFORM, OPENFORM, SUBMENU.
  The Menu Designer is cyborgMenuDesigner (js/cyborgMenuDesigner.js, css/cyborgMenuDesigner.css; classes
  gsmd- / gemd-), a component of its own forked from the form designer, with a menu datatype set and the
  options allowSections: false, hideHiddenSections, fieldsLabel / containersLabel / headings,
  showContainerNames. The form designer (cyborgDesigner.js) carries none of that: the two will not
  resemble each other for long, so they share no code. The DEVELOPER bar falls back to the built-in menu when a project has none.
  Saving a menu also writes its items as records of the MENUOPERATION entity, menuoperation/<MENU>--<ITEM>
  (caption, menu, submenu, order, action, action data, permissions, icon, tip, enabled): operations that are
  not on an entity's toolbar but on a menu, so code-behind hooks and permissions can cover them like entity
  operations. Records of items no longer in the layout are deleted on save; separators make none. Listed and
  edited under Entities -> MENUOPERATION like any records; their operations are Edit / View / Delete.
  Dialogs (alert / confirm / prompt) are in-page (js/dialogs.js) in both hosts.

Project
-------
  { version, name, description, saved, types: { <type>: { <code>: <document> } } }
  <type>/<code> is what used to be ws/<type>/<code>.json; a document is a form layout with its values
  (FORMHEADER, DATAHEADER and the data containers), exactly as before. Codes "PREFIX--CODE" list under
  their prefix (menu items under their menu, operations under their entity).

  The project is autosaved to the browser's local storage as you work. The Project item on the
  DEVELOPER bar saves it as <name>.cdp.json (download), opens one (upload), starts a new one, or resets
  to the built-in builder project. Inside CyborgDesktop it also saves to / opens from the space's files.

Code behind a form
------------------
  Optional, per layout: Code on the Form Layouts lister opens the layout's code-behind, <layout>.js, in its own
  editor window (as many layouts and editors open at once as you like; stored as code/<LAYOUT>--FORM). When a
  form opens, frmEntity runs that code with `this` as the code's own object, `api` the host and `form` the form,
  and merges it in: hooks onLoad(form), onFieldChange(form, container, field, value), onBeforeSave(form,
  sections) (return false to stop the save), onAfterSave(form, record), onOperation(form, operation) (return
  true when handled); a this.Form_xxx function replaces the form's own. Control events are bound by name,
  scoped to the form, Projly-style: a method <FIELD>_on<Event> (or <CONTAINER>__<FIELD>_on<Event>) is bound to
  that control and called (objThis_a, objElement_a, objEvent_a); only the events written are bound.
  `form` offers getValue / setValue
  (by 'FIELD', 'CONTAINER.FIELD' or ('CONTAINER', 'FIELD')), field(...) (the input, jQuery), element(sel),
  getSections, setTitle, save, close, alert, confirm, mode, code, entity, api. A new file starts from a
  documented template. Code ships in packages and runs the same in a built application.

Build and packages
------------------
  Build on the DEVELOPER bar turns the project into an application package: one file,
  <code>-<version>.cdpkg.json, holding the design (every metadata type, and the data rows as seed if asked),
  the runtime libraries the application runs on (the builder's own frmEntity, frmEntityLister, menuRenderer,
  dialogs, projectStore, textEditor, utils, formUtils and their stylesheets; formRenderer and listRenderer are
  the shell's), and an app header (code, title, version, built, main menu). Inside CyborgDesktop the package
  goes to n: (non-production); standalone it is downloaded (upload it with the desktop's Packages tile).

  In CyborgDesktop (see desktop/README.txt): the Packages tile (Development, developers only) shows what is
  in NON-PRODUCTION (n:) and PRODUCTION (p:), runs either, deploys n: -> p:, removes from p:, deletes from n:,
  archives a package as a zip and uploads a zip or .cdpkg.json into n:. Production packages appear in the
  launcher for everyone under Applications, one tile per version, and run as CyborgAppForm: the package's
  MAIN menu in a window, its forms as windows, and the data the user enters kept in their space as
  <code>-prod.data.json (or -dev); the package itself is never written. Several versions may sit in either
  environment. Migration of data between versions, and apps with a database backend, come later.

Samples
-------
  The Project form's Sample list loads a sample project (the current one is replaced; save it first). New
  creates a project holding the builder layer with an empty MAIN menu. Samples live in project/*.cdp.json and
  js/sampleProjects.js (tools/make-sample-todo.py regenerates the Todo one).
  todo: the demonstration application - TODO (title, description, due date, priority, status, done, notes),
  PRIORITY and STATUS lookup entities with seed rows, a Todos lister, a MAIN menu (Todos, New Todo, a Lookups
  submenu) and a code-behind on the TODO form (ticking Done sets the status, choosing Done ticks it).

How a built application appears
-------------------------------
  A production package puts one tile per version in the desktop launcher (Applications heading); a developer
  also runs non-production ones from the Packages tile. A tile opens the application's own window
  (CyborgAppForm): its title, PRODUCTION / NON-PRODUCTION badge, version, and its MAIN menu as a bar inside the
  window - not the desktop's menus, and not a popup. Items open listers and forms as further desktop windows.
  When a record is saved or deleted, every open lister of that entity refreshes (api.notify 'entitychanged').
  An entity without operations of its own uses the DEFAULT-ENTITYOPERATION set (Add, Edit, View, Delete).

Running standalone
------------------
  Open index.html from any static host or the file system. Nothing runs on a server.

Running inside CyborgDesktop
----------------------------
  See desktop/README.txt. The designer is a desktop application (CyborgDesignerForm); every lister,
  entity form, form designer, code editor and the project form opens as a desktop window of its own.

Files
-----
  index.html                    standalone page
  js/projectStore.js            the project behind loadFile / saveFile / listFiles / deleteFile (type, code)
  js/projectPersistence.js      local storage autosave, download / upload, space files (host provided)
  js/builderProject.js          the built-in project (generated from project/builder.cdp.json)
  js/os.js                      standalone host: windows + the designer api the forms use
  js/startup.js                 standalone startup
  js/menuRenderer.js            menu bars with dropdown submenus from a menulayout document
  js/frmMenuDesigner.js         the Menu Designer form (cyborgMenuDesigner with the menu datatype set)
  js/dialogs.js                 in-page alert / confirm / prompt (api.dialogAlert / dialogConfirm / dialogPrompt)
  js/frmBuild.js                the Build form (project -> .cdpkg.json package)
  tools/bundle.py               bundles index.html and everything it loads into one hosted HTML file
  js/formRenderer.js            form rendering (same file as CyborgShell's js/formRenderer.js)
  js/listRenderer.js            list rendering (same file as CyborgShell's js/listRenderer.js)
  js/cyborgDesigner.js          the drag and drop form layout designer
  js/cyborgMenuDesigner.js      the menu designer component (its own fork of the above)
  js/textEditor.js              the code / text editor
  js/frm*.js                    the designer's forms; each says its window size with Form_getWindowSize
  css/os.css                    standalone window styles only (not used inside CyborgDesktop)
  css/forms.css                 toolbar and project styles shared by the forms in any host
  desktop/                      the CyborgDesktop application and child window wrapper
  project/builder.cdp.json      the built-in project as a file

The designer api a form receives (objOS_a), the same in both hosts:
  element, isFunction, print, openForm(name, parameters, cb), closeForm(id), setFormTitle(id, title),
  loadFile / saveFile / listFiles / deleteFile (type, code ...), store(), project(),
  onProjectChanged(cb), projectChanged(), host ('standalone' or 'desktop')

(c) 2026 Cyborg Unicorn Pty Ltd.
