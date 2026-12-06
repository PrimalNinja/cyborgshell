<?php

// messages
define("MSG_ABOUTUPDATED", "Akọsilẹ ti ni imudojuiwọn.");
define("MSG_BLOCKEDWORDFOUND", "Ọrọ ti a dènà ti a ri.");
define("MSG_DEVICEKEYSNONE", "bọtini ẹrọ: kò sí");
define("MSG_FILEBEAUTIFIED", "Fáìlì ti wúlò.");
define("MSG_FILECOPIED", "Fáìlì ti daakọ.");
define("MSG_FILEDELETED", "Fáìlì ti paarẹ.");
define("MSG_FILERENAMED", "Fáìlì ti yipada orukọ.");
define("MSG_FILESAVED", "Fáìlì ti fipamọ.");
define("MSG_NOFILESFOUND", "Kò sí fáìlì tí a rí.");
define("MSG_NOUSERSFOUND", "Kò sí awọn olumulo tí a rí.");
define("MSG_PASSWORDCHANGED", "Ọrọigbaniwọle ti yipada.");
define("MSG_SHAREKEYSNONE", "bọtini pinpin: kò sí");
define("MSG_SHARESNONE", "pin: kò sí");
define("MSG_SPACESNONE", "ibi: kò sí");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "bọtini ti n ṣiṣẹ");
define("MSG_ACTIVESHARES", "iṣẹ ohun-ini ti n ṣiṣẹ");
define("MSG_ALIASGRANTED", "%%ALIAS%% ti funni.");
define("MSG_ALIASISNOW", "Orukọ miiran ni '%%ALIAS%%' bayii.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% ti tun pada.");
define("MSG_ALIASREVOKED", "%%ALIAS%% ti fagilee.");
define("MSG_CURRENTDEVICE", "ẹrọ lọwọlọwọ");
define("MSG_DEVICEKEYS", "bọtini ẹrọ: ");
define("MSG_DIRECTORYOF", "Àkọsílẹ ti ");
define("MSG_LISTOFADMINS", "Àkójọ awọn alakoso:");
define("MSG_LISTOFUSERS", "Àkójọ awọn olumulo:");
define("MSG_LOGGEDINAS", "O ti forukọsilẹ gẹgẹ bi '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Bọtini tuntun '%%NEWKEY%%' (%%ALIAS%%) ti ṣẹda.");
define("MSG_OFFLINE", "O ko si ni ipese lọwọlọwọ.");
define("MSG_ONLINE", "O wa ni ipese lọwọlọwọ.");
define("MSG_REGISTRATION", "Olumulo '%%USERNAME%%' ti forukọsilẹ, jọwọ ranti alaye wọnyi ki o ma ṣe pin orukọ rẹ ati ọrọigbaniwọle rẹ pẹlu awọn olumulo miiran.\nOrukọ olumulo: %%USERNAME%%\nỌrọigbaniwọle: %%PASSWORD%%\nOrukọ miiran:    %%ALIAS%%\nBọtini olumulo:  %%USERKEY%%");
define("MSG_SHARES", "iṣẹ ohun-ini:");
define("MSG_SPACENAMEISNOW", "Ibi jẹ %%SPACENAME%% bayii.");
define("MSG_SPACES", "ibi:");
define("MSG_USERNAMEISNOW", "Orukọ olumulo ni '%%USERNAME%%' bayii.");

// errors
define("ERR_DEVICEKEYINVALID", "Bọtini ẹrọ ko tọ.");
define("ERR_GRANTEXISTS", "Ìmúṣẹ ti wà tẹlẹ.");
define("ERR_FILEEXISTS_DESTINATION", "Fáìlì ibi ti a n lọ ti wà tẹlẹ.");
define("ERR_FILENOTEXISTS", "Fáìlì ko si.");
define("ERR_FILENOTEXISTS_HELP", "Iranlọwọ ko si.");
define("ERR_FILENOTEXISTS_SOURCE", "Fáìlì orisun ko si.");
define("ERR_LOGININVALID", "orukọ olumulo tàbí ọrọigbaniwọle ko tọ.");
define("ERR_LOGINNOTCURRENT", "O ko ni ìbáṣepọ lọwọlọwọ.");
define("ERR_JSONINVALID", "JSON ko tọ.");
define("ERR_NOTYETIMPLEMENTED", "Kò tí í ṣe é titi di isinsinyi.");
define("ERR_PARAMETERSMISSING", "Àwọn paramita ti sọnu.");
define("ERR_PASSWORDINVALIDNEW", "Ọrọ aṣínà tuntun ko tọ. Ọrọ aṣínà gbọdọ jẹ ti o kere ju 8 àmì.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Ọrọ aṣínà ti tẹlẹ ko tọ.");
define("ERR_REGISTRATION", "Aṣiṣe ìforúkọsílẹ.");
define("ERR_SHAREKEYINVALID", "Bọtini pinpin ko tọ.");
define("ERR_SPACEKEYINVALID", "Bọtini aaye ko tọ.");
define("ERR_SYSTEMGENERAL", "Aṣiṣe eto gbogbogbo.");
define("ERR_SYSTEMJSON", "Aṣiṣe fáìlì eto.");
define("ERR_USERNAMEUNAVAILABLE", "Orukọ olumulo ko si.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% ko ti sọ.");

// projects
define("MSG_PROJECTCREATED", "A ti ṣẹda iṣẹ akanṣe '%%NAME%%'. Tẹ 'space %%NAME%%' lati ṣiṣẹ ninu rẹ.");
define("MSG_PROJECTS", "Awọn iṣẹ akanṣe rẹ:");
define("MSG_NOPROJECTS", "O ko ni iṣẹ akanṣe kankan sibẹsibẹ. Ṣẹda ọkan pẹlu 'project <orúkọ>'.");
define("MSG_KEYREGISTERED", "A ti forúkọ %%USERNAME%% sílẹ̀.");
define("MSG_TERMSNONE", "Ojúlé yìí kò ní òfin àti ìpèsè.");
define("MSG_ZWTOFF", "A kò ṣètò ìwọlé ẹyọkan lórí ojúlé yìí.");
define("MSG_ZWTSITES", "Àwọn ojúlé tí ó ń pín ìwọlé rẹ (sites <nọ́mbà> máa gbé ọ lọ síbẹ̀ pẹ̀lú ìwọlé):");
define("MSG_ZWTTHISSITE", "(ojúlé yìí)");
define("ERR_PROJECTEXISTS", "O ti ni aaye kan ti a npe ni '%%NAME%%' tẹlẹ.");
define("ERR_NOSUCHPROJECT", "O ko ni iṣẹ akanṣe kan ti a npe ni '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Àyè yìí jẹ́ fún kíkà nìkan.");
define("ERR_ZWTHUBONLY", "Wọlé ní ojúlé àárín: %%HUB%%");
define("ERR_ZWTINVALID", "Ìwọlé yẹn kò wúlò lórí ojúlé tí ó jẹmọ́ kankan.");
define("ERR_COMMANDLOCKED", "Àṣẹ yẹn kò sí lórí ojúlé yìí.");
define("ERR_KEYINVALID", "A kò mọ ìbuwọ́lù yẹn.");
define("ERR_KEYSIGNATURE", "Ìbuwọ́lù náà kò ṣeé lò; ṣẹ̀dá òmíràn.");
define("ERR_JSCONNECT", "Ìsopọ̀ ààbò ti sọnù; ń tún sopọ̀.");
define("ERR_TERMSREQUIRED", "Gba àwọn òfin àti ìpèsè láti forúkọ sílẹ̀.");
define("ERR_ZWTOFF", "A kò ṣètò ìwọlé ẹyọkan lórí ojúlé yìí.");

?>
