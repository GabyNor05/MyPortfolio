// Turns a project JSON (from Claude, a file, or an old export) into a clean "new project".
// Always ignored: id, category, views, created/updated stamps and any field the site does not use.
export const TYPES = ["UX Design", "Interactive Development", "Personal Project", "Hackathon"];
const KNOWN = ["title", "type", "solution", "year", "shortDescription", "fullDescription", "tagline", "role", "status", "hidden", "tools", "team", "highlights", "actions", "thumbnail", "gallery", "reflection", "adventure", "quest", "video", "wireframes", "wireframeNote", "hasTeam", "volumeWarning", "videoKind", "scenario", "logo"];
const IGNORED = ["id", "category", "views", "createdAt", "updatedAt", "created", "updated", "hasWires", "videoOn"];

const arr = (v) => (Array.isArray(v) ? v : typeof v === "string" ? v.split(/\n|,/) : v ? [v] : []);
const str = (v) => (v == null ? "" : typeof v === "string" ? v.trim() : String(v));
const imgs = (v) => arr(v).map((x) => (x && typeof x === "object" ? x.src || x.url || x.path || "" : str(x))).map(str).filter(Boolean);
const iconFor = (url, icon) => icon || (/figma/i.test(url) ? "figma" : /github/i.test(url) ? "github" : /behance/i.test(url) ? "behance" : /apple\.com/i.test(url) ? "apple" : /play\.google/i.test(url) ? "google" : "link");

export function normalizeProject(raw) {
  const warnings = [];
  let src = raw;
  if (Array.isArray(src)) { if (src.length > 1) warnings.push(`The file had ${src.length} projects; only the first one was imported.`); src = src[0]; }
  else if (src && Array.isArray(src.projects)) { if (src.projects.length > 1) warnings.push(`The file had ${src.projects.length} projects; only the first one was imported.`); src = src.projects[0]; }
  if (!src || typeof src !== "object") throw new Error("That file is not a project.");
  if (!str(src.title)) throw new Error('The JSON needs at least a "title".');

  const p = {};
  const ignored = Object.keys(src).filter((k) => !KNOWN.includes(k) && !["links", "figma", "github", "demo", "prototype", "team"].includes(k));
  if (src.id) warnings.push(`Ignored the id "${src.id}". A fresh one is made from the title when you save.`);
  const unknown = ignored.filter((k) => !IGNORED.includes(k));
  if (unknown.length) warnings.push(`Ignored fields the site does not use: ${unknown.join(", ")}.`);

  for (const k of ["title", "solution", "shortDescription", "fullDescription", "tagline", "role", "status", "reflection", "adventure", "quest", "wireframeNote", "scenario"]) p[k] = str(src[k]);
  p.thumbnail = imgs(src.thumbnail)[0] || "";
  p.logo = imgs(src.logo)[0] || "";
  p.gallery = imgs(src.gallery || src.images);
  p.wireframes = imgs(src.wireframes);
  p.video = str(src.video);
  p.videoKind = /mock/i.test(str(src.videoKind)) ? "mockup" : "demo";
  p.hidden = src.hidden === true || /^true$/i.test(str(src.hidden));
  p.volumeWarning = src.volumeWarning === true;
  p.year = Number(src.year) || new Date().getFullYear();

  // type: accept the exact name or a loose hint
  const t = str(src.type);
  p.type = TYPES.find((x) => x.toLowerCase() === t.toLowerCase()) || (/ux|design/i.test(t) ? "UX Design" : /hack/i.test(t) ? "Hackathon" : /personal/i.test(t) ? "Personal Project" : /dev|interactive/i.test(t) ? "Interactive Development" : "Interactive Development");
  if (!TYPES.some((x) => x.toLowerCase() === t.toLowerCase())) warnings.push(`Type "${t || "(none)"}" was not an exact match, so it was set to "${p.type}". Check it.`);

  p.tools = arr(src.tools).map(str).filter(Boolean);
  p.highlights = arr(src.highlights).map(str).filter(Boolean);
  // team: strings, "Name / url" strings, or {name,url}
  p.team = arr(Array.isArray(src.team) ? src.team : src.team ? [src.team] : []).map((m) => (m && typeof m === "object" ? (m.url ? `${str(m.name)} / ${str(m.url)}` : str(m.name)) : str(m))).filter(Boolean);
  if (typeof src.team === "string") p.team = src.team.split("\n").map(str).filter(Boolean);
  p.hasTeam = src.hasTeam !== undefined ? !!src.hasTeam : p.team.length > 0;
  if (!p.hasTeam) p.team = [];

  // links: actions[] / links[] as {label,url,icon} or "Label | url"; plus figma / github / demo / prototype shortcuts
  const acts = [];
  for (const a of arr(Array.isArray(src.actions) ? src.actions : Array.isArray(src.links) ? src.links : [])) {
    if (a && typeof a === "object") { const url = str(a.url); if (url) acts.push({ label: str(a.label) || "Link", icon: iconFor(url, a.icon), url }); }
    else { const [l, ...r] = str(a).split("|"); const url = r.join("|").trim(); if (url) acts.push({ label: l.trim(), icon: iconFor(url), url }); }
  }
  const quick = [["prototype", "Prototype"], ["demo", "Live demo"], ["github", "GitHub repo"], ["figma", "Figma file"]];
  for (const [k, label] of quick) { const url = str(src[k]); if (/^https?:/i.test(url) && !acts.some((a) => a.url === url)) acts.push({ label, icon: iconFor(url), url }); }
  p.actions = acts;
  if (acts.some((a) => /figma\.com\/design/i.test(a.url))) warnings.push("A link points to the Figma design file. Visitors usually want the prototype link instead.");

  // images that are file paths on this site: remind where they must exist
  const local = [p.thumbnail, ...p.gallery, ...p.wireframes].filter((x) => x && !/^(https?:|data:)/i.test(x));
  if (local.length) warnings.push(`${local.length} image path(s) point to files on the site (e.g. ${local[0]}). Upload them in the Media tab if they are not in the site yet.`);
  if (!p.thumbnail) warnings.push("No thumbnail given. Add one in Project info.");
  return { project: p, warnings };
}
