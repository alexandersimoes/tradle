import fs from "fs";
import path from "path";
import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Settings } from "luxon";
import { csv } from "d3-fetch";
import App from "./App";

jest.mock("d3-fetch", () => ({ csv: jest.fn() }));
jest.mock("@newswire/frames", () => ({ initFrameAndPoll: () => undefined }));

const today = "2026-06-01";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/?consent=false");
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  const now = new Date(`${today}T12:00:00Z`).getTime();
  Settings.now = () => now;
  (csv as unknown as jest.Mock).mockImplementation(() =>
    Promise.resolve([{ date: today, country: "JP" }])
  );
});

afterEach(() => {
  Settings.now = () => Date.now();
});

describe("App accessibility", () => {
  it("names the header buttons", async () => {
    render(<App />);
    await screen.findByTitle("Country to guess");

    expect(
      screen.getByRole("button", { name: "How to play" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Statistics" })
    ).toBeInTheDocument();
  });

  it("names the dialogs and their close buttons", async () => {
    render(<App />);
    await screen.findByTitle("Country to guess");

    userEvent.click(screen.getByRole("button", { name: "Statistics" }));

    const dialog = await screen.findByRole("dialog", { name: "Statistics" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("gives the logo a name and leaves the decorations out", async () => {
    render(<App />);
    await screen.findByTitle("Country to guess");

    expect(screen.getByAltText("Tradle")).toBeInTheDocument();
    expect(screen.queryAllByAltText("logo")).toHaveLength(0);
  });

  it("names the OEC link on each guess", async () => {
    localStorage.setItem(
      "guesses",
      JSON.stringify({
        [today]: [
          {
            name: "france",
            distance: 9720000,
            direction: "E",
            country: {
              code: "FR",
              latitude: 46.227638,
              longitude: 2.213749,
              name: "France",
            },
          },
        ],
      })
    );
    render(<App />);

    expect(
      await screen.findByRole(
        "link",
        { name: "View France on the OEC" },
        { timeout: 4000 }
      )
    ).toHaveAttribute("href", "https://oec.world/en/profile/country/fra");
  });

  it("lets people zoom the page", () => {
    const html = fs.readFileSync(
      path.join(__dirname, "..", "public", "index.html"),
      "utf8"
    );
    const viewport = html.match(/name="viewport"\s+content="([^"]*)"/);
    expect(viewport?.[1]).toContain("width=device-width");
    expect(viewport?.[1]).not.toMatch(/maximum-scale|user-scalable/);
  });
});
