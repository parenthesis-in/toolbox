import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'cron-expression-generator',
  name: 'Cron Expression Generator',
  category: 'developer',
  title: 'Cron Expression Generator – Build & Explain Cron',
  description:
    'Use this free cron expression generator to build, validate and explain 5-field crontab schedules, then preview the next eight run times in your local time zone.',
  nameHi: 'क्रॉन एक्सप्रेशन जेनरेटर',
  descriptionHi:
    'इस मुफ़्त क्रॉन एक्सप्रेशन जेनरेटर से 5-फ़ील्ड क्रॉन शेड्यूल बनाएँ, सिंटैक्स जाँचें, आसान भाषा में समझें और अपने स्थानीय समय क्षेत्र में अगले आठ रन समय देखें।',
  keywords: [
    'cron expression generator',
    'cron generator',
    'cron expression builder',
    'cron schedule generator',
    'crontab generator',
    'cron next run',
  ],
  primaryKeyword: 'cron expression generator',
  intro:
    'Build and decode standard five-field cron schedules with this free cron expression generator. Enter a pattern or use the builder to see it normalized, explained in plain English and previewed as the next eight local run times. Everything runs in your browser, with no uploads.',
  about: [
    'The parser reads minute, hour, day of month, month and day of week. Fields accept wildcards, lists, ranges and slash steps such as */15 or 10-20/2. Month names (JAN–DEC) and weekday names (SUN–SAT) are case-insensitive, 0 and 7 both mean Sunday, and ? acts as an alias for * in either day field. Six-field expressions with seconds are rejected with an explicit message.',
    'Day matching uses Vixie cron rules: when both day-of-month and day-of-week are restricted (neither is *), a date matches if either field matches; when one is a wildcard, the other decides. The preview steps through local calendar days on your device clock and skips local times that do not exist because of daylight saving. Impossible dates such as 31 February are reported as schedules that never run, and the search stops after eight years.',
    'The builder keeps five inputs in sync with the raw expression, so you can tweak one field or paste a line from an existing crontab. Eight presets cover common polling, hourly, daily, weekday, weekly, monthly and yearly jobs. Valid expressions are normalized without changing meaning, so MON-FRI becomes 1-5 while a wildcard day field stays distinct from an explicit full range. Copy the expression or description in one click.',
  ],
  features: [
    'Validate five-field cron expressions with field-specific error messages',
    'Builder inputs stay in sync with the raw expression',
    'Lists, ranges, steps, month and weekday names, and ? in day fields',
    'Normalized expression and plain-English description, both copyable',
    'Next eight local run times with weekday, date, time and relative label',
    'Vixie day semantics, leap years, impossible-date detection and 8-year cap',
    'Eight presets from every minute to yearly on 1 January',
    'Works offline in your browser with no sign-up or upload',
  ],
  howTo: [
    'Type an expression such as */15 * * * * or pick a preset.',
    'Or edit one of the five builder inputs; the raw expression updates.',
    'Check the normalized expression and plain-English description.',
    'Review the next eight run times in your local time zone.',
    'Fix any field named in the error note under the input.',
    'Copy the expression or description into your crontab or docs.',
  ],
  faq: [
    {
      q: 'Which cron syntax does this generator support?',
      a: 'It handles the standard five fields — minute, hour, day of month, month and day of week — with wildcards, lists, ranges, slash steps, case-insensitive month and weekday names, and ? as an alias for * in day fields. Six-field expressions with seconds are rejected.',
    },
    {
      q: 'How are day-of-month and day-of-week combined?',
      a: 'When both day fields are restricted (neither is *), Vixie cron matches a date if either field matches. When one is a wildcard, the other field decides. Values 0 and 7 both mean Sunday, and ? acts as a wildcard in either day field.',
    },
    {
      q: 'Why does 0 0 31 2 * never run?',
      a: 'February has no 31st day in any year, so the day-of-month and month fields can never be satisfied together. The generator detects impossible date combinations up front, reports that the schedule never runs and never enters an endless search loop.',
    },
    {
      q: 'Which time zone do the next run times use?',
      a: 'Run times come from your browser’s local clock, matching the time zone of the device you are using. Each row lists the full weekday, date and 24-hour time along with a relative hint such as “in 2 hours” from the last refresh.',
    },
    {
      q: 'How far ahead does the preview search?',
      a: 'The search advances one local calendar day at a time and stops after eight years or once eight runs are collected. If a valid schedule has no occurrence within that window, the page explains that instead of showing a blank list.',
    },
    {
      q: 'Does normalizing change what an expression does?',
      a: 'No. Normalization writes each field in canonical numeric form: 0-59 becomes *, month and weekday names become numbers, and long lists compress into ranges. A wildcard day field stays distinct from an explicit full range so Vixie OR semantics are preserved.',
    },
    {
      q: 'Can I use a question mark in the day fields?',
      a: 'Yes. Day-of-month and day-of-week accept ? as an alias for *, which helps when porting expressions from tools that require one day field to be a wildcard. Using ? in another field, or mixing it with values, returns an error.',
    },
    {
      q: 'Is my expression uploaded anywhere?',
      a: 'No. Parsing, validation, descriptions and run-time calculations all run as local JavaScript in this tab. Your text stays on your device, nothing is sent to analytics, and the tool keeps working offline.',
    },
  ],
  related: ['yaml-to-json', 'unix-timestamp-converter', 'json-formatter', 'regex-tester', 'json-to-yaml', 'date-calculator'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
