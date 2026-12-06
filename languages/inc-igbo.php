<?php

// messages
define("MSG_ABOUTUPDATED", "Aka na-emelite.");
define("MSG_BLOCKEDWORDFOUND", "Okwu a na-egbochi achọpụtara.");
define("MSG_DEVICEKEYSNONE", "igodo ngwaọrụ: ọ nweghị");
define("MSG_FILEBEAUTIFIED", "Faịlụ a na-emezi.");
define("MSG_FILECOPIED", "Faịlụ a kwadoro.");
define("MSG_FILEDELETED", "Faịlụ a kpochapụrụ.");
define("MSG_FILERENAMED", "Faịlụ a gbanwere aha.");
define("MSG_FILESAVED", "Faịlụ a chekwaa.");
define("MSG_NOFILESFOUND", "Enweghị faịlụ chọpụtara.");
define("MSG_NOUSERSFOUND", "Enweghị ndị ọrụ chọpụtara.");
define("MSG_PASSWORDCHANGED", "Okwuntughe agbanweela.");
define("MSG_SHAREKEYSNONE", "igodo ịkekọrịta: ọ nweghị");
define("MSG_SHARESNONE", "kesaa: ọ nweghị");
define("MSG_SPACESNONE", "ebe: ọ nweghị");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "igodo ndị na-arụ ọrụ");
define("MSG_ACTIVESHARES", "ọrụ akụ");
define("MSG_ALIASGRANTED", "%%ALIAS%% nyere.");
define("MSG_ALIASISNOW", "Aha ọzọ bụ '%%ALIAS%%' ugbu a.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% wepụtara.");
define("MSG_ALIASREVOKED", "%%ALIAS%% wepụtara.");
define("MSG_CURRENTDEVICE", "ngwaọrụ ugbu a");
define("MSG_DEVICEKEYS", "igodo ngwaọrụ: ");
define("MSG_DIRECTORYOF", "Ndekọ nke ");
define("MSG_LISTOFADMINS", "Ndepụta nke ndị nchịkwa:");
define("MSG_LISTOFUSERS", "Ndepụta nke ndị ọrụ:");
define("MSG_LOGGEDINAS", "I debanyere aha dị ka '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Igodo ọhụrụ '%%NEWKEY%%' (%%ALIAS%%) emepụtara.");
define("MSG_OFFLINE", "Ị dịghị njikere ugbu a.");
define("MSG_ONLINE", "Ị dị njikere ugbu a.");
define("MSG_REGISTRATION", "Onye ọrụ '%%USERNAME%%' debanyere, biko were n'uche ozi ndị a ma ghara ịkekọrịta aha gị na okwuntughe gị na ndị ọrụ ndị ọzọ.\naha onye ọrụ: %%USERNAME%%\nokwuntughe: %%PASSWORD%%\naha ọzọ:    %%ALIAS%%\nigodo onye ọrụ:  %%USERKEY%%");
define("MSG_SHARES", "ọrụ akụ:");
define("MSG_SPACENAMEISNOW", "Ebe bụ %%SPACENAME%% ugbu a.");
define("MSG_SPACES", "ebe:");
define("MSG_USERNAMEISNOW", "Aha onye ọrụ bụ '%%USERNAME%%' ugbu a.");

// errors
define("ERR_DEVICEKEYINVALID", "Igodo ngwaọrụ adịghị mma.");
define("ERR_GRANTEXISTS", "Nkwenye adịlarị.");
define("ERR_FILEEXISTS_DESTINATION", "Faịlụ ebe a na-aga adịlarị.");
define("ERR_FILENOTEXISTS", "Faịlụ achọghị.");
define("ERR_FILENOTEXISTS_HELP", "Enyemaka adịghị.");
define("ERR_FILENOTEXISTS_SOURCE", "Faịlụ isi adịghị.");
define("ERR_LOGININVALID", "Nbanye ma ọ bụ okwuntughe adịghị mma.");
define("ERR_LOGINNOTCURRENT", "I nweghị nbanye ugbu a.");
define("ERR_JSONINVALID", "JSON adịghị mma.");
define("ERR_NOTYETIMPLEMENTED", "Emeghị ya ruo ugbu a.");
define("ERR_PARAMETERSMISSING", "Parameta efu.");
define("ERR_PASSWORDINVALIDNEW", "Okwuntughe ọhụrụ adịghị mma. Okwuntughe ga-abụ opekata mpe 8 mkpụrụedemede.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Okwuntughe gara aga adịghị mma.");
define("ERR_REGISTRATION", "Njehie ndebanye.");
define("ERR_SHAREKEYINVALID", "Igodo ịkekọrịta adịghị mma.");
define("ERR_SPACEKEYINVALID", "Igodo ohere adịghị mma.");
define("ERR_SYSTEMGENERAL", "Njehie sistemụ ọ bụla.");
define("ERR_SYSTEMJSON", "Njehie faịlụ sistemụ.");
define("ERR_USERNAMEUNAVAILABLE", "Aha onye ọrụ adịghị.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% adịghị akọwapụtara.");

// projects
define("MSG_PROJECTCREATED", "E mepụtala ọrụ '%%NAME%%'. Pịa 'space %%NAME%%' iji rụọ ọrụ n'ime ya.");
define("MSG_PROJECTS", "Ọrụ gị:");
define("MSG_NOPROJECTS", "Ị nweghị ọrụ ọ bụla ugbu a. Mepụta otu site na 'project <aha>'.");
define("MSG_KEYREGISTERED", "Edebanyela %%USERNAME%%.");
define("MSG_TERMSNONE", "Saịtị a enweghị usoro na ọnọdụ.");
define("MSG_ZWTOFF", "Edoghị mbanye otu na saịtị a.");
define("MSG_ZWTSITES", "Saịtị ndị na-ekekọrịta mbanye gị (sites <nọmba> na-ebuga gị ebe ahụ abanyela):");
define("MSG_ZWTTHISSITE", "(saịtị a)");
define("ERR_PROJECTEXISTS", "Ị nweelarị ohere a na-akpọ '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "Ị nweghị ọrụ a na-akpọ '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Ohere a bụ naanị maka ịgụ.");
define("ERR_ZWTHUBONLY", "Banye na saịtị isi: %%HUB%%");
define("ERR_ZWTINVALID", "Mbanye ahụ adịghị arụ ọrụ na saịtị ọ bụla metụtara.");
define("ERR_COMMANDLOCKED", "Iwu ahụ adịghị na saịtị a.");
define("ERR_KEYINVALID", "Amataghị mbinye aka ahụ.");
define("ERR_KEYSIGNATURE", "Mbinye aka a agaghị arụ ọrụ; mepụta ọzọ.");
define("ERR_JSCONNECT", "Njikọ nchekwa furu efu; na-ejikọghachi.");
define("ERR_TERMSREQUIRED", "Nabata usoro na ọnọdụ iji debanye aha.");
define("ERR_ZWTOFF", "Edoghị mbanye otu na saịtị a.");

?>
