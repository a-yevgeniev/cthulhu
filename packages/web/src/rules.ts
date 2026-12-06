import type { SkillRollResult } from 'coc7-engine';
import type { Locale } from './i18n/translations';

/**
 * The quick rules for new players, one version per language. The Ukrainian is an adaptation, not
 * a line-by-line translation, so the two are kept as whole texts rather than as paired strings.
 * Written for this app — no rulebook wording (see the Legal note in CLAUDE.md). The numbers follow
 * the engine's own interpretations (skill.ts / sanity.ts): 01 always crits, 100 always fumbles,
 * 96–99 fumbles only below skill 50, indefinite insanity at ⅕ of the session's starting SAN.
 *
 * `**text**` marks bold inside a line.
 */
export type RulesBlock =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | {
      kind: 'levels';
      rows: { level: SkillRollResult['level']; label: string; need: string }[];
    };

export interface RulesSection {
  heading: string;
  blocks: RulesBlock[];
}

const EN: RulesSection[] = [
  {
    heading: '1. The core roll',
    blocks: [
      {
        kind: 'list',
        items: [
          'Roll **d100**: two ten-sided dice, one for tens and one for units. `00` + `0` = **100**.',
          'If the result is **equal to or under** your skill or characteristic, you succeed.',
        ],
      },
    ],
  },
  {
    heading: '2. Success levels',
    blocks: [
      {
        kind: 'levels',
        rows: [
          { level: 'critical', label: 'Critical', need: '01' },
          { level: 'extreme', label: 'Extreme', need: '≤ ⅕ of skill' },
          { level: 'hard', label: 'Hard', need: '≤ ½ of skill' },
          { level: 'regular', label: 'Regular', need: '≤ skill' },
          { level: 'failure', label: 'Failure', need: 'over skill' },
          {
            level: 'fumble',
            label: 'Fumble',
            need: '100, or 96–100 if skill is below 50',
          },
        ],
      },
      { kind: 'p', text: "**Our table's house rules:**" },
      {
        kind: 'list',
        items: [
          '**01 is always a Critical**, even with skill 0.',
          '**100 is always a Fumble.**',
          'The **96–99 fumble band applies only to skills below 50.**',
        ],
      },
      {
        kind: 'p',
        text: 'Example, skill 60: Hard 30, Extreme 12. Rolling 97 is just a Failure, not a Fumble.',
      },
    ],
  },
  {
    heading: '3. Difficulty',
    blocks: [
      {
        kind: 'list',
        items: [
          'Most rolls are **Regular** difficulty: roll ≤ skill.',
          'The Keeper may require a **Hard** success (≤ ½) or an **Extreme** success (≤ ⅕).',
        ],
      },
    ],
  },
  {
    heading: '4. Bonus and penalty dice',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Bonus die:** roll one extra tens die and keep the **best** total.',
          '**Penalty die:** roll one extra tens die and keep the **worst** total.',
          'There is only one units die, and every tens die pairs with it.',
          'You can have at most **3** either way. One bonus die and one penalty die cancel out.',
          'Compare full totals, not tens digits. `00` + `0` is **100**, the worst result, not 0.',
        ],
      },
    ],
  },
  {
    heading: '5. Pushing a roll',
    blocks: [
      {
        kind: 'list',
        items: [
          'After a failure, you may re-roll **once**, but only if you describe doing something **differently**.',
          'If the pushed roll also fails, something **serious** happens, and the Keeper decides what.',
          'You **cannot push** combat or Sanity rolls.',
        ],
      },
    ],
  },
  {
    heading: '6. Luck',
    blocks: [
      {
        kind: 'list',
        items: [
          'After a roll, spend Luck points **1 for 1** to lower the result (roll 47 with skill 40: spend 7 Luck to succeed).',
          'Spent Luck is gone.',
          'You **cannot spend Luck** on pushed rolls, Sanity rolls, or Luck rolls.',
        ],
      },
    ],
  },
  {
    heading: '7. Opposed rolls',
    blocks: [
      {
        kind: 'list',
        items: [
          'Both sides roll. The **higher success level** wins.',
          'If both get the same level, the **higher skill** wins.',
        ],
      },
    ],
  },
  {
    heading: '8. Combat in brief',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Order:** highest DEX acts first.',
          '**When attacked**, choose one. **Fight back:** your Fighting skill against theirs. **Dodge:** your Dodge skill against their attack.',
          "**Damage:** the weapon's dice plus your **Damage Bonus** (melee and thrown weapons).",
          '**Major wound:** losing **half your max HP or more in one hit**. Expect to fall and need first aid.',
          '**0 HP:** unconscious. At 0 HP with a major wound, you are dying.',
        ],
      },
    ],
  },
  {
    heading: '9. Sanity',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Sanity check:** roll d100 ≤ your **current SAN**.',
          'Losses are written as **success/failure**: `1/1d6` means lose 1 on a success, or 1d6 on a failure.',
          '**Lose 5+ in one check:** the Keeper may call for an INT roll. If it succeeds, you grasp the horror and suffer **temporary insanity**.',
          '**Lose ⅕ of the SAN you started the session with**, within that session: **indefinite insanity**.',
        ],
      },
    ],
  },
  {
    heading: '10. Improvement',
    blocks: [
      {
        kind: 'list',
        items: [
          'When you **succeed** with a skill during play, tick its box.',
          'At the end of the scenario, roll d100 for each ticked skill. If you roll **over** the skill (or 96+), add **1d10** to it.',
        ],
      },
    ],
  },
];

const UK: RulesSection[] = [
  {
    heading: '1. Основний кидок',
    blocks: [
      {
        kind: 'list',
        items: [
          'Киньте **1к100**: два десятигранники, один для десятків, другий для одиниць. `00` + `0` = **100**.',
          'Якщо результат **не більший** за навичку чи характеристику, це успіх.',
        ],
      },
    ],
  },
  {
    heading: '2. Рівні успіху',
    blocks: [
      {
        kind: 'levels',
        rows: [
          { level: 'critical', label: 'Критичний успіх', need: '01' },
          {
            level: 'extreme',
            label: 'Екстремальний успіх',
            need: '≤ ⅕ навички',
          },
          { level: 'hard', label: 'Високий успіх', need: '≤ ½ навички' },
          { level: 'regular', label: 'Успіх', need: '≤ навички' },
          { level: 'failure', label: 'Провал', need: 'більше за навичку' },
          {
            level: 'fumble',
            label: 'Фумбл',
            need: '100, або 96–100, якщо навичка нижча за 50',
          },
        ],
      },
      { kind: 'p', text: '**Правила нашого столу:**' },
      {
        kind: 'list',
        items: [
          '**01 завжди дає Критичний успіх**, навіть із навичкою 0.',
          '**100 завжди дає Фумбл.**',
          '**Діапазон 96–99 є Фумблом лише для навичок нижче 50.**',
        ],
      },
      {
        kind: 'p',
        text: 'Приклад, навичка 60: Висока складність 30, Екстремальна 12. Викинули 97: це звичайний Провал, а не Фумбл.',
      },
    ],
  },
  {
    heading: '3. Складність',
    blocks: [
      {
        kind: 'list',
        items: [
          'Зазвичай складність **Звичайна**: викиньте не більше за навичку.',
          'Хранитель може вимагати **Високу** складність (≤ ½) або **Екстремальну** (≤ ⅕).',
        ],
      },
    ],
  },
  {
    heading: '4. Бонусні та штрафні кубики',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Бонусний кубик:** киньте ще один кубик десятків і візьміть **кращий** результат.',
          '**Штрафний кубик:** киньте ще один кубик десятків і візьміть **гірший** результат.',
          'Кубик одиниць один, і кожен кубик десятків рахують разом із ним.',
          'Максимум **3** кубики в будь-який бік. Один бонусний і один штрафний взаємно скасовуються.',
          'Порівнюйте цілі результати, а не самі десятки. `00` + `0` дорівнює **100**, тобто найгіршому результату, а не 0.',
        ],
      },
    ],
  },
  {
    heading: '5. Форсований кидок',
    blocks: [
      {
        kind: 'list',
        items: [
          'Після провалу можна перекинути **один раз**, якщо ви описуєте, що робите **інакше**.',
          'Якщо й форсований кидок провалився, настають **серйозні наслідки**, які обирає Хранитель.',
          '**Не можна форсувати** кидки в бою та Перевірки глузду.',
        ],
      },
    ],
  },
  {
    heading: '6. Талан',
    blocks: [
      {
        kind: 'list',
        items: [
          'Після кидка можна витратити Талан **1 за 1**, щоб зменшити результат (навичка 40, викинули 47: витратьте 7 Талану, і маєте успіх).',
          'Витрачений Талан не повертається.',
          '**Не можна витрачати Талан** на форсовані кидки, Перевірки глузду та кидки Талану.',
        ],
      },
    ],
  },
  {
    heading: '7. Протиставлені перевірки',
    blocks: [
      {
        kind: 'list',
        items: [
          'Кидають обидві сторони. Перемагає **вищий рівень успіху**.',
          'Якщо рівні однакові, перемагає той, у кого **вища навичка**.',
        ],
      },
    ],
  },
  {
    heading: '8. Бій коротко',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Порядок ходів:** першим діє персонаж із найвищою СПР.',
          '**Коли вас атакують**, оберіть одне. **Дати відсіч:** ваша навичка Бою проти навички Бою нападника. **Ухилитися:** ваше Ухиляння проти атаки.',
          '**Шкода:** кубики зброї плюс ваш **Бонус шкоди** (для ближнього бою та метальної зброї).',
          '**Тяжка рана:** втрата **половини максимальних ОЗ чи більше за один удар**. Ви, найпевніше, впадете, і вам знадобиться перша допомога.',
          '**0 ОЗ:** ви непритомні. 0 ОЗ разом із тяжкою раною означає, що ви помираєте.',
        ],
      },
    ],
  },
  {
    heading: '9. Глузд',
    blocks: [
      {
        kind: 'list',
        items: [
          '**Перевірка глузду:** киньте 1к100 і отримайте не більше за **поточний Глузд**.',
          'Втрати записують як **успіх/провал**: `1/1к6` означає, що при успіху ви втрачаєте 1, а при провалі 1к6.',
          '**Втратили 5+ за одну перевірку:** Хранитель може попросити кидок ІНТ. Якщо він успішний, ви усвідомлюєте жах і отримуєте **тимчасове божевілля**.',
          '**Втратили ⅕ Глузду, з яким почали сесію**, протягом цієї сесії: **тривале божевілля**.',
        ],
      },
    ],
  },
  {
    heading: '10. Розвиток',
    blocks: [
      {
        kind: 'list',
        items: [
          'Коли під час гри навичка спрацювала **успішно**, позначте її.',
          'Наприкінці сценарію киньте 1к100 для кожної позначеної навички. Якщо викинули **більше** за навичку (або 96+), додайте до неї **1к10**.',
        ],
      },
    ],
  },
];

export const RULES: Record<Locale, RulesSection[]> = { en: EN, uk: UK };
