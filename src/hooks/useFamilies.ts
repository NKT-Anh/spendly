// ============================================================
// SPENDLY - useFamilies Hook
// Lists all families (active + pending) for a given user
// Uses 2-step query via familyMembers — NO memberIds[] dependency
// ============================================================
import { useCallback, useEffect, useState } from 'react';
import { getFamiliesForUser } from '../services/familyService';
import type { Family } from '../types';

export interface FamilyListItem {
  family: Family;
  myStatus: 'active' | 'pending';
  myRole: 'owner' | 'member';
}

interface UseFamiliesResult {
  families: FamilyListItem[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export const useFamilies = (userId: string | undefined): UseFamiliesResult => {
  const [families, setFamilies] = useState<FamilyListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getFamiliesForUser(userId);
      setFamilies(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return { families, loading, error, refresh: load };
};
