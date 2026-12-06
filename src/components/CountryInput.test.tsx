import React, { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CountryInput } from "./CountryInput";

function Harness() {
  const [value, setValue] = useState("");
  return (
    <CountryInput
      countryValue={value}
      setCountryValue={setValue}
      theme="light"
      isAprilFools={false}
      guesses={[]}
    />
  );
}

describe("CountryInput", () => {
  it.each([
    ["Côte", "Côte d'Ivoire"],
    ["cote", "Côte d'Ivoire"],
    ["Curaçao", "Curaçao"],
    ["São Tomé", "São Tomé and Príncipe"],
  ])("offers a match for %s with or without accents", async (typed, name) => {
    render(<Harness />);
    userEvent.type(screen.getByPlaceholderText("Pick a location"), typed);
    expect(await screen.findByText(name)).toBeInTheDocument();
  });
});
