<?php
// policy.php - the shell's privacy policy and terms as web pages, for the links the Google consent screen needs.
// The words are the shell's own help texts (help/<language>/privacy.txt and terms.txt, what 'help privacy' and
// 'help terms' show), in the language asked for: policy.php?topic=privacy&lang=igbo. Defaults: privacy, english.
// (c) 2026 Cyborg Unicorn Pty Ltd.

$strTopic = (isset($_GET['topic']) && ($_GET['topic'] === 'terms')) ? 'terms' : 'privacy';
$strLanguage = isset($_GET['lang']) ? preg_replace('/[^a-z]/', '', strtolower($_GET['lang'])) : 'english';
$strHelpDir = __DIR__ . '/help/';

if ((strlen($strLanguage) == 0) || !is_dir($strHelpDir . $strLanguage) || !file_exists($strHelpDir . $strLanguage . '/' . $strTopic . '.txt'))
{
	$strLanguage = 'english';
}

$strText = file_get_contents($strHelpDir . $strLanguage . '/' . $strTopic . '.txt');
$arrLines = preg_split('/\r?\n/', $strText);
$strTitle = htmlspecialchars(trim($arrLines[0]), ENT_QUOTES, 'UTF-8');
$strOther = ($strTopic === 'privacy') ? 'terms' : 'privacy';

// the languages that have this topic, for the links at the foot
$arrLanguages = array();
foreach (scandir($strHelpDir) as $strDir)
{
	if (($strDir !== '.') && ($strDir !== '..') && ($strDir !== 'default') && is_dir($strHelpDir . $strDir) && file_exists($strHelpDir . $strDir . '/' . $strTopic . '.txt'))
	{
		$arrLanguages[] = $strDir;
	}
}

header('Content-Type: text/html; charset=utf-8');
?>
<!DOCTYPE html>
<html lang="<?php echo($strLanguage === 'english' ? 'en' : $strLanguage); ?>">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>CyborgShell - <?php echo($strTitle); ?></title>
	<style>
		body { font-family: monospace; background: #000; color: #FFD700; max-width: 720px; margin: 40px auto; padding: 0 20px; line-height: 1.5; }
		h1 { font-size: 1.4em; }
		p { white-space: pre-wrap; }
		a { color: #FFD700; }
		.gs-languages { font-size: 0.85em; margin-top: 40px; opacity: 0.8; }
	</style>
</head>
<body>
	<h1>CyborgShell - <?php echo($strTitle); ?></h1>
<?php
// the text as paragraphs: a blank line separates them, the first line was the title
$strBody = implode("\n", array_slice($arrLines, 1));
foreach (preg_split('/\n\s*\n/', trim($strBody)) as $strParagraph)
{
	echo("\t<p>" . htmlspecialchars($strParagraph, ENT_QUOTES, 'UTF-8') . "</p>\n");
}
?>
	<p><a href="policy.php?topic=<?php echo($strOther); ?>&amp;lang=<?php echo($strLanguage); ?>"><?php echo($strOther === 'terms' ? 'Terms &amp; Conditions' : 'Privacy Policy'); ?></a> &middot; <a href="./">CyborgShell</a></p>
	<p class="gs-languages">
<?php
foreach ($arrLanguages as $strDir)
{
	echo("\t\t<a href=\"policy.php?topic=" . $strTopic . "&amp;lang=" . $strDir . "\">" . htmlspecialchars($strDir, ENT_QUOTES, 'UTF-8') . "</a>\n");
}
?>
	</p>
</body>
</html>
