import React from "react";

// Miniatura de uma mídia do calendário. Vídeo com capa escolhida (media.cover,
// um frame salvo como imagem) mostra a imagem; sem capa, mostra o primeiro frame
// do próprio vídeo, como antes.
export default function MediaThumb({ media, className, style }) {
  if (!media) return null;
  if (media.type === "video") {
    if (media.cover) return <img src={media.cover} alt="" className={className} style={style} />;
    return <video src={media.dataUrl} className={className} style={style} muted playsInline preload="metadata" />;
  }
  return <img src={media.dataUrl} alt="" className={className} style={style} />;
}
