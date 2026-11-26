"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, ImagePlus, RotateCcw, Trash2, X } from "lucide-react";
import { CurrentUserAvatar, ProfileAvatar } from "./profile-avatar";
import { useAppearance } from "./appearance-provider";
import { cropRectangle, validateImageFile } from "@/lib/image-validation";

export function ProfileImageEditor({ name }: { name?: string } = {}) {
  const { configured, account, avatarReference, saveAvatar } = useAppearance();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    if (!image || !canvas.current) return;
    const context = canvas.current.getContext("2d");
    const crop = cropRectangle(image.naturalWidth, image.naturalHeight, zoom, x, y);
    context?.clearRect(0, 0, 300, 300);
    context?.drawImage(image, crop.x, crop.y, crop.side, crop.side, 0, 0, 300, 300);
  }, [image, zoom, x, y]);
  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  function close() {
    dialog.current?.close();
    setImage(null);
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(""); setMessage("");
    const invalid = validateImageFile(file);
    if (invalid) { setError(invalid); return; }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    const url = URL.createObjectURL(file);
    objectUrl.current = url;
    const source = new Image();
    source.onload = () => {
      if (source.naturalWidth < 64 || source.naturalHeight < 64) { setError("Choose an image at least 64 × 64 pixels."); return; }
      setImage(source); setZoom(1); setX(0); setY(0); dialog.current?.showModal();
    };
    source.onerror = () => { setError("This image could not be opened. Try another JPG, PNG, or WebP file."); URL.revokeObjectURL(url); };
    source.src = url;
  }

  async function save() {
    if (!image) return;
    setBusy(true); setError("");
    try {
      const output = document.createElement("canvas"); output.width = 600; output.height = 600;
      const crop = cropRectangle(image.naturalWidth, image.naturalHeight, zoom, x, y);
      const context = output.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare this image.");
      context.drawImage(image, crop.x, crop.y, crop.side, crop.side, 0, 0, 600, 600);
      const blob = await new Promise<Blob>((resolve, reject) => output.toBlob((result) => result ? resolve(result) : reject(new Error("Could not prepare this image.")), "image/webp", .88));
      await saveAvatar(blob);
      close(); setMessage("Your profile picture was saved.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The photo could not be saved."); }
    finally { setBusy(false); }
  }

  async function remove() {
    setBusy(true); setError("");
    try { await saveAvatar(null); setConfirmRemove(false); setMessage("Profile picture removed. Your initials are shown again."); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "The photo could not be removed."); }
    finally { setBusy(false); }
  }

  return <section className="panel content-panel profile-photo-panel">
    <div className="photo-section-heading"><div><p className="eyebrow">A FAMILIAR FACE</p><h2>Your profile picture</h2><p>Make your workspace feel more like you.</p></div><Camera size={20} /></div>
    <div className="profile-photo-controls">{name ? <ProfileAvatar name={name} reference={avatarReference} large /> : <CurrentUserAvatar large />}<div><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Upload profile picture" onChange={choose} /><button type="button" className="button button-primary" onClick={() => input.current?.click()} disabled={busy || (configured && !account)}><ImagePlus size={15} />{avatarReference ? "Change photo" : "Upload photo"}</button>{avatarReference && <button type="button" className="text-button photo-remove" onClick={() => setConfirmRemove(true)} disabled={busy}><Trash2 size={13} />Remove</button>}<p className="field-help">JPG, JPEG, PNG or WebP · up to 5 MB.<br />Crop and reposition before saving.</p></div></div>
    {configured && !account && <p className="notice">Sign in to upload a photo to your account.</p>}
    {confirmRemove && <div className="photo-remove-confirm"><p>Remove your current profile picture?</p><button className="button button-danger" type="button" onClick={remove} disabled={busy}>{busy ? "Removing…" : "Remove photo"}</button><button className="text-button" type="button" onClick={() => setConfirmRemove(false)}>Keep photo</button></div>}
    {error && !image && <p className="form-error" role="alert">{error}</p>}{message && <p className="save-message" role="status">{message}</p>}
    <dialog ref={dialog} className="crop-dialog" aria-labelledby="crop-heading" onCancel={(event) => { if (busy) event.preventDefault(); else close(); }}>
      <div className="crop-heading"><div><p className="eyebrow">YOUR PICTURE, YOUR WAY</p><h2 id="crop-heading">Find your best frame.</h2></div><button className="icon-button" type="button" aria-label="Close photo editor" onClick={close} disabled={busy}><X size={20} /></button></div>
      <div className="crop-preview"><canvas ref={canvas} width={300} height={300} aria-label="Cropped profile picture preview" /></div>
      <div className="crop-sliders">{[{ label: "Zoom", value: zoom, set: setZoom, min: 1, max: 3, step: .02 }, { label: "Horizontal position", value: x, set: setX, min: -1, max: 1, step: .02 }, { label: "Vertical position", value: y, set: setY, min: -1, max: 1, step: .02 }].map((control) => <label key={control.label}><span>{control.label}</span><input type="range" min={control.min} max={control.max} step={control.step} value={control.value} onChange={(event) => control.set(Number(event.target.value))} disabled={busy} /></label>)}</div>
      {error && image && <p className="form-error" role="alert">{error}</p>}
      <div className="crop-actions"><button className="text-button" type="button" onClick={() => { setZoom(1); setX(0); setY(0); }} disabled={busy}><RotateCcw size={13} />Reset crop</button><button className="button button-secondary" type="button" onClick={close} disabled={busy}>Cancel</button><button className="button button-primary" type="button" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save photo"}</button></div>
    </dialog>
  </section>;
}
