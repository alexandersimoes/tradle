import { getStatsData } from "./stats";
import { Guess } from "./guess";

const miss = (distance = 1500000): Guess => ({
  name: "france",
  distance,
  direction: "N",
});
const hit: Guess = { name: "japan", distance: 0, direction: "N" };

const won = [miss(), hit];
const lost = [miss(), miss(), miss(), miss(), miss(), miss()];

function store(entries: [string, Guess[]][]) {
  // Object key order is the order the browser saved the days in.
  const guesses: Record<string, Guess[]> = {};
  for (const [day, dayGuesses] of entries) {
    guesses[day] = dayGuesses;
  }
  localStorage.setItem("guesses", JSON.stringify(guesses));
}

beforeEach(() => localStorage.clear());

const today = "2026-12-06";

describe("getStatsData", () => {
  it("does not count today's unfinished game as a loss", () => {
    store([
      ["2026-12-03", won],
      ["2026-12-04", won],
      ["2026-12-05", won],
      ["2026-12-06", [miss()]],
    ]);
    const stats = getStatsData(today, today);
    expect(stats.currentStreak).toBe(3);
    expect(stats.maxStreak).toBe(3);
    expect(stats.played).toBe(3);
    expect(stats.winRatio).toBe(1);
  });

  it("still counts a game given up on an earlier day as a loss", () => {
    store([
      ["2026-12-03", won],
      ["2026-12-04", [miss(), miss()]],
      ["2026-12-05", won],
    ]);
    const stats = getStatsData(today, today);
    expect(stats.played).toBe(3);
    expect(stats.winRatio).toBe(2 / 3);
    expect(stats.currentStreak).toBe(1);
  });

  it("does not count the ?date= puzzle being played as a loss", () => {
    store([
      ["2026-12-05", won],
      ["2026-12-06", [miss()]],
      ["2024-01-15", [miss()]],
    ]);
    const stats = getStatsData("2024-01-15", today);
    expect(stats.played).toBe(1);
    expect(stats.winRatio).toBe(1);
  });

  it("keeps the streak when an old puzzle is replayed with ?date=", () => {
    store([
      ["2026-12-03", won],
      ["2026-12-04", won],
      ["2026-12-05", won],
      ["2026-12-06", won],
      ["2024-01-15", won],
    ]);
    const stats = getStatsData("2024-01-15", today);
    expect(stats.currentStreak).toBe(4);
    expect(stats.maxStreak).toBe(4);
    expect(stats.played).toBe(5);
  });

  it("still resets the streak after a lost game", () => {
    store([
      ["2026-12-01", won],
      ["2026-12-02", won],
      ["2026-12-03", lost],
      ["2026-12-04", won],
    ]);
    const stats = getStatsData(today, today);
    expect(stats.currentStreak).toBe(1);
    expect(stats.maxStreak).toBe(2);
    expect(stats.played).toBe(4);
    expect(stats.winRatio).toBe(0.75);
    expect(stats.guessDistribution[2]).toBe(3);
  });

  it("leaves today's unfinished game out of the best-distance average", () => {
    store([
      ["2026-12-05", lost],
      ["2026-12-06", [miss(10)]],
    ]);
    expect(getStatsData(today, today).averageBestDistance).toBe(1500000);
  });
});
