import { describe, expect, it } from 'vitest';
import {
  BMI_PRIME_REFERENCE,
  bmiCategory,
  bmiPrime,
  calculateBmi,
  cmFromFeetInches,
  healthyWeightRange,
  kgFromPounds,
  poundsFromKg,
} from './bmi-calculator';

describe('calculateBmi', () => {
  it('computes BMI in kg/m² rounded to one decimal place', () => {
    expect(calculateBmi({ weightKg: 60, heightCm: 165 })).toBe(22); // 22.0386 → 22.0
    expect(calculateBmi({ weightKg: 70, heightCm: 175 })).toBe(22.9); // 22.8571 → 22.9
    expect(calculateBmi({ weightKg: 72.25, heightCm: 170 })).toBe(25); // exactly 25
    expect(calculateBmi({ weightKg: 86.7, heightCm: 170 })).toBe(30); // exactly 30
  });

  it('matches the WHO worked examples', () => {
    // 1.75 m, 78 kg → 25.5 (overweight range)
    expect(calculateBmi({ weightKg: 78, heightCm: 175 })).toBe(25.5);
    // 1.60 m, 45 kg → 17.6 (underweight range)
    expect(calculateBmi({ weightKg: 45, heightCm: 160 })).toBe(17.6);
  });

  it('handles imperial conversions before the BMI formula', () => {
    // 5 ft 9 in = 175.26 cm; 160 lb = 72.5748 kg → BMI 23.6
    const heightCm = cmFromFeetInches(5, 9);
    const weightKg = kgFromPounds(160);
    expect(heightCm).toBeCloseTo(175.26, 6);
    expect(weightKg).toBeCloseTo(72.5748, 4);
    expect(calculateBmi({ weightKg, heightCm })).toBe(23.6);
  });

  it('rejects zero, negative and non-finite height or weight', () => {
    expect(() => calculateBmi({ weightKg: 60, heightCm: 0 })).toThrow(RangeError);
    expect(() => calculateBmi({ weightKg: 60, heightCm: -165 })).toThrow(RangeError);
    expect(() => calculateBmi({ weightKg: 0, heightCm: 165 })).toThrow(RangeError);
    expect(() => calculateBmi({ weightKg: -60, heightCm: 165 })).toThrow(RangeError);
    expect(() => calculateBmi({ weightKg: 60, heightCm: Number.NaN })).toThrow(RangeError);
    expect(() => calculateBmi({ weightKg: Number.POSITIVE_INFINITY, heightCm: 165 })).toThrow(RangeError);
  });
});

describe('bmiCategory boundaries', () => {
  it('classifies values below 18.5 as Underweight', () => {
    expect(bmiCategory(12)).toBe('Underweight');
    expect(bmiCategory(18.4)).toBe('Underweight');
    expect(bmiCategory(18.49)).toBe('Underweight');
  });

  it('includes 18.5 and everything up to (not including) 25 in Normal weight', () => {
    expect(bmiCategory(18.5)).toBe('Normal weight');
    expect(bmiCategory(22)).toBe('Normal weight');
    expect(bmiCategory(24.9)).toBe('Normal weight');
    expect(bmiCategory(24.99)).toBe('Normal weight');
  });

  it('starts Overweight at exactly 25 and Obese at exactly 30', () => {
    expect(bmiCategory(25)).toBe('Overweight');
    expect(bmiCategory(25.01)).toBe('Overweight');
    expect(bmiCategory(29.9)).toBe('Overweight');
    expect(bmiCategory(29.99)).toBe('Overweight');
    expect(bmiCategory(30)).toBe('Obese');
    expect(bmiCategory(30.1)).toBe('Obese');
    expect(bmiCategory(42)).toBe('Obese');
  });

  it('rejects zero, negative and non-finite BMI values', () => {
    expect(() => bmiCategory(0)).toThrow(RangeError);
    expect(() => bmiCategory(-20)).toThrow(RangeError);
    expect(() => bmiCategory(Number.NaN)).toThrow(RangeError);
  });

  it('agrees with calculateBmi at the classification edges for a 170 cm adult', () => {
    // BMI 18.5 at 170 cm = 53.465 kg; BMI 25 = 72.25 kg; BMI 30 = 86.7 kg.
    expect(bmiCategory(calculateBmi({ weightKg: 53.465, heightCm: 170 }))).toBe('Normal weight');
    expect(bmiCategory(calculateBmi({ weightKg: 72.25, heightCm: 170 }))).toBe('Overweight');
    expect(bmiCategory(calculateBmi({ weightKg: 86.7, heightCm: 170 }))).toBe('Obese');
    expect(bmiCategory(calculateBmi({ weightKg: 53, heightCm: 170 }))).toBe('Underweight');
  });
});

describe('healthyWeightRange', () => {
  it('returns weights for BMI 18.5 and 24.9 at the given height', () => {
    const range = healthyWeightRange(165);
    expect(range.minKg).toBeCloseTo(50.36625, 6); // 18.5 × 1.65²
    expect(range.maxKg).toBeCloseTo(67.79025, 6); // 24.9 × 1.65²
  });

  it('scales with the square of height', () => {
    const short = healthyWeightRange(150);
    const tall = healthyWeightRange(180);
    expect(short.minKg).toBeCloseTo(41.625, 6);
    expect(short.maxKg).toBeCloseTo(56.025, 6);
    expect(tall.minKg).toBeCloseTo(59.94, 6);
    expect(tall.maxKg).toBeCloseTo(80.676, 6);
  });

  it('converts the range to pounds for imperial display', () => {
    const range = healthyWeightRange(165);
    expect(poundsFromKg(range.minKg)).toBeCloseTo(111.04, 2);
    expect(poundsFromKg(range.maxKg)).toBeCloseTo(149.45, 2);
    expect(kgFromPounds(poundsFromKg(60))).toBeCloseTo(60, 9);
  });

  it('rejects zero, negative and non-finite heights', () => {
    expect(() => healthyWeightRange(0)).toThrow(RangeError);
    expect(() => healthyWeightRange(-165)).toThrow(RangeError);
    expect(() => healthyWeightRange(Number.NaN)).toThrow(RangeError);
  });
});

describe('unit conversions and BMI Prime', () => {
  it('converts pounds to kilograms', () => {
    expect(kgFromPounds(0)).toBe(0);
    expect(kgFromPounds(1)).toBeCloseTo(0.45359237, 10);
    expect(kgFromPounds(150)).toBeCloseTo(68.0389, 4);
  });

  it('converts feet and inches to centimetres', () => {
    expect(cmFromFeetInches(5, 0)).toBeCloseTo(152.4, 10);
    expect(cmFromFeetInches(5, 7)).toBeCloseTo(170.18, 10);
    expect(cmFromFeetInches(6, 0)).toBeCloseTo(182.88, 10);
    expect(cmFromFeetInches(5, 12)).toBeCloseTo(cmFromFeetInches(6, 0), 10);
  });

  it('computes BMI Prime as BMI / 25', () => {
    expect(BMI_PRIME_REFERENCE).toBe(25);
    expect(bmiPrime(25)).toBe(1);
    expect(bmiPrime(22)).toBeCloseTo(0.88, 10);
    expect(bmiPrime(30)).toBeCloseTo(1.2, 10);
    expect(() => bmiPrime(0)).toThrow(RangeError);
  });
});
