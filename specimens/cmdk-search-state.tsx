import { Command, useCommandState } from "cmdk";
import React from "react";

function EmptyResult() {
  const search = useCommandState(state => state.search);
  return <Command.Empty>No results found for “{search}”.</Command.Empty>;
}

export default function SearchState() {
  const [choice, setChoice] = React.useState("");
  return (
    <Command label="Print commands" className="command-study">
      <Command.Input aria-label="Search commands" placeholder="Search commands…" />
      <Command.List>
        <EmptyResult />
        {["New edition", "Duplicate proof", "Export PDF"].map(name => (
          <Command.Item key={name} value={name} onSelect={() => setChoice(name)}>{name}</Command.Item>
        ))}
      </Command.List>
      {choice && <output>Selected {choice}</output>}
    </Command>
  );
}
