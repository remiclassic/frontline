import { CLASS_IDS } from "../config";
import { CLASS_CHARACTER } from "../sim/CreatureMovement";
import { arsenal } from "../core/Arsenal";
import { abilityIcon } from "../ui/AbilityIcons";
import { fieldContrast } from "../ui/InkIron";

if (import.meta.env.DEV) {
  const get = (id: string) => document.getElementById(id)!;
  for (const role of CLASS_IDS) {
    const animal = CLASS_CHARACTER[role];
    get("company").insertAdjacentHTML(
      "beforeend",
      `<figure><img src="./portraits/${animal}.webp" alt="${animal}"><figcaption>${role}</figcaption></figure>`,
    );
  }
  for (const slot of new Set(arsenal.map((a) => a.slot))) {
    const item = arsenal.find((a) => a.slot === slot)!;
    get("kit").insertAdjacentHTML(
      "beforeend",
      `<article class="panel box"><h3>${slot}</h3>${item.name}</article>`,
    );
  }
  for (const icon of ["bramble", "spring", "mending"])
    get("abilityBar").insertAdjacentHTML(
      "beforeend",
      `<span class="ability">${abilityIcon(icon)}</span>`,
    );
  get("lighting").onclick = () =>
    fieldContrast(get("hud"), Number(get("hud").dataset.light === "day"));
  get("open").onclick = () => document.querySelector("dialog")!.showModal();
  for (const token of ["navy", "paper", "sea", "vermilion", "ready"]) {
    const chip = document.createElement("span");
    chip.textContent = token;
    chip.style.borderBottom = "12px solid var(--" + token + ")";
    document.querySelector("nav")!.append(chip);
  }
}
