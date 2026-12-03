import type { AppProps } from "next/app";
import "../app/globals.css";

// Pages Router entry point: loads the global styles (Tailwind) for every page in src/pages.
export default function App({ Component, pageProps }: AppProps) {
    return <Component {...pageProps} />;
}