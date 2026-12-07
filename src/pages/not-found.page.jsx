import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="flex flex-1 min-h-[calc(100dvh-7.9rem)] flex-col items-center justify-center text-center px-4 space-y-4">
      <span className="text-xs font-mono uppercase tracking-widest text-amber-600 font-semibold">
        404 — Page Not Found
      </span>
      <h1 className="font-display text-4xl md:text-5xl font-bold">
        We Couldn&apos;t Find That Destination
      </h1>
      <p className="text-neutral-600 max-w-md text-sm md:text-base">
        The page you requested may have moved. Explore our curated hotel
        collection or return home.
      </p>
      <div className="flex gap-3 pt-2">
        <Button
          asChild
          className="bg-neutral-950 text-white hover:bg-neutral-800"
        >
          <Link to="/">Back to Home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/hotels">Explore Hotels</Link>
        </Button>
      </div>
    </main>
  );
}
