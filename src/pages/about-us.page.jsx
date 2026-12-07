import React from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { FaHotel, FaUsers, FaGlobe, FaStar } from "react-icons/fa";
import { useGetSiteContentQuery } from "@/lib/api";
import { AboutUsSkeleton } from "@/components/common/skeletons";
import ProfileCoverImage from "/assets/hero/hero.jpg";
import AboutUsTeam from "/assets/hero/Team.jpg";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

const VALUE_ICONS = [
  <FaStar key="star" className="text-amber-500" />,
  <FaUsers key="users" className="text-emerald-600" />,
  <FaGlobe key="globe" className="text-neutral-800" />,
];

const HIGHLIGHT_ICONS = [
  <FaHotel key="hotel" className="text-4xl text-amber-600 mx-auto mb-3" />,
  <FaUsers key="users" className="text-4xl text-emerald-600 mx-auto mb-3" />,
  <FaGlobe key="globe" className="text-4xl text-neutral-800 mx-auto mb-3" />,
];

const AboutUs = () => {
  const { data, isLoading } = useGetSiteContentQuery();
  if (isLoading) {
    return <AboutUsSkeleton />;
  }
  const about = {
    ...(data?.about || {}),
    values: Array.isArray(data?.about?.values) ? data.about.values : [],
    highlights: Array.isArray(data?.about?.highlights)
      ? data.about.highlights
      : [],
  };

  const headlineParts = (about.headline || "About StayLux").split(" ");
  const lastWord = headlineParts.length > 1 ? headlineParts.pop() : "";
  const leadingHeadline = headlineParts.join(" ");

  return (
    <main className="px-4 md:px-8 py-12">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="text-center md:text-left"
        >
          <span className="text-xs uppercase tracking-[0.2em] text-amber-600 font-semibold">
            {about.eyebrow}
          </span>
          <h1 className="font-display text-4xl md:text-6xl font-bold mt-1">
            {leadingHeadline}{" "}
            {lastWord && <span className="text-[#d49a2a]">{lastWord}</span>}
          </h1>
          <p className="mt-3 max-w-2xl text-neutral-600 text-base md:text-lg">
            {about.subtitle}
          </p>
        </motion.div>

        {/* Hero Banner */}
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="relative rounded-3xl overflow-hidden shadow-xl h-[360px] md:h-[420px]"
        >
          <img
            src={about.heroImage || ProfileCoverImage}
            alt="Luxury hotel"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = ProfileCoverImage;
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/20 flex items-center justify-center">
            <h2 className="font-display text-white text-3xl md:text-5xl font-bold text-center px-6 drop-shadow">
              {about.heroBannerTitle}
            </h2>
          </div>
        </motion.div>

        {/* Mission */}
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <Card className="rounded-3xl p-8 md:p-10 bg-neutral-950 text-white border border-amber-500/20 shadow-lg">
            <h3 className="font-display text-3xl font-bold mb-3 text-amber-400">
              {about.missionTitle}
            </h3>
            <p className="text-base md:text-lg text-neutral-200 leading-relaxed whitespace-pre-line">
              {about.missionText}
            </p>
          </Card>
        </motion.section>

        {/* Values */}
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <h3 className="font-display text-3xl font-bold mb-8 text-center">
            {about.valuesHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {about.values.map((item, i) => (
              <Card
                key={i}
                className="p-6 rounded-2xl text-center bg-white shadow-sm hover:shadow-lg transition h-full flex flex-col items-center justify-center"
              >
                <div className="text-4xl mb-4">
                  {VALUE_ICONS[i % VALUE_ICONS.length]}
                </div>
                <h4 className="text-xl font-bold mb-2">{item.title}</h4>
                <p className="text-neutral-600 text-sm leading-relaxed">
                  {item.description}
                </p>
              </Card>
            ))}
          </div>
        </motion.section>

        {/* Team (Symmetric Equal-Height Grid) */}
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <h3 className="font-display text-3xl font-bold mb-8 text-center">
            {about.teamHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <div className="rounded-3xl overflow-hidden shadow-lg min-h-[280px]">
              <img
                src={about.teamImage || AboutUsTeam}
                alt="StayLux Team"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = AboutUsTeam;
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <Card className="flex items-center rounded-3xl p-8 bg-white shadow-md h-full">
              <p className="text-base md:text-lg text-neutral-700 leading-relaxed whitespace-pre-line">
                {about.teamDescription}
              </p>
            </Card>
          </div>
        </motion.section>

        {/* Global Reach */}
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={fadeUp}
        >
          <h3 className="font-display text-3xl font-bold mb-8 text-center">
            {about.globalReachHeading}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {about.highlights.map((hl, i) => (
              <Card
                key={i}
                className="rounded-2xl p-6 text-center bg-white shadow-sm"
              >
                {HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length]}
                <h4 className="text-xl font-bold">{hl.title}</h4>
                <p className="text-sm text-neutral-500 mt-1">
                  {hl.description}
                </p>
              </Card>
            ))}
          </div>
        </motion.section>
      </div>
    </main>
  );
};

export default AboutUs;
