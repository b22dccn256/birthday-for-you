// Process one photo at a time to bound canvas memory on phones.
export async function checkPhoto(src, optimize) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const edge = Math.max(image.naturalWidth, image.naturalHeight);
  // Leave PNG and WebP intact, including transparency and animated images.
  if (
    !optimize ||
    !src.startsWith("data:image/jpeg;") ||
    (edge <= 1920 && src.length < 700000)
  )
    return src;
  const canvas = document.createElement("canvas");
  try {
    const scale = Math.min(1, 1920 / edge);
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return src;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/jpeg", 0.86);
    return result.startsWith("data:image/jpeg;base64,") &&
      result.length < src.length
      ? result
      : src;
  } finally {
    canvas.width = canvas.height = 0;
  }
}
