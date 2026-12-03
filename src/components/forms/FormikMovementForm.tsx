"use client";

import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useProducts } from "@/hook/useProducts";
import { useCreateMovement } from "@/hook/useCreateMovement";
import { Button, Card, useToast } from "@/components/ui";

// Formik + Yup (Unit 1): the movement form, written with Formik to compare it with
// React Hook Form (ProductForm and CategoryForm). See docs/ui-ux.md for the comparison.

interface Values {
  productId: string;
  type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: string;
  reason: string;
}

const validationSchema = Yup.object({
  productId: Yup.string().required("Product is required"),
  type: Yup.string().oneOf(["IN", "OUT", "ADJUSTMENT"]).required(),
  quantity: Yup.number()
    .typeError("Quantity must be a number")
    .integer("Quantity must be an integer")
    .min(0, "Quantity cannot be negative")
    .required("Quantity is required")
    .when("type", {
      is: (type: string) => type !== "ADJUSTMENT",
      then: (schema) => schema.moreThan(0, "Quantity must be greater than 0 for IN and OUT movements"),
    }),
  reason: Yup.string().max(300, "Reason must be at most 300 characters"),
});

const controlClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50";

function FieldError({ name }: { name: keyof Values }) {
  return <ErrorMessage name={name}>{(msg) => <p id={`fm-${name}-error`} role="alert" className="text-xs text-red-600 dark:text-red-400">{msg}</p>}</ErrorMessage>;
}

export default function FormikMovementForm() {
  const { data: products, isPending: loadingProducts } = useProducts({ limit: 50 });
  const createMovement = useCreateMovement();
  const toast = useToast();

  return (
    <Card title="Register movement (Formik + Yup)">
      <Formik<Values>
        initialValues={{ productId: "", type: "IN", quantity: "1", reason: "" }}
        validationSchema={validationSchema}
        onSubmit={async (values, { resetForm, setStatus }) => {
          setStatus(undefined);
          try {
            const movement = await createMovement.mutateAsync({
              productId: Number(values.productId),
              type: values.type,
              quantity: Number(values.quantity),
              reason: values.reason.trim() || undefined,
            });
            toast(`${values.type} registered: ${movement.product.name} now has ${movement.product.stock} units`);
            resetForm();
          } catch (error) {
            setStatus(error instanceof Error ? error.message : "Unexpected error");
          }
        }}
      >
        {({ isSubmitting, status, errors, touched }) => (
          <Form noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="fm-productId" className="block text-sm font-medium">Product</label>
                <Field
                  as="select"
                  id="fm-productId"
                  name="productId"
                  disabled={loadingProducts}
                  aria-invalid={touched.productId && errors.productId ? true : undefined}
                  aria-describedby="fm-productId-error"
                  className={controlClass}
                >
                  <option value="">{loadingProducts ? "Loading..." : "Select a product"}</option>
                  {products?.data.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (stock {p.stock})
                    </option>
                  ))}
                </Field>
                <FieldError name="productId" />
              </div>

              <div className="space-y-1">
                <label htmlFor="fm-type" className="block text-sm font-medium">Type</label>
                <Field as="select" id="fm-type" name="type" className={controlClass}>
                  <option value="IN">IN (add stock)</option>
                  <option value="OUT">OUT (remove stock)</option>
                  <option value="ADJUSTMENT">ADJUSTMENT (set exact stock)</option>
                </Field>
              </div>

              <div className="space-y-1">
                <label htmlFor="fm-quantity" className="block text-sm font-medium">Quantity</label>
                <Field
                  id="fm-quantity"
                  name="quantity"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  aria-invalid={touched.quantity && errors.quantity ? true : undefined}
                  aria-describedby="fm-quantity-error"
                  className={controlClass}
                />
                <FieldError name="quantity" />
              </div>

              <div className="space-y-1">
                <label htmlFor="fm-reason" className="block text-sm font-medium">Reason (optional)</label>
                <Field id="fm-reason" name="reason" className={controlClass} />
                <FieldError name="reason" />
              </div>
            </div>

            {status && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
                {status}
              </p>
            )}

            <Button type="submit" loading={isSubmitting}>
              Register movement
            </Button>
          </Form>
        )}
      </Formik>
    </Card>
  );
}
