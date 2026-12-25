/* Small pieces the whole app is built from: elements, buttons, icons and the
   panels that open over a page or a game. */
(() => {
  "use strict";

  const ICONS = {
    pause: `<path d="M8 5v14M16 5v14"/>`,
    undo: `<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>`,
    hint: `<path d="M9 18h6M10 21h4M12 3a6.5 6.5 0 0 0-4 11.6c.8.7 1 1.4 1 2.4h6c0-1 .2-1.7 1-2.4A6.5 6.5 0 0 0 12 3Z"/>`,
    look: `<rect x="3.5" y="6.5" width="10" height="14" rx="2" transform="rotate(-10 8.5 13.5)"/><path d="M12.5 4.2l5.8 1.5a2 2 0 0 1 1.4 2.5l-2.6 9.5"/>`,
    help: `<circle cx="12" cy="12" r="9"/><path d="M9.3 9.5a2.7 2.7 0 1 1 4 2.4c-.9.5-1.3 1-1.3 2M12 17v.1"/>`,
    camera: `<path d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>`,
    close: `<path d="M6 6l12 12M18 6L6 18"/>`,
    plus: `<path d="M12 5v14M5 12h14"/>`,
    next: `<path d="M9 5l7 7-7 7"/>`,
    finish: `<path d="M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.7Z"/>`,
    screen: `<path d="M9 4H4v5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>`,
    unscreen: `<path d="M9 4v5H4M15 4v5h5M20 15h-5v5M9 20v-5H4"/>`,
    shuffle: `<path d="M4 7h3.5l9 10H20M4 17h3.5l2.5-2.8M13.5 9.8L16.5 7H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>`,
  };

  function make(tag, cls, ...content) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.append(...content);
    return el;
  }
  function icon(name) {
    const el = make("span", "icon");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
    return el;
  }
  function button(cls, content, onClick) {
    const b = make("button", cls, ...[content].flat());
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  /** A button with only an icon to see, and a name for screen readers. */
  function iconButton(cls, name, label, onClick) {
    const b = button(cls, icon(name), onClick);
    b.setAttribute("aria-label", label);
    b.title = label;
    return b;
  }

  /** A row of choices, one of them on: [[value, title, small], …]. */
  function choice(label, options, current, pick) {
    const row = make("div", "seg");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", label);
    for (const [value, title, small] of options) {
      const b = button("", [title, ...(small ? [make("small", "", small)] : [])], () => {
        [...row.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        pick(value);
      });
      b.setAttribute("aria-pressed", String(value === current));
      row.append(b);
    }
    return row;
  }

  /** Opens a panel over everything. It closes with ✕, Esc or a tap outside,
   *  and focus goes back to where it was. Games listen for "panel" on the
   *  window to stop their clocks. */
  function panel(title, cls, content, onClose = () => {}) {
    const heading = make("h2", "", title);
    heading.id = "panel" + document.querySelectorAll("dialog").length;
    const d = make("dialog", `panel ${cls}`);
    d.setAttribute("aria-labelledby", heading.id);
    const close = () => d.close();
    d.append(make("header", "panel-head", heading, iconButton("panel-close", "close", "Done", close)), content);
    d.addEventListener("keydown", (e) => e.stopPropagation()); // not the game's keys
    d.addEventListener("click", (e) => { if (e.target === d) close(); });
    d.addEventListener("close", () => { d.remove(); dispatchEvent(new Event("panel")); onClose(); });
    document.body.append(d);
    d.showModal();
    dispatchEvent(new Event("panel"));
    return { close };
  }

  /** Full screen and back, or how to get it where the browser can't. Not
   *  needed in the Home Screen app, which has no browser bars. */
  function screenButton(cls, signal) {
    const b = iconButton(cls, "screen", "Full screen", async () => {
      try {
        await (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
      } catch { // iPhones have no requestFullscreen at all
        panel("Full screen", "", make("div", "panel-scroll", make("div", "panel-body",
          make("p", "", "This browser can't fill the screen by itself, but the Home Screen app can."),
          make("p", "", make("b", "", "On iPhone or iPad: "), "open this page in Safari, tap Share, then Add to Home Screen (it may be under More or View More). Turn on Open as Web App if it's shown, then tap Add."),
          make("p", "", "Then open BearCat Cards from your Home Screen to play without Safari's bars."),
          make("p", "", make("b", "", "On a Mac: "), "press Control-Command-F."))));
      }
    });
    const show = () => {
      const full = !!document.fullscreenElement, label = full ? "Exit full screen" : "Full screen";
      b.hidden = !full && (navigator.standalone || matchMedia("(display-mode: standalone)").matches);
      b.replaceChildren(icon(full ? "unscreen" : "screen"));
      b.setAttribute("aria-label", label);
      b.title = label;
    };
    document.addEventListener("fullscreenchange", show, { signal });
    show();
    return b;
  }

  /** localStorage, for browsers where it may be off. */
  function load(key) { try { return localStorage.getItem("bearcat-" + key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem("bearcat-" + key, value); } catch { /* private mode etc. */ } }

  globalThis.UI = { make, icon, button, iconButton, choice, panel, screenButton, load, save };
})();
