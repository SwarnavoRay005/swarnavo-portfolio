// Converts every image in assets/originals/ to WebP files in assets/images/
// Run with:  node scripts/optimize-images.mjs
import sharp from "sharp";
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";

const SOURCE = "assets/originals";
const OUTPUT = "assets/images";

// Widths to create. Project screenshots get two sizes (used by srcset).
// The portrait is shown small, so it gets a single 2x-density size.
const DEFAULT_WIDTHS = [640, 1200];
const WIDTHS = { profile: [840] };
const QUALITY = 80;

await mkdir(OUTPUT, { recursive: true });
const files = (await readdir(SOURCE)).filter((file) =>
  /\.(png|jpe?g)$/i.test(file),
);

if (!files.length) {
  console.log(`No .png or .jpg files found in ${SOURCE}`);
  process.exit(0);
}

for (const file of files) {
  const name = path.parse(file).name;
  const { width: originalWidth } = await sharp(
    path.join(SOURCE, file),
  ).metadata();

  for (const width of WIDTHS[name] ?? DEFAULT_WIDTHS) {
    // Never enlarge: a small original is only saved at its own size
    const target = Math.min(width, originalWidth);
    if (target < width)
      console.warn(
        `  Note: ${file} is only ${originalWidth}px wide, so ${width}px was not possible.`,
      );
    const output = path.join(OUTPUT, `${name}-${width}.webp`);
    await sharp(path.join(SOURCE, file))
      .resize({ width: target })
      .webp({ quality: QUALITY })
      .toFile(output);
    console.log(`${file} -> ${output} (${target}px)`);
  }
}
