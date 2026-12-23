import type { Game } from '../Game';
import { panelHeading } from './PanelHeading';
import { MODES } from '../config';
import { loadCustomMaps, saveCustomMap } from '../world/MapStore';
import { loadScenarios, saveScenarios } from '../core/Operations';
import { buildPackage, readPackage, applyPackage, mapsNeeded, MAX_PACKAGE_CHARS, type PackagePreview } from '../core/Package';

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/**
 * Sharing screen: export your battlefields and scenarios as one package file, and import a package after a preview of
 * what is in it. Packages are data only (see core/Package.ts): nothing in one is ever run.
 */
export class PackagesUI {
  private preview: PackagePreview | null = null;
  private msg = '';
  private pickMaps = new Set<string>();
  private pickSc = new Set<number>();
  private meta = { name: '', author: '', description: '' };

  constructor(private game: Game, root: HTMLElement) {
    root.addEventListener('click', (e) => { const el = (e.target as HTMLElement).closest('[data-pk]') as HTMLElement | null; if (el) { e.preventDefault(); this.act(el.dataset.pk!, el); } });
    root.addEventListener('change', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.dataset?.pkm !== undefined) { if (el.checked) this.pickMaps.add(el.dataset.pkm); else this.pickMaps.delete(el.dataset.pkm); this.render(); }
      else if (el.dataset?.pks !== undefined) { if (el.checked) this.pickSc.add(+el.dataset.pks); else this.pickSc.delete(+el.dataset.pks); this.render(); }
      else if (el.dataset?.pkf) (this.meta as Record<string, string>)[el.dataset.pkf] = el.value;
    });
  }

  /** Coming to the screen afresh: no preview or message left over from last time. */
  fresh() { this.preview = null; this.msg = ''; }

  render() {
    const box = document.getElementById('modalBox')!;
    const head = panelHeading('packages','Packages');
    if (this.preview) { box.innerHTML = head + this.previewHTML(this.preview); return; }
    const maps = loadCustomMaps(), scs = loadScenarios();
    const needed = mapsNeeded(scs.filter((_, i) => this.pickSc.has(i)));
    const mapRows = Object.keys(maps).map((n) => { const auto = needed.includes(n); return `<label class="pkrow"><input type="checkbox" data-pkm="${esc(n)}" ${this.pickMaps.has(n) || auto ? 'checked' : ''} ${auto ? 'disabled' : ''}> <b>${esc(n)}</b> <i>${esc(maps[n].biome)} · ${maps[n].objectives.length} objectives${auto ? ' · needed by a chosen scenario' : ''}</i></label>`; }).join('') || '<p class="dim">No battlefields of your own yet. Make one in the editor.</p>';
    const scRows = scs.map((s, i) => `<label class="pkrow"><input type="checkbox" data-pks="${i}" ${this.pickSc.has(i) ? 'checked' : ''}> <b>${esc(s.name)}</b> <i>${esc(this.game.resolveMap(s.map)?.name ?? s.map.replace(/^custom:/, ''))} · ${MODES[s.mode].name} · ${s.minutes} min</i></label>`).join('') || '<p class="dim">No saved scenarios yet. Build or copy one in Scenarios.</p>';
    const count = new Set([...this.pickMaps, ...needed]).size + this.pickSc.size;
    box.innerHTML = head
      + `<p class="bdesc">A package bundles battlefields and scenarios into one file to share. Packages are plain data: an imported package is checked field by field, shown to you before anything is saved, and never runs code. Nothing you already have is overwritten: names that are taken get a number.</p>`
      + (this.msg ? `<p class="pkmsg">${esc(this.msg)}</p>` : '')
      + `<div class="package-columns"><section><h3 class="bh">Import</h3><div class="acts"><button class="btn primary" data-pk="file">CHOOSE FILE</button><button class="btn" data-pk="paste">PASTE JSON</button></div>`
      + `</section><section><h3 class="bh">Export</h3><div class="pkmeta"><input data-pkf="name" aria-label="Package name" placeholder="Package name" maxlength="60" value="${esc(this.meta.name)}"><input data-pkf="author" aria-label="Author (optional)" placeholder="Author (optional)" maxlength="40" value="${esc(this.meta.author)}"><input data-pkf="description" aria-label="What is in it (optional)" placeholder="What is in it (optional)" maxlength="400" value="${esc(this.meta.description)}"></div>`
      + `<h4 class="pkh">Your scenarios</h4>${scRows}<h4 class="pkh">Your battlefields</h4>${mapRows}`
      + `<div class="acts" style="margin-top:10px"><button class="btn primary" data-pk="export" ${count ? '' : 'disabled'}>DOWNLOAD PACKAGE (${count} item${count === 1 ? '' : 's'})</button></div></section></div>`;
  }

  private previewHTML(p: PackagePreview) {
    const list = (xs: string[], cls: string) => (xs.length ? `<ul class="${cls}">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
    if (!p.ok) return `<p class="pkmsg bad">This file cannot be imported.</p>${list(p.errors, 'pkbad')}${list(p.warnings, 'pkwarn')}<div class="acts"><button class="btn" data-pk="back">BACK</button></div>`;
    const maps = p.maps.map((m) => `<li><b>${esc(m.saveAs)}</b> <i>${esc(m.def.biome)} · ${m.def.objectives.length} objectives${m.renamed ? ` · renamed: "${esc(m.def.name.replace(/ \(\d+\)$/, ''))}" is taken` : ''}</i></li>`).join('');
    const scs = p.scenarios.map((s) => `<li><b>${esc(s.sc.name)}</b> <i>${esc(s.map.replace(/^custom:/, ''))} · ${MODES[s.sc.mode].name} · ${s.sc.minutes} min · ${s.sc.goals.length} goals${s.copy ? ' · added as a copy (you have one with this id)' : ''}</i>${s.mapOk ? '' : ' <span class="pkwarn">battlefield missing</span>'}${s.notes.length ? `<small>${esc(s.notes.join(' '))}</small>` : ''}</li>`).join('');
    return `<div class="pkprev"><b class="pkname">${esc(p.meta.name)}</b>${p.meta.author ? ` <i>by ${esc(p.meta.author)}</i>` : ''}${p.meta.description ? `<p>${esc(p.meta.description)}</p>` : ''}</div>`
      + list(p.warnings, 'pkwarn')
      + (p.maps.length ? `<h4 class="pkh">${p.maps.length} battlefield${p.maps.length === 1 ? '' : 's'}</h4><ul class="pklist">${maps}</ul>` : '')
      + (p.scenarios.length ? `<h4 class="pkh">${p.scenarios.length} scenario${p.scenarios.length === 1 ? '' : 's'}</h4><ul class="pklist">${scs}</ul>` : '')
      + `<p class="dim">Imported battlefields can be checked for placement problems by opening them in the editor.</p>`
      + `<div class="acts"><button class="btn primary" data-pk="import">IMPORT ALL</button><button class="btn" data-pk="back">CANCEL</button></div>`;
  }

  private read(text: string) {
    this.preview = readPackage(text, { maps: loadCustomMaps(), scenarios: loadScenarios() });
    this.render();
  }

  private act(op: string, _el: HTMLElement) {
    switch (op) {
      case 'file': {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = () => { const f = inp.files?.[0]; if (!f) return; if (f.size > MAX_PACKAGE_CHARS) { this.msg = 'That file is too large to be a package (4 MB at most).'; this.render(); return; } void f.text().then((t) => this.read(t)); };
        inp.click(); break;
      }
      case 'paste': { const t = window.prompt('Paste a package, battlefield or scenario (JSON):'); if (t) this.read(t.slice(0, MAX_PACKAGE_CHARS + 1)); break; }
      case 'back': this.preview = null; this.render(); break;
      case 'import': {
        const p = this.preview; if (!p) break;
        const r = applyPackage(p, { map: (d) => saveCustomMap(d), scenarios: (add) => saveScenarios([...loadScenarios(), ...add]) });
        this.preview = null;
        this.msg = r.failed ? `Imported ${r.maps} battlefield(s) and ${r.scenarios} scenario(s); the rest could not be saved (browser storage may be full).` : `Imported ${r.maps} battlefield${r.maps === 1 ? '' : 's'} and ${r.scenarios} scenario${r.scenarios === 1 ? '' : 's'}.`;
        this.render(); break;
      }
      case 'export': {
        const maps = loadCustomMaps(), scs = loadScenarios().filter((_, i) => this.pickSc.has(i));
        const names = new Set([...this.pickMaps, ...mapsNeeded(scs)]);
        const text = buildPackage(this.meta, [...names].map((n) => maps[n]).filter(Boolean), scs);
        const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
        a.href = u; a.download = ((this.meta.name || 'package').replace(/[^a-z0-9]+/gi, '-').toLowerCase().replace(/^-|-$/g, '') || 'package') + '.frontline-package.json';
        a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
        this.msg = 'Package downloaded.'; this.render(); break;
      }
    }
  }
}
