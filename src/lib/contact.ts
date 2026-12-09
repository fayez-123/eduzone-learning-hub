export const DEFAULT_CONTACT = {
  whatsapp: "01055686316",
  landline: "0472560067",
  facebook_url: "https://www.facebook.com/profile.php?id=61570671899232",
  instagram_url: "https://www.instagram.com/eduzone.academy/",
  tiktok_url: "https://www.tiktok.com/@eduzone.academy3?lang=ar",
};

/** Egyptian local number (01xxxxxxxxx) -> wa.me international digits (201xxxxxxxxx). */
export function toWaDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) return d.slice(2);
  if (d.startsWith("0")) return `20${d.slice(1)}`;
  return d;
}

export function waLink(phone: string, message?: string): string {
  const base = `https://wa.me/${toWaDigits(phone)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
