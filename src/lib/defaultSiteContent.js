export const DEFAULT_ABOUT_CONTENT = {
  eyebrow: "Our Heritage & Philosophy",
  headline: "About StayLux",
  subtitle:
    "Redefining luxury travel with curated hotel sanctuaries, intelligent discovery, and bespoke human hospitality.",
  heroImage: "/assets/hero/hero.jpg",
  heroBannerTitle: "Experience Luxury Like Never Before",
  missionTitle: "Our Mission",
  missionText:
    "Founded in 2025, StayLux connects discerning travelers with the world's most exceptional sanctuaries. Combining intelligent preference matching with trusted hospitality partnerships, we personalize every stay — from serene Kyoto garden retreats to iconic Parisian palaces — making luxury travel effortless and memorable.",
  valuesHeading: "Why Discerning Travelers Choose StayLux",
  values: [
    {
      title: "Curated Excellence",
      description:
        "Every property is vetted for architectural character, comfort, and service.",
    },
    {
      title: "24/7 Admin Concierge Desk",
      description:
        "StayLux Admin manages your bank transfer verification, WhatsApp & email confirmation, and stay support end-to-end.",
    },
    {
      title: "Global Destinations",
      description:
        "Iconic city palaces and coastal retreats across Europe, Asia, and Australia.",
    },
  ],
  teamHeading: "Our Team",
  teamImage: "/assets/hero/Team.jpg",
  teamDescription:
    "Our multidisciplinary team of travel curators, engineers, and hospitality specialists is united by a passion for refined guest experiences. We blend thoughtful design, smart discovery, and warm human service so every stay feels effortless from the first search to farewell breakfast.",
  globalReachHeading: "Our Global Reach",
  highlights: [
    {
      title: "Curated Properties",
      description: "Boutique & five-star residences worldwide",
    },
    {
      title: "24/7 Verified Support",
      description: "Admin-managed WhatsApp, email & bank transfer verification",
    },
    {
      title: "Multi-Currency Ease",
      description: "Transparent rates in USD, LKR, EUR, AUD & JPY",
    },
  ],
};

export const DEFAULT_CONTACT_CONTENT = {
  eyebrow: "24/7 Hospitality Desk",
  headline: "Contact StayLux",
  subtitle:
    "Questions about reservations, bank transfers, bespoke group bookings, or hotel partnerships — our dedicated concierge desk is ready to assist.",
  supportTitle: "Global Concierge & Reservations Desk",
  supportSubtitle: "Available 24/7 via phone, email, and StayLux Admin WhatsApp",
  email: "concierge@staylux.com",
  phone: "+94 11 245 8900",
  whatsappNumber: "+94771234567",
  address: "No. 42 Galle Road, Colombo 03, Sri Lanka",
  mapLocation: "Colombo 03, Sri Lanka",
  mapTitle: "StayLux Headquarters — Colombo 03",
  responseTimeNote: "We typically respond within 2 hours",
  calloutTitle: "Need Help With a Bank Transfer or Booking?",
  calloutDescription:
    "Send your SLX booking reference and bank transfer slip via My Bookings or StayLux Admin WhatsApp for fast verification, cancellation assistance, or bespoke requests.",
  socials: {
    facebook: "https://facebook.com",
    twitter: "https://twitter.com",
    instagram: "https://instagram.com",
    linkedin: "https://linkedin.com",
  },
};

export const DEFAULT_CURATED_PACKAGES = [
  {
    title: "Honeymoon & Anniversary Escape",
    tag: "Romantic Package",
    perks: [
      "Complimentary late check-out until 14:00 (subject to availability)",
      "Priority panoramic or garden-view suite allocation",
      "Dedicated StayLux Admin concierge celebration coordination",
    ],
    ctaLink: "/hotels?q=Romantic+luxury+hotel",
  },
  {
    title: "Executive City Workcation",
    tag: "Business & Remote",
    perks: [
      "High-speed Wi-Fi, espresso maker & quiet floor preference",
      "Express check-in & printable corporate expense voucher",
      "Flexible 7-day pre-arrival refund protection",
    ],
    ctaLink: "/hotels?q=Modern+city+center+hotel+with+wifi",
  },
  {
    title: "Family Cultural Discovery",
    tag: "Family Stays",
    perks: [
      "Spacious Double, Deluxe & Multi-Guest Suite options",
      "Curated 3-day family-friendly city itinerary on request",
      "12-hour room hold with verified bank transfer & 7-day refund protection",
    ],
    ctaLink: "/hotels",
  },
];

export const DEFAULT_LOYALTY_CONFIG = {
  pointsPerUsd: 10,
  tiers: [
    {
      name: "Classic Member",
      minPoints: 0,
      maxPoints: 1499,
      pointsLabel: "0 – 1,499 pts",
      highlight: "Instant access to member promo codes & saved wishlists",
      badgeClass: "bg-emerald-600 text-white",
    },
    {
      name: "Silver Member",
      minPoints: 1500,
      maxPoints: 4999,
      pointsLabel: "1,500 – 4,999 pts",
      highlight: "Priority Admin concierge desk & early check-in requests",
      badgeClass: "bg-gray-300 text-gray-900",
    },
    {
      name: "Gold Member",
      minPoints: 5000,
      maxPoints: 14999,
      pointsLabel: "5,000 – 14,999 pts",
      highlight: "Complimentary room view upgrades when available",
      badgeClass: "bg-amber-500 text-white",
    },
    {
      name: "Platinum Elite",
      minPoints: 15000,
      maxPoints: null,
      pointsLabel: "15,000+ pts",
      highlight: "Dedicated travel curator & bespoke celebratory amenities",
      badgeClass: "bg-slate-900 text-amber-300",
    },
  ],
};

function pickText(val, fallback) {
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

export function mergeAboutContent(raw) {
  const src = raw || {};
  return {
    eyebrow: pickText(src.eyebrow, DEFAULT_ABOUT_CONTENT.eyebrow),
    headline: pickText(src.headline, DEFAULT_ABOUT_CONTENT.headline),
    subtitle: pickText(src.subtitle, DEFAULT_ABOUT_CONTENT.subtitle),
    heroImage: pickText(src.heroImage, DEFAULT_ABOUT_CONTENT.heroImage),
    heroBannerTitle: pickText(
      src.heroBannerTitle,
      DEFAULT_ABOUT_CONTENT.heroBannerTitle
    ),
    missionTitle: pickText(src.missionTitle, DEFAULT_ABOUT_CONTENT.missionTitle),
    missionText: pickText(src.missionText, DEFAULT_ABOUT_CONTENT.missionText),
    valuesHeading: pickText(
      src.valuesHeading,
      DEFAULT_ABOUT_CONTENT.valuesHeading
    ),
    values:
      Array.isArray(src.values) && src.values.length > 0
        ? src.values
        : DEFAULT_ABOUT_CONTENT.values,
    teamHeading: pickText(src.teamHeading, DEFAULT_ABOUT_CONTENT.teamHeading),
    teamImage: pickText(src.teamImage, DEFAULT_ABOUT_CONTENT.teamImage),
    teamDescription: pickText(
      src.teamDescription,
      DEFAULT_ABOUT_CONTENT.teamDescription
    ),
    globalReachHeading: pickText(
      src.globalReachHeading,
      DEFAULT_ABOUT_CONTENT.globalReachHeading
    ),
    highlights:
      Array.isArray(src.highlights) && src.highlights.length > 0
        ? src.highlights
        : DEFAULT_ABOUT_CONTENT.highlights,
  };
}

export function mergeContactContent(raw) {
  const src = raw || {};
  return {
    eyebrow: pickText(src.eyebrow, DEFAULT_CONTACT_CONTENT.eyebrow),
    headline: pickText(src.headline, DEFAULT_CONTACT_CONTENT.headline),
    subtitle: pickText(src.subtitle, DEFAULT_CONTACT_CONTENT.subtitle),
    supportTitle: pickText(
      src.supportTitle,
      DEFAULT_CONTACT_CONTENT.supportTitle
    ),
    supportSubtitle: pickText(
      src.supportSubtitle,
      DEFAULT_CONTACT_CONTENT.supportSubtitle
    ),
    email: pickText(src.email, DEFAULT_CONTACT_CONTENT.email),
    phone: pickText(src.phone, DEFAULT_CONTACT_CONTENT.phone),
    whatsappNumber: pickText(
      src.whatsappNumber,
      DEFAULT_CONTACT_CONTENT.whatsappNumber
    ),
    address: pickText(src.address, DEFAULT_CONTACT_CONTENT.address),
    mapLocation: pickText(src.mapLocation, DEFAULT_CONTACT_CONTENT.mapLocation),
    mapTitle: pickText(src.mapTitle, DEFAULT_CONTACT_CONTENT.mapTitle),
    responseTimeNote: pickText(
      src.responseTimeNote,
      DEFAULT_CONTACT_CONTENT.responseTimeNote
    ),
    calloutTitle: pickText(
      src.calloutTitle,
      DEFAULT_CONTACT_CONTENT.calloutTitle
    ),
    calloutDescription: pickText(
      src.calloutDescription,
      DEFAULT_CONTACT_CONTENT.calloutDescription
    ),
    socials: {
      ...DEFAULT_CONTACT_CONTENT.socials,
      ...(src.socials || {}),
    },
  };
}
