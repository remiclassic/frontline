export const academyPreview=true

// Align the cut to the 2.5 metre terrain grid. Both rendering and walker
// sampling interpolate the same sloped approaches on the neighbouring cells.
export function trenchDepth(x:number,z:number){
 return z===-22.5&&(x===-52.5||x===-50)?1.08:0
}
export const towers=[-48.69,-35.31]
export const towerZ=-31.64,deckHeight=8.92

// Sampled at vertices of the existing Warcamp heightfield. The 2.5 m grid
// leaves both gate footings and the firing line at their original datum.
export function pathDepth(x:number,z:number){
 if(x!==-42.5&&x!==-40)return 0
 if(z===-2.5)return x===-42.5?.155:.043
 if(z===-5)return x===-42.5?.102:.072
 if(z===-7.5)return x===-42.5?.067:.024
 if(z===-10)return x===-42.5?.116:.057
 return 0
}

// Same diagonal and barycentric weights as Terrain.heightAt. The artwork
// uses local X, all heightfield vertices use world X.
export function laneFloor(x:number,z:number){
 const x0=2.5*Math.floor((x-42)/2.5),z0=2.5*Math.floor(z/2.5)
 const u=(x-42-x0)/2.5,v=(z-z0)/2.5
 const left=pathDepth(x0,z0),right=pathDepth(x0+2.5,z0)
 const back=pathDepth(x0,z0+2.5),far=pathDepth(x0+2.5,z0+2.5)
 return -(u+v<=1?left+(right-left)*u+(back-left)*v:
    far+(back-far)*(1-u)+(right-far)*(1-v))
}
