import sanitizeFilename from "sanitize-filename";

/**
 * Sanitize text input
 */
export const sanitizeText = (
  text: string
): string => {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[<>]/g, "");
};

/**
 * Sanitize long description
 */
export const sanitizeDescription = (
  text: string
): string => {
  return text
    .trim()
    .replace(/\s+/g, " ");
};

/**
 * Sanitize location
 */
export const sanitizeLocation = (
  location: string
): string => {
  return location
    .trim()
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ");
};

/**
 * Sanitize event title
 */
export const sanitizeTitle = (
  title: string
): string => {
  return title
    .trim()
    .replace(/[<>]/g, "")
    .slice(0, 150);
};

/**
 * Sanitize uploaded file name
 */
export const sanitizeFileName = (
  filename: string
): string => {
  return sanitizeFilename(filename);
};

/**sanitize email */
export const sanitizeEmail = (email: string = "") =>
  email
    .trim()
    .toLowerCase();

/**
 * Sanitize URL
 */
export const sanitizeUrl = (
  url: string
): string => {
  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== "http:" &&
      parsed.protocol !== "https:"
    ) {
      return "";
    }

    return parsed.toString();
  } catch {
    return "";
  }
};

/**
 * Convert number safely
 */
export const sanitizeNumber = (
  value: any
): number => {
  const num = Number(value);

  return isNaN(num)
    ? 0
    : Math.floor(num);
};