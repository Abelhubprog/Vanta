import { apiClient, apiTx } from "./client";
import { wallet } from "../wallet";

export async function createBetTx(payload: {
  betId: number; stakeUsdc: number; totalOddsBps: number;
  legs: { pick: string; oddsBps: number; kickoffTs: number }[]; expiresTs: number;
}) {
  const json = await apiClient('/bets/create', { method: 'POST', body: payload });
  if (!json?.txBase64) throw new Error('Server did not return txBase64');
  return json as { txBase64: string; betPda?: string; escrowAta?: string };
}

export async function acceptBet(betPda: string) {
  const txBase64 = await apiTx('/bets/accept', { betPda });
  return wallet.signAndSendTx(txBase64);
}

export async function resolveBet(betPda: string, bettor: string | undefined, win: boolean) {
  const body: any = { betPda, win };
  if (bettor) body.bettor = bettor; // optional; server derives if omitted
  const txBase64 = await apiTx('/bets/resolve', body);
  return wallet.signAndSendTx(txBase64);
}

export async function listBets() {
  return apiClient('/bets', { method: 'GET' });
}

export async function executorRegister() {
  const txBase64 = await apiTx('/executor/register', {});
  return wallet.signAndSendTx(txBase64);
}

export async function executorDeposit(usdcAmount: number) {
  const txBase64 = await apiTx('/executor/deposit', { amount: usdcAmount });
  return wallet.signAndSendTx(txBase64);
}

export async function executorWithdraw(usdcAmount: number) {
  const txBase64 = await apiTx('/executor/withdraw', { amount: usdcAmount });
  return wallet.signAndSendTx(txBase64);
}
