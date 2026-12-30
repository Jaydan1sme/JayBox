# JayBox V1.0

给自己和朋友用的微信小程序游戏盒子。大厅包含扫雷、摇骰子和小姐牌。三项游戏、设置和存档均可在当前设备离线使用。

## 运行小程序

1. 打开微信开发者工具，在「小程序」项目列表导入本仓库的 `frontend`。工具通过 TypeScript 插件编译 `frontend/miniprogram`。
2. 使用当前工具支持的本地调试身份或已有的小程序测试号。`touristappid` 是游客占位值。若工具报 `APPID_ERROR`，在导入界面选择本机有权使用的测试号。
3. 编译后从大厅进入游戏。大厅右上角的设置可调整外观、音效和触感，也可发起微信分享。

前端验证需要 Node.js 20 或更新版本。游戏运行时没有 npm 依赖。

```powershell
cd frontend
npm ci
npm run typecheck
npm test
```

## 运行可选 Java 服务

安装 Java 21 和 Maven 3.9，在仓库根目录执行以下命令。

```powershell
mvn -f backend/pom.xml verify
java -jar backend/target/jaybox-api-1.0.0.jar
```

默认开发配置监听 `127.0.0.1:8080`，使用 H2 内存库，退出后清除演示数据。可打开 [Knife4j](http://127.0.0.1:8080/doc.html) 或 [OpenAPI JSON](http://127.0.0.1:8080/v3/api-docs)。生产环境使用 MySQL 8，详见 [API 文档](docs/API.md) 和 [初始化 SQL](database/init.sql)。

小程序默认使用微信本地存储。需要本机联调时，可在开发代码中显式调用 `localBackend(true)` 并按开发者工具规则启用回环地址请求。自动云同步未接入。

## 接手开发

先在 Java 服务关闭时编译并走通三项游戏，再运行前端检查和 Maven 验证。涉及页面和微信能力的改动，在模拟器复测相关流程。涉及牌规或存档的改动，按开发约定核对数据库种子与旧数据兼容。[开发约定](AGENTS.md) · [测试报告](docs/TEST_REPORT.md)

| 任务 | 代码入口 |
| --- | --- |
| 查页面与导航 | [页面目录](frontend/miniprogram/pages) · [路由配置](frontend/miniprogram/app.json) |
| 改游戏规则或算法 | [游戏引擎](frontend/miniprogram/games) · [前端测试](frontend/tests) |
| 查本地存档和可选联调 | [数据服务目录](frontend/miniprogram/services) · [技术架构](docs/ARCHITECTURE.md) |
| 改 Java 接口与数据库 | [后端源码](backend/src/main) · [后端测试](backend/src/test) · [初始化 SQL](database/init.sql) · [API 文档](docs/API.md) |

## 项目文档

- [需求与验收](docs/REQUIREMENTS.md)
- [技术架构](docs/ARCHITECTURE.md)
- [设计语言与界面规范](docs/DESIGN.md) · 品牌字标、颜色、字号和各页面设计方向
- [小姐牌规则调研](docs/PARTY_CARD_RESEARCH.md)
- [测试报告](docs/TEST_REPORT.md)
- [本地体验和发布准备](docs/RELEASE.md)
- [开发约定](AGENTS.md) · AI agent 的工作范围、代码修改与验证规范

## 本地目录

- `frontend/` 是微信开发者工具导入目录，`backend/` 是可选 Java 服务。
- `archive/` 保存前期小游戏原型、旧微信工具报告和 JVM 崩溃日志，已排除在 Git 之外。
- `frontend/node_modules/`、`frontend/.test-build/` 和 `backend/target/` 分别由依赖安装、前端测试和 Maven 构建生成。微信的私有配置仅供本机使用。

游戏进度留在当前微信设备，清除缓存或换机后需重新开始。真机传感器、音频、相册和分享仍待设备验证。交接工程前核对项目配置里的 AppID，并由接手人使用自己获授权的调试身份。发布评估及授权条件见 [本地体验和发布准备](docs/RELEASE.md)。
