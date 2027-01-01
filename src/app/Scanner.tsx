import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Dialog } from '../design/Dialog';
import { readEarTagCode } from '../scan/barcode';
import { animalHash } from './herdList';
import { displayTag } from './movementInput';

/** Each look at the camera tries some angles, so it stays fast. */
const ANGLES = [[0], [-6, 6], [-12, 12], [-18, 18]];
const ALL_ANGLES = Array.from({ length: 23 }, (_, i) => (i - 11) * 4);
const PAUSE_MS = 60;
const HELP_AFTER_MS = 8000;
const MAX_SIZE = 1920;

/** Not in the type definitions yet, and only known to some phones */
type Torch = { torch?: boolean };

function cameraProblem(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') return 'Die Kamera ist für diese Seite nicht erlaubt. Erlaube sie in den Einstellungen des Browsers oder mach ein Foto.';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'Es wurde keine Kamera gefunden.';
  return 'Die Kamera lässt sich hier nicht öffnen. Mach stattdessen ein Foto.';
}

/** Copies part of the camera picture or a photo. Nothing leaves the device. */
function copyPixels(canvas: HTMLCanvasElement, source: CanvasImageSource, width: number, height: number, part: number): ImageData | undefined {
  const scale = Math.min(1, MAX_SIZE / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * part * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context || !canvas.width || !canvas.height) return undefined;
  context.drawImage(source, 0, (height * (1 - part)) / 2, width, height * part, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function Scanner({ onFound, onManual, onClose }: { onFound: (earTag: string) => void; onManual: () => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [track, setTrack] = useState<MediaStreamTrack>();
  const [light, setLight] = useState(false);
  const [needsHelp, setNeedsHelp] = useState(false);
  const [problem, setProblem] = useState<string>();
  const found = useRef(onFound);
  found.current = onFound;

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let stream: MediaStream | undefined;
    const canvas = document.createElement('canvas');
    const help = setTimeout(() => setNeedsHelp(true), HELP_AFTER_MS);

    function look(round: number) {
      const element = video.current;
      if (!active || !element) return;
      // The middle is what the person aims at.
      const pixels = element.videoWidth ? copyPixels(canvas, element, element.videoWidth, element.videoHeight, 0.5) : undefined;
      const earTag = pixels && readEarTagCode(pixels, ANGLES[round % ANGLES.length]!);
      if (earTag) found.current(displayTag(earTag));
      else timer = setTimeout(() => look(round + 1), PAUSE_MS);
    }

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        const element = video.current;
        // Closed while the browser was asking for permission
        if (!active || !element) return stream.getTracks().forEach((entry) => entry.stop());
        element.srcObject = stream;
        await element.play();
        setTrack(stream.getVideoTracks()[0]);
        look(0);
      } catch (error) {
        stream?.getTracks().forEach((entry) => entry.stop());
        if (active) setProblem(cameraProblem(error));
      }
    }
    void start();

    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(help);
      stream?.getTracks().forEach((entry) => entry.stop());
    };
  }, []);

  async function readPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    try {
      const photo = await createImageBitmap(file);
      const pixels = copyPixels(document.createElement('canvas'), photo, photo.width, photo.height, 1);
      const earTag = pixels && readEarTagCode(pixels, ALL_ANGLES);
      if (earTag) return onFound(displayTag(earTag));
    } catch {
      // Same advice as for a photo without a barcode
    }
    setProblem('Auf dem Foto ist kein Strichcode lesbar. Geh näher heran oder gib die Nummer von Hand ein.');
  }

  const hasLight = (track?.getCapabilities?.() as Torch | undefined)?.torch === true;

  return (
    <Dialog title="Ohrmarke scannen" onClose={onClose}>
      <div className="settings">
        {problem ? (
          <p className="error" role="alert">
            {problem}
          </p>
        ) : (
          <>
            <p role="status">
              {!track
                ? 'Kamera wird geöffnet …'
                : needsHelp
                  ? 'Noch nichts erkannt. Halte den Strichcode gerade und nah in den Rahmen. Schmutz oder Schatten stören.'
                  : 'Halte den Strichcode der Ohrmarke in den Rahmen.'}
            </p>
            <div className="camera">
              <video ref={video} playsInline muted aria-label="Bild der Kamera" />
            </div>
          </>
        )}
        <div className="row">
          {hasLight && (
            <button
              type="button"
              className="button-secondary"
              aria-pressed={light}
              onClick={() => void track?.applyConstraints({ advanced: [{ torch: !light } as MediaTrackConstraintSet] }).then(() => setLight(!light), () => undefined)}
            >
              {light ? 'Licht aus' : 'Licht an'}
            </button>
          )}
          {(problem || needsHelp) && (
            <label className="button-secondary file">
              Foto aufnehmen
              <input type="file" accept="image/*" capture="environment" onChange={(event) => void readPhoto(event)} />
            </label>
          )}
          <button type="button" className="button-text" onClick={onManual}>
            Von Hand eingeben
          </button>
        </div>
      </div>
    </Dialog>
  );
}

type ScanButtonProps = {
  children?: string;
  onFound: (earTag: string) => void;
  /** Leads to where the number can be typed, if that is not right here */
  onManual?: () => void;
};

/** Opens the camera, only on phones. */
export function ScanButton({ children = 'Ohrmarke scannen', onFound, onManual }: ScanButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="button-secondary scan narrow-only" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 7V3h4M18 3h4v4M22 17v4h-4M6 21H2v-4M6 7v10M10 7v10M13 7v10M18 7v10" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        {children}
      </button>
      {open && (
        <Scanner
          onClose={() => setOpen(false)}
          onManual={() => {
            setOpen(false);
            onManual?.();
          }}
          onFound={(earTag) => {
            setOpen(false);
            onFound(earTag);
          }}
        />
      )}
    </>
  );
}

/** Scans an ear tag and opens the page of the animal. */
export const ScanAnimal = () => (
  <ScanButton onFound={(earTag) => (location.hash = animalHash(earTag))} onManual={() => (location.hash = '#/tiere')} />
);
