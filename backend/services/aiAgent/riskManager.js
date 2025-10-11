/**
 * Risk Manager - Comprehensive Risk Assessment System
 * 
 * Analyzes:
 * 1. Protocol Safety (smart contract risk, exploit history, TVL)
 * 2. Market Volatility (price swings, liquidity depth)
 * 3. Potential Losses (impermanent loss, slippage, liquidation)
 * 4. Portfolio Risk (concentration, correlation, exposure)
 * 
 * Returns: Risk score (0-100) + detailed breakdown + recommendations
 */

const { createPublicClient, http } = require('viem');
const { avalancheFuji } = require('viem/chains');

class RiskManager {
  constructor() {
    this.protocolSafetyScores = this.initializeProtocolScores();
    this.volatilityCache = new Map();
    this.cacheExpiry = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Initialize known protocol safety scores (can be updated from external source)
   */
  initializeProtocolScores() {
    return {
      // Lending Protocols
      'aave': {
        safetyScore: 95,
        auditStatus: 'multiple_audits',
        tvl: 5000000000, // $5B
        exploitHistory: [],
        riskFactors: ['smart contract risk', 'liquidation risk'],
        category: 'lending'
      },
      'compound': {
        safetyScore: 93,
        auditStatus: 'multiple_audits',
        tvl: 3000000000,
        exploitHistory: [],
        riskFactors: ['smart contract risk', 'governance risk'],
        category: 'lending'
      },
      'benqi': {
        safetyScore: 85,
        auditStatus: 'audited',
        tvl: 500000000,
        exploitHistory: [],
        riskFactors: ['smart contract risk', 'smaller TVL'],
        category: 'lending'
      },

      // DEXes
      'traderjoe': {
        safetyScore: 90,
        auditStatus: 'audited',
        tvl: 200000000,
        exploitHistory: [],
        riskFactors: ['impermanent loss', 'slippage risk'],
        category: 'dex'
      },
      'pangolin': {
        safetyScore: 88,
        auditStatus: 'audited',
        tvl: 100000000,
        exploitHistory: [],
        riskFactors: ['impermanent loss', 'lower liquidity'],
        category: 'dex'
      },
      'uniswap': {
        safetyScore: 95,
        auditStatus: 'multiple_audits',
        tvl: 4000000000,
        exploitHistory: [],
        riskFactors: ['impermanent loss'],
        category: 'dex'
      },

      // Yield Aggregators
      'yearn': {
        safetyScore: 87,
        auditStatus: 'multiple_audits',
        tvl: 400000000,
        exploitHistory: ['2021_exploit_recovered'],
        riskFactors: ['complex strategies', 'smart contract risk'],
        category: 'yield'
      },

      // Bridge Protocols (Higher Risk)
      'avalanche_bridge': {
        safetyScore: 75,
        auditStatus: 'audited',
        tvl: 1000000000,
        exploitHistory: [],
        riskFactors: ['bridge risk', 'centralization'],
        category: 'bridge'
      }
    };
  }

  /**
   * MAIN METHOD: Comprehensive Risk Assessment
   * 
   * @param {Object} params
   * @param {string} params.protocol - Protocol name (e.g., "aave", "traderjoe")
   * @param {string} params.action - Action type ("swap", "supply", "borrow", "stake")
   * @param {string} params.tokenIn - Input token symbol
   * @param {string} params.tokenOut - Output token symbol
   * @param {number} params.amountUSD - Amount in USD
   * @param {Object} params.marketData - Current market data (prices, liquidity)
   * @param {Object} params.portfolioData - User's current portfolio
   * @returns {Object} Risk assessment with score and recommendations
   */
  async assessRisk(params) {
    const {
      protocol,
      action,
      tokenIn,
      tokenOut,
      amountUSD,
      marketData,
      portfolioData
    } = params;

    console.log(`🛡️  Assessing risk for ${action} on ${protocol}...`);

    // 1. Protocol Safety Assessment
    const protocolRisk = this.assessProtocolSafety(protocol);

    // 2. Market Volatility Assessment
    const volatilityRisk = await this.assessMarketVolatility(tokenIn, tokenOut, marketData);

    // 3. Action-Specific Risk
    const actionRisk = this.assessActionRisk(action, amountUSD, tokenIn, tokenOut, marketData);

    // 4. Portfolio Impact Risk
    const portfolioRisk = this.assessPortfolioImpact(
      portfolioData,
      action,
      tokenIn,
      tokenOut,
      amountUSD
    );

    // 5. Calculate Overall Risk Score (0-100, lower is better)
    const overallRisk = this.calculateOverallRisk({
      protocolRisk,
      volatilityRisk,
      actionRisk,
      portfolioRisk
    });

    // 6. Generate Recommendations
    const recommendations = this.generateRecommendations(overallRisk, {
      protocolRisk,
      volatilityRisk,
      actionRisk,
      portfolioRisk
    });

    return {
      overallRiskScore: overallRisk.score,
      riskLevel: overallRisk.level, // "LOW", "MEDIUM", "HIGH", "EXTREME"
      breakdown: {
        protocolSafety: protocolRisk,
        marketVolatility: volatilityRisk,
        actionSpecific: actionRisk,
        portfolioImpact: portfolioRisk
      },
      warnings: overallRisk.warnings,
      recommendations: recommendations,
      shouldProceed: overallRisk.score < 70, // Proceed if risk < 70
      maxRecommendedAmount: this.calculateMaxSafeAmount(overallRisk.score, amountUSD),
      timestamp: Date.now()
    };
  }

  /**
   * Assess Protocol Safety
   */
  assessProtocolSafety(protocolName) {
    const protocol = this.protocolSafetyScores[protocolName.toLowerCase()];

    if (!protocol) {
      // Unknown protocol = higher risk
      return {
        score: 50,
        level: 'MEDIUM',
        details: {
          protocolName,
          safetyScore: 50,
          auditStatus: 'unknown',
          tvl: 0,
          exploitHistory: [],
          riskFactors: ['unverified protocol', 'unknown audit status']
        },
        warnings: ['⚠️  Protocol not in safety database', '⚠️  Use with extreme caution']
      };
    }

    // Convert safety score (0-100) to risk score (100-0)
    const riskScore = 100 - protocol.safetyScore;

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        protocolName,
        safetyScore: protocol.safetyScore,
        auditStatus: protocol.auditStatus,
        tvl: protocol.tvl,
        category: protocol.category,
        exploitHistory: protocol.exploitHistory,
        riskFactors: protocol.riskFactors
      },
      warnings: this.getProtocolWarnings(protocol)
    };
  }

  /**
   * Assess Market Volatility
   */
  async assessMarketVolatility(tokenIn, tokenOut, marketData) {
    try {
      // Calculate volatility for both tokens
      const volatilityIn = this.calculateTokenVolatility(tokenIn, marketData);
      const volatilityOut = this.calculateTokenVolatility(tokenOut, marketData);

      // Average volatility
      const avgVolatility = (volatilityIn + volatilityOut) / 2;

      // Volatility risk score (0-100)
      const riskScore = Math.min(avgVolatility * 100, 100);

      return {
        score: riskScore,
        level: this.getRiskLevel(riskScore),
        details: {
          tokenIn: {
            symbol: tokenIn,
            volatility: volatilityIn,
            priceChange24h: marketData?.[tokenIn]?.priceChange24h || 0
          },
          tokenOut: {
            symbol: tokenOut,
            volatility: volatilityOut,
            priceChange24h: marketData?.[tokenOut]?.priceChange24h || 0
          },
          averageVolatility: avgVolatility
        },
        warnings: this.getVolatilityWarnings(avgVolatility)
      };
    } catch (error) {
      console.error('Error calculating volatility:', error);
      return {
        score: 50,
        level: 'MEDIUM',
        details: { error: 'Unable to calculate volatility' },
        warnings: ['⚠️  Volatility data unavailable']
      };
    }
  }

  /**
   * Calculate token volatility from market data
   */
  calculateTokenVolatility(token, marketData) {
    if (!marketData || !marketData[token]) {
      return 0.5; // Default moderate volatility
    }

    const data = marketData[token];
    
    // Simple volatility estimation from price change
    const priceChange = Math.abs(data.priceChange24h || 0);
    
    // Normalize to 0-1 scale
    if (priceChange < 5) return 0.2;        // Low volatility
    if (priceChange < 10) return 0.4;       // Moderate
    if (priceChange < 20) return 0.6;       // High
    if (priceChange < 40) return 0.8;       // Very high
    return 1.0;                              // Extreme
  }

  /**
   * Assess Action-Specific Risks
   */
  assessActionRisk(action, amountUSD, tokenIn, tokenOut, marketData) {
    switch (action.toLowerCase()) {
      case 'swap':
        return this.assessSwapRisk(amountUSD, tokenIn, tokenOut, marketData);
      
      case 'supply':
      case 'deposit':
        return this.assessSupplyRisk(amountUSD, tokenOut, marketData);
      
      case 'borrow':
        return this.assessBorrowRisk(amountUSD, tokenOut, marketData);
      
      case 'stake':
      case 'farm':
        return this.assessStakeRisk(amountUSD, tokenOut, marketData);
      
      default:
        return {
          score: 30,
          level: 'LOW',
          details: { action },
          warnings: []
        };
    }
  }

  /**
   * Assess Swap Risk (Slippage, Liquidity)
   */
  assessSwapRisk(amountUSD, tokenIn, tokenOut, marketData) {
    const liquidityIn = marketData?.[tokenIn]?.liquidity || 1000000;
    const liquidityOut = marketData?.[tokenOut]?.liquidity || 1000000;
    
    // Calculate liquidity impact
    const impactPercentIn = (amountUSD / liquidityIn) * 100;
    const impactPercentOut = (amountUSD / liquidityOut) * 100;
    const maxImpact = Math.max(impactPercentIn, impactPercentOut);

    // Risk score based on liquidity impact
    let riskScore = 0;
    if (maxImpact < 0.1) riskScore = 10;      // Negligible impact
    else if (maxImpact < 0.5) riskScore = 20; // Low impact
    else if (maxImpact < 1) riskScore = 35;   // Moderate impact
    else if (maxImpact < 2) riskScore = 50;   // High impact
    else if (maxImpact < 5) riskScore = 70;   // Very high impact
    else riskScore = 90;                       // Extreme impact

    // Estimate slippage
    const estimatedSlippage = this.estimateSlippage(maxImpact);

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        action: 'swap',
        amountUSD,
        tokenIn,
        tokenOut,
        liquidityImpact: maxImpact,
        estimatedSlippage,
        liquidityIn,
        liquidityOut
      },
      warnings: this.getSwapWarnings(maxImpact, estimatedSlippage)
    };
  }

  /**
   * Assess Supply/Deposit Risk
   */
  assessSupplyRisk(amountUSD, token, marketData) {
    // Supply is generally low risk, main concerns are smart contract risk (already covered)
    // and potential price drop while locked
    
    const volatility = this.calculateTokenVolatility(token, marketData);
    const riskScore = volatility * 30; // Max 30% risk for supply

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        action: 'supply',
        amountUSD,
        token,
        volatility,
        concerns: ['price volatility', 'withdrawal delays']
      },
      warnings: volatility > 0.6 ? ['⚠️  High volatility - price may drop while locked'] : []
    };
  }

  /**
   * Assess Borrow Risk (Liquidation)
   */
  assessBorrowRisk(amountUSD, token, marketData) {
    // Borrowing has higher risk due to liquidation potential
    const volatility = this.calculateTokenVolatility(token, marketData);
    const riskScore = 40 + (volatility * 40); // Base 40% + volatility

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        action: 'borrow',
        amountUSD,
        token,
        volatility,
        concerns: ['liquidation risk', 'interest rate changes', 'health factor']
      },
      warnings: [
        '⚠️  Monitor health factor closely',
        '⚠️  Price drop can trigger liquidation',
        volatility > 0.6 ? '⚠️  High volatility increases liquidation risk' : ''
      ].filter(Boolean)
    };
  }

  /**
   * Assess Staking/Farming Risk
   */
  assessStakeRisk(amountUSD, token, marketData) {
    const volatility = this.calculateTokenVolatility(token, marketData);
    const riskScore = 30 + (volatility * 30); // Base 30% + volatility

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        action: 'stake',
        amountUSD,
        token,
        volatility,
        concerns: ['impermanent loss (if LP)', 'token price volatility', 'lock-up period']
      },
      warnings: volatility > 0.7 ? ['⚠️  High volatility - potential impermanent loss'] : []
    };
  }

  /**
   * Assess Portfolio Impact Risk
   */
  assessPortfolioImpact(portfolioData, action, tokenIn, tokenOut, amountUSD) {
    if (!portfolioData || !portfolioData.holdings) {
      return {
        score: 20,
        level: 'LOW',
        details: { message: 'Portfolio data unavailable' },
        warnings: []
      };
    }

    const totalValue = portfolioData.totalValue || 1;
    const impact = (amountUSD / totalValue) * 100;

    // Check concentration risk
    const currentHoldings = portfolioData.holdings || [];
    const tokenOutHolding = currentHoldings.find(h => h.symbol === tokenOut);
    const currentExposure = tokenOutHolding ? (tokenOutHolding.valueUSD / totalValue) * 100 : 0;
    const newExposure = currentExposure + impact;

    // Risk score based on concentration
    let riskScore = 0;
    if (newExposure < 20) riskScore = 10;       // Well diversified
    else if (newExposure < 40) riskScore = 25;  // Moderate concentration
    else if (newExposure < 60) riskScore = 45;  // High concentration
    else if (newExposure < 80) riskScore = 65;  // Very high concentration
    else riskScore = 85;                         // Extreme concentration

    return {
      score: riskScore,
      level: this.getRiskLevel(riskScore),
      details: {
        portfolioValue: totalValue,
        transactionImpact: impact,
        currentExposure: currentExposure,
        newExposure: newExposure,
        diversificationScore: 100 - newExposure
      },
      warnings: this.getPortfolioWarnings(newExposure, impact)
    };
  }

  /**
   * Calculate Overall Risk Score (weighted average)
   */
  calculateOverallRisk(risks) {
    const weights = {
      protocolRisk: 0.35,    // 35% weight
      volatilityRisk: 0.25,  // 25% weight
      actionRisk: 0.25,      // 25% weight
      portfolioRisk: 0.15    // 15% weight
    };

    const score = Math.round(
      risks.protocolRisk.score * weights.protocolRisk +
      risks.volatilityRisk.score * weights.volatilityRisk +
      risks.actionRisk.score * weights.actionRisk +
      risks.portfolioRisk.score * weights.portfolioRisk
    );

    // Collect all warnings
    const allWarnings = [
      ...risks.protocolRisk.warnings,
      ...risks.volatilityRisk.warnings,
      ...risks.actionRisk.warnings,
      ...risks.portfolioRisk.warnings
    ].filter(Boolean);

    return {
      score,
      level: this.getRiskLevel(score),
      weights,
      warnings: allWarnings
    };
  }

  /**
   * Get risk level from score
   */
  getRiskLevel(score) {
    if (score < 25) return 'LOW';
    if (score < 50) return 'MEDIUM';
    if (score < 75) return 'HIGH';
    return 'EXTREME';
  }

  /**
   * Generate actionable recommendations
   */
  generateRecommendations(overallRisk, breakdown) {
    const recommendations = [];

    // Based on overall risk level
    if (overallRisk.level === 'EXTREME') {
      recommendations.push('🛑 STOP: Risk is too high. Consider alternatives.');
      recommendations.push('💡 Reduce amount by 80% or more');
      recommendations.push('💡 Choose a safer protocol or action');
    } else if (overallRisk.level === 'HIGH') {
      recommendations.push('⚠️  Proceed with caution');
      recommendations.push('💡 Consider reducing amount by 50%');
      recommendations.push('💡 Monitor position closely');
    } else if (overallRisk.level === 'MEDIUM') {
      recommendations.push('✅ Acceptable risk level');
      recommendations.push('💡 Set price alerts for monitoring');
    } else {
      recommendations.push('✅ Low risk - good to proceed');
    }

    // Protocol-specific
    if (breakdown.protocolRisk.score > 50) {
      recommendations.push('💡 Consider using a more established protocol (Aave, Uniswap)');
    }

    // Volatility-specific
    if (breakdown.volatilityRisk.score > 60) {
      recommendations.push('💡 Use limit orders instead of market orders');
      recommendations.push('💡 Wait for market to stabilize');
    }

    // Action-specific
    if (breakdown.actionRisk.details.estimatedSlippage > 2) {
      recommendations.push(`💡 High slippage (${breakdown.actionRisk.details.estimatedSlippage}%) - split into smaller trades`);
    }

    // Portfolio-specific
    if (breakdown.portfolioRisk.details.newExposure > 50) {
      recommendations.push('💡 Concentration risk detected - diversify more');
    }

    return recommendations;
  }

  /**
   * Calculate maximum safe amount based on risk score
   */
  calculateMaxSafeAmount(riskScore, requestedAmount) {
    if (riskScore < 25) return requestedAmount;           // Low risk - full amount OK
    if (riskScore < 50) return requestedAmount * 0.75;    // Medium - 75% safe
    if (riskScore < 75) return requestedAmount * 0.40;    // High - 40% safe
    return requestedAmount * 0.10;                         // Extreme - only 10% safe
  }

  /**
   * Helper: Estimate slippage from liquidity impact
   */
  estimateSlippage(impactPercent) {
    if (impactPercent < 0.1) return 0.1;
    if (impactPercent < 0.5) return 0.3;
    if (impactPercent < 1) return 0.5;
    if (impactPercent < 2) return 1.0;
    if (impactPercent < 5) return 2.5;
    return 5.0; // 5%+ slippage
  }

  /**
   * Helper: Get protocol-specific warnings
   */
  getProtocolWarnings(protocol) {
    const warnings = [];
    if (protocol.exploitHistory.length > 0) {
      warnings.push(`⚠️  Past exploit: ${protocol.exploitHistory[0]}`);
    }
    if (protocol.tvl < 100000000) { // < $100M
      warnings.push('⚠️  Low TVL - higher risk');
    }
    if (protocol.category === 'bridge') {
      warnings.push('⚠️  Bridge protocols have elevated risk');
    }
    return warnings;
  }

  /**
   * Helper: Get volatility warnings
   */
  getVolatilityWarnings(volatility) {
    const warnings = [];
    if (volatility > 0.7) {
      warnings.push('⚠️  Extreme volatility detected');
    } else if (volatility > 0.5) {
      warnings.push('⚠️  High volatility - prices may swing rapidly');
    }
    return warnings;
  }

  /**
   * Helper: Get swap warnings
   */
  getSwapWarnings(impact, slippage) {
    const warnings = [];
    if (impact > 5) {
      warnings.push('⚠️  Large liquidity impact - split into smaller trades');
    }
    if (slippage > 3) {
      warnings.push(`⚠️  High slippage expected (${slippage}%)`);
    } else if (slippage > 1) {
      warnings.push(`⚠️  Moderate slippage expected (${slippage}%)`);
    }
    return warnings;
  }

  /**
   * Helper: Get portfolio warnings
   */
  getPortfolioWarnings(newExposure, impact) {
    const warnings = [];
    if (newExposure > 70) {
      warnings.push('⚠️  CRITICAL: Over 70% portfolio concentration');
    } else if (newExposure > 50) {
      warnings.push('⚠️  High concentration risk (>50% in single asset)');
    }
    if (impact > 50) {
      warnings.push('⚠️  Transaction represents >50% of portfolio');
    }
    return warnings;
  }
}

// Export singleton
module.exports = new RiskManager();
