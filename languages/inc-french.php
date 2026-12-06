<?php

// messages
define("MSG_ABOUTUPDATED", "À propos mis à jour.");
define("MSG_BLOCKEDWORDFOUND", "Mot bloqué trouvé.");
define("MSG_DEVICEKEYSNONE", "clés de dispositif : aucune");
define("MSG_FILEBEAUTIFIED", "Fichier embelli.");
define("MSG_FILECOPIED", "Fichier copié.");
define("MSG_FILEDELETED", "Fichier supprimé.");
define("MSG_FILERENAMED", "Fichier renommé.");
define("MSG_FILESAVED", "Fichier enregistré.");
define("MSG_NOFILESFOUND", "Aucun fichier trouvé.");
define("MSG_NOUSERSFOUND", "Aucun utilisateur trouvé.");
define("MSG_PASSWORDCHANGED", "Le mot de passe a été changé.");
define("MSG_SHAREKEYSNONE", "clés de partage : aucune");
define("MSG_SHARESNONE", "partages : aucun");
define("MSG_SPACESNONE", "espaces : aucun");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "clés actives");
define("MSG_ACTIVESHARES", "parts actives");
define("MSG_ALIASGRANTED", "%%ALIAS%% accordé.");
define("MSG_ALIASISNOW", "L'alias est maintenant '%%ALIAS%%'.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% rétabli.");
define("MSG_ALIASREVOKED", "%%ALIAS%% révoqué.");
define("MSG_CURRENTDEVICE", "appareil actuel");
define("MSG_DEVICEKEYS", "clés de l'appareil : ");
define("MSG_DIRECTORYOF", "Répertoire de ");
define("MSG_LISTOFADMINS", "Liste des administrateurs :");
define("MSG_LISTOFUSERS", "Liste des utilisateurs :");
define("MSG_LOGGEDINAS", "Vous êtes connecté en tant que '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "Nouvelle clé '%%NEWKEY%%' (%%ALIAS%%) créée.");
define("MSG_OFFLINE", "Vous êtes maintenant hors ligne.");
define("MSG_ONLINE", "Vous êtes maintenant en ligne.");
define("MSG_REGISTRATION", "Utilisateur '%%USERNAME%%' enregistré, veuillez prendre note des informations suivantes et ne partagez pas votre nom d'utilisateur et votre mot de passe avec d'autres utilisateurs.\nnom d'utilisateur : %%USERNAME%%\nmot de passe : %%PASSWORD%%\nalias :    %%ALIAS%%\nclé utilisateur :  %%USERKEY%%");
define("MSG_SHARES", "parts :");
define("MSG_SPACENAMEISNOW", "L'espace est maintenant %%SPACENAME%%.");
define("MSG_SPACES", "espaces :");
define("MSG_USERNAMEISNOW", "Le nom d'utilisateur est maintenant '%%USERNAME%%'.");

// errors
define("ERR_DEVICEKEYINVALID", "Clé de l'appareil invalide.");
define("ERR_GRANTEXISTS", "Le droit existe déjà.");
define("ERR_FILEEXISTS_DESTINATION", "Le fichier de destination existe déjà.");
define("ERR_FILENOTEXISTS", "Fichier non trouvé.");
define("ERR_FILENOTEXISTS_HELP", "Aide indisponible.");
define("ERR_FILENOTEXISTS_SOURCE", "Le fichier source n'existe pas.");
define("ERR_LOGININVALID", "Identifiant ou mot de passe invalide.");
define("ERR_LOGINNOTCURRENT", "Vous n'êtes pas actuellement connecté.");
define("ERR_JSONINVALID", "JSON invalide.");
define("ERR_NOTYETIMPLEMENTED", "Pas encore implémenté.");
define("ERR_PARAMETERSMISSING", "Paramètres manquants.");
define("ERR_PASSWORDINVALIDNEW", "Nouveau mot de passe invalide. Le mot de passe doit comporter au moins 8 caractères.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Ancien mot de passe invalide.");
define("ERR_REGISTRATION", "Erreur d'inscription.");
define("ERR_SHAREKEYINVALID", "Clé de partage invalide.");
define("ERR_SPACEKEYINVALID", "Clé d'espace invalide.");
define("ERR_SYSTEMGENERAL", "Erreur générale du système.");
define("ERR_SYSTEMJSON", "Erreur de fichier système.");
define("ERR_USERNAMEUNAVAILABLE", "Nom d'utilisateur indisponible.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% n'est pas défini.");

// projects
define("MSG_PROJECTCREATED", "Projet '%%NAME%%' créé. Tapez 'space %%NAME%%' pour y travailler.");
define("MSG_PROJECTS", "Vos projets :");
define("MSG_NOPROJECTS", "Vous n'avez pas encore de projets. Créez-en un avec 'project <nom>'.");
define("MSG_KEYREGISTERED", "%%USERNAME%% est enregistré.");
define("MSG_TERMSNONE", "Ce site n'a pas de conditions générales.");
define("MSG_ZWTOFF", "La connexion unique n'est pas configurée sur ce site.");
define("MSG_ZWTSITES", "Sites partageant votre connexion (sites <numéro> vous y amène connecté) :");
define("MSG_ZWTTHISSITE", "(ce site)");
define("ERR_PROJECTEXISTS", "Vous avez déjà un espace nommé '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "Vous n'avez aucun projet nommé '%%NAME%%'.");
define("ERR_SPACEREADONLY", "Cet espace est en lecture seule.");
define("ERR_ZWTHUBONLY", "Connectez-vous sur le site central : %%HUB%%");
define("ERR_ZWTINVALID", "Cette connexion n'est plus valide sur aucun site associé.");
define("ERR_COMMANDLOCKED", "Cette commande n'est pas disponible sur ce site.");
define("ERR_KEYINVALID", "Cette signature n'est pas reconnue.");
define("ERR_KEYSIGNATURE", "La signature n'est pas utilisable ; créez-en une autre.");
define("ERR_JSCONNECT", "Connexion sécurisée perdue ; reconnexion en cours.");
define("ERR_TERMSREQUIRED", "Acceptez les conditions générales pour vous inscrire.");
define("ERR_ZWTOFF", "La connexion unique n'est pas configurée sur ce site.");

?>
