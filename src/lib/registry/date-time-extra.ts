import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * Date & time tools, part B (Phase 3, 4 tools, category date-time): Time Duration Calculator, Countdown Timer, Stopwatch, Pomodoro Timer.
 *   - time-duration-calculator
 *   - countdown-timer
 *   - stopwatch
 *   - pomodoro-timer
 */
export const dateTimeExtraTools: ToolEntry[] = [
  {
    slug: 'time-duration-calculator',
    name: 'Time Duration Calculator',
    category: 'date-time',
    title: buildToolTitle('Time Duration Calculator', 'date-time'),
    description:
      'Free time duration calculator: find the hours and minutes between two times, deduct a break, handle overnight shifts and add hours and minutes to a clock time.',
    nameHi: 'समय अवधि कैलकुलेटर',
    descriptionHi: 'मुफ़्त समय अवधि कैलकुलेटर: दो समयों के बीच घंटे और मिनट निकालें, ब्रेक घटाएँ, रात भर की शिफ़्ट संभालें और किसी समय में घंटे-मिनट जोड़ें।',
    keywords: [
      'time duration calculator',
      'duration between times',
      'time between two times',
      'hours between times calculator',
      'add time duration',
      'work hours calculator with break',
    ],
    primaryKeyword: 'time duration calculator',
    intro:
      'Measure any span of hours and minutes with this free time duration calculator. Find the duration between a start and end time, subtract an unpaid break, roll an overnight shift past midnight, or add hours and minutes to a clock time to see where you land. Results update as you type, with decimal hours, total minutes and seconds ready to copy.',
    about: [
      'In Duration between times mode, both clock times are converted to minutes after midnight on a 24-hour clock. The start is subtracted from the end, any break is deducted, and the net span is shown four ways: as H:MM, as decimal hours, as total minutes and as total seconds. A shift from 09:00 to 17:30 with a 30-minute break spans 510 minutes, leaves 480 minutes after the break, and reads 8:00, 8 decimal hours, 480 minutes or 28,800 seconds.',
      'Two situations trip people up, and both have an explicit rule here. If the end clock time is earlier than the start, tick "End time is on the next day" and 24 hours are added to the end, so 22:00 to 06:00 becomes an eight-hour overnight span; the tool ticks the box for you when you enter such a pair. If the start and end match, the duration is 0:00 on the same day, or a full 24:00 when the next-day box is ticked. The break must be zero or positive and no longer than the span; otherwise the calculator explains the problem rather than showing a negative figure.',
      'Add duration mode answers the reverse question: what clock time do I reach if I start at a given moment and add a number of whole hours and minutes? The result wraps past midnight using modulo 1440 and reports how many days were crossed, so 23:30 plus one hour is 00:30 with a +1 day badge. Both modes use a flat 24-hour day with no calendar dates, time zones or daylight-saving shifts involved, which suits shift planning, freelance billing, study logs and simple payroll checks. Nothing typed here is transmitted or stored.',
    ],
    features: [
      'Two modes: measure the span between two clock times, or add hours and minutes to a start time',
      'Deducts a break in whole minutes and flags a break that is longer than the span',
      'Next-day checkbox handles overnight shifts such as 22:00 to 06:00, and is ticked automatically when the end falls before the start',
      'Shows H:MM, decimal hours, total minutes and total seconds side by side',
      'Add mode displays the resulting time on both 12-hour and 24-hour clocks, plus any days crossed',
      'Copyable summary sentence records the inputs and every figure for your records',
      'Works offline and keeps every time you enter inside the browser tab',
    ],
    howTo: [
      'Choose Duration between times or Add duration at the top of the panel.',
      'For a span, enter the start and end clock times in 24-hour format.',
      'Type the break minutes to deduct, or leave 0 when the break is paid or there is none.',
      'Tick "End time is on the next day" for overnight shifts; it is ticked for you when the end falls earlier than the start.',
      'For Add duration, enter a start time plus whole hours and minutes to see the resulting clock time.',
      'Copy the summary line to paste the calculation into a timesheet, invoice or message.',
    ],
    faq: [
      {
        q: 'How do I calculate the duration between two times?',
        a: 'Convert both clock times to minutes after midnight, subtract the start from the end, then subtract any break. For example, 09:00 to 17:30 is 510 minutes; minus a 30-minute break that leaves 480 minutes, or 8:00.',
      },
      {
        q: 'How are decimal hours worked out?',
        a: 'Decimal hours divide the net minutes by 60. A duration of 7:30 is 7.5 decimal hours, while 8:20 is about 8.3333 decimal hours. Payroll and invoicing systems often ask for this decimal form instead of hours and minutes.',
      },
      {
        q: 'What happens when the end time is earlier than the start?',
        a: 'Without the next-day box, the calculator reports an error because the end would come before the start. Tick "End time is on the next day" and 24 hours are added to the end, so 22:00 to 06:00 becomes an 8-hour overnight span.',
      },
      {
        q: 'What if the start and end times are identical?',
        a: 'Equal clock times produce a duration of 0:00, which fits two timestamps on the same day. If the end time is really tomorrow’s, tick the next-day box and the result becomes a full 24 hours.',
      },
      {
        q: 'Can the break be longer than the time between start and end?',
        a: 'No. A break larger than the span would create a negative duration, so the tool shows an error instead. A break exactly equal to the span is accepted and leaves a net duration of zero.',
      },
      {
        q: 'How do I add 2 hours 30 minutes to a time?',
        a: 'Switch to Add duration, enter your start time such as 09:00, type 2 in the hours field and 30 in the minutes field. The result is 11:30, and if the sum passes midnight the tool shows the wrapped time with a +1 day badge.',
      },
      {
        q: 'Does the duration calculator account for time zones or daylight saving?',
        a: 'It works on the clock times you type rather than on real timestamps, so time zones and daylight saving never affect the answer. Every calculation assumes a flat 24-hour day and stays in your browser tab.',
      },
    ],
    related: ['date-difference-calculator', 'time-converter', 'timezone-converter', 'week-number-calculator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'countdown-timer',
    name: 'Countdown Timer',
    category: 'date-time',
    title: buildToolTitle('Countdown Timer', 'date-time'),
    description:
      'Free countdown timer for any date and time: pick a target, watch the days, hours, minutes and seconds tick down, and hear a beep when time is up.',
    nameHi: 'काउंटडाउन टाइमर',
    descriptionHi: 'किसी भी तारीख़ और समय के लिए मुफ़्त काउंटडाउन टाइमर: लक्ष्य चुनें, दिन, घंटे, मिनट और सेकंड घटते देखें, और समय पूरा होने पर बीप सुनें।',
    keywords: [
      'countdown timer',
      'online countdown timer',
      'countdown to date',
      'timer with alarm',
      'days until countdown',
      'new year countdown timer',
    ],
    primaryKeyword: 'countdown timer',
    intro:
      'Count down to a deadline, launch, exam or midnight with this free online countdown timer. Choose a target date and time, add an optional label, and watch the days, hours, minutes and seconds tick down once per second. Presets for ten minutes, one hour, tomorrow morning and New Year are one click away.',
    about: [
      'A countdown works by fixing one moment in the future and repeatedly asking how far away it is. The date and time you pick are interpreted in your device’s local time zone and converted to a single timestamp. On every refresh the current clock reading is subtracted from that target, and the remaining milliseconds are split into whole days, hours, minutes and seconds. With a four-day wait, the tiles read 04 days alongside the leftover hours, minutes and seconds; an empty target shows dashes until you choose one.',
      'The display refreshes about four times per second, yet the ticking tiles are deliberately quiet for assistive technology so screen readers are not interrupted every second. Only two moments are announced politely: when a target is set and when the countdown finishes. The progress bar measures how much of the wait has elapsed since the target was chosen, and changing the target restarts that measurement. When the clock reaches zero, a "Time’s up!" panel appears, and if the Beep when done box is ticked two short tones are synthesised with the Web Audio API. No notification permission is requested and no alarm sound file is downloaded.',
      'Because the target is stored in memory only, reloading the page or closing the tab clears the countdown, and the beep can only sound while the page is open. That trade-off keeps the tool completely private: the label, target and settings never leave your device, and after the first visit the page runs offline like any other installed Toolbox utility. It is handy for timing a quiz, a baking step, a meeting handover, a release window or the run-up to a holiday.',
    ],
    features: [
      'Days, hours, minutes and seconds shown in large tiles that refresh several times per second',
      'Quick presets for + 10 minutes, + 1 hour, Tomorrow 9:00 and Next New Year',
      'Optional beep at zero synthesised with the Web Audio API, with no notification permission prompt',
      'Progress bar showing how much of the wait has elapsed since the target was set',
      'Copyable text summary of the remaining time and the target moment',
      'Optional label above the clock and a clear "Time’s up!" panel at zero',
      'Handles targets days or years away, with the local time zone applied automatically',
    ],
    howTo: [
      'Choose a target date and a target time in your local time zone, or click a preset such as + 10 minutes or Next New Year to fill both fields from the current clock.',
      'Type an optional label so you remember what the countdown is for.',
      'Keep the Beep when done box ticked if you want two short tones at zero.',
      'Watch the tiles and the progress bar as the time runs down.',
      'Copy the summary box if you want to share the target moment or remaining time.',
    ],
    faq: [
      {
        q: 'How do I set a countdown timer for a specific date?',
        a: 'Pick the day in the Target date field and the moment in Target time, then leave the tab open. The tiles immediately show how many days, hours, minutes and seconds remain until that local moment, and refresh every second.',
      },
      {
        q: 'Does the countdown keep working in a background tab?',
        a: 'Browsers slow timers in hidden tabs, but each refresh compares the target with the current clock time, so the numbers stay accurate when you return. The beep may arrive a few seconds late if the tab was heavily throttled.',
      },
      {
        q: 'Why is there no countdown after I close the page?',
        a: 'The timer runs entirely in the browser and does not register a background alarm or push notification. Closing or reloading the page clears the target, so keep the tab or installed app window open when the alarm matters.',
      },
      {
        q: 'What happens when the countdown reaches zero?',
        a: 'The tiles stop at zero, a "Time’s up!" panel appears, and two short tones play if Beep when done is ticked. A polite screen-reader announcement marks the finish without reading out every passing second.',
      },
      {
        q: 'Can I count down to New Year in my own time zone?',
        a: 'Yes. The Next New Year preset fills in 1 January at 00:00 in your device’s local time zone, and every other target is interpreted locally too, so midnight arrives when your own clock says so.',
      },
      {
        q: 'How is the progress bar calculated?',
        a: 'Progress is the time elapsed since the selected target was set, divided by the total wait between that moment and the target, clamped to 0–100%. Changing the date or time starts the measurement again from zero.',
      },
      {
        q: 'Is the countdown timer free and private?',
        a: 'It is free and needs no account. Your date, time and label never leave the device; the only network request is loading the page itself, and after that the tool runs offline in an installed app.',
      },
    ],
    related: ['time-duration-calculator', 'pomodoro-timer', 'timezone-converter', 'unix-timestamp-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'stopwatch',
    name: 'Stopwatch',
    category: 'date-time',
    title: buildToolTitle('Stopwatch', 'date-time'),
    description:
      'Free online stopwatch with laps: start, pause, resume and record splits to hundredths of a second, with fastest, slowest and average lap times shown instantly.',
    nameHi: 'स्टॉपवॉच',
    descriptionHi: 'लैप के साथ मुफ़्त ऑनलाइन स्टॉपवॉच: शुरू करें, रोकें, फिर आगे बढ़ाएँ और सेकंड के सौवें हिस्से तक स्प्लिट दर्ज करें, सबसे तेज़, धीमा और औसत लैप तुरंत देखें।',
    keywords: [
      'stopwatch',
      'online stopwatch',
      'stopwatch with laps',
      'lap timer',
      'digital stopwatch',
      'free stopwatch online',
    ],
    primaryKeyword: 'stopwatch',
    intro:
      'Time anything to the hundredth of a second with this free online stopwatch. Press Start to run the clock, Pause to freeze it, Resume to carry on, and Lap to save splits without stopping. Fastest, slowest and average laps appear beside a scrollable lap table as you go.',
    about: [
      'Most browser timers quietly drift because they count how many callbacks have fired, and callbacks get delayed whenever the page is busy. This stopwatch avoids that: pressing Start stores a performance.now() reading in milliseconds, and every displayed value is the time since that reading plus whatever was banked during earlier run segments. Pausing calculates one final total and freezes it; resuming opens a fresh segment from the paused total. The digits refresh roughly thirty times per second, so the readout feels live while the underlying figure stays tied to the clock. Under an hour it reads MM:SS.cc, and from one hour onward it becomes H:MM:SS.cc.',
      'Laps do not interrupt the run. Each press of Lap captures the current total, subtracts the previous lap total to isolate that split, and appends a row with the lap number, the split and the running total. The table lists the newest lap first so you never have to scroll to see what you just recorded, and summary cards call out your fastest lap, slowest lap and the average across all splits. The buttons are ordinary keyboard-focusable controls, so Tab reaches Start, Pause, Lap and Reset and Enter or Space activates them without any hidden shortcut keys.',
      'Use it for interval training, timing a puzzle or reading sprint, measuring how long a task really takes, or checking a process on the bench. Laps and elapsed time live in the current tab only; resetting or closing the page discards them, and nothing about your timings is sent over the network. Once the page has loaded, the stopwatch keeps working with no connection at all.',
    ],
    features: [
      'Large monospace readout in MM:SS.cc that switches to H:MM:SS.cc after an hour',
      'Start, Pause, Resume, Lap and Reset controls built as real keyboard-focusable buttons',
      'Lap splits recorded while the clock runs, listed newest first with lap and total times',
      'Fastest, slowest and average lap cards calculated from the recorded splits',
      'Elapsed time derived from performance.now() timestamps instead of counting timer ticks',
      'Scrollable lap table that keeps every split on screen without stretching the page',
    ],
    howTo: [
      'Press Start to begin timing from 00:00.00.',
      'Press Lap whenever you want to bank a split; the stopwatch keeps running.',
      'Press Pause to freeze the display at the exact elapsed time, then Resume to continue from there.',
      'Review the lap table and the fastest, slowest and average cards to compare your splits.',
      'Press Reset to clear the clock and every recorded lap.',
    ],
    faq: [
      {
        q: 'How accurate is this online stopwatch?',
        a: 'Elapsed time is computed from performance.now() timestamps recorded at each Start or Resume, so it does not drift if a frame or callback is late. The display refreshes about thirty times a second and truncates to hundredths of a second.',
      },
      {
        q: 'How do lap splits work?',
        a: 'Each Lap press saves the running total and subtracts the previous lap total to get that lap’s own time. Laps are stored while the stopwatch runs, shown newest first, and remain visible after you pause.',
      },
      {
        q: 'Can I record a lap while the stopwatch is paused?',
        a: 'No. The Lap button is enabled only while the clock is running, because a paused stopwatch has no new elapsed time to split. Press Resume first if you need another lap.',
      },
      {
        q: 'What happens after the stopwatch passes one hour?',
        a: 'The display switches from MM:SS.cc to H:MM:SS.cc, so a run of one hour, two minutes and three seconds reads 1:02:03.45. The lap table uses the same layout for consistency.',
      },
      {
        q: 'Does the stopwatch keep running if I switch tabs?',
        a: 'Yes. Switching away does not pause the clock, and when you come back the elapsed time is recalculated from the stored timestamp and the current performance.now() reading, so it reflects the real time that passed.',
      },
      {
        q: 'Can I use keyboard shortcuts to control the stopwatch?',
        a: 'Every control is a standard button, so Tab moves between Start, Pause, Lap and Reset and Enter or Space activates the focused one. There are no global shortcuts that could clash with your browser.',
      },
      {
        q: 'Is my stopwatch history saved anywhere?',
        a: 'No. Laps live only in the current tab and disappear when you reset or close the page. The tool works offline once loaded and never sends timings or lap data anywhere.',
      },
    ],
    related: ['countdown-timer', 'pomodoro-timer', 'time-duration-calculator', 'time-converter'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
  {
    slug: 'pomodoro-timer',
    name: 'Pomodoro Timer',
    category: 'date-time',
    title: buildToolTitle('Pomodoro Timer', 'date-time'),
    description:
      'Free pomodoro timer with adjustable focus and break lengths, short and long breaks, session dots, skip, and an optional chime when each phase ends.',
    nameHi: 'पोमोडोरो टाइमर',
    descriptionHi: 'समायोज्य फ़ोकस और ब्रेक अवधि, छोटे-लंबे ब्रेक, सत्र बिंदुओं, स्किप और हर चरण के अंत में वैकल्पिक घंटी के साथ मुफ़्त पोमोडोरो टाइमर।',
    keywords: [
      'pomodoro timer',
      'pomodoro technique timer',
      '25 minute timer',
      'focus timer',
      'break timer',
      'study timer with breaks',
    ],
    primaryKeyword: 'pomodoro timer',
    intro:
      'Stay on task with this free pomodoro timer. Work in focused blocks of 25 minutes by default, take a five-minute short break after each one, and enjoy a longer 15-minute break after every fourth focus session. Every length is adjustable, and the optional chime tells you when to switch.',
    about: [
      'The Pomodoro Technique was developed by Francesco Cirillo in the late 1980s, named after the tomato-shaped kitchen timer he used as a student. Its premise is simple: instead of working through a long afternoon in a fog of distractions, commit to one task for a short, fixed block, then rest briefly. After four such blocks a longer break restores attention. This timer implements that rhythm as a small state machine with three phases — focus, short break and long break — and counts the focus blocks finished in the current cycle as filled dots, which reset when the long break ends.',
      'Timing is anchored to the clock rather than to tick counts. Pressing Start stores an absolute deadline of Date.now() plus the phase length, and each refresh compares the current time against it. A hidden tab with throttled timers, or a laptop that dozed for twenty minutes, is therefore caught up on the next check. With Auto-start next phase switched on, the timer keeps advancing until it reaches a phase ending in the future; with it off, the default, the clock pauses at the full duration of the new phase. Skip moves on immediately without crediting an unfinished focus block, and skipping a long break resets the cycle. A ticked Beep option plays three synthesised tones after your first button press.',
      'The sliders let you shape a routine that suits the work: focus blocks from 1 to 90 minutes, short breaks from 1 to 30, long breaks from 5 to 60, and a long break after every 2 to 8 focus sessions. It is a good fit for revision, writing drafts, coding sprints, chores or admin batches. Phase state, counts and settings live in the open tab only and reset on reload, and no data about your sessions is sent anywhere.',
    ],
    features: [
      'Focus, short break and long break phases with a 25 / 5 / 15 minute default cycle',
      'Adjustable focus length (1–90 min), short break (1–30 min), long break (5–60 min) and long break interval (2–8 sessions)',
      'Session counter with filled dots showing progress toward the next long break',
      'Optional auto-start that rolls straight into the next phase, off by default',
      'Optional synthesised chime when a phase ends, unlocked by your first button press',
      'Start, Pause, Resume, Skip and Reset session controls with a progress bar for the current phase',
      'Clock-based deadline that catches up correctly after a throttled tab or sleeping computer',
    ],
    howTo: [
      'Keep the default 25-minute focus, 5-minute short break and 15-minute long break, or drag the sliders to change them.',
      'Choose how many focus sessions should earn a long break, from 2 to 8.',
      'Press Start to begin the focus phase; the phase badge and session dots update as the cycle advances.',
      'When the focus clock reaches zero, start the break that appears, or tick Auto-start next phase if you would rather it begin by itself.',
      'Press Skip to move on without crediting the current phase, or Reset session to return to a fresh 25:00.',
      'Keep Beep when a phase ends ticked to hear three short tones whenever the timer switches phases.',
    ],
    faq: [
      {
        q: 'How does the Pomodoro Technique work?',
        a: 'Choose one task, work on it for a single focus block of about 25 minutes, then take a short five-minute break. After four focus blocks, take a longer break of 15 to 30 minutes before starting the next cycle.',
      },
      {
        q: 'Can I change the focus and break lengths?',
        a: 'Yes. Four sliders control the focus block (1–90 minutes), short break (1–30 minutes), long break (5–60 minutes) and how many focus sessions earn a long break (2–8). Changes apply while idle and from the next phase once running.',
      },
      {
        q: 'What does Skip do?',
        a: 'Skip moves straight to the next phase without running the current one to zero. A skipped focus block is not counted as completed, while skipping a long break still resets the cycle counter so the next focus block starts fresh.',
      },
      {
        q: 'What happens when a phase finishes with auto-start off?',
        a: 'The timer stops at the start of the next phase and shows its full duration, for example a five-minute short break. Press Resume to begin that phase, or turn on Auto-start next phase to roll straight into it.',
      },
      {
        q: 'Does the timer stay accurate in a background tab?',
        a: 'Each phase stores an absolute deadline based on Date.now(). If the browser slows timers in a hidden tab or the computer sleeps, the next check compares the real clock with that deadline and catches up, even starting phases missed with auto-start enabled.',
      },
      {
        q: 'Why is there no sound when a phase ends?',
        a: 'Browsers only allow audio after a user gesture, so press Start or the Beep checkbox once before relying on the chime. Check that Beep when a phase ends is ticked, confirm the device volume is up, and keep the tab open.',
      },
      {
        q: 'Is my focus history stored between visits?',
        a: 'No. Session counts, dots and phase state exist only in the open tab and reset when you reload or press Reset session. The timer needs no account, keeps working offline, and never sends your settings anywhere.',
      },
    ],
    related: ['stopwatch', 'countdown-timer', 'time-duration-calculator', 'date-calculator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
