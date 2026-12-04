"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, Loader2, X } from "lucide-react";

export function KioskQrScannerModal({
  open,
  onClose,
  onDetected,
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<"starting" | "scanning" | "error">(
    "starting"
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    async function startCamera() {
      setStatus("starting");
      setErrorMsg(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setErrorMsg(
          "Camera access is unavailable in this browser context (requires HTTPS or localhost)."
        );
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setStatus("scanning");
          rafId = requestAnimationFrame(scanFrame);
        }
      } catch {
        setStatus("error");
        setErrorMsg(
          "Could not access camera. Grant camera permission or search by Ticket Code instead."
        );
      }
    }

    function scanFrame() {
      if (cancelled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (
        video &&
        canvas &&
        video.readyState === video.HAVE_ENOUGH_DATA &&
        video.videoWidth > 0
      ) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
          });

          if (qr?.data) {
            cancelled = true;
            stream?.getTracks().forEach((t) => t.stop());
            onDetected(qr.data.trim());
            return;
          }
        }
      }

      rafId = requestAnimationFrame(scanFrame);
    }

    startCamera();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open, onDetected]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-bold">Scan Guest QR Ticket</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {status === "error" ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-950/50 p-6 text-center">
              <p className="text-sm font-medium text-rose-200">{errorMsg}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900"
              >
                Use Manual Search
              </button>
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <video
                ref={videoRef}
                playsInline
                muted
                className="aspect-video w-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Viewfinder guide */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-2xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.45)]" />
              </div>

              {status === "starting" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/80">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                  <p className="text-xs font-medium text-slate-300">
                    Starting tablet camera...
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="mt-4 text-center text-xs text-slate-400">
            Hold the attendee&apos;s QR code inside the green frame for instant
            check-in.
          </p>
        </div>
      </div>
    </div>
  );
}
