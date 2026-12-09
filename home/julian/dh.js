/**
* DH Secret Hex Digit Distribution Simulator
*
* Each DH secret (256 bytes) → 512 hex characters (0-F)
* This script simulates multiple DH exchanges and shows
* how many hex digits of each value (0-F) we get.
*
* Note: This is a SIMULATION of DH secrets.
* Real DH secrets are derived from g^(ab) mod p.
* For distribution analysis, we use cryptographically
* random 256-byte secrets as a reasonable approximation.
*/

// Generate a random 256-byte DH secret (simulated)
function generateDHSecret() {
	const secret = new Uint8Array(256);
	crypto.getRandomValues(secret);
	return secret;
}

// Convert DH secret to hex string (512 characters, 0-F)
function secretToHex(secret) {
	return Array.from(secret)
	.map(b => b.toString(16).padStart(2, '0'))
	.join('');
}

// Count hex digits (0-F) in a string
function countHexDigits(hexStr) {
	const counts = {};
	for (let i = 0; i < 16; i++) {
		counts[i.toString(16).toUpperCase()] = 0;
	}
	for (const char of hexStr.toUpperCase()) {
		if (counts[char] !== undefined) {
			counts[char]++;
		}
	}
	return counts;
}

// Analyze a single DH secret
function analyzeSingleSecret(secretNum = 1) {
	api.print(`\n${"=".repeat(60)}`);
	api.print(`DH SECRET #${secretNum} ANALYSIS`);
	api.print(`${"=".repeat(60)}`);

	const secret = generateDHSecret();
	const hexStr = secretToHex(secret);
	const counts = countHexDigits(hexStr);

	api.print(`DH secret size: ${secret.length} bytes`);
	api.print(`Hex string length: ${hexStr.length} characters`);
	api.print(`\nHex digit distribution (0-F):`);
	api.print("-".repeat(40));

	let total = 0;
	let minSel = 999, maxSel = 0;
	let minChar = '', maxChar = '';

	for (let i = 0; i <= 15; i++) {
		const char = i.toString(16).toUpperCase();
		const count = counts[char];
		total += count;
		if (count < minSel) { minSel = count; minChar = char; }
		if (count > maxSel) { maxSel = count; maxChar = char; }

		// Bar visualization
		const bar = "█".repeat(Math.floor(count / 2));
		api.print(`  ${char}: ${count.toString().padStart(3)} ${bar}`);
	}

	api.print(`\nTotal: ${total} hex digits (expected: ${hexStr.length})`);
	api.print(`Range: ${minSel} (${minChar}) to ${maxSel} (${maxChar})`);
	api.print(`Average: ${(total / 16).toFixed(1)} per hex digit`);

	// Check microZOSCII requirement (5 instances per hex)
	const meetsMicroRequirement = Object.values(counts).every(c => c >= 5);
	api.print(`\n✓ Meets microZOSCII requirement (5 of each 0-F)? ${meetsMicroRequirement ? "✅ YES" : "❌ NO"}`);

	if (!meetsMicroRequirement) {
		const missing = [];
		for (let i = 0; i <= 15; i++) {
			const char = i.toString(16).toUpperCase();
			if (counts[char] < 5) {
				missing.push(`${char} (${counts[char]})`);
			}
		}
		api.print(`   Missing: ${missing.join(', ')}`);
	}

	return counts;
}

// Analyze multiple DH secrets combined
function analyzeMultipleSecrets(numSecrets) {
	api.print(`\n${"=".repeat(60)}`);
	api.print(`COMBINED ANALYSIS: ${numSecrets} DH SECRETS`);
	api.print(`${"=".repeat(60)}`);

	const allSecrets = [];
	let combinedHex = '';

	for (let i = 1; i <= numSecrets; i++) {
		const secret = generateDHSecret();
		allSecrets.push(secret);
		combinedHex += secretToHex(secret);
	}

	const counts = countHexDigits(combinedHex);

	api.print(`Total hex digits: ${combinedHex.length}`);
	api.print(`\nHex digit distribution (0-F):`);
	api.print("-".repeat(40));

	let total = 0;
	let minSel = 999, maxSel = 0;

	for (let i = 0; i <= 15; i++) {
		const char = i.toString(16).toUpperCase();
		const count = counts[char];
		total += count;
		if (count < minSel) minSel = count;
		if (count > maxSel) maxSel = count;

		const bar = "█".repeat(Math.floor(count / (numSecrets * 2)));
		api.print(`  ${char}: ${count.toString().padStart(4)} ${bar}`);
	}

	api.print(`\nTotal: ${total}`);
	api.print(`Range: ${minSel} to ${maxSel}`);
	api.print(`Average: ${(total / 16).toFixed(1)} per hex digit`);

	// Check microZOSCII requirement
	const meetsMicroRequirement = Object.values(counts).every(c => c >= 5);
	api.print(`\n✓ Meets microZOSCII requirement (5 of each 0-F)? ${meetsMicroRequirement ? "✅ YES" : "❌ NO"}`);

	if (!meetsMicroRequirement) {
		const missing = [];
		for (let i = 0; i <= 15; i++) {
			const char = i.toString(16).toUpperCase();
			if (counts[char] < 5) {
				missing.push(`${char} (${counts[char]})`);
			}
		}
		api.print(`   Missing: ${missing.join(', ')}`);
	}

	// Also check if we have enough to build a microROM
	api.print(`\n📊 To build a 80-byte microROM (5 each of 0-F):`);
	api.print(`   Need exactly 5 of each hex digit = 80 total hex digits`);
	api.print(`   Current total hex digits: ${combinedHex.length}`);
	api.print(`   Can build ${Math.floor(combinedHex.length / 80)} microROM(s) from this pool`);

	return counts;
}

// Run probability simulation over many trials
function runProbabilitySimulation(numTrials, numSecretsPerTrial) {
	api.print(`\n${"=".repeat(60)}`);
	api.print(`PROBABILITY SIMULATION`);
	api.print(`${"=".repeat(60)}`);
	api.print(`Trials: ${numTrials}`);
	api.print(`DH secrets per trial: ${numSecretsPerTrial}`);
	api.print(`Hex digits per trial: ${numSecretsPerTrial * 512}`);
	api.print("");

	let successCount = 0;
	const results = [];

	for (let trial = 0; trial < numTrials; trial++) {
		let combinedHex = '';
		for (let i = 0; i < numSecretsPerTrial; i++) {
			const secret = generateDHSecret();
			combinedHex += secretToHex(secret);
		}
		const counts = countHexDigits(combinedHex);
		const meetsRequirement = Object.values(counts).every(c => c >= 5);
		if (meetsRequirement) successCount++;
		results.push(meetsRequirement);
	}

	const successRate = (successCount / numTrials * 100).toFixed(2);
	api.print(`✅ Trials meeting requirement: ${successCount} / ${numTrials} (${successRate}%)`);

	if (successRate < 100) {
		api.print(`\n⚠️  With ${numSecretsPerTrial} DH secret(s), success is NOT guaranteed.`);
		api.print(`   Recommendation: Use ${numSecretsPerTrial + 1} or more secrets for certainty.`);
		} else {
			api.print(`\n🎯 With ${numSecretsPerTrial} DH secret(s), success is consistent!`);
		}

		return successRate;
	}

	// ============================================================
	// MAIN DEMONSTRATION
	// ============================================================

	api.print("=".repeat(60));
	api.print("DH SECRET HEX DIGIT DISTRIBUTION ANALYZER");
	api.print("=".repeat(60));
	api.print("");
	api.print("Each DH secret is 256 bytes → 512 hex characters (0-F)");
	api.print("microZOSCII requires at least 5 instances of each hex digit (0-F)");
	api.print("");

	// Test 1: Single DH secret
	const singleCounts = analyzeSingleSecret(1);

	// Test 2: Two DH secrets combined
	analyzeMultipleSecrets(2);

	// Test 3: Three DH secrets combined
	analyzeMultipleSecrets(3);

	// Test 4: Four DH secrets combined
	analyzeMultipleSecrets(4);

	// Test 5: Probability simulation (100 trials, varying numbers of secrets)
	api.print(`\n${"=".repeat(60)}`);
	api.print(`PROBABILITY OF MEETING MICROZOSCII REQUIREMENT`);
	api.print(`${"=".repeat(60)}`);

	// Test with 1 secret
	runProbabilitySimulation(100, 1);

	// Test with 2 secrets
	runProbabilitySimulation(100, 2);

	// Test with 3 secrets
	runProbabilitySimulation(100, 3);

	// Test with 4 secrets
	runProbabilitySimulation(100, 4);

	api.print(`\n${"=".repeat(60)}`);
	api.print(`CONCLUSION`);
	api.print(`${"=".repeat(60)}`);
	api.print(`
	A single DH secret (512 hex digits) statistically contains
	~32 instances of each hex digit (0-F) — far more than the
	5 required by microZOSCII.

	However, because the secret is randomly generated, there is a
	tiny probability that one hex digit appears fewer than 5 times.

	With 2-3 DH secrets combined, the probability of failure
	approaches zero for practical purposes.

	RECOMMENDATION:
	- For simplicity: Use 1 DH secret (works >99.99% of the time)
	- For guarantee: Use 2-3 DH secrets combined
	- For microZOSCII: The combined hex pool can be used to
	construct the 80-byte microROM by selecting exactly 5 of
	each hex digit from the pool.
	`);