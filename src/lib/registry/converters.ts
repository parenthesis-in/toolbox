import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Unit converters, part A (Phase 2, 4 tools): Length, Weight, Temperature, Area.
 *   - length-converter
 *   - weight-converter
 *   - temperature-converter
 *   - area-converter
 */
export const converterTools: ToolEntry[] = [
  {
    slug: 'length-converter',
    name: 'Length Converter',
    category: 'converters',
    title: buildToolTitle('Length Converter', 'converters'),
    description:
      'Free length converter for millimetres, centimetres, metres, kilometres, inches, feet, yards, miles and nautical miles — exact factors and a full table.',
    nameHi: 'लंबाई कन्वर्टर',
    descriptionHi: 'मिलीमीटर, सेंटीमीटर, मीटर, किलोमीटर, इंच, फ़ीट, गज, मील और नॉटिकल मील के लिए मुफ़्त लंबाई कन्वर्टर — सटीक गुणक और पूरी तालिका।',
    keywords: [
      'length converter',
      'km to miles',
      'cm to inches',
      'feet to metres',
      'metres to feet',
      'distance converter',
    ],
    primaryKeyword: 'length converter',
    intro:
      'Convert distances between millimetres, centimetres, metres, kilometres, inches, feet, yards, miles and nautical miles with this free length converter. Type a value once and read the equivalent in every unit, with the exact factor behind the arithmetic shown alongside. A swap button reverses the direction instantly, and a reference table covers all nine units at a glance.',
    about: [
      'Metric units step in powers of ten: 1 metre equals 100 centimetres or 1,000 millimetres, and 1 kilometre is 1,000 metres. Imperial units use the international definitions agreed in 1959, which tie them exactly to metric values: 1 inch is 2.54 centimetres, 1 foot is 0.3048 metres, 1 yard is 0.9144 metres and 1 mile is 1609.344 metres. The nautical mile is a separate unit of 1,852 metres, matching one minute of latitude and used in aviation and shipping.',
      'Because every factor is exact, the converter does not drift between systems; it multiplies your value by the source unit’s metre factor and divides by the target factor. Results are displayed to eight significant digits, which trims floating-point artefacts such as 12.000000000000002 to 12 while keeping enough precision for survey measurements, DIY drawings and race paces. Very small or very large magnitudes switch to exponent notation instead of printing a long run of zeros. Negative values are accepted, so signed changes such as a 5 km decrease still convert cleanly.',
      'Typical uses include checking a running distance in miles before a marathon, converting a property plot measured in feet, reading a product specification that mixes centimetres and inches, or comparing flight distances in nautical miles. Type a value or pick units and the conversion card, formula line and all-units table update immediately; press Swap to reverse the units or Clear to empty the field. Every calculation runs inside this page, so the tool stays available without a network connection and your entries are never transmitted.',
    ],
    features: [
      'Nine units spanning metric, imperial and nautical distance measurements',
      'Exact metre-based factors: 1 in = 2.54 cm, 1 ft = 0.3048 m, 1 mi = 1609.344 m, 1 nmi = 1852 m',
      'Instant two-column conversion with a one-tap Swap button for reversing direction',
      'All-units reference table showing the entered length in every supported unit',
      'Copy button for the result and a visible equation explaining each conversion',
      'Results rounded to eight significant digits so floating-point noise never appears',
      'Works offline after first load; no length you type leaves the device',
    ],
    howTo: [
      'Enter a distance in the From value box — decimals and negative numbers are both accepted.',
      'Choose the source unit from the From unit dropdown, such as kilometres or feet.',
      'Pick the target unit in the To unit dropdown; the result appears immediately.',
      'Read the equation and the all-units table underneath to compare related measurements.',
      'Use Swap units to reverse the conversion, Copy to save the answer, or Reset to return to 1 km → mi.',
    ],
    faq: [
      {
        q: 'How many kilometres are in a mile?',
        a: 'One mile is exactly 1.609344 kilometres, so 5 miles is 8.04672 kilometres and a marathon of 26.219 miles works out to 42.195 kilometres. The factor comes from the international definition of the mile as 1609.344 metres.',
      },
      {
        q: 'How do I convert centimetres to inches?',
        a: 'Divide the centimetre value by 2.54, because one inch is exactly 2.54 centimetres. For instance, 30 cm ÷ 2.54 = 11.811 inches. Enter the number, pick centimetres as the source and inches as the target to get the same answer.',
      },
      {
        q: 'What is the difference between a mile and a nautical mile?',
        a: 'A statute mile is 1,609.344 metres, while a nautical mile is exactly 1,852 metres — about 15% longer. Nautical miles match one minute of arc of latitude and are standard for aviation and marine navigation; land distances use statute miles.',
      },
      {
        q: 'Why does the result show eight digits?',
        a: 'Rounding to eight significant digits keeps answers accurate for practical measurement while hiding floating-point noise such as 12.000000000000002. Very large or very small results switch to scientific notation like 1e+15, so long strings of zeros never fill the table.',
      },
      {
        q: 'How many feet are in a metre?',
        a: 'One metre equals about 3.2808399 feet, since a foot is defined as exactly 0.3048 metres. Going the other way, one foot is 0.3048 metres or 30.48 centimetres, and 1 yard (three feet) is 0.9144 metres.',
      },
      {
        q: 'Can I convert negative lengths or decimals?',
        a: 'Yes. The arithmetic is linear, so negative values and decimal inputs convert with the same exact factors as whole numbers. A change of −2 km becomes −1.2427424 miles, which is handy when a difference or displacement carries a sign.',
      },
      {
        q: 'Is this length converter safe to use offline?',
        a: 'Once the page has loaded, the converter needs no connection because every factor is stored in the page itself. Airplane mode, a train tunnel or a restricted office network will not stop conversions, and nothing you type is uploaded or saved to a server.',
      },
    ],
    related: ['area-converter', 'weight-converter', 'speed-converter', 'volume-converter', 'ratio-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'weight-converter',
    name: 'Weight Converter',
    category: 'converters',
    title: buildToolTitle('Weight Converter', 'converters'),
    description:
      'Free weight converter for milligrams, grams, kilograms, metric tonnes, ounces, pounds, stone and US short tons — exact factors and an all-units table.',
    nameHi: 'वज़न कन्वर्टर',
    descriptionHi: 'मिलीग्राम, ग्राम, किलोग्राम, मीट्रिक टन, औंस, पाउंड, स्टोन और US शॉर्ट टन के लिए मुफ़्त वज़न कन्वर्टर — सटीक गुणक और सभी इकाइयों की तालिका।',
    keywords: [
      'weight converter',
      'kg to lbs',
      'lbs to kg',
      'grams to ounces',
      'pounds to kilograms',
      'mass converter',
    ],
    primaryKeyword: 'weight converter',
    intro:
      'Switch between milligrams, grams, kilograms, metric tonnes, ounces, pounds, stone and US short tons using this free weight converter. Enter a mass in either system and see the answer at once, along with a table of every unit and the exact factor used. Swap reverses the units in one tap.',
    about: [
      'Mass in the metric system climbs in steps of one thousand: 1,000 milligrams make a gram, 1,000 grams make a kilogram and 1,000 kilograms make a metric tonne. The imperial and US customary weights are defined from the same standard pound: one ounce is 28.349523125 grams, one pound is exactly 453.59237 grams, one stone is 14 pounds (6.35029318 kilograms) and one US short ton is 2,000 pounds, or 907.18474 kilograms. Britain and Ireland still quote body weight in stone, while US recipes favour ounces and pounds; the converter handles both conventions.',
      'The calculation is a multiplication and a division: the entered figure is multiplied by the source unit’s gram factor and then divided by the target unit’s factor. Because those factors are fixed internationally, 70 kilograms always reads as 154.32358 pounds to eight significant digits, and 1 pound is always 453.59237 grams. Display rounding removes floating-point artefacts — 14.000000000000002 shows as a clean 14 — and magnitudes beyond the everyday range switch to scientific notation so tiny values such as one milligram in short tons stay readable.',
      'Use it to convert a body weight, check a parcel against a courier’s pound limit, scale a recipe between grams and ounces, or compare a freight load in metric tonnes with US short tons. The result card, formula line and full table refresh as you type; the Copy button grabs the answer for a message or spreadsheet. All arithmetic is carried out locally by this page, so the tool works with no connection and never sends your figures anywhere.',
    ],
    features: [
      'Eight mass units covering metric, imperial and US customary measures',
      'Exact gram factors: 1 oz = 28.349523125 g, 1 lb = 453.59237 g, 1 US short ton = 907.18474 kg',
      'Two-pan layout with From value, From unit, To unit and a large copyable result',
      'Swap button flips the conversion direction without retyping your number',
      'All-units table lists the entered mass in milligrams through US short tons',
      'Eight-significant-digit formatting removes floating-point noise like 14.000000000000002',
      'Runs entirely offline inside the browser tab; nothing is uploaded or logged',
    ],
    howTo: [
      'Type the mass you want to convert into the From value field — for example 70 for a body weight.',
      'Pick the unit you are starting from, such as kilograms, pounds or ounces.',
      'Select the unit you want in the To unit dropdown and read the large result box.',
      'Check the formula line to see the conversion written out, then scroll the all-units table for alternatives.',
      'Tap Swap units to invert the pair, Copy to take the result, or Reset to bring back 70 kg → lb.',
    ],
    faq: [
      {
        q: 'How many pounds are in a kilogram?',
        a: 'One kilogram equals about 2.2046226 pounds, because a pound is exactly 453.59237 grams. To go from kilograms to pounds, multiply by 2.2046226; to reverse it, multiply pounds by 0.45359237 to get kilograms.',
      },
      {
        q: 'How do I convert pounds to kilograms?',
        a: 'Multiply the pound figure by 0.45359237. For example, 150 lb × 0.45359237 = 68.038856 kg. Enter the pounds value, choose pounds as the source unit and kilograms as the target, and the converter performs that multiplication for you.',
      },
      {
        q: 'Is a US short ton the same as a metric tonne?',
        a: 'No. A metric tonne is 1,000 kilograms, while a US short ton is 2,000 pounds, about 907.18474 kilograms — roughly 10% lighter. The converter lists both separately under their own names so the two are never confused.',
      },
      {
        q: 'Why is stone pluralised as stone?',
        a: 'In British usage a person weighing 12 stone says “12 stone”, not “12 stones”, so the converter follows that convention in its sentence labels. One stone is 14 pounds, or 6.35029318 kilograms, and 12 stone therefore equals 76.203518 kilograms.',
      },
      {
        q: 'How many grams are in an ounce?',
        a: 'One international avoirdupois ounce is exactly 28.349523125 grams, so 100 grams is roughly 3.5273962 ounces. Sixteen ounces make one pound, which is why an ounce is one-sixteenth of 453.59237 grams.',
      },
      {
        q: 'Does the tool handle decimal or negative weights?',
        a: 'Both are fine. Decimal inputs such as 2.5 kg or 0.75 lb convert to the same precision as whole numbers, and negative values follow the linear arithmetic without error, useful for signed adjustments like a −3 kg change in stock.',
      },
      {
        q: 'Are my weights sent to a server?',
        a: 'No. Each conversion happens in JavaScript on your own device, and the page contains the complete factor table it needs. That also means the tool keeps working when you are offline, after the page has loaded once in your browser.',
      },
    ],
    related: ['length-converter', 'temperature-converter', 'volume-converter', 'bmi-calculator', 'ratio-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'temperature-converter',
    name: 'Temperature Converter',
    category: 'converters',
    title: buildToolTitle('Temperature Converter', 'converters'),
    description:
      'Free temperature converter for Celsius, Fahrenheit, Kelvin and Rankine. Convert °C to °F and back, with exact formulas and an absolute-zero warning.',
    nameHi: 'तापमान कन्वर्टर',
    descriptionHi: 'सेल्सियस, फ़ारेनहाइट, केल्विन और रैंकिन के लिए मुफ़्त तापमान कन्वर्टर। °C को °F में और वापस बदलें, सटीक सूत्रों और परम शून्य चेतावनी के साथ।',
    keywords: [
      'temperature converter',
      'celsius to fahrenheit',
      'fahrenheit to celsius',
      'kelvin converter',
      'c to f',
      'rankine converter',
    ],
    primaryKeyword: 'temperature converter',
    intro:
      'Convert temperatures between Celsius, Fahrenheit, Kelvin and Rankine with this free temperature converter. Type a reading in any scale to see it on the other three immediately, with the exact formula shown and a clear warning if the value falls below absolute zero. A single tap swaps the direction, and the reference table covers every scale.',
    about: [
      'Temperature scales are affine rather than purely proportional: their zero points sit at different places and their degrees differ in size. Celsius puts 0 °C at water’s freezing point and 100 °C at its boiling point at standard pressure, while Fahrenheit uses 32 °F and 212 °F for the same pair. That gives the conversion °F = °C × 9/5 + 32, so a change of 1 °C equals a change of 1.8 °F. Kelvin and Rankine are absolute scales with the same degree sizes as Celsius and Fahrenheit, shifted so that zero falls at absolute zero.',
      'Absolute zero, the coldest temperature physically attainable, is −273.15 °C, −459.67 °F, 0 K or 0 °R. Every conversion here passes through Celsius: Fahrenheit readings subtract 32 and multiply by 5/9, Kelvin subtracts 273.15, and Rankine subtracts 491.67 before the same 5/9 step. If you enter a number colder than that limit, the result is flagged with a gentle amber warning; the arithmetic is still displayed so you can see why it is impossible. Results are rounded to eight significant digits to strip floating-point noise.',
      'Handy reference points include −40 °C = −40 °F, where the two scales meet, body temperature near 37 °C = 98.6 °F and room warmth at 20 °C = 68 °F. Home cooks switch oven settings from Celsius recipes, students check homework, travellers read foreign forecasts, and engineers move between Kelvin and Rankine for thermodynamics calculations. The converter runs locally inside the tab, so your readings stay private and it keeps working offline.',
    ],
    features: [
      'Four scales: Celsius, Fahrenheit, Kelvin and Rankine',
      'Affine formulas handled exactly, with °F = °C × 9/5 + 32 and K = °C + 273.15',
      'Gentle amber warning when an entered temperature falls below absolute zero',
      'Swap button reverses the pair; all-scale table shows the reading on every scale',
      'Visible formula line explains the conversion, with one-click copy of the result',
      'Formatted to eight significant digits; blanks show “—” and never NaN',
      'Calculations stay on the device and keep working without a network connection',
    ],
    howTo: [
      'Enter a temperature in the From value box — negative numbers such as −40 are accepted.',
      'Choose the starting scale (Celsius, Fahrenheit, Kelvin or Rankine) from the From unit list.',
      'Pick the target scale under To unit and read the converted value in the result box.',
      'Check the formula line to see the affine rule applied, then review the all-scales table.',
      'Use Swap to invert the conversion, Clear to empty the input, or Reset to restore 25 °C → °F.',
    ],
    faq: [
      {
        q: 'How do I convert Celsius to Fahrenheit?',
        a: 'Multiply the Celsius figure by 9/5 (1.8) and add 32. For example, 25 °C × 1.8 = 45, plus 32 gives 77 °F. Water freezes at 0 °C = 32 °F and boils at 100 °C = 212 °F.',
      },
      {
        q: 'How do I convert Fahrenheit to Celsius?',
        a: 'Subtract 32 from the Fahrenheit reading, then multiply by 5/9. A 98.6 °F body temperature becomes 98.6 − 32 = 66.6, and 66.6 × 5/9 = 37 °C. At −40 the two scales meet, since −40 °F is also −40 °C.',
      },
      {
        q: 'What is absolute zero in Celsius, Fahrenheit and Kelvin?',
        a: 'Absolute zero is 0 K, which equals −273.15 °C and −459.67 °F, or 0 °R on the Rankine scale. Nothing can be colder, since molecular motion reaches its minimum there. The converter warns you when a typed temperature falls beneath this limit.',
      },
      {
        q: 'How do I convert Kelvin to Celsius?',
        a: 'Subtract 273.15 from the Kelvin value. A room at 293.15 K is 20 °C, and water boils at 373.15 K (100 °C). Kelvin uses the same degree size as Celsius, so only the zero point shifts; no scaling factor is needed.',
      },
      {
        q: 'What is the Rankine scale used for?',
        a: 'Rankine is an absolute scale used mainly in US engineering, especially thermodynamics and steam tables. Its degrees match Fahrenheit, so 0 °R sits at absolute zero and 491.67 °R equals 32 °F. The converter includes it as a fourth option.',
      },
      {
        q: 'Why is a warning shown below absolute zero?',
        a: 'The formulas still produce a number for inputs like −300 °C or −5 K, but no physical object can reach that state. Rather than refusing the calculation, the tool displays the result with an amber note explaining that it lies below absolute zero.',
      },
      {
        q: 'Does a temperature difference convert the same way as a temperature?',
        a: 'No. Absolute readings use the affine formulas, but a difference of 1 °C equals 1.8 °F, and 1 K equals 1.8 °R. A 10 °C rise therefore matches an 18 °F rise. Convert absolute temperatures directly, then subtract to compare gaps.',
      },
    ],
    related: ['length-converter', 'weight-converter', 'area-converter', 'bmi-calculator', 'percentage-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'area-converter',
    name: 'Area Converter',
    category: 'converters',
    title: buildToolTitle('Area Converter', 'converters'),
    description:
      'Free area converter for square metres, square feet, hectares, acres, square miles and more — with exact factors, a swap button and an all-units table.',
    nameHi: 'क्षेत्रफल कन्वर्टर',
    descriptionHi: 'वर्ग मीटर, वर्ग फ़ुट, हेक्टेयर, एकड़, वर्ग मील और अन्य इकाइयों के लिए मुफ़्त क्षेत्रफल कन्वर्टर — सटीक गुणक, स्वैप बटन और सभी इकाइयों की तालिका के साथ।',
    keywords: [
      'area converter',
      'square feet to square metres',
      'acres to hectares',
      'sq ft to sq m',
      'hectare converter',
      'square metre calculator',
    ],
    primaryKeyword: 'area converter',
    intro:
      'Convert surface areas between square millimetres, square centimetres, square metres, hectares, square kilometres, square inches, square feet, square yards, acres and square miles. This free area converter shows the answer for your chosen pair straight away, the exact relationship between the two units and a handy table covering all ten at once.',
    about: [
      'Every area unit is defined by an exact number of square metres. Metric units follow powers of ten: 1 square metre holds 10,000 square centimetres or 1,000,000 square millimetres, a hectare is 10,000 square metres and a square kilometre is 1,000,000 square metres. Imperial units square the linear definitions, so a square foot is 0.09290304 square metres (144 square inches), a square yard is 0.83612736 square metres (9 square feet), an acre is 4,840 square yards or 4046.8564224 square metres, and a square mile is 640 acres or 2,589,988.110336 square metres.',
      'The converter multiplies your figure by the source unit’s square-metre factor and divides by the target factor, which keeps cross-system results consistent: 1 hectare is about 2.4710538 acres and 1 acre is about 0.40468564 hectares. Displayed answers carry up to eight significant digits, rounding away binary noise such as 100.00000000000001, and extremely small or large results are written in exponent form. Empty inputs produce em dashes rather than NaN, and negative areas are accepted because the arithmetic is linear.',
      'Area conversions come up when buying or renting property, comparing land listings that mix hectares with acres, planning flooring or paint from square-foot measurements, or checking a plot size against local zoning rules. Cities, farms and parks are usually described in hectares or square kilometres, while real-estate portals in the United States and Britain lean on square feet, square yards and acres. The tool calculates inside your browser, never uploads your numbers, and works offline once loaded.',
    ],
    features: [
      'Ten area units from square millimetres to square miles in one dropdown pair',
      'Exact square-metre factors for imperial units: ft² = 0.09290304 m², acre = 4046.8564224 m², mi² = 2,589,988.110336 m²',
      'Swap button reverses the conversion direction and keeps your entered value',
      'Scrollable all-units table lists the area in every supported unit, marking source and target rows',
      'Visible equation and fixed unit relationship for checking the maths by hand',
      'Result formatted to eight significant digits with one-click Copy',
      'No sign-up, no uploads, and it keeps working offline after the first visit',
    ],
    howTo: [
      'Type the area you want to change into the From value field, such as 1000 for 1,000 square feet.',
      'Select the source unit from the From unit dropdown, for example Square feet (ft²).',
      'Choose the target unit under To unit, such as square metres, hectares or acres.',
      'Read the result, the equation below it and the all-units table for the same area on every scale.',
      'Use Swap units to flip the pair, Copy to save the result, and Reset to return to 1,000 sq ft → m².',
    ],
    faq: [
      {
        q: 'How many square feet are in a square metre?',
        a: 'One square metre equals about 10.76391 square feet, because each foot is 0.3048 metres and squaring that factor gives 0.09290304 square metres per square foot. Multiply square metres by 10.76391, or divide square feet by the same number to reverse it.',
      },
      {
        q: 'How big is an acre in square metres?',
        a: 'One acre is exactly 4,046.8564224 square metres, which is 4,840 square yards or 43,560 square feet. Historically it was the area a yoke of oxen could plough in a day; today it remains the standard lot size for US land listings.',
      },
      {
        q: 'How many acres are in a hectare?',
        a: 'One hectare is 10,000 square metres, equal to about 2.4710538 acres. Conversely, an acre is roughly 0.40468564 hectares. To convert hectares to acres quickly, multiply by 2.471; to go the other way, multiply acres by 0.4047.',
      },
      {
        q: 'How many square feet are in a square yard?',
        a: 'Nine. A yard is three feet long, so a square yard measures 3 × 3 = 9 square feet. In metric terms a square yard is 0.83612736 square metres and a square foot is 0.09290304 square metres, both fixed by the 1959 yard definition.',
      },
      {
        q: 'Why do results show exponent notation for very small areas?',
        a: 'Converting one square millimetre to square miles gives about 3.8610216 × 10⁻¹³, which needs a long string of zeros in decimal form. Below 1e-9 the converter switches to compact exponential notation such as 3.8610216e-13 so the value stays short and copyable.',
      },
      {
        q: 'Are negative area values allowed?',
        a: 'Yes, although a real plot cannot have negative area, the formulas remain valid for signed values. This can be useful in calculations involving differences or flux, where a change of −2 hectares converts to −20,000 square metres exactly like a positive value would.',
      },
      {
        q: 'Is the area converter free and private?',
        a: 'It is free with no account or limit, and every calculation happens in your browser tab. Your figures are never posted to a server, so the converter also runs without an internet connection once the page has loaded and been cached.',
      },
    ],
    related: ['length-converter', 'volume-converter', 'weight-converter', 'percentage-calculator', 'ratio-calculator'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
