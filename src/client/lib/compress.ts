import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from "@/shared/schemas";

export async function prepareDocumentFile(file: File): Promise<File> {
  if (
    !ALLOWED_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_MIME_TYPES)[number],
    )
  ) {
    throw new Error("Format berkas harus PDF, JPG, PNG, atau WebP.");
  }

  if (file.type === "application/pdf") {
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error("Ukuran PDF maksimal 2 MB.");
    }
    return file;
  }

  // Compress large images on canvas so uploads stay fast and well within 2 MB
  if (file.size <= 600 * 1024) {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  try {
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (!blob) return file;

    if (blob.size > MAX_FILE_SIZE_BYTES) {
      throw new Error("Ukuran gambar setelah kompresi masih melebihi 2 MB.");
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } finally {
    bitmap.close();
  }
}
