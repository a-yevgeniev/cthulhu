import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createBlankInvestigator,
  createPregenInvestigator,
  makeId,
  withStartingLuck,
  type Investigator,
  type PregenTemplate,
} from './character';
import type { Translations } from './i18n/translations';

const STORAGE_KEY = 'coc7-characters';

function loadCharacters(): Investigator[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(withStartingLuck) : [];
  } catch {
    return [];
  }
}

interface CharacterContextValue {
  characters: Investigator[];
  createCharacter: (t: Translations) => string;
  createPregenCharacter: (template: PregenTemplate, t: Translations) => string;
  updateCharacter: (id: string, updater: (c: Investigator) => Investigator) => void;
  deleteCharacter: (id: string) => void;
  /** Returns an error message, or null on success. */
  importCharacter: (json: string, t: Translations) => string | null;
}

const CharacterContext = createContext<CharacterContextValue | null>(null);

export function CharacterProvider({ children }: { children: ReactNode }) {
  const [characters, setCharacters] = useState<Investigator[]>(() => loadCharacters());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(characters));
  }, [characters]);

  const value = useMemo<CharacterContextValue>(
    () => ({
      characters,
      createCharacter(t) {
        const c = createBlankInvestigator(t.skills);
        setCharacters((prev) => [c, ...prev]);
        return c.id;
      },
      createPregenCharacter(template, t) {
        const c = createPregenInvestigator(template, t.skills, t.specialities, t.pregens[template.key]);
        setCharacters((prev) => [c, ...prev]);
        return c.id;
      },
      updateCharacter(id, updater) {
        setCharacters((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
      },
      deleteCharacter(id) {
        setCharacters((prev) => prev.filter((c) => c.id !== id));
      },
      importCharacter(json, t) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(json);
        } catch {
          return t.characters.couldNotParseJson;
        }
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          typeof (parsed as { characteristics?: unknown }).characteristics !== 'object'
        ) {
          return t.characters.notAValidFile;
        }
        const file = parsed as Partial<Investigator>;
        const imported: Investigator = withStartingLuck({
          ...createBlankInvestigator(t.skills),
          ...(file as Investigator),
          // An older file has no starting Luck; the blank's 0 mustn't stand in for it.
          startingLuck: file.startingLuck as number,
          id: makeId(),
        });
        setCharacters((prev) => [imported, ...prev]);
        return null;
      },
    }),
    [characters],
  );

  return <CharacterContext.Provider value={value}>{children}</CharacterContext.Provider>;
}

export function useCharacters(): CharacterContextValue {
  const ctx = useContext(CharacterContext);
  if (!ctx) throw new Error('useCharacters must be used within a CharacterProvider');
  return ctx;
}
