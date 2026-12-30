# JayBox REST API

微信小程序将游戏进度保存在设备上。以下接口供单独运行的开发工具调用。

## 启动与数据库

使用 Java 21 和 Maven。在仓库根目录执行以下命令构建、测试并启动本地服务。

```shell
mvn -f backend/pom.xml verify
java -jar backend/target/jaybox-api-1.0.0.jar
```

默认地址为 `http://127.0.0.1:8080`。开发环境的 [Knife4j](http://127.0.0.1:8080/doc.html)、[Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) 和 [OpenAPI JSON](http://127.0.0.1:8080/v3/api-docs) 可用于查看和调用接口。

启动后另开 PowerShell 窗口执行健康检查。预期 `code` 为 0，`data.status` 为 `UP`。

```powershell
Invoke-RestMethod 'http://127.0.0.1:8080/api/health'
```

| Spring Profile | 数据与身份 |
| --- | --- |
| `development`（默认） | 绑定回环地址。自动将三个游戏和 13 张点数牌的规则载入 H2 内存库。进程退出后清除本次记录和自定义规则。 |
| `test` | 独立的 H2 内存库。集成测试用 MockMvc 调用控制器，经真实 Mapper 访问该库。 |
| `production` | MySQL 8。公开健康检查、配置和默认牌规。关闭玩家记录、牌规写入和在线文档。 |

部署 MySQL 时，选择已创建的 `utf8mb4` 数据库，用有相应权限的维护账号执行 [初始化脚本](../database/init.sql)。在 mysql 命令行内可以使用 `source /absolute/path/to/database/init.sql`。脚本可重复执行，每次刷新内置牌规。玩家自定义牌规和游戏记录会保留。应用的生产运行账号只需查询公开目录所需的权限。设置以下环境变量后启动同一 JAR。

| 环境变量 | 值 |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `production` |
| `JAYBOX_DB_URL` | 由部署环境提供的 MySQL JDBC URL，带数据库名，如 `jdbc:mysql://db.example.internal:3306/jaybox` |
| `JAYBOX_DB_USER`、`JAYBOX_DB_PASSWORD` | 由部署环境注入运行账号及凭据 |
| `JAYBOX_BIND_ADDRESS` | 可选的监听地址，默认 `127.0.0.1` |

开发请求统一归入服务端固定的本地演示用户。微信本地进度与服务端演示数据独立保存。生产接口接入私人数据前，需要先实现服务端认证与授权。

## 接口约定

正文为 UTF-8 JSON，写入请求使用 `Content-Type: application/json`。下表描述成功响应的 `data` 字段。成功时 `code` 为 0，`message` 为 `ok`。

| 方法与路径 | 返回的 data | 可用环境 |
| --- | --- | --- |
| GET `/api/health` | `{"status":"UP"}`。用于检查服务进程。 | 全部 |
| GET `/api/configs` | `{"version":"1.0","games":["mines","dice","cards"]}` | 全部 |
| GET `/api/rules` | 13 项 `{rank,title,description}`，依次为 A、2 至 10、J、Q、K。开发与测试包含演示用户的修改，生产返回内置规则。 | 全部 |
| PUT `/api/rules/{rank}` | 更新后的 `{rank,title,description}`。重复写入同一内容只保留一项。 | 开发、测试 |
| POST `/api/records` | HTTP 201，返回 `{id,game,result,createdAt}`。时间为 UTC ISO 8601 字符串。 | 开发、测试 |
| GET `/api/records` | 记录数组，按自增 ID 倒序。可传 `game` 筛选及 `limit` 限制条数，默认 20，范围 1 至 100。 | 开发、测试 |

牌规写入示例，路径为 `/api/rules/A`。标题和说明均为必填，长度分别为 1 至 16、1 至 160 个 UTF-16 代码单元，内容需包含非空白字符。

```json
{"title":"小小邀请","description":"邀请一位朋友分享今天的趣事。"}
```

记录写入示例，路径为 `/api/records`。`game` 可取 `mines`、`dice`、`cards`，`result` 为必填文本，上限为 160 个 UTF-16 代码单元。

```json
{"game":"mines","result":"初级扫雷完成，用时 65 秒"}
```

创建成功的响应示例：

```json
{"code":0,"message":"ok","data":{"id":1,"game":"mines","result":"初级扫雷完成，用时 65 秒","createdAt":"2026-01-01T08:00:00Z"}}
```

接口使用 HTTP 状态码指示错误。JSON 解析失败、字段校验失败、无效点数或查询参数返回 400；路径不存在返回 404；请求方法或媒体类型不支持分别返回 405、415。服务端异常返回 500。错误响应中的 `code` 与 HTTP 状态一致。

```json
{"code":400,"message":"字段无效 result","data":null}
```

