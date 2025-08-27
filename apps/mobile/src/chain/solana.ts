import { Connection, clusterApiUrl, VersionedTransaction, TransactionMessage, PublicKey } from "@solana/web3.js";
import { wallet } from "../wallet";

export type Cluster = "devnet" | "mainnet";

export function getCluster(): Cluster {
  const c = (process.env.EXPO_PUBLIC_CLUSTER || "devnet").toLowerCase();
  if (c !== "devnet" && c !== "mainnet") return "devnet";
  return c;
}

export function getConnection(): Connection {
  const cluster = getCluster();
  const url = cluster === "devnet" ? clusterApiUrl("devnet") : clusterApiUrl("mainnet-beta");
  return new Connection(url, { commitment: "confirmed" });
}

export async function buildV0Tx(instructions: any[], payer: PublicKey | null = null): Promise<VersionedTransaction> {
  const connection = getConnection();
  const { blockhash } = await connection.getLatestBlockhash({ commitment: "finalized" });
  const feePayer = payer ?? (await wallet.getPublicKey());
  const msg = new TransactionMessage({
    payerKey: feePayer,
    recentBlockhash: blockhash,
    instructions
  }).compileToV0Message();
  return new VersionedTransaction(msg);
}

export async function signAndSend(tx: VersionedTransaction): Promise<string> {
  const signed = await wallet.signTransaction(tx);
  const sig = await getConnection().sendTransaction(signed, { maxRetries: 3 });
  return sig;
}

export function requireFeePayerEnv(): string {
  const feePayer = process.env.EXPO_PUBLIC_FEE_PAYER ?? "";
  if (!feePayer) {
    throw new Error("Missing EXPO_PUBLIC_FEE_PAYER. Configure relayer/fee payer policy.");
  }
  return feePayer;
}
