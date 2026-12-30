# 技术架构

```mermaid
flowchart LR
  UI[原生小程序页面] --> Core[纯 TypeScript 游戏引擎]
  UI --> Local[本地数据服务]
  Local --> WX[微信 Storage]
  Dev[独立开发调用] --> Adapter[可选 REST 适配器]
  Adapter --> API[Spring Boot Controller]
  API --> Service[业务 Service]
  Service --> Mapper[MyBatis-Plus Mapper]
  Mapper --> DB[(MySQL 8 或本地 H2)]
```

页面负责组件、触控、计时、动画和生命周期。引擎负责规则，随机源默认使用 Math.random，测试只在引擎层注入确定性随机源。微信本地存储按版本命名，读取时按数据结构校验，对局格式损坏时回到初始状态。运行中的扫雷在离开页面或小程序退到后台时保存并暂停，计时仅累加活动时间。

扫雷首次翻开时布雷，优先保护点击格及其邻域；极高密度时降为只保护点击格。空白展开使用迭代队列。手机上以固定尺寸格子和双轴滚动展示大棋盘。骰子先在内存中得到随机结果，动画只控制呈现，开盖或盖回不调用随机函数。牌堆只在开局洗牌，使用已抽数量作为游标，跳过标记归入历史，下次打开保持原顺序。

## 本地数据与兼容

| 键名（统一前缀 `jaybox:v1:`） | 内容与恢复方式 |
| --- | --- |
| `preferences` | 全局外观、音效和触感。首次使用跟随系统、音效关闭、触感开启。 |
| `mines.session`、`mines.best.{行数}x{列数}.{雷数}` | 当前扫雷棋盘和按配置保存的最快用时。正在进行的棋盘恢复时进入暂停。 |
| `dice-settings`、`dice-cup-texture` | 保存骰子数量、公开或盖盅、摇晃开关和配色。掷骰结果存在页面内存。贴图文件保存在微信应用本地目录，文件不可用时显示默认骰盅。 |
| `party-session` | 保存洗好的牌堆、抽牌游标、跳过记录和牌的留用状态。旧牌局缺少留用字段时视为空，原牌序、游标和跳过记录继续有效。 |
| `party-rule-overrides` | 保存用户改过的点数规则，其余点数跟随内置默认值。首次读取旧版 `party-rules` 时，保留用户改动并过滤与已知旧默认完全相同的条目。 |

游戏页面通过 [本地存储服务](../frontend/miniprogram/services/local.ts) 读写。微信写入失败时，当前运行期间可继续从内存读取，并提示本次进度无法持久保存。骰盅图片由独立服务管理。[骰盅贴图服务](../frontend/miniprogram/services/dice-texture.ts)

## Java 服务与联调

后端按 Controller / Service / Mapper / Entity / DTO / VO 分层。配置和卡牌规则可作为未来数据源。本地演示使用固定测试身份，绑定回环地址。生产配置关闭玩家写入与私有读取接口，正式接入前须设计并实现服务端认证。

可选适配器默认关闭，显式启用后请求本机回环地址。现有游戏页面直接使用本地数据，Java 演示数据与微信进度分别保存。内置牌规从前端 TypeScript 和 SQL 种子分别载入，改动时同步两处。SQL 的玩家自定义规则独立于内置规则保存。[REST 适配器](../frontend/miniprogram/services/backend.ts) · [前端牌规](../frontend/miniprogram/games/cards.ts) · [初始化 SQL](../database/init.sql) · [API 文档](API.md)
