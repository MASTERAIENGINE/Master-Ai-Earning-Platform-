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

