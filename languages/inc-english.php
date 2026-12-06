<?php

// messages
define("MSG_ABOUTUPDATED", "About updated.");
define("MSG_BLOCKEDWORDFOUND", "Blocked word found.");
define("MSG_DEVICEKEYSNONE", "devicekeys: none");
define("MSG_FILEBEAUTIFIED", "File beautified.");
define("MSG_FILECOPIED", "File copied.");
define("MSG_FILEDELETED", "File deleted.");
define("MSG_FILERENAMED", "File renamed.");
define("MSG_FILESAVED", "File saved.");
define("MSG_NOFILESFOUND", "No files found.");
define("MSG_NOUSERSFOUND", "No users found.");
define("MSG_PASSWORDCHANGED", "Password has been changed.");
define("MSG_SHAREKEYSNONE", "sharekeys:  none");
define("MSG_SHARESNONE", "shares: none");
define("MSG_SPACESNONE", "spaces: none");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "active keys");
define("MSG_ACTIVESHARES", "active shares");
define("MSG_ALIASGRANTED", "%%ALIAS%% granted.");
define("MSG_ALIASISNOW", "Alias is now '%%ALIAS%%'.");
define("MSG_ALIASREINSTATED", "%%ALIAS%% reinstated.");
define("MSG_ALIASREVOKED", "%%ALIAS%% revoked.");
define("MSG_CURRENTDEVICE", "current device");
define("MSG_DEVICEKEYS", "devicekeys: ");
define("MSG_DIRECTORYOF", "Directory of ");
define("MSG_LISTOFADMINS", "List of admins:");
define("MSG_LISTOFUSERS", "List of users:");
define("MSG_LOGGEDINAS", "You are logged in as '%%USERNAME%%'.");
define("MSG_NEWKEYCREATED", "New key '%%NEWKEY%%' (%%ALIAS%%) created.");
define("MSG_OFFLINE", "You are now offline.");
define("MSG_ONLINE", "You are now online.");
define("MSG_REGISTRATION", "User '%%USERNAME%%' registered, please take note of the following information and do not share your username and password with other users.\nusername: %%USERNAME%%\npassword: %%PASSWORD%%\nalias:    %%ALIAS%%\nuserkey:  %%USERKEY%%");
define("MSG_SHARES", "shares:");
define("MSG_SPACENAMEISNOW", "Space is now %%SPACENAME%%.");
define("MSG_SPACES", "spaces:");
define("MSG_USERNAMEISNOW", "Username is now '%%USERNAME%%'.");

// errors
define("ERR_DEVICEKEYINVALID", "Invalid device key.");
define("ERR_GRANTEXISTS", "Grant already exists.");
define("ERR_FILEEXISTS_DESTINATION", "Destination file already exists.");
define("ERR_FILENOTEXISTS", "File not found.");
define("ERR_FILENOTEXISTS_HELP", "Help is unavailable.");
define("ERR_FILENOTEXISTS_SOURCE", "Source file does not exist.");
define("ERR_LOGININVALID", "Invalid login or password.");
define("ERR_LOGINNOTCURRENT", "You are not currently logged in.");
define("ERR_JSONINVALID", "Invalid JSON.");
define("ERR_NOTYETIMPLEMENTED", "Not yet implemented.");
define("ERR_PARAMETERSMISSING", "Missing parameters.");
define("ERR_PASSWORDINVALIDNEW", "Invalid new password. Password must be at least 8 characters long.");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "Invalid previous password.");
define("ERR_REGISTRATION", "Registration error.");
define("ERR_SHAREKEYINVALID", "Invalid share key.");
define("ERR_SPACEKEYINVALID", "Invalid space key.");
define("ERR_SYSTEMGENERAL", "System general error.");
define("ERR_SYSTEMJSON", "System file error.");
define("ERR_USERNAMEUNAVAILABLE", "Username unavailable.");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% is not defined.");

// projects
define("MSG_PROJECTCREATED", "Project '%%NAME%%' created. Type 'space %%NAME%%' to work in it.");
define("MSG_PROJECTS", "Your projects:");
define("MSG_NOPROJECTS", "You have no projects yet. Create one with 'project <name>'.");
define("MSG_KEYREGISTERED", "Registered %%USERNAME%%.");
define("MSG_TERMSNONE", "This site has no terms and conditions.");
define("MSG_ZWTOFF", "Single login is not set up on this site.");
define("MSG_ZWTSITES", "Sites sharing your login (sites <number> takes you there, logged in):");
define("MSG_ZWTTHISSITE", "(this site)");
define("ERR_PROJECTEXISTS", "You already have a space called '%%NAME%%'.");
define("ERR_NOSUCHPROJECT", "You have no project called '%%NAME%%'.");
define("ERR_SPACEREADONLY", "This space is read-only.");
define("ERR_ZWTHUBONLY", "Log in at the hub: %%HUB%%");
define("ERR_ZWTINVALID", "That login is not current on any related site.");
define("ERR_COMMANDLOCKED", "That command is not available on this site.");
define("ERR_KEYINVALID", "That signature is not recognised.");
define("ERR_KEYSIGNATURE", "The signature is not usable; create another.");
define("ERR_JSCONNECT", "Secure connection lost; reconnecting.");
define("ERR_TERMSREQUIRED", "Accept the terms and conditions to sign up.");
define("ERR_ZWTOFF", "Single login is not set up on this site.");

?>
