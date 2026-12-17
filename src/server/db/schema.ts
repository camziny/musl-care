import { drizzle } from "drizzle-orm/vercel-postgres";
import {
  pgTable,
  serial,
  text,
  timestamp,
  pgEnum,
  numeric,
  jsonb,
  boolean,
  integer,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "@vercel/postgres";

export const userTypeEnum = pgEnum("UserType", ["caregiver", "careseeker"]);
export const careTypeEnum = pgEnum("CareType", ["Child Care", "Elderly Care", "Both"]);
export const religionEnum = pgEnum("Religion", ["Muslim", "Christian", "Jewish", "Hindu", "Buddhist", "Sikh", "Other", "None"]);
export const muslimSectEnum = pgEnum("MuslimSect", ["Sunni", "Shia", "Sufi", "Other"]);
export const careCapacityEnum = pgEnum("CareCapacity", ["Only one", "Multiple"]);
export const availabilityTypeEnum = pgEnum("AvailabilityType", ["Recurring", "One-time", "Long term"]);
export const careTermEnum = pgEnum("CareTerm", ["Long term caregiver", "Short term caregiver"]);
export const reportTargetEnum = pgEnum("ReportTarget", ["post", "comment"]);
export const reportStatusEnum = pgEnum("ReportStatus", ["open", "reviewed", "dismissed"]);
export const notificationTypeEnum = pgEnum("NotificationType", ["reply", "mention"]);

export const businessCategoryEnum = pgEnum("BusinessCategory", [
  "Daycare",
  "Tutoring",
  "Senior recreation",
  "Products",
  "Clothing & Accessories",
  "Catering",
  "Food/restaurant",
  "Umrah/Hajj booking",
  "Legal services",
  "Therapists",
]);

export const businessStatusEnum = pgEnum("BusinessStatus", [
  "pending",
  "approved",
  "rejected",
]);

export const caregiverModeEnum = pgEnum("CaregiverMode", ["standard", "emergency_only"]);
export const backgroundCheckStatusEnum = pgEnum("BackgroundCheckStatus", ["not_started", "pending", "passed", "failed"]);
export const interviewStatusEnum = pgEnum("InterviewStatus", ["not_scheduled", "scheduled", "passed", "failed"]);
export const agreementTypeEnum = pgEnum("AgreementType", ["caregiver_legal", "caregiver_conduct", "family_conduct"]);
/**
 * pending_payment: family is in Stripe Checkout (card not yet held)
 * requested: $ held, waiting on the caregiver to accept/decline
 * accepted: caregiver confirmed; job is upcoming or in progress
 * completed: payment captured and paid out to the caregiver
 * declined / expired / cancelled: terminal, hold released
 * payment_failed: capture failed; needs manual follow-up
 */
export const emergencyBookingStatusEnum = pgEnum("EmergencyBookingStatus", [
  "pending_payment",
  "requested",
  "accepted",
  "completed",
  "declined",
  "expired",
  "cancelled",
  "payment_failed",
]);

export type UserTypeEnum = "caregiver" | "careseeker";

export const authUser = pgTable("auth_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: text("role").default("free").notNull(),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
});

export const authSession = pgTable(
  "auth_session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("auth_session_user_id_idx").on(t.userId)],
);

export const authAccount = pgTable(
  "auth_account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("auth_account_user_id_idx").on(t.userId)],
);

export const authVerification = pgTable(
  "auth_verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
  },
  (t) => [index("auth_verification_identifier_idx").on(t.identifier)],
);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  authUserId: text("auth_user_id").notNull().unique(),
  publicName: text("public_name"),
  locationCity: text("location_city"),
  locationState: text("location_state"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const careGivers = pgTable("careGivers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  image: text("image").notNull(),
  phoneNumber: text("phone_number").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  postalCode: text("postal_code").notNull(),
  country: text("country").notNull(),
  userType: userTypeEnum("user_type").notNull(),
  userId: serial("user_id")
    .references(() => users.id)
    .notNull(),
  subscribed: boolean("subscribed").notNull().default(false),
  
  languages: text("languages").array().notNull().default([]),
  sect: text("sect").notNull().default(""),
  ethnicBackground: text("ethnic_background").array().notNull().default([]),
  
  careType: careTypeEnum("care_type"),
  religion: religionEnum("religion"),
  muslimSect: muslimSectEnum("muslim_sect"),
  agesServed: text("ages_served").array().default([]),
  careCapacity: careCapacityEnum("care_capacity"),
  termOfCare: careTermEnum("term_of_care"),
  
  hourlyRateMin: numeric("hourly_rate_min").default("0"),
  hourlyRateMax: numeric("hourly_rate_max").default("0"),
  yearsExperience: integer("years_experience"),
  aboutMe: text("about_me"),
  
  availability: jsonb("availability").notNull().default({}),
  availabilityType: availabilityTypeEnum("availability_type"),
  
  canCook: boolean("can_cook").default(false),
  hasTransportation: boolean("has_transportation").default(false),
  canShopErrands: boolean("can_shop_errands").default(false),
  canHelpWithPets: boolean("can_help_with_pets").default(false),
  canClean: boolean("can_clean").default(false),
  canOrganize: boolean("can_organize").default(false),
  canTutor: boolean("can_tutor").default(false),
  canPack: boolean("can_pack").default(false),
  canMealPrep: boolean("can_meal_prep").default(false),
  
  isVaccinated: boolean("is_vaccinated").default(false),
  isSmoker: boolean("is_smoker").default(false),
  firstAidTraining: boolean("first_aid_training").default(false),
  cprTraining: boolean("cpr_training").default(false),
  specialNeedsCare: boolean("special_needs_care").default(false),
  
  backgroundChecked: boolean("background_checked").notNull().default(false),

  // Emergency/backup caregiving
  caregiverMode: caregiverModeEnum("caregiver_mode").notNull().default("standard"),
  /** Set once vetting is complete; required to appear in emergency search. */
  emergencyApprovedAt: timestamp("emergency_approved_at", { withTimezone: true }),
  emergencyAvailable: boolean("emergency_available").notNull().default(false),
  /** Null means "until turned off" (emergency-only caregivers); otherwise the toggle lapses at this time. */
  emergencyAvailableUntil: timestamp("emergency_available_until", { withTimezone: true }),
  stripeAccountId: text("stripe_account_id"),
  payoutsEnabled: boolean("payouts_enabled").notNull().default(false),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const caregiverVetting = pgTable("caregiver_vetting", {
  id: serial("id").primaryKey(),
  caregiverId: integer("caregiver_id")
    .references(() => careGivers.id, { onDelete: "cascade" })
    .notNull()
    .unique(),
  backgroundCheckStatus: backgroundCheckStatusEnum("background_check_status").notNull().default("not_started"),
  backgroundCheckSubmittedAt: timestamp("background_check_submitted_at"),
  questionnaire: jsonb("questionnaire"),
  questionnaireSubmittedAt: timestamp("questionnaire_submitted_at"),
  interviewStatus: interviewStatusEnum("interview_status").notNull().default("not_scheduled"),
  interviewScheduledFor: timestamp("interview_scheduled_for", { withTimezone: true }),
  reviewerNotes: text("reviewer_notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const careSeekers = pgTable("careSeekers", {
  id: serial("id").primaryKey(),
  userId: serial("user_id")
    .references(() => users.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const jobListings = pgTable("jobListings", {
  id: serial("id").primaryKey(),
  careSeekerId: integer("careSeeker_id")
    .references(() => careSeekers.id)
    .notNull(),
  title: text("title").notNull().default("Untitled Job"),
  description: text("description").notNull().default("No description provided"),
  creator: text("creator").notNull().default("Anonymous"),
  creatorUserId: text("creator_user_id").notNull(),
  datePosted: timestamp("date_posted").defaultNow().notNull(),
  
  guardianName: text("guardian_name"),
  guardianImage: text("guardian_image"),
  childrenImages: text("children_images").array(),
  
  phoneNumber: text("phone_number"),
  email: text("email"),
  isPhoneVerified: boolean("is_phone_verified").default(false),
  isEmailVerified: boolean("is_email_verified").default(false),
  isBackgroundChecked: boolean("is_background_checked").default(false),
  
  location: text("location").notNull().default("Unknown location"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country").default("United States"),
  
  careType: careTypeEnum("care_type"),
  numberOfPeople: integer("number_of_people").default(1),
  agesOfPeople: text("ages_of_people").array(),
  availabilityType: availabilityTypeEnum("availability_type"),
  availability: jsonb("availability").default({}),
  
  needsCooking: boolean("needs_cooking").default(false),
  needsCare: boolean("needs_care").default(false),
  needsFeedingChanging: boolean("needs_feeding_changing").default(false),
  needsShoppingErrands: boolean("needs_shopping_errands").default(false),
  needsPetCare: boolean("needs_pet_care").default(false),
  needsCleaning: boolean("needs_cleaning").default(false),
  needsOrganizing: boolean("needs_organizing").default(false),
  needsTutoring: boolean("needs_tutoring").default(false),
  needsPacking: boolean("needs_packing").default(false),
  needsMealPrep: boolean("needs_meal_prep").default(false),
  
  petDetails: jsonb("pet_details").default([]),
  
  requiresFirstAidTraining: boolean("requires_first_aid_training").default(false),
  requiresCprTraining: boolean("requires_cpr_training").default(false),
  requiresSpecialNeedsCare: boolean("requires_special_needs_care").default(false),
  
  preferredEthnicity: text("preferred_ethnicity").array(),
  preferredLanguages: text("preferred_languages").array(),
  preferredReligion: text("preferred_religion"),
  preferredMuslimSect: text("preferred_muslim_sect"),
  
  metadata: text("metadata"),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const agreementSignatures = pgTable("agreement_signatures", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  docType: agreementTypeEnum("doc_type").notNull(),
  docVersion: text("doc_version").notNull(),
  /** Set for per-booking code-of-conduct signatures. */
  bookingId: integer("booking_id"),
  signedName: text("signed_name").notNull(),
  ip: text("ip"),
  userAgent: text("user_agent"),
  signedAt: timestamp("signed_at").defaultNow().notNull(),
});

export const emergencyBookings = pgTable("emergency_bookings", {
  id: serial("id").primaryKey(),
  familyUserId: integer("family_user_id").references(() => users.id).notNull(),
  careRequestId: integer("care_request_id").references(() => jobListings.id, { onDelete: "set null" }),
  caregiverId: integer("caregiver_id").references(() => careGivers.id).notNull(),
  caregiverUserId: integer("caregiver_user_id").references(() => users.id).notNull(),
  status: emergencyBookingStatusEnum("status").notNull().default("pending_payment"),

  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  /** IANA zone the family booked in; used to format times in texts. */
  timezone: text("timezone").notNull().default("America/New_York"),
  address: text("address").notNull(),
  notes: text("notes"),
  familyPhone: text("family_phone").notNull(),

  feeCents: integer("fee_cents").notNull(),
  caregiverPayoutCents: integer("caregiver_payout_cents").notNull(),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),

  requestExpiresAt: timestamp("request_expires_at", { withTimezone: true }),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  familySignedAt: timestamp("family_signed_at", { withTimezone: true }),
  caregiverSignedAt: timestamp("caregiver_signed_at", { withTimezone: true }),
  contactSharedAt: timestamp("contact_shared_at", { withTimezone: true }),
  completionPromptedAt: timestamp("completion_prompted_at", { withTimezone: true }),
  familySaidNotDoneAt: timestamp("family_said_not_done_at", { withTimezone: true }),
  /** "family_confirmed" | "auto" */
  completionSource: text("completion_source"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const businesses = pgTable("businesses", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  ownerName: text("owner_name"),
  category: businessCategoryEnum("category").notNull(),
  description: text("description"),
  addressLine: text("address_line"),
  city: text("city"),
  state: text("state"),
  zip: text("zip"),
  country: text("country").default("United States"),
  website: text("website"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  socialLinks: jsonb("social_links").default({}),
  imageKey: text("image_key"),
  imageUrl: text("image_url"),
  isMuslimOwned: boolean("is_muslim_owned").default(false).notNull(),
  isArabOwned: boolean("is_arab_owned").default(false).notNull(),
  isSouthAsianOwned: boolean("is_south_asian_owned").default(false).notNull(),
  status: businessStatusEnum("status").default("pending").notNull(),
  reviewNote: text("review_note"),
  publishedAt: timestamp("published_at"),
  createdByUserId: integer("created_by_user_id").references(() => users.id).notNull(),
  viewsCount: integer("views_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const forumCategories = pgTable("forum_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const forumPosts = pgTable("forum_posts", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => forumCategories.id).notNull(),
  authorUserId: integer("author_user_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  tags: text("tags").array().default([]),
  attachments: jsonb("attachments").default([]),
  isHidden: boolean("is_hidden").default(false).notNull(),
  likeCount: integer("like_count").default(0).notNull(),
  commentCount: integer("comment_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const forumComments = pgTable("forum_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => forumPosts.id).notNull(),
  authorUserId: integer("author_user_id").references(() => users.id).notNull(),
  parentCommentId: integer("parent_comment_id"),
  content: text("content").notNull(),
  isHidden: boolean("is_hidden").default(false).notNull(),
  likeCount: integer("like_count").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const commentLikes = pgTable("comment_likes", {
  id: serial("id").primaryKey(),
  commentId: integer("comment_id").references(() => forumComments.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const contentReports = pgTable("content_reports", {
  id: serial("id").primaryKey(),
  targetType: reportTargetEnum("target_type").notNull(),
  postId: integer("post_id"),
  commentId: integer("comment_id"),
  reporterUserId: integer("reporter_user_id").references(() => users.id).notNull(),
  reason: text("reason").notNull(),
  status: reportStatusEnum("status").default("open").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const directMessages = pgTable("direct_messages", {
  id: serial("id").primaryKey(),
  senderUserId: integer("sender_user_id").references(() => users.id).notNull(),
  recipientUserId: integer("recipient_user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  readAt: timestamp("read_at"),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: notificationTypeEnum("type").notNull(),
  postId: integer("post_id"),
  commentId: integer("comment_id"),
  actorUserId: integer("actor_user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  readAt: timestamp("read_at"),
});

export const schema = {
  authUser,
  authSession,
  authAccount,
  authVerification,
  users,
  careGivers,
  careSeekers,
  userTypeEnum,
  careTypeEnum,
  religionEnum,
  muslimSectEnum,
  careCapacityEnum,
  availabilityTypeEnum,
  careTermEnum,
  jobListings,
  reportTargetEnum,
  reportStatusEnum,
  notificationTypeEnum,
  forumCategories,
  forumPosts,
  forumComments,
  commentLikes,
  contentReports,
  directMessages,
  notifications,
  businessCategoryEnum,
  businessStatusEnum,
  businesses,
  caregiverModeEnum,
  backgroundCheckStatusEnum,
  interviewStatusEnum,
  agreementTypeEnum,
  emergencyBookingStatusEnum,
  caregiverVetting,
  agreementSignatures,
  emergencyBookings,
};

export const db = drizzle(sql, { schema });
