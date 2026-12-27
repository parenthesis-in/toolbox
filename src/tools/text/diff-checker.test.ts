import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MAX_CELLS,
  DEFAULT_MAX_LINES,
  DiffTooLargeError,
  diffLines,
  diffStats,
  splitDiffLines,
  toUnifiedDiff,
  tryDiffLines,
} from './diff-checker';

function lines(count: number, prefix = 'line'): string {
  return Array.from({ length: count }, (_, index) => `${prefix} ${index + 1}`).join('\n');
}

describe('splitDiffLines', () => {
  it('returns no lines for empty text and one line per entry otherwise', () => {
    expect(splitDiffLines('')).toEqual([]);
    expect(splitDiffLines('one')).toEqual(['one']);
    expect(splitDiffLines('one\ntwo')).toEqual(['one', 'two']);
  });

  it('normalizes CRLF and lone CR line endings', () => {
    expect(splitDiffLines('a\r\nb\rc\nd')).toEqual(['a', 'b', 'c', 'd']);
  });

  it('ignores one trailing newline but keeps deliberate blank lines', () => {
    expect(splitDiffLines('a\nb\n')).toEqual(['a', 'b']);
    expect(splitDiffLines('a\n\n')).toEqual(['a', '']);
    expect(splitDiffLines('\n')).toEqual(['']);
  });
});

describe('diffLines', () => {
  it('marks identical texts as unchanged with matching line numbers', () => {
    const diff = diffLines('alpha\nbeta\ngamma', 'alpha\nbeta\ngamma');
    expect(diff).toEqual([
      { type: 'same', text: 'alpha', oldLine: 1, newLine: 1 },
      { type: 'same', text: 'beta', oldLine: 2, newLine: 2 },
      { type: 'same', text: 'gamma', oldLine: 3, newLine: 3 },
    ]);
  });

  it('treats CRLF, LF and a trailing newline as the same lines', () => {
    const diff = diffLines('alpha\r\nbeta\r\n', 'alpha\nbeta');
    expect(diff).toEqual([
      { type: 'same', text: 'alpha', oldLine: 1, newLine: 1 },
      { type: 'same', text: 'beta', oldLine: 2, newLine: 2 },
    ]);
  });

  it('reports a pure addition at the end', () => {
    const diff = diffLines('a\nb', 'a\nb\nc\nd');
    expect(diff).toEqual([
      { type: 'same', text: 'a', oldLine: 1, newLine: 1 },
      { type: 'same', text: 'b', oldLine: 2, newLine: 2 },
      { type: 'added', text: 'c', newLine: 3 },
      { type: 'added', text: 'd', newLine: 4 },
    ]);
    expect(diff[2].oldLine).toBeUndefined();
  });

  it('reports a pure addition at the beginning', () => {
    const diff = diffLines('b', 'a\nb');
    expect(diff).toEqual([
      { type: 'added', text: 'a', newLine: 1 },
      { type: 'same', text: 'b', oldLine: 1, newLine: 2 },
    ]);
  });

  it('reports a pure removal in the middle', () => {
    const diff = diffLines('a\nb\nc\nd', 'a\nd');
    expect(diff).toEqual([
      { type: 'same', text: 'a', oldLine: 1, newLine: 1 },
      { type: 'removed', text: 'b', oldLine: 2 },
      { type: 'removed', text: 'c', oldLine: 3 },
      { type: 'same', text: 'd', oldLine: 4, newLine: 2 },
    ]);
    expect(diff[1].newLine).toBeUndefined();
  });

  it('lists removals before additions inside a replaced block', () => {
    const diff = diffLines('a\nb\nc', 'a\nx\nc');
    expect(diff).toEqual([
      { type: 'same', text: 'a', oldLine: 1, newLine: 1 },
      { type: 'removed', text: 'b', oldLine: 2 },
      { type: 'added', text: 'x', newLine: 2 },
      { type: 'same', text: 'c', oldLine: 3, newLine: 3 },
    ]);
  });

  it('handles mixed additions, removals and edits together', () => {
    const oldText = 'Title\n\nIntro line\nOld feature\nKept line\nLast line';
    const newText = 'Title\n\nIntro line\nKept line\nNew feature\nLast line\nFooter';
    const diff = diffLines(oldText, newText);
    expect(diff).toEqual([
      { type: 'same', text: 'Title', oldLine: 1, newLine: 1 },
      { type: 'same', text: '', oldLine: 2, newLine: 2 },
      { type: 'same', text: 'Intro line', oldLine: 3, newLine: 3 },
      { type: 'removed', text: 'Old feature', oldLine: 4 },
      { type: 'same', text: 'Kept line', oldLine: 5, newLine: 4 },
      { type: 'added', text: 'New feature', newLine: 5 },
      { type: 'same', text: 'Last line', oldLine: 6, newLine: 6 },
      { type: 'added', text: 'Footer', newLine: 7 },
    ]);
    expect(diffStats(diff)).toEqual({
      added: 2,
      removed: 1,
      unchanged: 5,
      oldLines: 6,
      newLines: 7,
      similarity: 62.5,
    });
  });

  it('handles empty text against non-empty text', () => {
    expect(diffLines('', 'hello\nworld')).toEqual([
      { type: 'added', text: 'hello', newLine: 1 },
      { type: 'added', text: 'world', newLine: 2 },
    ]);
    expect(diffLines('hello\nworld', '')).toEqual([
      { type: 'removed', text: 'hello', oldLine: 1 },
      { type: 'removed', text: 'world', oldLine: 2 },
    ]);
    expect(diffLines('', '')).toEqual([]);
  });

  it('treats blank lines as real lines that can be removed or added', () => {
    const removed = diffLines('a\n\nb', 'a\nb');
    expect(removed).toEqual([
      { type: 'same', text: 'a', oldLine: 1, newLine: 1 },
      { type: 'removed', text: '', oldLine: 2 },
      { type: 'same', text: 'b', oldLine: 3, newLine: 2 },
    ]);
    const added = diffLines('a\nb', 'a\n\nb');
    expect(added[1]).toEqual({ type: 'added', text: '', newLine: 2 });
  });

  it('matches repeated lines along a longest common subsequence', () => {
    const diff = diffLines('a\nb\na\nb\na', 'b\na\nb');
    expect(diff).toEqual([
      { type: 'removed', text: 'a', oldLine: 1 },
      { type: 'same', text: 'b', oldLine: 2, newLine: 1 },
      { type: 'same', text: 'a', oldLine: 3, newLine: 2 },
      { type: 'same', text: 'b', oldLine: 4, newLine: 3 },
      { type: 'removed', text: 'a', oldLine: 5 },
    ]);
    expect(diffStats(diff)).toMatchObject({ added: 0, removed: 2, unchanged: 3 });
  });

  it('picks a deterministic LCS when several are equally long', () => {
    const diff = diffLines('x\nx\ny', 'x\ny\ny');
    const kept = diff.filter((line) => line.type === 'same').map((line) => line.text);
    expect(kept).toEqual(['x', 'y']);
    expect(diffStats(diff)).toMatchObject({ added: 1, removed: 1, unchanged: 2 });
  });

  it('keeps line numbers consistent for every side', () => {
    const diff = diffLines('one\ntwo\nthree\nfour\nfive', 'one\nthree\nfour\nFIVE\nsix');
    let oldSeen = 0;
    let newSeen = 0;
    for (const line of diff) {
      if (line.type !== 'added') {
        oldSeen += 1;
        expect(line.oldLine).toBe(oldSeen);
      } else {
        expect(line.oldLine).toBeUndefined();
      }
      if (line.type !== 'removed') {
        newSeen += 1;
        expect(line.newLine).toBe(newSeen);
      } else {
        expect(line.newLine).toBeUndefined();
      }
    }
    expect(oldSeen).toBe(5);
    expect(newSeen).toBe(5);
  });

  it('accepts the default maximum of 1,500 lines per side', () => {
    expect(DEFAULT_MAX_LINES).toBe(1500);
    const text = lines(1500);
    const diff = diffLines(text, text);
    expect(diff).toHaveLength(1500);
    expect(diff.every((line) => line.type === 'same')).toBe(true);
  });

  it('throws DiffTooLargeError when either side exceeds the line limit', () => {
    const tooMany = lines(1501);
    expect(() => diffLines(tooMany, 'short')).toThrow(DiffTooLargeError);
    expect(() => diffLines('short', tooMany)).toThrow(/1,501 in the changed text/);
    expect(() => diffLines(tooMany, tooMany)).toThrow(/limit is 1,500 lines per side/);
  });

  it('throws DiffTooLargeError when the line-pair product exceeds the cell limit', () => {
    expect(DEFAULT_MAX_CELLS).toBe(4_000_000);
    const text = lines(60);
    expect(() => diffLines(text, text, { maxCells: 100 })).toThrow(DiffTooLargeError);
    expect(() => diffLines(text, text, { maxCells: 3600 })).not.toThrow();
    // Raising the per-side cap lets the product cap become the binding limit.
    expect(() => diffLines(text, text, { maxLines: 5000, maxCells: 100 })).toThrow(/3,600 line pairs/);
  });

  it('wraps failures in tryDiffLines while returning lines on success', () => {
    const ok = tryDiffLines('a\nb', 'a\nc');
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.lines).toHaveLength(3);

    const failed = tryDiffLines('a\nb', 'a\nc', { maxLines: 1 });
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      expect(failed.error).toMatch(/Too many lines to compare/);
      expect(failed.error).toMatch(/limit is 1 line per side/);
    }

    const tooManyCells = tryDiffLines(lines(10), lines(10), { maxCells: 50 });
    expect(tooManyCells.ok).toBe(false);
    if (!tooManyCells.ok) expect(tooManyCells.error).toMatch(/100 line pairs/);
  });
});

describe('toUnifiedDiff', () => {
  it('renders a single-hunk unified diff for a replaced line', () => {
    const diff = diffLines('a\nb\nc', 'a\nx\nc');
    expect(toUnifiedDiff(diff)).toBe('--- original\n+++ changed\n@@ -1,3 +1,3 @@\n a\n-b\n+x\n c\n');
  });

  it('uses custom file names', () => {
    const diff = diffLines('one', 'two');
    expect(toUnifiedDiff(diff, { oldName: 'draft.md', newName: 'final.md' })).toBe(
      '--- draft.md\n+++ final.md\n@@ -1 +1 @@\n-one\n+two\n',
    );
  });

  it('returns only headers when nothing changed', () => {
    expect(toUnifiedDiff(diffLines('same\ntext', 'same\ntext'))).toBe('--- original\n+++ changed\n');
    expect(toUnifiedDiff([])).toBe('--- original\n+++ changed\n');
  });

  it('uses the -0,0 and +0,0 ranges for pure additions and removals', () => {
    expect(toUnifiedDiff(diffLines('', 'one\ntwo'))).toBe(
      '--- original\n+++ changed\n@@ -0,0 +1,2 @@\n+one\n+two\n',
    );
    expect(toUnifiedDiff(diffLines('one\ntwo', ''))).toBe(
      '--- original\n+++ changed\n@@ -1,2 +0,0 @@\n-one\n-two\n',
    );
  });

  it('omits the count when a side has exactly one line and keeps blank lines', () => {
    const diff = diffLines('old\n\nkept', 'new\n\nkept');
    expect(toUnifiedDiff(diff)).toBe('--- original\n+++ changed\n@@ -1,3 +1,3 @@\n-old\n+new\n \n kept\n');
  });

  it('starts the hunk at line 1 even when the change is at the end of a file', () => {
    const diff = diffLines('a\nb\nc', 'a\nb\nc\nd');
    expect(toUnifiedDiff(diff)).toBe('--- original\n+++ changed\n@@ -1,3 +1,4 @@\n a\n b\n c\n+d\n');
  });
});

describe('diffStats', () => {
  it('returns zeros and 100% similarity for an empty diff', () => {
    expect(diffStats([])).toEqual({ added: 0, removed: 0, unchanged: 0, oldLines: 0, newLines: 0, similarity: 100 });
  });

  it('reports 100% for identical text', () => {
    expect(diffStats(diffLines('a\nb\nc', 'a\nb\nc'))).toMatchObject({ similarity: 100, oldLines: 3, newLines: 3 });
  });

  it('reports 0% when nothing is shared', () => {
    const stats = diffStats(diffLines('a\nb', 'c\nd'));
    expect(stats).toEqual({ added: 2, removed: 2, unchanged: 0, oldLines: 2, newLines: 2, similarity: 0 });
  });

  it('computes similarity as the unchanged share of diff rows, rounded to one decimal', () => {
    expect(diffStats(diffLines('a\nb\nc', 'a\nb')).similarity).toBe(66.7);
    expect(diffStats(diffLines('a\nb', 'a\nb\nc\nd')).similarity).toBe(50);
    expect(diffStats(diffLines('', 'x\ny')).similarity).toBe(0);
    expect(diffStats(diffLines('x\ny', 'x\ny')).similarity).toBe(100);
  });
});
