import { apiClient, apiTx } from "./client";
import { wallet } from "../wallet";

// Type for active picks response
export interface ActivePicksResponse {
  picks: Array<{
    id: string;
    label: string;
    result?: "won" | "lost" | "pending";
  }>;
}

/**
 * Fetches active picks from backend.
 * Returns ActivePicksResponse or throws error.
 */
export async function fetchActivePicks(): Promise<ActivePicksResponse> {
  const res = await apiClient("/vanta-picks/active");
  return res;
}

export async function postPick(oddsBps: number, kickoffTs: number, marketHash: string, nonce: number) {
  const txBase64 = await apiTx('/picks/post', { oddsBps, kickoffTs, marketHash, nonce });
  return wallet.signAndSendTx(txBase64);
}
