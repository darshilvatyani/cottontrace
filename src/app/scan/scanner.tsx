"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, ArrowRight, CameraOff } from "lucide-react";
import { passportId } from "@/lib/passport-id";
import { useLocale } from "@/components/i18n-provider";
import { Button } from "@/components/ui";

type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

export function Scanner() {
  const router = useRouter();
  const hi = useLocale() === "hi";
  const [invalid, setInvalid] = useState(false);
  function openPassport(raw: string) {
    const key = passportId(raw);
    setInvalid(!key);
    if (key) router.push("/p/" + key);
  }
  const [id, setId] = useState("");
  const [camera, setCamera] = useState<"off" | "on" | "unsupported">("off");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  function stop() {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setCamera("off");
  }

  async function start() {
    setInvalid(false);
    const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
    if (!BD || !navigator.mediaDevices) return setCamera("unsupported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (!videoRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      streamRef.current = stream;
      setCamera("on");
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      const detector = new BD({ formats: ["qr_code"] });
      const tick = async () => {
        if (streamRef.current !== stream) return;
        const codes = await detector.detect(video).catch(() => []);
        if (streamRef.current !== stream) return;
        if (codes[0]) {
          stop();
          openPassport(codes[0].rawValue);
          return;
        }
        requestAnimationFrame(tick);
      };
      tick();
    } catch {
      stop();
      setCamera("unsupported");
    }
  }

  return (
    <div className="mt-8 space-y-4">
      <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-ink text-paper sm:aspect-[16/9]">
        <video ref={videoRef} className={camera === "on" ? "absolute inset-0 h-full w-full object-cover" : "hidden"} muted playsInline />
        {camera === "on" && <div className="absolute inset-[18%] rounded-3xl border-2 border-dashed border-turmeric" />}
        {camera !== "on" && (
          <div className="text-center">
            {camera === "unsupported" ? <CameraOff className="mx-auto text-paper/50" size={36} /> : <Camera className="mx-auto text-turmeric" size={36} />}
            <p className="mt-3 max-w-xs text-sm text-paper/60">
              {camera === "unsupported" ? (hi ? "कैमरा उपलब्ध नहीं है। नीचे पासपोर्ट आईडी लिखें।" : "Camera unavailable. Enter the ID below or use your phone’s camera app.") : (hi ? "कैमरे की तस्वीरें आपके फ़ोन पर ही रहती हैं।" : "Camera images stay on your device.")}
            </p>
            {camera === "off" && <Button variant="turmeric" className="mt-4" onClick={start}><Camera size={15} /> {hi ? "कैमरा शुरू करें" : "Start camera"}</Button>}
          </div>
        )}
      </div>
      {camera === "on" && <Button variant="outline" onClick={stop}>{hi ? "कैमरा बंद करें" : "Stop camera"}</Button>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          stop(); openPassport(id);
        }}
        className="flex gap-2"
      >
        <input value={id} onChange={(e) => setId(e.target.value)} aria-label={hi ? "पासपोर्ट आईडी" : "Passport ID"} placeholder="MP-COTTON-001" className="min-w-0 h-12 flex-1 rounded-full border border-line bg-card px-5 font-mono text-sm uppercase outline-none focus:border-indigo" />
        <Button type="submit" className="h-12 px-6">{hi ? "खोलें" : "Open"} <ArrowRight size={15} /></Button>
      </form>
      {invalid && <p role="alert" className="text-sm text-madder">{hi ? "पासपोर्ट आईडी या सही क्यूआर लिंक लिखें।" : "Enter a passport ID or a valid passport link."}</p>}
    </div>
  );
}
