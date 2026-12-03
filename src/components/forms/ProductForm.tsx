"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { productSchema } from "@/model/product";
import type { Product } from "@/api/products";
import { useCategories } from "@/hook/useCategories";
import { useCreateProduct, useUpdateProduct } from "@/hook/useProductMutations";
import { describeProduct } from "@/modules/ai/describeProduct";
import { Button, Card, Input, Select, Textarea, useToast } from "@/components/ui";

type FormInput = z.input<typeof productSchema>;
type FormOutput = z.output<typeof productSchema>;

// React Hook Form #1 (Unit 1): create and edit products.
// Validation uses the same Zod schema as the API (src/model/product.ts), so the
// browser and the server apply exactly the same rules.
export default function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const toast = useToast();
  const { data: categories, isPending: loadingCategories } = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const mutation = product ? updateProduct : createProduct;

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(productSchema),
    defaultValues: { sku: "", name: "", description: "", price: "", stock: 0, minStock: 5, categoryId: "" },
  });

  // When editing, load the product into the form.
  useEffect(() => {
    if (product) {
      reset({
        sku: product.sku,
        name: product.name,
        description: product.description ?? "",
        price: product.price,
        stock: product.stock,
        minStock: product.minStock,
        categoryId: product.categoryId,
      });
    }
  }, [product, reset]);

  async function onSubmit(values: FormOutput) {
    const input = { ...values, description: values.description || undefined };
    try {
      if (product) {
        await updateProduct.mutateAsync({ id: product.id, input });
        toast(`Product "${values.name}" updated`);
      } else {
        await createProduct.mutateAsync(input);
        toast(`Product "${values.name}" created`);
      }
      router.push("/products");
    } catch {
      // The API error is shown below the form (mutation.error).
    }
  }

  // AI-assisted description (rule-based prototype, see src/modules/ai/describeProduct.ts)
  function generateDescription() {
    const categoryId = Number(getValues("categoryId"));
    const categoryName = categories?.find((c) => c.id === categoryId)?.name;
    const suggestion = describeProduct(String(getValues("name") ?? ""), categoryName);
    setValue("description", suggestion.text, { shouldDirty: true, shouldValidate: true });
    toast(
      suggestion.confidence < 0.5
        ? "Description suggested with low confidence: please review it."
        : "Description suggested: review it before saving.",
      "info",
    );
  }

  return (
    <Card title={product ? `Edit "${product.name}"` : "New product"}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="SKU" placeholder="BEV-010" autoComplete="off" error={errors.sku?.message} {...register("sku")} />
          <Input label="Name" placeholder="Sparkling water 500 ml" error={errors.name?.message} {...register("name")} />
          <Select
            label="Category"
            error={errors.categoryId?.message}
            disabled={loadingCategories}
            {...register("categoryId")}
          >
            <option value="">{loadingCategories ? "Loading..." : "Select a category"}</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input label="Price (USD)" type="number" step="0.01" min="0" inputMode="decimal" error={errors.price?.message} {...register("price")} />
          <Input label="Stock" type="number" min="0" inputMode="numeric" error={errors.stock?.message} {...register("stock")} />
          <Input
            label="Minimum stock"
            type="number"
            min="0"
            inputMode="numeric"
            hint="A low stock alert is shown below this number"
            error={errors.minStock?.message}
            {...register("minStock")}
          />
        </div>

        <div className="space-y-2">
          <Textarea label="Description (optional)" error={errors.description?.message} {...register("description")} />
          <Button variant="secondary" size="sm" onClick={generateDescription}>
            ✨ Generate description
          </Button>
          <p className="text-xs text-zinc-500">
            AI-assisted suggestion generated in the browser from the name and category. Always review it before saving.
          </p>
        </div>

        {mutation.isError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            {mutation.error.message}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={isSubmitting} disabled={product ? !isDirty : false}>
            {product ? "Save changes" : "Create product"}
          </Button>
          <Button variant="secondary" onClick={() => router.push("/products")}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
