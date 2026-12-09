import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SOURCE_DIR = path.resolve('reference-assets', 'aurelia-residence');
const PUBLIC_ASSETS_DIR = path.resolve('public', 'assets');
const MANIFEST_PATH = path.resolve('src', 'data', 'asset-manifest.json');
const RUNTIME_MANIFEST_PATH = path.resolve('src', 'data', 'runtime-assets.json');

const ASSET_SPECS = [
  {
    id: 'asset-building-demo-hero',
    sourceFilename: 'building-front.png',
    targetSubdir: 'building',
    baseName: 'building-demo-hero',
    role: 'building-hero',
    deliveryPriority: 'hero-preload',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [{ entityType: 'building', entityId: 'aurelia-demo-residence' }],
    widths: [688, 1032, 1376, 2064],
    defaultWidth: 1376,
  },
  {
    id: 'asset-building-intro-poster',
    sourceFilename: 'entrance-gate.png',
    targetSubdir: 'building',
    baseName: 'building-demo-intro-poster',
    role: 'intro-video-poster',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [{ entityType: 'building', entityId: 'aurelia-demo-residence' }],
    widths: [688, 1032, 1376, 2064],
    defaultWidth: 1376,
  },
  {
    id: 'asset-building-demo-overview',
    sourceFilename: 'building-aerial.png',
    targetSubdir: 'building',
    baseName: 'building-demo-overview',
    role: 'building-overview',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [{ entityType: 'building', entityId: 'aurelia-demo-residence' }],
    widths: [688, 1032, 1376, 2064],
    defaultWidth: 1376,
  },
  {
    id: 'asset-floor-typical-overview',
    sourceFilename: 'floor-overview.png',
    targetSubdir: 'floors',
    baseName: 'floor-typical-overview',
    role: 'floor-overview',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'sample-unverified',
    parentEntities: [
      { entityType: 'floorTemplate', entityId: 'typical-residential-plate' },
      { entityType: 'floor', entityId: 'floor-01' },
      { entityType: 'floor', entityId: 'floor-02' },
    ],
    widths: [688, 1032, 1376, 2064, 2752],
    defaultWidth: 1376,
  },
  {
    id: 'asset-apartment-layout-a-isometric',
    sourceFilename: 'apartment-cutaway.png',
    targetSubdir: 'apartments',
    baseName: 'apartment-corner-isometric',
    role: 'apartment-isometric',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'sample-unverified',
    parentEntities: [
      { entityType: 'apartmentLayout', entityId: 'layout-corner-residence' },
      { entityType: 'apartment', entityId: 'apt-f01-a01' },
      { entityType: 'apartment', entityId: 'apt-f02-a01' },
    ],
    widths: [688, 1032, 1376, 2064, 2752],
    defaultWidth: 1376,
  },
  {
    id: 'asset-room-living-01',
    sourceFilename: 'living-room.png',
    targetSubdir: 'rooms',
    baseName: 'apartment-corner-living-01',
    role: 'room-gallery',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [
      { entityType: 'roomTemplate', entityId: 'living-salon' },
      { entityType: 'room', entityId: 'apt-f01-a01-living-salon' },
      { entityType: 'room', entityId: 'apt-f02-a01-living-salon' },
    ],
    widths: [688, 1032, 1376, 2064],
    defaultWidth: 1376,
  },
  {
    id: 'asset-building-intro-poster-mobile',
    sourceFilename: 'entrance-gate-mobile.png',
    targetSubdir: 'building',
    baseName: 'building-demo-intro-poster-mobile',
    role: 'intro-video-poster',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [{ entityType: 'building', entityId: 'aurelia-demo-residence' }],
    provenanceNotes:
      'Portrait 9:16 mobile entrance composite derived from entrance-gate.png (0.698x centered elevation matched to 1080x1920 mobile video frame 0); illustrative concept.',
    widths: [540, 720, 900, 1080],
    defaultWidth: 720,
  },
  {
    id: 'asset-building-demo-overview-mobile',
    sourceFilename: 'building-aerial-mobile.png',
    targetSubdir: 'building',
    baseName: 'building-demo-overview-mobile',
    role: 'building-overview',
    deliveryPriority: 'lazy-on-demand',
    approvalStatus: 'illustrative-concept',
    hotspotGeometryBasis: 'none',
    parentEntities: [{ entityType: 'building', entityId: 'aurelia-demo-residence' }],
    provenanceNotes:
      'Portrait 9:16 mobile building selector composite derived from approved building-aerial.png (0.698x centered elevation matched to 1080x1920 mobile video final frame 142); floor hotspots mathematically projected from 2752x1536 coordinates.',
    widths: [540, 720, 900, 1080],
    defaultWidth: 720,
  },
];

const WEBP_QUALITY = 82;
const AVIF_QUALITY = 62;

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

async function optimizeAsset(spec) {
  const sourcePath = path.join(SOURCE_DIR, spec.sourceFilename);
  const inputBuffer = await fs.readFile(sourcePath);
  const originalSha256 = createHash('sha256').update(inputBuffer).digest('hex');
  const metadata = await sharp(inputBuffer).metadata();

  if (!metadata.width || !metadata.height) {
    throw new Error(`Unable to read image dimensions for ${spec.sourceFilename}`);
  }

  const divisor = gcd(metadata.width, metadata.height);
  const aspectRatio = `${metadata.width / divisor}:${metadata.height / divisor}`;
  const aspectNumeric = Number((metadata.width / metadata.height).toFixed(6));

  const outDir = path.join(PUBLIC_ASSETS_DIR, spec.targetSubdir);
  await fs.mkdir(outDir, { recursive: true });

  // Strip unnecessary metadata and flatten opaque RGBA -> RGB to avoid dead alpha overhead.
  const stats = await sharp(inputBuffer).stats();
  const isOpaque = !metadata.hasAlpha || (stats.channels[3]?.min ?? 255) === 255;

  const derivatives = [];
  for (const targetWidth of spec.widths) {
    if ((targetWidth * metadata.height) % metadata.width !== 0) {
      throw new Error(
        `Width ${targetWidth} is not an exact integer aspect multiple for ${spec.sourceFilename} (${metadata.width}x${metadata.height})`,
      );
    }
    const targetHeight = (targetWidth * metadata.height) / metadata.width;
    const baseResized = sharp(inputBuffer)
      .rotate()
      .resize({
        width: targetWidth,
        height: targetHeight,
        fit: 'fill', // Exact aspect-matched resize with zero cropping
        kernel: sharp.kernel.lanczos3,
      });

    const pipeline = isOpaque ? baseResized.removeAlpha() : baseResized;

    const webpFilename = `${spec.baseName}-${targetWidth}w.webp`;
    const webpPath = path.join(outDir, webpFilename);
    const webpPublicPath = `/assets/${spec.targetSubdir}/${webpFilename}`;
    const webpInfo = await pipeline
      .clone()
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toFile(webpPath);

    derivatives.push({
      format: 'webp',
      width: webpInfo.width,
      height: webpInfo.height,
      aspectRatio,
      path: webpPublicPath,
      sizeBytes: webpInfo.size,
      quality: WEBP_QUALITY,
    });

    const avifFilename = `${spec.baseName}-${targetWidth}w.avif`;
    const avifPath = path.join(outDir, avifFilename);
    const avifPublicPath = `/assets/${spec.targetSubdir}/${avifFilename}`;
    const avifInfo = await pipeline
      .clone()
      .avif({ quality: AVIF_QUALITY, effort: 5 })
      .toFile(avifPath);

    derivatives.push({
      format: 'avif',
      width: avifInfo.width,
      height: avifInfo.height,
      aspectRatio,
      path: avifPublicPath,
      sizeBytes: avifInfo.size,
      quality: AVIF_QUALITY,
    });
  }

  return {
    id: spec.id,
    role: spec.role,
    deliveryPriority: spec.deliveryPriority,
    approvalStatus: spec.approvalStatus,
    isPlaceholder: false,
    isIllustrative: true,
    sourceKind: 'ai-concept-render',
    hotspotGeometryBasis: spec.hotspotGeometryBasis,
    parentEntities: spec.parentEntities,
    provenanceNotes:
      spec.provenanceNotes ??
      'User-supplied AI concept render (bottom-right Gemini mark preserved uncropped); architectural geometry unverified.',
    originalPath: `reference-assets/aurelia-residence/${spec.sourceFilename}`,
    originalFilename: spec.sourceFilename,
    originalMimeType: 'image/png',
    originalWidth: metadata.width,
    originalHeight: metadata.height,
    aspectRatio,
    aspectNumeric,
    svgViewBox: `0 0 ${metadata.width} ${metadata.height}`,
    originalSizeBytes: inputBuffer.byteLength,
    originalSha256,
    cropPreserved: true,
    alphaStripped: isOpaque && Boolean(metadata.hasAlpha),
    defaultSrc: `/assets/${spec.targetSubdir}/${spec.baseName}-${spec.defaultWidth}w.webp`,
    derivatives,
  };
}

async function collectVideoManifest() {
  const origPath = path.join(SOURCE_DIR, 'aurelia-residence-intro.mp4');
  const derivPath = path.join(
    PUBLIC_ASSETS_DIR,
    'video',
    'aurelia-residence-intro.mp4',
  );
  const videos = [];

  try {
    const origBuf = await fs.readFile(origPath);
    const derivBuf = await fs.readFile(derivPath);
    videos.push({
      id: 'asset-building-intro-clip',
      role: 'building-intro-video',
      approvalStatus: 'illustrative-concept',
      originalPath: 'reference-assets/aurelia-residence/aurelia-residence-intro.mp4',
      originalSizeBytes: origBuf.byteLength,
      originalSha256: createHash('sha256').update(origBuf).digest('hex'),
      durationSec: 7.833008,
      fps: 24,
      width: 1280,
      height: 720,
      derivativePath: '/assets/video/aurelia-residence-intro.mp4',
      derivativeSizeBytes: derivBuf.byteLength,
      derivativeSha256: createHash('sha256').update(derivBuf).digest('hex'),
      encodingSettings:
        'ffmpeg 9.1 libx264 high@4.0 yuv420p -vf scale=1280:720:flags=lanczos -crf 23 -preset slow -maxrate 2500k -bufsize 5000k -g 48 -keyint_min 24 -bf 2 -an -map_metadata -1 -movflags +faststart',
      ssimAllVsMaster: 0.928426,
      psnrAvgDbVsMaster: 31.942154,
    });
  } catch {
    // Video optional if not yet present locally.
  }
  try {
    const mobileOrigPath = path.join(SOURCE_DIR, 'aurelia-residence-intro-mobile.mp4');
    const mobileDerivPath = path.join(
      PUBLIC_ASSETS_DIR,
      'video',
      'aurelia-residence-intro-mobile.mp4',
    );
    const mobileOrigBuf = await fs.readFile(mobileOrigPath);
    const mobileDerivBuf = await fs.readFile(mobileDerivPath);
    videos.push({
      id: 'asset-building-intro-clip-mobile',
      role: 'building-intro-video-mobile',
      approvalStatus: 'illustrative-concept',
      originalPath: 'reference-assets/aurelia-residence/aurelia-residence-intro-mobile.mp4',
      originalSizeBytes: mobileOrigBuf.byteLength,
      originalSha256: createHash('sha256').update(mobileOrigBuf).digest('hex'),
      durationSec: 5.958333,
      fps: 24,
      width: 1080,
      height: 1920,
      derivativePath: '/assets/video/aurelia-residence-intro-mobile.mp4',
      derivativeSizeBytes: mobileDerivBuf.byteLength,
      derivativeSha256: createHash('sha256').update(mobileDerivBuf).digest('hex'),
      encodingSettings:
        'ffmpeg 9.1 libx264 high@4.0 yuv420p 1080x1920 -crf 25 -preset slow -maxrate 3500k -bufsize 7000k -g 48 -keyint_min 24 -bf 2 -an -map_metadata -1 -movflags +faststart',
      ssimAllVsMaster: 0.967403,
      psnrAvgDbVsMaster: 36.98015,
    });
  } catch {
    // Mobile video optional if not yet present locally.
  }
  return videos;
}

async function main() {
  const records = [];
  for (const spec of ASSET_SPECS) {
    const record = await optimizeAsset(spec);
    records.push(record);
    const webpDefault = record.derivatives.find(
      (d) => d.format === 'webp' && d.path === record.defaultSrc,
    );
    const avifDefault = record.derivatives.find(
      (d) =>
        d.format === 'avif' &&
        d.width === webpDefault?.width,
    );
    console.log(
      `${spec.sourceFilename} (${(record.originalSizeBytes / 1024 / 1024).toFixed(2)} MB) -> ${record.originalWidth}x${record.originalHeight} [${record.aspectRatio}] | default ${spec.defaultWidth}w: WebP ${(webpDefault.sizeBytes / 1024).toFixed(1)} KB, AVIF ${(avifDefault.sizeBytes / 1024).toFixed(1)} KB`,
    );
  }

  const videos = await collectVideoManifest();

  const manifest = {
    schemaVersion: 1,
    buildingId: 'aurelia-demo-residence',
    note: 'Originals in reference-assets/aurelia-residence/ are preserved untouched. Derivatives preserve exact source aspect ratio and uncropped framing.',
    assets: records,
    ...(videos.length > 0 ? { videos } : {}),
  };

  await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  const runtimeManifest = records.map((record) => ({
    id: record.id,
    role: record.role,
    approvalStatus: record.approvalStatus,
    isPlaceholder: record.isPlaceholder,
    isIllustrative: record.isIllustrative,
    originalWidth: record.originalWidth,
    originalHeight: record.originalHeight,
    defaultSrc: record.defaultSrc,
    derivatives: record.derivatives.map((d) => ({
      format: d.format,
      width: d.width,
      path: d.path,
    })),
  }));

  await fs.writeFile(
    RUNTIME_MANIFEST_PATH,
    `${JSON.stringify(runtimeManifest, null, 2)}\n`,
    'utf8',
  );
  console.log(
    `Wrote asset manifest to ${path.relative(process.cwd(), MANIFEST_PATH)} and runtime manifest to ${path.relative(process.cwd(), RUNTIME_MANIFEST_PATH)}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
