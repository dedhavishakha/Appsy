export const REMOVE_DIALOG_ID = "confirm-remove";

// Asks before a section or block is removed. Opened by a button with
// commandFor={REMOVE_DIALOG_ID}; Undo can bring it back afterwards too.
export function RemoveDialog({
  title,
  kind,
  onConfirm,
}: {
  // What's being removed, e.g. "Image banner"; null when nothing is waiting.
  title: string | null;
  kind: "section" | "block";
  onConfirm: () => void;
}) {
  return (
    <s-modal
      id={REMOVE_DIALOG_ID}
      heading={title ? `Remove ${title}?` : `Remove this ${kind}?`}
      size="small"
    >
      <s-paragraph>
        {kind === "section"
          ? "The section and its blocks come off this page. You can undo it until you close the editor."
          : "The block comes out of its section. You can undo it until you close the editor."}
      </s-paragraph>
      <s-button
        slot="primary-action"
        variant="primary"
        tone="critical"
        commandFor={REMOVE_DIALOG_ID}
        command="--hide"
        onClick={onConfirm}
      >
        Remove
      </s-button>
      <s-button
        slot="secondary-actions"
        commandFor={REMOVE_DIALOG_ID}
        command="--hide"
      >
        Cancel
      </s-button>
    </s-modal>
  );
}
