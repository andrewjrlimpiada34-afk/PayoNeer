import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LiveBookings, type BookingWorkspace } from "@/features/consultations/live-bookings";
import { Dashboard } from "@/features/workspace/dashboard";
import { createDemoState } from "@/lib/demo-data";
import { defaultSlides } from "@/lib/carousel";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/demo-provider", () => ({
  useDemo: () => ({ ready: true, state: createDemoState("Test account"), toggleTask: vi.fn() }),
}));
vi.mock("@/components/appearance-provider", () => ({
  useAppearance: () => ({ slides: defaultSlides }), useMediaSource: (image: string) => image,
}));

const slot = { id: "available", starts_at: "2099-01-01T01:00:00Z", faculty_id: "f1", faculty_name: "Faculty One" };
const data: BookingWorkspace = {
  slots: [slot], requests: [{ ...slot, id: "request", topic: "Design review", concern: "Discuss our prototype.",
    student_name: "Student One", status: "Pending" }],
};
const render = (accountId: string, canTeach: boolean, canStudy: boolean) => renderToStaticMarkup(
  createElement(LiveBookings, { data, accountId, canTeach, canStudy }),
);

describe("consultation workspace", () => {
  it("shows students the request form and their faculty decision", () => {
    const html = render("s1", false, true);
    expect(html).toContain("Send request");
    expect(html).toContain("Pending");
    expect(html).not.toContain("Publish slot");
    expect(html).not.toContain('name="decision"');
  });
  it("shows the owning faculty member the publishing and decision controls", () => {
    const html = render("f1", true, false);
    expect(html).toContain("Publish slot");
    expect(html).toContain("Student One");
    expect(html).toContain('value="Approved"');
    expect(html).toContain('value="Declined"');
    expect(html).not.toContain("Send request");
  });
  it("renders one dashboard carousel before the mobile categories", () => {
    const html = renderToStaticMarkup(createElement(Dashboard));
    expect(html.match(/aria-roledescription="carousel"/g)).toHaveLength(1);
    expect(html.indexOf('aria-roledescription="carousel"')).toBeLessThan(html.indexOf('id="mobile-categories-heading"'));
  });
});
