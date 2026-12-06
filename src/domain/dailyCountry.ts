import seedrandom from "seedrandom";
import { countriesWithImage } from "./countries";

export interface DailyRow {
  date: string;
  country: string;
}

// How many of the list's most recent days supply the stand-in countries.
const POOL_DAYS = 365;

const answerableCodes = new Set(countriesWithImage.map((c) => c.code));

// Days are "yyyy-MM-dd" in UTC. Plain Date is used here instead of luxon
// because the stand-in search checks every row of the list.
function isDayString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function nextDay(dayString: string): string {
  const date = new Date(`${dayString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

// The rows a player can actually be given: real dates and countries the game
// can show, sorted by date.
function usableRows(rows: DailyRow[]): DailyRow[] {
  return rows
    .filter((row) => row.country && isDayString(row.date))
    .map((row) => ({ date: row.date, country: row.country.toUpperCase() }))
    .filter((row) => answerableCodes.has(row.country))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function poolFrom(sorted: DailyRow[]): string[] {
  const codes = new Set(sorted.slice(-POOL_DAYS).map((row) => row.country));
  return Array.from(codes).sort();
}

// The countries that can stand in on a day the list does not cover: every
// answerable country the list used in its last year, so a stand-in is always
// one the list itself would pick.
export function fallbackPool(rows: DailyRow[]): string[] {
  return poolFrom(usableRows(rows));
}

function seededPick(
  pool: string[],
  dayString: string,
  previous: string | undefined
): string {
  const random = seedrandom(`tradle-${dayString}`);
  let index = Math.floor(random() * pool.length);
  if (pool.length > 1 && pool[index] === previous) {
    index = (index + 1) % pool.length;
  }
  return pool[index];
}

// The answer for a day: the list's own row when it has one, otherwise a
// country picked from the pool, seeded by the date so every player with the
// same list gets the same one, and never the same country two days running.
export function pickCountryCode(
  rows: DailyRow[],
  dayString: string
): string | undefined {
  const listed = rows
    .find((row) => row.date === dayString)
    ?.country?.toUpperCase();
  if (listed && answerableCodes.has(listed)) {
    return listed;
  }
  if (!isDayString(dayString)) {
    return undefined;
  }

  const sorted = usableRows(rows);
  const pool = poolFrom(sorted);
  if (!pool.length) {
    return undefined;
  }

  // Start from the last usable day before this one and pick each day after
  // it in turn, so every stand-in knows the country of the day before.
  let previous: string | undefined;
  let day = dayString;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].date < dayString) {
      previous = sorted[i].country;
      day = nextDay(sorted[i].date);
      break;
    }
  }
  while (day < dayString) {
    previous = seededPick(pool, day, previous);
    day = nextDay(day);
  }

  const code = seededPick(pool, dayString, previous);
  console.warn(
    `data.new.csv has no usable row for ${dayString}; using ${code} instead`
  );
  return code;
}
