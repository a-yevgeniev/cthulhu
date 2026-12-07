import { derivedStats, maxSanity, type Characteristics } from 'coc7-engine';
import type { SharedSheet } from 'coc7-protocol';
import type { ScenarioId } from './table/scenarios';

export interface CharacterSkill {
  id: string;
  name: string;
  /** Stable identifier for a default-list skill (e.g. 'cthulhuMythos'), used to find it by
   * meaning rather than by its localized display name. Absent on user-added custom skills. */
  key?: string;
  value: number;
  /** Marked when used this session — feeds the end-of-scenario improvement check. */
  checked: boolean;
}

export interface CharacterWeapon {
  id: string;
  name: string;
  /** Name of the skill in `skills` this weapon rolls against. */
  skill: string;
  /** Damage dice notation, e.g. "1d6" — the investigator's damage bonus is appended at roll time. */
  damage: string;
}

export interface Investigator {
  id: string;
  name: string;
  occupation: string;
  age: number;
  characteristics: Characteristics;
  currentHp: number;
  currentMp: number;
  currentSan: number;
  /** Sanity at campaign start, used for the indefinite-insanity threshold. */
  startingSan: number;
  /** SAN lost so far this session, used for the indefinite-insanity threshold. */
  sanLostThisSession: number;
  currentLuck: number;
  /** The Luck the investigator starts with (the session's starting point, like `startingSan`). */
  startingLuck: number;
  skills: CharacterSkill[];
  weapons: CharacterWeapon[];
  inventory: string[];
  notes: string;
  /** Set when this investigator was created from a ready-made template (PREGEN_TEMPLATES), so
   * the Table's "Play as" list doesn't offer the same one again after it's already been taken. */
  pregenKey?: string;
}

/** Base chances from the 7e default skill list, keyed by a stable identifier so lookups
 * (e.g. finding Cthulhu Mythos) survive the display name being localized. Dodge and
 * Language (Own) are characteristic-derived (DEX/2, EDU) and left at 0 for the player to
 * fill in. Display names come from `Translations.skills[key]` — see i18n/translations.ts. */
/** Ordered to match the printed skill grid on the official Chaosium/Geekach Ukrainian sheet
 * (see the Legal note in CLAUDE.md re: that sheet) — reading its three columns top-to-bottom,
 * left to right. 'electronics' and 'operateHeavyMachinery' aren't on that sheet at all, so they
 * have no file position and are appended at the end. */
export const DEFAULT_SKILLS: Array<{ key: string; value: number }> = [
  { key: 'anthropology', value: 1 },
  { key: 'archaeology', value: 1 },
  { key: 'fightingBrawl', value: 25 },
  { key: 'accounting', value: 5 },
  { key: 'ride', value: 5 },
  { key: 'survival', value: 10 },
  { key: 'track', value: 10 },
  { key: 'driveAuto', value: 20 },
  { key: 'sleightOfHand', value: 10 },
  { key: 'creditRating', value: 0 },
  { key: 'intimidate', value: 15 },
  { key: 'history', value: 5 },
  { key: 'throwSkill', value: 20 },
  { key: 'libraryUse', value: 20 },
  { key: 'climb', value: 20 },
  { key: 'disguise', value: 5 },
  { key: 'medicine', value: 1 },
  { key: 'artCraft', value: 5 },
  { key: 'cthulhuMythos', value: 0 },
  { key: 'languageOther', value: 1 },
  { key: 'languageOwn', value: 0 },
  { key: 'science', value: 1 },
  { key: 'stealth', value: 20 },
  { key: 'fastTalk', value: 5 },
  { key: 'occult', value: 5 },
  { key: 'navigate', value: 10 },
  { key: 'appraise', value: 5 },
  { key: 'persuade', value: 10 },
  { key: 'firstAid', value: 30 },
  { key: 'pilot', value: 1 },
  { key: 'swim', value: 20 },
  { key: 'spotHidden', value: 25 },
  { key: 'law', value: 5 },
  { key: 'naturalWorld', value: 10 },
  { key: 'psychoanalysis', value: 1 },
  { key: 'psychology', value: 10 },
  { key: 'electricalRepair', value: 10 },
  { key: 'mechanicalRepair', value: 10 },
  { key: 'listen', value: 20 },
  { key: 'locksmith', value: 1 },
  { key: 'jump', value: 20 },
  { key: 'firearmsRifleShotgun', value: 25 },
  { key: 'firearmsHandgun', value: 20 },
  { key: 'dodge', value: 0 },
  { key: 'charm', value: 15 },
  { key: 'electronics', value: 1 },
  { key: 'operateHeavyMachinery', value: 1 },
];

/** Investigators saved (or exported) before there was a starting Luck take their Luck as it
 * stands as the starting value: the best guess there is, and one tap re-sets it on the sheet. */
export function withStartingLuck(inv: Investigator): Investigator {
  return Number.isFinite(inv.startingLuck) ? inv : { ...inv, startingLuck: inv.currentLuck ?? 0 };
}

export function makeId(): string {
  return crypto.randomUUID();
}

export function createBlankInvestigator(skillLabels: Record<string, string>): Investigator {
  return {
    id: makeId(),
    name: '',
    occupation: '',
    age: 30,
    characteristics: { STR: 0, CON: 0, SIZ: 0, DEX: 0, APP: 0, INT: 0, POW: 0, EDU: 0 },
    currentHp: 0,
    currentMp: 0,
    currentSan: 0,
    startingSan: 0,
    sanLostThisSession: 0,
    currentLuck: 0,
    startingLuck: 0,
    skills: DEFAULT_SKILLS.map((s) => ({
      id: makeId(),
      key: s.key,
      name: skillLabels[s.key] ?? s.key,
      value: s.value,
      checked: false,
    })),
    weapons: [],
    inventory: [],
    notes: '',
  };
}

/**
 * Ready-to-play investigators. Some are original archetypes; others take their numbers from
 * filled character sheets the table's owner supplied. Either way the descriptions are written
 * for this app — see CLAUDE.md's Legal note: published sheet and scenario wording isn't ours to
 * reproduce.
 *
 * Flavor text (name, occupation, notes, inventory, weapon display name) lives in
 * `Translations.pregens` so it's localized; only the mechanical shape lives here.
 */
export interface PregenTemplate {
  key: string;
  characteristics: Characteristics;
  age: number;
  /** Overrides on top of DEFAULT_SKILLS, keyed the same way. */
  skillOverrides: Record<string, number>;
  /** Named specialisations (a particular science, a second language...); names live in
   * `Translations.specialities`, keyed by `id`. Those with a `key` take the place of that generic
   * skill's row; the rest are added at the end. */
  specialities?: { key?: string; id: string; value: number }[];
  luck: number;
  weapon?: { skillKey: string; damage: string };
  /** Scenarios (see table/scenarios.ts) whose Table rooms offer this investigator in their "Play
   * as" list, ready to take. Others are only on the Characters tab's pregens shelf. */
  scenarios?: ScenarioId[];
}

export const PREGEN_TEMPLATES: PregenTemplate[] = [
  {
    key: 'geralt',
    scenarios: ['haunting'],
    characteristics: { STR: 80, CON: 60, SIZ: 50, DEX: 70, APP: 50, INT: 50, POW: 60, EDU: 40 },
    age: 36,
    luck: 50,
    skillOverrides: {
      fightingBrawl: 70,
      creditRating: 20,
      intimidate: 35,
      libraryUse: 50,
      disguise: 60,
      artCraft: 60,
      languageOwn: 40,
      stealth: 40,
      fastTalk: 60,
      spotHidden: 50,
      law: 40,
      psychology: 60,
      mechanicalRepair: 30,
      listen: 40,
      firearmsHandgun: 40,
      dodge: 30,
    },
    weapon: { skillKey: 'firearmsHandgun', damage: '1d10' },
  },
  {
    key: 'graduate',
    characteristics: { STR: 60, CON: 50, SIZ: 50, DEX: 40, APP: 60, INT: 80, POW: 50, EDU: 70 },
    age: 24,
    luck: 60,
    skillOverrides: {
      archaeology: 50,
      fightingBrawl: 45,
      creditRating: 25,
      history: 60,
      throwSkill: 40,
      libraryUse: 60,
      climb: 30,
      languageOther: 40,
      languageOwn: 70,
      persuade: 50,
      spotHidden: 45,
      listen: 70,
      dodge: 40,
    },
  },
  {
    key: 'maxHurst',
    scenarios: ['haunting', 'darkness-hill'],
    characteristics: { STR: 45, CON: 75, SIZ: 80, DEX: 50, APP: 60, INT: 75, POW: 70, EDU: 70 },
    age: 26,
    luck: 60,
    skillOverrides: {
      anthropology: 25,
      fightingBrawl: 50,
      creditRating: 16,
      history: 30,
      libraryUse: 40,
      languageOwn: 70,
      fastTalk: 55,
      occult: 65,
      persuade: 30,
      spotHidden: 45,
      naturalWorld: 40,
      psychology: 57,
      dodge: 40,
    },
    specialities: [
      { key: 'artCraft', id: 'photography', value: 45 },
      { key: 'languageOther', id: 'french', value: 20 },
      { key: 'science', id: 'physics', value: 20 },
    ],
  },
  {
    key: 'professor',
    scenarios: ['haunting'],
    characteristics: { STR: 40, CON: 70, SIZ: 50, DEX: 60, APP: 50, INT: 60, POW: 50, EDU: 80 },
    age: 43,
    luck: 50,
    skillOverrides: {
      fightingBrawl: 40,
      creditRating: 30,
      history: 50,
      charm: 35,
      libraryUse: 70,
      languageOther: 50,
      languageOwn: 80,
      listen: 40,
      naturalWorld: 20,
      occult: 50,
      persuade: 30,
      firstAid: 50,
      psychology: 60,
      spotHidden: 60,
      dodge: 30,
    },
  },
  {
    key: 'davidWilcox',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 70, CON: 60, SIZ: 45, DEX: 80, APP: 80, INT: 60, POW: 55, EDU: 79 },
    age: 36,
    luck: 50,
    skillOverrides: {
      fightingBrawl: 40,
      sleightOfHand: 65,
      creditRating: 30,
      languageOwn: 79,
      stealth: 30,
      fastTalk: 50,
      occult: 35,
      spotHidden: 40,
      naturalWorld: 25,
      psychology: 35,
      listen: 27,
      locksmith: 50,
      firearmsHandgun: 30,
      dodge: 40,
      charm: 55,
    },
    specialities: [
      { key: 'artCraft', id: 'woodCarving', value: 30 },
      { key: 'artCraft', id: 'conjuring', value: 70 },
    ],
    weapon: { skillKey: 'firearmsHandgun', damage: '1d10' },
  },
  {
    key: 'jacobGibson',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 70, CON: 65, SIZ: 65, DEX: 45, APP: 55, INT: 50, POW: 70, EDU: 70 },
    age: 36,
    luck: 60,
    skillOverrides: {
      fightingBrawl: 60,
      driveAuto: 40,
      creditRating: 15,
      climb: 40,
      languageOwn: 70,
      stealth: 50,
      spotHidden: 45,
      electricalRepair: 50,
      mechanicalRepair: 70,
      listen: 35,
      locksmith: 40,
      dodge: 45,
      charm: 40,
      operateHeavyMachinery: 39,
    },
    weapon: { skillKey: 'fightingBrawl', damage: '1d8' },
  },
  {
    key: 'geraldineThornhill',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 55, CON: 60, SIZ: 70, DEX: 45, APP: 70, INT: 75, POW: 65, EDU: 80 },
    age: 32,
    luck: 55,
    skillOverrides: {
      fightingBrawl: 40,
      accounting: 25,
      creditRating: 24,
      history: 30,
      libraryUse: 50,
      languageOwn: 80,
      stealth: 35,
      fastTalk: 55,
      occult: 45,
      persuade: 55,
      spotHidden: 45,
      naturalWorld: 18,
      psychology: 60,
      dodge: 30,
      charm: 30,
    },
    specialities: [
      { key: 'artCraft', id: 'writing', value: 70 },
      { key: 'artCraft', id: 'photography', value: 45 },
    ],
    weapon: { skillKey: 'fightingBrawl', damage: '1d4' },
  },
  {
    key: 'jessicaBrooks',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 60, CON: 70, SIZ: 70, DEX: 55, APP: 55, INT: 75, POW: 65, EDU: 87 },
    age: 52,
    luck: 60,
    skillOverrides: {
      fightingBrawl: 30,
      accounting: 16,
      creditRating: 35,
      history: 45,
      libraryUse: 40,
      languageOwn: 87,
      stealth: 30,
      fastTalk: 55,
      occult: 20,
      persuade: 60,
      psychoanalysis: 35,
      listen: 40,
      dodge: 30,
    },
    specialities: [
      { key: 'artCraft', id: 'sketching', value: 55 },
      { key: 'artCraft', id: 'literature', value: 65 },
      { key: 'languageOther', id: 'latin', value: 40 },
      { key: 'science', id: 'biology', value: 36 },
      { key: 'science', id: 'chemistry', value: 31 },
    ],
  },
  {
    key: 'johnLucas',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 45, CON: 65, SIZ: 75, DEX: 70, APP: 60, INT: 85, POW: 60, EDU: 85 },
    age: 37,
    luck: 45,
    skillOverrides: {
      fightingBrawl: 30,
      creditRating: 45,
      medicine: 70,
      languageOwn: 85,
      persuade: 35,
      firstAid: 70,
      law: 11,
      psychoanalysis: 35,
      psychology: 55,
      dodge: 35,
    },
    specialities: [
      { key: 'languageOther', id: 'latin', value: 55 },
      { key: 'science', id: 'biology', value: 70 },
      { key: 'science', id: 'pharmacology', value: 55 },
      { key: 'science', id: 'chemistry', value: 65 },
    ],
    weapon: { skillKey: 'fightingBrawl', damage: '1d4' },
  },
  {
    key: 'chrisParker',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 60, CON: 60, SIZ: 45, DEX: 75, APP: 55, INT: 70, POW: 55, EDU: 90 },
    age: 39,
    luck: 60,
    skillOverrides: {
      fightingBrawl: 40,
      track: 35,
      creditRating: 41,
      libraryUse: 30,
      climb: 60,
      languageOwn: 90,
      navigate: 40,
      firstAid: 40,
      swim: 53,
      spotHidden: 35,
      psychology: 20,
      mechanicalRepair: 45,
      jump: 60,
      dodge: 37,
      charm: 40,
    },
    specialities: [
      { key: 'languageOther', id: 'spanish', value: 30 },
      { key: 'science', id: 'geology', value: 80 },
      { key: 'science', id: 'chemistry', value: 40 },
      { id: 'explosives', value: 30 },
    ],
    weapon: { skillKey: 'fightingBrawl', damage: '1d4' },
  },
  {
    key: 'melissaDevries',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 55, CON: 65, SIZ: 60, DEX: 50, APP: 70, INT: 80, POW: 70, EDU: 80 },
    age: 31,
    luck: 45,
    skillOverrides: {
      fightingBrawl: 25,
      creditRating: 45,
      intimidate: 45,
      libraryUse: 55,
      medicine: 30,
      languageOwn: 80,
      stealth: 30,
      persuade: 20,
      spotHidden: 50,
      law: 25,
      psychology: 35,
      listen: 30,
      firearmsHandgun: 40,
      dodge: 30,
    },
    specialities: [
      { key: 'languageOther', id: 'french', value: 40 },
      { key: 'science', id: 'biology', value: 50 },
      { key: 'science', id: 'forensics', value: 60 },
      { key: 'science', id: 'chemistry', value: 40 },
    ],
    weapon: { skillKey: 'firearmsHandgun', damage: '1d6' },
  },
  {
    key: 'stanleyAce',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 90, CON: 85, SIZ: 75, DEX: 65, APP: 45, INT: 45, POW: 50, EDU: 80 },
    age: 25,
    luck: 50,
    skillOverrides: {
      archaeology: 55,
      fightingBrawl: 80,
      driveAuto: 50,
      creditRating: 35,
      intimidate: 48,
      history: 45,
      throwSkill: 30,
      libraryUse: 35,
      climb: 30,
      languageOwn: 80,
      stealth: 30,
      swim: 50,
      psychology: 35,
      jump: 30,
      dodge: 50,
    },
    specialities: [
      { key: 'artCraft', id: 'photography', value: 50 },
    ],
    weapon: { skillKey: 'fightingBrawl', damage: '1d3' },
  },
  {
    key: 'stefanSzczepolowski',
    scenarios: ['darkness-hill'],
    characteristics: { STR: 70, CON: 75, SIZ: 70, DEX: 55, APP: 50, INT: 70, POW: 70, EDU: 70 },
    age: 25,
    luck: 50,
    skillOverrides: {
      fightingBrawl: 50,
      accounting: 35,
      creditRating: 20,
      history: 45,
      throwSkill: 45,
      libraryUse: 40,
      languageOwn: 70,
      occult: 30,
      persuade: 50,
      firstAid: 40,
      spotHidden: 34,
      psychology: 40,
      listen: 40,
      dodge: 40,
      charm: 30,
    },
    specialities: [
      { key: 'languageOther', id: 'italian', value: 30 },
      { key: 'languageOther', id: 'latin', value: 70 },
    ],
    weapon: { skillKey: 'fightingBrawl', damage: '1d4' },
  },
  {
    key: 'doctor',
    characteristics: { STR: 50, CON: 55, SIZ: 55, DEX: 55, APP: 60, INT: 75, POW: 65, EDU: 85 },
    age: 38,
    luck: 55,
    skillOverrides: {
      firstAid: 80,
      medicine: 70,
      psychology: 60,
      spotHidden: 40,
      listen: 40,
      libraryUse: 50,
      persuade: 45,
      science: 55,
      dodge: 35,
      languageOwn: 85,
    },
  },
  {
    key: 'reporter',
    characteristics: { STR: 55, CON: 60, SIZ: 60, DEX: 65, APP: 55, INT: 70, POW: 55, EDU: 70 },
    age: 27,
    luck: 60,
    skillOverrides: {
      libraryUse: 65,
      fastTalk: 60,
      spotHidden: 55,
      persuade: 55,
      psychology: 45,
      stealth: 40,
      driveAuto: 50,
      dodge: 40,
      languageOwn: 70,
    },
  },
  {
    key: 'privateInvestigator',
    characteristics: { STR: 60, CON: 65, SIZ: 55, DEX: 70, APP: 50, INT: 65, POW: 60, EDU: 65 },
    age: 34,
    luck: 55,
    skillOverrides: {
      spotHidden: 65,
      stealth: 55,
      psychology: 50,
      firearmsHandgun: 55,
      fightingBrawl: 50,
      libraryUse: 45,
      persuade: 40,
      dodge: 45,
      driveAuto: 55,
      languageOwn: 65,
    },
    weapon: { skillKey: 'firearmsHandgun', damage: '1d10' },
  },
  {
    key: 'scholarPriest',
    characteristics: { STR: 45, CON: 50, SIZ: 50, DEX: 45, APP: 55, INT: 80, POW: 75, EDU: 90 },
    age: 50,
    luck: 65,
    skillOverrides: {
      occult: 65,
      libraryUse: 70,
      persuade: 55,
      psychology: 55,
      cthulhuMythos: 5,
      firstAid: 40,
      dodge: 30,
      languageOwn: 90,
      languageOther: 50,
    },
  },
  {
    key: 'detective',
    characteristics: { STR: 65, CON: 70, SIZ: 65, DEX: 60, APP: 50, INT: 60, POW: 55, EDU: 60 },
    age: 41,
    luck: 50,
    skillOverrides: {
      firearmsHandgun: 65,
      spotHidden: 60,
      law: 50,
      intimidate: 55,
      psychology: 45,
      fightingBrawl: 55,
      driveAuto: 50,
      dodge: 40,
      languageOwn: 60,
    },
    weapon: { skillKey: 'firearmsHandgun', damage: '1d10' },
  },
];

interface PregenFlavor {
  name: string;
  occupation: string;
  notes: string;
  inventory: string[];
  weaponName?: string;
}

export function createPregenInvestigator(
  template: PregenTemplate,
  skillLabels: Record<string, string>,
  specialityLabels: Record<string, string>,
  flavor: PregenFlavor,
): Investigator {
  const base = createBlankInvestigator(skillLabels);
  const specialities = template.specialities ?? [];
  const specialityRow = (s: { id: string; value: number }, key?: string): CharacterSkill => ({
    id: makeId(),
    key,
    name: specialityLabels[s.id] ?? s.id,
    value: s.value,
    checked: false,
  });
  const skills = base.skills.flatMap((s) => {
    // The first specialisation keeps the generic skill's key, so it can still be found by meaning.
    const named = specialities.filter((x) => x.key === s.key);
    if (named.length > 0) return named.map((x, i) => specialityRow(x, i === 0 ? s.key : undefined));
    const value = s.key ? template.skillOverrides[s.key] : undefined;
    return [value === undefined ? s : { ...s, value }];
  });
  skills.push(...specialities.filter((x) => !x.key).map((x) => specialityRow(x)));
  const mythos = skills.find((s) => s.key === 'cthulhuMythos')?.value ?? 0;
  const derived = derivedStats(template.characteristics, template.age);
  const startingSan = Math.min(maxSanity(mythos), template.characteristics.POW);

  const weapons: CharacterWeapon[] = template.weapon
    ? [
        {
          id: makeId(),
          name: flavor.weaponName ?? template.weapon.skillKey,
          skill: skillLabels[template.weapon.skillKey] ?? template.weapon.skillKey,
          damage: template.weapon.damage,
        },
      ]
    : [];

  return {
    ...base,
    pregenKey: template.key,
    name: flavor.name,
    occupation: flavor.occupation,
    age: template.age,
    characteristics: template.characteristics,
    currentHp: derived.hitPoints,
    currentMp: derived.magicPoints,
    currentSan: startingSan,
    startingSan,
    sanLostThisSession: 0,
    currentLuck: template.luck,
    startingLuck: template.luck,
    skills,
    weapons,
    inventory: flavor.inventory,
    notes: flavor.notes,
  };
}

/** What to roll for a weapon's damage. The damage bonus is strength behind a blow, so a firearm
 * (a weapon rolled with one of the default firearms skills) deals only its own dice. */
export function weaponDamageNotation(investigator: Investigator, weapon: CharacterWeapon, damageBonus: string): string {
  const skill = investigator.skills.find((s) => s.name === weapon.skill);
  return skill?.key?.startsWith('firearms') ? weapon.damage : damageNotation(weapon.damage, damageBonus);
}

/** The investigator as the Keeper gets to see it at the table: the numbers, without the notes or
 * the inventory. Weapon damage goes with the damage bonus already applied, as the player rolls it. */
export function toSharedSheet(inv: Investigator): SharedSheet {
  const { damageBonus } = derivedStats(inv.characteristics, inv.age);
  return {
    name: inv.name,
    occupation: inv.occupation,
    age: inv.age,
    characteristics: inv.characteristics,
    currentHp: inv.currentHp,
    currentMp: inv.currentMp,
    currentSan: inv.currentSan,
    currentLuck: inv.currentLuck,
    startingLuck: inv.startingLuck,
    startingSan: inv.startingSan,
    sanLostThisSession: inv.sanLostThisSession,
    skills: inv.skills.map((s) => ({ ...(s.key ? { key: s.key } : {}), name: s.name, value: s.value })),
    weapons: inv.weapons.map((w) => ({
      name: w.name,
      skill: w.skill,
      damage: weaponDamageNotation(inv, w, damageBonus),
    })),
  };
}

/** Compose a rollable damage expression from a weapon's dice and a damage bonus. */
export function damageNotation(weaponDamage: string, damageBonus: string): string {
  const db = damageBonus.trim();
  if (db === '' || db === '0') return weaponDamage;
  return db.startsWith('-') ? `${weaponDamage}${db}` : `${weaponDamage}+${db}`;
}
