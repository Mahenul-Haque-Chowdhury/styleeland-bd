import { GoogleAuth } from "google-auth-library";

/**
 * Shared Google service-account auth for the GA4 Data API and the Search
 * Console API. Reads credentials from the environment:
 *
 *   GOOGLE_SERVICE_ACCOUNT_EMAIL       the ...@...iam.gserviceaccount.com address
 *   GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY the PEM key (literal \n escapes are unescaped)
 *
 * The same service account must be granted access on both the GA4 property
 * (Viewer) and the Search Console site (any level).
 */

const SCOPES = [
  "https://www.googleapis.com/auth/analytics.readonly",
  "https://www.googleapis.com/auth/webmasters.readonly",
];

export function googleConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  );
}

let cachedAuth: GoogleAuth | null = null;

function getAuth(): GoogleAuth {
  if (cachedAuth) return cachedAuth;
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (!email || !rawKey) {
    throw new Error("Google service account env vars are not set");
  }
  cachedAuth = new GoogleAuth({
    credentials: {
      client_email: email,
      // Vercel / .env store the key with literal "\n"; turn them back into newlines.
      private_key: rawKey.replace(/\\n/g, "\n"),
    },
    scopes: SCOPES,
  });
  return cachedAuth;
}

/** A bearer token valid for the Analytics + Search Console read scopes. */
export async function getGoogleAccessToken(): Promise<string> {
  const client = await getAuth().getClient();
  const { token } = await client.getAccessToken();
  if (!token) throw new Error("Failed to obtain Google access token");
  return token;
}

/** ISO yyyy-mm-dd for `daysAgo` days before now (0 = today), UTC. */
export function isoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}
