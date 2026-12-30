# JayBox 开发约定

- 在 frontend 维护原生小程序 TypeScript、WXML 和 WXSS。微信工具导入 frontend。
- 纯游戏规则放在 miniprogram/games 并由 Node 测试。页面只处理交互、显示及生命周期。
- 玩法、本地存档和设置都必须可离线使用。修改存储格式时提供明确的兼容或降级逻辑。
- 修改默认牌规时，同步 `frontend/miniprogram/games/cards.ts`、`database/init.sql` 的内置规则和 `docs/PARTY_CARD_RESEARCH.md`。检查 13 个点数的标题和说明是否一致，并验证旧默认值迁移和用户自定义保留。
- 后端使用 Java 21 和 Maven。开发环境的测试身份和 H2 仅供本地演示。生产配置不得采信客户端测试身份。
- 在 `frontend` 运行 `npm run typecheck` 和 `npm test`，在仓库根目录运行 `mvn -f backend/pom.xml verify`。涉及布局、生命周期或微信 API 时另外验证微信模拟器。维护 `docs/TEST_REPORT.md` 时区分本次实测、历史实测和待验证项。
- 本地配置、微信私有配置、密钥、数据库凭据及用户数据均不入库。发布权限和类目要求见 docs/RELEASE.md。
