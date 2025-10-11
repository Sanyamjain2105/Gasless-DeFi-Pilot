# DeFi Strategist AI Agent 🤖⚡

A hackathon demo app that lets users describe investment goals in plain English, then uses agentic AI to plan and execute DeFi actions through **gasless transactions** using 0xGasless AgentKit on Avalanche testnet.

## ✨ Key Innovation: Gasless DeFi

**Your users NEVER pay gas fees!** �

This project uses the **actual 0xGasless AgentKit SDK** with:
- ⚡ **Smart Account** - ERC-4337 account abstraction
- 💰 **Paymaster** - Gas fees sponsored automatically
- 🔐 **Secure** - Non-custodial, user controls keys
- 🚀 **Fast** - Bundler optimized for speed

## �🎯 Features

- **Natural Language Input**: Describe your DeFi strategy in plain English
- **AI-Powered Planning**: Gemini AI with Reasoning Agent for complex scenarios
- **Portfolio-First Monitoring**: Autonomous agent continuously monitors your positions
- **28 AI Tools**: From simple data fetching to complex reasoning
- **Copy Trading**: Mirror successful wallets identified through on-chain analysis
- **Yield Farming**: Automated supply to high-yield Aave pools
- **Gasless Execution**: All transactions via 0xGasless AgentKit SDK (no gas fees!)
- **Risk Management**: Whitelist-based safety checks before execution
- **Beautiful Dashboard**: Professional startup-grade UI with real-time portfolio tracking

## 🏗️ Architecture

```
defi-strategist-agent/
├── backend/              # Node.js + Express API
│   ├── services/         # Core business logic
│   │   ├── dataPipelines/    # Nansen, CoinGecko, DexScreener
│   │   ├── aiAgent/          # Gemini intent parser & planner
│   │   ├── execution/        # 0xGasless AgentKit integration
│   │   └── riskEngine/       # Safety checks & validation
│   └── api/              # REST endpoints
│
└── frontend/             # Next.js + shadcn/ui
    ├── components/       # React components
    ├── pages/           # App pages
    └── hooks/           # Web3 interactions
```

## 🚀 Tech Stack

### Backend
- Node.js + Express
- **0xGasless AgentKit SDK** (gasless transactions!)
- **@0xgasless/smart-account** (account abstraction)
- Google Gemini 1.5 Pro (AI Reasoning Agent)
- Avalanche Fuji Testnet (43113)

### Frontend
- Next.js 14
- Tailwind CSS + shadcn/ui
- Framer Motion
- Recharts
- wagmi + viem (Web3)

### Data Sources
- Nansen API (wallet analytics)
- CoinGecko API (price & trends)
- DexScreener API (DEX data)
- Direct RPC (Aave V3, Uniswap V3)

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm
- 0xGasless API Key (get from [dashboard.0xgasless.com](https://dashboard.0xgasless.com/))
- Google Gemini API Key (get from [makersuite.google.com](https://makersuite.google.com/app/apikey))
- Test AVAX from [Avalanche Faucet](https://faucet.avax.network/)

### Setup

1. **Clone and Install**
   ```bash
   git clone <your-repo>
   cd "gassless project"
   
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

2. **Get Your 0xGasless API Key**
   
   See detailed guide: `backend/GET_API_KEY.md`
   
   Quick steps:
   - Visit https://dashboard.0xgasless.com/
   - Sign up and generate API key
   - Copy the key (format: `0xg_xxxxx...`)

3. **Configure Environment**
   ```bash
   cd backend
   cp .env.example .env
   ```
   
   Edit `.env` and add:
   ```bash
   # REQUIRED: 0xGasless Configuration
   OXGASLESS_API_KEY=your_0xgasless_api_key_here
   CHAIN_ID=43113
   
   # REQUIRED: Your testnet wallet
   PRIVATE_KEY=0xyour_testnet_private_key
   AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc
   
   # REQUIRED: AI features
   GEMINI_API_KEY=your_gemini_api_key_here
   
   # OPTIONAL: Better features
   COINGECKO_API_KEY=your_coingecko_key (optional)
   NANSEN_API_KEY=your_nansen_key (optional)
   ```

4. **Test AgentKit SDK**
   ```bash
   cd backend
   node testGaslessTransaction.js
   ```
   
   You should see:
   ```
   ✅ AgentKit SDK initialized successfully!
   ✅ Smart Account created
   ✅ Gasless transactions ENABLED!
   ```

5. **Start Backend**
   ```bash
   cd backend
   npm start
   ```
   
   Server runs on http://localhost:5000

6. **Start Frontend**
   ```bash
   cd frontend
   npm run dev
   ```
   
   UI runs on http://localhost:3000

## 🎮 Usage

### Test the Reasoning Agent
```bash
cd backend
node testReasoningAgent.js
```

This shows how the AI:
1. Scans your portfolio
2. Analyzes liquidity of all assets
3. Finds best yield opportunities
4. Creates execution plan
5. **Executes gaslessly** (no gas fees!)

### Test Autonomous Monitoring
```bash
cd backend
node testAutonomousWithReasoning.js
```

Watch the AI autonomously:
- Monitor your portfolio every 30 seconds
- Look for opportunities
- Make decisions using reasoning tools
- Execute strategies gaslessly

## 🔧 Environment Variables

See `.env.example` for full list. Critical ones:

```bash
# === 0xGasless Configuration (REQUIRED) ===
OXGASLESS_API_KEY=0xg_your_key_here
CHAIN_ID=43113

# === Blockchain (REQUIRED) ===
PRIVATE_KEY=0xyour_testnet_private_key
AVALANCHE_FUJI_RPC=https://api.avax-test.network/ext/bc/C/rpc

# === AI (REQUIRED) ===
GEMINI_API_KEY=your_gemini_key_here

# === Optional Services ===
COINGECKO_API_KEY=optional_but_recommended
NANSEN_API_KEY=optional_for_copy_trading
```

## 🏆 Why This Project Stands Out

### 1. **Actual Gasless Transactions**
- Not simulated - real 0xGasless SDK integration
- Users pay ZERO gas fees
- Paymaster sponsors all transactions
- Perfect UX - no wallet draining!

### 2. **Intelligent AI Architecture**
- **Reasoning Agent**: Handles ANY complex scenario (not hardcoded)
- **Autonomous Agent**: Continuously monitors portfolio
- **28 Tools**: From data fetching to complex reasoning
- **Portfolio-First**: Always checks positions before acting

### 3. **Production-Ready Design**
- Clean codebase with proper architecture
- Error handling and logging
- Comprehensive testing suite
- Professional documentation

### 4. **Real DeFi Integration**
- Aave V3 (supply/borrow/withdraw)
- Trader Joe DEX (swaps)
- Portfolio scanning (7 assets types)
- Copy trading (Nansen analysis)

## 📚 Key Documentation

- `backend/GET_API_KEY.md` - How to get 0xGasless API key
- `backend/REASONING_AGENT_DOCUMENTATION.md` - AI architecture
- `backend/EMERGENCY_FIX_PLAN.md` - SDK migration guide
- `backend/testGaslessTransaction.js` - SDK test
- `backend/testReasoningAgent.js` - AI reasoning test

## 🎯 For Hackathon Judges

What makes this special:

1. **Gasless UX** - Users don't need AVAX for gas
2. **AI Reasoning** - Not if/else logic, actual AI analysis
3. **Autonomous** - Continuously monitors and acts
4. **Portfolio-Aware** - Always knows user's positions
5. **Universal Tool** - One reasoning agent handles everything

Try these demos:
```bash
# See gasless transactions in action
node testGaslessTransaction.js

# Watch AI analyze complex scenarios
node testReasoningAgent.js

# See autonomous monitoring
node testAutonomousWithReasoning.js
```

## 🚀 Deployment Notes

For production:
1. Get production API key from 0xGasless
2. Switch to mainnet chain (43114)
3. Update RPC to production endpoint
4. Deploy backend to your preferred host
5. Deploy frontend to Vercel/Netlify
6. Monitor paymaster balance on dashboard

## 📝 License

MIT
