import { useEffect, useRef, useState } from "react";
import type { PublishedSettings } from "@appsy/app-config";
import { STICKY_TOP } from "./layout";

// A real phone's screen in CSS pixels (iPhone 15), drawn inside a bezel and scaled to the
// window's height, so the app lays out exactly as it does on a phone.
const SCREEN = { width: 390, height: 844 };
const BEZEL = 12;
const FRAME = {
  width: SCREEN.width + BEZEL * 2,
  height: SCREEN.height + BEZEL * 2,
};
const BOTTOM_GAP = 16;

// Not a real screen: the phone shows Home with its side menu open (apps/mobile/src/app/_layout.tsx).
export const MENU_PATH = "/menu";

// The phone frame: the phone app's web build in preview mode (routes/preview.$.tsx), sent
// the unsaved design as it changes (apps/mobile/src/app/_layout.tsx). Same origin only.
// With `inspecting` on, clicking a section in the phone selects it here instead of tapping
// it, and the selected section is outlined and scrolled into view
// (apps/mobile/src/lib/preview-inspector.ts). Older preview builds ignore those messages.
export function PhonePreview({
  settings,
  path,
  background,
  inspecting,
  selectedSectionId,
  onLocation,
  onSelect,
}: {
  settings: PublishedSettings | null;
  path: string | null;
  background: string;
  inspecting: boolean;
  selectedSectionId: string | null;
  onLocation: (path: string) => void;
  onSelect: (sectionId: string) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  // The page the phone shows, and the one it was last asked to open.
  const location = useRef<string | null>(null);
  const requested = useRef<string | null>(null);
  const handlers = useRef({ onLocation, onSelect });
  handlers.current = { onLocation, onSelect };
  // Goes up each time the phone app (re)loads and says it's ready.
  const [connection, setConnection] = useState(0);
  // The phone is added only once the listener below is on. Otherwise the server-rendered
  // page starts loading it before this code runs, and its "ready" is missed.
  const [listening, setListening] = useState(false);
  const [scale, setScale] = useState(0.7);

  useEffect(() => {
    const element = holder.current;
    const column = element?.parentElement;
    if (!element || !column) return;
    const fit = () => {
      // As tall as the window allows below the notes above the phone, so the whole phone
      // stays in view while it's sticky.
      const above =
        element.getBoundingClientRect().top -
        column.getBoundingClientRect().top;
      const byHeight =
        (window.innerHeight - STICKY_TOP - above - BOTTOM_GAP) / FRAME.height;
      const byWidth = column.clientWidth / FRAME.width;
      setScale(Math.max(0.5, Math.min(1, byHeight, byWidth)));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(column);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== frame.current?.contentWindow) return;
      const message = event.data as {
        source?: unknown;
        type?: unknown;
        path?: unknown;
        sectionId?: unknown;
      } | null;
      if (message?.source !== "appsy-preview") return;
      if (message.type === "ready") {
        location.current = null;
        requested.current = null;
        setConnection((count) => count + 1);
      } else if (
        message.type === "location" &&
        typeof message.path === "string"
      ) {
        location.current = message.path;
        // Pages passed on the way to the one the editor asked for don't count.
        if (requested.current !== null) {
          if (samePath(message.path, requested.current))
            requested.current = null;
          return;
        }
        handlers.current.onLocation(message.path);
      } else if (
        message.type === "select" &&
        typeof message.sectionId === "string"
      ) {
        handlers.current.onSelect(message.sectionId);
      }
    };
    window.addEventListener("message", onMessage);
    setListening(true);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (connection > 0 && settings)
      send(frame.current, { type: "design", settings });
  }, [connection, settings]);

  useEffect(() => {
    if (connection === 0 || !path) return;
    if (location.current !== null && samePath(location.current, path)) return;
    requested.current = path;
    send(frame.current, { type: "navigate", path });
  }, [connection, path]);

  useEffect(() => {
    if (connection > 0)
      send(frame.current, { type: "inspect", on: inspecting });
  }, [connection, inspecting]);

  useEffect(() => {
    if (connection > 0)
      send(frame.current, {
        type: "highlight",
        sectionId: selectedSectionId,
      });
  }, [connection, selectedSectionId]);

  return (
    <div
      ref={holder}
      style={{ width: FRAME.width * scale, height: FRAME.height * scale }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          width: FRAME.width,
          height: FRAME.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          border: `${BEZEL}px solid #1f2124`,
          borderRadius: 60,
          overflow: "hidden",
          background,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.18)",
        }}
      >
        {/* The status bar's place, with the camera cut-out, as on a real phone. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: 44,
            flexShrink: 0,
          }}
        >
          <div
            style={{
              width: 110,
              height: 30,
              borderRadius: 15,
              background: "#1f2124",
            }}
          />
        </div>
        {listening && (
          <iframe
            ref={frame}
            title="Phone preview"
            src="/preview/?preview=1"
            style={{ flex: 1, width: "100%", border: 0, display: "block" }}
          />
        )}
      </div>
    </div>
  );
}

function send(
  frame: HTMLIFrameElement | null,
  message: Record<string, unknown>,
) {
  frame?.contentWindow?.postMessage(
    { source: "appsy-editor", ...message },
    window.location.origin,
  );
}

export function samePath(a: string, b: string) {
  return decodePath(a) === decodePath(b);
}

export function decodePath(path: string) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
