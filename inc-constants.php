<?php

// actions
define("ACTION_INVALIDATE", "invalidate");
define("ACTION_LTR", "ltr");
define("ACTION_RTL", "rtl");

// response results
define("RESULT_GOOD", 0);
define("RESULT_BAD", 1);
define("RESULT_REDIRECT", 3);	// metadata "url" is the destination
define("RESULT_LOGOUT", 4);
define("RESULT_DOWNLOAD", 5);	// metadata "filename" (optional "mimetype"), results[0] is the file

?>
