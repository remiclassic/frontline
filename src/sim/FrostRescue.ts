/** Night contracts share the same stable ID in the map, escort snapshot
 * and passenger list. Rescue coordinates mark the survivor's feet. */
export interface FrostRescue {
  id:string;name:string;person:string;role:string;district:'outer'|'hollow'|'mile';
  lot:string;building:string;floor:0;x:number;y:number;z:number;
  description:string;clue:string;threat:string;detail:string;arrival:string;
  credits:number;rep:number;sites:string[];
}

export const frostRescues:readonly FrostRescue[]=[
  {
    id:'rescue-etta',name:'One last prescription',person:'Etta',role:'Night pharmacist',district:'outer',
    lot:'clinic',building:'Keel Dispensary',floor:0,x:-76.4,y:8,z:-21.4,
    description:'Find Etta at Keel Dispensary and get her and her medical case to the New Lands.',
    clue:'West of the Civic Archive, look for two green lamps inside the south door of the pharmacy.',
    threat:'Glass underfoot wakes the gutter packs. Crouch and keep quiet.',
    detail:'I stayed for one last patient. He left this morning. Please walk with me. The bottles rattle when I run.',
    arrival:'My first patient in the New Lands was the man who left before me. This time he waited at the dock. — Etta',
    credits:180,rep:4,sites:[],
  },
  {
    id:'rescue-soren',name:'The last crane down',person:'Soren',role:'Crane driver',district:'hollow',
    lot:'hs-salt',building:'Salt Exchange',floor:0,x:73.6,y:8,z:-221.4,
    description:'Bring Soren out of the Salt Exchange before the street crews find his hiding place.',
    clue:'North of Ashborn Heights, check the south aisle of the salt warehouse for a scarlet scarf.',
    threat:'Tin Masks watch the crossings. When you hear two whistles, leave the intersection.',
    detail:'They made me lift the gangway while people were still running up the pier. Can you get me to the next ship?',
    arrival:'They put me on the harbour crane. I kept the gangway down until every last passenger was aboard. — Soren',
    credits:235,rep:5,sites:[],
  },
  {
    id:'rescue-miko',name:'A telegram for home',person:'Miko',role:'Telegraph clerk',district:'mile',
    lot:'fm-exchange',building:'Crown Exchange',floor:0,x:-223.4,y:8,z:-21.4,
    description:'Reach Miko in the Crown Exchange and escort her past the Brokers to an open exit.',
    clue:'Across from Argent Department Store, follow the green light just inside the exchange’s south doors.',
    threat:'The Brokers signal down both avenues. Slip into a side street when they call.',
    detail:'My sister still taps out our old code from the New Lands. The Brokers heard my reply. We need to move.',
    arrival:'Three short knocks on the cabin door. I knew it was my sister before I heard her laugh. — Miko',
    credits:290,rep:6,sites:[],
  },
];

export const rescueFor=(mission?:string)=>frostRescues.find(q=>q.id===mission);
