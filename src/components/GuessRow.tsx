import {
  computeProximityPercent,
  Direction,
  formatDistance,
  generateSquareCharacters,
} from "../domain/geography";
import { constructOecLink, Guess } from "../domain/guess";
import React, { useCallback, useEffect, useState } from "react";
import CountUp from "react-countup";
import { useTranslation } from "react-i18next";
import { SettingsData } from "../hooks/useSettings";
import { getCountryPrettyName } from "../domain/countries";

const DIRECTION_ARROWS: Record<Direction, string> = {
  N: "⬆️",
  NE: "↗️",
  E: "➡️",
  SE: "↘️",
  S: "⬇️",
  SW: "↙️",
  W: "⬅️",
  NW: "↖️",
};

const DIRECTION_ARROWS_APRIL_FOOLS: Record<number, string> = {
  0: "🪱",
  1: "🌶️",
  2: "🏜️",
  3: "💧",
  4: "🔪",
  5: "👁️",
};

const SQUARE_ANIMATION_LENGTH = 250;
type AnimationState = "NOT_STARTED" | "RUNNING" | "ENDED";

interface GuessRowProps {
  index: number;
  guess?: Guess;
  settingsData: SettingsData;
  toggleDistanceUnit?: () => void;
  countryInputRef?: React.RefObject<HTMLInputElement>;
  isAprilFools?: boolean;
}

export function GuessRow({
  index,
  guess,
  settingsData,
  toggleDistanceUnit,
  countryInputRef,
  isAprilFools = false,
}: GuessRowProps) {
  const { t } = useTranslation();
  const { distanceUnit, theme } = settingsData;
  const proximity = guess != null ? computeProximityPercent(guess.distance) : 0;
  const squares = generateSquareCharacters(proximity, theme);

  const [animationState, setAnimationState] =
    useState<AnimationState>("NOT_STARTED");

  useEffect(() => {
    if (guess == null) {
      return;
    }

    setAnimationState("RUNNING");
    const timeout = setTimeout(() => {
      setAnimationState("ENDED");
    }, SQUARE_ANIMATION_LENGTH * 6);

    return () => {
      clearTimeout(timeout);
    };
  }, [guess]);

  const handleClickOnEmptyRow = useCallback(() => {
    if (countryInputRef?.current != null) {
      countryInputRef?.current.focus();
    }
  }, [countryInputRef]);

  const isDistanceToggleEnabled =
    guess != null && !isAprilFools && toggleDistanceUnit != null;

  const handleDistanceToggle = useCallback(() => {
    if (isDistanceToggleEnabled) {
      toggleDistanceUnit();
    }
  }, [isDistanceToggleEnabled, toggleDistanceUnit]);

  const handleDistanceKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isDistanceToggleEnabled) {
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleDistanceUnit();
      }
    },
    [isDistanceToggleEnabled, toggleDistanceUnit]
  );

  switch (animationState) {
    case "NOT_STARTED":
      return (
        <div
          onClick={handleClickOnEmptyRow}
          className="my-1 col-span-7 h-8 rounded-lg bg-slate-200/95 dark:bg-slate-800/90"
        />
      );
    case "RUNNING":
      return (
        <>
          <div
            className={`flex text-2xl w-full justify-evenly items-center col-span-6 border-2 h-8`}
          >
            {squares.map((character, index) => (
              <div
                key={index}
                className="opacity-0 animate-reveal"
                style={{
                  animationDelay: `${SQUARE_ANIMATION_LENGTH * index}ms`,
                }}
              >
                {character}
              </div>
            ))}
          </div>
          <div className="border-2 h-8 col-span-1 animate-reveal">
            <CountUp
              end={isAprilFools ? 100 : proximity}
              suffix="%"
              duration={(SQUARE_ANIMATION_LENGTH * 5) / 1000}
            />
          </div>
        </>
      );
    case "ENDED": {
      const countrySectionStyle = {
        display: "flex",
        justifyContent: "space-between",
        padding: "16px",
      };
      return (
        <>
          <div
            className={
              guess?.distance === 0
                ? "bg-oec-yellow text-slate-900 rounded-lg flex items-center h-8 col-span-3 animate-reveal pl-2"
                : "bg-slate-200 text-slate-900 rounded-lg flex items-center h-8 col-span-3 animate-reveal pl-2 dark:bg-slate-800 dark:text-slate-100"
            }
            style={countrySectionStyle}
          >
            <p className="text-ellipsis overflow-hidden whitespace-nowrap">
              {getCountryPrettyName(guess?.name, isAprilFools)}
            </p>
            <p>
              {guess?.country !== undefined ? (
                isAprilFools ? (
                  <span className="h-5 w-5">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </span>
                ) : (
                  <a
                    href={constructOecLink(guess?.country)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("viewOnOec", {
                      country: guess?.country?.name,
                    })}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                )
              ) : null}
            </p>
          </div>
          <div
            className={
              guess?.distance === 0
                ? `bg-oec-yellow text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-2 animate-reveal${
                    isDistanceToggleEnabled ? " cursor-pointer" : ""
                  }`
                : `bg-slate-200 text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-2 animate-reveal dark:bg-slate-800 dark:text-slate-100${
                    isDistanceToggleEnabled ? " cursor-pointer" : ""
                  }`
            }
            onClick={handleDistanceToggle}
            onKeyDown={handleDistanceKeyDown}
            role={isDistanceToggleEnabled ? "button" : undefined}
            tabIndex={isDistanceToggleEnabled ? 0 : undefined}
            aria-label={
              isDistanceToggleEnabled
                ? `Switch distance unit to ${
                    distanceUnit === "km" ? "miles" : "kilometers"
                  }`
                : undefined
            }
          >
            {guess && isAprilFools
              ? "⁇"
              : guess
              ? formatDistance(guess.distance, distanceUnit)
              : null}
          </div>
          <div
            className={
              guess?.distance === 0
                ? "bg-oec-yellow text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-1 animate-reveal"
                : "bg-slate-200 text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-1 animate-reveal dark:bg-slate-800 dark:text-slate-100"
            }
          >
            {guess?.distance === 0
              ? "🎉"
              : guess && isAprilFools
              ? "⁇"
              : guess
              ? DIRECTION_ARROWS[guess.direction]
              : null}
          </div>
          <div
            className={
              guess?.distance === 0
                ? "bg-oec-yellow text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-1 animate-reveal animate-pop"
                : "bg-slate-200 text-slate-900 rounded-lg flex items-center justify-center h-8 col-span-1 animate-reveal animate-pop dark:bg-slate-800 dark:text-slate-100"
            }
          >
            {isAprilFools
              ? DIRECTION_ARROWS_APRIL_FOOLS[index]
              : `${proximity}%`}
          </div>
        </>
      );
    }
  }
}
