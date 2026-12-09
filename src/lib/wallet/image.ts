import { MAX_SCREENSHOT_BYTES, SCREENSHOT_TYPES } from "./validate";

/**
 * Checks the file type and size, then shrinks the picture to a small JPEG so it fits in
 * browser storage. Returns a data URL.
 */
export async function prepareScreenshot(file: File): Promise<string> {
  if (!SCREENSHOT_TYPES.includes(file.type)) throw new Error("Choose a JPG, PNG or WEBP picture.");
  if (file.size > MAX_SCREENSHOT_BYTES) throw new Error("That picture is larger than 5MB. Choose a smaller one.");

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("That file could not be read as a picture."));
      el.src = url;
    });
    const max = 1000;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot process pictures.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}
