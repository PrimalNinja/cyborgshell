# The key login

A member logs in with a signature, not a password. Two pictures of the member's own are the keys to the signature;
the pictures never leave the member's computer, and the server is only ever sent the signature.

(c) 2026 Cyborg Unicorn Pty Ltd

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
`lockdown.json`, `zwt.json`. Where anything below says a JSON file's `enabled`, `required` or `delivery`, or "absent =
off", read the switch above.

## What the member does

The gate (a site with `"gate": true` in `system/lockdown.json`) shows two picture slots, a login name, a slot for a
saved signature, and the buttons Log in, Register, Save signature (and Password where the site allows it). Buttons
that cannot be used yet are dimmed.

- **Register**: drop two JPEGs, type a login name, accept the terms, Register. A signature is made, the account is
  made with it, the browser keeps the name and the signature under the two pictures, the signature is offered to save
  as `<name>.signature`, and the member is in.
- **Log in** on the same browser: drop the same two pictures (either order). The name appears, Log in comes on. Only
  the signature is sent - not the name.
- **Another browser or computer**: drop two pictures (the same or others), then the saved signature file. The server
  says whose it is, the browser keeps it under those pictures, Log in comes on.
- A lost signature with no browser still holding it is a lost login. Recovery and a second factor come later.

The pictures must be the original files, byte for byte: a re-saved or re-compressed copy opens nothing. On a shared
computer they belong on a USB stick.

## The local security scheme (js/lss.js)

What the browser keeps (localStorage `cyborgshell.lss`, a list - one record per login kept there) is
`{username, signature}` encoded as rolling hash + microBRICS2 under picture 1 + BRICS2 under picture 2 (the codecs of
`js/zoscii.js`). These are the version 2 encodings: each thing encoded takes its ROM from a position in the picture drawn for it, 10 to
90 of the way through the file - up to 32 KB of picture 1 (65,536 nibbles), 128 KB of picture 2 - and carries the position in front as a
2-byte position header read in the picture's start. A picture's header, which pictures from one camera share, is
never the key. A picture under 8 KB is refused.

### ROM positions (any scheme)

A scheme step may carry `POSITIONS`, one whole number 0 to 100 per ROM, beside `ROMS`. It says where in the key file
that ROM starts. Absent, or 0, is the start of the file - what every scheme did before, so nothing that exists changes,
and the wire format is the same. The rule, identical on every machine (`zromAt` in `js/zoscii.js` and `inc-zoscii.php`):

- offset = (file size / 100, rounded down) * position, in bytes. Always a whole byte, for nibble (micro) ROMs too.
  The division comes first so the sum stays inside 32 bits.
- the ROM is read from that byte - 256 bytes for a micro ROM (32 KB for microBRICS2, whose block offsets are 16-bit:
  spec version 4, 6 Dec 2026), 128 KB for a byte ROM - and on reaching the end of the file carries on from byte 0.
- a file shorter than the ROM gives all of itself, from the offset round.

It is measured on the key file, which both sides hold whole; nothing about the message enters into it. It needs the
file's exact size in bytes (a filing system that only counts 128-byte records gives another offset). It is a selector,
not a secret: there are only 101 of them.

For the version 2 encodings (`BRICS2`, `MICROBRICS2`) the step's `POSITIONS` is where the base ROM - the one the
position header is read in - starts, and the step may carry `RANGE`: `[low, high]`, the positions the encoder draws
from (0 to 100 allowed, `[10, 90]` when absent). A decoder follows whatever the header gives.

### Decodes never refuse (6 December 2026)

A BRICS, microBRICS, BRICS2 or microBRICS2 decode hands back bytes whatever it is given. It does not judge its input:
whether the bytes are the message is for the step's hash (`INTEGRITY`) to say.

- 0 to 100 is what an encoder draws a position from. A decoder uses the position it reads, whatever it is: one above
  100 gives an offset past the end of the key file, which goes round it like any other read.
- An address past the end of the ROM goes round the ROM.
- A block takes the bytes its size says, or as many as the input still holds when it says more; the walk ends at the
  block that does not fit.
- The right key file and an untouched input give the message. The wrong key file, or a changed input, give other
  bytes - and under a hash step those are refused by the hash.

A scheme with no hash step therefore cannot tell a wrong key from a right one by whether the decode "worked": every
decode works. The schemes the shell and the forum use all carry a hash step.

The signature (`signaturebytes`, 2048 by default, set by the site and not by the member) is made from the scheme
itself: random bytes encoded under the two pictures, and a piece cut from the middle of that encoding, drawn again
until it holds every byte value. The same pictures give a different signature each time, so the pictures alone are not
the login - the saved signature is what moves it to another computer.

## The server (inc-keylogin.php)

`system/keylogin.json` (absent = off; `docs/keylogin.json.example`):

```json
{ "enabled": true, "signaturebytes": 2048, "passwordlogin": true }
```

- `passwordlogin`: the `login` command still served for accounts that have a password (a site's keepers); false =
  refused. `register` by password is refused whenever the key login is on.

Commands (the signature as base64 in `content`):

- `keyregister <login name> [display name]` - the account as `register` makes it (its checks, the terms, the
  fan-out to related sites) with a password nobody is told, and the signature kept in the key store.
- `keylogin` - logs in the account the signature belongs to; answers as `login` does (device key, name, token).
- `keyverify` - says whose signature it is (metadata `username`) without logging in.

Every login is recorded on the account as it is granted (`cmdLoginGrant`): `connected` = `{ datetime, connection,
provedby }` for the latest one, and the same two facts on its device key. `connection` is `dh` (the sealed connection,
its keys exchanged) or `plain`; `provedby` is `keys` (this login), `password`, or `token` (a login passed on by a
related site). The Forum shows it to keepers in its Members list.

Messages: ERR_KEYINVALID, ERR_KEYSIGNATURE, MSG_KEYREGISTERED in all 31 languages. With jsconnect on, all of it
travels sealed like everything else.

## The key store (inc-keystore.php) - a stub

Two functions, which is all the rest of the server knows:

```php
keystoreStore($strId, $strSignature)   // keep the signature for an id (a user key); true when kept
keystoreVerify($strSignature)          // the id the signature belongs to, '' for nobody
```

For now they keep the keys on this server; the key validation server takes their place behind the same two
functions (the signature passed to it, a yes or no - and whose - passed back).

What the stub keeps, per id, in `system/keystore/<hash>-<id>.json` - never the signature itself:

- `hash`: the signature's external rolling hash, which is also what a presented signature is looked up by;
- `signature`: the signature encoded against itself (BRICS2, the signature as its own key file) with its rolling hash
  inside - ZOSCII signature mode.

A presented signature is a member's when all three agree: the external hash, the internal hash, and the stored
encoding decoding under the presented signature back to the presented signature.

## Tests

`tests/test-keylogin.js` (33): the page's scripts in node against a live server - the scheme, the signature,
register / log in / verify, what the key store holds, the refusals, `passwordlogin` on and off, the feature off.
The Forum's smoke test drives the gate itself in Chromium over the sealed connection.

## Not done yet

- the key validation server (the stub stands in);
- a second factor, and signature recovery;
- the minimal page stub with every other asset delivered over the sealed session;
- a limit on how often a browser may present signatures.
