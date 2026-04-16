import { z } from "zod";
import {
  MR_AVAILABILITY_WINDOWS,
  MR_CATEGORIES,
  MR_PRIORITIES,
  MRCategory,
} from "@interfaces/maintenanceRequest.interface";

export const maintenanceCreateSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  unitId: z.string().optional(),
  locationDescription: z.string().max(200).optional(),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(120, "Title too long"),
  description: z.string().min(10, "Please provide a detailed description"),
  category: z.enum(MR_CATEGORIES, {
    errorMap: () => ({ message: "Category is required" }),
  }),
  priority: z.enum(MR_PRIORITIES).default("medium"),
  permissionToEnter: z.boolean(),
  hasPets: z.boolean(),
  preferredDate: z.string().min(1, "Preferred date is required"),
  availability: z
    .array(z.enum(MR_AVAILABILITY_WINDOWS))
    .min(1, "Select at least one availability window"),
});

export type MaintenanceCreateFormValues = z.infer<
  typeof maintenanceCreateSchema
>;

export const defaultMaintenanceCreateValues: MaintenanceCreateFormValues = {
  propertyId: "",
  unitId: "",
  locationDescription: "",
  title: "",
  description: "",
  category: undefined as unknown as MRCategory,
  priority: "medium",
  permissionToEnter: false,
  hasPets: false,
  preferredDate: "",
  availability: [],
};
