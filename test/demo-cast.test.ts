import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demoCalendarEventRecords, demoCast, demoPensieveStoredView } from '../server/demo/index.ts';

const prev = process.env.BURROW_FAMILY_CONFIG;
let dir: string | null = null;

afterEach(() => {
  if (prev === undefined) delete process.env.BURROW_FAMILY_CONFIG;
  else process.env.BURROW_FAMILY_CONFIG = prev;
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = null;
});

function useFamily(members: { name: string; role: string }[]): void {
  dir = mkdtempSync(join(tmpdir(), 'burrow-cast-'));
  const path = join(dir, 'family.local.json');
  writeFileSync(
    path,
    JSON.stringify({
      houseName: 'Test House',
      dailyTitle: 'Test Daily',
      coinName: 'Test Koin',
      members: members.map((m) => ({ ...m, username: m.name.toLowerCase() })),
    }),
  );
  process.env.BURROW_FAMILY_CONFIG = path;
}

describe('demo cast follows the family config', () => {
  test('the shipped demo family keeps its sample names', () => {
    delete process.env.BURROW_FAMILY_CONFIG;
    const cast = demoCast();
    expect([0, 1, 2, 3].map(cast.kid)).toEqual(['Maya', 'Leo', 'Nora', 'Eli']);
    expect(cast.parent2).toBe('Sam');
  });

  test('a customized two-child family sees only its own names', () => {
    useFamily([
      { name: 'Pat', role: 'admin' },
      { name: 'Robin', role: 'admin' },
      { name: 'Kit', role: 'member' },
      { name: 'Lou', role: 'member' },
    ]);
    const titles = demoCalendarEventRecords().map((e) => e.title).join('\n');
    expect(titles).toContain("Kit's Piano Lesson");
    expect(titles).toContain("Lou's Soccer Practice");
    expect(titles).toContain("Robin's Dentist Appointment");
    expect(titles).not.toMatch(/\b(Maya|Leo|Nora|Eli|Sam)\b/);

    const people = demoPensieveStoredView().years.flatMap((y) => y.items.map((i) => i.people.map((p) => p.name)));
    for (const names of people) {
      expect(names.every((n) => n === 'Kit' || n === 'Lou')).toBe(true);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
