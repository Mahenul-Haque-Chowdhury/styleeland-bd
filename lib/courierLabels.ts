// Client-safe courier helpers (no secrets).
export function trackingUrl(code: string): string {
  return `https://steadfast.com.bd/t/${encodeURIComponent(code)}`;
}

/** Human labels (English · Bangla) for Steadfast delivery statuses. */
export const COURIER_STATUS_LABELS: Record<string, { en: string; bn: string; tone: "gray" | "blue" | "green" | "amber" | "red" }> = {
  pending: { en: "Pending", bn: "অপেক্ষমাণ", tone: "gray" },
  in_review: { en: "In review", bn: "যাচাই চলছে", tone: "blue" },
  hold: { en: "On hold", bn: "হোল্ড", tone: "amber" },
  delivered_approval_pending: { en: "Delivered (approval pending)", bn: "ডেলিভারড, অনুমোদন বাকি", tone: "green" },
  partial_delivered_approval_pending: { en: "Partial (approval pending)", bn: "আংশিক, অনুমোদন বাকি", tone: "amber" },
  cancelled_approval_pending: { en: "Cancelled (approval pending)", bn: "বাতিল, অনুমোদন বাকি", tone: "red" },
  delivered: { en: "Delivered", bn: "ডেলিভারড", tone: "green" },
  partial_delivered: { en: "Partially delivered", bn: "আংশিক ডেলিভারি", tone: "amber" },
  cancelled: { en: "Cancelled", bn: "বাতিল", tone: "red" },
  unknown: { en: "Unknown", bn: "অজানা", tone: "gray" },
};
