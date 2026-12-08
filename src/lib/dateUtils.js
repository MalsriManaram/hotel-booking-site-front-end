/**
 * Timezone-safe date & hold-expiry formatting helpers.
 * Always displays UTC timestamps in the viewer's exact local browser timezone
 * with an explicit timezone label and live remaining duration.
 */

export function getUserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

export function formatHoldExpiry(dateInput, nowMs = Date.now()) {
  if (!dateInput) {
    return {
      formatted: "",
      remainingLabel: "",
      isExpired: false,
      timeZone: getUserTimeZone(),
    };
  }

  const target = new Date(dateInput);
  if (Number.isNaN(target.getTime())) {
    return {
      formatted: "",
      remainingLabel: "",
      isExpired: false,
      timeZone: getUserTimeZone(),
    };
  }

  let formatted;
  try {
    formatted = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(target);
  } catch {
    formatted = target.toLocaleString();
  }

  const diffMs = target.getTime() - nowMs;
  if (diffMs <= 0) {
    return {
      formatted,
      remainingLabel: "Expired",
      isExpired: true,
      timeZone: getUserTimeZone(),
    };
  }

  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let remainingLabel;
  if (hours > 0 && minutes > 0) {
    remainingLabel = `${hours}h ${minutes}m left`;
  } else if (hours > 0) {
    remainingLabel = `${hours}h left`;
  } else if (minutes > 1) {
    remainingLabel = `${minutes}m left`;
  } else {
    remainingLabel = "<1m left";
  }

  return {
    formatted,
    remainingLabel,
    isExpired: false,
    timeZone: getUserTimeZone(),
  };
}
