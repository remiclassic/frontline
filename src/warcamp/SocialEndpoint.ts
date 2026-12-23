// Never use an invitation, directory entry or query string as an auth destination.
export function socialURL(){
  if(import.meta.env.DEV && typeof location!=='undefined' && /^(?:[ABCO]|V[23])$/.test(new URLSearchParams(location.search).get('grove')??''))return undefined;
  const configured=import.meta.env.VITE_WARCAMP_URL;
  return configured==='wss://camp.frontlineascendant.com/live'?configured:undefined;
}
