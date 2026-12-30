/**
 * The worked example, written by hand.
 *
 * It is here so the page can be understood, and judged, before anyone pastes a
 * key: the same shape a real answer has, with the arithmetic checked by hand
 * and asserted in the tests. A circuit is used because every number in it can
 * be verified in one line.
 */

import { normaliseSolution } from './schema.js';

const RAW = {
  readable: true,
  note: {
    en: 'A worked example, written by hand so the page can be seen without a key.',
    ar: 'مثال محلول كُتب يدوياً لتُرى الصفحة قبل إدخال المفتاح.'
  },
  problem: {
    en: 'A battery of $12\\,\\mathrm{V}$ with negligible internal resistance feeds two resistors in parallel, $R_1 = 4.0\\,\\Omega$ and $R_2 = 6.0\\,\\Omega$. Find the equivalent resistance, the current through each resistor, and the total power delivered by the battery.',
    ar: 'بطارية جهدها $12\\,\\mathrm{V}$ ومقاومتها الداخلية مهملة، تتصل بمقاومتين على التوازي: $R_1 = 4.0\\,\\Omega$ و$R_2 = 6.0\\,\\Omega$. أوجد المقاومة المكافئة، وشدة التيار في كل مقاومة، والقدرة الكلية التي تسلّمها البطارية.'
  },
  concept: {
    en: 'Parallel resistors, Kirchhoff current law, electrical power',
    ar: 'المقاومات على التوازي، قانون كيرشوف للتيار، القدرة الكهربائية'
  },
  given: [
    { quantity: { en: 'Battery voltage', ar: 'جهد البطارية' }, symbol: 'V', value: '12', unit: 'V' },
    { quantity: { en: 'First resistor', ar: 'المقاومة الأولى' }, symbol: 'R_1', value: '4.0', unit: 'ohm' },
    { quantity: { en: 'Second resistor', ar: 'المقاومة الثانية' }, symbol: 'R_2', value: '6.0', unit: 'ohm' },
    { quantity: { en: 'Internal resistance', ar: 'المقاومة الداخلية' }, symbol: 'r', value: '0', unit: 'ohm' }
  ],
  steps: [
    {
      title: { en: 'Equivalent resistance', ar: 'المقاومة المكافئة' },
      work: {
        en: 'For resistors in parallel the reciprocals add:\n\n$$\\frac{1}{R_{eq}} = \\frac{1}{R_1} + \\frac{1}{R_2} = \\frac{1}{4.0} + \\frac{1}{6.0} = 0.250 + 0.167 = 0.4167\\,\\mathrm{S}$$\n\n$$R_{eq} = \\frac{1}{0.4167} = 2.4\\,\\Omega$$',
        ar: 'في حالة التوازي تُجمع مقلوبات المقاومات:\n\n$$\\frac{1}{R_{eq}} = \\frac{1}{R_1} + \\frac{1}{R_2} = \\frac{1}{4.0} + \\frac{1}{6.0} = 0.250 + 0.167 = 0.4167\\,\\mathrm{S}$$\n\n$$R_{eq} = \\frac{1}{0.4167} = 2.4\\,\\Omega$$'
      },
      why: {
        en: 'Both resistors are connected across the same two nodes, so they are in parallel and share the same voltage. The equivalent resistance must come out smaller than the smallest branch, and $2.4\\,\\Omega < 4.0\\,\\Omega$, which is the first sign the arithmetic is right.',
        ar: 'المقاومتان متصلتان بين العقدتين نفسيهما، فهما على التوازي وتشتركان في فرق الجهد نفسه. ويجب أن تكون المقاومة المكافئة أصغر من أصغر فرع، و$2.4\\,\\Omega < 4.0\\,\\Omega$، وهذه أول إشارة إلى صحة الحساب.'
      }
    },
    {
      title: { en: 'Current in each branch', ar: 'التيار في كل فرع' },
      work: {
        en: 'Each resistor sees the full battery voltage:\n\n$$I_1 = \\frac{V}{R_1} = \\frac{12}{4.0} = 3.0\\,\\mathrm{A}$$\n\n$$I_2 = \\frac{V}{R_2} = \\frac{12}{6.0} = 2.0\\,\\mathrm{A}$$',
        ar: 'كل مقاومة ترى جهد البطارية كاملاً:\n\n$$I_1 = \\frac{V}{R_1} = \\frac{12}{4.0} = 3.0\\,\\mathrm{A}$$\n\n$$I_2 = \\frac{V}{R_2} = \\frac{12}{6.0} = 2.0\\,\\mathrm{A}$$'
      },
      why: {
        en: 'Ohm law applies to each branch on its own because the voltage across it is known independently of the other branch. The smaller resistance takes the larger current, as it must.',
        ar: 'ينطبق قانون أوم على كل فرع على حدة لأن فرق الجهد عليه معلوم بمعزل عن الفرع الآخر. والمقاومة الأصغر تأخذ التيار الأكبر، وهذا ما يجب أن يحدث.'
      }
    },
    {
      title: { en: 'Total current from the battery', ar: 'التيار الكلي من البطارية' },
      work: {
        en: 'Kirchhoff current law at the node where the branches meet:\n\n$$I = I_1 + I_2 = 3.0 + 2.0 = 5.0\\,\\mathrm{A}$$\n\nCheck against the equivalent resistance:\n\n$$I = \\frac{V}{R_{eq}} = \\frac{12}{2.4} = 5.0\\,\\mathrm{A}$$',
        ar: 'قانون كيرشوف للتيار عند العقدة التي تلتقي فيها الفروع:\n\n$$I = I_1 + I_2 = 3.0 + 2.0 = 5.0\\,\\mathrm{A}$$\n\nوالتحقق بالمقاومة المكافئة:\n\n$$I = \\frac{V}{R_{eq}} = \\frac{12}{2.4} = 5.0\\,\\mathrm{A}$$'
      },
      why: {
        en: 'The two routes agree, which is what makes the equivalent resistance more than a formula: the same current leaves the battery whether you add the branches or use the single resistance that replaces them.',
        ar: 'الطريقان يتفقان، وهذا ما يجعل المقاومة المكافئة أكثر من صيغة: التيار نفسه يخرج من البطارية سواء جمعت الفروع أو استخدمت المقاومة الواحدة التي تحل محلها.'
      }
    },
    {
      title: { en: 'Power delivered', ar: 'القدرة المسلَّمة' },
      work: {
        en: '$$P = V\\,I = 12 \\times 5.0 = 60\\,\\mathrm{W}$$\n\nBranch by branch:\n\n$$P_1 = V I_1 = 12 \\times 3.0 = 36\\,\\mathrm{W}, \\qquad P_2 = V I_2 = 12 \\times 2.0 = 24\\,\\mathrm{W}$$\n\n$$P_1 + P_2 = 60\\,\\mathrm{W}$$',
        ar: '$$P = V\\,I = 12 \\times 5.0 = 60\\,\\mathrm{W}$$\n\nفرعاً فرعاً:\n\n$$P_1 = V I_1 = 12 \\times 3.0 = 36\\,\\mathrm{W}, \\qquad P_2 = V I_2 = 12 \\times 2.0 = 24\\,\\mathrm{W}$$\n\n$$P_1 + P_2 = 60\\,\\mathrm{W}$$'
      },
      why: {
        en: 'Power is conserved: what the battery delivers is what the resistors dissipate, and the two branch powers add to the total. That is a second independent check on the currents.',
        ar: 'القدرة محفوظة: ما تسلّمه البطارية هو ما تبدده المقاومات، ومجموع قدرتي الفرعين يساوي القدرة الكلية. وهذا تحقق ثانٍ مستقل من التيارات.'
      }
    }
  ],
  answer: {
    en: 'The equivalent resistance is $2.4\\,\\Omega$. The $4.0\\,\\Omega$ branch carries $3.0\\,\\mathrm{A}$ and the $6.0\\,\\Omega$ branch carries $2.0\\,\\mathrm{A}$, so the battery supplies $5.0\\,\\mathrm{A}$ and delivers $60\\,\\mathrm{W}$.\n\n$$R_{eq} = 2.4\\,\\Omega, \\qquad I_1 = 3.0\\,\\mathrm{A}, \\qquad I_2 = 2.0\\,\\mathrm{A}, \\qquad P = 60\\,\\mathrm{W}$$',
    ar: 'المقاومة المكافئة $2.4\\,\\Omega$. ويحمل فرع $4.0\\,\\Omega$ تياراً $3.0\\,\\mathrm{A}$ وفرع $6.0\\,\\Omega$ تياراً $2.0\\,\\mathrm{A}$، فتسلّم البطارية $5.0\\,\\mathrm{A}$ وقدرة $60\\,\\mathrm{W}$.\n\n$$R_{eq} = 2.4\\,\\Omega, \\qquad I_1 = 3.0\\,\\mathrm{A}, \\qquad I_2 = 2.0\\,\\mathrm{A}, \\qquad P = 60\\,\\mathrm{W}$$'
  },
  checks: {
    en: 'Units: ohms for resistance, amperes for current, watts for power, and every substitution carries them. Order of magnitude: about 5 A from a 12 V battery through a few ohms is what a lab bench sees. Limiting case: let $R_2 \\to \\infty$ and the parallel pair becomes $R_1$ alone, so $R_{eq} \\to 4.0\\,\\Omega$ and $I \\to 3.0\\,\\mathrm{A}$, which is what the formulas give.',
    ar: 'الوحدات: الأوم للمقاومة، والأمبير للتيار، والواط للقدرة، وكل تعويض يحمل وحدته. رتبة المقدار: نحو 5 أمبير من بطارية 12 فولت عبر بضعة أوم هو ما يُرى على طاولة مختبر. الحالة الحدية: إذا جعلنا $R_2 \\to \\infty$ صار التوازي مساوياً لـ$R_1$ وحده، فيؤول $R_{eq}$ إلى $4.0\\,\\Omega$ و$I$ إلى $3.0\\,\\mathrm{A}$، وهو ما تعطيه الصيغ.'
  },
  assumptions: {
    en: 'The battery is ideal (no internal resistance), the connecting wires have no resistance, the resistors do not drift with temperature, and the circuit is at steady state, so no capacitor or inductor is charging.',
    ar: 'البطارية مثالية (بلا مقاومة داخلية)، وأسلاك التوصيل بلا مقاومة، والمقاومات لا تتغير بتغير الحرارة، والدائرة في حالة مستقرة، فلا مكثف ولا ملف في طور الشحن.'
  },
  practice: [
    {
      question: {
        en: 'Two resistors, $8.0\\,\\Omega$ and $24\\,\\Omega$, are in parallel across a $6.0\\,\\mathrm{V}$ supply. Find the equivalent resistance, the current in each branch and the total current.',
        ar: 'مقاومتان $8.0\\,\\Omega$ و$24\\,\\Omega$ على التوازي عبر مصدر $6.0\\,\\mathrm{V}$. أوجد المقاومة المكافئة، والتيار في كل فرع، والتيار الكلي.'
      },
      hint: {
        en: 'Same method as the worked example: reciprocals for the equivalent, Ohm per branch for the currents.',
        ar: 'الطريقة نفسها: المقلوبات للمقاومة المكافئة، وقانون أوم لكل فرع للتيارات.'
      },
      answer: {
        en: '$1/R_{eq} = 1/8 + 1/24 = 0.1667\\,\\mathrm{S}$, so $R_{eq} = 6.0\\,\\Omega$. Then $I_1 = 6.0/8.0 = 0.75\\,\\mathrm{A}$, $I_2 = 6.0/24 = 0.25\\,\\mathrm{A}$, and $I = 1.0\\,\\mathrm{A}$, which also equals $6.0/6.0$.',
        ar: '$1/R_{eq} = 1/8 + 1/24 = 0.1667\\,\\mathrm{S}$، إذن $R_{eq} = 6.0\\,\\Omega$. ثم $I_1 = 6.0/8.0 = 0.75\\,\\mathrm{A}$ و$I_2 = 6.0/24 = 0.25\\,\\mathrm{A}$ و$I = 1.0\\,\\mathrm{A}$، وهو أيضاً $6.0/6.0$.'
      },
      concept: { en: 'Two branches in parallel', ar: 'فرعان على التوازي' }
    },
    {
      question: {
        en: 'Three resistors, $10\\,\\Omega$, $15\\,\\Omega$ and $30\\,\\Omega$, are in parallel across $30\\,\\mathrm{V}$. Find the equivalent resistance and the current in each branch.',
        ar: 'ثلاث مقاومات $10\\,\\Omega$ و$15\\,\\Omega$ و$30\\,\\Omega$ على التوازي عبر $30\\,\\mathrm{V}$. أوجد المقاومة المكافئة والتيار في كل فرع.'
      },
      hint: {
        en: 'With three branches, add three reciprocals. A common denominator of 30 makes the arithmetic one line.',
        ar: 'مع ثلاثة فروع اجمع ثلاثة مقلوبات. مقام مشترك مقداره 30 يجعل الحساب سطراً واحداً.'
      },
      answer: {
        en: '$1/R_{eq} = 1/10 + 1/15 + 1/30 = 3/30 + 2/30 + 1/30 = 6/30\\,\\mathrm{S}$, so $R_{eq} = 5.0\\,\\Omega$. Currents: $3.0\\,\\mathrm{A}$, $2.0\\,\\mathrm{A}$ and $1.0\\,\\mathrm{A}$, total $6.0\\,\\mathrm{A} = 30/5.0$.',
        ar: '$1/R_{eq} = 1/10 + 1/15 + 1/30 = 3/30 + 2/30 + 1/30 = 6/30\\,\\mathrm{S}$، إذن $R_{eq} = 5.0\\,\\Omega$. والتيارات: $3.0\\,\\mathrm{A}$ و$2.0\\,\\mathrm{A}$ و$1.0\\,\\mathrm{A}$، ومجموعها $6.0\\,\\mathrm{A} = 30/5.0$.'
      },
      concept: { en: 'Three branches in parallel', ar: 'ثلاثة فروع على التوازي' }
    },
    {
      question: {
        en: 'A $4.0\\,\\Omega$ and a $6.0\\,\\Omega$ resistor in parallel are placed in series with a $2.0\\,\\Omega$ resistor across $24\\,\\mathrm{V}$. Find the total current and the current in each parallel branch.',
        ar: 'مقاومتان $4.0\\,\\Omega$ و$6.0\\,\\Omega$ على التوازي موصولتان على التسلسل مع مقاومة $2.0\\,\\Omega$ عبر $24\\,\\mathrm{V}$. أوجد التيار الكلي والتيار في كل فرع من فرعي التوازي.'
      },
      hint: {
        en: 'Reduce the parallel pair first, add the series resistor, then work back outwards.',
        ar: 'اختصر التوازي أولاً، ثم أضف مقاومة التسلسل، ثم ارجع للخارج.'
      },
      answer: {
        en: 'The pair gives $2.4\\,\\Omega$, so $R_{total} = 2.0 + 2.4 = 4.4\\,\\Omega$ and $I = 24/4.4 = 5.45\\,\\mathrm{A}$. The pair drops $5.45 \\times 2.4 = 13.1\\,\\mathrm{V}$, so the branches take $13.1/4.0 = 3.27\\,\\mathrm{A}$ and $13.1/6.0 = 2.18\\,\\mathrm{A}$, which add to $5.45\\,\\mathrm{A}$.',
        ar: 'التوازي يعطي $2.4\\,\\Omega$، إذن $R_{total} = 2.0 + 2.4 = 4.4\\,\\Omega$ و$I = 24/4.4 = 5.45\\,\\mathrm{A}$. ويهبط على التوازي $5.45 \\times 2.4 = 13.1\\,\\mathrm{V}$، فيأخذ الفرعان $13.1/4.0 = 3.27\\,\\mathrm{A}$ و$13.1/6.0 = 2.18\\,\\mathrm{A}$، ومجموعهما $5.45\\,\\mathrm{A}$.'
      },
      concept: { en: 'Parallel pair in series with a resistor', ar: 'توازٍ على التسلسل مع مقاومة' }
    }
  ]
};

export const SAMPLE_SOLUTION = normaliseSolution(RAW);
export const SAMPLE_PROBLEM = {
  en: 'A 12 V battery feeds 4.0 ohm and 6.0 ohm in parallel.',
  ar: 'بطارية 12 فولت تغذي 4.0 أوم و6.0 أوم على التوازي.'
};
