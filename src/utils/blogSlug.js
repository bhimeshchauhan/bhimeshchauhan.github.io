// Shared by gatsby-node (CommonJS) and the site code: one place that turns a post into its URL slug and date.
const slugify = (title) => {
  const s = title.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (s.length <= 82) return s;
  const cut = s.slice(0, 82);
  return cut.slice(0, Math.max(cut.lastIndexOf("-"), 40));
};
const parseDate = (dated) => new Date(dated.split(" - ")[0].replace(/(\d+)(st|nd|rd|th)/, "$1"));
module.exports = { slugify, parseDate };
