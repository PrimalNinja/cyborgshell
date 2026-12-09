<?php
// test-trits.php - inc-trits.php: the three ways of g ^ e mod m (gmp, bcmath, the trit arithmetic in plain PHP) give
// the same answer, so a host with none of the extensions still handshakes (slowly). Needs gmp or bcmath here to have
// a reference; the trit way is always run.
// usage: php tests/test-trits.php <root dir>

$g_strRoot = isset($argv[1]) ? rtrim($argv[1], '/') : dirname(__DIR__);
$g_intPassed = 0;
$g_intFailed = 0;

function check($blnOk_a, $strWhat_a, $strDetail_a = '')
{
	global $g_intPassed;
	global $g_intFailed;
	if ($blnOk_a) { $g_intPassed++; echo "  ok   $strWhat_a\n"; }
	else { $g_intFailed++; echo "  FAIL $strWhat_a" . (strlen($strDetail_a) > 0 ? " - $strDetail_a" : "") . "\n"; }
}

require_once($g_strRoot . '/inc-trits.php');

$strPrime = 'ffffffffffffffffc90fdaa22168c234c4c6628b80dc1cd129024e088a67cc74020bbea63b139b22514a08798e3404ddef9519b3cd3a431b302b0a6df25f14374fe1356d6d51c245e485b576625e7ec6f44c42e9a637ed6b0bff5cb6f406b7edee386bfb5a899fa5ae9f24117c4b1fe649286651ece45b3dc2007cb8a163bf0598da48361c55d39a69163fa8fd24cf5f83655d23dca3ad961c62f356208552bb9ed529077096966d670c354e4abc9804f1746c08ca18217c32905e462e36ce3be39e772c180e86039b2783a2ec07a28fb5c55df06f4c52c9de2bcbf6955817183995497cea956ae515d2261898fa051015728e5a8aacaa68ffffffffffffffff';
$strExponent = bin2hex(openssl_random_pseudo_bytes(32));
$strBase = ltrim(bin2hex(openssl_random_pseudo_bytes(250)), '0');

echo "trits (this host's way: " . tritsWay() . ")\n";
check(tritsToHex(tritsFromHex($strPrime)) === $strPrime, 'hex to trits and back is the identity on the group prime');
check(ltrim(tritsToHex(tritsFromHex('0')), '0') === '' && tritsToHex(tritsFromHex('ff')) === 'ff' && ltrim(tritsToHex(tritsFromHex('100')), '0') === '100', 'small values convert');

$fltStart = microtime(true);
$strTrit = ltrim(tritsToHex(tritModExp(tritsFromHex('2'), tritsFromHex($strExponent), tritsFromHex($strPrime))), '0');
$fltTrit = microtime(true) - $fltStart;
$strTrit2 = ltrim(tritsToHex(tritModExp(tritsFromHex($strBase), tritsFromHex($strExponent), tritsFromHex($strPrime))), '0');
$strReference = '';
$strReference2 = '';
if (function_exists('gmp_powm'))
{
	$strReference = gmp_strval(gmp_powm(gmp_init('2', 16), gmp_init($strExponent, 16), gmp_init($strPrime, 16)), 16);
	$strReference2 = gmp_strval(gmp_powm(gmp_init($strBase, 16), gmp_init($strExponent, 16), gmp_init($strPrime, 16)), 16);
	check($strTrit === $strReference, 'the trit way agrees with gmp for g = 2 (' . round($fltTrit, 2) . ' s)');
	check($strTrit2 === $strReference2, 'the trit way agrees with gmp for a random base');
}
if (function_exists('bcpowmod'))
{
	$strBc = ltrim(tritsDecToHex(bcpowmod(tritsHexToDec('2'), tritsHexToDec($strExponent), tritsHexToDec($strPrime))), '0');
	check($strBc === $strTrit, 'the bcmath way agrees with the trit way');
}
if (!function_exists('gmp_powm') && !function_exists('bcpowmod'))
{
	echo "  (no gmp and no bcmath here: the trit way checked only against itself)\n";
}
check(tritsModPowHex('2', $strExponent, $strPrime) === $strTrit, 'tritsModPowHex (whichever way) gives the trit answer');
// a known small case: 3^200 mod 1000003 = 0x518a2 (python: hex(pow(3, 200, 1000003)))
check(tritsModPowHex('3', 'c8', 'f4243') === '518a2', '3^200 mod 1000003 by tritsModPowHex', tritsModPowHex('3', 'c8', 'f4243'));
check(ltrim(tritsToHex(tritModExp(tritsFromHex('3'), tritsFromHex('c8'), tritsFromHex('f4243'))), '0') === '518a2', '3^200 mod 1000003 by the trit way');

echo "\ntrits: $g_intPassed passed, $g_intFailed failed\n";
exit($g_intFailed > 0 ? 1 : 0);
?>
