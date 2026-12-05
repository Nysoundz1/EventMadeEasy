import { z } from "zod";

export const eventCategorySchema = z.enum([
  "Corporate",
  "Social",
  "Congregational",
  "Workshop",
  "Conference",
]);

export const eventStatusSchema = z.enum(["upcoming", "live", "completed"]);

export const bookingStatusSchema = z.enum([
  "new",
  "contacted",
  "confirmed",
  "completed",
  "cancelled",
]);

export const userRoleSchema = z.enum(["admin", "staff", "organizer"]);

export const publicRegistrationSchema = z.object({
  eventId: z.string().uuid("Invalid event identifier."),
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  phone: z.string().trim().min(7, "Phone number is required.").max(25),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  organization: z.string().trim().max(120).optional().or(z.literal("")),
});

export const bookingInquirySchema = z.object({
  clientName: z.string().trim().min(2, "Your name is required.").max(120),
  organization: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().min(7, "Phone number is required.").max(25),
  eventType: z.string().trim().min(2, "Select an event type.").max(80),
  eventDate: z.string().trim().min(4, "Select your preferred event date."),
  expectedGuests: z.coerce
    .number()
    .int()
    .min(10, "Minimum expected guests is 10.")
    .max(100000),
  tabletsNeeded: z.coerce.number().int().min(1).max(100),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const kioskAuthSchema = z.object({
  eventId: z.string().uuid("Invalid event ID."),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4,6}$/, "Kiosk PIN must be 4 to 6 digits."),
});

export const kioskWalkInSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: z.string().trim().min(7, "Phone number is required.").max(25),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .optional()
    .or(z.literal("")),
  organization: z.string().trim().max(120).optional().or(z.literal("")),
  overrideCapacity: z.boolean().optional().default(false),
});

export const kioskCheckInSchema = z
  .object({
    participantId: z.string().uuid().optional(),
    ticketCode: z.string().trim().min(3).max(32).optional(),
    fullName: z.string().trim().min(1).max(120).optional(),
    phone: z.string().trim().min(1).max(25).optional(),
  })
  .refine(
    (v) => Boolean(v.participantId || v.ticketCode || v.fullName || v.phone),
    {
      message: "Provide a participant ID, ticket code, name, or phone number.",
    }
  );

export const adminEventSchema = z
  .object({
    title: z.string().trim().min(3, "Event title is required.").max(160),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(160)
      .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens."),
    category: eventCategorySchema,
    description: z.string().trim().max(4000).default(""),
    venue: z.string().trim().min(2, "Venue is required.").max(200),
    startDate: z.string().min(4, "Start date & time is required."),
    endDate: z.string().min(4, "End date & time is required."),
    bannerUrl: z
      .string()
      .trim()
      .url("Banner URL must be a valid https:// or http:// URL.")
      .optional()
      .or(z.literal("")),
    capacity: z.coerce.number().int().min(1, "Capacity must be at least 1.").max(500000),
    isPublished: z.boolean().default(true),
    status: eventStatusSchema.default("upcoming"),
    kioskPin: z
      .string()
      .trim()
      .regex(/^[0-9]{4,6}$/, "Kiosk PIN must be 4 to 6 digits."),
    registrationSmsTemplate: z
      .string()
      .trim()
      .min(10, "Registration SMS template is too short.")
      .max(480),
    welcomeSmsTemplate: z
      .string()
      .trim()
      .min(10, "Welcome SMS template is too short.")
      .max(480),
    thankYouSmsTemplate: z
      .string()
      .trim()
      .min(10, "Thank You SMS template is too short.")
      .max(480),
  })
  .refine((data) => new Date(data.endDate) >= new Date(data.startDate), {
    message: "End date must be on or after start date.",
    path: ["endDate"],
  });

export const adminParticipantCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: z.string().trim().min(7, "Phone number is required.").max(25),
  email: z
    .string()
    .trim()
    .email("Invalid email address.")
    .optional()
    .or(z.literal("")),
  organization: z.string().trim().max(120).optional().or(z.literal("")),
  checkedIn: z.boolean().optional().default(false),
  sendConfirmationSms: z.boolean().optional().default(false),
});

export const thankYouBlastSchema = z.object({
  eventId: z.string().uuid(),
  template: z.string().trim().min(10, "Message cannot be empty.").max(480),
  audience: z.enum(["checked_in", "all"]),
  retryFailedOnly: z.boolean().optional().default(false),
});

export const testSmsSchema = z.object({
  eventId: z.string().uuid().optional(),
  phone: z.string().trim().min(7, "Phone number is required.").max(25),
  message: z.string().trim().min(5, "Test message is too short.").max(480),
});

export const bootstrapAdminSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
});

export const createTeamMemberSchema = bootstrapAdminSchema.extend({
  role: userRoleSchema,
});
