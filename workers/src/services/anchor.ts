import { PublicKey } from '@solana/web3.js';

export function getAccessPDA(wallet: string, programId: string) {
  return PublicKey.findProgramAddressSync([
    Buffer.from('access'),
    new PublicKey(wallet).toBuffer()
  ], new PublicKey(programId))[0].toBase58();
}

export async function buildGrantAccessTx(wallet: string, amount: number, tier: number, programId: string) {
  // Build and serialize Anchor transaction for grant_access
  // ...implementation depends on Anchor client setup
  return 'serialized_tx_base64';
}
