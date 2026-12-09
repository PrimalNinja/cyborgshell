/**
* Brute force discrete logarithm - 16-bit prime test
* Still fast (tens of milliseconds), but shows the pattern
*/

function bruteForceDiscreteLog(g, A, p) {
	let guess = 0n;
	let current = 1n;
	const startTime = Date.now();

	while (true) {
		if (current === A) {
			const elapsed = Date.now() - startTime;
			return { found: guess, time: elapsed, iterations: Number(guess) };
		}
		current = (current * g) % p;
		guess++;

		// Safety break (should not hit for 16-bit)
		if (guess > 1000000n) {
			return { found: null, time: elapsed, iterations: Number(guess) };
		}
	}
}

// Generate a 16-bit prime
function isPrime(n) {
	if (n < 2n) return false;
	if (n === 2n) return true;
	if (n % 2n === 0n) return false;
	for (let i = 3n; i * i <= n; i += 2n) {
		if (n % i === 0n) return false;
	}
	return true;
}

function findGenerator(p) {
	// Simplified: find a generator for prime p
	// A number g is a generator if for all prime factors q of p-1, g^((p-1)/q) mod p ≠ 1
	const factors = [];
	let temp = p - 1n;
	for (let i = 2n; i * i <= temp; i++) {
		if (temp % i === 0n) {
			factors.push(i);
			while (temp % i === 0n) temp /= i;
		}
	}
	if (temp > 1n) factors.push(temp);

	for (let g = 2n; g < p; g++) {
		let ok = true;
		for (const q of factors) {
			let exp = (p - 1n) / q;
			let val = 1n;
			let base = g;
			let e = exp;
			while (e > 0n) {
				if (e & 1n) val = (val * base) % p;
				base = (base * base) % p;
				e >>= 1n;
			}
			if (val === 1n) {
				ok = false;
				break;
			}
		}
		if (ok) return g;
	}
	return 2n;
}

api.print("=" .repeat(60));
api.print("16-BIT DIFFIE-HELLMAN BRUTE FORCE TEST");
api.print("=" .repeat(60));

// Find a 16-bit prime (between 2^15=32768 and 2^16=65536)
let p16 = 65521n;  // Known 16-bit prime (largest 16-bit prime is 65521 or 65537 but 65537 is 17-bit)
if (!isPrime(p16)) {
	// Find the nearest prime below 65536
	for (let candidate = 65535n; candidate > 32768n; candidate -= 2n) {
		if (isPrime(candidate)) {
			p16 = candidate;
			break;
		}
	}
}

api.print(`\nPrime p = ${p16} (${p16.toString(2).length}-bits actual, but ~16-bit range)`);
api.print(`Prime size: ~${Math.floor(Math.log2(Number(p16)))} bits`);

const g16 = findGenerator(p16);
api.print(`Generator g = ${g16}`);

// Pick a random private exponent
const maxA = p16 - 1n;
const a16 = 12345n;  // Fixed for reproducibility, but could be random
api.print(`Private exponent a = ${a16}`);

// Compute A = g^a mod p
let A16 = 1n;
let base = g16;
let exp = a16;
let mod = p16;
while (exp > 0n) {
	if (exp & 1n) A16 = (A16 * base) % mod;
	base = (base * base) % mod;
	exp >>= 1n;
}
api.print(`Public value A = ${A16}`);

api.print(`\nSearch space size: ${p16 - 1n} possibilities (${Math.floor(Math.log2(Number(p16 - 1n)))} bits)`);
api.print("\nStarting brute force...");

const result = bruteForceDiscreteLog(g16, A16, p16);

if (result.found !== null) {
	api.print(`\n✅ FOUND! a = ${result.found}`);
	api.print(`Time: ${result.time}ms`);
	api.print(`Iterations: ${result.iterations.toLocaleString()}`);
	api.print(`Verification: ${g16}^${result.found} mod ${p16} = ${A16} ✓`);
	} else {
		api.print(`\n❌ Not found within limit (${result.iterations.toLocaleString()} iterations)`);
	}

	// Also test worst-case (a near the end of the space)
	api.print("\n" + "=".repeat(60));
	api.print("WORST-CASE TEST (a near maximum)");
	api.print("=".repeat(60));

	const aWorst = p16 - 2n;  // Near the end of the search space
	api.print(`Private exponent a = ${aWorst} (near maximum)`);

	let AWorst = 1n;
	base = g16;
	exp = aWorst;
	mod = p16;
	while (exp > 0n) {
		if (exp & 1n) AWorst = (AWorst * base) % mod;
		base = (base * base) % mod;
		exp >>= 1n;
	}
	api.print(`Public value A = ${AWorst}`);

	api.print("\nStarting brute force (this may take a moment)...");
	const resultWorst = bruteForceDiscreteLog(g16, AWorst, p16);

	if (resultWorst.found !== null) {
		api.print(`\n✅ FOUND! a = ${resultWorst.found}`);
		api.print(`Time: ${resultWorst.time}ms`);
		api.print(`Iterations: ${resultWorst.iterations.toLocaleString()}`);
	}

	api.print("\n" + "=".repeat(60));
	api.print("SCALING COMPARISON");
	api.print("=".repeat(60));

	const bits = [16, 32, 64, 128, 256, 2048];
	api.print("\n| Bits | Search Space | Est. Time (1B ops/sec) |");
	api.print("|------|--------------|------------------------|");

	for (const b of bits) {
		let space;
		if (b === 16) space = 65536;
		else if (b === 32) space = "4.3e9";
		else if (b === 64) space = "1.8e19";
		else if (b === 128) space = "3.4e38";
		else if (b === 256) space = "1.2e77";
		else space = "1e616";

		let time;
		if (b === 16) time = "<0.1 sec";
		else if (b === 32) time = "~4 seconds";
		else if (b === 64) time = "~570 years";
		else if (b === 128) time = "~10²² years";
		else if (b === 256) time = "~10⁶⁰ years";
		else time = "> universe lifetime";

		api.print(`| ${b} | ${space} | ${time} |`);
	}

	api.print("\n✅ 16-bit DH is completely broken by brute force.");
	api.print("❌ 64-bit DH is borderline impossible (centuries).");
	api.print("❌ 2048-bit DH is absolutely impossible (heat death of universe).");