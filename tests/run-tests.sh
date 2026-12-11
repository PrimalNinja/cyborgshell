#!/bin/sh
# CyborgShell tests, against a disposable copy of the site (the repository is never written to).
# usage: sh tests/run-tests.sh      needs php-cli; node (and network for acorn) for the node and ES5 tests

TESTS_DIR=$(cd "$(dirname "$0")" && pwd)
ROOT_DIR=$(dirname "$TESTS_DIR")
PORT=${CS_TEST_PORT:-8765}
WORK_DIR=$(mktemp -d)
SITE_DIR="$WORK_DIR/site"
BASE_URL="http://127.0.0.1:$PORT/"
FAILED=0
SERVER_PID=""
SERVER2_PID=""

cleanup()
{
	if [ -n "$SERVER_PID" ]; then kill "$SERVER_PID" 2>/dev/null; fi
	if [ -n "$SERVER2_PID" ]; then kill "$SERVER2_PID" 2>/dev/null; fi
	rm -rf "$WORK_DIR"
}
trap cleanup EXIT

run()
{
	echo ""
	if ! "$@"; then FAILED=$((FAILED + 1)); fi
}

mkdir -p "$SITE_DIR"
(cd "$ROOT_DIR" && tar cf - --exclude=./tests --exclude=./3p/traineddata .) | (cd "$SITE_DIR" && tar xf - 2>/dev/null)

run php "$TESTS_DIR/test-php-compat.php" "$ROOT_DIR"
run php "$TESTS_DIR/test-zwt.php" "$ROOT_DIR"
run php "$TESTS_DIR/test-lockdown.php" "$ROOT_DIR"
run php "$TESTS_DIR/test-trits.php" "$ROOT_DIR"

php -S "127.0.0.1:$PORT" -t "$SITE_DIR" >"$WORK_DIR/server.log" 2>&1 &
SERVER_PID=$!
for ATTEMPT in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
	if php -r "exit(@file_get_contents('$BASE_URL') === false ? 1 : 0);"; then break; fi
	sleep 0.25
done

run php "$TESTS_DIR/test-json-interface.php" "$BASE_URL" "$SITE_DIR"

# single login across two sites: a second copy of the site on a second server, the two configured as peers of each other
SITE2_DIR="$WORK_DIR/site2"
PORT2=$((PORT + 1))
BASE2_URL="http://127.0.0.1:$PORT2/"
mkdir -p "$SITE2_DIR"
(cd "$ROOT_DIR" && tar cf - --exclude=./tests --exclude=./3p/traineddata .) | (cd "$SITE2_DIR" && tar xf - 2>/dev/null)
php -S "127.0.0.1:$PORT2" -t "$SITE2_DIR" >"$WORK_DIR/server2.log" 2>&1 &
SERVER2_PID=$!
for ATTEMPT in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
	if php -r "exit(@file_get_contents('$BASE2_URL') === false ? 1 : 0);"; then break; fi
	sleep 0.25
done
run php "$TESTS_DIR/test-zwt-sites.php" "$BASE_URL" "$SITE_DIR" "$BASE2_URL" "$SITE2_DIR"

if command -v node >/dev/null 2>&1; then
	NODE_DIR="$WORK_DIR/node"
	mkdir -p "$NODE_DIR"
	if (cd "$NODE_DIR" && npm install --silent --no-audit --no-fund acorn jsdom@24 three@0.128.0 >/dev/null 2>&1); then
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-es5.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-cubes.js" "$ROOT_DIR" "$ROOT_DIR/home/desktop"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-robotbattle.js" "$ROOT_DIR" "$ROOT_DIR/home/desktop"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-launcher.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-jobj3d.js" "$ROOT_DIR/home/desktop"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-demo.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-mapproviders.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-maplayers.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-formrecord.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-formrecord-relations.js"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-keyboard.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-shooter.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-taskbar.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-container-applications.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-application-api.js" "$ROOT_DIR"
		# the application registry: the core, the accessors and their version rule, registerAPI, loadApplication, loadApplicationsByJSON
		run node "$TESTS_DIR/test-applications.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-texteditor.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-textedit.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-settings-youtube.js" "$ROOT_DIR"
		# the standalone Application Builder (tools/applicationbuilder) in a headless browser under php -S: the forms' chrome and the entity js beside its layout
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/builder-smoke.js"
		# every tile of every bundle beside this checkout (../<project>/app/<key>) in a headless browser: the UI contract (toolbars, dimming, no bottom rows, no notes)
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/chrome-audit.js"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-formrenderer-types.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-formrenderer-choices.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-wiki.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-plaintext.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-toolbarfit.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-clipboard.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-windows.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-background.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-tablesetups.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-csbundles.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-csconfig-gui.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-localdata.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-zwt.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-keyencoder.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-jsdir.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-taps.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-appbuilder.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-packages.js" "$ROOT_DIR"
		run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-todo.js" "$ROOT_DIR"
		run node "$TESTS_DIR/test-drive-space.js" "$ROOT_DIR"
		run node "$TESTS_DIR/test-tabs.js" "$ROOT_DIR"
	fi
	run node "$TESTS_DIR/test-node-port.js" "$BASE_URL" "$ROOT_DIR"
	run node "$TESTS_DIR/test-transformers.js" "$ROOT_DIR"
	run node "$TESTS_DIR/test-apikeys.js" "$ROOT_DIR"
	run node "$TESTS_DIR/test-focus.js" "$ROOT_DIR"
	run node "$TESTS_DIR/test-throttle.js" "$BASE_URL" "$ROOT_DIR"
	# jsconnect end to end: its own php -S with sealing required, the page's scripts in node, the wire checked for plaintext
	run node "$TESTS_DIR/test-jsconnect.js" "$ROOT_DIR"
	# jsconnect's choice of key exchange (Diffie-Hellman or pre-shared keys) in a headless browser: the form, its dimming, typed and browsed keys
	run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-jsconnect-choice.js" "$ROOT_DIR"
	# the page's assets through the entry point: the stub page, the list, the connect stage in the clear, the rest sealed
	run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-assets.js" "$ROOT_DIR"
	# the naming rule: code binds to ge- (gb-) classes only, never to a style (gs-), so a style can be changed without breaking anything
	run node "$TESTS_DIR/test-binding.js" "$ROOT_DIR"
	# our own base style and window resizing against the originals they took the place of (3p/), in a headless browser: skipped without playwright
	run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-cyborgbootstrap.js" "$ROOT_DIR"
	run env NODE_PATH="$NODE_DIR/node_modules" node "$TESTS_DIR/test-cyborgui.js" "$ROOT_DIR"
	# the key login end to end: its own php -S with keylogin on, the page's scripts in node (the local scheme, the key store, the refusals)
	run node "$TESTS_DIR/test-keylogin.js" "$ROOT_DIR"
fi

echo ""
if [ "$FAILED" = "0" ]; then echo "ALL TEST GROUPS PASSED"; else echo "$FAILED TEST GROUP(S) FAILED"; fi
exit "$FAILED"
