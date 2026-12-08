import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import {
  FaEnvelope,
  FaPhone,
  FaUser,
  FaFacebook,
  FaTwitter,
  FaInstagram,
  FaLinkedin,
  FaMapMarkerAlt,
  FaWhatsapp,
} from "react-icons/fa";
import { toast } from "sonner";
import { useCreateContactMutation, useGetSiteContentQuery } from "@/lib/api";
import { mergeContactContent } from "@/lib/defaultSiteContent";
import InteractiveMap from "@/components/common/InteractiveMap";
import { ContactUsSkeleton } from "@/components/common/skeletons";

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const ContactUs = () => {
  const { data: siteContent, isLoading } = useGetSiteContentQuery();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({ mode: "onTouched" });

  const [createContact, { isLoading: isSubmitting }] =
    useCreateContactMutation();
  const [sent, setSent] = useState(false);

  if (isLoading) {
    return <ContactUsSkeleton />;
  }

  const contact = mergeContactContent(siteContent?.contact);
  if (!contact) {
    return null;
  }

  const whatsappDigits = (contact.whatsappNumber || "").replace(/[^0-9]/g, "");
  const telHref = contact.phone
    ? `tel:${contact.phone.replace(/[^0-9+]/g, "")}`
    : "";

  const headlineParts = (contact.headline || "").split(" ").filter(Boolean);
  const lastWord = headlineParts.length > 1 ? headlineParts.pop() : "";
  const leadingHeadline = headlineParts.join(" ");

  const onSubmit = async (data) => {
    try {
      await createContact(data).unwrap();
      toast.success("Message sent! Our concierge team will reply shortly.");
      setSent(true);
      reset();
      setTimeout(() => setSent(false), 4000);
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  return (
    <main className="py-12 px-4 md:px-8">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={fadeUp}
        className="max-w-7xl mx-auto mb-10 text-center md:text-left"
      >
        <span className="text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
          {contact.eyebrow}
        </span>
        <h1 className="font-display text-4xl md:text-6xl font-bold mt-1">
          {leadingHeadline}{" "}
          {lastWord && <span className="text-[#d49a2a]">{lastWord}</span>}
        </h1>
        <p className="text-neutral-600 mt-2 max-w-2xl text-base md:text-lg">
          {contact.subtitle}
        </p>
      </motion.div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {/* Left Support Card (Full Height) */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="h-full"
        >
          <Card className="rounded-3xl p-8 shadow-lg bg-white h-full flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="p-4 rounded-2xl bg-neutral-950 text-amber-400">
                  <FaUser className="text-xl" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">{contact.supportTitle}</h2>
                  <p className="text-sm text-neutral-500">
                    {contact.supportSubtitle}
                  </p>
                </div>
              </div>

              <div className="space-y-4 text-sm md:text-base">
                {contact.email && (
                  <div className="flex items-center gap-3">
                    <FaEnvelope className="text-amber-600 shrink-0" />
                    <a
                      href={`mailto:${contact.email}`}
                      className="font-medium hover:text-amber-700"
                    >
                      {contact.email}
                    </a>
                  </div>
                )}

                {contact.phone && (
                  <div className="flex items-center gap-3">
                    <FaPhone className="text-amber-600 shrink-0" />
                    <a
                      href={telHref}
                      className="font-medium hover:text-amber-700"
                    >
                      {contact.phone}
                    </a>
                  </div>
                )}

                {contact.address && (
                  <div className="flex items-center gap-3">
                    <FaMapMarkerAlt className="text-amber-600 shrink-0" />
                    <span>{contact.address}</span>
                  </div>
                )}
              </div>

              {/* Direct WhatsApp & FAQ Callout */}
              <div className="rounded-2xl bg-neutral-50 border border-neutral-200 p-5 space-y-3">
                <h3 className="font-semibold text-sm text-neutral-900">
                  {contact.calloutTitle}
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {contact.calloutDescription}
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {whatsappDigits.length >= 7 && (
                    <Button
                      asChild
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    >
                      <a
                        href={`https://wa.me/${whatsappDigits}?text=Hello%20StayLux%20Support!`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <FaWhatsapp className="h-4 w-4" />
                        Chat on WhatsApp
                      </a>
                    </Button>
                  )}
                  <Button asChild size="sm" variant="outline">
                    <Link to="/faq">Visit Help & FAQ</Link>
                  </Button>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
              <span className="text-xs text-neutral-500">
                Follow StayLux Journeys
              </span>
              <div className="flex gap-4">
                {contact.socials?.facebook && (
                  <a
                    href={contact.socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="text-xl text-neutral-600 hover:text-neutral-950 transition-colors"
                  >
                    <FaFacebook />
                  </a>
                )}
                {contact.socials?.twitter && (
                  <a
                    href={contact.socials.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Twitter"
                    className="text-xl text-neutral-600 hover:text-neutral-950 transition-colors"
                  >
                    <FaTwitter />
                  </a>
                )}
                {contact.socials?.instagram && (
                  <a
                    href={contact.socials.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="text-xl text-neutral-600 hover:text-neutral-950 transition-colors"
                  >
                    <FaInstagram />
                  </a>
                )}
                {contact.socials?.linkedin && (
                  <a
                    href={contact.socials.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="text-xl text-neutral-600 hover:text-neutral-950 transition-colors"
                  >
                    <FaLinkedin />
                  </a>
                )}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Right Contact Form Card (Full Height) */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="h-full"
        >
          <Card className="rounded-3xl p-8 shadow-lg bg-white h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-13 h-13 p-3.5 flex items-center justify-center rounded-2xl bg-amber-500 text-neutral-950">
                  <FaEnvelope className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Send Us a Message</h2>
                  <p className="text-sm text-neutral-500">
                    {contact.responseTimeNote}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                    Full Name
                  </label>
                  <Input
                    placeholder="Your full name"
                    {...register("name", { required: "Name is required" })}
                  />
                  {errors.name && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    placeholder="you@example.com"
                    {...register("email", { required: "Email is required" })}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-700 mb-1 block">
                    Your Inquiry
                  </label>
                  <Textarea
                    rows={5}
                    placeholder="Tell us how we can tailor your upcoming stay..."
                    {...register("message", {
                      required: "Message is required",
                    })}
                  />
                  {errors.message && (
                    <p className="text-xs text-red-600 mt-1">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <Button
                    type="submit"
                    className="w-full h-11 bg-neutral-950 hover:bg-neutral-800 text-white font-semibold"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </Button>

                  {sent && (
                    <p className="text-emerald-700 text-sm text-center font-medium">
                      Thank you! Your message has been received.
                    </p>
                  )}

                  <p className="text-xs text-neutral-500 text-center">
                    Protected by StayLux Guest Privacy Standards.
                  </p>
                </div>
              </form>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Working Interactive Map (only when DB location is loaded) */}
      {contact.mapLocation && (
        <div className="max-w-7xl mx-auto mt-10">
          <InteractiveMap
            location={contact.mapLocation}
            title={contact.mapTitle || contact.mapLocation}
            className="h-80 md:h-96"
          />
        </div>
      )}
    </main>
  );
};

export default ContactUs;
