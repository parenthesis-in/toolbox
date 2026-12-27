import { describe, expect, it } from 'vitest';
import { calculateAverages, parseNumberList } from './average-calculator';

describe('parseNumberList', () => {
  it('parses numbers separated by commas', () => {
    expect(parseNumberList('12, 15, 18, 22')).toEqual({ numbers: [12, 15, 18, 22], invalid: [] });
  });

  it('parses numbers separated by spaces, tabs and new lines', () => {
    expect(parseNumberList('12 15\n18\t22')).toEqual({ numbers: [12, 15, 18, 22], invalid: [] });
    expect(parseNumberList('1,\n2,  3\n\n4')).toEqual({ numbers: [1, 2, 3, 4], invalid: [] });
  });

  it('handles empty and whitespace-only input', () => {
    expect(parseNumberList('')).toEqual({ numbers: [], invalid: [] });
    expect(parseNumberList('   \n\t , ; ')).toEqual({ numbers: [], invalid: [] });
  });

  it('collects invalid tokens once, in order, while keeping the valid numbers', () => {
    const parsed = parseNumberList('12, abc, 15, 12%, abc, ₹50');
    expect(parsed.numbers).toEqual([12, 15]);
    expect(parsed.invalid).toEqual(['abc', '12%', '₹50']);
  });

  it('returns no numbers when every token is invalid', () => {
    expect(parseNumberList('one two three')).toEqual({ numbers: [], invalid: ['one', 'two', 'three'] });
  });

  it('accepts decimals, signs, leading dots and scientific notation', () => {
    expect(parseNumberList('1.5, -2, +3, .5, 5., 1e3, 2.5E-2')).toEqual({
      numbers: [1.5, -2, 3, 0.5, 5, 1000, 0.025],
      invalid: [],
    });
  });

  it('accepts a Unicode minus sign, which spreads from word processors', () => {
    expect(parseNumberList('−4, −2.5, 10')).toEqual({ numbers: [-4, -2.5, 10], invalid: [] });
  });

  it('treats a thousands separator as a value separator', () => {
    // Commas separate values, so "1,200" arrives as two numbers rather than one.
    expect(parseNumberList('1,200')).toEqual({ numbers: [1, 200], invalid: [] });
  });

  it('rejects dangling operators and non-finite values', () => {
    const parsed = parseNumberList('1.2.3, +, -, Infinity, NaN, 1e999');
    expect(parsed.numbers).toEqual([]);
    expect(parsed.invalid).toEqual(['1.2.3', '+', '-', 'Infinity', 'NaN', '1e999']);
  });
});

describe('calculateAverages', () => {
  it('computes every statistic for the sample list', () => {
    expect(calculateAverages([12, 15, 18, 22])).toEqual({
      count: 4,
      sum: 67,
      mean: 16.75,
      median: 16.5,
      mode: [],
      min: 12,
      max: 22,
      range: 10,
    });
  });

  it('finds the median of an odd-count list regardless of order', () => {
    const result = calculateAverages([30, 10, 20]);
    expect(result).toMatchObject({ count: 3, sum: 60, mean: 20, median: 20, mode: [], min: 10, max: 30, range: 20 });
  });

  it('finds the median of an even-count list as the mean of the middle pair', () => {
    expect(calculateAverages([1, 2, 3, 4])).toMatchObject({ median: 2.5, mean: 2.5 });
    expect(calculateAverages([9, 1, 5, 3])).toMatchObject({ median: 4, mean: 4.5, min: 1, max: 9, range: 8 });
  });

  it('reports several modes when values tie', () => {
    expect(calculateAverages([1, 2, 2, 3, 3, 4])).toMatchObject({ mode: [2, 3], median: 2.5, mean: 15 / 6 });
    expect(calculateAverages([5, 5, 1, 1])).toMatchObject({ mode: [1, 5], median: 3 });
  });

  it('reports a single mode, sorted ascending', () => {
    expect(calculateAverages([4, 7, 7, 2, 7, 9])).toMatchObject({ mode: [7], median: 7, count: 6, sum: 36 });
  });

  it('reports no mode when nothing repeats', () => {
    expect(calculateAverages([1, 2, 3])?.mode).toEqual([]);
  });

  it('handles a single value', () => {
    expect(calculateAverages([7])).toEqual({
      count: 1,
      sum: 7,
      mean: 7,
      median: 7,
      mode: [],
      min: 7,
      max: 7,
      range: 0,
    });
    expect(calculateAverages([7, 7])?.mode).toEqual([7]);
  });

  it('returns null for an empty list or non-finite entries', () => {
    expect(calculateAverages([])).toBeNull();
    expect(calculateAverages([1, NaN])).toBeNull();
    expect(calculateAverages([Infinity])).toBeNull();
  });

  it('handles negative numbers', () => {
    expect(calculateAverages([-5, 0, 5])).toEqual({
      count: 3,
      sum: 0,
      mean: 0,
      median: 0,
      mode: [],
      min: -5,
      max: 5,
      range: 10,
    });
    expect(calculateAverages([-2, -2, 1])).toMatchObject({ mode: [-2], median: -2, mean: -1, range: 3 });
  });

  it('cleans floating-point noise from sums, means, medians and ranges', () => {
    expect(calculateAverages([0.1, 0.2])).toEqual({
      count: 2,
      sum: 0.3,
      mean: 0.15,
      median: 0.15,
      mode: [],
      min: 0.1,
      max: 0.2,
      range: 0.1,
    });
    expect(calculateAverages([0.1, 0.1, 0.2])?.sum).toBe(0.4);
  });

  it('does not mutate the input array', () => {
    const input = [5, 1, 3];
    calculateAverages(input);
    expect(input).toEqual([5, 1, 3]);
  });
});
