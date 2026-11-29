import { readFileSync } from "node:fs";

const terms = JSON.parse(readFileSync(new URL("../catalog/display-english.json", import.meta.url), "utf8"));

// The import files remain source records. Translate their presentation when building the offline site.
export function english(value) {
  if (typeof value === "string") {
    if (Object.hasOwn(terms, value)) return terms[value];
    return value.replace(/^([a-zA-Z0-9_.-]+) 설치 파일$/, "$1 install file");
  }
  if (Array.isArray(value)) return value.map(english);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [english(key), english(item)]));
}
