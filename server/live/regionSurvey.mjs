import {createSurvey} from './regionGeometry.mjs';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
// Offline V3 terrain.json survey, packaged with only heights and colliders.
// The QA host cannot accept map geometry from any client. Re-survey when
// permanent terrain or collision changes. Rotated and moving volumes need
// the production collision model before enabling economic interactions.
const survey=JSON.parse(gunzipSync(readFileSync(new URL('./warcampSurvey.json.gz',import.meta.url))));
const trails=readFileSync(new URL('../../src/living/Trails.ts',import.meta.url),'utf8');
const sites=Array.from(trails.matchAll(/^\s*\[([\d.-]+),([\d.-]+),'(\w+)'/gm),([,x,z,k])=>[Number(x),Number(z),k]);
export const expeditionGeometry=createSurvey(JSON.parse(gunzipSync(readFileSync(new URL('./expeditionSurvey.json.gz',import.meta.url)))),sites);
export const {advance,catalog,accessible,trajectory,height,obstruction}=createSurvey(survey,sites);
