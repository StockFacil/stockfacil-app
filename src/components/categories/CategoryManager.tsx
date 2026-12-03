"use client";

import { useState, type FormEvent } from "react";
import { useCategories } from "@/hook/useCategories";
import { useCurrentUser } from "@/hook/useCurrentUser";
import { useCreateCategory, useUpdateCategory, useDeleteCategory } from "@/hook/useCategoryMutations";
import type { Category } from "@/api/categories";

const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export default function CategoryManager() {
    const { data: categories, isPending, isError, error, refetch } = useCategories();
    const { isAdmin } = useCurrentUser();
    const createCategory = useCreateCategory();
    const updateCategory = useUpdateCategory();
    const deleteCategory = useDeleteCategory();

    // null = creating a new category; a Category = editing that one
    const [editing, setEditing] = useState<Category | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const saving = createCategory.isPending || updateCategory.isPending;
    const formError = createCategory.error ?? updateCategory.error;

    function resetForm() {
        setEditing(null);
        setName("");
        setDescription("");
    }

    function startEdit(category: Category) {
        setEditing(category);
        setName(category.name);
        setDescription(category.description ?? "");
        createCategory.reset();
        updateCategory.reset();
    }

    function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const input = { name: name.trim(), description: description.trim() || undefined };
        if (editing) {
            updateCategory.mutate({ id: editing.id, input }, { onSuccess: resetForm });
        } else {
            createCategory.mutate(input, { onSuccess: resetForm });
        }
    }

    function handleDelete(category: Category) {
        if (!window.confirm(`Delete category "${category.name}"?`)) return;
        deleteCategory.mutate(category.id);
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
            {/* Only ADMIN can create or edit (Juan may replace this with his form component) */}
            {isAdmin && (
                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                        {editing ? `Edit "${editing.name}"` : "New category"}
                    </h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        <label className="space-y-1 text-sm">
                            <span>Name</span>
                            <input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                        </label>
                        <label className="space-y-1 text-sm">
                            <span>Description (optional)</span>
                            <input
                                maxLength={300}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className={inputClass}
                            />
                        </label>
                    </div>

                    {formError && (
                        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{formError.message}</p>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-50 dark:text-zinc-900"
                        >
                            {saving ? "Saving..." : editing ? "Save changes" : "Create category"}
                        </button>
                        {editing && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            )}

            {deleteCategory.isError && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {deleteCategory.error.message}
                </p>
            )}

            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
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