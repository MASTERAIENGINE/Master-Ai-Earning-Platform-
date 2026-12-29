const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// In-Memory Database (প্রোডাকশনের জন্য পরে MongoDB / PostgreSQL যুক্ত করতে পারবেন)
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

// লাইভ মার্কেট প্রাইস আপডেট (প্রতি ২ সেকেন্ডে)
setInterval(() => {
    Object.keys(marketPrices).forEach(coin => {
        const volatility = marketPrices[coin] * 0.0012;
        const delta = (Math.random() - 0.48) * volatility;
        marketPrices[coin] = Math.max(1, parseFloat((marketPrices[coin] + delta).toFixed(2)));
    });

    // AI Bot চালু থাকলে অটোমেটিক আর্নিং যোগ হবে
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
});
