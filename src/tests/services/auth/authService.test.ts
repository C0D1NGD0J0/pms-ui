import axios from "@configs/axios";
import { authService } from "@services/auth";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    it("should return multiple accounts when user has multiple accounts", async () => {
      const loginData = {
        email: "multi@example.com",
        password: "password123",
        rememberMe: false,
      };

      const mockData = {
        success: true,
        msg: "Multiple accounts found",
        accounts: [
          { cuid: "client-123", clientDisplayName: "Company A" },
          { cuid: "client-456", clientDisplayName: "Company B" },
          { cuid: "client-789", clientDisplayName: "Company C" },
        ],
        activeAccount: null,
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.login(loginData);

      expect(response.accounts).toHaveLength(3);
      expect(response.activeAccount).toBeNull();
    });

    it("should throw error for invalid credentials", async () => {
      const loginData = {
        email: "wrong@example.com",
        password: "wrongpassword",
        rememberMe: false,
      };

      mockedAxios.post.mockRejectedValue(new Error("Invalid credentials"));

      await expect(authService.login(loginData)).rejects.toThrow();
    });

    it("should resolve login type with email-only (step 1 - password)", async () => {
      const mockData = {
        success: true,
        step: "password_required",
        loginType: "password",
        msg: "Please enter your password.",
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.login({ email: "user@example.com" });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/login",
        { email: "user@example.com" },
        expect.objectContaining({ formId: "login" })
      );
      expect(response.step).toBe("password_required");
      expect(response.loginType).toBe("password");
    });

    it("should request an SMS code with requestOtp", async () => {
      const mockData = {
        success: true,
        step: "otp_sent",
        loginType: "otp",
        msg: "If SMS sign-in is set up for this account, we've sent a code.",
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.login({
        email: "otp-user@example.com",
        requestOtp: true,
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/login",
        { email: "otp-user@example.com", requestOtp: true },
        expect.objectContaining({ formId: "login" })
      );
      expect(response.step).toBe("otp_sent");
      expect(response.loginType).toBe("otp");
    });

    it("should authenticate with OTP (step 2)", async () => {
      const mockData = {
        success: true,
        step: "authenticated",
        msg: "Login successful",
        accounts: [],
        activeAccount: {
          cuid: "client-123",
          clientDisplayName: "Test Company",
        },
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.login({
        email: "otp-user@example.com",
        otp: "123456",
        rememberMe: false,
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/login",
        { email: "otp-user@example.com", otp: "123456", rememberMe: false },
        expect.objectContaining({ formId: "login" })
      );
      expect(response.step).toBe("authenticated");
      expect(response.activeAccount).toEqual({
        cuid: "client-123",
        clientDisplayName: "Test Company",
      });
    });
  });

  describe("currentuser", () => {
    it("should return undefined for missing cuid", async () => {
      const response = await authService.currentuser("");

      expect(response).toBeUndefined();
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });
  });

  describe("logout", () => {
    it("should return undefined for missing cuid", async () => {
      const response = await authService.logout(undefined);

      expect(response).toBeUndefined();
      expect(mockedAxios.delete).not.toHaveBeenCalled();
    });
  });

  describe("refreshToken", () => {
    it("should successfully refresh token", async () => {
      const mockData = {
        success: true,
        message: "Token refreshed",
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.refreshToken();

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/refresh_token"
      );
      expect(response.success).toBe(true);
    });
  });

  describe("addLinkedAccount", () => {
    it("creates the linked account from the current account", async () => {
      const activeAccount = {
        cuid: "NG_CUID_0001",
        clientDisplayName: "Lagos Homes",
      };
      mockedAxios.post.mockResolvedValue({
        msg: "Linked account created",
        activeAccount,
      });

      const result = await authService.addLinkedAccount("CA_CUID_0001", {
        displayName: "Lagos Homes",
        location: "Lekki, Lagos, Nigeria",
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/CA_CUID_0001/add_account",
        { displayName: "Lagos Homes", location: "Lekki, Lagos, Nigeria" },
        expect.objectContaining({ formId: "add-linked-account" })
      );
      expect(result.activeAccount).toEqual(activeAccount);
    });
  });

  describe("captcha token on public forms", () => {
    it("sends the Turnstile token in the x-captcha-token header", async () => {
      mockedAxios.post.mockResolvedValue({ data: { success: true } });
      mockedAxios.patch.mockResolvedValue({ data: { success: true } });

      await authService.signup({ email: "a@b.com" } as any, "turnstile-token");
      await authService.forgotPassword("a@b.com", "turnstile-token");
      await authService.resendActivationLink("a@b.com", "turnstile-token");

      const captchaHeader = {
        headers: { "x-captcha-token": "turnstile-token" },
      };
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/signup",
        { email: "a@b.com" },
        expect.objectContaining(captchaHeader)
      );
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/auth/forgot_password",
        { email: "a@b.com" },
        expect.objectContaining(captchaHeader)
      );
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/v1/auth/resend_activation_link",
        { email: "a@b.com" },
        expect.objectContaining(captchaHeader)
      );
    });

    it("sends no captcha header when there is no token", async () => {
      mockedAxios.patch.mockResolvedValue({ data: { success: true } });

      await authService.forgotPassword("a@b.com");

      const config = mockedAxios.patch.mock.calls[0][2] as Record<string, any>;
      expect(config.headers).toBeUndefined();
    });
  });
});
