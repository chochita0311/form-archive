import { useEffect, useRef, useState } from "react";
import { Command } from "cmdk";

const commands = ["Copy color", "Save palette", "Play motion"];
export default function CommandMenu() {
  const [last, setLast] = useState("Awaiting command");
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  const input = useRef(null);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  function closeMenu() {
    setOpen(false);
    trigger.current?.focus();
  }
  return <>
    <button className="launcher" ref={trigger} data-part="trigger" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Close command menu" : "Open command menu"}</button>
    {open && <Command label="Specimen commands" loop onKeyDown={event => { if (event.key === "Escape") closeMenu(); }}>
      <Command.Input ref={input} data-part="input" placeholder="Search commands…" aria-label="Search commands"/>
      <Command.List data-part="results">
        <Command.Empty>No matching commands.</Command.Empty>
        {commands.map(label => <Command.Item key={label} value={label} onSelect={() => {
          setLast(label + " Selected");
          closeMenu();
        }}>{label}</Command.Item>)}
      </Command.List>
    </Command>}
    <output className="result" data-part="selection" role="status">{last}</output>
  </>;
}
