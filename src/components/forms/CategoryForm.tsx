"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { categorySchema } from "@/model/category";
import type { Category } from "@/api/categories";
import { useCreateCategory, useUpdateCategory } from "@/hook/useCategoryMutations";
import { Button, Card, Input, useToast } from "@/components/ui";

type FormInput = z.input<typeof categorySchema>;
type FormOutput = z.output<typeof categorySchema>;

// React Hook Form #2 (Unit 1): create and edit categories, validated with the API's Zod schema.
export default function CategoryForm({ editing, onDone }: { editing: Category | null; onDone: () => void }) {
  const toast = useToast();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const mutation = editing ? updateCategory : createCategory;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  useEffect(() => {
    reset({ name: editing?.name ?? "", description: editing?.description ?? "" });
    createCategory.reset();
    updateCategory.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, reset]);

  async function onSubmit(values: FormOutput) {
    const input = { name: values.name, description: values.description || undefined };
    try {
      if (editing) {
        await updateCategory.mutateAsync({ id: editing.id, input });
        toast(`Category "${values.name}" updated`);
      } else {
        await createCategory.mutateAsync(input);
        toast(`Category "${values.name}" created`);
      }
      reset({ name: "", description: "" });
      onDone();
    } catch {
      // The API error (for example a duplicated name) is shown below.
    }
  }

  return (
    <Card title={editing ? `Edit "${editing.name}"` : "New category"}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Name" error={errors.name?.message} {...register("name")} />
          <Input label="Description (optional)" error={errors.description?.message} {...register("description")} />
        </div>

        {mutation.isError && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            {mutation.error.message}
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" loading={isSubmitting}>
            {editing ? "Save changes" : "Create category"}
          </Button>
          {editing && (
            <Button variant="secondary" onClick={onDone}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}
