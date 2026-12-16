import { RefObject } from "react";
import { useScrollToTop } from "@hooks/useScrollToTop";
import { renderHook, act } from "@testing-library/react";

describe("useScrollToTop", () => {
  let mockScrollTo: jest.Mock;
  let mockElementScrollTo: jest.Mock;

  beforeEach(() => {
    mockScrollTo = jest.fn();
    mockElementScrollTo = jest.fn();
    Object.defineProperty(window, "scrollTo", {
      value: mockScrollTo,
      writable: true,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should scroll window to top with default options when ref is null", () => {
    const { result } = renderHook(() => useScrollToTop());

    act(() => {
      result.current.scrollToTop(null);
    });

    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });

  it("should scroll window to top with custom options when ref is null", () => {
    const { result } = renderHook(() => useScrollToTop());

    act(() => {
      result.current.scrollToTop(null, { behavior: "auto", offset: 100 });
    });

    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 100,
      behavior: "auto",
    });
  });

  it("should scroll element to top when ref is provided", () => {
    const mockElement = {
      scrollTo: mockElementScrollTo,
    } as any;
    const mockRef: RefObject<HTMLDivElement> = { current: mockElement };

    const { result } = renderHook(() => useScrollToTop());

    act(() => {
      result.current.scrollToTop(mockRef);
    });

    expect(mockElementScrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
    expect(mockScrollTo).not.toHaveBeenCalled();
  });

  it("should fallback to window scroll when ref.current is null", () => {
    const mockRef: RefObject<HTMLDivElement> = {
      current: null as unknown as HTMLDivElement,
    };

    const { result } = renderHook(() => useScrollToTop());

    act(() => {
      result.current.scrollToTop(mockRef);
    });

    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });
});
