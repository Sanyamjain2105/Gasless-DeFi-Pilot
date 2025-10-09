# 🚀 Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- MetaMask or any Web3 wallet
- Basic understanding of DeFi concepts

---

## Step 1: Install Dependencies

```bash
cd backend
npm install
```

**Installed packages:**
- express, cors, dotenv, nodemon
- axios, node-cache
- ethers@6

---

## Step 2: Setup Environment Variables

### Option A: Minimum Setup (Just for Testing)

Copy `.env.example` to `.env`:
```bash
cd backend
copy .env.example .env
```

Edit `.env` and add **ONLY** these:
```env
PORT=5000
AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc
USE_EOA=true
PRIVATE_KEY=0xyour_testnet_wallet_private_key_here
```

### Option B: Full Setup (All Features)

Add all API keys to `.env`:
```env
PORT=5000
NANSEN_API_KEY=your_nansen_key
COINGECKO_API_KEY=your_coingecko_key
GEMINI_API_KEY=your_gemini_key
AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc
PRIVATE_KEY=0xyour_testnet_key
USE_EOA=true
```

📖 **See `API_KEYS_GUIDE.md` for detailed instructions on getting each key.**

---

## Step 3: Get Testnet AVAX

1. Visit: https://faucet.avax.network/
2. Select **Fuji Testnet**
3. Enter your wallet address
4. Request 0.5 AVAX

---

## Step 4: Test Data Pipelines

```bash
cd backend
node testAllDataPipelines.js
```

**Expected output:**
```
✅ Got 15 trending coins
✅ Found 8 Aave reserves on Fuji
✅ Trader Joe service initialized
✅ Quote: 1 WAVAX = 0.101782 USDC
```

---

## Step 5: Start the Backend Server

```bash
cd backend
npm run dev
```

Server will start at: http://localhost:5000

Test the health endpoint:
```bash
# In PowerShell:
curl http://localhost:5000/health

# Or open in browser:
# http://localhost:5000/health
```

---

## Available API Endpoints

### Health Check
- `GET /health` - Server status

### Market Data
- `GET /api/data/opportunities` - All DeFi opportunities
- `GET /api/data/trending-tokens` - Trending tokens from CoinGecko
- `GET /api/data/dex-pairs` - DEX pair data

### Aave Integration
- `GET /api/data/aave/pools` - All Aave lending pools
- `GET /api/data/aave/yield-opportunities?minAPY=1.0` - High yield pools
- `GET /api/data/aave/user/:address` - User account data

### Trader Joe Integration
- `GET /api/data/traderjoe/liquidity-pools` - Top liquidity pools
- `POST /api/data/traderjoe/quote` - Get swap quote
  ```json
  {
    "amountIn": "1.0",
    "tokenIn": "0xd00ae08403B9bbb9124bB305C09058E32C39A48c",
    "tokenOut": "0x5425890298aed601595a70AB815c96711a31Bc65"
  }
  ```
- `GET /api/data/traderjoe/avax-price` - Current AVAX price

### Smart Wallet Analytics (if Nansen key provided)
- `GET /api/data/smart-wallets` - Top smart money wallets
- `GET /api/data/wallet-analysis/:address` - Analyze specific wallet
- `GET /api/data/wallet-activity/:address` - Recent wallet activity

---

## Test API Endpoints

### Example 1: Get Aave Pools
```bash
# PowerShell:
curl http://localhost:5000/api/data/aave/pools
```

### Example 2: Get Swap Quote
```bash
# PowerShell:
curl -X POST http://localhost:5000/api/data/traderjoe/quote -H "Content-Type: application/json" -d '{\"amountIn\": \"1.0\", \"tokenIn\": \"0xd00ae08403B9bbb9124bB305C09058E32C39A48c\", \"tokenOut\": \"0x5425890298aed601595a70AB815c96711a31Bc65\"}'
```

### Example 3: Get Yield Opportunities
```bash
# PowerShell:
curl "http://localhost:5000/api/data/aave/yield-opportunities?minAPY=0.5"
```

---

## Project Structure

```
gassless project/
├── backend/
│   ├── server.js                          # Express server
│   ├── .env                               # Your environment variables
│   ├── .env.example                       # Template
│   ├── testAllDataPipelines.js            # Test script
│   ├── config/
│   │   └── avalanche-fuji.js              # Contract addresses
│   ├── services/
│   │   └── dataPipelines/
│   │       ├── nansenService.js           # Smart wallet analytics
│   │       ├── coinGeckoService.js        # Token prices
│   │       ├── dexScreenerService.js      # DEX data
│   │       ├── aaveService.js             # Aave V3 integration
│   │       └── traderJoeService.js        # Trader Joe DEX
│   └── api/
│       └── routes/
│           └── dataRoutes.js              # REST API endpoints
├── API_KEYS_GUIDE.md                      # Detailed API key setup
├── MILESTONE_1_COMPLETE.md                # Milestone 1 documentation
└── QUICK_START.md                         # This file
```

---

## Troubleshooting

### Error: "Cannot find module 'express'"
```bash
cd backend
npm install
```

### Error: "PRIVATE_KEY is not defined"
Add your testnet wallet private key to `.env`:
```env
PRIVATE_KEY=0xyour_private_key_here
```

### Error: "RPC Error 500"
- Fuji testnet RPC can be unstable
- Wait a few seconds and try again
- This is normal for testnet

### Warning: "NANSEN_API_KEY is not defined"
- It's optional! The app works without it
- Only needed for copy trading feature
- To silence warning, set: `NANSEN_API_KEY=skip`

### CoinGecko rate limit exceeded
- You're using public API without a key
- Either get an API key or wait between requests
- Service has fallback data for essential tokens

---

## Development Commands

```bash
# Start server with hot reload
npm run dev

# Start server (production mode)
npm start

# Test all data pipelines
node testAllDataPipelines.js

# Check for errors
npm run lint  # (if you add ESLint)
```

---

## What's Next?

### ✅ Milestone 1: COMPLETE
- Data pipelines for Aave, Trader Joe, CoinGecko, DexScreener, Nansen
- 13 REST API endpoints
- Real blockchain data from Fuji testnet

### ⏳ Milestone 2: AI Logic Core (Next)
**Prerequisites:**
- Get Google Gemini API key
- Install: `npm install @google/generative-ai`

**Tasks:**
1. Build intent parser (natural language → structured plan)
2. Create strategy planner (agentic decision-making)
3. Design prompt templates
4. Connect AI to data pipelines

### ⏳ Milestone 3: 0xGasless Integration
- Install 0xGasless AgentKit SDK
- Build protocol adapters for Aave and Trader Joe
- Implement gasless transaction execution

### ⏳ Milestone 4: Risk Management
- Protocol whitelist
- Volatility checker
- Risk scoring

### ⏳ Milestone 5: Frontend
- Next.js + Tailwind + shadcn/ui
- Wallet connection
- Strategy input and review
- Portfolio dashboard

---

## Resources

- **API Keys Guide**: `API_KEYS_GUIDE.md`
- **Milestone 1 Docs**: `MILESTONE_1_COMPLETE.md`
- **Avalanche Fuji Faucet**: https://faucet.avax.network/
- **Aave V3 Docs**: https://docs.aave.com/developers/
- **Trader Joe Docs**: https://docs.traderjoexyz.com/
- **0xGasless Docs**: https://docs.0xgasless.com/

---

## Support

If you encounter issues:
1. Check `API_KEYS_GUIDE.md` for API setup
2. Run `node testAllDataPipelines.js` to verify setup
3. Check `.env` file has correct values
4. Ensure you have testnet AVAX in your wallet

---

**Ready to start Milestone 2?** Let me know when you have your API keys set up! 🚀
