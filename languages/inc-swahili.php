<?php

// messages
define("MSG_ABOUTUPDATED", "Kuhusu imesasishwa.");
define("MSG_BLOCKEDWORDFOUND", "Neno lililozuiliwa limetopatikana.");
define("MSG_DEVICEKEYSNONE", "funguo za kifaa: hakuna");
define("MSG_FILEBEAUTIFIED", "Faili imepambwa.");
define("MSG_FILECOPIED", "Faili imekopiwas.");
define("MSG_FILEDELETED", "Faili imefutwa.");
define("MSG_FILERENAMED", "Faili imepewa jina jipya.");
define("MSG_FILESAVED", "Faili imehifadhiwa.");
define("MSG_NOFILESFOUND", "Hakuna faili zilizopatikana.");
define("MSG_NOUSERSFOUND", "Hakuna watumiaji walipatikana.");
define("MSG_PASSWORDCHANGED", "Nenosiri limebadilishwa.");
define("MSG_SHAREKEYSNONE", "funguo za kushiriki: hakuna");
define("MSG_SHARESNONE", "ushiriki: hakuna");
define("MSG_SPACESNONE", "nafasi: hakuna");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "funguo za kazi");
define("MSG_ACTIVESHARES", "hisabati za kazi");
define("MSG_ALIASGRANTED", "%%ALIAS%% imepewa.");
define("MSG_ALIASISNOW", "Alias sasa ni '%%ALIAS%%'.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% imewekwa tena.");
define("MSG_ALIASREVOKED", "%%ALIAS%% imeondolewa.");
define("MSG_CURRENTDEVICE", "kifaa cha sasa");
define("MSG_DEVICEKEYS", "funguo za kifaa: ");
define("MSG_DIRECTORYOF", "Directory ya ");
define("MSG_LISTOFADMINS", "Orodha ya wasimamizi:");
define("MSG_LISTOFUSERS", "Orodha ya watumiaji:");
define("MSG_LOGGEDINAS", "Umeingia kama '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Funguo mpya '%%NEWKEY%%' (%%ALIAS%%) imeundwa.");
define("MSG_OFFLINE", "Sasa uko mbali mtandaoni.");
define("MSG_ONLINE", "Sasa uko mtandaoni.");
define("MSG_REGISTRATION", "Mtumiaji '%%USERNAME%%' amejiandikisha, tafadhali kumbuka taarifa zifuatazo na usishiriki jina lako la mtumiaji na nenosiri lako na watumiaji wengine.\njina la mtumiaji: %%USERNAME%%\nenosiri: %%PASSWORD%%\nalias:    %%ALIAS%%\nfunguo ya mtumiaji:  %%USERKEY%%");
define("MSG_SHARES", "hisabati:");
define("MSG_SPACENAMEISNOW", "Nafasi sasa ni %%SPACENAME%%.");
define("MSG_SPACES", "nafasi:");
define("MSG_USERNAMEISNOW", "Jina la mtumiaji sasa ni '%%USERNAME%%'.");

// errors
define("ERR_DEVICEKEYINVALID", "Funguo la kifaa si sahihi.");
define("ERR_GRANTEXISTS", "Ruhusa tayari ipo.");
define("ERR_FILEEXISTS_DESTINATION", "Faili ya marudio tayari ipo.");
define("ERR_FILENOTEXISTS", "Faili haijapatikana.");
define("ERR_FILENOTEXISTS_HELP", "Msaada haupatikani.");
define("ERR_FILENOTEXISTS_SOURCE", "Faili ya chanzo haiipo.");
define("ERR_LOGININVALID", "Ingia au nenosiri si sahihi.");
define("ERR_LOGINNOTCURRENT", "Haujaingia sasa hivi.");
define("ERR_JSONINVALID", "JSON si sahihi.");
define("ERR_NOTYETIMPLEMENTED", "Bado haijatekelezwa.");
define("ERR_PARAMETERSMISSING", "Parameta zinakosekana.");
define("ERR_PASSWORDINVALIDNEW", "Nenosiri jipya si sahihi. Nenosiri lazima liwe na angalau herufi 8.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Nenosiri la awali si sahihi.");
define("ERR_REGISTRATION", "Kosa la usajili.");
define("ERR_SHAREKEYINVALID", "Funguo la kushiriki si sahihi.");
define("ERR_SPACEKEYINVALID", "Funguo la nafasi si sahihi.");
define("ERR_SYSTEMGENERAL", "Kosa la jumla la mfumo.");
define("ERR_SYSTEMJSON", "Kosa la faili la mfumo.");
define("ERR_USERNAMEUNAVAILABLE", "Jina la mtumiaji halipatikani.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% haijafafanuliwa.");

// projects
define("MSG_PROJECTCREATED", "Mradi '%%NAME%%' umeundwa. Andika 'space %%NAME%%' kufanya kazi ndani yake.");
define("MSG_PROJECTS", "Miradi yako:");
define("MSG_NOPROJECTS", "Bado huna miradi. Unda mmoja kwa 'project <jina>'.");
define("MSG_KEYREGISTERED", "%%USERNAME%% amesajiliwa.");
define("MSG_TERMSNONE", "Tovuti hii haina sheria na masharti.");
define("MSG_ZWTOFF", "Kuingia kwa pamoja hakujawekwa kwenye tovuti hii.");
define("MSG_ZWTSITES", "Tovuti zinazoshiriki kuingia kwako (sites <namba> hukupeleka huko ukiwa umeingia):");
define("MSG_ZWTTHISSITE", "(tovuti hii)");
define("ERR_PROJECTEXISTS", "Tayari una nafasi inayoitwa '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "Huna mradi unaoitwa '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Nafasi hii ni ya kusoma tu.");
define("ERR_ZWTHUBONLY", "Ingia kwenye tovuti kuu: %%HUB%%");
define("ERR_ZWTINVALID", "Kuingia huko hakutumiki kwenye tovuti yoyote inayohusiana.");
define("ERR_COMMANDLOCKED", "Amri hiyo haipatikani kwenye tovuti hii.");
define("ERR_KEYINVALID", "Sahihi hiyo haitambuliki.");
define("ERR_KEYSIGNATURE", "Sahihi haiwezi kutumika; tengeneza nyingine.");
define("ERR_JSCONNECT", "Muunganisho salama umepotea; inaunganisha tena.");
define("ERR_TERMSREQUIRED", "Kubali sheria na masharti ili kujisajili.");
define("ERR_ZWTOFF", "Kuingia kwa pamoja hakujawekwa kwenye tovuti hii.");

?>
