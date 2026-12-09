import { DiffHunk, DiffLine, TextEditOp } from "./types";

/**
 * Fast, synchronous, platform-independent hash (two independent 32-bit FNV-1a passes + length).
 * Used to detect if a note changed on disk between proposal creation and user approval.
 */
export function hashText(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n");
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}-${normalized.length}`;
}

function lineNumberAtOffset(text: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function findAllOccurrences(haystack: string, needle: string): number[] {
  const indices: number[] = [];
  if (!needle) return indices;
  let idx = haystack.indexOf(needle);
  while (idx !== -1) {
    indices.push(idx);
    idx = haystack.indexOf(needle, idx + needle.length);
  }
  return indices;
}

export type PatchResult =
  | { ok: true; content: string }
  | { ok: false; error: string };

/**
 * Applies sequential search-and-replace patch edits with strict ambiguity checking.
 * Preserves CRLF line endings if the original file used CRLF.
 */
export function applyPatchEdits(original: string, edits: TextEditOp[]): PatchResult {
  if (!Array.isArray(edits) || edits.length === 0) {
    return { ok: false, error: "edits array must contain at least one edit." };
  }

  const usesCrlf = original.includes("\r\n");
  let working = original.replace(/\r\n/g, "\n");

  for (let i = 0; i < edits.length; i++) {
    const op = edits[i];
    const oldText = (op.old_text ?? "").replace(/\r\n/g, "\n");
    const newText = (op.new_text ?? "").replace(/\r\n/g, "\n");

    if (oldText.length === 0) {
      if (working.length === 0) {
        working = newText;
        continue;
      }
      return {
        ok: false,
        error: `Edit #${i + 1} has empty old_text on a non-empty note. Provide exact existing text to replace.`,
      };
    }

    const matches = findAllOccurrences(working, oldText);
    if (matches.length === 0) {
      const preview = oldText.length > 120 ? `${oldText.slice(0, 120)}...` : oldText;
      return {
        ok: false,
        error: `Edit #${i + 1} failed: old_text not found in note. Re-read the target lines and match exact whitespace/punctuation. Searched for: ${JSON.stringify(preview)}`,
      };
    }

    let targetOffset = matches[0];
    if (matches.length > 1) {
      const lineNumbers = matches.map((m) => lineNumberAtOffset(working, m));
      if (typeof op.start_line_hint === "number" && op.start_line_hint > 0) {
        const hint = op.start_line_hint;
        let bestIdx = 0;
        let bestDist = Math.abs(lineNumbers[0] - hint);
        let secondDist = Infinity;

        for (let k = 1; k < lineNumbers.length; k++) {
          const d = Math.abs(lineNumbers[k] - hint);
          if (d < bestDist) {
            secondDist = bestDist;
            bestDist = d;
            bestIdx = k;
          } else if (d < secondDist) {
            secondDist = d;
          }
        }

        if (bestDist <= 25 && secondDist - bestDist >= 3) {
          targetOffset = matches[bestIdx];
        } else {
          return {
            ok: false,
            error: `Edit #${i + 1} is ambiguous: old_text matched ${matches.length} times at lines [${lineNumbers.join(", ")}] (hint=${hint}). Include more surrounding context in old_text.`,
          };
        }
      } else {
        return {
          ok: false,
          error: `Edit #${i + 1} is ambiguous: old_text matched ${matches.length} times at lines [${lineNumbers.join(", ")}]. Provide a more specific old_text with surrounding context or set start_line_hint.`,
        };
      }
    }

    working =
      working.slice(0, targetOffset) +
      newText +
      working.slice(targetOffset + oldText.length);
  }

  const finalContent = usesCrlf ? working.replace(/\n/g, "\r\n") : working;
  return { ok: true, content: finalContent };
}

interface RawOp {
  type: "context" | "add" | "del";
  oldLineNo?: number;
  newLineNo?: number;
  text: string;
}

/**
 * Computes unified-style diff hunks between oldText and newText.
 * Uses prefix/suffix trimming + LCS DP with a safe size guard for mobile responsiveness.
 */
export function computeDiffHunks(
  oldText: string,
  newText: string,
  contextLines = 3
): { hunks: DiffHunk[]; addedLines: number; removedLines: number } {
  const oldLines = oldText.replace(/\r\n/g, "\n").split("\n");
  const newLines = newText.replace(/\r\n/g, "\n").split("\n");

  let prefix = 0;
  while (
    prefix < oldLines.length &&
    prefix < newLines.length &&
    oldLines[prefix] === newLines[prefix]
  ) {
    prefix++;
  }

  let oldEnd = oldLines.length - 1;
  let newEnd = newLines.length - 1;
  while (
    oldEnd >= prefix &&
    newEnd >= prefix &&
    oldLines[oldEnd] === newLines[newEnd]
  ) {
    oldEnd--;
    newEnd--;
  }

  const ops: RawOp[] = [];
  for (let i = 0; i < prefix; i++) {
    ops.push({ type: "context", oldLineNo: i + 1, newLineNo: i + 1, text: oldLines[i] });
  }

  const midOld = oldLines.slice(prefix, oldEnd + 1);
  const midNew = newLines.slice(prefix, newEnd + 1);

  if (midOld.length * midNew.length <= 2_500_000) {
    const m = midOld.length;
    const n = midNew.length;
    const dp = new Int32Array((m + 1) * (n + 1));
    const stride = n + 1;

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (midOld[i] === midNew[j]) {
          dp[i * stride + j] = dp[(i + 1) * stride + (j + 1)] + 1;
        } else {
          const down = dp[(i + 1) * stride + j];
          const right = dp[i * stride + (j + 1)];
          dp[i * stride + j] = down >= right ? down : right;
        }
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midOld[i] === midNew[j]) {
        ops.push({
          type: "context",
          oldLineNo: prefix + i + 1,
          newLineNo: prefix + j + 1,
          text: midOld[i],
        });
        i++;
        j++;
      } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
        ops.push({
          type: "del",
          oldLineNo: prefix + i + 1,
          text: midOld[i],
        });
        i++;
      } else {
        ops.push({
          type: "add",
          newLineNo: prefix + j + 1,
          text: midNew[j],
        });
        j++;
      }
    }
    while (i < m) {
      ops.push({ type: "del", oldLineNo: prefix + i + 1, text: midOld[i] });
      i++;
    }
    while (j < n) {
      ops.push({ type: "add", newLineNo: prefix + j + 1, text: midNew[j] });
      j++;
    }
  } else {
    // Fallback for extraordinarily huge single-file rewrites
    for (let i = 0; i < midOld.length; i++) {
      ops.push({ type: "del", oldLineNo: prefix + i + 1, text: midOld[i] });
    }
    for (let j = 0; j < midNew.length; j++) {
      ops.push({ type: "add", newLineNo: prefix + j + 1, text: midNew[j] });
    }
  }

  for (let i = oldEnd + 1, j = newEnd + 1; i < oldLines.length; i++, j++) {
    ops.push({
      type: "context",
      oldLineNo: i + 1,
      newLineNo: j + 1,
      text: oldLines[i],
    });
  }

  let addedLines = 0;
  let removedLines = 0;
  const changeIndices: number[] = [];
  for (let idx = 0; idx < ops.length; idx++) {
    if (ops[idx].type === "add") {
      addedLines++;
      changeIndices.push(idx);
    } else if (ops[idx].type === "del") {
      removedLines++;
      changeIndices.push(idx);
    }
  }

  if (changeIndices.length === 0) {
    return { hunks: [], addedLines: 0, removedLines: 0 };
  }

  // Group change regions within 2 * contextLines of each other
  const ranges: Array<[number, number]> = [];
  let start = Math.max(0, changeIndices[0] - contextLines);
  let end = Math.min(ops.length - 1, changeIndices[0] + contextLines);

  for (let k = 1; k < changeIndices.length; k++) {
    const nextStart = Math.max(0, changeIndices[k] - contextLines);
    const nextEnd = Math.min(ops.length - 1, changeIndices[k] + contextLines);
    if (nextStart <= end + 1) {
      end = nextEnd;
    } else {
      ranges.push([start, end]);
      start = nextStart;
      end = nextEnd;
    }
  }
  ranges.push([start, end]);

  const hunks: DiffHunk[] = ranges.map(([s, e]) => {
    const slice: DiffLine[] = ops.slice(s, e + 1);
    let oldStart = 0;
    let oldCount = 0;
    let newStart = 0;
    let newCount = 0;

    for (const line of slice) {
      if (line.type !== "add") {
        if (oldStart === 0 && line.oldLineNo) oldStart = line.oldLineNo;
        oldCount++;
      }
      if (line.type !== "del") {
        if (newStart === 0 && line.newLineNo) newStart = line.newLineNo;
        newCount++;
      }
    }

    return {
      header: `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`,
      lines: slice,
    };
  });

  return { hunks, addedLines, removedLines };
}
