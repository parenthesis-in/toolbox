import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Unit converters, part C (Phase 3, 4 tools): Pressure, Energy, Power, Frequency.
 *   - pressure-converter
 *   - energy-converter
 *   - power-converter
 *   - frequency-converter
 */
export const converterP3Tools: ToolEntry[] = [
  {
    slug: 'pressure-converter',
    name: 'Pressure Converter',
    category: 'converters',
    title: buildToolTitle('Pressure Converter', 'converters'),
    description:
      'Free pressure converter for pascals, bars, psi, atmospheres, torr, mmHg, inHg and kgf/cm² — exact factors, plus a swap button and a full all-units table.',
    nameHi: 'दबाव कन्वर्टर',
    descriptionHi: 'पास्कल, बार, psi, वायुमंडल, torr, mmHg, inHg और kgf/cm² के लिए मुफ़्त दबाव कन्वर्टर — सटीक गुणक, स्वैप बटन और सभी इकाइयों की पूरी तालिका।',
    keywords: [
      'pressure converter',
      'bar to psi',
      'psi to bar',
      'kpa to psi',
      'mmhg to atm',
      'pressure unit conversion',
    ],
    primaryKeyword: 'pressure converter',
    intro:
      'Use this free pressure converter to switch between pascals, bars, psi, atmospheres, torr, millimetres of mercury and other common pressure units. Enter a figure once and read the equivalent in every supported unit, with the exact pascal factor behind the arithmetic shown alongside. Swap reverses the pair in one tap.',
    about: [
      'The pascal is the SI derived unit of pressure: one newton of force spread over one square metre. Metric units build on it in steps of a thousand, so 1 kilopascal is 1,000 pascals and 1 megapascal is 1,000,000 pascals. Meteorologists and engineers still work in bars: one bar is exactly 100,000 pascals and a millibar is 100 pascals, which is why a forecast of 1,013.25 millibars is another way of writing one standard atmosphere, 101,325 pascals. The kilogram-force per square centimetre, 98,066.5 pascals, is the older technical atmosphere still found on some gauges.',
      'Anglophone countries measure tyre pressure, hydraulics and steam in pounds per square inch. A pound-force of 4.4482216152605 newtons acting on one square inch (0.00064516 square metres) gives the exact factor 6,894.757293168 pascals per psi. Mercury columns are defined separately: one conventional millimetre of mercury equals 133.322387415 pascals and one inch of mercury equals 3,386.389 pascals, while the torr is exactly 1/760 of a standard atmosphere, or 133.322368421 pascals. The torr and the millimetre therefore differ by about one part in seven million, and both entries are kept so precision work is never misled.',
      'Each conversion multiplies your value by the source unit’s pascal factor and divides by the target factor, so 1 bar becomes 14.503774 psi, 100 kilopascals and 750.06168 torr. Displayed results are rounded to eight significant digits to remove floating-point noise, with scientific notation for extreme values. Typical tasks include checking tyre inflation, reading vacuum gauges, or converting weather reports between millibars and inches of mercury. Every step runs in your browser tab, so the tool keeps working without a signal and your figures stay on your device.',
    ],
    features: [
      'Eleven pressure units spanning metric, mercury-column and imperial engineering scales',
      'Exact pascal definitions, including 1 bar = 100,000 Pa, 1 atm = 101,325 Pa and 1 psi = 6,894.757293168 Pa',
      'Separate torr and millimetre of mercury entries so their tiny definition difference stays visible',
      'Two-panel From/To layout with Swap, Clear and Reset controls and a large copyable answer',
      'All-units table highlighting the chosen pair, plus a worked equation and fixed-factor note',
      'Results rounded to eight significant digits with exponent notation for extreme magnitudes',
      'No accounts, no uploads and no network calls; calculations run on your device',
    ],
    howTo: [
      'Enter the pressure you want to convert in the From value box, such as 2.5 for a tyre reading.',
      'Choose the source unit from the From unit list — for example bar, psi, kPa or mmHg.',
      'Select the target unit under To unit and read the answer in the Result box.',
      'Check the equation and factor note to see which pascal values produced the answer, then scan the all-units table.',
      'Use Swap units to reverse the pair, Clear to empty the value, or Reset to bring back 1 bar → psi.',
    ],
    faq: [
      {
        q: 'How do I convert bar to psi?',
        a: 'Multiply the bar value by 14.503774, since one bar is 100,000 pascals and one psi is 6,894.757293168 pascals. For example, 2.5 bar equals 36.259434 psi and 10 bar equals 145.03774 psi. The converter applies those exact factors.',
      },
      {
        q: 'How many pascals are in one atmosphere?',
        a: 'One standard atmosphere is exactly 101,325 pascals, or 1,013.25 hectopascals. That also equals 1.01325 bar, 760 torr and about 14.695949 psi. Meteorologists usually quote the same pressure as 1,013.25 millibars on a weather map.',
      },
      {
        q: 'Is a torr the same as a millimetre of mercury?',
        a: 'Almost, but not exactly. A torr is 1/760 of a standard atmosphere, or 133.32237 pascals, while the conventional millimetre of mercury is 133.322387415 pascals. The gap is roughly one part in seven million, so they differ only at high precision.',
      },
      {
        q: 'How do I convert psi to bar?',
        a: 'Divide pounds per square inch by 14.503773773, or multiply by 0.068947572932. For instance, 32 psi is about 2.2063 bar and 100 psi is about 6.8948 bar. Choose psi as the source, bar as the target and the tool does the division.',
      },
      {
        q: 'What is the difference between kgf/cm² and psi?',
        a: 'One kilogram-force per square centimetre is 98,066.5 pascals, which equals about 14.223343 psi. Both measure force over area, but kgf/cm² uses a kilogram mass under standard gravity on a square centimetre, and psi uses a pound-force on a square inch.',
      },
      {
        q: 'Why does tyre pressure use both bar and psi?',
        a: 'Tyre makers in Europe usually print kilopascals or bar, while American and British gauges favour psi. Typical car tyres sit near 2.2 to 2.5 bar, roughly 32 to 36 psi. Enter the sidewall figure to check a gauge marked in the other unit.',
      },
      {
        q: 'Is this pressure converter accurate for engineering work?',
        a: 'It uses exact definition-based factors stored in the page and keeps full double precision until display, then rounds to eight significant digits. That is plenty for gauges, HVAC balancing and coursework, though certified safety calculations should still be verified against the relevant standard.',
      },
    ],
    related: ['energy-converter', 'power-converter', 'length-converter', 'area-converter', 'weight-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'energy-converter',
    name: 'Energy Converter',
    category: 'converters',
    title: buildToolTitle('Energy Converter', 'converters'),
    description:
      'Free energy converter for joules, kilojoules, calories, kilocalories, kWh, electronvolts, BTU and more — exact factors and a full reference table.',
    nameHi: 'ऊर्जा कन्वर्टर',
    descriptionHi: 'जूल, किलोजूल, कैलोरी, किलोकैलोरी, kWh, इलेक्ट्रॉनवोल्ट, BTU और अन्य के लिए मुफ़्त ऊर्जा कन्वर्टर — सटीक गुणक और पूरी संदर्भ तालिका।',
    keywords: [
      'energy converter',
      'kwh to kcal',
      'calories to joules',
      'joules to calories',
      'btu to joules',
      'electronvolt converter',
    ],
    primaryKeyword: 'energy converter',
    intro:
      'Convert energy between joules, kilojoules, megajoules, calories, kilocalories, watt-hours, kilowatt-hours, electronvolts, BTU, foot-pounds and therms with this free energy converter. Enter an amount such as 1 kWh and the equivalent in every supported unit appears at once, together with the fixed joule factor behind the answer. Swap flips the pair, and the reference table lists all twelve units.',
    about: [
      'The joule is the SI unit of energy and the hub of every calculation here: one joule is the work done by a force of one newton acting over one metre. The kilojoule and megajoule follow the usual thousand steps, 1,000 and 1,000,000 joules. Electricity is metered in watt-hours: 1 watt-hour is 3,600 joules, so 1 kilowatt-hour equals 3,600,000 joules or 3.6 megajoules, and 1 megawatt-hour equals 3,600,000,000 joules. Food energy uses the thermochemical calorie of exactly 4.184 joules; the Calorie with a capital C on nutrition labels is a kilocalorie, 4,184 joules.',
      'At the atomic scale the electronvolt is the natural unit. Its value was fixed exactly at 1.602176634 × 10⁻¹⁹ joules when the SI definitions were revised in 2019, so a single joule holds about 6.2415091 × 10¹⁸ electronvolts. Heating engineers work in British thermal units: the International Table BTU is 1,055.05585262 joules, and a foot-pound is 1.3558179483314004 joules, the energy of a one-pound-force acting through one foot. The EC therm, used for some gas contracts, is exactly 100,000 BTU or 105,505,585.262 joules; the US therm common in American billing is slightly smaller at 105,480,400 joules, about 0.024% less.',
      'Every conversion multiplies your figure by the source unit’s joule factor and divides by the target unit’s factor, so unit pairs always pass through the same base. Results are rounded to eight significant digits for readability, and electronvolt answers usually appear in scientific notation. The converter is useful for electricity bills, nutrition comparisons, physics homework and heating estimates. It runs entirely in your browser, works offline once loaded and never sends your numbers to a server.',
    ],
    features: [
      'Twelve energy units covering SI, electrical, dietary, atomic and customary scales',
      'Exact definitions: 1 cal = 4.184 J, 1 kWh = 3.6 MJ, 1 BTU = 1,055.05585262 J, 1 eV = 1.602176634 × 10⁻¹⁹ J',
      'Food-label guidance that separates the thermochemical calorie from the dietary kilocalorie',
      'Separate EC therm and US therm explanation, with the EC therm selectable for gas calculations',
      'Two-panel layout with Swap, Clear and Reset, plus grouped unit lists and a large copyable result',
      'Detailed equation line, factor notes and an all-units table highlighting the From and To rows',
      'Scientific notation at tiny and huge magnitudes; all arithmetic stays on your device offline',
    ],
    howTo: [
      'Type the amount of energy into the From value box, or keep the sample of 1 kWh.',
      'Pick the starting unit in the From unit list, such as kilowatt-hour, calorie or electronvolt.',
      'Choose the unit you want under To unit — for example megajoule, kilocalorie or BTU — and read the result.',
      'Look at the equation and factor note below, then compare all twelve units in the table.',
      'Tap Swap units to invert the conversion, Clear to blank the input, or Reset to return to 1 kWh → MJ.',
    ],
    faq: [
      {
        q: 'How many megajoules are in 1 kWh?',
        a: 'Exactly 3.6 megajoules. One kilowatt-hour is 1,000 watts held for 3,600 seconds, which is 3,600,000 joules, and dividing by 1,000,000 gives 3.6 MJ. On a typical electricity bill, 10 kWh therefore equals 36 MJ of energy.',
      },
      {
        q: 'How many calories are in a kilocalorie?',
        a: 'One kilocalorie contains 1,000 thermochemical calories, or 4,184 joules. The word Calorie with a capital C on food packaging means a kilocalorie, so a 250 Calorie snack supplies 250 kcal, about 1,046 kilojoules. This tool lists calorie and kilocalorie separately.',
      },
      {
        q: 'How do I convert joules to electronvolts?',
        a: 'Divide the joule value by 1.602176634 × 10⁻¹⁹, the exact joules in one electronvolt. One joule therefore equals about 6.2415091 × 10¹⁸ eV, while one electronvolt is only 1.6021766 × 10⁻¹⁹ joules. The table shows both directions in scientific notation.',
      },
      {
        q: 'What is the difference between a BTU and a therm?',
        a: 'A therm is a billing unit worth 100,000 BTU. With the International Table BTU of 1,055.05585262 joules, the EC therm listed here equals 105,505,585.262 joules. US utilities use a therm of 105,480,400 joules instead.',
      },
      {
        q: 'Why does the converter use 4.184 joules per calorie?',
        a: 'The thermochemical calorie is defined as exactly 4.184 joules, and that value is standard in chemistry and nutrition labelling. Older 15 °C and International Table calories differ slightly, at 4.1858 and 4.1868 joules, so always check which definition a source uses.',
      },
      {
        q: 'How many kilowatt-hours is one therm of natural gas?',
        a: 'One EC therm equals about 29.307107 kWh, and the smaller US therm comes to about 29.300111 kWh. Pick therm as the source and kilowatt-hour as the target above, then compare the result with your gas bill.',
      },
      {
        q: 'Can I convert negative energy values with this energy converter?',
        a: 'Yes. The arithmetic is strictly linear, so negative amounts convert with the same exact factors as positive ones, which is handy for signed changes such as a stored-energy deficit. The result simply carries the minus sign, and no value ever leaves your browser.',
      },
    ],
    related: ['power-converter', 'frequency-converter', 'temperature-converter', 'time-converter', 'speed-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'power-converter',
    name: 'Power Converter',
    category: 'converters',
    title: buildToolTitle('Power Converter', 'converters'),
    description:
      'Free power converter for watts, kilowatts, megawatts, mechanical and metric horsepower, BTU per hour and refrigeration tons — with exact factors.',
    nameHi: 'पावर कन्वर्टर',
    descriptionHi: 'वाट, किलोवाट, मेगावाट, मैकेनिकल व मीट्रिक हॉर्सपावर, BTU प्रति घंटा और रेफ़्रिजरेशन टन के लिए मुफ़्त पावर कन्वर्टर — सटीक गुणकों के साथ।',
    keywords: [
      'power converter',
      'kw to hp',
      'hp to kw',
      'kw to ps',
      'watts to horsepower',
      'btu per hour to watts',
    ],
    primaryKeyword: 'power converter',
    intro:
      'This free power converter translates watts, kilowatts, megawatts and gigawatts into horsepower, BTU per hour, foot-pounds per second, calories per second and refrigeration tons. Type a rating such as 1 kW to see the mechanical and metric horsepower figures side by side, along with the exact watt factor used for each unit.',
    about: [
      'Power measures how quickly energy is transferred, and the watt is its SI derived unit: one joule per second. Larger metric units step up by a thousand, so 1 kilowatt is 1,000 watts, 1 megawatt is 1,000,000 watts and 1 gigawatt is 1,000,000,000 watts. Power stations are rated in megawatts or gigawatts, while appliances and electric-car chargers use kilowatts or watts. Every conversion here multiplies your figure by the source unit’s watt factor and divides by the target factor, so results stay consistent no matter which pair you choose.',
      'Horsepower comes in more than one size, which is why this power converter labels its two versions in full. Mechanical or imperial horsepower, written hp, is defined as 550 foot-pounds force per second and equals exactly 745.6998715822702 watts; it appears on North American and British car specifications. Metric horsepower, written PS after the German Pferdestärke, is 75 kilogram-force metres per second, or exactly 735.49875 watts, and is still widely used in Europe. The difference is about 1.4%, so 100 PS is roughly 98.6 hp.',
      'Cooling and heating equipment is often rated in BTU per hour, where one International Table BTU is 1,055.05585262 joules, making 1 BTU/h equal 0.29307107017222 watts. A refrigeration ton is simply 12,000 BTU/h, or 3,516.8528420667 watts, originally the cooling power of melting one short ton of ice per day. Smaller mechanical figures use foot-pounds per second (1.3558179483314004 watts) or thermochemical calories per second (4.184 watts). Typical uses include comparing engine outputs, sizing air conditioners or checking motor nameplates. The arithmetic happens inside this page, so it works offline and sends no figures anywhere.',
    ],
    features: [
      'Ten power units: watts, kilowatts, megawatts, gigawatts, two horsepower variants, BTU/h, ft·lbf/s, cal/s and refrigeration tons',
      'Mechanical horsepower (745.6998715822702 W) and metric horsepower (735.49875 W) shown as separate labelled units',
      'Exact thermal factors: 1 BTU/h = 0.29307107017222 W and 1 refrigeration ton = 12,000 BTU/h = 3,516.8528420667 W',
      'Grouped unit selectors for metric, horsepower and thermal or mechanical units',
      'Instant result, worked equation and all-units table with From and To rows highlighted',
      'Copy buttons for the answer and equation, plus Swap, Clear and Reset controls',
      'Scientific notation for tiny or enormous results; all maths runs locally and works offline',
    ],
    howTo: [
      'Enter the power rating in the From value box, or leave the default of 1 kW.',
      'Select the source unit in the From unit list, such as kilowatt, mechanical horsepower or BTU per hour.',
      'Select the target unit under To unit — for example hp, PS, W or refrigeration ton.',
      'Read the result, check the equation and factor note, and compare all ten units in the table below.',
      'Press Swap units to reverse the direction, Clear to empty the value, or Reset to restore 1 kW → hp.',
    ],
    faq: [
      {
        q: 'How many horsepower is 1 kW?',
        a: 'One kilowatt equals about 1.3410221 mechanical horsepower or about 1.3596216 metric horsepower. The gap comes from their definitions: mechanical hp is 745.6998715822702 watts, while metric PS is 735.49875 watts. Pick kilowatt as the source and either horsepower unit as target.',
      },
      {
        q: 'What is the difference between hp and PS?',
        a: 'Mechanical horsepower (hp) is 550 foot-pounds force per second, exactly 745.6998715822702 watts. Metric horsepower (PS) is 75 kilogram-force metres per second, exactly 735.49875 watts. Mechanical horsepower is about 1.4% larger, so a 150 PS engine is roughly 148 hp.',
      },
      {
        q: 'How many watts are in one refrigeration ton?',
        a: 'One refrigeration ton equals 12,000 BTU per hour, or 3,516.8528420667 watts — about 3.52 kW. Despite the name it measures heat-removal rate, not mass; it came from the cooling effect of melting one short ton of ice in a day.',
      },
      {
        q: 'How do I convert BTU per hour to watts?',
        a: 'Multiply BTU per hour by 0.29307107017222, since one International Table BTU is 1,055.05585262 joules over 3,600 seconds. A 12,000 BTU/h air conditioner therefore has about 3,516.85 watts of cooling capacity. Enter any rating above to convert it.',
      },
      {
        q: 'Why are there different horsepower values?',
        a: 'James Watt defined horsepower with horses lifting coal, and countries standardised different multiples. Britain and the United States settled on 550 foot-pounds per second, while Germany and much of Europe used 75 kilogram-force metres per second. Electric horsepower, 746 watts, is a third variant.',
      },
      {
        q: 'How do I convert megawatts to gigawatts?',
        a: 'Divide megawatts by 1,000, since one gigawatt holds 1,000 megawatts. A 1,200 MW reactor therefore produces 1.2 GW, while a 3,000 MW campus would be 3 GW. Pick MW as the source and GW as the target.',
      },
      {
        q: 'Is this power converter private and usable offline?',
        a: 'Yes. Every factor is hard-coded into the page and each calculation runs in JavaScript on your own device, so no power rating you type is uploaded or stored. Once Toolbox has cached the page, the converter keeps working without an internet connection.',
      },
    ],
    related: ['energy-converter', 'pressure-converter', 'speed-converter', 'length-converter', 'temperature-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'frequency-converter',
    name: 'Frequency Converter',
    category: 'converters',
    title: buildToolTitle('Frequency Converter', 'converters'),
    description:
      'Free frequency converter for hertz, kilohertz, megahertz, gigahertz, terahertz, rpm, beats per minute and radians per second — with exact factors.',
    nameHi: 'फ़्रीक्वेंसी कन्वर्टर',
    descriptionHi: 'हर्ट्ज़, किलोहर्ट्ज़, मेगाहर्ट्ज़, गीगाहर्ट्ज़, टेराहर्ट्ज़, rpm, प्रति मिनट बीट और रेडियन प्रति सेकंड के लिए मुफ़्त फ़्रीक्वेंसी कन्वर्टर — सटीक गुणकों के साथ।',
    keywords: [
      'frequency converter',
      'hz to rpm',
      'rpm to hz',
      'mhz to ghz',
      'bpm to hz',
      'rad/s to hz',
    ],
    primaryKeyword: 'frequency converter',
    intro:
      'Use this free frequency converter to move between hertz, kilohertz, megahertz, gigahertz, terahertz, revolutions per minute, beats per minute and radians per second. Enter a figure such as 60 Hz and the answer appears at once, with the exact conversion factor, a worked equation and a table covering every supported unit.',
    about: [
      'Hertz is the SI derived unit of frequency and means one cycle per second, so 1 hertz is simply 1/s. Radio, audio and computing scales climb by factors of one thousand: 1 kilohertz is 1,000 Hz, 1 megahertz is 1,000,000 Hz, 1 gigahertz is 1,000,000,000 Hz and 1 terahertz is 1,000,000,000,000 Hz. FM radio is quoted in megahertz, Wi-Fi and mobile networks in gigahertz, and infrared or optical frequencies in terahertz. Each step is an exact power of ten, so prefix conversions carry no rounding error.',
      'Rotational speed uses revolutions per minute: one revolution is one full cycle and one minute is 60 seconds, so 1 rpm equals 1/60 Hz and 60 rpm equals 1 Hz. A shaft turning at 1,500 rpm completes 25 revolutions per second, or 25 Hz. Beats per minute, written BPM, uses the same arithmetic because a beat is one event per cycle: 120 BPM is 2 Hz. The two stay separate here because one counts shaft rotations and the other counts pulses such as heart rate or musical tempo. Radians per second measure angular frequency instead: one full turn is 2π radians, so 1 rad/s is only 1/(2π) ≈ 0.159155 Hz.',
      'Each conversion scales your value to hertz using the source factor and divides by the target factor, and the table beneath the calculator lists the result in all eight units. Displayed numbers keep eight significant digits and switch to scientific notation for tiny or huge magnitudes. Common tasks include checking motor nameplate speeds, tuning signal generators, converting sample rates and relating tempo to frequency. The tool runs locally in your browser, so it stays available offline and nothing you type is transmitted.',
    ],
    features: [
      'Eight frequency units: hertz, kilohertz, megahertz, gigahertz, terahertz, rpm, BPM and radians per second',
      'rpm and BPM kept as separate labelled units even though both equal 1/60 Hz',
      'Angular frequency handled through f = ω ÷ 2π, so 1 rad/s shows as 0.15915494 Hz',
      'Grouped unit lists for metric prefixes, rotational or rate units and angular units',
      'Two-panel From/To layout with Swap, Clear and Reset plus a large copyable result',
      'Worked equation, fixed-factor note and an all-units table marking the selected rows',
      'Eight-significant-digit formatting with scientific notation for extremes; runs offline on your device',
    ],
    howTo: [
      'Enter a frequency in the From value box, or keep the starting sample of 60 Hz.',
      'Choose the source unit in the From unit list, from hertz and its prefixes to rpm, BPM or rad/s.',
      'Choose the target unit under To unit, such as rpm, megahertz or rad/s.',
      'Read the result, review the equation and factor note, then check the eight-row table.',
      'Use Swap units to invert the pair, Clear to empty the value, or Reset to return to 60 Hz → rpm.',
    ],
    faq: [
      {
        q: 'How many rpm is 60 Hz?',
        a: '60 Hz equals 3,600 rpm, because one hertz is one cycle per second and one minute holds 60 seconds. Multiplying 60 cycles per second by 60 gives 3,600 revolutions per minute, the synchronous speed of a two-pole motor on a 60 Hz supply.',
      },
      {
        q: 'How do I convert rpm to Hz?',
        a: 'Divide revolutions per minute by 60. A 1,500 rpm shaft turns at 25 revolutions per second, or 25 Hz, while 3,600 rpm equals 60 Hz. The converter performs that division and also fills the BPM row, since both units share the factor.',
      },
      {
        q: 'Is BPM the same as rpm in this converter?',
        a: 'Numerically yes: both count one event per minute, so 60 BPM equals 60 rpm and both equal 1 Hz. The two stay separate because beats describe heart rate or musical tempo, while revolutions describe spinning machinery. Pick whichever label fits your use.',
      },
      {
        q: 'How do I convert radians per second to hertz?',
        a: 'Divide the angular frequency by 2π, because one complete cycle spans 2π radians. For example, 6.2831853 rad/s equals 1 Hz and 1 rad/s equals about 0.15915494 Hz. Going the other way, multiply hertz by 2π to get radians per second.',
      },
      {
        q: 'How many megahertz are in a gigahertz?',
        a: 'One gigahertz equals 1,000 megahertz, because giga means a billion hertz and mega means a million. Wi-Fi at 2.4 GHz is therefore 2,400 MHz, and 5 GHz corresponds to 5,000 MHz. The converter handles every metric prefix in one step.',
      },
      {
        q: 'What is the frequency of a 1 THz signal in hertz?',
        a: 'One terahertz is exactly one trillion hertz, written 10¹² Hz. That is 1,000 gigahertz and 1,000,000 megahertz. The converter displays it as 1,000,000,000,000 Hz in the table, with scientific notation reserved for more extreme values.',
      },
      {
        q: 'Does the frequency converter work offline?',
        a: 'Once the page has loaded, every conversion is computed by JavaScript already running in your browser, with all factors included in the file. Nothing you enter is sent over the network, and the tool keeps working offline after your first visit or app install.',
      },
    ],
    related: ['power-converter', 'energy-converter', 'time-converter', 'speed-converter', 'unix-timestamp-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
