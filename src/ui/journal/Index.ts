import { binding, byId, chapters, keyToken, topics, type JournalTopic } from './Topics';

const normalize = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const filler = new Set('a an are at can cant do does for get how i in is it my of on the to what where why with you used'.split(' '));
const optional = new Set('find open start make use play unlock'.split(' '));
const singular = (word: string) => word.length > 4 ? word.replace(/ies$/, 'y').replace(/([^siu])s$/, '$1') : word;
const tokens = (text: string) => normalize(text).split(' ').map(singular);
const hasWord = (text: string, word: string) => (' ' + text + ' ').includes(' ' + word + ' ');

/** Move the relevant row to the top of a long reference, including literal keys like / or =. */
export function controlMatches(topic: JournalTopic, query: string, binds: Record<string, string>) {
  const raw = query.trim().toLowerCase();
  const words = tokens(raw).filter(w => w && !filler.has(w) && !optional.has(w) && w !== 'key' && w !== 'keys');
  return (topic.controls ?? []).filter(([action, value]) => {
    const label = value.replace(keyToken, (_, fixed, code) => binding(code, fixed, binds));
    if (label.toLowerCase() === raw) return true;
    const terms = tokens(action + ' ' + label);
    return words.length > 0 && words.every(w => terms.includes(w));
  });
}

/** Prefer exact names, then words in titles and keywords, then full instructions. */
export function journalSearch(binds: Record<string, string>) {
  const index = topics.map(topic => {
    const title = tokens(topic.title).join(' ');
    const terms = tokens([chapters[topic.section][0], topic.tags].join(' ')).join(' ');
    const body = tokens([topic.intro, ...topic.steps, topic.tip, ...(topic.controls?.flat() ?? [])].join(' ')
      .replace(keyToken, (_, fixed, code) => binding(code, fixed, binds))).join(' ');
    return { topic, title, terms, body };
  });
  return (query: string): JournalTopic[] => {
    if (!query.trim()) return [];
    const all = tokens(query), phrase = all.join(' ');
    const keywords = all.filter(word => !filler.has(word));
    const words = keywords.length ? keywords : all;
    const hasSubject = words.some(word => !optional.has(word));
    return index.map(({ topic, title, terms, body }) => {
      const match = topic.controls && controlMatches(topic, query, binds).length;
      if (!phrase) return { topic, score: match ? 1 : 0 };
      let score = title === phrase ? 100 : hasWord(title, phrase) ? 20 : 0;
      if (match) score += 6;
      for (const word of words) {
        const points = hasWord(title, word) ? 12 : hasWord(terms, word) ? 6 : hasWord(body, word) ? 2 :
          word.length < 3 ? 0 : title.includes(word) ? 5 : terms.includes(word) ? 3 : body.includes(word) ? 1 : 0;
        if (!points && !(hasSubject && optional.has(word))) return { topic, score: 0 };
        score += points;
      }
      return { topic, score };
    }).filter(hit => hit.score).sort((a, b) => b.score - a.score).map(hit => hit.topic);
  };
}

export const bookmarkKey = 'frontline.journal.v1';

export function readBookmarks(value: string | null) {
  try {
    const ids: unknown = JSON.parse(value ?? '[]');
    if (Array.isArray(ids)) return new Set<string>(ids.filter(id => byId.has(id)));
  } catch { /* A bad bookmark list should never prevent opening help. */ }
  return new Set<string>();
}

export const clips: Record<string, [string, string]> = {
  movement: ['stance', 'Crawling and leaning beside a wall'],
  jumping: ['dodge', 'Dodging and jumping in the Warcamp'],
  'personal-mech': ['airdrop', 'Calling and boarding a personal mech'],
  frontier: ['cargo', 'Collecting cargo in Wild Frontiers'],
};
