import { buildToolTitle } from '../seo';
import type { ToolEntry } from '../types';

/**
 * CSS generators (Phase 3, 3 tools, category developer): Box Shadow Generator, Border Radius Generator, CSS Gradient Generator.
 *   - box-shadow-generator
 *   - border-radius-generator
 *   - gradient-generator
 */
export const developerCssTools: ToolEntry[] = [
  /* ------------------------------------------------------------------ */
  /* Box Shadow Generator                                                */
  /* ------------------------------------------------------------------ */
  {
    slug: 'box-shadow-generator',
    name: 'Box Shadow Generator',
    category: 'developer',
    title: buildToolTitle('Box Shadow Generator', 'developer'),
    description:
      'Craft realistic depth for any UI element with this free box shadow generator. Tune offset, blur, spread, colour, opacity and inset, then copy CSS or Tailwind.',
    nameHi: 'बॉक्स शैडो जनरेटर',
    descriptionHi: 'किसी भी UI एलिमेंट को गहराई देने के लिए यह मुफ़्त बॉक्स शैडो जनरेटर इस्तेमाल करें। ऑफ़सेट, ब्लर, स्प्रेड, रंग, ओपैसिटी और इनसेट सेट करें, फिर CSS या Tailwind कॉपी करें।',
    keywords: [
      'box shadow generator',
      'css box shadow',
      'box-shadow generator',
      'tailwind shadow generator',
      'inset box shadow',
      'css shadow maker',
    ],
    primaryKeyword: 'box shadow generator',
    intro:
      'Design layered depth for cards, buttons and modals with this free box shadow generator. Drag sliders for horizontal and vertical offset, blur, spread, colour and opacity, toggle an inset shadow, and watch the preview tile redraw instantly. Copy the finished CSS declaration or the Tailwind arbitrary class with one click.',
    about: [
      'A CSS box-shadow takes two to four lengths — offset-x, offset-y, blur-radius and spread-radius — followed by a colour, with the optional inset keyword placed first. This tool assembles that declaration in the order browsers expect, for example box-shadow: 0px 4px 12px 0px rgba(15, 23, 42, 0.1);. Positive horizontal offsets push the shadow right, positive vertical offsets push it down, blur softens the edge, and spread grows or shrinks the shadow before the blur is applied.',
      'Colours are chosen as hex values and converted to rgba() using the opacity percentage, so a 10% navy shadow stays subtle on a white card instead of turning solid grey. Alpha is rounded to two decimals and trailing zeros are trimmed, keeping the output compact. The Tailwind result rewrites the same shadow as shadow-[0_4px_12px_0px_rgba(15,23,42,0.1)], replacing spaces with underscores because arbitrary values cannot contain whitespace. Four presets — Soft, Elevated, Sharp and Inset — cover the depths most interfaces need.',
      'Extreme settings are clamped before they reach the output: offsets and spread stay within −50 and 50 px, blur within 0 and 100 px, opacity within 0 and 100 percent, and every length is rounded to a whole pixel. Negative spread contracts the shadow and, paired with a generous blur, gives a tight floating effect; negative offsets are equally valid and are often used on inset shadows to draw a thin highlight along the top edge of a panel. Each result is one self-contained declaration, so it drops into a stylesheet or inline style unchanged.',
    ],
    features: [
      'Sliders for horizontal offset, vertical offset, blur radius and spread radius',
      'Colour picker with a 0–100% opacity slider that outputs a clean rgba() value',
      'Inset toggle for inner shadows on inputs and pressed buttons',
      'Presets for Soft, Elevated, Sharp and Inset shadows with active-state highlighting',
      'Copy-ready CSS declaration and Tailwind arbitrary shadow class',
      'Live preview tile that redraws as you drag any control',
      'Out-of-range values are clamped and lengths rounded to whole pixels',
    ],
    howTo: [
      'Pick a preset such as Soft or Elevated, or start adjusting the sliders yourself.',
      'Set the horizontal and vertical offsets; positive values move the shadow right and down.',
      'Adjust blur, spread and opacity until the edge looks right on the preview card.',
      'Choose a shadow colour and tick “Inset shadow” for a recessed effect.',
      'Copy the CSS declaration or the Tailwind class and paste it into your stylesheet or markup.',
    ],
    faq: [
      {
        q: 'What order do values go in for CSS box-shadow?',
        a: 'The lengths are offset-x, offset-y, blur-radius and spread-radius, followed by the colour, with the word inset first if needed. For example: box-shadow: 4px 4px 0px 0px rgba(0, 0, 0, 1);',
      },
      {
        q: 'What does a negative spread radius do?',
        a: 'A negative spread shrinks the shadow inward on every side before the blur is applied. Paired with a large blur and a small vertical offset, it creates the tight, floating look behind many modern cards.',
      },
      {
        q: 'Why is opacity separate from the shadow colour?',
        a: 'Splitting colour from opacity makes soft shadows easy to tune: keep one dark navy or black and slide the alpha between 5% and 25%. The tool converts your hex colour into an rgba() value with the chosen alpha.',
      },
      {
        q: 'How does the Tailwind output work?',
        a: 'Tailwind lets you supply any shadow through an arbitrary value such as shadow-[0_4px_12px_0px_rgba(15,23,42,0.1)]. Spaces become underscores and the inset keyword stays as the first token, so the class can be pasted straight into a className.',
      },
      {
        q: 'When should I use an inset box shadow?',
        a: 'Inset shadows sit inside the element. They suit text inputs, toggle tracks and pressed buttons, and can also draw a thin highlight along the top edge of a card when the offset is negative and the blur is small.',
      },
      {
        q: 'Can I combine this shadow with other layers?',
        a: 'Yes. Copy the value that follows box-shadow: and list several layers separated by commas inside one rule; the first shadow paints on top. Stacking two or three soft layers gives a more natural depth.',
      },
      {
        q: 'Does the box shadow generator work offline?',
        a: 'It does. The page needs no server calls or third-party scripts once loaded, and every calculation happens in your tab. Install Toolbox or revisit the cached page and the sliders keep responding without a connection.',
      },
    ],
    related: ['border-radius-generator', 'gradient-generator', 'css-formatter', 'color-palette-generator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },

  /* ------------------------------------------------------------------ */
  /* Border Radius Generator                                             */
  /* ------------------------------------------------------------------ */
  {
    slug: 'border-radius-generator',
    name: 'Border Radius Generator',
    category: 'developer',
    title: buildToolTitle('Border Radius Generator', 'developer'),
    description:
      'Round any box with this free border radius generator. Set all four corners from 0 to 150 px, link them together, try presets and copy CSS or Tailwind classes.',
    nameHi: 'बॉर्डर रेडियस जनरेटर',
    descriptionHi: 'इस मुफ़्त बॉर्डर रेडियस जनरेटर से किसी भी बॉक्स के कोने गोल करें। चारों कोनों को 0 से 150 px तक सेट करें, उन्हें लिंक करें, प्रीसेट आज़माएँ और CSS या Tailwind क्लास कॉपी करें।',
    keywords: [
      'border radius generator',
      'css border radius',
      'border-radius generator',
      'rounded corners css',
      'tailwind border radius',
      'css corner radius',
    ],
    primaryKeyword: 'border radius generator',
    intro:
      'Round the corners of buttons, cards, avatars and panels with this free border radius generator. Four sliders set each corner independently or link them to one value, presets cover card, pill, blob and squircle shapes, and the preview updates as you drag. Copy the shortest CSS shorthand or the matching Tailwind class.',
    about: [
      'The CSS border-radius property accepts one to four lengths that map to the top-left, top-right, bottom-right and bottom-left corners in clockwise order. One value applies to every corner, two values alternate corner and side, three values set top-left, the top-right/bottom-left pair and bottom-right, and four values address each corner separately. This generator writes out the four numbers, notices which corners match, and collapses them into the shortest correct form — 16px 8px instead of 16px 8px 16px 8px, for instance.',
      'Each corner is clamped between 0 and 150 px and rounded to a whole pixel before the declaration is built, so dragging a slider or linking corners can never produce invalid CSS. Linking copies the top-left value to the remaining three corners and from then on moves all four together. The Tailwind output mirrors the same shorthand inside an arbitrary utility such as rounded-[16px_8px]; when every corner is zero the class becomes rounded-none.',
      'Rounding beyond half of the shorter side is legal: the browser scales the curves down proportionally until they meet, which is exactly how the Pill preset turns the 112 px high preview box into a capsule. Blob and Bubble presets mix corners for organic avatars and chat bubbles. Pixel units are used throughout rather than percentages, so a shape keeps its corner curve whatever width or height the real element has. All arithmetic runs on your device and the page keeps working offline once it has loaded.',
    ],
    features: [
      'Four corner sliders covering 0 to 150 px in 1 px steps',
      '“Link all corners” mode that rounds every corner with one slider',
      'Presets for Card, Pill, Blob, Squircle and Bubble shapes',
      'Live preview box that reflects the exact border-radius value',
      'Automatic one, two, three or four-value CSS shorthand',
      'Tailwind arbitrary class output such as rounded-[16px_8px]',
      'Copy buttons for the CSS declaration and the Tailwind class',
    ],
    howTo: [
      'Choose a preset, or leave “Link all corners” ticked to move every corner together.',
      'Uncheck “Link all corners” when top-left, top-right, bottom-right and bottom-left should differ.',
      'Drag the sliders between 0 and 150 px while watching the preview box on the right.',
      'Check the shortened CSS value in the output boxes.',
      'Copy the CSS declaration or the Tailwind class into your project.',
    ],
    faq: [
      {
        q: 'How do I round only the top corners of a box?',
        a: 'Uncheck “Link all corners”, then raise the top-left and top-right sliders while leaving the bottom pair at zero. The output becomes a four-value shorthand such as border-radius: 16px 16px 0px 0px; which Tailwind receives as rounded-[16px_16px_0px_0px].',
      },
      {
        q: 'Why does the output sometimes have only one or two values?',
        a: 'CSS lets matching corners share a value. When all four corners are equal the declaration needs one number; when top-left matches bottom-right and top-right matches bottom-left, two numbers are enough. Shorter declarations are easier to read and behave identically.',
      },
      {
        q: 'What happens if a radius is larger than half the box?',
        a: 'The browser scales overlapping curves down until they fit, so the box never breaks. A 64 px radius on a box only 112 px tall therefore produces a full capsule, which is how the Pill preset is built without using percentages.',
      },
      {
        q: 'Can I use percentages instead of pixels?',
        a: 'Percentages are valid in CSS but depend on element dimensions, so a circle needs 50% while the same code stretches into an ellipse on a wider box. Pixels keep the same corner curve whatever the width or height, so this generator sticks to px.',
      },
      {
        q: 'How does the Tailwind class map to the CSS?',
        a: 'Tailwind arbitrary values replace the spaces of a shorthand with underscores and put the result inside rounded-[…]. So border-radius: 16px 8px becomes rounded-[16px_8px], and four zero corners become rounded-none.',
      },
      {
        q: 'Does the tool suit non-square boxes and buttons?',
        a: 'Yes. Radii apply to whatever element you style, so the preview uses a wide rectangle to show how asymmetric corners like Blob and Bubble look on avatars, chat bubbles and cards. The generated values do not depend on element size.',
      },
      {
        q: 'Is the border radius generator usable without an internet connection?',
        a: 'After the page has loaded once it is cached by your browser, and the slider arithmetic needs nothing from a server. You can disconnect and keep refining corner values, then copy the CSS or Tailwind class whenever you are ready.',
      },
    ],
    related: ['box-shadow-generator', 'gradient-generator', 'css-formatter', 'color-palette-generator'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },

  /* ------------------------------------------------------------------ */
  /* CSS Gradient Generator                                              */
  /* ------------------------------------------------------------------ */
  {
    slug: 'gradient-generator',
    name: 'CSS Gradient Generator',
    category: 'developer',
    title: buildToolTitle('CSS Gradient Generator', 'developer'),
    description:
      'Build smooth colour fades with this free CSS gradient generator. Pick linear or radial, set the angle and up to four stops, then copy the CSS declaration.',
    nameHi: 'CSS ग्रेडिएंट जनरेटर',
    descriptionHi: 'इस मुफ़्त CSS ग्रेडिएंट जनरेटर से स्मूद रंगों का फ़ेड बनाएँ। लीनियर या रेडियल चुनें, एंगल और चार तक स्टॉप सेट करें, फिर CSS डिक्लेरेशन कॉपी करें।',
    keywords: [
      'css gradient generator',
      'linear gradient generator',
      'radial gradient generator',
      'gradient maker',
      'css background gradient',
      'gradient color generator',
    ],
    primaryKeyword: 'css gradient generator',
    intro:
      'Compose smooth colour transitions for buttons, hero banners and cards with this free CSS gradient generator. Switch between linear and radial gradients, drag the angle, and fine-tune two to four colour stops against a live preview. When the blend looks right, copy the background or background-image declaration straight into your stylesheet.',
    about: [
      'A CSS gradient is an image generated by the browser from a function such as linear-gradient(135deg, #FF7E5F 0%, #FEB47B 100%). Linear gradients follow a straight line whose direction is an angle in degrees: 0deg points up, 90deg points right, 180deg points down and 270deg points left. This tool wraps angles beyond 360 or below zero back into that circle and lists each colour with its position as a percentage.',
      'Radial gradients spread outward from a centre point. Choosing circle or ellipse produces radial-gradient(circle at center, …) or radial-gradient(ellipse at center, …); an ellipse stretches to the shape of its box while a circle keeps equal radii. Stops are emitted in the order you set them, so moving a colour past its neighbour reshuffles the blend on purpose instead of being silently sorted.',
      'Positions are clamped to 0–100% and rounded to whole numbers, and shorthand hex colours are expanded to six digits before output. You can add up to four stops; a new stop is inserted before the last one at the midpoint of the final pair with a blended colour, which keeps the existing gradient recognisable. Both the background shorthand and background-image longhand are provided because frameworks and inline styles often expect one or the other. The generator is pure arithmetic, so it works offline once the page is cached.',
    ],
    features: [
      'Linear gradients with an angle slider from 0 to 360 degrees',
      'Radial gradients with a choice of circle or ellipse shape',
      'Two to four colour stops, each with a colour picker and 0–100% position slider',
      'Add a stop that blends the last two colours automatically, or remove any stop above the minimum',
      'Presets including Sunset, Ocean, Aurora, Subtle gray and Spotlight',
      'Outputs background and background-image declarations with copy buttons',
      'Live full-width preview with the gradient function printed for verification',
    ],
    howTo: [
      'Pick a preset, or choose Linear or Radial as the gradient type.',
      'For linear gradients, drag the angle slider or keep a diagonal such as 135 degrees.',
      'Adjust each stop colour and its position, or press “Add colour stop” to insert another.',
      'Watch the preview panel update, then check the generated declaration below it.',
      'Copy the background or background-image line into your stylesheet.',
    ],
    faq: [
      {
        q: 'What is the difference between background and background-image here?',
        a: 'Both draw the same gradient. The background shorthand resets other background properties such as repeat and position, while background-image only sets the image layer. Paste whichever matches the rest of your CSS.',
      },
      {
        q: 'Which angle should I use for a horizontal or vertical gradient?',
        a: 'In CSS, 0deg points from bottom to top, 90deg runs left to right, 180deg runs top to bottom and 270deg runs right to left. Diagonal values such as 45deg or 135deg blend across both axes.',
      },
      {
        q: 'Why does 360 degrees come out as 0deg?',
        a: 'Angles wrap around a full turn, so 360deg and 0deg are the same direction, 370deg equals 10deg and −20deg equals 340deg. Normalising keeps the copied declaration consistent no matter where the slider stops.',
      },
      {
        q: 'What happens when two colour stops share a position?',
        a: 'The browser draws a hard edge between them: the gradient reaches the first colour at that percentage and switches immediately to the second. That is useful for stripes and sharp colour blocks without extra elements.',
      },
      {
        q: 'Can I make a gradient with more than four colours?',
        a: 'This interface caps stops at four to keep the controls manageable, which covers most buttons, heroes and cards. For longer blends, create two gradients with the tool and join their stop lists inside one gradient function.',
      },
      {
        q: 'Why keep my stop order instead of sorting by position?',
        a: 'CSS lets a later stop sit at a smaller position than an earlier one, and browsers clamp it up to the previous stop. Preserving your order keeps the preview identical to what the generated declaration will do in the browser.',
      },
      {
        q: 'Does the gradient generator need an internet connection?',
        a: 'No. Building the linear-gradient or radial-gradient string is plain arithmetic performed in your tab. Once the page has been opened and cached, it continues to work with the network switched off.',
      },
    ],
    related: ['box-shadow-generator', 'border-radius-generator', 'color-palette-generator', 'color-picker', 'css-formatter', 'color-contrast-checker'],
    phase: 3,
    offlineCapable: true,
    lastUpdated: '2026-12-27',
  },
];
