'use client';

import { usePortfolio } from '@/hooks/usePortfolio';
import { useAccount } from 'wagmi';

export function PortfolioOverview() {
  const { address, isConnected } = useAccount();
  const { data: portfolio, isLoading, error } = usePortfolio();

  if (!isConnected || !address) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold mb-4 text-white">Portfolio</h2>
        <p className="text-gray-400">Connect wallet to view portfolio</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold mb-4 text-white">Portfolio</h2>
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-gray-800 rounded"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-16 bg-gray-800 rounded"></div>
            <div className="h-16 bg-gray-800 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !portfolio?.data) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <h2 className="text-xl font-bold mb-4 text-white">Portfolio</h2>
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-4">
          <p className="text-red-400">Failed to load portfolio</p>
          <p className="text-sm text-gray-400 mt-1">{error?.message || 'Unknown error'}</p>
        </div>
      </div>
    );
  }

  const { totalValueUSD, tokenCount, tokens = [], network } = portfolio.data || {};
  const totalValue =
    Number.isFinite(Number(totalValueUSD)) ? Number(totalValueUSD).toFixed(2) : '—';

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Portfolio Overview</h2>
        <span className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded">{network || '—'}</span>
      </div>

      {/* Total Value */}
      <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-lg p-6 mb-6 border border-purple-800/50">
        <p className="text-gray-400 text-sm mb-1">Total Portfolio Value</p>
        <p className="text-4xl font-bold text-white">${totalValue}</p>
        <p className="text-sm text-gray-400 mt-2">
          {typeof tokenCount === 'number' ? tokenCount : tokens.length}{' '}
          {(typeof tokenCount === 'number' ? tokenCount : tokens.length) === 1 ? 'asset' : 'assets'}
        </p>
      </div>

      {/* Token Balances */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-white mb-3">Holdings</h3>

        {tokens.length > 0 ? (
          tokens.map((token: any, index: number) => {
            const asset = token?.asset ?? token?.symbol ?? '—';
            const initial = asset?.charAt ? asset.charAt(0) : '?';
            const balance =
              typeof token?.balance === 'number'
                ? token.balance
                : token?.balance ?? '—';

            const valueUSDNum = Number(token?.valueUSD);
            const showValueUSD = Number.isFinite(valueUSDNum);

            const priceNum = Number(token?.price);
            const showPrice = Number.isFinite(priceNum);

            return (
              <div key={`${asset}-${token?.address || index}`} className="bg-gray-800 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center font-bold text-white">
                    {initial || '?'}
                  </div>
                  <div>
                    <p className="font-semibold text-white">{asset}</p>
                    <p className="text-sm text-gray-400">
                      {balance} {asset}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-white">
                    {showValueUSD ? `$${valueUSDNum.toFixed(2)}` : '—'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {showPrice ? `$${priceNum.toFixed(2)}` : '—'}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-gray-800 rounded-lg p-4 text-center">
            <p className="text-gray-400">No tokens found in wallet</p>
            <p className="text-sm text-gray-500 mt-1">Get testnet tokens from Avalanche Fuji faucet</p>
          </div>
        )}
      </div>
    </div>
  );
}