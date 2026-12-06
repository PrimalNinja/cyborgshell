<?php

// messages
define("MSG_ABOUTUPDATED", "关于已更新。");
define("MSG_BLOCKEDWORDFOUND", "发现被阻止的词。");
define("MSG_DEVICEKEYSNONE", "设备密钥：无");
define("MSG_FILEBEAUTIFIED", "文件已美化。");
define("MSG_FILECOPIED", "文件已复制。");
define("MSG_FILEDELETED", "文件已删除。");
define("MSG_FILERENAMED", "文件已重命名。");
define("MSG_FILESAVED", "文件已保存。");
define("MSG_NOFILESFOUND", "未找到文件。");
define("MSG_NOUSERSFOUND", "未找到用户。");
define("MSG_PASSWORDCHANGED", "密码已更改。");
define("MSG_SHAREKEYSNONE", "共享密钥：无");
define("MSG_SHARESNONE", "共享：无");
define("MSG_SPACESNONE", "空间：无");

// messages with placeholders / fragments
define("MSG_ACTIVEKEYS", "活跃密钥");
define("MSG_ACTIVESHARES", "活跃股份");
define("MSG_ALIASGRANTED", "%%ALIAS%% 已授予。");
define("MSG_ALIASISNOW", "别名现在是 '%%ALIAS%%'。");
define("MSG_ALIASREINSTATED", "%%ALIAS%% 已恢复。");
define("MSG_ALIASREVOKED", "%%ALIAS%% 已撤销。");
define("MSG_CURRENTDEVICE", "当前设备");
define("MSG_DEVICEKEYS", "设备密钥: ");
define("MSG_DIRECTORYOF", "目录 ");
define("MSG_LISTOFADMINS", "管理员列表：");
define("MSG_LISTOFUSERS", "用户列表：");
define("MSG_LOGGEDINAS", "您已登录为 '%%USERNAME%%'。");
define("MSG_NEWKEYCREATED", "新密钥 '%%NEWKEY%%' (%%ALIAS%%) 已创建。");
define("MSG_OFFLINE", "您现在处于离线状态。");
define("MSG_ONLINE", "您现在处于在线状态。");
define("MSG_REGISTRATION", "用户 '%%USERNAME%%' 注册成功，请注意以下信息，并且不要与其他用户分享您的用户名和密码。\n用户名: %%USERNAME%%\n密码: %%PASSWORD%%\n别名: %%ALIAS%%\n用户密钥: %%USERKEY%%");
define("MSG_SHARES", "股份：");
define("MSG_SPACENAMEISNOW", "空间现在是 %%SPACENAME%%。");
define("MSG_SPACES", "空间：");
define("MSG_USERNAMEISNOW", "用户名现在是 '%%USERNAME%%'。");

// errors
define("ERR_DEVICEKEYINVALID", "设备密钥无效。");
define("ERR_GRANTEXISTS", "授权已存在。");
define("ERR_FILEEXISTS_DESTINATION", "目标文件已存在。");
define("ERR_FILENOTEXISTS", "文件未找到。");
define("ERR_FILENOTEXISTS_HELP", "帮助不可用。");
define("ERR_FILENOTEXISTS_SOURCE", "源文件不存在。");
define("ERR_LOGININVALID", "登录或密码无效。");
define("ERR_LOGINNOTCURRENT", "您当前未登录。");
define("ERR_JSONINVALID", "无效的 JSON。");
define("ERR_NOTYETIMPLEMENTED", "尚未实现。");
define("ERR_PARAMETERSMISSING", "缺少参数。");
define("ERR_PASSWORDINVALIDNEW", "新密码无效。密码必须至少为 8 个字符。");
define("ERR_PASSWORDSOFF", "Passwords are not used on this install: the login is the user name alone.");
define("ERR_PASSWORDINVALIDPREVIOUS", "上一个密码无效。");
define("ERR_REGISTRATION", "注册错误。");
define("ERR_SHAREKEYINVALID", "共享密钥无效。");
define("ERR_SPACEKEYINVALID", "空间密钥无效。");
define("ERR_SYSTEMGENERAL", "系统一般错误。");
define("ERR_SYSTEMJSON", "系统文件错误。");
define("ERR_USERNAMEUNAVAILABLE", "用户名不可用。");

// errors with placeholders / fragments
define("ERR_COMMANDNOTDEFINED", "%%COMMAND%% 未定义。");

// projects
define("MSG_PROJECTCREATED", "项目 '%%NAME%%' 已创建。输入 'space %%NAME%%' 进入该项目工作。");
define("MSG_PROJECTS", "您的项目：");
define("MSG_NOPROJECTS", "您还没有项目。使用 'project <名称>' 创建一个。");
define("MSG_KEYREGISTERED", "已注册 %%USERNAME%%。");
define("MSG_TERMSNONE", "此站点没有条款和条件。");
define("MSG_ZWTOFF", "本站未设置统一登录。");
define("MSG_ZWTSITES", "共享您登录状态的站点（sites <编号> 以登录状态前往）：");
define("MSG_ZWTTHISSITE", "（本站）");
define("ERR_PROJECTEXISTS", "您已经有一个名为 '%%NAME%%' 的空间。");
define("ERR_NOSUCHPROJECT", "您没有名为 '%%NAME%%' 的项目。");
define("ERR_SPACEREADONLY", "此空间为只读。");
define("ERR_ZWTHUBONLY", "请在中心站点登录：%%HUB%%");
define("ERR_ZWTINVALID", "该登录在任何关联站点上都不再有效。");
define("ERR_COMMANDLOCKED", "此站点不提供该命令。");
define("ERR_KEYINVALID", "无法识别该签名。");
define("ERR_KEYSIGNATURE", "该签名不可用；请另建一个。");
define("ERR_JSCONNECT", "安全连接已中断；正在重新连接。");
define("ERR_TERMSREQUIRED", "请接受条款和条件以注册。");
define("ERR_ZWTOFF", "本站未设置统一登录。");

?>
