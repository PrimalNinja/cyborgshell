/**
* Brute force discrete logarithm - DEMONSTRATION ONLY
* For real DH parameters (2048-bit prime), this will NEVER finish.
* Even for 64-bit primes, it could take years.
*
* @param {bigint} g - generator
* @param {bigint} A - public value g^a mod p
* @param {bigint} p - prime modulus
* @returns {bigint|null} - private exponent a, or null if not found
*/
function bruteForceDiscreteLog(g, A, p) {
	// Start guessing a from 0 upward
	let guess = 0n;
	let current = 1n;  // g^0 mod p = 1

	// Maximum iterations before giving up (optional safeguard)
	// For 2048-bit DH, a is ~2^256 possibilities - this loop will never reach it
	const MAX_ITERATIONS = 1000000000n;  // 1 billion - trivial compared to 2^256

	while (guess < MAX_ITERATIONS) {
		// Check if we found it
		if (current === A) {
			return guess;
		}

		// Next guess: g^(guess+1) = current * g mod p
		current = (current * g) % p;
		guess++;
	}

	return null;  // Not found within limit (will always happen for real DH)
}

/**
* Slightly optimized version using modular exponentiation per guess
* (still astronomically slow for real parameters)
*/
function bruteForceDiscreteLogOptimized(g, A, p, maxBits = 40) {
	const maxValue = 1n << BigInt(maxBits);  // 2^maxBits

	for (let a = 0n; a < maxValue; a++) {
		// Compute g^a mod p using fast exponentiation
		let result = 1n;
		let base = g;
		let exponent = a;
		let mod = p;

		while (exponent > 0n) {
			if (exponent & 1n) {
				result = (result * base) % mod;
			}
			base = (base * base) % mod;
			exponent >>= 1n;
		}

		if (result === A) {
			return a;
		}
	}

	return null;
}

// Example with TINY numbers (DO NOT USE FOR SECURITY)
const p = 23n;        // Tiny prime
const g = 5n;         // Generator for mod 23
const a = 6n;         // Private key (secret)
const A = 8n;         // 5^6 mod 23 = 8

api.print(`Searching for a such that ${g}^a mod ${p} = ${A}`);
api.print(`Actual a = ${a}`);

const found = bruteForceDiscreteLog(g, A, p);
api.print(`Found: ${found}`);

// Try with slightly larger but still tiny numbers
const p2 = 997n;       // Still tiny
const g2 = 7n;
const a2 = 42n;
const A2 = (() => {
	let result = 1n;
	let base = g2;
	let exp = a2;
	let mod = p2;
	while (exp > 0n) {
		if (exp & 1n) result = (result * base) % mod;
		base = (base * base) % mod;
		exp >>= 1n;
	}
	return result;
	})();

	api.print(`\nTrying with 997-bit prime (still tiny):`);
	api.print(`Search space: 0 to ${p2-1n} (${Number(p2)} possibilities)`);

	const start = Date.now();
	const found2 = bruteForceDiscreteLog(g2, A2, p2);
	const elapsed = Date.now() - start;

	api.print(`Found: ${found2} in ${elapsed}ms`);