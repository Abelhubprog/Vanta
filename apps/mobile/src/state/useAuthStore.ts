import { create } from 'zustand';

// Types for auth state
interface AuthState {
	userId: string | null;
	jwt: string | null;
	setUserId: (id: string | null) => void;
	setJWT: (jwt: string | null) => void;
	logout: () => void;
}

/**
 * Zustand store for managing authentication state in the app.
 */
export const useAuthStore = create<AuthState>((set) => ({
	userId: null,
	jwt: null,
	setUserId: (id) => set({ userId: id }),
	setJWT: (jwt) => set({ jwt }),
	logout: () => set({ userId: null, jwt: null }),
}));
