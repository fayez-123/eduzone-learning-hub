import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type Course = Database["public"]["Tables"]["courses"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Offer = Database["public"]["Tables"]["offers"]["Row"];
export type Testimonial = Database["public"]["Tables"]["testimonials"]["Row"];
export type Settings = Database["public"]["Tables"]["academy_settings"]["Row"];
export type Booking = Database["public"]["Tables"]["bookings"]["Row"];
export type CourseWithCat = Course & { categories: Pick<Category, "slug" | "name_ar" | "name_en"> | null };
export type OfferWithCourse = Offer & { courses: Pick<Course, "slug" | "title_ar" | "title_en"> | null };

const today = () => new Date().toISOString().slice(0, 10);

export function isOfferLive(o: Offer): boolean {
  const d = today();
  return o.is_active && (!o.start_date || o.start_date <= d) && (!o.end_date || o.end_date >= d);
}

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("academy_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () => {
    const { data, error } = await supabase.from("categories").select("*").order("sort_order");
    if (error) throw error;
    return data;
  },
});

export const coursesQuery = queryOptions({
  queryKey: ["courses", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("*, categories(slug,name_ar,name_en)")
      .eq("is_active", true)
      .order("sort_order");
    if (error) throw error;
    return data as CourseWithCat[];
  },
});

export const courseQuery = (slug: string) =>
  queryOptions({
    queryKey: ["course", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*, categories(slug,name_ar,name_en)")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data as CourseWithCat | null;
    },
  });

/** Every course, active or not — for the admin dashboard only. */
export const adminCoursesQuery = queryOptions({
  queryKey: ["courses", "admin"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("*, categories(slug,name_ar,name_en)")
      .order("sort_order");
    if (error) throw error;
    return data as CourseWithCat[];
  },
});

export const offersQuery = queryOptions({
  queryKey: ["offers", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("offers")
      .select("*, courses(slug,title_ar,title_en)")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data as OfferWithCourse[]).filter(isOfferLive);
  },
});

export const testimonialsQuery = queryOptions({
  queryKey: ["testimonials", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("testimonials")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export function formatPrice(v: number | null, egp: string): string | null {
  if (v == null) return null;
  return `${Number(v).toLocaleString()} ${egp}`;
}
