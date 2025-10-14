'use client';

import { ConnectButton } from '@/components/wallet/ConnectButton';
import { PortfolioOverview } from '@/components/portfolio/PortfolioOverview';
import { PromptInput } from '@/components/agent/PromptInput';
import { SessionCard } from '@/components/agent/SessionCard';
import { useAccount } from 'wagmi';

export default function HomePage() {
  const { isConnected } = useAccount();

  return (
    <main className="min-h-screen bg-black">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">DeFi AI Pilot</h1>
            <p className="text-gray-400 mt-1">Gasless AI-powered DeFi strategies on Avalanche</p>
          </div>
          <ConnectButton />
        </div>

        {!isConnected ? (
          <div className="bg-gray-900 rounded-lg p-12 border border-gray-800 text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Welcome to DeFi AI Pilot</h2>
            <p className="text-gray-400 mb-6">
              Connect your wallet to start using AI-powered DeFi strategies
            </p>
            <div className="flex justify-center">
              <ConnectButton />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Portfolio Overview */}
            <PortfolioOverview />

            {/* Strategy Input */}
            <PromptInput />

            {/* Active Sessions */}
            <SessionCard />

            {/* Strategy Menu */}
            <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
              <h2 className="text-xl font-bold mb-4 text-white">Available Strategies</h2>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">💱 Swap Tokens</h3>
                  <p className="text-sm text-gray-400">
                    Exchange tokens using Trader Joe V2 with best rates
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "Swap 0.1 AVAX to USDC"
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">🌾 Yield Farming</h3>
                  <p className="text-sm text-gray-400">
                    Supply assets to Aave V3 to earn interest
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "Supply 100 USDC to Aave for yield"
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">👥 Copy Trading</h3>
                  <p className="text-sm text-gray-400">
                    Monitor and copy trades from smart wallets
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "Copy trade wallet 0x123... with $50"
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">⚖️ Portfolio Rebalancing</h3>
                  <p className="text-sm text-gray-400">
                    Automatically rebalance your portfolio allocation
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "Rebalance to 50% AVAX, 50% USDC"
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">💸 Withdraw Assets</h3>
                  <p className="text-sm text-gray-400">
                    Withdraw supplied assets from Aave V3
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "Withdraw all USDC from Aave"
                  </p>
                </div>

                <div className="bg-gray-800 rounded-lg p-4">
                  <h3 className="font-bold text-white mb-2">📊 DCA Strategy</h3>
                  <p className="text-sm text-gray-400">
                    Dollar-cost average into tokens over time
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Example: "DCA $10 into AVAX every hour"
                  </p>
                </div>
              </div>
            </div>

            {/* Info Footer */}
            <div className="bg-blue-900/20 border border-blue-500 rounded-lg p-4">
              <h3 className="font-bold text-blue-400 mb-2">ℹ️ How It Works</h3>
              <ul className="text-sm text-gray-300 space-y-2">
                <li>
                  <strong>Execute Once:</strong> AI generates a strategy, you can simulate or execute immediately
                </li>
                <li>
                  <strong>Monitor & Execute:</strong> AI continuously monitors conditions and executes when criteria are met
                </li>
                <li>
                  <strong>Gasless Transactions:</strong> All transactions are sponsored via 0xGasless on Avalanche Fuji
                </li>
                <li>
                  <strong>Risk Management:</strong> Each strategy includes risk assessment and health factor monitoring
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
