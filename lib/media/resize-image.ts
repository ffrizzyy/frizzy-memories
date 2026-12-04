import {
  IMAGE_INPUT_MAX_BYTES,
  IMAGE_MAX_EDGE,
  IMAGE_QUALITY,
  IMAGE_STORED_MAX_BYTES,
  THUMB_MAX_EDGE,
  isAllowedImageInput,
} from "./limits";

export type ResizedImage = {
  image: Blob;
  thumb: Blob;
  width: number;
  height: number;
};

export function fitWithin(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("image dimensions must be positive numbers");
  }
  if (!Number.isFinite(maxEdge) || maxEdge <= 0) {
    throw new Error("max edge must be a positive number");
  }
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decode(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to the <img> path for formats createImageBitmap rejects.
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () =>
      resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
        release: () => URL.revokeObjectURL(url),
      });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("this browser cannot decode that image"));
    };
    image.src = url;
  });
}

function encodeJpeg(
  source: CanvasImageSource,
  width: number,
  height: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas is not available in this browser");
  context.drawImage(source, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("could not encode the image"));
      },
      "image/jpeg",
      IMAGE_QUALITY,
    );
  });
}

/**
 * Browser-side resize. Re-encoding as JPEG strips EXIF (location, camera) and
 * applies the orientation the decoder reported.
 */
export async function resizeImageFile(file: File): Promise<ResizedImage> {
  if (!isAllowedImageInput(file.type)) {
    throw new Error("unsupported image type");
  }
  if (file.size > IMAGE_INPUT_MAX_BYTES) {
    throw new Error("image is larger than 15 MB");
  }

  const decoded = await decode(file);
  try {
    const full = fitWithin(decoded.width, decoded.height, IMAGE_MAX_EDGE);
    const image = await encodeJpeg(decoded.source, full.width, full.height);
    if (image.size > IMAGE_STORED_MAX_BYTES) {
      throw new Error("image is still larger than 1.5 MB after resizing");
    }

    const thumbBox = fitWithin(decoded.width, decoded.height, THUMB_MAX_EDGE);
    const thumb = await encodeJpeg(decoded.source, thumbBox.width, thumbBox.height);

    return { image, thumb, width: full.width, height: full.height };
  } finally {
    decoded.release();
  }
}
