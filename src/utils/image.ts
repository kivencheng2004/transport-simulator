/**
 * Read a user-uploaded image file, downscale it to fit within `maxDim` pixels
 * on its longest side, and return a JPEG/PNG data URL.
 *
 * We use a canvas so the resulting data URL is bounded (logos in the company
 * panel don't need more than ~256 px) — important because we persist the
 * snapshot to localStorage, which has a hard 5-ish MB ceiling.
 *
 * @param file       The image file picked by the user.
 * @param maxDim     Maximum width/height in pixels. Defaults to 256.
 * @param mime       Output MIME type. "image/png" preserves transparency.
 */
export async function fileToDownscaledDataURL(
  file: File,
  maxDim = 256,
  mime: "image/png" | "image/jpeg" = "image/png",
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("不是图片文件");
  }

  const blobUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(blobUrl);
    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * ratio));
    const h = Math.max(1, Math.round(img.height * ratio));

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("无法创建 canvas context");
    // Smooth downscale.
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);

    // Quality only matters for jpeg; png ignores it.
    return canvas.toDataURL(mime, 0.92);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = src;
  });
}
