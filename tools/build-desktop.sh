#!/bin/sh
# build-desktop.sh - the desktop's components, from its readable sources in the desktop project (home/desktop) to the
# minified builds everyone runs, on the d: volume (d/). Each .js is minified with Closure Compiler (compiler.jar) and
# given the copyright header; other files (desktop.css) are copied as they are.
# A file that fails to compile is reported and its build in d/ left as it was (the live desktop isn't broken by it).
#
# usage: sh tools/build-desktop.sh [compiler.jar] [copyright.txt]
#        (run from CyborgShell's folder; defaults: tools/compiler.jar, tools/copyright.txt)

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
COMPILER="${1:-$ROOT_DIR/tools/compiler.jar}"
HEADER="${2:-$ROOT_DIR/tools/copyright.txt}"
SOURCE_DIR="$ROOT_DIR/home/desktop"
TARGET_DIR="$ROOT_DIR/d"
WORK_FILE="$(mktemp)"
FAILED=0
BUILT=0

if [ ! -f "$COMPILER" ]; then
	echo "compiler.jar not found: $COMPILER"
	exit 1
fi
if [ ! -f "$HEADER" ]; then
	echo "copyright header not found: $HEADER"
	exit 1
fi
mkdir -p "$TARGET_DIR"

for SOURCE in "$SOURCE_DIR"/*; do
	NAME="$(basename "$SOURCE")"
	case "$NAME" in
		*.js)
			rm -f "$WORK_FILE"
			if java -jar "$COMPILER" --js="$SOURCE" --js_output_file="$WORK_FILE" 2>/tmp/build-desktop.err; then
				cat "$HEADER" "$WORK_FILE" > "$TARGET_DIR/$NAME"
				BUILT=$((BUILT + 1))
				echo "built   $NAME"
			else
				FAILED=$((FAILED + 1))
				echo "FAILED  $NAME (d/$NAME left as it was)"
				head -5 /tmp/build-desktop.err
			fi
			;;
		*.md)
			# the project's own notes (GUIDELINES.md): not shipped on d:
			;;
		*)
			cp "$SOURCE" "$TARGET_DIR/$NAME"
			echo "copied  $NAME"
			;;
	esac
done
rm -f "$WORK_FILE"

echo ""
echo "$BUILT built into d/, $FAILED failed"
[ "$FAILED" -eq 0 ]
