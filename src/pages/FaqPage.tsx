import { ArrowRight } from "lucide-react";

import { PageHeading } from "@/components/PageHeading";
import { SiteFooter, SiteHeader } from "@/components/SiteLayout";
import { FAQ } from "@/data/faq";

/** /vanliga-fragor: every question with a short answer and the article that goes deeper. */
export function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main id="innehall" tabIndex={-1} className="flex-1 outline-none">
        <PageHeading title="Vanliga frågor om RCS" description={<p>Korta svar, och en artikel för den som vill veta mer.</p>} />
        <section className="px-5 pb-16 sm:pb-24 lg:px-8">
          <dl className="mx-auto max-w-3xl divide-y divide-border border-y border-border">
            {FAQ.map((item) => (
              <div key={item.question} className="py-6 sm:py-7">
                <dt className="text-lg font-extrabold leading-snug text-balance sm:text-xl">{item.question}</dt>
                <dd className="mt-2 text-base leading-relaxed text-pretty text-muted-foreground">
                  {item.answer}
                  <span className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
                    {item.links.map(([href, label]) => (
                      <a key={href} href={href} className="group inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-logo-blue">
                        {label}
                        <ArrowRight aria-hidden className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                      </a>
                    ))}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
