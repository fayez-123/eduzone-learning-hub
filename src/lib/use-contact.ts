import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "./queries";
import { DEFAULT_CONTACT } from "./contact";

export function useContact() {
  const { data } = useQuery(settingsQuery);
  return {
    whatsapp: data?.whatsapp || DEFAULT_CONTACT.whatsapp,
    landline: data?.landline || DEFAULT_CONTACT.landline,
    facebook_url: data?.facebook_url || DEFAULT_CONTACT.facebook_url,
    instagram_url: data?.instagram_url || DEFAULT_CONTACT.instagram_url,
    tiktok_url: data?.tiktok_url || DEFAULT_CONTACT.tiktok_url,
    email: data?.email || "",
    settings: data,
  };
}
