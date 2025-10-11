# 🛡️ Risk Management System - Complete Guide

## Overview

The Risk Manager provides **comprehensive risk assessment** for DeFi operations by analyzing:

1. **Protocol Safety** (35% weight) - Smart contract audits, TVL, exploit history
2. **Market Volatility** (25% weight) - Price swings, stability
3. **Action-Specific Risk** (25% weight) - Slippage, liquidity impact, liquidation
4. **Portfolio Impact** (15% weight) - Concentration, diversification

**Output:** Risk score (0-100), risk level, warnings, and actionable recommendations.

---

## ✅ Why as a Tool?

Adding Risk Manager as a **tool** (not a service) is the BEST approach because:

### 1. **Composability** ✨
```javascript
// AI Agent can call it anytime
const risk = await toolbox.executeTool('assess_risk', params);

// Strategy Planner can use it
if (risk.overallRiskScore > 70) {
  // Adjust strategy
}

// Execution Engine can gate trades
if (!risk.shouldProceed) {
  throw new Error('Risk too high!');
}
```

### 2. **Modularity** 🧩
- Independent component
- No tight coupling
- Easy to test in isolation
- Can be upgraded without affecting other systems

### 3. **Reusability** ♻️
- Same tool works for reasoning agent
- Available to autonomous agent
- Can be called from API endpoints
- Frontend can access directly

### 4. **AI-Friendly** 🤖
```javascript
// AI can reason about when to use it
tools: [
  {
    name: 'assess_risk',
    description: 'Comprehensive risk assessment. ALWAYS call before trades!',
    ...
  }
]

// AI will naturally call it when needed
```

### 5. **Testability** 🧪
- Dedicated test file (testRiskManager.js)
- Can test all scenarios independently
- No need to spin up full system

---

## 📊 Risk Scoring System

### Overall Risk Score (0-100)

```
┌──────────────────┬────────────┬────────────────────┐
│ Score Range      │ Level      │ Action             │
├──────────────────┼────────────┼────────────────────┤
│ 0-24            │ ✅ LOW      │ Safe to proceed    │
│ 25-49           │ ⚠️ MEDIUM  │ Acceptable         │
│ 50-74           │ 🔶 HIGH     │ Caution advised    │
│ 75-100          │ 🛑 EXTREME  │ DO NOT PROCEED     │
└──────────────────┴────────────┴────────────────────┘
```

### Weighted Calculation

```
Overall Risk = (Protocol × 0.35) + 
               (Volatility × 0.25) + 
               (Action × 0.25) + 
               (Portfolio × 0.15)
```

---

## 🎯 Usage Examples

### Example 1: Before Executing Swap

```javascript
const toolbox = require('./services/aiAgent/toolbox');

// User wants to swap 1000 USDC to JOE
const riskAssessment = await toolbox.executeTool('assess_risk', {
  protocol: 'traderjoe',
  action: 'swap',
  tokenIn: 'USDC',
  tokenOut: 'JOE',
  amountUSD: 1000,
  marketData: {
    'USDC': { priceChange24h: 0.1, liquidity: 100000000 },
    'JOE': { priceChange24h: 12.5, liquidity: 5000000 }
  },
  portfolioData: {
    totalValue: 5000,
    holdings: [
      { symbol: 'USDC', valueUSD: 3000 },
      { symbol: 'AVAX', valueUSD: 2000 }
    ]
  }
});

// Check if should proceed
if (!riskAssessment.shouldProceed) {
  console.log('❌ Risk too high!');
  console.log('Warnings:', riskAssessment.warnings);
  console.log(`Suggested: Reduce to $${riskAssessment.maxRecommendedAmount}`);
  return;
}

// Proceed with swap
console.log('✅ Risk acceptable, proceeding...');
```

### Example 2: In Strategy Planning

```javascript
async function generateStrategy(intent, portfolioData, marketData) {
  // Parse intent
  const actions = determineActions(intent);
  
  // For each action, assess risk
  for (const action of actions) {
    const risk = await toolbox.executeTool('assess_risk', {
      protocol: action.protocol,
      action: action.type,
      tokenIn: action.fromToken,
      tokenOut: action.toToken,
      amountUSD: action.amount,
      marketData: marketData,
      portfolioData: portfolioData
    });

    // Adjust strategy based on risk
    if (risk.overallRiskScore > 70) {
      // Too risky - find alternative
      action.amount = risk.maxRecommendedAmount;
      action.warnings = risk.warnings;
    }
    
    // Add risk info to action
    action.riskScore = risk.overallRiskScore;
    action.riskLevel = risk.riskLevel;
    action.recommendations = risk.recommendations;
  }
  
  return { actions, overallRiskScore: calculateAverage(actions) };
}
```

### Example 3: In Autonomous Agent

```javascript
async function autonomousMonitor() {
  // Agent detects opportunity
  const opportunity = await findBestOpportunity();
  
  // ALWAYS assess risk first
  const risk = await toolbox.executeTool('assess_risk', {
    protocol: opportunity.protocol,
    action: opportunity.action,
    tokenIn: opportunity.tokenIn,
    tokenOut: opportunity.tokenOut,
    amountUSD: opportunity.amountUSD,
    marketData: opportunity.marketData,
    portfolioData: await getPortfolio()
  });

  // Only proceed if low/medium risk
  if (risk.riskLevel === 'LOW' || risk.riskLevel === 'MEDIUM') {
    return executeOpportunity(opportunity);
  }
  
  console.log(`⚠️ Skipping high-risk opportunity: ${risk.riskLevel}`);
  return null;
}
```

### Example 4: In API Endpoint

```javascript
// POST /api/risk/assess
router.post('/assess', async (req, res) => {
  try {
    const { protocol, action, tokenIn, tokenOut, amountUSD } = req.body;
    
    // Get user's portfolio
    const portfolioData = await portfolioService.getPortfolio(req.user.address);
    
    // Get market data
    const marketData = await getMarketData([tokenIn, tokenOut]);
    
    // Assess risk
    const risk = await toolbox.executeTool('assess_risk', {
      protocol,
      action,
      tokenIn,
      tokenOut,
      amountUSD,
      marketData,
      portfolioData
    });

    res.json({
      success: true,
      risk: risk,
      canProceed: risk.shouldProceed
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

---

## 📈 Risk Assessment Components

### 1. Protocol Safety (35% Weight)

**What It Checks:**
- Audit status (multiple audits, single audit, unaudited)
- TVL (Total Value Locked) - higher = safer
- Exploit history - past hacks reduce score
- Protocol category (lending safer than bridges)

**Known Safe Protocols:**
```javascript
{
  'aave': { safetyScore: 95 },           // Very safe
  'uniswap': { safetyScore: 95 },        // Very safe
  'traderjoe': { safetyScore: 90 },      // Safe
  'compound': { safetyScore: 93 },       // Very safe
  'benqi': { safetyScore: 85 },          // Moderately safe
  'avalanche_bridge': { safetyScore: 75 } // Higher risk
}
```

**Unknown protocols default to 50% safety score!**

### 2. Market Volatility (25% Weight)

**What It Checks:**
- 24h price change for both tokens
- Volatility estimation (0-1 scale)
- Average volatility of pair

**Volatility Scale:**
```
< 5%  = 0.2 (Low volatility)
< 10% = 0.4 (Moderate)
< 20% = 0.6 (High)
< 40% = 0.8 (Very high)
> 40% = 1.0 (Extreme)
```

### 3. Action-Specific Risk (25% Weight)

#### Swap Risk
- **Liquidity Impact** - Amount / Pool Liquidity
- **Slippage Estimation** - Based on impact
- **Warnings** at different levels

#### Supply/Deposit Risk
- **Price Volatility** - Could drop while locked
- **Withdrawal Delays** - Liquidity constraints

#### Borrow Risk
- **Liquidation Risk** - Price moves can liquidate
- **Health Factor** - Must stay above 1.0
- **Interest Rate Changes** - Variable rates

#### Stake/Farm Risk
- **Impermanent Loss** - For LP tokens
- **Lock-up Period** - Can't exit quickly
- **Token Volatility** - Rewards may lose value

### 4. Portfolio Impact (15% Weight)

**What It Checks:**
- **Concentration Risk** - % in single asset
- **Diversification Score** - How spread out
- **Transaction Size** - % of total portfolio

**Risk Levels:**
```
< 20% exposure = Low risk
< 40% exposure = Moderate
< 60% exposure = High
< 80% exposure = Very high
> 80% exposure = Extreme concentration
```

---

## 🎯 Output Format

```javascript
{
  overallRiskScore: 45,              // 0-100
  riskLevel: "MEDIUM",               // LOW/MEDIUM/HIGH/EXTREME
  
  breakdown: {
    protocolSafety: {
      score: 10,
      level: "LOW",
      details: {
        protocolName: "aave",
        safetyScore: 95,
        auditStatus: "multiple_audits",
        tvl: 5000000000,
        category: "lending",
        exploitHistory: [],
        riskFactors: ["smart contract risk", "liquidation risk"]
      },
      warnings: []
    },
    marketVolatility: {
      score: 50,
      level: "HIGH",
      details: {
        tokenIn: { symbol: "AVAX", volatility: 0.4, priceChange24h: 5.0 },
        tokenOut: { symbol: "ETH", volatility: 0.8, priceChange24h: 15.0 },
        averageVolatility: 0.6
      },
      warnings: ["⚠️  High volatility - prices may swing rapidly"]
    },
    actionSpecific: {
      score: 72,
      level: "HIGH",
      details: {
        action: "borrow",
        amountUSD: 10000,
        token: "ETH",
        volatility: 0.8,
        concerns: ["liquidation risk", "interest rate changes", "health factor"]
      },
      warnings: [
        "⚠️  Monitor health factor closely",
        "⚠️  Price drop can trigger liquidation",
        "⚠️  High volatility increases liquidation risk"
      ]
    },
    portfolioImpact: {
      score: 45,
      level: "MEDIUM",
      details: {
        portfolioValue: 50000,
        transactionImpact: 20,           // 20% of portfolio
        currentExposure: 30,              // Already 30% in asset
        newExposure: 50,                  // Will be 50% after trade
        diversificationScore: 50
      },
      warnings: ["⚠️  High concentration risk (>50% in single asset)"]
    }
  },
  
  warnings: [
    "⚠️  High volatility - prices may swing rapidly",
    "⚠️  Monitor health factor closely",
    "⚠️  High concentration risk (>50% in single asset)"
  ],
  
  recommendations: [
    "⚠️  Proceed with caution",
    "💡 Consider reducing amount by 50%",
    "💡 Monitor position closely",
    "💡 Use limit orders instead of market orders",
    "💡 Set price alerts for monitoring",
    "💡 Concentration risk detected - diversify more"
  ],
  
  shouldProceed: true,                 // false if score > 70
  maxRecommendedAmount: 7500,          // Reduced from 10000
  timestamp: 1697043201234
}
```

---

## 🚀 Integration Points

### 1. **Strategy Planner** ✅
```javascript
// BEFORE generating strategy
const risk = await assessRisk(params);
if (risk.overallRiskScore > 70) {
  // Adjust strategy or reject
}
```

### 2. **Execution Engine** ✅
```javascript
// BEFORE executing trade
const risk = await assessRisk(params);
if (!risk.shouldProceed) {
  throw new Error(`Risk too high: ${risk.riskLevel}`);
}
```

### 3. **Autonomous Agent** ✅
```javascript
// BEFORE autonomous action
const risk = await assessRisk(opportunity);
if (risk.riskLevel === 'LOW' || risk.riskLevel === 'MEDIUM') {
  execute(opportunity);
}
```

### 4. **Reasoning Agent** ✅
```javascript
// AS PART of analysis
const analysis = await performAnalysis(task);
const risk = await assessRisk(analysis.proposedAction);
analysis.risk = risk;
return analysis;
```

### 5. **API Routes** ✅
```javascript
// Expose to frontend
POST /api/risk/assess
GET /api/risk/protocol/:name
```

---

## 🧪 Testing

Run comprehensive tests:
```bash
node testRiskManager.js
```

**Test Scenarios:**
1. ✅ Low Risk - Safe protocol, small amount, stable tokens
2. ⚠️ Medium Risk - Volatile token, moderate amount
3. 🔶 High Risk - Low liquidity, large amount, high volatility
4. 🛑 Extreme Risk - Borrowing, extreme concentration, very volatile
5. ❓ Unknown Protocol - Not in safety database

---

## 💡 Best Practices

### 1. **Always Call Before Execution**
```javascript
// ❌ BAD - Execute without checking
await executeSwap(params);

// ✅ GOOD - Check risk first
const risk = await assessRisk(params);
if (risk.shouldProceed) {
  await executeSwap(params);
}
```

### 2. **Respect Max Recommended Amount**
```javascript
if (userAmount > risk.maxRecommendedAmount) {
  console.log(`Reducing from $${userAmount} to $${risk.maxRecommendedAmount}`);
  userAmount = risk.maxRecommendedAmount;
}
```

### 3. **Show Warnings to User**
```javascript
risk.warnings.forEach(warning => {
  notifyUser(warning);
});
```

### 4. **Log Risk Scores**
```javascript
console.log(`Risk: ${risk.overallRiskScore}/100 (${risk.riskLevel})`);
logTransaction({ riskScore: risk.overallRiskScore, ...params });
```

### 5. **Cache Market Data**
```javascript
// Avoid fetching market data repeatedly
const marketDataCache = new Map();
const cachedData = marketDataCache.get(tokenPair);
```

---

## 🎯 Future Enhancements

### Planned Features:
1. **Historical Analysis** - Check past 7/30 day volatility
2. **Correlation Analysis** - Token correlation for diversification
3. **Whale Activity** - Recent large trades impact
4. **Gas Fee Risk** - High gas = higher total cost risk
5. **Time-Based Risk** - Market open/close times affect volatility
6. **Regulatory Risk** - Flag jurisdictional issues
7. **External Data Sources** - DeFi Llama, CoinGecko integration
8. **Machine Learning** - Train on historical trade outcomes

### Easy to Extend:
```javascript
// Add new risk factor
assessCustomRisk(params) {
  const customScore = calculateCustomMetric(params);
  return {
    score: customScore,
    level: this.getRiskLevel(customScore),
    details: { ... },
    warnings: [ ... ]
  };
}

// Update overall calculation
const overallRisk = (
  protocol * 0.30 +        // Reduced from 0.35
  volatility * 0.25 +
  action * 0.25 +
  portfolio * 0.15 +
  custom * 0.05            // NEW!
);
```

---

## ✅ Summary

**Risk Manager as Tool = Perfect Choice!** 🎯

**Benefits:**
- ✅ Modular and composable
- ✅ AI can call it naturally
- ✅ Reusable across system
- ✅ Easy to test
- ✅ Simple integration
- ✅ Upgradeable independently

**Integration:**
- ✅ Added to toolbox (tool #29)
- ✅ Available to all AI agents
- ✅ Ready for strategy planner
- ✅ Can gate execution engine
- ✅ Exposable via API

**Next Steps:**
1. ✅ Risk Manager created
2. ✅ Added as tool
3. ✅ Comprehensive tests written
4. → Integrate into strategy planner
5. → Add to execution engine checks
6. → Expose via API for frontend

**Your project now has ENTERPRISE-GRADE risk management!** 🛡️
