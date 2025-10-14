# Testing Guide - DeFi AI Pilot

## ✅ Current Status

All backend routes are properly configured and working:
- ✅ AI Routes (`/api/ai/*`) - Working
- ✅ Execution Routes (`/api/execute/*`) - Implemented
- ✅ Data Routes (`/api/data/*`) - Working (wallet balance)
- ✅ Agent Routes (`/api/agent/*`) - Implemented

Frontend updated:
- ✅ Portfolio now fetches wallet balance (fixed from Aave)
- ✅ Better error handling and logging added
- ✅ All components properly wired

## 🧪 Manual Testing

### Backend Testing (Server already running on port 5001)

#### 1. Test AI Routes
```bash
# Test endpoint availability
curl http://localhost:5001/api/ai/test

# Test full strategy generation
curl -X POST http://localhost:5001/api/ai/full-strategy \
  -H "Content-Type: application/json" \
  -d '{"userInput": "Swap 0.1 AVAX to USDC"}'
```

#### 2. Test Execution Routes
```bash
# Test endpoint availability
curl http://localhost:5001/api/execute/test

# Get wallet info
curl http://localhost:5001/api/execute/wallet
```

#### 3. Run Test Script
```bash
cd /Users/lokeshmacbook/Documents/Gasless-DeFi-Pilot/backend
node testFullStrategy.js
```

### Frontend Testing (Should be running on port 3000)

#### 1. Connect Wallet
- Open http://localhost:3000
- Click "Connect Wallet"
- Connect to Avalanche Fuji testnet
- Portfolio should display your wallet balance

#### 2. Test "Execute Once" Flow
1. Type in prompt: `Swap 0.1 AVAX to USDC`
2. Click "Generate Strategy"
3. Should see strategy details with actions
4. Click "Simulate" to see dry-run results
5. Click "Execute" to run actual transaction

#### 3. Test "Monitor & Execute" Flow
1. Type in prompt: `Copy trade wallet 0x123... with $50`
2. Select "Monitor & Execute" mode
3. Set interval (e.g., 60 minutes)
4. Click "Start Monitoring"
5. Should see active session in SessionCard

## 🔍 Debugging

### Check Browser Console
Open Developer Tools → Console to see:
- `✅ Strategy generated:` - Success logs
- `❌ Strategy generation failed:` - Error logs
- `🔍 Simulating strategy:` - Simulation logs
- `🚀 Executing strategy:` - Execution logs

### Check Backend Logs
Look at your terminal running `node server.js`:
- `🤖 Parsing user input...` - Intent parser working
- `📊 Generating strategy...` - Strategy planner working
- `🚀 Starting strategy execution...` - Execution engine working

### Common Issues

#### Issue: "Generate Strategy" button does nothing
**Solution**: Check browser console for errors. Make sure backend is running on port 5001.

#### Issue: Portfolio shows "Failed to load"
**Solution**: 
1. Make sure wallet is connected
2. Check if backend is running: `curl http://localhost:5001/health`
3. Verify endpoint: `curl http://localhost:5001/api/data/wallet/balance/YOUR_ADDRESS`

#### Issue: Strategy generation takes too long
**Solution**: This is normal - Gemini AI can take 3-10 seconds to generate strategies.

#### Issue: Execution fails
**Solution**: 
1. Check if AgentKit is properly initialized (requires PRIVATE_KEY in .env)
2. Verify you have AVAX for gas on Fuji testnet
3. Check backend logs for detailed error messages

## 📋 API Endpoints Reference

### AI Endpoints
- `GET /api/ai/test` - Test if routes are working
- `POST /api/ai/parse-intent` - Parse natural language to intent
- `POST /api/ai/generate-strategy` - Generate strategy from intent
- `POST /api/ai/full-strategy` - Parse + Generate (used by frontend)

### Execution Endpoints
- `GET /api/execute/test` - Test if routes are working
- `POST /api/execute/simulate` - Dry-run strategy execution
- `POST /api/execute/strategy` - Execute strategy with real transactions
- `GET /api/execute/wallet` - Get wallet info
- `POST /api/execute/full-flow` - Complete flow with optional execution

### Data Endpoints
- `GET /api/data/wallet/balance/:address` - Get wallet AVAX and token balances
- `GET /api/data/coingecko/prices` - Get token prices
- `GET /api/data/traderjoe/pools` - Get TraderJoe liquidity pools
- `GET /api/data/nansen/wallet/:address` - Get Nansen wallet analytics

### Agent Endpoints (Autonomous Mode)
- `POST /api/agent/start` - Start autonomous session
- `GET /api/agent/sessions` - Get all sessions
- `POST /api/agent/stop/:sessionId` - Stop session
- `POST /api/agent/pause/:sessionId` - Pause session
- `POST /api/agent/resume/:sessionId` - Resume session

## 🎯 Example Test Cases

### Test Case 1: Simple Token Swap
```
Input: "Swap 0.1 AVAX to USDC"
Expected: 
- Strategy type: swap
- Actions: [approve, swap]
- Risk level: low
- Can simulate and execute
```

### Test Case 2: Yield Farming
```
Input: "Supply 100 USDC to Aave for yield"
Expected:
- Strategy type: yield_farming
- Actions: [approve, supply]
- Risk level: moderate
- Shows estimated APY
```

### Test Case 3: Copy Trading
```
Input: "Copy trade wallet 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb with $50"
Expected:
- Strategy type: copy_trading
- Actions: [monitor_wallet, replicate_trades]
- Risk level: aggressive
- Requires autonomous mode
```

## 🚀 Next Steps

1. **Test the basic flow**: Generate a simple swap strategy
2. **Check simulation**: Verify simulation shows correct gas estimates
3. **Try execution**: Execute a small test transaction on Fuji
4. **Monitor autonomous**: Start a monitoring session and check it works
5. **Review logs**: Make sure all services communicate properly

## 📝 Notes

- Backend uses Gemini AI (gemini-flash-latest model)
- All transactions use 0xGasless AgentKit for gasless execution
- Portfolio data fetched directly from wallet (no Aave dependency)
- Frontend auto-refreshes portfolio every 30 seconds
- All features work on Avalanche Fuji testnet

## 🆘 Need Help?

Check the logs in:
1. Browser console (F12 → Console)
2. Backend terminal (where `node server.js` is running)
3. Frontend terminal (where `npm run dev` is running)

Most issues can be debugged by following the log trail from frontend → backend → AI services → blockchain.
