import { useId, useState } from "react";
import { Toaster, toast } from "sonner";

export function ArchiveNote({ title = "Studio notes" }) {
  const toastId = useId();
  const [archived, setArchived] = useState(false);
  function restore() {
    setArchived(false);
    toast.dismiss(toastId);
  }
  function archive() {
    setArchived(true);
    toast(title + " Archived", {
      id: toastId, duration: 3600,
      action: { label: "Undo", onClick: restore }
    });
  }
  return <article className="note" data-part="note">
    <b>{title}</b>
    <span role="status">{archived ? "In the archive" : "In the worklist"}</span>
    <button data-part="action" onClick={archived ? restore : archive}>{archived ? "Restore from archive" : "Archive note"}</button>
  </article>;
}

export default function UndoToast() {
  return <>
    <ArchiveNote />
    <Toaster position="bottom-center" offset={8} mobileOffset={8} />
  </>;
}
