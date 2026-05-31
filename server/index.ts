import express from 'express';
import cors from 'cors';

const app = express();
const port = 4174;

app.use(cors());
app.use(express.json());

type Point = { label: string; value: number };
type Candle = { day: string; open: number; close: number; high: number; low: number; volume: number };

const friends = [
  {
    id: 'neo',
    name: '霓虹阿北',
    avatar: '🕹️',
    rank: 1,
    roi: 18.8,
    operationCount: 14,
    risk: '均衡型',
    series: [0, 1.5, 4.2, 3.6, 7.1, 9.8, 11.2, 13.5, 18.8],
    operations: ['买入 星链电池', '卖出 银翼消费', '撤单 光锥科技', '加仓 量子传媒']
  },
  {
    id: 'mika',
    name: '价值小师妹',
    avatar: '👾',
    rank: 2,
    roi: 13.2,
    operationCount: 9,
    risk: '稳健型',
    series: [0, 0.8, 1.9, 2.7, 5.1, 6.9, 8.5, 10.4, 13.2],
    operations: ['定投 蓝芯医疗', '买入 赛博银行', '持有 天穹能源']
  },
  {
    id: 'bot',
    name: '趋势猎人',
    avatar: '🤖',
    rank: 3,
    roi: 8.7,
    operationCount: 21,
    risk: '进取型',
    series: [0, -1.4, 2.8, 1.7, 4.8, 3.9, 7.6, 6.4, 8.7],
    operations: ['短线买入 虹膜娱乐', '止盈 星链电池', '买入 光锥科技']
  },
  {
    id: 'cat',
    name: '技术宅猫',
    avatar: '🐱',
    rank: 4,
    roi: 5.3,
    operationCount: 7,
    risk: '观察型',
    series: [0, 0.2, -0.9, 1.3, 2.4, 2.1, 3.6, 4.1, 5.3],
    operations: ['观察 大盘回调', '买入 蓝芯医疗', '撤单 赛博银行']
  }
];

const stocks = [
  {
    symbol: 'STAR',
    name: '星链电池',
    sector: '新能源',
    price: 42.86,
    change: 6.8,
    score: 91,
    tag: '高成长',
    kpi: ['毛利率↑', '订单充足', '波动较高'],
    candles: makeCandles(38, 43, 1.7)
  },
  {
    symbol: 'CYBR',
    name: '赛博银行',
    sector: '金融科技',
    price: 18.24,
    change: -1.9,
    score: 74,
    tag: '低估值',
    kpi: ['分红稳定', '利率敏感', '估值修复'],
    candles: makeCandles(20, 18.2, 0.9)
  },
  {
    symbol: 'LUNA',
    name: '蓝芯医疗',
    sector: '医疗',
    price: 63.15,
    change: 2.3,
    score: 86,
    tag: '防御型',
    kpi: ['现金流强', '政策友好', '成长中等'],
    candles: makeCandles(59, 63, 1.2)
  },
  {
    symbol: 'QBIT',
    name: '光锥科技',
    sector: 'AI 芯片',
    price: 127.4,
    change: 9.4,
    score: 95,
    tag: '热门题材',
    kpi: ['研发投入高', '机构关注', '高波动'],
    candles: makeCandles(111, 127, 4.2)
  },
  {
    symbol: 'WING',
    name: '银翼消费',
    sector: '消费',
    price: 29.56,
    change: 0.7,
    score: 69,
    tag: '现金牛',
    kpi: ['品牌稳定', '增长放缓', '低波动'],
    candles: makeCandles(28, 29.5, 0.6)
  },
  {
    symbol: 'NOVA',
    name: '天穹能源',
    sector: '公用事业',
    price: 15.92,
    change: -0.6,
    score: 72,
    tag: '稳健票',
    kpi: ['股息稳定', '弹性较低', '防守仓'],
    candles: makeCandles(16.4, 15.9, 0.35)
  }
];

const holdings = [
  { symbol: 'STAR', name: '星链电池', shares: 120, avgCost: 36.4, price: 42.86, pnl: 775.2, pnlRate: 17.7 },
  { symbol: 'LUNA', name: '蓝芯医疗', shares: 50, avgCost: 60.1, price: 63.15, pnl: 152.5, pnlRate: 5.1 },
  { symbol: 'CYBR', name: '赛博银行', shares: 200, avgCost: 18.8, price: 18.24, pnl: -112, pnlRate: -3.0 }
];

const transactions = [
  { id: 't1', time: '09:42', type: '买入', stock: '星链电池', amount: '40 股', price: 41.2, status: '成交', note: '突破平台后分批试仓' },
  { id: 't2', time: '10:18', type: '卖出', stock: '银翼消费', amount: '80 股', price: 29.8, status: '成交', note: '止盈一半，释放现金' },
  { id: 't3', time: '13:05', type: '撤单', stock: '光锥科技', amount: '10 股', price: 121.6, status: '撤销', note: '波动放大，等待回踩' },
  { id: 't4', time: '14:33', type: '买入', stock: '蓝芯医疗', amount: '20 股', price: 62.4, status: '成交', note: '防守仓补位' }
];

const news = [
  { id: 'n1', time: '08:30', title: 'AI 芯片板块开盘活跃', impact: '+', summary: '订单预期升温，短线热度提高，但追高风险同步增加。', related: ['QBIT'] },
  { id: 'n2', time: '09:15', title: '新能源电池出口数据超预期', impact: '+', summary: '行业景气度改善，龙头与高成长标的获得资金关注。', related: ['STAR'] },
  { id: 'n3', time: '11:20', title: '金融科技板块小幅回调', impact: '-', summary: '市场等待利率信号，稳健型玩家可关注估值安全边际。', related: ['CYBR'] },
  { id: 'n4', time: '13:40', title: '医疗防御资产逆势走强', impact: '+', summary: '资金切换至低波动方向，适合作为组合缓冲。', related: ['LUNA'] }
];

const marketSeries: Point[] = [
  { label: '一', value: 0.2 },
  { label: '二', value: 1.1 },
  { label: '三', value: 0.7 },
  { label: '四', value: 2.2 },
  { label: '五', value: 1.8 },
  { label: '六', value: 3.4 },
  { label: '日', value: 4.1 }
];

function makeCandles(start: number, end: number, swing: number): Candle[] {
  const days = ['05/20', '05/21', '05/22', '05/23', '05/24', '05/27', '05/28', '05/29', '05/30'];
  const out: Candle[] = [];
  let prev = start;
  days.forEach((day, index) => {
    const target = start + ((end - start) / (days.length - 1)) * index;
    const wave = Math.sin(index * 1.7) * swing;
    const close = Number((target + wave).toFixed(2));
    const open = Number((prev + Math.cos(index) * swing * 0.45).toFixed(2));
    const high = Number((Math.max(open, close) + swing * (0.7 + (index % 3) * 0.15)).toFixed(2));
    const low = Number((Math.min(open, close) - swing * (0.5 + (index % 2) * 0.12)).toFixed(2));
    out.push({ day, open, close, high, low, volume: 1200 + index * 180 + Math.round(Math.abs(wave) * 120) });
    prev = close;
  });
  return out;
}

function getDashboard() {
  const total = holdings.reduce((sum, item) => sum + item.price * item.shares, 0);
  const cost = holdings.reduce((sum, item) => sum + item.avgCost * item.shares, 0);
  const pnl = total - cost;
  return {
    player: { name: '见习富翁', level: 5, streak: 7, cash: 12888 },
    portfolio: {
      total: Number(total.toFixed(2)),
      pnl: Number(pnl.toFixed(2)),
      pnlRate: Number(((pnl / cost) * 100).toFixed(2)),
      risk: '中等',
      holdingsCount: holdings.length,
      cash: 12888
    },
    market: {
      mood: '微热',
      indexChange: 1.42,
      up: 32,
      down: 18,
      series: marketSeries
    },
    leaderboard: friends
  };
}

app.get('/api/dashboard', (_req, res) => {
  res.json(getDashboard());
});

app.get('/api/holdings', (_req, res) => {
  res.json({
    summary: getDashboard().portfolio,
    holdings,
    transactions,
    review: {
      title: '今日复盘',
      text: '你今天的收益主要来自星链电池。撤单光锥科技是一次合理的风险控制：题材热度高，但盘中波动过大。建议明天先观察成交量是否继续放大，再决定是否追加入场。',
      checklist: ['仓位没有超过单票上限', '已保留现金应对回撤', '止盈动作及时', '下一步关注分批买入']
    }
  });
});

app.get('/api/friends', (_req, res) => {
  res.json(friends);
});

app.get('/api/friends/:id', (req, res) => {
  const friend = friends.find((item) => item.id === req.params.id);
  if (!friend) {
    res.status(404).json({ message: 'friend not found' });
    return;
  }
  res.json(friend);
});

app.get('/api/news', (_req, res) => {
  res.json(news);
});

app.get('/api/stocks', (_req, res) => {
  res.json(stocks.map(({ candles, ...stock }) => ({ ...stock, sparkline: candles.map((item) => item.close) })));
});

app.get('/api/stocks/:symbol', (req, res) => {
  const stock = stocks.find((item) => item.symbol === req.params.symbol.toUpperCase());
  if (!stock) {
    res.status(404).json({ message: 'stock not found' });
    return;
  }
  res.json({
    ...stock,
    orderBook: [
      { side: '买盘', price: Number((stock.price - 0.08).toFixed(2)), amount: 420 },
      { side: '卖盘', price: Number((stock.price + 0.12).toFixed(2)), amount: 360 }
    ],
    agentHint: `${stock.name} 当前评分 ${stock.score}。新手建议先用 20%-30% 目标仓位试单，不要一次打满。`
  });
});

app.post('/api/trade', (req, res) => {
  const { symbol, side, quantity } = req.body as { symbol?: string; side?: string; quantity?: number };
  const stock = stocks.find((item) => item.symbol === symbol);
  if (!stock || !side || !quantity || quantity <= 0) {
    res.status(400).json({ ok: false, message: '交易参数不完整' });
    return;
  }
  res.json({
    ok: true,
    orderId: `PX-${Date.now().toString().slice(-6)}`,
    message: `${side === 'buy' ? '买入' : '卖出'} ${stock.name} ${quantity} 股模拟委托已提交`,
    filledPrice: stock.price
  });
});

app.post('/api/chat', (req, res) => {
  const { message, avatar } = req.body as { message?: string; avatar?: string };
  const raw = (message || '').trim();
  const lower = raw.toLowerCase();
  let reply = '先看组合目标，再看单票风险。新手可以用“少量试错 + 复盘原因”的方式训练投资判断。';
  if (raw.includes('新手') || raw.includes('怎么开始')) {
    reply = '新手三步走：第一步只用模拟金；第二步每次交易写下买入理由；第三步复盘“赚钱是否靠运气、亏钱是否可避免”。';
  } else if (raw.includes('买') || raw.includes('卖') || lower.includes('trade')) {
    reply = '交易前检查三件事：这笔钱占总资产多少？如果跌 5% 是否能接受？卖出条件是否提前写好？满足后再下单。';
  } else if (raw.includes('好友') || raw.includes('排行')) {
    reply = '排行榜不要只看收益率，也要看操作次数和回撤。高收益但频繁操作，可能代表风险更高。';
  } else if (raw.includes('复盘') || raw.includes('亏')) {
    reply = '复盘模板：买入理由、实际走势、是否按计划执行、下次要避免的情绪动作。先修正流程，再追求收益。';
  }
  res.json({
    id: `m-${Date.now()}`,
    role: 'agent',
    avatar: avatar || '巴菲特爷爷',
    text: reply
  });
});

app.listen(port, () => {
  console.log(`API server running at http://localhost:${port}`);
});
