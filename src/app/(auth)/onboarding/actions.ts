"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/forms/form-state";
import { CLASS_LEVELS, NIGERIAN_STATES } from "@/lib/exams";
import { waitText } from "@/lib/rate-limit";
import { requestOrigin } from "@/lib/request";
import { normalizeNigerianPhone } from "@/lib/validation";
import {
  getSignupState,
  isStaff,
  needsGuardian,
  nextStepPath,
  requireUser,
  saveProfile,
  startGuardianConsent,
} from "@/lib/auth/users";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function saveProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (isStaff(user)) redirect(nextStepPath(user));

  const values = {
    name: text(formData, "name"),
    phone: text(formData, "phone"),
    classLevel: text(formData, "classLevel"),
    state: text(formData, "state"),
    school: text(formData, "school"),
    age: text(formData, "age"),
  };
  const errors: Record<string, string> = {};

  if (values.name.length < 2 || !values.name.includes(" ")) {
    errors.name = "Enter your first name and surname.";
  } else if (values.name.length > 80) {
    errors.name = "That name is too long.";
  }
  const phone = values.phone ? normalizeNigerianPhone(values.phone) : undefined;
  if (values.phone && !phone) errors.phone = "Enter a Nigerian mobile number, like 803 123 4567.";
  if (!(CLASS_LEVELS as readonly string[]).includes(values.classLevel)) {
    errors.classLevel = "Choose your class or level.";
  }
  if (!(NIGERIAN_STATES as readonly string[]).includes(values.state)) {
    errors.state = "Choose your state.";
  }
  if (values.school.length > 120) errors.school = "That school name is too long.";
  const age = Number(values.age);
  if (!/^\d{1,2}$/.test(values.age) || age < 10) {
    errors.age = "Enter your age in years, like 17.";
  }

  if (Object.keys(errors).length) {
    return { fieldErrors: errors, values, error: "Please fix the highlighted fields." };
  }

  await saveProfile(user.id, {
    name: values.name.replace(/\s+/g, " "),
    phone: phone ?? undefined,
    classLevel: values.classLevel,
    state: values.state,
    school: values.school || undefined,
    age,
  });
  redirect(nextStepPath(await getSignupState(user.id)));
}

export async function sendGuardianLinkAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!user.profile || !needsGuardian(user)) redirect(nextStepPath(user));

  const raw = text(formData, "guardianPhone");
  const phone = normalizeNigerianPhone(raw);
  if (!phone) {
    return {
      fieldErrors: { guardianPhone: "Enter a Nigerian mobile number, like 802 555 0147." },
      values: { guardianPhone: raw },
    };
  }
  if (phone === user.profile.phone) {
    return {
      fieldErrors: { guardianPhone: "This is your own number. Enter your parent or guardian's number." },
      values: { guardianPhone: raw },
    };
  }

  const result = await startGuardianConsent(user.id, phone, await requestOrigin());
  if (!result.ok) {
    const error =
      result.reason === "unavailable"
        ? "We cannot send text messages just now. Please try again later."
        : result.reason === "limited"
          ? `You have sent the most links allowed today. Try again in ${waitText(result.retryInSeconds)}.`
          : `We just sent a link to this number. You can send it again in ${waitText(result.retryInSeconds)}.`;
    return { error, values: { guardianPhone: raw } };
  }
  redirect("/onboarding/guardian");
}

export async function resendGuardianLinkAction(): Promise<FormState> {
  const user = await requireUser();
  if (!user.guardian) redirect("/onboarding/guardian");
  const result = await startGuardianConsent(user.id, user.guardian.phone, await requestOrigin());
  if (!result.ok) {
    if (result.reason === "unavailable") return { error: "We cannot send text messages just now. Please try again later." };
    return { error: `Please wait ${waitText(result.retryInSeconds)} before sending again.` };
  }
  return { notice: "New link sent. The old link no longer works." };
}
