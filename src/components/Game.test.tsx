import React from "react";
import { render, screen } from "@testing-library/react";
import { Settings } from "luxon";
import { csv } from "d3-fetch";
import { Game } from "./Game";
import { SettingsData } from "../hooks/useSettings";
import { readDailyRows } from "../testUtils/dailyRows";

jest.mock("d3-fetch", () => ({ csv: jest.fn() }));

const mockedCsv = csv as unknown as jest.Mock;

const settingsData: SettingsData = {
  noImageMode: false,
  rotationMode: false,
  distanceUnit: "km",
  theme: "light",
};

function serveRows(rows: { date: string; country: string }[]) {
  mockedCsv.mockImplementation(
    (_url: string, row: (d: Record<string, string>) => unknown) =>
      Promise.resolve(rows.map((d) => row(d)))
  );
}

function renderGame() {
  return render(
    <Game settingsData={settingsData} updateSettings={() => undefined} />
  );
}

beforeEach(() => {
  localStorage.clear();
  // Keep the tests offline: no location lookup, no score upload.
  window.history.replaceState({}, "", "/?consent=false");
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  Settings.now = () => Date.now();
});

function setToday(iso: string) {
  const millis = new Date(iso).getTime();
  Settings.now = () => millis;
}

describe("Game", () => {
  it("still has a country to guess after the answer list runs out", async () => {
    const rows = readDailyRows();
    const last = rows[rows.length - 1].date;
    setToday(`${last}T12:00:00Z`);
    serveRows(rows.slice(0, -1));

    renderGame();

    const treemap = await screen.findByTitle("Country to guess");
    expect(treemap.getAttribute("src")).toMatch(
      /\/tree_map\/hs92\/export\/[a-z]{3}\//
    );
  });

  it("says so when the answer list cannot be loaded", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    mockedCsv.mockImplementation(() =>
      Promise.reject(new Error("404 Not Found"))
    );

    renderGame();

    expect(
      await screen.findByText(/this puzzle could not be loaded/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /guess/i })
    ).not.toBeInTheDocument();
  });
});
