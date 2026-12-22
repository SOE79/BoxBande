"use client";
import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "./ui/button";

export function PhotoCamera({
  onCapture,
  close,
  disabled,
}: {
  onCapture: (photo: Blob) => void;
  close: () => void;
  disabled: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const preview = video.current;
    let active = true;
    let stream: MediaStream | undefined;
    async function start() {
      if (!preview || !navigator.mediaDevices?.getUserMedia) {
        setError("Die Kameravorschau ist in diesem Browser nicht verfügbar.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        preview.srcObject = stream;
        await preview.play();
      } catch {
        stream?.getTracks().forEach((track) => track.stop());
        if (active)
          setError(
            "Kamerazugriff nicht möglich. Prüfe die Kamerafreigabe oder verwende die Handykamera unten.",
          );
      }
    }
    void start();
    return () => {
      active = false;
      stream?.getTracks().forEach((track) => track.stop());
      if (preview) preview.srcObject = null;
    };
  }, []);

  function takePhoto() {
    const frame = video.current;
    if (!frame?.videoWidth || !frame.videoHeight) return;
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      1400 / Math.max(frame.videoWidth, frame.videoHeight),
    );
    canvas.width = Math.max(1, Math.round(frame.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(frame.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Aufnahme fehlgeschlagen.");
      return;
    }
    context.drawImage(frame, 0, 0, canvas.width, canvas.height);
    setCapturing(true);
    canvas.toBlob(
      (photo) => {
        if (!video.current) return;
        setCapturing(false);
        if (photo) onCapture(photo);
        else setError("Aufnahme fehlgeschlagen.");
      },
      "image/jpeg",
      0.9,
    );
  }

  return (
    <div className="camera">
      <video
        ref={video}
        muted
        playsInline
        aria-label="Kameravorschau"
        hidden={!!error}
        onPlaying={() => setReady(true)}
      />
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        !ready && <p role="status">Kamera wird geöffnet …</p>
      )}
      <div className="camera-actions">
        <Button
          type="button"
          disabled={!ready || capturing || disabled || !!error}
          onClick={takePhoto}
        >
          <Camera size={18} aria-hidden="true" /> Auslösen
        </Button>
        <Button type="button" variant="outline" onClick={close}>
          Kamera schließen
        </Button>
      </div>
    </div>
  );
}
