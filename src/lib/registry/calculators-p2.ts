import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Calculators, part C (Phase 2, 6 tools): Simple Interest, Profit and Loss, Ratio, Average, Tip, Date Difference.
 *   - simple-interest-calculator
 *   - profit-loss-calculator
 *   - ratio-calculator
 *   - average-calculator
 *   - tip-calculator
 *   - date-difference-calculator
 */
export const calculatorP2Tools: ToolEntry[] = [
  {
    slug: 'simple-interest-calculator',
    name: 'Simple Interest Calculator',
    category: 'calculators',
    title: buildToolTitle('Simple Interest Calculator', 'calculators'),
    description:
      'Free simple interest calculator: enter principal, annual rate and time in years or months to get interest, total amount and yearly interest with working.',
    nameHi: 'साधारण ब्याज कैलकुलेटर',
    descriptionHi: 'मुफ़्त साधारण ब्याज कैलकुलेटर: मूलधन, वार्षिक दर और वर्षों या महीनों में समय डालें और ब्याज, कुल राशि तथा वार्षिक ब्याज हल विधि के साथ पाएँ।',
    keywords: [
      'simple interest calculator',
      'simple interest formula',
      'si calculator',
      'interest on principal calculator',
      'simple interest for months',
      'interest per year calculator',
    ],
    primaryKeyword: 'simple interest calculator',
    intro:
      'Work out fixed-interest growth in seconds with this simple interest calculator. Enter a principal amount, an annual rate and a period in years or months to see the interest earned, the maturity amount and the interest for one year. The worked formula appears beside every answer so you can check the arithmetic yourself.',
    about: [
      'Simple interest is calculated only on the original principal, never on interest already earned. The formula is SI = P × R × T ÷ 100, where P is the principal, R is the annual rate as a number and T is the time in years. For example, ₹1,00,000 at 8% for 3 years gives 1,00,000 × 8 × 3 ÷ 100 = ₹24,000 in interest, for a total of ₹1,24,000. Each year adds the same ₹8,000.',
      'Time must be expressed in years in the formula, so the calculator converts a period entered in months by dividing by 12. Eighteen months becomes 1.5 years, and the same ₹1,00,000 at 8% would earn ₹12,000. Roughly speaking, one month of interest is the yearly interest divided by 12, which is plain interest without any compounding. When a rate is quoted per annum but the loan or deposit runs for a few days, convert days to years by dividing by 365.',
      'Fixed deposits, chit funds, personal loans from friends or family, and school arithmetic problems often use simple interest rather than compound interest. It is a good approximation for short periods, but an investment that reinvests its interest will grow faster, so compare it with the compound interest calculator. The maths here is illustrative only: banks may use quarterly or monthly compounding, and actual payouts can differ slightly because of rounding to the nearest rupee.',
    ],
    features: [
      'Calculates simple interest, total amount and interest earned in one year',
      'Accepts the time period in years or months, including decimal values',
      'Shows the SI = P × R × T ÷ 100 working line with a copy button',
      'Rupee results rounded to the nearest paisa for clean totals',
      'Clear messages for negative inputs or a completely empty set of values',
      'Runs entirely on your device, so loan amounts stay private and offline use works',
    ],
    howTo: [
      'Enter the principal amount in rupees — the lump sum deposited or borrowed.',
      'Type the annual interest rate as a percentage, such as 8 for 8% per year.',
      'Enter the time period and choose Years or Months from the toggle.',
      'Read the simple interest, total amount and interest per year in the result cards.',
      'Copy the working line to paste the calculation into a document or spreadsheet.',
    ],
    faq: [
      {
        q: 'What is the formula for simple interest?',
        a: 'Simple interest is P × R × T ÷ 100, where P is the principal, R is the yearly rate as a number and T is time in years. ₹50,000 at 6% for 2 years gives 50,000 × 6 × 2 ÷ 100 = ₹6,000.',
      },
      {
        q: 'How do I calculate interest for months instead of years?',
        a: 'Divide the number of months by 12 to turn it into years, then apply the same formula. For 9 months at 8% on ₹1,00,000, multiply 1,00,000 × 8 × 0.75 ÷ 100 = ₹6,000.',
      },
      {
        q: 'What is the difference between simple and compound interest?',
        a: 'Simple interest is always charged on the original principal. Compound interest is charged on the principal plus interest already added, so the balance grows faster and the gap widens with every period.',
      },
      {
        q: 'Is simple interest used for fixed deposits in India?',
        a: 'Most bank fixed deposits use compound interest, typically compounded quarterly. Simple interest still appears on short-term deposits, some post-office schemes, informal loans and penalties, so a bank quote may pay slightly more than this figure.',
      },
      {
        q: 'What will ₹1,00,000 earn at 8% for 3 years?',
        a: 'At 8% simple interest, ₹1,00,000 earns ₹24,000 over three years, split as ₹8,000 per year. The total maturity amount is ₹1,24,000 before any tax deducted at source.',
      },
      {
        q: 'Why does the total amount not double when the rate or period doubles?',
        a: 'It does, for interest alone. Simple interest is strictly proportional to rate and time, so doubling the rate or the years doubles the interest. The total amount grows by a smaller proportion because the original principal is not scaled.',
      },
      {
        q: 'Can I use this for a loan I am repaying in installments?',
        a: 'It assumes the principal stays unchanged until the end, so it fits a single lump-sum repayment. Reducing-balance loans or EMIs need an amortisation schedule — use the EMI calculator for those instead.',
      },
    ],
    related: [
      'compound-interest-calculator',
      'emi-calculator',
      'profit-loss-calculator',
      'percentage-calculator',
      'date-difference-calculator',
    ],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'profit-loss-calculator',
    name: 'Profit and Loss Calculator',
    category: 'calculators',
    title: buildToolTitle('Profit and Loss Calculator', 'calculators'),
    description:
      'Free profit and loss calculator for any cost price, selling price and quantity — see profit or loss in rupees, per unit, percentage and total revenue.',
    nameHi: 'लाभ-हानि कैलकुलेटर',
    descriptionHi: 'किसी भी लागत मूल्य, विक्रय मूल्य और मात्रा के लिए मुफ़्त लाभ-हानि कैलकुलेटर — रुपये में लाभ या हानि, प्रति यूनिट, प्रतिशत और कुल राजस्व देखें।',
    keywords: [
      'profit and loss calculator',
      'profit percentage calculator',
      'loss percentage calculator',
      'cost price selling price calculator',
      'profit per unit calculator',
      'markup on cost calculator',
    ],
    primaryKeyword: 'profit and loss calculator',
    intro:
      'Check whether a sale or a whole consignment made money with this profit and loss calculator. Enter the cost price per unit, the selling price per unit and the quantity to see profit or loss in rupees, per unit and as a percentage of cost, along with total cost and revenue. Every figure updates as you type.',
    about: [
      'Profit or loss is the gap between what goods cost and what they bring in. For a single unit, subtract the cost price from the selling price; multiply by the number of units to get the total gain or loss. If a shop buys pens at ₹500 each and sells four of them at ₹650, the revenue is ₹2,600 against a cost of ₹2,000, so the transaction earns ₹600, or ₹150 per pen.',
      'Expressing the result as a percentage of cost lets you compare deals of different sizes. The formula is profit or loss divided by total cost, multiplied by 100. In the example above, 600 ÷ 2,000 × 100 = 30%, which shopkeepers often call the markup. Note that this is not the profit margin on revenue, which would be 600 ÷ 2,600 × 100, about 23%. Percentage profit is undefined when the cost is zero, so the tool reports the rupee gain and explains why no percentage can be given.',
      'Break-even means the selling price exactly equals the cost price, giving zero profit and zero loss. The same arithmetic applies to a single item, a batch of products, or a trade where the cost includes freight and packaging. Market fees, GST and discounts are not part of this calculation: add them to the cost price first if you want a true picture. All values are rounded to paise, and nothing you type leaves the browser.',
    ],
    features: [
      'Classifies each result as Profit, Loss or Break-even with a colour-coded badge',
      'Reports total profit or loss, per-unit gain and percentage relative to total cost',
      'Shows total cost, total revenue and the working line behind every figure',
      'Handles quantities above one and prices with paise, rounded correctly',
      'Explains that percentage is undefined when the cost price is zero',
      'Works offline and keeps your purchase prices on your own device',
    ],
    howTo: [
      'Enter the cost price per unit — what you paid for one item, including any freight.',
      'Type the selling price per unit, the price at which you sold or plan to sell.',
      'Set the quantity as a whole number of at least 1; the default is 1.',
      'Read the status badge and the profit or loss amount, per-unit value and percentage.',
      'Check total cost and total revenue, or copy the working line for your records.',
    ],
    faq: [
      {
        q: 'How do I calculate profit or loss on a sale?',
        a: 'Subtract the cost price from the selling price to get profit or loss per unit, then multiply by quantity. Divide the total profit or loss by total cost and multiply by 100 for the percentage.',
      },
      {
        q: 'Is profit percentage calculated on cost or selling price?',
        a: 'This calculator measures profit or loss against the total cost price, which is the usual convention in Indian shop accounts and textbooks. Margin against revenue is lower: a 30% profit on cost equals about 23% of the selling price.',
      },
      {
        q: 'What does break-even mean?',
        a: 'Break-even means the selling price matches the cost price exactly. There is no profit and no loss, and the percentage is 0%. Every rupee charged above cost then becomes profit.',
      },
      {
        q: 'What happens if the cost price is zero?',
        a: 'The rupee profit equals the full selling price, but percentage profit cannot be calculated because the formula divides by cost. The tool shows the total gain and flags that the percentage is undefined.',
      },
      {
        q: 'Can I enter a quantity greater than one?',
        a: 'Yes. Enter any whole number of units and the calculator multiplies both prices by that figure to compute total cost, total revenue and overall profit or loss, while still showing the per-unit amount.',
      },
      {
        q: 'Does this profit and loss calculator include GST?',
        a: 'No. It compares the cost price with the selling price exactly as you enter them. For a true profit figure, enter both prices excluding GST, or add a non-creditable tax and freight charges to the cost before calculating.',
      },
      {
        q: 'How do I find the selling price for a target profit?',
        a: 'Multiply the cost price by one plus the target percentage divided by 100. To earn 25% on an item costing ₹400, the price should be 400 × 1.25 = ₹500. Enter ₹500 as the selling price to confirm.',
      },
    ],
    related: ['percentage-calculator', 'discount-calculator', 'gst-calculator', 'simple-interest-calculator', 'average-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'ratio-calculator',
    name: 'Ratio Calculator',
    category: 'calculators',
    title: buildToolTitle('Ratio Calculator', 'calculators'),
    description:
      'Free ratio calculator to simplify A : B, solve proportions like A : B = C : ?, and split a total by a ratio — with decimals, GCD working and exact rounding.',
    nameHi: 'अनुपात कैलकुलेटर',
    descriptionHi: 'मुफ़्त अनुपात कैलकुलेटर से A : B को सरल करें, A : B = C : ? जैसे समानुपात हल करें और किसी राशि को अनुपात में बाँटें — दशमलव, GCD गणना और सटीक पूर्णांकन के साथ।',
    keywords: [
      'ratio calculator',
      'simplify ratio calculator',
      'proportion calculator',
      'ratio split calculator',
      'equivalent ratio solver',
      'ratio simplifier',
    ],
    primaryKeyword: 'ratio calculator',
    intro:
      'Use this ratio calculator to simplify two numbers, complete a proportion or divide a total into parts. It handles three everyday tasks — reducing A : B to its lowest terms, finding the missing term in A : B = C : D, and splitting an amount in a given ratio — with a worked line for each.',
    about: [
      'A ratio compares two quantities of the same kind. To simplify, divide both terms by their greatest common divisor: 16 : 24 has a GCD of 8, so it reduces to 2 : 3. Decimal terms are first multiplied by the smallest power of ten that makes them whole numbers — 1.5 : 2.25 becomes 150 : 225, then 2 : 3 — which avoids the rounding errors you get from typing decimals into a fraction tool. Trailing zeros and tiny decimal quirks do not affect the answer.',
      'A proportion states that two ratios are equal, such as 3 : 4 = 9 : 12. When one term is missing, cross-multiplication solves it: D = B × C ÷ A. So 3 : 4 = 5 : ? gives 4 × 5 ÷ 3 = 6.6667. For splitting, add the ratio terms to get the number of shares, divide the total by that sum, then give each side its share. Sharing ₹1,200 in 2 : 3 creates five shares of ₹240, so the parts are ₹480 and ₹720.',
      'These operations come up constantly in everyday life: diluting a concentrate, mixing cement and sand, sharing rent or profit between partners, adjusting a recipe, or reading a map scale. When splitting money, the first part is rounded to the nearest paisa and the second part absorbs any leftover paisa so the two always add up to the original total. Ratio terms must be non-negative and, where a ratio is required, non-zero, because dividing by zero is undefined.',
    ],
    features: [
      'Three modes: simplify A : B, solve A : B = C : ?, and split a total by A : B',
      'Simplifies ratios with whole numbers or decimals up to six places',
      'Shows the GCD, decimal multiplier or per-share value in the working line',
      'Rounds split amounts to paise so both parts add back to the total exactly',
      'Explains errors such as a zero second term or a reversed division',
      'No data leaves your browser and the tool opens without a network connection',
    ],
    howTo: [
      'Pick a mode: Simplify A : B, Solve A : B = C : ?, or Split total by A : B.',
      'Type the ratio terms into the labelled boxes. Decimal values are accepted.',
      'For splitting, add the total amount in rupees that should be divided.',
      'Read the answer cards and follow the working line to see how it was reached.',
      'Switch modes to compare tasks, or press Reset to restore the sample values.',
    ],
    faq: [
      {
        q: 'How do I simplify a ratio like 16 : 24?',
        a: 'Find the greatest common divisor of both numbers and divide each term by it. The GCD of 16 and 24 is 8, so 16 ÷ 8 : 24 ÷ 8 gives 2 : 3, the simplest whole-number form.',
      },
      {
        q: 'How does the calculator solve A : B = C : D?',
        a: 'It cross-multiplies and rearranges for the missing fourth term: D = B × C ÷ A. For 3 : 4 = 9 : ?, multiply 4 by 9 and divide by 3 to get 12, so the proportion reads 3 : 4 = 9 : 12.',
      },
      {
        q: 'How do I split an amount in a given ratio?',
        a: 'Add the two ratio terms to count the total shares, divide the amount by that number, then multiply by each term. Splitting ₹1,200 in 2 : 3 gives five shares of ₹240, so the parts are ₹480 and ₹720.',
      },
      {
        q: 'Can ratios include decimal numbers?',
        a: 'Yes. The calculator multiplies both sides by the smallest power of ten that clears the decimals, up to six decimal places, and then reduces the resulting whole numbers by their GCD. For instance, 0.75 : 1.5 becomes 1 : 2.',
      },
      {
        q: 'Why can’t a ratio term be zero when solving or splitting?',
        a: 'Solving divides by A, and splitting needs a meaningful share for the first term, so A must be greater than zero. A second term of zero is rejected when simplifying or solving because it does not describe a proper two-part ratio.',
      },
      {
        q: 'Why do the split parts sometimes differ from my own calculation by a paisa?',
        a: 'Each part is rounded to the nearest paisa. If a share has a fraction of a paisa, the first part is rounded normally and the second takes the remainder, which keeps the two amounts adding up to the total.',
      },
      {
        q: 'Is a ratio the same as a percentage?',
        a: 'They are related but not identical. A ratio compares two amounts directly, such as 2 : 3, while a percentage compares one amount with a hundred. The ratio 2 : 3 represents 40% and 60% of the total.',
      },
    ],
    related: [
      'percentage-calculator',
      'average-calculator',
      'profit-loss-calculator',
      'discount-calculator',
      'tip-calculator',
    ],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'average-calculator',
    name: 'Average Calculator',
    category: 'calculators',
    title: buildToolTitle('Average Calculator', 'calculators'),
    description:
      'Free average calculator for any list of numbers: paste values separated by commas, spaces or lines to get mean, median, mode, sum, min, max and range.',
    nameHi: 'औसत कैलकुलेटर',
    descriptionHi: 'संख्याओं की किसी भी सूची के लिए मुफ़्त औसत कैलकुलेटर: कॉमा, स्पेस या लाइन से अलग किए मान चिपकाएँ और माध्य, माध्यिका, बहुलक, योग, न्यूनतम, अधिकतम व परिसर पाएँ।',
    keywords: [
      'average calculator',
      'mean median mode calculator',
      'arithmetic mean calculator',
      'median calculator',
      'mode calculator',
      'average of numbers',
    ],
    primaryKeyword: 'average calculator',
    intro:
      'Find the mean, median and mode of a list of numbers with this average calculator. Type or paste values separated by commas, spaces or line breaks, and the tool returns the sum, count, centre values, minimum, maximum and range instantly. Entries that are not numbers are flagged instead of silently ignored.',
    about: [
      'The arithmetic mean is what most people mean by average: add every value and divide by how many there are. For 12, 15, 18 and 22, the sum is 67 and the mean is 67 ÷ 4 = 16.75. The mean uses every number, so a single unusually large or small entry can pull it noticeably in one direction.',
      'The median is the middle value once the list is sorted. With an odd count it is the central number; with an even count it is halfway between the two middle values, so the median of 12, 15, 18 and 22 is (15 + 18) ÷ 2 = 16.5. The mode is the value that appears most often. A list may have no mode when every value occurs once, one mode, or several modes when values tie.',
      'The range, largest minus smallest, gives a quick sense of spread: 22 − 12 = 10 above. These figures are useful for exam marks, monthly expenses, temperatures, delivery times or cricket scores. Commas, spaces and new lines all work as separators, so a column copied from a spreadsheet can be pasted directly, though thousands separators such as 1,200 should be written as 1200. Calculations are rounded to ten decimal places for display and stay on your device.',
    ],
    features: [
      'Returns mean, median, mode, sum, count, minimum, maximum and range together',
      'Accepts commas, spaces, tabs or line breaks as separators',
      'Supports negative numbers, decimals and scientific notation such as 1e3',
      'Lists unrecognised entries in a warning while still averaging the valid numbers',
      'Handles several modes, no mode and single-value lists without errors',
      'Keeps every value in the page — no list is uploaded or stored, and it works offline',
    ],
    howTo: [
      'Type or paste your numbers into the box, separated by commas, spaces or new lines.',
      'If any entries are not numbers, read the warning listing them.',
      'Check the mean, median and mode cards for the different kinds of average.',
      'Use count, sum, minimum, maximum and range to judge how spread out the list is.',
      'Copy the working line or press Reset to start a fresh list.',
    ],
    faq: [
      {
        q: 'How do I calculate the average of a list of numbers?',
        a: 'Add all the numbers together and divide by how many numbers there are. The average of 12, 15, 18 and 22 is 67 ÷ 4 = 16.75, because the sum is 67 and there are four values.',
      },
      {
        q: 'What is the difference between mean, median and mode?',
        a: 'The mean adds and divides, the median takes the middle value of the sorted list, and the mode is the most frequent value. The mean is sensitive to outliers, while the median and mode are more resistant.',
      },
      {
        q: 'How do I find the median with an even number of values?',
        a: 'Sort the numbers and take the average of the two middle ones. In 12, 15, 18 and 22 the middle pair is 15 and 18, so the median is (15 + 18) ÷ 2 = 16.5.',
      },
      {
        q: 'Can a list have more than one mode?',
        a: 'Yes. If several values tie for the highest frequency, each of them is a mode. The list 1, 2, 2, 3, 3, 4 is bimodal with modes 2 and 3. When no value repeats, the tool reports no mode.',
      },
      {
        q: 'Why does my average show as 16.75 instead of 16.8?',
        a: 'The calculator shows up to four decimal places rather than rounding to a fixed number of digits, so exact decimals such as 16.75 are preserved. Copy the value if you need full precision in another document.',
      },
      {
        q: 'Can I paste numbers from Excel or Google Sheets?',
        a: 'Yes. Copy a column or row and paste it in; tabs, new lines and spaces all separate values. Avoid thousands separators, though, because 1,200 would be read as two separate numbers, 1 and 200.',
      },
      {
        q: 'Does the average calculator accept negative and decimal numbers?',
        a: 'It does. Negative values such as −5, decimals such as 2.75 and scientific notation such as 1e3 are all recognised, and the median is taken from the sorted list including those negatives and decimals.',
      },
    ],
    related: ['percentage-calculator', 'ratio-calculator', 'salary-calculator', 'simple-interest-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'tip-calculator',
    name: 'Tip Calculator',
    category: 'calculators',
    title: buildToolTitle('Tip Calculator', 'calculators'),
    description:
      'Free tip calculator: enter a bill, pick a 5–20% preset or custom tip, and split the total and tip evenly between up to 50 people — rupee amounts to the paisa.',
    nameHi: 'टिप कैलकुलेटर',
    descriptionHi: 'मुफ़्त टिप कैलकुलेटर: बिल डालें, 5–20% प्रीसेट या कस्टम टिप चुनें, और कुल व टिप को 50 लोगों तक में बराबर बाँटें — रुपये पैसे तक सटीक।',
    keywords: [
      'tip calculator',
      'tip split calculator',
      'bill splitter calculator',
      'restaurant tip calculator',
      'split bill with tip',
      'gratuity calculator',
    ],
    primaryKeyword: 'tip calculator',
    intro:
      'Work out gratuity and share a bill with this tip calculator. Enter the bill amount in rupees, choose a preset or type a custom percentage, and set how many people are splitting the bill to see the tip, the total and each person’s share. Amounts are rounded to the nearest paisa.',
    about: [
      'A tip is a simple percentage of the bill. Multiply the bill by the tip rate and divide by 100: 10% of ₹1,200 is ₹120, and the total becomes ₹1,320. The tip is always calculated on the bill amount you enter. In India, service charges are sometimes already added to restaurant bills, so check the receipt before tipping on top of it.',
      'Splitting adds one more step. Divide the full total by the number of people to get each person’s share, or divide just the tip to see how much of each contribution is gratuity. For four diners sharing ₹1,320, each pays ₹330, of which ₹30 is tip. Splitting the tip and the bill separately avoids the common mistake of taking a percentage of an already tip-inclusive total.',
      'The preset buttons cover the percentages seen most often at restaurants, from 5% for light service to 20% for excellent service, and the custom field accepts any rate between 0 and 100, including decimals such as 12.5. Each result is rounded to two decimal places on its own, so when a group splits an awkward amount the rounded shares can differ by a paisa from the exact figure. Nothing you enter is sent anywhere, and the calculator continues to work without internet.',
    ],
    features: [
      'One-tap tip presets for 5%, 10%, 15%, 18% and 20%, plus a custom rate',
      'Shows tip amount, total bill, total per person and tip per person',
      'Splits bills between 1 and 50 people with whole-number validation',
      'Rounds every rupee value to two decimal places and displays Indian-style grouping',
      'Copy-ready working line explaining the tip, total and division steps',
      'Works offline, which helps when a restaurant has weak mobile signal',
    ],
    howTo: [
      'Enter the bill amount in rupees before any tip is added.',
      'Tap a preset such as 10% or 15%, or type your own tip percentage.',
      'Set the number of people sharing the bill, from 1 to 50.',
      'Review the tip, total, per-person total and per-person tip cards.',
      'Share the per-person figure or copy the working line to settle up with the group.',
    ],
    faq: [
      {
        q: 'How do I calculate a tip on a bill?',
        a: 'Multiply the bill by the tip percentage and divide by 100. A 15% tip on ₹800 is 800 × 15 ÷ 100 = ₹120, making the total ₹920 before any other charges.',
      },
      {
        q: 'How do I split a bill with tip between friends?',
        a: 'Add the tip to the bill, then divide by the number of people. If ₹1,200 earns a ₹120 tip, the total of ₹1,320 shared by four friends comes to ₹330 per person, including ₹30 of tip each.',
      },
      {
        q: 'Are tip presets based on Indian restaurant norms?',
        a: 'The 5% to 20% presets suit most restaurant, café and delivery situations in India, where tipping is voluntary. Many restaurants add a 5% to 10% service charge to the bill, so confirm whether it is already included.',
      },
      {
        q: 'What should I do when the restaurant adds a service charge?',
        a: 'A service charge on the bill usually covers the tip, so check whether it is included. If it is, set the tip to 0% or enter a smaller percentage for extra service rather than tipping on the full total.',
      },
      {
        q: 'Can I use the tip calculator for a taxi or delivery?',
        a: 'Yes. Enter the metered fare or order value as the bill and choose any percentage. Rounding up to the next ₹10 is common for cab drivers and delivery riders, which often works out to roughly 10%.',
      },
      {
        q: 'Why does the per-person amount not match my calculator exactly?',
        a: 'Every figure is rounded to the nearest paisa independently. Splitting an odd amount such as ₹115 between seven people gives ₹16.43 each, and multiplying that back gives ₹115.01 because of the rounding, which is normal.',
      },
      {
        q: 'What is a normal tip at a restaurant in India?',
        a: 'There is no rule, but 10% is a widely accepted starting point for good table service, with 15% to 20% for excellent service. Small cafés and takeaway counters are often not tipped at all.',
      },
    ],
    related: ['percentage-calculator', 'discount-calculator', 'gst-calculator', 'ratio-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'date-difference-calculator',
    name: 'Date Difference Calculator',
    category: 'calculators',
    title: buildToolTitle('Date Difference Calculator', 'calculators'),
    description:
      'Free date difference calculator: count years, months and days between two dates, plus total days, weeks, hours and weekdays (Mon–Fri), with an end-date toggle.',
    nameHi: 'तारीख़ अंतर कैलकुलेटर',
    descriptionHi: 'मुफ़्त तारीख़ अंतर कैलकुलेटर: दो तारीखों के बीच वर्ष, महीने और दिन, साथ में कुल दिन, सप्ताह, घंटे और कार्यदिवस (सोम–शुक्र), एंड-डेट विकल्प के साथ गिनें।',
    keywords: [
      'date difference calculator',
      'days between dates',
      'date duration calculator',
      'working days calculator',
      'weekdays between dates',
      'date calculator in days',
    ],
    primaryKeyword: 'date difference calculator',
    intro:
      'Measure the gap between two calendar dates with this date difference calculator. It reports the difference in years, months and days, along with total days, weeks, hours and the number of weekdays (Monday to Friday). You can also choose whether the end date itself counts as part of the span.',
    about: [
      'Counting days between two dates looks trivial until months of different lengths and leap years get involved. This tool converts both dates to UTC midnight and subtracts, so the answer is a whole number of days that never shifts because of time zones, daylight saving or the clock time on your device. From 1 January 2026 to 31 January 2026 there are 30 days; tick “Include the end date” and the count becomes 31.',
      'The calendar breakdown works from the start date. It counts whole months, clamping to the last day when the target month is shorter: 31 January plus one month is 28 February in a normal year and 29 February in a leap year. From 31 January 2025 to 1 March 2025 the result is therefore 1 month and 1 day, not 1 month and 4 days. Days left over are counted from that anchor to the end date.',
      'Weekdays are the Monday-to-Friday dates inside the counted range, which is useful for project deadlines, notice periods, rental agreements and leave planning, though public holidays are not deducted. Total hours are simply total days × 24, a convenient approximation that ignores daylight-saving shifts. The end date is left out by default, matching the usual “days until” question; tick the checkbox to treat both dates as full days. Swap the dates with one button if the end falls first.',
    ],
    features: [
      'Shows the difference in calendar years, months and days plus total days',
      'Converts total days into weeks with leftover days and approximate hours',
      'Counts Monday-to-Friday weekdays inside the chosen range',
      'Optional Include the end date tick adds one day to every figure',
      'Swap button fixes a reversed range, and Today + 30 days restores a sample',
      'Date arithmetic runs locally in UTC, so it works offline and ignores device time zones',
    ],
    howTo: [
      'Pick a start date and an end date using the calendar fields, or keep the default today-to-plus-30 range.',
      'Tick Include the end date if both the first and last day should count.',
      'Read the calendar difference card for years, months and days.',
      'Check total days, weeks plus days, approximate hours and weekdays in the cards below.',
      'Press Swap dates if the range is backwards, or Reset to restore the default example and untick the checkbox.',
    ],
    faq: [
      {
        q: 'How do I calculate the number of days between two dates?',
        a: 'Subtract the earlier date from the later one. Counting in UTC avoids clock and time-zone errors, so 1 January 2026 to 31 January 2026 is exactly 30 days. Tick Include the end date to make it 31.',
      },
      {
        q: 'What does Include the end date mean?',
        a: 'By default the end date is not counted, so a start and end on the same day give zero days. Ticking the box adds one day, making a same-day range one day long and including the end date in the weekday count.',
      },
      {
        q: 'How are the years, months and days worked out?',
        a: 'The tool counts whole calendar months from the start date, then counts leftover days. When the matching day does not exist in a shorter month, it uses that month’s last day, so 31 January plus one month is 28 or 29 February.',
      },
      {
        q: 'Are weekends excluded from the total days?',
        a: 'No. Total days counts every calendar day. A separate Weekdays card counts only Monday to Friday dates in the range, so a Saturday-to-Monday span with the end excluded shows two total days and zero weekdays.',
      },
      {
        q: 'Does the calculator account for leap years?',
        a: 'Yes. February gains a 29th day in 2024, 2028, 2032 and other leap years, and the day count reflects that. From 28 February 2024 to 1 March 2024 is two days, compared with one day in a non-leap year.',
      },
      {
        q: 'Why is the total hours figure described as approximate?',
        a: 'It multiplies the number of calendar days by 24, which is exact for planning. Real elapsed time can be one hour shorter or longer in places that observe daylight saving, because the clocks change between the two dates.',
      },
      {
        q: 'Are public holidays or working days deducted?',
        a: 'Only Saturdays and Sundays are left out of the weekday count; gazetted and regional holidays are not known to the tool. If you are counting office working days, subtract the holidays that fall inside your range yourself.',
      },
    ],
    related: ['age-calculator', 'unix-timestamp-converter', 'time-converter', 'compound-interest-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
