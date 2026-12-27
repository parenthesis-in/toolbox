import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Unit converters, part B (Phase 2, 4 tools): Volume, Speed, Time, Data Storage.
 *   - volume-converter
 *   - speed-converter
 *   - time-converter
 *   - data-storage-converter
 */
export const converterExtraTools: ToolEntry[] = [
  {
    slug: 'volume-converter',
    name: 'Volume Converter',
    category: 'converters',
    title: buildToolTitle('Volume Converter', 'converters'),
    description:
      'Convert litres, millilitres, cups, pints, US gallons and imperial gallons with a free volume converter that also shows an instant full unit table.',
    nameHi: 'आयतन कन्वर्टर',
    descriptionHi: 'लीटर, मिलीलीटर, कप, पिंट, US गैलन और इंपीरियल गैलन को बदलें — मुफ़्त आयतन कन्वर्टर जो सभी इकाइयों की तत्काल तालिका भी दिखाता है।',
    keywords: [
      'volume converter',
      'litres to gallons',
      'ml to cups',
      'us gallons to litres',
      'imperial gallon converter',
      'cubic feet to litres',
    ],
    primaryKeyword: 'volume converter',
    intro:
      'This free volume converter changes litres, millilitres, cubic metres, US customary measures and imperial gallons into one another as you type. Pick a unit on each side to see the answer instantly, along with a reference table covering every supported unit and the formula used. It is handy for recipes, shipping boxes, fuel figures and lab measurements.',
    about: [
      'Volume units split into three families that do not always agree. Metric units are tied to the litre: 1,000 millilitres make a litre, a cubic centimetre equals a millilitre, and a cubic metre holds 1,000 litres. Cubic inches and cubic feet sit outside metric but are identical in US and UK usage, with one cubic inch equal to 16.387064 millilitres and one cubic foot equal to 28.316846592 litres. Everything else depends on which gallon you start from.',
      'US customary measures follow the US liquid gallon of 231 cubic inches, or exactly 3.785411784 litres. One US gallon divides into 4 quarts, 8 pints, 16 cups, 128 fluid ounces, 256 tablespoons or 768 teaspoons. The imperial gallon is a different unit altogether: the UK definition is exactly 4.54609 litres, so it is roughly 20 percent larger and equals about 1.20095 US gallons. Recipes, beverage labels and fuel economy figures often omit which gallon they mean, and this converter keeps the two clearly labelled so a UK gallon is never mistaken for a US one.',
      'Each conversion multiplies your value by the litre factor of the source unit and divides by the litre factor of the target unit, keeping full floating-point precision internally. Displayed numbers are rounded to eight significant digits with trailing zeros removed, and the table beneath the calculator lists the same quantity in all fourteen units. For a quick sanity check, one litre is slightly more than a US quart, and four litres sit close to one US gallon.',
    ],
    features: [
      'Fourteen volume units covering metric, cubic, US customary and imperial measures',
      'Exact factors such as 3.785411784 litres per US gallon and 4.54609 litres per imperial gallon',
      'Separate US and Imperial labels so the two gallon systems never get mixed up',
      'Instant all-unit reference table with the From and To rows highlighted',
      'Worked formula and one-click copy for the result or the calculation',
      'Handles decimals, negative values and very large or tiny amounts without crashing',
    ],
    howTo: [
      'Enter a value in the Value to convert box, or keep the sample of 2 litres.',
      'Choose the unit you are starting from in the From unit list, such as litres or US cups.',
      'Pick the target unit in the To unit list, for example US gallons or imperial gallons.',
      'Read the converted answer, then check the formula line and the all-unit table below it.',
      'Use Swap to reverse the direction, Clear value to empty the input, or Reset sample to start over.',
    ],
    faq: [
      {
        q: 'How many litres are in a US gallon?',
        a: 'One US liquid gallon equals exactly 3.785411784 litres, or 231 cubic inches. That is the gallon used on US nutrition labels, fuel pumps and recipes, and this volume converter uses that exact factor.',
      },
      {
        q: 'What is the difference between a US gallon and an imperial gallon?',
        a: 'An imperial gallon, the UK definition, holds exactly 4.54609 litres, while a US gallon holds 3.785411784 litres. The imperial gallon is about 20 percent larger, so 1 imperial gallon equals roughly 1.20095 US gallons.',
      },
      {
        q: 'How many millilitres are in a US cup?',
        a: 'A US customary cup contains 236.5882365 millilitres, which is 8 US fluid ounces. Note that a metric cup used in some countries holds 250 millilitres, so check which cup a recipe means.',
      },
      {
        q: 'How do I convert cubic feet to litres?',
        a: 'Multiply cubic feet by 28.316846592, because one cubic foot is 28.316846592 litres. For example, 2 cubic feet becomes about 56.6337 litres. Enter the figure above and pick cubic feet and litres to see it done for you.',
      },
      {
        q: 'Are US teaspoons, tablespoons and fluid ounces exact?',
        a: 'Yes. A US fluid ounce is 29.5735295625 millilitres, a tablespoon is half that at 14.78676478125 millilitres, and a teaspoon is one third of a tablespoon at 4.92892159375 millilitres, so 3 teaspoons make 1 tablespoon.',
      },
      {
        q: 'Can this volume converter handle negative numbers and very small amounts?',
        a: 'Yes. Negative values are converted as pure numbers and flagged with a note, which is useful for differences in tank levels or displacement. Very small and very large results switch to scientific notation so they remain readable.',
      },
      {
        q: 'Does the converter work offline and keep my data private?',
        a: 'Every calculation runs as JavaScript on your device once the page has loaded. Nothing you type is uploaded, stored or logged, and after installing Toolbox as an app the volume converter opens and works without an internet connection.',
      },
    ],
    related: ['length-converter', 'weight-converter', 'temperature-converter', 'area-converter', 'data-storage-converter'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'speed-converter',
    name: 'Speed Converter',
    category: 'converters',
    title: buildToolTitle('Speed Converter', 'converters'),
    description:
      'Convert km/h, mph, metres per second, knots, feet per second and Mach with a free speed converter that shows the formula and every unit at once.',
    nameHi: 'गति कन्वर्टर',
    descriptionHi: 'km/h, mph, मीटर प्रति सेकंड, नॉट, फ़ीट प्रति सेकंड और मैक को बदलें — मुफ़्त गति कन्वर्टर जो सूत्र और हर इकाई एक साथ दिखाता है।',
    keywords: [
      'speed converter',
      'kmh to mph',
      'mph to kmh',
      'knots to mph',
      'mach speed calculator',
      'metres per second to kmh',
    ],
    primaryKeyword: 'speed converter',
    intro:
      'This speed converter translates between kilometres per hour, miles per hour, metres per second, knots, feet per second and Mach in real time. Type a speed, choose your units and the answer appears with a worked formula and a table of every supported unit. It is useful for travel planning, sailing, aviation questions and physics homework.',
    about: [
      'The metre per second is the SI derived unit of speed and serves as the base for every conversion here. Kilometres per hour and feet per second are exact multiples of it: 1 km/h is 1,000 metres in 3,600 seconds, or about 0.27778 m/s, while 1 ft/s equals 0.3048 m/s. The international mile is exactly 1,609.344 metres, which gives 1 mph = 0.44704 m/s and 1 km/h ≈ 0.62137 mph. Because every factor is fixed by definition, results for these units are exact up to floating-point rounding.',
      'Knots belong to navigation rather than road traffic. One knot is one nautical mile per hour, and a nautical mile is exactly 1,852 metres, so 1 kn = 1,852 ÷ 3,600 ≈ 0.51444 m/s, or 1.852 km/h. Mariners and pilots favour knots because one nautical mile closely matches one minute of latitude on a chart, which makes course and distance sums simpler. Feet per second stays common in ballistics, engineering and some athletics timing, and a 0.3048 factor separates it from the metric side.',
      'Mach is different because the speed of sound is not constant. It depends on air temperature, which falls with altitude, so Mach 1 is roughly 340.29 m/s at sea level on a standard day (15 °C) and lower higher up. This speed converter uses that sea-level value, about 1,225 km/h or 761 mph, and marks Mach rows as approximate so you know the figure is a reference point rather than a universal constant.',
    ],
    features: [
      'Six speed units: metres per second, kilometres per hour, miles per hour, knots, feet per second and Mach',
      'Exact definition-based factors for km/h, mph, knots and feet per second',
      'Mach converted at about 340.29 m/s at sea level, with a clear approximate label',
      'All-unit reference table that highlights the From and To rows',
      'Worked formula with one-click copy for both the answer and the calculation',
      'Scientific notation for tiny or huge speeds, with decimals and negatives supported',
    ],
    howTo: [
      'Type a speed into the Speed to convert field, or keep the default 100 km/h.',
      'Select the starting unit in the From unit dropdown, choosing from metric, US, nautical or Mach options.',
      'Select the unit you want in the To unit dropdown; Mach shows an approximation note when selected.',
      'Read the result and the formula explaining how the value was scaled through metres per second.',
      'Scroll the table for every unit, use Swap to reverse the conversion, or Reset sample to restore 100 km/h to mph.',
    ],
    faq: [
      {
        q: 'How do I convert km/h to mph quickly?',
        a: 'Divide the kilometres per hour figure by 1.609344, because one mile is 1.609344 kilometres. As a mental shortcut, multiply by 0.62, which gives 62 mph for 100 km/h instead of the exact 62.137 mph. The converter above applies the precise factor.',
      },
      {
        q: 'Why is one knot equal to 1.852 km/h?',
        a: 'A knot is one nautical mile per hour, and an international nautical mile is defined as exactly 1,852 metres. Since a kilometre is 1,000 metres, one knot equals 1.852 km/h, or about 1.15078 mph and 0.514444 m/s.',
      },
      {
        q: 'Is Mach 1 always 340.29 m/s?',
        a: 'No. The speed of sound depends on air temperature, so it drops as you climb into colder air. Mach 1 is about 340.29 m/s at sea level at 15 °C, which is why this speed converter labels every Mach result as an approximation.',
      },
      {
        q: 'How many feet per second is 60 mph?',
        a: 'Because 1 mph is exactly 0.44704 m/s and 1 ft/s is 0.3048 m/s, 60 mph is 88 ft/s exactly. The converter gives 88 when you enter 60 and choose miles per hour to feet per second.',
      },
      {
        q: 'Does the converter handle negative speeds?',
        a: 'Yes. A negative value is converted mathematically and a short note explains that it represents a direction or a difference, such as a headwind or a closing speed, rather than a normal route speed.',
      },
      {
        q: 'How accurate are the displayed numbers?',
        a: 'Calculations keep full double precision internally and round only for display, showing up to eight significant digits with floating-point noise removed. Very small or very large answers switch to scientific notation so they stay readable.',
      },
      {
        q: 'Can I use this speed converter offline?',
        a: 'Once the page has loaded, all arithmetic happens locally in your browser tab, with no speed value sent to any server. Install Toolbox as a progressive web app and the speed converter keeps working on flights, boats or remote sites without a signal.',
      },
    ],
    related: ['time-converter', 'length-converter', 'volume-converter', 'temperature-converter', 'area-converter'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'time-converter',
    name: 'Time Converter',
    category: 'converters',
    title: buildToolTitle('Time Converter', 'converters'),
    description:
      'Switch between nanoseconds, milliseconds, seconds, minutes, hours, days, weeks and average Gregorian months or years with a free time converter.',
    nameHi: 'समय कन्वर्टर',
    descriptionHi: 'मुफ़्त समय कन्वर्टर से नैनोसेकंड, मिलीसेकंड, सेकंड, मिनट, घंटे, दिन, सप्ताह और औसत ग्रेगोरियन महीनों या वर्षों के बीच बदलें।',
    keywords: [
      'time converter',
      'minutes to hours',
      'seconds to minutes',
      'days to years',
      'nanoseconds to seconds',
      'hours to days converter',
    ],
    primaryKeyword: 'time converter',
    intro:
      'This time converter changes nanoseconds, milliseconds, seconds, minutes, hours, days, weeks, months, years, decades and centuries into one another instantly. Enter a duration such as 90 minutes and read the equivalent in hours, seconds and every other unit in the same view. Months and years follow the average Gregorian calendar, and the convention is stated right beside the result.',
    about: [
      'Time conversion looks simple until calendar units appear. Everything from nanoseconds to weeks has a fixed length: 1,000 nanoseconds make a microsecond, 1,000 microseconds make a millisecond, 1,000 milliseconds make a second, 60 seconds make a minute, 60 minutes make an hour, 24 hours make a day and 7 days make a week. The second is the base unit here, so each conversion scales your value into seconds and then into the target unit.',
      'Months and years have no single fixed length in the Gregorian calendar, because month lengths vary and leap years add a day every four years with century exceptions. To make arithmetic predictable, this time converter uses the average Gregorian year of 365.2425 days, or 31,556,952 seconds, and defines one month as exactly one twelfth of it: 30.436875 days, or 2,629,746 seconds. A decade is ten such years and a century is one hundred, so 1 year equals exactly 12 average months.',
      'That convention suits durations, billing periods, interest estimates, server uptimes and science problems, but it is not a calendar date calculator. If you need the exact number of days between 3 March and 19 July, or the time between two timestamps, use the date difference calculator or the Unix timestamp converter instead. Results in the table are rounded to eight significant digits, while full precision is kept for every step of the calculation.',
    ],
    features: [
      'Twelve time units from nanoseconds and microseconds up to decades and centuries',
      'Average Gregorian month of 30.436875 days and year of 365.2425 days, stated in plain terms',
      'Instant all-unit table showing the entered duration in each supported unit',
      'Worked formula with the exact second factors used for the conversion',
      'Scientific notation for sub-microsecond or geological-scale answers',
      'Swap, clear and reset controls plus copy buttons for the result and formula',
    ],
    howTo: [
      'Enter a number in the Duration to convert field, or leave the sample at 90 minutes.',
      'Choose the starting unit in the From unit list, from nanoseconds through centuries.',
      'Choose the target unit in the To unit list; calendar units show the average Gregorian convention note.',
      'Read the result in the panel, then compare the equivalent in seconds and every other unit in the table.',
      'Use Swap to flip the units, Clear value to empty the box, or Reset sample to return to 90 minutes to hours.',
    ],
    faq: [
      {
        q: 'How many seconds are in an hour, a day and a week?',
        a: 'An hour holds 3,600 seconds, a day holds 86,400 seconds and a week holds 604,800 seconds. These fixed values come from 60 seconds per minute, 60 minutes per hour, 24 hours per day and 7 days per week, and the converter uses them exactly.',
      },
      {
        q: 'Why does the converter use 30.436875 days for a month?',
        a: 'Gregorian months range from 28 to 31 days, so a single month has no fixed length. One twelfth of the average Gregorian year of 365.2425 days is 30.436875 days, or 2,629,746 seconds, which gives consistent results across long spans.',
      },
      {
        q: 'How long is a year in this time converter?',
        a: 'A year is 365.2425 days, which is 31,556,952 seconds. That average accounts for the leap year every four years plus the century rule that skips 2100, 2200 and 2300 as leap years.',
      },
      {
        q: 'How do I convert 90 minutes to hours and seconds?',
        a: 'Divide minutes by 60 to get hours, so 90 minutes is 1.5 hours; multiply by 60 to get seconds, so it is also 5,400 seconds. Enter 90, choose minutes and then hours or seconds to see both values.',
      },
      {
        q: 'How many nanoseconds are in one second?',
        a: 'One second contains 1,000,000,000 nanoseconds, 1,000,000 microseconds, or 1,000 milliseconds. The converter switches to scientific notation for very small results, so one nanosecond shows as 1e-9 seconds instead of a long string of zeros.',
      },
      {
        q: 'Can time be negative in this converter?',
        a: 'Yes. Negative durations are processed as ordinary numbers and marked with a short note. They are useful for offsets and differences, such as a timestamp before a reference point, although a calendar date calculation is better handled by the dedicated date tool.',
      },
      {
        q: 'Is the time converter private and usable without internet?',
        a: 'All conversions run inside your browser, so nothing you type is transmitted or saved on a server. After your first visit the page is cached for offline use, and installing Toolbox keeps the time converter available when you have no connection.',
      },
    ],
    related: ['speed-converter', 'unix-timestamp-converter', 'date-difference-calculator', 'age-calculator', 'data-storage-converter'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'data-storage-converter',
    name: 'Data Storage Converter',
    category: 'converters',
    title: buildToolTitle('Data Storage Converter', 'converters'),
    description:
      'Convert bits, bytes, decimal KB, MB, GB, TB and PB plus binary KiB, MiB, GiB, TiB and PiB with a free data storage converter that shows both systems.',
    nameHi: 'डेटा स्टोरेज कन्वर्टर',
    descriptionHi: 'बिट, बाइट, दशमलव KB, MB, GB, TB, PB और बाइनरी KiB, MiB, GiB, TiB, PiB को बदलें — मुफ़्त डेटा स्टोरेज कन्वर्टर दोनों प्रणालियाँ दिखाता है।',
    keywords: [
      'data storage converter',
      'gb to mib',
      'mb to gb',
      'kib to kb',
      'bytes to bits',
      'tb to gb converter',
    ],
    primaryKeyword: 'data storage converter',
    intro:
      'This free data storage converter switches between bits, bytes, decimal SI units (KB, MB, GB, TB, PB) and binary IEC units (KiB, MiB, GiB, TiB, PiB) in one step. Enter a size such as 1 GB to see it as 953.67432 MiB, along with the worked formula and a table covering every supported unit.',
    about: [
      'Digital storage is counted in two competing ways, and the gap between them confuses everyone who has ever bought a hard drive. Decimal SI units, used on packaging and by storage manufacturers, step up by 1,000: 1 KB is 1,000 bytes, 1 MB is 1,000,000 bytes and 1 GB is 1,000,000,000 bytes. Binary IEC units, widely used by operating systems and programming tools, step up by 1,024: 1 KiB is 1,024 bytes, 1 MiB is 1,048,576 bytes and 1 GiB is 1,073,741,824 bytes. The byte is the base unit here, and one byte equals 8 bits.',
      'Each step up the ladder widens the gap because the difference compounds. Applying 1,024 instead of 1,000 once gives a 2.4 percent gap, but doing it three times at the gigabyte level makes 1 GiB about 7.4 percent larger than 1 GB. That is why a 1 TB drive shows as roughly 931 GiB in an operating system that reports binary sizes, and why a 1 GB file is only 953.67432 MiB. Explicit labels show which family each number belongs to, so the two systems are never mixed accidentally.',
      'Network speeds and some memory specifications are quoted in bits rather than bytes, so the converter handles bits directly too: 1 byte is 8 bits, a kilobit is 125 bytes and a mebibit is 131,072 bytes. Results are rounded to eight significant digits for display while full precision is kept internally, with scientific notation for extreme values. For encoding work, pair these conversions with the Base64 encoder and decoder.',
    ],
    features: [
      'Twelve units: bits, bytes, five decimal SI sizes (KB to PB) and five binary IEC sizes (KiB to PiB)',
      'Explicit decimal and binary labels that show whether a unit steps by 1,000 or 1,024',
      'Instant reference table with a System column for every converted value',
      'Worked formula showing the byte factor of each unit',
      'Full-digit byte counts such as 1 PB = 1,000,000,000,000,000 bytes',
      'Scientific notation for tiny or enormous results, with decimals and negatives supported',
    ],
    howTo: [
      'Enter a size in the Size to convert field, or keep the default value of 1.',
      'Select the source unit in the From unit list, choosing decimal SI or binary IEC as needed.',
      'Select the target unit in the To unit list to see the converted result straight away.',
      'Check the formula line and the table, where the System column marks each row as SI or IEC.',
      'Press Swap to reverse the direction, Clear value to empty the input, or Reset sample to restore 1 GB to MiB.',
    ],
    faq: [
      {
        q: 'How many MiB are in 1 GB?',
        a: 'One decimal gigabyte is 1,000,000,000 bytes and one mebibyte is 1,048,576 bytes, so 1 GB equals 953.67432 MiB. The same size is 1,000 MB in decimal units, which shows how the two systems diverge.',
      },
      {
        q: 'Why is a 1 TB drive shown as 931 GiB?',
        a: 'Drive makers quote decimal terabytes of 1,000,000,000,000 bytes, while many operating systems divide by 1,024 three times to reach gibibytes. Dividing 1 trillion by 1,073,741,824 gives 931.32257 GiB, which is the capacity those systems display.',
      },
      {
        q: 'What is the difference between KB and KiB?',
        a: 'A kilobyte (KB) is a decimal SI unit of exactly 1,000 bytes, while a kibibyte (KiB) is a binary IEC unit of exactly 1,024 bytes. The difference is only 2.4 percent at this level, but it grows at larger units.',
      },
      {
        q: 'How many bits are in a byte and in a kilobyte?',
        a: 'One byte contains 8 bits, so 1 KB is 8,000 bits and 1 KiB is 8,192 bits. The converter lists bits as a base unit, and you can choose bits as either the source or the target.',
      },
      {
        q: 'Is a mebibyte the same as a megabyte?',
        a: 'No. A megabyte (MB) is 1,000,000 bytes and a mebibyte (MiB) is 1,048,576 bytes, about 4.9 percent more. This data storage converter keeps the names separate so file sizes and bandwidth figures stay accurate.',
      },
      {
        q: 'Can I convert powers of two with this tool?',
        a: 'Yes, any value works, including decimals, negative numbers and very large figures. Binary results such as 1 GiB in bytes appear with every digit, and extremely small results switch to scientific notation so nothing is lost.',
      },
      {
        q: 'Does the converter send my data anywhere?',
        a: 'No. The arithmetic runs entirely in your browser tab and no value you enter is uploaded or logged. Because Toolbox precaches each tool page, the data storage converter also works offline after the first visit or app install.',
      },
    ],
    related: ['time-converter', 'speed-converter', 'volume-converter', 'base64-encoder-decoder', 'image-to-base64'],
    phase: 2,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
