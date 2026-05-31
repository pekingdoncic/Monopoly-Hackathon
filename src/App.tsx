import { FormEvent, useEffect, useMemo, useState } from 'react';

type ViewName = 'home' | 'portfolio' | 'friend' | 'news' | 'stocks' | 'stock' | 'agent' | 'profile';
type View = { name: ViewName; id?: string };
type Point = { label: string; value: number };
type Friend = { id: string; name: string; avatar: string; rank: number; roi: number; operationCount: number; risk: string; series: number[]; operations: string[] };
type Dashboard = {
  player: { name: string; level: number; streak: number; cash: number };
  portfolio: { total: number; pnl: number; pnlRate: number; risk: string; holdingsCount: number; cash: number };
  market: { mood: string; indexChange: number; up: number; down: number; series: Point[] };
  leaderboard: Friend[];
};
type Holding = { symbol: string; name: string; shares: number; avgCost: number; price: number; pnl: number; pnlRate: number };
type Transaction = { id: string; time: string; type: string; stock: string; amount: string; price: number; status: string; note: string };
type Portfolio = { summary: Dashboard['portfolio']; holdings: Holding[]; transactions: Transaction[]; review: { title: string; text: string; checklist: string[] } };
type News = { id: string; time: string; title: string; impact: '+' | '-'; summary: string; related: string[] };
type StockCard = { symbol: string; name: string; sector: string; price: number; change: number; score: number; tag: string; kpi: string[]; sparkline: number[] };
type Candle = { day: string; open: number; close: number; high: number; low: number; volume: number };
type StockDetail = Omit<StockCard, 'sparkline'> & { candles: Candle[]; orderBook: { side: string; price: number; amount: number }[]; agentHint: string };
type ChatMessage = { id: string; role: 'user' | 'agent'; text: string; avatar?: string };
type QuestionName = 'stage' | 'experience' | 'allocation' | 'mentor';
type PlayerProfile = Record<QuestionName, string>;
type OnboardingQuestion = {
  name: QuestionName;
  index: string;
  title: string;
  options: { value: string; label: string; code?: string }[];
};

const profileStorageKey = 'monopoly-player-profile';
const questionNames: QuestionName[] = ['stage', 'experience', 'allocation', 'mentor'];
const emptyProfile: PlayerProfile = { stage: '', experience: '', allocation: '', mentor: '' };

const avatars = [
  { name: '巴菲特爷爷', icon: '👴', trait: '稳健价值' },
  { name: '价值小师妹', icon: '👧', trait: '小白友好' },
  { name: '趋势猎人', icon: '🤖', trait: '图形信号' },
  { name: '技术宅猫', icon: '🐱', trait: '风险提醒' }
];

const onboardingQuestions: OnboardingQuestion[] = [
  {
    name: 'stage',
    index: 'Q1',
    title: '你目前处于哪个阶段？',
    options: [
      { value: '大学生', label: '大学生' },
      { value: '工作1-3年', label: '工作1-3年' },
      { value: '工作3年以上', label: '工作3年以上' }
    ]
  },
  {
    name: 'experience',
    index: 'Q2',
    title: '你投资过吗？',
    options: [
      { value: '从未投资', label: '从未投资' },
      { value: '买过基金/股票，但交易频次少', label: '买过基金/股票，但交易频次少' },
      { value: '频繁交易，交易老司机', label: '频繁交易，交易老司机' }
    ]
  },
  {
    name: 'allocation',
    index: 'Q3',
    title: '给你100万模拟资金，你最愿意怎么配置？',
    options: [
      { value: '保守型', label: '全部放在存款和货币基金里，保证不亏', code: 'A' },
      { value: '稳健型', label: '大部分买指数基金，慢慢增长', code: 'B' },
      { value: '价值投资型', label: '买茅台、腾讯这类龙头公司，长期持有', code: 'C' },
      { value: '进取成长型', label: '买AI、新能源等热门成长股，追求更高收益', code: 'D' }
    ]
  },
  {
    name: 'mentor',
    index: 'Q4',
    title: '你最想成为谁？',
    options: [
      { value: '巴菲特', label: '巴菲特', code: 'B' },
      { value: '段永平', label: '段永平', code: 'D' },
      { value: '彼得林奇', label: '彼得林奇', code: 'L' },
      { value: '凯茜伍德', label: '凯茜伍德', code: 'W' }
    ]
  }
];

const formatMoney = (value: number) => `¥${Math.round(value).toLocaleString('zh-CN')}`;
const formatPct = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

function readSavedProfile(): PlayerProfile | null {
  try {
    const raw = window.localStorage.getItem(profileStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerProfile;
    return questionNames.every((name) => Boolean(parsed[name])) ? parsed : null;
  } catch {
    return null;
  }
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) }
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json() as Promise<T>;
}

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile | null>(() => readSavedProfile());
  const [view, setView] = useState<View>({ name: 'home' });
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [news, setNews] = useState<News[]>([]);
  const [stocks, setStocks] = useState<StockCard[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [selectedStock, setSelectedStock] = useState<StockDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;

    setLoading(true);
    Promise.all([
      api<Dashboard>('/api/dashboard'),
      api<Portfolio>('/api/holdings'),
      api<Friend[]>('/api/friends'),
      api<News[]>('/api/news'),
      api<StockCard[]>('/api/stocks')
    ])
      .then(([dashboardData, portfolioData, friendsData, newsData, stocksData]) => {
        setDashboard(dashboardData);
        setPortfolio(portfolioData);
        setFriends(friendsData);
        setNews(newsData);
        setStocks(stocksData);
      })
      .finally(() => setLoading(false));
  }, [profile]);

  useEffect(() => {
    if (view.name === 'friend' && view.id) {
      api<Friend>(`/api/friends/${view.id}`).then(setSelectedFriend);
    }
    if (view.name === 'stock' && view.id) {
      api<StockDetail>(`/api/stocks/${view.id}`).then(setSelectedStock);
    }
  }, [view]);

  const completeOnboarding = (nextProfile: PlayerProfile) => {
    window.localStorage.setItem(profileStorageKey, JSON.stringify(nextProfile));
    setProfile(nextProfile);
    setView({ name: 'home' });
  };

  const resetProfile = () => {
    window.localStorage.removeItem(profileStorageKey);
    setProfile(null);
    setView({ name: 'home' });
  };

  const title = useMemo(() => {
    if (view.name === 'portfolio') return '持仓详情';
    if (view.name === 'friend') return '好友详情';
    if (view.name === 'news') return '新闻事件';
    if (view.name === 'stocks') return '选股票';
    if (view.name === 'stock') return selectedStock?.name || '个股交易';
    if (view.name === 'agent') return '智囊团';
    if (view.name === 'profile') return '我的修炼场';
    return '谁是大富翁';
  }, [selectedStock?.name, view.name]);

  const canBack = ['portfolio', 'friend', 'stock', 'agent'].includes(view.name);

  if (!profile) {
    return <OnboardingPage onComplete={completeOnboarding} />;
  }

  return (
    <div className="desktopStage">
      <div className="marquee">谁是大富翁 · 复古像素风股票模拟经营游戏</div>
      <div className="phoneShell" aria-label="谁是大富翁手机应用 demo">
        <div className="crtLayer" />
        <div className="phoneScreen">
          <StatusBar />
          <header className="appHeader">
            <button className="iconButton" onClick={() => (canBack ? setView({ name: 'home' }) : setView({ name: 'profile' }))} aria-label={canBack ? '返回首页' : '打开我的'}>
              {canBack ? '‹' : 'LV'}
            </button>
            <div>
              <p className="eyebrow">AI 股神 Agent 陪练</p>
              <h1>{title}</h1>
            </div>
            <button className="iconButton" onClick={() => setView({ name: 'news' })} aria-label="新闻事件">!</button>
          </header>

          <main className="appContent">
            {loading && <LoadingPanel />}
            {!loading && view.name === 'home' && dashboard && <HomePage dashboard={dashboard} friends={friends} onOpenPortfolio={() => setView({ name: 'portfolio' })} onOpenFriend={(id) => setView({ name: 'friend', id })} />}
            {!loading && view.name === 'portfolio' && portfolio && <PortfolioPage portfolio={portfolio} />}
            {!loading && view.name === 'friend' && selectedFriend && <FriendPage friend={selectedFriend} />}
            {!loading && view.name === 'news' && <NewsPage news={news} onOpenStock={(id) => setView({ name: 'stock', id })} />}
            {!loading && view.name === 'stocks' && <StocksPage stocks={stocks} onOpenStock={(id) => setView({ name: 'stock', id })} />}
            {!loading && view.name === 'stock' && selectedStock && <StockDetailPage stock={selectedStock} />}
            {!loading && view.name === 'agent' && <AgentPage />}
            {!loading && view.name === 'profile' && dashboard && <ProfilePage dashboard={dashboard} userProfile={profile} onResetProfile={resetProfile} />}
          </main>

          <AgentBubble onOpen={() => setView({ name: 'agent' })} />
          <TabBar active={view.name} onNavigate={(name) => setView({ name })} />
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="statusBar">
      <span>09:30</span>
      <span className="statusDots">▮▮▮ ◒</span>
    </div>
  );
}

function LoadingPanel() {
  return (
    <section className="panel loadingPanel">
      <div className="pixelSpinner" />
      <p>正在连接理财修炼场...</p>
    </section>
  );
}

function OnboardingPage({ onComplete }: { onComplete: (profile: PlayerProfile) => void }) {
  const [draft, setDraft] = useState<PlayerProfile>(emptyProfile);
  const completed = questionNames.filter((name) => draft[name]).length;
  const percent = (completed / questionNames.length) * 100;
  const canStart = completed === questionNames.length;

  const updateAnswer = (name: QuestionName, value: string) => {
    setDraft((prev) => ({ ...prev, [name]: value }));
  };

  const reset = () => setDraft(emptyProfile);

  return (
    <div className="desktopStage onboardingStage">
      <div className="marquee">谁是大富翁 · 30s 玩家建档 · AI 股神陪练启动中</div>
      <div className="phoneShell" aria-label="Monopoly 冷启动建档界面">
        <div className="crtLayer" />
        <div className="phoneScreen onboardingScreen">
          <StatusBar />
          <header className="appHeader onboardingHeader">
            <div>
              <p className="eyebrow">RETRO STOCK SIM</p>
              <h1>30s 玩家建档</h1>
            </div>
            <div className="timerCard" aria-label="建档预计 30 秒">
              <span>30</span>
              <small>SEC</small>
            </div>
          </header>

          <main className="appContent onboardingContent">
            <section className="hudGrid" aria-label="建档状态">
              <div className="hudPanel">
                <span>PROFILE</span>
                <strong>{completed}/4</strong>
              </div>
              <div className="hudPanel">
                <span>STYLE</span>
                <strong>{draft.allocation || '未锁定'}</strong>
              </div>
              <div className="hudPanel wide">
                <span>SYNC</span>
                <div className="progressTrack"><i style={{ width: `${percent}%` }} /></div>
              </div>
            </section>

            <form className="questionStack">
              {onboardingQuestions.map((question) => (
                <fieldset className="questionCard" key={question.name}>
                  <legend><span>{question.index}</span>{question.title}</legend>
                  <div className={question.name === 'mentor' ? 'optionGrid mentorGrid' : 'optionGrid'}>
                    {question.options.map((option) => (
                      <label className={option.code ? 'pixelOption split' : 'pixelOption'} key={option.value}>
                        <input
                          type="radio"
                          name={question.name}
                          value={option.value}
                          checked={draft[question.name] === option.value}
                          onChange={() => updateAnswer(question.name, option.value)}
                        />
                        {option.code && <span className="optionCode">{option.code}</span>}
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </form>
          </main>

          <footer className="actionDock">
            <button className="primaryButton" type="button" disabled={!canStart} onClick={() => canStart && onComplete(draft)}>
              建立玩家档案 ▶
            </button>
            <button className="secondaryButton" type="button" onClick={reset}>重置</button>
          </footer>
        </div>
      </div>
    </div>
  );
}

function HomePage({ dashboard, friends, onOpenPortfolio, onOpenFriend }: { dashboard: Dashboard; friends: Friend[]; onOpenPortfolio: () => void; onOpenFriend: (id: string) => void }) {
  return (
    <div className="pageStack">
      <section className="heroPanel panel clickable" onClick={onOpenPortfolio}>
        <div className="panelHeader">
          <span>持仓概览</span>
          <b>{dashboard.market.mood}</b>
        </div>
        <div className="portfolioValue">
          <p>总资产</p>
          <strong>{formatMoney(dashboard.portfolio.total + dashboard.portfolio.cash)}</strong>
          <span className="positive">今日收益 {formatMoney(dashboard.portfolio.pnl)} · {formatPct(dashboard.portfolio.pnlRate)}</span>
        </div>
        <MiniLineChart data={dashboard.market.series.map((item) => item.value)} color="var(--cyan)" height={78} />
        <div className="statGrid three">
          <Stat label="持仓" value={`${dashboard.portfolio.holdingsCount} 支`} />
          <Stat label="现金" value={formatMoney(dashboard.portfolio.cash)} />
          <Stat label="风险" value={dashboard.portfolio.risk} />
        </div>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <span>好友排行榜</span>
          <b>收益曲线</b>
        </div>
        <MultiLineChart friends={friends} />
        <div className="leaderboard">
          {friends.map((friend) => (
            <button className="rankRow" key={friend.id} onClick={() => onOpenFriend(friend.id)}>
              <span className="rankNo">#{friend.rank}</span>
              <span className="avatarMini">{friend.avatar}</span>
              <span className="grow">{friend.name}</span>
              <span className={friend.roi >= 0 ? 'positive' : 'negative'}>{formatPct(friend.roi)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel compactPanel">
        <div className="panelHeader">
          <span>市场信息</span>
          <b>50 支股票</b>
        </div>
        <div className="marketBits">
          <span>上涨 {dashboard.market.up}</span>
          <span>下跌 {dashboard.market.down}</span>
          <span className="positive">指数 {formatPct(dashboard.market.indexChange)}</span>
        </div>
      </section>
    </div>
  );
}

function PortfolioPage({ portfolio }: { portfolio: Portfolio }) {
  return (
    <div className="pageStack">
      <section className="panel heroPanel">
        <div className="panelHeader">
          <span>资产雷达</span>
          <b>{formatPct(portfolio.summary.pnlRate)}</b>
        </div>
        <div className="portfolioValue">
          <p>持仓市值</p>
          <strong>{formatMoney(portfolio.summary.total)}</strong>
          <span className="positive">浮动盈亏 {formatMoney(portfolio.summary.pnl)}</span>
        </div>
        <div className="holdingGrid">
          {portfolio.holdings.map((item) => (
            <div className="holdingCard" key={item.symbol}>
              <div className="symbolBadge">{item.symbol}</div>
              <h3>{item.name}</h3>
              <p>{item.shares} 股 · 成本 {item.avgCost}</p>
              <strong className={item.pnl >= 0 ? 'positive' : 'negative'}>{formatMoney(item.pnl)} / {formatPct(item.pnlRate)}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <span>交易记录</span>
          <b>买入/卖出/撤单</b>
        </div>
        <div className="timeline">
          {portfolio.transactions.map((item) => (
            <article className="tradeLog" key={item.id}>
              <span className="timeChip">{item.time}</span>
              <div>
                <h3>{item.type} · {item.stock}</h3>
                <p>{item.amount} @ {item.price} · {item.status}</p>
                <small>{item.note}</small>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel reviewPanel">
        <div className="panelHeader">
          <span>{portfolio.review.title}</span>
          <b>AI 复盘</b>
        </div>
        <p>{portfolio.review.text}</p>
        <div className="checkList">
          {portfolio.review.checklist.map((item) => <span key={item}>▣ {item}</span>)}
        </div>
      </section>
    </div>
  );
}

function FriendPage({ friend }: { friend: Friend }) {
  return (
    <div className="pageStack">
      <section className="panel heroPanel friendHero">
        <div className="friendAvatar">{friend.avatar}</div>
        <div className="grow">
          <p className="eyebrow">#{friend.rank} · {friend.risk}</p>
          <h2>{friend.name}</h2>
          <strong className="positive">{formatPct(friend.roi)}</strong>
        </div>
        <span className="levelPill">操作 {friend.operationCount} 次</span>
      </section>
      <section className="panel">
        <div className="panelHeader">
          <span>个人收益率</span>
          <b>近 30 日</b>
        </div>
        <MiniLineChart data={friend.series} color="var(--pink)" height={140} showDots />
      </section>
      <section className="panel">
        <div className="panelHeader">
          <span>最近操作</span>
          <b>可学习</b>
        </div>
        <div className="actionList">
          {friend.operations.map((item, index) => (
            <div className="actionItem" key={item}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <p>{item}</p>
              <b>{index % 2 === 0 ? '跟踪' : '复盘'}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function NewsPage({ news, onOpenStock }: { news: News[]; onOpenStock: (id: string) => void }) {
  return (
    <div className="pageStack">
      {news.map((item) => (
        <article className="panel newsCard" key={item.id}>
          <div className="panelHeader">
            <span>{item.time}</span>
            <b className={item.impact === '+' ? 'positive' : 'negative'}>{item.impact === '+' ? '利好' : '利空'}</b>
          </div>
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
          <div className="tagRow">
            {item.related.map((symbol) => (
              <button key={symbol} onClick={() => onOpenStock(symbol)}>查看 {symbol}</button>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function StocksPage({ stocks, onOpenStock }: { stocks: StockCard[]; onOpenStock: (id: string) => void }) {
  return (
    <div className="stockGrid">
      {stocks.map((stock) => (
        <button className="panel stockCard" key={stock.symbol} onClick={() => onOpenStock(stock.symbol)}>
          <div className="panelHeader">
            <span>{stock.symbol}</span>
            <b>★ {stock.score}</b>
          </div>
          <h2>{stock.name}</h2>
          <p>{stock.sector} · {stock.tag}</p>
          <strong className={stock.change >= 0 ? 'positive' : 'negative'}>{stock.price.toFixed(2)} {formatPct(stock.change)}</strong>
          <MiniLineChart data={stock.sparkline} color={stock.change >= 0 ? 'var(--pink)' : 'var(--cyan)'} height={54} />
        </button>
      ))}
    </div>
  );
}

function StockDetailPage({ stock }: { stock: StockDetail }) {
  const [quantity, setQuantity] = useState(100);
  const [toast, setToast] = useState('');

  const trade = async (side: 'buy' | 'sell') => {
    const result = await api<{ message: string }>('/api/trade', {
      method: 'POST',
      body: JSON.stringify({ symbol: stock.symbol, side, quantity })
    });
    setToast(result.message);
  };

  return (
    <div className="pageStack">
      <section className="panel heroPanel">
        <div className="panelHeader">
          <span>{stock.symbol} · {stock.sector}</span>
          <b>评分 {stock.score}</b>
        </div>
        <div className="stockPriceLine">
          <strong>{stock.price.toFixed(2)}</strong>
          <span className={stock.change >= 0 ? 'positive' : 'negative'}>{formatPct(stock.change)}</span>
        </div>
        <CandleChart candles={stock.candles} />
      </section>

      <section className="panel">
        <div className="panelHeader">
          <span>交易终端</span>
          <b>模拟金</b>
        </div>
        <div className="orderBook">
          {stock.orderBook.map((item) => (
            <div key={item.side}>
              <span>{item.side}</span>
              <strong>{item.price}</strong>
              <small>{item.amount} 股</small>
            </div>
          ))}
        </div>
        <label className="quantityBox">
          <span>数量</span>
          <input type="number" value={quantity} min={1} step={10} onChange={(event) => setQuantity(Number(event.target.value))} />
          <small>预计 {formatMoney(quantity * stock.price)}</small>
        </label>
        <div className="tradeActions">
          <button className="primaryButton" onClick={() => trade('buy')}>买入</button>
          <button className="secondaryButton" onClick={() => trade('sell')}>卖出</button>
        </div>
        {toast && <p className="toast">{toast}</p>}
      </section>

      <section className="panel reviewPanel">
        <div className="panelHeader">
          <span>智囊提示</span>
          <b>{stock.tag}</b>
        </div>
        <p>{stock.agentHint}</p>
        <div className="checkList">
          {stock.kpi.map((item) => <span key={item}>◆ {item}</span>)}
        </div>
      </section>
    </div>
  );
}

function AgentPage() {
  const [activeAvatar, setActiveAvatar] = useState(avatars[0]);
  const [input, setInput] = useState('我应该怎么开始模拟投资？');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'hello', role: 'agent', avatar: avatars[0].name, text: '欢迎来到理财修炼场。我会陪你看持仓、拆新闻、练交易纪律。' }
  ]);

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text }]);
    const reply = await api<ChatMessage>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: text, avatar: activeAvatar.name })
    });
    setMessages((prev) => [...prev, reply]);
  };

  return (
    <div className="agentPage pageStack">
      <section className="panel avatarDock">
        <div className="panelHeader">
          <span>选择你的智囊团</span>
          <b>左右切换</b>
        </div>
        <div className="avatarRail">
          {avatars.map((avatar) => (
            <button className={avatar.name === activeAvatar.name ? 'avatarCard active' : 'avatarCard'} key={avatar.name} onClick={() => setActiveAvatar(avatar)}>
              <span>{avatar.icon}</span>
              <b>{avatar.name}</b>
              <small>{avatar.trait}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="panel chatPanel">
        <div className="chatLog">
          {messages.map((message) => (
            <div className={message.role === 'user' ? 'bubble userBubble' : 'bubble agentBubbleMsg'} key={message.id}>
              {message.role === 'agent' && <span className="avatarMini">{activeAvatar.icon}</span>}
              <p>{message.text}</p>
            </div>
          ))}
        </div>
        <form className="chatInput" onSubmit={send}>
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="输入你的问题..." />
          <button type="submit">发送</button>
        </form>
        <div className="quickPrompts">
          {['帮我复盘今天', '这支股票能买吗', '怎么看好友排行'].map((item) => (
            <button key={item} onClick={() => setInput(item)}>{item}</button>
          ))}
        </div>
      </section>
    </div>
  );
}

function ProfilePage({ dashboard, userProfile, onResetProfile }: { dashboard: Dashboard; userProfile: PlayerProfile; onResetProfile: () => void }) {
  return (
    <div className="pageStack">
      <section className="panel heroPanel profileCard">
        <div className="friendAvatar">🧑‍🚀</div>
        <h2>{dashboard.player.name}</h2>
        <p>连续训练 {dashboard.player.streak} 天 · LV.{dashboard.player.level}</p>
        <div className="progressBar"><span style={{ width: '68%' }} /></div>
      </section>
      <section className="panel">
        <div className="panelHeader"><span>玩家档案</span><b>{userProfile.allocation}</b></div>
        <div className="profileTags">
          <span>阶段：{userProfile.stage}</span>
          <span>经验：{userProfile.experience}</span>
          <span>风格：{userProfile.allocation}</span>
          <span>导师：{userProfile.mentor}</span>
        </div>
        <button className="secondaryButton fullWidth" type="button" onClick={onResetProfile}>重新建档</button>
      </section>
      <section className="panel">
        <div className="panelHeader"><span>历史模拟比赛</span><b>3 场</b></div>
        <div className="actionList">
          <div className="actionItem"><span>01</span><p>新人 7 日赛</p><b className="positive">+8.2%</b></div>
          <div className="actionItem"><span>02</span><p>AI 芯片主题赛</p><b className="positive">+12.4%</b></div>
          <div className="actionItem"><span>03</span><p>稳健现金流赛</p><b>-1.1%</b></div>
        </div>
      </section>
      <section className="panel compactPanel">
        <div className="panelHeader"><span>设置</span><b>iOS safe area</b></div>
        <p className="muted">触控按钮、底部导航、状态栏与竖屏布局已按手机端展示优化。</p>
      </section>
    </div>
  );
}

function TabBar({ active, onNavigate }: { active: ViewName; onNavigate: (name: ViewName) => void }) {
  const tabs: { name: ViewName; label: string; icon: string }[] = [
    { name: 'home', label: '首页', icon: '⌂' },
    { name: 'portfolio', label: '持仓', icon: '▥' },
    { name: 'news', label: '事件', icon: '▤' },
    { name: 'stocks', label: '选股', icon: '▧' },
    { name: 'profile', label: '我的', icon: '♙' }
  ];
  return (
    <nav className="tabBar">
      {tabs.map((tab) => (
        <button key={tab.name} className={active === tab.name ? 'active' : ''} onClick={() => onNavigate(tab.name)}>
          <span>{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}

function AgentBubble({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="floatingAgent" onClick={onOpen} aria-label="打开智囊团">
      <span className="agentFace">👴</span>
      <small>新手<br />指引</small>
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="statBox">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function MiniLineChart({ data, color, height = 80, showDots = false }: { data: number[]; color: string; height?: number; showDots?: boolean }) {
  const width = 280;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((value, index) => {
    const x = 8 + (index / Math.max(data.length - 1, 1)) * (width - 16);
    const y = 8 + (1 - (value - min) / range) * (height - 16);
    return { x, y };
  });
  const path = points.map((point) => `${point.x},${point.y}`).join(' ');
  return (
    <svg className="lineChart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="收益率折线图">
      <defs>
        <linearGradient id={`fill-${height}-${data.length}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((ratio) => <line key={ratio} x1="0" x2={width} y1={height * ratio} y2={height * ratio} />)}
      <polyline points={path} fill="none" stroke={color} strokeWidth="3" strokeLinecap="square" strokeLinejoin="round" />
      <polygon points={`${path} ${width - 8},${height - 6} 8,${height - 6}`} fill={`url(#fill-${height}-${data.length})`} />
      {showDots && points.map((point) => <circle key={`${point.x}-${point.y}`} cx={point.x} cy={point.y} r="3" fill={color} />)}
    </svg>
  );
}

function MultiLineChart({ friends }: { friends: Friend[] }) {
  const width = 280;
  const height = 116;
  const allValues = friends.flatMap((friend) => friend.series);
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const range = max - min || 1;
  const colors = ['var(--pink)', 'var(--cyan)', '#a85cff', '#ffcf5a'];
  return (
    <svg className="multiChart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="好友收益率折线图">
      {[0.25, 0.5, 0.75].map((ratio) => <line key={ratio} x1="0" x2={width} y1={height * ratio} y2={height * ratio} />)}
      {friends.map((friend, friendIndex) => {
        const points = friend.series.map((value, index) => {
          const x = 10 + (index / Math.max(friend.series.length - 1, 1)) * (width - 20);
          const y = 8 + (1 - (value - min) / range) * (height - 16);
          return `${x},${y}`;
        }).join(' ');
        return <polyline key={friend.id} points={points} fill="none" stroke={colors[friendIndex % colors.length]} strokeWidth="2.5" strokeLinecap="square" />;
      })}
    </svg>
  );
}

function CandleChart({ candles }: { candles: Candle[] }) {
  const width = 300;
  const height = 190;
  const max = Math.max(...candles.map((item) => item.high));
  const min = Math.min(...candles.map((item) => item.low));
  const range = max - min || 1;
  const y = (value: number) => 12 + (1 - (value - min) / range) * 132;
  return (
    <svg className="candleChart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="股票 K 线图">
      {[0.25, 0.5, 0.75].map((ratio) => <line key={ratio} x1="0" x2={width} y1={144 * ratio} y2={144 * ratio} />)}
      {candles.map((candle, index) => {
        const x = 18 + index * 31;
        const up = candle.close >= candle.open;
        const top = y(Math.max(candle.open, candle.close));
        const bottom = y(Math.min(candle.open, candle.close));
        return (
          <g key={candle.day}>
            <line x1={x} x2={x} y1={y(candle.high)} y2={y(candle.low)} stroke={up ? 'var(--pink)' : 'var(--cyan)'} strokeWidth="2" />
            <rect x={x - 7} y={top} width="14" height={Math.max(bottom - top, 3)} fill={up ? 'var(--pink)' : 'transparent'} stroke={up ? 'var(--pink)' : 'var(--cyan)'} strokeWidth="2" />
            <rect x={x - 9} y={158 - candle.volume / 70} width="18" height={candle.volume / 70} fill={up ? 'rgba(255,45,157,.45)' : 'rgba(36,239,255,.35)'} />
            <text x={x} y="184" textAnchor="middle">{candle.day.slice(3)}</text>
          </g>
        );
      })}
    </svg>
  );
}
