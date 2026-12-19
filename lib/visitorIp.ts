import { BlockList, isIP } from "node:net";

/*
 * The visitor's real IP, with or without Cloudflare's proxy (orange cloud).
 *
 * Vercel sets `x-forwarded-for` to whoever connected to it. With the proxy on
 * that is a Cloudflare server shared by many shoppers, and Cloudflare passes
 * the shopper's own address in `cf-connecting-ip`.
 *
 * Anyone can send a `cf-connecting-ip` header, so it is only believed when the
 * connection really came from Cloudflare. Otherwise a bot could change it on
 * every request and walk past the login and order limits.
 */

// https://www.cloudflare.com/ips/ (copied 2026-12-19; changes very rarely)
const CLOUDFLARE_RANGES = [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
];

const family = (ip: string) => (isIP(ip) === 6 ? "ipv6" : "ipv4");

const cloudflare = new BlockList();
for (const range of CLOUDFLARE_RANGES) {
  const [net, bits] = range.split("/");
  cloudflare.addSubnet(net, Number(bits), family(net));
}

/** `x-forwarded-for`, or the shopper's own IP when Cloudflare is in front. */
export function forwardedFor(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  const connecting = headers.get("cf-connecting-ip")?.trim();
  const peer = forwarded?.split(",")[0]?.trim();
  if (connecting && peer && isIP(connecting) && isIP(peer) && cloudflare.check(peer, family(peer))) {
    return connecting;
  }
  return forwarded;
}
