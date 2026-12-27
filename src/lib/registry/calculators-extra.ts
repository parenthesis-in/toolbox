import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Calculators, part B (Phase 1, 4 tools):
 * Compound Interest Calculator, Age Calculator, BMI Calculator, Salary Calculator.
 */
export const calculatorExtraTools: ToolEntry[] = [
  {
    slug: 'compound-interest-calculator',
    name: 'Compound Interest Calculator',
    category: 'calculators',
    title: buildToolTitle('Compound Interest Calculator', 'calculators'),
    description:
      'Free compound interest calculator with yearly, half-yearly, quarterly or monthly compounding, monthly SIP contributions and a year-by-year growth table.',
    nameHi: 'चक्रवृद्धि ब्याज कैलकुलेटर',
    descriptionHi: 'वार्षिक, अर्धवार्षिक, त्रैमासिक या मासिक चक्रवृद्धि, मासिक SIP योगदान और साल-दर-साल वृद्धि तालिका के साथ मुफ़्त चक्रवृद्धि ब्याज कैलकुलेटर।',
    keywords: [
      'compound interest calculator',
      'compound interest formula',
      'sip maturity calculator',
      'effective annual yield',
      'compound interest with monthly contributions',
      'investment growth calculator',
    ],
    primaryKeyword: 'compound interest calculator',
    intro:
      'This compound interest calculator projects how a lump sum and optional monthly contributions grow over time, using yearly, half-yearly, quarterly or monthly compounding. Enter a principal, an annual rate and a period in years to see the maturity value, total interest, total invested and effective annual yield, plus a year-by-year growth table.',
    about: [
      'Compounding lets a fixed rate snowball: interest is added to the balance, and the next round of interest is calculated on the larger amount. At 8% compounded yearly, ₹1,00,000 becomes ₹2,15,892 in ten years, earning ₹1,15,892. Quarterly compounding lifts the same principal to ₹2,20,804 and monthly compounding to ₹2,21,964, because interest starts earning interest sooner.',
      'For a lump sum the calculator follows the textbook formula A = P(1 + r/n)^(nt), where P is the principal, r the annual rate, n the periods per year and t the years. To handle monthly contributions it converts the nominal rate into an equivalent monthly rate, m = (1 + r/(100n))^(n/12) − 1, and steps through the months one by one. Each contribution is added at month end, so it earns only from the next month, like a recurring deposit instalment.',
      'Effective annual yield shows what a nominal rate is really worth after compounding: 8% compounded quarterly yields 8.24% a year, and monthly compounding yields 8.30%. Compare that with yields quoted on fixed deposits or debt funds before choosing where to save. The projection assumes the rate never changes and leaves out tax and inflation, so treat it as an illustration rather than a promise.',
    ],
    features: [
      'Lump-sum and monthly contribution modes in one projection',
      'Yearly, half-yearly, quarterly or monthly compounding',
      'Decimal periods such as 2.5 years or 18 months',
      'Effective annual yield for comparing nominal rates',
      'Year-by-year table of balance and cumulative interest',
      'Formula note beside the results; no sign-up or upload',
    ],
    howTo: [
      'Enter the principal amount you are investing today in rupees.',
      'Type the nominal annual rate and the period in years; decimals are accepted.',
      'Pick how often interest compounds — yearly, half-yearly, quarterly or monthly.',
      'Add a monthly contribution if you invest regularly, or leave it at 0 for a lump sum.',
      'Read the maturity value, interest, total invested and yield, then check the growth table.',
    ],
    faq: [
      {
        q: 'How is compound interest calculated for a lump sum?',
        a: 'It applies A = P(1 + r/n)^(nt), where P is the principal, r the annual rate, n the periods per year and t the years. Stepping month by month at the equivalent rate gives the same figure.',
      },
      {
        q: 'How do monthly contributions affect the final value?',
        a: 'Each contribution is added at month end, so it earns interest from the following month onward. A ₹1,000 monthly contribution at 12% compounded monthly for a year grows to about ₹12,683, including roughly ₹683 interest.',
      },
      {
        q: 'What is the difference between nominal rate and effective annual yield?',
        a: 'The nominal rate is the advertised annual rate; effective annual yield shows the actual growth over a year once compounding is included. 8% compounded quarterly, for example, gives an effective annual yield of about 8.24%.',
      },
      {
        q: 'Which compounding frequency should I choose?',
        a: 'Use the frequency stated in your product’s terms. Bank fixed deposits in India usually compound quarterly, recurring deposits and provident fund often monthly, and some bonds half-yearly or yearly.',
      },
      {
        q: 'How does the year-by-year table calculate interest?',
        a: 'Each row shows the year-end balance and cumulative interest — the balance minus everything invested so far. If the period ends mid-year, a final row shows the value at that decimal point.',
      },
      {
        q: 'Does the calculator account for tax or inflation?',
        a: 'No. Interest is shown before tax and the maturity value is not adjusted for inflation. Fixed deposit interest is taxed at your slab rate, so the real post-tax return will be lower.',
      },
      {
        q: 'Does the projection load smoothly without a network connection?',
        a: 'Yes. The calculator is a static page that runs offline once installed or visited, and the numbers you type stay inside your browser tab. No account is needed after the first load.',
      },
    ],
    related: ['emi-calculator', 'salary-calculator', 'percentage-calculator', 'gst-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    category: 'calculators',
    title: buildToolTitle('Age Calculator', 'calculators'),
    description:
      'Free age calculator that finds your exact age in years, months and days on any date, with total days, birth weekday and a next-birthday countdown.',
    nameHi: 'आयु कैलकुलेटर',
    descriptionHi: 'मुफ़्त आयु कैलकुलेटर जो किसी भी तारीख़ पर आपकी सटीक उम्र साल, महीने और दिनों में निकालता है, साथ में कुल दिन, जन्म का वार और अगले जन्मदिन की उलटी गिनती।',
    keywords: [
      'age calculator',
      'date of birth calculator',
      'calculate age in years months days',
      'birthday countdown',
      'age as on date',
      'chronological age calculator',
    ],
    primaryKeyword: 'age calculator',
    intro:
      'Use this age calculator to find an exact age in years, months and days for any date of birth and any reference date. It also shows total months, weeks, days and hours, the weekday you were born on, and a countdown to your next birthday. All date arithmetic runs inside the page, so personal dates stay private.',
    about: [
      'Most people know their age in whole years, but forms, scholarships, exams and visa applications often ask for it in years, months and days as on a cut-off date. This tool accepts any past or future “age as on” date and returns the full breakdown, which helps when an upper age limit comes down to a few weeks.',
      'The calculation counts complete calendar months from your birth date, then counts leftover days. Because month lengths vary, it clamps to the end of shorter months: a 31 January arrival completes one month on 28 February, or 29 February in a leap year, and is one year, one month and one day old on 1 March 2001. A 29 February birthday falls on 28 February in non-leap years, so someone born on 29 February 2000 turns 25 on 28 February 2025. The countdown follows the same rule and shows “Today!” on the birthday itself.',
      'Dates are processed as UTC midnights parsed from the year, month and day parts, so no timezone offset or daylight-saving switch can move a birthday by a day. Total weeks are whole weeks, total months are completed calendar months, and total hours are total days multiplied by 24. For official eligibility, confirm the cut-off date and any age relaxation in the notification itself.',
    ],
    features: [
      'Exact age in years, months and days on any chosen date',
      'Totals for months, whole weeks, days and approximate hours',
      'Weekday of birth plus a next-birthday countdown',
      'Handles month-end dates, leap years and 29 February birthdays',
      'UTC date maths that never shifts by a day across time zones',
      'Works with past or future cut-off dates for exam eligibility',
    ],
    howTo: [
      'Pick or type your date of birth in the first field.',
      'Leave “Age as on” at today, or set the cut-off date you need.',
      'Read your age in years, months and days in the summary line.',
      'Check the totals for months, weeks, days and hours, and your birth weekday.',
      'Look at the next-birthday card for the weekday and days remaining.',
    ],
    faq: [
      {
        q: 'How does this age calculator handle different month lengths?',
        a: 'It counts whole calendar months from your birth date and clamps to the last day of shorter months. Born on 31 January, you are one month old on 28 February (or 29 February in a leap year).',
      },
      {
        q: 'When does someone born on 29 February celebrate their birthday?',
        a: 'In non-leap years this tool treats 28 February as the birthday. Someone born on 29 February 2000 is shown as exactly 25 years old on 28 February 2025, and the countdown reaches zero that day.',
      },
      {
        q: 'Can I calculate age as on a future date?',
        a: 'Yes. The “age as on” field accepts past and future dates, which helps when checking an upper age limit for a future exam cut-off. The birth date cannot be later than that date.',
      },
      {
        q: 'Why do total weeks and total months not multiply out exactly?',
        a: 'Total weeks count whole weeks from the total day count, while total months count completed calendar months. Each is derived independently from the calendar dates, so a simple weeks-to-months conversion will not match.',
      },
      {
        q: 'Is my date of birth sent anywhere when I use this page?',
        a: 'No. The date fields are read by JavaScript in your own browser and the arithmetic happens locally. Nothing is transmitted, stored or logged, and the page keeps working offline after one visit.',
      },
      {
        q: 'Does timezone or daylight saving affect the result?',
        a: 'No. The date parts are converted into UTC midnight timestamps before subtracting them, so users in India, the Gulf, the Americas or anywhere else see identical figures for the same two dates.',
      },
      {
        q: 'Is the calculated age valid for official eligibility?',
        a: 'It is accurate for calendar age, but eligibility also depends on the cut-off date, age relaxations and category rules in the official notification. Treat this as a quick check and confirm with the recruiting body.',
      },
    ],
    related: ['bmi-calculator', 'compound-interest-calculator', 'unix-timestamp-converter', 'percentage-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'bmi-calculator',
    name: 'BMI Calculator',
    category: 'calculators',
    title: buildToolTitle('BMI Calculator', 'calculators'),
    description:
      'Free BMI calculator for metric and imperial units: get your body mass index, weight category, healthy weight range for your height and BMI Prime.',
    nameHi: 'BMI कैलकुलेटर',
    descriptionHi: 'मीट्रिक और इंपीरियल इकाइयों के लिए मुफ़्त BMI कैलकुलेटर: अपना बॉडी मास इंडेक्स, वज़न श्रेणी, अपनी ऊँचाई के लिए स्वस्थ वज़न सीमा और BMI Prime देखें।',
    keywords: [
      'bmi calculator',
      'body mass index calculator',
      'bmi calculator in kg and cm',
      'healthy weight range',
      'bmi prime',
      'bmi calculator in feet and inches',
    ],
    primaryKeyword: 'bmi calculator',
    intro:
      'This BMI calculator works out your body mass index from your height and weight in either metric or imperial units, then places you in a weight category. See your BMI to one decimal place, the healthy weight range for your height and your BMI Prime, with the formula shown alongside the result.',
    about: [
      'Body mass index is a screening number, not a measure of health. It divides weight in kilograms by the square of height in metres, so a 60 kg adult who stands 1.65 m tall scores 22.0. It falls into four World Health Organization bands: underweight below 18.5, normal weight from 18.5 to 24.9, overweight from 25.0 to 29.9, and obese at 30.0 or above. Run backwards, the formula gives the weight range that keeps your BMI in the normal band.',
      'Imperial inputs convert feet and inches to centimetres at exactly 2.54 cm per inch, and pounds to kilograms at 0.45359237 kg per pound, before the same formula is applied. BMI Prime is simply BMI divided by 25, the start of the overweight band. A BMI Prime of 0.88 sits 12% below that line, while anything above 1.00 is in the overweight range.',
      'BMI cannot separate muscle from fat, nor does it account for where fat sits or for age, sex or ethnicity. A muscular athlete may read as overweight, while older adults can carry excess fat at a “normal” number. Some Indian medical bodies suggest lower action points for South Asians, where overweight is often taken as 23 or more. Treat the result as a prompt for a chat with a doctor, not a diagnosis.',
    ],
    features: [
      'Metric (cm, kg) and imperial (feet/inches, pounds) modes',
      'BMI to one decimal with a colour-coded weight category',
      'Healthy weight range for your exact height, in kg or lb',
      'BMI Prime showing how close you are to the overweight threshold',
      'Visible band chart and formula note beside every result',
      'Screening note for athletes, pregnancy, children and Asian-Indian cut-offs',
    ],
    howTo: [
      'Choose Metric or Imperial in the unit selector.',
      'Enter your height and weight — centimetres and kilograms, or feet, inches and pounds.',
      'Check the BMI value and the coloured category badge.',
      'Compare your weight with the healthy range listed for your height.',
      'Read the BMI Prime and the screening note before drawing conclusions.',
    ],
    faq: [
      {
        q: 'How is BMI calculated?',
        a: 'BMI equals weight in kilograms divided by the square of height in metres. For example, 60 kg at 1.65 m gives 60 ÷ 2.7225 = 22.0. The tool rounds to one decimal and classifies that rounded figure.',
      },
      {
        q: 'What are the BMI categories for adults?',
        a: 'Underweight is below 18.5, normal weight is 18.5 to 24.9, overweight is 25.0 to 29.9 and obese is 30.0 or above. These World Health Organization cut-offs apply to adults aged 20 and over.',
      },
      {
        q: 'How is the healthy weight range worked out?',
        a: 'It multiplies your height in metres squared by 18.5 and again by 24.9. At 165 cm, height squared is 2.7225, so the healthy range runs from about 50.4 kg to 67.8 kg.',
      },
      {
        q: 'What does BMI Prime mean?',
        a: 'BMI Prime is your BMI divided by 25, where the overweight category begins. A value of 1.00 sits exactly on that line, 0.88 is 12% below it, and anything above 1.00 means overweight or obese.',
      },
      {
        q: 'Is BMI accurate for Indian adults?',
        a: 'It is a reasonable screening start, but many Indian clinicians use lower thresholds because health risks rise at a lower BMI in South Asian populations, with overweight often defined from 23. Interpret it with a doctor alongside waist size.',
      },
      {
        q: 'Who should not rely on BMI alone?',
        a: 'Athletes with high muscle mass, pregnant women, children and teenagers, older adults and people with swelling may get a misleading reading. Children and teens need age- and sex-specific growth charts instead.',
      },
      {
        q: 'Are my height and weight kept private?',
        a: 'Yes. Your measurements are used only by the script on this page and are never uploaded, saved or logged. The tool also works offline once the site has been visited.',
      },
    ],
    related: ['age-calculator', 'percentage-calculator', 'salary-calculator', 'compound-interest-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'salary-calculator',
    name: 'Salary Calculator',
    category: 'calculators',
    title: buildToolTitle('Salary Calculator', 'calculators'),
    description:
      'Free salary calculator for India that estimates monthly and annual take-home pay from CTC under the new tax regime for FY 2025-26, with a full breakdown.',
    nameHi: 'सैलरी कैलकुलेटर',
    descriptionHi: 'भारत के लिए मुफ़्त सैलरी कैलकुलेटर जो FY 2025-26 की नई कर व्यवस्था के तहत CTC से अनुमानित मासिक और वार्षिक इन-हैंड वेतन निकालता है, पूरे विवरण के साथ।',
    keywords: [
      'salary calculator',
      'in hand salary calculator',
      'take home salary calculator',
      'ctc to in hand salary',
      'salary calculator india',
      'new tax regime calculator',
    ],
    primaryKeyword: 'salary calculator',
    intro:
      'This salary calculator estimates your monthly and annual take-home pay from an annual CTC under India’s new tax regime for FY 2025-26. It breaks the package into basic, HRA, special allowance and provident fund, applies the latest slabs, standard deduction, section 87A rebate and 4% cess, and shows every deduction line by line.',
    about: [
      'CTC packages hide a lot of arithmetic. Employers often set basic salary at half of CTC, HRA at half of basic, and provident fund at 12% of basic from both you and the company. The employer’s share sits inside CTC but never reaches your bank; your own share is deducted from gross salary. This estimator copies that structure, then walks from CTC to gross, taxable income, tax and the amount credited each month.',
      'Tax follows the new regime slabs announced in Budget 2025 for FY 2025-26 (AY 2026-27). A salaried person gets a ₹75,000 standard deduction; the rest is taxed at 0% up to ₹4 lakh, then 5%, 10%, 15%, 20%, 25% and 30% across successive ₹4 lakh bands. Section 87A wipes out the tax when taxable income is ₹12 lakh or less, up to a ₹60,000 rebate, and 4% cess applies to whatever remains. On a ₹12 lakh CTC, taxable income is ₹10,53,000 and income tax is zero; on ₹20 lakh, tax including cess is ₹1,67,440.',
      'Real payslips differ. Companies vary the basic-to-CTC ratio, add variable pay or gratuity, and some claim employer NPS contributions under section 80CCD(2). Professional tax is state-specific, with some states charging nothing, and the model omits marginal relief just above ₹12 lakh. Confirm an offer with the Income Tax Department or a tax adviser.',
    ],
    features: [
      'Turns an annual CTC into estimated monthly and annual take-home pay',
      'Breakdown of basic, HRA, special allowance, employer and employee PF',
      'New regime slabs for FY 2025-26 with ₹75,000 standard deduction',
      'Section 87A rebate and 4% health and education cess applied',
      'Presets for ₹12L, ₹20L and ₹30L packages to compare offers',
      'Assumptions and a clear disclaimer shown with every estimate',
    ],
    howTo: [
      'Enter your annual CTC in rupees, or tap a ₹12L, ₹20L or ₹30L preset.',
      'Read the monthly in-hand figure and the annual take-home beside it.',
      'Check the annual income tax and taxable income cards.',
      'Scroll the breakdown table to trace each component and deduction.',
      'Compare offers by changing the CTC, and verify the assumptions before deciding.',
    ],
    faq: [
      {
        q: 'How does this salary calculator convert CTC to in-hand salary?',
        a: 'It assumes basic is 50% of CTC, HRA 50% of basic and PF 12% of basic on both sides. Gross salary is CTC minus employer PF; take-home is gross minus employee PF, professional tax and income tax.',
      },
      {
        q: 'Which tax regime and financial year does it use?',
        a: 'It uses the new regime for FY 2025-26 (AY 2026-27): ₹75,000 standard deduction, seven slabs from nil to 30%, the section 87A rebate up to ₹60,000 for taxable income up to ₹12 lakh, and 4% cess.',
      },
      {
        q: 'Why is income tax zero on a ₹12,00,000 CTC?',
        a: 'Employer PF of ₹72,000 is removed from CTC, leaving gross salary of ₹11,28,000. The ₹75,000 standard deduction brings taxable income to ₹10,53,000, and the section 87A rebate cancels the ₹45,300 slab tax — so take-home is ₹87,800 a month.',
      },
      {
        q: 'Is HRA exemption or NPS deduction included?',
        a: 'No. The new regime disallows HRA exemption and most chapter VI-A deductions, and this model ignores employer NPS contributions under section 80CCD(2). Surcharge on very high incomes is also left out.',
      },
      {
        q: 'Why does tax jump just above ₹12 lakh of taxable income?',
        a: 'The section 87A rebate vanishes once taxable income crosses ₹12,00,000, and this estimate skips marginal relief. The real liability in that narrow band is slightly lower than shown, so check the official calculator if you are close.',
      },
      {
        q: 'Is professional tax the same across India?',
        a: 'No. The estimate deducts a flat ₹2,400 a year (₹200 a month), but professional tax is set by state governments at their own rates and several states charge nothing. Check your state’s schedule before relying on the figure.',
      },
      {
        q: 'Does this tool store my salary details?',
        a: 'Nothing you enter leaves the page — the estimate is computed locally and no salary figure is transmitted, saved or logged. The tool also reopens offline with the default example waiting.',
      },
    ],
    related: ['emi-calculator', 'gst-calculator', 'compound-interest-calculator', 'age-calculator', 'percentage-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
