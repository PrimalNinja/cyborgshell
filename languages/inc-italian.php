<?php

// messages
define("MSG_ABOUTUPDATED", "Informazioni aggiornate.");
define("MSG_BLOCKEDWORDFOUND", "Parola bloccata trovata.");
define("MSG_DEVICEKEYSNONE", "chiavi dispositivo: nessuna");
define("MSG_FILEBEAUTIFIED", "File abbellito.");
define("MSG_FILECOPIED", "File copiato.");
define("MSG_FILEDELETED", "File eliminato.");
define("MSG_FILERENAMED", "File rinominato.");
define("MSG_FILESAVED", "File salvato.");
define("MSG_NOFILESFOUND", "Nessun file trovato.");
define("MSG_NOUSERSFOUND", "Nessun utente trovato.");
define("MSG_PASSWORDCHANGED", "La password è stata cambiata.");
define("MSG_SHAREKEYSNONE", "chiavi condivisione: nessuna");
define("MSG_SHARESNONE", "condivisioni: nessuna");
define("MSG_SPACESNONE", "spazi: nessuno");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "chiavi attive");
define("MSG_ACTIVESHARES", "azioni attive");
define("MSG_ALIASGRANTED", "%%ALIAS%% concessa.");
define("MSG_ALIASISNOW", "L'alias è ora '%%ALIAS%%'.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% ripristinata.");
define("MSG_ALIASREVOKED", "%%ALIAS%% revocata.");
define("MSG_CURRENTDEVICE", "dispositivo attuale");
define("MSG_DEVICEKEYS", "chiavi del dispositivo: ");
define("MSG_DIRECTORYOF", "Directory di ");
define("MSG_LISTOFADMINS", "Elenco degli amministratori:");
define("MSG_LISTOFUSERS", "Elenco degli utenti:");
define("MSG_LOGGEDINAS", "Sei connesso come '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Nuova chiave '%%NEWKEY%%' (%%ALIAS%%) creata.");
define("MSG_OFFLINE", "Sei ora offline.");
define("MSG_ONLINE", "Sei ora online.");
define("MSG_REGISTRATION", "Utente '%%USERNAME%%' registrato, si prega di prendere nota delle seguenti informazioni e di non condividere il proprio nome utente e la password con altri utenti.\nnome utente: %%USERNAME%%\npassword: %%PASSWORD%%\nalias:    %%ALIAS%%\nchiave utente:  %%USERKEY%%");
define("MSG_SHARES", "azioni:");
define("MSG_SPACENAMEISNOW", "Lo spazio è ora %%SPACENAME%%.");
define("MSG_SPACES", "spazi:");
define("MSG_USERNAMEISNOW", "Il nome utente è ora '%%USERNAME%%'.");

// errors
define("ERR_DEVICEKEYINVALID", "Chiave dispositivo non valida.");
define("ERR_GRANTEXISTS", "Autorizzazione già esistente.");
define("ERR_FILEEXISTS_DESTINATION", "Il file di destinazione esiste già.");
define("ERR_FILENOTEXISTS", "File non trovato.");
define("ERR_FILENOTEXISTS_HELP", "Aiuto non disponibile.");
define("ERR_FILENOTEXISTS_SOURCE", "Il file sorgente non esiste.");
define("ERR_LOGININVALID", "Login o password non validi.");
define("ERR_LOGINNOTCURRENT", "Non sei attualmente connesso.");
define("ERR_JSONINVALID", "JSON non valido.");
define("ERR_NOTYETIMPLEMENTED", "Non ancora implementato.");
define("ERR_PARAMETERSMISSING", "Parametri mancanti.");
define("ERR_PASSWORDINVALIDNEW", "Nuova password non valida. La password deve contenere almeno 8 caratteri.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Password precedente non valida.");
define("ERR_REGISTRATION", "Errore di registrazione.");
define("ERR_SHAREKEYINVALID", "Chiave di condivisione non valida.");
define("ERR_SPACEKEYINVALID", "Chiave di spazio non valida.");
define("ERR_SYSTEMGENERAL", "Errore generale del sistema.");
define("ERR_SYSTEMJSON", "Errore del file di sistema.");
define("ERR_USERNAMEUNAVAILABLE", "Nome utente non disponibile.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% non è definito.");

// projects
define("MSG_PROJECTCREATED", "Progetto '%%NAME%%' creato. Digita 'space %%NAME%%' per lavorarci.");
define("MSG_PROJECTS", "I tuoi progetti:");
define("MSG_NOPROJECTS", "Non hai ancora progetti. Creane uno con 'project <nome>'.");
define("MSG_KEYREGISTERED", "%%USERNAME%% registrato.");
define("MSG_TERMSNONE", "Questo sito non ha termini e condizioni.");
define("MSG_ZWTOFF", "L'accesso unico non è configurato su questo sito.");
define("MSG_ZWTSITES", "Siti che condividono il tuo accesso (sites <numero> ti porta lì già connesso):");
define("MSG_ZWTTHISSITE", "(questo sito)");
define("ERR_PROJECTEXISTS", "Hai già uno spazio chiamato '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "Non hai nessun progetto chiamato '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Questo spazio è di sola lettura.");
define("ERR_ZWTHUBONLY", "Accedi dal sito centrale: %%HUB%%");
define("ERR_ZWTINVALID", "Quell'accesso non è più valido su nessun sito collegato.");
define("ERR_COMMANDLOCKED", "Questo comando non è disponibile su questo sito.");
define("ERR_KEYINVALID", "Quella firma non è riconosciuta.");
define("ERR_KEYSIGNATURE", "La firma non è utilizzabile; creane un'altra.");
define("ERR_JSCONNECT", "Connessione sicura persa; riconnessione in corso.");
define("ERR_TERMSREQUIRED", "Accetta i termini e le condizioni per registrarti.");
define("ERR_ZWTOFF", "L'accesso unico non è configurato su questo sito.");

?>
