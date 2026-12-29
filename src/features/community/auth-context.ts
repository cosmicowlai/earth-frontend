import { createContext, useContext } from 'react';
import type { User } from './http';
type Auth = {
  user: User | null;
  ready: boolean;
  requireLogin: (action: (user: User) => void) => void;
  logout: () => Promise<void>;
};
export const Context = createContext<Auth | null>(null);
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider is required');
  return value;
}
