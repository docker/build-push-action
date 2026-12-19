import {describe, expect, it} from 'vitest';
import {filterAnnotations} from '../src/annotations.js';

describe('build check diff', () => {
  const patch = [
    'diff --git a/old b/sub dir/Dockerfile',
    '--- a/old',
    '+++ b/sub dir/Dockerfile\t',
    '@@ -4,2 +4,2 @@',
    ' context',
    '-old',
    '+++ b/other',
    '@@ -9,0 +10 @@',
    '+new',
    'diff --git a/Other b/Other',
    '--- a/Other',
    '+++ b/Other',
    '@@ -5 +4,0 @@',
    '-old'
  ].join('\r\n');

  it('keeps additions across hunks and excludes context and deletions', () => {
    const file = 'sub dir/Dockerfile';
    const first = {file, startLine: 5};
    const second = {file: '.\\sub dir\\Dockerfile', startLine: 10};
    expect(filterAnnotations([{file, startLine: 4}, first, {file: 'Other', startLine: 5}, second], patch)).toEqual([first, second]);
  });

  it('retains unlocated checks and files outside the supplied patch', () => {
    const checks = [{file: 'sub dir/Dockerfile'}, {file: 'other', startLine: 2}, {startLine: 2}];
    expect(filterAnnotations(checks, patch)).toEqual(checks);
  });

  it('leaves annotations alone when no rows are available', () => {
    const checks = [{file: 'sub dir/Dockerfile', startLine: 4}];
    expect(filterAnnotations(checks, patch.split(' context')[0])).toEqual(checks);
  });
});
