import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
  title: "Page not found - TTWrapped",
};

export default function Not_Found() {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="container mx-auto flex max-w-lg grow flex-col items-center justify-center px-4 py-16 text-center">
        <p className="mb-2 text-sm font-medium text-gray-500">404</p>
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Page not found</h1>
        <p className="mb-8 text-gray-600">This page doesn&apos;t exist. Your Wrapped starts on the home page.</p>
        <Link
          href="/"
          className="rounded-lg bg-black px-6 py-3 font-medium text-white transition-colors hover:bg-black/80"
        >
          Go to the home page
        </Link>
      </div>
      <Footer />
    </main>
  );
}
