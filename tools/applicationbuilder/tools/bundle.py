#!/usr/bin/env python3
# tools/bundle.py - bundles the standalone designer into one self-contained HTML file (jQuery from cdnjs).
# Usage: python3 tools/bundle.py [out.html]   (run from the builder folder)
# (c) 2026 Cyborg Unicorn Pty Ltd.
import re, sys
h = open('index.html').read()
def css(m):
    return '<style>\n' + open(m.group(1)).read() + '\n</style>'
h = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, h)
h = re.sub(r'<link href="([^"]+)" rel="stylesheet">', css, h)
h = h.replace('<script src="3p/jquery-3.7.1.min.js"></script>', '<script src="https://cdnjs.cloudflare.com/ajax/libs/jquery/3.7.1/jquery.min.js"></script>')
h = re.sub(r'<script src="(js/[^"]+)"></script>', lambda m: '<script>\n' + open(m.group(1)).read().replace('</script>', '<\\/script>') + '\n</script>', h)
h = h.replace('<head>', '<head>\n    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n    <style>\n        :root { color-scheme: light; }\n        html, body { background: #ffffff !important; color: #212529 !important; }\n        input, textarea, select, button { color: #212529; }\n    </style>', 1)
out = sys.argv[1] if len(sys.argv) > 1 else 'cyborg-designer.html'
open(out, 'w').write(h)
print(out, len(h))
