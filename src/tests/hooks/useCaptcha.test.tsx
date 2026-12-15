import { waitFor, render, act } from "@testing-library/react";

type UseCaptcha = typeof import("@hooks/useCaptcha").useCaptcha;
type CaptchaResult = ReturnType<UseCaptcha>;

const SITE_KEY = "1x00000000000000000000AA";

// The script promise is cached at module level, so each test loads a fresh copy of the hook
const loadHook = (): UseCaptcha => {
  const react = jest.requireActual("react");
  let useCaptcha!: UseCaptcha;
  jest.isolateModules(() => {
    // Share the test's React, or the hook would run against a second copy
    jest.doMock("react", () => react);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    useCaptcha = require("@hooks/useCaptcha").useCaptcha;
  });
  return useCaptcha;
};

const renderCaptcha = (useCaptcha: UseCaptcha) => {
  const latest: { current?: CaptchaResult } = {};
  function Form() {
    latest.current = useCaptcha();
    return <form>{latest.current.captchaWidget}</form>;
  }
  const utils = render(<Form />);
  return { ...utils, latest };
};

const mockTurnstile = () => {
  let passCheck: (token: string) => void = () => undefined;
  const turnstile = {
    render: jest.fn((_element, options) => {
      passCheck = options.callback;
      return "widget-1";
    }),
    reset: jest.fn(),
    remove: jest.fn(),
  };
  window.turnstile = turnstile;
  return { turnstile, passCheck: (token: string) => passCheck(token) };
};

describe("useCaptcha", () => {
  const originalSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = originalSiteKey;
    delete window.turnstile;
    document
      .querySelectorAll('script[src*="challenges.cloudflare.com"]')
      .forEach((script) => script.remove());
  });

  it("renders nothing and never blocks the form without a site key", () => {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const { latest, container } = renderCaptcha(loadHook());

    expect(latest.current?.captchaWidget).toBeNull();
    expect(latest.current?.isCaptchaReady).toBe(true);
    expect(container.querySelector(".captcha")).toBeNull();
  });

  it("holds the form until the check passes, then hands over the token", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = SITE_KEY;
    const { turnstile, passCheck } = mockTurnstile();
    const { latest } = renderCaptcha(loadHook());

    expect(latest.current?.isCaptchaReady).toBe(false);
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    expect(turnstile.render.mock.calls[0][1].sitekey).toBe(SITE_KEY);

    act(() => passCheck("token-1"));

    expect(latest.current?.captchaToken).toBe("token-1");
    expect(latest.current?.isCaptchaReady).toBe(true);
  });

  it("clears the used token and resets the widget after a submit", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = SITE_KEY;
    const { turnstile, passCheck } = mockTurnstile();
    const { latest } = renderCaptcha(loadHook());
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());
    act(() => passCheck("token-1"));

    act(() => latest.current?.resetCaptcha());

    expect(turnstile.reset).toHaveBeenCalledWith("widget-1");
    expect(latest.current?.captchaToken).toBeUndefined();
    expect(latest.current?.isCaptchaReady).toBe(false);
  });

  it("removes the widget when the form unmounts", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = SITE_KEY;
    const { turnstile } = mockTurnstile();
    const { unmount } = renderCaptcha(loadHook());
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled());

    unmount();

    expect(turnstile.remove).toHaveBeenCalledWith("widget-1");
  });

  it("tries the script again if it loaded without setting up Turnstile", async () => {
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = SITE_KEY;
    const useCaptcha = loadHook();
    const scripts = () =>
      document.querySelectorAll<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com"]'
      );

    const first = renderCaptcha(useCaptcha);
    const brokenScript = scripts()[0];
    await act(async () => brokenScript.onload?.(new Event("load")));
    first.unmount();

    renderCaptcha(useCaptcha);
    await act(async () => undefined);

    expect(scripts()).toHaveLength(1);
    expect(scripts()[0]).not.toBe(brokenScript);
    const { turnstile } = mockTurnstile();
    await act(async () => scripts()[0].onload?.(new Event("load")));
    expect(turnstile.render).toHaveBeenCalled();
  });
});
