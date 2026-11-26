"use client";
import { EmptyState } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <EmptyState title="We hit a small roadblock" description="Please try loading this page again. Your saved sample records will remain in this browser." action={<button className="button button-primary" onClick={reset}>Try again</button>} />;
}
