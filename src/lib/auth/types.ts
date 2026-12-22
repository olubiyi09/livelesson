import type { Role } from "./roles";

export type Profile = {
  name: string;
  /** E.164, e.g. +2348031234567. Optional: used only for WhatsApp support. */
  phone?: string;
  /** Age in years when the profile was saved. Under 18 needs a parent or guardian's consent. */
  age: number;
  classLevel: string;
  state: string;
  school?: string;
};

export type Guardian = {
  phone: string;
  /** Hash of the consent link token: the `_id` in `guardian_consents`. */
  consentKey: string;
  status: "pending" | "given";
  givenAt?: Date;
};

/** Where someone is in sign-up. Enough to work out their next step. */
export type SignupState = {
  role: Role;
  /** Staff with a temporary password must choose their own first. */
  mustChangePassword?: boolean;
  profile?: Profile;
  guardian?: Guardian;
};

/** The signed-in user: Better Auth account details plus LiveLesson sign-up details. */
export type User = SignupState & {
  id: string;
  email: string;
  /** From Google, or empty for email sign-ups until the profile is filled in. */
  name: string;
  image?: string | null;
};
