import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";
import { OnboardingPage } from "@/pages/OnboardingPage";

// The start-up guide for new customers. It is linked from the sign-up confirmation, not meant to be
// found in search, so it is noindex and left out of the sitemap.
export const Route = createFileRoute("/uppstart")({
  head: () => {
    const head = pageHead({ title: "Kom igång med RCS | rcsdirekt.se", description: "Uppstartsguiden för nya kunder: agent, mottagarlista, första kampanjen och avtal.", svPath: "/uppstart", crumb: "Kom igång" });
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: OnboardingPage,
});
