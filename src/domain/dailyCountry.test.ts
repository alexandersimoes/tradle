import { DateTime } from "luxon";
import { countriesWithImage } from "./countries";
import { DailyRow, fallbackPool, pickCountryCode } from "./dailyCountry";
import { readDailyRows } from "../testUtils/dailyRows";

const answerable = new Set(countriesWithImage.map((c) => c.code));

function days(from: string, count: number): string[] {
  const start = DateTime.fromISO(from, { zone: "utc" });
  return Array.from({ length: count }, (_, i) =>
    start.plus({ days: i }).toFormat("yyyy-MM-dd")
  );
}

const sample: DailyRow[] = [
  { date: "2026-12-29", country: "bb" },
  { date: "2026-12-30", country: "cl" },
  { date: "2026-12-31", country: "jo" },
];

let warn: jest.SpyInstance;

beforeEach(() => {
  warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  warn.mockRestore();
});

describe("pickCountryCode", () => {
  it("uses the list's row when the day is listed", () => {
    expect(pickCountryCode(sample, "2026-12-30")).toBe("CL");
  });

  it("still picks an answerable country after the list ends", () => {
    const code = pickCountryCode(sample, "2027-01-01");
    expect(code).toBeDefined();
    expect(answerable.has(code as string)).toBe(true);
    expect(fallbackPool(sample)).toContain(code);
  });

  it("gives every player the same country for a day", () => {
    expect(pickCountryCode(sample, "2027-03-15")).toBe(
      pickCountryCode([...sample].reverse(), "2027-03-15")
    );
  });

  it("does not repeat a country two days running after the list ends", () => {
    const picks = ["2026-12-31", ...days("2027-01-01", 60)].map((day) =>
      pickCountryCode(sample, day)
    );
    for (let i = 1; i < picks.length; i++) {
      expect(picks[i]).not.toBe(picks[i - 1]);
    }
  });

  it("draws stand-ins only from the list's last 365 days", () => {
    const rows: DailyRow[] = [
      { date: "2020-01-01", country: "fr" },
      ...days("2020-01-02", 365).map((date) => ({ date, country: "jp" })),
    ];
    expect(fallbackPool(rows)).toEqual(["JP"]);
  });

  it("skips rows with impossible dates or unanswerable countries", () => {
    const rows: DailyRow[] = [
      { date: "2025-02-28", country: "br" },
      { date: "2025-02-29", country: "cf" },
      { date: "2025-03-01", country: "zz" },
    ];
    expect(fallbackPool(rows)).toEqual(["BR"]);
    expect(pickCountryCode(rows, "2025-03-01")).toBe("BR");
  });

  it("treats a listed country the game cannot show like a missing day", () => {
    const rows = [...sample, { date: "2027-01-01", country: "zz" }];
    expect(pickCountryCode(rows, "2027-01-01")).toBe(
      pickCountryCode(sample, "2027-01-01")
    );
    expect(pickCountryCode(rows, "2027-01-02")).toBe(
      pickCountryCode(sample, "2027-01-02")
    );
  });

  it("logs a warning only when it uses a stand-in", () => {
    pickCountryCode(sample, "2026-12-30");
    expect(warn).not.toHaveBeenCalled();
    pickCountryCode(sample, "2027-01-01");
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("gives up only when the list is empty", () => {
    expect(pickCountryCode([], "2027-01-01")).toBeUndefined();
  });

  it("covers the two months after the shipped list ends", () => {
    const rows = readDailyRows();
    const last = rows[rows.length - 1].date;
    const start = DateTime.fromISO(last, { zone: "utc" })
      .plus({ days: 1 })
      .toFormat("yyyy-MM-dd");
    let previous = rows[rows.length - 1].country.toUpperCase();
    for (const day of days(start, 60)) {
      const code = pickCountryCode(rows, day);
      expect(code && answerable.has(code)).toBe(true);
      expect(code).not.toBe(previous);
      previous = code as string;
    }
  });
});
