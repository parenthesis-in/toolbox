import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Calculators, part A — everyday money and percentage maths (Phase 1, 4 tools):
 * Percentage Calculator, Discount Calculator, GST Calculator, EMI Calculator.
 * Part B (compound interest, age, BMI, salary) lives in calculators-extra.ts.
 */
export const calculatorTools: ToolEntry[] = [
  {
    slug: 'percentage-calculator',
    name: 'Percentage Calculator',
    category: 'calculators',
    title: buildToolTitle('Percentage Calculator', 'calculators'),
    description:
      'Free percentage calculator for three everyday questions: X% of Y, X is what percent of Y, and percentage change from X to Y — with worked formulas.',
    nameHi: 'प्रतिशत कैलकुलेटर',
    descriptionHi: 'तीन आम सवालों के लिए मुफ़्त प्रतिशत कैलकुलेटर: Y का X%, X, Y का कितना प्रतिशत है, और X से Y तक प्रतिशत बदलाव — हल किए गए सूत्रों के साथ।',
    keywords: [
      'percentage calculator',
      'percent of a number',
      'percentage change calculator',
      'what percent is x of y',
      'percent increase calculator',
      'percentage formula',
    ],
    primaryKeyword: 'percentage calculator',
    intro:
      'Solve three of the most common percentage questions with one percentage calculator: find X% of a number, work out what percent one number is of another, and measure the percentage change from one value to the next. Each answer appears with the exact working, so you can check the arithmetic or copy the formula into a spreadsheet.',
    about: [
      'Each mode answers a different everyday question. Finding 15% of 200 means multiplying 200 by 15 and dividing by 100, which gives 30; the same method handles decimals such as 7.5% of 80. The second mode reverses the question: 50 out of 200 is 50 ÷ 200 × 100, or 25%, while 250 out of 200 is 125%. The third compares two values over time, so a price moving from 200 to 250 has risen by 25%, and one moving from 200 to 150 has fallen by 20%.',
      'Percentage change is asymmetric: a 50% rise followed by a 50% fall does not return to the starting number. Direction matters too, because each calculation divides by a different base, so going from 80 to 100 is a 25% rise while going from 100 to 80 is only a 20% fall. When the starting value is zero, change cannot be expressed as a percentage and the answer says so instead of returning infinity. For negative starting values the change is measured against the size of the starting number, so −100 to −50 shows as a 50% increase.',
      'People use it to check a salary hike, track traffic or sales growth, compare exam scores out of different totals, or turn part of a budget into a percent. The arithmetic runs as plain JavaScript inside this page, so your numbers are never posted anywhere and the calculator keeps working offline.',
    ],
    features: [
      'Three modes: X% of Y, X is what percent of Y, and percentage change from X to Y',
      'Worked formula shown alongside every answer so the result can be verified by hand',
      'Handles decimals, negative numbers and values larger than 100% without rounding errors',
      'Plain-language messages explain division by zero and a zero starting value',
      'Opens with a ready example (15% of 200 = 30) so the tool is useful at first glance',
      'One-click copy for the working line; all maths stays on your device and works offline',
    ],
    howTo: [
      'Pick a mode: “X% of Y”, “X is what percent of Y” or “% change from X to Y”.',
      'Type your two values into the X and Y boxes; the labels change to match the selected mode.',
      'Read the answer in the highlighted card together with the working line beneath it.',
      'Switch modes or edit the numbers to compare another case — the result recalculates as you type.',
      'Use the copy button on the working line to paste the formula into a document or chat.',
    ],
    faq: [
      {
        q: 'How do I calculate a percentage of a number?',
        a: 'Multiply the number by the percentage and divide by 100. For example, 15% of 200 is 200 × 15 ÷ 100 = 30. In decimals, 7.5% of 80 is 80 × 7.5 ÷ 100 = 6.',
      },
      {
        q: 'What is the percentage change formula?',
        a: 'Percentage change equals (new value − old value) ÷ old value × 100. Going from 200 to 250 gives (250 − 200) ÷ 200 × 100 = 25%, a rise; going from 200 to 150 gives −25%, a fall.',
      },
      {
        q: 'Why can’t I calculate percentage change from zero?',
        a: 'Because the formula divides by the starting value, and division by zero is undefined. If a metric moves from 0 to 50, there is no meaningful percentage increase to quote — describe it as a rise of 50 units or percentage points instead.',
      },
      {
        q: 'How is “X is what percent of Y” different from “X% of Y”?',
        a: 'They are inverse questions. “15% of 200” gives 30, while “30 is what percent of 200” gives 15%. Use the second mode when you know the part and the whole and want the ratio expressed out of 100.',
      },
      {
        q: 'Is a 50% increase cancelled by a 50% decrease?',
        a: 'No. A 50% rise takes 100 to 150, but a 50% fall from 150 takes you back to 75, not 100. Gains and losses are measured against different bases, which is why a 50% drop now needs a 100% rise to recover.',
      },
      {
        q: 'Can the calculator handle percentages above 100 or negative numbers?',
        a: 'Yes. Percentages above 100 work in every mode — 150% of 40 is 60, and 250 is 125% of 200. Negative percentages and negative values are accepted too, with the sign carried through the calculation.',
      },
      {
        q: 'What is the difference between percentage points and percent?',
        a: 'A change from 10% to 15% is a rise of 5 percentage points, but a 50% relative increase. Percentage points describe the gap between two percentages, while percent change compares the size of the shift with the starting figure.',
      },
    ],
    related: ['discount-calculator', 'gst-calculator', 'emi-calculator', 'salary-calculator', 'compound-interest-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'discount-calculator',
    name: 'Discount Calculator',
    category: 'calculators',
    title: buildToolTitle('Discount Calculator', 'calculators'),
    description:
      'Free discount calculator showing how much you save, the final price after a percentage off, and the effective discount — including stacked checkout offers.',
    nameHi: 'डिस्काउंट कैलकुलेटर',
    descriptionHi: 'मुफ़्त डिस्काउंट कैलकुलेटर जो बताता है कि आप कितना बचाते हैं, प्रतिशत छूट के बाद अंतिम कीमत क्या है और वास्तविक छूट कितनी है — स्टैक्ड चेकआउट ऑफ़र सहित।',
    keywords: [
      'discount calculator',
      'percent off calculator',
      'sale price calculator',
      'discount percentage calculator',
      'amount saved calculator',
      'stacked discount calculator',
    ],
    primaryKeyword: 'discount calculator',
    intro:
      'Work out exactly what a sale price will be with this free discount calculator: enter the original price and the percentage off, and see the amount saved, the final price and the effective discount straight away. An optional second discount field stacks an extra checkout offer on top, which is handy for bank promotions and coupon codes.',
    about: [
      'The core calculation is straightforward: discount amount equals the original price multiplied by the discount rate and divided by 100, and the final price is the original minus that amount. A ₹1,999 jacket at 20% off therefore saves ₹399.80 and costs ₹1,599.20. Results are rounded to the nearest paisa after every step, so the saved amount and the price you pay always add back to the original figure without odd fractions.',
      'Many Indian online sales apply a second reduction at checkout, such as “extra 10% off on HDFC cards” or a coupon on top of a marked-down price. These offers rarely add together: a 20% markdown followed by 10% extra is not 30% off. The second discount is applied to the already reduced price, so ₹1,999 becomes ₹1,599.20 and then loses another ₹159.92, ending at ₹1,439.28 — an effective discount of 28% against the original tag.',
      'Effective discount is the number worth checking before you buy. A “flat 30% off” and a “20% off plus 10% extra at checkout” sound similar, yet the first saves more. The tool also handles the extremes cleanly: 0% leaves the price unchanged, 100% makes it free, and a zero-rupee price returns zero rather than an error. All arithmetic happens in the browser tab, so no cart total is shared with a server.',
    ],
    features: [
      'Shows amount saved, final price and effective discount percentage together',
      'One-tap presets for 10%, 20%, 30%, 50% and 70% off',
      'Optional extra-discount field that stacks a second offer the way checkout promotions do',
      'Rupee amounts rounded to paise so savings and final price add up exactly',
      'Clear messages for negative prices or discounts outside the 0–100% range',
      'Works without a connection once loaded, so you can check deals inside a store',
    ],
    howTo: [
      'Enter the original price in rupees, using the MRP or listed price before any offer.',
      'Type the discount percentage or tap a preset such as 20% off or 50% off.',
      'If a coupon or card offer applies at payment, add it in the optional extra checkout discount field.',
      'Compare the amount saved, final price and effective discount, then adjust the numbers to test another offer.',
      'Press Reset to return to the sample price of ₹1,999 with 20% off.',
    ],
    faq: [
      {
        q: 'How do I calculate the price after a discount?',
        a: 'Multiply the original price by the discount percentage and divide by 100 to get the saving, then subtract it from the original. A ₹2,499 item at 30% off saves ₹749.70 and costs ₹1,749.30.',
      },
      {
        q: 'Do two discounts of 20% and 10% equal 30% off?',
        a: 'No. The second discount applies to the already reduced price, so 20% followed by 10% is the same as 28% off the original. On a ₹1,000 product that is a final price of ₹720 rather than ₹700.',
      },
      {
        q: 'What is the effective discount and why does it matter?',
        a: 'Effective discount is the total saving expressed as a percentage of the original price. It lets you compare offers that are worded differently, such as a single 25% coupon versus 15% off plus 10% extra at checkout, which works out to 23.5%.',
      },
      {
        q: 'How do I calculate a discount percentage from two prices?',
        a: 'Subtract the sale price from the original price, divide the difference by the original price and multiply by 100. If an item drops from ₹1,500 to ₹1,200, the saving is ₹300 and the discount is ₹300 ÷ ₹1,500 × 100 = 20%.',
      },
      {
        q: 'Is a 100% discount handled correctly?',
        a: 'Yes. A 100% discount reduces the final price to ₹0 and shows the full original amount as the saving. Zero percent leaves the price unchanged, and both extremes are valid inputs.',
      },
      {
        q: 'Can I use this discount calculator for GST-inclusive prices?',
        a: 'Yes, the percentage maths is identical whether the price includes tax or not. If you need to split out GST after the discount, copy the final price into the GST calculator and choose the remove-GST mode.',
      },
      {
        q: 'Why is the saved amount rounded to two decimal places?',
        a: 'Indian prices are billed in rupees and paise, so each step is rounded to the nearest paisa. The final price is derived from the rounded saving, which keeps the arithmetic consistent to the last paisa.',
      },
    ],
    related: ['percentage-calculator', 'gst-calculator', 'emi-calculator', 'salary-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'gst-calculator',
    name: 'GST Calculator',
    category: 'calculators',
    title: buildToolTitle('GST Calculator', 'calculators'),
    description:
      'Free GST calculator for India: add or remove GST at 0.25%, 3%, 5%, 12%, 18% or 28%, split CGST and SGST or IGST, and see the taxable value, tax and total.',
    nameHi: 'GST कैलकुलेटर',
    descriptionHi: 'भारत के लिए मुफ़्त GST कैलकुलेटर: 0.25%, 3%, 5%, 12%, 18% या 28% पर GST जोड़ें या हटाएँ, CGST और SGST या IGST अलग करें, और कर योग्य मूल्य, कर व कुल राशि देखें।',
    keywords: [
      'gst calculator',
      'gst inclusive exclusive calculator',
      'cgst sgst calculator',
      'igst calculator',
      'reverse gst calculator',
      'gst rate calculator india',
    ],
    primaryKeyword: 'gst calculator',
    intro:
      'Use this free GST calculator to add GST to a base amount or strip it out of a tax-inclusive price at any rate from 0.25% to 28%. Choose an intra-state supply to see CGST and SGST split equally, or an inter-state supply to see the full IGST, along with the taxable value and invoice total.',
    about: [
      'Goods and Services Tax in India is a destination-based tax levied on the value added at each stage of supply. Common slabs are 0.25% (rough and semi-precious stones), 3% (gold and silver jewellery), 5% (many essentials and transport), 12%, 18% (most electronics, restaurants and professional services) and 28% (luxury and sin goods), with cess on some items. The calculator covers all six and lets you type a custom rate for anything else.',
      'Adding GST is simple: tax equals taxable value multiplied by the rate and divided by 100, and the invoice total is the taxable value plus the tax. For example, ₹1,000 at 18% attracts ₹180 of GST and produces a total of ₹1,180. Removing GST works in reverse and is where mistakes happen: you cannot subtract 18% from ₹1,180, because the tax was charged on the smaller base. The correct taxable value is ₹1,180 ÷ 1.18 = ₹1,000, and the tax is the remaining ₹180. The calculator performs that division for you, rounding each component to paise.',
      'Where the tax lands depends on the route of the supply. For a sale within the same state, the GST is split equally between the Centre and the state, so ₹180 becomes ₹90 CGST and ₹90 SGST. For a sale across state lines, the whole ₹180 is collected as IGST, and odd paise go to CGST so the components always total the tax. The calculator suits invoices, quotations and expense claims and runs entirely in your browser; confirm unusual cases with your accountant.',
    ],
    features: [
      'Add GST to a base price or remove it from a tax-inclusive amount with one click',
      'Preset slabs of 0.25%, 3%, 5%, 12%, 18% and 28% plus a custom rate field',
      'Automatic split into CGST and SGST for intra-state supplies or full IGST for inter-state supplies',
      'Breakdown shows taxable value, total GST, each tax component and the invoice total',
      'Paise-level rounding with components guaranteed to add up to the total tax',
      'Formula note under the result documents the exact working; runs offline after first load',
    ],
    howTo: [
      'Enter the amount in rupees — the base price when adding GST, or the invoice total when removing it.',
      'Pick a GST slab such as 5%, 12% or 18%, or choose Custom and type your own rate.',
      'Select “Add GST” for exclusive prices or “Remove GST” for inclusive prices.',
      'Choose intra-state to split CGST and SGST, or inter-state to charge IGST.',
      'Read each component in the breakdown, copy the working and tap Reset to clear the form.',
    ],
    faq: [
      {
        q: 'How do I calculate GST on an amount?',
        a: 'Multiply the taxable value by the GST rate and divide by 100. On ₹1,000 at 18%, GST is ₹180, so the invoice total is ₹1,180. In the calculator, choose the Add GST mode and enter the base amount.',
      },
      {
        q: 'How do I remove GST from an inclusive price?',
        a: 'Divide the inclusive amount by 1 plus the rate as a decimal. To strip 18% from ₹1,180, compute ₹1,180 ÷ 1.18 = ₹1,000, so the GST inside is ₹180. Subtracting 18% directly would wrongly give ₹967.60.',
      },
      {
        q: 'What is the difference between CGST, SGST and IGST?',
        a: 'For a sale within one state, GST is shared equally between the Centre and the state as CGST and SGST. Across states, the Centre collects the entire amount as IGST. So 18% on ₹1,000 becomes ₹90 CGST plus ₹90 SGST intra-state, or ₹180 IGST inter-state.',
      },
      {
        q: 'Which GST rates are included?',
        a: 'The calculator offers the six rates in the Indian GST schedule — 0.25%, 3%, 5%, 12%, 18% and 28% — and a custom option where you can type any rate between 0% and 100%, including decimals.',
      },
      {
        q: 'Why does a ₹1,180 inclusive price at 18% give exactly ₹1,000?',
        a: 'Because ₹1,000 × 1.18 = ₹1,180, the original base price and the 18% tax come back exactly when you divide. Amounts that were not built from a round base can produce fractional paise, which are rounded to the nearest paisa.',
      },
      {
        q: 'Who pays GST, the seller or the buyer?',
        a: 'GST is added to the price and collected by the seller from the buyer at the time of sale. The seller then remits it to the government, usually after claiming credit for the GST already paid on inputs.',
      },
      {
        q: 'Is this GST calculator accurate enough for invoices?',
        a: 'It follows the standard exclusive and inclusive formulas and rounds each component to the nearest paisa, so it matches the arithmetic on typical tax invoices. For filing returns or unusual rates with compensation cess, confirm the figures with your accountant.',
      },
    ],
    related: ['percentage-calculator', 'discount-calculator', 'emi-calculator', 'salary-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'emi-calculator',
    name: 'EMI Calculator',
    category: 'calculators',
    title: buildToolTitle('EMI Calculator', 'calculators'),
    description:
      'Free EMI calculator for home, car and personal loans: see your monthly EMI, total interest and total payment in rupees, plus a year-by-year repayment table.',
    nameHi: 'EMI कैलकुलेटर',
    descriptionHi: 'होम, कार और पर्सनल लोन के लिए मुफ़्त EMI कैलकुलेटर: मासिक EMI, कुल ब्याज और कुल राशि रुपये में देखें, साथ में साल-दर-साल भुगतान तालिका।',
    keywords: [
      'emi calculator',
      'loan emi calculator',
      'home loan emi calculator',
      'car loan emi calculator',
      'monthly instalment calculator',
      'loan amortisation schedule',
    ],
    primaryKeyword: 'emi calculator',
    intro:
      'Estimate the monthly instalment on a home, car, education or personal loan with this free EMI calculator. Enter the loan amount, annual interest rate and tenure in years or months to see your EMI, total interest, total repayment and a year-by-year breakdown of how the balance falls.',
    about: [
      'Each monthly instalment first pays interest on the outstanding loan and then uses whatever is left to reduce the principal, so interest becomes cheaper every month as the balance shrinks — the reducing-balance method used by almost every Indian lender. The instalment stays fixed and comes from the standard formula EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the principal, r is the monthly rate (annual rate ÷ 12 ÷ 100) and n is the tenure in months. At 8.5% for 20 years, a ₹10,00,000 loan works out to roughly ₹8,678 per month.',
      'Two details trip people up. First, the quoted annual rate is nominal and is divided by twelve, so 8.5% a year means 0.7083% a month, not 8.5% applied once a year. Second, a longer tenure lowers the monthly outflow but raises the total interest, often dramatically: stretching that ₹10,00,000 loan from 10 years to 20 years cuts the EMI from about ₹12,399 to ₹8,678 but adds roughly ₹5.95 lakh of interest. The interest share figure and yearly schedule make that trade-off visible before you sign.',
      'A 0% interest loan, such as a no-cost EMI on electronics, is handled separately: the monthly payment is simply the principal divided by the number of months. EMI amounts are rounded to the nearest paisa, and the final instalment in the schedule absorbs any tiny gap so the balance closes at exactly zero. Fixed-rate loans are assumed throughout, so treat the result as an estimate for floating-rate loans. The calculator runs locally in your browser and works offline.',
    ],
    features: [
      'Monthly EMI, total interest, total payment and interest share for any loan amount',
      'Tenure in years or months, with the converted month count shown as you type',
      'Correct 0% interest handling for no-cost EMI offers',
      'Yearly amortisation table showing principal paid, interest paid and closing balance',
      'A simple repayment split bar that visualises how much of your money goes to interest',
      'Formula note and assumptions printed beneath the result; no loan figures leave your device',
    ],
    howTo: [
      'Enter the loan amount in rupees, for example ₹10,00,000 for a home loan.',
      'Type the annual interest rate offered by the lender, such as 8.5%.',
      'Set the tenure and switch between Years and Months depending on how the loan was quoted.',
      'Review the EMI, total interest, total payment and principal-versus-interest split.',
      'Check the yearly table to see how the outstanding balance reduces each year, then press Reset to try another offer.',
    ],
    faq: [
      {
        q: 'How is EMI calculated?',
        a: 'EMI uses the reducing-balance formula P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly interest rate and n is the number of months. The result is a level monthly payment covering both interest and principal.',
      },
      {
        q: 'What is the EMI on a ₹10 lakh loan at 8.5% for 20 years?',
        a: 'At 8.5% annual interest over 240 months, the EMI on ₹10,00,000 is about ₹8,678. Over the full term you would repay roughly ₹20.83 lakh in total, of which about ₹10.83 lakh is interest.',
      },
      {
        q: 'Does a longer tenure reduce my EMI?',
        a: 'Yes, spreading the same principal over more months lowers each instalment, because the repayment period is longer. However, interest accrues for longer, so the total interest paid rises. Compare both figures in the calculator before choosing a tenure.',
      },
      {
        q: 'How does a 0% interest EMI work?',
        a: 'When the annual rate is zero the formula simplifies to principal divided by the number of months. A ₹60,000 phone on a 12-month no-cost EMI therefore costs ₹5,000 per month with no interest component.',
      },
      {
        q: 'Are floating-rate loan EMIs supported?',
        a: 'The calculator assumes the interest rate stays fixed for the whole tenure. Floating-rate loans linked to the repo rate can change your EMI or tenure whenever the benchmark moves, so treat the result as an estimate at today’s rate.',
      },
      {
        q: 'Why is interest calculated monthly rather than yearly?',
        a: 'Lenders divide the annual rate by twelve because instalments are paid every month. Interest for each month is charged on the balance outstanding at that point, which is why the interest portion is largest in the first year and shrinks steadily.',
      },
      {
        q: 'What is an amortisation schedule?',
        a: 'An amortisation schedule lists each payment and splits it into interest and principal. The yearly table here groups those payments by loan year, showing how much principal you repaid, how much interest you paid and the balance still owed at the end of each year.',
      },
    ],
    related: ['gst-calculator', 'discount-calculator', 'percentage-calculator', 'compound-interest-calculator', 'salary-calculator'],
    phase: 1,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
