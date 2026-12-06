import React from "react";
import { act, render, screen } from "@testing-library/react";
import { useOECSession } from "./useOECSession";

function ShowSession() {
  const session = useOECSession();
  return <p>{session ? `signed in as ${session.name}` : "no session"}</p>;
}

function post(origin: string, data: unknown) {
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { origin, data }));
  });
}

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("useOECSession", () => {
  it("takes a session sent from oec.world", () => {
    render(<ShowSession />);
    post("https://oec.world", { type: "session", session: { name: "Ada" } });
    expect(screen.getByText("signed in as Ada")).toBeInTheDocument();
  });

  it("ignores a message whose origin is not a URL", () => {
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener("error", onError);
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ShowSession />);

    post("null", { type: "session", session: { name: "Mallory" } });

    window.removeEventListener("error", onError);
    expect(errors).toEqual([]);
    expect(screen.getByText("no session")).toBeInTheDocument();
  });

  it("ignores a session sent from another site", () => {
    render(<ShowSession />);
    post("https://example.com", { type: "session", session: { name: "Eve" } });
    expect(screen.getByText("no session")).toBeInTheDocument();
  });
});
