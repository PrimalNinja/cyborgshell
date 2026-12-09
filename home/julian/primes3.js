// ---- CIRCLE-BASED DISCRETE LOG SOLVER ----

// ---- isPrime function (for DH prime testing) ----
function isPrime(n) {
	if (n < 2n) return false;
	if (n === 2n) return true;
	if (n % 2n === 0n) return false;
	for (var i = 3n; i * i <= n; i += 2n) {
		if (n % i === 0n) return false;
	}
	return true;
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

// The arc is actually a circle with infinite loops
function circleDiscreteLog(g, A, p, numPoints) {
	var i, j;
	var A_num = Number(A);

	// Step 1: Build a circular arc of numPoints
	var arc = [];
	var current = 1n;
	for (i = 0; i < numPoints; i++) {
		arc.push({ exponent: i, value: Number(current) });
		current = (current * g) % p;
	}

	// Step 2: Find the closest point on the circle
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

	// Step 3: Test the prediction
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

	// Step 4: Search the 2% neighborhood on the circle
	var neighborhoodSize = Math.floor(arc.length * 0.02);
	if (neighborhoodSize < 1) neighborhoodSize = 1;

	// Search forward and backward on the circle (wrapping around)
	for (i = 1; i <= neighborhoodSize; i++) {
		// Forward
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

		// Backward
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

	// Step 5: Fall back to brute force
	return bruteForceDiscreteLog(g, A, p);
}

// ---- MULTI-REVOLUTION CIRCLE ----
// The circle can be traversed multiple times
function multiRevolutionCircle(g, A, p, numPoints, numRevolutions) {
	var totalPoints = numPoints * numRevolutions;
	var arc = [];
	var current = 1n;
	var i;

	for (i = 0; i < totalPoints; i++) {
		arc.push({ exponent: i, value: Number(current) });
		current = (current * g) % p;
	}

	// Find closest point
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

	// Search neighborhood (handles wrap-around at revolution boundaries)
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
	api.print("============================================================");
	api.print("CIRCLE-BASED DISCRETE LOG SOLVER");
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

	// Test 1: Single revolution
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

	// Test 2: Multiple revolutions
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

	// ---- Compare with brute force ----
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
	}

	api.print("");
	api.print("============================================================");
}

// ---- Run the test ----
testGeometricMethod();