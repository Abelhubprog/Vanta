import type { WalletAdapter } from '..';
import { createEmbeddedDynamicAdapter } from './embeddedDynamic';
import { VersionedTransaction, PublicKey } from '@solana/web3.js';

export function createMwaAdapter(): WalletAdapter {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mwa = require('@solana-mobile/mobile-wallet-adapter-protocol');
    const useAdapter = mwa?.useWalletAdapter;
    if (typeof useAdapter === 'function') {
      const hook = useAdapter();
      if (hook) {
        const adapter: WalletAdapter = {
          name: 'mwa',
          async connect() { /* handled by hook/session */ },
          async disconnect() { /* not required */ },
          async getPublicKey() { return new PublicKey(await hook.getPublicKey()); },
          async signMessage(msg: Uint8Array) { return await hook.signMessage(msg); },
          async signTransaction(tx: VersionedTransaction) { return await hook.signTransaction(tx); },
        };
        return adapter;
      }
    }
  } catch (_) {
    // ignore and fallback
  }
  const fallback = createEmbeddedDynamicAdapter();
  return { ...fallback, name: 'mwa-fallback' };
}
