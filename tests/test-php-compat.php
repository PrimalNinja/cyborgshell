<?php

// command line only: requested over the web this script does nothing
$g_blnCommandLine = (PHP_SAPI === "cli");

// PHP 5.4 compatibility scan: syntax newer than 5.4 fails, functions newer than 5.4 are reported as warnings
// usage: php test-php-compat.php <repository dir>
// PHP 5.4 compatible

$g_intPassed = 0;
$g_intFailed = 0;
$g_intWarnings = 0;
$strRootDir = "";

if ($g_blnCommandLine && (count($argv) >= 2))
{
	$strRootDir = rtrim($argv[1], '/') . '/';
}
else if ($g_blnCommandLine)
{
	echo "usage: php test-php-compat.php <repository dir>\n";
}

// token name => feature (only names this PHP knows about are checked)
$arrSyntaxTokens = array(
	"T_FINALLY" => "try/finally (5.5)",
	"T_YIELD" => "generators (5.5)",
	"T_ELLIPSIS" => "variadics ... (5.6)",
	"T_POW" => "** operator (5.6)",
	"T_POW_EQUAL" => "**= operator (5.6)",
	"T_COALESCE" => "?? operator (7.0)",
	"T_SPACESHIP" => "<=> operator (7.0)",
	"T_COALESCE_EQUAL" => "??= operator (7.4)",
	"T_FN" => "arrow functions (7.4)",
	"T_MATCH" => "match (8.0)",
	"T_NULLSAFE_OBJECT_OPERATOR" => "?-> operator (8.0)",
	"T_ATTRIBUTE" => "attributes (8.0)",
	"T_ENUM" => "enums (8.1)",
	"T_READONLY" => "readonly (8.1)"
);

$arrNewerFunctions = array(
	"password_hash" => "5.5", "password_verify" => "5.5", "password_needs_rehash" => "5.5", "password_get_info" => "5.5",
	"array_column" => "5.5", "boolval" => "5.5", "json_last_error_msg" => "5.5",
	"hash_equals" => "5.6",
	"random_bytes" => "7.0", "random_int" => "7.0", "intdiv" => "7.0",
	"str_contains" => "8.0", "str_starts_with" => "8.0", "str_ends_with" => "8.0", "array_is_list" => "8.1"
);

$arrTokenIDs = array();
foreach ($arrSyntaxTokens as $strTokenName => $strFeature)
{
	if (defined($strTokenName))
	{
		$arrTokenIDs[constant($strTokenName)] = $strTokenName;
	}
}

function findPHPFiles($strDir_a)
{
	$arrResult = array();
	$objIterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($strDir_a, FilesystemIterator::SKIP_DOTS));
	
	foreach ($objIterator as $objFile)
	{
		$strPath = $objFile->getPathname();
		if ((substr($strPath, -4) == '.php') && (strpos($strPath, '/3p/') === false) && (strpos($strPath, '/node_modules/') === false))
		{
			$arrResult[] = $strPath;
		}
	}
	
	sort($arrResult);
	return $arrResult;
}

$intExitCode = 2;

if (strlen($strRootDir) > 0)
{
	echo "PHP 5.4 compatibility\n";

	foreach (findPHPFiles($strRootDir) as $strFile)
	{
		$strRelative = substr($strFile, strlen($strRootDir));
		$arrProblems = array();
		$arrWarnings = array();
		$arrTokens = token_get_all(file_get_contents($strFile));
		$intCount = count($arrTokens);
	
		for ($intI = 0; $intI < $intCount; $intI++)
		{
			$varToken = $arrTokens[$intI];
		
			if (is_array($varToken))
			{
				if (isset($arrTokenIDs[$varToken[0]]))
				{
					$arrProblems[] = "line " . $varToken[2] . ": " . $arrSyntaxTokens[$arrTokenIDs[$varToken[0]]];
				}
				else if (($varToken[0] == T_CLASS) && ($intI > 0) && is_array($arrTokens[$intI - 1]) && ($arrTokens[$intI - 1][0] == T_DOUBLE_COLON))
				{
					$arrProblems[] = "line " . $varToken[2] . ": ::class (5.5)";
				}
				else if (($varToken[0] == T_STRING) && isset($arrNewerFunctions[strtolower($varToken[1])]))
				{
					// only count calls, not method names or declarations
					$intNext = $intI + 1;
					while (($intNext < $intCount) && is_array($arrTokens[$intNext]) && ($arrTokens[$intNext][0] == T_WHITESPACE))
					{
						$intNext++;
					}
					$blnIsCall = (($intNext < $intCount) && ($arrTokens[$intNext] === '('));
					$blnIsMember = (($intI > 0) && is_array($arrTokens[$intI - 1]) && (($arrTokens[$intI - 1][0] == T_OBJECT_OPERATOR) || ($arrTokens[$intI - 1][0] == T_DOUBLE_COLON) || ($arrTokens[$intI - 1][0] == T_FUNCTION)));
					if ($blnIsCall && !$blnIsMember)
					{
						$arrWarnings[] = "line " . $varToken[2] . ": " . $varToken[1] . "() needs PHP " . $arrNewerFunctions[strtolower($varToken[1])];
					}
				}
			}
		}
	
		if (count($arrProblems) == 0)
		{
			$g_intPassed++;
			echo "  PASS  " . $strRelative . "\n";
		}
		else
		{
			$g_intFailed++;
			echo "  FAIL  " . $strRelative . "\n";
			foreach ($arrProblems as $strProblem)
			{
				echo "        " . $strProblem . "\n";
			}
		}
	
		foreach ($arrWarnings as $strWarning)
		{
			$g_intWarnings++;
			echo "  WARN  " . $strRelative . " " . $strWarning . "\n";
		}
	}

	echo "\n" . $g_intPassed . " passed, " . $g_intFailed . " failed, " . $g_intWarnings . " warnings\n";
	
	$intExitCode = 0;
	if ($g_intFailed > 0)
	{
		$intExitCode = 1;
	}
}

exit($intExitCode);

?>
