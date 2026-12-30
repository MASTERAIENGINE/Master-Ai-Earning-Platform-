const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// In-Memory Database ( MongoDB / PostgreSQL যুক্ত করতে পারবেন)
let userWallet = {
    userId: 'MASTER_AI_USER_01',
    balance: 10000.00,
    aiEarned: 0.00,
    aiBotActive: false,
    updatedAt: new Date().toISOString()
};

let transactions = [];
let orders = [];
let marketPrices = {
    BTC: 94250.00,
    ETH: 3420.00,
    BNB: 685.00,
    SOL: 215.00
};

// 
setInterval(() => {
    Object.keys(marketPrices).forEach(coin => {
        const volatility = marketPrices[coin] * 0.0012;
        const delta = (Math.random() - 0.48) * volatility;
        marketPrices[coin] = Math.max(1, parseFloat((marketPrices[coin] + delta).toFixed(2)));
    });

    // AI Bot 
    if (userWallet.aiBotActive) {
        const profit = parseFloat((Math.random() * 12.5 + 1.5).toFixed(2));
        userWallet.balance = parseFloat((userWallet.balance + profit).toFixed(2));
        userWallet.aiEarned = parseFloat((userWallet.aiEarned + profit).toFixed(2));
        userWallet.updatedAt = new Date().toISOString();
    }
}, 2000);

// 1. Health Check Route
app.get('/api/status', (req, res) => {
    res.json({
        status: 'online',
        platform: 'MASTER AI Global Exchange',
        timestamp: new Date().toISOString()
    });
});

// 2. Get Wallet Balance & Live Prices
app.get('/api/wallet', (req, res) => {
    res.json({
        wallet: userWallet,
        prices: marketPrices,
        recentOrders: orders.slice(0, 20),
        recentTransactions: transactions.slice(0, 20)
    });
});

// 3. Deposit Endpoint (bKash, Nagad, USDT TRC20, Bank)
app.post('/api/deposit', (req, res) => {
    const { amount, method, txId } = req.body;
    const depositAmount = parseFloat(amount);

    if (!depositAmount || depositAmount <= 0) {
        return res.status(400).json({ error: 'Invalid deposit amount.' });
    }

    userWallet.balance = parseFloat((userWallet.balance + depositAmount).toFixed(2));
    userWallet.updatedAt = new Date().toISOString();

    const record = {
        id: 'DEP-' + Date.now(),
        type: 'DEPOSIT',
        method: method || 'USDT_TRC20',
        txId: txId || 'AUTO-' + Math.floor(Math.random() * 999999),
        amount: depositAmount,
        status: 'COMPLETED',
        time: new Date().toLocaleTimeString()
    };

    transactions.unshift(record);

    res.json({
        message: `+$${depositAmount.toFixed(2)} USDT deposited via ${record.method}`,
        wallet: userWallet,
        transaction: record
    });
});

// 4. Withdraw Endpoint
app.post('/api/withdraw', (req, res) => {
    const { amount, address, method } = req.body;
    const withdrawAmount = parseFloat(amount);

    if (!withdrawAmount || withdrawAmount <= 0) {
        return res.status(400).json({ error: 'Invalid withdraw amount.' });
    }
    if (!address || address.trim().length < 5) {
        return res.status(400).json({ error: 'Valid destination wallet/number required.' });
    }
    if (withdrawAmount > userWallet.balance) {
        return res.status(400).json({ error: 'Insufficient USDT balance.' });
    }

    userWallet.balance = parseFloat((userWallet.balance - withdrawAmount).toFixed(2));
    userWallet.updatedAt = new Date().toISOString();

    const record = {
        id: 'WDR-' + Date.now(),
        type: 'WITHDRAW',
        method: method || 'TRC20 / MFS',
        address: address.trim(),
        amount: withdrawAmount,
        status: 'PENDING_VERIFICATION',
        time: new Date().toLocaleTimeString()
    };

    transactions.unshift(record);

    res.json({
        message: `Withdraw request of $${withdrawAmount.toFixed(2)} USDT submitted!`,
        wallet: userWallet,
        transaction: record
    });
});

// 5. Place Trade Order (Buy / Sell)
app.post('/api/trade', (req, res) => {
    const { coin, side, amount } = req.body;
    const tradeAmount = parseFloat(amount);
    const pair = (coin || 'BTC').toUpperCase();
    const tradeSide = (side || 'BUY').toUpperCase();

    if (!marketPrices[pair]) {
        return res.status(400).json({ error: 'Unsupported coin pair.' });
    }
    if (!tradeAmount || tradeAmount <= 0) {
        return res.status(400).json({ error: 'Invalid trade amount.' });
    }

    const price = marketPrices[pair];
    const total = parseFloat((tradeAmount * price).toFixed(2));

    if (tradeSide === 'BUY' && total > userWallet.balance) {
        return res.status(400).json({ error: 'Insufficient USDT balance.' });
    }

    if (tradeSide === 'BUY') {
        userWallet.balance = parseFloat((userWallet.balance - total).toFixed(2));
    } else {
        userWallet.balance = parseFloat((userWallet.balance + total).toFixed(2));
    }
    userWallet.updatedAt = new Date().toISOString();

    const order = {
        id: 'ORD-' + Date.now(),
        pair: `${pair}/USDT`,
        side: tradeSide,
        price,
        amount: tradeAmount,
        total,
        time: new Date().toLocaleTimeString()
    };

    orders.unshift(order);

    res.json({
        message: `${tradeSide} Order Filled: ${tradeAmount} ${pair}`,
        wallet: userWallet,
        order
    });
});

// 6. Toggle AI Auto-Earning Engine
app.post('/api/ai-bot/toggle', (req, res) => {
    userWallet.aiBotActive = !userWallet.aiBotActive;
    userWallet.updatedAt = new Date().toISOString();

    res.json({
        message: userWallet.aiBotActive
            ? 'AI Auto-Balance Engine Activated!'
            : 'AI Auto-Balance Engine Paused.',
        aiBotActive: userWallet.aiBotActive,
        wallet: userWallet
    });
});

// Serve index.html on root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 MASTER AI Exchange Server running on http://localhost:${PORT}`);
});const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname), { dotfiles: 'ignore' }));

function loadState() {
  const fallback = {
    wallet: {
      userId: 'MASTER_AI_USER_01',
      balance: 10000.0,
      aiEarned: 0.0,
      aiBotActive: false,
      updatedAt: new Date().toISOString()
    },
    transactions: [],
    orders: [],
    marketPrices: {
      BTC: 94250.0,
      ETH: 3420.0,
      BNB: 685.0,
      SOL: 215.0
    }
  };

  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      return { ...fallback, ...parsed, wallet: { ...fallback.wallet, ...(parsed.wallet || {}) } };
    }
  } catch (err) {
    console.error('State read error:', err.message);
  }
  return fallback;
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

  if (state.wallet.aiBotActive) {
    const profit = Number((Math.random() * 12.5 + 1.5).toFixed(2));
    state.wallet.balance = Number((state.wallet.balance + profit).toFixed(2));
    state.wallet.aiEarned = Number((state.wallet.aiEarned + profit).toFixed(2));
    state.wallet.updatedAt = new Date().toISOString();
    saveState();
  }
}, 3000);

app.get('/api/status', (req, res) => {
  res.json({ status: 'online', platform: 'MASTER AI Earning Platform', timestamp: new Date().toISOString() });
});

app.get('/api/wallet', (req, res) => {
  res.json({
    wallet: state.wallet,
    prices: state.marketPrices,
    recentOrders: state.orders.slice(0, 30),
    recentTransactions: state.transactions.slice(0, 30)
  });
});

app.post('/api/deposit', (req, res) => {
  const amount = Number(req.body?.amount);
  const method = String(req.body?.method || 'USDT_TRC20').slice(0, 40);
  const txId = String(req.body?.txId || `AUTO-${Math.floor(Math.random() * 999999)}`).slice(0, 64);

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid deposit amount.' });
  }

  state.wallet.balance = Number((state.wallet.balance + amount).toFixed(2));
  state.wallet.updatedAt = new Date().toISOString();

  const record = {
    id: `DEP-${Date.now()}`,
    type: 'DEPOSIT',
    method,
    txId,
    amount,
    status: 'COMPLETED',
    time: new Date().toLocaleTimeString()
  };

  state.transactions.unshift(record);
  saveState();

  res.json({ message: `+$${amount.toFixed(2)} USDT deposited via ${method}`, wallet: state.wallet, transaction: record });
});

app.post('/api/withdraw', (req, res) => {
  const amount = Number(req.body?.amount);
  const address = String(req.body?.address || '').trim();
  const method = String(req.body?.method || 'TRC20 / MFS').slice(0, 40);

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid withdraw amount.' });
  }
  if (address.length < 5) {
    return res.status(400).json({ error: 'Valid destination wallet/number required.' });
  }
  if (amount > state.wallet.balance) {
    return res.status(400).json({ error: 'Insufficient USDT balance.' });
  }

  state.wallet.balance = Number((state.wallet.balance - amount).toFixed(2));
  state.wallet.updatedAt = new Date().toISOString();

  const record = {
    id: `WDR-${Date.now()}`,
    type: 'WITHDRAW',
    method,
    address,
    amount,
    status: 'PENDING_VERIFICATION',
    time: new Date().toLocaleTimeString()
  };

  state.transactions.unshift(record);
  saveState();

  res.json({ message: `Withdraw request of $${amount.toFixed(2)} USDT submitted!`, wallet: state.wallet, transaction: record });
});

app.post('/api/trade', (req, res) => {
  const coin = String(req.body?.coin || 'BTC').toUpperCase();
  const side = String(req.body?.side || 'BUY').toUpperCase();
  const amount = Number(req.body?.amount);

  if (!state.marketPrices[coin]) {
    return res.status(400).json({ error: 'Unsupported coin pair.' });
  }
  if (!['BUY', 'SELL'].includes(side)) {
    return res.status(400).json({ error: 'Invalid trade side.' });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid trade amount.' });
  }

  const price = state.marketPrices[coin];
  const total = Number((amount * price).toFixed(2));

  if (side === 'BUY' && total > state.wallet.balance) {
    return res.status(400).json({ error: 'Insufficient USDT balance.' });
  }

  state.wallet.balance =
    side === 'BUY'
      ? Number((state.wallet.balance - total).toFixed(2))
      : Number((state.wallet.balance + total).toFixed(2));
  state.wallet.updatedAt = new Date().toISOString();

  const order = {
    id: `ORD-${Date.now()}`,
    pair: `${coin}/USDT`,
    side,
    price,
    amount,
    total,
    time: new Date().toLocaleTimeString()
  };

  state.orders.unshift(order);
  saveState();

  res.json({ message: `${side} Order Filled: ${amount} ${coin}`, wallet: state.wallet, order });
});

app.post('/api/ai-bot/toggle', (req, res) => {
  state.wallet.aiBotActive = !state.wallet.aiBotActive;
  state.wallet.updatedAt = new Date().toISOString();
  saveState();

  res.json({
    message: state.wallet.aiBotActive ? 'AI Auto-Balance Engine Activated!' : 'AI Auto-Balance Engine Paused.',
    aiBotActive: state.wallet.aiBotActive,
    wallet: state.wallet
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`MASTER AI Earning Platform running on port ${PORT}`);
});
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'MASTER_AI_SUPER_SECRET_KEY_2026';
const MONGODB_URI = process.env.MONGODB_URI;

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname), { dotfiles: 'ignore' }));

// --- MongoDB Schemas ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
  balance: { type: Number, default: 100.0 },
  aiEarned: { type: Number, default: 0.0 },
  aiBotActive: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const txSchema = new mongoose.Schema({
  txRef: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userEmail: { type: String, required: true },
  type: { type: String, enum: ['DEPOSIT', 'WITHDRAW'], required: true },
  method: { type: String, required: true },
  txId: { type: String, default: '' },
  address: { type: String, default: '' },
  amount: { type: Number, required: true },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  createdAt: { type: Date, default: Date.now },
  processedAt: { type: Date }
});

const orderSchema = new mongoose.Schema({
  orderRef: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  pair: { type: String, required: true },
  side: { type: String, enum: ['BUY', 'SELL'], required: true },
  price: { type: Number, required: true },
  amount: { type: Number, required: true },
  total: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Transaction = mongoose.model('Transaction', txSchema);
const Order = mongoose.model('Order', orderSchema);

// Live simulated market prices
let marketPrices = { BTC: 94250.0, ETH: 3420.0, BNB: 685.0, SOL: 215.0 };

setInterval(async () => {
  Object.keys(marketPrices).forEach((coin) => {
    const delta = (Math.random() - 0.48) * (marketPrices[coin] * 0.0012);
    marketPrices[coin] = Math.max(1, Number((marketPrices[coin] + delta).toFixed(2)));
  });

  if (mongoose.connection.readyState === 1) {
    try {
      const profit = Number((Math.random() * 12.5 + 1.5).toFixed(2));
      await User.updateMany(
        { aiBotActive: true },
        { $inc: { balance: profit, aiEarned: profit } }
      );
    } catch (err) {
      console.error('AI loop error:', err.message);
    }
  }
}, 4000);

// Ensure default admin exists
async function seedAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@masterai.com').toLowerCase();
  const existing = await User.findOne({ email: adminEmail });
  if (!existing) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@2026', 10);
    await User.create({
      name: 'Master Admin',
      email: adminEmail,
      passwordHash,
      role: 'ADMIN',
      balance: 0
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  }
}

// Auth Middlewares
async function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id);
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

// --- API Routes ---
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    platform: 'MASTER AI Global Exchange v3.0',
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Valid name, email & 6+ char password required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) return res.status(409).json({ error: 'Email already registered.' });

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim().slice(0, 80),
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
      balance: 100.0
    });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, balance: user.balance }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, balance: user.balance }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/wallet', auth, async (req, res) => {
  const u = req.user;
  const [recentOrders, recentTransactions] = await Promise.all([
    Order.find({ userId: u._id }).sort({ createdAt: -1 }).limit(30),
    Transaction.find({ userId: u._id }).sort({ createdAt: -1 }).limit(30)
  ]);

  res.json({
    wallet: {
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      balance: Number(u.balance.toFixed(2)),
      aiEarned: Number(u.aiEarned.toFixed(2)),
      aiBotActive: u.aiBotActive
    },
    prices: marketPrices,
    recentOrders: recentOrders.map((o) => ({
      id: o.orderRef,
      pair: o.pair,
      side: o.side,
      price: o.price,
      amount: o.amount,
      total: o.total,
      time: new Date(o.createdAt).toLocaleTimeString()
    })),
    recentTransactions
  });
});

app.post('/api/deposit', auth, async (req, res) => {
  const amount = Number(req.body?.amount);
  const method = String(req.body?.method || 'bKash').slice(0, 30);
  const txId = String(req.body?.txId || '').trim().slice(0, 64);

  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount.' });
  if (txId.length < 4) return res.status(400).json({ error: 'Valid Transaction ID (TrxID) required.' });

  const tx = await Transaction.create({
    txRef: `DEP-${Date.now()}`,
    userId: req.user._id,
    userEmail: req.user.email,
    type: 'DEPOSIT',
    method,
    txId,
    amount,
    status: 'PENDING'
  });

  res.json({ message: 'Deposit submitted! Waiting for Admin approval.', transaction: tx });
});

app.post('/api/withdraw', auth, async (req, res) => {
  const amount = Number(req.body?.amount);
  const address = String(req.body?.address || '').trim().slice(0, 120);
  const method = String(req.body?.method || 'bKash/Nagad/TRC20').slice(0, 30);

  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'Invalid amount.' });
  if (address.length < 5) return res.status(400).json({ error: 'Valid wallet/number required.' });
  if (amount > req.user.balance) return res.status(400).json({ error: 'Insufficient balance.' });

  req.user.balance = Number((req.user.balance - amount).toFixed(2));
  await req.user.save();

  const tx = await Transaction.create({
    txRef: `WDR-${Date.now()}`,
    userId: req.user._id,
    userEmail: req.user.email,
    type: 'WITHDRAW',
    method,
    address,
    amount,
    status: 'PENDING'
  });

  res.json({ message: 'Withdraw request submitted!', balance: req.user.balance, transaction: tx });
});

app.post('/api/trade', auth, async (req, res) => {
  const coin = String(req.body?.coin || 'BTC').toUpperCase();
  const side = String(req.body?.side || 'BUY').toUpperCase();
  const amount = Number(req.body?.amount);

  if (!marketPrices[coin] || !['BUY', 'SELL'].includes(side) || !Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid trade parameters.' });
  }
  const price = marketPrices[coin];
  const total = Number((amount * price).toFixed(2));
  if (side === 'BUY' && total > req.user.balance) return res.status(400).json({ error: 'Insufficient balance.' });

  req.user.balance =
    side === 'BUY'
      ? Number((req.user.balance - total).toFixed(2))
      : Number((req.user.balance + total).toFixed(2));
  await req.user.save();

  const order = await Order.create({
    orderRef: `ORD-${Date.now()}`,
    userId: req.user._id,
    pair: `${coin}/USDT`,
    side,
    price,
    amount,
    total
  });

  res.json({ message: `${side} filled`, balance: req.user.balance, order });
});

app.post('/api/ai-bot/toggle', auth, async (req, res) => {
  req.user.aiBotActive = !req.user.aiBotActive;
  await req.user.save();
  res.json({
    aiBotActive: req.user.aiBotActive,
    message: req.user.aiBotActive ? 'AI Engine ON' : 'AI Engine OFF'
  });
});

// Admin APIs
app.get('/api/admin/overview', auth, adminOnly, async (req, res) => {
  const [users, allTransactions] = await Promise.all([
    User.find({}, 'name email role balance aiBotActive').sort({ createdAt: -1 }),
    Transaction.find().sort({ createdAt: -1 }).limit(50)
  ]);

  res.json({
    totalUsers: users.length,
    users: users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      balance: Number(u.balance.toFixed(2)),
      aiBotActive: u.aiBotActive
    })),
    pendingTransactions: allTransactions.filter((t) => t.status === 'PENDING'),
    allTransactions: allTransactions.map((t) => ({
      id: t.txRef,
      userEmail: t.userEmail,
      type: t.type,
      method: t.method,
      txId: t.txId,
      address: t.address,
      amount: t.amount,
      status: t.status
    }))
  });
});

app.post('/api/admin/transactions/:txRef/decide', auth, adminOnly, async (req, res) => {
  const { decision } = req.body || {};
  const tx = await Transaction.findOne({ txRef: req.params.txRef });
  if (!tx) return res.status(404).json({ error: 'Transaction not found.' });
  if (tx.status !== 'PENDING') return res.status(400).json({ error: 'Already processed.' });

  const user = await User.findById(tx.userId);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  if (decision === 'APPROVE') {
    tx.status = 'APPROVED';
    if (tx.type === 'DEPOSIT') user.balance = Number((user.balance + tx.amount).toFixed(2));
  } else if (decision === 'REJECT') {
    tx.status = 'REJECTED';
    if (tx.type === 'WITHDRAW') user.balance = Number((user.balance + tx.amount).toFixed(2));
  } else {
    return res.status(400).json({ error: 'Decision must be APPROVE or REJECT.' });
  }

  tx.processedAt = new Date();
  await Promise.all([tx.save(), user.save()]);
  res.json({ message: `${tx.txRef} ${tx.status}`, transaction: tx, userBalance: user.balance });
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));

async function start() {
  if (!MONGODB_URI) {
    console.warn('WARNING: MONGODB_URI is not set. Add it in Render Environment Variables.');
  } else {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB Atlas');
    await seedAdmin();
  }
  app.listen(PORT, () => console.log(`MASTER AI v3.0 running on port ${PORT}`));
}

start().catch((err) => {
  console.error('Startup error:', err);
  process.exit(1);
});
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const OWNER_EMAIL = (process.env.ADMIN_EMAIL || 'admin@masterai.com').trim().toLowerCase();

// 1. Verify JWT Authentication
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// 2. Verify Owner or Admin Authority
function requireOwnerOrAdmin(req, res, next) {
  const isOwner = req.user.email?.toLowerCase() === OWNER_EMAIL;
  const isAdmin = req.user.role === 'ADMIN';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'Forbidden: Owner or Admin authority required' });
  }
  next();
}

// 3. Verify Resource Ownership (User can only access their own data)
function requireOwnership(req, res, next) {
  const targetUserId = req.params.userId || req.body.userId;
  const isOwner = req.user.email?.toLowerCase() === OWNER_EMAIL || req.user.role === 'ADMIN';
  if (!isOwner && req.user.id !== targetUserId) {
    return res.status(403).json({ error: 'Forbidden: You can only access your own data' });
  }
  next();
}

// Example Usage in Routes
app.get('/api/wallet/:userId', requireAuth, requireOwnership, async (req, res) => {
  // Fetch and return wallet data for req.params.userId from MongoDB
});

app.post('/api/admin/transactions/:id/decide', requireAuth, requireOwnerOrAdmin, async (req, res) => {
  // Approve or reject transaction logic
});
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET;
const OWNER_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET in Environment Variables');
  process.exit(1);
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- Mongoose Schemas (v3.0) ---
const userSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
  balance: { type: Number, default: 0 }
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['DEPOSIT', 'WITHDRAW'], required: true },
  amount: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  decidedBy: { type: String, default: null }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);

// --- Auth & Ownership Middleware ---
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireOwnerOrAdmin(req, res, next) {
  const email = (req.user.email || '').toLowerCase();
  const isOwner = OWNER_EMAIL && email === OWNER_EMAIL;
  const isAdmin = req.user.role === 'ADMIN';
  if (!isOwner && !isAdmin) {
    return res.status(403).json({ error: 'Forbidden: Admin or Owner required' });
  }
  next();
}

function requireOwnership(req, res, next) {
  const targetId = req.params.userId || req.body.userId;
  const email = (req.user.email || '').toLowerCase();
  const isPrivileged = (OWNER_EMAIL && email === OWNER_EMAIL) || req.user.role === 'ADMIN';
  if (!isPrivileged && String(req.user.id) !== String(targetId)) {
    return res.status(403).json({ error: 'Forbidden: Own resource only' });
  }
  next();
}

// --- Health / Status ---
app.get('/api/status', async (req, res) => {
  const dbState = mongoose.connection.readyState; // 1 = connected
  res.json({
    version: '3.0.0',
    service: 'Master AI Earning Platform',
    dbConnected: dbState === 1
  });
});

// --- User Wallet ---
app.get('/api/wallet/:userId', requireAuth, requireOwnership, async (req, res) => {
  const user = await User.findById(req.params.userId).select('email role balance');
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

// --- Admin: Pending List ---
app.get('/api/admin/transactions', requireAuth, requireOwnerOrAdmin, async (req, res) => {
  const items = await Transaction.find().populate('userId', 'email balance').sort({ createdAt: -1 });
  res.json(items);
});

// --- Admin: Approve / Reject ---
app.post('/api/admin/transactions/:id/decide', requireAuth, requireOwnerOrAdmin, async (req, res) => {
  const { decision } = req.body; // 'APPROVED' | 'REJECTED'
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    return res.status(400).json({ error: 'Invalid decision' });
  }

  const tx = await Transaction.findById(req.params.id);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  if (tx.status !== 'PENDING') return res.status(409).json({ error: 'Already decided' });

  const user = await User.findById(tx.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  if (decision === 'APPROVED') {
    if (tx.type === 'DEPOSIT') {
      user.balance += tx.amount;
    } else if (tx.type === 'WITHDRAW') {
      if (user.balance < tx.amount) {
        return res.status(400).json({ error: 'Insufficient user balance' });
      }
      user.balance -= tx.amount;
    }
    await user.save();
  }

  tx.status = decision;
  tx.decidedBy = req.user.email || req.user.id;
  await tx.save();

  res.json({ transaction: tx, balance: user.balance });
});

// --- Start ---
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('MongoDB Atlas connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

