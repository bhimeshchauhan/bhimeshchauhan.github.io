import posts from "../data/blog";
import { slugify, parseDate } from "./blogSlug";

// Every post with its page address and ISO date. Array order is the display order (newest first).
export const allPosts = posts.map((p) => {
  const date = parseDate(p.dated);
  const slug = slugify(p.title);
  return { ...p, slug, path: `/blog/${slug}/`, iso: isNaN(date) ? null : date.toISOString().slice(0, 10) };
});
export const postById = (id) => allPosts.find((p) => p.id === id);
export const postPath = (id) => (postById(id) || {}).path || "/blog/";
