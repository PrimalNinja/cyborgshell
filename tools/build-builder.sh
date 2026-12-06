#!/bin/sh
# build-builder.sh - the Application Builder for CyborgDesktop: copies what the desktop needs from the standalone
# Application Builder (tools/applicationbuilder, the master copy, which still runs on its own from its index.html)
# into the builder project (home/builder, the b: volume - shared with the maintainers only). Spaces are flat, so the
# js/, css/ and desktop/ files all go into the one folder. The standalone-only files (os.js, startup.js, os.css,
# index.html, 3p/) stay where they are.
#
# usage: sh tools/build-builder.sh        (from CyborgShell's folder)

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE_DIR="$ROOT_DIR/tools/applicationbuilder"
TARGET_DIR="$ROOT_DIR/home/builder"
COPIED=0

mkdir -p "$TARGET_DIR"

for FILE in "$SOURCE_DIR"/js/*.js "$SOURCE_DIR"/css/*.css "$SOURCE_DIR"/desktop/*.js "$SOURCE_DIR"/project/*.json; do
	NAME="$(basename "$FILE")"
	case "$NAME" in
		os.js|startup.js|os.css)
			;;
		*)
			cp "$FILE" "$TARGET_DIR/$NAME"
			COPIED=$((COPIED + 1))
			;;
	esac
done

echo "$COPIED files copied into the builder project (home/builder)"
