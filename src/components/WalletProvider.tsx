import { FC, ReactNode, createContext, useContext, useState, useEffect, useCallback } from 'react';
import { create } from 'zustand';
import { Window as KeplrWindow } from '@keplr-wallet/types';

declare global {
  interface Window extends KeplrWindow {}
}

// Coreum network configurations
const NETWORKS = {
  mainnet: {
    name: 'Coreum Mainnet',
    chainId: 'coreum-mainnet-1',
    rpc: 'https://full-node.mainnet-1.coreum.dev:26657',
    rest: 'https://full-node.mainnet-1.coreum.dev:1317',
    chainName: 'Coreum',
    stakeCurrency: {
      coinDenom: 'CORE',
      coinMinimalDenom: 'ucore',
      coinDecimals: 6,
    },
    bip44: {
      coinType: 990,
    },
    bech32Config: {
      bech32PrefixAccAddr: 'core',
      bech32PrefixAccPub: 'corepub',
      bech32PrefixValAddr: 'corevaloper',
      bech32PrefixValPub: 'corevaloperpub',
      bech32PrefixConsAddr: 'corevalcons',
      bech32PrefixConsPub: 'corevalconspub',
    },
    currencies: [
      {
        coinDenom: 'CORE',
        coinMinimalDenom: 'ucore',
        coinDecimals: 6,
      },
    ],
    feeCurrencies: [
      {
        coinDenom: 'CORE',
        coinMinimalDenom: 'ucore',
        coinDecimals: 6,
        gasPriceStep: {
          low: 0.0625,
          average: 0.1,
          high: 62.5,
        },
      },
    ],
    features: ['cosmwasm'],
    active: true
  },
  testnet: {
    name: 'Coreum Testnet',
    chainId: 'coreum-testnet-1',
    rpc: 'https://full-node.testnet-1.coreum.dev:26657',
    rest: 'https://full-node.testnet-1.coreum.dev:1317',
    chainName: 'Coreum Testnet',
    stakeCurrency: {
      coinDenom: 'TESTCORE',
      coinMinimalDenom: 'utestcore',
      coinDecimals: 6,
    },
    bip44: {
      coinType: 990,
    },
    bech32Config: {
      bech32PrefixAccAddr: 'testcore',
      bech32PrefixAccPub: 'testcorepub',
      bech32PrefixValAddr: 'testcorevaloper',
      bech32PrefixValPub: 'testcorevaloperpub',
      bech32PrefixConsAddr: 'testcorevalcons',
      bech32PrefixConsPub: 'testcorevalconspub',
    },
    currencies: [
      {
        coinDenom: 'TESTCORE',
        coinMinimalDenom: 'utestcore',
        coinDecimals: 6,
      },
    ],
    feeCurrencies: [
      {
        coinDenom: 'TESTCORE',
        coinMinimalDenom: 'utestcore',
        coinDecimals: 6,
        gasPriceStep: {
          low: 0.0625,
          average: 0.1,
          high: 62.5,
        },
      },
    ],
    features: ['cosmwasm'],
    active: true
  }
};

// Wallet context types
interface WalletContextType {
  connected: boolean;
  connecting: boolean;
  address: string | null;
  publicKey: Uint8Array | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  signAndBroadcast: (msgs: any[]) => Promise<any>;
}

// Create wallet context
const WalletContext = createContext<WalletContextType>({
  connected: false,
  connecting: false,
  address: null,
  publicKey: null,
  connect: async () => {},
  disconnect: () => {},
  signAndBroadcast: async () => {},
});

// Wallet settings store
interface WalletSettingsState {
  network: string;
  setNetwork: (network: string) => void;
  autoConnect: boolean;
  setAutoConnect: (autoConnect: boolean) => void;
}

export const useWalletSettings = create<WalletSettingsState>((set) => ({
  network: 'testnet', // Default to testnet for development
  setNetwork: (network) => set({ network }),
  autoConnect: true,
  setAutoConnect: (autoConnect) => set({ autoConnect })
}));

const WalletProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { network, autoConnect } = useWalletSettings();
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [publicKey, setPublicKey] = useState<Uint8Array | null>(null);

  const currentNetwork = NETWORKS[network as keyof typeof NETWORKS] || NETWORKS.testnet;

  const connect = useCallback(async () => {
    if (!window.keplr) {
      alert('Please install Keplr wallet extension');
      window.open('https://www.keplr.app/download', '_blank');
      return;
    }

    try {
      setConnecting(true);

      // Suggest the chain to Keplr
      await window.keplr.experimentalSuggestChain({
        chainId: currentNetwork.chainId,
        chainName: currentNetwork.chainName,
        rpc: currentNetwork.rpc,
        rest: currentNetwork.rest,
        bip44: currentNetwork.bip44,
        bech32Config: currentNetwork.bech32Config,
        currencies: currentNetwork.currencies,
        feeCurrencies: currentNetwork.feeCurrencies,
        stakeCurrency: currentNetwork.stakeCurrency,
        features: currentNetwork.features,
      });

      // Enable the chain
      await window.keplr.enable(currentNetwork.chainId);

      // Get the offline signer
      const offlineSigner = window.keplr.getOfflineSigner(currentNetwork.chainId);
      const accounts = await offlineSigner.getAccounts();

      if (accounts.length > 0) {
        setAddress(accounts[0].address);
        setPublicKey(accounts[0].pubkey);
        setConnected(true);
        console.log('Wallet connected:', accounts[0].address);
      }
    } catch (error) {
      console.error('Failed to connect wallet:', error);
      alert('Failed to connect wallet. Please try again.');
    } finally {
      setConnecting(false);
    }
  }, [currentNetwork]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setPublicKey(null);
    setConnected(false);
    console.log('Wallet disconnected');
  }, []);

  const signAndBroadcast = useCallback(async (msgs: any[]) => {
    if (!window.keplr || !address) {
      throw new Error('Wallet not connected');
    }

    // This is a placeholder - actual implementation would use SigningCosmWasmClient
    // from @cosmjs/cosmwasm-stargate to sign and broadcast transactions
    console.log('Signing and broadcasting messages:', msgs);

    return { transactionHash: 'placeholder-tx-hash' };
  }, [address]);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect && window.keplr) {
      connect();
    }
  }, [autoConnect, connect]);

  // Listen for Keplr account changes
  useEffect(() => {
    if (window.keplr) {
      window.addEventListener('keplr_keystorechange', () => {
        console.log('Keplr account changed');
        if (connected) {
          connect(); // Reconnect with new account
        }
      });
    }

    return () => {
      window.removeEventListener('keplr_keystorechange', () => {});
    };
  }, [connected, connect]);

  const value: WalletContextType = {
    connected,
    connecting,
    address,
    publicKey,
    connect,
    disconnect,
    signAndBroadcast,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

// Custom hook to use wallet context
export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

export { WalletProvider, NETWORKS };
