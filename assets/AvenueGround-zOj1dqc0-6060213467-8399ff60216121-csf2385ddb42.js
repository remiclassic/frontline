import{Mn as e,Zt as t,a as n,cn as r,fn as i,hn as a,l as o,n as s,pn as c,t as l}from"./Geo-Da-_XqHe-6060213467b2c3-skyd-b57dbe7bb17b22.js";import{t as u}from"./StreetDetail-BKOsLPzy-6060213467-b57dbe7bb17b22.js";import{Lt as d,S as f,St as p,Un as m,X as h,_n as g,at as _,ft as v,gn as y,gt as b,in as x,it as S,j as C,kt as w,nn as T,s as E,tr as D,z as O}from"./three-DERiniFr-6060213467b2c3.js";import{d as k,l as A,r as j}from"./math-Br3PUZMo.js";var M=class extends x{occupied=new w;local=new m;crowns;transformed=new m;box=new w;intersectsFrustum(e){if(!this.count)return!1;if(this.campCover)return campCoverVisible(this,e,this.transformed);if(this.local.isEmpty())return super.intersectsFrustum(e);if(!e.intersectsSphere(this.transformed.copy(this.local).applyMatrix4(this.matrixWorld))||!e.intersectsBox(this.box.copy(this.occupied).applyMatrix4(this.matrixWorld)))return!1;if(!this.crowns)return!0;for(let t=0;t<this.count*4;t+=4)if(this.transformed.center.fromArray(this.crowns,t),this.transformed.radius=this.crowns[t+3],e.intersectsSphere(this.transformed.applyMatrix4(this.matrixWorld)))return!0;return!1}},N=class{groups=[];cover=[];grassMeshes=[];r={near:40,mid:120,grassNear:25,grassKeep:.4};point=new D;pose=new y;crown=new m;last=new D(1e9,0,1e9);t=0;projection=1;compact=!1;horizon=1/0;setProjection(e,t,n=1/0){let r=e.projectionMatrix.elements[5]*Math.sqrt(t/900),i=Math.max(.75,Math.min(1.5,Math.round(r*.7*4)/4)),a=this.compact?Math.ceil(n*1.08/16)*16+4:1/0;if(i!==this.projection||a!==this.horizon){this.horizon=a,this.projection=i,this.t=0;for(let e of this.groups)e.stale=!0}}written=0;add(e,t,n,r,i){let a=t.length/16,o=new Float32Array(a*2),s=new Float32Array(a),c=new D,l=new w,u=new Float32Array(a),d=1/0,f=0,p=1,h=0;for(let t of e.geos)t.boundingSphere||t.computeBoundingSphere(),h=Math.max(h,t.boundingSphere.radius+t.boundingSphere.center.length());for(let n=0;n<a;n++){let r=t[n*16+12],i=t[n*16+13],a=t[n*16+14];o[n*2]=r,o[n*2+1]=a,l.expandByPoint(c.set(r,i,a));for(let e=n*16;e<n*16+12;e+=4)p=Math.max(p,Math.hypot(t[e],t[e+1],t[e+2]));let m=Math.sin(r*12.9898+a*78.233)*43758.5453;s[n]=m-Math.floor(m);let h=e.geos.length===5?Math.min(1.35,Math.max(.8,Math.sqrt(Math.abs(t[n*16+5])))):1;u[n]=(e.stagger?.93+s[n]*.14:1)/h,d=Math.min(d,u[n]),f=Math.max(f,u[n])}let g=l.getBoundingSphere(new m);g.radius+=p*h+.6;let _=e.geos.map((t,n)=>{let o=new M(t,r,a);return o.instanceColor=new T(new Float32Array(a*3),3),o.count=0,o.castShadow=e.shadow[n],o.receiveShadow=i&&n<2,o.matrixAutoUpdate=!1,o.boundingSphere=g.clone(),o.userData.vegLevel=n,n>=3&&e.geos.length===5&&(o.crowns=new Float32Array(a*4)),e.grass&&this.grassMeshes.push(o),o});return this.groups.push({levels:e,n:a,mats:t,cols:n,xz:o,keep:s,meshes:_,sphere:g,padding:p*h+.6,distanceFactor:u,minFactor:d,maxFactor:f,membership:new Int8Array(a).fill(-2),counts:new Uint32Array(_.length),uniform:-2,stale:!0}),e.fadeShadows&&(this.fading??=[]).push(this.groups.at(-1)),_}setRanges(e,t,n=1){let r=t?.7:1,i={near:e.near*r*n,mid:e.mid*r*n,grassNear:Math.min(60,e.grassNear*n)*r,grassKeep:Math.min(1,e.grassKeep*n)*(t?.6:1),sparse:e.sparse},a=t||!!e.sparse;if(a!==this.compact||i.near!==this.r.near||i.mid!==this.r.mid||i.grassNear!==this.r.grassNear||i.grassKeep!==this.r.grassKeep||i.sparse!==this.r.sparse){this.compact=a,this.r=i,this.t=0;for(let e of this.cover)e.invalidate();for(let e of this.groups)e.uniform=-2,e.stale=!0}}band(e,t){let n=e.levels.rangeScale??1;if(e.meshes.length!==5)return t<this.r.near*n?0:t<this.r.mid*n?1:2;let r=t/(n*this.projection);return!this.compact&&r<this.r.near*.55?0:r<this.r.near*1.06?1:r<this.r.mid*.92?2:r<this.r.mid*1.96?3:4}level(e,t,n,r){let i=e.levels.stagger?Math.sqrt((e.xz[t*2]-n)**2+(e.xz[t*2+1]-r)**2+(e.mats[t*16+13]+4-this.last.y)**2):Math.hypot(e.xz[t*2]-n,e.xz[t*2+1]-r);if(e.levels.grass)return i<this.r.grassNear?0:e.keep[t]<this.r.grassKeep?1:-1;if(e.meshes.length===5&&i>this.horizon+e.padding+4)return-1;let a=i*e.distanceFactor[t],o=this.band(e,a),s=e.levels.hysteresis,c=e.membership[t];return s&&c>=0&&o!==c&&this.band(e,a+(o>c?-s:s))===c?c:o}update(e,t,n=!1){this.sortBands(e,t,n);if(this.fading)for(const g of this.fading)if(!g.stale)g.levels.fadeShadows(g,t,this.r.near*this.projection)}sortBands(e,t,n){this.t-=e;let r=t.distanceToSquared(this.last)>16;if(!n&&!r&&this.t>0)return;this.t=.25,(r||n)&&this.last.copy(t);let i=this.last.x,a=this.last.z;this.written=0;for(let e of this.cover)this.written+=e.update(this.last,this.r,r||n,undefined,false,this.campSubmission);for(let e of this.groups){if(!e.meshes[0].visible&&!n){e.stale=!0;continue}if(!r&&!e.stale&&!n)continue;e.stale=!1;let t=e.levels.stagger?this.last.distanceTo(e.sphere.center):Math.hypot(e.sphere.center.x-i,e.sphere.center.z-a),o=Math.max(0,t-e.sphere.radius)*e.minFactor,s=(t+e.sphere.radius)*e.maxFactor,c=this.band(e,o),l=e.meshes.length===5&&t-e.sphere.radius>this.horizon+4,u=e.meshes.length!==5||t+e.sphere.radius<this.horizon,d=l?-3:e.levels.hysteresis?-1:u&&!e.levels.grass&&c===this.band(e,s)?c:-1;if(!e.levels.oakView&&d!==-1&&e.uniform===d)continue;e.uniform=d;let f=0;if(e.levels.oakView&&(r||n))for(let j=2;j<5;j++)if(e.counts[j])f|=1<<j;for(let t=0;t<e.n;t++){let n=e.membership[t],r=l?-1:d>=0?d:this.level(e,t,i,a);n!==r&&(n>=0&&(f|=1<<n),r>=0&&(f|=1<<r),e.membership[t]=r)}if(!f)continue;let p=e.counts;for(let t=0;t<e.meshes.length;t++)f&1<<t&&(e.meshes[t].occupied.makeEmpty(),p[t]=0);for(let t=0;t<e.n;t++){let n=e.membership[t];if(n<0||!(f&1<<n))continue;let r=e.meshes[n],i=p[n]++;const cx=this.last.x,cz=this.last.z;this.point.fromArray(e.mats,t*16+12),r.occupied.expandByPoint(this.point),r.crowns&&(this.crown.copy(r.geometry.boundingSphere).applyMatrix4(this.pose.fromArray(e.mats,t*16)),this.crown.center.toArray(r.crowns,i*4),r.crowns[i*4+3]=this.crown.radius+.6);let a=r.instanceMatrix.array,o=r.instanceColor.array;for(let n=0;n<16;n++)a[i*16+n]=e.mats[t*16+n];
if(n>=2&&e.levels.oakView){
 const k=16*i,dx=cx-this.point.x,dz=cz-this.point.z,len=Math.hypot(dx,dz)||1,width=Math.hypot(a[k],a[k+1],a[k+2])
 a[k]=width*dz/len;a[k+1]=0;a[k+2]=-width*dx/len
 a[k+8]=dx/len;a[k+9]=0;a[k+10]=dz/len
 e.levels.oakView(t,n,i,a)
}
for(let n=0;n<3;n++)o[i*3+n]=e.cols[t*3+n]}e.meshes.forEach((t,n)=>{f&1<<n&&(t.count=p[n],p[n]&&(e.levels.oakView&&n>=2&&(t.geometry.attributes.oakTile.needsUpdate=true),t.occupied.getBoundingSphere(t.local),t.occupied.expandByScalar(e.padding),t.local.radius+=e.padding,t.instanceMatrix.needsUpdate=!0,t.instanceColor.needsUpdate=!0),this.written+=p[n])})}}},P=24,F=9,I=(e,t)=>e*65536+t;function L(e){for(let t=0;t<e.length;t+=F){let n=e[t+3],r=e[t+5];e[t+3]=Math.cos(r)*n,e[t+4]*=n,e[t+5]=Math.sin(r)*n}return new Float32Array(e)}var R=class{sample;persistent;meshes=[];detailScale=1;cells=new Map;live=new Map;stale=!0;constructor(e,t,n,r,i,a,o=!1){this.sample=a,this.persistent=o;let s=new Map;for(let e=0;e<r.length;e+=F){let t=I(Math.floor(r[e]/P),Math.floor(r[e+2]/P)),n=s.get(t);n||s.set(t,n=[]);for(let t=0;t<F;t++)n.push(r[e+t])}for(let[e,t]of s)this.cells.set(e,L(t));let c=a?e===`flower`?2048:8192:Math.min(4096,r.length/F);for(let r of t){let t=new M(r,n,c);t.instanceColor=new T(new Float32Array(c*3),3),t.boundingSphere=new m(new D,i*1.5+60),t.matrixAutoUpdate=!1,t.receiveShadow=!0,t.castShadow=o&&!this.meshes.length,t.count=0,t.userData.veg=e,t.userData.vegLevel=this.meshes.length,this.meshes.push(t)}}invalidate(){this.stale=!0}update(e,t,n,view,stage,camp=false){if(!this.meshes[0].visible)return this.stale=!0,0;if(!n&&!this.stale)return 0;this.stale=!1;let r=t.sparse&&!this.persistent,i=j(t.grassNear,1,r?15:this.sample?41:60),a=this.persistent?j(t.mid*1.28,72,220):i*(r?this.sample?1.72:2:2.75),o=this.persistent?1:Math.min(1,t.grassKeep*2.4,this.sample?1710/(i*i):1),s=Math.floor((e.x-a)/P),c=Math.floor((e.z-a)/P),l=Math.floor((e.x+a)/P),u=Math.floor((e.z+a)/P);for(let e of this.meshes)e.count=0;let d=n=>{for(let s=0;s<n.length;s+=F){let c=n[s],l=n[s+1],u=n[s+2],d=(c-e.x)**2+(u-e.z)**2+(l-e.y)**2;if(d>=a*a)continue;let f=A(Math.floor(c*41),Math.floor(u*41),53),p=i*(.86+f*.28),m=d<p*p;if(f>o||!m&&!this.persistent&&(f>=t.grassKeep||this.sample&&f*d>900))continue;let h=Number.isFinite(t.near)?p*this.detailScale:p,g=this.meshes[d<h*h&&!r?0:1]??this.meshes[0];if(g.count>=g.instanceMatrix.count)continue;let _=g.count++,v=_*16,y=_*3,b=n[s+3],x=n[s+5],S=Math.min(1,(1-d/(a*a))*2.7),C=g.instanceMatrix.array,w=g.instanceColor.array;C[v]=b,C[v+2]=-x,C[v+5]=n[s+4]*S,C[v+8]=x,C[v+10]=b,C[v+12]=c,C[v+13]=l,C[v+14]=u,w[y]=n[s+6],w[y+1]=n[s+7],w[y+2]=n[s+8]}},f=this.sample?new Map:void 0;for(let t=s;t<=l;t++)for(let n=c;n<=u;n++){let r=Math.max(0,Math.abs((t+.5)*P-e.x)-P/2),i=Math.max(0,Math.abs((n+.5)*P-e.z)-P/2);if(r*r+i*i>a*a)continue;let o=I(t,n),s=this.cells.get(o);if(s&&d(s),this.sample&&f){let e=this.live.get(o);if(!e){let r=[];this.sample(t*P,n*P,P,r),e=L(r)}f.set(o,e),d(e)}}f&&(this.live=f);let p=0;for(let e of this.meshes)if(e.count){e.campCover=camp;for(let t of[e.instanceMatrix,e.instanceColor])if(camp)queueCampInstances(t,e.count);else t.clearUpdateRanges(),t.addUpdateRange(0,e.count*t.itemSize),t.needsUpdate=!0;p+=e.count}return p}};function z(e,n,r,i,o,s,c=t.fern,l=!1){let u=[n,r,i];for(let t=0;t<11;t++){let d=s+t*2.4,f=Math.sin(d)*o,p=Math.cos(d)*o,m=.37+.047*t,h=.84-.049*t,g=(l?.215:.105)*(1-t*.036),_=(e,t,a)=>[n+f*e+p*t,r+o*a,i+p*e-f*t],v=_(.52*h,-g,.78*m),y=_(.52*h,g,.78*m),b=_(.5*h,0,m),x=_(h,0,m*(.65+.051*t)),S=c[1+ +(t%3==0)];for(let[t,n,r,i]of[[u,v,b,.68],[b,v,x,.92],[u,b,y,.8],[b,x,y,1.08]])a(e,t,n,r,S,i),a(e,n,t,r,c[0],1.13)}}function B(e,n,r,i,o,s){for(let c=0;c<5;c++){let l=Math.cos(c*2.4)*o,u=Math.sin(c*2.4)*o,d=o*(.45+c*.093),f=(e,t)=>[n+l*(.14+.13*e)+u*t,r+d*e,i+u*(.14+.13*e)-l*t];for(let n=-1;n<=1;n+=2){a(e,f(0,0),f(.71,.012*n),f(.71,-.012*n),t.fern[0]);for(let t=0;t<4;t++){let r=.55+.115*t,i=(.093-.014*t)*n,o=f(r,0),c=f(r+.091,i),l=f(r+.091,-i),u=f(r+.19,0);a(e,o,c,l,s,.62+.12*t),a(e,u,l,c,s,1+.15*t)}}}}var V=[[.84,26.25,.42,.26],[-1.16,24.79,.58,.32],[1.19,23.68,.85,.33],[.72,22.26,.36,.18],[-2.34,19.52,.87,.46],[1.084,16.56,.76,.38],[-.66,10.09,.49,.48],[2.47,-4.22,.53,.32]],H=[];function U(e,t){let r=new l,o=e.acc(0,22);for(let[n,s,c,l]of V){let u=i(`y`,[n,t+.022,s],c,l,17,{seed:n,jitter:.47});e.miniature||H.push(u);for(let e=0;e<u.length;e++){let i=u[e],c=u[(e+1)%u.length],l=e=>[n+(e[0]-n)*1.27,t+.006,s+(e[2]-s)*1.25];a(o,[n,t+.017,s],l(c),l(i),7357749),a(r,[n,t+.022,s],c,i,8806474)}}let s=new E({color:4406089}),c=h(f.sub(S)),u=S.z.mul(51).add(S.x.mul(6.4)).add(b.mul(.94)),d=v(S.x.mul(24.8).add(S.z.mul(12)).add(b.mul(.51))),m=v(u.add(d.mul(.73))),y=h(p(d.mul(.112).sub(.09),m.mul(.02).add(1),m.mul(.124))),x=_(O(C(y,h(n.sunDir.add(c))),0),28).mul(n.sunVis),w=_(m.mul(.26).add(d.mul(.24)).add(.5),13).mul(n.sunVis).mul(n.night.oneMinus());s.emissiveNode=n.hor.mul(c.y.oneMinus().mul(.29).add(m.mul(.035))).add(n.sunCol.mul(x.mul(1.9).add(w.mul(1.2))));let T=new g(r.build(),s);T.receiveShadow=!0,T.name=`Rain in the cart tracks`,e.world.scenery.add(T)}var W=[0xb3978e,0x99878a,0xa1908a,9405061,0xab9086,t.slate[2],t.slate[1],9931155],G=e=>3.16+.19*Math.cos(.63*e)+.22*Math.cos(.29*e)+Math.min(.85,Math.max(0,(10-e)*.18)),K=e=>Math.floor(e*4),q=(e,t)=>e*256+t,J=new Map;function Y(e,t,n){let r=!1;for(let i=0,a=n.length-1;i<n.length;a=i++){let[o,,s]=n[i],[c,,l]=n[a];s>t!=l>t&&e<o+(c-o)*(t-s)/(l-s)&&(r=!r)}return r}function X(e,t){let n=H.find(n=>Y(e,t,n));if(n)return{kind:`wet`,y:n[0][1]};let r=Z(e,t);if(r!==void 0)return{kind:`stone`,y:r}}function Z(e,t){let n=J.get(q(K(e),K(t)));if(n){for(let r of n)if(Y(e,t,r.top))return r.y}}var Q=new WeakMap;function $(e){let t=[0,0,0],n=e.getAttribute(`position`),r=new Set;function i(e,n,i){let a=e+`,`+n+`,`+i;r.has(a)||t.push(e,n,i),r.add(a)}for(let e=0;e<n.count;e+=3){for(let t=e;t<e+3;t++)n.getY(t)<.095&&i(n.getX(t),n.getY(t),n.getZ(t));let r=[e,e+1,e+2].filter(e=>n.getY(e)===0);if(r.length!==2)continue;let[a,o]=r,s=n.getX(a),c=n.getZ(a),l=n.getX(o)-s,u=n.getZ(o)-c,d=Math.ceil(Math.hypot(l,u)/.008);for(let e=1;e<d;e++)t.push(s+l*e/d,0,c+u*e/d)}return Q.set(e,t),t}function ee(e,t,n,r){let i=Math.cos(n),a=Math.sin(n),o=Q.get(r)??$(r),s=-1/0;for(let n=0;n<o.length;n+=3){let r=e+i*o[n]+a*o[n+2],c=t-a*o[n]+i*o[n+2],l=J.get(q(K(r),K(c)));if(l)for(let e of l){let t=o[n+1],i=e.y+.001;if(!(i-t<=s)){for(let n of e.edges)if(i=Math.min(i,n.x*r+n.z*c+n.b),i-t<=s)break;s=Math.max(s,i-t)}}}return s===-1/0?void 0:s}function te(e){let n=k(6578),i=e.frame(0,0,0).y0;e.miniature||(J.clear(),H.length=0);function o(t,a,o,s,c,l,d=0){let f=e.acc(t,a),p=i+l,m=(e,r)=>[t+e*o,p+n()*.008,a+r*s+e*d],h=()=>.056+.151*n(),g=[m(-.5,-.5+h()),m(-.5,.5-h()),m(-.5+h(),.5),m(.5-h(),.5),m(.5,.5-h()),m(.5,-.5+h()),m(.5-h(),-.5),m(-.5+h(),-.5)],_=g.map(([e,,n])=>[t+(e-t)*1.097,i-.014,a+(n-a)*1.106]),v=f.vertexCount;if(r(f,[_,g],c,{capEnd:[t,p+.007,a]}),u(f,v,`stone`,p,.046*Math.sin(t*34.7+a*81.3)),e.miniature)return;let y=g.map(([e,,t],n)=>{let r=(n+1)%g.length,i=g[r][2]-t,a=e-g[r][0],o=([n,,r])=>i*(e-n)+a*(t-r),s=(p+.008-_[n][1])/Math.max(o(_[n]),o(_[r]));return{x:i*s,z:a*s,b:p+.01-(i*e+a*t)*s}}),b={top:g,y:p+.007,edges:y},x=.5*o*1.097,S=.5*(s+Math.abs(d))*1.106;for(let e=K(t-x);e<=K(t+x);e++)for(let t=K(a-S);t<=K(a+S);t++){let n=q(e,t),r=J.get(n);r||J.set(n,r=[]),r.push(b)}}for(let r=-9.97,s=0;r<33;s++){let l=.375+.174*n(),u=r+l/2,d=G(u)+.143;r+=l;let f=e.acc(0,u),p=[-d,i+.003,u-l/2],m=[d,i+.003,u-l/2],h=[-d,i+.003,r],g=[d,i+.003,r];a(f,p,h,m,t.slate[0]),a(f,m,h,g,t.slate[0]);let _=.15*Math.sin(u*.52);for(let e=-d;e<d-.01;){let t=e===-d&&s%2?.39:.535+.269*n(),r=d-e<t+.35?d-e:t,i=e+r*.5,a=Math.abs(Math.abs(i-_)-1.11);if(!V.some(([e,t,n,r])=>Math.hypot((i-e)/(n+.11),(u-t)/(r+.09))<1)&&Math.hypot(i+8,u)>5.73){let e=W[Math.floor(n()*W.length)];o(i,u,r*(.887+.034*n()),l*(.874+.04*n()),c(e,a<.24?.91:.94+.08*n()),.022+n()*.011,(n()-.5)*.025)}e+=r}}if(!e.miniature)for(let r=0;r<53;r++){let i=n()*34-4,o=r%2?1:-1;for(let s=0;s<9;s++){let c=i+n()*1.7,l=o*(G(c)-n()**2*1.26),u=Z(l,c);if(!u)continue;let d=n()*6.28,f=.034+.041*n(),p=Math.sin(d)*f,m=Math.cos(d)*f,h=(e,t,n=0)=>[l+e*p-t*m,u+.003+n,c+e*m+t*p],g=r%4==2?0xed8791:t.maple[1+s%2],_=e.acc(l,c),v=h(-.76,0),y=h(1,0,.009);a(_,v,y,h(.1,-.57,.013),g),a(_,v,h(.1,.57,.01),y,g,.82)}}for(let e of[-1,1])for(let[r,i]of[[-9,-6.4],[9.7,16.1],[20.5,26.7],[27.4,32]])for(let a=r;a<i;a+=.7)o(e*(G(a)+.29),a,.283,.625,n()>.42?t.slate[2]:t.limestone[1],.084,0);U(e,i)}function ne(e=!1){let t=new l,n=k(84);for(let r=0;r<(e?6:11);r++){let i=r*2.401,o=Math.sin(i),s=Math.cos(i),l=n()*.25,u=(.168+n()*.227)*(1-.82*l),d=o*l,f=s*l,p=.028+n()*.028,m=[d+s*p,0,f-o*p],h=[d-s*p,0,f+o*p],g=[d+o*(.07+.736*l),u,f+s*(.07+.736*l)],_=[d+.038*o,.56*u,f+.038*s],v=r%3==0?8491301:r%3==1?0xc6b93a:0xadb632;e?(a(t,m,h,g,v),a(t,h,m,g,v)):(a(t,m,g,_,v),a(t,h,_,g,c(v,.84)),a(t,m,_,h,v),a(t,_,g,m,v),a(t,g,_,h,c(v,.84)),a(t,h,_,m,v))}for(let e=1;e<t.pos.length;e+=3){let n=t.pos[e]<.05?.37:t.pos[e]<.17?.81:1.16;t.col[e-1]*=n,t.col[e]*=n,t.col[e+1]*=n}return t.build()}function re(e=!1){let t=new l;for(let n=0;n<3;n++){let r=Math.sin(n*2.1)*.154,i=Math.cos(n*2.1)*.139,o=.23+n*.081;if(e)t.prim(s.ico,r,o,i,.145,.066,.145,0xffe8b4);else{t.box(r,o*.5,i,.011,o,.011,6455348);for(let e=0;e<7;e++){let n=2*Math.PI*e/7,s=Math.cos(n),c=Math.sin(n),l=(e,t)=>[r+e*s-t*c,o+.193*e,i+e*c+t*s],u=l(.045,.021),d=l(.045,-.021),f=l(.008,0),p=l(.067,0);a(t,f,u,d,0xffead4),a(t,u,p,d,0xfffaf2),a(t,d,u,f,0xffb874),a(t,d,p,u,0xffbe82)}t.prim(s.ico,r,o+.009,i,.046,.031,.046,0xffab23)}}return t.build()}function ie(n){let a=k(658),s=n.frame(0,0,0).y0,c=[],l=[],f=(e,t,n,r,i,o,s)=>{for(let u=0;u<i;u++){let i=Math.sqrt(a()),u=a()*Math.PI*2,d=e+i*n*Math.sin(u),f=t+i*r*Math.cos(u),p=o*(.63+.713*a())*(1-.47*i);c.push([d,f,p,a()]),a()<.115&&l.push([d,f,p*.974,s])}};for(let o of[-1,1]){for(let[c,l,d]of[[3.13,27.21,1.14],[4.3,26.14,.91],[5.64,25.07,.66],[4.43,21.41,.52],[6.59,11.78,.92]]){let p=c*o+o*.18*a(),m=n.acc(p,l),h=[8484487,7365751,6313829,0x998c89][Math.floor(a()*4)],g=[p,s-.051,l],_=i(`y`,[p+.113*d,s+d*.493,l],d*.32,d*.257,7,{jitter:.48,seed:14,lift:e=>d*.091*Math.sin(e)});r(m,[i(`y`,g,d*.57,d*.47,7,{jitter:.3}),i(`y`,[p,s+d*.263,l],d*.51,d*.43,7,{jitter:.32,seed:21,lift:e=>d*.05*Math.sin(e)}),_],h);let v=_.map(([e,t,n],r)=>[e+(e-p)*.19,t-d*(r%3==1?.098:.037),n+(n-l)*.18]);r(m,[v,_.map(([e,t,n])=>[e,t+.023,n])],(e,t)=>t.y<.47?6583847:0x9aab37,{capEnd:[p+.118*d,s+d*.578,l]});let y=m.vertexCount,b=p-.43*d*o;campFlora().rosette(m,b,s,l+.21,d*.81,l),campFlora().rosette(m,p+.35*o,s,l+.27,d*.89,l+1.1,true),campFlora().spires(m,b,s,l-.22,d*.89,o===1?0xb365d1:0xd994c7),u(m,y,`flower`,s,.185*e.flowerInfluence),d>.82&&n.col.addCyl(p,l,.432*d,s,s+.517*d,0),f(p,l,.983,.61,32,.92,1)}f(3.3*o,27.68,1.13,1.49,82,1.82,0),f(4.91*o,25.68,1.73,1.65,94,1.31,2),f(6.1*o,22.38,2.55,1.68,98,.99,1),f(5.66*o,11.8,1.93,2.22,98,1.16,0),f(5.21*o,-7.72,1.18,1.86,41,.97,1);for(let[r,i,a]of[[3.02,28.76,.83],[3.6,27.1,.74],[4.22,24.7,.85],[3.61,22.6,.64],[4.41,12.5,.71]]){let c=n.acc(r*o,i),l=c.vertexCount;campFlora().rosette(c,r*o,s,i,a,r+i),campFlora().rosette(c,(r+.34)*o,s,i+.11,a*.83,i,true),campFlora().spires(c,(r-.11)*o,s,i-.18,a,0xae65d0),u(c,l,`flower`,s,.185*e.flowerInfluence)}for(let e=0;e<42;e++){let t=10+a()*21;Math.abs(t-18.42)<1.94||f(o*(G(t)+a()*2.13),t,.64,.56,8,.52+a()*.62,e%3)}for(let e=0;e<21;e++){let e=a()*33-7;f(o*(G(e)-.18),e,.16,.17,3,.429,1)}}if(!n.world.veg)return;let p=new d;for(let[e,t]of[[c,campFlora().tussock],[l,re]]){let r=e===l,i=[];for(let[t,n,o,c]of e)r?p.set(c===2?0xeb4537:c===1?0xffda5b:0xffffff):p.setRGB(.72+.48*c,.79+.37*c,.676+.218*c),i.push(t,s-.019,n,o,1,a()*6.28,p.r,p.g,p.b);let c=new R(r?`daisies`:`sedges`,[t(),t(!0)],o,i,17);c.detailScale=.55;for(let e of c.meshes)e.boundingSphere=new m(new D(0,s,12),25),r||(e.userData.inkAvenueGrass=!0);n.world.veg.cover.push(c),n.world.scenery.add(...c.meshes),n.world.grass.push(...c.meshes),n.world.veg.grassMeshes.push(...c.meshes)}}export{ie as a,R as c,ee as i,N as l,Z as n,z as o,te as r,B as s,X as t,M as u};
import {tn as campLimb,nn as campPolar} from "./Geo-Da-_XqHe-6060213467b2c3-skyd-b57dbe7bb17b22.js";
function floraFactory(GeoAcc, hash2, tri, limb, polar) {
    function leaf(g, root, angle, reach, rise, arch, width, color, steps = 3, curl = .13) {
        const [x, y, z] = root, c = Math.cos(angle), s = Math.sin(angle);
        const point = (t, side)=>{
            const arc = 4 * t * (1 - t), w = width * (.14 + .86 * arc) * side;
            const d = reach * t * (.63 + .37 * t), bend = w + curl * reach * t * t;
            return [
                x + c * d - s * bend,
                y + rise * t + arch * arc + w * .27,
                z + s * d + c * bend
            ];
        };
        const face = (a, b, d, ta, tb, td)=>{
            const start = g.col.length;
            tri(g, a, b, d, color);
            tri(g, d, b, a, color);
            for(let k = start; k < g.col.length; k += 3){
                const i = (k - start) / 3, t = i === 0 || i === 5 ? ta : i === 1 || i === 4 ? tb : td;
                const light = .36 + t * .92;
                g.col[k] *= light * (.73 + .44 * t);
                g.col[k + 1] *= light;
                g.col[k + 2] *= .72 + .37 * t;
                g.nor[k] = .36 * c;
                g.nor[k + 1] = .933;
                g.nor[k + 2] = .36 * s;
            }
        };
        let l = point(0, -1), r = point(0, 1);
        for(let j = 1; j < steps; j++){
            const t = j / steps, v = (j - 1) / steps;
            const along = width > reach * .13 ? 1 - (1 - t) ** 1.55 : t;
            const p = point(along, -1), q = point(along, 1);
            face(l, r, p, v, v, t);
            face(r, q, p, v, t, t);
            l = p;
            r = q;
        }
        face(l, r, point(1, 0), 1 - 1 / steps, 1 - 1 / steps, 1);
    }
    function tussock(far = false) {
        const g = new GeoAcc();
        for(let i = 0; i < (far ? 9 : 18); i++){
            const a = i * 2.4, r = .24 * Math.sqrt(hash2(i, 32)), h = .19 + .23 * hash2(i, 91) - r * .32;
            leaf(g, polar(a, r, -.025), a, .06 + .66 * r, h, .026, far ? .043 : .024, [
                0x709440,
                0x91ac4c,
                0xabc455
            ][i % 3], far ? 1 : 2);
        }
        return g.build();
    }
    function rosette(g, x, y, z, size, turn, red = false) {
        const palette = red ? [
            0x8c3449,
            0xb74852,
            0xd86859
        ] : [
            0x427944,
            0x629648,
            0x8fb249
        ];
        for(let i = 0; i < 17; i++){
            const t = i / 17, a = turn + i * 2.4, k = size * (.82 + .26 * hash2(i, 23));
            leaf(g, [
                x,
                y - .018,
                z
            ], a, k * (.81 - .57 * t), k * (.13 + .65 * t), k * (.16 - .1 * t), k * (red ? .101 : .076) * (1 - .39 * t), palette[i % 3], 4, .23 * Math.sin(i));
        }
    }
    function spires(g, x, y, z, size, pigment) {
        for(let i = 0; i < 5; i++){
            const a = i * 2.4 + x, h = size * (.58 + i * .108);
            const at = (t)=>polar(a, size * (.13 + .17 * t), y + h * t, x, z);
            limb(g, at(0), at(1), size * .013, size * .005, 0x598345, 3);
            for(let j = 0; j < 12; j++){
                const t = .51 + .042 * j, b = a + j * 2.4, p = at(t), r = size * (.059 - .0027 * j);
                const lip = (k)=>polar(k * 1.047, r * .62, p[1] + r * (.56 + .14 * Math.cos(3.14159 * k)), p[0] + Math.cos(b) * r * .8, p[2] + Math.sin(b) * r * .8);
                for(let k = 0; k < 6; k++){
                    const u = lip(k), v = lip(k + 1);
                    tri(g, p, u, v, pigment, .66 + j * .072);
                    tri(g, v, u, p, 0xffc8e4, .69);
                }
            }
        }
    }
    function canopy(g, p, r, seed, thin) {
        const count = thin ? 10 : 26;
        for(let j = 0; j < count; j++){
            const a = j * 2.4 + seed, t = j / count, k = r * (.82 + .33 * hash2(seed, j));
            const color = [
                0x396b3c,
                0x52863f,
                0x669849,
                0x88ac51
            ][Math.floor(t * 3.95)];
            leaf(g, p, a, k * (1 - .65 * t * t), k * (t - .28), .27 * k, k * (thin ? .29 : .146), color, thin ? 2 : 4, .24 * Math.cos(j));
        }
    }
    function fern(g, thin) {
        for(let i = 0; i < 7; i++){
            const a = i * 2.4, r = .53 + .31 * hash2(i, 32), h = .44 + .19 * hash2(i, 59);
            if (thin) {
                leaf(g, [
                    0,
                    -.04,
                    0
                ], a, r, h * .54, .34, .136, 0x619446, 2);
                continue;
            }
            const stem = (t)=>polar(a, r * t, h * t * (3 - 2.46 * t) - .04);
            for(let j = 0; j < 7; j++){
                const t = (j + 1) / 7, p = stem(t);
                limb(g, stem(j / 7), p, .012 - .006 * t, .011 - .006 * t, 0x668b3d, 3);
                const length = .09 + .16 * Math.sin(3 * t);
                for (const sign of [
                    -1,
                    1
                ]){
                    leaf(g, p, a + sign * (1.16 - .64 * t), length, .065 - .13 * t, .034, length * .201, j < 3 ? 0x427c42 : 0x76a64d, 2, .12 * sign);
                }
            }
        }
    }
    function flowers(g, thin) {
        for(let i = 0; i < (thin ? 2 : 4); i++){
            const a = i * 2.4, h = .51 - i * .057, p = polar(a, .19 + .03 * i, h);
            limb(g, polar(a, .082, -.045), p, .012, .007, 0x517536, 3);
            const n = thin ? 5 : 7;
            for(let j = 0; j < n; j++){
                const turn = a + j * 2 * Math.PI / n;
                leaf(g, p, turn, .099, .042 + .024 * Math.sin(turn), -.007, thin ? .07 : .046, j % 2 ? 0xffeade : 0xfffbeb, thin ? 1 : 2, 0);
            }
            limb(g, p, [
                p[0],
                h + .028,
                p[2]
            ], .036, .024, 0xf4a326, 5, 0xffda49);
        }
    }
    function campPlant(type, thin) {
        const g = new GeoAcc();
        if (type === 'fern') fern(g, thin);
        else if (type === 'flower') flowers(g, thin);
        else if (type === 'reed') {
            for(let i = 0; i < (thin ? 7 : 15); i++){
                const a = i * 2.4;
                leaf(g, polar(a, .19, -.07), a, .18 + .29 * hash2(i, 16), .62 + .83 * hash2(i, 31), .15, .039, i % 2 ? 0x81a04c : 0x648745, thin ? 1 : 3);
            }
            for(let i = 0; i < 2; i++){
                const p = polar(i * 3, .16, 1.18 + i * .23);
                limb(g, [
                    0,
                    -.04,
                    0
                ], p, .022, .012, 0x708944, 3);
                limb(g, p, [
                    p[0] + .02,
                    p[1] + .26,
                    p[2]
                ], .046, .031, 0x945030, 5, 0xdfb56f);
            }
        } else {
            const tree = type === 'sapling';
            if (tree) limb(g, [
                0,
                -.12,
                0
            ], [
                0,
                1.21,
                0
            ], .043, .015, 0x684332);
            for(let i = 0; i < (tree ? 4 : 7); i++){
                const p = polar(i * 2.4, tree ? .21 : i === 6 ? 0 : .46, tree ? .56 + .21 * i : .28 + .077 * i);
                limb(g, [
                    0,
                    tree ? p[1] - .32 : -.12,
                    0
                ], p, .031, .013, 0x684332, 3);
                canopy(g, p, tree ? .364 : .516, i + 13, thin);
            }
        }
        return g.build();
    }
    return {
        campPlant,
        rosette,
        spires,
        tussock
    };
}

let floraCache;export function campFlora(){return floraCache??=floraFactory(l,A,a,campLimb,campPolar)}

                                                                                            

// Remember only the active high-water mark. A batch may be culled through
// several repacks, so preserve any pending GPU range until Three consumes it.
const packed = new WeakMap                                        ()
export function queueCampInstances(attr                          , count        ) {
  const a = attr.array                
  const end = count * attr.itemSize
  if (!end) return
  let previous = packed.get(attr)
  let first = 0, last = end
  if (previous) {
    const limit = Math.min(previous.length, end)
    while (first < limit && previous[first] === a[first]) first++
    if (first === end) return
    if (limit === end) while (last > first && previous[last-1] === a[last-1]) last--
  }
  if (!previous || previous.length < end) {
    previous = a.slice(0, end)
    packed.set(attr, previous)
  } else previous.set(a.subarray(first, last), first)
  for (const range of attr.updateRanges) {
    first = Math.min(first, range.start)
    last = Math.max(last, range.start + range.count)
  }
  attr.clearUpdateRanges()
  attr.addUpdateRange(first, last-first)
  attr.needsUpdate = true
}

// The permanent sector bound is map-sized. For sparse fields test actual
// occupants per pass, keeping the distance culler's cached sphere untouched.
export function campCoverVisible(mesh               , frustum                                   , scratch        ) {
  if (mesh.count > 64 || !mesh.geometry.boundingSphere) return true
  const g = mesh.geometry.boundingSphere
  const radius = g.radius + g.center.length()
  const a = mesh.instanceMatrix.array
  for (let i=0; i<mesh.count*16; i+=16) {
    // Upper bound on scale including terrain shear. Allow extra wind motion.
    const scale = Math.sqrt(a[i]**2+a[i+1]**2+a[i+2]**2+a[i+5]**2+a[i+8]**2+a[i+9]**2+a[i+10]**2)
    scratch.center.fromArray(a, i+12)
    scratch.radius = radius*scale + 1.2
    scratch.applyMatrix4(mesh.matrixWorld)
    if (frustum.intersectsSphere(scratch)) return true
  }
  return false
}
