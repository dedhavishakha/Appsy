import { useEffect, useState } from "react";

// The editor's columns, like Shopify's theme editor: sections on the left, the phone in the
// middle and the selected item's settings on the right. On narrower windows the settings
// open in place of the list (with a back arrow), and on narrow ones everything stacks.
// The side columns scroll on their own while the phone stays in view.

export const STICKY_TOP = 16;
// Wide enough for three columns; below TWO_COLUMNS everything is one column.
export const WIDE = 1200;
const TWO_COLUMNS = 880;

export const LAYOUT_CSS = `
  .appsy-editor { display: grid; gap: 16px; align-items: start; }
  .appsy-editor__preview { display: flex; flex-direction: column; align-items: center; gap: 12px; }
  @media (min-width: ${TWO_COLUMNS}px) {
    .appsy-editor { grid-template-columns: minmax(300px, 360px) minmax(0, 1fr); }
    .appsy-editor__preview, .appsy-editor__side { position: sticky; top: ${STICKY_TOP}px; }
    .appsy-editor__side {
      max-height: calc(100vh - ${STICKY_TOP * 2}px);
      overflow-y: auto;
      padding: 2px;
    }
  }
  @media (min-width: ${WIDE}px) {
    .appsy-editor {
      grid-template-columns: minmax(280px, 340px) minmax(0, 1fr) minmax(300px, 360px);
    }
  }
`;

// Whether the window is wide enough for the settings column. False on the server, so the
// first paint is the two-column layout until the browser says otherwise.
export function useWideWindow() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${WIDE}px)`);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}
