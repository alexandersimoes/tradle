import fs from "fs";
import { DateTime } from "luxon";
import { countriesWithImage, countryISOMapping } from "./countries";
import { DAILY_CSV_PATH, readDailyRows } from "../testUtils/dailyRows";

// Days already played that repeat the day before. Changing them now would
// change those days' answers for anyone replaying them, so they stay.
const KNOWN_REPEATS = new Set(["2026-07-17", "2026-08-31", "2026-11-04"]);

const rows = readDailyRows();
const answerable = new Set(countriesWithImage.map((c) => c.code));

describe("public/data.new.csv", () => {
  it("has the header the game reads", () => {
    const firstLine = fs.readFileSync(DAILY_CSV_PATH, "utf8").split(/\r?\n/)[0];
    expect(firstLine.trim()).toBe("date,country");
  });

  it("has only real calendar dates", () => {
    const bad = rows.filter(
      (row) =>
        !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
        !DateTime.fromISO(row.date, { zone: "utc" }).isValid
    );
    expect(bad).toEqual([]);
  });

  it("has one row per day, in order, with no gaps", () => {
    const problems: string[] = [];
    for (let i = 1; i < rows.length; i++) {
      const expected = DateTime.fromISO(rows[i - 1].date, { zone: "utc" })
        .plus({ days: 1 })
        .toFormat("yyyy-MM-dd");
      if (rows[i].date !== expected) {
        problems.push(`${rows[i - 1].date} is followed by ${rows[i].date}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("only names countries the game can show and look up", () => {
    const bad = rows.filter((row) => {
      const code = row.country.toUpperCase();
      return !answerable.has(code) || !countryISOMapping[code];
    });
    expect(bad).toEqual([]);
  });

  it("does not use the same country two days running", () => {
    const repeats = rows
      .filter(
        (row, i) =>
          i > 0 &&
          row.country === rows[i - 1].country &&
          !KNOWN_REPEATS.has(row.date)
      )
      .map((row) => `${row.date} ${row.country}`);
    expect(repeats).toEqual([]);
  });
});
