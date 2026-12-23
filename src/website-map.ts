import * as THREE from "three/webgpu";
import { mountAtlas } from "./ui/ascendant/Atlas";
import { fields, type travelPanel } from "./ui/ascendant/Travel";
import { MODES } from "./config";

const notify = (type: string, value?: string) =>
  parent.postMessage({ type, value }, location.origin);
const dialog = document.querySelector<HTMLDialogElement>("#world-map")!;
const campLink = '<a target="_top" href="./play.html?camp">Enter Warcamp</a>';
const guide: typeof travelPanel = (index) => {
  const directory = document.createElement("section");
  directory.className = "voy";
  directory.innerHTML =
    '<input type="search" aria-label="Find a battlefield" placeholder="Find a battlefield"><div class="voy-levels"></div>';
  index.prepend(directory);
  const search = directory.querySelector("input")!;
  const levels = directory.querySelector(".voy-levels")!;
  let matches = fields;
  function refresh() {
    matches = fields.filter((f) =>
      f.name.toLowerCase().includes(search.value.toLowerCase().trim()),
    );
    levels.innerHTML =
      matches
        .map(
          (f) =>
            '<button data-level="' +
            f.id +
            '" data-place="' +
            f.site +
            '"><span>' +
            f.name +
            "</span></button>",
        )
        .join("") || "<p>No matching battlefields.</p>";
    index.dispatchEvent(new Event("filter-levels"));
  }
  search.oninput = refresh;
  refresh();
  function card(id: string) {
    const f = fields.find((item) => item.id === id);
    if (!f) return "";
    const hunt = ["big-valley", "ember-pass", "shatterpeaks"].includes(id);
    const photo = hunt
      ? "hunts.png"
      : id === "frostfall"
        ? "docs/frostfall/after/aerial.jpg"
        : "fields/" + id + ".jpg";
    const query = hunt
      ? "camp"
      : id === "frostfall"
        ? "frostfall"
        : "field=" + encodeURIComponent(id);
    return (
      '<section class="voy"><div class="voy-photo"><img alt="" src="./' +
      photo +
      '"></div><p>' +
      f.activities.map((mode) => MODES[mode].name).join(" · ") +
      '</p><a target="_top" href="./play.html?' +
      query +
      '">' +
      (hunt ? "Enter Warcamp" : "Explore battlefield") +
      "</a></section>"
    );
  }
  return {
    refresh,
    card,
    visible: (id) => matches.some((f) => f.id === id),
    click: () => false,
    questCards: () => campLink,
  };
};

async function start() {
  const compact = innerWidth < 900 || matchMedia("(pointer:coarse)").matches;
  const renderer = new THREE.WebGPURenderer({ antialias: true });
  await renderer.init();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1 : 1.5));
  document.body.classList.toggle(
    "touch",
    matchMedia("(pointer:coarse)").matches,
  );
  let visible = true;
  const close = () => notify("exit");
  const atlas = mountAtlas(
    dialog,
    close,
    renderer,
    compact,
    matchMedia("(prefers-reduced-motion: reduce)").matches,
    undefined,
    undefined,
    "",
    {
      guide,
      selected: (_, field) => notify("selected", field),
      running: () => visible && !document.hidden,
    },
  );
  const stage = dialog.querySelector<HTMLElement>(".atlas-stage")!;
  // Page scrolling passes over the map until a pointer or keyboard user engages it.
  const wheel = stage.onwheel;
  stage.onwheel = function (e) {
    if (document.hasFocus() || e.ctrlKey) wheel?.call(this, e);
  };
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
    else atlas.key(e);
  });
  window.addEventListener("message", (e) => {
    if (e.origin !== location.origin || e.source !== parent) return;
    if (e.data.type === "visible") visible = !!e.data.value;
    if (e.data.type === "field") atlas.revealField(e.data.value);
  });
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      atlas.dispose();
      renderer.dispose();
    }
  });
  notify("ready");
}
start().catch((error) => {
  console.error("World map unavailable", error);
  dialog.textContent = "Open Frontline to explore the world map.";
  notify("unavailable");
});
