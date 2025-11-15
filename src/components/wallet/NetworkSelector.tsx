import React, { useState } from 'react';
import { useWallet, NETWORKS, useWalletSettings } from '../WalletProvider';
import { ChevronDown, Check, Wifi, WifiOff } from 'lucide-react';
import { cn } from '../../utils/cn';

const NetworkSelector: React.FC = () => {
  const { network, setNetwork } = useWalletSettings();
  const { connected } = useWallet();
  const [isOpen, setIsOpen] = useState(false);

  const activeNetworks = Object.entries(NETWORKS)
    .filter(([_, config]) => config.active)
    .map(([key, config]) => ({ key, ...config }));

  const currentNetwork = NETWORKS[network as keyof typeof NETWORKS];

  const handleNetworkChange = (networkKey: string) => {
    setNetwork(networkKey);
    setIsOpen(false);
    // Note: Changing network requires reconnecting the wallet
    if (connected) {
      alert('Please reconnect your wallet to switch networks');
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center space-x-2 px-3 py-1.5 rounded-lg border transition-colors",
          connected ? "border-[var(--success)]/30 text-[var(--success)]" : "border-[var(--border)] text-[var(--text-secondary)]",
          "hover:bg-[var(--card)] focus:outline-none"
        )}
      >
        {connected ? (
          <Wifi className="w-4 h-4" />
        ) : (
          <WifiOff className="w-4 h-4" />
        )}
        <span className="text-sm">{currentNetwork?.name || 'Select Network'}</span>
        <ChevronDown className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute top-full mt-1 right-0 w-56 bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-lg z-50">
          <div className="py-1">
            {activeNetworks.map((networkConfig) => (
              <button
                key={networkConfig.key}
                onClick={() => handleNetworkChange(networkConfig.key)}
                className={cn(
                  "flex items-center w-full px-4 py-2 text-left hover:bg-[var(--card-hover)] transition-colors",
                  network === networkConfig.key ? "text-[var(--accent)] bg-[var(--accent)]/10" : "text-[var(--text-primary)]"
                )}
              >
                <div className="flex-1">
                  <div className="font-medium">{networkConfig.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{networkConfig.chainId}</div>
                </div>
                {network === networkConfig.key && <Check className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NetworkSelector;
