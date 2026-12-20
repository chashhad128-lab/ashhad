import Link from "next/link";
import type { Metadata } from "next";
import Reveal from "@/components/Reveal";
import TestimonialCard from "@/components/TestimonialCard";
import { CtaBand, Ornament, PageHero, SectionHead } from "@/components/ui";
import { ArrowRight, Quote } from "@/components/Icons";
import { testimonials } from "@/lib/site";

export const metadata: Metadata = {
  title: "Student Testimonials",
  description:
    "Read what parents and students say about learning Qur'an online with Al-Ashhad International Taleem-ul-Quran Academy — Tajweed, Hifz, kids classes and sisters-only classes.",
};

export default function TestimonialsPage() {
  return (
    <>
      <PageHero
        breadcrumb="Testimonials"
        eyebrow="Student testimonials"
        artTone="ink"
        title={
          <>
            The proof is in the
            <br />
            <em className="italic text-brass-600">progress</em>
          </>
        }
        description="One consistent story: a patient teacher makes all the difference. Here is what parents and students say in their own words."
      >
        <Link href="/free-trial" className="btn btn-primary">
          Start your own journey
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/contact" className="btn btn-outline">
          Ask a parent
        </Link>
      </PageHero>

      {/* Grid */}
      <section className="section bg-ivory-100">
        <div className="container-x">
          <Reveal>
            <SectionHead
              eyebrow="In their own words"
              title={
                <>
                  Stories from our <em className="italic text-brass-600">families</em>
                </>
              }
              description="Every review below comes from a parent or student who has completed at least one full term with us."
            />
          </Reveal>

          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((testimonial, i) => (
              <Reveal key={testimonial.name} delay={(i % 3) * 80} className="h-full">
                <TestimonialCard testimonial={testimonial} />
              </Reveal>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center gap-4">
            <Ornament />
            <p className="max-w-xl text-center text-[11.5px] leading-relaxed text-ink-400">
              Reviews are collected at the end of each term. Names are shared with permission;
              some initials have been shortened at the family&rsquo;s request.
            </p>
          </div>
        </div>
      </section>

      {/* Spotlight */}
      <section className="section border-y border-ivory-300 bg-ivory-200/50">
        <div className="container-x">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <Quote className="mx-auto h-10 w-10 text-brass-400/80" />
              <blockquote className="mt-6 font-serif text-[clamp(1.5rem,3vw,2.35rem)] leading-[1.35] text-forest-950">
                &ldquo;I had been reading for years without proper Tajweed. The corrections were
                gentle but precise — and my recitation sounds completely different now.&rdquo;
              </blockquote>
              <div className="mt-6 flex items-center justify-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full border border-brass-400/30 bg-forest-900 text-[10.5px] font-semibold text-brass-200">
                  YR
                </span>
                <div className="text-left">
                  <p className="font-serif text-[17px] leading-tight text-forest-950">Yusuf Rahman</p>
                  <p className="text-[10px] uppercase tracking-[0.1em] text-ink-400">
                    Sydney, Australia · Tajweed
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        eyebrow="Your turn"
        title="The next story could be yours."
        description="Three free classes with a qualified teacher. No card, no pressure — just a real lesson and an honest conversation."
      />
    </>
  );
}
