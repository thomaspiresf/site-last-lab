import React, { useEffect, useRef, useState } from "react";
import { X, Loader2, ImageIcon, Trash2 } from "lucide-react";
import { uploadPostCover } from "../../lib/api";

const MAX_LADO = 1920;

function tempo(s) {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const seg = Math.floor(s % 60);
  const dec = Math.floor((s % 1) * 10);
  return `${m}:${String(seg).padStart(2, "0")}.${dec}`;
}

// Escolhe um frame do vídeo para ser a capa no calendário. O frame é desenhado
// num canvas, vira JPEG, sobe para o Storage (bucket "media", pasta posts) e
// volta como URL para o editor gravar em media.cover.
export default function VideoCoverPicker({ media, onChange, onClose }) {
  const videoRef = useRef(null);
  const [duracao, setDuracao] = useState(0);
  const [atual, setAtual] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && !salvando && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, salvando]);

  const buscar = (t) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    v.currentTime = Math.max(0, Math.min(t, duracao || 0));
    setAtual(v.currentTime);
  };

  const passo = (delta) => buscar((videoRef.current?.currentTime || 0) + delta);

  const usarFrame = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    setSalvando(true);
    setErro("");
    try {
      v.pause();
      const escala = Math.min(1, MAX_LADO / Math.max(v.videoWidth, v.videoHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(v.videoWidth * escala);
      canvas.height = Math.round(v.videoHeight * escala);
      canvas.getContext("2d").drawImage(v, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve, reject) => {
        try {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Não deu para gerar a imagem."))), "image/jpeg", 0.88);
        } catch (err) {
          reject(err);
        }
      });
      const url = await uploadPostCover(blob);
      onChange({ ...media, cover: url, coverTime: Math.round(v.currentTime * 100) / 100 });
      onClose();
    } catch (err) {
      setErro(
        err?.name === "SecurityError"
          ? "O navegador bloqueou a captura deste vídeo (origem sem permissão). Suba o vídeo de novo por aqui e tente outra vez."
          : err?.message || "Não deu para salvar a capa."
      );
    }
    setSalvando(false);
  };

  const removerCapa = () => {
    const { cover, coverTime, ...resto } = media;
    onChange(resto);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => !salvando && onClose()}>
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-black">Capa do vídeo no calendário</h3>
          <button type="button" onClick={onClose} disabled={salvando} className="text-zinc-400 hover:text-black">
            <X size={18} />
          </button>
        </div>

        <div className="bg-black rounded-xl overflow-hidden flex items-center justify-center">
          <video
            ref={videoRef}
            src={media.dataUrl}
            crossOrigin="anonymous"
            preload="auto"
            muted
            playsInline
            className="max-h-[52vh] w-auto max-w-full"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              setDuracao(v.duration || 0);
              if (media.coverTime) v.currentTime = Math.min(media.coverTime, v.duration || 0);
            }}
            onTimeUpdate={(e) => setAtual(e.currentTarget.currentTime)}
            onSeeked={(e) => setAtual(e.currentTarget.currentTime)}
          />
        </div>

        <div className="space-y-1.5">
          <input
            type="range"
            min={0}
            max={duracao || 0}
            step={0.01}
            value={atual}
            onChange={(e) => buscar(Number(e.target.value))}
            className="w-full accent-black"
            aria-label="Momento do vídeo"
          />
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <div className="flex gap-1">
              <button type="button" onClick={() => passo(-1 / 30)} className="px-2 py-1 rounded-md border border-zinc-200 hover:border-zinc-400">
                − 1 frame
              </button>
              <button type="button" onClick={() => passo(1 / 30)} className="px-2 py-1 rounded-md border border-zinc-200 hover:border-zinc-400">
                + 1 frame
              </button>
            </div>
            <span className="tabular-nums">
              {tempo(atual)} / {tempo(duracao)}
            </span>
          </div>
        </div>

        {erro && <p className="text-xs text-red-600">{erro}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={usarFrame}
            disabled={salvando || !duracao}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-black text-white text-sm font-semibold disabled:opacity-40"
          >
            {salvando ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />}
            {salvando ? "Salvando..." : "Usar este frame como capa"}
          </button>
          {media.cover && (
            <button
              type="button"
              onClick={removerCapa}
              disabled={salvando}
              className="inline-flex items-center gap-2 px-3 py-2.5 rounded-[10px] text-sm font-medium text-zinc-500 hover:text-black"
            >
              <Trash2 size={14} />
              Voltar ao 1º frame
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-400">A capa fica valendo quando você salvar o post.</p>
      </div>
    </div>
  );
}
