/**
* 48-bit DH brute force - DEMONSTRATION ONLY
* WILL NOT FINISH in reasonable time.
* This shows WHY 48-bit is considered secure against brute force.
*/

function bruteForceDiscreteLogSlow(g, A, p, maxIterations = 100000000) {
	let guess = 0n;
	let current = 1n;
	const startTime = Date.now();

	// Only run up to maxIterations for demonstration
	for (let i = 0; i < maxIterations; i++) {
		if (current === A) {
			const elapsed = (Date.now() - startTime) / 1000;
			return { found: guess, time: elapsed, iterations: i };
		}
		current = (current * g) % p;
		guess++;
	}

	const elapsed = (Date.now() - startTime) / 1000;
	return { found: null, time: elapsed, iterations: maxIterations };
}

// Find a 48-bit prime (between 2^47 and 2^48)
// 2^47 = 140,737,488,355,328
// 2^48 = 281,474,976,710,656

// Use a known 48-bit prime
// 2^48 - 1 = 281,474,976,710,655 (not prime, divisible by 3)
// Let's find a safe approximation
const p48 = 281474976710597n;  // A 48-bit prime (approximate)

api.print("=".repeat(70));
api.print("48-BIT DIFFIE-HELLMAN BRUTE FORCE TEST");
api.print("=".repeat(70));
api.print("");
api.print("⚠️  WARNING: This test will NOT complete in reasonable time.");
api.print("⚠️  At 100M ops/sec, full search would take ~30-300 days.");
api.print("⚠️  Running only first 100 million iterations as demonstration.");
api.print("");

api.print(`Prime p = ${p48}`);
api.print(`Prime size: ~48 bits`);
api.print(`Search space: ~2.8e14 possibilities (48 bits)`);
api.print("");

// Simple generator for demonstration (not validated for this prime)
const g48 = 5n;
api.print(`Generator g = ${g48}`);

// Pick a random private exponent within the 48-bit space
const a48 = 123456789012345n;  // ~47 bits
api.print(`Private exponent a = ${a48} (target we're looking for)`);

// Compute A = g^a mod p
let A48 = 1n;
let base = g48;
let exp = a48;
let mod = p48;
while (exp > 0n) {
	if (exp & 1n) A48 = (A48 * base) % mod;
	base = (base * base) % mod;
	exp >>= 1n;
}
api.print(`Public value A = ${A48}`);
api.print("");

api.print("Starting brute force (limited to 100M iterations)...");
api.print("");

const maxIter = 100000000;  // 100 million iterations
const result = bruteForceDiscreteLogSlow(g48, A48, p48, maxIter);

if (result.found !== null) {
	api.print(`✅ FOUND! a = ${result.found}`);
	api.print(`Time: ${result.time.toFixed(2)} seconds`);
	} else {
		api.print(`❌ Not found within ${result.iterations.toLocaleString()} iterations`);
		api.print(`Time elapsed: ${result.time.toFixed(2)} seconds`);
		api.print(`Progress: ${(result.iterations / Number(p48) * 100).toFixed(10)}% of search space`);
	}

	api.print("");
	api.print("=".repeat(70));
	api.print("SCALING COMPARISON (48-bit added)");
	api.print("=".repeat(70));
	api.print("");

	const bits = [16, 32, 40, 48, 56, 64, 128];
	api.print("| Bits | Search Space | Time (1B ops/sec) | Practical? |");
	api.print("|------|--------------|-------------------|------------|");

	const spaces = {
		16: "6.6e4",
		32: "4.3e9",
		40: "1.1e12",
		48: "2.8e14",
		56: "7.2e16",
		64: "1.8e19",
		128: "3.4e38"
	};

	const times = {
		16: "<0.1 sec",
		32: "~4 sec",
		40: "~18 min",
		48: "~3 days",
		56: "~2.3 years",
		64: "~570 years",
		128: "~10²² years"
	};

	const practical = {
		16: "✅ Yes",
		32: "✅ Yes",
		40: "⚠️ Maybe (hours/days)",
		48: "❌ No (days/weeks)",
		56: "❌ No (years)",
		64: "❌ No (centuries)",
		128: "❌ No (never)"
	};

	for (const b of bits) {
		api.print(`| ${b} | ${spaces[b]} | ${times[b]} | ${practical[b]} |`);
	}

	api.print("");
	api.print("CONCLUSION:");
	api.print("- 48-bit DH is on the edge of brute force feasibility");
	api.print("- With optimized C/assembly and GPU clusters, 48-bit CAN be broken");
	api.print("- With JavaScript in a browser/shell, 48-bit CANNOT be broken practically");
	api.print("- Real DH uses 2048-bit (2^2048), which is 2^2000 times larger than 48-bit");
	api.print("");
	api.print("The jump from 48-bit to 2048-bit is not linear.");
	api.print("It is a factor of 2^2000, which is a 1 followed by 602 zeros.");