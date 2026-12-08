import type { Characteristics } from 'coc7-engine';
import type { ScenarioId } from './scenarios';

/** A non-player character the Keeper can run from the Table screen: the numbers only. Names, the
 * Keeper's cues and the labels for each roll are text, so they live in both locales under
 * `Translations.npcs` (keyed by `id`, with each roll's name keyed by its own `id`).
 *
 * To add one: add an entry here and its text in both locales. */
export interface Npc {
  id: string;
  scenario: ScenarioId;
  /** Monsters lack some (no APP or EDU, say), and only the ones listed are shown. */
  characteristics: Partial<Characteristics>;
  hp: number;
  mp: number;
  build: number;
  /** As dice notation: "1d4", "-1", or "0" for none. */
  damageBonus: string;
  move: number;
  /** One of many alike (a breed, not a person): the Keeper adds and removes them as the fight
   * goes, each with its own card and counters, numbered by `Translations.npcs[id].one`. */
  pack?: boolean;
  /** "success/failure" Sanity loss for seeing it, if it costs any. */
  sanLoss?: string;
  /** Percentage rolls other than attacks (dodge, skills), each with its own id for the label. */
  rolls: { id: string; value: number }[];
  /** What it attacks with: the chance, and the weapon's own dice (the damage bonus is added). */
  attacks: { id: string; value: number; damage: string }[];
  /** Dice notation for rolling armour that is different every time. */
  armor?: string;
  /** Armour it always has, such as scales. */
  fixedArmor?: number;
  /** Spells written out on the card with a Cast button (the rest are only named, in the text).
   * Casting takes `mp` off the card's MP: a number as it is, a dice expression rolled first in the
   * room log, or `'chosen'` for as many as the Keeper picks on the card. With `opposed` it rolls that
   * characteristic for the opposed roll; `hpPerMp` is the damage each MP spent deals; `sanCost` is
   * what casting costs the caster in Sanity, shown on the card. */
  spells?: {
    id: string;
    mp: number | string;
    sanCost?: string;
    opposed?: keyof Characteristics;
    hpPerMp?: number;
  }[];
}

export const NPCS: Npc[] = [
  {
    id: 'corbitt',
    scenario: 'haunting',
    characteristics: { STR: 90, CON: 115, SIZ: 55, INT: 80, POW: 90, DEX: 35, APP: 5, EDU: 80 },
    hp: 16,
    mp: 18,
    build: 1,
    damageBonus: '1d4',
    move: 8,
    sanLoss: '1/1d8',
    rolls: [
      { id: 'dodge', value: 17 },
      { id: 'sleightOfHand', value: 30 },
      { id: 'intimidate', value: 64 },
      { id: 'cthulhuMythos', value: 17 },
      { id: 'stealth', value: 72 },
      { id: 'listen', value: 60 },
    ],
    attacks: [{ id: 'fighting', value: 50, damage: '1d3' }],
    armor: '2d6',
  },
  {
    id: 'winscott',
    scenario: 'darkness-hill',
    characteristics: { STR: 55, CON: 65, SIZ: 50, INT: 75, POW: 50, DEX: 45, APP: 65, EDU: 85 },
    hp: 11,
    mp: 10,
    build: 0,
    damageBonus: '0',
    move: 8,
    rolls: [
      { id: 'sanity', value: 36 },
      { id: 'dodge', value: 25 },
      { id: 'creditRating', value: 60 },
      { id: 'history', value: 30 },
      { id: 'throwSkill', value: 45 },
      { id: 'libraryUse', value: 25 },
      { id: 'climb', value: 40 },
      { id: 'stealth', value: 30 },
      { id: 'fastTalk', value: 40 },
      { id: 'occult', value: 20 },
      { id: 'persuade', value: 50 },
      { id: 'psychology', value: 35 },
      { id: 'jump', value: 35 },
      { id: 'english', value: 85 },
      { id: 'french', value: 65 },
    ],
    attacks: [{ id: 'brawl', value: 50, damage: '1d3' }],
  },
  {
    id: 'degenerate',
    scenario: 'darkness-hill',
    pack: true,
    // The averages for the whole breed; there is no APP or EDU to speak of.
    characteristics: { STR: 50, CON: 35, SIZ: 20, INT: 20, POW: 45, DEX: 70 },
    hp: 5,
    mp: 9,
    build: -1,
    damageBonus: '-1',
    move: 9,
    sanLoss: '0/1d4',
    rolls: [
      { id: 'dodge', value: 40 },
      { id: 'theft', value: 60 },
      { id: 'climb', value: 60 },
      { id: 'stealth', value: 50 },
      { id: 'jump', value: 60 },
    ],
    attacks: [
      { id: 'brawl', value: 40, damage: '1d3' },
      { id: 'club', value: 40, damage: '1d6' },
    ],
  },
  {
    id: 'ghast',
    scenario: 'darkness-hill',
    pack: true,
    characteristics: { STR: 110, CON: 70, SIZ: 130, INT: 15, POW: 50, DEX: 65 },
    hp: 20,
    mp: 10,
    build: 3,
    damageBonus: '2d6',
    move: 10,
    sanLoss: '0/1d8',
    rolls: [
      { id: 'dodge', value: 35 },
      { id: 'stealth', value: 70 },
      { id: 'listen', value: 60 },
    ],
    attacks: [{ id: 'brawl', value: 45, damage: '1d6' }],
  },
  {
    id: 'serpentScientist',
    scenario: 'darkness-hill',
    characteristics: { STR: 50, CON: 45, SIZ: 65, INT: 90, POW: 95, DEX: 70 },
    hp: 20,
    mp: 19,
    build: 0,
    damageBonus: '0',
    move: 8,
    sanLoss: '0/1d6',
    rolls: [
      { id: 'dodge', value: 35 },
      { id: 'intimidate', value: 65 },
      { id: 'biology', value: 70 },
      { id: 'chemistry', value: 90 },
      { id: 'stealth', value: 50 },
      { id: 'spotHidden', value: 45 },
      { id: 'listen', value: 40 },
      { id: 'english', value: 60 },
    ],
    attacks: [
      { id: 'brawl', value: 50, damage: '1d3' },
      { id: 'knife', value: 50, damage: '1d6' },
      { id: 'bite', value: 35, damage: '1d8' },
    ],
    fixedArmor: 1,
    spells: [
      { id: 'mindBlast', mp: 10, sanCost: '1d3', opposed: 'POW' },
      { id: 'cloudMemory', mp: '1d6', sanCost: '1d2', opposed: 'POW' },
      { id: 'dominate', mp: 1, sanCost: '1', opposed: 'POW' },
      { id: 'shrivelling', mp: 'chosen', hpPerMp: 1 },
    ],
  },
];

/** The characters a scenario room offers its Keeper. */
export function npcsFor(scenario: string | null): Npc[] {
  return scenario ? NPCS.filter((n) => n.scenario === scenario) : [];
}
