The Application Builder inside CyborgDesktop
============================================

Where it is
  The Application Builder lives in the builder project (home/builder), a space shared with the maintainers only
  (julian and sysadmin for now). Only those who have that project can read its files - through the b: volume - and
  only they see the Application Builder tile in the desktop's launcher (under Development). Everyone else gets none
  of it. Applications built with it will become packages people can install (later).

  tools/applicationbuilder (this folder) is the master copy, and still runs standalone from index.html.
  tools/build-builder.sh (or .bat) copies what the desktop needs from here into the builder project, flat:
  js/*.js, css/*.css (but os.js, startup.js and os.css, which are the standalone page's), desktop/*.js and the
  built-in project. Change things here, then run it.

How it runs
  CyborgDesignerForm is the application: a small window with the DEVELOPER and MAIN bars. It loads the builder's
  libraries and stylesheets from b: (once per page; from the space only if they aren't there, for an install copied
  into a space), the shell's own formRenderer.js and listRenderer.js from js/, creates the project store (local
  storage autosave; space files for Open / Save), and gives the builder's forms an api that maps onto the desktop:
  openForm opens a CyborgDesignerChildForm (a desktop window) wrapping the builder's form, closeForm /
  setFormTitle act on that window, and the file calls go to the project.

  CyborgDesignerChildForm constructs the wrapped form with that api and forwards every Form_ event the desktop
  raises (onLoad, canClose, onBeforeClose, onFocus, onResize, getWindowSize...). Forms that allow a single instance
  (the Project form) are brought to the front instead of opened twice.

Packages (building and running applications)
  The builder's Build item writes a package to n: through the host's savePackage (api.saveFile('n:...')), reading
  the runtime files it embeds through readRuntimeFile (b:, and the shell's js/ for the two renderers). On the
  desktop side (home/desktop, built into d:):
    packagesform.js        PackagesForm: the developer's NON-PRODUCTION (n:) / PRODUCTION (p:) lists and the
                           run / deploy / remove / delete / archive (zip) / upload operations
    cyborgappform.js       CyborgAppForm: runs a package (p: or n:) - its MAIN menu, forms as windows, data in the
                           user's space as <code>-prod.data.json / -dev.data.json
    cyborgappchildform.js  the window wrapper for a running application's forms (the builder's own wrapper is in
                           b:, which people without the builder can't read)
    zipstore.js            a small zip writer/reader (store method) for archive and upload
  desktop.js: Packages tile under Development (requires 'builder'), production packages listed for everyone
  under Applications (from dir p:), the launcher redrawn when the lists arrive or change.
  Server (inc-env.php, inc-utils.php, inc-routing.php): PACKAGES_DIRNAME = packages; packages/dev is the n:
  volume (developers only, read and write), packages/prod is the p: volume (everyone reads, developers write);
  copy n:x p:x copies between them. isDeveloper() is hasBuilder() for now - the one place to widen it later.
  Tests: tests/test-packages.js (build -> n: -> deploy -> p: -> run -> data in the space).

Notes
  - The shell's js/listRenderer.js now has the "api.isFunction(m_cbOnClick)" fix too: the two copies are the same.
  - Nothing of the builder is written to the server except project files you save to a space and packages you
    build (n:) or deploy (p:).
  - After changing home/desktop run tools/build-desktop.sh (Closure Compiler, --language_out=ECMASCRIPT5 so the
    builds stay ES5 as the originals were) to rebuild d/. d/ in this package is built that way from home/desktop;
    tools/copyright.txt holds the header the builds carry. The jar: npm package google-closure-compiler-java
    (compiler.jar inside it) or the Closure Compiler release.
