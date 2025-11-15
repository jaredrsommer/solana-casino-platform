import { useState, useCallback, useEffect, useMemo } from 'react';
import { useWallet } from '../components/WalletProvider';
import { SigningCosmWasmClient } from '@cosmjs/cosmwasm-stargate';
import { GasPrice } from '@cosmjs/stargate';
import { create } from 'zustand';
import { toast } from 'react-hot-toast';
import { NETWORKS, useWalletSettings } from '../components/WalletProvider';

// Fee recipient wallet address (receives 1% of all transactions)
const FEE_RECIPIENT_ADDRESS = 'core1[UPDATE_WITH_YOUR_COREUM_ADDRESS]'; // Update this with actual Coreum address
const FEE_PERCENTAGE = 0.01; // 1%

// Store for transaction history
interface TransactionState {
  transactions: Array<{
    hash: string;
    status: 'pending' | 'confirmed' | 'failed';
    timestamp: number;
    amount: number;
    feeAmount?: number;
    type: 'bet' | 'win' | 'loss' | 'deposit' | 'withdraw' | 'fee';
    game?: string;
    recipient?: string;
  }>;
  addTransaction: (tx: {
    hash: string;
    status: 'pending' | 'confirmed' | 'failed';
    amount: number;
    feeAmount?: number;
    type: 'bet' | 'win' | 'loss' | 'deposit' | 'withdraw' | 'fee';
    game?: string;
    recipient?: string;
  }) => void;
  updateTransactionStatus: (hash: string, status: 'pending' | 'confirmed' | 'failed') => void;
}

export const useTransactionStore = create<TransactionState>((set) => ({
  transactions: [],
  addTransaction: (tx) => set((state) => ({
    transactions: [
      {
        ...tx,
        timestamp: Date.now(),
      },
      ...state.transactions
    ]
  })),
  updateTransactionStatus: (hash, status) => set((state) => ({
    transactions: state.transactions.map(tx =>
      tx.hash === hash ? { ...tx, status } : tx
    )
  }))
}));

export const useBlockchain = () => {
  const { connected, address } = useWallet();
  const { network } = useWalletSettings();
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [client, setClient] = useState<SigningCosmWasmClient | null>(null);
  const { addTransaction, updateTransactionStatus } = useTransactionStore();

  const currentNetwork = NETWORKS[network as keyof typeof NETWORKS] || NETWORKS.testnet;

  // Initialize CosmWasm client
  useEffect(() => {
    const initClient = async () => {
      if (!connected || !address || !window.keplr) {
        setClient(null);
        return;
      }

      try {
        const offlineSigner = window.keplr.getOfflineSigner(currentNetwork.chainId);

        const signingClient = await SigningCosmWasmClient.connectWithSigner(
          currentNetwork.rpc,
          offlineSigner,
          {
            gasPrice: GasPrice.fromString('0.1ucore'),
          }
        );

        setClient(signingClient);
      } catch (error) {
        console.error('Failed to initialize CosmWasm client:', error);
      }
    };

    initClient();
  }, [connected, address, currentNetwork]);

  // Fetch balance
  const fetchBalance = useCallback(async () => {
    if (!address || !client) {
      setBalance(null);
      return null;
    }

    try {
      const balanceResponse = await client.getBalance(address, 'ucore');
      const coreBalance = parseFloat(balanceResponse.amount) / 1_000_000; // Convert from ucore to CORE
      setBalance(coreBalance);
      return coreBalance;
    } catch (error) {
      console.error('Error fetching balance:', error);
      return null;
    }
  }, [client, address]);

  // Place a bet
  const placeBet = useCallback(async (
    amount: number,
    gameId: string,
    metadata: Record<string, any> = {}
  ) => {
    if (!address || !client || !amount || amount <= 0) {
      throw new Error('Invalid bet parameters or wallet not connected');
    }

    setIsLoading(true);

    try {
      // Calculate the fee amount (1% of the bet)
      const feeAmount = amount * FEE_PERCENTAGE;
      const gameAmount = amount - feeAmount;

      // Convert CORE to ucore (multiply by 1,000,000)
      const gameAmountUcore = Math.floor(gameAmount * 1_000_000);
      const feeAmountUcore = Math.floor(feeAmount * 1_000_000);

      // For now, we'll send to self as placeholder
      // In production, this would send to the game contract
      const gameRecipient = address; // Replace with game contract address

      // Create send messages
      const sendMsgs = [
        {
          typeUrl: '/cosmos.bank.v1beta1.MsgSend',
          value: {
            fromAddress: address,
            toAddress: gameRecipient,
            amount: [{ denom: 'ucore', amount: gameAmountUcore.toString() }],
          },
        },
        {
          typeUrl: '/cosmos.bank.v1beta1.MsgSend',
          value: {
            fromAddress: address,
            toAddress: FEE_RECIPIENT_ADDRESS,
            amount: [{ denom: 'ucore', amount: feeAmountUcore.toString() }],
          },
        },
      ];

      // Broadcast transaction
      const result = await client.signAndBroadcast(
        address,
        sendMsgs,
        'auto',
        `Bet: ${gameId} | Amount: ${gameAmount} CORE | Fee: ${feeAmount} CORE`
      );

      if (result.code !== 0) {
        throw new Error(`Transaction failed: ${result.rawLog}`);
      }

      const txHash = result.transactionHash;

      // Add main transaction to history
      addTransaction({
        hash: txHash,
        status: 'confirmed',
        amount: gameAmount,
        feeAmount,
        type: 'bet',
        game: gameId
      });

      // Add fee transaction to history
      addTransaction({
        hash: txHash,
        status: 'confirmed',
        amount: feeAmount,
        type: 'fee',
        recipient: FEE_RECIPIENT_ADDRESS
      });

      // Refresh balance
      await fetchBalance();

      // Show a notification about the fee
      toast.success(`1% fee (${feeAmount.toFixed(4)} CORE) sent to support the platform`, {
        duration: 4000,
        icon: '💰',
      });

      return {
        success: true,
        hash: txHash,
        metadata: {
          ...metadata,
          feeAmount,
          feeRecipient: FEE_RECIPIENT_ADDRESS,
          gameAmount
        }
      };
    } catch (error) {
      console.error('Error placing bet:', error);
      toast.error('Transaction failed. Please try again.');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, client, addTransaction, updateTransactionStatus, fetchBalance]);

  // Initialize and refresh balance
  useEffect(() => {
    fetchBalance();

    // Refresh balance every 15 seconds
    const intervalId = setInterval(fetchBalance, 15000);

    return () => clearInterval(intervalId);
  }, [fetchBalance]);

  return {
    balance,
    isLoading,
    placeBet,
    fetchBalance,
    connected,
    address
  };
};
