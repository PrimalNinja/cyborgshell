<?php

// messages
define("MSG_ABOUTUPDATED", "Despre actualizat.");
define("MSG_BLOCKEDWORDFOUND", "Cuvânt blocat găsit.");
define("MSG_DEVICEKEYSNONE", "chei de dispozitiv: niciuna");
define("MSG_FILEBEAUTIFIED", "Fișierul a fost îmbunătățit.");
define("MSG_FILECOPIED", "Fișier copiat.");
define("MSG_FILEDELETED", "Fișier șters.");
define("MSG_FILERENAMED", "Fișier redenumit.");
define("MSG_FILESAVED", "Fișier salvat.");
define("MSG_NOFILESFOUND", "Niciun fișier găsit.");
define("MSG_NOUSERSFOUND", "Niciun utilizator găsit.");
define("MSG_PASSWORDCHANGED", "Parola a fost schimbată.");
define("MSG_SHAREKEYSNONE", "chei de partajare: niciuna");
define("MSG_SHARESNONE", "partajări: niciuna");
define("MSG_SPACESNONE", "spații: niciuna");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "chei active");
define("MSG_ACTIVESHARES", "acțiuni active");
define("MSG_ALIASGRANTED", "%%ALIAS%% acordat.");
define("MSG_ALIASISNOW", "Alias-ul este acum '%%ALIAS%%'.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% reinstaurat.");
define("MSG_ALIASREVOKED", "%%ALIAS%% revocat.");
define("MSG_CURRENTDEVICE", "dispozitivul curent");
define("MSG_DEVICEKEYS", "cheile dispozitivului: ");
define("MSG_DIRECTORYOF", "Directorul ");
define("MSG_LISTOFADMINS", "Lista administratorilor:");
define("MSG_LISTOFUSERS", "Lista utilizatorilor:");
define("MSG_LOGGEDINAS", "Ești conectat ca '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Cheia nouă '%%NEWKEY%%' (%%ALIAS%%) a fost creată.");
define("MSG_OFFLINE", "Ești acum offline.");
define("MSG_ONLINE", "Ești acum online.");
define("MSG_REGISTRATION", "Utilizatorul '%%USERNAME%%' s-a înregistrat, te rugăm să iei în considerare următoarele informații și să nu împărtășești numele de utilizator și parola cu alți utilizatori.\nnume utilizator: %%USERNAME%%\nparolă: %%PASSWORD%%\nalias:    %%ALIAS%%\ncheie utilizator:  %%USERKEY%%");
define("MSG_SHARES", "acțiuni:");
define("MSG_SPACENAMEISNOW", "Spațiul este acum %%SPACENAME%%.");
define("MSG_SPACES", "spații:");
define("MSG_USERNAMEISNOW", "Numele de utilizator este acum '%%USERNAME%%'.");

// errors
define("ERR_DEVICEKEYINVALID", "Cheia dispozitivului este invalidă.");
define("ERR_GRANTEXISTS", "Grantul există deja.");
define("ERR_FILEEXISTS_DESTINATION", "Fișierul de destinație există deja.");
define("ERR_FILENOTEXISTS", "Fișierul nu a fost găsit.");
define("ERR_FILENOTEXISTS_HELP", "Ajutorul nu este disponibil.");
define("ERR_FILENOTEXISTS_SOURCE", "Fișierul sursă nu există.");
define("ERR_LOGININVALID", "Login sau parolă invalidă.");
define("ERR_LOGINNOTCURRENT", "Nu ești conectat în prezent.");
define("ERR_JSONINVALID", "JSON invalid.");
define("ERR_NOTYETIMPLEMENTED", "Nu este încă implementat.");
define("ERR_PARAMETERSMISSING", "Parametrii lipsă.");
define("ERR_PASSWORDINVALIDNEW", "Parola nouă este invalidă. Parola trebuie să aibă cel puțin 8 caractere.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Parola anterioară este invalidă.");
define("ERR_REGISTRATION", "Eroare la înregistrare.");
define("ERR_SHAREKEYINVALID", "Cheia de partajare este invalidă.");
define("ERR_SPACEKEYINVALID", "Cheia de spațiu este invalidă.");
define("ERR_SYSTEMGENERAL", "Eroare generală a sistemului.");
define("ERR_SYSTEMJSON", "Eroare de fișier al sistemului.");
define("ERR_USERNAMEUNAVAILABLE", "Numele de utilizator nu este disponibil.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% nu este definit.");

// projects
define("MSG_PROJECTCREATED", "Proiectul '%%NAME%%' a fost creat. Tastați 'space %%NAME%%' pentru a lucra în el.");
define("MSG_PROJECTS", "Proiectele dvs.:");
define("MSG_NOPROJECTS", "Nu aveți încă proiecte. Creați unul cu 'project <nume>'.");
define("MSG_KEYREGISTERED", "%%USERNAME%% a fost înregistrat.");
define("MSG_TERMSNONE", "Acest site nu are termeni și condiții.");
define("MSG_ZWTOFF", "Autentificarea unică nu este configurată pe acest site.");
define("MSG_ZWTSITES", "Site-uri care partajează autentificarea dvs. (sites <număr> vă duce acolo autentificat):");
define("MSG_ZWTTHISSITE", "(acest site)");
define("ERR_PROJECTEXISTS", "Aveți deja un spațiu numit '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "Nu aveți niciun proiect numit '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Acest spațiu este doar pentru citire.");
define("ERR_ZWTHUBONLY", "Autentificați-vă pe site-ul central: %%HUB%%");
define("ERR_ZWTINVALID", "Acea autentificare nu este valabilă pe niciun site asociat.");
define("ERR_COMMANDLOCKED", "Această comandă nu este disponibilă pe acest site.");
define("ERR_KEYINVALID", "Semnătura nu este recunoscută.");
define("ERR_KEYSIGNATURE", "Semnătura nu poate fi folosită; creați alta.");
define("ERR_JSCONNECT", "Conexiunea securizată s-a pierdut; se reconectează.");
define("ERR_TERMSREQUIRED", "Acceptați termenii și condițiile pentru a vă înregistra.");
define("ERR_ZWTOFF", "Autentificarea unică nu este configurată pe acest site.");

?>
