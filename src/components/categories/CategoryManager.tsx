"use client";

import { useState } from "react";
import { useCategories } from "@/hook/useCategories";
import { useCurrentUser } from "@/hook/useCurrentUser";
import { useDeleteCategory } from "@/hook/useCategoryMutations";
import CategoryForm from "@/components/forms/CategoryForm";
import { useToast } from "@/components/ui";
import type { Category } from "@/api/categories";

export default function CategoryManager() {
    const { data: categories, isPending, isError, error, refetch } = useCategories();
    const { isAdmin } = useCurrentUser();
    const deleteCategory = useDeleteCategory();
    const toast = useToast();

    // null = creating a new category; a Category = editing that one
    const [editing, setEditing] = useState<Category | null>(null);

    function startEdit(category: Category) {
        setEditing(category);
    }

    function handleDelete(category: Category) {
        if (!window.confirm(`Delete category "${category.name}"?`)) return;
        deleteCategory.mutate(category.id, {
            onSuccess: () => toast(`Category "${category.name}" deleted`),
        });
    }

    if (isPending) {
        return <p className="text-zinc-500">Loading categories...</p>;
    }

    if (isError) {
        return (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                <p>{error.message}</p>
                <button type="button" onClick={() => refetch()} className="mt-2 text-sm font-medium underline">
                    Try again
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Only ADMIN can create or edit: React Hook Form + Zod (CategoryForm) */}
            {isAdmin && <CategoryForm editing={editing} onDone={() => setEditing(null)} />}

            {deleteCategory.isError && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {deleteCategory.error.message}
                </p>
            )}

            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    <tr>
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Description</th>
                        <th className="px-4 py-2">Products</th>
                        {isAdmin && <th className="px-4 py-2">Actions</th>}
                    </tr>
                    </thead>
                    <tbody>
                    {categories.map((category) => (
                        <tr key={category.id} className="border-t border-zinc-200 dark:border-zinc-800">
                            <td className="px-4 py-2 font-medium">{category.name}</td>
                            <td className="px-4 py-2 text-zinc-500">{category.description ?? "—"}</td>
                            <td className="px-4 py-2">{category._count?.products ?? 0}</td>
                            {isAdmin && (
                                <td className="space-x-3 px-4 py-2">
                                    <button type="button" onClick={() => startEdit(category)} className="text-blue-600 hover:underline">
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(category)}
                                        disabled={deleteCategory.isPending}
                                        className="text-red-600 hover:underline disabled:opacity-50"
                                    >
                                        Delete
                                    </button>
                                </td>
                            )}
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}