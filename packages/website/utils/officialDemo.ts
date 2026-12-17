export function isOfficialDemo(baseUrl?: string) {
  return /^https:\/\/blog-demo\.mereith\.com\/?$/i.test(baseUrl || "");
}
