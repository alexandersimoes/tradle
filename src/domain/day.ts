import { DateTime } from "luxon";

// The first day in public/data.new.csv.
export const FIRST_DAY = "2022-06-14";

// How far ahead ?date= may look. Upcoming rows can be checked a year out,
// and a far-off date cannot make the stand-in search walk for centuries.
const MAX_DAYS_AHEAD = 366;

export function getTodayString(): string {
  return DateTime.now().toUTC().toFormat("yyyy-MM-dd");
}

// The day whose puzzle to play: today's, or another one asked for with
// ?date=. A date before the first puzzle has no answer, so it falls back to
// today, as does one more than a year ahead.
export function getDayString(search = window.location.search): string {
  const dateParam = new URLSearchParams(search).get("date");

  if (dateParam) {
    const parsedDate = DateTime.fromISO(dateParam);
    if (!parsedDate.isValid) {
      console.warn("Invalid date parameter, using current date instead");
    } else {
      const day = parsedDate.toFormat("yyyy-MM-dd");
      const lastDay = DateTime.now()
        .toUTC()
        .plus({ days: MAX_DAYS_AHEAD })
        .toFormat("yyyy-MM-dd");
      if (day >= FIRST_DAY && day <= lastDay) {
        return day;
      }
      console.warn("No puzzle for that date, using current date instead");
    }
  }

  return getTodayString();
}
