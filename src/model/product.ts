import { z } from "zod";

export const productSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required").max(30, "SKU must be at most 30 characters"),
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be at most 100 characters"),
  description: z.string().trim().max(500, "Description must be at most 500 characters").optional(),
  price: z.coerce.number().positive("Price must be greater than 0"),
  stock: z.coerce.number().int("Stock must be an integer").min(0, "Stock cannot be negative").default(0),
  minStock: z.coerce.number().int("Minimum stock must be an integer").min(0, "Minimum stock cannot be negative").default(5),
  categoryId: z.coerce.number().int().positive("Category is required"),
});

export type ProductInput = z.infer<typeof productSchema>;
