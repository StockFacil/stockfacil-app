# UI/UX, Forms, Library Demos and AI-Assisted Interface (Units 1 and 5)

## 1. Design System

Reusable components live in `src/components/ui/` and are exported from `src/components/ui/index.ts`. The catalog page `/design-system` (`src/storybook/DesignSystemCatalog.tsx`) renders every component with its variants and states, as a lightweight alternative to Storybook.

| Component | Variants / states | Accessibility |
| --- | --- | --- |
| `Button` | primary, secondary, danger, ghost; sm, md; disabled; loading (spinner) | Visible focus ring, `aria-busy` while loading |
| `Input`, `Select`, `Textarea` (`Field.tsx`) | normal, hint, error | Always a `<label>`; `aria-invalid` and `aria-describedby` link the error or hint |
| `Card` | with or without title and actions | Semantic `<section>` and heading |
| `Badge` | neutral, success, warning, danger, info | Text, not only color, carries the meaning |
| `Spinner` | sm, md, with label | `role="status"` when labeled; respects reduced motion |
| `Toast` (`ToastProvider`, `useToast`) | success, error, info; auto-dismiss after 4 s | `aria-live="polite"`; errors use `role="alert"` |

**Design tokens** (`src/app/globals.css`, Tailwind 4 `@theme`): brand color scale `brand-50` to `brand-950`, background and foreground variables for light and dark mode, the Geist font, and the `toast-in` animation.

## 2. Responsive, mobile-first layout and dark mode

- **Mobile-first header** (`src/components/AppHeader.tsx`): below the `md` breakpoint the navigation collapses into a hamburger menu (`src/components/layout/MobileNav.tsx`) with `aria-expanded`, `aria-controls`, closing on Escape and after navigating. From `md` up the links are shown inline. The user name hides on very small screens.
- **Tables** scroll horizontally on small screens (`overflow-x-auto`), and forms switch from one to two columns at `sm`/`md`.
- **Dark mode with persistence**: `next-themes` (`src/config/ThemeProvider.tsx`) adds the `dark` class to `<html>` and stores the choice in `localStorage`; the default follows the operating system. Tailwind uses that class through `@custom-variant dark (&:where(.dark, .dark *))`. The toggle (`src/components/layout/ThemeToggle.tsx`) is in the private and public headers. `suppressHydrationWarning` on `<html>` avoids the hydration warning caused by the class added before React loads.

## 3. Forms: React Hook Form vs Formik

| Form | Library | Validation | Location |
| --- | --- | --- | --- |
| Product (create and edit) | React Hook Form | Zod `productSchema` via `zodResolver` | `src/components/forms/ProductForm.tsx`, pages `/products/new` and `/products/[id]/edit` |
| Category (create and edit) | React Hook Form | Zod `categorySchema` via `zodResolver` | `src/components/forms/CategoryForm.tsx`, used in `/categories` |
| Stock movement | Formik | Yup schema | `src/components/forms/FormikMovementForm.tsx`, page `/demo/formik` |

All forms show the error under each field, disable the submit button while saving, show the API error (for example a duplicated SKU) and confirm success with a toast.

**Practical comparison**

| Aspect | React Hook Form | Formik |
| --- | --- | --- |
| State model | Uncontrolled inputs registered with `register()`; values read on submit | Every value in React state through `<Field>` |
| Re-renders | Only when errors or form state change | The form re-renders on every keystroke |
| Validation | `zodResolver`: reuses the same Zod schemas as the API, so browser and server rules are identical | Yup schema written separately; rules must be kept in sync with the API by hand |
| Code | Less boilerplate; integrates with custom components through `forwardRef` | `<Formik>`, `<Form>`, `<Field>` and `<ErrorMessage>` render-prop structure |
| TypeScript | Input and output types inferred from the Zod schema | Values typed by hand |
| Conclusion | Chosen for the application forms: better performance and a single source of validation rules | Kept as a comparison module; still a good option for teams that already use Yup |

## 4. Chakra UI and Material UI demos

Both libraries solve the same need as Tailwind + the Design System, so they are isolated in comparative pages under `/demo` instead of being mixed into the product. Each provider wraps only its page, because their global styles would conflict with Tailwind.

| | Chakra UI (`/demo/chakra`) | Material UI (`/demo/mui`) |
| --- | --- | --- |
| What it shows | Dashboard data with `Card`, `SimpleGrid`, `Badge`, `Progress`, `Alert`, `Spinner` | Product list with `TextField` search, `Table`, `Chip`, `Dialog`, `Alert` |
| Customization | `defaultSystem` theme; style props (`colorPalette`, `gap`, responsive `columns`) | `createTheme`: StockFacil brand color, 10 px radius, Geist font, no uppercase buttons, bold table headers, light/dark mode following the app's toggle |
| Evaluation | Very fast to compose layouts with style props; v3 compound components (`Card.Root`, `Alert.Root`) need learning; global reset conflicts with Tailwind | Complete, polished component set and powerful theming; heavier bundle and an opinionated Material look that takes work to adapt to the app's style |
| Conclusion | Both are productive, but Tailwind + our own components keep the bundle smaller and the style consistent, so the product uses the Design System and the libraries stay as demos |

## 5. Accessibility and microinteractions

- Labels on every field, `aria-invalid` and `aria-describedby` for errors, `role="alert"` on error messages, `aria-live` regions for toasts and real-time alerts.
- Keyboard: every action is a real `<button>` or `<a>`; visible focus rings; the mobile menu closes with Escape.
- Contrast: zinc text on white/black backgrounds and brand-600/700 for actions; dark mode keeps readable contrast.
- Microinteractions: loading spinners on buttons, toasts after saving or deleting, confirmation before deleting, live-update indicator on the dashboard, animations disabled when the user prefers reduced motion.

## 6. AI-assisted interface (prototype)

**What it does:** in the product form, the **"Generate description"** button suggests a description from the product name and category (`src/modules/ai/describeProduct.ts`). The suggestion is written into the description field, stays editable and is never saved automatically.

**How it works:** a rule-based generator running in the browser recognizes sizes (`500 ml`, `1 L`, `150 g`, `x2`), keywords (water, juice, milk, bleach, ...) and the category, and combines templates. It returns a confidence value; when it recognizes little, the toast asks the user to review the text.

**Limitations:**

- It is not a language model: it does not understand the product and only knows a fixed list of keywords and four categories.
- Unknown products get a generic sentence that the user must edit.
- English only; it never verifies facts (brand, ingredients, warnings).
- Advantages of this approach for the prototype: no API key, no cost, works offline and sends no data outside the app.

**How it would evolve:** a server route calling a language model with the key in `.env`, the same "suggest, then review" flow, rate limiting and a note that the text was AI-generated.

## 7. Tests

| Case | Expected result |
| --- | --- |
| Submit the product form empty | An error under SKU, Name, Category and Price |
| Price `-5` | "Price must be greater than 0" |
| Create a product with an existing SKU | API message "A product with this SKU already exists" below the form |
| Create and edit a product as ADMIN | Toast and redirect to `/products`; changes visible in the list |
| Category with an existing name | API message below the form |
| Formik form: OUT with quantity 0 | "Quantity must be greater than 0 for IN and OUT movements" |
| Formik form: valid IN | Toast with the new stock |
| Toggle dark mode and reload | The chosen theme persists |
| Window narrower than 768 px | Hamburger menu; tables scroll horizontally |
| Navigate with Tab only | Every link, button and field reachable with visible focus |
| "Generate description" with name "Whole milk 1 L" and category Dairy | Description mentions milk, 1 L and refrigeration |
| `/demo/chakra` and `/demo/mui` | Pages render with live data; MUI follows the dark mode |
