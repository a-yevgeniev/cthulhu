import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DiceRollResult, SkillRollResult } from 'coc7-engine';

export interface SkillLogEntry {
  id: string;
  timestamp: number;
  kind: 'skill';
  result: SkillRollResult;
}

export interface NotationLogEntry {
  id: string;
  timestamp: number;
  kind: 'notation';
  result: DiceRollResult;
}

export type LogEntry = SkillLogEntry | NotationLogEntry;

const STORAGE_KEY = 'coc7-roll-log';
const MAX_ENTRIES = 200;

function loadEntries(): LogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function makeId(): string {
  return crypto.randomUUID();
}

interface RollLogContextValue {
  entries: LogEntry[];
  addSkillEntry: (result: SkillRollResult) => void;
  addNotationEntry: (result: DiceRollResult) => void;
  clear: () => void;
}

const RollLogContext = createContext<RollLogContextValue | null>(null);

export function RollLogProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<LogEntry[]>(() => loadEntries());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  function prepend(entry: LogEntry) {
    setEntries((prev) => [entry, ...prev].slice(0, MAX_ENTRIES));
  }

  const value = useMemo<RollLogContextValue>(
    () => ({
      entries,
      addSkillEntry(result) {
        prepend({ id: makeId(), timestamp: Date.now(), kind: 'skill', result });
      },
      addNotationEntry(result) {
        prepend({ id: makeId(), timestamp: Date.now(), kind: 'notation', result });
      },
      clear() {
        setEntries([]);
      },
    }),
    [entries],
  );

  return <RollLogContext.Provider value={value}>{children}</RollLogContext.Provider>;
}

export function useRollLog(): RollLogContextValue {
  const ctx = useContext(RollLogContext);
  if (!ctx) throw new Error('useRollLog must be used within a RollLogProvider');
  return ctx;
}
