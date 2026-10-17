import React from "react";
import "@testing-library/jest-dom";
import { render, screen, act } from "@testing-library/react";
import {
  CSV_RESULT_SLOW_AFTER_MS,
  ResultsStep,
} from "@components/CsvUploadModal/ResultsStep";

describe("ResultsStep — while the job is running", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("tells the user they can close the window", () => {
    render(<ResultsStep result={{ stage: "pending" }} isLiveConnected />);

    expect(screen.getByText(/working on it/i)).toBeInTheDocument();
    expect(
      screen.getByText(/result will also appear in your notifications/i)
    ).toBeInTheDocument();
  });

  it("says it's taking longer than usual after a while", () => {
    jest.useFakeTimers();
    render(<ResultsStep result={{ stage: "pending" }} isLiveConnected />);

    act(() => {
      jest.advanceTimersByTime(CSV_RESULT_SLOW_AFTER_MS);
    });

    expect(screen.getByText(/taking longer than usual/i)).toBeInTheDocument();
  });

  it("warns straight away when live updates are disconnected", () => {
    render(
      <ResultsStep result={{ stage: "pending" }} isLiveConnected={false} />
    );

    expect(
      screen.getByText(/live updates are disconnected/i)
    ).toBeInTheDocument();
  });

  it("shows the result instead of the hints once the job finishes", () => {
    render(
      <ResultsStep
        result={{ stage: "completed", message: "Validated 3 properties" }}
        isLiveConnected
      />
    );

    expect(screen.queryByText(/working on it/i)).not.toBeInTheDocument();
    expect(screen.getByText("All done")).toBeInTheDocument();
  });
});
