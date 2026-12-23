export function safeUrl(url) {
  const s = String(url || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s) || s.startsWith("/")) return s;
  return "";
}

export function toEmbedUrl(url) {
  const s = safeUrl(url);
  if (!s) return "";
  const ytMatch = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  const vimeoMatch = s.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return s;
}

export function initials(name) {
  return String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function statusBadgeClass(status) {
  const map = {
    published: "text-bg-success",
    completed: "text-bg-success",
    active: "text-bg-success",
    graded: "text-bg-success",
    pending: "text-bg-warning",
    submitted: "text-bg-primary",
    draft: "text-bg-secondary",
    rejected: "text-bg-danger",
    suspended: "text-bg-danger",
    cancelled: "text-bg-danger",
  };
  return map[status] || "text-bg-secondary";
}

export const COURSE_CATEGORIES = [
  "Web Development",
  "Design",
  "Data Science",
  "Mobile",
  "Business",
  "DevOps",
];
