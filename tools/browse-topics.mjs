export function createTopicIndex(definitions) {
  const routes = {}, labels = {}, membership = new Map();
  for (const [family, topics] of Object.entries(definitions)) {
    routes[family] = topics.map(topic => topic.id);
    for (const {id, title, description, members} of topics) {
      labels[id] = {title, description};
      for (const key of members || []) {
        if (membership.has(key)) throw Error("Duplicate browse topic for " + key);
        membership.set(key, id);
      }
    }
  }

  function describe(key, provider, record) {
    const {kind, group, id} = record;
    if (kind === "stack" || kind === "guide") {
      let topic, subtopic;
      if (kind === "stack") {
        topic = "framework";
        subtopic = group;
      } else if (provider === "uupm") {
        topic = id.startsWith("react-performance-") ? "performance" : "interface";
        subtopic = group;
      } else if (provider === "jakub" && ["Skills", "Outtrue"].includes(group)) {
        topic = group === "Skills" ? "skills" : "lint";
      } else if (provider === "pick-ui-library") {
        topic = "libraries";
        subtopic = group;
      } else {
        topic = "reading";
      }
      return {topic, subtopic, summary: record.guidance?.purpose || record.description, deprecated: record.fields?.Status === "deprecated" || undefined};
    }
    if (kind !== "component" && kind !== "icon") return {};
    let topic = membership.get(key);
    if (!topic) {
      // A newly imported record is still available before its editorial topic is assigned.
      topic = "other-" + kind;
      if (!labels[topic]) {
        labels[topic] = {title: kind === "icon" ? "Other icons" : "Other components"};
        routes[kind].push(topic);
      }
    }
    if (record.glyph) return {topic, glyphPath: "glyphs/regular/" + record.glyph + ".svg"};
    if (record.vector) return {topic, glyphPath: "radix-icons/" + id + ".svg"};
    return {topic};
  }
  return {routes, labels, describe};
}
