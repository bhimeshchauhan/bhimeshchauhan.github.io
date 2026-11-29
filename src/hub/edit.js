import React, { useRef } from "react";
import styled from "styled-components";
import { GhostButton } from "./ui";

// Small tools that let Ash change things herself. Everything she adds is saved on her own device (see useLocal.js).

// A photo from her device, shrunk to fit and returned as a small JPEG data URL (so it fits in browser storage).
export function resizeImage(file, max = 640, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const today = () => new Date().toISOString().slice(0, 10);

export const field = {
  background: "rgba(255,255,255,.07)", border: "1px solid rgba(232,194,107,.35)", borderRadius: 12, color: "#f6efdc", font: "inherit", minHeight: 44, padding: "0 .9rem", width: "100%"
};
export const area = { ...field, minHeight: 96, padding: ".7rem .9rem", resize: "vertical" };

export const Form = styled.form`
  display: grid; gap: 0.6rem; margin-top: 1rem;
  input, textarea, select { background: rgba(255, 255, 255, 0.07); border: 1px solid rgba(232, 194, 107, 0.35); border-radius: 12px; color: var(--cream); font: inherit; min-height: 44px; padding: 0 0.9rem; width: 100%; }
  textarea { min-height: 96px; padding: 0.7rem 0.9rem; resize: vertical; }
  option { background: #0c1240; }
  .row { display: flex; flex-wrap: wrap; gap: 0.6rem; }
  .row > * { flex: 1 1 140px; }
`;

// A "+ Add" button that opens whatever form you give it.
export function Disclose({ label = "Add", children }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ marginTop: "1rem" }}>
      <GhostButton type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? "Close" : `+ ${label}`}</GhostButton>
      {open ? children(() => setOpen(false)) : null}
    </div>
  );
}

// A photo picker that hands back a resized data URL.
export function PhotoInput({ onPhoto, label = "Add a photo" }) {
  const ref = useRef(null);
  return (
    <>
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files && e.target.files[0]; if (f) { try { onPhoto(await resizeImage(f)); } catch (err) { /* not an image: ignore */ } } e.target.value = ""; }} />
      <GhostButton type="button" onClick={() => ref.current && ref.current.click()}>{label}</GhostButton>
    </>
  );
}

export const Remove = styled.button`
  background: rgba(0, 0, 0, 0.35); border: 0; border-radius: 999px; color: #f6efdc; cursor: pointer; font-size: 0.85rem; height: 28px; line-height: 1; width: 28px;
  &:hover { background: rgba(176, 38, 46, 0.85); }
`;
