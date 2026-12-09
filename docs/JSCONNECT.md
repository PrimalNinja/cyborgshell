# jsconnect

A sealed connection between a web page and its server, end to end, that does not depend on what carries it. The
page fetches a script, runs a Diffie-Hellman handshake in trits, and from then on every request and every response is
BRICS under a 128 KB session ROM that only the two ends hold. Nothing after the handshake crosses the wire in the
clear: not the command, not the parameters, not the login, not the content, not the reply.

jsconnect is the reference implementation inside CyborgShell. It is three browser scripts and two PHP includes, all
plain ES5 and PHP 5.4+, no dependencies, no WebCrypto, no TLS required. The codecs are the UNINTELLIGENCE ones (BRICS,
microBRICS, the BRAINLESS rolling hash) and interoperate byte for byte with the CyborgUnicorn.UNINTELLIGENCE nuget and
with CyborgShell's own PHP port.

(c) 2026 Cyborg Unicorn Pty Ltd - UNINTELLIGENCE SOFTWARE LICENSE v1.2

## Where the switches are (December 2026)

The on / off switches are in `inc-env.php`, with the server's other settings:

| `inc-env.php` | Values | What it does |
|---|---|---|
| `JSCONNECT` | `TRUE` / `FALSE` | the sealed connection for commands and data |
| `JSCONNECTREQUIRED` | `TRUE` / `FALSE` | `TRUE` refuses any command that is not sealed (shell.exe and API callers too) |
| `JSCONNECTDH` | `TRUE` / `FALSE` | the page may make the connection by Diffie-Hellman key exchange (absent = `TRUE`) |
| `JSCONNECTPSK` | `TRUE` / `FALSE` | the page may make the connection with the pre-shared key instead (absent = `FALSE`); with both on, the page asks which |
| `KEYLOGIN` | `TRUE` / `FALSE` | members log in with two pictures |
| `ASSETDELIVERY` | `SEALED` / `PLAIN` / `STATIC` | how the page's files reach the browser |
| `BUNDLED` | `TRUE` / `FALSE` | `TRUE` serves the bundles (`system/assets-bundled.json`) in place of the files one by one (`system/assets.json`) |
| `MINIFIED`, `RELEASEDIRSUFFIX` | as before | minified files; the per-release folder suffix (what `STATIC` relies on for caching) |

The JSON files in `system/` keep only details and lists: `jsconnect.json` (material folder, exchanges, session life),
`keylogin.json` (signature size, whether password login stays), `assets.json` / `assets-bundled.json` (the lists),
`lockdown.json`, `zwt.json`. Where anything below says a JSON file's `enabled`, `required` or `delivery`, or "absent =
off", read the switch above.

## The version 2 encodings (December 2026)

Everything here now uses **BRICS2** and **microBRICS2** (the specifications: BRICS2 and microBRICS2, version 3.0 of
the BRICS documents). Each is the ordinary encoding against a ROM taken from the key file at a position drawn per
message, the position carried in front as a 2-byte position header read in the key file's start:

- the session ROM travels under `rollinghash + microBRICS2` with the exchanged secrets, interleaved, as key file
  (1024 bytes for four exchanges);
- every request and reply after that is `rollinghash + microBRICS2 + BRICS2`, both under the 128 KB session ROM, each
  layer taking its own ROM from its own position in it;
- where this document says BRICS or microBRICS below, read the version 2 encoding.

The position rule, the scheme step's `POSITIONS` and `RANGE`, and the encoder's 10 to 90 are in `docs/KEYLOGIN.md`
("ROM positions"). A sealed message is now about four times its plain size before base64 (it was about twice).

## What it is for

Https protects the pipe between the browser and whatever terminates TLS. It does not protect against the people who
own the TLS termination, the CDN, the reverse proxy, the hosting company, a box in the path with a trusted root
certificate on the client, or a certificate authority. It also needs certificates, renewals and a browser that agrees
with all of them. jsconnect makes the application's own traffic private between the page and the application's own
code on the server, whether the carrier is http, https or something else, and whoever is in between.

What it does not do: it does not authenticate the server to the page. A party that can rewrite the page's own script
on its way down owns the page, and a party in the middle of the handshake can run two handshakes and sit between. In
the order of key trust - a key from the office beats a key out of channel beats Diffie-Hellman - jsconnect is the
last of the three. It is the floor, not the ceiling, and it is a floor every website can have for the price of a
script.

## The files

| file | side | what |
| --- | --- | --- |
| `js/trits.js` | page | big numbers as trits: base 243 (5 trits per byte), products by table lookup, modular power in Montgomery form |
| `js/zoscii.js` | page | BRICS2 and microBRICS2 (over BRICS and microBRICS), the rolling hash, the scheme runner (a port of `inc-zoscii.php`) |
| `js/jsconnect.js` | page | the handshake, the session, sealing and opening |
| `inc-trits.php` | server | g ^ e mod m: gmp, else bcmath, else the same trit arithmetic in PHP |
| `inc-jsconnect.php` | server | the handshake, the session ROM, the sessions, opening and sealing |
| `inc-zoscii.php` | server | the codecs (already part of CyborgShell for ZWT) |
| `system/jsconnect.json` | server | the switch and the settings |
| `system/jsconnect/presharedkey.json` | server | the pre-shared key the server holds (only read with `JSCONNECTPSK` on; `docs/presharedkey.json.example`) |
| `tests/test-jsconnect.js`, `tests/test-trits.php` | tests | the page's scripts against a live server, the wire checked for plaintext; the arithmetic against gmp and bcmath; the pre-shared key in place of the exchange, and its refusals |
| `tests/test-jsconnect-choice.js` | tests | the choice form in headless chromium (playwright): dimming, typed and browsed keys, refusal, both methods connecting |

## The handshake

The group is as the configuration's `groupbytes` says; as shipped the 2048-bit MODP group of RFC 3526 (group 14), g = 2. Each side's private exponent is 256 random bits
(the page: 32 trit bytes, 160 trits, ~253 bits; the server: 32 bytes). There are N exchanges per handshake (N = 4 by
default, `exchanges` in the configuration, 1..256).

1. The page draws N private values a₁..aN and sends `jsconnect` with `{"publics": [hex(2^a₁ mod p), ...]}`.
2. The server checks each public value is in the group and not 1 or p-1, draws its own b₁..bN, computes the N shared
   secrets sᵢ = Aᵢ^bᵢ mod p, each as 256 big-endian bytes, and **interleaves** them byte by byte into the **micro
   ROM**: byte 0 of s₁, of s₂ ... of sN, then byte 1 of each, and so on - N × 256 bytes, 1024 for four. If that micro
   ROM lacks any nibble in its first 256 nibbles (odds about one in a million) the server answers "retry" and the page
   starts over with fresh values.
3. The server makes a **session ROM**: 128 KB of the system's random bytes XOR the bytes of a file from its material
   folder (a file chosen at random, its first 128 KB - an MP3 folder is as good as anything; `README.txt` is not material), made again until every byte value is
   present in its first 64 KB. It stores `{rom, created, seq: []}` under a 32-hex session id.
4. The server answers `{"publics": [hex(2^b₁ mod p), ...], "session": id, "rom": base64(microBRICS(rollinghash
   + session ROM) under the micro ROM)}`.
5. The page computes the same N shared secrets Bᵢ^aᵢ mod p, the same micro ROM, opens the session ROM, and holds
   `{session, rom, seq}` in the page's memory only. Nothing is written to `sessionStorage`, `localStorage` or a
   cookie, so a reload, a new tab, or a browser that restores its tabs all handshake again.

Why N exchanges and not one: every exchange adds 256 bytes of shared secret to the micro ROM, and an attacker who
solves one discrete logarithm has one secret's share of it, not the rest.

Why interleaved (6 December 2026; until then the secrets were XORed into 256 bytes): microBRICS2 now gives every
block its own offset into the whole key file (spec version 4), so all N × 256 bytes are used - four times the ROM for
the one delivery the micro ROM seals. Interleaving puts an equal share of every secret into any 256 nibbles a block
addresses, so no block rests on one exchange. What it gives up against the XOR: someone holding one secret knows
that secret's share of every block (a quarter, of four) where under the XOR they knew nothing until they held all
N. A modular power's bytes are uniformly spread over nibbles, so the interleaved ROM is too.

The arithmetic is in trits because a table of 243 × 243 products is a fixed lookup per trit byte and scales with the
square of the trit-byte count, like any schoolbook multiply, with no 32-bit or 53-bit overflow to think about in ES5.
One 2048-bit power with a 160-trit exponent is about 0.5 s in a current browser; a 4-exchange handshake is 8 of them,
run one per timer tick so the page can show "Securing the connection... k/8".

## The pre-shared key (9 December 2026)

Diffie-Hellman is the last of the three in the order of key trust; a key handed over in the office is the first.
With `JSCONNECTPSK` on, a key the two ends already hold replaces the Diffie-Hellman: it is the micro ROM the session
ROM comes sealed under, in place of the exchanged secrets. Nothing else differs.

**The choice is the user's, explicitly.** When the server offers the pre-shared key (`JSCONNECTPSK`), before anything
sealed is fetched the page shows a small form of jsconnect's own: *Diffie-Hellman key exchange* or *Pre-shared key*.
Neither is chosen for the user, so Connect is dimmed until one is; the three key boxes and the key file are dimmed
until *Pre-shared key* is chosen; a method the server has turned off is dimmed. A server offering Diffie-Hellman only
(`JSCONNECTPSK` off - the shipped setting) asks nothing and connects as it always did.

Where it is asked (10 December 2026):

- **Before the shell is in the page** (the assets delivered sealed): a card of jsconnect's own over the page, in the look
  of the login card. There is no style sheet yet - the page's come through the connection being made - so its style is
  embedded in `js/jsconnect.js` (`JSCONNECT_CARDSTYLE`, put in the head once as `#ge-jsconnectstyle`) and covers only the
  `gs-jsconnectcard` classes.
- **Once the shell is in the page** (an element `#ge-clioutput`, the terminal's output): as lines of the terminal right
  under its output (`gs-jsconnectline`, styled in `css/shell.css`) - not inside it, since the shell redraws its output
  line by line and would take the choice with it.

The key file can be browsed to or dropped on its slot. The elements carry `ge-` classes for the code (`ge-dh`, `ge-psk`,
`ge-key1..3`, `ge-keyslot`, `ge-keyfile`, `ge-connect`, `ge-error`) and `gs-jsconnect*` classes for the look.

**After the connection** the page's assets arrive through it. Once the page's body is in, the stub's progress
("Fetching assets... n/m") is a line of the terminal - a `div.ge-loadprogress` inside `#ge-clioutput` - in place of the
stub's line above the page, so the page is not pushed down; it goes when the page is done.

**The key** is the nuget's hand-typed microZOSCII key (`MicroZOSCII.FromBase62` / `ToBase62`): three strings of 54
base-62 characters, digits `0-9A-Za-z` in that order. Each string is one number, most significant character first,
written as 80 hex nibbles - the value mod 16^80, zero padded, as `Base62ChunkToHex` does (a string can be worth
slightly more than 16^80; the excess is dropped there and here alike). The three in order are the 240-nibble micro
ROM (carried as 120 bytes, high nibble first). Any 54 base-62 characters are a valid string, so a key can be made with
the nuget (`MicroZOSCII.ToBase62` of any 240 nibbles) or simply typed at random. A key lacking one of the sixteen
nibble values cannot carry microBRICS2; the page says so before sending anything, and a server holding one refuses
(for random keys the odds are about one in five million).

On the page the user types the three strings, or browses to the key file, which fills the three boxes (spaces and
line breaks a string picks up when copied are ignored). The server holds the same file as
`system/jsconnect/presharedkey.json`:

```json
{ "keys": ["<54 base-62>", "<54 base-62>", "<54 base-62>"] }
```

**The handshake:**

1. The page sends `jsconnect` with `{"method": "psk"}`.
2. The server makes a session ROM as in step 3 above and answers `{"session": id, "rom": base64(microBRICS2(rollinghash
   + session ROM) under the key)}` - exactly the Diffie-Hellman answer without the public values. Should the position
   drawn lack a value its headers need, the session ROM is drawn again (the key is fixed, so there is nothing to
   exchange again). The session file records `"method": "psk"`.
3. The page opens the session ROM under its key. From here on nothing differs from Diffie-Hellman.

A key other than the server's does not open the session ROM (the rolling hash does not hold), and the page puts the
choice to the user again, saying so. The key never crosses the wire. The method and the key are kept in the page's
memory only, like the session, so a session the server drops is made again the same way without asking; a reload
asks again.

**What is recorded:** a login (and a login passed on by a related site) records `"connection": "psk"` on the device key
and on the account's `"connected"`, beside `"dh"` and `"plain"`, so the site's keepers can see who connected by key.

The Diffie-Hellman request now carries `"method": "dh"` as well; a server reads anything that is not `"psk"` as
Diffie-Hellman, so either side may be older than the other.

## The wire after the handshake

Every ordinary request `{metadata, command, parameters}` becomes

```
{"metadata": [], "command": "s", "parameters": [
    {"name": "session", "value": "<32 hex>"},
    {"name": "content", "value": base64( BRICS( rollinghash(4) + JSON({seq, metadata, command, parameters}) ) under the session ROM )}
]}
```

and the ordinary response `{result, message, results, metadata}` comes back as

```
{"result": 0, "sealed": base64( BRICS( rollinghash(4) + JSON({seq, response: "<the ordinary response JSON as text>"}) ) under the session ROM )}
```

`seq` is a counter the page starts at 1 and increments per request. The server keeps the last 64 sequence numbers it
served for the session and refuses a request whose number it has seen or that is older than the oldest kept, so a
captured request cannot be replayed. The reply carries the request's `seq`, so a reply cannot be swapped for another.

BRICS (16-bit address per byte, blocks of 128..512 elements, each block re-offset into the ROM's sliding window, a
random prefix and suffix) means the same byte never looks the same twice and the sealed length does not give the
plaintext length to the byte. The integrity framing (BRAINLESS rolling hash inside the sealed block) means a
sealed block that opens at all is the one that was sent. The rolling hash is the only check: jsconnect uses no
CRC32, so a port of it (to the Z80, say) needs BRICS2 and microBRICS2 (each the ordinary BRICS or microBRICS behind a
2-byte position header), the rolling hash and nothing else - see "Porting to a small machine" below.

### Refusals and recovery

A sealed request that cannot be opened - unknown or expired session, bad bytes, a replayed `seq` - is answered in the
clear with `{"result": 1, "metadata": [{"name": "error", ...}, {"name": "jsconnect", "value": "reset"}]}`. The page
drops its session, handshakes again, and sends the request once more. With `required` on, any other plain `POST`
command gets the same answer, so a page that arrives without a session handshakes before it is served anything. A
`GET` is governed by `ENABLEGET` as before: an `<img>` fetching a served file cannot seal, and a host that wants
nothing plain turns `ENABLEGET` off.

The `jsconnect` command is always served plain (it is the handshake) and is served even on a locked-down site; the
command inside a sealed request is checked against the lockdown like any other.

## Configuration

`system/jsconnect.json` (absent = off, the shell as it always was):

```json
{
  "enabled": true,
  "required": true,
  "material": "system/jsconnect/material",
  "exchanges": 4,
  "groupbytes": 256,
  "ttl": 86400
}
```

* `enabled` - the page gets the three scripts and handshakes before its first request.
* `required` - every `POST` command but `jsconnect` must arrive sealed. Off, sealed and plain requests are both served
  (a transition setting; shell.exe and other API callers that do not seal keep working).
* `material` - a folder under the install whose files skew the session ROM. Absent or empty, the system's random
  bytes alone (which is already uniform; the material is belt and braces against a weak system generator).
* `exchanges` - Diffie-Hellman exchanges per handshake, 1..256.
* `groupbytes` - the size of the group each exchange is in, in bytes: 32, 64, 128, 256, 384 or 512 (256, 512, 1024,
  2048, 3072 or 4096 bits). Absent, or a size not in the list: 256. The micro ROM is `exchanges` x `groupbytes` bytes.
  The primes are `jsconnectGroupPrimes()` in `inc-jsconnect.php` and `JSCONNECT_GROUP_PRIMES` in `js/jsconnect.js`
  (the same list): 128 to 512 are the RFC 2409 / RFC 3526 groups, 32 and 64 the same form at that size. A group's
  size is what an exchange's strength rests on; many small exchanges only add where they travel by different routes.
* `ttl` - seconds a session is served for after its handshake. Sessions are files in
  `system/jsconnect/sessions/`; the folder is made on first use and must be writable.

The page reads `g_objCyborgShellConfig.jsconnect` (`enabled`, `exchanges`, `groupbytes`, `dh`, `psk`) from
`inc-jsconfig.php`. `dh` and `psk` are `inc-env.php`'s `JSCONNECTDH` and `JSCONNECTPSK`; the pre-shared key itself is
`system/jsconnect/presharedkey.json` (see "The pre-shared key").

## Using it from your own page

```html
<script src="js/trits.js"></script>
<script src="js/zoscii.js"></script>
<script src="js/jsconnect.js"></script>
<script>
var g_objCyborgShellConfig = { jsconnect: { enabled: true, exchanges: 4 } };
jsconnectStart(function(strStatus_a) { /* progress text */ }, function(blnOk_a, strError_a)
{
	// sealed from here on: send jsconnectSeal(request) where you sent request, open the reply with jsconnectUnseal(text)
});
</script>
```

* `jsconnectStart(fnStatus, cb)` - the session this page already made, or a new handshake; callers while one runs all
  hear its outcome.
* `jsconnectActive()` - true once there is a session.
* `jsconnectSeal(objRequest)` - the sealed request to send in place of `{metadata, command, parameters}`.
* `jsconnectUnseal(strResponseText)` - the ordinary response text, or `null` (the session has been dropped: start
  again and resend). A plain response passes through unchanged.
* `jsconnectReset()` - forget the session.

On the server, a request whose command is `s` is opened in `inc-initialisation.php` before anything reads it, so the
rest of the server sees the ordinary request; the output is buffered and sealed at shutdown. Nothing else changes.

## Speed

| | page (browser or node) | server gmp | server bcmath | server trits (PHP) |
| --- | --- | --- | --- | --- |
| one 2048-bit power | ~0.5 s | ~1 ms | ~1 s | ~3 s |
| a 4-exchange handshake | ~4.5 s wall, 8 powers | | | |

A host without gmp or bcmath still works (the same trit arithmetic in PHP) but takes about 25 s per handshake:
install one of them. `tritsWay()` says which is in use. After the handshake a sealed request costs the server one
128 KB ROM load (about 10 ms) and the codecs; the sealed bytes are about 2.1 × the plaintext plus base64.

## Threats, plainly

* **A passive observer anywhere on the path** sees handshake values and BRICS addresses. Nothing else.
* **An active party that rewrites the handshake** (two handshakes, one with each end) reads everything. That is
  Diffie-Hellman without authentication; jsconnect does not pretend otherwise. Pinning the server's public values out
  of channel, or a key from the office, closes it - and those can be laid on top of this.
* **An active party that rewrites the page's scripts on the way down** owns the page. Same as every web page ever
  served. Subresource integrity on the three scripts helps against a CDN; nothing helps against the origin.
* **Replay** is refused by `seq`. **Swapped replies** are refused by `seq` in the reply. **Tampered bytes** fail
  the rolling hash and the request is dropped.
* **A stolen session file** on the server is that session until its `ttl`. On the client the session ROM is never
  written anywhere: it is in the page's memory and goes with the page. The server deletes a session file that has
  not been used for longer than the `ttl` (at the next handshake) and one that is asked for past its `ttl`.

## Interoperability

The wire formats are the nuget's: `zbricsEncode`/`zbricsDecode` and `zmbricsEncode`/`zmbricsDecode`, and over them the
version 2 `zbrics2Encode`/`zbrics2Decode` and `zmbrics2Encode`/`zmbrics2Decode`, in `zoscii.js` and `inc-zoscii.php`
produce and consume each other's bytes (the test does both directions), so a client in C#, Z80 or anything else with
those codecs and a 2048-bit modular power can speak jsconnect to this server, and this page can speak it to any server
that implements the five steps above.

## Porting to a small machine (the Z80, say)

What a client has to have, and where each is written down in this package:

- A 2048-bit modular power, g ^ e mod m in RFC 3526 group 14, once per exchange (`exchanges` of them, 4 as shipped):
  `js/trits.js` / `inc-trits.php`. Any correct arithmetic will do - the server answers gmp, bcmath or trits alike.
- The rolling hash (4 bytes, the only integrity check; no CRC32): `zhashBytes` / `zhashVerify` in `js/zoscii.js` / `inc-zoscii.php`.
  - The framing a hashed step puts on before its encoding (`zschemeWrapIntegrity`, 6 Dec 2026): `[hash 4] + payload +
    [4 closing bytes]`. The rolling hash does not count the last byte of each of its four strides - the last four bytes
    of what it is given - so the payload is given four to lose: the hash is taken over payload + closing bytes, and every
    byte of the payload is counted. The closing bytes are a copy of the hash; the decoder checks the hash, checks the
    closing bytes equal it, and hands back the payload alone.
- microBRICS and BRICS, decode and encode: `zmbrics*` and `zbrics*`.
- The version 2 step in front of each (`zmbrics2*`, `zbrics2*`): 2 bytes of position header, then the ordinary encoding
  against the ROM the key file gives at that position.
  - BRICS2: the header is one address, 2 bytes little-endian, into the first 64 KB of the base ROM; the byte there is
    the position (0 to 100).
  - microBRICS2: the header is two 1-byte addresses into the base ROM's first 256 nibbles (the high nibble of each
    byte first); the first gives the position's low nibble, the second its high nibble.
  - The ROM at a position (`zromAt`): offset = (key file size / 100, rounded down) * position, in bytes; read from there
    (up to 32 KB for microBRICS2, 128 KB for BRICS2), carrying on from byte 0 at the end of the file. The division first:
    the sum stays inside 32 bits.
  - microBRICS2's body (spec version 4, 6 Dec 2026) is microBRICS with a 16-bit block offset: the file header is 8
    addresses (the first block's offset as four nibbles, lowest first; its size as two; the prefix and suffix lengths)
    and each block header 6 (the next block's offset, four nibbles; its size, two). The offset is folded onto the
    sliding window - for a ROM of 512 nibbles or more, its length less 256 - and a block's data addresses are 1 byte
    each into the 256 nibbles from there. Header addresses stay in the ROM's first 256 nibbles. With the exchanged
    key file (the N secrets interleaved, 1024 bytes for four) the ROM is 2048 nibbles; with a picture it is up to 65,536.
- The two schemes, in the order the steps run (`jsconnectMicroScheme` and `jsconnectSessionScheme` in `inc-jsconnect.php` and `js/jsconnect.js`):
  the session ROM comes down as `rollinghash + microBRICS2` with the exchanged secrets interleaved as the key file
  (N × 256 bytes); every
  request and reply after it is `rollinghash + microBRICS2 + BRICS2`, both under the session ROM.
- Memory: the session ROM is 128 KB and must be held (or paged) for as long as the session lasts; the exchanged key
  file is N × 256 bytes (1024 as shipped). A sealed message is about four times its plain size before base64.
- The envelope: JSON and base64, as in "The handshake" and "The wire after the handshake" above; `seq` counts up from 1.

`tests/test-jsconnect.js` runs the page's scripts against a live server and is the reference for a client's order
of calls; `tests/test-trits.php` checks the arithmetic three ways.
