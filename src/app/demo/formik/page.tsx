import FormikMovementForm from "@/components/forms/FormikMovementForm";

export default function FormikDemoPage() {
    return (
        <>
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Formik vs React Hook Form</h1>
            <p className="max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
                The same kind of form built with Formik + Yup. The product and category forms use React Hook Form + Zod.
                Formik keeps every value in React state (each keystroke re-renders the form), while React Hook Form keeps
                uncontrolled inputs and only re-renders the fields whose errors change.
            </p>
            <FormikMovementForm />
        </>
    );
}
