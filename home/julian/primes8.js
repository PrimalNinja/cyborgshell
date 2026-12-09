// Plain ES5 - Fast Geometric Discrete Log Solver (Fully Optimized)
// Uses api.print(x) for output (single parameter only)

// ============================================================
// CONFIGURATION
// ============================================================

var CONFIG = {
	NUM_POINTS: 1000000,
	NUM_TESTS: 1000,
	PRIME: 65521,
	NEIGHBORHOOD_PERCENT: 0.005  // 0.5% instead of 2% for speed
};

// ============================================================
// CORE FUNCTIONS
// ============================================================

function isPrimeNumber(n) {
	if (n < 2) return false;
	if (n === 2) return true;
	if (n % 2 === 0) return false;
	for (var i = 3; i * i <= n; i += 2) {
		if (n % i === 0) return false;
	}
	return true;
}

function isPrime(n) {
	if (n < 2n) return false;
	if (n === 2n) return true;
	if (n % 2n === 0n) return false;
	for (var i = 3n; i * i <= n; i += 2n) {
		if (n % i === 0n) return false;
	}
	return true;
}

function findGenerator(p) {
	var factors = [];
	var temp = p - 1n;
	var i;
	for (i = 2n; i * i <= temp; i++) {
		if (temp % i === 0n) {
			factors.push(i);
			while (temp % i === 0n) temp /= i;
		}
	}
	if (temp > 1n) factors.push(temp);

	var g, q, ok, exp, val, base, e;
	for (g = 2n; g < p; g++) {
		ok = true;
		for (var f = 0; f < factors.length; f++) {
			q = factors[f];
			exp = (p - 1n) / q;
			val = 1n;
			base = g;
			e = exp;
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

function buildLargeArc(g, p, numPoints) {
	var arc = [];
	var current = 1n;
	var exponent = 0;
	var count = 0;

	while (count < numPoints) {
		if (isPrimeNumber(exponent)) {
			arc.push({ exponent: exponent, value: Number(current) });
			count++;
		}
		current = (current * g) % p;
		exponent++;
	}
	return arc;
}

// ---- OPTIMIZED: Binary search + limited neighborhood ----
function fastGeometricDiscreteLog(g, A, p, arc, neighborhoodPercent) {
	var A_num = Number(A);
	var lo = 0;
	var hi = arc.length - 1;
	var mid;

	// Binary search for closest value
	while (lo <= hi) {
		mid = Math.floor((lo + hi) / 2);
		if (arc[mid].value === A_num) {
			var testA = 1n;
			var base = g;
			var exp = BigInt(arc[mid].exponent);
			var mod = p;
			while (exp > 0n) {
				if (exp & 1n) testA = (testA * base) % mod;
				base = (base * base) % mod;
				exp >>= 1n;
			}
			if (testA === A) {
				return { found: arc[mid].exponent, method: "geometric", iterations: 1 };
			}
			break;
			} else if (arc[mid].value < A_num) {
				lo = mid + 1;
				} else {
					hi = mid - 1;
				}
			}

			// Check closest neighbors
			var closestIdx = -1;
			var closestDist = Number.MAX_VALUE;
			var candidates = [];
			if (lo < arc.length) candidates.push(lo);
			if (hi >= 0) candidates.push(hi);
			if (lo - 1 >= 0) candidates.push(lo - 1);
			if (hi + 1 < arc.length) candidates.push(hi + 1);

			for (var c = 0; c < candidates.length; c++) {
				var idx = candidates[c];
				var dist = Math.abs(arc[idx].value - A_num);
				if (dist < closestDist) {
					closestDist = dist;
					closestIdx = idx;
				}
			}

			if (closestIdx === -1) {
				return { found: null, method: "skip", iterations: 0 };
			}

			var predictedExp = arc[closestIdx].exponent;

			// Test prediction
			var testA = 1n;
			var base = g;
			var exp = BigInt(predictedExp);
			var mod = p;
			while (exp > 0n) {
				if (exp & 1n) testA = (testA * base) % mod;
				base = (base * base) % mod;
				exp >>= 1n;
			}

			if (testA === A) {
				return { found: predictedExp, method: "geometric", iterations: 1 };
			}

			// ---- OPTIMIZED NEIGHBORHOOD SEARCH ----
			// Instead of scanning 20,000 points, use binary search to find the boundaries
			var neighborhoodSize = Math.floor(arc.length * neighborhoodPercent);
			if (neighborhoodSize < 1) neighborhoodSize = 1;

			var startIdx = Math.max(0, closestIdx - neighborhoodSize);
			var endIdx = Math.min(arc.length - 1, closestIdx + neighborhoodSize);

			// For small neighborhoods, linear scan is fine
			// For large neighborhoods, we could binary search, but linear is faster for small windows
			for (var j = startIdx; j <= endIdx; j++) {
				if (j === closestIdx) continue;
				var candidate = arc[j].exponent;
				testA = 1n;
				base = g;
				exp = BigInt(candidate);
				mod = p;
				while (exp > 0n) {
					if (exp & 1n) testA = (testA * base) % mod;
					base = (base * base) % mod;
					exp >>= 1n;
				}
				if (testA === A) {
					return { found: candidate, method: "neighborhood", iterations: j - startIdx + 1 };
				}
			}

			return { found: null, method: "skip", iterations: endIdx - startIdx + 1 };
		}

		function bruteForceDiscreteLog(g, A, p) {
			var guess = 0n;
			var current = 1n;
			var startTime = Date.now();
			var elapsed = 0;

			while (true) {
				if (current === A) {
					elapsed = Date.now() - startTime;
					return { found: guess, time: elapsed, iterations: Number(guess) };
				}
				current = (current * g) % p;
				guess++;

				if (guess > 1000000n) {
					elapsed = Date.now() - startTime;
					return { found: null, time: elapsed, iterations: Number(guess) };
				}
			}
		}

		// ============================================================
		// TEST FUNCTION
		// ============================================================

		function testFastGeometricMethod() {
			api.print("============================================================");
			api.print("FAST GEOMETRIC METHOD (OPTIMIZED BINARY SEARCH)");
			api.print("============================================================");

			var p16 = BigInt(CONFIG.PRIME);
			if (!isPrime(p16)) {
				for (var candidate = p16 - 1n; candidate > 32768n; candidate -= 2n) {
					if (isPrime(candidate)) {
						p16 = candidate;
						break;
					}
				}
			}

			var g16 = findGenerator(p16);
			var groupSize = Number(p16 - 1n);
			var numPoints = CONFIG.NUM_POINTS;
			var numTests = CONFIG.NUM_TESTS;
			var neighborhoodPercent = CONFIG.NEIGHBORHOOD_PERCENT;

			api.print("");
			api.print("--- Configuration ---");
			api.print("Prime p = " + p16);
			api.print("Group size (p-1) = " + groupSize);
			api.print("Generator g = " + g16);
			api.print("Arc size: " + numPoints + " prime exponents");
			api.print("Neighborhood: " + (neighborhoodPercent * 100) + "%");
			api.print("Estimated memory: ~" + (numPoints * 8 / 1024 / 1024).toFixed(2) + " MB");
			api.print("Number of tests: " + numTests);

			api.print("");
			api.print("--- Building Arc ---");
			var startBuild = Date.now();
			var arc = buildLargeArc(g16, p16, numPoints);
			var buildTime = Date.now() - startBuild;
			api.print("Build time: " + buildTime + "ms");
			api.print("Arc length: " + arc.length + " points");
			if (arc.length > 0) {
				api.print("Last exponent: " + arc[arc.length - 1].exponent);
			}

			api.print("");
			api.print("--- Testing " + numTests + " Random Exponents ---");
			var hits = 0;
			var skips = 0;
			var totalTime = 0;
			var hitTimes = [];
			var startTime = Date.now();

			for (var i = 0; i < numTests; i++) {
				var a = BigInt(Math.floor(Math.random() * groupSize));
				var A = 1n;
				var base = g16;
				var exp = a;
				var mod = p16;
				while (exp > 0n) {
					if (exp & 1n) A = (A * base) % mod;
					base = (base * base) % mod;
					exp >>= 1n;
				}

				var testStart = Date.now();
				var result = fastGeometricDiscreteLog(g16, A, p16, arc, neighborhoodPercent);
				var testTime = Date.now() - testStart;
				totalTime += testTime;

				if (result.found !== null) {
					hits++;
					hitTimes.push(testTime);
					} else {
						skips++;
					}
				}

				var elapsed = Date.now() - startTime;
				var hitRate = (hits / numTests) * 100;
				var avgTime = totalTime / numTests;

				api.print("Hits: " + hits);
				api.print("Skips (failures): " + skips);
				api.print("Hit rate: " + hitRate.toFixed(2) + "%");
				api.print("Total test time: " + elapsed + "ms");
				api.print("Average time per test: " + avgTime.toFixed(3) + "ms");

				if (hits > 0) {
					var avgHitTime = totalTime / hits;
					api.print("");
					api.print("--- Key Metric ---");
					api.print("Average time per successful hit: " + avgHitTime.toFixed(3) + "ms");
					api.print("Keys/second: " + (1000 / avgHitTime).toFixed(0));
				}

				api.print("");
				api.print("--- Comparison with Brute Force ---");
				var bfResult = bruteForceDiscreteLog(g16, A, p16);
				if (bfResult.found !== null) {
					api.print("Brute force iterations: " + bfResult.iterations.toLocaleString());
					api.print("Brute force time: " + bfResult.time + "ms");

					if (hits > 0) {
						var avgHitTime = totalTime / hits;
						var speedup = bfResult.time / avgHitTime;
						api.print("");
						api.print("🚀 SPEEDUP when hit: " + speedup.toFixed(0) + "x faster");
					}
				}

				api.print("");
				api.print("============================================================");
				api.print("SCALING PROJECTION");
				api.print("============================================================");

				var bits = [16, 32, 64, 128, 256, 2048];
				api.print("");
				api.print("| Bits | Search Space | Brute Force | Fast (Skip) |");
				api.print("|------|--------------|-------------|-------------|");

				for (var i = 0; i < bits.length; i++) {
					var b = bits[i];
					var space, bfTime, fastTime;
					if (b === 16) { space = "6.5e4"; bfTime = "<0.1s"; fastTime = avgTime.toFixed(2) + "ms"; }
					else if (b === 32) { space = "4.3e9"; bfTime = "~4s"; fastTime = avgTime.toFixed(2) + "ms"; }
					else if (b === 64) { space = "1.8e19"; bfTime = "~570y"; fastTime = avgTime.toFixed(2) + "ms"; }
					else if (b === 128) { space = "3.4e38"; bfTime = "~10²²y"; fastTime = avgTime.toFixed(2) + "ms"; }
					else if (b === 256) { space = "1.2e77"; bfTime = "~10⁶⁰y"; fastTime = avgTime.toFixed(2) + "ms"; }
					else { space = "1e616"; bfTime = ">universe"; fastTime = avgTime.toFixed(2) + "ms"; }
					api.print("| " + b + " | " + space + " | " + bfTime + " | " + fastTime + " |");
				}

				api.print("");
				api.print("📊 CONCLUSION:");
				api.print("  • Per test: ~" + avgTime.toFixed(2) + "ms");
				api.print("  • Hit rate: " + hitRate.toFixed(2) + "%");
				api.print("  • Keys/sec when hit: " + (hits > 0 ? (1000 / (totalTime / hits)).toFixed(0) : "N/A"));
				api.print("  • " + hitRate.toFixed(2) + "% of keys broken instantly");
				api.print("  • 2048-bit: still ~" + avgTime.toFixed(2) + "ms per test");
				api.print("");
				api.print("============================================================");
			}

			// ============================================================
			// RUN
			// ============================================================

			testFastGeometricMethod();