import React from "react";
import "@testing-library/jest-dom";
import { useGeolocation } from "@hooks/useGeolocation";
import { fireEvent, waitFor, render, screen } from "@testing-library/react";
import { LocationFieldWithDetect } from "@components/FormElements/LocationFieldWithDetect";

const mockMessageError = jest.fn();

jest.mock("@hooks/useGeolocation", () => ({
  useGeolocation: jest.fn(),
}));

jest.mock("@hooks/useNotification", () => ({
  useNotification: () => ({ message: { error: mockMessageError } }),
}));

const mockDetect = (location: string) =>
  (useGeolocation as jest.Mock).mockReturnValue({
    detectLocation: jest.fn().mockResolvedValue({ location, countryCode: "" }),
    isDetecting: false,
  });

describe("LocationFieldWithDetect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fills the field with the detected location", async () => {
    mockDetect("Toronto, Ontario, Canada");
    const onChange = jest.fn();
    render(<LocationFieldWithDetect value="" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /detect/i }));

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith("Toronto, Ontario, Canada")
    );
    expect(mockMessageError).not.toHaveBeenCalled();
  });

  it("asks for manual entry when the location can't be detected", async () => {
    mockDetect("");
    const onChange = jest.fn();
    render(<LocationFieldWithDetect value="" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /detect/i }));

    await waitFor(() =>
      expect(mockMessageError).toHaveBeenCalledWith(
        "Could not detect location. Please enter manually."
      )
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows a busy Detect button while detecting", () => {
    (useGeolocation as jest.Mock).mockReturnValue({
      detectLocation: jest.fn(),
      isDetecting: true,
    });
    render(<LocationFieldWithDetect value="" onChange={jest.fn()} />);

    expect(screen.getByRole("button", { name: /detecting/i })).toBeDisabled();
  });
});

describe("LocationFieldWithDetect — hint", () => {
  it("shows the hint under the field", () => {
    mockDetect("");
    render(
      <LocationFieldWithDetect
        value=""
        onChange={jest.fn()}
        hint="Your account will be set up for Nigeria, in NGN."
      />
    );

    expect(
      screen.getByText("Your account will be set up for Nigeria, in NGN.")
    ).toBeInTheDocument();
  });
});
