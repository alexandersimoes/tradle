import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "react-toastify";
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
  delete (window as { fetch?: unknown }).fetch;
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

  it("asks for the treemap at its own address, not one that redirects", async () => {
    setToday("2026-06-01T12:00:00Z");
    serveRows([{ date: "2026-06-01", country: "jp" }]);

    renderGame();

    const treemap = await screen.findByTitle("Country to guess");
    expect(treemap.getAttribute("src")).toBe(
      "https://oec.world/en/visualize-legacy/embed/tree_map/hs92/export/jpn/all/show/2023?controls=false&title=false&click=false"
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

  it("opens an upcoming day without calling it a historical puzzle", async () => {
    setToday("2026-06-01T12:00:00Z");
    serveRows([
      { date: "2026-06-01", country: "jp" },
      { date: "2026-06-05", country: "fr" },
    ]);
    window.history.replaceState({}, "", "/?consent=false&date=2026-06-05");

    renderGame();

    const treemap = await screen.findByTitle("Country to guess");
    expect(treemap.getAttribute("src")).toContain("/export/fra/");
    expect(screen.queryByText(/historical puzzle/i)).not.toBeInTheDocument();
  });

  describe("guessing", () => {
    const today = "2026-06-01";

    function savedGuesses(): string[] {
      const all = JSON.parse(localStorage.getItem("guesses") ?? "{}");
      return (all[today] ?? []).map((guess: { name: string }) => guess.name);
    }

    async function startGame() {
      setToday(`${today}T12:00:00Z`);
      serveRows([{ date: today, country: "jp" }]);
      jest.spyOn(toast, "error");
      renderGame();
      await screen.findByTitle("Country to guess");
      return screen.getByPlaceholderText("Pick a location");
    }

    const guessButton = () => screen.getByRole("button", { name: /guess/i });

    it("takes a country name typed in full", async () => {
      const input = await startGame();

      userEvent.type(input, "France");
      userEvent.click(guessButton());

      await waitFor(() => expect(savedGuesses()).toEqual(["france"]));
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("takes a country picked from the list with Enter", async () => {
      const input = await startGame();

      userEvent.type(input, "Fra{enter}");
      expect(input).toHaveValue("France");
      userEvent.click(guessButton());

      await waitFor(() => expect(savedGuesses()).toEqual(["france"]));
    });

    it("sends what is in the box after a pick is edited", async () => {
      const input = await startGame();

      userEvent.type(input, "Fra{enter}");
      userEvent.clear(input);
      userEvent.type(input, "Spain");
      userEvent.click(guessButton());

      await waitFor(() => expect(savedGuesses()).toEqual(["spain"]));
    });

    it("does not spend a try on a country already guessed", async () => {
      const input = await startGame();

      userEvent.type(input, "France");
      userEvent.click(guessButton());
      await waitFor(() => expect(savedGuesses()).toEqual(["france"]));
      userEvent.type(input, "france");
      userEvent.click(guessButton());

      expect(toast.error).toHaveBeenCalledWith(
        "You already guessed that country!"
      );
      expect(savedGuesses()).toEqual(["france"]);
    });

    it("saves the score when the location lookup is blocked", async () => {
      // No ?consent= means consent, so the game looks up the location.
      window.history.replaceState({}, "", "/");
      const score = "https://oec.world/api/games/score";
      const fetchMock = jest.fn((url: string) =>
        url === score
          ? Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
          : Promise.reject(new TypeError("Failed to fetch"))
      );
      // jsdom has no fetch of its own.
      window.fetch = fetchMock as unknown as typeof fetch;
      const input = await startGame();

      userEvent.type(input, "Japan");
      userEvent.click(guessButton());

      await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(score, expect.anything())
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "https://geolocation-db.com/json/"
      );
      const call = fetchMock.mock.calls.find(([url]) => url === score);
      const init = (call as unknown as [string, RequestInit])[1];
      const body = JSON.parse(init.body as string);
      expect(body.won).toBe(true);
      expect(body.meta.user).toBeNull();
    });

    it("still turns down text that is not a country", async () => {
      const input = await startGame();

      userEvent.type(input, "Fra");
      userEvent.click(guessButton());

      expect(toast.error).toHaveBeenCalledWith("Unknown country!");
      expect(savedGuesses()).toEqual([]);
    });
  });
});
