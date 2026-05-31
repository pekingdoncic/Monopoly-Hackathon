# 谁是大富翁 Monopoly

竖版手机 Web App demo，包含冷启动用户信息收集、AI 股神 Agent 陪练、模拟投资实战和好友竞技玩法。

## 功能

- 冷启动：30 秒玩家建档，收集阶段、投资经验、资金配置偏好和导师偏好。
- 主页面：持仓概览、好友排行榜、多人收益率折线图、市场信息。
- 持仓详情：交易记录、买入/卖出/撤单、AI 复盘。
- 好友详情：操作次数、个人收益曲线、最近操作。
- 新闻事件：市场新闻与关联股票跳转。
- 选股票：股票信息卡片平铺。
- 个股交易：K 线图、买入/卖出模拟交易。
- 智囊团：悬浮像素智能体、形象切换、聊天问答。

## 技术栈

- 前端：`React + TypeScript + Vite`
- 后端：`Express + TypeScript`
- 样式：复古像素风 Cyberpunk Arcade UI

## 本地运行

```bash
npm install
npm run dev
```

打开：

```text
http://localhost:5174
```

后端 API 默认运行在：

```text
http://localhost:4174
```
