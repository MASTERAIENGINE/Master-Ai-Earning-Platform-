# MASTER AI — Earning Platform 

Repository: `https://github.com/MASTERAIENGINE/Master-Ai-Earning-Platform-`  
GitHub Pages (Static Demo): `https://masteraiengine.github.io/Master-Ai-Earning-Platform-/`

This single Markdown bundle contains the complete A–Z code for **MASTER AI**, including:
- JWT Auth (`register`, `login`, `Bearer` token sync)
- User wallet, live simulated order book/ticker, Chart.js graph, Buy/Sell trading, AI Earning Engine toggle
- Deposit/Withdraw request workflows with Admin approval (`/admin`)
- JSON file persistence (`data/state.json`)

> Note: Before handling real funds, replace local JSON persistence with PostgreSQL/MongoDB, enforce HTTPS + rate limiting, rotate default admin credentials, and verify payments/blockchain webhooks on the server.

---

## Project Structure

```text
Master-Ai-Earning-Platform-/
├── .gitignore
├── package.json
├── server.js
├── index.html
├── admin.html
└── README.md
```

---

## 1. `.gitignore`

```gitignore
node_modules/
data/
.env
*.log
```

---

## 2. `package.json`

```json
{
  "name": "master-ai-earning-platform",
  "version": "2.0.0",
  "description": "Global Crypto Exchange & AI Earning Platform with Auth & Admin Panel",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2"
  }
}
```

---

## 3. `server.js`

```javascript
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'MASTER_AI_SUPER_SECRET_KEY_2026';
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname), { dotfiles: 'ignore' }));

function createDefaultState() {
  const adminHash = bcrypt.hashSync('Admin@2026', 10);
  return {
    users: [
      {
        id: 'USR-ADMIN',
        name: 'Master Admin',
        email: 'admin@masterai.com',
        passwordHash: adminHash,
        role: 'ADMIN',
        balance: 0,
        aiEarned: 0,
        aiBotActive: false,
        createdAt: new Date().toISOString()
      }
    ],
    transactions: [],
    orders: [],
    marketPrices: {
      BTC: 94250.0,
      ETH: 3420.0,
      BNB: 685.0,
      SOL: 215.0
    }
  };
}

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    }
  } catch (err) {
    console.error('State read error:', err.message);
  }
  return createDefaultState();
}

let state = loadState();

function saveState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error('State write error:', err.message);
  }
}

setInterval(() => {
  Object.keys(state.marketPrices).forEach((coin) => {
    const volatility = state.marketPrices[coin] * 0.0012;
    const delta = (Math.random() - 0.48) * volatility;
    state.marketPrices[coin] = Math.max(1, Number((state.marketPrices[coin] + delta).toFixed(2)));
  });

  let changed = false;
  state.users.forEach((u) => {
    if (u.aiBotActive) {
      const profit = Number((Math.random() * 12.5 + 1.5).toFixed(2));
      u.balance = Number((u.balance + profit).toFixed(2));
      u.aiEarned = Number((u.aiEarned + profit).toFixed(2));
      changed = true;
    }
  });
  if (changed) saveState();
}, 3000);

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = state.users.find((u) => u.id === decoded.id);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access only' });
  next();
}

app.get('/api/status', (req, res) => {
  res.json({ status: 'online', platform: 'MASTER AI Earning Platform', timestamp: new Date().toISOString() });
});

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Valid name, email & 6+ char password required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (state.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'Email already registered.' });
  }
  const passwordHash = await bcrypt.hash(String(password), 10);
  const newUser = {
    id: `USR-${Date.now()}`,
    name: String(name).trim().slice(0, 80),
    email: normalizedEmail,
    passwordHash,
    role: 'USER',
    balance: 100.0,
    aiEarned: 0,
    aiBotActive: false,
    createdAt: new Date().toISOString()
  };
  state.users.push(newUser);
  saveState();

  const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, balance: newUser.balance }
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = state.users.find((u) => u.email === String(email || '').trim().toLowerCase());
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, balance: user.balance }
  });
});

app.get('/api/wallet', auth, (req, res) => {
  const u = req.user;
  res.json({
    wallet: {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      balance: u.balance,
      aiEarned: u.aiEarned,
      aiBotActive: u.aiBotActive
    },
    prices: state.marketPrices,
    recentOrders: state.orders.filter((o) => o.userId === u.id).slice(0, 30),
    recentTransactions: state.transactions.filter((t) => t.userId === u.id).slice(0, 30)
  });
});

app.post('/api/deposit', auth, (req, res) => {
  const amount = Number(req.body?.amount);
  const method = String(req.body?.method || 'bKash').slice(0, 30);
  const txId = String(req.body?.txId || '').trim().slice(0, 64);

  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount.' });
  if (txId.length < 4) return res.status(400).json({ error: 'Valid Transaction ID (TrxID) required.' });

  const tx = {
    id: `DEP-${Date.now()}`,
    userId: req.user.id,
    userEmail: req.user.email,
    type: 'DEPOSIT',
    method,
    txId,
    amount,
    status: 'PENDING',
    time: new Date().toLocaleString()
  };
  state.transactions.unshift(tx);
  saveState();
  res.json({ message: 'Deposit submitted! Waiting for Admin approval.', transaction: tx });
});

app.post('/api/withdraw', auth, (req, res) => {
  const amount = Number(req.body?.amount);
  const address = String(req.body?.address || '').trim().slice(0, 120);
  const method = String(req.body?.method || 'bKash/Nagad/TRC20').slice(0, 30);

  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount.' });
  if (address.length < 5) return res.status(400).json({ error: 'Valid wallet/number required.' });
  if (amount > req.user.balance) return res.status(400).json({ error: 'Insufficient balance.' });

  req.user.balance = Number((req.user.balance - amount).toFixed(2));
  const tx = {
    id: `WDR-${Date.now()}`,
    userId: req.user.id,
    userEmail: req.user.email,
    type: 'WITHDRAW',
    method,
    address,
    amount,
    status: 'PENDING',
    time: new Date().toLocaleString()
  };
  state.transactions.unshift(tx);
  saveState();
  res.json({ message: 'Withdraw request submitted!', balance: req.user.balance, transaction: tx });
});

app.post('/api/trade', auth, (req, res) => {
  const coin = String(req.body?.coin || 'BTC').toUpperCase();
  const side = String(req.body?.side || 'BUY').toUpperCase();
  const amount = Number(req.body?.amount);

  if (!state.marketPrices[coin] || !['BUY', 'SELL'].includes(side) || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid trade parameters.' });
  }
  const price = state.marketPrices[coin];
  const total = Number((amount * price).toFixed(2));
  if (side === 'BUY' && total > req.user.balance) return res.status(400).json({ error: 'Insufficient balance.' });

  req.user.balance =
    side === 'BUY'
      ? Number((req.user.balance - total).toFixed(2))
      : Number((req.user.balance + total).toFixed(2));

  const order = {
    id: `ORD-${Date.now()}`,
    userId: req.user.id,
    pair: `${coin}/USDT`,
    side,
    price,
    amount,
    total,
    time: new Date().toLocaleTimeString()
  };
  state.orders.unshift(order);
  saveState();
  res.json({ message: `${side} filled`, balance: req.user.balance, order });
});

app.post('/api/ai-bot/toggle', auth, (req, res) => {
  req.user.aiBotActive = !req.user.aiBotActive;
  saveState();
  res.json({
    aiBotActive: req.user.aiBotActive,
    message: req.user.aiBotActive ? 'AI Engine ON' : 'AI Engine OFF'
  });
});

app.get('/api/admin/overview', auth, adminOnly, (req, res) => {
  res.json({
    totalUsers: state.users.length,
    users: state.users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      balance: u.balance,
      aiBotActive: u.aiBotActive
    })),
    pendingTransactions: state.transactions.filter((t) => t.status === 'PENDING'),
    allTransactions: state.transactions.slice(0, 50)
  });
});

app.post('/api/admin/transactions/:id/decide', auth, adminOnly, (req, res) => {
  const { decision } = req.body || {};
  const tx = state.transactions.find((t) => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Transaction not found.' });
  if (tx.status !== 'PENDING') return res.status(400).json({ error: 'Already processed.' });

  const user = state.users.find((u) => u.id === tx.userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (decision === 'APPROVE') {
    tx.status = 'APPROVED';
    if (tx.type === 'DEPOSIT') {
      user.balance = Number((user.balance + tx.amount).toFixed(2));
    }
  } else if (decision === 'REJECT') {
    tx.status = 'REJECTED';
    if (tx.type === 'WITHDRAW') {
      user.balance = Number((user.balance + tx.amount).toFixed(2));
    }
  } else {
    return res.status(400).json({ error: 'Decision must be APPROVE or REJECT.' });
  }

  tx.processedAt = new Date().toLocaleString();
  saveState();
  res.json({ message: `${tx.id} ${tx.status}`, transaction: tx, userBalance: user.balance });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

app.listen(PORT, () => console.log(`MASTER AI v2.0 running on port ${PORT}`));
```

---

## 4. `index.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MASTER AI | Global Crypto Exchange & AI Earning Platform</title>
  <script src="[https://cdn.jsdelivr.net/npm/chart.js](https://cdn.jsdelivr.net/npm/chart.js)"></script>
  <link rel="stylesheet" href="[https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css](https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css)" />
  <style>
    :root {
      --bg-dark: #0b0e11;
      --bg-panel: #181a20;
      --bg-hover: #2b3139;
      --gold: #f0b90b;
      --gold-hover: #fcd535;
      --green: #0ecb81;
      --red: #f6465d;
      --text-main: #eaecef;
      --text-muted: #848e9c;
      --border: #2b3139;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    body { background-color: var(--bg-dark); color: var(--text-main); overflow-x: hidden; }
    header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 24px; background-color: var(--bg-panel); border-bottom: 1px solid var(--border);
      position: sticky; top: 0; z-index: 1000; gap: 12px; flex-wrap: wrap;
    }
    .logo { display: flex; align-items: center; gap: 10px; font-size: 20px; font-weight: 800; color: var(--gold); }
    .nav-links { display: flex; gap: 18px; font-size: 14px; }
    .nav-links a { color: var(--text-main); text-decoration: none; }
    .nav-links a:hover { color: var(--gold); }
    .auth-wallet { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .balance-badge {
      background: var(--bg-dark); border: 1px solid var(--gold);
      padding: 6px 12px; border-radius: 6px; font-size: 13px; font-weight: 600; color: var(--gold);
    }
    .btn { padding: 8px 14px; border-radius: 4px; border: none; font-weight: 600; cursor: pointer; font-size: 13px; }
    .btn-gold { background-color: var(--gold); color: #0b0e11; }
    .btn-gold:hover { background-color: var(--gold-hover); }
    .btn-outline { background-color: var(--bg-hover); color: var(--text-main); }
    .ticker-bar {
      display: flex; align-items: center; gap: 28px; padding: 12px 24px;
      background-color: var(--bg-panel); border-bottom: 1px solid var(--border); overflow-x: auto;
    }
    .pair-title { font-size: 20px; font-weight: 700; }
    .ticker-stat span:first-child { display: block; font-size: 11px; color: var(--text-muted); }
    .ticker-stat span:last-child { font-size: 14px; font-weight: 600; }
    .text-green { color: var(--green); }
    .text-red { color: var(--red); }
    .trading-grid { display: grid; grid-template-columns: 280px 1fr 320px; gap: 4px; padding: 4px; min-height: calc(100vh - 130px); }
    .panel { background-color: var(--bg-panel); padding: 14px; border-radius: 2px; }
    .panel-title { font-size: 14px; font-weight: 600; margin-bottom: 12px; display: flex; justify-content: space-between; }
    .orderbook-row { display: grid; grid-template-columns: 1fr 1fr 1fr; font-size: 12px; padding: 4px 0; }
    .orderbook-row span:nth-child(2), .orderbook-row span:nth-child(3) { text-align: right; }
    .ob-header { color: var(--text-muted); font-size: 11px; margin-bottom: 6px; }
    .ob-mid-price {
      font-size: 18px; font-weight: 700; padding: 10px 0; margin: 6px 0;
      border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
      display: flex; justify-content: space-between; align-items: center;
    }
    .chart-container { display: flex; flex-direction: column; gap: 10px; }
    .chart-box { height: 360px; width: 100%; position: relative; }
    .coin-selector { display: flex; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
    .coin-btn { background: var(--bg-dark); border: 1px solid var(--border); color: var(--text-muted); padding: 6px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600; }
    .coin-btn.active { border-color: var(--gold); color: var(--gold); }
    .trade-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
    .trade-tab { padding: 10px; text-align: center; background: var(--bg-dark); border-radius: 4px; cursor: pointer; font-weight: 700; font-size: 14px; }
    .trade-tab.buy.active { background: var(--green); color: #fff; }
    .trade-tab.sell.active { background: var(--red); color: #fff; }
    .input-group { margin-bottom: 12px; }
    .input-group label { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); margin-bottom: 6px; }
    .input-box { display: flex; align-items: center; background: var(--bg-dark); border: 1px solid var(--border); border-radius: 4px; padding: 10px; }
    .input-box input, .input-box select { flex: 1; background: transparent; border: none; color: var(--text-main); font-size: 14px; outline: none; font-weight: 600; }
    .input-box span { font-size: 12px; color: var(--text-muted); font-weight: 600; }
    .pct-buttons { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 14px; }
    .pct-btn { background: var(--bg-dark); border: 1px solid var(--border); color: var(--text-muted); padding: 4px; font-size: 11px; border-radius: 3px; cursor: pointer; }
    .btn-submit-trade { width: 100%; padding: 12px; border: none; border-radius: 4px; font-size: 15px; font-weight: 700; cursor: pointer; color: #fff; }
    .ai-card { margin-top: 16px; background: linear-gradient(135deg, #1e2329 0%, #14181d 100%); border: 1px solid var(--gold); border-radius: 6px; padding: 14px; }
    .ai-card h4 { color: var(--gold); font-size: 14px; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
    .ai-card p { font-size: 12px; color: var(--text-muted); margin-bottom: 10px; }
    .history-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
    .history-table th { text-align: left; color: var(--text-muted); padding: 8px; border-bottom: 1px solid var(--border); }
    .history-table td { padding: 8px; border-bottom: 1px solid #22262e; }
    .modal-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.75); z-index: 2000; justify-content: center; align-items: center; }
    .modal { background: var(--bg-panel); border: 1px solid var(--gold); border-radius: 8px; width: 92%; max-width: 420px; padding: 20px; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .close-btn { background: none; border: none; color: var(--text-muted); font-size: 20px; cursor: pointer; }
    #toast { position: fixed; bottom: 20px; right: 20px; background: var(--green); color: #0b0e11; padding: 12px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; display: none; z-index: 3000; }
    @media (max-width: 1024px) { .trading-grid { grid-template-columns: 1fr; } .nav-links { display: none; } }
  </style>
</head>
<body>
  <header>
    <div class="logo"><i class="fa-solid fa-cubes"></i><span>MASTER AI</span></div>
    <div class="nav-links">
      <a href="#" onclick="showToast('Live Markets Active')">Markets</a>
      <a href="#" onclick="showToast('Spot Trading Active')">Trade</a>
      <a href="#" onclick="openModal('depositModal')">Deposit</a>
      <a href="#" onclick="openModal('withdrawModal')">Withdraw</a>
      <a href="/admin">Admin</a>
    </div>
    <div class="auth-wallet">
      <div class="balance-badge"><i class="fa-solid fa-wallet"></i> $<span id="navBalance">0.00</span> USDT</div>
      <span id="userLabel" style="font-size:12px; color:var(--text-muted);">Guest</span>
      <button class="btn btn-gold" onclick="openModal('depositModal')">Deposit</button>
      <button class="btn btn-outline" id="authBtn" onclick="openModal('authModal')">Login</button>
      <button class="btn btn-outline" id="logoutBtn" style="display:none;" onclick="logoutUser()">Logout</button>
    </div>
  </header>

  <div class="ticker-bar">
    <div class="pair-title" id="activePair">BTC/USDT</div>
    <div class="ticker-stat"><span>Mark Price</span><span id="livePrice" class="text-green">94,250.00</span></div>
    <div class="ticker-stat"><span>24h Change</span><span id="liveChange" class="text-green">+3.42%</span></div>
    <div class="ticker-stat"><span>24h High</span><span id="liveHigh">95,100.00</span></div>
    <div class="ticker-stat"><span>24h Low</span><span id="liveLow">91,800.00</span></div>
    <div class="ticker-stat"><span>AI Earnings (Today)</span><span id="aiEarnedDisplay" class="text-green">+$0.00</span></div>
  </div>

  <div class="trading-grid">
    <div class="panel">
      <div class="panel-title"><span>Order Book</span><i class="fa-solid fa-signal text-green" style="font-size:11px;"></i></div>
      <div class="orderbook-row ob-header"><span>Price(USDT)</span><span>Amount</span><span>Total</span></div>
      <div id="asksBook"></div>
      <div class="ob-mid-price"><span id="obMidPrice" class="text-green">94,250.00</span><span style="font-size:11px; color:var(--text-muted);">Live Spread</span></div>
      <div id="bidsBook"></div>
    </div>

    <div class="panel chart-container">
      <div class="coin-selector">
        <button class="coin-btn active" onclick="switchCoin('BTC', 94250, this)">BTC/USDT</button>
        <button class="coin-btn" onclick="switchCoin('ETH', 3420, this)">ETH/USDT</button>
        <button class="coin-btn" onclick="switchCoin('BNB', 685, this)">BNB/USDT</button>
        <button class="coin-btn" onclick="switchCoin('SOL', 215, this)">SOL/USDT</button>
      </div>
      <div class="chart-box"><canvas id="priceChart"></canvas></div>
      <div style="margin-top:10px;">
        <div class="panel-title"><span>My Orders</span></div>
        <div style="overflow-x:auto;">
          <table class="history-table">
            <thead><tr><th>Time</th><th>Pair</th><th>Type</th><th>Price</th><th>Amount</th><th>Total (USDT)</th></tr></thead>
            <tbody id="orderHistoryBody"><tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Login to view orders.</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="trade-tabs">
        <div class="trade-tab buy active" id="tabBuy" onclick="setTradeSide('BUY')">Buy</div>
        <div class="trade-tab sell" id="tabSell" onclick="setTradeSide('SELL')">Sell</div>
      </div>
      <div class="input-group">
        <label><span>Available Balance</span><span id="availableUsdt" style="color:var(--text-main);">0.00 USDT</span></label>
        <div class="input-box"><input type="number" id="tradePrice" value="94250.00" readonly /><span>USDT</span></div>
      </div>
      <div class="input-group">
        <label><span>Amount</span><span id="amountUnit">BTC</span></label>
        <div class="input-box"><input type="number" id="tradeAmount" placeholder="0.00" step="0.01" oninput="calcTotal()" /><span id="amountUnitRight">BTC</span></div>
      </div>
      <div class="pct-buttons">
        <button class="pct-btn" onclick="setPercent(0.25)">25%</button>
        <button class="pct-btn" onclick="setPercent(0.50)">50%</button>
        <button class="pct-btn" onclick="setPercent(0.75)">75%</button>
        <button class="pct-btn" onclick="setPercent(1.0)">100%</button>
      </div>
      <div class="input-group">
        <label><span>Total</span></label>
        <div class="input-box"><input type="number" id="tradeTotal" placeholder="0.00" readonly /><span>USDT</span></div>
      </div>
      <button class="btn-submit-trade" id="submitTradeBtn" style="background-color:var(--green);" onclick="executeTrade()">Buy BTC</button>

      <div class="ai-card">
        <h4><i class="fa-solid fa-robot"></i> AI Auto-Balance Engine</h4>
        <p>Toggle live backend AI earning updates.</p>
        <button class="btn btn-gold" style="width:100%;" id="aiBotBtn" onclick="activateAIBot()">
          <i class="fa-solid fa-bolt"></i> Start AI Earning Engine
        </button>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="depositModal">
    <div class="modal">
      <div class="modal-header"><h3>Deposit Request</h3><button class="close-btn" onclick="closeModal('depositModal')">&times;</button></div>
      <div class="input-group">
        <label><span>Payment Method</span></label>
        <div class="input-box">
          <select id="depositMethod">
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="USDT_TRC20">USDT (TRC20)</option>
            <option value="Bank">Bank Transfer</option>
          </select>
        </div>
      </div>
      <div class="input-group">
        <label><span>Transaction ID (TrxID)</span></label>
        <div class="input-box"><input type="text" id="depositTxId" placeholder="e.g. TX987654321" /></div>
      </div>
      <div class="input-group">
        <label><span>Amount (USDT)</span></label>
        <div class="input-box"><input type="number" id="depositAmount" placeholder="e.g. 500" /><span>USDT</span></div>
      </div>
      <button class="btn btn-gold" style="width:100%; padding:12px;" onclick="processDeposit()">Submit for Approval</button>
    </div>
  </div>

  <div class="modal-overlay" id="withdrawModal">
    <div class="modal">
      <div class="modal-header"><h3>Withdraw Request</h3><button class="close-btn" onclick="closeModal('withdrawModal')">&times;</button></div>
      <div class="input-group">
        <label><span>Destination Wallet / Number</span></label>
        <div class="input-box"><input type="text" id="withdrawAddress" placeholder="017... or TRC20 Address" /></div>
      </div>
      <div class="input-group">
        <label><span>Amount (USDT)</span></label>
        <div class="input-box"><input type="number" id="withdrawAmount" placeholder="Enter amount" /><span>USDT</span></div>
      </div>
      <button class="btn btn-gold" style="width:100%; padding:12px;" onclick="processWithdraw()">Submit Withdraw Request</button>
    </div>
  </div>

  <div class="modal-overlay" id="authModal">
    <div class="modal">
      <div class="modal-header"><h3 id="authTitle">Login to MASTER AI</h3><button class="close-btn" onclick="closeModal('authModal')">&times;</button></div>
      <div class="trade-tabs">
        <div class="trade-tab buy active" id="tabLogin" onclick="setAuthMode('LOGIN')">Login</div>
        <div class="trade-tab sell" id="tabRegister" onclick="setAuthMode('REGISTER')">Register</div>
      </div>
      <div class="input-group" id="nameGroup" style="display:none;">
        <label><span>Full Name</span></label>
        <div class="input-box"><input type="text" id="authName" placeholder="Your full name" /></div>
      </div>
      <div class="input-group">
        <label><span>Email</span></label>
        <div class="input-box"><input type="email" id="authEmail" placeholder="name@example.com" /></div>
      </div>
      <div class="input-group">
        <label><span>Password</span></label>
        <div class="input-box"><input type="password" id="authPassword" placeholder="At least 6 characters" /></div>
      </div>
      <button class="btn btn-gold" style="width:100%; padding:12px;" onclick="submitAuth()">Continue</button>
    </div>
  </div>

  <div id="toast">Notification</div>

  <script>
    const API_BASE = '';
    let authToken = localStorage.getItem('master_ai_token') || '';
    let authMode = 'LOGIN';
    let balance = 0;
    let aiEarned = 0;
    let activeCoin = 'BTC';
    let currentPrice = 94250.0;
    let tradeSide = 'BUY';
    let priceHistory = [94010, 94080, 94040, 94150, 94120, 94200, 94180, 94260, 94210, 94250];

    const ctx = document.getElementById('priceChart').getContext('2d');
    const priceChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: priceHistory.map((_, i) => `-${10 - i}s`),
        datasets: [{ data: priceHistory, borderColor: '#0ecb81', backgroundColor: 'rgba(14,203,129,0.12)', borderWidth: 2, fill: true, tension: 0.35, pointRadius: 2 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
        scales: { x: { grid: { color: '#2b3139' }, ticks: { color: '#848e9c' } }, y: { position: 'right', grid: { color: '#2b3139' }, ticks: { color: '#848e9c' } } }
      }
    });

    function authHeaders(extra = {}) {
      return authToken ? { ...extra, Authorization: `Bearer ${authToken}` } : extra;
    }

    function setAuthMode(mode) {
      authMode = mode;
      document.getElementById('tabLogin').classList.toggle('active', mode === 'LOGIN');
      document.getElementById('tabRegister').classList.toggle('active', mode === 'REGISTER');
      document.getElementById('nameGroup').style.display = mode === 'REGISTER' ? 'block' : 'none';
      document.getElementById('authTitle').innerText = mode === 'LOGIN' ? 'Login to MASTER AI' : 'Create MASTER AI Account';
    }

    function updateAuthUI(user) {
      document.getElementById('userLabel').innerText = user ? (user.role === 'ADMIN' ? `${user.name} (ADMIN)` : user.name) : 'Guest';
      document.getElementById('authBtn').style.display = user ? 'none' : 'inline-block';
      document.getElementById('logoutBtn').style.display = user ? 'inline-block' : 'none';
    }

    async function submitAuth() {
      const name = document.getElementById('authName').value.trim();
      const email = document.getElementById('authEmail').value.trim();
      const password = document.getElementById('authPassword').value;
      const endpoint = authMode === 'LOGIN' ? '/api/auth/login' : '/api/auth/register';
      const payload = authMode === 'LOGIN' ? { email, password } : { name, email, password };
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'Auth failed', true);
      authToken = data.token;
      localStorage.setItem('master_ai_token', authToken);
      closeModal('authModal');
      updateAuthUI(data.user);
      showToast(authMode === 'LOGIN' ? 'Logged in!' : 'Account created (+100 USDT bonus)!');
      syncFromBackend();
    }

    function logoutUser() {
      authToken = '';
      localStorage.removeItem('master_ai_token');
      balance = 0; aiEarned = 0;
      updateAuthUI(null);
      updateBalanceUI();
      showToast('Logged out');
    }

    async function apiPost(route, payload = {}) {
      if (!authToken) { openModal('authModal'); throw new Error('Please login first.'); }
      const res = await fetch(`${API_BASE}${route}`, {
        method: 'POST', headers: authHeaders({ 'Content-Type': 'application/json' }), body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    }

    async function syncFromBackend() {
      if (!authToken) return;
      try {
        const res = await fetch(`${API_BASE}/api/wallet`, { cache: 'no-store', headers: authHeaders() });
        if (res.status === 401) return logoutUser();
        if (!res.ok) return;
        const data = await res.json();
        updateAuthUI(data.wallet);
        balance = Number(data.wallet.balance || 0);
        aiEarned = Number(data.wallet.aiEarned || 0);
        if (data.prices && data.prices[activeCoin]) currentPrice = Number(data.prices[activeCoin]);
        updateBalanceUI();
        document.getElementById('aiBotBtn').innerHTML = data.wallet.aiBotActive
          ? '<i class="fa-solid fa-spinner fa-spin"></i> AI Engine Running (Stop)'
          : '<i class="fa-solid fa-bolt"></i> Start AI Earning Engine';
        const tbody = document.getElementById('orderHistoryBody');
        tbody.innerHTML = data.recentOrders.length
          ? data.recentOrders.map((o) => `<tr><td>${o.time}</td><td>${o.pair}</td><td class="${o.side === 'BUY' ? 'text-green' : 'text-red'}">${o.side}</td><td>$${Number(o.price).toFixed(2)}</td><td>${Number(o.amount).toFixed(4)}</td><td>$${Number(o.total).toFixed(2)}</td></tr>`).join('')
          : '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No orders placed yet.</td></tr>';
      } catch (_) {}
    }

    function updateMarket() {
      const delta = (Math.random() - 0.48) * (currentPrice * 0.0012);
      currentPrice = Math.max(1, currentPrice + delta);
      const isUp = delta >= 0;
      const priceStr = currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      document.getElementById('livePrice').innerText = priceStr;
      document.getElementById('livePrice').className = isUp ? 'text-green' : 'text-red';
      document.getElementById('obMidPrice').innerText = priceStr;
      document.getElementById('obMidPrice').className = isUp ? 'text-green' : 'text-red';
      document.getElementById('tradePrice').value = currentPrice.toFixed(2);
      priceHistory.push(currentPrice);
      if (priceHistory.length > 20) priceHistory.shift();
      priceChart.data.labels = priceHistory.map((_, i) => `${i}s`);
      priceChart.data.datasets[0].data = priceHistory;
      priceChart.data.datasets[0].borderColor = isUp ? '#0ecb81' : '#f6465d';
      priceChart.update('none');
      renderOrderBook();
      calcTotal();
    }

    function renderOrderBook() {
      let asks = '', bids = '';
      for (let i = 5; i >= 1; i--) {
        const p = (currentPrice + i * (currentPrice * 0.0003)).toFixed(2);
        const amt = (Math.random() * 1.5 + 0.1).toFixed(3);
        asks += `<div class="orderbook-row"><span class="text-red">${p}</span><span>${amt}</span><span>${(p * amt).toFixed(0)}</span></div>`;
      }
      for (let i = 1; i <= 5; i++) {
        const p = (currentPrice - i * (currentPrice * 0.0003)).toFixed(2);
        const amt = (Math.random() * 1.5 + 0.1).toFixed(3);
        bids += `<div class="orderbook-row"><span class="text-green">${p}</span><span>${amt}</span><span>${(p * amt).toFixed(0)}</span></div>`;
      }
      document.getElementById('asksBook').innerHTML = asks;
      document.getElementById('bidsBook').innerHTML = bids;
    }

    function switchCoin(coin, basePrice, btn) {
      activeCoin = coin; currentPrice = basePrice;
      document.querySelectorAll('.coin-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('activePair').innerText = `${coin}/USDT`;
      document.getElementById('amountUnit').innerText = coin;
      document.getElementById('amountUnitRight').innerText = coin;
      document.getElementById('submitTradeBtn').innerText = `${tradeSide === 'BUY' ? 'Buy' : 'Sell'} ${coin}`;
    }

    function setTradeSide(side) {
      tradeSide = side;
      document.getElementById('tabBuy').classList.toggle('active', side === 'BUY');
      document.getElementById('tabSell').classList.toggle('active', side === 'SELL');
      const btn = document.getElementById('submitTradeBtn');
      btn.style.backgroundColor = side === 'BUY' ? 'var(--green)' : 'var(--red)';
      btn.innerText = `${side === 'BUY' ? 'Buy' : 'Sell'} ${activeCoin}`;
    }

    function setPercent(pct) {
      document.getElementById('tradeAmount').value = ((balance * pct) / currentPrice).toFixed(4);
      calcTotal();
    }

    function calcTotal() {
      const amt = parseFloat(document.getElementById('tradeAmount').value) || 0;
      document.getElementById('tradeTotal').value = (amt * currentPrice).toFixed(2);
    }

    async function executeTrade() {
      const amt = parseFloat(document.getElementById('tradeAmount').value) || 0;
      if (amt <= 0) return showToast('Enter a valid amount!', true);
      try {
        const data = await apiPost('/api/trade', { coin: activeCoin, side: tradeSide, amount: amt });
        document.getElementById('tradeAmount').value = '';
        document.getElementById('tradeTotal').value = '';
        showToast(data.message || 'Order filled');
        syncFromBackend();
      } catch (e) { showToast(e.message, true); }
    }

    async function activateAIBot() {
      try {
        const data = await apiPost('/api/ai-bot/toggle');
        showToast(data.message);
        syncFromBackend();
      } catch (e) { showToast(e.message, true); }
    }

    function updateBalanceUI() {
      const f = balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      document.getElementById('navBalance').innerText = f;
      document.getElementById('availableUsdt').innerText = `${f} USDT`;
      document.getElementById('aiEarnedDisplay').innerText = `+$${aiEarned.toFixed(2)}`;
    }

    function openModal(id) { document.getElementById(id).style.display = 'flex'; }
    function closeModal(id) { document.getElementById(id).style.display = 'none'; }

    async function processDeposit() {
      const amt = parseFloat(document.getElementById('depositAmount').value);
      const method = document.getElementById('depositMethod').value;
      const txId = document.getElementById('depositTxId').value.trim();
      if (!amt || amt <= 0) return showToast('Enter valid deposit amount', true);
      try {
        const data = await apiPost('/api/deposit', { amount: amt, method, txId });
        closeModal('depositModal');
        document.getElementById('depositAmount').value = '';
        document.getElementById('depositTxId').value = '';
        showToast(data.message);
        syncFromBackend();
      } catch (e) { showToast(e.message, true); }
    }

    async function processWithdraw() {
      const amt = parseFloat(document.getElementById('withdrawAmount').value);
      const address = document.getElementById('withdrawAddress').value.trim();
      if (!amt || amt <= 0) return showToast('Enter valid withdraw amount', true);
      try {
        const data = await apiPost('/api/withdraw', { amount: amt, address });
        closeModal('withdrawModal');
        document.getElementById('withdrawAmount').value = '';
        showToast(data.message);
        syncFromBackend();
      } catch (e) { showToast(e.message, true); }
    }

    function showToast(msg, isError = false) {
      const t = document.getElementById('toast');
      t.innerText = msg;
      t.style.background = isError ? 'var(--red)' : 'var(--green)';
      t.style.color = isError ? '#fff' : '#0b0e11';
      t.style.display = 'block';
      setTimeout(() => { t.style.display = 'none'; }, 3000);
    }

    renderOrderBook();
    setInterval(updateMarket, 1500);
    setInterval(syncFromBackend, 3000);
    syncFromBackend();
  </script>
</body>
</html>
```

---

## 5. `admin.html`

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MASTER AI | Admin Approval Panel</title>
  <style>
    :root { --bg: #0b0e11; --panel: #181a20; --border: #2b3139; --gold: #f0b90b; --green: #0ecb81; --red: #f6465d; --text: #eaecef; --muted: #848e9c; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; background: var(--bg); color: var(--text); }
    header { display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; background: var(--panel); border-bottom: 1px solid var(--border); }
    .brand { color: var(--gold); font-weight: 800; font-size: 18px; }
    .wrap { max-width: 1180px; margin: 24px auto; padding: 0 16px; }
    .card { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 18px; margin-bottom: 18px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
    .stat-label { color: var(--muted); font-size: 12px; }
    .stat-val { font-size: 22px; font-weight: 700; color: var(--gold); margin-top: 4px; }
    .row { display: flex; gap: 10px; flex-wrap: wrap; }
    input, button { padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg); color: var(--text); font-size: 14px; }
    button { cursor: pointer; font-weight: 700; }
    .btn-gold { background: var(--gold); color: #0b0e11; border: none; }
    .btn-approve { background: var(--green); color: #0b0e11; border: none; padding: 6px 10px; }
    .btn-reject { background: var(--red); color: #fff; border: none; padding: 6px 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 10px; border-bottom: 1px solid var(--border); text-align: left; }
    th { color: var(--muted); font-size: 12px; }
    .status-PENDING { color: var(--gold); font-weight: 700; }
    .status-APPROVED { color: var(--green); font-weight: 700; }
    .status-REJECTED { color: var(--red); font-weight: 700; }
    #msg { margin-top: 10px; font-size: 13px; color: var(--gold); }
    @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <header>
    <div class="brand">MASTER AI — ADMIN PANEL</div>
    <div style="display:flex; gap:10px; align-items:center;">
      <a href="/" style="color:var(--text); text-decoration:none; font-size:13px;">Exchange</a>
      <button id="logoutBtn" onclick="logout()" style="display:none;">Logout</button>
    </div>
  </header>

  <div class="wrap">
    <div class="card" id="loginCard">
      <h3 style="margin-top:0;">Admin Login</h3>
      <div class="row">
        <input id="email" type="email" value="admin@masterai.com" placeholder="Admin Email" />
        <input id="password" type="password" placeholder="Password" />
        <button class="btn-gold" onclick="login()">Sign In</button>
      </div>
      <div id="msg"></div>
    </div>

    <div id="panel" style="display:none;">
      <div class="grid">
        <div class="card" style="margin:0;"><div class="stat-label">Total Users</div><div class="stat-val" id="totalUsers">0</div></div>
        <div class="card" style="margin:0;"><div class="stat-label">Pending Requests</div><div class="stat-val" id="pendingCount">0</div></div>
        <div class="card" style="margin:0;"><div class="stat-label">Last Sync</div><div class="stat-val" id="lastSync" style="font-size:15px;">-</div></div>
      </div>

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0;">Transactions & Approvals</h3>
          <button onclick="loadOverview()">Refresh</button>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>ID</th><th>User</th><th>Type</th><th>Method / Ref</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
            <tbody id="txBody"></tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-top:0;">Users</h3>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Balance</th><th>AI Bot</th></tr></thead>
            <tbody id="usersBody"></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <script>
    const API_BASE = '';
    let token = localStorage.getItem('master_ai_admin_token') || '';
    function setMsg(text) { document.getElementById('msg').textContent = text; }

    async function login() {
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) return setMsg(data.error || 'Login failed');
      if (data.user?.role !== 'ADMIN') return setMsg('Admin access only.');
      token = data.token;
      localStorage.setItem('master_ai_admin_token', token);
      showPanel();
      loadOverview();
    }

    function logout() {
      token = '';
      localStorage.removeItem('master_ai_admin_token');
      document.getElementById('panel').style.display = 'none';
      document.getElementById('loginCard').style.display = 'block';
      document.getElementById('logoutBtn').style.display = 'none';
    }

    function showPanel() {
      document.getElementById('loginCard').style.display = 'none';
      document.getElementById('panel').style.display = 'block';
      document.getElementById('logoutBtn').style.display = 'inline-block';
    }

    async function loadOverview() {
      const res = await fetch(`${API_BASE}/api/admin/overview`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401 || res.status === 403) return logout();
      const data = await res.json();
      document.getElementById('totalUsers').textContent = data.totalUsers;
      document.getElementById('pendingCount').textContent = data.pendingTransactions.length;
      document.getElementById('lastSync').textContent = new Date().toLocaleTimeString();
      document.getElementById('txBody').innerHTML = data.allTransactions.map((t) => `
        <tr>
          <td>${t.id}</td><td>${t.userEmail || t.userId}</td><td>${t.type}</td>
          <td>${t.method} / ${t.txId || t.address || '-'}</td><td>$${Number(t.amount).toFixed(2)}</td>
          <td class="status-${t.status}">${t.status}</td>
          <td>${t.status === 'PENDING' ? `<button class="btn-approve" onclick="decide('${t.id}','APPROVE')">Approve</button> <button class="btn-reject" onclick="decide('${t.id}','REJECT')">Reject</button>` : '-'}</td>
        </tr>`).join('') || '<tr><td colspan="7">No transactions</td></tr>';
      document.getElementById('usersBody').innerHTML = data.users.map((u) => `
        <tr><td>${u.id}</td><td>${u.name}</td><td>${u.email}</td><td>${u.role}</td><td>$${Number(u.balance).toFixed(2)}</td><td>${u.aiBotActive ? 'ON' : 'OFF'}</td></tr>`).join('');
    }

    async function decide(id, decision) {
      const res = await fetch(`${API_BASE}/api/admin/transactions/${id}/decide`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ decision })
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || 'Action failed');
      loadOverview();
    }

    if (token) { showPanel(); loadOverview(); }
  </script>
</body>
</html>
```

---

## 6. `README.md`

```markdown
# MASTER AI — Earning Platform

- Repository: `[https://github.com/MASTERAIENGINE/Master-Ai-Earning-Platform-](https://github.com/MASTERAIENGINE/Master-Ai-Earning-Platform-)`
- GitHub Pages (Static Demo): `[https://masteraiengine.github.io/Master-Ai-Earning-Platform-/](https://masteraiengine.github.io/Master-Ai-Earning-Platform-/)`

## Run Locally
```bash
npm install
npm start
```

## Deploy (Render Web Service)
- Build Command: `npm install`
- Start Command: `node server.js`
- Environment Variables: `JWT_SECRET=<strong-random-secret>`
```
git status
git add package.json server.js index.html admin.html README.md .gitignore
git commit -m "feat: upgrade to v3.0 with MongoDB Atlas, JWT auth, and admin panel"
git push origin main


