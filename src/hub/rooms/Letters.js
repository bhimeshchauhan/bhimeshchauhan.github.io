import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { letters } from "../data/letters";
import useLocal from "../useLocal";
import { Form, Remove, uid, today } from "../edit";
import { Button, GhostButton } from "../ui";
import { Wrap, Eyebrow, H2, Lede, Hand, Section, Reveal, glass, display, ink } from "../ui";

// Notes she chooses to save (not every draft) go through this function to a small, un-indexed table, so a note she
// saves shows up here again whenever either of you opens this page, on any device, without anyone having to redeploy.
export const NOTES_URL = process.env.GATSBY_NOTES_URL || "https://svrkaceygixujjakhfsl.functions.supabase.co/ash-notes";

const Envelope = styled.article`
  ${glass}
  margin-bottom: 1rem;
  overflow: hidden;
  position: relative;
  button.head {
    align-items: center; background: none; border: 0; color: inherit; cursor: pointer; display: flex; font: inherit; gap: 1rem; justify-content: space-between; padding: 1.2rem 1.4rem; text-align: left; width: 100%;
  }
  .date { color: var(--gold); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }
  .date em { color: inherit; font-style: normal; opacity: 0.6; margin-left: 0.5em; text-transform: none; }
  .title { color: var(--cream); display: block; font-family: ${display}; font-size: 1.6rem; font-weight: 600; line-height: 1.15; margin-top: 0.25rem; }
  .seal { align-items: center; background: radial-gradient(circle at 35% 30%, #e0596f, #a8243a 60%, #7a1628); border-radius: 50% 46% 52% 48%; box-shadow: 0 3px 8px rgba(0, 0, 0, 0.5), inset 0 -3px 5px rgba(0, 0, 0, 0.3), inset 0 2px 3px rgba(255, 200, 200, 0.4); color: rgba(255, 220, 225, 0.9); display: flex; flex: none; font-size: 1.1rem; height: 46px; justify-content: center; position: relative; transition: transform 0.6s cubic-bezier(.22,1,.36,1), opacity 0.4s; width: 46px; }
  .seal::before { border: 1.5px dashed rgba(255, 220, 225, 0.45); border-radius: 50%; content: ""; inset: 5px; position: absolute; }
  .seal::after { background: linear-gradient(115deg, transparent 47%, rgba(30, 8, 14, 0.85) 48.5%, rgba(30, 8, 14, 0.85) 51.5%, transparent 53%); content: ""; inset: 0; opacity: 0; position: absolute; transition: opacity 0.3s 0.2s; }
  &[data-open="true"] .seal { opacity: 0.55; transform: rotate(-16deg) scale(0.88) translateX(-4px); }
  &[data-open="true"] .seal::after { opacity: 1; }
  .paper {
    background:
      repeating-linear-gradient(97deg, rgba(80, 52, 18, 0.06) 0, rgba(80, 52, 18, 0.06) 1px, transparent 1px, transparent 6px),
      repeating-linear-gradient(7deg, rgba(80, 52, 18, 0.05) 0, rgba(80, 52, 18, 0.05) 1px, transparent 1px, transparent 8px),
      radial-gradient(circle at 8% 15%, rgba(70, 45, 15, 0.18), transparent 22%),
      radial-gradient(circle at 92% 8%, rgba(70, 45, 15, 0.14), transparent 26%),
      radial-gradient(circle at 75% 85%, rgba(70, 45, 15, 0.16), transparent 32%),
      radial-gradient(circle at 20% 92%, rgba(70, 45, 15, 0.12), transparent 28%),
      /* foxing: the brown age-spots real old paper gets */
      radial-gradient(circle at 34% 46%, rgba(100, 65, 25, 0.16), transparent 4%),
      radial-gradient(circle at 61% 71%, rgba(100, 65, 25, 0.14), transparent 3%),
      radial-gradient(circle at 48% 22%, rgba(100, 65, 25, 0.12), transparent 3%),
      radial-gradient(circle at 15% 60%, rgba(100, 65, 25, 0.13), transparent 3%),
      radial-gradient(circle at 80% 40%, rgba(100, 65, 25, 0.1), transparent 3%),
      linear-gradient(160deg, #e6cc96 0%, #d6b374 32%, #e9d29f 55%, #c9a05f 80%, #ddbf8c 100%);
    box-shadow: inset 0 0 80px rgba(70, 45, 15, 0.3), inset 0 0 2px rgba(255, 255, 255, 0.3);
    border: 1px solid rgba(90, 60, 20, 0.3);
    border-radius: 2px 7px 3px 8px / 6px 2px 8px 3px;
    color: #241a09;
    margin: 0 1rem 1rem;
    padding: clamp(1.4rem, 4vw, 2.4rem) clamp(1.3rem, 4vw, 2.2rem);
    position: relative;
  }
  /* a crease, as if the letter was once folded and kept in a pocket */
  .paper::before {
    background: linear-gradient(90deg, transparent, rgba(70, 45, 15, 0.16) 48%, rgba(255, 245, 220, 0.25) 50%, rgba(70, 45, 15, 0.16) 52%, transparent);
    content: ""; inset: 0; pointer-events: none; position: absolute;
  }
  /* two small repair patches, as if the letter had been mended and kept all these years */
  .patch {
    background: linear-gradient(155deg, #ead6a4, #c9a569);
    border: 1px dashed rgba(90, 60, 20, 0.45);
    box-shadow: 0 2px 6px rgba(40, 25, 8, 0.3), inset 0 0 10px rgba(90, 60, 20, 0.15);
    opacity: 0.85;
    pointer-events: none;
    position: absolute;
  }
  .patch-a { height: 46px; width: 64px; right: 10px; top: 14px; transform: rotate(-7deg); border-radius: 3px; }
  .patch-b { height: 34px; width: 50px; left: 18px; bottom: 22px; transform: rotate(5deg); border-radius: 3px; }
  .paper p { font-family: ${ink}; font-size: clamp(1.7rem, 4.2vw, 2.15rem); font-weight: 400; line-height: 1.35; color: #241a09; margin: 0 0 0.3em; text-shadow: 0 0 1px rgba(36, 26, 9, 0.5), 0.3px 0.4px 0 rgba(36, 26, 9, 0.35); white-space: pre-line; position: relative; }
  .paper p:first-of-type::first-letter { color: #5c2a1a; font-family: ${display}; font-size: 1.6em; font-style: italic; text-shadow: 0.5px 0.5px 0 rgba(36, 26, 9, 0.4); }
  .paper p:last-child { color: #5c2a1a; font-style: italic; margin-bottom: 0; }
  .paper p:last-child::before { content: "— "; }
  .paper .acts { align-items: center; display: flex; gap: 0.6rem; margin-top: 0.6rem; position: relative; }
`;

const nice = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" });
const toBody = (text) => text.trim().split(/\n{2,}/);

export default function Letters({ focusId } = {}) {
  const [open, setOpen] = useState(focusId || (letters[0] ? letters[0].id : null));
  const [mine, setMine] = useLocal("ash-hub-my-letters-v1", []); // her drafts, this device only, until she saves one
  const [remote, setRemote] = useState([]); // the notes she has saved, fetched fresh every time this page loads
  const [editing, setEditing] = useState(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [t, setT] = useState(""); const [b, setB] = useState("");

  useEffect(() => {
    let live = true;
    fetch(NOTES_URL).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { if (live) setRemote(d.notes || []); }).catch(() => {});
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById(`letter-card-${focusId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusId]);

  const remoteIds = new Set(remote.map((n) => n.id));
  const saved = remote.map((n) => ({ id: n.id, date: n.date, title: n.title || "A note from me", body: toBody(n.body), mine: true, posted: true }));
  const drafts = mine.filter((m) => !remoteIds.has(m.id)).map((m) => ({ ...m, posted: false }));
  const all = [...drafts, ...saved, ...letters];

  const resetForm = () => { setT(""); setB(""); setEditing(null); setComposeOpen(false); };
  const keepDraft = (e) => {
    e.preventDefault();
    if (!b.trim()) return;
    const id = editing || uid();
    setMine((l) => [{ id, date: today(), title: t.trim() || "A note from me", body: toBody(b), mine: true }, ...l.filter((x) => x.id !== id)]);
    setOpen(id); resetForm();
  };
  const save = async () => {
    if (!b.trim()) return;
    const id = editing || uid();
    const entry = { id, date: today(), title: t.trim() || "A note from me", body: b.trim() };
    const res = await fetch(NOTES_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) }).catch(() => null);
    if (!res || !res.ok) return; // offline or the function is down: nothing saved, nothing lost — she can try again
    setRemote((r) => [{ ...entry, updated_at: new Date().toISOString() }, ...r.filter((x) => x.id !== id)]);
    setMine((l) => l.filter((x) => x.id !== id)); // it now lives as a saved note, not a draft
    setOpen(id); resetForm();
  };
  const editThis = (l) => { setT(l.title); setB(l.body.join("\n\n")); setEditing(l.id); setComposeOpen(true); };
  const removeDraft = (id) => setMine((m) => m.filter((x) => x.id !== id));
  const removeSaved = (id) => {
    setRemote((r) => r.filter((x) => x.id !== id));
    fetch(`${NOTES_URL}?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
  };

  return (
    <>
      <Section >
          <Reveal>
            <Eyebrow>Letters</Eyebrow>
            <H2>Notes I wrote for you.</H2>
            <Lede>Open one whenever you like: on a good day, on a hard one, or on the train. <Hand>There will be more.</Hand></Lede>
          </Reveal>
          {all.map((l) => {
            const isOpen = open === l.id;
            return (
              <Reveal key={l.id}>
                <Envelope id={`letter-card-${l.id}`} data-open={isOpen}>
                  <button type="button" className="head" aria-expanded={isOpen} aria-controls={`letter-${l.id}`} onClick={() => setOpen(isOpen ? null : l.id)}>
                    <span><span className="date">{nice(l.date)}{l.mine && !l.posted ? <em>(draft)</em> : null}</span><span className="title">{l.title}</span></span>
                    <span className="seal" aria-hidden="true">♡</span>
                  </button>
                  {isOpen && (
                    <div className="paper" id={`letter-${l.id}`}>
                      <span className="patch patch-a" aria-hidden="true" />
                      <span className="patch patch-b" aria-hidden="true" />
                      {l.body.map((para, i) => <p key={i}>{para}</p>)}
                      {l.mine ? (
                        <div className="acts">
                          <GhostButton type="button" onClick={() => editThis(l)}>Edit this</GhostButton>
                        </div>
                      ) : null}
                      {l.mine ? <Remove type="button" style={{ position: "absolute", top: "0.8rem", right: "0.8rem" }} aria-label={l.posted ? "Delete this saved note" : "Delete this draft"} onClick={() => (l.posted ? removeSaved(l.id) : removeDraft(l.id))}>✕</Remove> : null}
                    </div>
                  )}
                </Envelope>
              </Reveal>
            );
          })}
          <div style={{ marginTop: "1rem" }}>
            <GhostButton type="button" aria-expanded={composeOpen} onClick={() => (composeOpen ? resetForm() : setComposeOpen(true))}>{composeOpen ? "Close" : "+ Write one back"}</GhostButton>
            {composeOpen && (
              <Form onSubmit={keepDraft}>
                <input aria-label="Title" placeholder="Title (optional)" value={t} onChange={(e) => setT(e.target.value)} />
                <textarea aria-label="Your letter" placeholder="Dear you…" value={b} onChange={(e) => setB(e.target.value)} />
                <div style={{ alignItems: "center", display: "flex", gap: "0.7rem" }}>
                  <Button type="submit">Keep as draft</Button>
                  <GhostButton type="button" onClick={save}>Save</GhostButton>
                </div>
              </Form>
            )}
          </div>
        </Section>

    </>
  );
}
