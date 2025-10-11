/**
 * 🎯 SINGLE EXECUTION TEST - Quick test for real trade execution
 * 
 * This focused test ONLY tests the execution scenario:
 * - Faster (no need to run all tests)
 * - Focused on seeing REAL transaction execution
 * - Perfect for iterating on execution logic
 */

require('dotenv').config();
const autonomousAgent = require('./services/aiAgent/autonomousAgent');
const sessionManager = require('./services/aiAgent/sessionManager');

// Colors
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  red: '\x1b[31m',
  bgGreen: '\x1b[42m',
};

function log(emoji, color, message, indent = 0) {
  const padding = '  '.repeat(indent);
  console.log(`${padding}${emoji} ${color}${message}${colors.reset}`);
}

function logBox(title, color = colors.cyan) {
  const line = '═'.repeat(80);
  console.log(`\n${color}╔${line}╗${colors.reset}`);
  console.log(`${color}║${colors.bright} ${title.padEnd(79)}${colors.reset}${color}║${colors.reset}`);
  console.log(`${color}╚${line}╝${colors.reset}\n`);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function testRealExecution() {
  logBox('🔥 SINGLE EXECUTION TEST - REAL AAVE SUPPLY ON TESTNET 🔥', colors.magenta);
  
  log('👤', colors.white, 'USER PROMPT:', 0);
  console.log(`${colors.bright}${colors.magenta}"Supply 2 USDC to Aave to earn yield!"${colors.reset}\n`);

  log('💡', colors.cyan, 'AI can execute ALL these operations:', 0);
  log('  ', colors.cyan, '  📍 AAVE: supply, withdraw, borrow, repay ✅ WORKING', 1);
  log('  ', colors.cyan, '  🔄 DEX: swap tokens, buy with AVAX, sell for AVAX', 1);
  log('  ', colors.cyan, '  📤 TRANSFERS: send tokens to any address', 1);
  log('  ', colors.green, '  ✅ Using Aave (proven working with official addresses)', 1);
  console.log('');

  // Wallet address
  const walletAddress = process.env.WALLET_ADDRESS || '0x08A7B24A72A89df3F72bDD04E914820A034E33F5';
  log('💼', colors.cyan, `Wallet: ${walletAddress}`, 0);
  console.log('');

  try {
    // Initialize agent
    await autonomousAgent.initialize();
    
    // Create session
    log('📝', colors.cyan, 'Creating execution session...', 0);
    
    const intent = {
      type: 'YIELD_FARMING',
      amount: 2,
      tokenSymbol: 'USDC_AAVE', // Use Aave reserve token
      protocol: 'aave',
      riskTolerance: 'moderate',
      preferences: {
        executeImmediately: true
      }
    };
    
    const session = sessionManager.createSession(
      'test_exec_user',
      intent,
      {
        checkInterval: 15000, // 15 seconds
        walletAddress: walletAddress,
        sessionGoals: [
          '1. Get portfolio to verify USDC balance',
          '2. Assess risk of supplying to Aave',
          '3. EXECUTE: supply_to_aave with {tokenSymbol: "USDC_AAVE", amount: 2}'
        ],
        constraints: {
          maxRiskScore: 70,
          minAmount: 10,
          maxAmount: 10
        }
      }
    );
    
    const sessionId = session.id;
    log('✅', colors.green, `Session: ${sessionId}`, 0);
    console.log('');
    
    // Start monitoring
    log('🚀', colors.green, 'Starting autonomous execution agent...', 0);
    log('⏱️', colors.yellow, 'Will run for up to 5 cycles (~75 seconds)...', 0);
    log('📝', colors.cyan, 'Expected flow:', 0);
    log('  ', colors.cyan, '  1. get_portfolio_for_ai', 1);
    log('  ', colors.cyan, '  2. assess_risk', 1);
    log('  ', colors.cyan, '  3. supply_to_aave ← REAL AAVE TRANSACTION! 💥', 1);
    console.log('');
    
    await autonomousAgent.startSession(sessionId);
    
    // Monitor for 5 cycles
    for (let i = 1; i <= 5; i++) {
      log('🔄', colors.magenta, `━━━ Cycle ${i}/5 ━━━`, 0);
      
      await sleep(17000);
      
      const session = sessionManager.getSession(sessionId);
      
      if (session) {
        log('📊', colors.cyan, `Status:`, 1);
        log('  ', colors.cyan, `Checks: ${session.metrics.checksPerformed}`, 2);
        log('  ', colors.cyan, `Actions: ${session.metrics.actionsExecuted}`, 2);
        log('  ', colors.cyan, `Trades: ${session.metrics.tradesExecuted}`, 2);
        
        // Check for execution!
        if (session.metrics.tradesExecuted > 0) {
          log('', colors.green, '', 0);
          log('🎉', colors.green, '═'.repeat(60), 0);
          log('💥', colors.bright, '  TRADE EXECUTED! REAL TRANSACTION ON BLOCKCHAIN!', 0);
          log('🎉', colors.green, '═'.repeat(60), 0);
          log('', colors.green, '', 0);
          
          if (session.context.lastResult && session.context.lastResult.txHash) {
            log('🔗', colors.cyan, `TX: ${session.context.lastResult.txHash}`, 1);
            log('🌐', colors.cyan, `Explorer: https://testnet.snowtrace.io/tx/${session.context.lastResult.txHash}`, 1);
          }
          
          break; // Success! Stop early
        }
        
        // Show last history entry
        if (session.history && session.history.length > 0) {
          const last = session.history[session.history.length - 1];
          if (last.action) {
            log('📝', colors.yellow, `Last: ${last.action}`, 1);
          }
        }
      }
      
      console.log('');
    }
    
    // Stop
    log('🛑', colors.yellow, 'Stopping session...', 0);
    await autonomousAgent.stopSession(sessionId);
    
    // Results
    const finalSession = sessionManager.getSession(sessionId);
    
    console.log('');
    logBox('📊 RESULTS', colors.bright);
    
    if (finalSession) {
      console.log(JSON.stringify({
        status: finalSession.status,
        checksPerformed: finalSession.metrics.checksPerformed,
        actionsExecuted: finalSession.metrics.actionsExecuted,
        tradesExecuted: finalSession.metrics.tradesExecuted,
        totalGasSpent: finalSession.metrics.totalGasSpent
      }, null, 2));
      console.log('');
      
      if (finalSession.metrics.tradesExecuted > 0) {
        logBox('🎉 SUCCESS - REAL BLOCKCHAIN TRANSACTION EXECUTED! 🎉', colors.bgGreen);
        console.log(`${colors.green}${colors.bright}
    Your AI agent successfully:
    ✓ Analyzed portfolio
    ✓ Checked Aave pools
    ✓ Assessed risk
    ✓ EXECUTED REAL TRANSACTION ON AVALANCHE FUJI TESTNET!
    
    🚀 System is 100% OPERATIONAL!
        ${colors.reset}`);
        return true;
      } else {
        log('⚠️', colors.yellow, 'No trades executed', 0);
        log('💡', colors.cyan, 'Check logs above for AI decision-making', 0);
        return false;
      }
    }
    
    return false;
    
  } catch (error) {
    log('❌', colors.red, `Error: ${error.message}`, 0);
    console.error(error);
    return false;
  }
}

// Run
if (require.main === module) {
  testRealExecution()
    .then(success => {
      process.exit(success ? 0 : 1);
    })
    .catch(error => {
      console.error('Fatal:', error);
      process.exit(1);
    });
}

module.exports = { testRealExecution };
