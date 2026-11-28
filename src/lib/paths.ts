export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function withBasePath(src: string): string {
  if (!src || src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
    return src;
  }
  if (BASE_PATH && src.startsWith(BASE_PATH)) {
    return src;
  }
  return `${BASE_PATH}${src.startsWith("/") ? src : `/${src}`}`;
}
