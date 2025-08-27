import { Keypair, PublicKey, VersionedTransaction } from '@solana/web3.js';
import * as SecureStore from 'expo-secure-store';
import bs58 from 'bs58';
import type { WalletAdapter } from '..';

const KEY = 'betvanta/dynamic-embedded-key';

async function getOrCreateKey(): Promise<Keypair> {
  const existing = await SecureStore.getItemAsync(KEY);
  if (existing) return Keypair.fromSecretKey(bs58.decode(existing));
  const kp = Keypair.generate();
  await SecureStore.setItemAsync(KEY, bs58.encode(kp.secretKey), {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return kp;
}

export function createEmbeddedDynamicAdapter(): WalletAdapter {
  // If Dynamic RN SDK is available, prefer it; otherwise, fallback to device-held key.
  try {
    // Lazy require so bundlers don't fail when SDK isn't installed
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const dynamicSdk = require('@dynamic-labs/react-native');
    if (dynamicSdk && typeof dynamicSdk.useDynamicContext === 'function') {
      const ctx = dynamicSdk.useDynamicContext?.() || {};
      const signer = ctx?.walletConnector?.solana;
      if (signer) {
        const adapter: WalletAdapter = {
          name: 'dynamic-sdk',
          async connect() { /* SDK handles session */ },
          async disconnect() { await ctx?.logout?.(); },
          async getPublicKey() { return new PublicKey(await signer.getPublicKey()); },
          async signMessage(msg: Uint8Array) { return await signer.signMessage(msg); },
          async signTransaction(tx: VersionedTransaction) { return await signer.signTransaction(tx); },
        };
        return adapter;
      }
    }
  } catch (_) {
    // ignore and fallback
  }
  return {
    name: 'dynamic-embedded',
    async connect() { await getOrCreateKey(); },
    async disconnect() { /* no-op */ },
    async getPublicKey(): Promise<PublicKey> { return (await getOrCreateKey()).publicKey; },
    async signMessage(msg: Uint8Array): Promise<Uint8Array> { return (await getOrCreateKey()).sign(msg); },
    async signTransaction(tx: VersionedTransaction): Promise<VersionedTransaction> { tx.sign([await getOrCreateKey()]); return tx; },
  };
}
