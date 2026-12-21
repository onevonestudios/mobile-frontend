"use client";

import { useEffect, useRef, useState } from "react";
import { MobileButton } from "@/components/ui/button";
import { Input, mobileField } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recordingError, recordingTypes, uploadVideo } from "@/lib/practice/pilot";

export function RecordingUpload({ id, refresh }: { id: string; refresh: () => void }) {
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  const [error, setError] = useState<string>();
  const [percent, setPercent] = useState<number>();
  const transfer = useRef<AbortController | null>(null);
  const busy = percent !== undefined;

  useEffect(() => () => {
    transfer.current?.abort();
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function upload() {
    if (!preview || transfer.current) return;
    const controller = new AbortController();
    transfer.current = controller;
    setError(undefined);
    setPercent(0);
    try {
      const { file } = preview;
      await uploadVideo(id, file, controller.signal, bytes => setPercent(Math.floor(100 * bytes / file.size)));
      refresh();
    } catch {
      if (!controller.signal.aborted) {
        setError("Upload interrupted. Check your connection and retry with the original file.");
        setPercent(undefined);
        refresh();
      }
    } finally {
      if (transfer.current === controller) transfer.current = null;
    }
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="practice-video">Preview your recording</Label>
      <p id="video-help">MP4, MOV or M4V up to 512 MiB. Use Wi-Fi and keep this page open. To resume, select the same video.</p>
      <Input type="file" id="practice-video" accept={recordingTypes.join(",")} className={mobileField} disabled={busy}
        aria-invalid={!!error} aria-describedby={error ? "video-help video-error" : "video-help"}
        onChange={event => {
          const file = event.target.files?.[0];
          const invalid = file && recordingError(file);
          setError(invalid);
          setPreview(file && !invalid ? { file, url: URL.createObjectURL(file) } : undefined);
        }} />
      {preview && (
        <>
          <video src={preview.url} controls playsInline aria-label="Local preview" className="max-h-72 w-full rounded-2xl" />
          <p>Check the whole video. If you see private details, leave without uploading.</p>
          <MobileButton disabled={busy} aria-busy={busy && percent !== 100} onClick={upload}>
            {busy ? percent === 100 ? "Uploaded" : `Uploading ${percent}%` : error ? "Retry upload" : "Upload privately"}
          </MobileButton>
          {busy && percent !== 100 && (
            <MobileButton tone="secondary" onClick={() => {
              transfer.current?.abort();
              transfer.current = null;
              setPercent(undefined);
            }}>Pause after this chunk</MobileButton>
          )}
        </>
      )}
      {error && <p id="video-error" role="alert" className="text-play-danger">{error}</p>}
    </div>
  );
}
