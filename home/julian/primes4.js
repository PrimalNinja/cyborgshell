// Plain ES5 - Circle-Based Discrete Log Solver with Percentage Analysis
// Uses api.print(x) for output (single parameter only)

// ---- PERCENTAGE ANALYSIS (Runs First) ----
function runPercentageAnalysis() {
	api.print("============================================================");
	api.print("CIRCLE PERCENTAGE ANALYSIS");
	api.print("============================================================");

	var p16 = 65521n;
	if (!isPrime(p16)) {
		for (var candidate = 65535n; candidate > 32768n; candidate -= 2n) {
			if (isPrime(candidate)) {
				p16 = candidate;
				break;
			}
		}
	}

	var g16 = findGenerator(p16);
	var groupSize = Number(p16 - 1n);

	api.print("");
	api.print("--- Group Parameters ---");
	api.print("Prime p = " + p16);
	api.print("Group size (p-1) = " + groupSize);
	api.print("Generator g = " + g16);

	var numPoints = 1000;
	var totalPoints = numPoints * 20; // 20 revolutions

	var coveragePercent = (totalPoints / groupSize) * 100;
	api.print("");
	api.print("--- Circle Coverage ---");
	api.print("Points per revolution: " + numPoints);
	api.print("Number of revolutions: 20");
	api.print("Total points in circle: " + totalPoints);
	api.print("Group size: " + groupSize);
	api.print("Coverage: " + coveragePercent.toFixed(2) + "% of the full circle");

	// Calculate the 2% neighborhood size
	var neighborhoodSize = Math.floor(totalPoints * 0.02);
	var neighborhoodPercent = (neighborhoodSize / groupSize) * 100;
	api.print("");
	api.print("--- 2% Neighborhood ---");
	api.print("Neighborhood size (2% of circle): " + neighborhoodSize + " points");
	api.print("Neighborhood as % of group: " + neighborhoodPercent.toFixed(4) + "%");

	// Calculate effective search space reduction
	var searchReduction = (neighborhoodSize / groupSize) * 100;
	var speedupFactor = groupSize / neighborhoodSize;
	api.print("");
	api.print("--- Effective Search Reduction ---");
	api.print("Search space: " + groupSize + " candidates");
	api.print("2% neighborhood: " + neighborhoodSize + " candidates");
	api.print("Reduction: " + (100 - searchReduction).toFixed(2) + "%");
	api.print("Theoretical speedup: " + speedupFactor.toFixed(2) + "x");

	// Test with actual random exponents
	api.print("");
	api.print("--- Actual Accuracy Test (100 random exponents) ---");
	var hits = 0;
	var totalTests = 100;
	var i;

	for (i = 0; i < totalTests; i++) {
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

		// Build circle and find closest point
		var arc = [];
		var current = 1n;
		for (var j = 0; j < totalPoints; j++) {
			arc.push({ exponent: j, value: Number(current) });
			current = (current * g16) % p16;
		}

		var A_num = Number(A);
		var closestIdx = 0;
		var closestDist = Number.MAX_VALUE;
		for (var k = 0; k < arc.length; k++) {
			var dist = Math.abs(arc[k].value - A_num);
			if (dist < closestDist) {
				closestDist = dist;
				closestIdx = k;
			}
		}

		// Check if exponent is in neighborhood
		var startIdx = Math.max(0, closestIdx - neighborhoodSize);
		var endIdx = Math.min(arc.length - 1, closestIdx + neighborhoodSize);
		var found = false;
		for (var m = startIdx; m <= endIdx; m++) {
			if (arc[m].exponent === Number(a)) {
				found = true;
				break;
			}
		}
		if (found) hits++;
	}

	var actualAccuracy = (hits / totalTests) * 100;
	api.print("Tested " + totalTests + " random exponents");
	api.print("Hits in 2% neighborhood: " + hits);
	api.print("Actual accuracy: " + actualAccuracy.toFixed(2) + "%");

	if (actualAccuracy >= 2.0) {
		api.print("✅ 2% accuracy confirmed!");
		} else {
			api.print("⚠️ Accuracy below 2%. Need to adjust.");
		}

		api.print("");
		api.print("============================================================");
		return { coveragePercent, neighborhoodSize, actualAccuracy, speedupFactor };
	}

	// ---- isPrime function ----
	function isPrime(n) {
		if (n < 2n) return false;
		if (n === 2n) return true;
		if (n % 2n === 0n) return false;
		for (var i = 3n; i * i <= n; i += 2n) {
			if (n % i === 0n) return false;
		}
		return true;
	}

	// ---- Find generator ----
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

	// ---- Brute force discrete log ----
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

	// ---- Circle-based discrete log ----
	function circleDiscreteLog(g, A, p, numPoints) {
		var i, j;
		var A_num = Number(A);

		var arc = [];
		var current = 1n;
		for (i = 0; i < numPoints; i++) {
			arc.push({ exponent: i, value: Number(current) });
			current = (current * g) % p;
		}

		var closestIdx = 0;
		var closestDist = Number.MAX_VALUE;
		for (i = 0; i < arc.length; i++) {
			var dist = Math.abs(arc[i].value - A_num);
			if (dist < closestDist) {
				closestDist = dist;
				closestIdx = i;
			}
		}

		var predictedExp = arc[closestIdx].exponent;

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

		var neighborhoodSize = Math.floor(arc.length * 0.02);
		if (neighborhoodSize < 1) neighborhoodSize = 1;

		for (i = 1; i <= neighborhoodSize; i++) {
			var fwdIdx = (closestIdx + i) % arc.length;
			var candidate = arc[fwdIdx].exponent;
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
				return { found: candidate, method: "neighborhood", iterations: i + 1 };
			}

			var bwdIdx = (closestIdx - i + arc.length) % arc.length;
			candidate = arc[bwdIdx].exponent;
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
				return { found: candidate, method: "neighborhood", iterations: i + 1 };
			}
		}

		return bruteForceDiscreteLog(g, A, p);
	}

	// ---- Multi-revolution circle ----
	function multiRevolutionCircle(g, A, p, numPoints, numRevolutions) {
		var totalPoints = numPoints * numRevolutions;
		var arc = [];
		var current = 1n;
		var i;

		for (i = 0; i < totalPoints; i++) {
			arc.push({ exponent: i, value: Number(current) });
			current = (current * g) % p;
		}

		var closestIdx = 0;
		var closestDist = Number.MAX_VALUE;
		var A_num = Number(A);
		for (i = 0; i < arc.length; i++) {
			var dist = Math.abs(arc[i].value - A_num);
			if (dist < closestDist) {
				closestDist = dist;
				closestIdx = i;
			}
		}

		var predictedExp = arc[closestIdx].exponent;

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

		var neighborhoodSize = Math.floor(arc.length * 0.02);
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

		return bruteForceDiscreteLog(g, A, p);
	}

	// ---- TEST FUNCTION ----
	function testGeometricMethod() {
		api.print("");
		api.print("============================================================");
		api.print("CIRCLE-BASED DISCRETE LOG SOLVER - SPEED TEST");
		api.print("============================================================");

		var p16 = 65521n;
		if (!isPrime(p16)) {
			for (var candidate = 65535n; candidate > 32768n; candidate -= 2n) {
				if (isPrime(candidate)) {
					p16 = candidate;
					break;
				}
			}
		}

		var g16 = findGenerator(p16);
		var a16 = 12345n;

		var A16 = 1n;
		var base = g16;
		var exp = a16;
		var mod = p16;
		while (exp > 0n) {
			if (exp & 1n) A16 = (A16 * base) % mod;
			base = (base * base) % mod;
			exp >>= 1n;
		}

		api.print("");
		api.print("--- Test Parameters ---");
		api.print("Prime p = " + p16);
		api.print("Generator g = " + g16);
		api.print("Private a = " + a16);
		api.print("Public A = " + A16);

		var numPoints = 1000;

		api.print("");
		api.print("--- TEST 1: Single Revolution (1000 points) ---");
		var startTime = Date.now();
		var result1 = circleDiscreteLog(g16, A16, p16, numPoints);
		var elapsed = Date.now() - startTime;

		if (result1.found !== null) {
			api.print("✅ FOUND! a = " + result1.found);
			api.print("Method: " + (result1.method || "brute_force"));
			api.print("Iterations: " + result1.iterations);
			api.print("Time: " + elapsed + "ms");
		}

		api.print("");
		api.print("--- TEST 2: Multiple Revolutions (1000 × 20 = 20,000 points) ---");
		var startTime2 = Date.now();
		var result2 = multiRevolutionCircle(g16, A16, p16, numPoints, 20);
		var elapsed2 = Date.now() - startTime2;

		if (result2.found !== null) {
			api.print("✅ FOUND! a = " + result2.found);
			api.print("Method: " + (result2.method || "brute_force"));
			api.print("Iterations: " + result2.iterations);
			api.print("Time: " + elapsed2 + "ms");
		}

		api.print("");
		api.print("============================================================");
		api.print("COMPARISON");
		api.print("============================================================");

		api.print("");
		api.print("Running pure brute force...");
		var bfStart = Date.now();
		var bfResult = bruteForceDiscreteLog(g16, A16, p16);
		var bfElapsed = Date.now() - bfStart;
		api.print("Brute force iterations: " + bfResult.iterations.toLocaleString());
		api.print("Brute force time: " + bfElapsed + "ms");

		if (result1.found !== null && bfResult.found !== null) {
			var speedup1 = bfResult.iterations / result1.iterations;
			api.print("");
			api.print("Single revolution speedup: " + speedup1.toFixed(2) + "x");
		}

		if (result2.found !== null && bfResult.found !== null) {
			var speedup2 = bfResult.iterations / result2.iterations;
			api.print("Multiple revolutions speedup: " + speedup2.toFixed(2) + "x");
			api.print("");

			if (speedup2 >= 50) {
				api.print("✅ 50x+ speedup achieved! 2% method works!");
				} else if (speedup2 >= 10) {
					api.print("✅ 10x speedup achieved. Good start!");
					} else {
						api.print("⚠️ Speedup modest. Need to refine.");
					}
				}

				api.print("");
				api.print("============================================================");
			}

			// ---- MAIN: Run percentage analysis first, then the test ----
			var stats = runPercentageAnalysis();
			testGeometricMethod();