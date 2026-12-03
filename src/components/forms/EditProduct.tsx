"use client";

import { useParams } from "next/navigation";
import { useProduct } from "@/hook/useProductMutations";
import ProductForm from "./ProductForm";
import { Spinner } from "@/components/ui";

export default function EditProduct() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: product, isPending, isError, error } = useProduct(Number.isInteger(id) && id > 0 ? id : null);

  if (!Number.isInteger(id) || id <= 0) {
    return <p className="text-red-600">Invalid product ID.</p>;
  }
  if (isPending) {
    return <Spinner label="Loading product..." />;
  }
  if (isError) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
        {error.message}
      </p>
    );
  }
  return <ProductForm product={product} />;
}
