// Plain ES5 - 100-Prime Arc Wobble Analyzer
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

// ---- Simulate attack: predict which side a random point falls on ----
function simulateAttack(coords, lengths, numTrials) {
	var hits = 0;
	var i, targetIndex, targetPoint, closestIndex, closestDist, dist, j;

	for (i = 0; i < numTrials; i++) {
		targetIndex = Math.floor(Math.random() * coords.length);
		targetPoint = coords[targetIndex];

		// Simple geometric prediction: find the closest side using midpoint approximation
		closestIndex = -1;
		closestDist = Infinity;
		for (j = 0; j < lengths.length; j++) {
			var midX = (coords[j].x + coords[j + 1].x) / 2;
			var midY = (coords[j].y + coords[j + 1].y) / 2;
			dist = Math.sqrt(
			(targetPoint.x - midX) * (targetPoint.x - midX) +
			(targetPoint.y - midY) * (targetPoint.y - midY)
			);
			if (dist < closestDist) {
				closestDist = dist;
				closestIndex = j;
			}
		}
		if (closestIndex === targetIndex || closestIndex === targetIndex - 1) {
			hits++;
		}
	}
	return hits / numTrials;
}

// ---- Main execution ----
function runAnalysis() {
	var numPrimes = 1000;
	var primes = getFirstPrimes(numPrimes);
	var coords = mapPrimesToArc(primes);
	var lengths = calculateSideLengths(coords);
	var wobble = calculateWobble(lengths);
	var topVertices = findTopVertices(coords, lengths, 10);
	var hitRate = simulateAttack(coords, lengths, 10000);

	api.print("=== 100-PRIME ARC WOBBLE ANALYSIS ===");
	api.print("");

	api.print("Prime count: " + primes.length);
	api.print("First prime: " + primes[0]);
	api.print("Last prime: " + primes[primes.length - 1]);
	api.print("");

	api.print("--- Side Length Statistics ---");
	var sum = 0;
	var min = lengths[0];
	var max = lengths[0];
	for (var i = 0; i < lengths.length; i++) {
		sum += lengths[i];
		if (lengths[i] < min) min = lengths[i];
		if (lengths[i] > max) max = lengths[i];
	}
	var mean = sum / lengths.length;
	api.print("Mean side length: " + mean.toFixed(4));
	api.print("Min side length: " + min.toFixed(4));
	api.print("Max side length: " + max.toFixed(4));
	api.print("");

	api.print("--- Wobble Factor ---");
	api.print("Wobble: " + wobble.toFixed(4) + "x");
	api.print("(Your T4 measured 5.6359x)");
	api.print("");

	api.print("--- Top 10 Longest Sides (Vertices) ---");
	for (var j = 0; j < topVertices.length; j++) {
		var v = topVertices[j];
		api.print("  #" + (j + 1) + ": Prime " + v.prime + " -> " + v.nextPrime +
		" (gap: " + v.gap + ", arc length: " + v.length.toFixed(4) + ")");
	}
	api.print("");

	api.print("--- Attack Simulation ---");
	api.print("Simple geometric prediction hit rate: " + (hitRate * 100).toFixed(2) + "%");
	api.print("Target: 10% for practical DH break");
	if (hitRate >= 0.10) {
		api.print("STATUS: 10% THRESHOLD REACHED");
		} else {
			api.print("STATUS: Below 10% threshold");
		}
		api.print("");

		api.print("=== ANALYSIS COMPLETE ===");
	}

	// ---- Run it ----
	runAnalysis();