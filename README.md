[![CC BY-ND 4.0](https://licensebuttons.net/l/by-nd/4.0/88x31.png)](https://creativecommons.org/licenses/by-nd/4.0/deed.en)

# 虚拟手机号生成器系统

基于 Python Flask 的单体 Web 应用：后端 `server.py` 提供全部页面路由与 JSON API，业务数据以 Fernet 加密文件形式保存在项目 `data/` 目录，不依赖 MySQL/Redis 等外部数据库；前端为 `public/` 下的静态页面，另有独立游戏中心 `GAME/`、网页管理后台 `public/admin.html` 和命令行管理工具 `admin.py`。

系统围绕“虚拟手机号 + 积分经济”展开，包含：账号体系与多设备登录控制、身份认证、手机号生成与授权码、积分与签到、积分商城、卡密体系、通行卡密、刮刮乐、理财钱包与 NAV 基金、瓜分池、优惠券、订单退款与风控、邮箱系统、智能客服、游戏中心、音乐点歌台及管理后台。

## 功能总览

| 模块 | 相关页面 / 接口 | 说明 |
| --- | --- | --- |
| 账号与登录 | `/login.html`、`/api/login`、`/api/register` | 用户名 + 密码登录，邮箱验证码校验注册/改密/注销 |
| 会话与单点登录 | 全局 | Flask Session（HttpOnly、SameSite=Lax、3 小时有效）叠加登录令牌，同一账号在其他设备登录后旧会话失效 |
| 身份认证 | `/identity_verification.html` | 手动填写真实姓名/身份证号/性别，或从系统身份证库存快速认证；校验格式、性别、年龄（10–80 岁）；每个身份证号只能认证一次 |
| 认证奖励 | 认证接口 | 认证成功发放 **88.88 积分 + 1 张刮刮乐卡密**（直接入库，不占用商城当日购买次数） |
| 手机号生成 | `/index.html`、`/api/generate-phone`、`/api/verify-authcode` | 生成虚拟手机号与授权码，记录绑定关系；未认证用户不可使用，账号可被限制该功能 |
| 积分系统 | 全局 | 积分记录、每日获取上限 14 分（0 点重置）、加成卡、系统积分池、积分罚款 |
| 签到 | 主控台、`/api/attendance*`、`admin.py` | 每日签到获积分；累计/连续两轨里程碑按 30 天一轮循环发放奖励（积分/高级积分卡密/高级加成卡/刮刮乐），卡密奖励经邮箱领取；补签卡可按日期补签并实时预览补签后的累计/连续天数 |
| 积分商城 | `/mall.html`、`/api/buy-*-code`、`/api/price-info` | 8 类商品，动态溢价、新用户 24 小时 8 折、凌晨福利时段 6 折、背包上限 20 张卡密 |
| 卡密体系 | 商城、邮箱、`/api/use-*-code`、`/api/recycle-code` | 普通/高级/特殊积分卡密、补签卡、赌神卡、盲盒卡、高级加成卡；有效期按类型区分（积分卡/盲盒卡/加成卡 48 小时、赌神卡 24 小时、补签卡自领取起 1 小时），回收价为原价 10% |
| 通行卡密 | `/gateway.html`、`/api/gateway/*` | 小时/天/周/永久四种时长，每日限量库存（600/250/25/8），同一时间仅一张有效；商城以通行卡密作为访问凭证核验 |
| 刮刮乐 | `/scratch.html`、`/api/scratch/*` | 888 积分/张、单日限购 1 张、20 格、头奖 88888；刮满 20 格后需**彩票条码核验**才入账，已使用卡密 8 小时后自动删除 |
| 理财钱包 | `/fund.html`、`/api/fund/*` | 余额随时存取，日利率按日期种子在 `FUND_MIN_RATE`~`FUND_MAX_RATE` 间生成，收益记录可查 |
| NAV 基金 | `/fund.html`、`/api/fund/nav/*` | 净值 50–300、单日最大跨度 25、约 2 分钟更新，含利好/利差/利空事件与清算损失 |
| 瓜分池 / 新手池 | `/pool.html`、`/api/pool/*` | 奖池基数 10000–50000、每日按系数增长，领取有 24 小时冷却 |
| 优惠券 | 玩家中心、`/api/coupons/*` | 满减券、无门槛券、指定商品券，同一订单只能用一种，每人上限 12 张 |
| 订单与退款 | `/pay.html`、`/refund.html`、`/api/order/*`、`/api/refund/verify-*` | 下单、支付、退款申请与风控审查，退款金额进入理财账户 |
| 风控 | 全局、`/api/order/<id>/refund-check` | 0–100 评分，注册天数、签到、认证、限制记录、退款频率、操作时段、金额占比等因子；≥55 分自动拒绝 |
| 邮箱系统 | `/mail.html` | 站内邮件收发、附件、已读回执，卡密与奖励邮件投递 |
| 智能客服 | `/customer_service.html`、`/api/customer-service/*` | 本地知识库 `knowledge_base.json` + Cloudflare Workers AI 问答 |
| 公告 / 反馈 | 主控台、`/feedback.html` | 管理员公告推送、用户意见反馈 |
| 玩家中心 | `/player_center.html` | 积分、卡密、订单、优惠券、认证状态等聚合信息 |
| 游戏中心 | `/GAME/`、`game.py` | 游戏大厅、道具市场、会员、任务、赛季、收藏与详情页；会员等级与 G 币逻辑 |
| 音乐点歌台 | `/nebula_music.html`、`/api/music/*` | 代理本地 `go-music-api`，提供搜索、播放地址、歌单、歌词 |
| 日历 / 其他工具 | `/calendar.html` | 日期与活动展示等辅助页面 |
| 管理后台 | `/admin`、`admin.py` | 网页端管理面板 + 35 项命令行管理功能 |

## 技术架构

### 核心技术栈

| 层级 | 使用技术 | 用途 |
| --- | --- | --- |
| 运行环境 | Python 3.9+ | 服务器与业务逻辑 |
| Web 框架 | Flask 2.3.3 | 页面路由、JSON API、会话 |
| 跨域 | Flask-CORS | 允许来源配置与凭据 |
| 密码哈希 | Flask-Bcrypt / bcrypt | 用户与管理员密码 |
| 限流 | Flask-Limiter | 全局与分接口频率限制 |
| 数据加密 | Cryptography（Fernet + PBKDF2-HMAC-SHA256） | 加密 `data/` 下的业务数据文件 |
| 文件锁 | filelock | 多线程写入时的文件锁 |
| HTTP 客户端 | Requests | 外部 AI、天气、资讯、搜索、音乐服务 |
| 解析 | BeautifulSoup4、lxml、readability-lxml | 网页正文与搜索结果解析 |
| 邮件 | smtplib + SSL/STARTTLS + email-validator | 验证码、通知、反馈邮件 |
| 图片处理 | Pillow | 头像等图片处理 |
| 并发 | threading、ThreadPoolExecutor、定时任务调度器 | 异步邮件、后台清理、数据落盘 |
| 前端 | 原生 HTML / CSS / JavaScript | 无框架静态页面 |
| 传输安全 | Python ssl + OpenSSL 证书 | HTTPS 启动 |

### 数据存储说明

`server.py` 通过自定义加密存储层把每类业务数据序列化为 JSON、加密后写入 `data/*.enc`，并配合内存缓存、线程锁与定时落盘（`task_scheduler`）。`data/id_cards_used.json` 等少量文件为明文 JSON。首次运行会自动创建 `data/fernet_salt.bin` 盐文件，密钥派生依赖该文件与 `ENCRYPTION_KEY`，二者丢失将导致旧数据无法解密。

## 项目结构

```text
项目根目录/
├── server.py              Flask 主服务（路由、API、会话、限流、数据存储、外部服务代理）
├── game.py                游戏中心业务逻辑（会员、任务、赛季、福利时段、G 币）
├── email_service.py       SMTP 邮件、验证码生成校验、发送限制
├── admin.py               命令行管理工具（35 项功能）
├── knowledge_base.json    智能客服本地知识库
├── requirements.txt       Python 依赖
├── region.json            地区数据
├── .env                   环境变量（不要提交到公开仓库）
├── ssl/
│   ├── cert.pem
│   └── key.pem
├── data/                  加密业务数据与盐文件（运行时生成）
├── logs/                  运行日志
├── public/                静态页面、样式与前端脚本
├── GAME/                  游戏中心静态页面
└── __pycache__/
```

## 快速开始

### 1. 安装依赖

```bash
pip install -r requirements.txt
```

### 2. 配置环境变量

在项目根目录创建 `.env`，`server.py`、`email_service.py`、`admin.py` 启动时都会通过 `python-dotenv` 自动加载。

```dotenv
SECRET_KEY=your-secret-key-here
TOKEN_SECRET=your-token-secret-here
ENCRYPTION_KEY=your-fernet-key-here

ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=your-bcrypt-hash-here

CORS_ALLOWED_ORIGINS=https://your-domain.com
SITE_BASE_URL=https://your-domain.com:3000
SITE_PORT=3000
SITE_SCHEME=https

FEEDBACK_EMAIL=your-email@example.com
FEEDBACK_EMAIL_PASSWORD=your-email-password
FEEDBACK_SMTP_SERVER=smtp.163.com
FEEDBACK_SMTP_PORT=465
SMTP_USE_SSL=True
VERIFICATION_CODE_EXPIRE_SECONDS=300
VERIFICATION_CODE_LENGTH=6

CLOUDFLARE_ACCOUNT_ID=your-account-id
CLOUDFLARE_API_TOKEN=your-api-token

```

### 3. 环境变量清单

| 变量 | 是否必需 | 默认值 / 行为 | 用途 |
| --- | --- | --- | --- |
| `SECRET_KEY` | 必需 | 缺失直接抛错退出 | Flask 会话签名 |
| `TOKEN_SECRET` | 必需 | 缺失直接抛错退出 | 下载/分享等签名令牌 |
| `ENCRYPTION_KEY` | 必需 | 缺失直接抛错退出 | 数据文件加密（与 `data/fernet_salt.bin` 共同派生密钥） |
| `ADMIN_USERNAME` | 可选 | `admin` | 网页后台用户名 |
| `ADMIN_PASSWORD_HASH` | 可选 | 未设置时使用默认账号 `admin` / `changeme123` 并打印警告 | 网页后台密码（bcrypt 哈希） |
| `CORS_ALLOWED_ORIGINS` | 可选 | 空（逗号分隔多来源） | 跨域白名单 |
| `SITE_BASE_URL` | 可选 | 按 `SITE_SCHEME`/`SITE_PORT` 拼接 | 站点绝对地址（邮件链接、回调） |
| `SITE_PORT` | 可选 | `3000` | 站点端口 |
| `SITE_SCHEME` | 可选 | `https` | 站点协议 |
| `FEEDBACK_EMAIL` / `FEEDBACK_EMAIL_PASSWORD` | 收发邮件时必需 | 空 | SMTP 账号与授权码 |
| `FEEDBACK_SMTP_SERVER` | 可选 | `smtp.163.com` | SMTP 服务器 |
| `FEEDBACK_SMTP_PORT` | 可选 | `465` | SMTP 端口 |
| `SMTP_USE_SSL` | 可选 | `True` | SSL 或 STARTTLS |
| `VERIFICATION_CODE_EXPIRE_SECONDS` | 可选 | `300` | 验证码有效期 |
| `VERIFICATION_CODE_LENGTH` | 可选 | `6` | 验证码长度 |
| `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` | 可选 | 未配置时 AI 调用返回空、回退本地知识库 | 智能客服 |

> `admin.py` 中 `ENCRYPTION_KEY` 未设置时会回退到内置默认值并打印警告，生产环境务必与 `server.py` 使用同一真实密钥，否则无法解密数据。

### 4. 生成密钥与管理员密码

```bash
python -c "import secrets; print(secrets.token_hex(32))"
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
python -c 'import bcrypt; print(bcrypt.hashpw("your_password".encode(), bcrypt.gensalt()).decode())'
```

### 5. 配置 HTTPS 证书

`server.py` 启动时读取 `ssl/cert.pem` 与 `ssl/key.pem`，缺失会提示并退出：

```bash
mkdir -p ssl
openssl req -x509 -newkey rsa:4096 -nodes -out ssl/cert.pem -keyout ssl/key.pem -days 365
```

### 6. 启动主服务

```bash
python server.py
```

- 监听：`0.0.0.0:3000`，HTTPS，`debug=False`
- 访问：`https://服务器IP:3000`
- 后台入口：`https://服务器IP:3000/admin`，登录接口 `/api/admin/login`

`server.py` 启动时会注册定时任务：每分钟清理过期数据、燃烧超额系统积分；每小时结算瓜分池；关闭进程时（Ctrl+C / SIGTERM）会落盘全部内存数据。

### 7. 命令行管理工具

```bash
python admin.py
```

与 Web 服务共用 `data/` 与 `ENCRYPTION_KEY`，提供 35 项功能：用户增删改查、积分与认证修改、签到补偿、理财基金、系统积分池、优惠券、CDK 礼包、邮件附件、通行证卡密、卡密管理、统计监控、风控、备份恢复、批量操作、订单审查、反馈、公告、NAV 基金、加成、瓜分池、支付密码、卡密限制、验证码、签到令牌、身份证库存、IP 日志、登录限制检查、强制退款等。

> 建议在服务停止或低峰期使用 `admin.py`，避免与在线进程同时写入同一数据文件。

## 页面与接口概览

### 前端页面（`public/`）

| 页面 | 说明 |
| --- | --- |
| `index.html` | 主控台：手机号生成、积分概览、签到、公告 |
| `login.html` | 登录 / 注册 / 找回密码 |
| `identity_verification.html` | 身份认证（手动 / 快速） |
| `mall.html` | 积分商城与卡密背包 |
| `gateway.html` | 通行卡密购买与状态 |
| `pay.html` | 下单与支付 |
| `scratch.html` | 刮刮乐刮奖、条码核验、概率公示 |
| `fund.html` | 理财钱包与 NAV 基金 |
| `pool.html` | 积分瓜分池 / 新手池 |
| `refund.html` | 订单退款申请与风控结果 |
| `refund_verify.html` | 退款邮箱验证页 |
| `player_center.html` | 玩家中心（卡密、订单、优惠券、认证） |
| `mail.html` | 站内邮箱 |
| `customer_service.html` | 智能客服 |
| `calendar.html`、`feedback.html` | 日历与意见反馈 |
| `nebula_music.html` | 音乐点歌台 |
| `admin.html` | 网页管理后台 |
| `account_migrate_verify.html` | 账号迁移验证辅助页 |
| `GAME/*.html` | 游戏中心：大厅、详情、市场、会员、收藏、数据面板 |

### API 分组

`server.py` 共注册约 250 条路由，其中 `/api/*` 约 220 条，按业务域划分：

| 前缀 | 业务 |
| --- | --- |
| `/api/login`、`/api/register`、`/api/logout`、`/api/forgot-password*` | 账号、注册、找回密码 |
| `/api/send-verification-code`、`/api/email/*`、`/api/captcha/*` | 邮箱验证码与图形验证码 |
| `/api/verify_identity`、`/api/check_identity_status`、`/api/identity/*` | 身份认证与快速认证 |
| `/api/generate-phone`、`/api/verify-authcode`、`/api/get-records`、`/api/get-points` | 手机号、授权码、记录与积分 |
| `/api/attendance*`、`/api/claim-daily-bonus` | 签到、签到日历、每日奖励 |
| `/api/buy-*-code`、`/api/price-info`、`/api/order/*` | 商城下单、批量下单、支付、订单状态 |
| `/api/use-*-code`、`/api/recycle-code`、`/api/get-inventory`、`/api/cdk/exchange` | 卡密使用、回收、背包、CDK 兑换 |
| `/api/gateway/*` | 通行卡密状态、库存、下单 |
| `/api/scratch/odds`、`/api/scratch/start`、`/api/scratch/reveal`、`/api/scratch/settle`、`/api/scratch/verify` | 刮刮乐 |
| `/api/fund/*`、`/api/fund/nav/*` | 理财钱包与 NAV 基金 |
| `/api/pool/*`、`/api/newbie-pool/*` | 瓜分池与新手池 |
| `/api/coupons/list`、`/api/membership/*` | 优惠券与会员体系 |
| `/api/order/<id>/refund-check`、`refund-init`、`refund-status`、`/api/refund/verify-*` | 退款申请、风控、邮箱验证 |
| `/api/pay-password/*`、`/api/order/<id>/set-password`、`/api/check-pay-password` | 支付密码 |
| `/api/mail/*`、`/api/email/*` | 站内邮箱与邮箱绑定 |
| `/api/announcements`、`/api/feedback/*` | 公告与反馈 |
| `/api/customer-service/*`、`/api/weather/*` | 智能客服、搜索、资讯、天气、地震、IP 签名 |
| `/api/music/*` | 音乐代理（搜索、播放地址、歌词、歌单） |
| `/api/game/*`、`/api/gcoin/*` | 游戏中心与 G 币 |
| `/api/account/*`、`/api/account-migration/*` | 注销账号与账号迁移 |
| `/api/logs/*`、`/api/health-web`、`/api/csrf-token` | 前端日志、健康检查、CSRF 令牌 |
| `/api/admin/*` | 网页管理后台 |

## 核心业务规则

### 积分与签到

- 每日通过正常玩法获取的积分上限为 **14 分**，0 点重置；管理后台可调整用户积分并记录流水。
- 每日签到获得积分；累计签到与连续签到各有 5 档里程碑（3/7/15/28/30 天与 4/6/14/29/30 天），每 30 天进入下一周期循环发放，奖励在积分、高级积分卡密、高级加成卡、刮刮乐之间按权重随机，卡密奖励发送至邮箱、领取后 1 小时内有效；单账号每自然月最多通过签到获得 6 张刮刮乐。
- `/api/attendance/calendar` 提供签到日历（补签日期带 `is_makeup` 标记，日历页以“补”徽标和独立图例区分，里程碑预览按 30 天一轮的新规则渲染），`/api/attendance/milestones` 返回两轨里程碑进度与下一档剩余天数；补签卡 1 张补 1 个漏签日期，`/api/makeup/preview` 可在选择日期前预览补签后的累计/连续天数，补签会计入签到历史、日历与里程碑；管理后台另提供签到补偿与模拟签到。
- 新注册用户有 14 天保护期（`NEW_USER_PROTECT_DAYS`）：期间瓜分池基数加成 15%（`NEW_USER_BONUS_RATIO`），注册 24 小时内商城享受 8 折。
- 系统积分池超过阈值（`SYSTEM_POINTS_BURN_THRESHOLD`）时，定时任务自动燃烧超额部分。

### 商城与价格

- 商品定义在 `public/mall.json`：普通积分卡密、高级积分卡密、特殊积分卡、补签卡、赌神积分卡、盲盒卡、高级加成卡、刮刮乐。
- 价格计算顺序：福利时段（00:00–01:30，6 折）→ 新用户 24 小时 8 折 → 有效积分溢价倍率。
- 溢价倍率按用户有效积分分档：≥50 万 1.90、≥30 万 1.70、≥20 万 1.48、≥10 万 1.35、≥5 万 1.20、<5 万 1.00。
- 背包同时最多持有 20 张卡密；回收价为原价 10%，管理员赠送的卡密不可回收。
- 卡密有效期按类型区分：普通/高级/特殊积分卡密、盲盒卡、高级加成卡 48 小时，赌神积分卡 24 小时，补签卡 1 小时；有效期自用户在邮箱领取时开始计时（此前按生成时间计时会导致领取后立即过期）；加成效果本身为使用后 5 分钟内生效。
- 限购：补签卡每月 5 次（购买与使用分别按月计数，次月 1 日自动重置），赌神卡每日 3 次，盲盒卡每日 5 次，刮刮乐每日 1 张。

### 通行卡密

- 类型：小时卡、天卡、周卡、永久卡；基础价 小时 6.6、周 288.8、永久 1888，天卡按当日剩余小时数 × 6.6 实时计价（剩余小时为 0 时不可购买）。
- 通行卡密订单不参与凌晨福利时段折扣（`apply_welfare=False`），仅叠加新用户 8 折与积分溢价倍率。
- 每日限量库存：小时 600、天 250、周 25、永久 8（`GATEWAY_STOCK_DAILY`）。
- 同一用户同一时间只能持有一张有效通行卡密，过期或使用后自动清理。

### 刮刮乐

- 售价 888 积分，单日限购 1 张，头奖 88888；中奖格数分布与单格奖金权重集中在 `SCRATCH_WIN_COUNT_TABLE`，概率公示接口与开奖共用该数据源。
- 每张票有 20 个覆盖格、一个中奖号码与一个 12 位彩票条码流水号。
- 刮满 20 格后进入“已刮完，待条码核验”状态，**不会自动入账**；必须调用 `/api/scratch/settle` 完成条码核验，奖金才计入理财钱包，重复提交返回幂等结果。
- 已核验（used）的卡密在 8 小时（`SCRATCH_USED_RETENTION_MS`）后由清理任务删除，期间不可在任何界面再次输入使用；未核验的已刮完票不会被清理。
- 条码核验页 `/scratch.html` 的“条码核验”入口可查询状态：未售出、已激活、已刮完待核验、已入账、已作废。

### 身份认证与奖励

- 手动认证校验姓名、18 位身份证号、性别与年龄（10–80 岁），并核对身份证号是否已被使用；快速认证从系统身份证库存自动分配。
- 认证成功奖励：**88.88 积分 + 1 张刮刮乐卡密**，直接写入用户背包，不占用刮刮乐当日购买次数，也不再发放优惠券。
- 该身份证号一经认证即标记为已使用，可在管理后台重置。

### 退款与风控

- 可退款条件：订单已支付、未退款、非刮刮乐商品，且订单卡密已从邮箱领取；同一订单仅能申请一次，已退款订单不可重复申请。
- 代码未对下单至今的时间做额外限制，退款是否放行由风控评分与上述状态校验决定。
- 卡密类退款：全部未使用 100%；全部已使用 **5%**（`USED_CARD_REFUND_RATIO`）；部分使用为“未使用部分 100% + 已使用部分 5%”。
- 通行卡密退款：小时卡 100%，天卡/周卡按剩余时间比例，永久卡 60%，已过期不可退。
- 风控评分 0–100，<55 分通过；因子含注册天数、签到天数、认证状态、账号限制历史、退款次数、操作时段、退款金额占比等。
- 退款金额 ≥100 分需邮箱验证：邮件链接 + 登录密码，验证通过后进入 30 秒冷静期，冷静期结束自动执行退款。
- 退款金额进入理财账户，可随时提取；管理后台可对异常订单强制退款。

### 理财与 NAV 基金

- 理财钱包余额与收益独立于主账户，每日利率按日期种子在 `FUND_MIN_RATE`~`FUND_MAX_RATE` 间生成，存取与收益均有流水记录。
- NAV 基金净值区间 50–300，单日最大跨度 25，最长保留 30 天历史；随机事件包括利好（必涨）、利差（必跌）、利空（跌至当日最低）；清盘/清算损失比例为 65%。

### 优惠券

- 类型：满减券、无门槛券、指定商品券；同一订单只能使用一种，优惠券有有效期。
- 每人最多持有 12 张，可由管理员发放、活动或系统概率触发。

## 外部服务与数据来源

| 功能 | 服务 / 来源 | 调用方式 | 备注 |
| --- | --- | --- | --- |
| 智能客服 | [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/) | `@cf/zai-org/glm-4.7-flash` | 未配置账号时回退本地知识库 |
| 天气 | [Open-Meteo Forecast](https://open-meteo.com/en/docs/forecast-api) | `api.open-meteo.com/v1/forecast` | 免费、无需 Key |
| 地理编码 | [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | `geocoding-api.open-meteo.com/v1/search` | 城市名转坐标 |
| 地震 | [USGS](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) | `summary/significant_month.geojson` | 近期显著地震 |
| 每日资讯 | [AA1 API](https://zj.v.api.aa1.cn/api/60s/) | `/api/60s/` | 每日简报 |
| IP 签名档 | [SZFX](https://api.szfx.top/) | `api.szfx.top/info-card/` | 生成 IP 信息图 |
| 网页搜索 | Bing、搜狗、360、DuckDuckGo、百度 | 服务端抓取并解析 HTML | 按上述顺序依次尝试，结果取决于各方页面结构 |
| 音乐 | [go-music-api](https://github.com/guohuiyuan/go-music-api) | 本地 `http://localhost:8080` | 独立服务，需自行启动 |

## 智能客服

1. 本地知识库为 `knowledge_base.json`，内容由项目自行维护。
2. 配置 Cloudflare 凭据后，服务器调用 Workers AI 结合知识库与搜索结果作答。
3. 未配置或请求失败时按代码中的回退逻辑返回本地答案。

## 邮件服务

`email_service.py` 使用 `smtplib`，支持 SSL 与 STARTTLS，验证码与发送限制数据加密保存在 `data/`（如 `verification_codes.enc`、`email_limits.enc`），发送任务通过线程池异步执行。配置项见上文环境变量表。

## 音乐点歌台

1. 从 [go-music-api Releases](https://github.com/guohuiyuan/go-music-api/releases) 获取对应平台程序，或安装 Go 1.25+ 后自行构建。
2. 启动并确认 `http://localhost:8080` 可访问。
3. 主服务通过 `/api/music/*`（含 `playlist/*`）代理搜索、播放地址、歌单与歌词；可用音源与播放能力取决于上游服务与各平台规则。

## 数据存储与安全机制

| 项目 | 当前实现 |
| --- | --- |
| 持久化位置 | 项目根目录 `data/` |
| 数据格式 | JSON 序列化后加密保存（`*.enc`） |
| 加密算法 | Fernet 对称加密，PBKDF2-HMAC-SHA256 派生密钥（迭代 100,000 次） |
| 密钥材料 | `ENCRYPTION_KEY` + `data/fernet_salt.bin` |
| 密码存储 | bcrypt 哈希 |
| 并发与缓存 | 内存缓存、线程锁、filelock 文件锁、定时落盘 |
| 限流 | Flask-Limiter（默认内存存储） |
| 会话 | Flask Session，HttpOnly、SameSite=Lax、3 小时 |
| 登录控制 | 登录令牌校验实现单点登录，异地登录踢出旧会话 |

## 部署注意事项

- `SECRET_KEY`、`TOKEN_SECRET`、`ENCRYPTION_KEY` 缺失会导致启动失败；三者及管理员密码、SMTP 凭据不得泄露或提交到仓库。
- `data/` 与 `data/fernet_salt.bin` 必须一并备份；丢失盐文件或更换 `ENCRYPTION_KEY` 将使旧数据无法解密。
- 当前限流使用 `memory://`，多进程/多实例部署时各进程限流状态不共享。
- 主服务使用 Flask `app.run()` 直接提供 HTTPS，公网大规模部署建议前置反向代理并配合 WSGI 服务器与证书续期。
- `admin.py` 与线上进程共用数据文件，建议停机使用，避免并发写入。
- 时区与时间判断依赖服务器本地时间（签到、福利时段、天卡剩余时间、退款 6 小时窗口），部署前请确认系统时区。

## 许可证

本项目 README 当前标示为 [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/deed.en)。代码文件及第三方依赖的许可证应分别以其原始许可证声明为准。
