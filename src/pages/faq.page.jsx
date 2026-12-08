import { useState } from "react";
import { Link } from "react-router";
import {
  ChevronDown,
  HelpCircle,
  MessageCircle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useGetFaqsQuery, useGetSiteContentQuery } from "@/lib/api";
import { mergeContactContent } from "@/lib/defaultSiteContent";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const FaqPage = () => {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [openIndex, setOpenIndex] = useState(0);

  const { data, isLoading } = useGetFaqsQuery();
  const { data: siteContent } = useGetSiteContentQuery();
  const contact = mergeContactContent(siteContent?.contact);
  const whatsappDigits = (contact?.whatsappNumber || "").replace(/[^0-9]/g, "");
  const faqs = data?.faqs || [];
  const categories = ["All", ...(data?.categories || [])];

  const filteredFaqs = faqs.filter((item) => {
    const matchesCat =
      activeCategory === "All" || item.category === activeCategory;
    const matchesSearch =
      !search.trim() ||
      item.question.toLowerCase().includes(search.toLowerCase()) ||
      item.answer.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <main className="min-h-screen pb-16">
      <section className="bg-neutral-950 text-white py-16 px-4 md:px-8 border-b border-amber-500/20">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <span className="text-xs uppercase tracking-[0.22em] text-amber-400 font-semibold inline-flex items-center gap-2">
            <HelpCircle className="h-4 w-4" /> Guest Help Center & Policies
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold">
            How Can We Assist Your Journey?
          </h1>
          <p className="text-neutral-300 max-w-2xl mx-auto text-sm md:text-base">
            Everything you need to know about StayLux bank-transfer bookings,
            12-hour room holds, 7-day pre-arrival refunds, multi-currency
            pricing, and member rewards.
          </p>

          <div className="max-w-xl mx-auto pt-3 relative">
            <Search className="h-4 w-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 mt-1.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search questions — e.g. 'bank transfer', 'refund', 'promo'..."
              className="h-12 pl-10 bg-white text-neutral-950 border-0"
            />
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 md:px-8 pt-10 space-y-12">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              title: "Choose Suite & Dates",
              desc: "Check live per-room availability on the calendar and apply any eligible StayLux promo code.",
            },
            {
              step: "02",
              title: "12-Hour Hold & Bank Transfer",
              desc: "Submit your booking to hold your room for 12 hours, view StayLux bank details, and send your transfer slip.",
            },
            {
              step: "03",
              title: "Admin Verification & Confirmation",
              desc: "StayLux Admin verifies your transfer and sends your official Booking Confirmed email and WhatsApp confirmation.",
            },
          ].map((s) => (
            <Card key={s.step} className="rounded-2xl bg-white shadow-xs">
              <CardContent className="p-6 space-y-2">
                <span className="font-mono text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md">
                  STEP {s.step}
                </span>
                <h2 className="font-bold text-lg pt-1">{s.title}</h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {s.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>

        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setOpenIndex(0);
                }}
                className={`text-xs sm:text-sm px-4 py-2 rounded-full border font-medium transition-colors ${
                  activeCategory === cat
                    ? "bg-neutral-950 text-amber-300 border-neutral-950"
                    : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.length === 0 ? (
                <Card className="rounded-2xl p-8 text-center bg-white">
                  <p className="text-neutral-600">
                    No FAQ articles matched &ldquo;{search}&rdquo;. Try another
                    keyword or message our team below!
                  </p>
                </Card>
              ) : (
                filteredFaqs.map((item, idx) => {
                  const isOpen = openIndex === idx;
                  return (
                    <Card
                      key={item._id || item.question}
                      className="rounded-2xl bg-white overflow-hidden transition-shadow hover:shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                        className="w-full text-left px-6 py-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 block mb-0.5">
                            {item.category}
                          </span>
                          <span className="font-semibold text-base text-neutral-950">
                            {item.question}
                          </span>
                        </div>
                        <ChevronDown
                          className={`h-5 w-5 text-neutral-500 shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-amber-600" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 pt-1 text-sm text-neutral-600 leading-relaxed border-t border-neutral-100">
                          {item.answer}
                        </div>
                      )}
                    </Card>
                  );
                })
              )}
            </div>
          )}
        </div>

        <Card className="rounded-3xl bg-neutral-950 text-white p-8 flex flex-col md:flex-row items-center justify-between gap-6 border border-amber-500/25">
          <div className="space-y-1.5 text-center md:text-left">
            <h3 className="font-display text-2xl md:text-3xl font-bold flex items-center justify-center md:justify-start gap-2">
              <ShieldCheck className="h-6 w-6 text-amber-400" />
              Still Have a Specific Question?
            </h3>
            <p className="text-sm text-neutral-300">
              Our hospitality specialists reply within minutes on WhatsApp or
              via our Contact desk.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            {whatsappDigits.length >= 7 && (
              <Button
                asChild
                className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
              >
                <a
                  href={`https://wa.me/${whatsappDigits}?text=Hello%20StayLux!%20I%20have%20a%20question.`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Support
                </a>
              </Button>
            )}
            <Button
              asChild
              variant="outline"
              className="border-neutral-700 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/contact-us">Contact Form</Link>
            </Button>
          </div>
        </Card>
      </div>
    </main>
  );
};

export default FaqPage;
