import { rolldown } from "rolldown";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
mkdirSync("tmp", { recursive: true });
const bundle = await rolldown({
  input: "atlas-data",
  platform: "node",
  plugins: [
    {
      name: "atlas",
      resolveId(id) {
        if (id === "atlas-data") return id;
      },
      load(id) {
        if (id === "atlas-data")
          return `
 import {MAPS} from './src/world/maps'
 import {fieldModes} from './src/core/Battlefields'
 import {MODES} from './src/config'
 export default Object.values(MAPS).map(m=>[m.id,m.name,m.biome,fieldModes(m).map(k=>MODES[k].name)])
 `;
      },
    },
  ],
});
await bundle.write({
  file: "tmp/atlas-data.mjs",
  format: "es",
  codeSplitting: false,
});
const { default: fields } = await import("../tmp/atlas-data.mjs");
writeFileSync("src/atlas-fields.json", JSON.stringify(fields, null, 1));
console.log(
  fields.length,
  fields.filter((x) => !existsSync("public/fields/" + x[0] + ".jpg")),
);
