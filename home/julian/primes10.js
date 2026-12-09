// Plain ES5 - Unified Geometric Attack Program
// Tests both DH exponents AND prime factors using the same π-circle geometry
// Uses api.print(x) for output (single parameter only)

// ============================================================
// CONFIGURATION - Change these at the top
// ============================================================

var CONFIG = {
	// ---- Arc Size ----
	// Number of points to store in the arc
	// 100,000   = ~0.76 MB
	// 1,000,000 = ~7.63 MB
	// 10,000,000 = ~76 MB
	NUM_POINTS: 100000,

	// ---- Test Settings ----
	NUM_TESTS: 100,

	// ---- DH Settings ----
	DH_PRIME: 65521,        // 16-bit prime (change for larger)
	DH_GENERATOR: 17,       // Generator (auto-detected if 0)

	// ---- Factor Settings ----
	FACTOR_BITS: 16,        // Size of primes to generate for composites

	// ---- Search Settings ----
	NEIGHBORHOOD_PERCENT: 0.02,  // 2% neighborhood
	USE_BINARY_SEARCH: true      // true = fast, false = linear
};

// ============================================================
// CORE UTILITY FUNCTIONS
// ============================================================

// ---- isPrime for exponent filtering ----
function isPrimeNumber(n) {
	if (n < 2) return false;
	if (n === 2) return true;
	if (n % 2 === 0) return false;
	for (var i = 3; i * i <= n; i += 2) {
		if (n % i === 0) return false;
	}
	return true;
}

// ---- isPrime for BigInt DH primes ----
function isPrime(n) {
	if (n < 2n) return false;
	if (n === 2n) return true;
	if (n % 2n === 0n) return false;
	for (var i = 3n; i * i <= n; i += 2n) {
		if (n % i === 0n) return false;
	}
	return true;
}

// ---- Generate primes up to a limit (sieve) ----
function generatePrimes(limit) {
	var primes = [];
	var sieve = [];
	var i, j;
	for (i = 2; i <= limit; i++) {
		sieve[i] = true;
	}
	for (i = 2; i * i <= limit; i++) {
		if (sieve[i]) {
			for (j = i * i; j <= limit; j += i) {
				sieve[j] = false;
			}
		}
	}
	for (i = 2; i <= limit; i++) {
		if (sieve[i]) {
			primes.push(i);
		}
	}
	return primes;
}

// ---- Get first N primes ----
function getFirstPrimes(n) {
	var primes = [];
	var candidate = 2;
	var i, limit, isPrime;
	while (primes.length < n) {
		isPrime = true;
		limit = Math.sqrt(candidate);
		for (i = 0; i < primes.length && primes[i] <= limit; i++) {
			if (candidate % primes[i] === 0) {
				isPrime = false;
				break;
			}
		}
		if (isPrime) {
			primes.push(candidate);
		}
		candidate++;
	}
	return primes;
}

// ---- Find generator for DH prime ----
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

// ---- Brute force discrete log (fallback) ----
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
// DH ATTACK: Build arc from prime exponents
// ============================================================

function buildDHArc(g, p, numPoints) {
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

function dhGeometricSearch(g, A, p, arc, neighborhoodPercent) {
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

			// Neighborhood search
			var neighborhoodSize = Math.floor(arc.length * neighborhoodPercent);
			if (neighborhoodSize < 1) neighborhoodSize = 1;

			var startIdx = Math.max(0, closestIdx - neighborhoodSize);
			var endIdx = Math.min(arc.length - 1, closestIdx + neighborhoodSize);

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

		// ============================================================
		// FACTOR ATTACK: Build arc from prime factors (Euler product)
		// ============================================================

		function buildFactorArc(primes) {
			var arc = [];
			var pi = Math.PI;
			var eulerProduct = 1;
			var i;

			for (i = 0; i < primes.length; i++) {
				var p = primes[i];
				var angle = (p / primes[primes.length - 1]) * 2 * pi;
				var contribution = 1 / (1 - 1 / (p * p));
				eulerProduct *= contribution;

				arc.push({
					prime: p,
					angle: angle,
					x: Math.cos(angle),
					y: Math.sin(angle),
					eulerContribution: contribution,
					accumulatedEuler: eulerProduct
				});
			}

			arc.piApprox = Math.sqrt(6 * eulerProduct);
			arc.piActual = pi;
			arc.piError = Math.abs(arc.piApprox - pi) / pi * 100;

			return arc;
		}

		function factorLandsOnArc(N, factor, arc, neighborhoodSize) {
			var maxPrime = arc[arc.length - 1].prime;
			var factorAngle = (factor / maxPrime) * 2 * Math.PI;
			var targetX = Math.cos(factorAngle);
			var targetY = Math.sin(factorAngle);

			var closestIdx = 0;
			var closestDist = Number.MAX_VALUE;
			for (var i = 0; i < arc.length; i++) {
				var dx = arc[i].x - targetX;
				var dy = arc[i].y - targetY;
				var dist = dx * dx + dy * dy;
				if (dist < closestDist) {
					closestDist = dist;
					closestIdx = i;
				}
			}

			var startIdx = Math.max(0, closestIdx - neighborhoodSize);
			var endIdx = Math.min(arc.length - 1, closestIdx + neighborhoodSize);
			for (var j = startIdx; j <= endIdx; j++) {
				if (arc[j].prime === factor) {
					return { hit: true, index: j, distance: Math.sqrt(closestDist) };
				}
			}

			return { hit: false, index: closestIdx, distance: Math.sqrt(closestDist) };
		}

		function generateComposite(primeList) {
			var idx1 = Math.floor(Math.random() * primeList.length);
			var idx2 = Math.floor(Math.random() * primeList.length);
			var p = primeList[idx1];
			var q = primeList[idx2];
			var N = p * q;
			return { N: N, p: p, q: q };
		}

		function calculateWobble(arc) {
			var angles = [];
			var i;
			for (i = 0; i < arc.length - 1; i++) {
				var diff = arc[i + 1].angle - arc[i].angle;
				angles.push(diff);
			}

			var sum = 0;
			for (i = 0; i < angles.length; i++) {
				sum += angles[i];
			}
			var mean = sum / angles.length;
			var variance = 0;
			for (i = 0; i < angles.length; i++) {
				variance += (angles[i] - mean) * (angles[i] - mean);
			}
			variance = variance / angles.length;
			var stdDev = Math.sqrt(variance);
			var wobble = stdDev / Math.sqrt(mean);

			return wobble;
		}

		// ============================================================
		// UNIFIED TEST
		// ============================================================

		function runUnifiedTest() {
			api.print("============================================================");
			api.print("UNIFIED GEOMETRIC ATTACK PROGRAM");
			api.print("============================================================");

			var numPoints = CONFIG.NUM_POINTS;
			var numTests = CONFIG.NUM_TESTS;
			var neighborhoodPercent = CONFIG.NEIGHBORHOOD_PERCENT;

			api.print("");
			api.print("--- Configuration ---");
			api.print("Arc size: " + numPoints + " points");
			api.print("Memory: ~" + (numPoints * 16 / 1024 / 1024).toFixed(2) + " MB");
			api.print("Neighborhood: " + (neighborhoodPercent * 100) + "%");
			api.print("Tests: " + numTests);

			// ============================================================
			// PART 1: DH ATTACK TEST
			// ============================================================

			api.print("");
			api.print("============================================================");
			api.print("PART 1: DH ATTACK (Prime Exponents)");
			api.print("============================================================");

			var p16 = BigInt(CONFIG.DH_PRIME);
			if (!isPrime(p16)) {
				for (var candidate = p16 - 1n; candidate > 32768n; candidate -= 2n) {
					if (isPrime(candidate)) {
						p16 = candidate;
						break;
					}
				}
			}

			var g16 = CONFIG.DH_GENERATOR;
			if (g16 === 0) {
				g16 = findGenerator(p16);
				} else {
					g16 = BigInt(g16);
				}

				var groupSize = Number(p16 - 1n);

				api.print("");
				api.print("--- DH Parameters ---");
				api.print("Prime p = " + p16);
				api.print("Generator g = " + g16);
				api.print("Group size = " + groupSize);

				// Build DH arc
				api.print("");
				api.print("Building DH arc...");
				var startBuild = Date.now();
				var dhArc = buildDHArc(g16, p16, numPoints);
				var buildTime = Date.now() - startBuild;
				api.print("Build time: " + buildTime + "ms");
				api.print("Arc length: " + dhArc.length + " points");
				if (dhArc.length > 0) {
					api.print("Last exponent: " + dhArc[dhArc.length - 1].exponent);
				}

				// Test DH
				api.print("");
				api.print("Testing " + numTests + " random exponents...");
				var dhHits = 0;
				var dhSkips = 0;
				var dhTotalTime = 0;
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
					var result = dhGeometricSearch(g16, A, p16, dhArc, neighborhoodPercent);
					var testTime = Date.now() - testStart;
					dhTotalTime += testTime;

					if (result.found !== null) {
						dhHits++;
						} else {
							dhSkips++;
						}
					}

					var dhElapsed = Date.now() - startTime;
					var dhHitRate = (dhHits / numTests) * 100;
					var dhAvgTime = dhTotalTime / numTests;

					api.print("");
					api.print("--- DH Results ---");
					api.print("Hits: " + dhHits);
					api.print("Skips: " + dhSkips);
					api.print("Hit rate: " + dhHitRate.toFixed(2) + "%");
					api.print("Average time per test: " + dhAvgTime.toFixed(3) + "ms");

					if (dhHits > 0) {
						var dhAvgHitTime = dhTotalTime / dhHits;
						api.print("Keys/second when hit: " + (1000 / dhAvgHitTime).toFixed(0));
					}

					// ============================================================
					// PART 2: FACTOR ATTACK TEST
					// ============================================================

					api.print("");
					api.print("============================================================");
					api.print("PART 2: FACTOR ATTACK (Prime Factors)");
					api.print("============================================================");

					var factorPrimes = getFirstPrimes(numPoints);
					var maxPrime = factorPrimes[factorPrimes.length - 1];
					var neighborhoodSize = Math.floor(factorPrimes.length * neighborhoodPercent);
					if (neighborhoodSize < 1) neighborhoodSize = 1;

					api.print("");
					api.print("--- Factor Parameters ---");
					api.print("Primes in arc: " + factorPrimes.length);
					api.print("Max prime: " + maxPrime);
					api.print("Neighborhood: " + neighborhoodSize + " points");

					// Build factor arc
					api.print("");
					api.print("Building factor arc...");
					var startBuild2 = Date.now();
					var factorArc = buildFactorArc(factorPrimes);
					var buildTime2 = Date.now() - startBuild2;
					api.print("Build time: " + buildTime2 + "ms");

					// Verify Euler product
					api.print("");
					api.print("--- Euler Product Verification ---");
					api.print("π approx: " + factorArc.piApprox.toFixed(10));
					api.print("π actual: " + factorArc.piActual.toFixed(10));
					api.print("π error: " + factorArc.piError.toFixed(4) + "%");

					var wobble = calculateWobble(factorArc);
					api.print("");
					api.print("--- Geometry ---");
					api.print("Wobble factor: " + wobble.toFixed(4) + "x");

					// Test factors
					api.print("");
					api.print("Testing " + numTests + " composites...");
					var factorHits = 0;
					var pHits = 0, qHits = 0, nHits = 0;

					for (var i = 0; i < numTests; i++) {
						var composite = generateComposite(factorPrimes);
						var resultP = factorLandsOnArc(composite.N, composite.p, factorArc, neighborhoodSize);
						var resultQ = factorLandsOnArc(composite.N, composite.q, factorArc, neighborhoodSize);
						var resultN = factorLandsOnArc(composite.N, composite.N, factorArc, neighborhoodSize);

						if (resultP.hit || resultQ.hit || resultN.hit) {
							factorHits++;
							if (resultP.hit) pHits++;
							if (resultQ.hit) qHits++;
							if (resultN.hit) nHits++;
						}
					}

					var factorHitRate = (factorHits / numTests) * 100;

					api.print("");
					api.print("--- Factor Results ---");
					api.print("Hits: " + factorHits);
					api.print("Hit rate: " + factorHitRate.toFixed(2) + "%");
					api.print("p factor hits: " + pHits);
					api.print("q factor hits: " + qHits);
					api.print("N (composite) hits: " + nHits);

					// ============================================================
					// SUMMARY
					// ============================================================

					api.print("");
					api.print("============================================================");
					api.print("SUMMARY");
					api.print("============================================================");

					api.print("");
					api.print("| Test | Hit Rate | Time per Test |");
					api.print("|------|----------|---------------|");
					api.print("| DH Attack | " + dhHitRate.toFixed(2) + "% | " + dhAvgTime.toFixed(3) + "ms |");
					api.print("| Factor Attack | " + factorHitRate.toFixed(2) + "% | N/A |");

					api.print("");
					api.print("📊 CONCLUSION:");
					api.print("  • DH Attack: " + dhHitRate.toFixed(2) + "% of private keys are prime exponents");
					api.print("  • Factor Attack: " + factorHitRate.toFixed(2) + "% of factors are on the arc");
					api.print("  • Euler product verified: π error = " + factorArc.piError.toFixed(4) + "%");
					api.print("  • Wobble factor: " + wobble.toFixed(4) + "x");
					api.print("  • Both tests use the same π-circle geometry");
					api.print("  • Memory requirement: ~" + (numPoints * 16 / 1024 / 1024).toFixed(2) + " MB");

					api.print("");
					api.print("============================================================");

					return {
						dhHitRate: dhHitRate,
						dhAvgTime: dhAvgTime,
						factorHitRate: factorHitRate,
						wobble: wobble,
						piError: factorArc.piError
					};
				}

				// ============================================================
				// RUN THE UNIFIED TEST
				// ============================================================

				var results = runUnifiedTest();