import { Settings } from "luxon";
import { FIRST_DAY, getDayString } from "./day";
import { readDailyRows } from "../testUtils/dailyRows";

beforeEach(() => {
  const now = new Date("2026-12-06T12:00:00Z").getTime();
  Settings.now = () => now;
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  Settings.now = () => Date.now();
});

describe("getDayString", () => {
  it("plays today without a date", () => {
    expect(getDayString("")).toBe("2026-12-06");
  });

  it("plays an earlier puzzle when asked", () => {
    expect(getDayString("?date=2024-01-15")).toBe("2024-01-15");
    expect(getDayString(`?date=${FIRST_DAY}`)).toBe(FIRST_DAY);
  });

  it("opens an upcoming day, so the list's next rows can be checked", () => {
    expect(getDayString("?date=2026-12-07")).toBe("2026-12-07");
    expect(getDayString("?date=2027-12-07")).toBe("2027-12-07");
  });

  it("does not look more than a year ahead", () => {
    expect(getDayString("?date=2027-12-08")).toBe("2026-12-06");
    expect(getDayString("?date=9999-12-31")).toBe("2026-12-06");
  });

  it("does not open a day before the first puzzle", () => {
    expect(getDayString("?date=2022-03-01")).toBe("2026-12-06");
  });

  it("ignores a date it cannot read", () => {
    expect(getDayString("?date=yesterday")).toBe("2026-12-06");
  });

  it("starts on the answer list's first day", () => {
    expect(readDailyRows()[0].date).toBe(FIRST_DAY);
  });
});
