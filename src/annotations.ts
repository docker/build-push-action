import {patchCoordinates} from '@mattbusel/throng-review/coordinates';

// Only filter Dockerfiles with a readable destination and actual patch rows.
// In particular, never infer a file header from a line like "+++ b/file" in a hunk.
export function filterAnnotations<T extends {file?: string; startLine?: number}>(annotations: T[], diff: string): T[] {
  const added = new Map<string, Set<number>>();
  for (const section of diff.split(/^diff --git /m).slice(1)) {
    const hunk = section.search(/^@@ /m);
    if (hunk < 0) continue;
    const file = /^\+\+\+ b\/([^\t\r\n]+)/m.exec(section.slice(0, hunk))?.[1];
    if (!file) continue;
    for (const row of patchCoordinates(section.slice(hunk))) {
      if (!added.has(file)) added.set(file, new Set());
      if (row.type === 'added') added.get(file)?.add(row.newLine);
    }
  }

  return annotations.filter(({file, startLine}) => {
    if (!file || !startLine) return true;
    const lines = added.get(file.replaceAll('\\', '/').replace(/^\.\//, ''));
    return !lines || lines.has(startLine);
  });
}
