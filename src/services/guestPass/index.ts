import {
  DeliveryStatusEnum,
  GuestPassStatus,
  DeliveryMethod,
} from "@interfaces/guestPass.interface";
import type {
  IGuestPassValidationResult,
  IValidateGuestPassDTO,
  ICreateGuestPassDTO,
  IGuestPassFilters,
  IGuestPassStats,
  IGuestPass,
} from "@interfaces/guestPass.interface";

import {
  getMockValidationResult,
  getMockPassesByCreator,
  getMockExpectedToday,
  mockSecurityStats,
  mockGuestPasses,
  mockTenantStats,
  mockAdminStats,
} from "../../data/mockGuestPasses";

// TODO: Replace mock implementations with real API calls when backend is ready
// import axios from "@configs/axios";

interface IServerResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface IListResponse<T> {
  items: T[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

class GuestPassService {
  private readonly baseUrl = "/api/v1/guest-passes";

  async getMyPasses(
    _cuid: string,
    filters?: IGuestPassFilters
  ): Promise<IServerResponse<IListResponse<IGuestPass>>> {
    let passes = getMockPassesByCreator("user-tenant-1");

    if (filters?.status) {
      passes = passes.filter((p) => p.status === filters.status);
    }

    return Promise.resolve({
      success: true,
      data: {
        items: passes,
        pagination: {
          page: 1,
          limit: 20,
          total: passes.length,
          pages: 1,
        },
      },
    });
  }

  async getAllPasses(
    _cuid: string,
    filters?: IGuestPassFilters
  ): Promise<IServerResponse<IListResponse<IGuestPass>>> {
    let passes = [...mockGuestPasses];

    if (filters?.status) {
      passes = passes.filter((p) => p.status === filters.status);
    }

    if (filters?.propertyId) {
      passes = passes.filter((p) => p.propertyId === filters.propertyId);
    }

    return Promise.resolve({
      success: true,
      data: {
        items: passes,
        pagination: {
          page: 1,
          limit: 20,
          total: passes.length,
          pages: 1,
        },
      },
    });
  }

  async getExpectedVisitors(
    _cuid: string,
    filters?: IGuestPassFilters
  ): Promise<IServerResponse<IListResponse<IGuestPass>>> {
    void filters;
    const passes = getMockExpectedToday();
    return Promise.resolve({
      success: true,
      data: {
        items: passes,
        pagination: {
          page: 1,
          limit: 20,
          total: passes.length,
          pages: 1,
        },
      },
    });
  }

  async getStats(
    _cuid: string,
    role: "tenant" | "security" | "admin" = "admin"
  ): Promise<IServerResponse<IGuestPassStats>> {
    const statsMap = {
      tenant: mockTenantStats,
      security: mockSecurityStats,
      admin: mockAdminStats,
    };

    return Promise.resolve({
      success: true,
      data: statsMap[role],
    });
  }

  async getPassByGpuid(
    _cuid: string,
    gpuid: string
  ): Promise<IServerResponse<IGuestPass | null>> {
    const pass = mockGuestPasses.find((p) => p.gpuid === gpuid) ?? null;
    return Promise.resolve({
      success: true,
      data: pass,
    });
  }

  async createPass(
    _cuid: string,
    data: ICreateGuestPassDTO
  ): Promise<IServerResponse<IGuestPass>> {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const now = new Date();

    const newPass: IGuestPass = {
      _id: `gp-new-${Date.now()}`,
      gpuid: `gp-new-${Date.now()}`,
      cuid: _cuid,
      code,
      propertyId: data.propertyId,
      unitId: data.unitId,
      visitorName: data.visitorName,
      visitorPhone: data.visitorPhone,
      visitorEmail: data.visitorEmail,
      purpose: data.purpose,
      createdBy: "current-user",
      hostName: data.hostName,
      hostPhone: data.hostPhone,
      validFrom: now.toISOString(),
      validUntil: new Date(
        now.getTime() + (data.expiryMinutes ?? 30) * 60_000
      ).toISOString(),
      expiryMinutes: data.expiryMinutes ?? 30,
      status: GuestPassStatus.ACTIVE,
      sentVia: [
        ...(data.sendViaSms ? [DeliveryMethod.SMS] : []),
        ...(data.sendViaEmail ? [DeliveryMethod.EMAIL] : []),
      ],
      sentAt: now.toISOString(),
      deliveryStatus: {
        ...(data.sendViaSms ? { sms: DeliveryStatusEnum.SENT } : {}),
        ...(data.sendViaEmail ? { email: DeliveryStatusEnum.SENT } : {}),
      },
      isAcknowledged: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    return Promise.resolve({
      success: true,
      data: newPass,
      message: "Access code generated and sent to visitor",
    });
  }

  async validateCode(
    _cuid: string,
    data: IValidateGuestPassDTO
  ): Promise<IServerResponse<IGuestPassValidationResult>> {
    const result = getMockValidationResult(data.code);
    return Promise.resolve({
      success: true,
      data: result,
      message: result.valid
        ? "Code is valid. Visitor authorized to enter."
        : "Invalid access code",
    });
  }

  async revokePass(
    _cuid: string,
    gpuid: string,
    reason?: string
  ): Promise<IServerResponse<IGuestPass>> {
    void reason;
    const pass = mockGuestPasses.find((p) => p.gpuid === gpuid);
    if (!pass) {
      throw new Error("Pass not found");
    }

    return Promise.resolve({
      success: true,
      data: { ...pass, status: GuestPassStatus.REVOKED },
      message: "Guest pass revoked successfully",
    });
  }

  async acknowledgePass(
    _cuid: string,
    gpuid: string
  ): Promise<IServerResponse<IGuestPass>> {
    const pass = mockGuestPasses.find((p) => p.gpuid === gpuid);
    if (!pass) {
      throw new Error("Pass not found");
    }

    return Promise.resolve({
      success: true,
      data: {
        ...pass,
        isAcknowledged: true,
        acknowledgedAt: new Date().toISOString(),
      },
      message: "Pass acknowledged",
    });
  }

  async bulkAcknowledge(
    _cuid: string,
    _passIds: string[]
  ): Promise<IServerResponse<{ acknowledged: number }>> {
    return Promise.resolve({
      success: true,
      data: { acknowledged: _passIds.length },
      message: `${_passIds.length} passes acknowledged`,
    });
  }
}

export const guestPassService = new GuestPassService();
