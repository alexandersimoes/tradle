import fs from "fs";
import path from "path";
import type { DailyRow } from "../domain/dailyCountry";

export const DAILY_CSV_PATH = path.join(
  __dirname,
  "..",
  "..",
  "public",
  "data.new.csv"
);

// Reads the shipped answer list the same way the game does: a header row,
// then one "date,country" row per day.
export function readDailyRows(file = DAILY_CSV_PATH): DailyRow[] {
  const [header, ...lines] = fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "");
  const columns = header.split(",");
  return lines.map((line) => {
    const values = line.split(",");
    const row: Record<string, string> = {};
    columns.forEach((column, i) => {
      row[column] = (values[i] ?? "").trim();
    });
    return { date: row.date, country: row.country };
  });
}
