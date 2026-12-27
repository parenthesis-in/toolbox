import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  buildGradient,
  mixHex,
  normaliseAngle,
  normaliseStops,
  type GradientType,
  type RadialShape,
} from './gradient-generator';

describe('normaliseAngle', () => {
  it('wraps angles into 0–359 degrees', () => {
    expect(normaliseAngle(0)).toBe(0);
    expect(normaliseAngle(135)).toBe(135);
    expect(normaliseAngle(360)).toBe(0);
    expect(normaliseAngle(370)).toBe(10);
    expect(normaliseAngle(-20)).toBe(340);
    expect(normaliseAngle(-360)).toBe(0);
    expect(normaliseAngle(765)).toBe(45);
  });

  it('rounds to whole degrees and treats non-finite values as zero', () => {
    expect(normaliseAngle(44.6)).toBe(45);
    expect(normaliseAngle(Number.NaN)).toBe(0);
    expect(normaliseAngle(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('normaliseStops', () => {
  it('clamps positions, rounds them and normalises colours', () => {
    expect(
      normaliseStops([
        { color: '#abc', position: -25 },
        { color: 'ff8800', position: 140 },
        { color: 'nope', position: 33.6 },
        { color: '#00ff00', position: Number.NaN },
      ]),
    ).toEqual([
      { color: '#AABBCC', position: 0 },
      { color: '#FF8800', position: 100 },
      { color: '#000000', position: 34 },
      { color: '#00FF00', position: 0 },
    ]);
  });
});

describe('mixHex', () => {
  it('blends two colours linearly', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mixHex('#FF0000', '#0000FF', 0)).toBe('#FF0000');
    expect(mixHex('#FF0000', '#0000FF', 1)).toBe('#0000FF');
    expect(mixHex('#FF0000', '#0000FF', 0.5)).toBe('#800080');
  });

  it('clamps the blend ratio and treats invalid colours as black', () => {
    expect(mixHex('#000000', '#FFFFFF', 5)).toBe('#FFFFFF');
    expect(mixHex('#000000', '#FFFFFF', -1)).toBe('#000000');
    expect(mixHex('nope', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(mixHex('#FFFFFF', '#000000', Number.NaN)).toBe('#FFFFFF');
    expect(mixHex('#000000', '#FFFFFF', Number.NaN)).toBe('#000000');
  });
});

describe('buildGradient', () => {
  it('builds a linear gradient with background and background-image declarations', () => {
    const result = buildGradient({
      type: 'linear',
      angle: 135,
      stops: [
        { color: '#FF7E5F', position: 0 },
        { color: '#FEB47B', position: 100 },
      ],
    });
    expect(result.value).toBe('linear-gradient(135deg, #FF7E5F 0%, #FEB47B 100%)');
    expect(result.css).toBe('background: linear-gradient(135deg, #FF7E5F 0%, #FEB47B 100%);');
    expect(result.backgroundImage).toBe('background-image: linear-gradient(135deg, #FF7E5F 0%, #FEB47B 100%);');
    expect(result.type).toBe('linear');
    expect(result.angle).toBe(135);
  });

  it('normalises the angle while keeping stop order', () => {
    const result = buildGradient({
      type: 'linear',
      angle: -90,
      stops: [
        { color: '#abc', position: 0 },
        { color: '#123456', position: 50 },
        { color: '#FF0000', position: 100 },
      ],
    });
    expect(result.angle).toBe(270);
    expect(result.value).toBe('linear-gradient(270deg, #AABBCC 0%, #123456 50%, #FF0000 100%)');
  });

  it('keeps the supplied order of unsorted stops and clamps their positions', () => {
    const result = buildGradient({
      type: 'linear',
      angle: 90,
      stops: [
        { color: '#FF0000', position: 180 },
        { color: '#00FF00', position: -10 },
      ],
    });
    expect(result.value).toBe('linear-gradient(90deg, #FF0000 100%, #00FF00 0%)');
    expect(result.stops).toEqual([
      { color: '#FF0000', position: 100 },
      { color: '#00FF00', position: 0 },
    ]);
  });

  it('builds radial gradients with a circle or ellipse at center and ignores the angle', () => {
    const circle = buildGradient({
      type: 'radial',
      angle: 135,
      stops: [
        { color: '#112233', position: 0 },
        { color: '#445566', position: 100 },
      ],
    });
    expect(circle.value).toBe('radial-gradient(circle at center, #112233 0%, #445566 100%)');
    expect(circle.css).toBe('background: radial-gradient(circle at center, #112233 0%, #445566 100%);');
    expect(circle.angle).toBe(0);

    const ellipse = buildGradient({
      type: 'radial',
      angle: 45,
      shape: 'ellipse',
      stops: [
        { color: '#FFF', position: 0 },
        { color: '#000', position: 100 },
      ],
    });
    expect(ellipse.value).toBe('radial-gradient(ellipse at center, #FFFFFF 0%, #000000 100%)');
    expect(ellipse.backgroundImage).toBe(
      'background-image: radial-gradient(ellipse at center, #FFFFFF 0%, #000000 100%);',
    );
    expect(ellipse.angle).toBe(0);
  });

  it('falls back to a circle for unknown radial shapes and to linear for unknown types', () => {
    const result = buildGradient({
      type: 'conic' as unknown as GradientType,
      angle: 30,
      shape: 'diamond' as unknown as RadialShape,
      stops: [
        { color: '#000000', position: 0 },
        { color: '#FFFFFF', position: 100 },
      ],
    });
    expect(result.type).toBe('linear');
    expect(result.value).toBe('linear-gradient(30deg, #000000 0%, #FFFFFF 100%)');
  });

  it('maps invalid stop colours to black', () => {
    const result = buildGradient({
      type: 'linear',
      angle: 0,
      stops: [
        { color: 'rgb(1,2,3)', position: 0 },
        { color: '#f00', position: 100 },
      ],
    });
    expect(result.value).toBe('linear-gradient(0deg, #000000 0%, #FF0000 100%)');
  });

  it('throws when fewer than two stops are supplied', () => {
    expect(() => buildGradient({ type: 'linear', angle: 90, stops: [] })).toThrow(RangeError);
    expect(() =>
      buildGradient({ type: 'linear', angle: 90, stops: [{ color: '#000000', position: 0 }] }),
    ).toThrow(/at least two/);
  });
});

describe('GRADIENT_PRESETS', () => {
  it('includes Sunset, Ocean, Aurora, Subtle gray and a radial Spotlight preset', () => {
    const labels = GRADIENT_PRESETS.map((preset) => preset.label);
    expect(labels).toEqual(['Sunset', 'Ocean', 'Aurora', 'Subtle gray', 'Spotlight']);
    expect(GRADIENT_PRESETS.some((preset) => preset.type === 'radial')).toBe(true);
    expect(GRADIENT_PRESETS.filter((preset) => preset.type === 'linear').length).toBeGreaterThanOrEqual(4);
  });

  it('builds every preset without throwing', () => {
    for (const preset of GRADIENT_PRESETS) {
      const result = buildGradient({
        type: preset.type,
        angle: preset.angle,
        shape: preset.shape,
        stops: preset.stops,
      });
      expect(result.value.startsWith(preset.type === 'radial' ? 'radial-gradient(' : 'linear-gradient(')).toBe(true);
      expect(result.stops.length).toBe(preset.stops.length);
      expect(result.css).toContain(result.value);
    }
  });

  it('uses Sunset as the default preset', () => {
    expect(DEFAULT_GRADIENT.id).toBe('sunset');
    expect(DEFAULT_GRADIENT.stops.length).toBe(2);
  });

  it('uses a 3-stop Aurora and a 2-stop subtle gray', () => {
    const aurora = GRADIENT_PRESETS.find((preset) => preset.id === 'aurora');
    const gray = GRADIENT_PRESETS.find((preset) => preset.id === 'gray');
    expect(aurora?.stops.length).toBe(3);
    expect(gray?.stops.map((stop) => stop.color)).toEqual(['#F8FAFC', '#E2E8F0']);
  });
});
