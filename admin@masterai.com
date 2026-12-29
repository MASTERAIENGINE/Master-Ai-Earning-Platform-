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

// মার্কেট প্রাইস ও AI বট অটো-আর্নিং লুপ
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

// Auth Middleware
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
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

// ১. Register & Login
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Valid name, email & 6+ char password required.' });
  }
  const normalizedEmail = String(email).trim().toLowerCase();
  if (state.users.some((u) => u.email === normalizedEmail)) {
    return res.status(409).json({ error: 'Email already registered.' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = {
    id: `USR-${Date.now()}`,
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'USER',
    balance: 100.0, // সাইন-আপ বোনাস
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

// ২. User Wallet & Live Prices
app.get('/api/wallet', auth, (req, res) => {
  const u = req.user;
  res.json({
    wallet: { id: u.id, name: u.name, email: u.email, role: u.role, balance: u.balance, aiEarned: u.aiEarned, aiBotActive: u.aiBotActive },
    prices: state.marketPrices,
    recentOrders: state.orders.filter((o) => o.userId === u.id).slice(0, 30),
    recentTransactions: state.transactions.filter((t) => t.userId === u.id).slice(0, 30)
  });
});

// ৩. Deposit Request (Admin Approval এর জন্য PENDING থাকবে)
app.post('/api/deposit', auth, (req, res) => {
  const amount = Number(req.body?.amount);
  const method = String(req.body?.method || 'bKash').slice(0, 30);
  const txId = String(req.body?.txId || '').trim();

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

// ৪. Withdraw Request
app.post('/api/withdraw', auth, (req, res) => {
  const amount = Number(req.body?.amount);
  const address = String(req.body?.address || '').trim();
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

// ৫. Trade & AI Bot Toggle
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

  req.user.balance = side === 'BUY'
    ? Number((req.user.balance - total).toFixed(2))
    : Number((req.user.balance + total).toFixed(2));

  const order = { id: `ORD-${Date.now()}`, userId: req.user.id, pair: `${coin}/USDT`, side, price, amount, total, time: new Date().toLocaleTimeString() };
  state.orders.unshift(order);
  saveState();
  res.json({ message: `${side} filled`, balance: req.user.balance, order });
});

app.post('/api/ai-bot/toggle', auth, (req, res) => {
  req.user.aiBotActive = !req.user.aiBotActive;
  saveState();
  res.json({ aiBotActive: req.user.aiBotActive, message: req.user.aiBotActive ? 'AI Engine ON' : 'AI Engine OFF' });
});

// ৬. ADMIN APPROVAL APIs
app.get('/api/admin/overview', auth, adminOnly, (req, res) => {
  res.json({
    totalUsers: state.users.length,
    users: state.users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, balance: u.balance, aiBotActive: u.aiBotActive })),
    pendingTransactions: state.transactions.filter((t) => t.status === 'PENDING'),
    allTransactions: state.transactions.slice(0, 50)
  });
});

app.post('/api/admin/transactions/:id/decide', auth, adminOnly, (req, res) => {
  const { decision } = req.body || {}; // 'APPROVE' or 'REJECT'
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
      user.balance = Number((user.balance + tx.amount).toFixed(2)); // রিফান্ড
    }
  } else {
    return res.status(400).json({ error: 'Decision must be APPROVE or REJECT.' });
  }

  tx.processedAt = new Date().toLocaleString();
  saveState();
  res.json({ message: `${tx.id} ${tx.status}`, transaction: tx, userBalance: user.balance });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.listen(PORT, () => console.log(`MASTER AI v2.0 running on port ${PORT}`));
