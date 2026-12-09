// Plain ES5 - 100-Prime Arc Wobble Analyzer with Factor Prediction
// Uses api.print(x) for output (single parameter only)

// ---- Prime Generation (Sieve of Eratosthenes) ----
function generatePrimes(limit) {
	var sieve = [];
	var primes = [];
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

// ---- Map primes to arc coordinates ----
function mapPrimesToArc(primes) {
	var n = primes.length;
	var coords = [];
	var minVal = primes[0];
	var maxVal = primes[n - 1];
	var range = maxVal - minVal;
	var i, t, normalizedVal, x, y;

	for (i = 0; i < n; i++) {
		t = i / (n - 1);
		normalizedVal = (primes[i] - minVal) / range;
		x = t;
		y = normalizedVal + 0.15 * Math.sin(t * Math.PI * 2);
		coords.push({ x: x, y: y, prime: primes[i] });
	}
	return coords;
}

// ---- Calculate side lengths (gaps between consecutive points) ----
function calculateSideLengths(coords) {
	var lengths = [];
	var i, dx, dy;
	for (i = 0; i < coords.length - 1; i++) {
		dx = coords[i + 1].x - coords[i].x;
		dy = coords[i + 1].y - coords[i].y;
		lengths.push(Math.sqrt(dx * dx + dy * dy));
	}
	return lengths;
}

// ---- Calculate wobble factor ----
function calculateWobble(lengths) {
	var i, sum = 0, mean, variance = 0, stdDev;
	for (i = 0; i < lengths.length; i++) {
		sum += lengths[i];
	}
	mean = sum / lengths.length;
	for (i = 0; i < lengths.length; i++) {
		variance += (lengths[i] - mean) * (lengths[i] - mean);
	}
	variance = variance / lengths.length;
	stdDev = Math.sqrt(variance);
	return stdDev / Math.sqrt(mean);
}

// ---- Find top N vertices (longest sides) ----
function findTopVertices(coords, lengths, topN) {
	var indexed = [];
	var i, sorted, result;
	for (i = 0; i < lengths.length; i++) {
		indexed.push({ index: i, length: lengths[i] });
	}
	indexed.sort(function(a, b) {
		return b.length - a.length;
	});
	result = [];
	for (i = 0; i < topN && i < indexed.length; i++) {
		result.push({
			prime: coords[indexed[i].index].prime,
			nextPrime: coords[indexed[i].index + 1].prime,
			gap: coords[indexed[i].index + 1].prime - coords[indexed[i].index].prime,
			length: indexed[i].length
		});
	}
	return result;
}

// ---- Helper: Calculate mean gap ----
function calculateMeanGap(primes) {
	var sum = 0;
	for (var i = 0; i < primes.length - 1; i++) {
		sum += primes[i + 1] - primes[i];
	}
	return sum / (primes.length - 1);
}

// ---- Helper: Find closest prime ----
function findClosestPrime(target, primes) {
	var i, closest = primes[0];
	var minDist = Math.abs(target - primes[0]);
	for (i = 1; i < primes.length; i++) {
		var dist = Math.abs(target - primes[i]);
		if (dist < minDist) {
			minDist = dist;
			closest = primes[i];
		}
	}
	return closest;
}

// ---- Generate modulus map from top vertices ----
function generateModulusMap(primes, topVertices) {
	var map = [];
	var i, j;
	for (i = 0; i < topVertices.length; i++) {
		var v = topVertices[i];
		var startPrime = v.prime;
		var endPrime = v.nextPrime;
		var gap = v.gap;
		var step = Math.floor(gap / 5) || 1;
		for (j = startPrime; j <= endPrime; j += step) {
			map.push(j);
		}
	}
	return map;
}

// ---- CONFIGURATION ----
var CONFIG = {
	numPrimes: 1000,
	numTrials: 100,
	useModulusMap: false
};

// ---- FORMULA COLLECTION (function pointers) ----

// Formula 1: Geometric Interpolation
function formulaGeometric(prime, index, allPrimes, arcData) {
	var t = index / (allPrimes.length - 1);
	var predictedValue = arcData.minVal + t * (arcData.maxVal - arcData.minVal);
	var gapCorrection = arcData.meanGap * Math.sin(t * Math.PI * 2) * 0.15;
	return Math.round(predictedValue + gapCorrection);
}

// Formula 2: Pi-Based Prediction
function formulaPiBased(prime, index, allPrimes, arcData) {
	var t = index / (allPrimes.length - 1);
	var piFactor = Math.PI / 4;
	var predictedValue = arcData.minVal + t * (arcData.maxVal - arcData.minVal);
	var piCorrection = arcData.meanGap * Math.sin(t * Math.PI * 2 + piFactor);
	return Math.round(predictedValue + piCorrection);
}

// Formula 3: Modulus Map
function formulaModulusMap(prime, index, allPrimes, arcData) {
	var modulus = arcData.modulus || 1;
	var t = (prime % modulus) / modulus;
	var predictedValue = arcData.minVal + t * (arcData.maxVal - arcData.minVal);
	return Math.round(predictedValue);
}

// Formula 4: Zeta-Based Prediction
function formulaZetaBased(prime, index, allPrimes, arcData) {
	var t = index / (allPrimes.length - 1);
	var zetaCorrection = arcData.meanGap * (1 / (1 + Math.exp(-t * 10))) - arcData.meanGap / 2;
	var predictedValue = arcData.minVal + t * (arcData.maxVal - arcData.minVal);
	return Math.round(predictedValue + zetaCorrection);
}

// Formula 5: Wobble-Enhanced
function formulaWobbleEnhanced(prime, index, allPrimes, arcData) {
	var t = index / (allPrimes.length - 1);
	var predictedValue = arcData.minVal + t * (arcData.maxVal - arcData.minVal);
	var wobbleCorrection = arcData.meanGap * 0.5 * Math.sin(t * Math.PI * 6);
	return Math.round(predictedValue + wobbleCorrection);
}

// ---- SELECT ACTIVE FORMULA ----
var ACTIVE_FORMULA = formulaGeometric;

// ---- Test Harness ----
function testFormula(primes, arcData, numTrials) {
	var hits = 0;
	var misses = 0;
	var errors = [];
	var i, targetIndex, targetPrime, predicted, actual, foundMatch;

	for (i = 0; i < numTrials && i < primes.length; i++) {
		targetIndex = Math.floor(Math.random() * primes.length);
		targetPrime = primes[targetIndex];

		predicted = ACTIVE_FORMULA(targetPrime, targetIndex, primes, arcData);
		actual = findClosestPrime(predicted, primes);
		foundMatch = (actual === targetPrime);

		if (foundMatch) {
			hits++;
			} else {
				misses++;
				errors.push({
					target: targetPrime,
					predicted: predicted,
					actual: actual,
					error: Math.abs(predicted - targetPrime)
				});
			}
		}

		return {
			hits: hits,
			misses: misses,
			successRate: hits / (hits + misses) * 100,
			errors: errors
		};
	}

	// ---- Main execution ----
	function runFactorTest() {
		var numPrimes = CONFIG.numPrimes;
		var primes = getFirstPrimes(numPrimes);
		var coords = mapPrimesToArc(primes);
		var lengths = calculateSideLengths(coords);
		var wobble = calculateWobble(lengths);
		var topVertices = findTopVertices(coords, lengths, 10);

		var arcData = {
			minVal: primes[0],
			maxVal: primes[primes.length - 1],
			meanGap: calculateMeanGap(primes),
			topVertices: topVertices,
			modulus: CONFIG.useModulusMap ? primes[primes.length - 1] : 1
		};

		if (CONFIG.useModulusMap) {
			var modulusMap = generateModulusMap(primes, topVertices);
			arcData.modulusMap = modulusMap;
		}

		var numTrials = CONFIG.numTrials || 100;
		var result = testFormula(primes, arcData, numTrials);

		api.print("=== FACTOR PREDICTION TEST ===");
		api.print("");
		api.print("Formula: " + ACTIVE_FORMULA.name);
		api.print("Primes tested: " + numPrimes);
		api.print("Trials: " + numTrials);
		api.print("Modulus map: " + (CONFIG.useModulusMap ? "ON" : "OFF"));
		api.print("");
		api.print("--- Arc Statistics ---");
		api.print("First prime: " + primes[0]);
		api.print("Last prime: " + primes[primes.length - 1]);
		api.print("Wobble factor: " + wobble.toFixed(4) + "x");
		api.print("Mean gap: " + arcData.meanGap.toFixed(2));
		api.print("");
		api.print("--- Top 3 Vertices ---");
		for (var i = 0; i < Math.min(3, topVertices.length); i++) {
			var v = topVertices[i];
			api.print("  #" + (i + 1) + ": " + v.prime + " -> " + v.nextPrime +
			" (gap: " + v.gap + ")");
		}
		api.print("");
		api.print("--- Results ---");
		api.print("Hits: " + result.hits);
		api.print("Misses: " + result.misses);
		api.print("Success rate: " + result.successRate.toFixed(2) + "%");
		api.print("");
		api.print("--- Errors (Top 5) ---");
		var sortedErrors = result.errors.sort(function(a, b) {
			return b.error - a.error;
		});
		for (var j = 0; j < Math.min(5, sortedErrors.length); j++) {
			var e = sortedErrors[j];
			api.print("  Target: " + e.target + " | Predicted: " + e.predicted +
			" | Actual: " + e.actual + " | Error: " + e.error);
		}
		api.print("");
		api.print("=== TEST COMPLETE ===");
	}

	// ---- Run it ----
	runFactorTest();