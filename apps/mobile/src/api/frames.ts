import { apiClient } from "./client";

export async function generateFrame(body: { betPda: string; stakeUsdc: number; totalOddsBps: number; ts: number }) {
  return apiClient("/frames/generate", { method: "POST", body });
}
