// ========== FINAL CRYPTO BENCHMARK WITH OPTIMIZED BYETONG ==========
// CryptoJS vs ZOSCII vs Optimized Byetong

var TEST_SIZE = 500;
var MESSAGE_SIZE = 512;
var ROM_SIZE = 65536;

var testMessage = null;
var CryptoJS = null;

var results = {
	zoscii: { encodeOps: 0, decodeOps: 0, sizeRatio: 0, correct: true },
	byetong: { encryptOps: 0, decryptOps: 0, sizeRatio: 0, correct: true },
	aes: { encryptOps: 0, decryptOps: 0, sizeRatio: 0, correct: true },
	sha256: { hashOps: 0, correct: true }
};

// ========== LOAD CRYPTOJS FROM CDN ==========
function loadCryptoJS(callback) {
	api.print("📦 Loading CryptoJS from CDN...");

	var script = document.createElement('script');
	script.src = 'https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js';
	script.onload = function() {
		CryptoJS = window.CryptoJS;
		api.print("✓ CryptoJS loaded successfully");
		callback();
	};
	script.onerror = function() {
		api.print("✗ Failed to load CryptoJS from CDN");
		useFallbackCrypto();
		callback();
	};
	document.head.appendChild(script);
}

function useFallbackCrypto() {
	window.CryptoJS = {
		AES: {
			encrypt: function(data, key) {
				var result = '';
				for (var i = 0; i < data.length; i++) {
					var charCode = data.charCodeAt(i) ^ key.charCodeAt(i % key.length);
					result += String.fromCharCode(charCode);
				}
				return { toString: function() { return btoa(result); } };
			},
			decrypt: function(data, key) {
				var decoded = atob(data.toString());
				var result = '';
				for (var i = 0; i < decoded.length; i++) {
					var charCode = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
					result += String.fromCharCode(charCode);
				}
				return { toString: function() { return result; } };
			}
		},
		SHA256: function(data) {
			var hash = 0;
			for (var i = 0; i < data.length; i++) {
				hash = ((hash << 5) - hash) + data.charCodeAt(i);
				hash = hash & hash;
			}
			return { toString: function() { return hash.toString(16).padStart(8, '0'); } };
		}
	};
	CryptoJS = window.CryptoJS;
}

// ========== ZOSCII IMPLEMENTATION ==========
var zosciiData = null;

function initializeZOSCII() {
	var rom = new Uint8Array(ROM_SIZE);
	for (var i = 0; i < ROM_SIZE; i++) {
		rom[i] = Math.floor(Math.random() * 256);
	}

	var bytePositions = new Array(256);
	for (var b = 0; b < 256; b++) bytePositions[b] = [];
	for (var i = 0; i < ROM_SIZE; i++) {
		bytePositions[rom[i]].push(i);
	}

	for (var b = 0; b < 256; b++) {
		if (bytePositions[b].length === 0) {
			var pos = Math.floor(Math.random() * ROM_SIZE);
			rom[pos] = b;
			bytePositions[b] = [pos];
		}
	}

	zosciiData = { rom: rom, positions: bytePositions };
}

function zosciiEncodeBytes(bytes) {
	var encoded = new Uint16Array(bytes.length);
	var positions = zosciiData.positions;
	var randomBytes = new Uint8Array(bytes.length);
	crypto.getRandomValues(randomBytes);

	for (var i = 0; i < bytes.length; i++) {
		var byte = bytes[i];
		var posArray = positions[byte];
		var randomIndex = randomBytes[i] % posArray.length;
		encoded[i] = posArray[randomIndex];
	}

	return encoded;
}

function zosciiDecodeBytes(encoded) {
	var result = new Uint8Array(encoded.length);
	var rom = zosciiData.rom;

	for (var i = 0; i < encoded.length; i++) {
		result[i] = rom[encoded[i]];
	}

	return result;
}

// ========== OPTIMIZED BYETONG IMPLEMENTATION ==========
var byetongData = null;

function initializeByetong() {
	var hex = "0123456789ABCDEF";
	var arr = hex.split('');
	for (var i = arr.length - 1; i > 0; i--) {
		var j = Math.floor(Math.random() * (i + 1));
		var temp = arr[i];
		arr[i] = arr[j];
		arr[j] = temp;
	}

	var charToIdx = {};
	for (var i = 0; i < 16; i++) {
		charToIdx[arr[i]] = i;
	}

	byetongData = {
		basePerm: arr.join(''),
		charToIdx: charToIdx,
		startPos: 4,
		interval: 3
	};
}

function transposeSegmentOptimized(permArr, position) {
	var result = new Array(16);
	var writeIdx = 0;

	for (var i = position + 1; i < 16; i++) {
		result[writeIdx++] = permArr[i];
	}

	for (var i = position; i >= 0; i--) {
		result[writeIdx++] = permArr[i];
	}

	return result;
}

function fastIndexOf(permArr, char, charToIdx) {
	var expectedIdx = charToIdx[char];
	if (permArr[expectedIdx] === char) {
		return expectedIdx;
	}

	for (var i = 0; i < 16; i++) {
		if (permArr[i] === char) return i;
	}
	return -1;
}

function byetongEncrypt(message) {
	var permArr = byetongData.basePerm.split('');
	var startPos = byetongData.startPos;
	var interval = byetongData.interval;
	var cipher = '';

	for (var i = 0; i < message.length; i++) {
		var charCode = message.charCodeAt(i);
		var hex1 = ((charCode >> 4) & 0xF).toString(16).toUpperCase();
		var hex2 = (charCode & 0xF).toString(16).toUpperCase();

		// Process first hex digit
		var pos1 = fastIndexOf(permArr, hex1, byetongData.charToIdx);
		var startChar = permArr[startPos];
		var startPosIdx = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		var mod1 = (pos1 + startPosIdx) % 16;
		var cipherVal1 = (mod1 + interval) % 16;
		cipher += cipherVal1.toString(16).toUpperCase();

		permArr = transposeSegmentOptimized(permArr, pos1);
		var currentStartPos = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		if (currentStartPos > 0) {
			var movedChar = permArr[currentStartPos];
			for (var j = currentStartPos; j > 0; j--) {
				permArr[j] = permArr[j - 1];
			}
			permArr[0] = movedChar;
		}

		// Process second hex digit
		var pos2 = fastIndexOf(permArr, hex2, byetongData.charToIdx);
		startChar = permArr[startPos];
		startPosIdx = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		var mod2 = (pos2 + startPosIdx) % 16;
		var cipherVal2 = (mod2 + interval) % 16;
		cipher += cipherVal2.toString(16).toUpperCase();

		permArr = transposeSegmentOptimized(permArr, pos2);
		currentStartPos = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		if (currentStartPos > 0) {
			movedChar = permArr[currentStartPos];
			for (var j = currentStartPos; j > 0; j--) {
				permArr[j] = permArr[j - 1];
			}
			permArr[0] = movedChar;
		}
	}

	return { cipher: cipher, startPerm: byetongData.basePerm, startPos: startPos, interval: interval };
}

function byetongDecrypt(cipherData) {
	var cipher = cipherData.cipher;
	var permArr = cipherData.startPerm.split('');
	var startPos = cipherData.startPos;
	var interval = cipherData.interval;
	var plaintext = '';

	for (var i = 0; i < cipher.length; i += 2) {
		if (i + 1 >= cipher.length) break;

		var cipherHex1 = cipher[i];
		var cipherHex2 = cipher[i + 1];
		var cipherVal1 = parseInt(cipherHex1, 16);
		var cipherVal2 = parseInt(cipherHex2, 16);

		// Decrypt first hex digit
		var startChar = permArr[startPos];
		var startPosIdx = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		var mod1 = (cipherVal1 - interval + 16) % 16;
		var pos1 = (mod1 - startPosIdx + 16) % 16;
		var hex1 = permArr[pos1];

		permArr = transposeSegmentOptimized(permArr, pos1);
		var currentStartPos = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		if (currentStartPos > 0) {
			var movedChar = permArr[currentStartPos];
			for (var j = currentStartPos; j > 0; j--) {
				permArr[j] = permArr[j - 1];
			}
			permArr[0] = movedChar;
		}

		// Decrypt second hex digit
		startChar = permArr[startPos];
		startPosIdx = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		var mod2 = (cipherVal2 - interval + 16) % 16;
		var pos2 = (mod2 - startPosIdx + 16) % 16;
		var hex2 = permArr[pos2];

		plaintext += String.fromCharCode(parseInt(hex1 + hex2, 16));

		permArr = transposeSegmentOptimized(permArr, pos2);
		currentStartPos = fastIndexOf(permArr, startChar, byetongData.charToIdx);
		if (currentStartPos > 0) {
			movedChar = permArr[currentStartPos];
			for (var j = currentStartPos; j > 0; j--) {
				permArr[j] = permArr[j - 1];
			}
			permArr[0] = movedChar;
		}
	}

	return plaintext;
}

// ========== TEST FUNCTIONS ==========
function generateTestMessage() {
	var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ';
	var result = '';
	for (var i = 0; i < MESSAGE_SIZE; i++) {
		result += chars[Math.floor(Math.random() * chars.length)];
	}
	return result;
}

function byteSize(str) {
	return new TextEncoder().encode(str).length;
}

function arraysEqual(a, b) {
	if (a.length !== b.length) return false;
	for (var i = 0; i < a.length; i++) {
		if (a[i] !== b[i]) return false;
	}
	return true;
}

function testZOSCII() {
	api.print("🧪 Testing ZOSCII...");

	var testBytes = new TextEncoder().encode(testMessage);

	var start = performance.now();
	var encoded = null;
	for (var i = 0; i < TEST_SIZE; i++) {
		encoded = zosciiEncodeBytes(testBytes);
	}
	var encodeTime = performance.now() - start;
	results.zoscii.encodeOps = Math.floor((TEST_SIZE / encodeTime) * 1000);

	start = performance.now();
	for (var i = 0; i < TEST_SIZE; i++) {
		var decoded = zosciiDecodeBytes(encoded);
	}
	var decodeTime = performance.now() - start;
	results.zoscii.decodeOps = Math.floor((TEST_SIZE / decodeTime) * 1000);

	results.zoscii.sizeRatio = (encoded.length * 2 / testBytes.length).toFixed(2);

	var testEncoded = zosciiEncodeBytes(testBytes);
	var testDecoded = zosciiDecodeBytes(testEncoded);
	results.zoscii.correct = arraysEqual(testBytes, testDecoded);

	api.print("   Encode: " + results.zoscii.encodeOps.toLocaleString() + " ops/sec");
	api.print("   Decode: " + results.zoscii.decodeOps.toLocaleString() + " ops/sec");
	api.print("   Size: " + results.zoscii.sizeRatio + "x");
	api.print("   Correct: " + (results.zoscii.correct ? "✓" : "✗"));
}

function testByetong() {
	api.print("🧪 Testing Byetong (Optimized)...");

	var start = performance.now();
	var encrypted = null;
	for (var i = 0; i < TEST_SIZE; i++) {
		encrypted = byetongEncrypt(testMessage);
	}
	var encryptTime = performance.now() - start;
	results.byetong.encryptOps = Math.floor((TEST_SIZE / encryptTime) * 1000);

	start = performance.now();
	var decrypted = null;
	for (var i = 0; i < TEST_SIZE; i++) {
		decrypted = byetongDecrypt(encrypted);
	}
	var decryptTime = performance.now() - start;
	results.byetong.decryptOps = Math.floor((TEST_SIZE / decryptTime) * 1000);

	results.byetong.sizeRatio = (encrypted.cipher.length / byteSize(testMessage)).toFixed(2);

	var testDecrypt = byetongDecrypt(byetongEncrypt(testMessage));
	results.byetong.correct = (testDecrypt === testMessage);

	api.print("   Encrypt: " + results.byetong.encryptOps.toLocaleString() + " ops/sec");
	api.print("   Decrypt: " + results.byetong.decryptOps.toLocaleString() + " ops/sec");
	api.print("   Size: " + results.byetong.sizeRatio + "x");
	api.print("   Correct: " + (results.byetong.correct ? "✓" : "✗"));
}

function testAES() {
	api.print("🧪 Testing CryptoJS AES-256...");

	var key = "testkey1234567890testkey1234567890";

	var start = performance.now();
	var encrypted = null;
	for (var i = 0; i < TEST_SIZE; i++) {
		encrypted = CryptoJS.AES.encrypt(testMessage, key);
	}
	var encryptTime = performance.now() - start;
	results.aes.encryptOps = Math.floor((TEST_SIZE / encryptTime) * 1000);

	start = performance.now();
	for (var i = 0; i < TEST_SIZE; i++) {
		var decrypted = CryptoJS.AES.decrypt(encrypted, key);
		var plaintext = decrypted.toString(CryptoJS.enc.Utf8);
	}
	var decryptTime = performance.now() - start;
	results.aes.decryptOps = Math.floor((TEST_SIZE / decryptTime) * 1000);

	results.aes.sizeRatio = (encrypted.toString().length / byteSize(testMessage)).toFixed(2);

	var testDecrypt = CryptoJS.AES.decrypt(
	CryptoJS.AES.encrypt(testMessage, key),
	key
	).toString(CryptoJS.enc.Utf8);
	results.aes.correct = (testDecrypt === testMessage);

	api.print("   Encrypt: " + results.aes.encryptOps.toLocaleString() + " ops/sec");
	api.print("   Decrypt: " + results.aes.decryptOps.toLocaleString() + " ops/sec");
	api.print("   Size: " + results.aes.sizeRatio + "x");
	api.print("   Correct: " + (results.aes.correct ? "✓" : "✗"));
}

function testSHA256() {
	api.print("🧪 Testing CryptoJS SHA-256...");

	var start = performance.now();
	for (var i = 0; i < TEST_SIZE; i++) {
		var hash = CryptoJS.SHA256(testMessage + i);
	}
	var hashTime = performance.now() - start;
	results.sha256.hashOps = Math.floor((TEST_SIZE / hashTime) * 1000);

	api.print("   Hash: " + results.sha256.hashOps.toLocaleString() + " ops/sec");
}

function displayResults() {
	api.print("");
	api.print("=".repeat(70));
	api.print("⚡ JAVASCRIPT CRYPTO PERFORMANCE COMPARISON");
	api.print("   (CryptoJS 4.1.1 vs ZOSCII vs Byetong Optimized)");
	api.print("=".repeat(70));
	api.print("");

	api.print("📊 PERFORMANCE SUMMARY (Operations/Second):");
	api.print("");
	api.print("System              Encode/Encrypt   Decode/Decrypt   Size Ratio");
	api.print("─────────────────────────────────────────────────────────────────");

	var zosciiEncStr = results.zoscii.encodeOps.toLocaleString().padStart(12);
	var zosciiDecStr = results.zoscii.decodeOps.toLocaleString().padStart(12);
	api.print("ZOSCII           " + zosciiEncStr + "   " + zosciiDecStr + "   " + results.zoscii.sizeRatio + "x");

	var byetongEncStr = results.byetong.encryptOps.toLocaleString().padStart(12);
	var byetongDecStr = results.byetong.decryptOps.toLocaleString().padStart(12);
	api.print("Byetong (Opt)    " + byetongEncStr + "   " + byetongDecStr + "   " + results.byetong.sizeRatio + "x");

	var aesEncStr = results.aes.encryptOps.toLocaleString().padStart(12);
	var aesDecStr = results.aes.decryptOps.toLocaleString().padStart(12);
	api.print("AES-256          " + aesEncStr + "   " + aesDecStr + "   " + results.aes.sizeRatio + "x");

	var shaStr = results.sha256.hashOps.toLocaleString().padStart(12);
	api.print("SHA-256          " + shaStr + "   (one-way only)   N/A");

	api.print("");
	api.print("🎯 KEY FINDINGS:");
	api.print("");

	api.print("ENCODING/ENCRYPTION SPEED:");
	if (results.zoscii.encodeOps > 0 && results.aes.encryptOps > 0) {
		var zosciiVsAes = (results.zoscii.encodeOps / results.aes.encryptOps).toFixed(1);
		api.print("  • ZOSCII encode is " + zosciiVsAes + "x FASTER than AES-256 encrypt");
	}

	if (results.byetong.encryptOps > 0 && results.aes.encryptOps > 0) {
		var byetongVsAes = (results.byetong.encryptOps / results.aes.encryptOps).toFixed(1);
		if (results.byetong.encryptOps > results.aes.encryptOps) {
			api.print("  • Byetong encrypt is " + byetongVsAes + "x FASTER than AES-256 encrypt");
			} else {
				api.print("  • Byetong encrypt is " + (results.aes.encryptOps / results.byetong.encryptOps).toFixed(1) + "x SLOWER than AES-256 encrypt");
			}
		}

		if (results.zoscii.encodeOps > 0 && results.byetong.encryptOps > 0) {
			var zosciiVsByetong = (results.zoscii.encodeOps / results.byetong.encryptOps).toFixed(1);
			api.print("  • ZOSCII encode is " + zosciiVsByetong + "x FASTER than Byetong encrypt");
		}

		api.print("");

		api.print("DECODING/DECRYPTION SPEED:");
		if (results.zoscii.decodeOps > 0 && results.aes.decryptOps > 0) {
			var zosciiDecVsAes = (results.zoscii.decodeOps / results.aes.decryptOps).toFixed(1);
			api.print("  • ZOSCII decode is " + zosciiDecVsAes + "x FASTER than AES-256 decrypt");
		}

		if (results.byetong.decryptOps > 0 && results.aes.decryptOps > 0) {
			var byetongDecVsAes = (results.byetong.decryptOps / results.aes.decryptOps).toFixed(1);
			if (results.byetong.decryptOps > results.aes.decryptOps) {
				api.print("  • Byetong decrypt is " + byetongDecVsAes + "x FASTER than AES-256 decrypt");
				} else {
					api.print("  • Byetong decrypt is " + (results.aes.decryptOps / results.byetong.decryptOps).toFixed(1) + "x SLOWER than AES-256 decrypt");
				}
			}

			if (results.zoscii.decodeOps > 0 && results.byetong.decryptOps > 0) {
				var zosciiDecVsByetong = (results.zoscii.decodeOps / results.byetong.decryptOps).toFixed(1);
				api.print("  • ZOSCII decode is " + zosciiDecVsByetong + "x FASTER than Byetong decrypt");
			}

			api.print("");
			api.print("💡 OBSERVATIONS:");
			api.print("  • ZOSCII decode (" + results.zoscii.decodeOps.toLocaleString() + " ops/sec) is " +
			(results.zoscii.decodeOps / results.zoscii.encodeOps).toFixed(1) +
			"x faster than encode");
			api.print("  • Simple array lookups vs computational crypto operations");
			api.print("  • Byetong optimizations: array operations, cached lookups, bitwise ops");
			api.print("  • Both ZOSCII and Byetong offer different security models than AES");

			api.print("");
			api.print("✓ Correctness: ZOSCII=" + (results.zoscii.correct?"PASS":"FAIL") +
			", Byetong=" + (results.byetong.correct?"PASS":"FAIL") +
			", AES=" + (results.aes.correct?"PASS":"FAIL"));
		}

		function runBenchmark() {
			api.print("🚀 JAVASCRIPT CRYPTO PERFORMANCE COMPARISON");
			api.print("Message Size: " + MESSAGE_SIZE + " bytes");
			api.print("Test Iterations: " + TEST_SIZE);
			api.print("");

			testMessage = generateTestMessage();

			api.print("🔧 Initializing systems...");
			initializeZOSCII();
			initializeByetong();
			api.print("✓ ZOSCII Ready");
			api.print("✓ Byetong Ready (Optimized Loop 1)");
			api.print("");

			testZOSCII();
			api.print("");

			testByetong();
			api.print("");

			testAES();
			api.print("");

			testSHA256();
			api.print("");

			displayResults();
		}

		loadCryptoJS(runBenchmark);