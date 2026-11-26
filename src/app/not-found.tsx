import Link from "next/link";
import { EmptyState } from "@/components/ui";
export default function NotFound() {
  return <EmptyState title="A little off the path" description="This page is not in your workspace. Let’s get you back on track." action={<Link className="button button-primary" href="/">Back to overview</Link>} />;
}
