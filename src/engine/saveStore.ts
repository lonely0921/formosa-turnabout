import type { MatchGrade, MatchResult, PlayableRole } from './types';

export const SAVE_STORAGE_KEY = 'formosa_turnabout_save_v1';

export interface RoleSaveRecord {
  bestGrade: MatchGrade;
  lastResult: MatchResult;
  attempts: number;
}

export interface SaveData {
  cases: Record<string, Partial<Record<PlayableRole, RoleSaveRecord>>>;
}

const GRADE_RANK: Record<MatchGrade, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  F: 1,
};

let memoryFallback: string | null = null;

function readRawStorage(): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(SAVE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  return memoryFallback;
}

function writeRawStorage(value: string): void {
  memoryFallback = value;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAVE_STORAGE_KEY, value);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function loadSaveData(): SaveData {
  const raw = readRawStorage();
  if (!raw) return { cases: {} };
  try {
    const parsed = JSON.parse(raw) as SaveData;
    if (parsed && typeof parsed === 'object' && parsed.cases) {
      return parsed;
    }
  } catch {
    // Corrupted JSON falls back cleanly
  }
  return { cases: {} };
}

export function recordMatchResult(result: MatchResult): SaveData {
  const save = loadSaveData();
  if (!save.cases[result.caseId]) {
    save.cases[result.caseId] = {};
  }
  const existing = save.cases[result.caseId][result.role];
  const nextBest: MatchGrade =
    existing && GRADE_RANK[existing.bestGrade] > GRADE_RANK[result.grade]
      ? existing.bestGrade
      : result.grade;

  save.cases[result.caseId][result.role] = {
    bestGrade: nextBest,
    lastResult: result,
    attempts: (existing?.attempts ?? 0) + 1,
  };

  writeRawStorage(JSON.stringify(save));
  return save;
}

export function getRoleRecord(caseId: string, role: PlayableRole): RoleSaveRecord | undefined {
  const save = loadSaveData();
  return save.cases[caseId]?.[role];
}

export function isRoleCleared(caseId: string, role: PlayableRole): boolean {
  const rec = getRoleRecord(caseId, role);
  if (!rec) return false;
  return rec.bestGrade === 'S' || rec.bestGrade === 'A' || rec.bestGrade === 'B';
}

export function getClearedRoleCount(caseId: string): number {
  const roles: PlayableRole[] = ['green', 'blue', 'judge'];
  return roles.filter((r) => isRoleCleared(caseId, r)).length;
}

export function isFullDebriefUnlocked(caseId: string): boolean {
  return getClearedRoleCount(caseId) === 3;
}

export function clearSaveData(): void {
  memoryFallback = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
}
