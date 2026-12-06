// trits.js - whole numbers in trits for jsconnect's Diffie-Hellman: a number is a little-endian array of "trit bytes",
// each holding five trits (0..242, 3^5 = 243 values), so a 2048-bit number is 259 of them. Multiplication is a table:
// the 243 x 243 products are looked up (two tables, the low and high trit byte), never multiplied - the same algorithm
// as the Z80 and the server run, only the table size differs by platform. Division is schoolbook base 243 (Knuth's
// algorithm D), modular exponentiation square-and-multiply over the exponent's trits (cube per trit, multiply by 0, 1
// or 2 more). On the wire a number is its trit bytes most significant first, no leading zeros (tritToBytes /
// tritFromBytes). Plain functions and one g_ table, ES5, no dependencies; node and the browser alike.
// (c) 2026 Cyborg Unicorn Pty Ltd - open source under the UNINTELLIGENCE SOFTWARE LICENSE v1.2

var TRIT_BASE = 243;

var g_arrTritMulLo = null;		// [a * 243 + b] -> (a * b) % 243
var g_arrTritMulHi = null;		// [a * 243 + b] -> floor((a * b) / 243)

// a + b
function tritAdd(arrA_a, arrB_a)
{
	var arrResult = [];
	var intCarry = 0;
	var intSum = 0;
	var intI = 0;
	var intLength = Math.max(arrA_a.length, arrB_a.length);

	for (intI = 0; intI < intLength; intI++)
	{
		intSum = ((intI < arrA_a.length) ? arrA_a[intI] : 0) + ((intI < arrB_a.length) ? arrB_a[intI] : 0) + intCarry;
		if (intSum >= TRIT_BASE) { arrResult.push(intSum - TRIT_BASE); intCarry = 1; }
		else { arrResult.push(intSum); intCarry = 0; }
	}
	if (intCarry > 0) { arrResult.push(intCarry); }

	return tritTrim(arrResult);
}

// a compared with b: -1, 0, 1
function tritCmp(arrA_a, arrB_a)
{
	var intResult = 0;
	var intI = 0;
	var arrA = tritTrim(arrA_a.slice(0));
	var arrB = tritTrim(arrB_a.slice(0));

	if (arrA.length !== arrB.length)
	{
		intResult = (arrA.length < arrB.length) ? -1 : 1;
	}
	else
	{
		for (intI = arrA.length - 1; (intI >= 0) && (intResult === 0); intI--)
		{
			if (arrA[intI] !== arrB[intI]) { intResult = (arrA[intI] < arrB[intI]) ? -1 : 1; }
		}
	}

	return intResult;
}

// a / b: { q, r } (b not zero)
function tritDivMod(arrA_a, arrB_a)
{
	var arrA = tritTrim(arrA_a.slice(0));
	var arrB = tritTrim(arrB_a.slice(0));
	var objResult = { q: [0], r: [0] };
	var intShift = 0;
	var arrU = null;
	var arrV = null;
	var arrQ = null;
	var intN = 0;
	var intM = 0;
	var intJ = 0;
	var intI = 0;
	var intQhat = 0;
	var intRhat = 0;
	var intTop = 0;
	var intBorrow = 0;
	var intCarry = 0;
	var intT = 0;
	var intP = 0;

	if (tritIsZero(arrB)) { throw new Error('tritDivMod: division by zero'); }

	if (tritCmp(arrA, arrB) < 0)
	{
		objResult = { q: [0], r: arrA };
	}
	else if (arrB.length === 1)
	{
		// one trit byte: short division
		arrQ = [];
		intRhat = 0;
		for (intI = arrA.length - 1; intI >= 0; intI--)
		{
			intT = intRhat * TRIT_BASE + arrA[intI];
			arrQ[intI] = Math.floor(intT / arrB[0]);
			intRhat = intT - arrQ[intI] * arrB[0];
		}
		objResult = { q: tritTrim(arrQ), r: [intRhat] };
	}
	else
	{
		// Knuth D: scale so the divisor's top trit byte is at least half the base, then one quotient trit byte at a time
		intShift = Math.floor(TRIT_BASE / (arrB[arrB.length - 1] + 1));
		arrU = tritMulSmall(arrA, intShift);
		arrV = tritMulSmall(arrB, intShift);
		intN = arrV.length;
		while (arrU.length < arrA.length + 1) { arrU.push(0); }
		intM = arrU.length - intN;
		arrQ = [];
		for (intJ = intM - 1; intJ >= 0; intJ--)
		{
			intTop = arrU[intJ + intN] * TRIT_BASE + arrU[intJ + intN - 1];
			intQhat = Math.floor(intTop / arrV[intN - 1]);
			intRhat = intTop - intQhat * arrV[intN - 1];
			while ((intQhat >= TRIT_BASE) || ((intRhat < TRIT_BASE) && (intQhat * arrV[intN - 2] > intRhat * TRIT_BASE + arrU[intJ + intN - 2])))
			{
				intQhat--;
				intRhat += arrV[intN - 1];
			}
			// u[j..j+n] -= qhat * v
			intBorrow = 0;
			intCarry = 0;
			for (intI = 0; intI < intN; intI++)
			{
				intP = intQhat * arrV[intI] + intCarry;
				intCarry = Math.floor(intP / TRIT_BASE);
				intT = arrU[intI + intJ] - (intP - intCarry * TRIT_BASE) - intBorrow;
				if (intT < 0) { intT += TRIT_BASE; intBorrow = 1; } else { intBorrow = 0; }
				arrU[intI + intJ] = intT;
			}
			intT = arrU[intJ + intN] - intCarry - intBorrow;
			if (intT < 0)
			{
				// one too many: add v back
				arrU[intJ + intN] = intT + TRIT_BASE;
				intQhat--;
				intCarry = 0;
				for (intI = 0; intI < intN; intI++)
				{
					intT = arrU[intI + intJ] + arrV[intI] + intCarry;
					if (intT >= TRIT_BASE) { intT -= TRIT_BASE; intCarry = 1; } else { intCarry = 0; }
					arrU[intI + intJ] = intT;
				}
				arrU[intJ + intN] = (arrU[intJ + intN] + intCarry) % TRIT_BASE;
			}
			else
			{
				arrU[intJ + intN] = intT;
			}
			arrQ[intJ] = intQhat;
		}
		// the remainder is u[0..n) unscaled
		objResult = { q: tritTrim(arrQ), r: tritDivSmall(tritTrim(arrU.slice(0, intN)), intShift) };
	}

	return objResult;
}

// a / small (an int below the base), the quotient only
function tritDivSmall(arrA_a, intSmall_a)
{
	var arrResult = [];
	var intRemainder = 0;
	var intT = 0;
	var intI = 0;

	for (intI = arrA_a.length - 1; intI >= 0; intI--)
	{
		intT = intRemainder * TRIT_BASE + arrA_a[intI];
		arrResult[intI] = Math.floor(intT / intSmall_a);
		intRemainder = intT - arrResult[intI] * intSmall_a;
	}

	return tritTrim(arrResult);
}

// from the wire: trit bytes most significant first (a string of char codes or an array), each 0..242
function tritFromBytes(varBytes_a)
{
	var arrResult = [];
	var intI = 0;
	var intValue = 0;
	var intLength = varBytes_a.length;

	for (intI = intLength - 1; intI >= 0; intI--)
	{
		intValue = (typeof varBytes_a === 'string') ? varBytes_a.charCodeAt(intI) : varBytes_a[intI];
		if ((intValue < 0) || (intValue >= TRIT_BASE)) { throw new Error('tritFromBytes: not a trit byte: ' + intValue); }
		arrResult.push(intValue);
	}

	return tritTrim(arrResult);
}

function tritFromInt(intValue_a)
{
	var arrResult = [];
	var intValue = intValue_a;

	if (intValue < 0) { throw new Error('tritFromInt: negative'); }
	while (intValue > 0)
	{
		arrResult.push(intValue % TRIT_BASE);
		intValue = Math.floor(intValue / TRIT_BASE);
	}
	if (arrResult.length === 0) { arrResult.push(0); }

	return arrResult;
}

// from ordinary bytes (8-bit, most significant first): repeated division of the byte array by 243
function tritFromOctets(arrBytes_a)
{
	var arrResult = [];
	var arrCurrent = Array.prototype.slice.call(arrBytes_a);
	var arrNext = [];
	var intStart = 0;
	var intI = 0;
	var intValue = 0;
	var intRemainder = 0;

	while (intStart < arrCurrent.length)
	{
		arrNext = [];
		intRemainder = 0;
		for (intI = intStart; intI < arrCurrent.length; intI++)
		{
			intValue = intRemainder * 256 + arrCurrent[intI];
			arrNext.push(Math.floor(intValue / TRIT_BASE));
			intRemainder = intValue % TRIT_BASE;
		}
		arrResult.push(intRemainder);
		arrCurrent = arrNext;
		intStart = 0;
		while ((intStart < arrCurrent.length) && (arrCurrent[intStart] === 0)) { intStart++; }
	}
	if (arrResult.length === 0) { arrResult.push(0); }

	return arrResult;
}

function tritIsZero(arrA_a)
{
	var blnResult = true;
	var intI = 0;
	for (intI = 0; (intI < arrA_a.length) && blnResult; intI++)
	{
		if (arrA_a[intI] !== 0) { blnResult = false; }
	}
	return blnResult;
}

// a mod m
function tritMod(arrA_a, arrM_a)
{
	return tritDivMod(arrA_a, arrM_a).r;
}

// g ^ e mod m, Montgomery form so no division is ever done in the loop: R = 243^n for the modulus's n trit bytes and
// every product is a table lookup. The exponent is walked two trits (one base-9 digit) at a time from the top: two
// cubes then one product with the precomputed g^0..g^8. m must be odd and not a multiple of 3 (a prime above 3 is)
function tritModExp(arrG_a, arrE_a, arrM_a)
{
	var arrM = tritTrim(arrM_a.slice(0));
	var intN = arrM.length;
	var objMont = tritMontSetup(arrM);
	var arrPowers = [];
	var arrResult = null;
	var arrTrits = tritToTrits(arrE_a);
	var intI = 0;
	var intDigit = 0;
	var blnStarted = false;

	arrPowers.push(tritMontIn(tritPad([1], intN), objMont));
	arrPowers.push(tritMontIn(tritPad(tritMod(arrG_a, arrM), intN), objMont));
	for (intI = 2; intI < 9; intI++) { arrPowers.push(tritMontMul(arrPowers[intI - 1], arrPowers[1], objMont)); }
	arrResult = arrPowers[0];
	if ((arrTrits.length % 2) === 1) { arrTrits.push(0); }
	for (intI = arrTrits.length - 2; intI >= 0; intI -= 2)
	{
		intDigit = arrTrits[intI + 1] * 3 + arrTrits[intI];
		if (blnStarted)
		{
			arrResult = tritMontMul(tritMontMul(arrResult, arrResult, objMont), arrResult, objMont);
			arrResult = tritMontMul(tritMontMul(arrResult, arrResult, objMont), arrResult, objMont);
		}
		if (intDigit > 0)
		{
			arrResult = tritMontMul(arrResult, arrPowers[intDigit], objMont);
			blnStarted = true;
		}
	}

	return tritTrim(Array.prototype.slice.call(tritMontOut(arrResult, objMont)));
}

// into Montgomery form: x * R mod m
function tritMontIn(arrX_a, objMont_a)
{
	return tritMontMul(arrX_a, objMont_a.r2, objMont_a);
}

// a * b * R^-1 mod m (CIOS); a and b are n trit bytes each (padded), the result n trit bytes
function tritMontMul(arrA_a, arrB_a, objMont_a)
{
	var intN = objMont_a.n;
	var arrM = objMont_a.m;
	var arrLo = g_arrTritMulLo;
	var arrHi = g_arrTritMulHi;
	var arrT = objMont_a.t;
	var arrResult = new Int32Array(intN);
	var intI = 0;
	var intJ = 0;
	var intA = 0;
	var intU = 0;
	var intIndex = 0;
	var intS = 0;
	var intCarry = 0;
	var intC = 0;
	var blnGreater = false;
	var blnDecided = false;
	var intBorrow = 0;

	for (intJ = 0; intJ <= intN + 1; intJ++) { arrT[intJ] = 0; }
	for (intI = 0; intI < intN; intI++)
	{
		// t += a[i] * b
		intA = arrA_a[intI] * TRIT_BASE;
		intCarry = 0;
		for (intJ = 0; intJ < intN; intJ++)
		{
			intIndex = intA + arrB_a[intJ];
			intS = arrT[intJ] + arrLo[intIndex] + intCarry;
			intC = (intS >= TRIT_BASE) ? ((intS >= 2 * TRIT_BASE) ? 2 : 1) : 0;
			arrT[intJ] = intS - intC * TRIT_BASE;
			intCarry = arrHi[intIndex] + intC;
		}
		intS = arrT[intN] + intCarry;
		intC = (intS / TRIT_BASE) | 0;
		arrT[intN] = intS - intC * TRIT_BASE;
		arrT[intN + 1] = intC;
		// t += u * m with u = t[0] * m' mod 243, so that t[0] becomes 0; then t /= 243
		intU = arrLo[arrT[0] * TRIT_BASE + objMont_a.mInv];
		intA = intU * TRIT_BASE;
		intCarry = 0;
		for (intJ = 0; intJ < intN; intJ++)
		{
			intIndex = intA + arrM[intJ];
			intS = arrT[intJ] + arrLo[intIndex] + intCarry;
			intC = (intS >= TRIT_BASE) ? ((intS >= 2 * TRIT_BASE) ? 2 : 1) : 0;
			arrT[intJ] = intS - intC * TRIT_BASE;
			intCarry = arrHi[intIndex] + intC;
		}
		intS = arrT[intN] + intCarry;
		intC = (intS / TRIT_BASE) | 0;
		arrT[intN] = intS - intC * TRIT_BASE;
		arrT[intN + 1] += intC;
		for (intJ = 0; intJ <= intN; intJ++) { arrT[intJ] = arrT[intJ + 1]; }
		arrT[intN + 1] = 0;
	}
	// t < 2m: one subtraction at most
	if (arrT[intN] > 0) { blnGreater = true; blnDecided = true; }
	for (intJ = intN - 1; (intJ >= 0) && !blnDecided; intJ--)
	{
		if (arrT[intJ] !== arrM[intJ]) { blnGreater = (arrT[intJ] > arrM[intJ]); blnDecided = true; }
	}
	if (blnGreater || !blnDecided)
	{
		intBorrow = 0;
		for (intJ = 0; intJ < intN; intJ++)
		{
			intS = arrT[intJ] - arrM[intJ] - intBorrow;
			if (intS < 0) { intS += TRIT_BASE; intBorrow = 1; } else { intBorrow = 0; }
			arrResult[intJ] = intS;
		}
	}
	else
	{
		for (intJ = 0; intJ < intN; intJ++) { arrResult[intJ] = arrT[intJ]; }
	}

	return arrResult;
}

// out of Montgomery form: x * R^-1 mod m
function tritMontOut(arrX_a, objMont_a)
{
	var arrOne = new Int32Array(objMont_a.n);
	arrOne[0] = 1;
	return tritMontMul(arrX_a, arrOne, objMont_a);
}

// what a modulus needs once: n, m as a typed array, m' = -m^-1 mod 243 (found by trial, 243 values), R^2 mod m
function tritMontSetup(arrM_a)
{
	var intN = arrM_a.length;
	var objResult = { n: intN, m: new Int32Array(intN), mInv: 0, r2: null, t: new Int32Array(intN + 2) };
	var intI = 0;
	var arrR2 = null;

	tritTables();
	for (intI = 0; intI < intN; intI++) { objResult.m[intI] = arrM_a[intI]; }
	for (intI = 1; (intI < TRIT_BASE) && (objResult.mInv === 0); intI++)
	{
		if (((arrM_a[0] * intI) % TRIT_BASE) === TRIT_BASE - 1) { objResult.mInv = intI; }
	}
	if (objResult.mInv === 0) { throw new Error('tritModExp: the modulus must be coprime to 243'); }
	// R^2 mod m = 243^(2n) mod m, by one division
	arrR2 = [];
	for (intI = 0; intI < 2 * intN; intI++) { arrR2.push(0); }
	arrR2.push(1);
	objResult.r2 = tritPad(tritMod(arrR2, arrM_a), intN);

	return objResult;
}

// a * b, every product a table lookup: the column sums carry in whole trit bytes
function tritMul(arrA_a, arrB_a)
{
	var arrResult = [];
	var intI = 0;
	var intJ = 0;
	var intA = 0;
	var intIndex = 0;
	var intCarry = 0;
	var intSum = 0;
	var intLength = arrA_a.length + arrB_a.length;

	tritTables();
	for (intI = 0; intI < intLength; intI++) { arrResult[intI] = 0; }
	for (intI = 0; intI < arrA_a.length; intI++)
	{
		intA = arrA_a[intI] * TRIT_BASE;
		if (arrA_a[intI] !== 0)
		{
			for (intJ = 0; intJ < arrB_a.length; intJ++)
			{
				intIndex = intA + arrB_a[intJ];
				arrResult[intI + intJ] += g_arrTritMulLo[intIndex];
				arrResult[intI + intJ + 1] += g_arrTritMulHi[intIndex];
			}
		}
	}
	// the columns carried once at the end (a column sum stays far below 2^31)
	intCarry = 0;
	for (intI = 0; intI < intLength; intI++)
	{
		intSum = arrResult[intI] + intCarry;
		intCarry = Math.floor(intSum / TRIT_BASE);
		arrResult[intI] = intSum - intCarry * TRIT_BASE;
	}
	while (intCarry > 0)
	{
		arrResult.push(intCarry % TRIT_BASE);
		intCarry = Math.floor(intCarry / TRIT_BASE);
	}

	return tritTrim(arrResult);
}

function tritMulMod(arrA_a, arrB_a, arrM_a)
{
	return tritMod(tritMul(arrA_a, arrB_a), arrM_a);
}

// a * small (an int below the base)
function tritMulSmall(arrA_a, intSmall_a)
{
	var arrResult = [];
	var intCarry = 0;
	var intT = 0;
	var intI = 0;

	for (intI = 0; intI < arrA_a.length; intI++)
	{
		intT = arrA_a[intI] * intSmall_a + intCarry;
		intCarry = Math.floor(intT / TRIT_BASE);
		arrResult.push(intT - intCarry * TRIT_BASE);
	}
	while (intCarry > 0)
	{
		arrResult.push(intCarry % TRIT_BASE);
		intCarry = Math.floor(intCarry / TRIT_BASE);
	}

	return tritTrim(arrResult);
}

// x as n trit bytes in a typed array (zeros above)
function tritPad(arrX_a, intN_a)
{
	var arrResult = new Int32Array(intN_a);
	var intI = 0;
	for (intI = 0; (intI < arrX_a.length) && (intI < intN_a); intI++) { arrResult[intI] = arrX_a[intI]; }
	return arrResult;
}

// a random number of so many trit bytes from a source of random bytes (fnBytes_a(count) -> array of 0..255): each
// byte is a trit byte when below 243, else another is drawn - no bias; the top trit byte is never zero
function tritRandom(intTritBytes_a, fnBytes_a)
{
	var arrResult = [];
	var arrDraw = null;
	var intI = 0;

	while (arrResult.length < intTritBytes_a)
	{
		arrDraw = fnBytes_a(intTritBytes_a * 2);
		for (intI = 0; (intI < arrDraw.length) && (arrResult.length < intTritBytes_a); intI++)
		{
			if (arrDraw[intI] < TRIT_BASE) { arrResult.push(arrDraw[intI]); }
		}
	}
	if (arrResult[intTritBytes_a - 1] === 0) { arrResult[intTritBytes_a - 1] = 1 + (arrResult[0] % (TRIT_BASE - 1)); }

	return arrResult;
}

// a - b (a >= b)
function tritSub(arrA_a, arrB_a)
{
	var arrResult = [];
	var intBorrow = 0;
	var intT = 0;
	var intI = 0;

	if (tritCmp(arrA_a, arrB_a) < 0) { throw new Error('tritSub: negative result'); }
	for (intI = 0; intI < arrA_a.length; intI++)
	{
		intT = arrA_a[intI] - ((intI < arrB_a.length) ? arrB_a[intI] : 0) - intBorrow;
		if (intT < 0) { intT += TRIT_BASE; intBorrow = 1; } else { intBorrow = 0; }
		arrResult.push(intT);
	}

	return tritTrim(arrResult);
}

// the two product tables, made once
function tritTables()
{
	var intA = 0;
	var intB = 0;
	var intP = 0;

	if (g_arrTritMulLo === null)
	{
		g_arrTritMulLo = (typeof Uint8Array === 'function') ? new Uint8Array(TRIT_BASE * TRIT_BASE) : [];
		g_arrTritMulHi = (typeof Uint8Array === 'function') ? new Uint8Array(TRIT_BASE * TRIT_BASE) : [];
		for (intA = 0; intA < TRIT_BASE; intA++)
		{
			for (intB = 0; intB < TRIT_BASE; intB++)
			{
				intP = intA * intB;
				g_arrTritMulLo[intA * TRIT_BASE + intB] = intP % TRIT_BASE;
				g_arrTritMulHi[intA * TRIT_BASE + intB] = Math.floor(intP / TRIT_BASE);
			}
		}
	}
}

// to the wire: trit bytes most significant first, as an array of 0..242
function tritToBytes(arrA_a)
{
	var arrResult = [];
	var arrA = tritTrim(arrA_a.slice(0));
	var intI = 0;

	for (intI = arrA.length - 1; intI >= 0; intI--)
	{
		arrResult.push(arrA[intI]);
	}

	return arrResult;
}

// to ordinary bytes (8-bit, most significant first): repeated division of the trit array by 256
function tritToOctets(arrA_a)
{
	var arrResult = [];
	var arrCurrent = tritTrim(arrA_a.slice(0));
	var arrNext = [];
	var intI = 0;
	var intValue = 0;
	var intRemainder = 0;

	while (!tritIsZero(arrCurrent))
	{
		arrNext = [];
		intRemainder = 0;
		for (intI = arrCurrent.length - 1; intI >= 0; intI--)
		{
			intValue = intRemainder * TRIT_BASE + arrCurrent[intI];
			arrNext[intI] = Math.floor(intValue / 256);
			intRemainder = intValue % 256;
		}
		arrResult.unshift(intRemainder);
		arrCurrent = tritTrim(arrNext);
	}
	if (arrResult.length === 0) { arrResult.push(0); }

	return arrResult;
}

// the number as its trits, least significant first (0, 1 or 2 each)
function tritToTrits(arrA_a)
{
	var arrResult = [];
	var intI = 0;
	var intK = 0;
	var intValue = 0;

	for (intI = 0; intI < arrA_a.length; intI++)
	{
		intValue = arrA_a[intI];
		for (intK = 0; intK < 5; intK++)
		{
			arrResult.push(intValue % 3);
			intValue = Math.floor(intValue / 3);
		}
	}
	while ((arrResult.length > 1) && (arrResult[arrResult.length - 1] === 0)) { arrResult.pop(); }

	return arrResult;
}

// leading zero trit bytes off (the array itself), never below one trit byte
function tritTrim(arrA_a)
{
	while ((arrA_a.length > 1) && (arrA_a[arrA_a.length - 1] === 0)) { arrA_a.pop(); }
	if (arrA_a.length === 0) { arrA_a.push(0); }
	return arrA_a;
}
