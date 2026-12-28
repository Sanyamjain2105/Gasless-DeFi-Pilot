# Gasless DeFi Pilot (DeFi Strategist AI Agent)

**First prize — AgentKit Gasless Hackathon** (two-person team).

An agentic DeFi prototype built on the [0xGasless AgentKit SDK](https://github.com/0xgasless/agentkit). It translates natural-language portfolio goals into strategy plans and connects Gemini reasoning with market/wallet data and protocol-specific execution.

## Key features

- **37 tools registered** in the current backend toolbox, including portfolio analytics, market data, risk, strategy planning, simulation, protocol execution and seven specialized reasoning functions.
- A portfolio-aware autonomous loop with session state, configurable monitoring and decision tracking.
- Aave V3 lending adapters and Trader Joe V2 swap adapters; documented successful Aave supply transactions on Avalanche Fuji.
- Integration with the existing @0xgasless/agentkit SDK and ERC-4337 smart-account path, separate from the EOA testnet fallback.
- Next.js dashboard for portfolio monitoring and strategy interaction.

## Architecture

```mermaid
flowchart LR
    U[Next.js UI] --> A[Express backend]
    A --> L[Gemini agent loop]
    L --> T[Tool registry]
    T --> D[Market and portfolio data]
    T --> R[Risk and reasoning]
    T --> E[Execution adapters]
    E --> P[AgentKit smart account or EOA test wallet]
```

The project integrates an existing SDK rather than implementing account abstraction from scratch. See the [current tool registry](backend/services/aiAgent/toolbox.js) and [execution adapter](backend/services/execution/agentKitService.js).

## Execution modes and evidence

- **EOA mode** is used for documented Fuji testnet transaction tests; it pays normal testnet gas.
- **Smart-account mode** uses the 0xGasless SDK and is designed for sponsored transactions when the chain/paymaster is configured.
- Aave testnet supply is documented in [Aave proof of concept](backend/AAVE_SUCCESS.md) and [project completion notes](PROJECT_COMPLETION_SUMMARY.md). Not all protocol routes are proven working, and no claim is made of universal gasless execution or audited production readiness.

## Tech stack

- Node.js, Express, 0xGasless AgentKit, Gemini, Avalanche Fuji testnet
- Next.js, Tailwind CSS, shadcn/ui, Framer Motion, Recharts, wagmi and viem
- Nansen, CoinGecko, DexScreener and RPC data integrations

## Local setup (demo only)

Use a compatible Node.js version and npm. The project depends on a historical 0xGasless SDK version; use the lockfile and repository's environment template rather than assuming the latest SDK has the same API.

```bash
git clone https://github.com/Sanyamjain2105/Gasless-DeFi-Pilot.git
cd Gasless-DeFi-Pilot/backend
npm install
cp .env.example .env
```

Review backend/.env.example. For a testnet-only demo, configure your own test-wallet credentials, Fuji RPC, service credentials and EOA mode where appropriate. Never put real wallet keys or API keys in version control.

```bash
npm start
```

In another terminal:

```bash
cd Gasless-DeFi-Pilot/frontend
npm install
npm run dev
```

The default backend port is 5000, and the frontend typically runs on 3000. For a safe review, inspect the source and existing test documentation; scripts that invoke transaction execution may broadcast testnet transactions, so do not run them with real assets or mainnet credentials.

## Documentation

- [Reasoning agent design](REASONING_AGENT_DOCUMENTATION.md)
- [Toolbox](backend/services/aiAgent/toolbox.js)
- [SDK integration](backend/AGENTKIT_INTEGRATION.md)
- [Aave test evidence](backend/AAVE_SUCCESS.md)
- [Project completion notes](PROJECT_COMPLETION_SUMMARY.md)

## Status

Hackathon proof of concept; not an audited financial product or investment recommendation. Use disposable test wallets only. Transaction reliability, duplicate-execution handling, authorization, and protocol liquidity must be evaluated before any real-funds use.
