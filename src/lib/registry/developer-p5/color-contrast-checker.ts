import { buildToolTitle } from '../../seo';
import type { ToolEntry } from '../../types';

export const tool: ToolEntry = {
  slug: 'color-contrast-checker',
  name: 'Color Contrast Checker',
  category: 'developer',
  title: buildToolTitle('Color Contrast Checker', 'developer'),
  description:
    'Check text and background colours with this free color contrast checker. See WCAG AA and AAA results, a live preview and accessible colour suggestions.',
  nameHi: 'कलर कंट्रास्ट चेकर',
  descriptionHi:
    'मुफ़्त कलर कंट्रास्ट चेकर से टेक्स्ट और बैकग्राउंड रंग का WCAG AA और AAA कंट्रास्ट अनुपात जाँचें, लाइव प्रीव्यू देखें और सुलभ रंग सुझाव पाएँ — सब आपके ब्राउज़र में।',
  keywords: [
    'color contrast checker',
    'wcag contrast checker',
    'color contrast ratio',
    'contrast ratio calculator',
    'accessible color checker',
    'wcag 2.2 contrast',
  ],
  primaryKeyword: 'color contrast checker',
  intro:
    'Check whether text stands out from its background with this free color contrast checker. Enter two hex colours to see the WCAG 2.1/2.2 ratio, pass or fail badges, a live preview and accessible alternatives. The calculation runs entirely in your browser.',
  about: [
    'The checker turns each hex value into red, green and blue channels, linearises each channel and combines them into relative luminance, where black is 0 and white is 1. Contrast is (lighter luminance + 0.05) / (darker luminance + 0.05), from 1:1 up to 21:1. Linearisation uses the WCAG 2.x threshold of 0.03928 on 8-bit channels; this matches the newer 0.04045 threshold because 10/255 falls below both cutoffs and 11/255 above them. Threshold checks use the unrounded ratio, while the headline number is rounded to two decimals.',
    'Five criteria are graded beside the ratio: normal text needs 4.5:1 for AA and 7:1 for AAA, large text needs 3:1 for AA and 4.5:1 for AAA, and UI components or graphical objects need 3:1 for AA. Large text covers 18pt (24px) or larger, or 14pt (about 18.66px) bold. Every badge says Pass or Fail in words as well as colour, and the preview shows 16px body copy, bold text, 24px headings, an example button and a link in your chosen colours.',
    'If the text colour fails normal-text AA, the tool searches 255 small steps of linear RGB mixing toward white and toward black, then offers the nearest shade in each direction that reaches 4.5:1. Each suggestion shows its ratio and an Apply button, and the nearest passing shade is usually much closer to your pick than pure white or black. A direction with no reachable match is explained, such as lighter text on a white background. Copy the plain-text summary for tickets, reviews or design handoffs.',
  ],
  features: [
    'WCAG 2.1/2.2 verdicts for normal AA, normal AAA, large AA, large AAA and UI AA',
    'Synced hex inputs and native colour pickers with inline validation errors',
    'Swap button exchanges text and background colours in one click',
    'Live preview of body copy, bold text, large headings, a button and a link',
    'Nearest lighter and darker accessible text colours with ratios and one-click apply',
    'Copyable summary plus ratio and luminance stat cards',
  ],
  howTo: [
    'Type or pick a text colour; #777777 is a useful starting point.',
    'Set the background the same way, or press Swap colours.',
    'Read the large contrast ratio and the five Pass or Fail badges beneath it.',
    'Compare the sample lines in the live preview.',
    'If normal-text AA fails, apply a suggestion, then copy the summary.',
  ],
  faq: [
    {
      q: 'What is a good color contrast ratio for body text?',
      a: 'For normal-sized text, WCAG AA asks for at least 4.5:1 and AAA asks for 7:1. Large text of 18pt (24px) or 14pt bold and above needs 3:1 for AA and 4.5:1 for AAA.',
    },
    {
      q: 'How does the color contrast checker calculate the ratio?',
      a: 'It converts both hex colours to sRGB channels, linearises each channel and computes relative luminance using the WCAG weights 0.2126, 0.7152 and 0.0722. The ratio adds 0.05 to the lighter and darker luminances before dividing.',
    },
    {
      q: 'Why does #777777 on white fail when the ratio reads 4.48:1?',
      a: 'Normal-text AA requires 4.5:1, and #777777 against #FFFFFF measures about 4.478:1, which falls just short. The display rounds to 4.48, but the badges use the unrounded value, so normal-text AA and AAA fail while large-text AA and UI AA pass.',
    },
    {
      q: 'Are the suggested colours guaranteed to pass?',
      a: 'Yes, at the 4.5:1 target shown in the panel. Each suggestion is tested with the same WCAG formula, so its ratio meets or exceeds the target. Applying it updates the preview and badges immediately.',
    },
    {
      q: 'What counts as large text under WCAG?',
      a: 'Large text is 18pt (24px) or larger at normal weight, or 14pt (about 18.66px) or larger in bold. That is why #777777 on white passes AA for large headings at 3:1 but fails AA for body copy.',
    },
    {
      q: 'Does the tool handle 3-digit hex codes and lowercase input?',
      a: 'Yes. Codes such as #abc or abc are expanded to #AABBCC, and uppercase or lowercase letters are treated the same. The text box trims surrounding spaces, while the colour picker shows the normalised six-digit value.',
    },
    {
      q: 'Is my colour data sent anywhere when I use this checker?',
      a: 'No. Parsing, luminance maths, suggestions and previewing all happen as local JavaScript inside your browser tab. Nothing is uploaded or stored, and the page continues to work offline after your first load.',
    },
  ],
  related: ['color-picker', 'hex-to-rgb', 'color-palette-generator', 'box-shadow-generator', 'gradient-generator'],
  phase: 5,
  offlineCapable: true,
  lastUpdated: '2026-12-29',
};
