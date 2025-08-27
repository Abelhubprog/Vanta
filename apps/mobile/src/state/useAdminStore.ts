import { create } from 'zustand';

// Types for admin state
interface AdminState {
	isAdmin: boolean;
	teamId: string | null;
	setIsAdmin: (isAdmin: boolean) => void;
	setTeamId: (teamId: string | null) => void;
	reset: () => void;
}

/**
 * Zustand store for managing admin state in the app.
 */
export const useAdminStore = create<AdminState>((set) => ({
	isAdmin: false,
	teamId: null,
	setIsAdmin: (isAdmin) => set({ isAdmin }),
	setTeamId: (teamId) => set({ teamId }),
	reset: () => set({ isAdmin: false, teamId: null }),
}));
