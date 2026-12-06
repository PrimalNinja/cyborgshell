<?php

// messages
define("MSG_ABOUTUPDATED", "nIvqu' vIje' 'oH.");
define("MSG_BLOCKEDWORDFOUND", "vIje' 'oH 'oH.");
define("MSG_DEVICEKEYSNONE", "devicekeys: pagh");
define("MSG_FILEBEAUTIFIED", "nIgh vIje' 'oH.");
define("MSG_FILECOPIED", "nIgh vIje' 'oH.");
define("MSG_FILEDELETED", "nIgh vIje' 'oH.");
define("MSG_FILERENAMED", "nIgh vIje' 'oH.");
define("MSG_FILESAVED", "nIgh vIje' 'oH.");
define("MSG_NOFILESFOUND", "nIgh pagh vIje' 'oH.");
define("MSG_NOUSERSFOUND", "vISovpu'bogh pagh vIje' 'oH.");
define("MSG_PASSWORDCHANGED", "parmaqqay vIje' 'oH.");
define("MSG_SHAREKEYSNONE", "sharekeys: pagh");
define("MSG_SHARESNONE", "shares: pagh");
define("MSG_SPACESNONE", "spaces: pagh");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "jotlhmey paw'"); // active keys
define("MSG_ACTIVESHARES", "jotlhmey ghoS"); // active shares
define("MSG_ALIASGRANTED", "%%ALIAS%% pIH."); // %%ALIAS%% granted.
define("MSG_ALIASISNOW", "Alias '%%ALIAS%%' 'oH."); // Alias is now '%%ALIAS%%'.
define("MSG_ALIASREINSTATED", "%%ALIAS%% ghoSmoH."); // %%ALIAS%% reinstated.
define("MSG_ALIASREVOKED", "%%ALIAS%% tIgh."); // %%ALIAS%% revoked.
define("MSG_CURRENTDEVICE", "poH ghuS"); // current device
define("MSG_DEVICEKEYS", "ghuS jotlhmey: "); // devicekeys: 
define("MSG_DIRECTORYOF", "ghuS 'oH "); // Directory of 
define("MSG_LISTOFADMINS", "Suy'raj 'oH:"); // List of admins:
define("MSG_LISTOFUSERS", "Suy'raj 'oH:"); // List of users:
define("MSG_LOGGEDINAS", "''%%USERNAME%%'' 'oH."); // You are logged in as '%%USERNAME%%'.
define("MSG_NEWKEYCREATED", "new jotlh '%%NEWKEY%%' (%%ALIAS%%) pIH."); // New key '%%NEWKEY%%' (%%ALIAS%%) created.
define("MSG_OFFLINE", "qaStaH 'oH."); // You are now offline.
define("MSG_ONLINE", "naQ 'oH."); // You are now online.
define("MSG_REGISTRATION", "Suy'raj '%%USERNAME%%' pIH, ghuSmoH 'oH vIneH 'ej bIghoS vIneH 'oH vIneH 'ej bIghoS vIneH 'oH 'ej yIghoS 'oH.\nusername: %%USERNAME%%\npassword: %%PASSWORD%%\nalias:    %%ALIAS%%\nuserkey:  %%USERKEY%%"); // User '%%USERNAME%%' registered, please take note of the following information and do not share your username and password with other users.
define("MSG_SHARES", "ghoS:"); // shares:
define("MSG_SPACENAMEISNOW", "poH 'oH %%SPACENAME%%."); // Space is now %%SPACENAME%%.
define("MSG_SPACES", "poH:"); // spaces:
define("MSG_USERNAMEISNOW", "Suy'raj 'oH ''%%USERNAME%%''."); // Username is now '%%USERNAME%%'.

// errors
define("ERR_DEVICEKEYINVALID", "mIw ghotlIj vIje'be'.");
define("ERR_GRANTEXISTS", "ghotlIj vIje'be' 'ej vIghoS.");
define("ERR_FILEEXISTS_DESTINATION", "mIw ghotlIj vIje'be' 'ej yIghoS.");
define("ERR_FILENOTEXISTS", "mIw ghotlIj vISuchbe'.");
define("ERR_FILENOTEXISTS_HELP", "vIghoSbe' 'ej vItlhutlhbe'.");
define("ERR_FILENOTEXISTS_SOURCE", "mIw ghotlIj vISuchbe' 'ej yIghoS.");
define("ERR_LOGININVALID", "mIw ghotlIj vISuchbe' 'ej 'oH vISuchbe'.");
define("ERR_LOGINNOTCURRENT", "tIgh vISuchbe' 'ej yIghoS.");
define("ERR_JSONINVALID", "mIw ghotlIj vISuchbe'.");
define("ERR_NOTYETIMPLEMENTED", "taHbe' 'ej vIghoS.");
define("ERR_PARAMETERSMISSING", "mIw ghotlIj vIje'be' 'ej vItlhutlhbe'.");
define("ERR_PASSWORDINVALIDNEW", "mIw ghotlIj vISuchbe' 'ej 8 ghotpu' 'ej vIje'be'.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "mIw ghotlIj vISuchbe' 'ej vItlhutlhbe'.");
define("ERR_REGISTRATION", "mIw ghotlIj vISuchbe'.");
define("ERR_SHAREKEYINVALID", "mIw ghotlIj vISuchbe'.");
define("ERR_SPACEKEYINVALID", "mIw ghotlIj vISuchbe'.");
define("ERR_SYSTEMGENERAL", "mIw ghotlIj vISuchbe'.");
define("ERR_SYSTEMJSON", "mIw ghotlIj vISuchbe'.");
define("ERR_USERNAMEUNAVAILABLE", "mIw ghotlIj vISuchbe'.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% vIje'be'.");

// projects
define("MSG_PROJECTCREATED", "jInmol '%%NAME%%' chenmoH. 'space %%NAME%%' yIghItlh."); // Project '%%NAME%%' created. Type 'space %%NAME%%' to work in it.
define("MSG_PROJECTS", "jInmolmeylIj:"); // Your projects:
define("MSG_NOPROJECTS", "jInmol Daghajbe'. 'project <pong>' yIlo'."); // You have no projects yet. Create one with 'project <name>'.
define("MSG_KEYREGISTERED", "%%USERNAME%% gheSlu'pu'.");
define("MSG_TERMSNONE", "naDev mIw tu'lu'be'.");
define("MSG_ZWTOFF", "naDevvo' wa' 'el lo'laHbe'.");
define("MSG_ZWTSITES", "'el bIlo'bogh Daq (sites <mI'> pa' Daghom, bI'elpu'):");
define("MSG_ZWTTHISSITE", "(naDev)");
define("ERR_PROJECTEXISTS", "'%%NAME%%' Daq Daghaj."); // You already have a space called '%%NAME%%'.
define("ERR_NOSUCHPROJECT", "'%%NAME%%' jInmol Daghajbe'."); // You have no project called '%%NAME%%'.
define("ERR_SPACEREADONLY", "naDev Daj neH; ghItlhlu'be'.");
define("ERR_ZWTHUBONLY", "qachDaq yI'el: %%HUB%%");
define("ERR_ZWTINVALID", "'elvam lo'laHbe' Daq Hoch.");
define("ERR_COMMANDLOCKED", "naDev ra'meH mu' vIlo'laHbe'.");
define("ERR_KEYINVALID", "qI'meH ngoq ghovlu'be'.");
define("ERR_KEYSIGNATURE", "qI'meH ngoq lo'laHbe'; latlh yIchenmoH.");
define("ERR_JSCONNECT", "QaD rarwI' chIl; rarqa'lu'.");
define("ERR_TERMSREQUIRED", "bIghojmeH lutlhoblu'pu'bogh mIw yIlaj.");
define("ERR_ZWTOFF", "naDevvo' wa' 'el lo'laHbe'.");

?>
