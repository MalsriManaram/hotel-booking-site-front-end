/**
 * Pure DB-backed site content helpers.
 * Returns null when database data has not been fetched yet — never injects
 * hardcoded dummy text, emails, phone numbers, addresses, or packages.
 */

function pickText(val) {
  return typeof val === "string" && val.trim().length > 0 ? val : null;
}

export function mergeAboutContent(raw) {
  if (!raw || typeof raw !== "object") return null;
  return {
    eyebrow: pickText(raw.eyebrow),
    headline: pickText(raw.headline),
    subtitle: pickText(raw.subtitle),
    heroImage: pickText(raw.heroImage),
    heroBannerTitle: pickText(raw.heroBannerTitle),
    missionTitle: pickText(raw.missionTitle),
    missionText: pickText(raw.missionText),
    valuesHeading: pickText(raw.valuesHeading),
    values: Array.isArray(raw.values) ? raw.values : [],
    teamHeading: pickText(raw.teamHeading),
    teamImage: pickText(raw.teamImage),
    teamDescription: pickText(raw.teamDescription),
    globalReachHeading: pickText(raw.globalReachHeading),
    highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
  };
}

export function mergeContactContent(raw) {
  if (!raw || typeof raw !== "object") return null;
  const socialsRaw = raw.socials && typeof raw.socials === "object" ? raw.socials : {};
  return {
    eyebrow: pickText(raw.eyebrow),
    headline: pickText(raw.headline),
    subtitle: pickText(raw.subtitle),
    supportTitle: pickText(raw.supportTitle),
    supportSubtitle: pickText(raw.supportSubtitle),
    email: pickText(raw.email),
    phone: pickText(raw.phone),
    whatsappNumber: pickText(raw.whatsappNumber),
    address: pickText(raw.address),
    mapLocation: pickText(raw.mapLocation),
    mapTitle: pickText(raw.mapTitle),
    responseTimeNote: pickText(raw.responseTimeNote),
    calloutTitle: pickText(raw.calloutTitle),
    calloutDescription: pickText(raw.calloutDescription),
    socials: {
      facebook: pickText(socialsRaw.facebook),
      twitter: pickText(socialsRaw.twitter),
      instagram: pickText(socialsRaw.instagram),
      linkedin: pickText(socialsRaw.linkedin),
    },
  };
}
