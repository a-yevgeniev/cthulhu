import type { KeeperAlert, KeeperAlertKind } from '../table/alertRules';

export type Locale = 'en' | 'uk';

export interface Translations {
  locale: Locale;
  languageName: string;
  tabs: {
    quickRoll: string;
    diceTray: string;
    characters: string;
    rollLog: string;
    table: string;
  };
  rules: {
    title: string;
    open: string;
  };
  /** The Keeper's notices when a rule comes into play (table/alertRules.ts). Paraphrased, with
   * the roll to call for — no rulebook wording. */
  keeperAlerts: {
    heading: string;
    clearAll: string;
    title: Record<KeeperAlertKind, string>;
    body: (alert: KeeperAlert) => string;
  };
  difficulty: {
    regular: string;
    hard: string;
    extreme: string;
  };
  successLevel: {
    critical: string;
    extreme: string;
    hard: string;
    regular: string;
    failure: string;
    fumble: string;
    /** e.g. "Success (needed Hard)" — a real success tier that fell short of the demand. */
    needed: (label: string, difficulty: string) => string;
  };
  quickRoll: {
    title: string;
    skillValue: string;
    dice: string;
    noModifierDice: string;
    bonusDice: (n: number) => string;
    penaltyDice: (n: number) => string;
    fewerBonusMorePenalty: string;
    moreBonusFewerPenalty: string;
    tensLabel: string;
    unitsLabel: string;
    thresholds: (regular: number, hard: number, extreme: number) => string;
    candidates: (list: string) => string;
    roll: string;
  };
  diceTray: {
    title: string;
    notation: string;
    notationPlaceholder: string;
    roll: string;
    cantParse: string;
  };
  rollLog: {
    title: string;
    clear: string;
    empty: string;
    push: string;
    spendLuck: string;
    luckPlaceholder: string;
    enterPositiveWholeNumber: string;
    skillLine: (skill: number, difficulty: string) => string;
    modifierDice: (n: number) => string;
    pushed: string;
    luckSpent: (n: number) => string;
  };
  characters: {
    title: string;
    new: string;
    import: string;
    export: string;
    delete: string;
    unnamed: string;
    noOccupation: string;
    empty: string;
    notAValidFile: string;
    couldNotParseJson: string;
    pregens: string;
    pregensHeading: string;
    usePregen: string;
  };
  sheet: {
    back: string;
    delete: string;
    notFound: string;
    namePlaceholder: string;
    occupationPlaceholder: string;
    agePlaceholder: string;
    characteristics: string;
    derivedHeading: string;
    derived: (build: number, damageBonus: string, move: number) => string;
    hp: string;
    mp: string;
    san: string;
    luck: string;
    sanityCheck: string;
    sanLossPlaceholder: string;
    check: string;
    startingSan: (n: number) => string;
    startingLuck: (n: number) => string;
    lostThisSession: (n: number) => string;
    setStartingToCurrent: string;
    resetSession: string;
    skills: string;
    newSkillPlaceholder: string;
    add: string;
    roll: string;
    removeSkill: (name: string) => string;
    weapons: string;
    weaponNamePlaceholder: string;
    weaponSkillPlaceholder: string;
    weaponDamagePlaceholder: string;
    newWeaponPlaceholder: string;
    removeWeapon: (name: string) => string;
    attack: string;
    damage: string;
    dmg: string;
    inventory: string;
    addItemPlaceholder: string;
    removeItem: (name: string) => string;
    notes: string;
  };
  /** Localized display names for the default 7e skill list, keyed by the stable skill key. */
  skills: Record<string, string>;
  /** Names of the specialisations ready-made investigators have (see PregenTemplate.specialities). */
  specialities: Record<string, string>;
  /** Localized abbreviations for the eight characteristics (STR/CON/SIZ/DEX/APP/INT/POW/EDU),
   * keyed by the English abbreviation used throughout the engine and Investigator data. */
  characteristicNames: Record<string, string>;
  /** Flavor text for the ready-made investigators (character.ts's PREGEN_TEMPLATES), keyed the
   * same way. Written for this app — see the Legal note in CLAUDE.md and the comment above
   * PREGEN_TEMPLATES for why published wording isn't copied. */
  pregens: Record<
    string,
    { name: string; occupation: string; notes: string; inventory: string[]; weaponName?: string }
  >;
  table: {
    title: string;
    createRoom: string;
    joinRoom: string;
    roomCode: string;
    roomCodePlaceholder: string;
    create: string;
    join: string;
    connecting: string;
    roomLabel: string;
    keeperBadge: string;
    /** A table roll typed without a name, e.g. "Skill 50". */
    unnamedSkillRoll: (skill: number) => string;
    /** Button on a failed roll: spend this much Luck to make it pass. */
    spendLuckToPass: (points: number) => string;
    players: string;
    leaveRoom: string;
    composerLabel: string;
    /** The fold under the skill picker with a roll typed by hand: a name and a number, or dice. */
    manualRoll: string;
    /** Heading over the newest rolls in a room. */
    recentRolls: string;
    composerSkillPlaceholder: string;
    composerNotationPlaceholder: string;
    secret: string;
    rollSkillTab: string;
    rollNotationTab: string;
    send: string;
    empty: string;
    promptFrom: (keeperName: string, skillLabel: string) => string;
    promptBonus: (count: number) => string;
    promptPenalty: (count: number) => string;
    promptChoose: string;
    requestSent: (playerName: string, skillLabel: string) => string;
    playerAway: string;
    /** Keeper's view of a player who hasn't sent their investigator yet (or an older app). */
    sheetPending: string;
    sheetAge: (age: number) => string;
    /** Sanity lost this session, and the loss at which indefinite insanity sets in. */
    sheetSanLost: (lost: number, threshold: number) => string;
    hintInvestigator: string;
    notationInvalid: string;
    secretOnce: string;
    handoutNoneShown: string;
    resuming: (roomCode: string) => string;
    resumeGone: (roomCode: string) => string;
    resumeSeatLost: (roomCode: string) => string;
    resumeCancel: string;
    myRooms: string;
    roomReturn: string;
    roomJoinAgain: string;
    roomChecking: string;
    roomUnreachable: string;
    roomHere: (count: number, keeperHere: boolean) => string;
    roomEnded: string;
    roomSeatLost: string;
    roomRemove: (roomCode: string) => string;
    roomRemoveKeeper: string;
    roomRemovePlayer: string;
    roomRemoveYes: string;
    roomRemoveNo: string;
    reconnecting: string;
    rollsShowAll: (count: number) => string;
    rollsShowFewer: string;
    dismiss: string;
    requestRollHeading: string;
    requestRollTarget: string;
    requestRollSkillPlaceholder: string;
    requestRollSend: string;
    playAs: string;
    chooseCharacter: string;
    characterTaken: string;
    characterTakenNote: (name: string) => string;
    noCharacters: string;
    pickSkillPlaceholder: string;
    skillsSearch: string;
    skillsNoMatch: string;
    drawerClose: string;
    sanityOutcome: (loss: number, after: number) => string;
    npcBuild: string;
    npcDamageBonus: string;
    npcMove: string;
    npcSanLoss: string;
    npcSpells: string;
    /** Heading for the spells that are only named, below the ones written out. */
    npcOtherSpells: string;
    /** "10 MP · 1d3 SAN" */
    npcSpellCost: (mp: number | string, san?: string) => string;
    npcCast: string;
    /** Why Cast is greyed out. */
    npcNotEnoughMp: string;
    /** Cost line of a spell whose MP the caster chooses. */
    npcMpChosen: string;
    /** How many MP to put into such a spell. */
    npcMpToSpend: string;
    /** Cast button of a spell that deals damage per MP. */
    npcCastDamage: (mp: number, damage: number) => string;
    npcArtifact: string;
    npcAttack: string;
    npcDamage: string;
    npcArmor: string;
    npcNotes: string;
    npcReset: string;
    /** Adds one more of a pack to the fight: "Add ghast". */
    npcAdd: (one: string) => string;
    npcRemove: string;
    /** The Remove button after one tap, asking for a second. */
    npcRemoveConfirm: string;
    music: string;
    musicPickTrack: string;
    musicLoading: string;
    musicLoadError: string;
    musicTrackError: string;
    musicPlay: string;
    musicStop: string;
    musicVolume: string;
    musicMute: string;
    musicUnmute: string;
    musicNothing: string;
    musicTapForSound: string;
    musicPlaying: string;
    musicStopped: string;
    musicPlaylistLink: string;
    musicAddPlaceholder: string;
    musicAdd: string;
    musicAddBad: string;
    musicAddUnavailable: string;
    musicAddOffline: string;
    musicAddFull: string;
    musicOwnGroup: string;
    musicPlaylistGroup: string;
    musicRemove: string;
    musicLevelNote: string;
    musicEmptyHint: string;
    scenarioLabel: string;
    scenarioNone: string;
    joinEnterCode: string;
    joinLookingUp: string;
    joinNoRoom: string;
    inviteLink: string;
    inviteCopied: string;
    handoutsHeading: string;
    handoutShownLabel: string;
    handoutShow: string;
    handoutHide: string;
    handoutHideAll: string;
    handoutEnlarge: string;
    viewerZoomIn: string;
    viewerZoomOut: string;
    viewerFit: string;
    handoutOnDisplay: string;
    handoutBelow: string;
    handoutAdd: string;
    handoutRemove: string;
    handoutTitleLabel: string;
    handoutUploadNote: string;
    handoutUploadFailed: string;
    handoutLibraryFull: string;
  };
  /** Display names for the prepared scenarios a room can be opened for (see table/handouts.ts). */
  scenarios: Record<string, string>;
  /** Title (shown to the Keeper) and alt text for each handout image, keyed by handout id. */
  handouts: Record<string, { title: string; alt: string }>;
  /** The Keeper's non-player characters (see table/npcs.ts), keyed by id. `rolls` names each
   * percentage roll by its id; `notes` are short cues, in our own words. */
  npcs: Record<
    string,
    {
      name: string;
      /** For a pack (`Npc.pack`): what one of them is called, numbered on its card ("Ghast 2"). */
      one?: string;
      tagline: string;
      rolls: Record<string, string>;
      /** Spells only named, as one line. */
      spells?: string;
      /** Spells written out on the card (`Npc.spells`), by id. Paraphrased, not quoted. */
      spellDetails?: Record<string, { name: string; casting: string; effect: string }>;
      artifact?: string;
      notes: string[];
    }
  >;
}

const enSkills: Record<string, string> = {
  accounting: 'Accounting',
  anthropology: 'Anthropology',
  appraise: 'Appraise',
  archaeology: 'Archaeology',
  artCraft: 'Art/Craft',
  charm: 'Charm',
  climb: 'Climb',
  creditRating: 'Credit Rating',
  cthulhuMythos: 'Cthulhu Mythos',
  disguise: 'Disguise',
  dodge: 'Dodge',
  driveAuto: 'Drive Auto',
  electricalRepair: 'Electrical Repair',
  electronics: 'Electronics',
  fastTalk: 'Fast Talk',
  fightingBrawl: 'Fighting (Brawl)',
  firearmsHandgun: 'Firearms (Handgun)',
  firearmsRifleShotgun: 'Firearms (Rifle/Shotgun)',
  firstAid: 'First Aid',
  history: 'History',
  intimidate: 'Intimidate',
  jump: 'Jump',
  languageOwn: 'Language (Own)',
  languageOther: 'Language (Other)',
  law: 'Law',
  libraryUse: 'Library Use',
  listen: 'Listen',
  locksmith: 'Locksmith',
  mechanicalRepair: 'Mechanical Repair',
  medicine: 'Medicine',
  naturalWorld: 'Natural World',
  navigate: 'Navigate',
  occult: 'Occult',
  operateHeavyMachinery: 'Operate Heavy Machinery',
  persuade: 'Persuade',
  pilot: 'Pilot',
  psychology: 'Psychology',
  psychoanalysis: 'Psychoanalysis',
  ride: 'Ride',
  science: 'Science',
  sleightOfHand: 'Sleight of Hand',
  spotHidden: 'Spot Hidden',
  stealth: 'Stealth',
  survival: 'Survival',
  swim: 'Swim',
  throwSkill: 'Throw',
  track: 'Track',
};

const enCharacteristicNames: Record<string, string> = {
  STR: 'STR',
  CON: 'CON',
  SIZ: 'SIZ',
  DEX: 'DEX',
  APP: 'APP',
  INT: 'INT',
  POW: 'POW',
  EDU: 'EDU',
};

const ukSkills: Record<string, string> = {
  accounting: 'Бухгалтерія',
  anthropology: 'Антропологія',
  appraise: 'Оцінка майна',
  archaeology: 'Археологія',
  artCraft: 'Мистецтво / ремесло',
  charm: 'Шарм',
  climb: 'Лазіння',
  creditRating: 'Достаток',
  cthulhuMythos: 'Міти Ктулху',
  disguise: 'Маскування',
  dodge: 'Ухиляння',
  driveAuto: 'Водіння',
  electricalRepair: 'Ремонт (електрика)',
  electronics: 'Електроніка',
  fastTalk: 'Обман',
  fightingBrawl: 'Бій (рукопашний)',
  firearmsHandgun: 'Стрільба (пістолет)',
  firearmsRifleShotgun: 'Стрільба (гвинтівка / дробовик)',
  firstAid: 'Перша допомога',
  history: 'Історія',
  intimidate: 'Залякування',
  jump: 'Стрибок',
  languageOwn: 'Мова (рідна)',
  languageOther: 'Мова (іноземна)',
  law: 'Правознавство',
  libraryUse: 'Користування бібліотекою',
  listen: 'Слух',
  locksmith: 'Слюсарство',
  mechanicalRepair: 'Ремонт (механіка)',
  medicine: 'Медицина',
  naturalWorld: 'Природознавство',
  navigate: 'Орієнтування на місцевості',
  occult: 'Окультизм',
  operateHeavyMachinery: 'Керування важкою технікою',
  persuade: 'Переконливість',
  pilot: 'Пілотування',
  psychology: 'Психологія',
  psychoanalysis: 'Психоаналіз',
  ride: 'Верхова їзда',
  science: 'Наука',
  sleightOfHand: 'Вправність рук',
  spotHidden: 'Пошук прихованого',
  stealth: 'Непомітність',
  survival: 'Виживання',
  swim: 'Плавання',
  throwSkill: 'Кидання',
  track: 'Вистежування',
};

const ukCharacteristicNames: Record<string, string> = {
  STR: 'СИЛ',
  CON: 'СТА',
  SIZ: 'РОЗ',
  DEX: 'СПР',
  APP: 'ПРИ',
  INT: 'ІНТ',
  POW: 'ВОЛ',
  EDU: 'ОСВ',
};

export const en: Translations = {
  locale: 'en',
  languageName: 'EN',
  tabs: {
    quickRoll: 'Quick Roll',
    diceTray: 'Dice Tray',
    characters: 'Characters',
    rollLog: 'Roll Log',
    table: 'Table',
  },
  rules: {
    title: 'Quick Rules',
    open: 'Rules',
  },
  keeperAlerts: {
    heading: 'Rules in play',
    clearAll: 'Clear all',
    title: {
      tempInsanity: 'Temporary insanity?',
      indefiniteInsanity: 'Indefinite insanity',
      permanentInsanity: 'Permanent insanity',
      majorWound: 'Major wound',
      unconscious: 'Unconscious',
      dying: 'Dying',
    },
    body: (a) => {
      switch (a.kind) {
        case 'tempInsanity':
          return `${a.name} lost ${a.lost} SAN at once (5 or more). Call for an INT roll: on a success the horror sinks in and they go temporarily insane.`;
        case 'indefiniteInsanity':
          return `${a.name} has lost ${a.lost} SAN this session, a fifth of the ${a.of} they started with (${a.threshold}). They go indefinitely insane.`;
        case 'permanentInsanity':
          return `${a.name} is at 0 SAN: permanently insane.`;
        case 'majorWound':
          return `${a.name} lost ${a.lost} HP in one hit, half of their ${a.of} or more. They fall prone; a CON roll to stay conscious.`;
        case 'unconscious':
          return `${a.name} is at 0 HP: unconscious.`;
        case 'dying':
          return `${a.name} is at 0 HP with a major wound: dying. First Aid stabilises them; until then, a CON roll every round or they die.`;
      }
    },
  },
  difficulty: {
    regular: 'Regular',
    hard: 'Hard',
    extreme: 'Extreme',
  },
  successLevel: {
    critical: 'Critical',
    extreme: 'Extreme success',
    hard: 'Hard success',
    regular: 'Success',
    failure: 'Failure',
    fumble: 'Fumble',
    needed: (label, difficulty) => `${label} (needed ${difficulty})`,
  },
  quickRoll: {
    title: 'Quick Roll',
    skillValue: 'Skill',
    dice: 'Dice',
    noModifierDice: 'Plain',
    bonusDice: (n) => `+${n} bonus`,
    penaltyDice: (n) => `${n} penalty`,
    fewerBonusMorePenalty: 'Fewer bonus dice / more penalty dice',
    moreBonusFewerPenalty: 'More bonus dice / fewer penalty dice',
    tensLabel: 'tens',
    unitsLabel: 'units',
    thresholds: (r, h, e) => `Regular ${r} · Hard ${h} · Extreme ${e}`,
    candidates: (list) => `candidates: ${list}`,
    roll: 'Roll',
  },
  diceTray: {
    title: 'Dice Tray',
    notation: 'Notation',
    notationPlaceholder: '2d6+3, 4d6kh3, (1d6+2)*2...',
    roll: 'Roll',
    cantParse: "Can't parse that expression.",
  },
  rollLog: {
    title: 'Roll Log',
    clear: 'Clear',
    empty: 'No rolls yet. Roll something on Quick Roll or Dice Tray.',
    push: 'Push',
    spendLuck: 'Spend Luck',
    luckPlaceholder: 'Luck',
    enterPositiveWholeNumber: 'Enter a positive whole number.',
    skillLine: (skill, difficulty) => `skill ${skill} · ${difficulty}`,
    modifierDice: (n) => ` · ${n > 0 ? '+' : ''}${n} dice`,
    pushed: ' · pushed',
    luckSpent: (n) => ` · ${n} luck spent`,
  },
  characters: {
    title: 'Characters',
    new: '+ New',
    import: 'Import',
    export: 'Export',
    delete: 'Delete',
    unnamed: 'Unnamed investigator',
    noOccupation: 'No occupation',
    empty: 'No investigators yet.',
    notAValidFile: 'Not a valid investigator file.',
    couldNotParseJson: "Couldn't parse that file as JSON.",
    pregens: 'Pregens',
    pregensHeading: 'Ready-made investigators',
    usePregen: 'Use',
  },
  sheet: {
    back: '← Characters',
    delete: 'Delete',
    notFound: 'Investigator not found.',
    namePlaceholder: 'Investigator name',
    occupationPlaceholder: 'Occupation',
    agePlaceholder: 'Age',
    characteristics: 'Characteristics',
    derivedHeading: 'Derived',
    derived: (build, damageBonus, move) =>
      `Build ${build} · Damage Bonus ${damageBonus} · MOV ${move}`,
    hp: 'HP',
    mp: 'MP',
    san: 'SAN',
    luck: 'Luck',
    sanityCheck: 'Sanity check',
    sanLossPlaceholder: '1/1d6',
    check: 'Check',
    startingSan: (n) => `Starting SAN ${n}`,
    startingLuck: (n) => `Starting Luck ${n}`,
    lostThisSession: (n) => `Lost this session: ${n}`,
    setStartingToCurrent: 'Set starting = current',
    resetSession: 'Reset session',
    skills: 'Skills',
    newSkillPlaceholder: 'New skill name',
    add: 'Add',
    roll: 'Roll',
    removeSkill: (name) => `Remove ${name}`,
    weapons: 'Weapons',
    weaponNamePlaceholder: 'Weapon name',
    weaponSkillPlaceholder: 'Skill (e.g. Fighting (Brawl))',
    weaponDamagePlaceholder: 'Damage (e.g. 1d6)',
    newWeaponPlaceholder: 'New weapon name',
    removeWeapon: (name) => `Remove ${name}`,
    attack: 'Attack',
    damage: 'Damage',
    dmg: 'dmg',
    inventory: 'Inventory',
    addItemPlaceholder: 'Add item',
    removeItem: (name) => `Remove ${name}`,
    notes: 'Notes',
  },
  skills: enSkills,
  specialities: {
    woodCarving: 'Art/Craft (Wood Carving)',
    conjuring: 'Art/Craft (Conjuring)',
    writing: 'Art/Craft (Writing)',
    photography: 'Art/Craft (Photography)',
    sketching: 'Art/Craft (Sketching)',
    literature: 'Art/Craft (Literature)',
    latin: 'Language (Latin)',
    spanish: 'Language (Spanish)',
    french: 'Language (French)',
    italian: 'Language (Italian)',
    biology: 'Science (Biology)',
    chemistry: 'Science (Chemistry)',
    pharmacology: 'Science (Pharmacology)',
    geology: 'Science (Geology)',
    forensics: 'Science (Forensics)',
    physics: 'Science (Physics)',
    explosives: 'Demolitions',
  },
  characteristicNames: enCharacteristicNames,
  pregens: {
    davidWilcox: {
      name: 'David Wilcox ("The Amazing Craigen")',
      occupation: 'Stage Magician',
      notes: 'A showman who knows how every trick is done and still hopes to meet one he cannot explain. Quick-handed, sociable, never without a deck of cards.',
      inventory: ['Case of stage props', 'Marked decks and flash powder', 'Lockpicks', 'Handcuffs and key', 'Lucky dime from his teacher', '$10 in cash'],
      weaponName: '.38 Revolver',
    },
    jacobGibson: {
      name: 'Jacob Gibson',
      occupation: 'Janitor',
      notes: 'The university handyman everyone calls when something needs fixing, or opening quietly. Soft-spoken, very strong, and unimpressed by people who think themselves better.',
      inventory: ['Toolbox', 'Work overalls', 'Cigarettes and lighter', '$10 in cash'],
      weaponName: 'Wrench',
    },
    geraldineThornhill: {
      name: 'Geraldine "Gerry" Thornhill',
      occupation: 'Journalist',
      notes: "A newspaper writer drawn to the stories respectable reporters avoid, much to her editors' dismay. She says she grew up in a haunted house and means to prove the spirit world is real.",
      inventory: ['Notebook and pencil', 'Camera and film', 'Flask of good Canadian whisky', '$10 in cash'],
      weaponName: 'Switchblade',
    },
    jessicaBrooks: {
      name: 'Jessica Brooks',
      occupation: 'Mystery Writer',
      notes: 'A cheerful, endlessly curious author of detective novels with friends in several police stations. She cannot leave a puzzle alone, and has joined more than one amateur investigation.',
      inventory: ['Chevrolet Superior', 'Binoculars', 'Carbide lamp', 'Pens and pencils', 'Remington typewriter', "Grandfather's magnifying glass", '$10 in cash'],
    },
    johnLucas: {
      name: 'Dr. John Lucas',
      occupation: 'Doctor',
      notes: 'A respected, old-fashioned physician from New York State, punctual and sharply sceptical. He believes compassion is what separates people from beasts, and is not afraid of dirty work.',
      inventory: ['Buick 121', 'Medical bag', 'Fountain pen', 'Prescription pad', 'Wristwatch', '$10 in cash'],
      weaponName: 'Scalpel',
    },
    chrisParker: {
      name: 'Chris Parker',
      occupation: 'Geologist',
      notes: 'A caver and geologist who likes a risk and is happiest underground, mapping a passage nobody has seen. Friendly, practical, usually dressed for the field.',
      inventory: ['Rope', 'Helmet lamp', 'Hand torch', 'Two sets of caving clothes', '$10 in cash'],
      weaponName: 'Large knife',
    },
    melissaDevries: {
      name: 'Melissa DeVries',
      occupation: 'Scientist',
      notes: 'A very practical researcher, sometimes stern and insistent, who finds belief in the supernatural naive at best. She carries her own field kit and trusts what it tells her.',
      inventory: ['Case of scientific equipment', 'Notebook and pencil', '$10 in cash'],
      weaponName: '.22 Automatic',
    },
    stanleyAce: {
      name: 'Stanley Ace',
      occupation: 'Boxer',
      notes: "An archaeology student who left the digs for the ring, to his family's disapproval. Friendly, confident and full of energy; old classmates call him when strength is needed.",
      inventory: ['Boxing gloves', 'Training gear', 'Camera', 'St. Christopher medal', '$10 in cash'],
      weaponName: 'Fists',
    },
    stefanSzczepolowski: {
      name: 'Father Stefan Szczepolowski',
      occupation: 'Catholic Priest',
      notes: 'A young, quiet and observant priest whose sympathy keeps leading him into trouble. He helps out at a boxing gym and trusts the Lord to get him out again.',
      inventory: ['Small gold crucifix', 'Worn pocket Bible', 'Fountain pen', 'Playing cards', 'Cigarettes', '$10 in cash'],
      weaponName: 'Pocket knife',
    },
    doctor: {
      name: 'Dr. Elena Voss',
      occupation: 'Physician',
      notes:
        'A calm, methodical doctor who has seen enough death not to flinch from what waits in the old house — but not enough to stop being afraid.',
      inventory: ['Medical bag', 'Flashlight'],
    },
    reporter: {
      name: 'Tommy Reyes',
      occupation: 'Reporter',
      notes: "Chasing the story that finally gets him out of the obituary section. He doesn't believe in ghosts. Yet.",
      inventory: ['Notebook', 'Camera'],
    },
    privateInvestigator: {
      name: 'Marlene Cross',
      occupation: 'Private Investigator',
      notes:
        "Hired to find out why three tenants fled the house in one week. She's found worse reasons to run before.",
      inventory: ['Flashlight', 'Lockpicks'],
      weaponName: '.38 Revolver',
    },
    scholarPriest: {
      name: 'Father Patrick Doyle',
      occupation: 'Parish Priest',
      notes:
        "Called in when the family stopped trusting doctors and started praying instead. He's not sure prayer will be enough either.",
      inventory: ['Bible', 'Rosary'],
    },
    detective: {
      name: 'Det. Sam Whitfield',
      occupation: 'Police Detective',
      notes: "Three missing-persons reports tied to the same address in two years. He's stopped calling it a coincidence.",
      inventory: ['Badge', 'Handcuffs'],
      weaponName: '.38 Revolver',
    },
    geralt: {
      name: 'Geralt of Rivia',
      occupation: 'Private Detective',
      notes:
        "A Boston private eye with a worn coat and even wearier eyes, hired onto a case that started as a missing-persons job and stopped making sense somewhere around the second week. He doesn't believe in ghosts. He's starting to wonder if that's still true.",
      inventory: ['Notebook and pen', 'Lucky ring'],
      weaponName: '.38 Revolver',
    },
    graduate: {
      name: 'Eleanor Vance',
      occupation: 'Recent Graduate',
      notes:
        "Still finishing her father's last paper — he vanished on an expedition to South America two years ago, and she's never quite accepted that the case is closed. She's certain there's a rational explanation for everything. She's about to test that certainty.",
      inventory: ['Notebook', "Father's old pen"],
    },
    maxHurst: {
      name: 'Maximilian Hurst',
      occupation: 'Parapsychologist',
      notes:
        "A Great War veteran who came home with more questions than answers — something he saw in an abandoned French church never left him. He's spent every year since chasing the inexplicable as a self-styled parapsychologist, camera always loaded, still waiting for the one photograph that proves he isn't imagining it.",
      inventory: ['Camera and film', "Ghost-hunter's kit"],
    },
    professor: {
      name: 'Daniel Whitegarden',
      occupation: 'University Professor',
      notes:
        "A rumpled Boston professor who is never far from a library and has always suspected the world hides more than the textbooks admit. A summons to an old house is his first real chance in years to test that suspicion — and he's promised his wife and daughter he'll be home for supper.",
      inventory: ['Notebook and fountain pen', 'Whiskey flask'],
    },
  },
  table: {
    title: 'Table',
    createRoom: 'Create a room',
    joinRoom: 'Join a room',
    roomCode: 'Room code',
    roomCodePlaceholder: 'ABCDE',
    create: 'Create',
    join: 'Join',
    connecting: 'Connecting…',
    roomLabel: 'Room',
    keeperBadge: 'Keeper',
    unnamedSkillRoll: (skill) => `Skill ${skill}`,
    spendLuckToPass: (points) => `Spend ${points} Luck`,
    players: 'Players',
    leaveRoom: 'Leave room',
    composerLabel: 'Roll',
    manualRoll: 'Other roll: by number or dice',
    recentRolls: 'Latest rolls',
    composerSkillPlaceholder: 'Skill name (e.g. Spot Hidden)',
    composerNotationPlaceholder: 'Notation (e.g. 1d6+2)',
    secret: 'Secret',
    rollSkillTab: 'Skill',
    rollNotationTab: 'Dice',
    send: 'Roll',
    empty: 'No rolls yet.',
    promptFrom: (keeperName, skillLabel) => `${keeperName} asks for ${skillLabel}`,
    promptBonus: (count) => `Bonus dice: ${count}`,
    promptPenalty: (count) => `Penalty dice: ${count}`,
    promptChoose: 'Choose skill',
    requestSent: (playerName, skillLabel) => `Asked ${playerName} for ${skillLabel}.`,
    playerAway: 'away',
    sheetPending: 'Waiting for this player’s investigator…',
    sheetAge: (age) => `age ${age}`,
    sheetSanLost: (lost, threshold) => `SAN lost this session: ${lost} · indefinite insanity at ${threshold}`,
    hintInvestigator: 'Choose an investigator to join.',
    notationInvalid: 'Not a dice formula. Try 1d6+2 or 2d10.',
    secretOnce: 'next roll only',
    handoutNoneShown: 'Nothing on display',
    resuming: (roomCode) => `Returning to room ${roomCode}…`,
    resumeGone: (roomCode) => `Room ${roomCode} has ended. Create a new room or join another.`,
    resumeSeatLost: (roomCode) => `Your seat in room ${roomCode} has been taken. Join again below.`,
    resumeCancel: 'Cancel',
    myRooms: 'My rooms',
    roomReturn: 'Return',
    roomJoinAgain: 'Join again',
    roomChecking: 'Checking…',
    roomUnreachable: 'The table server isn’t answering yet…',
    roomHere: (count, keeperHere) =>
      count === 0 ? 'Nobody there right now' : `At the table now: ${count}${keeperHere ? ', Keeper included' : ', no Keeper'}`,
    roomEnded: 'This room has ended',
    roomSeatLost: 'Someone else has taken this investigator',
    roomRemove: (roomCode) => `Remove room ${roomCode} from my rooms`,
    roomRemoveKeeper: 'Remove this room? You will not be able to get back in as its Keeper.',
    roomRemovePlayer: 'Remove this room? You will have to join it again as a new player.',
    roomRemoveYes: 'Remove',
    roomRemoveNo: 'Keep',
    reconnecting: 'Connection lost — reconnecting…',
    rollsShowAll: (count) => `Show all (${count})`,
    rollsShowFewer: 'Show fewer',
    dismiss: 'Dismiss',
    requestRollHeading: 'Request a roll',
    requestRollTarget: 'Player',
    requestRollSkillPlaceholder: 'Skill name',
    requestRollSend: 'Ask',
    playAs: 'Play as',
    chooseCharacter: '— Choose an investigator —',
    characterTaken: 'already at the table',
    characterTakenNote: (name) => `${name} is already at this table. Choose another investigator.`,
    noCharacters: 'Create an investigator on the Characters tab first, then come back to join.',
    pickSkillPlaceholder: 'Pick a skill…',
    skillsSearch: 'Search skills',
    skillsNoMatch: 'No skill matches.',
    drawerClose: 'Close',
    sanityOutcome: (loss, after) => (loss > 0 ? `Sanity −${loss} → ${after}` : `No Sanity lost · ${after}`),
    npcBuild: 'Build',
    npcDamageBonus: 'Damage bonus',
    npcMove: 'Move',
    npcSanLoss: 'Sanity loss',
    npcSpells: 'Spells',
    npcOtherSpells: 'Other spells',
    npcSpellCost: (mp, san) => (san ? `${mp} MP · ${san} SAN` : `${mp} MP`),
    npcCast: 'Cast',
    npcNotEnoughMp: 'Not enough MP',
    npcMpChosen: 'MP as chosen · SAN',
    npcMpToSpend: 'MP to spend',
    npcCastDamage: (mp, damage) => `Cast · ${mp} MP → ${damage} damage`,
    npcArtifact: 'Magical item',
    npcAttack: 'Attack',
    npcDamage: 'Damage',
    npcArmor: 'Armour',
    npcNotes: 'Notes',
    npcReset: 'Reset',
    npcAdd: (one) => `Add ${one.toLowerCase()}`,
    npcRemove: 'Remove',
    npcRemoveConfirm: 'Tap again to remove',
    music: 'Music',
    musicPickTrack: 'Pick a track…',
    musicLoading: 'Loading playlist…',
    musicLoadError: "Couldn't load the playlist. Check your connection and re-enter the room.",
    musicTrackError: "This track can't be played here — pick another.",
    musicPlay: 'Play',
    musicStop: 'Stop',
    musicVolume: 'Volume',
    musicMute: 'Mute for me',
    musicUnmute: 'Unmute',
    musicNothing: 'Nothing playing',
    musicTapForSound: 'Tap to enable sound',
    musicPlaying: 'playing',
    musicStopped: 'stopped',
    musicPlaylistLink: 'Playlist on YouTube',
    musicAddPlaceholder: 'Paste a YouTube link to add a track',
    musicAdd: 'Add',
    musicAddBad: "That doesn't look like a YouTube video link.",
    musicAddUnavailable: "YouTube won't play that video here (private, removed, or embedding is off).",
    musicAddOffline: "Couldn't reach YouTube. Check your connection.",
    musicAddFull: 'Your track list is full. Remove one first.',
    musicOwnGroup: 'My tracks',
    musicPlaylistGroup: 'Playlist',
    musicRemove: 'Remove from my tracks',
    musicLevelNote: 'Volume is remembered for each track.',
    musicEmptyHint: 'No music for this table yet. Paste a YouTube link below to add a track.',
    scenarioLabel: 'Scenario',
    scenarioNone: 'Free table',
    joinEnterCode: "Enter the room code to see that scenario's investigators.",
    joinLookingUp: 'Looking for the room…',
    joinNoRoom: 'No room with that code. Check it with the Keeper.',
    inviteLink: 'Invite link',
    inviteCopied: 'Link copied',
    handoutsHeading: 'Handouts',
    handoutShownLabel: 'Handout',
    handoutShow: 'Show to players',
    handoutHide: 'Hide',
    handoutHideAll: 'Hide all',
    handoutEnlarge: 'Enlarge',
    viewerZoomIn: 'Zoom in',
    viewerZoomOut: 'Zoom out',
    viewerFit: 'Fit to screen',
    handoutOnDisplay: 'On display',
    handoutBelow: 'Handout shown below ↓',
    handoutAdd: 'Add image',
    handoutRemove: 'Remove',
    handoutTitleLabel: 'Image title',
    handoutUploadNote:
      'Images you add stay on this device. Players only receive one while you are showing it — hide it and it is gone from the room.',
    handoutUploadFailed: "Couldn't use that image. Try a JPEG, PNG or WebP file.",
    handoutLibraryFull: 'Your image shelf is full. Remove one to add another.',
  },
  scenarios: {
    haunting: 'The Haunting',
    'darkness-hill': 'The Darkness Beneath the Hill',
  },
  handouts: {
    'cult-symbol': {
      title: 'The cult symbol',
      alt: 'An eye inside a triangle whose corners fork into branching arms.',
    },
    basement: {
      title: 'Basement',
      alt: 'Hand-drawn floor plan of the basement: one large room with a stair and a partitioned corner.',
    },
    'first-floor': {
      title: 'First floor',
      alt: 'Hand-drawn floor plan of the first floor: a row of rooms along a corridor, with two staircases.',
    },
    'second-floor': {
      title: 'Second floor',
      alt: 'Hand-drawn floor plan of the second floor: three large rooms in a row and a staircase.',
    },
    'corbitt-dagger': {
      title: "Corbitt's dagger",
      alt: 'An old dagger with a long narrow blade and a hooked horn and bone hilt, laid on a pale background.',
    },
  },
  npcs: {
    corbitt: {
      name: 'Walter Corbitt',
      tagline: 'The raging dead',
      rolls: {
        fighting: 'Fighting',
        dodge: 'Dodge',
        sleightOfHand: 'Sleight of Hand',
        intimidate: 'Intimidate',
        cthulhuMythos: 'Cthulhu Mythos',
        stealth: 'Stealth',
        listen: 'Listen',
      },
      spells: 'Dominate (variant), Flesh Ward, Summon / Bind Dimensional Shambler',
      artifact: 'The flying knife',
      notes: [
        'Casts Flesh Ward as soon as anyone enters the house, so keep count of his magic points: he regains 1 per hour. Investigators who go straight for the body can catch him with them spent.',
        'Armour comes from the ward: roll it once, and each point absorbs 1 damage.',
        'His filthy nails can infect. After a hit, the victim rolls Luck; on a failure a fever starts next day and CON rolls follow until it breaks or they die. Lost CON does not come back.',
        "He's cruel and patient: he wants to split the party and enjoys their suffering, and he hunts for Mythos knowledge.",
      ],
    },
    winscott: {
      name: 'Josh Winscott',
      tagline: 'The man to be rescued',
      rolls: {
        brawl: 'Fighting (Brawl)',
        sanity: 'Sanity',
        dodge: 'Dodge',
        creditRating: 'Credit Rating',
        history: 'History',
        throwSkill: 'Throw',
        libraryUse: 'Library Use',
        climb: 'Climb',
        stealth: 'Stealth',
        fastTalk: 'Fast Talk',
        occult: 'Occult',
        persuade: 'Persuade',
        psychology: 'Psychology',
        jump: 'Jump',
        english: 'Language (English)',
        french: 'Language (French)',
      },
      notes: [
        'By the time he is found in the caves he is indefinitely insane.',
      ],
    },
    degenerate: {
      name: 'Degenerates',
      one: 'Degenerate',
      tagline: 'Debased humans',
      rolls: {
        brawl: 'Fists and claws',
        club: 'Club',
        dodge: 'Dodge',
        theft: 'Theft',
        climb: 'Climb',
        stealth: 'Stealth',
        jump: 'Jump',
      },
      notes: [
        'One attack a round.',
        'These are average values. To vary one: STR 3d6×5, CON 2d6×5, SIZ (1d6+1)×5, DEX 4d6×5, INT 1d6×5, POW (2d6+2)×5.',
        'Each one in the fight has its own card: add them as they come, remove them as they fall.',
      ],
    },
    ghast: {
      name: 'Ghasts',
      one: 'Ghast',
      tagline: 'Foul overseer',
      rolls: {
        brawl: 'Claws, fists or bite',
        dodge: 'Dodge',
        stealth: 'Stealth',
        listen: 'Listen',
      },
      notes: [
        'Two attacks a round. No armour.',
        'Beating one gives the investigators 1d8 Sanity back, 8 at most in all.',
        'Each one in the fight has its own card: add them as they come, remove them as they fall.',
      ],
    },
    serpentScientist: {
      name: "S'sya-H'riss",
      tagline: 'Serpent-folk scientist',
      rolls: {
        brawl: 'Claws',
        knife: 'Knife',
        bite: 'Bite',
        dodge: 'Dodge',
        intimidate: 'Intimidate',
        biology: 'Science (Biology)',
        chemistry: 'Science (Chemistry)',
        stealth: 'Stealth',
        spotHidden: 'Spot Hidden',
        listen: 'Listen',
        english: 'Language (English)',
      },
      spells: 'Mesmerize, Brew Space Mead, Chant of Thoth, Create Gate',
      spellDetails: {
        mindBlast: {
          name: 'Mind Blast',
          casting: 'Instant. Also known as Curse of Enfeeblement, Wave of Doom, Abyss of the Mind’s Eye.',
          effect:
            'A shockwave against the target’s mind: an opposed POW roll. If the caster wins, the target loses 5 SAN and falls into a bout of temporary insanity. No effect on Mythos beings or on those already insane.',
        },
        cloudMemory: {
          name: 'Cloud Memory',
          casting: 'Instant. A person the caster can see.',
          effect:
            'An opposed POW roll. If the caster wins, the target forgets one particular recent event or a short stretch of time. Cheap and quiet: for covering tracks, keeping an alarm from being raised, wiping a witness.',
        },
        dominate: {
          name: 'Dominate',
          casting: 'Instant. Also known as Command of the Wizard, The Chant of Possession, Baleful Influence.',
          effect:
            'For a specific order rather than dulled wits. An opposed POW roll: if the caster wins, the target obeys for one round and carries out one short action. Cast again each round to keep hold of them for minutes on end.',
        },
        shrivelling: {
          name: 'Shrivelling',
          casting:
            'Instant. Also known as Shriving, The Withering Blast of Death, The Black Words. The caster picks how many MP to pour in; the Sanity cost is in the Keeper Rulebook.',
          effect:
            'A bolt of black, withering force: 1 HP of damage for every MP spent. Plain hit-point loss, so a big enough blast is a major wound; unlike Wither Limb it takes no limb and no CON.',
        },
      },
      notes: [
        'One attack a round.',
        'The bite is venomous: unless the victim gets an Extreme success on a CON roll, they take another 1d8 damage.',
        'Scales soak 1 point of every hit.',
        'Health is 20 as printed in the book, though CON and SIZ would give 11.',
      ],
    },
  },
};

export const uk: Translations = {
  locale: 'uk',
  languageName: 'UA',
  tabs: {
    quickRoll: 'Швидкий кидок',
    diceTray: 'Лоток кубиків',
    characters: 'Персонажі',
    rollLog: 'Журнал кидків',
    table: 'Стіл',
  },
  rules: {
    title: 'Коротко про правила',
    open: 'Правила',
  },
  keeperAlerts: {
    heading: 'Спрацювали правила',
    clearAll: 'Очистити все',
    title: {
      tempInsanity: 'Тимчасове божевілля?',
      indefiniteInsanity: 'Тривале божевілля',
      permanentInsanity: 'Остаточне божевілля',
      majorWound: 'Тяжка рана',
      unconscious: 'Без свідомості',
      dying: 'При смерті',
    },
    body: (a) => {
      switch (a.kind) {
        case 'tempInsanity':
          return `${a.name}: −${a.lost} Глузду за один раз (5 чи більше). Попросіть кидок ІНТ: у разі успіху слідчий усвідомлює жах і тимчасово божеволіє.`;
        case 'indefiniteInsanity':
          return `${a.name}: −${a.lost} Глузду за сесію — п'ята частина від початкових ${a.of} (${a.threshold}). Тривале божевілля.`;
        case 'permanentInsanity':
          return `${a.name}: Глузд 0 — остаточне божевілля.`;
        case 'majorWound':
          return `${a.name}: −${a.lost} ОЗ за один удар — половина з ${a.of} чи більше. Слідчий падає; кидок СТА, щоб не знепритомніти.`;
        case 'unconscious':
          return `${a.name}: 0 ОЗ — без свідомості.`;
        case 'dying':
          return `${a.name}: 0 ОЗ із тяжкою раною — при смерті. Перша допомога стабілізує; доти щораунду кидок СТА, інакше смерть.`;
      }
    },
  },
  difficulty: {
    regular: 'Звичайна',
    hard: 'Висока',
    extreme: 'Екстремальна',
  },
  successLevel: {
    critical: 'Критичний успіх',
    extreme: 'Екстремальний успіх',
    hard: 'Високий успіх',
    regular: 'Успіх',
    failure: 'Провал',
    fumble: 'Фумбл',
    needed: (label, difficulty) => `${label} (потрібно: ${difficulty})`,
  },
  quickRoll: {
    title: 'Швидкий кидок',
    skillValue: 'Навичка',
    dice: 'Кубики',
    noModifierDice: 'Звичайно',
    bonusDice: (n) => `+${n} бонус`,
    penaltyDice: (n) => `${n} штраф`,
    fewerBonusMorePenalty: 'Менше бонусних кубиків / більше штрафних',
    moreBonusFewerPenalty: 'Більше бонусних кубиків / менше штрафних',
    tensLabel: 'десятки',
    unitsLabel: 'одиниці',
    thresholds: (r, h, e) => `Звичайна ${r} · Висока ${h} · Екстремальна ${e}`,
    candidates: (list) => `варіанти: ${list}`,
    roll: 'Кинути',
  },
  diceTray: {
    title: 'Лоток кубиків',
    notation: 'Запис',
    notationPlaceholder: '2d6+3, 4d6kh3, (1d6+2)*2...',
    roll: 'Кинути',
    cantParse: 'Не вдалося розпізнати цей вираз.',
  },
  rollLog: {
    title: 'Журнал кидків',
    clear: 'Очистити',
    empty: 'Ще немає кидків. Киньте щось у Швидкому кидку або Лотку кубиків.',
    push: 'Форсувати',
    spendLuck: 'Витратити удачу',
    luckPlaceholder: 'Удача',
    enterPositiveWholeNumber: 'Введіть додатне ціле число.',
    skillLine: (skill, difficulty) => `навичка ${skill} · ${difficulty}`,
    modifierDice: (n) => ` · ${n > 0 ? '+' : ''}${n} кубик(и)`,
    pushed: ' · форсовано',
    luckSpent: (n) => ` · витрачено удачі: ${n}`,
  },
  characters: {
    title: 'Персонажі',
    new: '+ Новий',
    import: 'Імпорт',
    export: 'Експорт',
    delete: 'Видалити',
    unnamed: 'Безіменний слідчий',
    noOccupation: 'Без професії',
    empty: 'Ще немає слідчих.',
    notAValidFile: 'Це не файл слідчого.',
    couldNotParseJson: 'Не вдалося розпізнати файл як JSON.',
    pregens: 'Готові слідчі',
    pregensHeading: 'Готові до гри слідчі',
    usePregen: 'Обрати',
  },
  sheet: {
    back: '← Персонажі',
    delete: 'Видалити',
    notFound: 'Слідчого не знайдено.',
    namePlaceholder: "Ім'я слідчого",
    occupationPlaceholder: 'Професія',
    agePlaceholder: 'Вік',
    characteristics: 'Характеристики',
    derivedHeading: 'Похідні характеристики',
    derived: (build, damageBonus, move) =>
      `Статура ${build} · Бонус шкоди ${damageBonus} · Швидкість ${move}`,
    hp: "Очки здоров'я",
    mp: 'Очки магії',
    san: 'Глузд',
    luck: 'Талан',
    sanityCheck: 'Перевірка глузду',
    sanLossPlaceholder: '1/1d6',
    check: 'Перевірити',
    startingSan: (n) => `Початковий глузд ${n}`,
    startingLuck: (n) => `Початковий талан ${n}`,
    lostThisSession: (n) => `Втрачено за сесію: ${n}`,
    setStartingToCurrent: 'Початковий = поточний',
    resetSession: 'Скинути сесію',
    skills: 'Навички',
    newSkillPlaceholder: 'Назва нової навички',
    add: 'Додати',
    roll: 'Кинути',
    removeSkill: (name) => `Видалити ${name}`,
    weapons: 'Зброя',
    weaponNamePlaceholder: 'Назва зброї',
    weaponSkillPlaceholder: 'Навичка (напр. Бій (рукопашний))',
    weaponDamagePlaceholder: 'Шкода (напр. 1d6)',
    newWeaponPlaceholder: 'Назва нової зброї',
    removeWeapon: (name) => `Видалити ${name}`,
    attack: 'Атака',
    damage: 'Шкода',
    dmg: 'шк.',
    inventory: 'Інвентар',
    addItemPlaceholder: 'Додати предмет',
    removeItem: (name) => `Видалити ${name}`,
    notes: 'Нотатки',
  },
  skills: ukSkills,
  specialities: {
    woodCarving: 'Мистецтво (різьблення по дереву)',
    conjuring: 'Мистецтво (фокуси)',
    writing: 'Мистецтво (письмо)',
    photography: 'Мистецтво (фотографія)',
    sketching: 'Мистецтво (замальовки)',
    literature: 'Мистецтво (література)',
    latin: 'Мова (латина)',
    spanish: 'Мова (іспанська)',
    french: 'Мова (французька)',
    italian: 'Мова (італійська)',
    biology: 'Наука (біологія)',
    chemistry: 'Наука (хімія)',
    pharmacology: 'Наука (фармакологія)',
    geology: 'Наука (геологія)',
    forensics: 'Наука (криміналістика)',
    physics: 'Наука (фізика)',
    explosives: 'Вибухівка',
  },
  characteristicNames: ukCharacteristicNames,
  pregens: {
    davidWilcox: {
      name: 'Дейвід Вілкокс («Неймовірний Крейґен»)',
      occupation: 'Фокусник',
      notes: 'Артист, який знає, як зроблено кожен трюк, і все ще сподівається побачити той, що не зможе пояснити. Спритний, товариський і ніколи без колоди карт.',
      inventory: ['Саквояж із реквізитом', 'Краплені колоди й порох для спалахів', 'Відмички', 'Наручники з ключем', '«Щасливий» десятицентовик від учителя', '10 доларів готівкою'],
      weaponName: 'Револьвер .38',
    },
    jacobGibson: {
      name: 'Джейкоб Ґібсон',
      occupation: 'Прибиральник',
      notes: 'Університетський майстер на всі руки, якого кличуть, коли треба щось полагодити — або тихо відчинити. Небалакучий, дуже сильний і не терпить зверхності.',
      inventory: ['Ящик інструментів', 'Робочий комбінезон', 'Цигарки й запальничка', '10 доларів готівкою'],
      weaponName: 'Гайковий ключ',
    },
    geraldineThornhill: {
      name: 'Джеральдін «Джеррі» Торнгілл',
      occupation: 'Журналістка',
      notes: 'Газетярка, яку тягне до історій, що їх оминають «поважні» репортери, на превеликий клопіт редакторів. Каже, що виросла в будинку з привидами, і хоче довести: світ духів реальний.',
      inventory: ['Нотатник й олівець', 'Фотоапарат і плівка', 'Фляжка доброго канадського віскі', '10 доларів готівкою'],
      weaponName: 'Викидний ніж',
    },
    jessicaBrooks: {
      name: 'Джессіка Брукс',
      occupation: 'Письменниця',
      notes: 'Життєрадісна й невгамовно цікава авторка детективів із приятелями в кількох поліційних відділках. Не може пройти повз загадку й не раз бралася за аматорське розслідування.',
      inventory: ['Автівка «Шевроле Суперіор»', 'Бінокль', 'Карбідний ліхтар', 'Пера й олівці', 'Друкарська машинка «Ремінґтон»', 'Дідусева лупа', '10 доларів готівкою'],
    },
    johnLucas: {
      name: 'Доктор Джон Лукас',
      occupation: 'Лікар',
      notes: 'Шанований лікар старої школи зі штату Нью-Йорк, пунктуальний і гостро скептичний. Вважає, що співчуття відрізняє людей від звірів, і не цурається брудної роботи.',
      inventory: ['Автівка «Б’юїк 121»', 'Медичний саквояж', 'Перова ручка', 'Рецептурні бланки', 'Наручний годинник', '10 доларів готівкою'],
      weaponName: 'Скальпель',
    },
    chrisParker: {
      name: 'Кріс Паркер',
      occupation: 'Геологиня',
      notes: 'Геологиня й спелеологиня, яка любить ризик і найщасливіша під землею, складаючи мапу ще не баченого ходу. Привітна, практична, зазвичай у похідному одязі.',
      inventory: ['Мотузки', 'Каска з ліхтарем', 'Ручний ліхтарик', 'Два комплекти одягу спелеолога', '10 доларів готівкою'],
      weaponName: 'Великий ніж',
    },
    melissaDevries: {
      name: 'Мелісса Девріс',
      occupation: 'Науковиця',
      notes: 'Дуже практична дослідниця, часом сувора й настирлива, яка вважає віру в містику щонайменше наївною. Носить із собою наукове обладнання й довіряє тому, що воно показує.',
      inventory: ['Валізка з науковим обладнанням', 'Нотатник й олівець', '10 доларів готівкою'],
      weaponName: 'Пістолет .22',
    },
    stanleyAce: {
      name: 'Стенлі Ейс',
      occupation: 'Боксер',
      notes: 'Колишній студент-археолог, який проміняв розкопки на ринг — родина не в захваті. Доброзичливий, упевнений і невтомний; однокурсники кличуть його, коли потрібна сила.',
      inventory: ['Боксерські рукавички', 'Спортивне приладдя', 'Фотоапарат', 'Медальйон зі св. Христофором', '10 доларів готівкою'],
      weaponName: 'Кулаки',
    },
    stefanSzczepolowski: {
      name: 'Отець Стефан Щеполовський',
      occupation: 'Священник',
      notes: 'Молодий, тихий і спостережливий католицький священник, якого співчуття постійно заводить у халепу. Допомагає в боксерській залі й покладається на Господа, коли треба виплутатися.',
      inventory: ['Невелике золоте розп’яття', 'Пошарпана кишенькова Біблія', 'Перова ручка', 'Гральні карти', 'Цигарки', '10 доларів готівкою'],
      weaponName: 'Кишеньковий ніж',
    },
    doctor: {
      name: 'Др. Елена Восс',
      occupation: 'Лікарка',
      notes:
        'Спокійна, методична лікарка, яка бачила забагато смертей, щоб здригатися від того, що чекає у старому будинку, — але не настільки багато, щоб перестати боятися.',
      inventory: ['Медична сумка', 'Ліхтарик'],
    },
    reporter: {
      name: 'Томмі Рейес',
      occupation: 'Репортер',
      notes: 'Женеться за історією, яка нарешті витягне його з рубрики некрологів. У привидів він не вірить. Поки що.',
      inventory: ['Блокнот', 'Камера'],
    },
    privateInvestigator: {
      name: 'Марлен Кросс',
      occupation: 'Приватна детективка',
      notes: "Найнята з'ясувати, чому троє мешканців втекли з будинку за один тиждень. Їй траплялися причини втечі й гірші.",
      inventory: ['Ліхтарик', 'Відмички'],
      weaponName: 'Револьвер .38',
    },
    scholarPriest: {
      name: 'Отець Патрік Дойл',
      occupation: 'Парафіяльний священник',
      notes:
        'Покликаний, коли родина перестала довіряти лікарям і почала молитися. Він не впевнений, що й молитви буде достатньо.',
      inventory: ['Біблія', 'Вервиця'],
    },
    detective: {
      name: 'Детектив Сем Вітфілд',
      occupation: 'Поліцейський детектив',
      notes: 'Три заяви про зникнення людей пов\'язані з однією адресою за два роки. Він перестав називати це збігом.',
      inventory: ['Значок', 'Наручники'],
      weaponName: 'Револьвер .38',
    },
    geralt: {
      name: 'Ґеральт з Рівії',
      occupation: 'Приватний детектив',
      notes:
        'Бостонський приватний детектив у потертому пальті й з ще втомленішими очима — узявся за справу, що починалася як пошук зниклої людини, а десь на другому тижні перестала мати сенс. У привидів він не вірить. Починає сумніватися, чи це досі так.',
      inventory: ['Блокнот і ручка', 'Щаслива каблучка'],
      weaponName: 'Револьвер .38',
    },
    graduate: {
      name: 'Елеонора Венс',
      occupation: 'Випускниця',
      notes:
        "Досі дописує останню статтю батька — він зник під час експедиції до Південної Америки два роки тому, і вона й досі не змирилася, що справу закрито. Вона переконана: усьому є раціональне пояснення. Зараз це переконання буде випробуване.",
      inventory: ['Блокнот', 'Батькове перо'],
    },
    maxHurst: {
      name: 'Максиміліан Герст',
      occupation: 'Парапсихолог',
      notes:
        'Ветеран Великої війни, який повернувся додому з більшою кількістю запитань, ніж відповідей, — те, що він побачив у покинутій французькій церкві, не відпускає його й досі. Відтоді щороку він ганяється за незбагненним як самопроголошений парапсихолог, завжди з зарядженим фотоапаратом, усе ще чекаючи на той єдиний знімок, що доведе: йому не привиділося.',
      inventory: ['Фотоапарат і плівка', 'Набір мисливця за привидами'],
    },
    professor: {
      name: 'Даніель Вайтгарден',
      occupation: 'Університетський професор',
      notes:
        "Пом'ятий бостонський професор, якого завжди можна знайти поруч із бібліотекою. Він давно підозрює, що світ приховує більше, ніж визнають підручники. Виклик до старого будинку — його перший за багато років шанс перевірити цю підозру, а вдома на нього чекають дружина й донька.",
      inventory: ['Блокнот із перовою ручкою', 'Фляжка'],
    },
  },
  table: {
    title: 'Стіл',
    createRoom: 'Створити кімнату',
    joinRoom: 'Приєднатися до кімнати',
    roomCode: 'Код кімнати',
    roomCodePlaceholder: 'ABCDE',
    create: 'Створити',
    join: 'Приєднатися',
    connecting: "З'єднання…",
    roomLabel: 'Кімната',
    keeperBadge: 'Вартовий',
    unnamedSkillRoll: (skill) => `Навичка ${skill}`,
    spendLuckToPass: (points) => `Витратити ${points} удачі`,
    players: 'Гравці',
    leaveRoom: 'Покинути кімнату',
    composerLabel: 'Кидок',
    manualRoll: 'Інший кидок: за числом або кубиками',
    recentRolls: 'Останні кидки',
    composerSkillPlaceholder: 'Назва навички (напр. Спостережливість)',
    composerNotationPlaceholder: 'Запис (напр. 1d6+2)',
    secret: 'Таємно',
    rollSkillTab: 'Навичка',
    rollNotationTab: 'Кубики',
    send: 'Кинути',
    empty: 'Ще немає кидків.',
    promptFrom: (keeperName, skillLabel) => `${keeperName} просить ${skillLabel}`,
    promptBonus: (count) => `Бонусні кубики: ${count}`,
    promptPenalty: (count) => `Штрафні кубики: ${count}`,
    promptChoose: 'Обрати навичку',
    requestSent: (playerName, skillLabel) => `${playerName}: запит на «${skillLabel}» надіслано.`,
    playerAway: 'не в мережі',
    sheetPending: 'Чекаємо на слідчого цього гравця…',
    sheetAge: (age) => `${age} р.`,
    sheetSanLost: (lost, threshold) => `Втрачено Глузду за сесію: ${lost} · тривале божевілля від ${threshold}`,
    hintInvestigator: 'Оберіть персонажа, щоб приєднатися.',
    notationInvalid: 'Це не формула кубиків. Спробуйте 1d6+2 або 2d10.',
    secretOnce: 'лише наступний кидок',
    handoutNoneShown: 'Нічого не показано',
    resuming: (roomCode) => `Повертаємось до кімнати ${roomCode}…`,
    resumeGone: (roomCode) => `Кімнату ${roomCode} закрито. Створіть нову або приєднайтеся до іншої.`,
    resumeSeatLost: (roomCode) => `Ваше місце в кімнаті ${roomCode} вже зайняте. Приєднайтеся знову нижче.`,
    resumeCancel: 'Скасувати',
    myRooms: 'Мої кімнати',
    roomReturn: 'Повернутися',
    roomJoinAgain: 'Приєднатися знову',
    roomChecking: 'Перевіряємо…',
    roomUnreachable: 'Сервер столу ще не відповідає…',
    roomHere: (count, keeperHere) =>
      count === 0 ? 'Зараз там нікого' : `Зараз за столом: ${count}${keeperHere ? ', разом із Вартовим' : ', без Вартового'}`,
    roomEnded: 'Кімнату закрито',
    roomSeatLost: 'Цього дослідника вже взяв хтось інший',
    roomRemove: (roomCode) => `Прибрати кімнату ${roomCode} з моїх кімнат`,
    roomRemoveKeeper: 'Прибрати кімнату? Повернутися до неї Вартовим уже не вийде.',
    roomRemovePlayer: 'Прибрати кімнату? Доведеться приєднуватися знову, як новий гравець.',
    roomRemoveYes: 'Прибрати',
    roomRemoveNo: 'Залишити',
    reconnecting: "З'єднання втрачено — відновлюємо…",
    rollsShowAll: (count) => `Показати всі (${count})`,
    rollsShowFewer: 'Показати менше',
    dismiss: 'Приховати',
    requestRollHeading: 'Запросити кидок',
    requestRollTarget: 'Гравець',
    requestRollSkillPlaceholder: 'Назва навички',
    requestRollSend: 'Запросити',
    playAs: 'Грати за',
    chooseCharacter: '— Оберіть персонажа —',
    characterTaken: 'вже за столом',
    characterTakenNote: (name) => `${name} уже за цим столом. Оберіть іншого персонажа.`,
    noCharacters: 'Спершу створіть персонажа на вкладці «Персонажі», а потім приєднайтеся.',
    pickSkillPlaceholder: 'Обрати навичку…',
    skillsSearch: 'Пошук навички',
    skillsNoMatch: 'Нічого не знайдено.',
    drawerClose: 'Закрити',
    sanityOutcome: (loss, after) => (loss > 0 ? `Глузд −${loss} → ${after}` : `Глузд не втрачено · ${after}`),
    npcBuild: 'Будова',
    npcDamageBonus: 'Бонус шкоди',
    npcMove: 'Переміщення',
    npcSanLoss: 'Втрата глузду',
    npcSpells: 'Заклинання',
    npcOtherSpells: 'Інші заклинання',
    npcSpellCost: (mp, san) => {
      const uk = (dice: number | string) => String(dice).replace(/d/g, 'к');
      return san ? `${uk(mp)} ОМ · ${uk(san)} Глузду` : `${uk(mp)} ОМ`;
    },
    npcCast: 'Сотворити',
    npcNotEnoughMp: 'Замало очок магії',
    npcMpChosen: 'ОМ на вибір · Глузд',
    npcMpToSpend: 'Скільки ОМ',
    npcCastDamage: (mp, damage) => `Сотворити · ${mp} ОМ → ${damage} шкоди`,
    npcArtifact: 'Магічний предмет',
    npcAttack: 'Атака',
    npcDamage: 'Шкода',
    npcArmor: 'Броня',
    npcNotes: 'Нотатки',
    npcReset: 'Скинути',
    npcAdd: (one) => `Додати: ${one.toLowerCase()}`,
    npcRemove: 'Прибрати',
    npcRemoveConfirm: 'Ще раз — прибрати',
    music: 'Музика',
    musicPickTrack: 'Обрати трек…',
    musicLoading: 'Завантаження плейлиста…',
    musicLoadError: 'Не вдалося завантажити плейлист. Перевірте з\'єднання й увійдіть до кімнати знову.',
    musicTrackError: 'Цей трек тут не відтворюється — оберіть інший.',
    musicPlay: 'Грати',
    musicStop: 'Стоп',
    musicVolume: 'Гучність',
    musicMute: 'Вимкнути в мене',
    musicUnmute: 'Увімкнути',
    musicNothing: 'Нічого не грає',
    musicTapForSound: 'Торкніться, щоб увімкнути звук',
    musicPlaying: 'грає',
    musicStopped: 'зупинено',
    musicPlaylistLink: 'Плейлист на YouTube',
    musicAddPlaceholder: 'Вставте посилання на YouTube, щоб додати трек',
    musicAdd: 'Додати',
    musicAddBad: 'Це не схоже на посилання на відео YouTube.',
    musicAddUnavailable: 'YouTube не відтворить це відео тут (приватне, видалене або вимкнено вбудовування).',
    musicAddOffline: "Не вдалося зв'язатися з YouTube. Перевірте з'єднання.",
    musicAddFull: 'Список ваших треків заповнено. Спершу видаліть один.',
    musicOwnGroup: 'Мої треки',
    musicPlaylistGroup: 'Плейлист',
    musicRemove: 'Видалити з моїх треків',
    musicLevelNote: "Гучність запам'ятовується для кожного треку.",
    musicEmptyHint: 'Для цього столу ще немає музики. Вставте посилання на YouTube нижче, щоб додати трек.',
    scenarioLabel: 'Пригода',
    scenarioNone: 'Вільний стіл',
    joinEnterCode: 'Введіть код кімнати, щоб побачити персонажів цієї пригоди.',
    joinLookingUp: 'Шукаємо кімнату…',
    joinNoRoom: 'Кімнати з таким кодом немає. Перевірте його у Вартового.',
    inviteLink: 'Посилання-запрошення',
    inviteCopied: 'Посилання скопійовано',
    handoutsHeading: 'Роздаткові матеріали',
    handoutShownLabel: 'Матеріал',
    handoutShow: 'Показати гравцям',
    handoutHide: 'Сховати',
    handoutHideAll: 'Сховати все',
    handoutEnlarge: 'Збільшити',
    viewerZoomIn: 'Наблизити',
    viewerZoomOut: 'Віддалити',
    viewerFit: 'Вмістити на екран',
    handoutOnDisplay: 'Показано',
    handoutBelow: 'Матеріал показано нижче ↓',
    handoutAdd: 'Додати зображення',
    handoutRemove: 'Видалити',
    handoutTitleLabel: 'Назва зображення',
    handoutUploadNote:
      'Додані зображення зберігаються лише на цьому пристрої. Гравці отримують зображення тільки поки ви його показуєте — сховайте, і воно зникне з кімнати.',
    handoutUploadFailed: 'Не вдалося використати це зображення. Спробуйте JPEG, PNG або WebP.',
    handoutLibraryFull: 'Полицю зображень заповнено. Видаліть одне, щоб додати інше.',
  },
  scenarios: {
    haunting: 'Привиддя',
    'darkness-hill': 'Темрява під пагорбом',
  },
  handouts: {
    'cult-symbol': {
      title: 'Символ культу',
      alt: 'Око всередині трикутника, кути якого розгалужуються на гілчасті промені.',
    },
    basement: {
      title: 'Підвал',
      alt: 'Накреслений від руки план підвалу: одна велика кімната зі сходами та відгородженим кутом.',
    },
    'first-floor': {
      title: 'Перший поверх',
      alt: 'Накреслений від руки план першого поверху: ряд кімнат уздовж коридору, двоє сходів.',
    },
    'second-floor': {
      title: 'Другий поверх',
      alt: 'Накреслений від руки план другого поверху: три великі кімнати в ряд і сходи.',
    },
    'corbitt-dagger': {
      title: 'Ніж Корбіта',
      alt: 'Старий кинджал з довгим вузьким клинком і зігнутим руків’ям з рогу та кістки на світлому тлі.',
    },
  },
  npcs: {
    corbitt: {
      name: 'Волтер Корбіт',
      tagline: 'Лютий мертвяк',
      rolls: {
        fighting: 'Бій',
        dodge: 'Ухиляння',
        sleightOfHand: 'Вправність рук',
        intimidate: 'Залякування',
        cthulhuMythos: 'Міфи Ктулху',
        stealth: 'Непомітність',
        listen: 'Слух',
      },
      spells: 'Пригнічення (варіант), Захист плоті, Викликати / Зв’язати Просторового Блукача',
      artifact: 'Летючий ніж',
      notes: [
        'Накладає «Захист плоті», щойно хтось заходить у будинок, тож стежте за його очками магії: вони відновлюються по 1 за годину. Дослідники, що одразу кинуться до тіла, можуть заскочити його з витраченими очками.',
        'Броня береться із захисту: киньте її один раз, і кожне очко поглинає 1 пошкодження.',
        'Його брудні нігті можуть заразити. Після влучання жертва кидає на талан; у разі провалу наступного дня починається гарячка, і йдуть кидки на СТА, доки вона не мине або жертва не помре. Втрачена СТА не відновлюється.',
        'Він злий і терплячий: хоче розділити групу, насолоджується стражданнями дослідників і полює на знання про Міфи.',
      ],
    },
    winscott: {
      name: 'Джош Вінскотт',
      tagline: 'Той, кого треба врятувати',
      rolls: {
        brawl: 'Бій (рукопашний)',
        sanity: 'Глузд',
        dodge: 'Ухиляння',
        creditRating: 'Достаток',
        history: 'Історія',
        throwSkill: 'Кидання',
        libraryUse: 'Користування бібліотекою',
        climb: 'Лазіння',
        stealth: 'Непомітність',
        fastTalk: 'Обман',
        occult: 'Окультизм',
        persuade: 'Переконливість',
        psychology: 'Психологія',
        jump: 'Стрибок',
        english: 'Мова (англійська)',
        french: 'Мова (французька)',
      },
      notes: [
        'Коли його знаходять у печерах, він уже в повному божевіллі.',
      ],
    },
    degenerate: {
      name: 'Виродки',
      one: 'Виродок',
      tagline: 'Звироднілі люди',
      rolls: {
        brawl: 'Кулаки й пазурі',
        club: 'Дрючок',
        dodge: 'Ухиляння',
        theft: 'Крадіжка',
        climb: 'Лазіння',
        stealth: 'Непомітність',
        jump: 'Стрибок',
      },
      notes: [
        'Одна атака за раунд.',
        'Значення середні. Щоб зробити виродка іншим: СИЛ 3к6×5, СТА 2к6×5, РОЗ (1к6+1)×5, СПР 4к6×5, ІНТ 1к6×5, ВОЛ (2к6+2)×5.',
        'Кожен виродок у бою має свою картку: додавайте їх, коли з’являються, прибирайте, коли падають.',
      ],
    },
    ghast: {
      name: 'Ґасти',
      one: 'Ґаст',
      tagline: 'Мерзенний наглядач',
      rolls: {
        brawl: 'Пазурі, кулаки або укус',
        dodge: 'Ухиляння',
        stealth: 'Непомітність',
        listen: 'Слух',
      },
      notes: [
        'Дві атаки за раунд. Броні немає.',
        'Перемога над ґастом повертає дослідникам 1к8 очок глузду, загалом щонайбільше 8.',
        'Кожен ґаст у бою має свою картку: додавайте їх, коли з’являються, прибирайте, коли падають.',
      ],
    },
    serpentScientist: {
      name: 'С’сйа-Х’рісс',
      tagline: 'Змієлюд-учений',
      rolls: {
        brawl: 'Пазурі',
        knife: 'Ніж',
        bite: 'Укус',
        dodge: 'Ухиляння',
        intimidate: 'Залякування',
        biology: 'Наука (біологія)',
        chemistry: 'Наука (хімія)',
        stealth: 'Непомітність',
        spotHidden: 'Пошук прихованого',
        listen: 'Слух',
        english: 'Мова (англійська)',
      },
      spells: '«Гіпнозування жертви», «Космічна настоянка», «Наспів Тота», «Створення воріт»',
      spellDetails: {
        mindBlast: {
          name: '«Вибух розуму»',
          casting: 'Миттєво. Інші назви: «Прокляття знесилення», «Хвиля приреченості», «Безодня внутрішнього ока».',
          effect:
            'Ударна хвиля по свідомості цілі: протиставлений кидок ВОЛ. Якщо заклинач перемагає, ціль втрачає 5 Глузду й зазнає нападу тимчасового божевілля. Не діє на істот Міфів і на тих, хто вже збожеволів.',
        },
        cloudMemory: {
          name: '«Затуманена пам’ять»',
          casting: 'Миттєво. Людина, яку заклинач бачить.',
          effect:
            'Протиставлений кидок ВОЛ. Якщо заклинач перемагає, ціль забуває одну недавню подію або короткий проміжок часу. Дешеве й тихе: замести сліди, не дати здійняти тривогу, стерти свідка.',
        },
        dominate: {
          name: '«Домінування»',
          casting: 'Миттєво. Інші назви: «Наказ чарівника», «Наспів одержимості», «Згубний вплив».',
          effect:
            'Для конкретного наказу, а не лише приспаної пильності. Протиставлений кидок ВОЛ: якщо заклинач перемагає, ціль на один раунд підкоряється й виконує одну коротку дію. Сотворюючи щораунду знову, можна тримати її під владою кілька хвилин поспіль.',
        },
        shrivelling: {
          name: '«Руйнування»',
          casting:
            'Миттєво. Інші назви: «Висушування», «Смертельний подих в’янення», «Чорні слова». Заклинач сам вирішує, скільки ОМ вкласти; вартість у Глузді — у Книзі Вартового.',
          effect:
            'Удар чорної, висушувальної сили: 1 очко здоров’я шкоди за кожне витрачене ОМ. Це звичайна втрата очок здоров’я, тож досить сильний удар — серйозна рана; на відміну від «Висихання кінцівки», не забирає ні кінцівки, ні СТА.',
        },
      },
      notes: [
        'Одна атака за раунд.',
        'Укус отруйний: якщо жертва не здобуде екстремального успіху в кидку на СТА, вона зазнає ще 1к8 пошкоджень.',
        'Луска поглинає 1 пошкодження з кожного влучання.',
        'Очок здоров’я 20, як надруковано в книжці, хоча СТА і РОЗ дали б 11.',
      ],
    },
  },
};

export const TRANSLATIONS: Record<Locale, Translations> = { en, uk };
