<?php
// inc-keystore.php - the key store behind the key login (inc-keylogin.php): where the signatures members log in with
// are kept and checked. THIS IS A STUB that keeps them on this server; the key validation server takes its place
// later, behind the same two functions:
//
//   keystoreStore($strId, $strSignature)   keep the signature for an id (a user key); true when kept
//   keystoreVerify($strSignature)          the id the signature belongs to, '' when it belongs to nobody
//
// (keystoreRemove($strId) forgets an id's signature; keystoreUsable($strSignature) says whether a signature can be kept.)
//
// What is kept is never the signature itself. Per id, one file system/keystore/<hash>-<id>.json:
//   "hash"       the signature's external rolling hash (hex) - also what a presented signature is looked up by
//   "signature"  the signature encoded against itself (BRICS, the signature as its own ROM) with its rolling hash
//                inside - ZOSCII signature mode: only the signature it was made from decodes it back to itself
// A presented signature is the member's when all three agree: the external hash, the internal hash, and the stored
// encoding decoding under the presented signature to the presented signature.
// PHP 5.4+. (c) 2026 Cyborg Unicorn Pty Ltd.

require_once('inc-zoscii.php');

define("KEYSTORE_ENCODE_TRIES", 500);		// a self-encoding draws random header values and offsets: drawn again until every one has a place in the signature

function keystoreDir()
{
	global $g_strServerSystemDir;

	return $g_strServerSystemDir . 'keystore/';
}

// the external rolling hash of a signature, hex
function keystoreHash($strSignature_a)
{
	return bin2hex(zhashBytes($strSignature_a));
}

// an id's signature forgotten; true when there was one
function keystoreRemove($strId_a)
{
	$blnResult = false;
	$arrFiles = glob(keystoreDir() . '*-' . basename($strId_a) . '.json');
	$intI = 0;

	if (is_array($arrFiles))
	{
		for ($intI = 0; $intI < count($arrFiles); $intI++)
		{
			$blnResult = @unlink($arrFiles[$intI]) || $blnResult;
		}
	}

	return $blnResult;
}

function keystoreScheme()
{
	return array('STEPS' => array(array('ENCODING' => ZSCHEME_ENCODING_BRICS2, 'ROMS' => array('signature'), 'INTEGRITY' => ZSCHEME_INTEGRITY_ROLLINGHASH)));
}

// the signature encoded against itself, or null when no draw found a place for every value
function keystoreSeal($strSignature_a)
{
	$strResult = null;
	$strSignature = $strSignature_a;
	$intTry = 0;

	for ($intTry = 0; ($strResult === null) && ($intTry < KEYSTORE_ENCODE_TRIES); $intTry++)
	{
		$strResult = zschemeEncode($strSignature, keystoreScheme(), function($strId_a) use ($strSignature) { return $strSignature; });
	}

	return $strResult;
}

// the signature kept for an id; false when it cannot be encoded against itself, belongs to someone already, or the
// folder cannot be written
function keystoreStore($strId_a, $strSignature_a)
{
	$blnResult = false;
	$strDir = keystoreDir();
	$strSealed = null;

	if ((strlen($strId_a) > 0) && (strlen($strSignature_a) > 0) && (strlen(keystoreVerify($strSignature_a)) == 0))
	{
		$strSealed = keystoreSeal($strSignature_a);
		if (($strSealed !== null) && (is_dir($strDir) || @mkdir($strDir, 0775, true)))
		{
			keystoreRemove($strId_a);
			$blnResult = (@file_put_contents($strDir . keystoreHash($strSignature_a) . '-' . basename($strId_a) . '.json', json_encode(array(
				'id' => $strId_a,
				'hash' => keystoreHash($strSignature_a),
				'signature' => base64_encode($strSealed),
				'datetime' => date("Y-m-d H:i:s")
			)), LOCK_EX) !== false);
		}
	}

	return $blnResult;
}

// true when the signature can be kept (it encodes against itself)
function keystoreUsable($strSignature_a)
{
	return (strlen($strSignature_a) > 0) && (keystoreSeal($strSignature_a) !== null);
}

// the id a presented signature belongs to, '' for nobody
function keystoreVerify($strSignature_a)
{
	$strResult = '';
	$strSignature = $strSignature_a;
	$arrFiles = (strlen($strSignature_a) > 0) ? glob(keystoreDir() . keystoreHash($strSignature_a) . '-*.json') : array();
	$arrRecord = null;
	$strDecoded = null;
	$intI = 0;

	if (is_array($arrFiles))
	{
		for ($intI = 0; (strlen($strResult) == 0) && ($intI < count($arrFiles)); $intI++)
		{
			$arrRecord = json_decode(file_get_contents($arrFiles[$intI]), true);
			if (is_array($arrRecord) && isset($arrRecord['id']) && isset($arrRecord['hash']) && isset($arrRecord['signature']) && ($arrRecord['hash'] === keystoreHash($strSignature)))
			{
				$strDecoded = zschemeDecode(base64_decode($arrRecord['signature']), keystoreScheme(), function($strId_a) use ($strSignature) { return $strSignature; });
				if (($strDecoded !== null) && ($strDecoded === $strSignature))
				{
					$strResult = $arrRecord['id'];
				}
			}
		}
	}

	return $strResult;
}

?>
