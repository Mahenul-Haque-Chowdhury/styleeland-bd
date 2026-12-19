// Builds every icon and the social share image from the badge.
//   node scripts/make-icons.mjs            -> regenerate from assets/brand/badge.png
//   node scripts/make-icons.mjs <logo.jpg> -> first cut a new round master from a
//                                            square logo on a white background
import sharp from "sharp";
import fs from "node:fs";

const NAVY = "#0c2747";
const MASTER = "assets/brand/badge.png";
const src = process.argv[2];

if (src) {
  // The old site's 1254px logo: circle centre (621,615), radius ~600. Cut just
  // inside the silver ring so no white background fringe survives.
  const cx = 621, cy = 615, r = 596;
  const mask = Buffer.from(
    `<svg width="1254" height="1254"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff"/></svg>`
  );
  // Two passes: sharp always crops before compositing within one pipeline.
  const cut = await sharp(src).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  await sharp(cut)
    .extract({ left: cx - r, top: cy - r, width: r * 2, height: r * 2 })
    .resize(1024, 1024)
    .png()
    .toFile(MASTER);
  console.log("master ->", MASTER);
}

const badge = (size) => sharp(MASTER).resize(size, size).png().toBuffer();
const onNavy = async (size, pad) =>
  sharp({ create: { width: size, height: size, channels: 4, background: NAVY } })
    .composite([{ input: await badge(Math.round(size * (1 - pad * 2))), gravity: "center" }])
    .png()
    .toBuffer();

// Header/footer badge (shown up to ~56px, so 256 covers 3x screens).
// The site uses the WebP (15 KB); browsers keep it for a year (next.config.ts),
// so give it a new file name if the logo ever changes.
fs.writeFileSync("public/styleeland-badge.png", await badge(256));
await sharp(await badge(256)).webp({ quality: 86, effort: 6 }).toFile("public/styleeland-badge.webp");

// Browser tab + PWA. Transparent round badge.
fs.writeFileSync("public/favicon-16x16.png", await badge(16));
fs.writeFileSync("public/favicon-32x32.png", await badge(32));
fs.writeFileSync("public/icon-192.png", await badge(192));
fs.writeFileSync("public/icon-512.png", await badge(512));
// iOS fills transparency with black, so the home-screen icon sits on navy.
fs.writeFileSync("public/apple-touch-icon.png", await onNavy(180, 0.06));
// Android "maskable" icon: badge inside the 80% safe zone on navy.
fs.writeFileSync("public/icon-maskable-512.png", await onNavy(512, 0.12));

// favicon.ico: PNG-in-ICO with 16, 32 and 48px images.
const sizes = [16, 32, 48];
const pngs = await Promise.all(sizes.map(badge));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4); // colour planes
  header.writeUInt16LE(32, e + 6); // bits per pixel
  header.writeUInt32LE(pngs[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += pngs[i].length;
});
fs.writeFileSync("app/favicon.ico", Buffer.concat([header, ...pngs]));

// Social share image (Facebook, WhatsApp, Messenger): 1200x630.
const og = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="g" cx="78%" cy="20%" r="80%"><stop offset="0" stop-color="#1d63c9" stop-opacity=".75"/><stop offset="1" stop-color="${NAVY}" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${NAVY}"/>
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="300" cy="315" r="250" fill="none" stroke="#f4f6f9" stroke-opacity=".12"/>
  <circle cx="300" cy="315" r="290" fill="none" stroke="#f4f6f9" stroke-opacity=".07"/>
  <text x="600" y="250" font-family="Georgia, 'Times New Roman', serif" font-size="78" fill="#f4f6f9">Stylee Land</text>
  <text x="603" y="300" font-family="Arial, sans-serif" font-size="20" letter-spacing="7" fill="#b8cdee">BD · EST. 2018</text>
  <text x="600" y="385" font-family="Georgia, serif" font-style="italic" font-size="40" fill="#b8cdee">Elegance, hung with care.</text>
  <text x="600" y="450" font-family="Arial, sans-serif" font-size="25" fill="#f4f6f9" fill-opacity=".75">Cash on delivery all over Bangladesh</text>
</svg>`);
await sharp(og)
  .composite([{ input: await badge(400), left: 100, top: 115 }])
  .jpeg({ quality: 88 })
  .toFile("public/og.jpg");

console.log("icons, favicon.ico and og.jpg written");
