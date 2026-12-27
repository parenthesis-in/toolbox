import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Date & time tools, part A (Phase 3, 5 tools, category date-time): Time Zone Converter, Date Calculator, Date Format Converter, Week Number Calculator, Day of the Week Calculator.
 *   - timezone-converter
 *   - date-calculator
 *   - date-format-converter
 *   - week-number-calculator
 *   - day-of-week-calculator
 */
export const dateTimeTools: ToolEntry[] = [
  {
    slug: 'timezone-converter',
    name: 'Time Zone Converter',
    category: 'date-time',
    title: buildToolTitle('Time Zone Converter', 'date-time'),
    description:
      'Free time zone converter: pick a date, clock time and two zones to see the exact local time, abbreviation and UTC offset, plus a nine-zone world clock.',
    nameHi: 'टाइम ज़ोन कन्वर्टर',
    descriptionHi: 'मुफ़्त टाइम ज़ोन कन्वर्टर: तारीख़, समय और दो ज़ोन चुनकर सटीक स्थानीय समय, संक्षेपण और UTC ऑफ़सेट देखें, साथ ही नौ-ज़ोन वाली विश्व घड़ी।',
    keywords: [
      'time zone converter',
      'timezone converter',
      'world clock converter',
      'ist to est converter',
      'utc time converter',
      'meeting time planner',
    ],
    primaryKeyword: 'time zone converter',
    intro:
      'Use this time zone converter to find out what a clock reading in one city means in another. Choose a date, a time and the two zones, and the page shows the converted local time with its abbreviation, UTC offset and weekday, alongside the same instant in nine major zones around the world.',
    about: [
      'Every zone is defined by its offset from Coordinated Universal Time. Conversion resolves the wall time you type to a UTC instant, then renders that instant with the target zone’s rules. Offsets shift with daylight saving, so New York runs on UTC−5 in January and UTC−4 in July while Kolkata stays on UTC+5:30; 09:00 in New York becomes 19:30 IST in winter and 18:30 IST in summer. Fractional zones such as Kathmandu (UTC+5:45) and Adelaide (UTC+10:30 in January) work the same way.',
      'Clock-change days need care. On 8 March 2026 New York skips from 01:59 to 03:00, so a typed 02:30 never appears on a local clock; the converter moves it forward by the gap and shows 03:30 EDT. On 1 November 2026 the 01:00 hour repeats and the earlier occurrence is chosen. Southern-hemisphere summer runs on the opposite calendar: Sydney uses AEDT in January and AEST in July. Offsets and abbreviations come from the browser’s built-in IANA database at the exact instant being converted.',
      'The world clock table keeps date rollovers visible: a late-evening call in New York is already tomorrow morning in Kolkata, while an early call in Kolkata lands on the previous afternoon in Los Angeles. The pickers list 57 curated zones grouped by region, and everything runs locally in the tab without sending your schedule anywhere.',
    ],
    features: [
      '57 curated IANA zones grouped by region, from UTC and the Americas to Asia and Oceania',
      'Converted time with weekday, abbreviation and offset, such as “Thu, 15 Jan 2026, 19:30 IST (UTC+05:30)”',
      'Daylight saving evaluated at the actual instant on both sides, including southern-hemisphere summer',
      'World clock table for nine major zones with date rollover and a highlighted target zone',
      'Swap zones carries the converted time across; copy buttons grab the result or ISO instant',
      'Runs on your device after loading; no date, zone or meeting detail is uploaded',
    ],
    howTo: [
      'Set the date and 24-hour time exactly as they read at the place you are converting from.',
      'Pick the From zone (your device’s zone is chosen automatically when listed) and the To zone.',
      'Read the target time in the highlighted card, then check abbreviation, UTC offset and weekday underneath.',
      'Scan the world clock table for other cities, or press Swap zones to reverse the conversion with the time carried over.',
      'Press Now to reload the current time in the From zone, or Reset to return to the starting zones.',
    ],
    faq: [
      {
        q: 'How do I convert a time from one time zone to another?',
        a: 'Enter the date and clock time in the From zone, then choose the To zone. The tool resolves the source reading to a UTC instant and renders that same instant in the target zone, including abbreviation and offset.',
      },
      {
        q: 'Does the time zone converter adjust for daylight saving time?',
        a: 'Yes. Offsets are looked up at the instant being converted, so New York is UTC−5 in January and UTC−4 in July. For example, 09:00 in New York becomes 19:30 in Kolkata in winter and 18:30 in summer.',
      },
      {
        q: 'What happens if I enter a time that does not exist on a clock-change day?',
        a: 'During a spring-forward gap the missing hour is skipped, so 02:30 in New York on 8 March 2026 resolves forward to 03:30 EDT. When clocks fall back in autumn, a repeated hour resolves to its first occurrence.',
      },
      {
        q: 'Which time zones are included in the list?',
        a: 'The pickers offer 57 common IANA zones grouped by region, from UTC and the Americas through Europe, Africa, the Middle East, Asia and Oceania. Kathmandu, Adelaide, St. John’s and Kolkata cover fractional offsets.',
      },
      {
        q: 'Why does the converted date sometimes change?',
        a: 'Kolkata is 10 hours 30 minutes ahead of New York in January, so 22:00 in New York is already 08:30 the next morning in Kolkata. In the other direction, an early call in Asia lands on the previous afternoon in Los Angeles.',
      },
      {
        q: 'Is it safe to enter meeting times and travel dates here?',
        a: 'Your inputs are processed in the browser by the built-in Intl APIs and are never uploaded, logged or saved. The page also keeps working offline once Toolbox has cached it, which is useful on flights and in poor coverage.',
      },
    ],
    related: ['unix-timestamp-converter', 'date-format-converter', 'time-converter', 'date-difference-calculator', 'date-calculator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'date-calculator',
    name: 'Date Calculator',
    category: 'date-time',
    title: buildToolTitle('Date Calculator', 'date-time'),
    description:
      'Add or subtract years, months, weeks and days with this date calculator. Month-ends and leap days clamp correctly, with weekday, day of year and total days.',
    nameHi: 'तारीख़ कैलकुलेटर',
    descriptionHi: 'इस तारीख़ कैलकुलेटर से साल, महीने, सप्ताह और दिन जोड़ें या घटाएँ। महीने के अंत और लीप दिन सही ढंग से समायोजित होते हैं, साथ में सप्ताह का दिन, वर्ष का दिन और कुल दिन।',
    keywords: [
      'date calculator',
      'add days to date',
      'date addition calculator',
      'subtract days from date',
      'months from date calculator',
      'calendar date calculator',
    ],
    primaryKeyword: 'date calculator',
    intro:
      'Move any calendar date forwards or backwards with this date calculator. Enter a start date and whole numbers of years, months, weeks or days, choose Add or Subtract, and read the result with its weekday, ISO format, the day of the year and total days shifted.',
    about: [
      'Counting days is straightforward; counting months is not, because months differ in length. When the target month is shorter, the day is clamped to its last day: 31 January plus one month gives 28 February in 2025 and 29 February in 2024, while 31 March minus one month gives 29 February 2024. The same rule protects leap days, so 29 February plus one year lands on 28 February.',
      'Years and months are combined first, then weeks and days are added as exact calendar days. That matches how people read a span such as “one year, two weeks and three days”: 15 January 2026 moves to 15 January 2027, then forward 17 days to 1 February 2027. Because clamping happens first, 31 January 2024 plus one month and one day is 1 March 2024. All steps use UTC midnight values built from the calendar parts, so daylight saving never adds or drops a day.',
      'The four shift boxes take magnitudes only, while the + Add / − Subtract control decides whether the whole shift moves forward or backward; any minus sign typed into a box is ignored. Use it for notice periods, contract renewals, project milestones, subscription end dates or simply finding the date a fixed number of days from today.',
    ],
    features: [
      'Adds or subtracts years, months, weeks and days in one calculation',
      'End-of-month clamping keeps shifts on real dates: 31 January + 1 month = 28 or 29 February',
      'One + Add / − Subtract control sets the direction for all four shift boxes',
      'Shows the long date with weekday, ISO date, day of year and signed total days shifted',
      '“Use today” fills the start date in one click; Reset returns to today with an empty shift',
      'Pure calendar arithmetic ignores time zones, so offline answers match online ones',
    ],
    howTo: [
      'Pick a start date, or press Use today to load the current date.',
      'Choose + Add or − Subtract; this sign applies to every shift box.',
      'Type whole numbers of years, months, weeks and days, leaving unused boxes empty.',
      'Read the resulting date in full, then check the ISO date, weekday, day of year and total days shifted.',
      'Press Reset to clear the shift and start again from today.',
    ],
    faq: [
      {
        q: 'How do I add months to a date?',
        a: 'Enter the start date, keep + Add selected and type the number of months. Years and months are applied together, and if the target month is shorter the day is clamped, so 31 January plus one month is 28 or 29 February.',
      },
      {
        q: 'What is 31 January plus one month?',
        a: 'It is 28 February in a non-leap year such as 2026 and 29 February in a leap year such as 2024. The calculator never rolls over into March, because clamping keeps the result inside the target month.',
      },
      {
        q: 'What happens to 29 February when I add a year?',
        a: 'Adding one year to 29 February 2024 gives 28 February 2025, adding four years gives 29 February 2028, and subtracting one year gives 28 February 2023. The leap day survives only when the target year is also a leap year.',
      },
      {
        q: 'In which order are years, months, weeks and days applied?',
        a: 'Years and months are combined into whole months and applied to the calendar first, clamping the day if needed. Weeks and days are then added as exact days, so one month plus one day from 31 January 2024 lands on 1 March 2024.',
      },
      {
        q: 'Can I subtract days as well as add them?',
        a: 'Yes. Switch the control to − Subtract and every value in the four boxes is subtracted as a group. Leave unused boxes empty, and remember that any minus sign typed into a box is ignored because the control sets the sign.',
      },
      {
        q: 'Does the calculator handle leap years and year ends?',
        a: 'Yes. The Gregorian rule applies, including century years such as 1900 and 2000. Shifts crossing New Year roll the year correctly: 31 December 2025 plus one day is 1 January 2026, and 1 January 2026 minus one day is 31 December 2025.',
      },
    ],
    related: ['date-difference-calculator', 'age-calculator', 'week-number-calculator', 'day-of-week-calculator', 'date-format-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'date-format-converter',
    name: 'Date Format Converter',
    category: 'date-time',
    title: buildToolTitle('Date Format Converter', 'date-time'),
    description:
      'This date format converter turns a date and time into ISO 8601, Unix seconds and milliseconds, RFC 2822, long local and UTC text, and 22-token custom patterns.',
    nameHi: 'तारीख़ फ़ॉर्मेट कन्वर्टर',
    descriptionHi: 'यह तारीख़ फ़ॉर्मेट कन्वर्टर किसी तारीख़ और समय को ISO 8601, Unix सेकंड व मिलीसेकंड, RFC 2822, लंबे स्थानीय व UTC टेक्स्ट और 22-टोकन कस्टम पैटर्न में बदलता है।',
    keywords: [
      'date format converter',
      'date formatter',
      'iso date converter',
      'rfc 2822 date',
      'date pattern generator',
      'format date online',
    ],
    primaryKeyword: 'date format converter',
    intro:
      'Turn a date and time into the formats developers and documents ask for with this date format converter. It produces ISO 8601 in UTC and with the local offset, Unix timestamps in seconds and milliseconds, an RFC 2822 HTTP date, readable local and UTC strings, and a custom pattern preview.',
    about: [
      'Machines and people want dates written differently. APIs and logs favour ISO 8601, which orders fields from year to day and marks the zone with Z for UTC or an offset such as +05:30. Unix time counts seconds from 1 January 1970 at 00:00 UTC. HTTP headers and RSS feeds use RFC 2822 dates ending in GMT, while reports prefer long readable wording. Every row describes the same instant, so you can copy whichever spelling a system expects.',
      'The base-zone control decides how the date and time fields are read. Local treats them as this device’s clock; UTC treats them as Coordinated Universal Time. Switching the control keeps the numbers and changes the instant they represent, which is handy for checking a UTC deadline on your own wall clock. The ISO-with-offset row always shows this device’s offset for that date, including daylight saving.',
      'For anything else, the custom pattern box understands 22 tokens: YYYY and YY for years, MMMM through M for months, DD and D for days, dddd and ddd for weekday names, HH through h for 24- and 12-hour clocks, mm and m, ss and s, A and a for AM/PM, and Z or ZZ for the offset. Longer tokens win, so MMMM gives January and MM gives 01. Letters such as a, d, h, m and s are tokens too, so wrap literal words in square brackets: [at] or [Weekday:].',
    ],
    features: [
      'ISO 8601 in UTC and with the device’s local offset, both copyable',
      'Unix timestamps in seconds and milliseconds from the same instant',
      'RFC 2822 HTTP date and long readable local and UTC strings',
      'Local / UTC base-zone switch that re-reads the date and time fields',
      '22 pattern tokens with a live preview and a grouped cheat sheet',
      '“Use current time” fills today’s date and clock time in one click',
    ],
    howTo: [
      'Choose a date and a 24-hour time, or press Use current time.',
      'Select Local or UTC as the base zone to say how those fields should be read.',
      'Copy any standard format you need: ISO 8601, Unix seconds or milliseconds, RFC 2822, or the long local and UTC strings.',
      'Type a pattern into the custom box and watch the live preview update.',
      'Check tokens on the cheat sheet, and wrap ordinary words in square brackets so they stay literal.',
    ],
    faq: [
      {
        q: 'How do I turn a date into ISO 8601 format?',
        a: 'Pick the date and time and read the ISO 8601 (UTC) row, which looks like 2026-01-15T14:05:09.250Z. The next row appends this device’s local offset instead of Z, for example 2026-01-15T19:35:09.250+05:30.',
      },
      {
        q: 'What is the difference between the Local and UTC base zones?',
        a: 'The base zone says how the date and time fields are interpreted. With Local, 09:00 means 09:00 on this device’s clock; with UTC it means 09:00 in Coordinated Universal Time. The numbers stay put while the resulting instant moves.',
      },
      {
        q: 'Which pattern tokens can I use in the custom box?',
        a: 'The 22 tokens are YYYY, YY, MMMM, MMM, MM, M, DD, D, dddd, ddd, HH, H, hh, h, mm, m, ss, s, A, a, Z and ZZ. They are case-sensitive and matched longest first, so dddd gives Thursday while ddd gives Thu.',
      },
      {
        q: 'Why do some words in my pattern change into numbers?',
        a: 'Letters such as a, d, h, m and s are tokens: a becomes am or pm, h becomes the hour and so on. Wrap literal text in square brackets, so dddd, MMMM D, YYYY [at] h:mm A keeps the word “at” intact.',
      },
      {
        q: 'How are midnight and noon shown with the 12-hour tokens?',
        a: 'Midnight is 12 AM and noon is 12 PM for both h and hh. HH and H use the 24-hour clock, so midnight is 00 and noon is 12. Minutes at the top of the hour become 00 for mm and 0 for m.',
      },
      {
        q: 'Is my date sent anywhere when I format it?',
        a: 'No. The conversion uses local JavaScript date methods and fixed English name tables, so nothing is transmitted or stored. The page also operates offline once it has been cached, making it handy for checking formats inside an editor or API client.',
      },
    ],
    related: ['unix-timestamp-converter', 'timezone-converter', 'date-calculator', 'week-number-calculator', 'time-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'week-number-calculator',
    name: 'Week Number Calculator',
    category: 'date-time',
    title: buildToolTitle('Week Number Calculator', 'date-time'),
    description:
      'Find the ISO week number of any date or the Monday–Sunday dates of any ISO week with this week number calculator. Shows week range, day of year and quarter.',
    nameHi: 'सप्ताह संख्या कैलकुलेटर',
    descriptionHi: 'इस सप्ताह संख्या कैलकुलेटर से किसी तारीख़ का ISO सप्ताह नंबर या किसी ISO सप्ताह की सोमवार–रविवार तारीख़ें पाएँ। सप्ताह सीमा, वर्ष का दिन और तिमाही भी दिखता है।',
    keywords: [
      'week number calculator',
      'iso week number',
      'week of year calculator',
      'week number to date',
      'date to week number',
      'calendar week converter',
    ],
    primaryKeyword: 'week number calculator',
    intro:
      'Work out ISO week numbers in both directions with this week number calculator. Pick a date to see its week number, ISO week-year, Monday-to-Sunday range, day of year and quarter, or enter an ISO year and week number to get the exact dates that week covers.',
    about: [
      'ISO 8601 numbering is not the same as dividing the day of the year by seven. Weeks begin on Monday, and week 1 is the week that contains 4 January, which is always the week holding the first Thursday of the year. That keeps every week whole and lets the ISO week-year drift from the calendar year at New Year. For example, 1 January 2021 falls in 2020-W53, while Monday 29 December 2025 opens 2026-W01.',
      'Most years contain 52 weeks; a year has 53 only when 1 January is a Thursday, or when it is a leap year starting on Wednesday. 2020 and 2026 are 53-week years, while 2025 has 52, so asking for week 53 of 2025 is an error and the calculator explains why. This matters for payroll, retail trading weeks, project scheduling, weekly reports and financial calendars that follow week numbers.',
      'The two panels share the same rules. The date-to-week side reports the ISO week-year, the Monday and Sunday bounding the chosen date, the day of the year, the quarter, the weekday and how many ISO weeks remain after this one. The week-to-date side checks the requested week against the chosen year, and points out weeks that cross from December into January. Calculations count UTC calendar days by hand, so time zones can never push a date into the wrong week.',
    ],
    features: [
      'Date → ISO week: week number, ISO week-year and Monday–Sunday range',
      'Weekday, day of year, quarter and weeks remaining for the chosen date',
      'Week → date range validated against 52- and 53-week years',
      'Rejects week 53 in a 52-week year with a plain-language explanation',
      'Buttons carry a found week into the date-range panel and back again',
      'Copyable week code such as 2026-W01 and copyable ISO date range',
    ],
    howTo: [
      'In the Date → ISO week panel, pick a date or keep today’s date.',
      'Read the ISO week card, the week code and the Monday-to-Sunday range.',
      'Check the supporting figures: weekday, day of year, quarter and weeks remaining.',
      'To go the other way, enter an ISO year and week number, or press Show this week’s dates.',
      'Confirm the Monday and Sunday dates and copy them; week 53 is rejected when the year has only 52 weeks.',
    ],
    faq: [
      {
        q: 'What ISO week number is it today?',
        a: 'Pick today’s date, which is filled in automatically when the page loads, and read the ISO week card. It shows the week number and the ISO week-year, which may differ from the calendar year around New Year.',
      },
      {
        q: 'Why is 1 January 2021 in week 53 of 2020?',
        a: 'ISO week 1 is the week containing the first Thursday of the year. The week running from Monday 28 December 2020 to Sunday 3 January 2021 contains Thursday 31 December 2020, so it is week 53 of 2020, and 1 January 2021 belongs to it.',
      },
      {
        q: 'When does a year have 53 weeks?',
        a: 'A year has 53 ISO weeks when 1 January is a Thursday, or when 1 January is a Wednesday in a leap year. Otherwise it has 52. Recent 53-week years include 2015, 2020, 2026 and 2032; 2025 and 2027 have 52 weeks.',
      },
      {
        q: 'How do I find the dates of ISO week 53 in 2026?',
        a: 'Enter 2026 as the ISO year and 53 as the week. The result is Monday 28 December 2026 to Sunday 3 January 2027. If you enter week 53 for 2025 instead, the tool reports that 2025 has only 52 weeks.',
      },
      {
        q: 'Which day does an ISO week start on?',
        a: 'ISO 8601 weeks run from Monday to Sunday. The calculator always returns the Monday as the first date and the Sunday as the last, even when the week straddles the end of a month, the end of a year or 29 February.',
      },
      {
        q: 'Does the calculator work offline?',
        a: 'Yes. Both directions use whole-day UTC arithmetic executed inside your browser, with no server call and no clock dependency. Once the page has been cached by Toolbox, it opens and calculates without a network connection.',
      },
    ],
    related: ['date-calculator', 'day-of-week-calculator', 'date-difference-calculator', 'date-format-converter', 'time-duration-calculator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'day-of-week-calculator',
    name: 'Day of the Week Calculator',
    category: 'date-time',
    title: buildToolTitle('Day of the Week Calculator', 'date-time'),
    description:
      'Find the day of the week for any date: full and short names, ISO number, day of year and distance from today, plus a next-weekday finder with days-away count.',
    nameHi: 'सप्ताह के दिन का कैलकुलेटर',
    descriptionHi: 'किसी भी तारीख़ का सप्ताह का दिन जानें: पूरा और छोटा नाम, ISO नंबर, वर्ष का दिन और आज से दूरी, साथ ही अगले किसी दिन का खोजक और शेष दिनों की गिनती।',
    keywords: [
      'day of the week',
      'weekday calculator',
      'what day was i born',
      'what day is it on',
      'day of week finder',
      'next monday calculator',
    ],
    primaryKeyword: 'day of the week',
    intro:
      'Find out which day of the week any calendar date falls on with this day of the week calculator. It shows the full name, the three-letter short form, the ISO weekday number, the day of the year and how far the date is from today, then finds the next occurrence of any weekday.',
    about: [
      'Every valid date has a fixed weekday, and the calculator derives it by counting whole days from a known anchor: 1 January 1970, a Thursday. The Gregorian calendar repeats exactly every 400 years, which is 146,097 days or 20,871 whole weeks, so leap years and century rules are built firmly into the count. That makes it easy to check whether 29 February 2024 fell on a Thursday (it did), or which weekday a future deadline lands on.',
      'The weekday name is paired with a short form and a number. Two numbering styles exist: JavaScript and several calendars index Sunday as 0 through Saturday as 6, while ISO 8601 numbers Monday as 1 through Sunday as 7. The Numeric day card shows the ISO numbering, clearly labelled, so there is no ambiguity when you copy it into a spreadsheet or scheduling system. Day of year, ISO week and quarter are included as quick reference facts.',
      'The next-weekday finder answers a different everyday question: when is the next Monday, Friday or payday weekday? By default it searches strictly forwards, so choosing the same weekday as the selected date returns the date seven days later. Tick the checkbox to include the selected date itself, which gives zero days away when it already matches. Days from today are compared with the device’s calendar date after the page loads, and no date you enter is transmitted or stored.',
    ],
    features: [
      'Full weekday name, short name and ISO number (Monday = 1) for any date',
      'Day of the year, ISO week and quarter shown alongside the weekday',
      'Days from today, past or future, calculated once the page loads',
      'Next-weekday finder for all seven days with an optional include-today mode',
      'Explains whether the next occurrence is today, one day away or several days away',
      'Copy buttons for the weekday line and the next occurrence in ISO format',
    ],
    howTo: [
      'Choose a date in the picker, or press Today to load the current date.',
      'Read the weekday name, short name and ISO numeric day in the cards below.',
      'Check Days from today, Day of year and ISO week for extra context.',
      'Select a weekday in the Next weekday finder to see its next occurrence after the chosen date.',
      'Tick “Include the selected date if it matches” if a matching date should count as zero days away.',
    ],
    faq: [
      {
        q: 'How do I find the day of the week for a date?',
        a: 'Pick the date in the calendar field. The highlight shows the weekday in full, such as Thursday, and the cards add the short form, the ISO number from 1 to 7 and the day of the year.',
      },
      {
        q: 'What day was 1 January 2000?',
        a: '1 January 2000 was a Saturday. The calculator counts forward from Thursday 1 January 1970 and cross-checks the Gregorian leap-year cycle, so 29 February 2024 correctly shows as a Thursday and 27 December 2026 as a Sunday.',
      },
      {
        q: 'Is the numeric day 1 to 7 or 0 to 6?',
        a: 'The Numeric day card uses the ISO 8601 convention: Monday is 1, Tuesday is 2, and so on up to Sunday as 7. Programmers should note that JavaScript’s getDay method returns Sunday as 0, which is a different scheme.',
      },
      {
        q: 'Does the next-weekday finder include today?',
        a: 'Only when you tick the checkbox. By default the search is strictly forward, so asking for Monday when the chosen date is already a Monday returns the following Monday, seven days later. With the box ticked, that same date counts as zero days away.',
      },
      {
        q: 'How are days from today counted?',
        a: 'The calculator subtracts today’s local calendar date from the selected date using whole UTC days. A future date shows how many days ahead it is, a past date shows how many days ago it was, and the same date reads Today.',
      },
      {
        q: 'Does the calculator work for dates in the past and far future?',
        a: 'Yes, any valid Gregorian date from year 0001 to 9999 can be entered, including leap days and century years such as 1900 or 2100. Weekdays are exact because they depend only on the calendar, never on clocks or time zones.',
      },
    ],
    related: ['date-calculator', 'week-number-calculator', 'date-difference-calculator', 'age-calculator', 'date-format-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
