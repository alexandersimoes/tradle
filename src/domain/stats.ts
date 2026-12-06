import { DateTime } from "luxon";
import { getDayString, getTodayString } from "./day";
import { Guess, loadAllGuesses } from "./guess";

const MAX_TRY_COUNT = 6;

function isFinished(guesses: Guess[]): boolean {
  return (
    guesses.length >= MAX_TRY_COUNT ||
    guesses.some((guess) => guess.distance === 0)
  );
}

export interface StatsData {
  currentStreak: number;
  maxStreak: number;
  played: number;
  winRatio: number;
  guessDistribution: Record<1 | 2 | 3 | 4 | 5 | 6, number>;
  averageBestDistance: number;
}

export function getStatsData(
  playingDay = getDayString(),
  today = getTodayString()
): StatsData {
  const allGuesses = loadAllGuesses();

  // Today's game, or the ?date= puzzle open now, may still be going, so it
  // is not a loss yet. An unfinished game from any other day was given up
  // and still counts as one. Storage keeps days in the order they were first
  // played, and a puzzle opened with ?date= is added at the end, so sort by
  // date before counting streaks.
  const allGuessesEntries = Object.entries(allGuesses)
    .filter(
      ([day, guesses]) =>
        isFinished(guesses) || (day !== today && day !== playingDay)
    )
    .sort(([a], [b]) => a.localeCompare(b));
  const played = allGuessesEntries.length;

  const guessDistribution = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
  };

  let currentStreak = 0;
  let maxStreak = 0;
  let previousDate: DateTime | undefined;
  let bestDistanceSum = 0;
  for (const [dayString, guesses] of allGuessesEntries) {
    bestDistanceSum += Math.min(...guesses.map((guess) => guess.distance));
    const currentDate = DateTime.fromFormat(dayString, "yyyy-MM-dd");
    const winIndex = guesses.findIndex((guess) => guess.distance === 0);
    const won = winIndex >= 0;
    if (won) {
      const tryCount = (winIndex + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      guessDistribution[tryCount]++;

      if (
        previousDate == null ||
        previousDate.plus({ days: 1 }).hasSame(currentDate, "day")
      ) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
    } else {
      currentStreak = 0;
    }

    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
    }
    previousDate = currentDate;
  }

  const winCount = Object.values(guessDistribution).reduce(
    (total, tries) => total + tries
  );

  return {
    currentStreak: currentStreak,
    maxStreak: maxStreak,
    played,
    winRatio: winCount / (played || 1),
    guessDistribution: guessDistribution,
    averageBestDistance: bestDistanceSum / (played || 1),
  };
}
