import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { resolveVoice } from '../services/voice';
import type { UserVoice } from '../types';
import { useLab } from './useLab';

/**
 * The user's own words (services/voice.ts), or null while the Lab switch is
 * off, when every screen keeps its standard wording.
 */
export const useVoice = (): UserVoice | null => {
  const on = useLab('voice');
  const { userProfile } = useAuth();
  return useMemo(() => (on ? resolveVoice(userProfile) : null), [on, userProfile]);
};
