import { isPreview } from "@/lib/settings";

// The editor's select tool, like the inspector in Shopify's theme editor (apps/admin/app/
// components/editor/phone-preview.tsx). Preview mode only: while the editor has it on,
// clicking a section in the phone frame selects that section in the editor instead of
// pressing what's in it. The section selected in the editor gets an outline and scrolls into
// view. Phones never load any of this: isPreview is only true in the editor's web frame.

type State = {
  // Off until the editor turns it on, so an editor without the tool keeps a tappable preview.
  inspecting: boolean;
  selected: string | null;
  // Whether the selected section should scroll into view (not when it was just clicked).
  reveal: boolean;
};

let state: State = { inspecting: false, selected: null, reveal: false };
const listeners = new Set<() => void>();
// The section last clicked here, until the editor answers with its selection.
let clicked: string | null = null;

const OUTLINE = "#005bd3";

function update(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export function subscribeInspector(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function selectedSection() {
  return state.selected;
}

// Scrolls the phone screen so the section shows, unless it already does or the merchant just
// clicked it. Scrolls only the screen's own scroll area: the browser's scrollIntoView would
// move the editor's page too.
export function revealSection(element: HTMLElement | null) {
  if (!element || !state.reveal) return;
  const scroller = scrollParent(element);
  if (!scroller) return;
  const box = element.getBoundingClientRect();
  const view = scroller.getBoundingClientRect();
  if (box.top >= view.top && box.bottom <= view.bottom) return;
  scroller.scrollTo({ top: scroller.scrollTop + box.top - view.top, behavior: "smooth" });
}

function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = window.getComputedStyle(node);
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight)
      return node;
  }
  return null;
}

type EditorMessage =
  | { source: "appsy-editor"; type: "inspect"; on: boolean }
  | { source: "appsy-editor"; type: "highlight"; sectionId: string | null };

function install() {
  const style = document.createElement("style");
  style.textContent = `
    [data-appsy-inspect="on"] [data-appsy-section] { cursor: pointer; }
    [data-appsy-inspect="on"] [data-appsy-section]:hover::after,
    [data-appsy-section][data-appsy-selected="true"]::after {
      content: ""; position: absolute; inset: 0; pointer-events: none;
      border: 2px dashed ${OUTLINE};
    }
    [data-appsy-section][data-appsy-selected="true"]::after { border-style: solid; }
  `;
  document.head.appendChild(style);

  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    const message = event.data as Partial<EditorMessage> | null;
    if (message?.source !== "appsy-editor") return;
    if (message.type === "inspect") {
      const on = message.on === true;
      document.documentElement.dataset.appsyInspect = on ? "on" : "off";
      update({ inspecting: on });
    } else if (message.type === "highlight") {
      const selected = typeof message.sectionId === "string" ? message.sectionId : null;
      const reveal = selected !== clicked;
      clicked = null;
      update({ selected, reveal });
    }
  });

  // Capture phase on the window runs before React's handlers, which press buttons and links
  // on click (react-native-web's PressResponder), so nothing inside the section reacts.
  window.addEventListener(
    "click",
    (event) => {
      if (!state.inspecting || !(event.target instanceof Element)) return;
      const section = event.target.closest("[data-appsy-section]");
      const sectionId = section?.getAttribute("data-appsy-section");
      if (!sectionId) return;
      event.preventDefault();
      event.stopPropagation();
      clicked = sectionId;
      window.parent.postMessage(
        { source: "appsy-preview", type: "select", sectionId },
        window.location.origin,
      );
    },
    true,
  );
}

if (isPreview) install();
