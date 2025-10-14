# Frontend Setup Instructions

## Quick Start

Follow these steps to get your DeFi AI Pilot frontend running:

### 1. Install Dependencies

Navigate to the frontend directory and install all required packages:

```bash
cd frontend
npm install
```

This will install:
- Next.js 14 (React framework)
- wagmi & viem (Web3 wallet integration)
- RainbowKit (wallet connection UI)
- TanStack Query (data fetching)
- Tailwind CSS (styling)
- TypeScript support

### 2. Setup Environment Variables

Create your local environment file:

```bash
cp .env.local.example .env.local
```

Then edit `.env.local` and add your WalletConnect Project ID:

1. Go to https://cloud.walletconnect.com/
2. Sign up or log in
3. Create a new project
4. Copy the Project ID
5. Update `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=your_actual_project_id_here
```

### 3. Start the Backend

Make sure your backend server is running first:

```bash
# In a separate terminal, from the backend directory
cd backend
node server.js
```

The backend should be running on http://localhost:5000

### 4. Start the Frontend

```bash
# From the frontend directory
npm run dev
```

The frontend will start on http://localhost:3000

### 5. Connect and Use

1. Open http://localhost:3000 in your browser
2. Click "Connect Wallet" and select MetaMask
3. Switch to Avalanche Fuji testnet in MetaMask (Chain ID: 43113)
4. Your portfolio will automatically load showing Aave positions
5. Start entering natural language commands!

## Example Commands

Try these commands once connected:

### One-Time Execution (Execute Once mode)
- "Swap 0.1 AVAX to USDC"
- "Supply 50 USDC to Aave for yield"
- "Withdraw all my USDC from Aave"
- "Give me the best yield opportunity with moderate risk"

### Autonomous Sessions (Monitor & Execute mode)
- "Copy trade wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb with $50" (monitors and copies trades)
- "DCA $10 into AVAX every 60 minutes" (dollar-cost averaging)
- "Monitor AVAX price and buy when it drops below $20" (price alert execution)

## Troubleshooting

### Module Not Found Errors
These are expected during setup before `npm install`. Run:
```bash
npm install
```

### Wallet Connection Issues
- Ensure MetaMask is installed
- Switch to Avalanche Fuji testnet (Chain ID: 43113)
- Add Fuji testnet if not present:
  - Network Name: Avalanche Fuji Testnet
  - RPC URL: https://api.avax-test.network/ext/bc/C/rpc
  - Chain ID: 43113
  - Symbol: AVAX
  - Explorer: https://testnet.snowtrace.io

### Backend Connection Issues
- Ensure backend is running on port 5000
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Verify no CORS issues in browser console

### Portfolio Not Loading
- Ensure wallet is connected to Fuji testnet
- Check if you have any Aave positions (supply some tokens first)
- Open browser console for detailed errors

## Development Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

## Production Build

To build for production:

```bash
npm run build
npm run start
```

The app will be optimized and ready for deployment.

## Key Features

✅ **Wallet Connection**: MetaMask via RainbowKit  
✅ **Portfolio Display**: Real-time Aave positions and health metrics  
✅ **Natural Language Input**: AI-powered strategy generation  
✅ **Two Execution Modes**: One-time and autonomous sessions  
✅ **Strategy Preview**: Simulate before executing  
✅ **Session Management**: Control autonomous monitoring  
✅ **Gasless Transactions**: 0xGasless integration on Avalanche Fuji  

## Need Help?

Check the main README.md or backend documentation for more details about:
- Available strategies and their parameters
- Risk management features
- Protocol integrations (Aave V3, Trader Joe V2)
- Autonomous agent capabilities
