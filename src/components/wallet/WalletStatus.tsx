import React, { useState, useEffect } from 'react';
import { useWallet } from '../WalletProvider';
import { useBlockchain } from '../../hooks/useBlockchain';
import { Wallet, ExternalLink, Copy, Check } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useWalletSettings } from '../WalletProvider';

const WalletStatus: React.FC = () => {
  const { address, connected, disconnect } = useWallet();
  const { balance } = useBlockchain();
  const { network } = useWalletSettings();
  const [copied, setCopied] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleCopyAddress = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // Determine explorer URL based on network
  const getExplorerUrl = () => {
    if (!address) return '';

    if (network === 'mainnet') {
      return `https://explorer.coreum.com/coreum/accounts/${address}`;
    } else {
      return `https://explorer.testnet-1.coreum.dev/coreum-testnet-1/accounts/${address}`;
    }
  };

  const explorerUrl = getExplorerUrl();

  if (!connected || !address) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--card)] transition-colors"
      >
        <div className="w-2 h-2 rounded-full bg-[var(--success)]" />
        <Wallet className="w-4 h-4 text-[var(--accent)]" />
        <span>{formatAddress(address)}</span>
        {balance !== null && (
          <span className="font-medium">{balance.toFixed(2)} CORE</span>
        )}
      </button>

      {isDropdownOpen && (
        <div className="absolute top-full mt-1 right-0 w-64 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg z-50">
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-[var(--text-secondary)]">Connected to</span>
              <span className="font-medium">Keplr</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-[var(--text-secondary)]">Address</span>
              <div className="flex items-center justify-between">
                <span className="text-sm font-mono">{formatAddress(address)}</span>
                <button
                  onClick={handleCopyAddress}
                  className="p-1 rounded-md hover:bg-[var(--card-hover)]"
                >
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-[var(--text-secondary)]">Balance</span>
              <div className="font-medium">
                {balance !== null ? `${balance.toFixed(4)} CORE` : 'Loading...'}
              </div>
            </div>

            <div className="pt-2 flex justify-between">
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1 text-sm text-[var(--accent)] hover:underline"
              >
                <span>View on Explorer</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                onClick={() => {
                  disconnect();
                  setIsDropdownOpen(false);
                }}
                className="text-sm text-red-400 hover:text-red-300"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletStatus;
