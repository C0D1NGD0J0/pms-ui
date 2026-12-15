import axios from "@configs/axios";
import { authService } from "@services/auth";

jest.mock("@configs/axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("login", () => {
    it("should successfully login with single account", async () => {
      const loginData = {
        email: "single@example.com",
        password: "password123",
        rememberMe: false,
      };

      const mockData = {
        success: true,
        msg: "Login successful",
        accounts: [
          {
            cuid: "client-123",
            clientDisplayName: "Test Company",
          },
        ],
        activeAccount: {
          cuid: "client-123",
          clientDisplayName: "Test Company",
        },
      };

      mockedAxios.post.mockResolvedValue(mockData);

      const response = await authService.login(loginData);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/v1/auth/login",
        loginData,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response.msg).toBe("Login successful");
      expect(response.accounts).toHaveLength(1);
      expect(response.activeAccount).toEqual({
        cuid: "client-123",
        clientDisplayName: "Test Company",
      });
    });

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
    it("should fetch current user data for valid cuid", async () => {
      const mockData = {
        success: true,
        data: {
          user: {
            uid: "user-123",
            email: "single@example.com",
            firstName: "Test",
            lastName: "User",
            role: "admin",
          },
          client: {
            cuid: "client-123",
            companyName: "Test Company",
          },
          permissions: ["read:users", "create:properties"],
        },
      };

      mockedAxios.get.mockResolvedValue(mockData);

      const response = await authService.currentuser("client-123");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/auth/client-123/me"
      );
      expect(response?.success).toBe(true);
      expect((response?.data as any).user).toMatchObject({
        uid: "user-123",
        email: "single@example.com",
        role: "admin",
      });
    });

    it("should fetch different user data when switching accounts", async () => {
      const mockData = {
        success: true,
        data: {
          user: {
            uid: "user-456",
            email: "multi@example.com",
            firstName: "Multi",
            lastName: "Account",
            role: "manager",
          },
          client: {
            cuid: "client-456",
            companyName: "Company B",
          },
          permissions: ["read:users"],
        },
      };

      mockedAxios.get.mockResolvedValue(mockData);

      const response = await authService.currentuser("client-456");

      expect(mockedAxios.get).toHaveBeenCalledWith(
        "/api/v1/auth/client-456/me"
      );
      expect((response?.data as any).user.role).toBe("manager");
      expect((response?.data as any).client.companyName).toBe("Company B");
    });

    it("should return undefined for missing cuid", async () => {
      const response = await authService.currentuser("");

      expect(response).toBeUndefined();
      expect(mockedAxios.get).not.toHaveBeenCalled();
    });
  });

  describe("logout", () => {
    it("should successfully logout with valid cuid", async () => {
      const mockData = {
        success: true,
        message: "Logged out successfully",
      };

      mockedAxios.delete.mockResolvedValue(mockData);

      const response = await authService.logout("client-123");

      expect(mockedAxios.delete).toHaveBeenCalledWith(
        "/api/v1/auth/client-123/logout",
        undefined,
        expect.objectContaining({ formId: expect.any(String) })
      );
      expect(response?.success).toBe(true);
      expect(response?.message).toBe("Logged out successfully");
    });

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
