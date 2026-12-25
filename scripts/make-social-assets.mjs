// Creates the social preview image and the Apple touch icon.
import sharp from "sharp";

const PORTRAIT = "assets/originals/profile.jpeg";

// Palette from css/base.css (light theme)
const BG = "#fff3d1";
const TEXT = "#2a1710";
const ACCENT = "#8c1c2c";
const POP = "#f2a900";

/* ----- Social preview image: 1200 x 630 ----- */
const W = 1200;
const H = 630;
const PHOTO_W = 380;
const PHOTO_H = 475;
const PHOTO_X = 720;
const PHOTO_Y = 78;

// An arch: round top, slightly rounded bottom (the same shape as the hero photo)
const arch = (w, h, bottom = 28) =>
  `M0,${w / 2} A${w / 2},${w / 2} 0 0 1 ${w},${w / 2} L${w},${h - bottom} ` +
  `Q${w},${h} ${w - bottom},${h} L${bottom},${h} Q0,${h} 0,${h - bottom} Z`;

const background = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <path transform="translate(${PHOTO_X + 22} ${PHOTO_Y + 22})" d="${arch(PHOTO_W, PHOTO_H)}" fill="${POP}"/>
  <rect x="80" y="170" width="84" height="10" rx="5" fill="${POP}"/>
  <g font-family="Arial, Helvetica, sans-serif" font-weight="800">
    <text x="80" y="270" font-size="78" fill="${TEXT}">Swarnavo Ray</text>
    <text x="80" y="342" font-size="40" fill="${ACCENT}">Full Stack Developer</text>
    <text x="80" y="394" font-size="40" fill="${ACCENT}">QA Automation</text>
  </g>
  <text x="80" y="520" font-family="Arial, Helvetica, sans-serif" font-size="28" fill="${TEXT}">MERN stack apps and AI-powered tools</text>
</svg>`;

const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${PHOTO_W}" height="${PHOTO_H}">
  <path d="${arch(PHOTO_W, PHOTO_H)}" fill="#fff"/></svg>`;

const portrait = await sharp(PORTRAIT)
  .resize(PHOTO_W, PHOTO_H, { fit: "cover", position: "top" })
  .composite([{ input: Buffer.from(mask), blend: "dest-in" }])
  .png()
  .toBuffer();

await sharp(Buffer.from(background))
  .composite([{ input: portrait, left: PHOTO_X, top: PHOTO_Y }])
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile("assets/og-image.jpg");
console.log("Created assets/og-image.jpg (1200x630)");

/* ----- Apple touch icon: 180 x 180, full square (iOS rounds the corners itself) ----- */
const icon = `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180">
  <rect width="180" height="180" fill="${ACCENT}"/>
  <text x="90" y="118" text-anchor="middle" font-family="Arial, Helvetica, sans-serif"
        font-size="84" font-weight="800" fill="${BG}">SR</text>
</svg>`;
await sharp(Buffer.from(icon)).png().toFile("assets/apple-touch-icon.png");
console.log("Created assets/apple-touch-icon.png (180x180)");
