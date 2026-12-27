/**
 * Pure BMI helpers (no React, no DOM).
 *
 * BMI = weight (kg) / height (m)². The value is rounded to one decimal place,
 * which is how BMI is reported clinically, and the category is read from that
 * rounded figure so the badge always agrees with the number on screen.
 *
 * Adult cut-offs used (WHO international):
 *   Underweight     < 18.5
 *   Normal weight   18.5 – 24.9
 *   Overweight      25.0 – 29.9
 *   Obese           >= 30.0
 *
 * Healthy weight range: BMI 18.5 to 24.9 for the given height.
 */

export type BmiCategory = 'Underweight' | 'Normal weight' | 'Overweight' | 'Obese';

export interface BmiInput {
  /** Weight in kilograms (> 0). */
  weightKg: number;
  /** Height in centimetres (> 0). */
  heightCm: number;
}

export interface HealthyWeightRange {
  /** Weight at BMI 18.5 for this height, in kilograms. */
  minKg: number;
  /** Weight at BMI 24.9 for this height, in kilograms. */
  maxKg: number;
}

export const HEALTHY_BMI_MIN = 18.5;
export const HEALTHY_BMI_MAX = 24.9;
export const OVERWEIGHT_BMI = 25;
export const OBESE_BMI = 30;
export const BMI_PRIME_REFERENCE = 25;
export const KG_PER_POUND = 0.45359237;
export const CM_PER_INCH = 2.54;

function assertPositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be greater than zero.`);
  }
}

/** BMI rounded to one decimal place. Throws RangeError for non-positive or non-finite inputs. */
export function calculateBmi({ weightKg, heightCm }: BmiInput): number {
  assertPositive(weightKg, 'Weight');
  assertPositive(heightCm, 'Height');
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

/**
 * Classify a BMI value using WHO adult cut-offs.
 * 18.5 → Normal weight, 25 → Overweight, 30 → Obese. Throws RangeError for non-positive values.
 */
export function bmiCategory(bmi: number): BmiCategory {
  assertPositive(bmi, 'BMI');
  if (bmi < HEALTHY_BMI_MIN) return 'Underweight';
  if (bmi < OVERWEIGHT_BMI) return 'Normal weight';
  if (bmi < OBESE_BMI) return 'Overweight';
  return 'Obese';
}

/** Weight range (kg) that keeps BMI between 18.5 and 24.9 for a given height in cm. */
export function healthyWeightRange(heightCm: number): HealthyWeightRange {
  assertPositive(heightCm, 'Height');
  const heightM = heightCm / 100;
  const square = heightM * heightM;
  return { minKg: HEALTHY_BMI_MIN * square, maxKg: HEALTHY_BMI_MAX * square };
}

/** BMI Prime = BMI / 25; 1.0 sits exactly on the overweight threshold. */
export function bmiPrime(bmi: number): number {
  assertPositive(bmi, 'BMI');
  return bmi / BMI_PRIME_REFERENCE;
}

/** Convert pounds to kilograms (1 lb = 0.45359237 kg). */
export function kgFromPounds(pounds: number): number {
  return pounds * KG_PER_POUND;
}

/** Convert kilograms to pounds. */
export function poundsFromKg(kg: number): number {
  return kg / KG_PER_POUND;
}

/** Convert feet + inches to centimetres (1 in = 2.54 cm exactly). */
export function cmFromFeetInches(feet: number, inches: number): number {
  return (feet * 12 + inches) * CM_PER_INCH;
}
