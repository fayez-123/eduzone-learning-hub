import { supabase } from "@/integrations/supabase/client";

/** Supabase storage bucket that holds every uploaded image (see drizzle/migrations/0001_media_policies.sql). */
export const MEDIA_BUCKET = "media";

/**
 * Upload an image to the media bucket and return its public URL.
 * The bucket policies only allow admins to write, so this must run for an admin session.
 */
export async function uploadImage(file: File, folder = "uploads"): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Only image files are supported");
  const rawExt = file.name.split(".").pop() ?? "jpg";
  const ext = rawExt.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw error;
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
