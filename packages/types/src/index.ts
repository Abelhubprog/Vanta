// Shared types for BetVanta

export interface User {
  id: string;
  name: string;
  role: 'user' | 'admin' | 'executor';
}

export interface Bet {
  id: string;
  amount: number;
  picks: string[];
  status: 'pending' | 'accepted' | 'resolved';
}
