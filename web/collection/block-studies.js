"use strict";
const FABlockStudies = (() => {
  const patterns = new Set(["dots", "radial-dots", "vertical-dots", "grain-strips", "diagonal-lines", "grid-dots"]);
  const textEffects = new Set(["flip", "typewriter", "blur"]);
  const grain = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath fill='%23888' opacity='.17' filter='url(%23n)' d='M0 0h72v72H0z'/%3E%3C/svg%3E\")";
  const masks = {
    "diagonal-lines": "linear-gradient(90deg, black 5%, transparent 45% 55%, black 95%)",
    "grid-dots": "radial-gradient(ellipse at center, black 25%, transparent 80%)",
    "radial-dots": "radial-gradient(ellipse 56% 69% at center, black 16%, transparent 100%)",
    "vertical-dots": "linear-gradient(to bottom, black 8%, transparent 96%)"
  };

  // Use these declarations for both the rendered layer and the copyable CSS.
  function patternStyle(kind, spacing, masked) {
    const properties = ["position: absolute", "inset: 0", "z-index: -1", "pointer-events: none"];
    if (kind === "grain-strips") {
      properties.push("background-image: " + grain + ", linear-gradient(90deg, transparent, color-mix(in srgb, currentColor 12%, transparent) 96%, color-mix(in srgb, currentColor 24%, transparent))");
      properties.push("background-size: 72px 72px, " + spacing + "px 100%");
    } else if (kind === "diagonal-lines") {
      properties.push("background-image: repeating-linear-gradient(125deg, currentColor 0 1px, transparent 1px " + spacing + "px)", "opacity: 0.4");
    } else if (kind === "grid-dots") {
      const rule = "color-mix(in srgb, currentColor 23%, transparent)";
      properties.push("background-image: radial-gradient(circle at 1px 1px, currentColor 1.4px, transparent 1.6px), linear-gradient(to right, " + rule + " 1px, transparent 1px), linear-gradient(to bottom, " + rule + " 1px, transparent 1px)",
        "background-size: " + spacing + "px " + spacing + "px", "opacity: 0.65");
    } else {
      properties.push("background-image: radial-gradient(circle, currentColor 1px, transparent 1.3px)");
      properties.push("background-size: " + spacing + "px " + spacing + "px", "background-position: center", "opacity: 0.42");
    }
    if (masked && masks[kind]) properties.push("mask-image: " + masks[kind]);
    return properties.join(";\n  ") + ";";
  }

  function patternCSS(style) {
    return '.pattern-surface {\n  position: relative;\n  isolation: isolate;\n}\n\n.pattern-surface::before {\n  content: "";\n  ' + style + '\n}';
  }

  function pattern(stage, mini) {
    const strips = stage === "grain-strips";
    const spacing = strips ? 80 : stage === "grid-dots" ? 20 : 8;
    const style = patternStyle(stage, spacing, true);
    const layer = '<div class="block-pattern" aria-hidden="true" style="' + esc(style) + '"></div>';
    if (mini) return layer;
    const control = strips ? "Strip width" : stage === "diagonal-lines" ? "Line spacing" : stage === "grid-dots" ? "Grid spacing" : "Dot spacing";
    const toggle = masks[stage] ? '<label class="mask-control"><input type="checkbox" data-mask checked>Apply mask</label>' : "";
    return '<div class="block-surface">' + layer + '</div><div class="block-controls"><label class="spacing-control">' + control +
      '<input id="pattern-spacing" type="range" data-spacing min="' + (strips ? 32 : 4) + '" max="' + (strips ? 144 : 24) + '" step="' + (strips ? 8 : 1) + '" value="' + spacing + '" aria-valuetext="' + spacing + ' pixels"></label>' +
      '<output for="pattern-spacing" data-spacing-value>' + spacing + ' px</output>' + toggle + '</div>' +
      '<details class="block-css"><summary>CSS for this study</summary><p>Add <code>.pattern-surface</code> to a section or card. The pattern sits behind its content and uses its text color.</p>' +
      '<pre tabindex="0"><code>' + esc(patternCSS(style)) + '</code></pre><button type="button" data-copy-pattern>Copy CSS</button></details>';
  }

  function perspectiveCSS(tilt = 42, cell = 48) {
    return `.perspective-grid {
  --tilt: ${tilt}deg;
  --cell: ${cell}px;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 12rem;
  perspective: 520px;
}
.perspective-grid::before, .perspective-grid::after {
  content: "";
  position: absolute;
  z-index: -1;
  pointer-events: none;
  inset-inline: -35%;
  height: 80%;
  background-image: linear-gradient(to right, currentColor 1px, transparent 1px),
                    linear-gradient(to bottom, currentColor 1px, transparent 1px);
  background-size: var(--cell) calc(var(--cell) * .62);
  background-position: center;
  opacity: .46;
}
.perspective-grid::before {
  bottom: 50%;
  transform-origin: center bottom;
  transform: rotateX(calc(-1 * var(--tilt)));
  mask-image: linear-gradient(to top, transparent, black 75%);
}
.perspective-grid::after {
  top: 50%;
  transform-origin: center top;
  transform: rotateX(var(--tilt));
  mask-image: linear-gradient(to bottom, transparent, black 75%);
}`;
  }
  function perspective(mini) {
    if (!document.getElementById("perspective-grid-rules")) {
      const sheet = document.createElement("style");
      sheet.id = "perspective-grid-rules";
      sheet.textContent = perspectiveCSS();
      document.head.append(sheet);
    }
    const stage = '<div class="block-surface perspective-grid"></div>';
    if (mini) return stage;
    return stage + '<div class="block-controls"><label>Tilt <input type="range" id="grid-tilt" min="16" max="68" value="42"></label><output for="grid-tilt">42°</output>' +
      '<label>Cell width <input type="range" id="grid-cell" min="20" max="84" step="4" value="48"></label><output for="grid-cell">48 px</output></div>' +
      '<details class="block-css"><summary>CSS for this study</summary><p>Apply <code>.perspective-grid</code> to a section. Its two layers sit behind the content and inherit its text color.</p><pre tabindex="0"><code>' + esc(perspectiveCSS()) + '</code></pre><button type="button" data-copy-pattern>Copy CSS</button></details>';
  }
  const questions = [
    ["What is included?", "The layout, its interactive states, and the spacing between them."],
    ["Can I change the order?", "Yes. Each question and its answer move together."],
    ["Does it work with a keyboard?", "Focus a question and press Enter or Space to toggle it."]
  ];
  function faq(mini) {
    const rows = questions.map(([question, answer], i) => mini
      ? '<span>' + question + '</span>'
      : '<details' + (i === 0 ? ' open' : '') + '><summary>' + question + '</summary><p>' + answer + '</p></details>');
    return '<div class="block-faq"><strong>Questions</strong><div>' + rows.join("") + '</div></div>';
  }

  const footerGroups = [["Library", "Components", "Patterns"], ["Design", "Color", "Type"], ["Motion", "Timing", "Effects"], ["About", "Sources", "Credits"]];
  function footer(mini) {
    const groups = footerGroups.map(([heading, first, second]) => '<div><b>' + heading + '</b><span>' + first + '</span><span>' + second + '</span></div>');
    const signup = mini ? "" : '<form data-footer-signup><input required type="email" aria-label="Example newsletter email" placeholder="name@example.com"><button>Join</button><output aria-live="polite"></output></form>';
    return '<div class="block-footer"><div class="footer-signature"><strong>Fieldwork</strong><span>Studio notes</span>' + signup + '</div><div class="footer-columns">' + groups.join("") + '</div></div>';
  }

  function bento(kind) {
    const names = kind === "image-grid" ? ["Color", "Layout", "Type", "Motion", "Scale"] : ["Connect", "Measure", "Deploy", "Regions", "Release"];
    const cells = names.map((name, i) => '<div><i class="block-plate plate-' + i + '" aria-hidden="true"></i><span>' + name + '</span></div>');
    return '<div class="block-bento ' + kind + '">' + cells.join("") + '</div>';
  }

  function textSample(kind) {
    if (kind === "blur") return '<span class="block-words"><i>Form</i> <i>follows</i> <i>motion.</i></span>';
    if (kind === "flip") return '<span>Set in <span class="block-flip"><i>motion.</i><i>type.</i></span></span>';
    return '<span class="block-typewriter">Set in motion.</span>';
  }

  function content(kind, mini) {
    if (kind === "perspective-grid") return perspective(mini);
    if (patterns.has(kind)) return pattern(kind, mini);
    if (textEffects.has(kind)) {
      const stage = '<div class="block-surface block-text ' + kind + '">' + textSample(kind) + '</div>';
      return mini ? stage : stage + '<div class="block-controls replay-controls"><button type="button" data-replay>Replay animation</button></div>';
    }
    let sample;
    if (kind === "faq") sample = faq(mini);
    else if (kind === "footer") sample = footer(mini);
    else if (kind === "image-grid" || kind === "feature-grid") sample = bento(kind);
    else throw new Error("Unknown block study: " + kind);
    return '<div class="block-surface block-layout">' + sample + '</div>';
  }

  function thumbnail(row) {
    return '<div aria-hidden="true" class="block-mini">' + content(row.archiveStudy, true) + '</div>';
  }
  function figure(row) {
    return '<figure class="block-study" aria-label="' + esc(row.title) + ' study">' + content(row.archiveStudy, false) +
      '<figcaption>Form Archive study. The original block is available through Aceternity All-Access.</figcaption></figure>';
  }
  function bind(kind, copy) {
    const figure = document.querySelector(".block-study");
    if (!figure) return;
    if (kind === "footer") {
      figure.querySelector("[data-footer-signup]").onsubmit = event => {
        event.preventDefault();
        event.currentTarget.querySelector("output").textContent = "Example signup complete.";
      };
      return;
    }
    if (textEffects.has(kind)) {
      const stage = figure.querySelector(".block-text");
      figure.querySelector("[data-replay]").onclick = () => {
        for (const animation of stage.getAnimations({subtree: true})) {
          animation.currentTime = 0;
          animation.play();
        }
      };
      return;
    }
    if (kind === "perspective-grid") {
      const surface = figure.querySelector(".perspective-grid");
      const tilt = figure.querySelector("#grid-tilt"), cell = figure.querySelector("#grid-cell");
      const code = figure.querySelector(".block-css pre code");
      figure.querySelector(".block-controls").oninput = () => {
        surface.style.setProperty("--tilt", tilt.value + "deg");
        surface.style.setProperty("--cell", cell.value + "px");
        figure.querySelector('[for="grid-tilt"]').value = tilt.value + "°";
        figure.querySelector('[for="grid-cell"]').value = cell.value + " px";
        code.textContent = perspectiveCSS(tilt.value, cell.value);
      };
      figure.querySelector("[data-copy-pattern]").onclick = () => copy(code.textContent);
      return;
    }
    const spacing = figure.querySelector("[data-spacing]");
    if (!spacing) return;
    const mask = figure.querySelector("[data-mask]");
    const code = figure.querySelector(".block-css pre code");
    function update() {
      const style = patternStyle(kind, spacing.value, mask?.checked);
      figure.querySelector(".block-pattern").style.cssText = style;
      figure.querySelector("[data-spacing-value]").textContent = spacing.value + " px";
      spacing.setAttribute("aria-valuetext", spacing.value + " pixels");
      code.textContent = patternCSS(style);
    }
    spacing.oninput = update;
    if (mask) mask.onchange = update;
    figure.querySelector("[data-copy-pattern]").onclick = () => copy(code.textContent);
  }
  return {figure, thumbnail, bind};
})();
