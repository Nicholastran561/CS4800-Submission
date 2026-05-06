import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center gap-3 text-center px-4 py-20">
      <h2 className="text-2xl font-semibold">Server not found</h2>
      <p className="text-muted-foreground">
        This server doesn&apos;t exist or may have been removed.
      </p>
      <Link
        href="/"
        className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground transition-colors"
      >
        Browse servers
      </Link>
    </main>
  );
}
