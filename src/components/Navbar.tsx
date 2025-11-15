import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from './WalletProvider';
import { Coins, Dices, PlusCircle, Settings, Wallet } from 'lucide-react';

const Navbar = () => {
  const { connected, connecting, address, connect, disconnect } = useWallet();

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <nav className="glass sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2">
              <Coins className="w-8 h-8 text-[var(--accent)]" />
              <span className="text-xl font-bold">
                CoreumCasino
              </span>
            </Link>

            <div className="hidden md:flex items-center space-x-4">
              <Link
                to="/games"
                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg hover:bg-[var(--card)] transition-colors"
              >
                <Dices className="w-4 h-4" />
                <span>Games</span>
              </Link>
              <Link
                to="/create"
                className="flex items-center space-x-2 px-3 py-1.5 rounded-lg hover:bg-[var(--card)] transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Casino</span>
              </Link>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="p-2 rounded-lg hover:bg-[var(--card)] transition-colors">
              <Settings className="w-5 h-5" />
            </button>

            {!connected ? (
              <button
                onClick={connect}
                disabled={connecting}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-[var(--accent)] text-white font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Wallet className="w-4 h-4" />
                <span>{connecting ? 'Connecting...' : 'Connect Keplr'}</span>
              </button>
            ) : (
              <div className="flex items-center space-x-2">
                <div className="px-4 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-[var(--success)]" />
                  <span className="text-sm font-medium">{formatAddress(address!)}</span>
                </div>
                <button
                  onClick={disconnect}
                  className="px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] hover:border-[var(--error)] hover:text-[var(--error)] transition-colors text-sm"
                >
                  Disconnect
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
