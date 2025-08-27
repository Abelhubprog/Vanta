import { apiClient, apiTx } from "./client";

export async function createTeam(input: { name: string; wallet: string }) {
  return apiClient("/admin/team/create", { method: "POST", body: input });
}

export async function platformConfig() {
  return apiClient('/platform/config', { method: 'GET' });
}

export async function platformInit(feeBps: number, usdcMint?: string) {
  const body: any = { feeBps }; if (usdcMint) body.usdcMint = usdcMint;
  const json = await apiClient('/platform/init', { method: 'POST', body });
  if (!json?.txBase64) throw new Error('No txBase64');
  return json as { txBase64: string; platform: string };
}

export async function getFlags() {
  return apiClient('/admin/flags', { method: 'GET' });
}

export async function setFlag(key: string, value: string | number | boolean) {
  return apiClient('/admin/feature-flags', { method: 'POST', body: { key, value } });
}

export async function getConfig() {
  return apiClient('/config', { method: 'GET' });
}
