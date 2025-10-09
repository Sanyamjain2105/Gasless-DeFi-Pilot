# DeFi Strategist AI Agent

A hackathon demo app that lets users describe investment goals in plain English, then uses agentic AI to plan and execute DeFi actions through gasless transactions using 0xGasless AgentKit on Avalanche testnet.

## 🎯 Features

- **Natural Language Input**: Describe your DeFi strategy in plain English
- **AI-Powered Planning**: Gemini AI parses intent and creates executable strategies
- **Copy Trading**: Mirror successful wallets identified through on-chain analysis
- **Yield Farming**: Automated supply to high-yield Aave pools
- **Gasless Execution**: All transactions via 0xGasless AgentKit (no gas fees!)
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
- Google Gemini API (AI agent)
- 0xGasless AgentKit SDK
- Avalanche Fuji Testnet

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

Coming soon after setup...

## 🎮 Usage

Coming soon after development...

## 🔧 Environment Variables

Coming soon after setup...

## 📝 License

MIT
