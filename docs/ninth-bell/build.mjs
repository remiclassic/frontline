// Regenerate the offline reader from the four design documents with node docs/ninth-bell/build.mjs.
// Only the small Markdown subset used in these local, authored documents is needed.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = name => fileURLToPath(new URL(name, import.meta.url));
const read = name => readFileSync(path(name + '.md'), 'utf8').replaceAll('\r','').trim();
const escapeHtml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const links = {'README.md':'#story', 'README.md#homecoming':'#homecoming', 'MISSIONS.md':'#chapters', 'PRODUCTION.md':'#production', 'DETOURS.md':'#reports', 'index.html':'#cover'};
const inline = s => escapeHtml(s)
  .replace(/`([^`]+)`/g,'<code>$1</code>')
  .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>')
  .replace(/\*([^*]+)\*/g,'<em>$1</em>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_,label,url)=>'<a href="'+(links[url] || url.replace('index.html#','#'))+'">'+label+'</a>');
function render(s) {
  return s.trim().split(/\n\n+/).map(part=>{
    const lines = part.split('\n');
    if (part.startsWith('|')) {
      const row=(line,tag)=>'<tr>'+line.split('|').slice(1,-1).map(cell=>'<'+tag+'>'+inline(cell.trim())+'</'+tag+'>').join('')+'</tr>';
      return '<div class="scroll" tabindex="0"><table><thead>'+row(lines[0],'th')+'</thead><tbody>'+lines.slice(2).map(l=>row(l,'td')).join('')+'</tbody></table></div>';
    }
    if (part.startsWith('> ')) return '<blockquote>'+lines.map(l=>inline(l.slice(2))).join('<br>')+'</blockquote>';
    if (part.startsWith('![')) return ''; // field photographs also appear in the mastheads
    if (/^#{1,3} /.test(part)) {
      const depth=part.indexOf(' ');
      const title=part.slice(depth+1);
      return '<h'+depth+(title==='Homecoming'?' id="homecoming"':'')+'>'+inline(title)+'</h'+depth+'>';
    }
    if (/^(- |\d+\. )/.test(part)) {
      const tag=part[0]==='-'?'ul':'ol';
      return '<'+tag+'>'+lines.map(l=>'<li>'+inline(l.replace(/^(- |\d+\. )/,''))+'</li>').join('')+'</'+tag+'>';
    }
    return '<p>'+inline(part)+'</p>';
  }).join('\n');
}
const image = (id,alt='')=>'<img src="../../public/fields/'+id+'.jpg" alt="'+alt+'">';
const fields='oakheart mourning ravenspike ironwood valley dreadmarsh hollowlands frostbite shattered blackhammer greywatch kingsfall capital emberfall twinfang titans-reach'.split(' ');
const studies={'03':'The chapel reply','06':'The equal locks','08':'Snowbell departures','16':'The last answer'};
const reports='briarwood ashwick iron frost alpine jungle medcoast coast frostwatch sunstone dust reactor'.split(' ');
const pages=[];
const add=(id,html,cls='')=>pages.push('<section class="page '+cls+'" id="page-'+id+'" hidden>'+html+'</section>');
const kicker=txt=>'<div class="label">'+txt+'</div>';
const cover= (id,label,title,sub='')=>'<div class="picture">'+image(id)+'<div>'+kicker(label)+'<h1>'+title+'</h1>'+sub+'</div></div>';
const chapterList=read('MISSIONS').split(/^## /m);
const intro=chapterList.shift();
const chapters=[];
const contents=chapterList.map((act,i)=>{
  const [actName,...parts]=act.trim().split(/^### /m);
  return '<div class="act"><h2>'+actName.trim()+'</h2><div class="tiles">'+parts.map(part=>{
    const [heading,line,...body]=part.trim().split(/\n+/);
    const [id,title]=heading.split(' · ');
    const [field,time,pressure,...role]=line.replaceAll('**','').split(' · ');
    const photo=fields[chapters.length];
    chapters.push({id,title,field,photo,time,pressure,role:role.join(' · '),act:actName.trim(),body:part.trim().slice(part.indexOf(line)+line.length).trim()});
    return '<a class="tile" href="#'+id+'">'+image(photo)+'<span class="label">'+id+' / '+time+'</span><strong>'+title+'</strong><small>'+field+'</small></a>';
  }).join('')+'</div></div>';
}).join('');
if (chapters.length!==16||chapters.some((c,i)=>Number(c.id)!==i+1)) throw Error('Expected 16 chapters');
const puzzles=chapters.filter(c=>studies[c.id]).map(c=>'<a class="study" href="#'+c.id+'">'+image(c.photo)+'<div>'+kicker('Chapter '+c.id)+'<strong>'+studies[c.id]+'</strong></div><span aria-hidden="true">↗</span></a>').join('');
add('cover', `
<div class="hero">
  <img src="../../public/fields/oakheart.jpg" alt="The bell above the gates of Oakheart Keep">
  <div class="pitch">
    ${kicker('Woodland Realms &nbsp; / &nbsp; Story campaign')}
    <h1>The Ninth Bell</h1>
    <p>Eight bells answer the morning roll. You take your hand off the rope. Somewhere in the mountains, a ninth bell rings.</p>
    <p class="blurb">Lead Northwind’s relief company through the cordon. Find a village erased from the flood map and decide whose ground the river takes.</p>
    <div class="buttons"><a class="primary" href="https://remiclassic.github.io/frontline/play.html?story">Play Story Mode &nbsp; →</a><a class="ghost" href="#01">Read chapter 01</a></div>
  </div>
  <span class="caption">Oakheart Keep &nbsp; / &nbsp; Day one</span>
</div>
<div class="facts"><span><b>04</b> Acts</span><span><b>16</b> Chapters</span><span><b>12</b> Detours</span><span><b>~8h</b> Main story</span></div>
<div class="shelf"><div class="shelfTitle"><h2>Try the puzzles</h2><a href="#choices">Explore the decisions →</a></div>
<p>Four working studies from the campaign design. Chapter 16 reveals the ending.</p>
<div class="tiles">${puzzles}</div></div>`, 'front');
add('chapters','<div class="collection">'+kicker('Field book &nbsp; / &nbsp; 01–16')+'<h1>Chapter book</h1><p>Open a chapter to see its fights, clues, solution and retry points. Times are design targets.</p>'+contents+'<details><summary>How to read the chapter book</summary>'+render(intro.split('\n\n').slice(2).join('\n\n'))+'</details></div>');
chapters.forEach((c,i)=>{
  const step=(n,txt)=>'<a href="#'+(chapters[n]?.id??(n<0?'cover':'choices'))+'">'+txt+'</a>';
  const nav='<div class="pager">'+step(i-1,i===0?'← Overview':'← Previous')+'<a href="#chapters">'+c.id+' / 16</a>'+step(i+1,i===15?'Decisions →':'Next →')+'</div>';
  const title=cover(c.photo,c.act,c.id+' &nbsp; '+c.title,'<p>'+c.field+' &nbsp; · &nbsp; '+c.time+' &nbsp; · &nbsp; '+c.pressure+'</p>');
  const prose='<div class="prose"><div class="label">'+c.role+'</div>'+render(c.body)+'</div>';
  const html=studies[c.id] ? '<div class="experiment" id="test-'+c.id+'"></div><details class="solution"><summary>Chapter design and solution</summary>'+prose+'</details>' : prose;
  add(c.id,nav+title+html+nav,'chapter');
});
const doc=(name,photo,label,title)=>cover(photo,label,title)+'<div class="prose">'+render(read(name).split('\n\n').slice(name==='README'?3:2).join('\n\n'))+'</div>';
add('story',doc('README','trenchline','Campaign design &nbsp; / &nbsp; Full spoilers','The story'));
add('production',doc('PRODUCTION','ironwood','Preproduction &nbsp; / &nbsp; Scope and tests','Build plan'));
let k=0;
const reportIndex=read('DETOURS').split(/^## /m).slice(1).map(group=>{
  const [label,...items]=group.split(/^### /m);
  return '<h2>'+label.trim()+'</h2>'+items.map(part=>{
    const [title,meta]=part.trim().split(/\n+/);
    const body=part.trim().slice(part.indexOf(meta)+meta.length).trim();
    return '<details class="report"><summary>'+image(reports[k++])+'<span><strong>'+title+'</strong><small>'+meta.replaceAll('**','')+'</small></span></summary>'+render(body)+'</details>';
  }).join('');
}).join('');
if (k!==12) throw Error('Expected 12 reports');
add('reports',cover('briarwood','Parallel stories &nbsp; / &nbsp; 3 hours','Up the river')+'<div class="prose">'+render(read('DETOURS').split(/^## /m)[0].split('\n\n').slice(2).filter(l=>!l.startsWith('[')).join('\n\n'))+reportIndex+'</div>');
add('choices',cover('frostbite','Spoilers &nbsp; / &nbsp; 16 combinations','The choices we carry')+'<div id="choices"></div>');
const icon='<svg width="37" height="43" viewBox="0 0 40 46" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 2 38 9v15Q36 36 20 44 4 36 2 24V9Z"/><path d="M10 28c6-5-1-14 10-16 11 2 4 11 10 16ZM17 31q3 4 6 0M20 9v3M11 25h18"/></svg>';
const nav=[['cover','Overview'],['story','Story'],['chapters','Chapters'],['reports','Detours'],['choices','Decisions'],['production','Build plan']].map(([id,name])=>'<a href="#'+id+'">'+name+'</a>').join('');
const html=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Ninth Bell · FRONTLINE</title>
<link rel="stylesheet" href="book.css">
<script defer src="reader.js"></script>
</head>
<body>
<header><div class="bar"><a class="brand" href="#cover">${icon}<span>FRONTLINE<small>Campaign design</small></span></a><nav aria-label="Campaign guide">${nav}</nav></div></header>
<main tabindex="-1">
<noscript>Enable JavaScript to explore the guide, or open the <a href="README.md">written design</a>.</noscript>
${pages.join('\n')}
</main>
<footer><span>THE NINTH BELL &nbsp; / &nbsp; Design preview</span><a href="#cover">Back to overview ↑</a></footer>
</body></html>`;
writeFileSync(path('index.html'),html);
