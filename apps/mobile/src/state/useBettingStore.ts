import { create } from 'zustand';

// Types for betting state
interface BettingState {
	selectedPicks: string[];
	betAmount: number;
	lastBetPda?: string;
	setSelectedPicks: (picks: string[]) => void;
	setBetAmount: (amount: number) => void;
	setLastBetPda: (pda: string | undefined) => void;
	reset: () => void;
}

/**
 * Zustand store for managing betting state in the app.
 */
export const useBettingStore = create<BettingState>((set) => ({
	selectedPicks: [],
	betAmount: 0,
	setSelectedPicks: (picks) => set({ selectedPicks: picks }),
	setBetAmount: (amount) => set({ betAmount: amount }),
	setLastBetPda: (pda) => set({ lastBetPda: pda }),
	reset: () => set({ selectedPicks: [], betAmount: 0, lastBetPda: undefined }),
}));
