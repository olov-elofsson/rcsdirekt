import { createFileRoute } from "@tanstack/react-router";

import { FAQ } from "@/data/faq";
import { jsonLd, pageHead } from "@/lib/page-head";
import { FaqPage } from "@/pages/FaqPage";

export const Route = createFileRoute("/vanliga-fragor")({
  head: () => {
    const head = pageHead({ title: "Vanliga frågor om RCS | rcsdirekt.se", description: "Korta svar om RCS för företag: vad det kostar, iPhone och operatörer, avsändare, samtycke, mottagarlistor, mått och mätning.", svPath: "/vanliga-fragor", crumb: "Vanliga frågor" });
    return {
      ...head,
      scripts: [
        ...head.scripts,
        // Google no longer shows FAQ rich results for most sites, but the markup still describes the page.
        jsonLd({
          "@type": "FAQPage",
          mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
        }),
      ],
    };
  },
  component: FaqPage,
});
