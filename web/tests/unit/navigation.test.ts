import { describe, expect, it } from 'vitest';
import { navCurrent } from '@/lib/navigation';

describe('navCurrent', () => {
  it('marks the page itself', () => {
    expect(navCurrent('/belajar', '/belajar')).toBe('page');
    expect(navCurrent('/', '/')).toBe('page');
  });

  it('marks the section on pages below it', () => {
    expect(navCurrent('/belajar/bisindo/b1-a-e', '/belajar')).toBe('true');
  });

  it('does not mark other pages, look-alike prefixes, or home as a section', () => {
    expect(navCurrent('/tentang', '/belajar')).toBeUndefined();
    expect(navCurrent('/belajarx', '/belajar')).toBeUndefined();
    expect(navCurrent('/belajar', '/')).toBeUndefined();
  });

  it('marks nothing before the pathname is known', () => {
    expect(navCurrent(null, '/belajar')).toBeUndefined();
  });
});
