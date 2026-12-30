# 本地体验、类目和发布准备

## 已有发布评估

以下为项目的既有评估。准备体验版或正式申报前，应按当前主体和完整玩法重新核对微信后台适用的要求。

微信《小程序平台运营规范》要求服务范围与页面实际功能一致，第 3.1 节对提供游戏服务规定了游戏类目和相应资质。JayBox 的主要服务是三个可玩的游戏，完整扫雷本身就具备游戏规则、胜负和计时。骰盅和线下抽牌即使可以单独作为聚会道具，也不足以支持整盒按普通工具类目申报。**目前没有可确认的普通小程序正式发布路径。** 私用、免费和离线均不构成类目豁免。[微信小程序平台运营规范](https://developers.weixin.qq.com/miniprogram/product/) · [开放的服务类目](https://developers.weixin.qq.com/miniprogram/product/material/)

既有评估记录，官方《类目设置》对个人主体开放的类目有限。Party Cards 的实际玩法和三合一形式需按主体向平台确认。当前项目包含随机掷骰、自愿聚会任务和可跳过的饮酒牌规。[小游戏类目设置](https://developers.weixin.qq.com/minigame/introduction/guide/type.html) · [小游戏特别规范](https://developers.weixin.qq.com/miniprogram/product/#游戏类目选择规范) · [默认牌规](PARTY_CARD_RESEARCH.md)

小游戏接入流程列有版本审核、适龄提示、资质和备案。官方按有无虚拟支付、版号等情况区分材料。无虚拟支付路径的指引还列出英文名称需要软件著作权或相应授权材料的情形，JayBox 名称需单独核对。最终要求取决于主体、获准类目和实际功能。[接入指引](https://developers.weixin.qq.com/minigame/introduction/guide/index) · [资质指引](https://developers.weixin.qq.com/minigame/introduction/guide/zzsh-iaa.html) · [小游戏备案](https://developers.weixin.qq.com/minigame/introduction/guide/nrjs.html) · [版本审核](https://developers.weixin.qq.com/minigame/introduction/guide/bbsh.html)

## 模拟器和真机

1. 微信开发者工具选择「小程序」，导入仓库的 `frontend` 目录并编译。项目使用开发者工具的 TypeScript 编译插件，运行时无需构建 npm。
2. 本地页面可尝试游客模式。若 CLI 或 MCP 报 `APPID_ERROR`，通过导入界面选择获授权的测试 AppID。满足账号、成员和平台要求后，使用开发者工具预览功能，由有权限的微信账号打开。
3. 在 iOS 和 Android 手机分别检查小屏棋盘、长按、摇晃、盖盅、深色外观、音效、震动、贴图、退出恢复、系统安全区及好友分享。[测试报告](TEST_REPORT.md)

## 将来配置体验版

仅在平台确认项目类型、账号主体、玩法集合和类目适配，且项目所有者另行授权后进行。以具备权限的同一 AppID 导入工程，检查成员权限、隐私和全部玩法，编译并真机验证。按适用平台流程上传开发版本，在版本管理中选择对应开发版本作为体验版，添加获授权体验成员。体验版本受成员和平台规则约束。正式版本另需完成适用的备案、资质、审核与发布。当前本地游客工程不产生体验版二维码。

提交资料应完整展示三种玩法、内置饮酒任务及跳过方式、牌规编辑、留用状态和离线数据范围。任何需要改变运行时或主体的方案应先单独评估。当前交接范围为本地开发，体验版上传、审核和正式发布需要项目所有者另行授权。
