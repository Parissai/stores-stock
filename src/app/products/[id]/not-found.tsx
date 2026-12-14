import Link from "next/link";

export default function ProductNotFound() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Product not found</h1>
      <p className="text-neutral-500">It may not exist, or the link may be wrong.</p>
      <Link href="/" className="inline-block text-blue-700 hover:underline dark:text-blue-400">
        ← Back to all products
      </Link>
    </main>
  );
}
