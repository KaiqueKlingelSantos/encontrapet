"use client";

import { useEffect, useRef, useState } from "react";

const MAX_SIDE = 1280;

/** Redimensiona e regrava como JPEG: arquivo menor e sem localização (EXIF). */
async function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), "image/jpeg", 0.85));
}

export function PhotoInput({ onPhoto, active = true }: { onPhoto: (photo: Blob) => void; active?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  // Saiu da etapa da foto: desliga a câmera.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- desligar o hardware da câmera é um efeito externo
  useEffect(() => { if (!active) setStream(null); }, [active]);

  function accept(photo: Blob) {
    setPreview(URL.createObjectURL(photo));
    setStream(null);
    setError("");
    onPhoto(photo);
  }

  async function openCamera() {
    setError(""); setReady(false);
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }));
    } catch {
      setError("Não foi possível abrir a câmera. Libere a permissão no navegador ou escolha uma foto da galeria.");
    }
  }

  async function capture() {
    const element = video.current!;
    try { accept(await toJpeg(element, element.videoWidth, element.videoHeight)); }
    catch { setError("Não foi possível capturar a foto. Tente novamente."); }
  }

  async function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      accept(await toJpeg(bitmap, bitmap.width, bitmap.height));
      bitmap.close();
    } catch { setError("Não consegui ler essa imagem. Use uma foto JPG, PNG ou WebP."); }
  }

  return (
    <div className="photo-input">
      {stream ? <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)} /> : preview ? <img src={preview} alt="Prévia da foto" /> : <div className="photo-empty">Mostre o animal de corpo inteiro, com boa luz</div>}
      <div className="actions">
        {stream ? (
          <>
            <button type="button" className="button" onClick={capture} disabled={!ready}>Tirar foto</button>
            <button type="button" className="button ghost" onClick={() => setStream(null)}>Cancelar</button>
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={openCamera}>{preview ? "Tirar outra" : "Abrir câmera"}</button>
            <label className="button ghost">Escolher da galeria<input type="file" accept="image/*" className="visually-hidden" onChange={(event) => pick(event.currentTarget)} /></label>
          </>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
