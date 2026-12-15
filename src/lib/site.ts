/**
 * Site-wide settings.
 *
 * NEXT_PUBLIC_WHATSAPP_NUMBER: the support number in international format with
 * no "+" or spaces, e.g. 2348031234567. Until it is set, WhatsApp buttons open
 * the Help page instead.
 */
const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");

export const WHATSAPP_SUPPORT_URL = whatsappNumber
  ? `https://wa.me/${whatsappNumber}`
  : "/help#whatsapp";

export const hasWhatsAppNumber = Boolean(whatsappNumber);

/** NEXT_PUBLIC_CATCHUP_URL: the CatchUp Edu website, where students practise past questions. */
const catchupUrl = process.env.NEXT_PUBLIC_CATCHUP_URL?.trim();
export const CATCHUP_URL = catchupUrl && /^https?:\/\//.test(catchupUrl) ? catchupUrl : null;
