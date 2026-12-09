import { z } from "zod";
export const courseSearchSchema = z.object({
  level: z.string().optional(),
  aud: z.string().optional(),
  q: z.string().optional(),
});
export type CourseSearch = z.infer<typeof courseSearchSchema>;
