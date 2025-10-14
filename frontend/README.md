# DeFi AI Pilot Frontend

Next.js 14 frontend for the Gasless DeFi Strategist AI Agent.

## Features

- 🔗 **Wallet Connection**: Connect MetaMask via RainbowKit
- 💼 **Portfolio Display**: Automatic display of Aave positions and health metrics
- 🤖 **Natural Language Input**: Describe DeFi strategies in plain English
- 🎯 **Two Execution Modes**:
  - **Execute Once**: Generate and execute single strategies
  - **Monitor & Execute**: Autonomous sessions that monitor and execute continuously
- 📊 **Strategy Preview**: Simulate before executing
- 📈 **Session Management**: View, pause, resume, and stop autonomous sessions

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create environment file:
```bash
cp .env.local.example .env.local
```

3. Update `.env.local`:
   - Get a WalletConnect Project ID from https://cloud.walletconnect.com/
   - Update `NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID`
   - Ensure backend is running on `http://localhost:5000` or update `NEXT_PUBLIC_API_URL`

4. Start the development server:
```bash
npm run dev
```

5. Open http://localhost:3000

## Usage

1. **Connect Wallet**: Click the connect button and choose MetaMask
2. **View Portfolio**: Your Aave positions automatically load after connecting
3. **Enter Strategy**: Type natural language commands like:
   - "Swap 0.1 AVAX to USDC"
   - "Supply 100 USDC to Aave"
   - "Copy trade wallet 0x123... with $50"
4. **Choose Mode**:
   - **Execute Once**: For single transactions
   - **Monitor & Execute**: For continuous monitoring (DCA, copy trading)
5. **Simulate or Execute**: Review strategy and test before executing

## Available Strategies

- 💱 **Swap Tokens**: Exchange via Trader Joe V2
- 🌾 **Yield Farming**: Supply to Aave V3
- 👥 **Copy Trading**: Monitor and copy smart wallets
- ⚖️ **Portfolio Rebalancing**: Auto-rebalance allocations
- 💸 **Withdraw Assets**: Remove from Aave
- 📊 **DCA Strategy**: Dollar-cost average over time

## Tech Stack

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **wagmi + viem**: Web3 wallet integration
- **RainbowKit**: Wallet connection UI
- **TanStack Query**: Data fetching and caching

## Gasless Transactions

All transactions are sponsored via 0xGasless AgentKit on Avalanche Fuji testnet. Users don't need AVAX for gas fees.
