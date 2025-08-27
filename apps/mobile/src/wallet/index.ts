import { clusterApiUrl, Connection, Keypair, PublicKey, TransactionMessage, VersionedTransaction } from "@solana/web3.js";
import * as SecureStore from "expo-secure-store";
import bs58 from "bs58";
import { getJWT } from "../auth/jwt";
import { createEmbeddedDynamicAdapter } from "./adapters/embeddedDynamic";
import { createMwaAdapter } from "./adapters/mwa";

export type WalletAdapter = {
  name: string;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  getPublicKey: () => Promise<PublicKey>;
  signMessage: (msg: Uint8Array) => Promise<Uint8Array>;
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>;
};

const DEVICE_KEY = "betvanta/device-key";

async function getOrCreateDeviceKey(): Promise<Keypair> {
  const existing = await SecureStore.getItemAsync(DEVICE_KEY);
  if (existing) return Keypair.fromSecretKey(bs58.decode(existing));
  const kp = Keypair.generate();
  await SecureStore.setItemAsync(DEVICE_KEY, bs58.encode(kp.secretKey), {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
  return kp;
}

function createEmbeddedAdapter(): WalletAdapter { return createEmbeddedDynamicAdapter(); }

// Placeholder adapters wired behind feature flags; default to embedded behavior until SDKs are added.
function createDynamicAdapter(): WalletAdapter {
  const envId = process.env.EXPO_PUBLIC_DYNAMIC_ENV_ID;
  if (!envId) return createEmbeddedAdapter();
  // Wire Dynamic SDK here in the future; for now, safe fallback to embedded key.
  return createEmbeddedAdapter();
}

// MWA adapter provided from ./adapters/mwa

function selectAdapter(): WalletAdapter {
  const useMwa = String(process.env.EXPO_PUBLIC_WALLET_USE_MWA || "false").toLowerCase() === "true";
  if (useMwa) return createMwaAdapter();
  return createDynamicAdapter();
}

export const wallet: WalletAdapter = selectAdapter();

export function getWallet(): WalletAdapter { return wallet; }

export async function getPublicKeyBase58(): Promise<string> {
  const pk = await wallet.getPublicKey();
  return pk.toBase58();
}

export async function signAndSendTx(txOrBase64: VersionedTransaction | string): Promise<string> {
  const conn = new Connection(process.env.EXPO_PUBLIC_CLUSTER === 'mainnet' ? clusterApiUrl('mainnet-beta') : clusterApiUrl('devnet'), { commitment: 'confirmed' });
  const tx = typeof txOrBase64 === 'string' ? VersionedTransaction.deserialize(Buffer.from(txOrBase64, 'base64')) : txOrBase64;
  const signed = await wallet.signTransaction(tx);
  const sig = await conn.sendTransaction(signed, { maxRetries: 3 });
  return sig;
}

export async function getAuthToken(): Promise<string | null> {
  return getJWT();
}
