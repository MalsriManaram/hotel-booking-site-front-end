/**
 * Computes member loyalty points and tier progress from the DB-backed
 * `siteContent.loyalty` configuration (never hardcoded across multiple pages).
 */
export function resolveLoyaltyProgress(totalSpentUsd = 0, loyaltyConfig = null) {
  const pointsPerUsd = Math.max(1, Number(loyaltyConfig?.pointsPerUsd) || 10);
  const tiers = Array.isArray(loyaltyConfig?.tiers)
    ? [...loyaltyConfig.tiers].sort(
        (a, b) => (Number(a.minPoints) || 0) - (Number(b.minPoints) || 0)
      )
    : [];

  const points = Math.round((Number(totalSpentUsd) || 0) * pointsPerUsd);

  if (tiers.length === 0) {
    return {
      pointsPerUsd,
      points,
      tier: {
        name: "Member",
        next: null,
        color: "bg-emerald-600 text-white",
      },
    };
  }

  let currentIdx = 0;
  for (let i = 0; i < tiers.length; i++) {
    if (points >= (Number(tiers[i].minPoints) || 0)) {
      currentIdx = i;
    }
  }

  const currentTier = tiers[currentIdx];
  const nextTier = tiers[currentIdx + 1] || null;

  return {
    pointsPerUsd,
    points,
    tier: {
      name: currentTier.name,
      next: nextTier ? Number(nextTier.minPoints) : null,
      color: currentTier.badgeClass || "bg-emerald-600 text-white",
    },
  };
}
