import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FaFigma, FaGithub, FaBehance, FaApple, FaGooglePlay, FaLinkedin } from "react-icons/fa";
import Modal from "../../components/Modal";
import { ArrowLeft, ArrowRight, Globe, X, ChevronLeft, ChevronRight, Play, Swords, Compass, Quote, Users, Wrench, Sparkles } from "lucide-react";
import { useProjects, isRealUrl } from "../../lib/useProjects";
import { img } from "../../lib/assets";
import { doc, setDoc, increment } from "firebase/firestore";
import { db, isFirebaseConfigured } from "../../lib/firebase";
import { useIsAdmin } from "../../lib/useAdmin";

const linkIcon = (a) => (/figma/i.test(a.url) || a.icon === "figma" ? <FaFigma size={14} /> : /github\.com/i.test(a.url) ? <FaGithub size={14} /> : /behance/i.test(a.url) ? <FaBehance size={15} /> : /apps\.apple\.com|testflight|itunes\.apple|app ?store/i.test(a.url + " " + a.label) ? <FaApple size={16} /> : /play\.google\.com|google ?play/i.test(a.url + " " + a.label) ? <FaGooglePlay size={13} /> : <Globe size={14} />);

// "Name / link" -> { name, url }. The link may be a full URL or just a GitHub username.
export const member = (t) => {
  const m = String(t).match(/^(.*?)\s*[\/|]\s*((?:https?:\/\/|www\.)\S+|@?[\w-]+)\s*$/);
  if (!m || !m[1]) return { name: String(t).trim() };
  let url = m[2];
  if (!/^(https?:|www\.)/i.test(url)) url = "https://github.com/" + url.replace(/^@/, "");
  if (/^www\./i.test(url)) url = "https://" + url;
  return { name: m[1].trim(), url };
};
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
const memberIcon = (u) => (/github/i.test(u) ? <FaGithub size={13} /> : /behance/i.test(u) ? <FaBehance size={14} /> : /linkedin/i.test(u) ? <FaLinkedin size={13} /> : <Globe size={13} />);
const isProto = (p, a) => (p.volumeWarning || /duck/i.test(p.title || "")) && (/figma\.com\/proto/i.test(a.url) || /prototype/i.test(a.label || ""));
const real = (t) => (t && t !== "..." ? t : null);

export default function ProjectPage() {
  const { id } = useParams();
  const { projects } = useProjects();
  const [shot, setShot] = useState(0);
  const [box, setBox] = useState(null); // { list, i }
  const [loud, setLoud] = useState(null);
  const mediaRef = useRef(null);
  const shotsRef = useRef(null);
  const [fade, setFade] = useState(false);
  const [sp, setSp] = useSearchParams();
  const layout = ["a","b","c"].includes(sp.get("layout")) ? sp.get("layout") : "a";
  const [tab, setTab] = useState("adventure");
  const [open, setOpen] = useState("adventure");
  useEffect(() => {
    if (box === null) return;
    const n = box.list.length;
    const on = (e) => {
      if (e.key === "Escape") setBox(null);
      if (e.key === "ArrowRight") setBox((b) => ({ ...b, i: (b.i + 1) % n }));
      if (e.key === "ArrowLeft") setBox((b) => ({ ...b, i: (b.i - 1 + n) % n }));
    };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, [box]);
  const isAdmin = useIsAdmin();
  useEffect(() => { window.scrollTo(0, 0); setShot(0); }, [id]);
  useEffect(() => {
    if (!isFirebaseConfigured || isAdmin) return;
    try {
      const k = "viewed:" + id;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
      setDoc(doc(db, "views", id), { count: increment(1) }, { merge: true }).catch(() => {});
    } catch { /* ignore */ }
  }, [id, isAdmin]);

  const sorted = [...projects].sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  const i = sorted.findIndex((p) => p.id === id);
  const p = sorted[i];

  useLayoutEffect(() => {
    const el = shotsRef.current; if (!el) return;
    const upd = () => setFade(el.scrollWidth > el.clientWidth + 4 && el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    upd(); el.addEventListener("scroll", upd); window.addEventListener("resize", upd);
    return () => { el.removeEventListener("scroll", upd); window.removeEventListener("resize", upd); };
  });

  if (!p) {
    return (
      <div className="pp">
        <Link to="/" className="thin" style={{ display: "inline-flex" }}><ArrowLeft size={14} />Back to the sheet</Link>
        <h1 className="h1" style={{ marginTop: 24 }}>Quest not found</h1>
      </div>
    );
  }
  const prev = sorted[i - 1], next = sorted[i + 1];
  const images = [p.thumbnail, ...(p.gallery || [])].filter(Boolean);
  const hasVideo = !!real(p.video);
  // slot 0 is the video (if any); the rest are images
  const slots = [...(hasVideo ? ["__video__"] : []), ...images];
  const cur = slots[Math.min(shot, slots.length - 1)];
  const step = (d) => setShot((s) => (s + d + slots.length) % slots.length);
  const links = (p.actions || []).filter((a) => isRealUrl(a.url));
  const tools = Array.isArray(p.tools) ? p.tools : Array.isArray(p.techStack) ? p.techStack : [];
  const wires = (p.wireframes || []).filter((w) => /\.(png|jpe?g|webp|gif|svg|avif)(\?|$)|^https?:|^data:/i.test(w));
  const showTeam = p.hasTeam !== false && (p.team || []).length > 0;
  const adventure = real(p.adventure) || real(p.fullDescription) || real(p.shortDescription) || "Details coming soon.";
  const quest = real(p.quest) || (real(p.scenario) && p.scenario !== "Module brief" ? p.scenario : null);
  const openBox = (list, k) => setBox({ list, i: k });
  const Block = ({ title, children, style }) => (
    <section className="panel" style={{ padding: 20, ...style }}>
      <div className="eyebrow" style={{ fontSize: 12, letterSpacing: ".16em", color: "var(--muted)", marginBottom: 6 }}>{title}</div>
      {children}
    </section>
  );

  const partyEl = showTeam ? <div className="party">{p.team.map((t) => { const m = member(t); const inner = <><span className="party-av" aria-hidden="true">{initials(m.name)}</span><span>{m.name}</span></>; return m.url ? <a key={t} className="party-chip link" href={m.url} target="_blank" rel="noopener noreferrer" aria-label={`${m.name}, opens their profile`}>{inner}</a> : <span key={t} className="party-chip">{inner}</span>; })}</div> : null;
  const toolsEl = tools.length > 0 ? <div className="pp-pills">{tools.map((t) => <span className="pill" key={t}>{t}</span>)}</div> : null;
  const media = (
    <div className="pp-media" ref={mediaRef}>
          {slots.length === 0 ? <div className="media">{p.title} · images coming soon</div> : (
            <>
              <div className="pp-stage">
                {cur === "__video__" ? (
                  <video className="pp-video" src={img(p.video)} poster={images[0] ? img(images[0]) : undefined} autoPlay muted loop playsInline controls />
                ) : (
                  <button type="button" className="pp-main" onClick={() => openBox(images, images.indexOf(cur))} aria-label="Open image full size"><img src={img(cur)} alt={`${p.title} screenshot ${shot + 1}`} /><span className="pp-zoom">Click to enlarge</span></button>
                )}
                {slots.length > 1 && (
                  <>
                    <button type="button" className="pp-arrow pp-prev" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft size={22} /></button>
                    <button type="button" className="pp-arrow pp-next" aria-label="Next" onClick={() => step(1)}><ChevronRight size={22} /></button>
                  </>
                )}
              </div>
              {slots.length > 1 && (
                <div className={`shots ${fade ? "fade" : ""}`} ref={shotsRef}>{slots.map((s, k) => (
                  <button key={s + k} type="button" className="shot" aria-pressed={shot === k} aria-label={s === "__video__" ? "Show the video" : `Show image ${k + 1}`} onClick={() => setShot(k)}>
                    {s === "__video__" ? <span className="shot-vid"><Play size={18} />{p.videoKind === "mockup" ? "Mock-up" : "Demo"}</span> : <img src={img(s)} alt="" />}
                  </button>
                ))}</div>
              )}
            </>
          )}
        </div>
  );
  const hl = p.highlights || [];
  const refl = real(p.reflection);
  const story = real(p.fullDescription) && real(p.fullDescription) !== adventure ? p.fullDescription : null;
  const questEl = quest && (
    <div className="pp-quest"><span className="pp-quest-ico"><Swords size={20} /></span><div><div className="eyebrow" style={{ fontSize: 12, letterSpacing: ".16em" }}>The quest · the brief</div><p className="pp-quest-t">{quest}</p></div></div>
  );
  const Clamp = ({ text }) => { const [more, setMore] = useState(false); const long = text.length > 420; return (<div><p className={`lede pp-clamp ${long && !more ? "on" : ""}`} style={{ margin: 0 }}>{text}</p>{long && <button type="button" className="pp-more" onClick={() => setMore(!more)}>{more ? "Show less" : "Read more"}</button>}</div>); };
  const switcher = (
    <div className="pp-switch" role="group" aria-label="Preview layout">
      <span>Layout</span>
      {[["a", "Quest board"], ["b", "Storybook"], ["c", "Stat block"]].map(([k, n]) => <button key={k} type="button" aria-pressed={layout === k} onClick={() => setSp({ layout: k }, { replace: true })}>{k.toUpperCase()} · {n}</button>)}
    </div>
  );
  const A = (
    <>
      {questEl}
      <div className="pp-top pp-top-a">
        {media}
        <aside className="pp-rail">
          <div className="pp-tabs" role="tablist">
            {[["adventure", "Adventure"], hl.length ? ["highlights", "Highlights"] : null, refl ? ["reflection", "Reflection"] : null, showTeam || tools.length ? ["party", "Party & tools"] : null].filter(Boolean).map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}
          </div>
          <div className="pp-tabbody">
            {tab === "adventure" && <Clamp text={adventure} />}
            {tab === "highlights" && <ul className="pp-list">{hl.map((h) => <li key={h}>{h}</li>)}</ul>}
            {tab === "reflection" && <Clamp text={refl} />}
            {tab === "party" && <>{showTeam && <><div className="pp-sub">Party</div>{partyEl}</>}{toolsEl && <><div className="pp-sub">Tools</div>{toolsEl}</>}</>}
          </div>
        </aside>
      </div>
      {story && <section className="panel" style={{ padding: 20, marginBottom: 16 }}><div className="eyebrow pp-eb">The full story</div><Clamp text={story} /></section>}
    </>
  );
  const B = (
    <>
      <div className="pp-hero">{media}</div>
      {questEl && <div className="pp-pull">{questEl}</div>}
      <div className="pp-facts">
        <div><Compass size={16} /><span>Type</span><b>{p.type}</b></div>
        <div><Sparkles size={16} /><span>Year</span><b>{p.year}{p.status ? ` · ${p.status}` : ""}</b></div>
        {showTeam && real(p.role) && <div><Users size={16} /><span>My role</span><b>{p.role}</b></div>}
        {toolsEl && <div className="wide"><Wrench size={16} /><span>Tools</span>{toolsEl}</div>}
        {partyEl && <div className="wide"><Users size={16} /><span>Party</span>{partyEl}</div>}
      </div>
      <section className="pp-story"><div className="eyebrow pp-eb">The adventure</div><p className="pp-story-t">{adventure}</p>{story && <p className="lede" style={{ margin: "12px 0 0" }}>{story}</p>}</section>
      {hl.length > 0 && <div className="pp-cards">{hl.map((h, k) => <div className="pp-card" key={h}><span>{String(k + 1).padStart(2, "0")}</span><p>{h}</p></div>)}</div>}
      {refl && <blockquote className="pp-refl"><Quote size={22} /><p>{refl}</p><cite>My reflection</cite></blockquote>}
    </>
  );
  const sec = (k, title, body) => (
    <section className="pp-acc" key={k}><button type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? "" : k)}><span>{title}</span><ChevronRight size={18} /></button>{open === k && <div className="pp-acc-b">{body}</div>}</section>
  );
  const C = (
    <div className="pp-c">
      <aside className="pp-stat">
        <div className="pp-stat-row"><span>Type</span><b>{p.type}</b></div>
        <div className="pp-stat-row"><span>Year</span><b>{p.year}</b></div>
        {p.status && <div className="pp-stat-row"><span>Status</span><b>{p.status}</b></div>}
        {showTeam && real(p.role) && <div className="pp-stat-row"><span>My role</span><b>{p.role}</b></div>}
        {toolsEl && <div className="pp-stat-row col"><span>Tools</span>{toolsEl}</div>}
        {partyEl && <div className="pp-stat-row col"><span>Party</span>{partyEl}</div>}
      </aside>
      <div className="pp-c-main">
        {questEl}
        {media}
        <div className="pp-accs">
          {sec("adventure", "The adventure", <p className="lede" style={{ margin: 0 }}>{adventure}</p>)}
          {hl.length > 0 && sec("highlights", "Highlights", <ul className="pp-list">{hl.map((h) => <li key={h}>{h}</li>)}</ul>)}
          {refl && sec("reflection", "Reflection", <p className="lede" style={{ margin: 0 }}>{refl}</p>)}
          {story && sec("story", "The full story", <p className="lede" style={{ margin: 0 }}>{story}</p>)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="pp">
      <Link to="/" className="thin" style={{ display: "inline-flex" }}><ArrowLeft size={14} />Back to the sheet</Link>
      <div className="eyebrow" style={{ marginTop: 22 }}>{p.type} · {p.solution} · {p.year}{p.status ? ` · ${p.status}` : ""}</div>
      <div className="pp-head">
        <h1 className="h1" style={{ margin: 0 }}>{p.title}</h1>
        {links.length > 0 && (
          <div className="pp-links">
            {links.map((a, k) => isProto(p, a)
              ? <button type="button" key={a.url} className={k === 0 ? "solid" : "thin"} style={{ minHeight: 38 }} onClick={() => setLoud(a)}>{linkIcon(a)}{a.label}</button>
              : <a key={a.url} className={k === 0 ? "solid" : "thin"} style={{ minHeight: 38 }} href={a.url} target="_blank" rel="noopener noreferrer">{linkIcon(a)}{a.label}</a>)}
          </div>
        )}
      </div>
      {real(p.tagline) && <div className="sub">{p.tagline}</div>}
      {showTeam && real(p.role) && <div className="pp-role"><b>My role:</b> {p.role}</div>}
      {switcher}
      {layout === "a" ? A : layout === "b" ? B : C}
      {wires.length > 0 && (
        <Block title="Wireframes" style={{ marginBottom: 16 }}>
          <div className="wires">{wires.map((w, k) => <button key={w + k} type="button" className="wire" aria-label={`Open wireframe ${k + 1}`} onClick={() => openBox(wires, k)}><img src={img(w)} alt={`${p.title} wireframe ${k + 1}`} loading="lazy" /></button>)}</div>
          {real(p.wireframeNote) && <p className="lede" style={{ margin: "12px 0 0" }}>{p.wireframeNote}</p>}
        </Block>
      )}
      {box !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={(e) => e.target === e.currentTarget && setBox(null)}>
          <button type="button" className="lb-x" aria-label="Close" onClick={() => setBox(null)}><X size={20} /></button>
          {box.list.length > 1 && <button type="button" className="lb-n lb-prev" aria-label="Previous image" onClick={() => setBox({ ...box, i: (box.i - 1 + box.list.length) % box.list.length })}><ChevronLeft size={26} /></button>}
          <img src={img(box.list[box.i])} alt={`${p.title} image ${box.i + 1} of ${box.list.length}`} />
          {box.list.length > 1 && <button type="button" className="lb-n lb-next" aria-label="Next image" onClick={() => setBox({ ...box, i: (box.i + 1) % box.list.length })}><ChevronRight size={26} /></button>}
          <div className="lb-count">{box.i + 1} / {box.list.length}</div>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
        {prev ? <Link className="thin" to={`/project/${prev.id}`}><ArrowLeft size={14} />{prev.title}</Link> : <span />}
        {next ? <Link className="thin" to={`/project/${next.id}`}>{next.title}<ArrowRight size={14} /></Link> : <span />}
      </div>
      {loud && (
        <Modal title="Before you go in" onClose={() => setLoud(null)} actions={<><button type="button" className="solid" onClick={() => { window.open(loud.url, "_blank", "noopener,noreferrer"); setLoud(null); }}>Open the prototype</button><button type="button" className="thin" onClick={() => setLoud(null)}>Not now</button></>}>
          The clicks in this prototype are loud. Please turn your volume down to below 50% before you open it, to save your ears.
        </Modal>
      )}
    </div>
  );
}
