import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import content from "../content.json" with { type: "json" };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mirrorPublic = process.argv.includes("--public-copy");
const groups = [
  ...content.products.flatMap(product => [
    ...(product.source && !product.sizes.some(size => size.image === product.image) ? [{ category: "products", image: product.image, source: product.source, maxWidth: product.maxWidth || 1000 }] : []),
    ...product.sizes.filter(size => size.source).map(size => ({ category: "products", ...size }))
  ]),
  ...content.posters.map(poster => ({ category: "posters", ...poster })),
  ...content.sectors.map(sector => ({ category: "sectors", ...sector }))
];

for (const asset of groups) {
  const input = /^https?:\/\//i.test(asset.source)
    ? Buffer.from(await (async () => {
        const response = await fetch(asset.source);
        if (!response.ok) throw new Error(`Image download failed (${response.status}): ${asset.source}`);
        return response.arrayBuffer();
      })())
    : await readFile(path.resolve(root, asset.source));
  const outputPath = path.join(root, asset.image.replace(/^\//, ""));
  await mkdir(path.dirname(outputPath), { recursive: true });
  const result = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: asset.maxWidth || 1100, fit: "inside", withoutEnlargement: true })
    .webp({ quality: content.imageProcessing.quality, effort: 5 })
    .toBuffer();
  await writeFile(outputPath, result);
  if (mirrorPublic) {
    const publicPath = path.join(root, "public", asset.image.replace(/^\//, ""));
    await mkdir(path.dirname(publicPath), { recursive: true });
    await writeFile(publicPath, result);
  }
  const maxWidth = asset.maxWidth || 1100;
  const variantWidths = [480, 800, 1100].filter(width => width < maxWidth);
  if (!variantWidths.includes(maxWidth)) variantWidths.push(maxWidth);
  for (const width of variantWidths) {
    const variant = await sharp(input, { failOn: "error" })
      .rotate()
      .resize({ width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: content.imageProcessing.quality, effort: 5 })
      .toBuffer();
    const extension = path.extname(outputPath);
    const variantPath = outputPath.slice(0, -extension.length) + `-${width}${extension}`;
    await writeFile(variantPath, variant);
    if (mirrorPublic) {
      const publicVariant = path.join(root, "public", path.relative(root, variantPath));
      await mkdir(path.dirname(publicVariant), { recursive: true });
      await writeFile(publicVariant, variant);
    }
  }
  const metadata = await sharp(result).metadata();
  process.stdout.write(`Created ${asset.image} — ${metadata.width}x${metadata.height}, ${result.length} bytes\\n`);
}
