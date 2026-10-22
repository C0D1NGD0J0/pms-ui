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

describe("ResultsStep — imported properties that can't be leased yet", () => {
  it("says how many need ownership verification and a management agreement", () => {
    render(
      <ResultsStep
        result={{
          stage: "completed",
          createdCount: 3,
          leasingRequirements: {
            needsVerificationCount: 3,
            needsAgreementCount: 1,
          },
        }}
      />
    );

    expect(
      screen.getByText(
        "3 imported properties need ownership verification before leases can be created."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "1 of them also needs the owner's management agreement on file."
      )
    ).toBeInTheDocument();
  });

  it("shows nothing about leasing when the import carries no requirements", () => {
    render(<ResultsStep result={{ stage: "completed", createdCount: 2 }} />);

    expect(
      screen.queryByText(/ownership verification/i)
    ).not.toBeInTheDocument();
  });
});
