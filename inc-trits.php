<?php
// inc-trits.php - the one piece of big-number arithmetic jsconnect (inc-jsconnect.php) needs: g ^ e mod m over hex
// strings, for the Diffie-Hellman exchanges. Three ways, the first available taken: gmp, bcmath, or the same trit
// arithmetic the page runs (js/trits.js) in plain PHP - numbers as little-endian arrays of trit bytes 0..242 (base 243),
// products by table lookup, the modular power in Montgomery form. The pure way is slow (seconds per power on a
// 2048-bit group): a host without gmp or bcmath should know. tritsWay() says which is in use.
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd.

define("TRIT_BASE", 243);

$g_arrTritMulLo = null;		// [a * 243 + b] -> (a * b) % 243
$g_arrTritMulHi = null;		// [a * 243 + b] -> floor((a * b) / 243)

// g ^ e mod m, all hex strings in, hex out (lower case, no leading zeros, "0" for zero)
function tritsModPowHex($strBase_a, $strExponent_a, $strModulus_a)
{
	$strResult = '';
	$strWay = tritsWay();

	if ($strWay == 'gmp')
	{
		$strResult = gmp_strval(gmp_powm(gmp_init($strBase_a, 16), gmp_init($strExponent_a, 16), gmp_init($strModulus_a, 16)), 16);
	}
	else if ($strWay == 'bcmath')
	{
		$strResult = tritsDecToHex(bcpowmod(tritsHexToDec($strBase_a), tritsHexToDec($strExponent_a), tritsHexToDec($strModulus_a)));
	}
	else
	{
		$strResult = tritsToHex(tritModExp(tritsFromHex($strBase_a), tritsFromHex($strExponent_a), tritsFromHex($strModulus_a)));
	}
	$strResult = ltrim($strResult, '0');
	if (strlen($strResult) == 0)
	{
		$strResult = '0';
	}

	return $strResult;
}

// which arithmetic this host runs: gmp, bcmath or trits
function tritsWay()
{
	$strResult = 'trits';

	if (function_exists('gmp_powm'))
	{
		$strResult = 'gmp';
	}
	else if (function_exists('bcpowmod'))
	{
		$strResult = 'bcmath';
	}

	return $strResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// bcmath needs decimal strings
// ---------------------------------------------------------------------------------------------------------------------

function tritsDecToHex($strDec_a)
{
	$strResult = '';
	$strDec = $strDec_a;

	while (bccomp($strDec, '0') > 0)
	{
		$strResult = dechex((int)bcmod($strDec, '16')) . $strResult;
		$strDec = bcdiv($strDec, '16', 0);
	}
	if (strlen($strResult) == 0)
	{
		$strResult = '0';
	}

	return $strResult;
}

function tritsHexToDec($strHex_a)
{
	$strResult = '0';
	$intI = 0;

	for ($intI = 0; $intI < strlen($strHex_a); $intI++)
	{
		$strResult = bcadd(bcmul($strResult, '16', 0), (string)hexdec($strHex_a[$intI]), 0);
	}

	return $strResult;
}

// ---------------------------------------------------------------------------------------------------------------------
// the trit way: js/trits.js in PHP (the same functions, the same names)
// ---------------------------------------------------------------------------------------------------------------------

// trit bytes (little-endian) from a hex string
function tritsFromHex($strHex_a)
{
	$strHex = (strlen($strHex_a) % 2 == 1) ? ('0' . $strHex_a) : $strHex_a;
	$arrBytes = array();
	$intI = 0;

	for ($intI = 0; $intI < strlen($strHex); $intI += 2)
	{
		$arrBytes[] = hexdec(substr($strHex, $intI, 2));
	}

	return tritFromOctets($arrBytes);
}

// hex (lower case, big-endian) from trit bytes
function tritsToHex($arrX_a)
{
	$arrBytes = tritToOctets($arrX_a);
	$strResult = '';
	$intI = 0;

	for ($intI = 0; $intI < count($arrBytes); $intI++)
	{
		$strResult .= str_pad(dechex($arrBytes[$intI]), 2, '0', STR_PAD_LEFT);
	}

	return $strResult;
}

// -1, 0, 1 as a < b, a == b, a > b
function tritCmp($arrA_a, $arrB_a)
{
	$arrA = tritTrim($arrA_a);
	$arrB = tritTrim($arrB_a);
	$intResult = 0;
	$intI = 0;

	if (count($arrA) != count($arrB))
	{
		$intResult = (count($arrA) < count($arrB)) ? -1 : 1;
	}
	else
	{
		for ($intI = count($arrA) - 1; ($intI >= 0) && ($intResult == 0); $intI--)
		{
			if ($arrA[$intI] != $arrB[$intI])
			{
				$intResult = ($arrA[$intI] < $arrB[$intI]) ? -1 : 1;
			}
		}
	}

	return $intResult;
}

// trit bytes from ordinary (8-bit, big-endian) bytes: repeated division of the byte array by 243
function tritFromOctets($arrBytes_a)
{
	$arrResult = array();
	$arrCurrent = array_values($arrBytes_a);
	$intI = 0;
	$intRemainder = 0;
	$intValue = 0;
	$arrNext = array();
	$intStart = 0;

	while ($intStart < count($arrCurrent))
	{
		$arrNext = array();
		$intRemainder = 0;
		for ($intI = $intStart; $intI < count($arrCurrent); $intI++)
		{
			$intValue = $intRemainder * 256 + $arrCurrent[$intI];
			$arrNext[] = (int)($intValue / TRIT_BASE);
			$intRemainder = $intValue % TRIT_BASE;
		}
		$arrResult[] = $intRemainder;
		$arrCurrent = $arrNext;
		$intStart = 0;
		while (($intStart < count($arrCurrent)) && ($arrCurrent[$intStart] == 0))
		{
			$intStart++;
		}
	}
	if (count($arrResult) == 0)
	{
		$arrResult[] = 0;
	}

	return $arrResult;
}

// x mod m by schoolbook long division in base 243 (only used once per power, for R^2 and the base)
function tritMod($arrX_a, $arrM_a)
{
	$arrX = tritTrim($arrX_a);
	$arrM = tritTrim($arrM_a);
	$arrRemainder = array(0);
	$intI = 0;
	$intQ = 0;
	$intLo = 0;
	$intHi = 0;
	$intMid = 0;
	$arrTry = array();

	for ($intI = count($arrX) - 1; $intI >= 0; $intI--)
	{
		// remainder = remainder * 243 + digit, then take out as many m as fit (binary search on the single digit q)
		array_unshift($arrRemainder, $arrX[$intI]);
		$arrRemainder = tritTrim($arrRemainder);
		$intLo = 0;
		$intHi = TRIT_BASE - 1;
		while ($intLo < $intHi)
		{
			$intMid = (int)(($intLo + $intHi + 1) / 2);
			$arrTry = tritMulSmall($arrM, $intMid);
			if (tritCmp($arrTry, $arrRemainder) <= 0)
			{
				$intLo = $intMid;
			}
			else
			{
				$intHi = $intMid - 1;
			}
		}
		$intQ = $intLo;
		if ($intQ > 0)
		{
			$arrRemainder = tritSub($arrRemainder, tritMulSmall($arrM, $intQ));
		}
	}

	return tritTrim($arrRemainder);
}

// g ^ e mod m in Montgomery form (see js/trits.js tritModExp): base-9 digits of the exponent from the top
function tritModExp($arrG_a, $arrE_a, $arrM_a)
{
	$arrM = tritTrim($arrM_a);
	$intN = count($arrM);
	$objMont = tritMontSetup($arrM);
	$arrPowers = array();
	$arrResult = null;
	$arrTrits = tritToTrits($arrE_a);
	$intI = 0;
	$intDigit = 0;
	$blnStarted = false;

	$arrPowers[] = tritMontIn(tritPad(array(1), $intN), $objMont);
	$arrPowers[] = tritMontIn(tritPad(tritMod($arrG_a, $arrM), $intN), $objMont);
	for ($intI = 2; $intI < 9; $intI++)
	{
		$arrPowers[] = tritMontMul($arrPowers[$intI - 1], $arrPowers[1], $objMont);
	}
	$arrResult = $arrPowers[0];
	if ((count($arrTrits) % 2) == 1)
	{
		$arrTrits[] = 0;
	}
	for ($intI = count($arrTrits) - 2; $intI >= 0; $intI -= 2)
	{
		$intDigit = $arrTrits[$intI + 1] * 3 + $arrTrits[$intI];
		if ($blnStarted)
		{
			$arrResult = tritMontMul(tritMontMul($arrResult, $arrResult, $objMont), $arrResult, $objMont);
			$arrResult = tritMontMul(tritMontMul($arrResult, $arrResult, $objMont), $arrResult, $objMont);
		}
		if ($intDigit > 0)
		{
			$arrResult = tritMontMul($arrResult, $arrPowers[$intDigit], $objMont);
			$blnStarted = true;
		}
	}

	return tritTrim(tritMontOut($arrResult, $objMont));
}

function tritMontIn($arrX_a, $objMont_a)
{
	return tritMontMul($arrX_a, $objMont_a['r2'], $objMont_a);
}

// a * b * R^-1 mod m (CIOS); a and b n trit bytes each, the result n trit bytes
function tritMontMul($arrA_a, $arrB_a, $objMont_a)
{
	global $g_arrTritMulLo;
	global $g_arrTritMulHi;
	$intN = $objMont_a['n'];
	$arrM = $objMont_a['m'];
	$intMInv = $objMont_a['minv'];
	$arrT = array_fill(0, $intN + 2, 0);
	$arrResult = array_fill(0, $intN, 0);
	$intI = 0;
	$intJ = 0;
	$intA = 0;
	$intU = 0;
	$intIndex = 0;
	$intS = 0;
	$intCarry = 0;
	$intC = 0;
	$blnGreater = false;
	$blnDecided = false;
	$intBorrow = 0;

	for ($intI = 0; $intI < $intN; $intI++)
	{
		$intA = $arrA_a[$intI] * TRIT_BASE;
		$intCarry = 0;
		for ($intJ = 0; $intJ < $intN; $intJ++)
		{
			$intIndex = $intA + $arrB_a[$intJ];
			$intS = $arrT[$intJ] + $g_arrTritMulLo[$intIndex] + $intCarry;
			$intC = ($intS >= TRIT_BASE) ? (($intS >= 2 * TRIT_BASE) ? 2 : 1) : 0;
			$arrT[$intJ] = $intS - $intC * TRIT_BASE;
			$intCarry = $g_arrTritMulHi[$intIndex] + $intC;
		}
		$intS = $arrT[$intN] + $intCarry;
		$intC = (int)($intS / TRIT_BASE);
		$arrT[$intN] = $intS - $intC * TRIT_BASE;
		$arrT[$intN + 1] = $intC;
		$intU = $g_arrTritMulLo[$arrT[0] * TRIT_BASE + $intMInv];
		$intA = $intU * TRIT_BASE;
		$intCarry = 0;
		for ($intJ = 0; $intJ < $intN; $intJ++)
		{
			$intIndex = $intA + $arrM[$intJ];
			$intS = $arrT[$intJ] + $g_arrTritMulLo[$intIndex] + $intCarry;
			$intC = ($intS >= TRIT_BASE) ? (($intS >= 2 * TRIT_BASE) ? 2 : 1) : 0;
			$arrT[$intJ] = $intS - $intC * TRIT_BASE;
			$intCarry = $g_arrTritMulHi[$intIndex] + $intC;
		}
		$intS = $arrT[$intN] + $intCarry;
		$intC = (int)($intS / TRIT_BASE);
		$arrT[$intN] = $intS - $intC * TRIT_BASE;
		$arrT[$intN + 1] += $intC;
		for ($intJ = 0; $intJ <= $intN; $intJ++)
		{
			$arrT[$intJ] = $arrT[$intJ + 1];
		}
		$arrT[$intN + 1] = 0;
	}
	if ($arrT[$intN] > 0)
	{
		$blnGreater = true;
		$blnDecided = true;
	}
	for ($intJ = $intN - 1; ($intJ >= 0) && !$blnDecided; $intJ--)
	{
		if ($arrT[$intJ] != $arrM[$intJ])
		{
			$blnGreater = ($arrT[$intJ] > $arrM[$intJ]);
			$blnDecided = true;
		}
	}
	if ($blnGreater || !$blnDecided)
	{
		$intBorrow = 0;
		for ($intJ = 0; $intJ < $intN; $intJ++)
		{
			$intS = $arrT[$intJ] - $arrM[$intJ] - $intBorrow;
			if ($intS < 0)
			{
				$intS += TRIT_BASE;
				$intBorrow = 1;
			}
			else
			{
				$intBorrow = 0;
			}
			$arrResult[$intJ] = $intS;
		}
	}
	else
	{
		for ($intJ = 0; $intJ < $intN; $intJ++)
		{
			$arrResult[$intJ] = $arrT[$intJ];
		}
	}

	return $arrResult;
}

function tritMontOut($arrX_a, $objMont_a)
{
	$arrOne = array_fill(0, $objMont_a['n'], 0);
	$arrOne[0] = 1;

	return tritMontMul($arrX_a, $arrOne, $objMont_a);
}

// what a modulus needs once: n, m' = -m^-1 mod 243 (by trial), R^2 mod m
function tritMontSetup($arrM_a)
{
	$intN = count($arrM_a);
	$objResult = array('n' => $intN, 'm' => array_values($arrM_a), 'minv' => 0, 'r2' => null);
	$intI = 0;
	$arrR2 = array();

	tritTables();
	for ($intI = 1; ($intI < TRIT_BASE) && ($objResult['minv'] == 0); $intI++)
	{
		if ((($arrM_a[0] * $intI) % TRIT_BASE) == TRIT_BASE - 1)
		{
			$objResult['minv'] = $intI;
		}
	}
	if ($objResult['minv'] == 0)
	{
		throw new Exception('tritModExp: the modulus must be coprime to 243');
	}
	$arrR2 = array_fill(0, 2 * $intN, 0);
	$arrR2[] = 1;
	$objResult['r2'] = tritPad(tritMod($arrR2, $arrM_a), $intN);

	return $objResult;
}

// a * small (0..242)
function tritMulSmall($arrA_a, $intB_a)
{
	$arrResult = array();
	$intCarry = 0;
	$intI = 0;
	$intP = 0;

	for ($intI = 0; $intI < count($arrA_a); $intI++)
	{
		$intP = $arrA_a[$intI] * $intB_a + $intCarry;
		$arrResult[] = $intP % TRIT_BASE;
		$intCarry = (int)($intP / TRIT_BASE);
	}
	if ($intCarry > 0)
	{
		$arrResult[] = $intCarry;
	}

	return tritTrim($arrResult);
}

// x as n trit bytes (zeros above)
function tritPad($arrX_a, $intN_a)
{
	$arrResult = array_fill(0, $intN_a, 0);
	$intI = 0;

	for ($intI = 0; ($intI < count($arrX_a)) && ($intI < $intN_a); $intI++)
	{
		$arrResult[$intI] = $arrX_a[$intI];
	}

	return $arrResult;
}

// a - b (a >= b)
function tritSub($arrA_a, $arrB_a)
{
	$arrResult = array();
	$intBorrow = 0;
	$intI = 0;
	$intS = 0;

	for ($intI = 0; $intI < count($arrA_a); $intI++)
	{
		$intS = $arrA_a[$intI] - (($intI < count($arrB_a)) ? $arrB_a[$intI] : 0) - $intBorrow;
		if ($intS < 0)
		{
			$intS += TRIT_BASE;
			$intBorrow = 1;
		}
		else
		{
			$intBorrow = 0;
		}
		$arrResult[] = $intS;
	}

	return tritTrim($arrResult);
}

function tritTables()
{
	global $g_arrTritMulLo;
	global $g_arrTritMulHi;
	$intA = 0;
	$intB = 0;
	$intP = 0;

	if ($g_arrTritMulLo === null)
	{
		$g_arrTritMulLo = array_fill(0, TRIT_BASE * TRIT_BASE, 0);
		$g_arrTritMulHi = array_fill(0, TRIT_BASE * TRIT_BASE, 0);
		for ($intA = 0; $intA < TRIT_BASE; $intA++)
		{
			for ($intB = 0; $intB < TRIT_BASE; $intB++)
			{
				$intP = $intA * $intB;
				$g_arrTritMulLo[$intA * TRIT_BASE + $intB] = $intP % TRIT_BASE;
				$g_arrTritMulHi[$intA * TRIT_BASE + $intB] = (int)($intP / TRIT_BASE);
			}
		}
	}
}

// ordinary (8-bit, big-endian) bytes from trit bytes: repeated division of the trit array by 256
function tritToOctets($arrX_a)
{
	$arrResult = array();
	$arrCurrent = tritTrim($arrX_a);
	$intI = 0;
	$intRemainder = 0;
	$intValue = 0;
	$arrNext = array();

	while ((count($arrCurrent) > 1) || ($arrCurrent[0] != 0))
	{
		$arrNext = array();
		$intRemainder = 0;
		for ($intI = count($arrCurrent) - 1; $intI >= 0; $intI--)
		{
			$intValue = $intRemainder * TRIT_BASE + $arrCurrent[$intI];
			$arrNext[$intI] = (int)($intValue / 256);
			$intRemainder = $intValue % 256;
		}
		ksort($arrNext);
		array_unshift($arrResult, $intRemainder);
		$arrCurrent = tritTrim(array_values($arrNext));
	}
	if (count($arrResult) == 0)
	{
		$arrResult[] = 0;
	}

	return $arrResult;
}

// the trits (0..2) of trit bytes, least significant first, 5 per byte
function tritToTrits($arrX_a)
{
	$arrResult = array();
	$intI = 0;
	$intJ = 0;
	$intV = 0;

	for ($intI = 0; $intI < count($arrX_a); $intI++)
	{
		$intV = $arrX_a[$intI];
		for ($intJ = 0; $intJ < 5; $intJ++)
		{
			$arrResult[] = $intV % 3;
			$intV = (int)($intV / 3);
		}
	}

	return $arrResult;
}

// without leading (high) zeros, never empty
function tritTrim($arrX_a)
{
	$arrResult = array_values($arrX_a);

	while ((count($arrResult) > 1) && ($arrResult[count($arrResult) - 1] == 0))
	{
		array_pop($arrResult);
	}
	if (count($arrResult) == 0)
	{
		$arrResult[] = 0;
	}

	return $arrResult;
}

?>
