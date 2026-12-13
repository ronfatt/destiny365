# DESTINY 365 | 命运365

每一天，遇见不同的自己。
Every Day, Discover a Different You.

这是面向产品验证的可运行全栈 Demo。本地无密钥时使用编辑稿。部署配置模型后开启每日解读，会员仍为模拟收费。所有解读仅供传统文化体验与自我反思。请用测试资料，避免在共享设备上保存隐私。

## 本地运行

使用 Node.js 24.x 和 npm，项目包含锁文件。在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

打开 http://localhost:3000 。无需环境变量，首次访问会创建 demo.sqlite 和 HttpOnly 游客会话。生产构建可通过下列命令在本机验证。

```sh
npm test
npm run build
npm start
```

另开终端执行 `npm run integration`。通过 CHROME_PATH 指定 Chromium 路径，默认 /usr/bin/chromium。TEST_URL 可覆盖本机地址。仅在隔离测试实例运行，此测试会创建游客数据。npm test 的编辑测试使用临时 SQLite 并拒绝已设置 SUPABASE_URL 的环境。

## 生肖 Web App

- 首页点选任何生肖即可阅读白话分析、今日提醒及年度工作、金钱、感情、生活建议。可以直接打开 `/?sign=goat`，收藏生肖或返回列表。仅浏览不会覆盖已有的个人档案。
- 不确定生肖时点「查生肖」。公历生日通过 POST 提交，仅用于按春节分界查询生肖，查询接口不写入数据库。
- 「设为我的生肖」会记住选择。已有出生日期的档案按生日自动确定生肖。可从「我的」编辑资料、看个人解读、管理通知或打开更多体验。个人解读可打印为 PDF。
- 日历跟随正在查看的生肖，也能独立切换。日记默认不发给 AI，可导出和逐条删除。游客会话丢失后无法重新关联。切换账号不会合并游客记录。
- `lib/reading.ts` 保存十二组原创生活场景。访客使用生肖、日期与已发布编辑稿，个人解读按可用的生日资料、关注主题及当日互动补充建议。内容是编辑规则生成的文化体验，未输入资料的部分不会补算。AI 对话单独授权，默认使用本地反思练习。

## 服务端与配置

复制 .env.example 为 .env.local，按需填写。不要把服务端密钥写入 NEXT_PUBLIC_ 变量或上传 Git。所有未配置的管理角色都拒绝登录。

| 位置 | 说明 |
| --- | --- |
| /admin | 按角色设置 D365_SUPER_ADMIN、D365_ADMIN、D365_EDITOR、D365_REVIEWER。各使用独立随机密钥，长度至少 24，建议本地执行 openssl rand -hex 32 生成。重启后使用对应值登录。管理角色密钥只适合封闭测试。 |
| 内容审核 | Editor 保存或提审，Reviewer 审核、排程、发布及撤回，Admin 可另改价与管理媒体，Super Admin 可另管理模型。修改已发布稿件会暂时退回基础规则内容。审计记录角色和密钥指纹，不保存原密钥。 |
| Supabase | 创建独立测试项目，在 SQL 编辑器按顺序运行 supabase/migrations。设置两项 SUPABASE_URL 为相同项目地址，服务端使用 SUPABASE_SERVICE_ROLE_KEY，前端仅使用 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY。邮箱模板需包含 {{ .Token }}。访问身份由服务端 auth.getUser 验证。 |
| 数据层 | 不配置连接时使用 Node 内置 SQLite。Supabase 模式实际读写 public.app_sessions，通过 revision 实现乐观锁。冲突会提示刷新。destiny 下 49 张按业务拆分的表是后续迁移目标，尚未双写。Vercel 缺少持久库时仅使用临时目录，可能丢失或分叉，禁止用于实际运营。 |
| 短剧 | MEDIA_ORIGIN 使用已核准的 HTTPS 源，例如 Supabase 项目 origin。002_media.sql 创建公开 drama 桶，上传即可能被持链接者访问。后台为管理员生成一次性路径的签名上传授权。只上传可公开的 MP4、VTT，注意项目文件大小上限和跨域设置。无成片时显示 52 周排程与概要。 |
| OpenAI | 填入 OPENAI_API_KEY，按账号权限设置支持 Responses 结构化输出的 OPENAI_MODEL。只允许官方地址。超级管理员可核对模型访问权限、设置调用次数和输出长度或停用。连接测试只检查模型元数据。轮换密钥需更新部署环境后重启。AI 可能犯错，正式发布前需扩充安全评测和人工审核。 |
| 定时任务 | 配置强随机 CRON_SECRET。GET /api/cron 校验 Bearer 凭证。vercel.json 每小时触发，托管计划需支持对应频率。幂等补齐含当天的 7 天草稿、发布到期审核稿、检查推送。运营日界为 Asia/Kuala_Lumpur。 |
| 通知 | 使用 web-push 生成 VAPID 密钥对，设置 NEXT_PUBLIC_VAPID_KEY、VAPID_PRIVATE_KEY 和 VAPID_SUBJECT（运维邮箱的 mailto 地址）。依赖 HTTPS、浏览器授权和定时任务。当前每个身份一种提醒，每日最多一次，按订阅时的时区执行。 |
| 部署 | Git 仓库根目录即 Next.js 项目根目录。Vercel Preview 与 Production 分开配置上述变量、数据库及 SITE_URL，选择 Node 24。项目仓库为 [ronfatt/destiny365](https://github.com/ronfatt/destiny365)。真实支付默认关闭。 |

## 每日生肖专栏

1. 在 Supabase 运行 000_session_store.sql（已有 app_sessions 可沿用）与 003_provider_reservation.sql（服务端额度检查）。配置服务端连接、OPENAI_API_KEY、OPENAI_MODEL 和 CRON_SECRET 后重新部署。模型须支持 Responses API 结构化输出。密钥只存于服务端，勿使用 NEXT_PUBLIC_ 前缀。生产环境需要持久数据库，避免多实例重复计费。
2. 运营时区为吉隆坡。每小时执行已认证的 /api/cron，20:00 至 23:00 准备次日文章，零点起按到期时间发布并补齐当天缺稿。生产首页有缺稿时也可在响应后尝试补齐，两次尝试至少相隔一分钟。浏览者无需等待，首批生成期间会看到编辑稿。已有内容不随刷新重写。托管服务触发时间可能略有延迟。
3. lib/daily.ts 每批最多 2 个生肖，默认输出上限下正常一天请求 6 次，重试另计。生成使用日期、星期、节气、生肖、各领域选题和最近七天的公开文章摘要。不会提供用户或聊天资料。每个生肖每天最多尝试 3 次。多个任务通过数据库版本和短期租约互斥。无密钥、额度耗尽或输出未通过检查时保留已有内容，否则回退至编辑版。整体运势、事业、财运、感情与健康各有建议，按日期和生肖展示。用户可每天自选一项行动并在日记回看最近七天。进入生产前请为 OpenAI 项目设置用量提醒。
4. /admin 的「每日内容」可查看文章数、请求数、已返回的 token 用量和执行状态。Admin 和 Super Admin 可手动补齐。质量合格后自动发布或排程，可编辑或撤回。自动任务不替换人工草稿、提审稿或已发布稿。AI 正文在生肖页明确标注，年度建议仍为独立编辑内容。去重基于标题、开头和字符三元组，不能保证语义永不重复。调用上限与私人对话共享。
5. 单机测试使用 npm test（包含隔离的模拟生成测试）。自行托管时须用调度服务每小时以 Bearer CRON_SECRET 请求 /api/cron。切勿把定时任务密钥写进前端、URL 或日志。

## 规则及来源

- lib/engines.ts 采用 lunar-typescript 1.8.8 与 iztro 2.6.5（均为 MIT）。检查了 npm 发布信息、库接口及官方说明。公历/农历对照按库历表，生肖按农历年，八字按立春与节令分界，日柱可切换 0 或 23 点，紫微使用独立默认规则。IANA 民用时间由 Temporal 处理，遇到重复或不存在的当地时刻要求重新确认。节令取上海时区转换，日历按日期中午取值。未校验所有历史边界、真太阳时和流派差异。只对准确时刻、传统性别已给出且出生偏移 +08:00 的档案展示大运。未推断喜用神。
- lib/content.ts 的 yearData 是第一期配置。其他年份可继续计算日期、个人数字和日常内容，下一年度编辑主题及剧集需要另行编审。丁未年度资料来自需求简报，地泽临按编辑象征卦标示，未主张为推算出的值年卦。生肖关系仅作分组，两支不自动成局。
- lib/zhou.json 收录公版《周易》经文、彖、象及爻辞，据[维基文库《周易》](https://zh.wikisource.org/wiki/周易)各卦页面提取并整理，保留部分异文。整理文本按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 标记，各页历史列明贡献者。行动参考为本项目简释，发布前需要人工校勘。
- 塔罗采用 RWS 编号与原创几何示意图。首页与十二生肖肖像为本项目生成，非外部角色素材。Cinzel、Noto Serif SC 通过 Fontsource 本地加载。
- 参考 [Next.js 安装文档](https://nextjs.org/docs/app/getting-started/installation)、[lunar-typescript](https://github.com/6tail/lunar-typescript)、[iztro](https://docs.iztro.com/)、[Supabase Data API 安全](https://supabase.com/docs/guides/api/securing-your-api)。

## 上线前缺口

本地测试见 tests 和 lib/engines.test.ts。数据库测试在 PGlite 中模拟角色和 auth.users，验证第一份迁移与访问拒绝。本地模拟测试不需要访问真实 API。原需求在第 26 节 membersh 处截断。

1. 隐私与运维。当前游客记录按 Cookie 隔离，应用层未加密日记与出生资料。需改为生产身份与细粒度授权、分表持久化、加密、账号导出和擦除、密钥轮换、备份与恢复演练。角色共享密钥应替换为实名管理员及多因素认证。
2. 内容与增长。年度及五领域采用初版编辑素材，每日练习按地支规则索引。尚需逐月独立长文、五维综合个人报告、时间边界金标、语义重复评估、周月年度复盘、完整角色奖励、独立角色动画音效与全量图鉴。首页为部分双语，未全站本地化。
3. 商业与安全。沙盒仅模拟订阅期限、收据记录和退款。无真实支付、签名回调或自动续订。高级牌阵与对话次数由服务端验证，排盘报告在 Demo 中开放。XP 去重按日、周、月完成，自报任务没有自动核验线下行为。上线前须完善反滥用、API 成本硬限额、提示注入与高风险内容防控。
4. 分发与后台。需完善独立后台模块、真实运营指标、队列重试、成片上传联调、HLS、连续播放、播放历史、完整离线能力和多设备推送。当前推送采用先登记后发送避免重复，网络错误可能漏发。AI 缺少多供应商回退与完整会话管理。未进行真实设备测试、外部渗透测试或生产压测。

## 羊大师试玩

进入 /?sign=goat。选择主题或直接打字。初始问题由 lib/guide.ts 引导，开放式回答由 /api 的 mentor 操作交给 lib/mentor.ts，复用服务端 OpenAI 设置、限额与安全检查。免费会话每天 10 次、测试会员 30 次，另受站点共享额度限制。无密钥、未授权、限额或服务异常时有明确的本地体验提示。本地分支只能回应预设主题。

羊大师只发送本次问题、最近八轮对话和公开年度解读给 OpenAI，使用 store:false。服务端保存使用量，不将对话写入个人档案。保存键只在当前浏览器保存一份明文副本，会覆盖之前记录。共用设备请勿保存，可从对话记录里删除。朗读使用浏览器语音合成，声音和可用性取决于设备。角色是原创插画和 CSS 动效。含脚本的测试请使用无密钥、隔离的本地数据库。启动生产构建后运行 npm run integration 和 node tests/master.mjs。

## 羊大师语音

正式站在用户点「听他说」之后才请求合成。服务端只发送羊大师的回复，不附带聊天历史。回复有可能提到用户刚分享的细节。合成语音属于 AI 声音。关闭语音或取消 AI 授权会停止播放。Web Audio 用解码后的音量和频谱驱动下颌及嘴型，浏览器朗读只提供近似同步。

- 在 Vercel 的项目环境变量里同时配置 ELEVENLABS_API_KEY 和 ELEVENLABS_VOICE_ID，再部署。选择有使用授权、普通话自然的成熟男声。默认使用 eleven_multilingual_v2。密钥须有文字转语音权限。只配置密钥不会启用 ElevenLabs。
- 未配置 ElevenLabs 时，启用的 OpenAI 服务使用 OPENAI_TTS_MODEL 与 OPENAI_TTS_VOICE，默认 gpt-4o-mini-tts 和 cedar。[OpenAI 语音文档](https://developers.openai.com/api/docs/guides/text-to-speech/) 目前标示该模型预定于 2027 年 1 月 6 日停止服务，请提前配置 ElevenLabs 或迁移接口。云端失败时只尝试设备语音。
- 服务器只允许内置台词和 24 小时内签发的 AI 回复合成。跨日保存的旧回复可能仅能用设备朗读。VOICE_SIGNING_SECRET 可选，未设置时使用服务端提供商密钥签名。非共享的对话语音只在当前页面暂存。每天每个浏览会话最多 24 次未缓存请求，站点默认每天最多 20000 个合成字符，可配置 VOICE_DAILY_CHARACTERS。供应商按实际用量收费，与用户会员功能分开。
- 测试运行 node --import tsx tests/speech.mjs 验证请求格式，node tests/voice.mjs 使用本地合成音频检查浏览器里的停顿、重播、静音和表情。
