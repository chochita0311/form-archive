import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";

export default function DialogDrawer() {
  const [position, setPosition] = useState("dialog");
  return <div className="study">
    <label>Placement <select data-preset="" value={position} onChange={event => setPosition(event.target.value)}>
      <option value="dialog">Center</option><option value="drawer">Right</option>
    </select></label>
    <Dialog.Root>
      <Dialog.Trigger data-preset-open="" className="launch" data-part="trigger">Open settings</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="scrim" data-part="overlay"/>
        <Dialog.Content className={"panel " + position} data-part="panel">
          <Dialog.Title>View settings</Dialog.Title>
          <Dialog.Description>Change this specimen placement using the control outside this panel.</Dialog.Description>
          <Dialog.Close>Close</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </div>;
}
