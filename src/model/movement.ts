import { z } from "zod";

export const movementTypes = ["IN", "OUT", "ADJUSTMENT"] as const;

export const movementSchema = z
  .object({
    productId: z.coerce.number().int().positive("Product is required"),
    type: z.enum(movementTypes, {
      message: "Movement type must be IN, OUT, or ADJUSTMENT",
    }),
    quantity: z.coerce.number().int("Quantity must be an integer").min(0, "Quantity cannot be negative"),
    reason: z.string().trim().max(300, "Reason must be at most 300 characters").optional(),
  })
  .refine((data) => data.type === "ADJUSTMENT" || data.quantity > 0, {
    message: "Quantity must be greater than 0 for IN and OUT movements",
    path: ["quantity"],
  });

export type MovementInput = z.infer<typeof movementSchema>;
