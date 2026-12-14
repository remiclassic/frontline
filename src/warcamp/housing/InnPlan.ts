/** Golden Fox local metres. +Z faces the courtyard. All heights are measured
 * from the oak floor of the dining room. Add INN once to reach world space. */
export const INN = {x:-61, y:4.24, z:22};
export const FLOOR = 3.6;
export const DOOR_Z = 2;
export const DOOR_WIDTH = 1.8;
export const MERCHANT = {x:8.7,z:1};
export const DIRECTORIES = [{x:-2.6,y:0,z:6.3},{x:0,y:FLOOR,z:2.3},{x:0,y:2*FLOOR,z:2.3}];
export const TABLES = [
  {x:-4,z:1},{x:4,z:1},{x:-5,z:8},{x:5,z:8},{x:-4,z:-3},{x:6,z:-3},
];
export const SEAT_OFFSET = 1.2;
export const SEAT_HEIGHT = .46;
export const BALCONY_Z = -8.3;
export const BALCONY_DEPTH = 2.1;
export const WINDOW_WIDTH = 1.8;
export const BACK_Z = -7;
function room(id:number,left:number,right:number) {
  const x=(left+right)/2, w=right-left-.4;
  return {
    id,x,y:(Math.floor(id/100)-1)*FLOOR,z:(BACK_Z+DOOR_Z)/2,
    // These are clear furnishing dimensions, allowing for baseboards.
    w,d:DOOR_Z-BACK_Z-.4,door:x,balcony:id>=300,
    // +Z faces the gallery. Back openings are at BACK_Z, side walls are solid.
    // For a balcony the central back opening is a walkthrough, otherwise a window.
    windows:id>=300?[x-w*.315,x,x+w*.315]:[x-w*.25,x+w*.25],
  };
}
export const ROOMS = [
  room(201,-8,-.5),room(202,-.5,10),room(301,-8,1),room(302,1,10),
];
export type InnRoom = typeof ROOMS[number];
