import * as T from "three/webgpu";
import { CampRig, type Emote } from "./warcamp/CampActor";
import { Soldier } from "./sim/Soldier";
import { captainFrame } from "./warcamp/CaptainFrame";
import type { ClassId } from "./config";
import { CLASS_CHARACTER } from "./sim/CreatureMovement";
import { DEFAULT_LOOK } from "./core/Career";
import { release } from "./world/Geo";
import {
  stitches,
  stitchById,
  stitchLook,
  tryStitch,
  emptyFit,
  dyeKey,
  type DyeBook,
  type PieceDye,
} from "./core/Stitches";
import { dyes } from "./core/StitchDyes";
import { arsenal } from "./core/Arsenal";
import { patterns, resolvePaint } from "./core/Lacquer";
import { buildModel } from "./render/viewmodel/Equipment";
import { equipmentMaterial } from "./render/viewmodel/Surfaces";
import { LacquerSurface } from "./render/LacquerSurface";

function viewer(section: string) {
  const host = document.querySelector<HTMLElement>(section + " .model-stage")!;
  const canvas = document.createElement("canvas");
  const controls = document.createElement("div");
  controls.className = "turn-controls";
  controls.innerHTML =
    '<button aria-label="Turn left">↶</button><button aria-label="Zoom out">−</button><select aria-label="Animation"><option value="idle">Idle</option><option value="wave">Wave</option><option value="salute">Salute</option><option value="dance">Dance</option><option value="cheer">Cheer</option></select><button aria-label="Toggle motion"></button><button aria-label="Zoom in">+</button><button aria-label="Turn right">↷</button>';
  const pose = controls.querySelector("select")!;
  const [left, out, motion, plus, right] = controls.querySelectorAll("button");
  const scene = new T.Scene(),
    pivot = new T.Group(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  camera.position.set(0, 0.54, 5);
  camera.lookAt(0, 0, 0);
  scene.add(pivot, new T.HemisphereLight(0xf4efe4, 0xc2a482, 1.43));
  for (const [color, power, x, y, z] of [
    [0xffe3be, 3.2, -0.87, 1.1, 1.5],
    [0xffc578, 4, 0.46, 0.58, -1],
    [0xbacff8, 1.25, 1, 0.5, 0.3],
  ]) {
    const light = new T.DirectionalLight(color, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  let renderer: T.WebGPURenderer | undefined,
    visible = false,
    last = 0,
    time = 0,
    zoom = 1,
    weapon = false,
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
    raf = 0;
  let animate = (dt: number) => {},
    clear = () => {};
  function draw(now: number) {
    raf = 0;
    if (!renderer || !visible || document.hidden) return;
    const dt = paused ? 0 : Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    const h =
      (weapon ? Math.max(1.45, 2.5 / aspect) : Math.max(2.55, 2.1 / aspect)) /
      zoom /
      2;
    camera.top = h;
    camera.bottom = -h;
    camera.right = h * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    animate(dt);
    renderer.render(scene, camera);
    if (!paused) request();
  }
  function request() {
    if (!raf && visible) raf = requestAnimationFrame(draw);
  }
  function resize() {
    renderer?.setSize(canvas.clientWidth, canvas.clientHeight, false);
    request();
  }
  let started = false;
  new IntersectionObserver(
    async ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return;
      if (started) return request();
      started = true;
      try {
        const r = new T.WebGPURenderer({
          canvas,
          alpha: true,
          antialias: true,
        });
        await r.init();
        r.setClearColor(0, 0);
        r.setPixelRatio(Math.min(1.5, devicePixelRatio));
        const hint = document.createElement("small");
        hint.textContent = "Drag to rotate";
        hint.className = "turn-hint";
        renderer = r;
        host.append(canvas, hint, controls);
        host.classList.add("ready");
        resize();
        new ResizeObserver(resize).observe(canvas);
        document.addEventListener("visibilitychange", request);
      } catch (error) {
        console.warn(error);
        host.classList.add("unavailable");
      }
    },
    { threshold: 0 },
  ).observe(host);
  function turn(delta: number) {
    pivot.rotation.y += delta;
    request();
  }
  left.onclick = () => turn(-Math.PI / 6);
  right.onclick = () => turn(Math.PI / 6);
  function magnify(delta: number) {
    zoom = Math.min(2, Math.max(0.7, zoom + delta));
    request();
  }
  plus.onclick = () => magnify(0.2);
  out.onclick = () => magnify(-0.2);
  function toggle() {
    motion.textContent = paused ? "Play" : "Pause";
    request();
  }
  toggle();
  motion.onclick = () => {
    paused = !paused;
    toggle();
  };
  pose.onchange = () => {
    time = 0;
    paused = false;
    toggle();
  };
  let x = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    x = e.clientX;
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) {
      turn((e.clientX - x) * 0.015);
      x = e.clientX;
    }
  };
  function reset(isWeapon: boolean, label: string) {
    clear();
    pivot.clear();
    canvas.setAttribute("aria-label", label + " · Drag to rotate");
    if (isWeapon !== weapon || !pivot.userData.ready) {
      zoom = 1;
      pivot.rotation.y = isWeapon ? Math.PI / 2 - 0.17 : Math.PI + 0.26;
    }
    pivot.userData.ready = true;
    weapon = isWeapon;
    pose.hidden = weapon;
    pivot.position.y = 0;
    time = 0;
    request();
  }
  return {
    actor(role: ClassId, id: string, colors: PieceDye, label: string) {
      reset(false, label);
      const fit = tryStitch(stitchById(id)!, emptyFit()),
        book: DyeBook = {};
      fit.forEach((k, i) => {
        if (k) book[dyeKey(k, i)] = colors;
      });
      const look = stitchLook(
        { ...DEFAULT_LOOK },
        fit,
        stitches.map((s) => s.id),
        book,
      );
      const s = new Soldier(1, "", 0, role);
      s.state = "alive";
      const rig = new CampRig(s, look, true, true);
      const frame = captainFrame(rig.character, rig.root.scale.y);
      pivot.scale.setScalar(frame.scale);
      pivot.position.y = frame.floor;
      pivot.add(rig.root);
      animate = (dt) => {
        rig.update(s, {
          dt,
          t: time,
          lie: 0,
          prone: 0,
          crouch: 0,
          move: 0,
          kick: 0,
          reviving: false,
          poise: 0,
          ground: () => 0,
        });
        rig.relax(
          s,
          time,
          dt,
          0,
          pose.value as Emote,
          false,
          false,
          () => 0,
          pose.value === "dance" || pose.value === "idle" ? time : time % 2.6,
          0,
          pose.value === "idle",
        );
      };
      clear = () => {
        rig.dispose();
        release(rig.root);
      };
    },
    gun(index: number, finish: string, colors: PieceDye) {
      const item = arsenal[index];
      reset(true, item.name);
      const mat = equipmentMaterial(),
        model = buildModel(item.base, mat, undefined, item),
        surface = new LacquerSurface();
      surface.show(model, resolvePaint(finish, colors));
      const mesh = model.mesh;
      mesh.visible = true;
      if (model.melee) mesh.rotation.x = -Math.PI / 2;
      const box = new T.Box3().setFromObject(mesh),
        size = box.getSize(new T.Vector3());
      mesh.position.sub(box.getCenter(new T.Vector3()));
      pivot.add(mesh);
      pivot.scale.setScalar(
        2 / Math.max(size.y, Math.hypot(size.x, size.z), 0.01),
      );
      animate = () => {
        pivot.rotation.x = 0.1 * Math.sin(time);
        model.pulse?.(time);
      };
      clear = () => {
        pivot.rotation.x = 0;
        surface.dispose();
        mat.dispose();
        release(mesh);
      };
    },
  };
}

export function mountStudio(
  names: Record<string, string>,
  outfits: Record<string, string>,
  role: ClassId,
  tab: number,
  stamp: () => void,
) {
  const heroes = viewer("#heroes"),
    gear = viewer("#gear");
  const panel = document.createElement("div");
  panel.className = "fitting";
  document.querySelector("#gear article")!.before(panel);
  const link = document.createElement("a");
  link.href = "#gear";
  link.className = "outline";
  link.textContent = "Customize";
  document.querySelector("#heroes .options")!.after(link);
  let selected = role;
  const standard = () =>
    ({
      fox: "01",
      rabbit: "02",
      badger: "06",
      otter: "12",
      stag: "18",
      owl: "28",
      squirrel: "36",
      beaver: "40",
    })[CLASS_CHARACTER[role]];
  const blank = (): PieceDye => [null, null, null];
  let suit = standard(),
    gun = 0,
    finish = patterns[0].id,
    tint = blank(),
    paint = blank();
  function preview() {
    if (tab === 2) gear.gun(gun, finish, paint);
    else gear.actor(role, suit, tint, names[CLASS_CHARACTER[role]]);
  }
  function fields() {
    panel.replaceChildren();
    function field(
      title: string,
      entries: string[][],
      current: string,
      change: (value: string) => void,
    ) {
      const label = document.createElement("label"),
        select = document.createElement("select");
      label.textContent = title;
      for (const [id, name] of entries) select.add(new Option(name, id));
      select.value = current;
      select.onchange = () => {
        stamp();
        change(select.value);
        preview();
      };
      label.append(select);
      panel.append(label);
      return select;
    }
    if (tab === 2) {
      field(
        "Weapon",
        arsenal.map((a, i) => [String(i), a.name]),
        String(gun),
        (v) => (gun = Number(v)),
      );
      field(
        "Finish",
        patterns.map((p) => [p.id, p.name]),
        finish,
        (v) => (finish = v),
      );
    } else {
      field(
        "Hero",
        Object.entries(CLASS_CHARACTER).map(([k, v]) => [k, names[v]]),
        role,
        (v) => (role = v as ClassId),
      );
      field(
        "Armour",
        stitches.filter((s) => s.slot === undefined).map((s) => [s.id, s.name]),
        suit,
        (v) => (suit = v),
      );
    }
    if (tab !== 0) {
      const colors = tab === 2 ? paint : tint;
      ["Main", "Trim", "Accent"].forEach((title, i) => {
        const input = field(
          title,
          [["", "Original"], ...dyes.map((d) => [d.id, d.name])],
          colors[i] ?? "",
          (v) => {
            colors[i] = v || null;
            swatch();
          },
        );
        function swatch() {
          const dye = dyes.find((d) => d.id === input.value);
          input.style.borderLeftColor = dye
            ? "#" + dye.color.toString(16).padStart(6, "0")
            : "transparent";
        }
        swatch();
      });
    }
    preview();
  }
  function hero(next: ClassId) {
    selected = role = next;
    suit = standard();
    tint = blank();
    const species = CLASS_CHARACTER[role];
    heroes.actor(
      role,
      suit,
      blank(),
      names[species] + " wearing " + outfits[species],
    );
    fields();
  }
  link.onclick = () => {
    document.querySelector<HTMLButtonElement>("#gear .options button")!.click();
    hero(selected);
  };
  hero(role);
  return {
    hero,
    tab(i: number) {
      tab = i;
      fields();
    },
  };
}
