<?php

// messages
define("MSG_ABOUTUPDATED", "An sabunta.");
define("MSG_BLOCKEDWORDFOUND", "An gano kalmar da aka toshe.");
define("MSG_DEVICEKEYSNONE", "mabudin na'ura: babu");
define("MSG_FILEBEAUTIFIED", "An kyautata fayil din.");
define("MSG_FILECOPIED", "An kwafe fayil din.");
define("MSG_FILEDELETED", "An share fayil din.");
define("MSG_FILERENAMED", "An canza sunan fayil din.");
define("MSG_FILESAVED", "An adana fayil din.");
define("MSG_NOFILESFOUND", "Babu fayil da aka gano.");
define("MSG_NOUSERSFOUND", "Babu masu amfani da aka gano.");
define("MSG_PASSWORDCHANGED", "An canza kalmar wucewa.");
define("MSG_SHAREKEYSNONE", "mabudin rabawa: babu");
define("MSG_SHARESNONE", "raba: babu");
define("MSG_SPACESNONE", "wuri: babu");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "mabuɗan masu aiki");
define("MSG_ACTIVESHARES", "aikin hannun jari");
define("MSG_ALIASGRANTED", "%%ALIAS%% an ba da.");
define("MSG_ALIASISNOW", "Sunan dabam shine '%%ALIAS%%' yanzu.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% an dawo da shi.");
define("MSG_ALIASREVOKED", "%%ALIAS%% an janye.");
define("MSG_CURRENTDEVICE", "na'urar yanzu");
define("MSG_DEVICEKEYS", "mabuɗan na'ura: ");
define("MSG_DIRECTORYOF", "Jerin na ");
define("MSG_LISTOFADMINS", "Jerin masu gudanarwa:");
define("MSG_LISTOFUSERS", "Jerin masu amfani:");
define("MSG_LOGGEDINAS", "Ka shiga a matsayin '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Sabon mabuɗi '%%NEWKEY%%' (%%ALIAS%%) an ƙirƙira.");
define("MSG_OFFLINE", "Ba ka kan layi yanzu.");
define("MSG_ONLINE", "Ka kan layi yanzu.");
define("MSG_REGISTRATION", "Mai amfani '%%USERNAME%%' ya yi rajista, don Allah ka yi la'akari da waɗannan bayanan ka kada ka raba sunanka da kalmar sirri tare da wasu masu amfani.\nSunan mai amfani: %%USERNAME%%\nKalmar sirri: %%PASSWORD%%\nSunan dabam: %%ALIAS%%\nMabuɗin mai amfani: %%USERKEY%%");
define("MSG_SHARES", "aikin hannun jari:");
define("MSG_SPACENAMEISNOW", "Wuri shine %%SPACENAME%% yanzu.");
define("MSG_SPACES", "wurare:");
define("MSG_USERNAMEISNOW", "Sunan mai amfani shine '%%USERNAME%%' yanzu.");

// errors
define("ERR_DEVICEKEYINVALID", "Mabuɗin na'ura ba daidai ba ne.");
define("ERR_GRANTEXISTS", "Izini yana akwai.");
define("ERR_FILEEXISTS_DESTINATION", "Fayil ɗin inda ake tafe yana akwai.");
define("ERR_FILENOTEXISTS", "Fayil ba a samo ba.");
define("ERR_FILENOTEXISTS_HELP", "Taimako ba a samo ba.");
define("ERR_FILENOTEXISTS_SOURCE", "Fayil na asali ba a samo ba.");
define("ERR_LOGININVALID", "Shiga ko kalmar sirri ba daidai ba ne.");
define("ERR_LOGINNOTCURRENT", "Ba ka da shiga a halin yanzu.");
define("ERR_JSONINVALID", "JSON ba daidai ba ne.");
define("ERR_NOTYETIMPLEMENTED", "Ba a aiwatar da shi har yanzu.");
define("ERR_PARAMETERSMISSING", "Paramita ba ta nan.");
define("ERR_PASSWORDINVALIDNEW", "Sabuwar kalmar sirri ba daidai ba ce. Kalmar sirri ya kamata ta kasance aƙalla haruffa 8.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Kalmar sirri ta baya ba daidai ba ce.");
define("ERR_REGISTRATION", "Kuskuren rajista.");
define("ERR_SHAREKEYINVALID", "Mabuɗin raba ba daidai ba ne.");
define("ERR_SPACEKEYINVALID", "Mabuɗin sarari ba daidai ba ne.");
define("ERR_SYSTEMGENERAL", "Kuskuren tsarin gaba ɗaya.");
define("ERR_SYSTEMJSON", "Kuskuren fayil na tsarin.");
define("ERR_USERNAMEUNAVAILABLE", "Sunan mai amfani ba ya nan.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% ba a bayyana ba.");

// projects
define("MSG_PROJECTCREATED", "An ƙirƙiri aikin '%%NAME%%'. Rubuta 'space %%NAME%%' don yin aiki a ciki.");
define("MSG_PROJECTS", "Ayyukanka:");
define("MSG_NOPROJECTS", "Ba ka da wani aiki tukuna. Ƙirƙiri ɗaya da 'project <suna>'.");
define("MSG_KEYREGISTERED", "An yi rajistar %%USERNAME%%.");
define("MSG_TERMSNONE", "Wannan shafin ba shi da sharuɗɗa da ka'idoji.");
define("MSG_ZWTOFF", "Ba a saita shiga guda ɗaya a wannan shafin ba.");
define("MSG_ZWTSITES", "Shafukan da ke raba shigarka (sites <lamba> yana kai ka can a shige):");
define("MSG_ZWTTHISSITE", "(wannan shafin)");
define("ERR_PROJECTEXISTS", "Kana da wuri mai suna '%%NAME%%' tuni.");
define("ERR_NOSUCHPROJECT", "Ba ka da wani aiki mai suna '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Wannan sararin karatu ne kawai.");
define("ERR_ZWTHUBONLY", "Shiga daga babban shafin: %%HUB%%");
define("ERR_ZWTINVALID", "Wannan shiga ba ta aiki a kowane shafi mai alaƙa.");
define("ERR_COMMANDLOCKED", "Wannan umarni ba ya samuwa a wannan shafin.");
define("ERR_KEYINVALID", "Ba a gane wannan sa hannu ba.");
define("ERR_KEYSIGNATURE", "Ba za a iya amfani da sa hannun ba; ƙirƙiri wani.");
define("ERR_JSCONNECT", "An rasa amintaccen haɗi; ana sake haɗawa.");
define("ERR_TERMSREQUIRED", "Karɓi sharuɗɗa da ka'idoji don yin rajista.");
define("ERR_ZWTOFF", "Ba a saita shiga guda ɗaya a wannan shafin ba.");

?>
