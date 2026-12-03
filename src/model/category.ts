import { z } from "zod";

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80, "Name must be at most 80 characters"),
  description: z.string().trim().max(300, "Description must be at most 300 characters").optional(),
});

export type CategoryInput = z.infer<typeof categorySchema>;
