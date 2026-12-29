# MASTER AI — Global Crypto Exchange & AI Earning Platform

Repository: `https://github.com/MASTERAIENGINE/Master-Ai-Generated-Platform-`

A full-stack starter setup containing:
- `index.html` — Single-file Binance-inspired dark/gold UI with live simulated ticker, order book, Chart.js price graph, Buy/Sell panel, Deposit/Withdraw modals, and AI Auto-Balance Engine toggle.
- `package.json` — Node.js dependencies (`express`, `cors`).
- `server.js` — Express backend serving `index.html` and REST API endpoints for wallet balance, deposits, withdrawals, trades, and AI bot toggling.

---

## Project Structure

```text
Master-Ai-Generated-Platform-/
├── index.html
├── package.json
├── server.js
├── README.md
└── .gitignore
```

---

## 1. `package.json`

```json
{
  "name": "master-ai-exchange-backend",
  "version": "1.0.0",
  "description": "Backend API for Master AI Global Crypto Exchange & AI Earning Platform",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.19.2"
  }
}
```

---

## 2. `server.js`

```javascript
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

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

setInterval(() => {
    Object.keys(marketPrices).forEach(coin => {
        const volatility = marketPrices[coin] * 0.0012;
        const delta = (Math.random() - 0.48) * volatility;
        marketPrices[coin] = Math.max(1, parseFloat((marketPrices[coin] + delta).toFixed(2)));
    });

    if (userWallet.aiBotActive) {
        const profit = parseFloat((Math.random() * 12.5 + 1.5).toFixed(2));
        userWallet.balance = parseFloat((userWallet.balance + profit).toFixed(2));
        userWallet.aiEarned = parseFloat((userWallet.aiEarned + profit).toFixed(2));
        userWallet.updatedAt = new Date().toISOString();
    }
}, 2000);

app.get('/api/status', (req, res) => {
    res.json({
        status: 'online',
        platform: 'MASTER AI Global Exchange',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/wallet', (req, res) => {
    res.json({
        wallet: userWallet,
        prices: marketPrices,
        recentOrders: orders.slice(0, 20),
        recentTransactions: transactions.slice(0, 20)
    });
});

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

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`MASTER AI Exchange Server running on http://localhost:${PORT}`);
});
```

---

## 3. API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Health check |
| `GET` | `/api/wallet` | Fetch wallet balance, prices, orders, and transactions |
| `POST` | `/api/deposit` | Credit simulated deposit (`amount`, `method`, `txId`) |
| `POST` | `/api/withdraw` | Queue simulated withdrawal (`amount`, `address`, `method`) |
| `POST` | `/api/trade` | Execute simulated `BUY` / `SELL` order (`coin`, `side`, `amount`) |
| `POST` | `/api/ai-bot/toggle` | Toggle automatic balance increment loop |

---

## 4. Run & Deploy

1. Add `index.html`, `package.json`, and `server.js` to `MASTERAIENGINE/Master-Ai-Generated-Platform-`.
2. Local run:
   ```bash
   npm install
   npm start
   ```
3. Render Web Service:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`

> Note: Balances, prices, and AI earnings in this starter are in-memory simulations. Replace with a persistent database, authentication, and verified payment/blockchain webhooks before real-money use.
# MASTER AI — Earning Platform

Repository: `https://github.com/MASTERAIENGINE/Master-Ai-Earning-Platform-`  
GitHub Pages (Static Demo): `https://masteraiengine.github.io/Master-Ai-Earning-Platform-/`

## Files
- `index.html` — Trading & AI Earning UI
- `admin.html` — Admin approval panel for deposits & withdrawals (`/admin`)
- `server.js` — Express backend with JWT auth, wallet, trades, and admin endpoints
- `package.json` — Dependencies (`express`, `cors`, `bcryptjs`, `jsonwebtoken`)
- `.gitignore` — Ignores `node_modules/`, `data/`, and `.env`

## Run Locally
```bash
npm install
npm start
# MASTER AI — Global Crypto Exchange & AI Earning Platform

Repository: `https://github.com/MASTERAIENGINE/Master-Ai-Generated-Platform-`

A full-stack starter setup containing:
- `index.html` — Single-file Binance-inspired dark/gold UI with live simulated ticker, order book, Chart.js price graph, Buy/Sell panel, Deposit/Withdraw modals, and AI Auto-Balance Engine toggle.
- `package.json` — Node.js dependencies (`express`, `cors`).
- `server.js` — Express backend serving `index.html` and REST API endpoints for wallet balance, deposits, withdrawals, trades, and AI bot toggling.

---

## Project Structure

```text
Master-Ai-Generated-Platform-/
├── index.html
├── package.json
├── server.js
├── README.md
└── .gitignore
```

---

## 1. `package.json`

```json
{
  "name": "master-ai-exchange-backend",
  "version": "1.0.0",
  "description": "Backend API for Master AI Global Crypto Exchange & AI Earning Platform",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.19.2"
  }
}
```

---

## 2. `server.js`

```javascript
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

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

setInterval(() => {
    Object.keys(marketPrices).forEach(coin => {
        const volatility = marketPrices[coin] * 0.0012;
        const delta = (Math.random() - 0.48) * volatility;
        marketPrices[coin] = Math.max(1, parseFloat((marketPrices[coin] + delta).toFixed(2)));
    });

    if (userWallet.aiBotActive) {
        const profit = parseFloat((Math.random() * 12.5 + 1.5).toFixed(2));
        userWallet.balance = parseFloat((userWallet.balance + profit).toFixed(2));
        userWallet.aiEarned = parseFloat((userWallet.aiEarned + profit).toFixed(2));
        userWallet.updatedAt = new Date().toISOString();
    }
}, 2000);

app.get('/api/status', (req, res) => {
    res.json({
        status: 'online',
        platform: 'MASTER AI Global Exchange',
        timestamp: new Date().toISOString()
    });
});

app.get('/api/wallet', (req, res) => {
    res.json({
        wallet: userWallet,
        prices: marketPrices,
        recentOrders: orders.slice(0, 20),
        recentTransactions: transactions.slice(0, 20)
    });
});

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

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`MASTER AI Exchange Server running on http://localhost:${PORT}`);
});
```

---

## 3. API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Health check |
| `GET` | `/api/wallet` | Fetch wallet balance, prices, orders, and transactions |
| `POST` | `/api/deposit` | Credit simulated deposit (`amount`, `method`, `txId`) |
| `POST` | `/api/withdraw` | Queue simulated withdrawal (`amount`, `address`, `method`) |
| `POST` | `/api/trade` | Execute simulated `BUY` / `SELL` order (`coin`, `side`, `amount`) |
| `POST` | `/api/ai-bot/toggle` | Toggle automatic balance increment loop |

---

## 4. Run & Deploy

1. Add `index.html`, `package.json`, and `server.js` to `MASTERAIENGINE/Master-Ai-Generated-Platform-`.
2. Local run:
   ```bash
   npm install
   npm start
   ```
3. Render Web Service:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`

> Note: Balances, prices, and AI earnings in this starter are in-memory simulations. Replace with a persistent database, authentication, and verified payment/blockchain webhooks before real-money use.

