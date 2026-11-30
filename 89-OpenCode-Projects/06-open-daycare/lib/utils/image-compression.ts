import imageCompression from "browser-image-compression";

/**
 * Compress an image file for upload to Supabase Storage.
 * Resizes to max 1920px, targets ~0.5 MB, uses web worker.
 */
export async function compressImage(file: File): Promise<File> {
  const options = {
    maxSizeMB: 0.5,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
  };

  try {
    const compressed = await imageCompression(file, options);
    return compressed;
  } catch (error) {
    console.error("Image compression failed:", error);
    // Fallback: return original file if compression fails
    return file;
  }
}
