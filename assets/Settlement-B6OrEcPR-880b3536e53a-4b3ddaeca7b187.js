import * as Acorn3 from "./three-DERiniFr-6060213467b2c3.js";var acornHall;import {hn as LM3,gn as LM4,tr as LV,Lt as LC,Nt as LB,qt as LA,Ft as LL,Kt as LE,zn as LS} from "./three-DERiniFr-6060213467b2c3.js"; const LodgeThree={Matrix3:LM3,Matrix4:LM4,Vector3:LV,Color:LC,BufferGeometry:LB,Float32BufferAttribute:LA,CatmullRomCurve3:LL,ExtrudeGeometry:LE,Shape:LS};import{Dn as e,Mn as t,On as n,Zt as r,a as i,an as a,cn as o,dn as s,fn as c,hn as l,kn as u,ln as d,mn as f,n as p,pn as m,t as h,x as g,y as _}from"./Geo-Da-_XqHe-6060213467b2c3-skyd-b57dbe7bb17b22.js";import{n as v,t as y}from"./StreetDetail-BKOsLPzy-6060213467-b57dbe7bb17b22.js";import{g as b,h as x,l as S,r as C,t as w,u as T}from"./math-Br3PUZMo.js";import{t as E}from"./Culture-BT6TEhSS-6060213467b2c3.js";import{p as D,w as O,x as k}from"./Keep-CtaKdLCL-6060213467b2c3-sky-b57dbe7bb17b22.js";import{A as ee,Bn as A,D as te,En as ne,Gt as re,In as j,J as ie,Kt as ae,Lt as oe,Mt as se,Nt as ce,Pt as le,Qt as ue,S as de,St as fe,V as pe,Zn as me,_n as he,b as ge,bt as _e,er as ve,et as ye,ft as M,gn as be,gt as xe,ht as Se,in as Ce,it as we,j as Te,jt as Ee,pt as De,qn as Oe,qt as N,s as ke,tr as Ae,vn as je,vt as Me,yt as Ne,zn as Pe}from"./three-DERiniFr-6060213467b2c3.js";import{a as Fe,c as Ie,i as Le,o as Re,r as ze,t as Be}from"./CampDetails-Dwnzh7Cp-6060213467b-b57dbe7bb17b22.js";import{i as Ve,n as He,t as Ue}from"./Places-BDfsZcgQ.js";import{t as We}from"./MeleeArt-DNBsYGOQ-6060213467b2c3-b57dbe7bb17b22.js";import{r as Ge,ut as Ke}from"./maps-C5P0SlGu-6060213467b2c3-sky-b57dbe7bb17b22.js";import{a as qe,r as Je}from"./AvenueGround-zOj1dqc0-6060213467-8399ff60216121-csf2385ddb42.js";import{yt as Ye}from"./Hearth-3tupMXTS.js";import{s as Xe}from"./Forest-BYrhlL-C-6060213467b2c3-s-b57dbe7bb17b22.js";var Ze=[[35,38,1.55],[43,55,1.91],[46,35,1.52],[39,58,1.46],[48,61,1.68],[53,88,2.1],[54,97,1.7],[60,102,1.4],[84,110,1.4],[89,109,1.4],[102,109,2.1],[111,108,2.2],[109,90,1.6],[112,100,1.7],[138,101,2.2],[143,95,3.3],[147,89,1.8],[155,68,1.6],[162,48,1.9],[159,43,1.55],[113,47,1.37],[109,59,1.15],[80,55,1],[45,64,1.3],[49,89,1.5],[52,92,1.1],[54,101,1.2],[59,103,1.2],[142.6,86.6,1.22],[149,29,1.25],[40,37,1.47],[51,34,1.2],[43,85,1.27],[35,67,1.34],[34,69,1]],Qe=(e,t)=>[e/10,t/8],$e=[7507252,0x9eb548,0xabbf4a,8691519,0xbed05c],et=[0xc3e0ee,0xb3d4e3,0xd9eef7,0xabcde0,0xe9f9ff],tt=[3747384,5521738,4732475,6373177,3157305],nt=(e,t,n,r,i,a,o=0,s=1)=>({id:e,shore:Array.from({length:t.length/2},(e,n)=>Qe(t[2*n],t[2*n+1])),site:Qe(...n),tone:r,rock:i,height:a,trees:o,scale:s}),rt=[nt(`northborn`,[424,267,433,213,455,169,482,162,496,146,540,134,554,115,603,106,635,130,680,140,705,166,758,182,775,208,826,236,808,270,762,275,698,247,638,239,611,265,565,255,529,236,504,227,481,231,461,244,465,218,447,231],[726,224],[4548398,6917940,8691032,3626287],5398642,2.35,.44,.93),nt(`frostreach`,[636,93,683,73,747,82,773,65,786,96,836,87,870,121,902,129,900,164,845,155,797,172,758,158,718,166,691,126,663,133],[808,119],et,8632270,1.7,.035,.9),nt(`great-tundra`,[757,177,788,168,812,179,839,162,908,166,946,139,983,137,1010,105,1062,129,1078,156,1111,178,1080,222,1030,235,999,265,942,249,928,264,864,240,836,259,829,225,791,217],[1028,165],et,6856644,1.48,.045,.85),nt(`valen`,[369,412,391,373,428,350,477,343,515,314,538,297,566,290,587,278,617,271,637,251,661,247,677,255,692,249,717,268,735,265,766,283,782,300,773,321,753,336,767,350,794,365,774,387,786,404,776,420,783,441,764,454,733,457,722,477,740,497,721,509,693,492,673,500,650,484,624,487,603,508,585,497,599,461,583,448,565,443,545,445,531,434,531,419,506,416,513,397,505,381,481,372,443,380,418,392,398,419,409,389],[604,314],$e,8545096,1.02,.16,.58),nt(`heartlands`,[763,319,832,280,871,258,905,275,950,268,979,285,1018,270,1051,283,1043,310,1079,328,1084,356,1118,388,1093,390,1071,415,1076,437,1049,442,1034,450,1006,435,970,447,919,432,906,416,875,405,850,416,830,405,810,388,836,362,869,351,835,346,800,350],[957,412],[7968311,7509556,6261044,9415492,0xa9b944],7956560,1.65,.17,1.09),nt(`eldren`,[1045,262,1088,221,1118,182,1148,186,1181,143,1202,201,1257,219,1327,250,1333,295,1300,309,1241,317,1221,339,1185,351,1151,339,1122,345,1095,313,1078,303,1064,295],[1181,223],[2383932,4420913,6918968,7249204,5540155],5136722,2.65,.52,.98),nt(`forbidden-peaks`,[1183,140,1206,104,1256,108,1284,75,1327,104,1361,93,1395,130,1443,166,1410,198,1451,225,1417,248,1376,233,1355,250,1323,222,1248,205,1216,184],[1384,192],tt,3747125,2.47,0,.78),nt(`ashkin`,[1148,442,1185,409,1194,377,1248,355,1282,327,1339,307,1392,335,1425,329,1443,371,1484,386,1517,440,1473,447,1421,464,1372,479,1337,460,1312,485,1245,467,1171,488],[1412,365],tt,6044473,2.08,0,.98),nt(`durn`,[748,510,787,469,842,443,896,442,964,465,1e3,457,1046,474,1082,501,1105,533,1059,564,981,581,926,579,879,561,798,551],[948,545],[7960438,4540500,6250597,5328459],4737367,2.26,.065,.93),nt(`southern-expanse`,[473,642,487,591,531,546,554,535,589,543,608,519,648,526,701,554,735,547,793,571,854,617,789,633,828,665,799,696,760,740,713,722,674,735,599,700,551,681,524,659,502,627],[604,612],[0xc57639,0xe7974b,0xefad5a,0xf8cb7a,0xda9146],0xad694a,2.36,.021,1.08),nt(`sunken-vale`,[821,698,848,651,871,612,940,595,979,603,1016,580,1073,597,1127,632,1099,674,1066,690,1037,735,970,748,888,735],[915,683],[5079355,6850356,9743171,7251792],5402473,2.9,.11,.8),nt(`black-marsh`,[1068,588,1123,543,1139,501,1214,494,1274,481,1324,498,1373,499,1404,484,1445,498,1478,533,1517,555,1506,593,1481,622,1487,590,1464,572,1457,598,1430,641,1391,650,1370,673,1349,645,1321,649,1294,632,1267,641,1233,628,1205,615,1148,605],[1292,603],[3427897,4282169,6582326,5268792,6781240],3491396,1.28,.25,.98),nt(`wreckers-coast`,[633,854,672,827,692,839,714,814,747,824,775,840,825,875,787,892,756,878,702,889,680,868],[734,853],[7110974,0x9ea057,0xa29e52],5661033,1.91,.06,.95),nt(`jadewind`,[1088,743,1127,690,1193,660,1229,673,1255,704,1311,681,1343,716,1332,741,1382,751,1343,778,1290,789,1277,810,1225,827,1151,792,1182,759,1123,775],[1289,766],[6657094,0x9db53d,0xa8c64d,6922047],4613204,2.55,.24,.94),nt(`shattered-isles`,[1464,173,1480,141,1524,149,1560,123,1618,148,1604,182,1566,190,1538,207,1497,188],[1557,161],$e,7103600,9.45,.12,1.08)];function it(e,t,n){let r=1/0,i=!1;for(let a=0,o=e.length-1;a<e.length;o=a++){let[s,c]=e[o],[l,u]=e[a],d=l-s,f=u-c;c>n!=u>n&&t<s+d*(n-c)/f&&(i=!i);let p=C(((t-s)*d+(n-c)*f)/(d*d+f*f),0,1);r=Math.min(r,(t-s-p*d)**2+(n-c-p*f)**2)}return(i?1:-1)*Math.sqrt(r)}function at(e,t,n){let r=1.46*(b(t*1.02,n*1.02,7)-.5)+2.2*(b(t*.48,n*.48,18)-.5);return it(e.shore,t,n)+r*(e.id===`valen`?.48:1)}function ot(e,t,n){let r=b(t*.32,n*.32,5)-.5,i=e.id===`black-marsh`?.61:1.25,a=(r+.42*(b(t*.8,n*.8,24)-.5))*i,o=Math.hypot(t-e.site[0],n-e.site[1]);return e.height+T(0,a,x(2.5*e.scale,4.8*e.scale,o))}function st(e,t,n){let r=e.map(([e,t])=>new ve(e,t));A.isClockWise(r)&&r.reverse();let i=t.map(([e,t])=>r.map(({x:n,y:r})=>[n*t,r*t,e])),a=[],o=i[0],s=i[i.length-1];for(let[e,t,i]of A.triangulateShape(r,[]))a.push(...o[i],...o[t],...o[e]),n||a.push(...s[e],...s[t],...s[i]);for(let e=0;e<r.length;e++){let t=(e+1)%r.length;for(let n=1;n<i.length;n++){let r=i[n-1],o=i[n];a.push(...r[e],...r[t],...o[e],...o[e],...r[t],...o[t])}n&&a.push(...s[e],...s[t],...n)}let c=new ce;return c.setAttribute(`position`,new N(a,3)),c.computeVertexNormals(),c}var ct=[[-.5,.94],[.19,1],[.5,.83]],lt=st([[0,.5],[.47,.022],[.323,-.067],[.188,-.43],[0,-.5],[-.21,-.42],[-.346,-.062],[-.475,.015]],[[-.5,.73],[-.08,1]],[0,.014,.5]),ut=st([[-.49,.17],[-.301,.47],[.293,.47],[.49,.17],[.372,-.302],[0,-.5],[-.372,-.302]],ct),dt=st([[-.49,.347],[-.294,.5],[.32,.5],[.493,.321],[.436,-.29],[.268,-.5],[-.32,-.5],[-.489,-.35]],ct),ft=st([[-.5,.272],[-.351,.5],[.347,.5],[.5,.325],[.416,.07],[.492,-.27],[.343,-.5],[-.356,-.5],[-.5,-.32],[-.426,.02]],ct),pt=st([[0,.5],[.493,.237],[.352,-.396],[.47,-.5],[-.47,-.5],[-.352,-.396],[-.493,.237]],[[-.5,.89],[0,1]],[0,-.26,.5]),mt=st([[-.5,.44],[-.325,.29],[0,.12],[.311,.29],[.5,.44],[.435,-.213],[.16,-.287],[0,-.483],[-.162,-.285],[-.44,-.216]],ct),ht=st([[-.49,.49],[.5,.49],[.5,.147],[.302,.126],[.071,-.026],[-.16,-.342],[-.18,-.493],[-.465,-.493]],ct),gt=[[[-.5,.5],[.49,.5],[.5,-.346],[.38,-.49],[.225,-.443],[.152,-.32],[.092,-.472],[-.34,-.489],[-.482,-.392]],[[-.49,.5],[.48,.5],[.486,-.42],[.32,-.463],[-.12,-.499],[-.24,-.405],[-.36,-.47],[-.498,-.35]],[[-.5,.5],[.5,.5],[.5,-.301],[.342,-.475],[-.284,-.46],[-.5,-.246]]].map(e=>st(e,[[-.5,.98],[.237,1],[.5,.91]]).rotateX(-Math.PI/2)),_t=st([[-.49,.492],[.497,.492],[.477,.249],[.324,.173],[.223,.019],[.203,-.138],[.275,-.234],[.449,-.311],[.478,-.496],[-.473,-.496],[-.437,-.31],[-.286,-.228],[-.197,-.116],[-.252,.103],[-.439,.226]],[[-.5,.856],[-.347,1],[.315,1],[.5,.847]]),vt=st([[0,.321],[.34,.5],[.495,.304],[.434,-.093],[.29,-.31],[0,-.498],[-.29,-.31],[-.434,-.093],[-.495,.304],[-.34,.5]],[[-.5,.887],[.066,1]],[0,.033,.5]),yt=st([[0,.48],[.387,.34],[.499,.096],[.436,-.401],[.188,-.496],[.229,-.024],[0,-.118],[-.229,-.024],[-.188,-.496],[-.436,-.401],[-.499,.096],[-.387,.34]],ct),bt=ht.clone().scale(-1,1,1),xt=bt.getAttribute(`position`);for(let e=0;e<xt.count;e+=3){let t=new Ae().fromBufferAttribute(xt,e);xt.setXYZ(e,xt.getX(e+1),xt.getY(e+1),xt.getZ(e+1)),xt.setXYZ(e+1,t.x,t.y,t.z)}bt.computeVertexNormals();var P={anvil:_t,cuirass:vt,visor:yt,oppositeShoe:bt,crown:lt,socket:ut,buckle:dt,escutcheon:ft,blade:pt,guard:mt,shoe:ht,shakes:gt},St={massMultiplier:1.57,bevelWidth:.192,crossSectionVariation:.083,taperAmount:.105,cornerChipSize:.154,structuralDepth:1.44,bow:.057},Ct=new Map;function F(e,t,n=!1,r=!1){let i=n?0:t&7,a=e+`:`+i+`:`+n+`:`+r,o=Ct.get(a);if(o)return o;let s=e=>S(i,e,761),c=[],l=St,u=(r?[-.5,.5]:n?[-.5,-.31,.31,.5]:[-.5,-.425,-.206+s(1)*.355,.338+s(9)*.078,.5]).map((t,a)=>{let o=Math.abs(t)===.5,c=.5-(r?0:n?o?.066:0:o?l.taperAmount*.47:s(a)*.027),u=n?0:l.bow*(1-4*t*t)*(i%2?1:-1),d=[];for(let r=0;r<4;r++){let o=r<2?1:-1,f=r===1||r===2?1:-1,p=c+(!n&&a===1?.042:0)-(n?0:s(8*r+a)*l.crossSectionVariation*.52),m=c-(n?0:a===2?.052:.012)-(n?0:s(40+8*r+a)*l.crossSectionVariation*.5),h=!n&&a===1&&r===i%4?l.cornerChipSize:0,g=n?.128:l.bevelWidth*(.68+.4*s(r+22))+h,_=(n,r)=>{let i=u+o*n,a=f*r;return e===0?[t,i,a]:e===1?[a,t,i]:[i,a,t]},v=[_(p,m-g),_(p-g*.89,m)];d.push(...r%2?v:v.reverse())}return d});for(let e=1;e<u.length;e++){let t=u[e-1],n=u[e];for(let e=0;e<8;e++){let r=(e+1)%8;c.push(...t[e],...t[r],...n[e],...n[e],...t[r],...n[r])}}let d=u[0],f=u[u.length-1];for(let e=1;e<7;e++)c.push(...d[0],...d[e+1],...d[e],...f[0],...f[e],...f[e+1]);let p=new ce;return p.setAttribute(`position`,new N(c,3)),p.computeVertexNormals(),Ct.set(a,p),p}function I(e,t,n,r,i,a,s,l,u=0){o(e,a.map(([e,a,o=a])=>c(t,[n+(t===`x`?e:0),r+(t===`y`?e:0),i+(t===`z`?e:0)],a,o,s,{rot:u})),l,{capStart:!0,capEnd:!0})}var wt=[[[-.49,-.21],[-.27,-.49],[.32,-.46],[.49,-.27],[.5,.21],[.22,.5],[-.33,.46],[-.5,.28]],[[-.5,-.35],[-.16,-.5],[.24,-.49],[.5,-.14],[.44,.36],[.33,.47],[-.22,.5],[-.46,.18]],[[-.5,-.18],[-.4,-.49],[.34,-.45],[.49,-.4],[.5,.34],[.42,.48],[-.13,.5],[-.42,.38]]];function Tt(e){return wt[Math.abs(e)%wt.length].map(([e,t])=>[e,t])}var Et=new URL(`ironwild-trim-v7-aMXtTjWk.png`,import.meta.url).href,Dt=new URL(`ironwild-travel-DBuMaGq2.webp`,import.meta.url).href,Ot=new URL(`ironwild-artisan-CwdDzPJo.webp`,import.meta.url).href,kt=new URL(`ironwild-v6-D24j1r7i.png`,import.meta.url).href,At=Me(1),jt,Mt,Nt;function Pt(t){let n=t?Nt:jt;if(n)return n;let r=Mt??=new Oe().load(kt);r.name=`Ironwild - timber, quarry, iron and wool`,r.anisotropy=4;let a=Se(r,Ne()),o=De(14,48,ee(de,we)).oneMinus(),s=g.clone();t?Nt=s:jt=s,s.positionNode=e(),s.receivedShadowNode=(e=>e.mul(e).mul(.81).add(e.mul(.19)));let c=t&&navigator.maxTouchPoints>0,l=t?new Oe().load(c?Dt:Ot):(motorTrim??=new Oe().load(Et));l.name=`Ironwild - carved oak / brass / iron / slate`,l.colorSpace=j,l.anisotropy=c?1:4;let u=ge(`trimUV`,`vec2`),d=Se(l,u).rgb,f=De(.001,.014,u.y).mul(o).mul(i.snow.oneMinus()),p=Ne().mul(2),m=p.fract().sub(.5).abs(),h=p.fwidth().max(1e-4),_=De(.026,.098,h.x.max(h.y)).oneMinus().mul(o),v=m.sub(.414).negate().div(h),y=v.x.min(v.y),b=De(.05,1.03,y).oneMinus().mul(_),x=De(.06,1.04,y).mul(De(1.16,2.85,y).oneMinus()).mul(_),S=De(.006,.019,Ne().x),C=De(.488,.512,Ne().x),w=De(.488,.512,Ne().y),T=w.oneMinus().mul(C.oneMinus()).mul(S),E=w.mul(C),D=w.oneMinus().mul(C),O=w.mul(C.oneMinus()),k=pe(a.g,a.r,O.add(D)),A=O.mul(.635).add(E.mul(.487)).add(T.mul(.291)).add(D.mul(.625)),te=k.sub(A).mul(2.26).add(1.064).clamp(.53,1.69),ne=pe(1,te,o.mul(S)),re=g.colorNode.mul(ne),ae=pe(fe(.99,.59,.27),fe(.7,.83,1),E.add(T)),oe=Te(d,fe(.31,.56,.13)),se=pe(d,fe(oe),.28).mul(fe(.87,1.02,.87)),ce=u.x.lessThan(.25).and(u.y.lessThan(.333)).select(re.mul(oe.mul(.7).add(.66)),d.mul(.61).add(re.mul(.48))),le=(t?pe(re,ce,f.mul(.61)):pe(re,se.mul(.83).add(re.mul(.36)),f.mul(.62))).mul(b.mul(-.48).mul(S).add(1)).add(ae.mul(x.mul(S).mul(T.mul(.094).add(.057)))),ue=Te(ie,i.sunDir),me=De(-.23,.19,ue).mul(.58).add(De(.49,.82,ue).mul(.42)),he=pe(fe(.962,.948,1.074),fe(1.22,1.11,.97),me),ve=At.mul(i.sunVis).mul(o);s.colorNode=le.mul(pe(fe(1),he,ve));let ye=_e(ge(`workshopLight`,`float`)),M=g.emissiveNode,be=le.max(t?.023:.047).mul(fe(.82,.71,.67)).mul(ye),xe=ie.y.mul(.54).add(.49).max(.085),Ce=le.mul(xe).mul(O.mul(.38).add(T.mul(.29)).add(E.mul(.092))).mul(ve).mul(fe(1.16,.94,.73)),Ee=ae.mul(De(.54,.84,ue)).mul(ve).mul(T.mul(.062).add(O.mul(.042)));return s.emissiveNode=M.mul(At.mul(-.29).add(1)).add(be.mul(At)).add(Ee).add(Ce),s.roughnessNode=pe(g.roughnessNode,O.mul(.73).add(E.mul(.88)).add(T.mul(.439)).add(D.mul(.964)),S.mul(.82)),s.metalnessNode=T.mul(.34),s}var Ft=2104870,It=new Map;function L(e,t=!1,n=!1){let r=(t?`tile`:n?`slab`:`ashlar`)+(e&15),i=It.get(r);if(i)return i;let a=[],o=t=>S(e&15,t,728),s=e=>(t?.017:n?.027:.074)+o(e)*(t?.087:n?.055:.131),c=!n&&!t?Tt(e):[[-.5,-.5+s(0)],[-.5+s(1),-.5],[.5-s(2),-.5],[.5,-.5+s(3)],[.5,.5-s(4)],[.5-s(5),.5],[-.5+s(6),.5],[-.5,.5-s(7)]],l=(e,n)=>c.map(([r,i],a)=>[r*n,e+(o(a+13)-.5)*(t?.074:e===.5?0:.039),i*n]),u=l(-.5,t?.87:.946),d=l(t?.5:.287,1),f=t?d:l(.5,n?.929:.814);if(t&&(f[3][1]-=.22,f[4][1]-=.16,f[5][0]-=.042,f[0][1]+=.14,f[7][1]+=.13),!t){let t=4+(e&3);for(let e=0;e<8;e++)f[e][0]*=n?.982+o(e+40)*.018:.9+o(e+40)*.16,d[e][1]-=e===t?.21:o(e+24)*.069,d[e][2]*=n?.979+o(e+32)*.021:.922+o(e+32)*.078;f[t][2]*=n?.894:.72}for(let e=0;e<8;e++){let n=(e+1)%8;for(let[r,i]of t?[[u,f]]:[[u,d],[d,f]])a.push(...r[e],...i[e],...r[n],...r[n],...i[e],...i[n]);e>0&&e<7&&a.push(...f[0],...f[n],...f[e])}let p=new ce;return p.setAttribute(`position`,new N(a,3)),p.computeVertexNormals(),It.set(r,p),p}var R={timber:0,end:1,planks:2,iron:3,brass:4,steel:5,stone:6,slate:7,plaster:8,leather:9,cloth:10,roof:11,plain:12,copper:13,ceramic:14,leaf:15},z=class extends h{artisan;constructor(e=!1){super(),this.artisan=e}paint(e,t,n){this.gaps();for(let r=e;r<this.cursor;r++){let[e,i]=n(this.pos[r*3],this.pos[r*3+1],this.pos[r*3+2]);this.swatch(r,t,e,i)}}swatch(e,t,n,r){let i=e=>.5+Math.max(-.5,Math.min(.5,e))*.816;this.trim[2*e]=(t%4+i(n))/4,this.trim[2*e+1]=(2-Math.floor(t/4)+i(r))/3}bounce=[];tex=[];trim=[];bands=[[],[],[]];cursor=0;gaps(){for(;this.cursor<this.vertexCount;)this.bands[1].push(this.cursor++),this.tex.push(0,0),this.trim.push(0,0)}tierSince(e,t){this.gaps();for(let t of this.bands)for(;t.length&&t[t.length-1]>=e;)t.pop();for(let n=e;n<this.cursor;n++)this.bands[t].push(n)}banner(e,t,n,r){this.gaps();for(let i=e;i<this.cursor;i+=3)if(![i,i+1,i+2].some(e=>this.pos[e*3+1]>n-.012*r))for(let e=i;e<i+3;e++)this.tex[2*e]=(1.5+.78*(this.pos[e*3]-t)/r)/2,this.tex[2*e+1]=(.918-.598*(n-this.pos[e*3+1])/r)/2}part(e,t,n,r,i,a,o,s,c,l,u,d){this.gaps();let f=[i,a,o],m=Math.max(...f),h=Math.min(...f),g=i+a+o-m-h,_=d??(m<.47||g<.097?2:+(m<1.68||g<.235)),v=e===p.box&&h>.115&&g>.203&&m>.41&&(r>-.95||m>1.55)&&u!==R.roof&&u!==R.plain?O:e;super.prim(v,t,n,r,i,a,o,s,c,0,l,.18);let y=v.attributes.position,b=v.attributes.normal,x=f.indexOf(m),C=S(Math.round(71*t+33*r),Math.round(n*53),149);for(let e=0;e<y.count;e++){let t=Math.abs(b.getX(e)),n=Math.abs(b.getY(e)),a=Math.abs(b.getZ(e)),o=t>n&&t>a?0:n>a?1:2,c=(o+1)%3,d=(o+2)%3;f[d]>f[c]&&([c,d]=[d,c]);let p=u===R.copper||u===R.iron||u===R.steel||u===R.brass,h=u===R.stone||u===R.slate||u===R.roof||u===R.plaster,v=u===R.cloth,S=y.getComponent(e,c),w=y.getComponent(e,d);v&&c===1&&([S,w]=[w,S]),u===R.timber&&(C<.48||x===o)&&(S=S*.69-.121),u===R.plain?this.tex.push(0,0):this.tex.push((h||v?.75:.25)+S*.411*(C<.5?-1:1),(p||v?.25:.75)+w*.411*(C<.31?-1:1));let T=u===R.timber&&m>1.12&&x!==2&&(g>.18||i>2),E=u===R.slate?3:u===R.brass?1:u===R.iron&&s!==Ft?2:T?0:-1,D=E===3?n>.27||a>.54:a>.33;if(this.artisan){let e=[+(s===8740932),0,1,6,4,6,3,3,7,9,8,2,-1,5,10,11][u];e<0||m<.165?this.trim.push(0,0):this.swatch(this.cursor,e,S,w)}else if(E>=0&&D&&r>-2.8&&m>.23&&g>.067){let t=x===1&&T?1:0,r=y.getComponent(e,t),i=y.getComponent(e,E===3&&n>a?2:1-t),o=T?.84:E===3?.26:.47,s=.5+(C-.5)*(.94-o);this.trim.push(s+Math.max(-.5,Math.min(.5,r))*o*(C>.51?1:-1),(3.5-E+Math.max(-.5,Math.min(.5,i))*.926)/4)}else this.trim.push(0,0);let O=Math.max(t,n,a)<.998,k=u===R.timber||u===R.planks,ee=u===R.plain?1:(.88+C*.25)*(O?1.51:1);if(this.artisan&&u===R.roof){let t=y.getX(e)*(l<0?1:-1);ee*=n>.57?t<-.27?.34:t>.35?1.32:.92:n<.27?.36:.59}let A=y.getY(e)+.5;k&&(this.col[3*this.cursor]*=.94+.3*A,this.col[3*this.cursor+1]*=1.07+.41*A,this.col[3*this.cursor+2]*=1.32-.25*A);for(let e=0;e<3;e++)this.col[3*this.cursor+e]*=ee;this.bands[_].push(this.cursor++)}}weave(e,t,n){this.gaps();for(let r=e;r<this.cursor;r++)this.tex[r*2]=.754+.202*Math.sin((this.pos[r*3]-t)*2.537),this.tex[r*2+1]=.039+.404*Math.min(1,Math.max(0,(this.pos[r*3+1]-n)/1.72))}occlude(e=!1){let t=(e,t)=>Math.max(0,1-Math.abs(e)/t);for(let n=0;n<this.pos.length;n+=3){let r=Math.abs(this.pos[n]),i=this.pos[n+1],a=this.pos[n+2],o=Math.min(1,Math.max(0,-a+.33))*Math.min(1,Math.max(0,a+9.55))*Math.min(1,Math.max(0,(4.94-r)*3))*Math.min(1,Math.max(0,(3.83-i)*5)),s=t(r-1.37,2.1)*t(a+4.34,e?6:3.8)*t(i-2.89,2.22),c=e?0:t(this.pos[n]+(this.artisan?-3.087:3.28),2.3)*t(a+6.59,2.55),l=this.artisan&&a>-.75&&i>4.52&&i<7.19&&r<2.89,u=this.artisan&&i<1.186&&r>3.15&&a>-.74?.066+.141*Math.max(0,this.nor[n+1]):l?r<1.71?.663:.516:this.artisan&&a>0&&i>2.25&&i<3.77?.426:this.artisan&&a>.21&&i>=3.77?.157:0;if(this.bounce.push(u+(this.col[n]>1.24?0:o*((this.artisan?.287:.334)+.43*t(i-3.37,1.13)+.18*s+.17*c))),this.col[n]>1.24)continue;let d=t(i,.51),f=t(r-4.62,.63),p=t(a+9.12,.68),m=t(i-3.58,.68)*Math.min(1,Math.max(0,1-a)),h=t(r-2.71,.41)*t(a,.65)*t(i-3.26,.48),g=t(i-4.99,.21)*t(r-1.77,.5)*t(a-.51,.24),_=t(i-(e?7.06-r*.54:this.artisan?7.91-1.012*r+.059*r*r:7.24-r*.772),.59)*t(a-.55,1.21),v=t(i-3.41,.67)*t(a+.21,1.39),y=t(i,.27)*t(r-(this.artisan?3.817:2.77),.86)*t(a-(this.artisan?.91:.36),1.06),b=(1-(this.artisan?.69:.39)*_)*(1-.23*v)*(1-.39*y)*(1-d*(.22+.18*Math.max(f,p)))*(1-.19*m)*(1-.25*h)*(1-.16*p)*(1-.32*g)*(1-.25*f*p),x=t(r-3.42,1.65)*Math.max(t(a+3.12,1.05),t(a+5.56,1.05)),S=e===`atelier`?(1-.34*o)*(1-.42*t(i-3.495,.94)*t(a+2.276,2.6))*(1-.38*t(i-6.58,.648)*t(a+2.87,1.358))*(1-.28*t(i-.207,.391))*(1-.24*t(r-3.36,1.67)*t(a+1.769,1.413)):e?(1-.39*x)*(1-.32*o)*(1-.33*t(a+.64,.65)*t(i-2.96,1.29))*(1-.24*t(i-.32,.35))*(1-.25*t(r-3.661,1.443)*t(a+.58,.846)):1;this.col[n]*=b*S,this.col[n+1]*=b*S,this.col[n+2]*=b*S}}mesh(){this.gaps();let e=new ce,t=v.get(this),n=new Uint32Array(this.vertexCount),r=[],i=[],a=[],o=[],s=[],c=[],l=[],u=(e,t,n)=>e[t]===e[n]&&e[t+1]===e[n+1]&&e[t+2]===e[n+2];for(let e=0;e<this.vertexCount;e++){let d=-1;for(let n=e-1;n>=Math.max(0,e-6);n--)if(this.trim[2*e]===this.trim[2*n]&&this.trim[2*e+1]===this.trim[2*n+1]&&this.bounce[e]===this.bounce[n]&&u(this.pos,e*3,n*3)&&u(this.nor,e*3,n*3)&&u(this.col,e*3,n*3)&&this.tex[2*e]===this.tex[2*n]&&this.tex[2*e+1]===this.tex[2*n+1]&&t?.[e]===t?.[n]){d=n;break}if(d>=0)n[e]=n[d];else{n[e]=a.length,r.push(this.bounce[e]),a.push(t?.[e]??0),i.push(Math.round(this.trim[2*e]*65535),Math.round(this.trim[2*e+1]*65535)),l.push(Math.round(this.tex[e*2]*65535),Math.round(this.tex[e*2+1]*65535));for(let t=3*e;t<3*e+3;t++)o.push(this.pos[t]),s.push(this.nor[t]),c.push(this.col[t])}}e.setAttribute(`position`,new N(o,3)),e.setAttribute(`normal`,new N(s,3)),e.setAttribute(`color`,new N(c,3)),e.setAttribute(`trimUV`,new me(i,2,!0)),e.setAttribute(`uv`,new me(l,2,!0)),e.setAttribute(`workshopLight`,new N(r,1)),e.setAttribute(`streetDetail`,new N(a,1));let d=a.length>65535?new Uint32Array(n.length):new Uint16Array(n.length),f=0;e.userData.ranges=this.bands.map(e=>{for(let t of e)d[f++]=n[t];return f}),e.setIndex(new se(d,1)),e.computeBoundingBox(),e.computeBoundingSphere();let p=typeof document>`u`?g:Pt(this.artisan),m=new k(e,p);return m.name=`Ironwild Architecture`,m.castShadow=m.receiveShadow=!0,m}},Lt=8740932,Rt=5521461,zt=3418665,Bt=2104870,Vt=4802129,Ht=0xa4a3a4,Ut=0xad7436,Wt=0xe1a14b,Gt=E.nwc.primary,Kt=new oe(1.82,.32,.036),qt=new oe(1.732,.975,.238),Jt=[-1,1],Yt=Math.PI,Xt={oak:Lt,heart:Rt,dark:zt,ink:Bt,iron:Vt,steel:Ht,brass:Ut,gold:Wt,red:Gt,hot:Kt,lit:qt};function Zt(e){function t(e){return typeof e==`number`?e===Vt||e===Bt?R.iron:e===Ut||e===Wt?R.brass:e===Ht?R.steel:e===Gt||e===0x992128?R.cloth:e===7493186||e===6509129?R.plaster:e===6635574||e===5715500?R.planks:e===5254439?R.leather:R.timber:R.plain}let n=(n,r,i,a,o,s,c,l=0,u=p.box,d=0,f=t(c),m)=>{let h=e();u===p.box&&Math.max(a,o,s)>1.32&&Math.min(a,o,s)>.18&&f===R.timber&&(u=F(a>=o&&a>=s?0:o>=s?1:2,Math.round(n*13+r*17+i*29))),h instanceof z?h.part(u,n,r,i,a,o,s,c,d,l,f,m):h.prim(u,n,r,i,a,o,s,c,d,0,l)};function r(e,t,r,i,a,o,s){let c=S(s,156,17);n(e,t,r,i,a,o,[9735047,7959674,9472390,7104625][Math.floor(c*4)],(c-.5)*.038,L(s),0,R.stone)}let i=(e,t,r,i,a,o,s)=>n((e+r)/2,(t+i)/2,a,Math.hypot(r-e,i-t),o,o,s,Math.atan2(i-t,r-e)),a=(e,t,r,i,a,o)=>n(e,t,r,i,a,i,o,0,i<.115?p.ico:i>.86?p.cyl16:p.cyl,Yt/2);function o(e,t,r,i,o,s){let c=i*1.27,l=o*1.22,u=s+(s>.9?.17:s*.55);n(e,t,r,c,l,u,Vt,0,F(1,0,!0,c<.56)),n(e,t,r+u*.475,c*.81,l*.7,.053,Bt);for(let i of Jt)n(e,t+i*l*.416,r,c*.96,l*.13,u*.97,Ht),a(e+i*c*.31,t,r+u*.5+.022,.113,.097,Wt)}function s(e,t,r,i,a,o){let s=a>i,c=a>3.9||i>9?St.massMultiplier:1.36;n(e,t,r,s?i*c:i,s?a:a*c,o*(o>1?1:St.structuralDepth),Lt,0,F(+!!s,Math.round(e*14+t*5+r*19)))}function c(t,r,i){let o=e(),s=o.col.length;I(o,`y`,t,r,i,[[-.22,.104],[-.132,.176],[.155,.192],[.224,.145]],6,0xffcc66,Yt/6);for(let e=s;e<o.col.length;e+=3)o.col[e]=1.683,o.col[e+1]=.786,o.col[e+2]=.157;for(let e=0;e<6;e++){let a=e*Yt/3+Yt/6;n(t+.184*Math.sin(a),r,i-.184*Math.cos(a),.038,.45,.038,Vt)}for(let e of Jt)n(t,r+e*.243,i,.424,.086,.424,Vt,0,p.cyl),n(t,r+e*.201,i,.395,.038,.395,Ut,0,p.cyl);I(e(),`y`,t,r,i,[[.255,.26],[.304,.247],[.363,.144],[.449,.074]],6,Ut,Yt/6),I(e(),`y`,t,r,i,[[-.375,.053],[-.305,.139],[-.278,.217]],6,Vt),n(t,r-.34,i,.167,.164,.167,Ut,0,p.ico),n(t,r+.49,i,.082,.137,.08,Vt),n(t,r+.544,i-.163,.087,.082,.394,Vt),a(t,r+.544,i-.333,.183,.092,Ut)}function l(e,t,r=!0,o=!1){n(0,0,0,e+.224,t+.25,.226,zt);let s=e>1?2:1;for(let r=0;r<s;r++){let i=((r+.5)/s-.5)*e;n(i,0,.127,e/s-.027,t,.067,o?r?8554657:7830935:r?new oe(1.806,.974,.273):qt),n(i,t*.332,.171,e/s-.02,t*.272,.022,o?5462393:new oe(1.588,.707,.124))}for(let o of Jt)if(n(o*(e+.126)/2,0,.131,.161,t+.297,.271,Rt,0,F(1,o)),n(0,o*(t+.151)/2,.104,e+.446,.192,.448,Lt,0,F(0,o+3)),a(o*(e+.113)/2,-t/2,.285,.082,.064,Wt),r){let n=e/Math.max(1,Math.round(e/.62));for(let r=-4;r<=4;r++){let a=r*n,s=Math.max(-e/2,-t/2-a),c=Math.min(e/2,t/2-a);c-s>.02&&i(s,o*(s+a),c,o*(c+a),.191,.032,zt)}}n(0,t*.192,.225,e,.064,.081,Rt),(s>1||!r)&&n(0,0,.222,.064,t,.079,Rt)}function u(e,t,r){n(e,t,r,.99,1.12,.19,zt),n(e,t,r+.072,.81,.93,.08,qt),n(e,t+.389,r+.146,.813,.142,.02,new oe(1.45,.647,.095)),n(e,t-.405,r+.146,.817,.102,.02,new oe(1.68,.752,.108)),n(e,t,r+.16,.076,1,.08,Rt),n(e,t+.1,r+.16,.86,.074,.08,Rt);for(let i of Jt)n(e+i*.427,t,r+.168,.051,.971,.056,Ut);for(let i of Jt){n(e+i*.565,t,r+.163,.255,1.12,.374,Lt,0,F(1,i+4));for(let a of Jt)n(e+i*.565,t+a*.33,r+.19,.2,.062,.06,Vt);n(e,t+i*.57,r+.09,1.46,.195,.55,i<0?Lt:Vt)}}function d(e,t,r,i,o,s,c=0,l=!1){let u=!!l,d=l===`awning`,f=l===`cross`||l===`store`,m=l===`store`||l===`dormer`,h=m?[3159123,4210788,3684695,3552603,4802406]:d?[9839667,8463410,0xb6373b,7480631,9972026]:u?[2510940,3303287,3695225,2377561,4552067]:[3754331,4675432,5333363,3687770,5662073],g=i-o,_=(i+o)/2,v=Math.atan(r),y=e/s,b=Math.ceil(g/.76),x=g/b;for(let C of Jt){let w=-C*v;n(C*e/2,t-e*r/2,_,e/Math.cos(w),.36,g,3425885,w,p.box,0,R.roof,0);for(let e=0;e<s;e++){let a=e%2*.5;for(let o=0;o<b+a;o++){let l=S(e+23,o+11,s+C+c),d=(e+.51)*y,f=t=>Math.max(0,Math.min(b,t-a+.083*(S(t,e,12)-.5))),p=f(o)*x,m=f(o+1)*x;n(C*d,t-d*r+.263+l*.092,i-(p+m)*.5+(o===0?l*.183:0),y/Math.cos(w)+.127+l*.084,.147+l*.06,m-p-.008,h[Math.floor(l*4.99)],w-C*(.086+l*.104),L(e*17+o+c,!0),(l-.5)*.078,u?R.roof:R.slate,1)}}for(let s of e<4&&!f?[i]:[i,o]){n(C*e/2,t-e*r/2,s,e/Math.cos(w)+.36,.685,.46,zt,w),n(C*e/2,t-e*r/2+.064,s+.09,e/Math.cos(w)+.36,.544,.592,Lt,w,F(0,c+C)),n(C*e/2,t-e*r/2+.32,s+.091,e/Math.cos(w)+.295,.081,.61,Wt,w);for(let i of m?[.95]:d?[.94]:u?[.56,.958]:[.16,.72,.97]){n(C*e*i,t-e*i*r+.05,s+.135,.577,.896,.874,u||i===.72?Ut:Vt,w,P.buckle);for(let n of Jt){let o=e*i+n*.108;a(C*o,t-o*r+.05,s+.586,.137,.149,u?Vt:Wt)}}}for(let e=0;e<s;e++){let a=S(e,C,54),o=(e+.505)*y;n(C*o,t-o*r+.392+.053*a,i+.14+a*.046,y/Math.cos(w)+.067,.121+a*.054,.62+a*.095,m?4014180:d?0xa12e39:u?3565434:4674930,w-C*(.064+.105*a),P.shakes[(e+c+(C+1))%3],.117+.069*a,u?R.roof:R.slate,1)}if(n(C*e,t-e*r-.09,_,.38,.43,g,Rt),e>5){let a=t-e*r,s=e+.328;n(C*(e-.19),a-.216,_,1.248,.164,g+.23,zt,-C*.195);for(let t=0;t<b;t++){let r=S(t,C,18);n(C*(e-.19),a-.076+r*.051,i-(t+.5)*x,1.23+r*.079,.172,x+.025,u?h[t%5]:t%3?4609652:3491426,-C*.168,L(t,!0),0,u?R.roof:R.slate,1)}n(C*s,a-.395,_,.24,.286,g+.21,Rt,0,F(2,C));for(let t of[i+.115,o-.115])n(C*(e-.164),a-.161,t,1.392,.391,.35,Lt,-C*.173,F(0,C)),n(C*s,a-.266,t,.316,.482,.449,Ut,-C*.173,F(0,0,!0))}for(let a=0;a<b;a++){let o=e-.31;l===`cross`&&C<0&&Math.abs(i-(a+.5)*x)<3.06||n(C*o,t-o*r-.398,i-(a+.5)*x,1.16,.315,.338,Rt,w)}}n(0,t+.17,_,.58,.591,g+.61,Rt);for(let e=0;e<=b;e+=2)n(0,t+.19,i-e*x,.693,.703,.226,Ut);u&&e<4&&l!==`gable`||(n(0,t+.604,i+.232,.993,1.259,.891,Wt,0,P.crown),n(0,t+.098,i+.324,.86,.78,.478,Bt,0,P.socket),n(0,t+.088,i+.451,.717,.667,.363,Ut,0,P.socket),a(0,t+.07,i+.655,.171,.168,Vt))}function f(e,t,i,a,o){for(let r=0;r<11;r++){let s=(r+.5)*Yt/11;n(e+a*Math.cos(s),t+a*Math.sin(s),i,a*.278,r===5?.528:.395,o,r%2?8680823:6642023,s-Yt/2,L(31+r),0,R.stone)}for(let n of Jt)for(let s=0;s<3;s++)r(e+n*a,t-.145-s*.283,i,.306,.281,o,9+s)}function m(t,r,i,o,s,c=!1){n(t,r,i,o,.213,.45,Lt,0,F(0,s));for(let e of Jt)n(t+e*o*.398,r-.068,i,.12,.326,.487,Ut);let l=e().vertexCount;for(let e=0;e<s;e++){let l=S(e,s,t>0?15:21),u=t+o*((e+.5)/s-.5),d=r+.167+.221*l+.052*Math.sin(7*e);n(u,r+.163,i+.172,.371,.317,.36,4478248,0,p.ico,0,R.plain,1);for(let r=0;r<6;r++){let a=S(e,r,t>0?s:s+1),o=r<2?-.326*a:.066;n(u+.167*Math.sin(4*r),d+o-.095,i+.159+a*.103,.205,.279+.244*a,.139,[4480540,8032549,2835227][r%3],a*2-1,p.ico,0,R.plain,1)}for(let t=0;t<5;t++){let r=t*1.257;n(u+.083*Math.sin(r),d+.079*Math.cos(r),i+.29+.042*l,.189,.176,.162,[0xffb2bf,0xe76691,0xffdec2,0xf480ab][e%4],r,p.ico,0,R.plain,t<2?1:2)}if(a(u,d,i+.354,.089,.069,0xffda81),c&&e%3==1)for(let t=0;t<4+Math.round(l*3);t++){let a=Math.sin(t*.93+e);n(u+.087*a,r+.172-.106*t,i+.301,.042,.187,.04,4610336,a*.58,p.box,0,R.plain,2),n(u+.087*a+.066*(t%2?1:-1),r+.112-.106*t,i+.327,.16,.224,.076,t%2?8230437:4945957,t%2?.88:-.93,p.ico,0,R.plain,1)}}c&&y(e(),l,`flower`,r-.65,.051)}return{casement:l,garden:m,b:n,rod:i,disc:a,strap:o,beam:s,stone:r,windowBay:u,roof:d,arch:f,hangingLamp:c}}var{oak:Qt,red:$t,gold:en,brass:tn,heart:nn}=Xt,rn=Math.PI;function an(e,{b:t},n,r,i,a){let o=new h;Re(o,0,0,0,0,1,$t),t(n,r,i,.09,1.26*a,.09,nn,rn/2,p.cyl,0);for(let e of[-1,1])for(let o of[.22,.49,.61])t(n+e*o*a,r,i,.088,.147,.151,en);let s=e.vertexCount,c=new oe;function u(e,t,n){let r=[];return e.forEach((i,a)=>{let o=e[(a+1)%e.length],s=e=>n*(e[0]-t)>=0;if(s(i)&&r.push(i),s(i)!==s(o)){let e=(t-i[0])/(o[0]-i[0]);r.push([t,i[1]+e*(o[1]-i[1]),i[2]+e*(o[2]-i[2])])}}),r}for(let t=p.box.getAttribute(`position`).count*3;t<o.pos.length;t+=9){let s=[t,t+3,t+6].map(e=>o.pos.slice(e,e+3)),d=c.fromArray(o.col,t).getHex();for(let t=-5;t<5;t++){let o=u(u(s,t*.107,1),(t+1)*.107,-1).map(([e,t,o])=>[n+a*e,r+a*t,i+a*(o*1.45+.043*Math.sin(16*e)+.018*Math.cos(29*e))]);for(let n=2;n<o.length;n++)l(e,o[0],o[n-1],o[n],d,.93+.19*Math.sin(t*1.61))}}y(e,s,`cloth`,r,.062/a),e instanceof z&&e.banner(s,n,r,a)}function on(e,{b:t,disc:n,rod:r},i=11,a=0xb22038){let o=5.368/i;for(let e of[-1,1]){let i=e*2.61;t(i,3.07,.06,.156,.18,2.07,Qt),t(i,2.76,-.04,.139,.156,1.96,nn,0,p.box,-.353),t(i,3.05,1.04,.274,.295,.28,tn),n(i,3.06,1.191,.108,.087,en),r(i,3.04,i+e*.33,3.43,-.66,.138,Qt)}t(0,3.04,.91,5.43,.143,.139,nn);let c=e.vertexCount;for(let t=0;t<i;t++){let n=t%2?0xffdfab:a,r=(e,n,r=0)=>{let a=Math.sin(rn*e),s=Math.min(n,1),c=Math.max(0,n-1);return[(t+e-i*.5)*o,3.63-.55*s-.121*Math.sin(rn*s)-.037*a*s-c*(.232+.129*a),-.56+1.61*s+.052*a*s+.034*Math.sin(c*rn)+r]};for(let t=0;t<6;t++){let i=t/6,a=(t+1)/6;for(let[o,c]of[[0,.23],[.23,.58],[.58,.89],[.89,1],[1,1.12],[1.12,1.88],[1.88,2]])s(e,r(i,o),r(i,c),r(a,c),r(a,o),m(c===2?en:n,(.91+.135*Math.sin(t*.95))*(o>=1?.81:o<.2?.72:1)));s(e,r(i,1.797,.005),r(i,1.823,.005),r(a-.048,1.823,.005),r(a-.048,1.797,.005),en)}}y(e,c,`cloth`,3.63,.071),e instanceof z&&e.banner(c,0,3.63,5)}var{oak:sn,heart:cn,dark:ln,ink:un,iron:dn,steel:fn,brass:pn,gold:mn,red:hn}=Xt,gn=[-1,1],_n=Math.PI;function vn(e,t){let{b:n,disc:r,rod:i,strap:a}=t;function s(t,a,o){n(t,a+.332,o,1.01,.612,.778,cn),n(t,a+.675,o,1.056,.209,.858,sn,0,F(0,2));for(let e of gn)n(t+e*.383,a+.38,o,.132,.828,.932,dn,0,F(1,2,!0,!0)),n(t,a+.37+e*.292,o+.391,1.08,.134,.108,sn),i(t+e*.345,a+.133,t,a+.421,o+.411,.099,sn),r(t+e*.383,a+.674,o+.469,.089,.052,mn);n(t,a+.581,o+.449,.185,.218,.097,pn),Re(e,t,a+.62,o+.48,0,.32,hn)}function u(t,n,i){let a=(e,r)=>[[0,.535],[.408,.37],[.46,.058],[.327,-.272],[0,-.566],[-.327,-.272],[-.46,.058],[-.408,.37]].map(([a,o])=>[t+a*r,n+o*r,i+e]);o(e,[a(-.09,.92),a(-.026,1),a(.046,.984)],dn,{capStart:!0}),o(e,[a(.046,.984),a(.101,.925),a(.112,.806)],mn),o(e,[a(.112,.806),a(.12,.65)],hn,{capEnd:!0});for(let[e,t,n]of a(.119,.891))r(e,t,n,.061,.057,fn);Re(e,t,n+.32,i+.129,0,.46,hn)}function d(t,r,i,a){let s=(e,n)=>c(`y`,[t,.043+a*e,r],i*n,i*n,12);o(e,[[0,.78],[.092,.853],[.344,.978],[.557,1],[.81,.938],[1,.807]].map(([e,t])=>s(e,t)),(e,t)=>t.x>.44?8933431:cn,{capEnd:!0});for(let[n,o]of[[.075,.858],[.455,1],[.895,.91]])I(e,`y`,t,.043+a*n,r,[[-.05,i*o],[-.032,i*o+.026],[.03,i*o+.026],[.049,i*o]],12,dn);for(let n=0;n<12;n++){let o=n*_n/6,s=(e,n)=>[-.255,-.205,.205,.255].map((s,c)=>{let l=i*n+(c===1||c===2?.027:0);return[t+Math.sin(o+s)*l,.043+a*e,r+Math.cos(o+s)*l]});for(let[t,r,i,a]of[[.117,.417,.877,.997],[.494,.851,1,.927]]){let o=s(t,i),c=s(r,a);for(let t=0;t<3;t++){let r=t===1?n%3?sn:0x996444:cn;l(e,o[t],o[t+1],c[t],r),l(e,c[t],o[t+1],c[t+1],r)}}}n(t,.055+a,r,1.55*i,.024,1.55*i,cn,0,p.cyl)}function f(t,r,s){n(t,1.52,r,.114,1.56,.118,cn);let l=(e,n,i)=>c(`y`,[t,e,r],n,i,10);o(e,[l(1.29,.191,.149),l(1.562,.239,.193),l(1.809,.333,.238),l(1.986,.248,.195),l(2.02,.159,.149)],s,{capEnd:!0}),n(t,1.815,r+.177,.598,.484,.289,s,0,P.cuirass,0,R.steel),n(t,1.756,r+.317,.143,.155,.057,mn,0,P.socket),n(t,1.527,r,.493,.066,.427,ln,0,p.cyl),a(t,1.528,r+.218,.115,.095,.041);for(let a of gn){I(e,`y`,t+a*.354,1.842,r,[[-.033,.227,.28],[.07,.25,.315],[.185,.207,.257],[.257,.093,.141]],8,s),i(t,1.717,t+a*.244,1.901,r+.202,.079,pn);for(let e=0;e<2;e++)n(t+a*(.363+e*.016),1.855-e*.081,r,.397-e*.053,.118,.527-e*.031,e?dn:pn,a*.29,p.cyl);n(t+a*.326,1.699,r,.192,.33,.232,dn,a*.143,p.cyl),n(t+a*.357,1.513,r,.221,.221,.249,s,-a*.172,p.ico),n(t+a*.133,1.135,r,.214,.398,.27,dn,0,p.cyl6),n(t+a*.133,.995,r+.049,.233,.152,.373,ln),i(t,1.63,t+a*.256,1.78,r+.21,.044,pn)}for(let e=0;e<3;e++)n(t,1.26+e*.113,r,.565-e*.035,.148,.46,e?dn:pn,0,p.cyl);o(e,[l(2.046,.187,.179),l(2.331,.222,.206),l(2.437,.156,.156),l(2.5,.048,.049)],s,{capEnd:!0}),n(t,2.331,r,.466,.04,.439,pn,0,p.cyl),n(t,2.227,r+.185,.347,.09,.075,un),n(t,2.222,r+.172,.423,.326,.159,s,0,P.visor,0,R.steel),n(t,2.191,r+.259,.058,.201,.052,pn,0,P.blade)}return{crate:s,shield:u,barrel:d,armor:f}}var yn=new Map;function bn(e,t,n=1){let r=yn.get(e);if(r)return r;let i=[],a=t.map(([e,t,r,i,a])=>[[t-i,r],[-t+i,r],[-t,r-i],[-t,-r+i],[-t+i,-r],[t-i,-r],[t,-r+i],[t,r-i]].map(([t,r])=>n===1?[t+a,e,-r]:n===2?[t+a,r,e]:[e,t+a,r]));for(let e=1;e<a.length;e++)for(let t=0;t<8;t++){let n=a[e-1],r=a[e],o=(t+1)%8;i.push(...n[t],...n[o],...r[t],...r[t],...n[o],...r[o])}let o=a[0],s=a[a.length-1];for(let e=1;e<7;e++)i.push(...o[0],...o[e+1],...o[e],...s[0],...s[e],...s[e+1]);let c=new ce;return c.setAttribute(`position`,new N(i,3)),c.computeVertexNormals(),yn.set(e,c),c}var xn=[[.462,.493,.061,0],[.476,.489,.134,-.043],[.451,.5,.073,.203],[.36,.489,.19,.08],[.471,.41,.178,-.065],[.37,.5,.13,.126]];function Sn(e,t=1){let[n,r,i,a]=xn[e],o=[[-.5,.337,n,.11,0],[.394,.491,r,i,0],[.5,.327,r-.041,i,a]];if(t<0){o.reverse();for(let e of o)e[0]*=-1}return bn(`tile`+e+`:`+t,o,e===3?2:0)}var Cn=()=>bn(`tenon`,[[-.5,.48,.49,.084,0],[-.349,.5,.5,.07,0],[-.31,.434,.443,.058,0],[.29,.462,.46,.072,-.012],[.39,.5,.5,.074,0],[.5,.466,.462,.09,0]]),wn=()=>bn(`shoe`,[[-.5,.444,.433,.09,0],[-.359,.5,.5,.11,0],[.406,.5,.5,.116,0],[.5,.4,.422,.073,0]],2),{heart:Tn,iron:En,brass:Dn,gold:On,oak:kn}=Xt;function An(e,t){let{b:n,disc:r,rod:i}=t,a=vn(e,t);function o(t,r,i,a,o,s,c){let l=Math.abs(c)%4,u=bn(`pier`+l,[[-.5,.427,.444,.097,0],[-.34,.495,.49,.063+.018*l,-.009],[.32,.48,.501,.131-.022*l,.011],[.5,.409,.421,.078,.029-l*.021]]),d=e.vertexCount;n(t,r,i,a,o*.975,s,[9668253,0xb29c99,7563651,0xa997a4][l],(l-1.47)*.023,u,0,R.stone);for(let t=3*d;t<e.pos.length;t+=3){let n=e.nor[t+1],i=n<-.16?.245:n>.24?1.31:.746+.54*(e.pos[t+1]-r)/o;if(n>.24){let r=n<.98?.081:.026;e.col[t]+=r,e.col[t+1]+=r*.78,e.col[t+2]+=r*.49}e.col[t]*=i,e.col[t+1]*=i,e.col[t+2]*=i*1.097}}function s(){t.hangingLamp(0,0,0),I(e,`y`,0,0,0,[[.235,.26],[.27,.252],[.349,.109],[.382,.081]],6,Tn),I(e,`y`,0,0,0,[[-.36,.026],[-.289,.126],[-.254,.226]],6,Dn);for(let e of[-1,1])i(e*.114,.192,-e*.114,-.19,.176,.019,Dn);r(0,0,.19,.065,.042,On)}function c(t,i,o,s){a.barrel(t,i,o,s);for(let[e,a]of[[.455,1],[.895,.91]])n(t,.043+e*s,i+o*a,.177,.179,.081,Dn,0,wn()),r(t,.043+e*s,i+o*a+.058,.079,.064,En);I(e,`y`,t,s+.052,i,[[-.026,o*.796],[.023,o*.829],[.048,o*.72]],12,kn),r(t+.18,s*.718,i+o*.921,.107,.099,Tn)}function l(e,t,i,a,o,s=!1){n(e,t,i,a,.251,.48,Tn,0,F(0,3)),n(e,t+.098,i+.211,a+.058,.057,.123,Dn);let c=bn(`blade`,[[-.5,.017,.019,.01,0],[.091,.494,.44,.156,.014],[.5,.143,.17,.076,-.042]]);for(let s=0;s<o;s++){let l=e+a*((s+.5)/o-.5),u=t+[.313,.421,.36,.457,.302][s];for(let e=0;e<4;e++)n(l+.097*(e-1.5),u-.134,i+.26,.213,.41,.123,[3428640,7901479,2180127,5733157][e],e*1.74,c,0,R.leaf);for(let e=0;e<2;e++){let t=l+.103*e,a=u-.112*e,o=i+.35+.044*e;for(let r=0;r<5;r++){let i=1.257*r+s;n(t-.078*Math.sin(i),a+.078*Math.cos(i),o,.114,.164,.086,[0xff90a8,0xffdbb1,0xe94b85][(s+e)%3],i,p.ico,.39,R.plain)}r(t,a,o+.056,.076,.061,On)}}if(s)for(let r=0;r<7;r++){let a=e+Math.sign(e)*(.49+.093*Math.sin(.91*r));n(a,t-.121*r,i+.37,.192,.324,.124,r%2?4155179:7967528,Math.PI+.72*(r%2?1:-1),c,0,R.leaf)}}function u(){on(e,{...t,b:(...e)=>{e[3]>5&&(e[1]-=.137,e[2]-=.128),n(...e)}},11,0x9b142b)}return{stone:o,lantern:s,barrel:c,garden:l,valance:u}}var{heart:jn,iron:Mn,brass:Nn,gold:Pn}=Xt,Fn=[6427949,7674678,4461100,7410481,8658738],In=e=>7.953-1.012*e+.059*e*e+.228*Math.max(0,e-4.86)**2,Ln=-2.82;function Rn(e){return .907+.29*Math.min(1,Math.max(0,1-e/Ln))}function zn(e){let t=Rn(e?-1.204/(1-.691/Ln):-9.29),n=new Pe,r=5.11;n.moveTo(-.5,-.5),n.lineTo(.5,-.5);let i=Math.ceil(r/t/.74);for(let e=i;e>=-i;e--){let i=Math.min(Math.abs(e)*.74,r/t);n.lineTo(Math.sign(e)*i*t/(2*r),(In(i)-4.02)/4-.5)}return n.closePath(),new ae(n,{depth:1,bevelEnabled:!1}).translate(0,0,-.5)}function Bn({b:e,disc:t,rod:n},r){let i=.084,a=-10.073;for(let o of[-1,1]){for(let n=0;n<8;n++){let s=n*.74,c=s+.37,l=(In(s)+In(s+.74))/2,u=o*Math.atan2(In(s+.74)-In(s),.74),d=.74/Math.cos(u);for(let[t,r]of[[-10.111,-2.802],[-2.8379999999999996,.125]])e(o*c,l,(t+r)/2,d+.052,.355,r-t,3543334,u,p.box,0,R.roof,0),e(o*c,l+.152,(t+r)/2,d+.073,.142,r-t,Fn[n%5],u+o*.079,p.box,0,R.roof,0);for(let t=0;t<11+n%2;t++){let r=S(n+9,o*t,56),a=Math.max(0,t-n%2*.5),s=Math.min(11,t+1-n%2*.5);e(c*o,l+.322+.039*r,i-(a+s)*.462,d+.239,.274+.047*r,(s-a)*.924-.041,Fn[Math.floor(r*4.99)],u+o*(.084+r*.039),Sn(n===7?2:t===0?4:(n+t)%2,o),.03*(r-.5),R.roof,1)}for(let t of[i,a])e(c*o,l-.122,t,d+.054,.624,.598,4531750,u,F(0,n,!1,t===a),0,R.timber,0),e(c*o,l-.264,t+.271,d+.05,.236,.245,jn,u,p.box,0,R.timber,0),e(c*o,l+.296,t+.103,d+.193,.365,.871,Fn[(n+2)%5],u+.071*o,Sn(n===7?2:5,o),0,R.roof,0),r?r(c*o,l+.401,t+.55,d-.049,u+.071*o):e(c*o,l+.401,t+.55,d-.049,.052,.064,0xd95c56,u+.071*o,p.box,0,R.roof,1);(n===3||n===7)&&(e(o*c,l-.023,.441,.714,.907,.858,Nn,u,wn(),0,R.brass,0),t(c*o,l,.931,.218,.128,Mn))}e(5.41*o,3.756,-5,.355,.392,10.182,jn);for(let t=0;t<10;t++)e(5.232*o,3.846,-.375-t*1.019,1.053,.253,.224,jn,-.32*o);n(0,7.521,2.421*o,5.456,-.694,.256,jn),n(2.39*o,5.268,5.298*o,3.866,-.694,.274,jn)}for(let t=0;t<12;t++)e(0,8.169,.07-t*.874,.769,.527,1.064,t%3?7675703:Nn,0,Sn(3),.112,t%3?R.roof:R.brass,0);e(0,8.118,.433,.858,.876,.839,Pn,0,P.crown,0,R.brass,0),e(0,7.82,.554,.661,.724,.512,Nn,0,P.socket)}function Vn({b:e}){for(let t of[-1,1]){e(1.396*t,-.664,0,3.182,.369,9.287,4727601,-.44*t,p.box,0,R.roof,0);for(let n=0;n<4;n++)for(let r=0;r<10;r++)e((n+.51)*.706*t,.147-.33*n,4.221-r*.938,1.008,.286,.902,Fn[(r+n)%5],-.342*t,Sn(n===3?2:r===0?4:(r+n)%2,t),0,R.roof,1);e(2.809*t,-1.436,0,.403,.389,9.608,jn);for(let n of[-1,1])e(1.394*t,-.65,n*4.711,3.279,.412,.345,7741234,-.44*t,F(0,3),0,R.roof,0),e(2.735*t,-1.281,n*4.712,.417,.501,.459,Nn,-.44*t,P.socket)}e(0,.193,0,.549,.432,9.756,Nn);for(let t of[-1,1])e(0,.273,4.593*t,.617,.566,.377,Nn,0,wn(),0,R.brass,0),e(0,.597,4.593*t,.41,.243,.361,Pn,0,P.socket,0,R.brass,0)}var{oak:Hn,heart:Un,dark:Wn,brass:Gn,gold:Kn,iron:qn,steel:Jn,red:Yn}=Xt,Xn=[-1,1],Zn=Math.PI,Qn=5254439,$n=0xd8ae73;function er(e,t){let{b:n,disc:r,rod:i}=t;function a(t,n,r,i,a,s,l=1){let u=Array.from({length:12},(e,o)=>{let s=o*Zn/6;return c(`x`,[0,0,0],a,a,5).map(([,e,a])=>[t+Math.sin(s)*(i+e),n+Math.cos(s)*(i+e)*l,r+a])});o(e,[...u,u[0]],s)}function s(t,i,s,c=!1){let l=i+.058;n(t,l,s,1.25,.112,.763,Wn);for(let o of Xn){n(t+o*.558,i+.285,s,.107,.491,.742,Un);for(let e=0;e<3;e++)n(t,i+.151+e*.147,s+o*.345,1.208,.142,.086,e===1?Un:Hn);for(let e of Xn){n(t+e*.539,i+.285,s+o*.359,.164,.526,.119,Gn,0,F(1,e,!0,!0));for(let n of[.143,.437])r(t+e*.54,i+n,s+o*.423,.055,.039,qn)}n(t,i+.501,s+o*.368,1.297,.086,.107,qn),n(t+o*.396,i+.515,s-.423,.196,.093,.115,Gn);let c=e.vertexCount;a(0,0,0,.131,.026,Gn,.598),f(e,c,new be().makeRotationY(o*Zn/2).setPosition(t+o*.633,i+.262,s))}let u=e.vertexCount,d=(e,t)=>Array.from({length:9},(n,r)=>{let i=r*Zn/8;return[e,.229*t*Math.sin(i),.396+.404*t*Math.cos(i)]});o(e,[d(-.629,.907),d(-.561,1),d(.561,1),d(.629,.907)],8470318,{capStart:!0,capEnd:!0});for(let t of Xn)for(let n of[.328,.561])o(e,[d(t*n-.053,1.036),d(t*n+.053,1.036)],n>.5?Kn:qn);if(n(0,.022,.783,1.277,.068,.075,Gn),f(e,u,new be().makeRotationX(c?-1.203:0).setPosition(t,i+.523,s-.396)),n(t,i+.385,s+.431,.237,.231,.063,Gn,0,F(1,0,!0,!0)),r(t,i+.398,s+.481,.126,.057,qn),n(t,i+.362,s+.511,.035,.068,.015,Wn),Re(e,t-.314,i+.45,s+.416,0,.21,Yn),c)for(let e=-1;e<=1;e++)n(t+e*.306,i+.42,s,.292,.221,.537,e?3493217:Yn,0,L(4+e),0,R.cloth)}function l(t,i,a){let s=e.vertexCount;o(e,[[0,.178],[.082,.258],[.243,.279],[.419,.204],[.492,.069],[.577,.145]].map(([e,n],r)=>c(`y`,[t+.032*Math.sin(r*1.5),i+e,a],n,n*.822,9,{rot:.117*r})),$n,{capStart:!0,capEnd:!0}),e instanceof z&&e.weave(s,t,i),n(t-.013,i+.491,a,.207,.059,.191,Qn,.086,p.cyl),r(t+.03,i+.458,a+.106,.071,.081,Gn)}function u(t,r,i,a){I(e,`x`,t,r+.159,i,[[-.421,.129],[-.358,.173],[-.173,.152],[0,.176],[.192,.154],[.357,.17],[.428,.12]],10,a);for(let e of Xn)n(t+e*.218,r+.16,i,.331,.073,.323,Qn,Zn/2,p.cyl),n(t+e*.218,r+.161,i+.167,.072,.074,.028,Gn)}function d(e,t,r){n(e,t+.321,r,.648,.613,.391,4674883,0,L(7),0,R.cloth),n(e,t+.481,r+.175,.609,.23,.119,Qn,0,L(6));for(let i of Xn)n(e+i*.153,t+.209,r+.216,.259,.246,.164,8933945,0,L(9),0,R.leather),n(e+i*.161,t+.394,r+.263,.062,.353,.046,Qn),n(e+i*.161,t+.354,r+.297,.094,.059,.032,Gn),n(e+i*.339,t+.24,r,.137,.328,.261,Qn,0,L(5));u(e,t+.609,r,7484483)}function m(e,t,r){for(let n=0;n<4;n++)a(e+n*.023,t+.014*Math.sin(n),r+.019*n,.152+.011*n,.022,n%2?0xce873e:0xe1a353,1.52);n(e,t+.238,r+.035,.109,.182,.147,Qn),i(e+.128,t+.172,e+.227,t-.283,r+.042,.037,$n)}function h(t,r,i){I(e,`y`,t,r,i,[[0,.093],[.04,.147],[.201,.162],[.274,.072],[.337,.057]],9,4485486),n(t,r+.154,i,.331,.062,.331,Qn,0,p.cyl),n(t,r+.355,i,.143,.075,.143,Gn,0,p.cyl)}function g(e,t,r){for(let i of Xn){n(e+i*.171,t+.042,r,.353,.049,.448,Qn,i*.147),n(e+i*.171,t+.077,r,.324,.047,.417,0xffdda1,i*.147);for(let a=0;a<5;a++)n(e+i*.167,t+.106,r+.061*a-.129,a===4?.117:.233,.012,.013,Un,i*.147)}n(e,t+.104,r+.118,.027,.021,.311,Yn)}function _(e,t,r){for(let i=0;i<3;i++){let a=t+.079+(i===2?.134:0),o=r+(i===2?0:i*.169-.084);n(e,a,o,.161,.704,.161,0xffdda1,Zn/2,p.cyl),n(e-.075,a,o,.17,.056,.17,Yn,Zn/2,p.cyl);for(let t of Xn)n(e+t*.353,a,o,.085,.01,.085,9524520,Zn/2,p.cyl)}}function v(e,t,a){let o=a?3.18:3.434;n(e,.479,t,o,.834,1.075,Un);for(let r=0;r<9;r++)n(e+(r-4)*o/9,.463,t+.549,o/9-.009,.694,.093,r%2?Hn:7423286);for(let s of Xn){n(e,.471+s*.352,t+.606,o+.074,.133,.124,Un,0,F(0,s));for(let i of Xn){let c=e+i*(o/2-.063);n(c,.452,t+s*.531,.192,.961,.224,Hn,0,F(1,i));for(let e of[.101,.853])n(c,e,t+s*.546,.258,.171,.259,a?Gn:qn,0,F(1,0,!0,!0)),r(c,e,t+s*.695,.081,.068,Kn)}if(a)i(e+s*.256,.167,e+s*1.422,.784,t+.648,.128,Hn);else for(let i of[.319,.627]){let a=e+s*.743;n(a,i,t+.612,1.211,.257,.059,Wn),n(a,i,t+.654,1.136,.217,.041,Hn),r(a,i,t+.701,.09,.056,Gn)}}for(let r=-1;r<=1;r++)n(e,.941,t+r*.426,o+.112,.14,.434,Hn,0,F(0,r));n(e,.866,t+.658,o,.111,.088,a?Gn:qn);for(let r of Xn)n(e+r*1.097,.862,t+.711,.079,.094,.031,Jn)}return{chest:s,sack:l,bedroll:u,pack:d,rope:m,flask:h,ledger:g,scrolls:_,counter:v}}var{oak:tr,heart:nr,brass:rr,gold:ir,iron:ar,dark:or,lit:sr}=Xt,cr=[-1,1],lr=0xc5642d,ur=3304544,dr=Math.PI;function fr(e,t){let{b:n,rod:r,disc:i}=t;function a(t,n,r,i,a,s=1){let l=Array.from({length:12},(e,a)=>{let o=a*dr/6;return c(`x`,[0,0,0],i*.17,i*.17,5).map(([,e,a])=>[t+(i+e)*Math.cos(o),n+(i+e)*s*Math.sin(o),r+a])});o(e,[...l,l[0]],a)}function s(t){for(let n of[!0,!1]){let i=(e,r,i)=>[t*(.305+e*(n?.737:1.014)-r*(n?.86:.55)),-.583+e*(n?.912:.537)+r*(n?.563:1),i+(n?-.084:0)+.118*Math.sin(e*dr)];if(o(e,[0,.091,.19,.253,.303,.414,.488,.544,.663,.736,.789,.88,.937,1].map((e,t)=>{let r=[.009,.148,.157,.058,.265,.284,.067,.271,.279,.065,.178,.165,.118,.006][t]*(n?.73:1);return[i(e,-r,.016),i(e,0,.111),i(e,r,.022),i(e,0,-.055)]}),(e,t)=>t.y>.25?0xc8af36:t.z>.19?n?3232794:7962391:2111513,{capStart:!0,capEnd:!0}),!n){r(t*.34,-.562,t*1.231,-.087,.172,.034,4799258);for(let e of[.27,.531,.739])for(let t of cr){let[n,a]=i(e,0,0),[o,s]=i(e+.113,t*.135,0);r(n,a,o,s,.154,.023,6047771)}}}}function l(){let t=(t,n,r=16)=>{let i=e.pos.length;I(e,`y`,0,0,0,t,r,n);for(let t=i;t<e.pos.length;t+=3){let n=Math.hypot(e.pos[t],e.pos[t+2])||1,r=e.pos[t]/n,i=e.pos[t+1],a=e.pos[t+2]/n,o=Math.max(0,a*.93-r*.366)**28,s=Math.abs(r)**6,c=(.336+.41*a+.226*r)*(i<.14?.435+Math.min(.73,1.62*(.14-i)):1);e.col[t]=e.col[t]*c+.935*o+.307*s,e.col[t+1]=e.col[t+1]*c+.388*o+.134*s,e.col[t+2]=e.col[t+2]*c+.131*o+.098*s}};t([[-.739,.006],[-.632,.089],[-.536,.223],[-.391,.358],[-.189,.441],[.011,.467],[.139,.446]],0xef7728),t([[-.632,.094],[-.538,.231],[-.498,.265]],0xffae46),t([[.047,.479],[.106,.564],[.16,.571],[.198,.546]],5842207),t([[.103,.571],[.124,.584],[.149,.576]],0xf2a243),t([[.151,.561],[.253,.542],[.446,.438],[.581,.237],[.633,.085]],5841946);for(let t=0;t<2;t++){let n=t?8:10;for(let r=0;r<n;r++){let i=(r+t*.5)*2*dr/n,a=(e,t,n)=>[e*Math.cos(i)+n*Math.sin(i),t,n*Math.cos(i)-e*Math.sin(i)],s=(e,t,n)=>[a(-e,t,n),a(0,t+.007,n+.052),a(e,t,n),a(0,t,n-.064)],c=t?[s(.013,.331,.58),s(.192,.506,.441),s(.092,.599,.215),s(.016,.639,.064)]:[s(.012,.159,.611),s(.166,.321,.562),s(.116,.421,.456),s(.015,.508,.354)],l=c[0];c.splice(1,0,l.map(([e,t,n],r)=>[e*1.036,t+.031,n*1.036])),o(e,c,(e,t)=>t.y<-.21?3806241:e.y<l[0][1]+.037?0xffc45b:t.x<-.37?0xe99839:t.z>.71?0xc95623:8794138,{capEnd:!0,capStart:!0})}}t([[.576,.162],[.628,.139],[.656,.099]],ur,9),o(e,[[0,.596,.098],[.131,.711,.096],[.146,.826,.091],[.063,.944,.11],[-.061,.984,.097],[-.154,.917,.066],[-.152,.857,.037]].map(([e,t,n])=>c(`y`,[e,t,.045],n,n,8)),(e,t)=>t.x<-.26?0xffad53:0x9f4423,{capEnd:!0})}function u(t,r,i,o=!1){I(e,`y`,t,r,i,o?[[0,.086],[.043,.106],[.134,.118],[.221,.094]]:[[0,.121],[.032,.128],[.174,.093],[.221,.104]],9,o?tr:lr);for(let e of[.039,.199])n(t,r+e,i,o?.222:e<.1?.263:.21,.028,o?.222:e<.1?.263:.21,o?ar:ir,0,p.cyl);a(t+.119,r+.117,i,o?.062:.076,o?nr:rr,o?1.27:1.05),n(t,r+.219,i,.182,.021,.182,0xffde96,0,p.cyl)}function d(t,r,i,o,s=!1){let c=s?.145:.079;I(e,`y`,t,r,i,[[0,c*.78],[.046,c],[.228,c],[.31,.041],[.401,.043],[.41,.059],[.444,.058]],8,o),n(t,r+.455,i,.078,.046,.078,tr,0,p.cyl),n(t,r+.132,i,2.026*c,.071,2.026*c,s?rr:0xe4be75,0,p.cyl),s&&a(t+.131,r+.215,i,.073,o,1.57)}function f(t,r,i,o){if(o===rr){I(e,`y`,t,r,i,[[0,.302,.174],[.028,.351,.207],[.068,.367,.22],[.073,.345,.203],[.038,.311,.181]],12,o);for(let e of cr)a(t+e*.342,r+.091,i,.059,o,.76);for(let e of cr)n(t+.112*e,r+.112,i,.198,.135,.157,e>0?0xa74325:0xe29b43,.21*e,p.ico)}else{I(e,`y`,t,r,i,[[0,.202],[.034,.261],[.074,.291],[.085,.267],[.053,.233]],12,o);for(let e of cr)n(t+.089*e,r+.105,i,.163,.119,.279,e>0?0xd68232:0xb32f34,.29*e,p.ico)}}function m(t,r,i,o=!1){I(e,`y`,t,r,i,[[0,.235],[.084,.26],[.29,.303]],10,tr);for(let e of[.08,.263])n(t,r+e,i,.521+e*.42,.041,.521+e*.42,nr,0,p.cyl);for(let e=0;e<6;e++){let a=e*dr/3;n(t+.151*Math.sin(a),r+(o?.43:.307),i+.149*Math.cos(a),.16,o?.589:.157,.159,o?8734759:e%2?0xa52437:0xdd9330,.31*Math.sin(a),o?p.cyl6:p.ico,.25*Math.cos(a))}o||a(t,r+.288,i,.264,nr)}function h(t,r,i){let o=e.vertexCount;I(e,`y`,t,r,i,[[0,.137],[.073,.209],[.179,.224],[.268,.17],[.295,.211]],10,ar),e instanceof z&&e.paint(o,10,(e,n)=>[(e-t)/.45,(n-r-.15)/.3]);for(let e of cr)a(t+e*.219,r+.203,i,.059,rr);n(t,r+.303,i,.379,.024,.379,lr,0,p.cyl)}function g(t,r,i){I(e,`y`,t,r,i,[[0,.112],[.036,.124],[.074,.044],[.155,.041],[.18,.083]],8,rr),n(t,r+.24,i,.091,.149,.091,0xffdf99,0,p.cyl),n(t,r+.374,i,.068,.144,.077,sr,.09,p.ico)}function _(e,t,i){r(e,t,e+.281,t,i,.031,tr),n(e+.321,t,i,.123,.045,.082,tr,0,p.ico)}function v(e=!1){if(e){for(let e of cr){n(e*1.068,.396,0,.18,.681,.864,nr),n(0,.475,.983*e,2.563,.134,.439,tr);for(let t of cr)n(e*.963,.224,.983*t,.183,.392,.31,nr)}n(0,.79,0,2.764,.115,1.105,tr)}else{for(let e of cr){n(e*1.29,.773,0,.128,.163,1.136,nr,0,F(2,4,!0,!0)),n(e*1.091,.379,0,.137,.456,.854,tr,0,F(1,6));for(let t of cr)n(e*1.111,.637,t*.468,.121,.213,.117,rr)}for(let e of cr){for(let t of cr)n(.984*e,.391,.367*t,.164,.716,.163,nr,-e*.076,F(1,4)),n(.963*e,.224,.983*t,.183,.392,.31,nr,0,F(1,1)),n(.963*e,.074,.983*t,.221,.089,.336,ar);n(0,.475,.983*e,2.563,.134,.439,tr,0,F(0,2)),n(0,.617,.43*e,2.53,.199,.139,nr);for(let t of cr)i(t*1.032,.637,e*.517,.086,.043,rr)}for(let e=-1;e<=1;e++)n(0,.79,e*.37,2.764,.115,.365,tr,0,F(0,e+4));n(0,.281,0,2.019,.131,.145,nr)}}return{acorn:l,leaf:s,hoop:a,mug:u,bottle:d,dish:f,pot:h,basket:m,candle:g,spoon:_,table:v}}var{oak:pr,heart:B,iron:mr,brass:hr,gold:gr,red:_r,dark:vr,lit:yr}=Xt,br=[-1,1],xr=Math.PI;const acornBindings={...goldenFoxMaterials(),Architecture:z,attribute:ge,smoothstep:De,uv:Ne,vec3:fe};
var AcornSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.698,.969,1.095]},slate:{...h.slate,tint:[.77,.945,1.11]},masonry:{...h.masonry,tint:[1.12,1.055,.895]},plaster:{...h.plaster,tint:[1.09,1.155,1.05]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.AcornHall=class extends t{dressCanvas(e){b(this,e,.92),v(this,e,`canvas`,h)}part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.24)&&((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;for(let e=t;e<this.vertexCount;e++){let i=3*e,a=n.getX(e-t)*r,o=.94-.34*g(a+.45,.39)+.18*g(a-.405,.15);this.col[i]*=o,this.col[i+1]*=o,this.col[i+2]*=.26+.74*o}}}shadeHall(e,t,n,r,i){this.occlude();for(let a=0;a<this.pos.length;a+=3){if(this.col[a]>1.24)continue;let o=this.pos[a],s=Math.abs(o),c=this.pos[a+1],l=this.pos[a+2],u=this.nor[a+1],d=this.nor[a+2],f=g(l-.71,1.81),p=Math.max(g(s-n,.65),g(s-4.958,.68)),m=p*f*(.33*g(c-3.69,.49)+.24*g(c-1.17,.31)),h=g(s-2.13,1.02)*g(l-.14,.63)*g(c-4.49,.36),v=g(s,1.87)*g(l+.24,.66)*g(c-5.82,1.36),y=g(o-e,2.93)*g(l-t-.36,.68),b=g(o-e,2.88)*g(l-t+1.82,1.14),S=Math.max(g(c-.79,.18),g(c-1.48,.18),g(c-2.16,.18)),C=g(o-r,1.91)*g(l-i-.94,1.9)*g(c-1.05,1.92),w=g(s-2.813,1.63)*g(l+(o<0?4.009:3.745),1.91),T=g(c-.062,x.contact.radius)*(.31*w+.34*y+.21*f*p)+y*.38*g(c-1.013,.18)+.27*b*S,E=m+.28*h+.26*v+.23*f*g(c-3.36,.64)*Math.max(0,-u),D=_(x,E,T,u),O=y*(.26+.51*g(c-1.18,.46))+b*(.66+.22*g(c-1.81,1.35))+.28*w*g(c-.879,.74)+.27*C,k=.075*Math.max(0,.7*u+.47*d-.47*this.nor[a]);this.col[a]*=D*(1+O+k),this.col[a+1]*=D*(1+O*.89+k),this.col[a+2]*=D*(1+O*.53+k*.79)}}},e.acornWash=function(e,t,n){let u=e.geometry,d=u.getAttribute(`position`),f=u.getAttribute(`workshopLight`),p=Math.cos(t.yaw),m=Math.sin(t.yaw);for(let e=0;e<d.count;e++){let r=d.getX(e)-t.x,i=d.getZ(e)-t.z,a=r*p-i*m,o=r*m+i*p,s=d.getY(e)-n,c=g(a+1.228,3.65)*g(o+6.88,1.34)*g(s-1.25,1.44),l=g(a+1.228,3.45)*g(o+8.87,1.22)*g(s-1.68,2.19),u=g(Math.abs(a)-4.849,1.96)*g(o-1.145,1.82)*g(s-2.687,2.13),h=g(Math.abs(a)-2.813,1.77)*g(o+3.88,2.01)*g(s-1.03,1.36);f.setX(e,f.getX(e)+.39*c+.48*l+.34*u+.23*h)}if(typeof document>`u`)return;let h=e.material,_=h.clone(),v=y(),b=s(),S=a(.48,.52,b.x).oneMinus().mul(a(.48,.52,b.y)),C=o(v,b.mul(c(2,2))).r.sub(.5).mul(S).mul(x.timber.grain),w=r(`trimUV`,`vec2`),T=a(.497,.51,w.x).mul(a(.74,.751,w.x).oneMinus()).mul(a(.66,.68,w.y)),E=i(l(1),l(.66,.78,.9),T);_.colorNode=h.colorNode.mul(C.add(1)).mul(E),_.roughnessNode=i(h.roughnessNode,x.timber.roughness,S.mul(.68)),_.name=`Copper Acorn · chestnut wash`,e.material=_,e.geometry.addEventListener(`dispose`,()=>{v.dispose(),_.dispose()})},e})({});
var QuarterSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.72,.79,.91]},slate:{...h.slate,tint:[.8,.94,1.12]},masonry:{...h.masonry,tint:[1.12,1.055,.895]},plaster:{...h.plaster,tint:[1.09,1.155,1.05]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.QuartermasterHall=class extends t{part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.24)&&((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=3*e,a=n.getX(e-t)*r,o=.94-.34*g(a+.45,.39)+.18*g(a-.405,.15);this.col[i]*=o,this.col[i+1]*=o,this.col[i+2]*=.26+.74*o}}}shadeShop(e){this.occlude(`atelier`);for(let t=0;t<this.pos.length;t+=3){if(this.col[t]>1.24)continue;let n=Math.abs(this.pos[t]),r=this.pos[t+1],i=this.pos[t+2],a=this.nor[t+1],o=Math.max(g(n-2.199,.59)*g(i+2.596,.83),g(n-4.839,.66)*g(i+3.276,.85)),s=g(n-2.452,2.16)*g(i+6.33,1.13),c=g(n-2.392,1.98)*g(i-e,1.04),l=Math.max(...[.79,1.75,2.72].map(e=>g(r-e,.19))),u=g(r-.06,x.contact.radius)*(.42*o+.37*c+.27*s)+.38*s*l+.43*c*g(r-.91,.18),d=g(i+3.12,.64),f=o*(.36*g(r-3.37,.54)+.28*g(r-.67,.22))+d*(.46*g(r-6.19,.64)+.32*g(r-4.1,.47))+.34*g(i+2.39,1.22)*g(r-3.63,.56)*Math.max(0,-a)+.29*g(i+6.88,.53)*g(n-1.03,.39)*g(r-1.41,1.96),p=_(x,f,u,a),m=.53*s+.36*c*g(r-1.07,.87);this.col[t]*=p*(1+m),this.col[t+1]*=p*(1+.83*m),this.col[t+2]*=p*(1+.49*m)}}},e.quartermasterWash=function(e,t,n,r){let l=e.geometry,u=l.getAttribute(`position`),d=l.getAttribute(`workshopLight`),f=Math.cos(t.yaw),p=Math.sin(t.yaw);for(let e=0;e<u.count;e++){let i=u.getX(e)-t.x,a=u.getZ(e)-t.z,o=Math.abs(i*f-a*p),s=i*p+a*f,c=u.getY(e)-n,l=g(o-2.243,1.74)*g(s+1.946,1.84)*g(c-2.272,2.18),m=g(o-1.289,2.78)*g(s+5.365,2.46)*g(c-2.32,2.37),h=g(o-3.797,2.17)*g(s-r,1.73)*g(c-1.56,1.84);d.setX(e,d.getX(e)+.46*l+.63*m+.47*h)}if(typeof document>`u`)return;let m=e.material,h=m.clone(),_=y(),v=s(),b=a(.48,.52,v.x).oneMinus().mul(a(.48,.52,v.y)),S=o(_,v.mul(c(2,2))).r.sub(.5).mul(b).mul(x.timber.grain);h.colorNode=m.colorNode.mul(S.add(1)),h.roughnessNode=i(m.roughnessNode,x.timber.roughness,b.mul(.68)),h.name=`Quartermaster - chestnut wash`,e.material=h,e.geometry.addEventListener(`dispose`,()=>{_.dispose(),h.dispose()})},e})({});
var ForgeSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.84,.79,.83]},slate:{...h.slate,tint:[.8,.94,1.12]},masonry:{...h.masonry,tint:[1.07,1.03,1.01]},plaster:{...h.plaster,tint:[1.09,1.155,1.05]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.ForgeHall=class extends t{part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.24)&&((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=3*e,a=n.getX(e-t)*r,o=.94-.34*g(a+.45,.39)+.18*g(a-.405,.15);this.col[i]*=o,this.col[i+1]*=o,this.col[i+2]*=.26+.74*o}}}shadeForge(){this.occlude();for(let e=0;e<this.pos.length;e+=3){if(this.col[e]>1.24)continue;let t=this.pos[e],n=Math.abs(t),r=this.pos[e+1],i=this.pos[e+2],a=this.nor[e+1],o=Math.max(g(n-2.7,.73),g(n-4.86,.75))*g(i+.74,1.91),s=g(n-1.77,1.08)*g(i-.49,.87),c=g(r-6.58+.75*n,.58)*g(i-.37,.9),l=g(n-2.85,1.53)*g(i+3.44,1.12),u=g(t+3.28,1.98)*g(i+6.79,1.68),d=g(Math.hypot(t+3.28,(r-1.627)*1.24)-.86,.33),f=o*(.45*g(r-.81,.28)+.39*g(r-.08,.33))+l*(.44*g(r-1.34,.22)+.33*g(r-.42,.29))+u*(.48*g(r-.44,.3)+.36*g(r-2.47,.28)),p=.45*c+.36*s*g(r-4.96,.39)+.38*o*g(r-3.27,.41)+.35*g(i+.4,1.42)*g(r-3.23,.49)*Math.max(0,-a),m=_(x,p,f,a),h=u*(.55*g(r-1.87,1.89)+.87*d),v=.32*l*g(r-1.54,.97);this.col[e]*=m*(1+h+v),this.col[e+1]*=m*(1+.42*h+.86*v),this.col[e+2]*=m*(1+.08*h+.64*v)}}},e.forgeWash=function(e,t,n){let r=e.geometry,l=r.getAttribute(`position`),u=r.getAttribute(`workshopLight`),d=Math.cos(t.yaw),f=Math.sin(t.yaw);for(let e=0;e<l.count;e++){let r=l.getX(e)-t.x,i=l.getZ(e)-t.z,a=r*d-i*f,o=r*f+i*d,s=l.getY(e)-n,c=g(a-(a<0?-2.18:2.7),1.76)*g(o-.44,1.85)*g(s-2.48,1.93),p=g(a+3.28,2.38)*g(o+6.53,2.47)*g(s-1.78,2.09);u.setX(e,u.getX(e)+.44*c+.59*p)}if(typeof document>`u`)return;let p=e.material,m=p.clone(),h=y(),_=s(),v=a(.48,.52,_.x).oneMinus().mul(a(.48,.52,_.y)),b=o(h,_.mul(c(2,2))).r.sub(.5).mul(v).mul(x.timber.grain);m.colorNode=p.colorNode.mul(b.add(1)),m.roughnessNode=i(p.roughnessNode,x.timber.roughness,v.mul(.68)),m.name=`Burr - chestnut wash`,e.material=m,e.geometry.addEventListener(`dispose`,()=>{h.dispose(),m.dispose()})},e})({});
var TailorSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.78,.8,.87]},slate:{...h.slate,tint:[.86,.92,1.04]},masonry:{...h.masonry,tint:[1.12,1.055,.895]},plaster:{...h.plaster,tint:[1.06,1.04,.98]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.TailorHall=class extends t{part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.24)&&((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=3*e,a=n.getX(e-t)*r,o=.94-.34*g(a+.45,.39)+.18*g(a-.405,.15);this.col[i]*=o,this.col[i+1]*=o,this.col[i+2]*=.26+.74*o}}}shadeShop(){this.occlude(`atelier`);for(let e=0;e<this.pos.length;e+=3){if(this.col[e]>1.24)continue;let t=this.pos[e],n=Math.abs(t),r=this.pos[e+1],i=this.pos[e+2],a=this.nor[e+1],o=Math.max(g(n-1.91,.53)*g(i+2.27,.59),g(n-4.82,.56)*g(i+1.97,.62)),s=g(t+2.092,2.27)*g(i+2.32,1.14),c=g(t-2.011,1.73)*g(i+2.99,.62),l=g(r-8.82+.646*n,.49)*g(i+2.52,.81),u=g(n-3.349,1.93)*g(i+2.34,1.57),d=g(t+3.47,1.78)*g(i+1.73,.96),f=g(n-3.145,1.55)*g(i+5.91,1.19),p=g(n-3.26,1.52)*g(i+6.79,.53),m=o*(.38*g(r-.78,.22)+.46*g(r-.07,.31))+d*.37*g(r-1.066,.16)+f*.4*g(r-1.09,.2)+p*(.39*g(r-2.79,.2)+.31*g(r-1.51,.17)),h=.46*l+.38*o*g(r-3.43,.39)+s*(.42*g(r-4.32,.32)+.36*g(r-6.31,.34))+c*.35*g(r-5.95,.37)+u*.42*g(r-3.41,.52)+.32*g(i+6.91,.48)*g(n-1.08,.29)*g(r-1.72,1.91),v=_(x,h,m,a),y=.28*d*g(r-1.53,.88)+.39*f*g(r-1.37,.99)+.24*p;this.col[e]*=v*(1+y),this.col[e+1]*=v*(1+.91*y),this.col[e+2]*=v*(1+.78*y)}}},e.tailorWash=function(e,t,n){let r=e.geometry,l=r.getAttribute(`position`),u=r.getAttribute(`workshopLight`),d=Math.cos(t.yaw),f=Math.sin(t.yaw);for(let e=0;e<l.count;e++){let r=l.getX(e)-t.x,i=l.getZ(e)-t.z,a=Math.abs(r*d-i*f),o=r*f+i*d,s=l.getY(e)-n,c=g(a-1.829,1.94)*g(o+.814,1.97)*g(s-2.446,1.83),p=g(a-1.372,2.82)*g(o+5.317,2.41)*g(s-2.46,2.37),m=g(a,1.68)*g(o+4.611,2.18)*g(s-2.66,2.46);u.setX(e,u.getX(e)+.46*c+.49*p+.21*m)}if(typeof document>`u`)return;let p=e.material,m=p.clone(),h=y(),_=s(),v=a(.48,.52,_.x).oneMinus().mul(a(.48,.52,_.y)),b=o(h,_.mul(c(2,2))).r.sub(.5).mul(v).mul(x.timber.grain);m.colorNode=p.colorNode.mul(b.add(1)),m.roughnessNode=i(p.roughnessNode,x.timber.roughness,v.mul(.68)),m.name=`Needle - chestnut wash`,e.material=m,e.geometry.addEventListener(`dispose`,()=>{h.dispose(),m.dispose()})},e})({});
var BarracksSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.82,.8,.86]},slate:{...h.slate,tint:[.8,.94,1.09]},masonry:{...h.masonry,tint:[1.12,1.055,.895]},plaster:{...h.plaster,tint:[1.06,1.04,.98]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.BarracksHall=class extends t{part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.24)&&((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=3*e,a=n.getX(e-t)*r,o=.94-.34*g(a+.45,.39)+.18*g(a-.405,.15);this.col[i]*=o,this.col[i+1]*=o,this.col[i+2]*=.26+.74*o}}}shadeQuarters(){for(let e=0;e<this.pos.length;e+=3){if(this.col[e]>1.24)continue;let t=Math.abs(this.pos[e]),n=this.pos[e+1],r=this.pos[e+2],i=this.nor[e+1],a=Math.max(g(t-2.585,.54),g(t-4.81,.57))*g(r+.79,.87),o=g(t-1.76,1.05)*g(r+.08,.61)*g(n-4.29,.27),s=g(t-3.69,1.36)*g(r+.82,.66),c=g(t-3.39,1.79)*Math.max(g(r+3.12,1.14),g(r+5.56,1.14)),l=Math.max(g(n-.69,.18),g(n-1.86,.22)),u=g(t,1.71)*g(r+8.37,1.03),d=g(t-1.92,.91)*g(r+8.81,.69),f=a*(.41*g(n-1.05,.24)+.36*g(n-.06,.27))+.39*c*l+.38*u*g(n-1.035,.2)+(.31*d+.29*c+.24*u)*g(n-.337,.19),p=.39*o+.37*a*g(n-3.84,.42)+s*(.34*g(n-3.18,.34)+.27*g(n-1.14,.26))+.34*g(r+.49,.65)*g(n-3.58,.33)*Math.max(0,-i),m=_(x,p,f,i)*(1-.14*c*g(t-4.11,.89)),h=.25*c*g(t-2.48,1.41)*g(n-1.65,1.75)+.41*u*g(n-1.77,1.73)+.25*d;this.col[e]*=m*(1+h),this.col[e+1]*=m*(1+.88*h),this.col[e+2]*=m*(1+.62*h)}}},e.barracksWash=function(e,t,n){let r=e.geometry,l=r.getAttribute(`position`),u=r.getAttribute(`workshopLight`),d=Math.cos(t.yaw),f=Math.sin(t.yaw);for(let e=0;e<l.count;e++){let r=l.getX(e)-t.x,i=l.getZ(e)-t.z,a=Math.abs(r*d-i*f),o=r*f+i*d,s=l.getY(e)-n,c=g(a-2.235,1.95)*g(o+.342,1.89)*g(s-2.255,1.98),p=g(a-1.692,2.74)*g(s-2.792,2.68)*(g(o+4.388,2.44)+g(o+6.73,2.61));u.setX(e,u.getX(e)+.52*c+.49*p)}if(typeof document>`u`)return;let p=e.material,m=p.clone(),h=y(),_=s(),v=a(.48,.52,_.x).oneMinus().mul(a(.48,.52,_.y)),b=o(h,_.mul(c(2,2))).r.sub(.5).mul(v).mul(x.timber.grain);m.colorNode=p.colorNode.mul(b.add(1)),m.roughnessNode=i(p.roughnessNode,x.timber.roughness,v.mul(.68)),m.name=`Barracks - chestnut wash`,e.material=m,e.geometry.addEventListener(`dispose`,()=>{h.dispose(),m.dispose()})},e})({});
var LodgeSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}function b(e,t,n=.925){let r=/* @__PURE__ */ new Map;for(let n=t*3;n<e.pos.length;n+=3){let t=e.pos[n]+`,`+e.pos[n+1]+`,`+e.pos[n+2],i=r.get(t);i||r.set(t,i=[]),i.push(n)}let i=e.nor;for(let e of r.values()){if(e.length<2)continue;let t=e.map(t=>{let r=0,a=0,o=0;for(let s of e)i[t]*i[s]+i[t+1]*i[s+1]+i[t+2]*i[s+2]>n&&(r+=i[s],a+=i[s+1],o+=i[s+2]);let s=Math.hypot(r,a,o)||1;return[r/s,a/s,o/s]});e.forEach((e,n)=>{[i[e],i[e+1],i[e+2]]=t[n]})}}let x={...h,timber:{...h.timber,tint:[.88,.81,.84]},slate:{...h.slate,tint:[.78,.97,1.06]},masonry:{...h.masonry,tint:[1.02,1.04,1.08]},plaster:{...h.plaster,tint:[1.06,1.04,.98]},brass:{...h.brass,tint:[.91,.85,.89]}},S={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.LodgeHall=class extends t{part(...e){let t=this.vertexCount,n=S[e[10]];if(super.part(...e),!n)return;let r=e[7];typeof r!=`number`&&r.r>1.2||((n===`slate`||n===`timber`&&Math.max(e[4],e[5],e[6])>2)&&b(this,t,.966),v(this,t,n,x))}shadeLodge(e,t,n){for(let r=0;r<this.pos.length;r+=3){if(r>=3*e&&r<3*t||this.col[r]>1.18)continue;let i=this.pos[r],a=Math.abs(i),o=this.pos[r+1],s=this.pos[r+2],c=this.nor[r+1],l=g(a-3.12,.84)*g(s+.88,.94),u=g(s+.81,.79)*g(a-2.47,1.37)*g(o-3.69,.57),d=g(a-3.16,.61)*g(s+5.29,5.32),f=g(i+2.36,1.06)*g(s+3.78,1.86),p=g(i-2.57,1.04)*g(s+4.08,2.19),m=g(a-(a<.905?0:1.81),.89)*g(s-n,.83),h=g(i+4.39,1.44)*g(s+1.36,.56),v=l*(.46*g(o-.96,.24)+.39*g(o-.09,.33))+(.37*m+.32*f+.36*p)*g(o-.09,.28)+.41*f*g(o-.85,.17)+.33*m*g(o-1.21,.21),y=.32*u+.36*l*g(o-3.87,.36)+d*(.44*g(o-3.78,.62)+.29*g(o-1.36,.28))+.35*g(s+.12,.53)*g(o-4.63,.29)*g(a,3.45)+.26*h*g(o-1.99,.29),b=_(x,y,v,c),S=.39*f*g(o-1.24,1.14)+.32*p*g(o-1.36,1.48)+.24*m*g(o-1.18,.87)+.16*h;this.col[r]*=b*(1+S),this.col[r+1]*=b*(1+.83*S),this.col[r+2]*=b*(1+.54*S)}}},e.lodgeWash=function(e,t,n){let r=e.geometry,l=r.getAttribute(`position`),u=r.getAttribute(`workshopLight`),d=Math.cos(t.yaw),f=Math.sin(t.yaw);for(let e=0;e<l.count;e++){let r=l.getX(e)-t.x,i=l.getZ(e)-t.z,a=r*d-i*f,o=Math.abs(a),s=r*f+i*d,c=l.getY(e)-n,p=g(o,2.84)*g(s+.413,1.73)*g(c-3.444,1.82),m=g(o-2.187,1.91)*g(c-3.159,2.61)*(g(s+1.582,2.18)+g(s+5.265,2.32)+g(s+8.694,2.08)),h=g(a+2.48,1.51)*g(s+2.98,1.98)*g(c-1.43,1.44);u.setX(e,u.getX(e)+.38*p+.41*m+.36*h)}if(typeof document>`u`)return;let p=e.material,m=p.clone(),h=y(),_=s(),v=a(.48,.52,_.x).oneMinus().mul(a(.48,.52,_.y)),b=o(h,_.mul(c(2,2))).r.sub(.5).mul(v).mul(x.timber.grain);m.colorNode=p.colorNode.mul(b.add(1)),m.roughnessNode=i(p.roughnessNode,x.timber.roughness,v.mul(.68)),m.name=`Lodge - chestnut wash`,e.material=m,e.geometry.addEventListener(`dispose`,()=>{h.dispose(),m.dispose()})},e})({});
function Sr(e,t){let n=Ve(`tavern`),r=e.frame(n.x,n.z,n.yaw),i=-Ue.lodge,a=4.95,o=3.817,s=-1.228,c=1.19,l=3.087,u=-6.957,d=e=>({x:e*2.813,z:e<0?-4.009:-3.745});e.paths.push([...r.w(0,i),4.54,5.220000000000001],[...r.w(0,1.5),2.91,5.325]);let m=(t,i,a,o,s,c,l=0)=>e.col.addBox(...r.w(t,a),o/2,c/2,n.yaw,r.y0+i,r.y0+i+s,l);m(0,0,i-4,a*2,4.15,.26),m(0,4.14,i,11.16,3.86,9.856,1),m(l,0,u,2.216,2.233,1.628),m(l,2.233,u,1.247,7.22,1.253),m(s,.06,-6.928,3.738*c,.996,.77,1);for(let t of br){m(t*o,0,.917,.799,3.66,.798,1),m(t*4.719,0,.022,.744,4.11,1.368),m(t*a,0,-.871,.27,4.14,.508,1),e.col.addCyl(...r.w(t*4.64,1.27),.445,r.y0,r.y0+1.142,1),m(t*a,0,i,.27,4.15,8),m(t*4.439,0,-1.22,1.138,4.15,.29);let n=d(t),[s,c]=r.w(n.x,n.z);e.col.addBox(s,c,1.2845,.435,0,r.y0,r.y0+.73,1);for(let t of br)e.col.addBox(s,c+t*.983,1.28,.2105,0,r.y0+.412,r.y0+.515,1)}e.col.addCyl(...r.w(-4.218,-7.807),.481,r.y0,r.y0+1.287,1),m(4.4,0,3.04,1.74,.573,.517,1);let[g,_]=r.w(l,u);if(e.world.smokers.push({x:g,y:r.y0+9.614,z:_,kind:`chimney`}),!h.geometryEnabled)return;let v=e.miniature?e.acc(n.x,n.z):new z(!0),y=v.vertexCount,b=[],x=(e,t)=>{v instanceof z&&v.tierSince(e,t)},C=Zt(()=>v),{b:w,rod:T,disc:E,beam:D,casement:O,hangingLamp:k,arch:ee}=C,{stone:A,barrel:te,garden:ne,valance:re,lantern:j}=An(v,C),{crate:ie,shield:ae}=vn(v,C),{chest:se,sack:ce}=er(v,C),{acorn:le,leaf:ue,hoop:de,mug:fe,bottle:pe,dish:me,pot:he,basket:ge,candle:_e,spoon:ve,table:ye}=fr(v,C);function M(e,t,n,r,i=0,a=1,o=a,s=a){f(v,e,new be().makeRotationY(i).scale(new Ae(a,o,s)).setPosition(t,n,r))}function xe(e,t,n,r){let i=v.vertexCount;le(),M(i,e,t,n,0,r)}function Se(t,n,i,a=!1){let[o,s]=r.w(t,i);e.world.pendants.push({x:o,y:r.y0+n,z:s,fire:a})}let we=(e,t,n,r,i,a)=>w(e,t,n,r,i,a,0xd59c71,0,p.box,0,R.plaster);t(r,`The Copper Acorn`,0,4.085,.853,5.462);for(let e=-9;e<=9;e++)w(0,.017,i+e*.434,10.01,.083,.428,e%2?pr:6635574);we(0,2.07,i-4,10.02,4.14,.26);for(let e of[-.513,i-4]){w(0,6.02,e,10.22,4,.315,0xc8875f,0,zn(e>-1),0,R.plaster,0),w(0,4.119,e,e>-1?12.49:10.27,.674,.951,B);for(let t of br)e>-1&&T(t*5.272,4.098,0,7.743,e+.194,.191,B),D(t*1.42,5.394,e,.334,2.773,.578),T(t*1.392,6.257,t*3.477,4.139,e,.237,B)}let Te=v.vertexCount,De=typeof navigator<`u`&&navigator.maxTouchPoints>0,Oe=[];Bn(C,e.miniature||De?void 0:(e,t,i,a,o)=>{let s=Math.min(1,Math.max(0,1-i/Ln)),c=Rn(i),[l,u]=r.w(e*c,i+s*.691);Oe.push(new be().makeRotationY(n.yaw).scale(new Ae(c,1,1)).multiply(new be().makeRotationZ(o)).scale(new Ae(a,.052,.064)).setPosition(l,r.y0+t,u))});for(let e=3*Te;e<v.pos.length;e+=3){let t=v.pos[e+2],n=Math.max(0,Math.min(1,1-t/Ln)),r=v.pos[e],i=Rn(t);v.pos[e]*=i,v.pos[e+2]+=n*.691;let a=v.nor[e]/i,o=v.nor[e+1],s=n>0&&n<1?(v.nor[e+2]-a*r*.29/-Ln)/(1-.691/Ln):v.nor[e+2],c=Math.hypot(a,o,s)||1;v.nor[e]=a/c,v.nor[e+1]=o/c,v.nor[e+2]=s/c}let N=v.vertexCount;Vn(C),M(N,0,7.663,-4.681,xr/2,1.105,1,1.17);for(let e of br){let t=v.vertexCount;for(let e of br)w(e*2.678,4.49,-1.633,.16,1.96,3.15,B,0,p.box,0,R.plain,0);w(0,6.11,-1.596,5.656,1.418,3.44,0xbe895c,0,p.prism,0,R.plaster,0),w(0,4.246,-.388,5.522,2.414,1.031,0xd59c71,0,p.box,0,R.plaster,0);for(let e of[-1,1]){w(e*1.319,4.929,0,.195,1.903,.329,B);let t=v.vertexCount;O(.829,.951,!1),M(t,e*1.171,4.879,.145)}M(t,e*5.259,.844,-4.681,e*xr/2,1.105,1,1)}for(let e of br){let t=e*a;w(t,2.065,-4.6,.27,4.13,8.98,0xd59c71,0,p.box,0,R.plaster,0),w(t,2.07,-4.73,.192,4.14,9.244,0xb47951,0,p.box,0,R.plain,0),w(t,4.052,-6.054,.316,.338,6.696,B,0,p.box,0,R.plain,0),w(t,4.18,-1.543,.345,.568,2.852,B,0,p.box,-.164,R.plain,0),w(t,3.813,-.736,.414,.209,1.36,B,0,p.box,0,R.plain,0),we(e*4.439,2.072,-1.22,1.138,4.144,.29),T(e*(e<0?4.854:5.744),.799,e*5.114,3.958,-.016,.544,B);for(let t=0;t<3;t++)A(e*(e<0?4.806:5.57-.121*t),.232+t*.456,-.018,1.223-.138*t,.479,1.297,t+7);T(e*4.79,2.592,e*6.377,3.882,-.061,.354,B);for(let n=0;n<5;n++){let r=-1.29-n*2;D(t,2.028,r,.456,4.13,.273);for(let e=0;e<2;e++)A(t,.199+e*.391,r,.65,.419,.571,n+e);if(n!==4){for(let n of br){let i=v.vertexCount;O(1.035,1.218,!1),M(i,t+e*n*.162,2.069,r-1,n*e*xr/2),x(i,2)}A(t,.369,r-1,.422,.715,1.582,n),T(e*4.65,2.937,e*3.579,4.058,r,.183,B)}}for(let e of[.842,3.813])w(t,e,i,.414,.21,8.375,B);let n=v.vertexCount;for(let t of[o,4.958]){let n=t===o?.907:.108;w(e*t,2.364,n,.695,3.789,.759,4727076,0,Cn());for(let r of[1.34,3.411])w(e*t,r,n,.708,.103,.763,pr),E(e*t,r,n+.396,.111,.076,B);for(let r=0;r<2;r++)A(e*t,.278+r*.517,n,1.174-r*.139,.546,1.227-r*.11,r+2+ +(e>0));for(let r of[1.087,4.014]){w(e*t,r,n,.883,r>2?.709:.207,.94,r>2?mr:hr,0,wn());for(let i of br)E(e*t+i*.214,r,n+.493,.15,.117,gr),r>2&&w(e*t,r+i*.295,n+.465,.773,.052,.056,hr)}w(e*t,3.999,-.565,.496,.507,3.302,B),T(e*t,2.711,e*(t-1.041),3.846,n,.33,B),w(t*e,3.699,n,.846,.097,.902,hr)}x(n,0);for(let[t,n,r,i,a]of[[2.132,5.253,-.178,1.144,1.139],[3.49,2.073,-9.465,1.411,1.391]]){let o=v.vertexCount;O(i,a,!1),M(o,e*t,n,r,r<-9?xr:0),x(o,+(r<-9));let s=v.vertexCount;ne(e*t,n-a/2-.103,r+(r<-9?-.18:.548),i+.288,5,t===2.132),x(s,r<-9?2:1)}for(let t=0;t<5;t++)A(e*(.478+t*.961),.321,-9.382,.958,.689,.521,t+3);D(e*2.133,2.041,-9.299,.208,4.061,.519);let r=v.vertexCount;j(),M(r,e*4.849,2.687,1.145,0,1.436),x(r,0),Se(e*4.849,2.687,1.145),T(e*4.849,2.997,e*4.849,3.703,1.145,.063,mr)}let ke=v.vertexCount;w(0,5.541,-.852,2.147,.284,2.147,vr,0,p.cyl,xr/2);for(let e=0;e<12;e++){let t=(e+.5)*xr/6;w(1.019*Math.sin(t),5.548+1.019*Math.cos(t),-.551,.559,.193,.311,e%3?9650983:hr,-t,wn(),0,e%3?R.copper:R.brass,0)}for(let e of br)w(1.379*e,5.178,-.617,.293,2.014,.439,4399650),w(1.379*e,6.086,-.591,.38,.311,.512,hr,0,P.socket),T(.005,4.467,.611*e,4.842,-.318,.148,hr);let Me=v.vertexCount;for(let e of br)ue(e);M(Me,0,5.429,-.198,0,1.104),de(0,5.548,-.336,.947,6890771),xe(0,5.511,.035,1.29);for(let e of br)E(e*1.019,5.55,-.366,.109,.127,hr),E(e*1.019,5.55,-.292,.052,.064,mr);M(ke,0,.28,.625,0,1.075,1,1.12);let Ne=v.vertexCount;w(0,3.847,-.117,5.249,1.028,.546,vr,0,F(0,7)),x(ke,0);let Pe=v.vertexCount;for(let e of br){w(0,3.847+e*.436,.301,4.965,.093,.122,hr),w(e*2.454,3.847,.309,.124,.843,.131,hr);for(let t of br)w(e*2.389,3.847+t*.347,.339,.274,.274,.154,hr,.785,P.socket),E(e*2.389,3.847+t*.347,.454,.105,.089,mr)}x(Pe,0),M(Ne,0,.238,.66,0,1.137,1,1);let Fe=v.vertexCount;re();for(let e=Fe*3;e<v.pos.length;e+=3){let t=v.pos[e],n=Math.min(1,Math.max(0,(v.pos[e+2]+.56)/1.61));v.pos[e+1]-=Math.max(0,3.04-v.pos[e+1])*n*.481+n*(.103*(1-t*t/7.25)+.019*Math.sin(6*t)),v.pos[e+2]+=.034*Math.sin(t*4.8)*n}M(Fe,0,.094,.243,0,1.541,.986,1.857),v instanceof z&&v.paint(Fe,8,(e,t)=>[e/8.45,(t-3.08)/1.43]),x(Fe,0);for(let e of br)w(4.076*e,3.097,1.911,.32,.375,.661,hr,0,P.socket),T(3.787*e,3.018,3.258*e,3.315,.964,.183,B);let Ie=v.vertexCount;w(6.03,3.564,-.911,2.079,.214,.273,B,-.036),T(5.07,2.616,6.1,3.534,-.936,.166,pr);for(let e of br){for(let t=0;t<3;t++)de(6.804+e*.359,3.421-t*.115,-.911,.078,mr);w(6.804,2.537+e*.563,-.908,1.117,.091,.244,hr),w(6.804+e*.555,2.537,-.908,.09,1.119,.249,hr)}w(6.804,2.537,-.918,1.128,1.128,.204,vr);let Le=v.vertexCount;xe(6.804,2.498,-.75,.624),M(Ie,-.405,-.137,1.923),x(Ie,0),x(Le,1);let Re=v.vertexCount;for(let e=0;e<21;e++){let t=e<5?1.849:e<8?1.531:1.097;for(let n of br)A(-3.22+n*t*.25,.201+.399*e,-7.94,t*.498,.412,1.175,e+n)}for(let e of[7.892,8.491])A(-3.22,e,-7.94,1.391,.231,1.422,17);w(-3.22,8.339,-7.94,1.284,.137,1.283,hr);let ze=v.vertexCount;for(let e of br)A(-3.22+e*.827,.433,-7.141,.357,.746,.492,5+e),w(-3.22+e*.776,1.761,-7.094,.241,.323,.552,mr,0,wn());A(-3.22,1.661,-7.013,.372,.419,.381,3),ee(-3.22,.902,-7.114,.778,.543),w(-3.22,.701,-7.313,1.284,1.198,.059,vr),E(-3.22,1.01,-7.32,1.264,.051,vr),A(-3.22,.125,-7.049,2.077,.204,.849,7),w(-3.22,1.959,-7.131,2.043,.198,.577,pr,0,F(0,3));let Be=v.vertexCount;xe(-3.22,2.312,-7.106,.472);let He=v.vertexCount;for(let e=-2;e<=2;e++){w(-3.22+e*.133,.298,-6.991,.134,.144,.493,B,e*.128,p.cyl,xr/2);let t=.267+.326*S(e,4,6);w(-3.22+e*.118,.358+t*.47,-7.022,.231,t,.274,Xt.hot,e*.104,p.cone4),w(-3.22+e*.113,.391+t*.21,-6.908,.134,t*.61,.129,yr,-e*.12,p.ico)}x(ze,0),x(Be,1),x(He,0),Se(l,.77,-5.834,!0),ge(-4.269,.074,-6.841,!0),he(-3.838,2.064,-7.132),M(Re,6.7417,0,.9830000000000005,0,1.135,1.102,1);let We=v.vertexCount;w(3.267,2.176,-9.042,1.984,1.409,.188,B);for(let e of br)w(3.267,2.176+e*.684,-8.926,2.121,.103,.117,pr),w(3.267+e*.953,2.176,-8.926,.118,1.32,.117,pr);for(let e=0;e<4;e++){let t=2.642+e%2*.562,n=1.903+Math.floor(e/2)*.566;w(t,n,-8.919,.458,.485,.023,e===1?0xddac72:0xffdda6,(e-2)*.045,p.box,0,R.plain),E(t,n+.175,-8.889,.053,.035,hr);for(let r=0;r<4;r++){let i=t-.139+.032*Math.sin(r+e),a=n+.087-r*.066;T(i,a,i+.192+.081*S(e,r,5),a+.021*Math.sin(e-r),-8.898,.012,B)}E(t+.147,n-.147,-8.881,.074,.025,_r)}ae(3.824,2.202,-8.821),M(We,-4.27,0,-8.15,-xr/2),x(We,2);for(let e of[-3.29,-5.29,-7.29]){w(0,4.191,e,9.57,.214,.197,B);for(let t of br)T(0,5.464,t*1.461,4.229,e,.14,pr);w(0,5.772,e,.203,3.27,.215,B)}let Ge=v.vertexCount;w(0,.566,-7.14,3.723,1.008,.744,B);for(let e=-7;e<=7;e++)w(e*.242,.565,-6.741,.229,.866,.071,pr,0,F(1,e));for(let e of[.174,.996])w(0,e,-6.677,3.748,.129,.143,B);for(let e=-1;e<=1;e++)w(e*1.192,.566,-6.673,.926,.559,.068,B,0,F(0,e+2)),w(e*1.192,.566,-6.628,.817,.456,.048,8864553,0,F(0,e+4)),E(e*1.192,.659,-6.569,.108,.071,hr),de(e*1.192,.568,-6.512,.101,mr),w(0,1.116,-7.14+e*.299,3.921,.146,.296,pr,0,F(0,6+e));x(Ge,0);for(let t of br){for(let e of[.617,1.812]){w(t*e,.616,-6.626,.154,1.087,.153,B);for(let n of[.163,1.014])w(t*e,n,-6.624,.191,.143,.19,hr),E(t*e,n,-6.501,.061,.052,mr)}let n=v.vertexCount;k(t*1.581,1.551,-7.147),x(n,1);let r=v.vertexCount;D(t*1.806,1.519,-8.965,.142,2.906,.318);for(let n of[.861,1.554,2.239]){w(t*1.164,n,-8.882,1.285,.127,.528,pr);for(let r=0;r<4;r++){let i=Math.floor(S(r,Math.round(n*100),t)*4);if(i===2&&r===3)continue;let a=t*(.715+r*.291),o=n+.067,s=.792+i*.138,c=[2385238,0xb95e26,5585239,3372407][i];e.miniature?pe(a,o,-8.882,c):b.push({x:a,y:o,scale:s,tint:c})}}x(r,0)}let Ke=v.vertexCount;an(v,C,0,3.466,-8.907,1.857),x(Ke,0);let qe=v.vertexCount;pe(1.164,1.191,-7.016,2582878),fe(-1.096,1.191,-6.953),_e(-.689,1.191,-6.947),me(.668,1.19,-7.046,hr),ve(-.151,1.219,-6.951),x(qe,2),M(Ge,s,0,.21199999999999974,0,c,1,1),te(-4.218,-7.807,.481,1.287),se(1.528,.069,-8.258);for(let e of br){let t=d(e),n=v.vertexCount;ye(De);for(let e of br)w(0,.571,.981*e,2.337,.097,.381,7742519,0,F(0,9),0,R.leather),w(0,.566,1.172*e,2.181,.023,.024,hr);x(n,0);let r=v.vertexCount;me(.456,.854,.038,pr),fe(-.844,.854,.229,!0),fe(.862,.854,-.281),pe(-.426,.854,-.119,0xcd8353,!0),_e(0,.854,0),x(r,2),M(n,t.x,.035,t.z,xr/2);let i=v.vertexCount;for(let e=0;e<8;e++){let n=e*xr/4,r=t.x+.474*Math.sin(n),i=t.z+.474*Math.cos(n),a=v.vertexCount;if(w(0,0,0,.412,.092,.089,mr),M(a,r,2.671,i,n),e%2)continue;w(r,2.713,i,.151,.183,.142,hr,0,p.cyl),w(r,2.874,i,.097,.196,.093,yr,0,p.ico);let o=v.vertexCount;T(0,3.373,.473,2.711,0,.039,mr),M(o,t.x,0,t.z,n-xr/2)}k(t.x,2.638,t.z),x(i,1),w(t.x,3.513,t.z,.038,1.336,.04,mr),Se(t.x,2.638,t.z),w(e*4.813,2.638,t.z,.15,1.521,.661,B);let a=v.vertexCount;an(v,C,0,0,0,1.561),M(a,e*4.737,3.394,t.z,-e*xr/2),x(a,2);let o=v.vertexCount;te(e*4.64,1.27,.489,1.168),x(o,1);for(let t=0;t<8;t++)w(e*(4.902+.784*S(t,e,4)),.153,-.851+.489*Math.sin(t),.199,.386+.301*S(t,e,2),.214,t%2?5735719:9016627,.496*Math.cos(t),p.cone4);for(let t=0;t<3;t++)A(e*(.423+t*.853),-.039,-.931,.847,.213,.659,t+4);w(1.113*e,.075,-2.93,.061,.012,7.118,gr)}w(0,.062,-2.93,2.376,.019,7.125,7606573,0,p.box,0,R.cloth);for(let e of br){w(e*1.021,.076,-2.93,.018,.009,6.874,hr);for(let t of[.427,-6.351])w(e*1.016,.084,t,.169,.012,.169,hr,0,p.cyl,0,R.brass),w(e*1.016,.093,t,.092,.01,.092,_r,0,p.cyl)}for(let e of[-6.456,.539])w(0,.076,e,2.239,.014,.067,gr);for(let e of br)w(4.4+.634*e,.263,3.04,.214,.497,.485,B),w(4.4,.519,3.04+.123*e,1.74,.128,.239,pr,0,F(0,e+1));xe(-4.64,.613,1.743,.321),ce(-5.062,.027,1.935),ie(5.61,.021,1.234);for(let e of br){w(5.61+e*.317,.404,1.632,.094,.752,.086,mr);for(let t of[.124,.708])E(5.61+e*.317,t,1.689,.079,.042,hr)}ge(5.61,.788,1.234);for(let e=-5;e<=5;e++)for(let t=0;t<8;t++){let n=S(e,t,13);w(e*.893+t%2*.324,-.026,-.318+t*.572,.876,.087+n*.012,.553,n>.64?9464933:n>.34?7957115:7431281,(n-.5)*.016,t<2?L(e+5*t,!1,!0):p.box,0,R.stone,0)}let Je=v.vertexCount;w(4.319,1.613,-.312,.856,1.043,.115,B,0,F(1,9)),w(4.319,1.613,-.231,.751,.907,.067,2307122,0,p.box,0,R.plain);for(let e=0;e<4;e++){let t=1.863-e*.164;for(let n=0;n<3;n++)T(4.057+.112*n,t,4.145+.112*n,t+.033*Math.sin(e+n),-.182,.018,0xe8d398);E(4.565,t,-.176,.053,.036,gr)}M(Je,.599,.131,1.084);for(let e=0;e<6;e++){let t=-2.421-e%3*.265,n=.174+.238*Math.floor(e/3);w(-4.31,n,t,.243,.86,.239,B,xr/2,p.cyl),w(-4.752,n,t,.188,.019,.185,pr,xr/2,p.cyl)}pe(-4.64,1.18,1.27,4354665,!0),ne(-3.424,4.102,1.063,1.137,4,!0);for(let e=0;e<10;e++){let t=-3.47+Math.sin(e*.48)*.21,n=4.353-e*.117;for(let r of br)w(t+.079*r,n+.047*r,1.466,.186,.312,.116,e%3?5730600:9474870,.671*r,p.ico)}x(Je,1);for(let e=y*3;e<v.pos.length;e+=3){let t=Math.abs(v.pos[e]),n=v.pos[e+1],r=v.pos[e+2];if(e>=Fe*3&&e<Ie*3){v.col[e]*=1.178,v.col[e+1]*=1.043,v.col[e+2]*=1.16;continue}let i=r>-.35&&r<.153&&t>1.49&&t<2.81&&n>4.58&&n<5.921;if(v.col[e]>1.24)r<-1.5&&n>1.53&&(v.col[e]*=.837,v.col[e+1]*=.693,v.col[e+2]*=.798),i&&(v.col[e]*=.747,v.col[e+1]*=.489,v.col[e+2]*=.254);else{if(r<-1.62&&n<4.139){let i=(e,t)=>Math.max(0,1-Math.abs(e)/t),a=i(v.pos[e]-l,2.5)*i(r-u-.88,2.683)*i(n-.884,2.6),o=i(t-2.813,1.737)*i(r-d(Math.sign(v.pos[e])).z,1.98)*i(n-1.49,2.38),s=.342+.616*a+.266*o+.167*i(n-1.21,.475)*i(r+7.16,.974);v.col[e]*=s+.207*a,v.col[e+1]*=s*.867,v.col[e+2]*=s*1.217}if(r>-1.82&&n>.83&&(t>2.475||n>4.296)&&!(t<1.522&&r>-.576)){let t=n>6.26?.946:n>4.35?.641:.486;v.col[e]*=t,v.col[e+1]*=t*.78,v.col[e+2]*=t*.934}}}if(v instanceof z&&v.occlude(),M(y,n.x,r.y0,n.z,n.yaw),v instanceof z){let t=v.mesh();t.name=`Ironwild Acorn`,t.geometry.userData.detailScale=.09,t.geometry.userData.lowDetailScale=.054;let n=new h;fr(n,Zt(()=>n)).bottle(0,0,0,0xc2c1be);for(let e=0;e<n.col.length;e+=3){let t=.48+.54*Math.max(0,n.nor[e+2])**6;for(let r=0;r<3;r++)n.col[e+r]*=t}let i=new je({vertexColors:!0}),a=new Ce(n.build(),i,b.length);a.geometry.addEventListener(`dispose`,()=>a.dispose()),a.name=`Acorn cellar bottles`;for(let[e,t]of b.entries()){let[n,i]=r.w(s+t.x*c,-8.669999999999998);a.setMatrixAt(e,new be().makeScale(1,t.scale,1).setPosition(n,r.y0+t.y,i)),a.setColorAt(e,new oe(t.tint).multiplyScalar(1.467))}if(t.add(a),Oe.length){let e=new Ce(new Ee,new je({color:0xb34e4d}),Oe.length);e.name=`Acorn verge battens`,Oe.forEach((t,n)=>e.setMatrixAt(n,t)),e.geometry.addEventListener(`dispose`,()=>e.dispose()),t.add(e)}e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}}var{oak:Cr,heart:wr,dark:Tr,ink:Er,iron:Dr,steel:Or,brass:kr,gold:Ar,red:jr}=Xt,Mr=[-1,1],Nr=Math.PI,Pr=0xe2ad77;function Fr(e,t){let n=Ve(`barracks`),r=e.frame(n.x,n.z,n.yaw),i=(t,i,a,o,s,c=0,l=1)=>e.col.addBox(...r.w(t,i),a/2,o/2,n.yaw,r.y0+c,r.y0+s,l);e.paths.push([...r.w(0,-5.29),4.54,5.11]),i(0,-5.25,9.6,8.32,.315,-.14);for(let e=0;e<3;e++)i(0,-.88+e*.42,4.74,.42,.315-e*.105,-.09,0);i(0,-9.29,9.6,.26,4),i(0,-5.29,10.6,9.7,6.4,3.9);for(let e of Mr){i(e*4.8,-5.29,.27,8,4),i(e*3.69,-1.22,2.22,.3,4),i(e*3.71,-.62,2.4,.91,1.25);for(let t of[-3.12,-5.56])i(e*3.39,t,2.35,1.36,2.62);i(e*3.45,-8.16,2.45,1.77,2.35)}if(i(0,-8.37,2.36,1.06,1.21),i(4.474,-.019,1.14,.34,2.16),!h.geometryEnabled)return;t(r,`Barracks`,0,4,.254,3.06);let a=e.miniature?e.acc(n.x,n.z):new BarracksSix.BarracksHall,o=a.vertexCount,s=Zt(()=>a),{b:c,beam:l,disc:u,stone:d,rod:m,hangingLamp:g,windowBay:_,roof:v}=s,{crate:y,barrel:b,armor:x,shield:C}=vn(a,s),w=(e,t,n,r,i)=>f(a,e,new be().makeRotationY(i).setPosition(t,n,r)),T=(e,t,n,r,i,a)=>c(e,t,n,r,i,a,Pr,0,p.box,0,R.plaster);c(0,.074,-5.25,9.6,.4,8.31,Dr);for(let e=0;e<19;e++)c(0,.267,-1.31-e*.436,9.54,.096,.425,e%3?6635574:5715500);c(0,3.96,-5.24,9.88,.207,8.52,wr,0,p.box,0,R.plain,0),T(0,2,-9.29,9.5,3.95,.26),c(0,5.5,-5.01,10.78,2.968,9.57,Pr,0,p.prism,0,R.plaster),v(5.4,7.06,.54,.035,-9.95,9,12,!0);let E=a.vertexCount;T(0,5.01,-1.29,2.6,1.41,2.58),c(0,5.99,-1.29,2.74,.74,2.59,Pr,0,p.prism,0,R.plaster),v(1.61,6.42,.49,.24,-2.72,3,4,!0),_(0,5.3,.05),w(E,-4.26,0,-3.52,-Nr/2);let{garden:D}=s;for(let t of Mr){T(t*4.8,2,-5.29,.27,4,8),T(t*3.69,2,-1.22,2.22,4,.31);for(let e of[-1.22,-3.97,-6.55,-9.28]){l(t*4.8,2.3,e,.234,3.85,.299),d(t*4.8,.43,e,.645,.862,.721,Math.round(e*9));let n=a.vertexCount;if(e>-9){_(0,2.216,.156),c(0,2.978,.32,1.66,.155,.684,3694708,0,p.box,.18,R.slate);for(let e=0;e<3;e++)d(e*.886-.886,.398,.014,.894,.83,.46,e+4);w(n,t*4.8,0,e-1.33,t*Nr/2)}}for(let e of[1,3.59])c(t*4.8,e,-5.26,.516,.241,8.54,wr);for(let e of[2.585,4.81]){l(t*e,2.36,-.827,.271,4.12,.426);for(let n=0;n<3;n++)d(t*e,.174+n*.35,-.752,.83-.08*n,.392,.991-.08*n,n+Math.round(e));for(let n of[1.12,3.12,4])c(t*e,n,-.787,.64,.212,.765,kr,0,F(1,3,!0,!0)),u(t*e,n,-.386,.117,.09,Ar)}for(let e=0;e<2;e++)for(let n=0;n<2;n++)d(t*(3.299+n*.749),.24+.45*e,-1,.764,.463,.59,e+n+5);_(t*3.69,2.06,-.924),_(t*1.76,5.04,-.105);for(let e of[1.16,2.37,3.41]){let n=2.78-.54*e;c(t*e,4.08+n/2,-.143,.215,n,.285,wr)}m(t*.444,4.061,t*1.571,6.128,.074,.217,wr),m(t*1.125,6.181,t*3.091,4.041,.209,.188,Cr),m(t*3.041,5.296,t*4.19,4.021,.005,.202,wr),D(t*3.684,1.281,-.571,1.595,5),D(t*3.65,3.342,-.536,1.889,8),an(a,s,t*4.81,3.033,-.318,.579),g(t*2.235,2.255,-.342);let[n,i]=r.w(t*2.235,-.342);e.world.pendants.push({x:n,y:r.y0+2.255,z:i,fire:!1});for(let e of[1.17,2.94,3.777])l(t*3.69,e,-.912,2.1,.172,.31);c(t*1.757,4.426,.16,1.45,.239,.451,Cr);for(let e of Mr)c(t*1.757+e*.665,4.43,.173,.092,.257,.478,Ar)}for(let e of[-.301,-9.55])l(0,4,e,10.22,.369,.43),c(0,5.46,e,.366,2.991,.358,wr);l(0,3.661,-.489,5.64,.204,.379),an(a,s,0,6.39,.528,1.295);for(let e of Mr){c(1.56*e,4,.252,.164,.599,.194,kr),u(1.559*e,4,.363,.132,.089,Ar),m(0,6.58,e*2.36,4.172,-9.793,.211,wr);for(let t=0;t<5;t++)d(e*(.469+t*.927),.352,-9.423,.935,.755,.441,t+2);c(e*1.648,2.332,-9.488,.294,3.156,.331,wr),m(e*1.64,3.93,e*.56,2.794,-9.502,.209,wr),c(e*2.356,.906,-9.488,4.752,.215,.277,Cr),c(e*4.947,2.37,-5.396,.29,3.252,.238,wr);for(let t of[.954,3.496])c(e*4.992,t,-5.245,.217,.205,8.274,Tr);let t=a.vertexCount;_(0,2.247,.196),w(t,e*2.942,0,-9.29,Nr)}Re(a,0,5.99,-9.817,Nr,1.364,jr),on(a,s);for(let e=0;e<3;e++){let t=5+e%2,n=4.78+.096*e,r=r=>n*(r/t-.5)+(r&&r<t?.19*(S(r,e,18)-.5):0);for(let n=0;n<t;n++){let t=r(n),i=r(n+1);c((t+i)/2,.214-.105*e,-.88+.42*e,i-t-.009,.202,.45,n%3?0xa18b83:8747138,0,L(e*5+n,!1,!0),0,R.stone,0)}}for(let e of Mr)for(let t=0;t<3;t++)d(e*2.685,.145-.04*t,-.366+.356*t,.512,.644-.162*t,.421,t+7);b(-3.76,-.08,.381,.91),y(3.49,.012,-.122),C(3.926,.572,.41);for(let e=0;e<4;e++)for(let t=-3;t<=3;t++){let n=S(e,t,128),r=(t+e%2*.42)*.754,i=.471+e*.466;Math.abs(r)>2.05&&n<.46||c(r,.004,i,.735,.066+.018*n,.444,[8680045,0x9a8276,6905698][(t+3+e)%3],0,L(e+3*t,!1,!0),0,R.stone,1)}for(let e of Mr)for(let t=0;t<11;t++){let n=S(e,t,77),r=e*(2.61+n*2.598),i=.54+.22*Math.sin(8*t);d(r,.022,i,.13+n*.23,.12+.12*n,.214,t);for(let e=-1;e<=1;e++)c(r+.084*e,.15,i,.092,.263+.2*n,.079,e?7635764:0xa8ad36,-e*.497,p.cone4,0,R.plain,2)}function O(e,t,n){for(let r of Mr)c(e+r*.553,t+.856,n,.107,1.71,.19,wr);for(let r of[.15,1.46]){c(e,t+r,n,1.283,.158,.212,Cr);for(let i of Mr)u(e+i*.538,t+r,n+.119,.094,.06,Ar)}for(let r=0;r<4;r++){let i=e-.394+.257*r,a=t+1.953+r%2*.091;c(i,(a+t)/2,n-.107,.063,a-t,.063,Tr,0,p.cyl6),c(i,a,n-.107,.108,.175,.108,kr,0,p.cyl6),c(i,a+.237,n-.107,.198,.411,.176,Or,0,p.cone4),c(i,a+.084,n-.107,.127,.115,.099,Dr)}}O(4.474,0,-.019);for(let e of Mr){let t=e*3.397;for(let n of[-3.12,-5.56]){for(let e of Mr)for(let r of Mr){let i=t+e*1.071,a=n+r*.598;c(i,1.51,a,.139,2.396,.139,Cr,0,F(1,3,!1,!0)),c(i,2.674,a,.177,.117,.168,kr);for(let e of[.741,1.922])u(i,e,a+.078,.076,.06,Ar)}for(let r of[.762,1.938]){c(t,r,n,2.278,.171,1.26,wr,0,F(0,5,!1,!0)),c(t,r+.177,n,2.031,.204,1.105,0xe5bc88,0,L(4),0,R.cloth),c(t+e*.714,r+.313,n,.501,.21,.895,0xffe0ac,.084*e,L(1),0,R.cloth),c(t-e*.275,r+.261,n,1.405,.162,1.188,jr,0,L(3),0,R.cloth),c(t-e*.712,r+.357,n,.555,.159,1.174,0x992128,0,L(8),0,R.cloth);for(let i of Mr)c(t-e*.711+i*.166,r+.407,n,.048,.089,1.175,Ar);c(t+e*1.063,r+.1,n,.086,.411,1.282,Cr)}let r=t-e*1.076;for(let e=0;e<4;e++)c(r,1.02+.239*e,n-.396,.098,.063,.395,Cr);c(r,1.47,n-.194,.084,1.362,.082,wr);for(let e of Mr)c(t+e*.512,.504,n,.945,.333,.971,5254439),c(t+e*.512,.533,n+.493,.162,.098,.043,kr);let i=t-e*.558;c(i,.638,n+.905,.547,.618,.299,6841666,0,L(2),0,R.cloth),c(i,.953,n+.902,.25,.65,.25,0xbc8652,Nr/2,p.cyl);for(let t of Mr)c(i+t*.167,.753,n+.973,.057,.604,.201,5254439),c(i+e*.574+t*.108,.518,n+.888,.189,.393,.2,Tr,0,p.cyl6),c(i+e*.574+t*.108,.407,n+.971,.202,.194,.36,5254439,0,L(1))}for(let t=0;t<15;t++)c(e*4.635,1.01,-1.62-t*.517,.071,1.391,.501,t%3?wr:Cr);for(let t of[-2.175,-4.388,-6.73,-8.86])c(e*4.492,2.038,t,.207,3.614,.22,Cr),m(e*4.41,2.823,e*3.46,3.73,t,.196,wr),e===1&&c(0,3.735,t,9.31,.293,.261,Cr);for(let t of[-4.388,-6.73])c(e*1.692,3.413,t,.047,.572,.046,Dr),g(e*1.692,2.792,t);let n=e*1.921;c(n,1.698,-8.811,1.129,2.746,.559,wr);for(let e of Mr){let t=n+e*.272;c(t,1.71,-8.511,.516,2.55,.108,5399146,0,p.box,0,R.iron);for(let e=0;e<3;e++)c(t,2.63-.081*e,-8.445,.301,.023,.03,Er);c(t,2.251,-8.439,.274,.12,.037,0xe1bb81),c(t-e*.173,1.594,-8.422,.047,.249,.055,kr)}c(n,3.087,-8.811,1.196,.123,.719,Cr)}for(let e=0;e<21;e++)c(-4.4+e*.44,1.975,-9.116,.424,3.5,.043,e%3?6635574:5715500);c(0,2.214,-8.981,2.404,1.596,.226,wr),c(0,2.203,-8.843,2.081,1.312,.071,0xe2b272,0,p.box,0,R.plaster);for(let e of Mr){c(0,2.206+e*.715,-8.775,2.337,.14,.126,Cr),c(e*1.094,2.206,-8.775,.142,1.555,.126,Cr);for(let t of Mr)u(e*.976,2.21+t*.59,-8.807,.092,.079,kr)}for(let e=0;e<13;e++){let t=-.847+e*.133,n=2.18+.239*Math.sin(e*.853);m(t,n,t+.133,2.18+.239*Math.sin((e+1)*.853),-8.791,.032,5336183),e%3==0&&u(t,n,-8.764,.095,.063,jr),c(t,2.595+.04*Math.sin(e),-8.797,.127,.147,.025,9004874,.71)}function k(e,t,n){c(e,1.154,t,n,.178,.887,Cr,0,F(0,4));for(let r of Mr)for(let i of Mr)c(e+r*(n*.5-.163),.723,t+i*.309,.164,.826,.182,wr);c(e,.641,t,n-.186,.156,.131,Cr);for(let n of Mr){let r=e+n*.731;c(r,1.352,t,.184,.231,.184,kr,0,p.cyl),c(r,1.471,t,.146,.012,.146,Tr,0,p.cyl),c(r+n*.112,1.362,t,.07,.084,.062,kr)}}k(0,-8.37,2.36);for(let e=0;e<3;e++)c(-.386+e*.35,1.251+e*.004,-8.148,.389,.009,.291,0xe5c392);c(.493,1.324,-8.478,.153,.174,.153,Er,0,p.cyl6),c(.55,1.501,-8.478,.054,.337,.048,Pr,-.458,p.ico),k(-3.553,-7.782,1.998);for(let e of[-7.141,-8.434]){c(-3.557,.718,e,1.9,.141,.377,Cr);for(let t of Mr)c(-3.557+t*.731,.503,e,.152,.367,.292,wr)}c(-3.469,2.266,-8.971,1.726,1.276,.191,Tr);for(let e=0;e<5;e++){let t=-4.041+.287*e;c(t,2.323+.196*Math.sin(e*4),-8.852+e*.013,.37,.53,.031,0xd7a875,.139*Math.sin(e)),u(t,2.499+.196*Math.sin(e*4),-8.83+e*.013,.055,.035,jr);for(let n=0;n<4;n++)c(t,2.37+.196*Math.sin(e*4)-.064*n,-8.831+e*.013,.208,.017,.008,wr)}c(2.915,.592,-7.692,1.086,.546,.81,Cr),x(2.915,-7.692,Or),y(3.947,.316,-7.533),C(3.536,.889,-7.028);for(let e of[.556,1.943])c(3.497,e,-8.787,1.88,.134,.25,wr);let ee=We(!1);for(let e=0;e<4;e++){let t=a.vertexCount;for(let[e,t]of[[`position`,`pos`],[`normal`,`nor`],[`color`,`col`]]){let n=ee.getAttribute(e);for(let e=0;e<n.count;e++)a[t].push(n.getX(e),n.getY(e),n.getZ(e))}f(a,t,new be().makeRotationFromEuler(new re(Nr/2,Nr/2,0,`YXZ`)).scale(new Ae(1.34,1.34,1.34)).setPosition(2.79+e*.43,1.46,-8.612))}c(0,.327,-4.215,2.162,.025,6.09,jr);for(let e of Mr)c(e*.985,.344,-4.215,.056,.01,6.076,Ar),c(0,.344,-4.215+e*2.953,2.015,.01,.051,Ar);let A=a.vertexCount;Re(a,0,0,0,0,1.067,jr);for(let e=A;e<a.vertexCount;e++)a.pos[e*3+2]=e<A+p.box.attributes.position.count?-.06:a.pos[e*3+2]*.53;f(a,A,new be().makeRotationX(-Nr/2).setPosition(0,.353,-3.57)),c(0,4,.139,3.391,.749,.142,Tr);for(let e of Mr){c(0,4+e*.321,.291,3.138,.06,.09,kr),c(2.57*e,2.72,-.569,.311,1.06,.272,wr),c(2.235*e,2.916,-.531,.091,.337,.099,Dr),c(2.419*e,3.06,-.554,.458,.094,.089,kr);for(let t of Mr){let n=3.69*e+.278*t;c(n,2.06,-.706,.039,.957,.049,wr),c(n,2.158,-.661,.093,.091,.053,kr,.785)}c(2.61*e,3.988,-.038,.41,.42,.147,kr,0,F(1,2,!0,!0)),u(2.61*e,3.988,.055,.132,.098,Dr);for(let t of[.538,.864])c(e*.814,t,-8.33,.481,.295,.723,wr),c(e*.814,t,-7.958,.414,.213,.065,Cr),u(e*.814,t,-7.902,.076,.063,kr)}if(a instanceof z){for(let e=0;e<a.col.length;e+=3)a.col[e]===Xt.lit.r&&a.col[e+1]===Xt.lit.g&&(a.col[e]=1.91);a.occlude(!0);a.shadeQuarters()}if(w(o,n.x,r.y0,n.z,n.yaw),a instanceof z){let t=a.mesh();BarracksSix.barracksWash(t,n,r.y0);t.name=`Ironwild Barracks`,e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}}var{oak:Ir,heart:V,dark:Lr,ink:Rr,iron:H,steel:zr,brass:U,gold:Br,red:Vr,hot:Hr,lit:Ur}=Xt,W=[-1,1],Wr=Math.PI;function Gr(e,t){let n=Ve(`armory`),r=e.frame(n.x,n.z,n.yaw),a=e.miniature?e.acc(n.x,n.z):new ForgeSix.ForgeHall,s=a,[u,d]=r.w(0,-5.29);e.paths.push([u,d,4.54,5.11]);let _=(t,i,a,o,s,c=0)=>e.col.addBox(...r.w(t,i),a/2,o/2,n.yaw,r.y0+c,r.y0+c+s,1),v=.105,y=.417,b=4*v,x=e=>-1.115+(e+.5)*y;e.col.addBox(...r.w(0,-5.2625),4.78,4.1475,n.yaw,r.y0-.15,r.y0+b,1);for(let t=0;t<4;t++)e.col.addBox(...r.w(0,x(t)),2.19,y/2,n.yaw,r.y0-.09,r.y0+b-t*v,0);_(-1.88,-1.46,1,.34,1.3599999999999999),_(0,-9.29,9.6,.26,3.83),_(0,-5.29,11.16,9.856,2.86,3.83);for(let e of W)_(e*4.8,-5.29,.27,8,3.83),_(e*3.695,-1.22,2.21,.29,3.83),_(e*2.852,-3.44,1.971,.977,1.46),_(e*3.75,-.58,2,1,1),_(e*3.95,-5.95,1.05,3,2.36);_(-3.28,-8,2.4,2,3.8),_(1.4,-8.7,5.4,.92,1.3599999999999999);let[C,w]=r.w(-3.28,-7.85);if(e.world.smokers.push({x:C,y:r.y0+8.19,z:w,kind:`chimney`}),!h.geometryEnabled)return;t(r,`Armory`,0,3.42,.783,2.96);for(let[t,n,i]of[[-3.28,1.7399999999999998,-6.68],[2.7,2.33,.49],[-2.18,2.66,.421]]){let[a,o]=r.w(t,i);e.world.pendants.push({x:a,y:r.y0+n,z:o,fire:i<0})}let T=s.vertexCount,E=new be().makeTranslation(0,.36,0),D=e=>f(s,e,E),{b:O,rod:k,disc:A,strap:ne,beam:j,stone:ie,windowBay:ae,roof:oe,arch:se,hangingLamp:ce}=Zt(()=>s);ce(-2.18,2.66,.421),k(-2.18,3.07,-2.64,3.284,.189,.09,H),ce(2.7,2.32,.498);for(let e of W)ce(e*1.37,2.89,-4.34),O(e*1.37,3.41,-4.34,.077,.392,.076,H);oe(6.14,6.83,.484,-.97,-10.47,9,31),oe(4.06,7.38,.772,1.57,-1.74,7),O(0,3.72,-5.31,9.67,.23,8.24,Lr),O(0,3.864,-9.69,10.12,.27,.748,V),O(0,5.27,-5.43,11.88,2.96,8.48,V,0,p.prism),O(0,5.535,-.66,8.38,3.47,2.12,7493186,0,p.prism),j(0,3.52,-.42,9.98,.58,1.46);for(let e of W){let t=e*2.7;for(let n of[t,e*4.86]){let e=n===-2.7?.32:0;j(n,1.93,-.79-e,.51,3.94,1.86),O(n,2.19,.13-e,.473,2.292,.098,9660233);for(let t of W)O(n+t*.176,2.17,.181-e,.021,2.262,.012,0xc08b54);ne(n,.91,-.79,.746,.32,1.94),ne(n,3.51,-.79,.801,.49,1.97),O(n,.36,-.77,.76,.84,2.03,Rr);for(let e=0;e<2;e++){let t=1+e,r=(2.63-e*.145)/t;for(let i=0;i<t;i++)ie(n,.149+e*.487,-.77+(i-(t-1)/2)*r,1.25-e*.139,.504,r-.009,Math.round(n*33)+e*3+i)}for(let e of W)for(let t of[.842,.971])A(n+.2*e,t,.203,.071,.077,zr)}k(t,2.41,e*1.63,3.45,e<0?-.383:-.05,.449,Ir),k(e*2.61,2.53,e*1.89,3.267,e<0?-.226:.102,.039,U);for(let t of[1.19,1.36,1.53,1.7,1.87,2.04,2.21,2.38,2.55,2.72,2.89]){let n=2.84-t*.75;O(e*t,3.86+n*.5,.417,.163,n,.074,t<2.35?7821118:6637878)}k(e*.07,6.66,e*3.55,4.02,.45,.339,Lr),k(e*.73,4,e*1.41,5.28,.46,.275,V),O(e*1.77,4.49,.486,1.295,1.345,.274,Rr),O(e*1.77,4.46,.603,1.187,1.21,.202,V),ae(e*1.77,4.49,.621);for(let t of W){let n=e*1.77+t*.505;j(n,4.483,.751,.13,1.081,.219);for(let e of[4.038,4.886])ne(n,e,.772,.159,.094,.224);let r=-t*.338;O(e*1.77+t*.338,5.106,.777,.88,.191,.924,H,r),O(e*1.77+t*.338,5.177,.778,.891,.099,.97,6583178,r),O(e*1.77+t*.338,5.09,1.268,.865,.096,.086,U,r),O(e*1.77+t*.371,3.821,.77,.109,.344,.358,V)}j(e*1.77,3.936,.77,1.396,.128,.683);for(let t=0;t<6;t++){let n=.693+.505*t;O(e*n,6.635-n*.747,.763,.181,.26,.691,V,-e*.64),O(e*n,6.635-n*.747,1.121,.146,.175,.065,Ir,-e*.64)}j(e*2.51,4.29,.389,.23,1.074,.298),j(e*1.112,4.76,.45,.215,1.903,.271),j(e*1.78,3.87,.49,1.46,.171,.48);for(let t=0;t<4;t++)O(e*(1.154+t*.462),3.624,.548,.158,.198,.23,V);O(e*3.79,1.78,-1.21,2.16,3.47,.28,5254439),O(e*3.991,3.879,-.55,3.014,.28,2.67,2634825,0,p.box,.24,R.roof),O(e*3.979,3.56,.704,3.126,.261,.284,V,0,F(0,e)),O(e*3.979,3.68,.842,3.162,.086,.139,U);for(let t=0;t<5;t++){let n=t%2?7:6,r=e=>e===0?2.49:e===n?5.61:2.49+(e-t%2*.5)*.52;for(let i=0;i<n;i++){let n=S(t*13+i,e,134),a=.565-t*.504+n*.066;O(e*(r(i)+r(i+1))*.5,4.022-a*.283+n*.058,a,r(i+1)-r(i)-.006,.124+.045*n,.685+n*.127,[3753062,4542584,3555686][i%3],.084*(n-.5),P.shakes[(t+i+(e+1))%3],.314+n*.104,R.slate,1)}}for(let t of[3.08,4.57,5.369])O(e*t,3.407,.309,.226,.454,.988,Ir,0,F(2,e)),O(e*t,3.424,.802,.266,.323,.143,H,0,P.buckle),A(e*t,3.426,.893,.096,.096,U)}for(let e of W){let t=e<0?-.264:.18;k(e*2.62,e<0?2.397:2.185,e*1.53,3.303,t,.327,Ir),O(e*2.455,e<0?2.564:2.436,t+.194,.378,.273,.185,H,e*.74,F(0,1,!0)),O(e*3.96,3.402,-.918,2.535,.238,.396,V,0,F(0,3))}O(0,3.43,.553,3.26,.697,.403,Lr),O(0,3.433,.693,3.472,.824,.167,Rr);for(let e of W)O(0,3.43+e*.352,.824,3.06,.063,.102,U),O(0,3.43+e*.39,.782,2.821,.026,.083,Rr);for(let e of W){ne(e*1.579,3.43,.756,.183,.64,.277);let t=e*2.69;O(t,3.064,.391,.86,.76,.563,Ir,0,e>0?P.oppositeShoe:P.shoe),O(t,3.438,.402,.735,.602,.63,Rr),O(t,3.445,.589,.676,.555,.299,H),j(e*2.69,3.46,.439,.54,.49,.34),k(e*2.67,2.566,e*1.997,3.208,.405,.221,V),k(e*2.67,2.594,e*1.997,3.236,.524,.135,Ir),k(e*2.66,2.518,e*1.96,3.184,.533,.041,Rr),ne(e*2.685,1.046,.273,.659,.237,.227),O(t,3.46,.752,.926,.712,.209,U,0,P.escutcheon),O(t,3.46,.824,.87,.646,.151,H,0,P.escutcheon);for(let t of[3.323,3.596])for(let n of W)A(e*2.69+n*.264,t,.914,.119,.115,Br);for(let t of W)O(e*1.467,3.42+t*.244,.902,.285,.103,.061,U,t*e*.74),A(e*1.346,3.42,.912,.082,.043,Br);O(e*1.76,5.08,.384,1.34,.138,.39,V)}j(0,5.075,.523,1.406,2.425,.275),O(0,6.28,.8,1.75,.19,.492,V);let le=(e,t,n,r)=>{let i=s.vertexCount;Re(s,e,t,n,0,r,Vr),s instanceof z&&s.banner(i,e,t,r)};le(0,6.26,1.104,1.285);for(let e of W)k(e*.302,4.73,e*.796,5.323,.65,.174,Ir),O(e*.708,5.578,.797,.103,1.392,.16,V),O(e*.695,6.242,1.115,.087,.156,.128,U);for(let e of W){let t=e*.826;O(-e*.055,4.181,1.228+e*.072,.188,1.171,.112,zr,t,P.blade),O(e*.405,3.752,1.228+e*.072,.112,.319,.104,V,t,F(1,0)),O(e*.321,3.839,1.268+e*.072,.469,.154,.15,Br,t,P.guard),A(e*.524,3.648,1.237+e*.072,.149,.147,U)}for(let e of W){O(e*4.263,3.439,-.421,1.61,.174,2.109,V);for(let t=0;t<4;t++)O(e*(3.19+t*.51),3.409,.449,.162,.233,.494,Lr)}for(let e of W)O(e*4.8,1.87,-5.255,.14,3.72,8.14,V,0,p.box,0,R.plain,0);O(0,1.9,-9.29,9.72,3.8,.26,6509129);for(let e=0;e<19;e++){let t=-1.33-e*.435;O(0,.375,t,9.6,.09,.431,m(Ir,.68+.31*S(e,3,8)));for(let n of W)O(n*4.8,1.85,t,.28,3.78,.433,e%3?6639425:5785142)}for(let e of W){for(let t of[.65,2.93,3.58])O(e*4.81,t,-5.3,.49,.19,8.57,Lr),O(0,t,-9.45,9.72,.19,.19,V);for(let t=0;t<6;t++){let n=-1.76-t*1.408;ie(e*4.82,.205,n,1.048,.614,1.398,t+5),ie(e*4.82,.648,n+.14,.886,.352,1.406,t+15)}for(let t=0;t<9;t++){let n=-1.58-t*.936;t%2==0?(O(e*4.81,1.93,n,.6,3.71,.32,V),O(e*4.81,2.87,n,.68,.34,.44,H),k(e*4.69,2.65,e*3.49,3.64,n,.22,Ir),O(0,3.55,n,9.48,.22,.27,V)):(O(e*4.95,2.13,n,.19,1.47,1.29,Lr),O(e*5.04,2.16,n,.09,1.21,1.06,Ur),O(e*5.11,2.16,n,.12,1.28,.074,H),O(e*5.11,2.31,n,.12,.083,1.19,H),O(e*5.1,1.46,n,.31,.14,1.39,Ir))}let t=s.vertexCount;for(let t of[1.25,4.65])j(e*t,1.91,9.49,.34,3.82,.35);ae(e*2.31,2.13,9.49),k(e*4.65,3.6,e*.04,6.45,9.65,.26,Lr),k(e*4.55,2.85,e*3.13,.7,9.55,.21,V);for(let t=0;t<5;t++)ie(e*(t+.5)*.98,.26,9.46,.96,.64,.52,t+3);f(s,t,new be().makeRotationY(Wr))}for(let e of W){k(e*.82,4.11,e*1.89,5.34,-9.751,.157,Ir),ne(e*4.65,3.36,-9.5,.424,.321,.489);for(let t=0;t<3;t++)O(e*(1.56+t*.38),4.37,-9.714,.068,.666,.091,V)}Re(s,0,5.76,-10.1,Wr,1.31,Vr),le(0,3.42,-8.94,1.54),O(0,.138,-5.26,9.53,.424,8.29,Rr);for(let e=0;e<4;e++){let t=b-e*v,n=x(e),r=3+e%2;O(0,t*.5-.021,n+.028,4.29,t+.007,.46599999999999997,3156017);let i=t=>-2.173+4.346*t/r+(t===0||t===r?0:(S(e,t,95)-.5)*.238);for(let a=0;a<r;a++){let r=i(a),o=i(a+1),s=(r+o)*.5,c=o-r-.011,l=e*19+a,u=S(l,5,103),d=[0xa09588,8682875,9668746,8747378][Math.floor(u*4)];O(s,t-.137,n,c,.198,.411,d,0,L(l,!1,!0),0,R.stone,0),O(s,t-.054,n+.026+u*.017,c,.108,.479,m(d,1.105),0,L(l+3,!1,!0),0,R.stone,1),O(s,t-.092,n+y*.5+.046,c*.946,.014,.013,Rr,0,p.box,0,R.plain,2)}for(let r of W){let i=r*2.415;if(ie(i,t*.5+.061,n,.688,t+.245,.45199999999999996,241+r+e*9),O(i,t+.228,n,.666,.215,.451,0xa3998f,0,L(e*2+r),.245,R.stone),e===0||e===3){O(i,t+.262,n,.676,.198,.117,H,0,p.box,.245);for(let e of W)O(i+e*.149,t+.371,n,.062,.044,.062,Br,0,p.cyl6)}}}O(0,.434,-4.41,2.21,.018,6.35,Vr);for(let e of W){O(e*1.017,.44599999999999995,-4.41,.045,.012,6.32,Br),O(0,.44599999999999995,-4.41+e*3.06,2.05,.012,.04,Br);for(let t=0;t<12;t++){let n=S(t,e,1);O(e*(5.25+n*.36),.07,-1.21-t*.74,.31+n*.41,.18+n*.33,.55,7891813,0,p.ico);for(let r=-1;r<=1;r++)O(e*5.39,.19,-1.1-t*.74,.14,.29+n*.36,.12,r?7701304:0xa89636,r*.52,p.cone4)}}for(let e=0;e<4;e++){let t=[8,7,9,6][e],n=[4.27,4.51,4.68,4.29][e],r=r=>n*(r/t-.5)+.218*(S(e,r,323)-.5);for(let n=0;n<t;n++){let t=S(e,n,431),i=(r(n)+r(n+1))*.5,a=e===3?.165+.224*t:.395+.037*t,o=.762+.402*e+(e===3?-.113+.132*t:.016*t),s=[9864565,7694947,0xa8947e,8747634,9865345][Math.floor(t*5)];O(i,-.052+.011*t,o,r(n+1)-r(n)-.014,.168,a,s,(t-.5)*.016,L(e*11+n,!1,!0),0,R.stone,1)}}for(let e of W)for(let t=0;t<15;t++){let n=S(t,e,74);O(e*(2.19+n*.35),.003,.748+t*.085,.057+n*.124,.056+.051*n,.119,8417118,n,p.ico,0,R.stone,2)}let ue=(e,t,n,r)=>{for(let i=-2;i<=2;i++){let a=.086*i,o=(.24-.053*Math.abs(i))*(.76+r);l(s,[e-.046,t,n+i*.035],[e+.046,t,n+i*.035],[e+a,t+o,n+.065],i%2?9545025:5596985)}};for(let e of W){for(let t=0;t<7;t++){let n=S(t,e,784),r=e*(2.335+.356*n),i=.593+.235*t;O(r,-.05+n*.012,i,.688+n*.331,.122,.59,0xb38a56,0,L(t),0,R.plain,1),t%2==0&&(O(r,.009,i,.385,.066,.264,7697972,0,L(t+2),0,R.plain,2),ue(r,.042,i,n*.69))}for(let t=0;t<6;t++){let n=S(t,e,193),r=e*(5.23+.62*n),i=.46+t*.146;O(r,.028,i,.962-.361*n,.276+.55*n,.783,7629674,.26*(n-.45),L(4+t),0,R.stone,1),ue(r+e*.31,.044,i+.284,n),O(r+e*.218,.038,i+.28,.538,.147,.422,6583352,0,L(t),0,R.plain,2)}}for(let[e,t]of[[-1.83,1.354],[1.79,1.737],[-1.48,2.02],[.913,1.969]])O(e,.018,t,.207,.049,.133,8159799,0,L(2),0,R.plain,2),ue(e,.035,t,.027);let pe=s.vertexCount;Re(s,0,0,0,0,1.13,Vr);for(let e=pe;e<s.vertexCount;e++)s.pos[e*3+2]=e<pe+p.box.attributes.position.count?-.06:s.pos[e*3+2]*.55;f(s,pe,new be().makeRotationX(-Wr/2).setPosition(0,.45599999999999996,-3.41));let{crate:me,shield:ge,barrel:_e,armor:ve}=vn(s,Zt(()=>a));for(let e of W)for(let t=0;t<7;t++){let n=S(t,e,87),r=e*(4.681+n*.628),i=.431+t*.143;ie(r,.031,i,.236+n*.35,.175+n*.21,.291,t+12);for(let e of W)O(r+e*.135,.206,i+.122,.119,.227+n*.34,.121,t%2?9605431:5401657,e*.594,p.cone4,0,R.plain,2)}j(-4.94,1.36,.76,.273,2.72,.296),ie(-4.94,.196,.76,.634,.641,.655,13),ne(-4.94,.51,.76,.282,.19,.282),k(-4.94,1.96,-4.34,2.58,.74,.135,V);for(let e=0;e<7;e++){let t=-4.82+e*.333;O(t,3.035,-.18,.341,.075,1.98,e%2?0x992128:Vr,0,p.box,.325),O(t,2.658,.753,.34,.175,.07,e%2?0x992128:Vr),O(t,2.575,.753,.346,.037,.083,U)}O(-3.82,2.68,.69,2.25,.109,.111,V);for(let e of[-4.87,-3.84,-2.8])ne(e,2.68,.745,.172,.283,.202),O(e,3.025,-.173,.064,.086,1.98,U,0,p.box,.325);let Se=s.vertexCount;Re(s,0,0,0,0,.742,Vr),f(s,Se,new be().makeRotationX(.325-Wr/2).setPosition(-3.84,3.189,-.379)),me(-4,.06,-.63),me(-3.51,.84,-.63),ge(-4.21,1.34,-.13);let Ce=s.vertexCount;for(let e of W){O(e*2.852,.56,-3.44,1.971,1,.977,V),j(e*2.852,1.06,-3.44,2.106,.15,1.122);let t=e*2.73,n=-3.44,r=(e,r,i)=>c(`y`,[t,e,n],r,i,8);o(s,[r(1.136,.364,.211),r(1.204,.29,.172),r(1.28,.181,.12),r(1.413,.334,.189)],H),o(s,[c(`x`,[t-e*.41,1.464,n],.082,.177,8),c(`x`,[t-e*.774,1.477,n],.018,.028,8)],zr,{capEnd:!0});for(let e of W)j(t+e*.787,.568,-2.96,.154,.926,.149),ne(t+e*.787,.211,-2.964,.191,.143,.198);O(e*2.73,1.47,-3.44,.89,.16,.44,zr),O(e*2.73,1.556,-3.44,.89,.024,.43,H);for(let t=0;t<5;t++)O(e*3.49,1.19+t*.101,-3.44,.33,.096,.46,t%2?zr:U);for(let t=0;t<3;t++)me(e*3.99,.07,-4.91-t*1.15);for(let t=0;t<2;t++){let n=-5.33-t*1.25;O(e*4.5,1.72,n,.34,.157,.66,V);let r=s.vertexCount;ge(0,0,0),f(s,r,new be().makeRotationY(-e*Wr/2).setPosition(e*4.29,1.79,n))}}D(Ce),_e(4.486,.285,.344,.715),me(4.12,.04,-1.19);let we=s.vertexCount;_e(-4.18,-3.91,.389,1.087),_e(3.45,-7.55,.385,.977),D(we),j(3.77,.81,-.56,2.08,.22,1.21),O(3.77,.39,-.62,1.98,.74,1.02,V),ve(3.32,-.44,0xb07639),ve(4.19,-.46,8750739),le(2.98,3.26,.36,.57),ge(2.931,.727,.477);let Te=s.vertexCount;for(let e=0;e<5;e++){let t=-2.22+e*.166,n=1.92+Math.sin(e*2)*.16;O(t,n/2,-1.46,.059,n,.06,Ir,0,p.cyl6),O(t,n,-1.46,.11,.175,.113,U),I(s,`y`,t,n,-1.46,[[.039,.036],[.144,.093],[.201,.081],[.518,.004]],4,zr)}for(let e of[.23,.79])O(-1.88,e,-1.34,1,.112,.16,V);for(let e of W){let t=-1.88+.445*e;O(t,.533,-1.435,.136,1.001,.201,Ir,-e*.091,F(1,e)),O(t,.092,-1.465,.197,.188,.623,H,0,F(2,1,!0)),k(t,.203,t-e*.279,.746,-1.346,.117,Ir)}O(2.68,.54,-8.68,3.55,.96,.91,V),j(2.68,1.05,-8.68,3.68,.16,1);for(let e of[1.38,2.26])O(2.68,e,-9.03,3.66,.12,.13,Ir);for(let e=0;e<4;e++){let t=1.19+e*.304;O(t,2.09,-8.81,.115,.97,.081,zr),O(t-.037,2.09,-8.76,.023,.97,.014,0xffebbf),O(t,2.567,-8.81,.147,.29,.098,zr,0,p.ico),O(t,2.09,-8.763,.018,.91,.012,H),O(t,1.57,-8.81,.33,.069,.119,U),O(t,1.37,-8.81,.073,.329,.088,Lr),A(t,1.19,-8.81,.092,.091,Br)}for(let e=0;e<8;e++)O(2.55+e*.098,1.263,-8.32,.074,.24,.077,U,0,p.cyl6);for(let e=0;e<3;e++)O(3.84,1.19,-8.32-e*.137,.117,.59,.117,0xf2ce92,Wr/2,p.cyl);let Ee=We(!1);for(let e=0;e<4;e++){let t=s.vertexCount;for(let[e,t]of[[`position`,`pos`],[`normal`,`nor`],[`color`,`col`]]){let n=Ee.getAttribute(e);for(let e=0;e<n.count;e++)s[t].push(n.getX(e),n.getY(e),n.getZ(e))}f(s,t,new be().makeRotationFromEuler(new re(Wr/2,Wr/2,0,`YXZ`)).scale(new Ae(1.34,1.34,1.34)).setPosition(2.68+e*.43,1.59,-8.79))}for(let e=0;e<22;e++){let t=-4.53+e*.43;O(t,1.85,-9.126,.412,3.43,.036,e%3?6635574:5715500),O(t-.18,1.85,-9.103,.012,3.39,.018,9592901)}for(let e of[-1.12,1.12,4.43])j(e,1.84,-9,.142,3.47,.189);for(let e=0;e<4;e++){let t=1.39+e*.866;O(t,.561,-8.19,.798,.785,.107,Ir),O(t,.565,-8.128,.712,.649,.045,V),ne(t,.78,-8.092,.24,.128,.075),O(t,.394,-8.096,.716,.041,.04,Lr)}for(let e of[.17,3.49])O(0,e,-8.98,9.3,.15,.16,V);me(-1.42,.075,-8.48);for(let e of W){let t=e*2.36;O(t,1.197,-3.05,.76,.056,.12,zr),O(t+e*.397,1.196,-3.05,.045,.11,.286,Br),O(t+e*.555,1.196,-3.05,.282,.087,.087,Lr);for(let e of W)O(t+e*.127,1.188,-3.071,.076,.16,.24,H);O(t,1.056,-2.826,.33,.209,.169,H),A(t,1.055,-2.713,.122,.145,U),k(t-.138,.902,t+.138,1.21,-2.65,.037,zr);for(let n=0;n<6;n++)O(t+.47*e,1.144,-3.256-n*.073,.156,.009,.018,Lr,.01)}D(Te);let Oe=e.miniature?a:new h,N=-3.28,ke=s.vertexCount;O(N,3.55,-7.85,1.21,7.1,1.21,Rr);for(let e=0;e<6;e++)for(let t of W){let n=e%2==0;ie(N+(n?t*.36:0),4.79+e*.408,-7.85+(n?0:t*.36),n?.718:1.433,.397,n?1.433:.718,e*3+t)}O(N,7.49,-7.85,1.25,.56,1.26,Hr);for(let e=-2;e<=2;e++)for(let t of W)O(N+e*.298,7.49,-7.85+t*.644,.096,.581,.115,Lr),O(N+t*.644,7.49,-7.85+e*.298,.115,.581,.096,Lr);for(let e of[7.16,7.81,8.05])O(N,e,-7.85,1.57,.206,1.59,H),O(N,e+.105,-7.85,1.59,.037,1.612,U);O(N,8.091,-7.85,1.286,.076,1.286,Rr);for(let e of W)O(N+e*.705,8.163,-7.85,.199,.193,1.596,H),O(N,8.163,-7.85+e*.705,1.23,.193,.199,H);for(let e=0;e<2;e++){let t=-4.33-e*.36;O(t,4.18,-7.85,.29,3.26-e*.72,.29,H,0,p.cyl);for(let n of[5.42,5.73])O(t,n-e*.36,-7.85,.36,.115,.36,U,0,p.cyl)}f(s,ke,new be().makeScale(1.394,1.074,1.394).setPosition(-.394*N,-.249,3.0929));for(let e of W)O(N+e*.517,8.606,-7.85,.683,.656,.773,H,0,F(1,1,!0)),O(N+e*.517,8.914,-7.85,.809,.151,.893,U,0,F(1,1,!0));let je=s.vertexCount;O(N,.53,-7.65,2.31,.96,1.79,H),O(N,1.58,-7.62,1.76,1.24,1.39,Rr),O(N,1.46,-6.91,1.59,.82,.055,4726298),se(N,1.267,-6.597,.851,.679);for(let e of W)ie(N+e*.994,.403,-6.666,.59,.868,.791,3+e),O(N+e*.899,1.296,-6.609,.412,.091,.463,H);for(let e=0;e<7;e++)O(-3.844+e*.183,1.134,-6.493,.127,.126,.182,Rr,0,p.ico);for(let e of W)O(N+e*.99,1.7,-7.54,.34,1.49,1.58,H);for(let e=0;e<4;e++)O(N,2.19+e*.23,-7.61,2.52-e*.31,.24,1.96-e*.14,e===0?U:H);D(je),s=Oe;let Me=s.vertexCount;for(let e=0;e<12;e++){let t=S(e,3,6);O(-3.8689999999999998+e*.107,1.26,-6.79,.21,.34+t*.65,.22,e%3?Hr:Ur,t-.5,p.ico)}for(let e=0;e<6;e++)O(-3.78+e*.19,1.72+S(e,3,15)*.21,-6.71,.031,.069,.028,Hr,0,p.ico);D(Me),s=a;let Ne=s.vertexCount;for(let e of[.27,1.04])O(N,e,-7.61,2.42,.16,1.97,Lr);for(let e of W)for(let t=0;t<4;t++)O(N+e*(.2+t*.18),.67,-6.74,.093,.39,.09,Hr);D(Ne);let Pe=3.64,Fe=-2.43;O(Pe,4.86,Fe,1.73,.436,1.635,V),O(Pe,5.49,Fe,.895,2.96,.966,Ir);for(let e of[4.96,5.43,6.62])ne(Pe,e,Fe,.862,.318,.927);for(let e of W)k(Pe,5.66,Pe+e*.621,4.926,Fe,.251,H),O(Pe+e*.412,5.352,Fe,.106,.871,.35,U,e*.483);for(let e=0;e<7;e++)A(3.76,5.31,-2.84+e*.122,1.142,.125,e%2?H:V);for(let e of[4.09,6.47]){let t=6.47+(e-3.02)*.383;O(e,t,Fe,.378,.886,.918,U,.365);for(let n of W)A(e,t+n*.168,-1.9500000000000002,.117,.105,zr)}k(3.02,6.47,6.882,7.944,Fe,.682,Ir),k(Pe,5.38,6.412,7.714,Fe,.243,H),k(3.09,6.846,6.922,8.289,Fe,.144,Lr);function Ie(e,t){I(s,`z`,e,t,Fe,[[-.502,.396],[-.433,.46],[-.303,.45],[-.235,.31],[.235,.31],[.303,.45],[.433,.46],[.502,.396]],12,H),I(s,`z`,e,t,Fe,[[.501,.363],[.563,.348],[.607,.306]],12,U),A(e,t,-1.818,.487,.063,Lr),I(s,`z`,e,t,Fe,[[.638,.177],[.693,.156],[.754,.104]],8,Br);for(let n=0;n<6;n++){let r=n*Wr/3;O(e+.228*Math.cos(r),t+.228*Math.sin(r),-1.7880000000000003,.201,.075,.063,H,r)}}Ie(3.07,6.49),Ie(3.66,6.7),Ie(6.882,7.944),Ie(3.76,5.31),s=Oe;for(let e=0;e<11;e++){let t=7.694-e*.116,n=s.vertexCount;for(let t of W)O(t*.054,0,0,.059,.149,.063,H),O(0,t*.071,0,.144,.058,.063,e%3?H:U);f(s,n,new be().makeRotationY(e%2?1.18:-.33).setPosition(6.922,t,Fe))}for(let e of W)k(6.882,6.444,6.882+e*.44,6.244,Fe,.047,H);k(6.922,6.464,7.052,6.294,Fe,.081,H),k(7.052,6.294,6.812,6.234,Fe,.086,H),k(6.812,6.234,6.732,6.394,Fe,.08,H),Re(s,6.882,6.244,Fe,0,.94,Vr),s=a,A(3.76,5.31,-2.04,1.19,.41,Lr),A(3.76,5.31,-1.79,1.035,.136,H),s=Oe;let Le=s.vertexCount;for(let e=0;e<14;e++){let t=e*Wr/7;O(.588*Math.cos(t),.588*Math.sin(t),0,.198,.139,.172,U,t),O(.48*Math.cos(t),.48*Math.sin(t),0,.119,.237,.167,Ir,t),e%2==0&&k(0,0,.51*Math.cos(t),.51*Math.sin(t),0,.083,U)}A(0,0,.088,.342,.166,H),A(0,0,.194,.196,.09,Br),f(s,Le,new be().makeTranslation(3.76,5.31,-1.64));let ze=new be().makeRotationY(n.yaw).setPosition(n.x,r.y0,n.z);if(a instanceof ForgeSix.ForgeHall&&a.shadeForge(),f(a,T,ze),a instanceof z){let t=a.mesh();ForgeSix.forgeWash(t,n,r.y0);e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}if(Oe===a)return;let Be=Oe.build(),He=g.clone(),Ue=ye,Ge=Ue.xy.sub(fe(3.76,5.31,0).xy),Ke=De(17,39,ee(de,fe(u,r.y0+3,d))).oneMinus().mul(i.windOn).mul(i.detail),qe=M(xe.mul(.51)).mul(.38).mul(Ke),Je=fe(Ge.x.mul(te(qe)).sub(Ge.y.mul(M(qe))).add(3.76),Ge.x.mul(M(qe)).add(Ge.y.mul(te(qe))).add(5.31),Ue.z),Ye=Ue.y.negate().add(7.3).max(0).mul(M(xe.mul(1.33))).mul(.039).mul(Ke),Xe=Ue.add(fe(Ye,0,Ye.mul(.34))),Ze=Ue.add(fe(0,M(Ue.x.mul(17).add(xe.mul(8))).mul(Ue.y.sub(1.3599999999999999).max(0)).mul(.21).mul(Ke),0));He.positionNode=Ue.x.lessThan(0).select(Ze,Ue.x.greaterThan(5).select(Xe,Je));let Qe=new he(Be,He);Qe.name=`Armory hoist and hearth`,Qe.applyMatrix4(ze),Be.boundingSphere.radius+=.28,e.world.scenery.add(Qe)}var Kr=[-1,1],[qr,Jr,Yr]=r.timber,[,,Xr]=r.brass;function Zr(e,t,n,r){let[i,a]=e.w(t,r);return[i,n+e.y0,a]}function Qr(e,t,n,i,a,o,c,u,d){let f=(t,r,s)=>Zr(e,n+c*o*t,i+c*r,a+c*o*s),p=(e,n,r)=>{let i=[[-.84,-.34],[.84,-.34],[.993,-.184],[.993,.184],[.84,.34],[.461,.34],[0,.552],[-.461,.34],[-.84,.34],[-.993,.184],[-.993,-.184]],a=(t,n)=>f(i[t][0]*e,i[t][1]*e,n);for(let o=0;o<i.length;o++){let c=(o+1)%i.length;l(t,f(0,0,n),a(o,n),a(c,n),r),e===1&&(s(t,a(o,0),a(c,0),a(c,n),a(o,n),qr),l(t,f(0,0,0),a(c,0),a(o,0),qr))}};p(1,.096,Xr),p(.921,.102,u);let m=(e,n,r,i,a,o,s=Xr)=>{let c=f(r,i,.114),u=f(a,o,.114),d=(r-e)*(o-n)<(a-e)*(i-n);l(t,f(e,n,.114),d?u:c,d?c:u,s)};for(let e of Kr)if(m(e*.351,.059,e*.828,.007,e*.423,-.009),m(e*.351,-.093,e*.644,-.06,e*.37,-.05),m(e*.69,.092,e*.627,.147,e*.69,.204),m(e*.69,.092,e*.747,.147,e*.69,.204),d===`mill`){for(let t=0;t<3;t++){let n=t*.123-.207;m(0,n,e*.031,n+.105,e*.207,n+.172),m(0,n,e*.207,n+.172,e*.112,n+.033)}m(0,.184,e*.06,.243,0,.373)}else d===`medic`?(m(0,.092,e*.26,.092,e*.11,-.073),m(0,.092,0,-.196,e*.11,-.073),m(0,-.103,e*.173,-.21,0,-.21),m(0,.134,e*.113,.266,e*.212,.279),m(0,.134,e*.15,.149,e*.212,.279)):d===`fruit`?(m(0,.161,e*.235,.117,e*.181,-.117),m(0,.161,0,-.196,e*.181,-.117),m(0,.204,e*.217,.317,e*.152,.193)):(m(0,.177,e*.178,.177,e*.143,-.164),m(0,.177,0,-.164,e*.143,-.164),m(0,.232,e*.174,.232,e*.127,.341,r.canvas[2]))}function $r(e,t,n,i,a,o){let s=-i*.34;e.box(0,1.253,s,2.821,.084,.446,Jr,!1),e.box(0,1.298,s+i*.214,2.89,.107,.059,Yr,!1);for(let t of Kr)e.box(t*1.313,.965,s,.104,.324,.296,qr,!1),e.box(t*1.612,1.989,i*.534,.188,.111,.203,Xr,!1),e.box(t*1.609,.077,i*.531,.203,.196,.214,Yr,!1);for(let i=-3;i<=3;i++){let o=i*.371;if(a===`medic`||a===`inn`){let t=a===`inn`?i%2?8798758:0x9f5d2b:i%2?2460800:7097202,n=i%2?.343:.449;e.cyl(o,1.331,s,.112,n,t,!1),e.cyl(o,1.329+n,s,.067,.142,Yr,!1),e.cyl(o,1.416,s,.118,.131,r.canvas[1],!1)}else{let c=a===`mill`,l=c?i%2?0xf1aa4f:0xc68336:i%2?0xdf5526:0xd29c26;if(t.prim(p.ico,...Zr(e,o,1.453,s),.396,c?.262:.38,.435,l,0,n),c)for(let i of Kr)t.box(...Zr(e,o+i*.06,1.539,s),.037,.048,.24,r.canvas[1],0,n+.37);else t.prim(p.ico,...Zr(e,o+.034,1.618,s),.14,.058,.138,r.fern[1],0,n,.47)}}e.box(0,.394,i*.689,1.006,.486,.043,o,!1),e.box(0,.444,i*.718,1.027,.05,.021,Xr,!1),Qr(e,t,0,3.047,i*.363,i,.837,qr,a),e.box(0,3.026,i*.23,.136,.15,.387,Jr,!1)}var G=8999731,K=4795428,ei=0xeab455,ti=0xe3c599,ni=new oe(2.8,1.52,.39),ri=new oe(1.79,.82,.25),ii=[-1,1];const wheelBindings={...acornBindings,worldMat:g,UNIT:p,Mesh:he,positionWorld:Acorn3.it};
var WheelSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{UNIT:t,worldMat:n,Mesh:r,Float32BufferAttribute:i,positionWorld:a,positionLocal:o,attribute:s,mix:c,smoothstep:l,texture:u,uv:d,vec2:f,vec3:p,DataTexture:m,RedFormat:h,LinearFilter:g,LinearMipmapLinearFilter:_,RepeatWrapping:v}=wheelBindings,y={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},b=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function x(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function S(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function C(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*b(l,1.23),s+=.24*b(l-.39,.1)-.46*b(l-.295,.095)-.59*b(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*b(u,.04)*b(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*b(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new m(e,256,128,h);return n.wrapS=n.wrapT=v,n.magFilter=g,n.minFilter=_,n.generateMipmaps=!0,n.needsUpdate=!0,n}let w=y;return e.dressWheel=function(e,t,d,m){for(let n=d;n<e.vertexCount;n++){let r=3*n,i=n>=m;t.push(0,0,-1,+!!i);let a=i?.8+.42*Math.max(0,e.nor[r+1]+.4*e.nor[r+2]):1.52;for(let t=0;t<3;t++)e.col[r+t]*=a}let h=e.build();if(h.setAttribute(`millBoard`,new i(t,4)),typeof document>`u`)return new r(h,n);let g=n.clone(),_=C(),v=s(`millBoard`,`vec4`),y=l(-.9,0,v.z),b=u(_,v.xy.mul(f(.97,2.1)).add(v.z)).r.sub(.5),x=n.colorNode,S=f(v.x.abs().sub(.285),v.y).length(),T=l(.032,.041,S).oneMinus().mul(v.w).mul(y),E=l(.044,.064,S).oneMinus().mul(v.w).mul(y),D=l(.092,.126,v.y.abs()).mul(v.w).mul(y),O=b.mul(w.timber.grain).mul(y).add(1).add(D.mul(.48)).sub(E.mul(.64)),k=p(.88,.42,.087).mul(v.y.mul(10).add(.95)),A=o.xy.length(),j=l(.008,.022,A.sub(.33).abs()).oneMinus().mul(y.oneMinus()).mul(v.w.oneMinus()).mul(l(.81,.835,o.z)),M=c(c(x.mul(O),k,T),p(.72,.31,.06),j),N=l(.04,1.26,a.y).oneMinus();g.colorNode=M.mul(c(p(1),p(.45,.59,.68),N));let P=y.oneMinus().mul(v.w).add(T).add(j);return g.roughnessNode=c(n.roughnessNode.mul(.92),w.brass.roughness,P).sub(N.mul(.27)).max(.29),g.metalnessNode=P.mul(.29),g.name=`Millrace wheel - chestnut wash`,h.addEventListener(`dispose`,()=>{_.dispose(),g.dispose()}),new r(h,g)},e.paintBoard=function(e,n,r,i,a,o){let s=[i,a,o],c=t.box.attributes.position,l=t.box.attributes.normal,u=r*.037%1;S(e,r,`timber`,w);for(let t=0;t<c.count;t++){let o=l.getX(t)?0:l.getY(t)?1:2,d=(o+1)%3,f=(o+2)%3;s[d]<s[f]&&([d,f]=[f,d]),n.push(c.getComponent(t,d)*s[d],c.getComponent(t,f)*s[f],u,+(a>i&&o===2));let p=3*(r+t),m=Math.hypot(e.pos[p],e.pos[p+1]),h=x(w,.41*b(m,.64),.3*b(m-2.32,.24),0)*(a>i?2.15:1.62)*(.92+.16*u);e.col[p]*=h,e.col[p+1]*=h*1.08,e.col[p+2]*=h*1.13}},e.shadeMillhouse=function(e,t,n,r,i){for(let a=t*3;a<e.pos.length;a+=3){if(e.col[a]>1.2)continue;let t=e.pos[a]-n,o=e.pos[a+1]-r,s=e.pos[a+2]-i,c=e.nor[a+1],l=b(t+3.2,.78)*b(s,1.48)*b(o-.91,.36),u=b(t+3.27,1.6)*b(s,.89)*b(o+r-2.27,1.14),d=b(o-3.58,.75),f=b(o-.02,.59),p=b(Math.abs(t)-3.1,.39)*b(Math.abs(s)-2.95,.48),m=x(w,.46*d+.35*l+.31*u,.38*f+.18*p,c),h=o>3.76,g=e.col[a]<.34&&e.col[a]>e.col[a+2]*1.5,_=h?w.slate.tint:g?w.timber.tint:o<.1?w.masonry.tint:w.plaster.tint,v=m*(h?1.06:g?1.37:1)*(.98+.11*c-.06*e.nor[a]);for(let t=0;t<3;t++)e.col[a+t]*=v*_[t]}},e})({});
ai.shadeMillhouse=WheelSix.shadeMillhouse;
function ai(e,t,n,r,i){const water=i,boards=[];let a=new h,o=(e,t,n,r,i,o,s,c)=>{const first=a.vertexCount;a.box(t*Math.cos(e)-n*Math.sin(e),t*Math.sin(e)+n*Math.cos(e),r,i,o,s,c,0,0,e);if(water&&a.vertexCount>first)WheelSix.paintBoard(a,boards,first,i,o,s)};if(i)for(let e=0;e<18;e++){let t=e*Math.PI/9;for(let n of ii)o(t,2.398,0,n*.644,.255,.89,.179,K),e%3==0&&o(t,1.16,0,n*.644,2.43,.159,.183,G);o(t,2.6,0,0,.58,.138,1.473,e%3?G:0xaf7040)}else for(let e=0;e<4;e++){let t=e*Math.PI/2;o(t,3.4,0,0,6.84,.161,.184,K),o(t,4.67,1.31,0,4.26,.111,.092,G);for(let e=0;e<6;e++)o(t,2.497+e*.844,.664,0,.096,1.48,.132,G),e<5&&o(t,2.918+e*.844,.656,0,.797,1.22,.056,e%2?0xe4c294:0xffebc5);o(t,6.26,.659,.046,.372,1.173,.046,9451814)}const hub=a.vertexCount;a.prim(p.cyl,0,0,0,.828,1.681,.828,K,Math.PI/2);const cap=a.vertexCount;a.prim(p.ico,0,0,.873,.489,.468,.315,ei);let s=water&&a.vertexCount?WheelSix.dressWheel(a,boards,hub,cap):new he(a.build(),g);return s.position.set(e,t,n),s.rotation.set(0,r,.483,`YXZ`),s.castShadow=s.receiveShadow=!0,s.userData.spinSpeed=i?-.387:.264,s.name=i?`Millrace wheel`:`Flax sails`,s}function oi(e,t,n){for(let t of ii){e.box(t*.699,0,2.45,.14,2.64,.192,K,!1),e.beam(t*.92,2.54,0,3.25,2.64,.132,G),e.box(t*.301,0,2.352,.608,2.488,.152,G,!1);for(let n of[.32,1.97])e.box(t*.302,n,2.449,.58,.102,.089,K,!1)}for(let r=0;r<8;r++){let i=r*Math.PI/4,a=(r,a,o,s,c,l)=>{t.box(...Zr(e,Math.sin(i)*r,a,Math.cos(i)*r),o,s,c,l,0,n+i)};a(2.407,5.68,1.274,2.14,.156,G),a(2.508,5.68,.781,1.49,.103,ni),a(2.553,5.84,.1,1.69,.078,K),a(2.574,5.72,1.039,.085,.06,K),a(2.41,7.083,2.073,.229,.329,K),a(2.41,8.922,2.072,.229,.329,G)}for(let r of[.27,4.51,7.24,8.99])t.prim(p.cyl,...Zr(e,0,r,0),5.044,.229,5.044,K,0,n+Math.PI/8);t.prim(p.cone,...Zr(e,0,10.45,0),6.35,3.11,6.35,9779748),t.prim(p.ico,...Zr(e,0,12.071,0),.414,.725,.411,ei),e.box(0,8.32,2.338,.49,.657,2.01,K,!1),e.box(0,8.411,3.16,.578,.508,.259,ei,!1)}function si(e,t,n,r,i,a,o,s,c,u,d,f=!1){let h=-i/2,g=r/2,_=h-.483,v=u/2+.236,y=d-2.2,b=(t,n,r,i,a,o,s)=>e.box(t,n,r,i,a,o,s,!1),x=(t,n,r)=>Zr(e,t,n,r),C=c===1?4355429:c===2?0xb86032:c===3?9317673:K;if(o>.9){let n=x(-g-.338,a+.016,_),c=x(g+.338,a+.016,_),u=x(0,a+o,_);l(t,n,u,c,ti),b(0,a-.12,_-.049,r+.842,.183,.154,K),b(0,a,_-.04,.188,o,.133,K);for(let t of ii)if(e.beam(t*(g+.4),a,0,a+o,_-.072,.207,K),e.beam(t*g*.785,a,t*.07,a+o*.717,_-.053,.153,G),b(t*g*.432,a,_-.06,.119,o*.578,.121,G),!f)for(let e=1;e<=3;e++){let n=e/4;b(t*(g+.4)*n,a+o*(1-n),-.66,.069,.058,i-.74,m(s,.775))}o>2&&(b(0,a+.19,_-.137,1.011,.988,.12,K),b(0,a+.282,_-.214,.727,.724,.048,ni),b(0,a+.242,_-.239,.092,.854,.043,G),b(0,a+.194,_-.243,1.084,.118,.191,G))}for(let r of ii){b(r*(g-.063),.413,h-.097,.241,a-.403,.233,K),b(r*v,.06,h-.104,.192,a-.06,.177,G),b(r*(g+.061),a-.273,0,.14,.249,i+.16,K);let o=r*(g+.065);b(o,.374,0,.133,.152,i+.14,G),b(o,2.329,0,.163,.138,i+.14,K),b(o,.72,0,.217,.185,2.618,G);for(let e of ii){let s=e*(i*.5-.128);b(r*(g+.029),.349,s,.159,a-.33,.2,G);let l=i*.5-1.755;b(o,.415,e*1.545,.154,1.97,.138,K),t.box(...x(o,1.374,e*(1.58+l*.5)),.138,Math.hypot(l,1.72),.154,G,Math.atan2(e*l,1.72),n);for(let t=0;t<3;t++)b(r*(g+.087),.1+.207*t,s-e*.142,.196,.192,.62-t*.12,t===1?9532257:0xa9876b);if(a>3.7){e<0&&b(r*(g+.05),2.672,0,.176,.131,i+.11,K);let s=e*.807;b(r*(g+.062),3.047,s,.091,.788,.64,K),b(r*(g+.12),3.154,s,.033,.574,.431,f?S(c,e,r+8)>.36?ri:4278100:ni),f&&(b(r*(g+.164),3.079,s,.081,.712,.063,G),b(r*(g+.165),3.477,s,.086,.058,.631,G),b(r*(g+.184),2.97,s,.377,.117,.849,G),b(r*(g+.098),3.076,s+e*.536,.138,.741,.347,C),a>4.02&&t.box(...x(o,(a+2.67)/2,e*(1.58+l*.5)),.156,Math.hypot(l,a-2.97),.165,G,Math.atan2(-e*l,a-2.97),n))}}if(a>3.7&&(b(r*1.591,3.051,h-.116,.897,.933,.172,C),b(r*1.591,3.178,h-.205,.694,.716,.048,ni),b(r*1.591,3.167,h-.235,.066,.776,.043,K)),r<0||!c){e.groundedBox(r*g*.618,-.071,h-.271,1.274,.418,.56,G,!1);for(let e=0;e<5;e++){let n=r*g*.618+(e-2)*.228;t.prim(p.ico,...x(n,.35,h-.301),.422,.422+.324*S(c,e,32),.49,[6916159,8623427,5138735][e%3]),e%2==0&&t.prim(p.ico,...x(n,.648,h-.396),.159,.167,.145,e===2?0xffefbb:0xd4562f)}}else{e.groundedBox(g*.621,-.1,h-.445,.904,.17,.684,K,!1);for(let e=0;e<6;e++){let r=g*.621+(e%3-1)*.269,i=.21+Math.floor(e/3)*.265;t.prim(p.cyl6,...x(r,i,h-.401),.309,.721,.297,7424307,Math.PI/2,n),t.prim(p.cyl6,...x(r,i,h-.768),.233,.021,.239,0xc28c54,Math.PI/2,n)}}}if(b(0,d+.041,h-.095,u+.68,.215,.315,K),!c){e.prism(0,d+.26,h-.409,u+.93,.573,1.293,s);return}let w=g*.622;b(w,2.73+y,h-.51,.113,.128,1.36,K),b(w,2.126+y,h-1.011,.133,.613,.834,C),b(w,2.111+y,h-1.011,.167,.091,.966,ei),b(w,2.511+y,h-1.011,.18,.078,.977,ei),b(w,2.267+y,h-1.011,.181,.142,.321,0xffd592);for(let e=-4;e<=4;e++){let r=e*.449,i=e%2?C:0xf5d199;t.box(...x(r,2.683+y,h-1.004),.449,.079,2.017,i,-.165,n),b(r,2.361+y,h-1.987,.449,.21,.062,i),l(t,x(r-.22,2.385+y,h-2.023),x(r+.22,2.385+y,h-2.023),x(r,2.224+y,h-2.019),i)}for(let e of ii)b(e*1.994,2.143+y,h-.124,.136,.679,.156,G),b(e*1.994,2.488+y,h-1,.112,.117,2.074,G);let T=.804,E=-r*.22,D=i/2-.958;if(b(E,T,D,1.227,.053,.409,G),c===1)for(let e=0;e<4;e++)t.prim(p.ico,...x(E-.424+e*.282,.9410000000000001,D),.329,.184,.47,0xeeb264,0,n);else if(c===2)for(let e=0;e<4;e++)b(E,T+.107*e+.068,D,.74,.103,.329,e%2?C:0xe6c189);else b(E,.876,D,.389,.314,.367,5329762),b(E,1.163,D,.803,.127,.392,6645361)}function ci(e,t,n,i){let a=i===`capital`?1794649:i===`iron`?8466211:3690856,o=2308156,c=(t,n,r,i,a,o,s)=>e.box(t,n,-9-r,i,a,o,s,!1),u=(t,n,r)=>Zr(e,t,n,-9-r);t.box(...u(0,4.48,1.87),12.94,.18,3.94,a,-.162,n);for(let e=-6;e<=6;e++)t.box(...u(e,4.573,1.87),.063,.082,3.96,o,-.162,n);c(0,3.91,3.68,13,.31,.29,o),c(0,4.06,3.85,13.11,.078,.092,ei),c(0,5.83,.16,12.31,.218,.38,a);for(let e=-6;e<6;e++){let n=(e,t)=>u(e,t,3.848),r=e+.037,i=e+.963;s(t,n(r,4.06),n(i,4.06),n(i,3.932),n(r,3.932),a),l(t,n(r,3.932),n(i,3.932),n(e+.5,3.806),a),l(t,u(e+.312,3.954,3.857),u(e+.688,3.954,3.857),u(e+.5,3.868,3.857),ei)}for(let t of ii){let n=t*5.78;e.box(n,-.42,-12.53,.22,4.53,.22,o,!0,2),c(n,-.38,3.53,.429,.93,.429,a),c(n,3.16,3.53,.322,.112,.322,ei),c(n,3.79,1.85,.2,.21,3.65,o),e.beam(n,2.98,n-t*1.32,3.974,-12.53,.159,a),e.beam(n,3.38,n-t*.714,3.96,-12.53,.077,ei),c(t*4.01,3.53,3.54,.073,.45,.071,o),Le(e,t*4.01,2.886,-12.54,1.47);for(let e of[2.68,5.82])c(t*e,0,.125,.252,5.89,.241,a);c(t*4.24,4.916,.055,2.51,.731,.122,o);for(let e=-1;e<=1;e++)c(t*4.24+e*.796,5.025,.121,.701,.532,.063,ni);c(t*4.24,1.134,.096,2.24,1.681,.19,a),c(t*4.24,1.25,.214,1.984,1.421,.073,ni),c(t*4.24,2.16,.258,2.162,.093,.073,o);for(let e of ii)c(t*4.24+e*.339,1.24,.264,.096,1.48,.079,o);c(t*4.24,1.091,.248,2.424,.118,.52,G),c(t*4.24,1.138,.511,2.451,.051,.039,ei);for(let e of ii)c(t*4.24+e*.81,-.25,.763,.153,.722,.479,o);e.box(t*4.24,.419,-9.741,2.183,.117,.56,G,!0,1);for(let e of[.591,.796])c(t*4.24,e,.486,2.16,.167,.095,G);for(let e of ii)c(t*4.24+e*.94,.49,.474,.085,.486,.148,o);let s=t*4.681,l=i===`iron`?r.iron[1]:ei;c(s,.539,.821,.729,.419,.355,i===`capital`?9650225:r.leather[1]),c(s,.813,.831,.756,.037,.377,r.leather[0]);for(let e of ii)c(s+e*.227,.539,.831,.048,.428,.384,r.leather[0]),c(s+e*.227,.783,1.027,.083,.084,.021,l),c(s+e*.098,.939,.831,.036,.087,.051,l);c(s,1.011,.831,.219,.042,.062,K);for(let e=0;e<3;e++)c(t*(2.344-.124*e),6.008-.153*e,.671,1.78-.248*e,.094,.122,ei)}c(0,4.68,-.314,3.257,3.173,1.927,0xe9d3aa);for(let e of ii)c(e*1.543,4.696,.637,.191,3.151,.188,a);c(0,7.695,-.373,3.597,.233,2.412,o),c(0,7.914,-.373,3.639,.088,2.437,ei),e.prism(0,8,-8.632,3.884,1.466,2.63,a);for(let n of ii){e.beam(n*1.942,8,0,9.46,-10.001,.119,o),e.beam(n*1.639,8.029,0,9.261,-10.004,.068,ei);for(let e=0;e<4;e++){let r=.215+e*.399,a=i===`iron`?.512:.708-e*.086,o=(e,t)=>u(n*e*Math.cos(t),8.113+e*Math.sin(t),1.021),s=o(.204,r-n*.159),c=o(.204,r+n*.159);l(t,s,c,o(a,r),ei)}}c(0,9.422,-.327,.12,.72,.118,o),t.prim(p.ico,...u(0,10.14,-.327),.367,.489,.367,ei);let d=(e,r,i,a)=>t.prim(p.cyl16,...u(0,6.31,e),r,i,r,a,Math.PI/2,n);d(.762,2.67,.302,o),d(.949,2.46,.143,ei),d(1.047,2.248,.094,new oe(1.46,1.133,.638));for(let t=0;t<12;t++){let n=t*Math.PI/6;e.beam(.837*Math.cos(n),6.31+.837*Math.sin(n),1.036*Math.cos(n),6.31+1.036*Math.sin(n),-10.108,t%3?.065:.106,o)}return d(1.22,.232,.116,a),[12,1].map(e=>{let t=e===1?.804:.624,r=e===1?.081:.123,i=new h().box(0,t/2,0,r,t,.038,o),a=new he(i.build(),g);return a.position.set(...u(0,6.31,e===1?1.172:1.126)),a.rotation.set(0,n,0,`YXZ`),a.name=e===1?`Station minutes`:`Station hours`,a.userData.clockPeriod=e,a})}function li(e,t,n,r,i,a){let o=(t,n,r)=>Zr(e,t,n,r);e.box(0,-.246,0,3.44,1.139,1.21,G,!0,1),e.box(0,.86,0,3.624,.122,1.373,K,!1);for(let t of ii){for(let n of ii)e.box(t*1.613,-.13,n*.534,.139,2.787,.161,K,!1);e.box(0,2.387,t*.556,3.533,.121,.143,G,!1),e.beam(t*1.641,1.897,t*1.11,2.398,.554,.103,G)}for(let a=0;a<8;a++){let s=(a-3.5)*.518,c=i?m(a%2?d(r,0xf4c987,.18):0xebd1a8,.915+S(a,41,r)*.142):a%2?r:0xf7d795;for(let u of ii)if(t.box(...o(s,2.758,u*.61),.525,.089,1.417,c,u*.424,n),e.box(s,2.217,u*1.245,.521,.286,.073,c,!1),i){let n=(e,t)=>o(s+u*e,t,u*1.292);l(t,n(-.258,2.233),n(0,2.095),n(.258,2.233),c),e.box(s,2.342,u*1.289,.518,.053,.033,m(r,.71),!1);let i=s*.739;e.box(i,.119,u*.614,.367,.717,.057,m(G,.75+.41*S(a,u,99)),!1)}for(let e=0;e<2;e++)t.prim(p.ico,...o(s*.663+(e?-.086:.076),1.085,e*.26-.112),.362,.317,.32,[0xb63629,0xe39837,7575098][a%3])}if(e.box(0,3.047,0,4.328,.125,.168,K,!1),a&&$r(e,t,n,1,a,r),i){i===`snow`&&e.box(0,3.151,0,4.361,.112,.345,0xe5edf2,!1);for(let t of ii){e.box(0,.736,t*.658,3.54,.107,.072,K,!1),e.box(0,.221,t*.658,3.54,.088,.072,K,!1),e.box(0,.968,t*.345,3.111,.16,.071,G,!1),e.box(t*1.596,1.838,-.566,.251,.291,.246,ri,!1),e.box(t*1.596,2.113,-.566,.299,.131,.308,K,!1),e.box(t*1.596,1.78,-.566,.299,.077,.308,ei,!1);for(let n=0;n<3;n++)e.box(t*(.299+n*.611),.984,0,.066,.172,.731,K,!1)}}}var{ink:ui,heart:di,gold:fi,brass:pi,red:mi,iron:hi,lit:gi,hot:_i}=Xt,vi=[-1,1],yi=Math.PI;function bi(e,t){let{b:n,rod:r,disc:i,stone:a}=t,{shield:o}=vn(e,t);function s(e,t,i,a){for(let o of vi)for(let s=0;s<6;s++){let c=s*.21,l=e+o*a*Math.sin(c),u=t+a*(1-Math.cos(c));r(l,u,e+o*a*Math.sin(c+.23),t+a*(1-Math.cos(c+.23)),i,.032*a,fi);for(let e of vi){let t=c+.63*e;n(l+o*a*.132*Math.cos(t),u+a*.132*Math.sin(t),i+.012,.29*a,.101*a,.05*a,e>0?fi:0xffcd65,o*t,p.ico,0,R.brass)}}}function c(t){let o=[fi,0xc5cedb,0xcb794b][t],s=[pi,hi,8404524][t];a(0,.17,0,1.24,.25,1.24,t),n(0,.73,0,1.06,.96,1.06,di);for(let e of vi)for(let t of vi)n(.49*e,.745,.49*t,.119,.947,.119,pi);n(0,.762,.537,.87,.694,.073,ui),n(0,.762,.581,.686,.446,.057,pi);for(let e of vi)r(e*.062,.75,e*.146,.878,.636,.046,mi);n(0,.762,.612,.612,.373,.033,s),i(0,.76,.651,.243,.064,o);for(let e of vi)for(let t of vi)i(e*.245,.762+t*.117,.647,.044,.038,fi);for(let e of[.322,1.133])n(0,e,0,1.156,.081,1.156,fi);a(0,1.248,0,1.249,.153,1.249,9+t);let c=e.vertexCount,l=(t,n)=>I(e,`y`,0,1.33,0,t,12,n);l([[0,.32],[.06,.342],[.106,.291],[.157,.208]],ui),l([[.109,.244],[.161,.254],[.208,.131],[.292,.084],[.359,.123],[.415,.092]],o);let u=[.39,.335,.257][t],d=[.975,.841,.946][t];l([[.367,.097],[.422,.196],[.502,t===1?.31:.24],[d-.122,u*.91],[d,u],[d+.041,u],[d+.042,u-.041],[d-.039,u-.063],[.524,.143]],o),l([[d-.069,u],[d-.047,u+.019],[d-.012,u+.01]],s);for(let e of vi){let t=[[u*.82,d-.125],[u+.099,d-.048],[u+.178,d-.11],[u+.117,.609],[.175,.46]];for(let n=1;n<t.length;n++)r(e*t[n-1][0],1.33+t[n-1][1],e*t[n][0],1.33+t[n][1],0,.059,o)}i(0,1.33+d-.206,u*.868,.191,.058,s),n(0,1.33+d-.207,u*.868+.045,.088,.109,.039,fi,yi/4),e instanceof z&&e.tierSince(c,0)}function l(t,r){I(e,`y`,t,.08,r,[[0,.35],[.136,.35],[.2,.26],[.74,.192],[.83,.29],[.9,.193],[1,.29],[1.19,.437],[1.25,.431]],8,hi);for(let[n,i]of[[.27,.289],[.913,.298],[1.327,.443]])I(e,`y`,t,n,r,[[-.036,i],[.028,i],[.052,i*.934]],8,fi);for(let e=-2;e<=2;e++){let i=t+e*.131,a=e===0?.71:.34+.166*Math.cos(e*4);n(i,1.311+a*.33,r,.24,a,.243,_i,-e*.194,p.ico),n(i,1.343+a*.32,r+.086,.148,a*.75,.138,gi,-e*.137,p.cone)}}function u(){let t=0xba7339,i=0xffc768;for(let e=0;e<3;e++)a(0,.185+.218*e,0,2.22-e*.269,.237,1.28-e*.107,e+8);n(0,.981,0,1.49,.61,.99,ui),s(0,.803,.532,.413),n(0,1.306,0,1.75,.12,1.093,fi),I(e,`y`,0,1.373,0,[[0,.73],[.127,.649],[.19,.548]],10,t);for(let r of vi){let a=r*.25;n(a,1.635,.071,.286,.224,.442,t,0,p.ico),I(e,`y`,a,1.719,0,[[-.087,.1],[.089,.117],[.314,.16],[.39,.112],[.676,.183]],7,fi),n(a,2.067,.127,.246,.268,.16,i,0,P.socket),n(r*.449,2.919,0,.487,.386,.555,fi,-r*.224,p.ico),n(r*.447,2.964,.04,.443,.274,.533,i,-r*.224,p.ico)}I(e,`y`,0,2.343,0,[[-.18,.476,.34],[.13,.31,.211],[.52,.458,.274],[.697,.263,.207]],9,t),n(0,2.764,.155,.849,.623,.372,fi,0,P.cuirass,0,R.brass);for(let e of vi)r(e*.341,2.932,0,2.74,.362,.038,i),r(e*.212,2.668,0,2.567,.32,.052,t),n(e*.218,2.287,.209,.211,.303,.108,fi,e*.128,p.ico);n(0,2.798,.39,.181,.216,.062,i,yi/4),n(0,2.428,.225,.645,.103,.111,ui),n(0,2.43,.301,.153,.168,.071,fi,0,P.socket),n(0,3.289,0,.619,.641,.547,fi,0,p.ico);for(let e of vi)n(e*.208,3.55,-.031,.218,.388,.19,fi,-e*.203,p.cone),n(e*.134,3.317,.228,.137,.058,.071,ui,e*.295,p.ico),n(e*.155,3.388,.224,.238,.083,.103,i,e*.299,p.ico),n(e*.231,3.19,.085,.19,.392,.224,t,e*.382,p.ico);n(0,3.202,.247,.341,.222,.341,i,0,p.ico),n(0,3.248,.389,.143,.095,.099,ui,0,p.ico),r(-.435,2.898,-.693,3.197,0,.219,t),r(-.694,3.155,-.773,3.561,0,.187,fi),n(-.778,3.539,0,.246,.256,.236,i,0,p.ico),r(-.821,3.277,-.72,3.918,.014,.113,t),n(-.82,3.303,0,.142,.142,.142,i,0,p.ico),r(-1.038,3.846,-.455,3.751,0,.082,fi),n(-.637,4.306,0,.203,1.205,.111,i,-.19,p.ico),r(.423,2.879,.672,2.568,0,.227,t),o(.663,2.544,.238)}return{display:c,brazier:l,champion:u,laurel:s}}var{gold:xi,brass:Si,heart:q,oak:Ci,dark:wi,red:Ti,ink:Ei}=Xt,Di=[-1,1],Oi=Math.PI,ki=0xe5b17b,Ai=[-3.28,-5.351,-7.422];function ji(e,t){let n=Ve(`hall`),r=e.frame(n.x,n.z,n.yaw),i=(t,i,a,o,s,c=0,l=0)=>e.col.addBox(...r.w(t,i),a/2,o/2,n.yaw,r.y0+c,r.y0+s,l);e.paths.push([...r.w(0,-5.29),4.54,5.11]),i(0,-9.29,9.6,.26,5.421),i(0,-5.29,11.16,9.856,9.537,5.411,1),i(0,-8.61,2.22,1.28,1.36);for(let e of Di){i(e*4.8,-5.29,.27,8,5.421),i(e*3.695,-1.22,2.21,.29,5.421);for(let t of Ai)i(e*3.311,t,1.087,1.102,1.228,0,1);i(e*2.57,-.91,.66,.71,4.8,0,1);for(let t of[-1.99,-8.437])i(e*2.287,t,.63,.63,1.34)}if(!h.geometryEnabled)return;t(r,n.name,0,4.58,-.154,5.09);let a=e.miniature?e.acc(n.x,n.z):new z,o=a.vertexCount,s=Zt(()=>a),{b:c,stone:l,rod:u,disc:d,casement:m,garden:g,roof:_,hangingLamp:v,arch:y}=s,{champion:b,brazier:x,laurel:S,display:C}=bi(a,s),{shield:w}=vn(a,s),T=(e,t,n,r,i=0)=>f(a,e,new be().makeRotationY(i).setPosition(t,n,r)),E=(e,t,n,r,i,a)=>c(e,t,n,r,i,a,ki,0,p.box,0,R.plaster,0);function D(e,t,n,r,i,o=0){let s=a.vertexCount;m(r,i,!1),c(0,-i*.19,.22,r,.067,.08,q),T(s,e,t,n,o)}function O(e){let t=-5.96,n=a.vertexCount,r=(n,r)=>I(a,`y`,e,0,t,n,8,r,Oi/8);r([[5.16,1.61],[5.72,1.72],[10.37,1.63],[10.64,1.811]],ki);for(let n=0;n<8;n++){let r=(n+.5)*Oi/4;c(e+1.656*Math.cos(r),8.075,t+1.656*Math.sin(r),.206,5.17,.206,q)}for(let e of[5.65,10.13,10.437])r([[e-.14,1.718],[e,1.945],[e+.14,1.912]],q);r([[10.49,2.088],[10.625,2.153],[10.751,2.046]],Si);for(let n=0;n<6;n++){let i=10.695+n*.486,o=2.066-n*.3;r([[i-.071,o+.012],[i+.018,o+.026]],1452866),r([[i+.018,o+.026],[i+.076,o],[i+.55,o-.352]],n%2?2312034:3169139);for(let r=0;r<8;r++){let s=r*Oi/4,l=a.vertexCount;c(n%2?.114:-.115,i+.239,.924*o-.104,.029,.519,.032,1452866,0,p.box,-.528,R.slate),T(l,e,0,t,s)}}r([[13.545,.367],[13.683,.405],[13.785,.243],[14.226,.208],[14.43,.01]],xi),a instanceof z&&a.tierSince(n,0);for(let e of[7.229,9.75])r([[e-.06,1.684],[e+.08,1.694]],q);D(e+Math.sign(e)*1.55,8.456,t,.644,1.784,Math.sign(e)*Oi/2)}E(0,2.721,-9.29,9.762,5.45,.29);for(let e of[-.862,-9.298]){c(0,7.361,e,11.51,4.322,.535,ki,0,p.prism,0,R.plaster,0),c(0,5.249,e,10.366,.53,.79,q);for(let t of Di)c(t*1.148,6.795,e+.251,.26,3.14,.363,q),u(t*.18,5.365,t*1.187,7.886,e+.336,.174,Ci),u(t*2.959,5.367,t*1.131,7.775,e+.437,.219,q),u(t*4.39,5.249,t*2.815,7.202,e+.219,.171,q)}_(5.699,9.625,.766,-.368,-10.13,9,37,`gable`);for(let t of Di){O(t*3.82),E(t*4.8,2.761,-5.29,.284,5.535,8.23),E(t*3.695,2.667,-1.22,2.264,5.35,.305),c(t*4.789,5.392,-5.254,.555,.637,9.56,q);for(let e of[.427,1.117,3.132,4.791])c(t*4.827,e,-5.29,.397,.219,8.33,q);for(let e=0;e<5;e++){let n=-1.282-2*e;c(t*4.8,2.77,n,.523,5.56,.353,q);for(let r=0;r<2;r++)l(t*4.8,.203+r*.39,n,.727,.424,.637,e*2+r);if(e<4){D(t*4.953,2.23,n-1,1.051,1.39,t*Oi/2);for(let r=0;r<2;r++)l(t*4.807,.309,n-.5-r,.456,.62,.99,r+e)}u(t*4.748,4.427,t*2.823,5.866,n,.223,Ci),u(t*4.845,5.568,0,9.273,n,.274,q)}for(let e of[2.584,4.813]){let n=e*t;c(n,2.69,-.941,.543,5.36,.641,q),c(n,2.721,-.618,.307,4.518,.073,Ci);for(let e=0;e<2;e++)l(n,.239+e*.448,-.948,.913-e*.122,.483,.906-e*.103,e+3);for(let e of[.927,3.817,4.991])c(n,e,-.937,.646,.19,.763,Si),d(n,e,-.532,.114,.087,xi);u(n,4.012,n+(e>4?-t:t)*.995,5.132,-.828,.244,q)}D(t*3.702,2.105,-1.02,1.398,1.594),D(t*1.947,6.292,-.541,.904,1.343),g(t*3.707,1.019,-.688,1.725,9);for(let e of[.488,3.219])c(t*3.711,e,-.986,2.142,.194,.317,q);v(t*2.823,3.491,-.127),r.hang?.(t*2.823,3.974,-.128,.476);for(let n of[-1.99,-8.437]){x(t*2.287,n);let[i,a]=r.w(t*2.287,n);e.world.pendants.push({x:i,y:r.y0+1.51,z:a,fire:!0})}for(let e=0;e<3;e++){let n=Ai[e],r=a.vertexCount;C(e),T(r,t*3.311,0,n,-t*Oi/2),c(t*4.565,2.757,n,.416,5.496,.375,q),c(t*3.846,4.429,n,1.76,.134,.126,Si),an(a,s,t*3.393,4.379,n+.068,.986)}let n=a.vertexCount;w(0,2.581,0),T(n,t*4.532,0,-4.291,-t*Oi/2)}for(let e of Di){D(e*1.934,6.306,-9.613,.897,1.313,Oi),u(e*3.985,5.37,e*2.674,6.792,-9.643,.21,q),u(e*2.433,1.128,e*4.691,4.978,-9.497,.184,q),c(e*4.765,2.688,-9.389,.403,5.27,.42,q);for(let t of[1.029,4.685])c(e*2.398,t,-9.46,4.812,.194,.306,q);for(let t of[-2.124,-4.239,-6.324,-8.411])c(e*4.597,2.582,t,.251,5.118,.223,Ci),c(e*4.58,1.193,t,.326,.151,.354,Si);for(let t of[1.18,3.771])c(e*4.604,t,-5.294,.266,.179,7.964,q);c(e*3.345,2.613,-9.086,.215,4.959,.295,q),u(e*2.106,3.156,e*3.285,4.668,-9.042,.185,Ci),c(e*2.823,3.886,-.525,.174,.158,1.094,q)}c(0,2.79,-9.508,.282,4.84,.321,q);for(let e of Di)u(0,1.089,e*2.368,4.655,-9.519,.162,q),D(3.601*e,2.768,-9.714,1.088,1.598,Oi);let k=a.vertexCount;an(a,s,0,7.763,0,1.468),T(k,0,0,-9.799,Oi),g(3.714,5.132,-.368,1.786,13,!0),g(4.009,4.871,-.397,1.241,7,!0);let ee=a.vertexCount;an(a,s,0,8.235,.106,1.892),S(0,6.147,.29,.685),a instanceof z&&a.tierSince(ee,0),c(0,4.575,-.49,5.689,1.148,.53,Ei);for(let e of Di){c(0,4.58+e*.551,-.194,5.445,.104,.207,xi),c(e*2.719,4.58,-.263,.818,.818,.248,Si,Oi/4),c(e*2.713,4.58,-.138,.681,.681,.084,wi,Oi/4),d(e*2.794,4.58,-.08,.193,.137,xi),c(e*2.538,2.013,-1.208,.354,4.057,.888,q),u(e*2.528,3.411,e*1.797,4.066,-.833,.203,Ci);for(let t=0;t<4;t++)l(e*(.609+t*1.22),.284,-9.449,1.217,.59,.437,t);c(e*2.367,2.755,-9.442,.346,5.3,.288,Ci)}for(let e=0;e<20;e++)c(0,.018,-.956-e*.429,9.584,.074,.427,e%2?8606267:9855041,0,p.box,0,R.planks,0);c(0,.068,-4.29,2.887,.024,7.512,Ti,0,p.box,0,R.cloth,0);for(let e of Di){for(let t of[1.263,1.395])c(e*t,.085,-4.29,t>1.3?.077:.026,.014,7.502,xi);for(let t of[-.686,-7.866])c(e*.637,.085,t,1.279,.012,.044,xi)}for(let e of[-2.64,-5.668]){let t=a.vertexCount;S(0,0,0,.519),f(a,t,new be().makeRotationX(-Oi/2).setPosition(0,.1,e))}for(let e=-2;e<=2;e++)l(e*.952,-.062,-.347,.947,.183,.652,8+e);for(let e of Di){for(let t=0;t<3;t++)l(e*(2.556+t*.837),.319,-9.032,.824,.544,.365,t);for(let t of[.724,4.792])c(e*3.399,t,-9.065,2.683,.219,.334,q)}y(0,2.997,-8.965,1.959,.392);for(let e of Di)c(e*1.963,1.218,-8.996,.395,2.581,.51,q);c(0,2.379,-9.068,3.543,4.626,.173,5318714,0,p.box,0,R.cloth,0);let A=a.vertexCount;if(b(),T(A,0,0,-8.61),a instanceof z&&(a.tierSince(A,0),a.occlude(!0)),T(o,n.x,r.y0,n.z,n.yaw),a instanceof z){let t=a.mesh();t.name=`Ironwild Hall`,t.geometry.userData.lowDetailScale=.235,e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}}function Mi(e,t,r=!1){let a=new ne(2.32,1.29,14,6),o=a.attributes.position,s=a.attributes.uv;for(let e=0;e<o.count;e++){let t=s.getX(e),n=s.getY(e),i=t**6,a=r?(.44-Math.abs(n-.5))*.86*i:.051*i*Math.sin(n*11),c=r?.7-.43*t:.94+.06*Math.cos(4*t);o.setXYZ(e,2.32*t-a,(n-.5)*1.29*c-.138*t,.116*Math.sin(7*t)*t)}a.computeVertexNormals(),a.computeBoundingSphere(),a.boundingSphere.radius+=.58;let c=new ke({color:e,side:2,flatShading:!0}),l=u?Me(t):t,d=ye.x,f=M(d.mul(3.72).sub(xe.mul(3.37)).add(l).add(ye.y.mul(.39))),p=M(d.mul(6.87).sub(xe.mul(4.31)).add(l)),m=f.mul(.14).add(p.mul(.041)).mul(d).mul(i.wind.clamp(.6,1.43)).mul(i.windOn),h=ye.add(fe(0,m.mul(.292),m));c.positionNode=u?n(h,d.mul(.16),l):h;let g=new he(a,c);return g.receiveShadow=!0,g}var{oak:Ni,heart:Pi,ink:Fi,iron:Ii,brass:Li,gold:Ri,red:zi,steel:Bi}=Xt,Vi=[-1,1],Hi=Math.PI,Ui=[0x99243b,6304385,2381174,0xd49749,2520417,9909608,0xffdeaf];function Wi(e,t,n,r,i,a,o){let s=r+a*.5;I(e,`z`,t,n,r,[[-a*.5,i*.93],[-a*.41,i],[a*.425,i*1.04],[a*.5,i*.95]],12,o);let c=(e,r)=>{let a=e*Hi/6,o=i*(.93-e*.027-r);return[t+Math.sin(a)*o,n+Math.cos(a)*o,s+.004]};for(let t=0;t<30;t++){let n=c(t,0),r=c(t,.094),i=c(t+1,0),a=c(t+1,.094);l(e,n,r,i,m(o,.39)),l(e,i,r,a,m(o,.39))}for(let o of Vi)I(e,`z`,t,n,r+o*a*.227,[[-i*.14,i*1.037],[i*.14,i*1.054]],12,o>0?Ri:Pi)}function Gi(e,t){let{b:n,disc:r,rod:i}=t;function a(t,n,a){for(let r of Vi){let o=e=>[t+r*.201+.094*Math.cos(e*Hi/6),n+.13+.094*Math.sin(e*Hi/6)];for(let e=0;e<12;e++){let[t,n]=o(e),[r,s]=o(e+1);i(t,n,r,s,a,.056,Ri)}i(t+.153*r,n+.069,t-.191*r,n-.084,a+r*.014,.058,Li);let s=[t-.573*r,n-.198,a],c=[t,n-.025,a+.016],u=[t-.248*r,n-.147,a+.044];l(e,c,u,s,Ri),l(e,c,s,u,Ri)}r(t,n,a+.037,.093,.046,Ri)}function s(t,a,s,l){I(e,`y`,t,a,s,[[0,.327],[.079,.336],[.12,.221],[.161,.124],[.212,.079],[1.48,.061],[1.55,.107],[1.637,.089]],10,Ni);let u=(e,n,r)=>c(`y`,[t,a+e,s],n,r,10);o(e,[u(.278,.35,.246),u(.62,.272,.195),u(.818,.219,.155),u(1.166,.325,.214),u(1.307,.364,.194),u(1.414,.176,.134)],l,{capStart:!0,capEnd:!0}),o(e,[u(.277,.357,.25),u(.324,.35,.25)],Ri),I(e,`y`,t,a+.788,s,[[-.06,.242,.181],[.059,.242,.18]],10,4532263),I(e,`y`,t,a+1.424,s,[[-.045,.17],[.071,.137],[.09,.144]],10,Li),n(t,a+.793,s+.188,.149,.114,.045,Ri),n(t,a+.782,s+.218,.083,.055,.021,Pi);for(let e of Vi){let r=t+e*.367;n(r,a+1.07,s,.229,.497,.273,l,e*.214,p.cyl,0,R.cloth),n(r+.048*e,a+.858,s,.234,.079,.279,Ri,e*.214,p.cyl),n(r-.039*e,a+1.28,s,.307,.113,.329,Li,-e*.242,p.cyl),i(t+e*.166,a+1.397,t,a+1.14,s+.208,.055,0xffdeb0),i(t+e*.083,a+.298,t,a+.722,s+.216,.034,Ri)}for(let e=0;e<3;e++)r(t,a+.912+.104*e,s+.211,.046,.039,Ri)}function u(e,t,r,i){n(e,t,r,.716,.123,.528,i,0,L(i),0,R.cloth),n(e-.21,t,r,.053,.131,.534,Ri)}return{uniform:s,folded:u,shears:a}}function Ki(e){let{b:t,disc:n,rod:r}=Zt(()=>e),i=2695214;t(.855,1.009,-.084,.947,.096,.401,i,0,F(0,2,!0,!0)),t(.864,1.061,-.088,.884,.02,.356,Li),I(e,`y`,1.125,1.07,-.115,[[0,.157],[.061,.167],[.104,.112],[.304,.084],[.408,.127],[.467,.108]],10,i),I(e,`x`,.827,1.494,-.115,[[-.385,.099],[-.303,.129],[-.223,.086],[.13,.077],[.278,.117],[.401,.113]],10,i),I(e,`y`,.515,1.424,-.115,[[-.155,.064],[-.094,.091],[.097,.116],[.166,.08]],10,Ii);for(let e of[.518,1.127])n(e,1.493,.006,.11,.051,Ri),n(e,1.492,.041,.048,.032,Fi),t(e,1.268,-.115,e<1?.122:.208,.038,e<1?.122:.206,Li,0,p.cyl);I(e,`x`,1.298,1.474,-.115,[[-.089,.077],[-.05,.191],[.023,.191],[.044,.171]],12,Li),t(1.348,1.474,-.115,.297,.035,.297,Fi,Hi/2,p.cyl),t(.512,1.184,-.115,.021,.198,.021,Bi),t(.506,1.084,-.115,.1,.021,.128,Bi),t(.938,1.648,-.115,.093,.151,.093,zi,0,p.cyl);for(let e of[1.574,1.729])t(.938,e,-.115,.127,.027,.127,Ri,0,p.cyl);r(.942,1.707,.517,1.583,-.109,.01,0xf5d599),r(.676,1.501,.948,1.501,-.034,.013,Ri)}var[qi,Ji,Yi]=r.timber,Xi=r.gold[1],Zi=0xad2630,Qi=0xffe4ad,$i=6779779,ea=[-1,1];function ta(e,t,n,r,i){let a=i?Zi:$i,s=-.238,c=(t,n,i)=>Zr(e,r+t,n,s+i),u=(e,t,n)=>{let r=[];for(let i=0;i<8;i++)r.push(c(t*Math.sin(i*Math.PI/4),e,n*Math.cos(i*Math.PI/4)));return r};e.cyl(r,.91,s,.199,.066,qi,!1),e.cyl(r,.967,s,.045,.668,Yi,!1),o(t,[u(1.061,.243,.183),u(1.398,.158,.114),u(1.738,.276,.16),u(1.843,.096,.103)],a,{capStart:!0,capEnd:!0}),o(t,[u(1.064,.252,.19),u(1.101,.242,.181)],Xi),o(t,[u(1.365,.183,.139),u(1.438,.182,.14)],qi),e.box(r,1.355,-.093,.107,.093,.035,Xi,!1),e.cyl(r,1.8,s,.089,.143,Qi,!1),e.cyl(r,1.929,s,.052,.06,Xi,!1);for(let o of ea){let s=.236*o;i&&t.prim(p.cyl,...c(.297*o,1.527,0),.142,.415,.164,Zi,0,n,.174*o),t.prim(p.ico,...c(s,1.702,0),.241,.198,.293,a,0,n,o*.21),t.prim(p.cyl,...c(.263*o,1.66,0),.215,.042,.284,Xi,0,n,.204*o),i&&t.prim(p.cyl,...c(.331*o,1.329,0),.158,.072,.169,Xi,0,n,.174*o),e.beam(r+s*.64,1.805,r,1.565,-.07899999999999999,.033,Xi)}l(t,c(0,1.584,.146),c(.123,1.8,.146),c(-.123,1.8,.146),Qi)}var{oak:na,heart:ra,iron:ia,brass:aa,gold:oa,red:sa,dark:ca,lit:la}=Xt,ua=2316103,da=0xe3b286,fa=Math.PI,pa=[-1,1];function ma(e,t){let n=Ve(`market`),r=e.frame(n.x,n.z,n.yaw),i=-Ue.stalls,a=(t,i,a,o,s,c,l=1)=>e.col.addBox(...r.w(t,i),a/2,o/2,n.yaw,r.y0+s,r.y0+s+c,l);e.paths.push([...r.w(0,i),3.5,5.05]),a(-2.392,i,3.44,1.21,-.246,1.139),a(2.392,i,3.162,1.16,0,.843),a(.49,-5.25,9.48,4.2,3.94,3.2),a(.49,-7.21,9.47,.24,0,3.74);for(let e of pa){a(e*2.199,-2.596,.178,.178,0,3.86,0),a(.49+e*4.66,-5.25,.2,4.08,0,3.71);let t=2.392+e*(2.0115-.149);a(t,i+.488,.12,.131,0,2.472),a(t,i-1.16,.123,.144,0,3.099);for(let t of pa)a(e*2.44+t*.614,-6.127,1.178,.834,-.128,.889)}if(!h.geometryEnabled)return;t(r,`Quartermaster`,0,3.109,-1.154,3.823);let o=e.miniature?e.acc(n.x,n.z):new QuarterSix.QuartermasterHall,s=o.vertexCount,c=Zt(()=>o),{b:l,rod:u,disc:d,beam:m,roof:g,stone:_,casement:v,windowBay:y,garden:b,hangingLamp:x}=c,{barrel:C,crate:w}=vn(o,c),{folded:T}=Gi(o,c),{chest:E,sack:D,bedroll:O,pack:k,rope:ee,flask:A,ledger:te,scrolls:ne,counter:re}=er(o,c);function j(e,t,n,r,i=0,a=1,s=1,c=1){f(o,e,new be().makeRotationY(i).scale(new Ae(a,s,c)).setPosition(t,n,r))}let ie=(e,t,n,r,i,a)=>l(e,t,n,r,i,a,da,0,p.box,0,R.plaster);ie(.49,1.881,-7.21,9.47,3.735,.237),ie(.069,5.058,-5.191,9.594,2.633,4.196),l(.244,3.711,-4.841,9.96,.249,4.998,ra,0,p.box,0,R.plain,0);for(let e of pa){let t=.49+e*4.66;ie(t,1.898,-5.25,.218,3.76,4.098);for(let n of[-3.27,-5.252,-7.214])m(t,1.988,n,.187,3.841,.196),_(t,.353,n,.532,.746,.613,Math.round(n*3)),m(.07+e*4.779,5.119,n,.166,2.546,.213);for(let t of[.813,3.664,6.198])l(.197+e*(t<2?4.608:4.728),t,-5.243,.559,.235,4.577,ra),l(.211,t,-7.36,9.776,.267,.311,ra);for(let n of[-4.247,-6.246]){_(t,.324,n,.417,.706,1.509,Math.round(n*8));for(let r of[1.976,5.049]){let i=o.vertexCount;y(0,0,0),j(i,r<3?t+e*.134:.069+e*4.899,r,n,e*fa/2)}}for(let t=0;t<5;t++)_(.49+e*(.47+t*.932),.35,-7.337,.938,.749,.448,t+7);for(let t of[1.981,5.05]){let n=o.vertexCount;y(0,0,0),j(n,.21+e*2.74,t,-7.491,fa),u(.21+e*.08,t-1.089,.21+e*1.742,t+1.049,-7.542,.174,ra);for(let n of[1.823,4.462])l(.21+e*n,t,-7.414,.212,2.912,.326,ra)}let n=o.vertexCount;l(0,7.094,0,5.372,1.629,.271,da,0,p.prism,0,R.plaster),l(0,7.112,.114,.213,1.821,.211,ra);for(let e of pa)u(e*.192,7.665,e*2.273,6.362,.159,.17,ra);l(0,6.329,.173,5.522,.186,.21,ra),j(n,.069+e*4.734,0,-5.263,e*fa/2)}let ae=o.vertexCount;l(0,7.094,.069,5.372,1.629,9.4,da,0,p.prism,0,R.plaster,0),g(2.862,7.963,.58,5.237,-5.237,5,20,`store`),j(ae,0,0,-5.263,fa/2);for(let e of pa){let t=e*2.183;ie(t,7.096,-3.363,1.807,1.475,2.293),l(t,8.095,-3.36,2.027,.962,2.378,da,0,p.prism,0,R.plaster);let n=o.vertexCount;g(1.217,0,.878,.13,-2.651,3,9,`dormer`),j(n,t,8.576,-2.134,0,1,.814,1),l(t,8.666,-1.761,.473,.568,.496,oa,0,P.socket);let r=o.vertexCount;v(.713,.814,!1),j(r,t,7.136,-2.118);for(let e of pa)l(t+e*.853,7.116,-2.116,.205,1.438,.232,ra),l(t+e*.786,6.439,-2.113,.34,.473,.492,ia,0,F(1,0,!0,!0)),d(t+e*.786,6.439,-1.831,.093,.093,oa)}for(let e of[-1,0,1]){let t=o.vertexCount;v(1.604,1.409,!0,e===0),j(t,e*3.118,5.102,-2.991)}for(let e of pa){for(let t of[1.564,4.623])l(e*t,5.072,-2.933,.261,2.631,.338,ra,0,F(1,e)),l(e*t,6.047,-2.949,.33,.159,.403,aa);for(let t of pa)u(e*1.564,4.267,e*1.564+t*.72,6.129,-2.861,.164,na);u(e*4.612,4.792,e*4.038,6.008,-2.859,.16,ra)}m(0,6.298,-2.433,10.257,.262,.477);for(let e of[-4.849,-3.041,-1.346,1.346,3.041,4.849])l(e,6.297,-2.35,.362,.529,.747,ia,0,F(1,0,!0,!0)),d(e,6.289,-1.943,.114,.109,oa);for(let e=0;e<6;e++)l(0,3.891,-3.308+e*.251,9.792,.173,.246,na);m(0,3.789,-1.903,10.023,.277,.395),l(0,4.562,-1.91,9.742,.138,.189,na);for(let e=-2;e<=2;e++){let t=e*2.332;l(t,4.216,-1.905,.192,.929,.22,ra,0,F(1,e)),l(t,4.606,-1.904,.233,.149,.258,e%2?ia:aa),l(t,3.789,-1.809,.44,.438,.443,ia,0,F(1,0,!0,!0)),d(t,3.789,-1.566,.104,.094,oa),l(t,3.474,-2.502,.223,.178,1.59,na,0,p.box,-.436),e!==2&&(u(t+.1,3.924,t+2.246,4.533,-1.913,.126,ra),l(t+1.168,4.224,-1.748,2.248,.161,.149,1274713,-.277,F(0,3),0,R.plain),d(t+1.164,4.232,-1.66,.079,.057,oa))}for(let t of pa){b(4.771*t,3.817,-1.861,1.436,7,!0),l(t*4.669,4.553,-2.543,.146,.142,1.34,na);for(let e of[2.199,4.839]){let n=e<3?-2.596:-3.276;m(e*t,2.063,n,.295,3.593,.363);for(let r=0;r<2;r++)_(e*t,.156+.323*r,n,.791-r*.111,.355,.802-.086*r,r+3);for(let r of[.705,3.398])l(e*t,r,n,.58,.187,.683,aa,0,F(1,1,!0,!0)),d(t*e,r,n+.381,.094,.059,ia);l(e*t,3.699,-2.602,.291,.292,1.67,ra)}let n=2.392+t*(2.0115-.149);for(let e of[i+.488,i-1.16]){l(n,1.271,e,.12,2.542,.131,ra);for(let t of[.16,2.379])l(n,t,e,.158,.102,.173,aa)}let a=o.vertexCount;on(o,c,9,t<0?2322522:0xa8213d),j(a,t*2.591,-.188,-3.473,0,.722,.957,1.161),x(t*2.243,2.272,-1.946);let[s,u]=r.w(t*2.243,-1.946);e.world.pendants.push({x:s,y:r.y0+2.272,z:u,fire:!1})}let oe=o.vertexCount;g(2.582,0,.532,0,-2.379,4,7,`awning`),j(oe,0,4.183,-1.645,0,1,.735,1),l(0,3.656,-1.504,5.01,1.054,.299,ca,0,p.prism),l(0,4.186,-1.207,.348,.411,.357,aa,0,P.socket),l(0,3.106,-1.368,4.128,.833,.318,ra,0,F(0,4));for(let e of pa){l(0,3.108+e*.389,-1.061,3.948,.072,.106,aa),l(e*1.964,3.106,-1.083,.119,.737,.114,oa);for(let t of[2.788,3.424])l(e*1.934,t,-1.042,.201,.184,.108,aa,0,F(0,0,!0,!0)),d(e*1.934,t,-.963,.083,.06,ia);u(0,4.235,e*2.604,3.225,-1.245,.057,oa)}for(let e of pa)u(0,3.967,e*.216,3.863,-1.276,.038,oa),u(e*.216,3.863,0,3.758,-1.276,.038,oa),u(e*.216,3.863,e*.216,3.654,-1.276,.038,oa),u(e*.216,3.654,0,3.543,-1.276,.038,oa);u(0,3.758,0,3.543,-1.276,.038,oa),l(0,1.416,-7.017,2.051,2.848,.16,ra),l(0,2.827,-6.988,2.286,.201,.321,na);for(let e of pa){let t=e*.449;l(t,1.337,-6.878,.871,2.602,.128,ua,0,F(1,e)),l(t,.558,-6.786,.699,.867,.072,1983287),l(t,1.841,-6.795,.626,1.092,.059,la),l(t,1.841,-6.737,.058,1.106,.062,ra),l(t,1.841,-6.733,.618,.063,.064,ra),l(e*.139,1.086,-6.705,.087,.241,.102,aa),m(e*1.028,1.484,-6.982,.158,2.916,.205);for(let t of[-5.205,-6.773])m(e*4.018,1.761,t,.164,3.525,.198),u(e*4.018,2.809,e*3.224,3.593,t,.164,ra),e===1&&l(0,3.546,t,8.236,.207,.214,na);for(let t of[.836,1.803,2.778])l(e*2.452,t,-6.332,2.582,.135,.993,na,0,F(0,5));for(let t of pa)l(e*2.456+t*1.211,1.48,-6.273,.151,2.971,.781,ra);w(e*1.918,.012,-6.148),w(e*2.986,.012,-6.148),l(e*2.429,1.31,-6.91,2.351,2.558,.162,ra);for(let t of pa){l(e*2.372+.562*t,2.336,-6.772,.849,.697,.063,0xe7bd84,t*.056),d(e*2.372+.562*t,2.604,-6.72,.073,.062,sa);for(let n=0;n<4;n++)l(e*2.372+.562*t,2.432-n*.086,-6.727,.443+.1*Math.sin(n),.021,.021,ra)}for(let t=0;t<3;t++)l(e*(1.653+.753*t),.651,-5.703,.681,.266,.084,na);x(e*1.289,2.791,-5.365),C(e*3.868,-5.311,.334,.902);for(let t of[.362,1.306])l(e*2.428,t,-4.925,3.17,.114,.486,na);for(let t of pa)l(e*2.392+t*1.633,1.418,-4.982,.131,2.861,.178,ra);x(e*3.797,1.978,-3.63)}E(-2.693,.912,-6.176,!0),te(1.841,.911,-6.059),ne(2.811,.917,-6.141),k(3.082,1.374,-4.931),O(-2.936,1.371,-4.912,8859978),A(-3.593,1.372,-4.832);for(let e=0;e<3;e++)T(-1.747,1.439+.123*e,-4.866,[ua,sa,4216185][e]);re(-2.392,i,!1),E(-2.983,.012,-2.861),D(-2.847,1.018,-3.828),k(-1.563,1.017,-4.119),O(-3.591,1.009,-4.047,3426678),O(-3.571,1.334,-4.047,9843261),A(-2.272,1.012,-3.877);for(let e=0;e<3;e++)l(-2.795+.334*e,1.155,-4.392,.256,.279,.256,e===1?sa:ua,0,p.cyl);C(-4.492,-3.802,.399,.929),re(2.392,i,!0);let se=o.vertexCount;ta({...r,y0:0,w:(e,t)=>[e,t],box:(e,t,n,r,i,a,o)=>l(e,t+i/2,n,r,i,a,o),cyl:(e,t,n,r,i,a)=>l(e,t+i/2,n,r*2,i,r*2,a,0,p.cyl),beam:(e,t,n,r,i,a,o)=>u(e,t,n,r,i,a,o)},o,0,0,!1),l(0,1.508,-.061,.091,.103,.041,oa,.786,P.socket),j(se,1.353,-.035,i,0,1.136,1.15,1.136),te(2.123,1.013,-3.723),ne(3.158,1.021,-3.984),ee(3.502,1.963,-4.175),an(o,c,2.653,.985,-3.157,.59),E(4.826,0,-4.642),w(4.863,.786,-4.669);for(let e=0;e<15;e++)for(let t=-5;t<=5;t++){let n=S(e,t,87),r=(t+e%2*.463)*.851+.186,i=1.212-e*.563;e<2&&Math.abs(r)>3.33&&n<.58||l(r,-.024,i,.839,.087+.017*n,.548,n>.5?9732475:7826805,0,L(e+3*t,!1,!0),0,R.stone,1)}for(let e of pa)for(let t=0;t<11;t++){let n=S(t,e,6),r=e*(4.356+.827*n),i=-3.11+.764*Math.cos(3*t);_(r,.024,i,.144+.19*n,.139,.17,t);for(let e of pa)l(r+e*.066,.096,i+.072,.091,.217+.176*n,.096,e>0?7968819:5272360,e*.483,p.cone4,0,R.plain,2)}if(o instanceof QuarterSix.QuartermasterHall&&o.shadeShop(i),j(s,n.x,r.y0,n.z,n.yaw),o instanceof z){let t=o.mesh();QuarterSix.quartermasterWash(t,n,r.y0,i);t.name=`Ironwild Quartermaster`,e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}}var{oak:ha,heart:J,iron:ga,brass:_a,gold:va,red:ya,dark:ba,lit:xa}=Xt,Sa=2315346,Ca=0xf5c99b,wa=8856630,Ta=Math.PI,Ea=[-1,1];function Da(e,t){let n=Ve(`tailor`),r=e.frame(n.x,n.z,n.yaw),i=(t,i,a,o,s,c=0,l=1)=>e.col.addBox(...r.w(t,i),a/2,o/2,n.yaw,r.y0+c,r.y0+s,l);e.paths.push([...r.w(0,-Ue.stalls),3.5,5.05]),i(-.49,-5.25,9.47,4.2,8.42,3.72),i(-.49,-7.21,9.47,.24,3.74),i(0,-2.393,3.36,1.534,.21,-.08,0),i(-.49,-5.09,9.47,3.86,.21,-.09,0);for(let e=0;e<2;e++)i(0,-1.391+.47*e,3.38,.47,.21-.105*e,-.08,0);for(let e of Ea)i(-.49+e*4.66,-5.25,.23,4.08,3.74),i(1.591*e,-1.379,.357,.749,.398),i(e*1.91,-2.27,.38,.48,3.54),i(e*4.82,-1.99,.38,.45,3.65),i(e*3.39,-5.97,2.52,1.41,1.53),i(e*3.49,-3.76,2.38,.65,2.83);if(i(-3.47,-1.73,2.52,1.07,1.04),!h.geometryEnabled)return;t(r,`Tailor`,0,3.228,-.19,2.986);let a=e.miniature?e.acc(n.x,n.z):new TailorSix.TailorHall,o=a.vertexCount,s=Zt(()=>a),{b:c,rod:l,disc:u,beam:d,roof:m,stone:g,windowBay:_,casement:v,garden:y,hangingLamp:b}=s,{barrel:x,crate:C}=vn(a,s),{shears:w,uniform:T,folded:E}=Gi(a,s);function D(e,t,n,r,i=0,o=1,s=1,c=1){f(a,e,new be().makeRotationY(i).scale(new Ae(o,s,c)).setPosition(t,n,r))}let O=(e,t,n,r,i,a)=>c(e,t,n,r,i,a,Ca,0,p.box,0,R.plaster);function k(t,n,i){b(t,n,i);let[a,o]=r.w(t,i);e.world.pendants.push({x:a,y:r.y0+n,z:o,fire:!1})}O(-.49,2.013,-7.219,9.47,3.719,.244),c(-.49,3.738,-5.196,9.684,.244,4.389,J),O(-.39,5.234,-5.224,9.416,2.862,4.118);for(let e of Ea){let t=-.49+e*4.66;O(t,1.96,-5.25,.204,3.61,4.058);for(let e of[.92,3.83,6.568])c(t,e,-5.25,.457,.298,4.522,J),c(-.49,e,-7.38,9.55,.286,.34,J);for(let e of[-3.24,-5.24,-7.21])d(t,3.611,e,.206,6.114,.253),g(t,.427,e,.651,.862,.633,Math.round(e*19));for(let n of[-4.23,-6.28]){for(let r of[2.155,5.147]){let i=a.vertexCount;_(0,0,0),D(i,t+e*.172,r,n,e*Ta/2)}g(t,.381,n,.432,.761,1.487,Math.round(n*14))}for(let t=0;t<5;t++){let n=-.49+e*(.445+t*.938);g(n,.371,-7.32,.951,.764,.522,t+7),t%2==0&&c(n,3.731,-7.415,.238,5.788,.331,J)}for(let t of[2.116,5.161]){let n=a.vertexCount;_(0,0,0),D(n,-.49+e*2.791,t,-7.513,Ta)}l(-.49+e*.43,4.014,-.49+e*2.201,6.383,-7.548,.202,ha);let n=a.vertexCount;c(0,7.602,0,5.913,2.142,.326,Ca,0,p.prism,0,R.plaster),c(0,7.53,0,.253,2.211,.52,J);for(let e of Ea)l(e*.216,8.318,e*2.261,6.669,.191,.161,J);c(0,6.565,.153,5.721,.19,.281,J),D(n,t,0,-5.91,e*Ta/2)}let ee=a.vertexCount;c(0,7.595,0,5.909,2.148,9.32,Ca,0,p.prism,0,R.plaster,0),m(2.981,8.702,.704,5.267,-5.267,5,9,`cross`),D(ee,-.399,0,-5.91,Ta/2),c(0,7.681,-3.934,7.162,2.337,3.09,Ca,0,p.prism,0,R.plaster),m(3.684,8.999,.646,-1.951,-5.281,6,7,`gable`);for(let e of Ea)l(0,9.121,e*3.71,6.722,-1.53,.064,_a),c(4.012*e,6.472,-3.059,.287,.706,.478,J,0,F(1,e)),c(4.012*e,6.25,-3.059,.314,.133,.499,_a);for(let e of[3.893,6.557])d(-.347,e,-2.991,9.672,.23,.384);for(let e of[-4.893,-3.579,-.116,1.068,3.335,4.113])c(e,5.214,-3.025,.221,2.718,.343,J);for(let e of Ea)c(e*1.491,7.27,-2.362,.196,1.358,.234,J),l(e*.711,7.994,e*2.909,6.654,-2.286,.202,J),l(e*3.388,6.481,e*4.046,5.688,-2.873,.194,ha),c(e*1.713,6.562,-2.351,.401,.279,.118,ga),u(e*1.713,6.562,-2.267,.101,.073,_a);c(0,6.578,-2.313,6.869,.233,.414,J);let A=a.vertexCount;v(.632,.793,!1),D(A,0,7.596,-2.317),an(a,s,0,6.986,-1.932,.756);let te=a.vertexCount;v(1.282,1.297),D(te,2.011,5.314,-2.984);for(let e of Ea){let t=2.011+e*1.006;c(t,5.302,-2.948,.366,1.48,.214,Sa,0,F(1,e));for(let n of[4.881,5.752])c(t,n,-2.804,.408,.123,.094,ga),u(t+e*.125,n,-2.744,.054,.062,_a)}let ne=-2.092;for(let e of[-1,0,1]){let t=a.vertexCount;v(e?.939:1.628,1.471),c(0,-.991,.041,e?1.318:2.015,.219,.525,Sa,0,F(0,4)),c(0,.979,.041,e?1.369:2.164,.174,.657,wa,0,L(3,!0),.124,R.roof),D(t,ne+e*1.245,5.492,e?-2.438:-1.931,e*1.026)}for(let e of Ea)c(ne+e*.697,4.207,-2.552,.174,.233,1.535,J,0,p.box,-.537),c(ne+e*.886,4.421,-1.806,.101,.201,.207,_a);c(ne,6.481,-2.456,2.59,.179,1.419,wa,0,L(7,!0),.121,R.roof);for(let e=0;e<9;e++)g(-4.652,6.687+.342*e,-5.182,.811,.37,.792,e+5);g(-4.652,9.657,-5.182,1.016,.286,1.052,4),c(-4.652,9.859,-5.182,.724,.195,.751,_a);for(let e of Ea){for(let t of[1.91,4.82]){let n=a.vertexCount;d(e*t,2.214,-1.97,.291,3.404,.32),g(e*t,.226,-1.97,.776,.49,.877,4),g(e*t,.594,-1.97,.685,.343,.769,8);for(let n of[.813,2.623,3.602])c(e*t,n,-1.97,.575,.198,.623,_a,0,F(1,0,!0,!0)),u(e*t,n,-1.649,.098,.061,ga);c(e*t,3.653,-2.557,.327,.322,1.934,J),t<2&&D(n,0,0,-.3)}l(e*4.817,2.842,e*3.952,3.67,-1.996,.226,J),d(3.361*e,3.68,-1.971,3.312,.216,.359);let t=a.vertexCount;on(a,s,7),D(t,3.349*e,-.016,-2.004,0,.536,1,1.036),y(e*3.901,3.984,-1.958,1.957,8,!0),an(a,s,4.883*e,2.544,-1.546,.546),c(1.829*e,2.974,-1.542,.129,.118,1.587,ga),k(e*1.829,2.446,-.814);for(let t=0;t<5;t++)c(e*(1.772+.722*t),3.924,-2.642,.736,.191,1.494,t%2?Sa:3622755,0,L(8+t,!0),.208,R.roof)}m(2.363,4.592,.551,-.544,-3.378,4,11,`awning`),c(0,3.911,-.372,4.48,1.267,.211,ba,0,p.prism);for(let e of Ea)l(0,4.647,e*2.427,3.312,-.119,.056,va),c(e*1.154,4.096,-.191,.18,.147,.342,_a,-e*.506),u(e*1.154,4.095,-.011,.074,.055,va);c(0,4.595,-.141,.376,.507,.394,va,0,P.socket),c(0,3.205,-.382,3.733,.788,.283,J,0,F(0,2));for(let e of Ea){c(0,3.224+e*.311,-.099,3.127,.071,.092,_a),c(e*1.548,3.224,-.135,.134,.563,.147,va);for(let t of[2.987,3.452])c(e*1.498,t,-.069,.227,.152,.081,_a),u(e*1.491,t,-.013,.074,.057,ga)}w(0,3.861,-.127);for(let e=0;e<2;e++){let t=4+e,n=(3.359+e*.14)/t;for(let r=0;r<t;r++)c((r+.5-t*.5)*n,.11-e*.105,-1.391+.47*e,n-.011,.2,.491,r%3?0xa69186:8485254,0,L(r+e*7,!1,!0),0,R.stone,0)}for(let e=0;e<3;e++)for(let t=-1;t<=1;t++)c(t*1.113,.106,-1.882-e*.511,1.109,.208,.507,9993842,0,L(e*3+t,!1,!0),0,R.stone);for(let e=0;e<8;e++)for(let t=-5;t<5;t++)c(-.49+(t+.5)*.939,.122,-3.417-e*.483,.928,.174,.477,t%3?9930107:8747129,0,L(e+t,!1,!0),0,R.stone);for(let e=0;e<4;e++)for(let t=-2;t<=2;t++){let n=S(e,t,73);c((t+e%2*.226)*.698,.004,-.457+e*.457,.682,.064+.022*n,.443,n>.5?9667448:7629168,0,L(e+3*t,!1,!0),0,R.stone,1)}c(0,.222,-4.943,1.604,.024,3.481,ya);for(let e of Ea)c(e*.73,.239,-4.943,.042,.012,3.434,va),c(0,.239,-4.943+e*1.654,1.495,.012,.047,va);for(let e of Ea)c(1.591*e,.182,-1.379,.357,.432,.749,8681337,0,L(7+e),0,R.stone),c(1.591*e,.073,-.877,.357,.279,.52,0xa28c7e,0,L(3+e),0,R.stone);let re=a.vertexCount;Re(a,0,0,0,0,.811,ya);for(let e=re;e<a.vertexCount;e++)a.pos[e*3+2]=e<re+p.box.attributes.position.count?-.062:a.pos[e*3+2]*.625;f(a,re,new be().makeRotationX(-Ta/2).setPosition(0,.247,-4.961)),c(0,3.539,-4.611,4.928,.208,.276,J),b(0,2.976,-4.611),c(0,3.207,-6.909,2.562,.219,.32,ha),c(0,1.648,-7.007,2.276,2.979,.18,ba);for(let e of Ea){let t=e*.488;c(t,1.607,-6.883,.931,2.744,.156,wa,0,F(1,7)),c(t,.856,-6.795,.736,.985,.09,ya),c(t,2.163,-6.782,.684,1.172,.067,xa),c(t,2.163,-6.707,.063,1.251,.07,J);for(let e of[1.949,2.389])c(t,e,-6.702,.702,.061,.061,J);c(t,1.493,-6.699,.903,.105,.121,J),c(e*.183,1.204,-6.659,.084,.399,.099,va,0,p.cyl);for(let t of[1.072,1.365])u(e*.183,t,-6.71,.143,.16,_a);d(e*1.106,1.721,-6.901,.183,3.12,.21),an(a,s,e*1.678,3.074,-6.824,.746),c(e*1.373,3.576,-5.15,.211,.228,3.948,J),b(e*1.372,2.998,-5.317),c(e*2.892,.596,-6.947,3.409,.844,.142,J,0,F(0,2));for(let t of[1.021,3.095])c(e*2.917,t,-6.879,3.515,.113,.158,ha);for(let t of Ea)c(e*3.248+t*.989,2.083,-6.822,.139,2.194,.264,J);c(e*3.26,2.868,-6.708,2.075,.083,.325,ha);for(let t=0;t<7;t++){let n=e*(2.524+.236*t);c(n,3.011,-6.644,.147,.235,.147,Ui[t],0,p.cyl,0,R.cloth);for(let e of[2.917,3.112])c(n,e,-6.644,.184,.031,.184,_a,0,p.cyl)}c(e*1.724,1.561,-6.759,.477,.624,.025,0xe0b784,.144*e),u(e*1.701,1.81,-6.718,.069,.054,ya),l(e*1.611,1.454,e*1.792,1.662,-6.729,.021,J);for(let t of[-4.226,-6.29]){let n=a.vertexCount;_(0,0,0),D(n,-.49+e*4.49,2.082,t,-e*Ta/2)}let n=a.vertexCount;v(1.386,1.199,!1),D(n,3.282*e,2.177,-3.392),c(e*3.235,1.419,-3.429,2.334,2.787,.217,J),c(e*3.274,3.139,-3.392,2.467,.203,.425,ha);for(let t=0;t<3;t++){let n=e*(2.569+t*.722);c(n,1.296,-3.126,.402,1.277+t*.135,.393,Ui[t+2],0,p.cyl,0,R.cloth),c(n,2.018+t*.069,-3.126,.098,.223,.098,ha,0,p.cyl6)}for(let t of[-5.51,-6.35])for(let n of Ea)c(e*3.145+n*.897,.677,t,.149,.898,.173,J);c(e*3.145,1.176,-5.912,2.171,.174,1.106,ha,0,F(0,6)),C(e*3.27,.214,-5.928);for(let t=0;t<4;t++)E(3.702*e,1.312+t*.113,-5.886,Ui[t]);for(let t=0;t<6;t++)c(e*(2.579+t*.294),2.224,-6.824,.253,1.165,.248,Ui[t],0,p.cyl,0,R.cloth);c(e*3.302,1.566,-6.823,2.063,.125,.448,J),x(e*5.193,-2.63,.37,.936);for(let t=0;t<8;t++){let n=S(t,e,26),r=e*(4.45+.92*n),i=-1.618+.609*Math.sin(t*4);g(r,.066,i,.204+n*.147,.164,.244,t+7);for(let e of Ea)c(r+e*.081,.18,i,.131,.241+n*.182,.106,e>0?9214774:5861675,-e*.396,p.cone4,0,R.plain,2)}}T(-2.616,1.262,-5.919,Sa);for(let e of Ea){c(2.629+e*.191,1.301,-5.803,.387,.063,.471,5254439,e*.101),c(2.629+e*.19,1.344,-5.803,.366,.051,.447,0xffdda1,e*.101);for(let t=0;t<5;t++)c(2.629+e*.19,1.372,-5.948+t*.063,.282,.009,.013,J,e*.101)}let j=-3.491;c(j,.526,-1.751,2.375,.862,.942,J,0,F(0,1)),c(j,.983,-1.751,2.513,.182,1.056,ha,0,F(0,6));for(let e=-1;e<=1;e++){let t=j+.736*e;c(t,.467,-1.237,.649,.589,.112,ha,0,F(1,e,!1,!0)),c(t,.451,-1.166,.527,.432,.053,J),u(t,.615,-1.122,.109,.069,va);for(let e of Ea)c(t+e*.344,.537,-1.167,.069,.908,.094,_a)}let ie=a.vertexCount;T(-2.788,1.066,-1.739,ya),a instanceof z&&a.weave(ie,-2.788,1.066);let ae=a.vertexCount;for(let e=0;e<3;e++){for(let t=0;t<2-e%2;t++)Wi(a,-4.134+t*.409+e%2*.204,1.261+.344*e,-1.752,.196,.969,Ui[(t+2*e)%5]);E(-3.351,1.122+.126*e,-1.896,Ui[5-e])}if(a instanceof z&&(a.weave(ae,-3.919,1.077),a.shadeShop()),D(o,n.x,r.y0,n.z,n.yaw),a instanceof z){let t=a.mesh();TailorSix.tailorWash(t,n,r.y0);t.name=`Ironwild Tailor`,e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(t.geometry)}}var Oa=[-1,1],[ka,Aa,ja]=r.timber,Ma=r.iron[1],Na=r.brass[2],Pa=r.canvas[1],Fa=r.lacquer[1],Ia=new oe(2.94,1.42,.32);function La(e,t,n,r,i,a){let[s,l]=e.w(n,i),u=e.y0+r,d=(e,t)=>c(`y`,[s,u+a*t,l],e*a,e*a,10);o(t,[d(.312,0),d(.365,.423),d(.343,.729),d(.302,.858)],e=>Math.round(Math.atan2(e.z-l,e.x-s)*5/Math.PI)&1?0xb56432:Aa,{capEnd:!0});for(let[e,n]of[[.343,.094],[.379,.416],[.338,.783]])o(t,[d(e,n),d(e,n+.049)],n>.5?5523769:Ma);t.prim(p.cyl,s,u+.853*a,l,.594*a,.023*a,.594*a,ja),t.prim(p.cyl,s+.127*a,u+.877*a,l,.108*a,.043*a,.108*a,ka)}function Ra(e,t,n,r,i){let a=(a,o,s,c,l,u,d)=>e.box(t+a*i,n+o*i,r+s*i,c*i,l*i,u*i,d,!1);a(0,0,0,.913,.774,.879,Aa);for(let o of Oa){for(let e=-2;e<=2;e++)a(e*.166,.048,o*.446,.152,.695,.043,e%2?0xa46133:9853230);for(let e of Oa)a(e*.432,0,o*.442,.109,.784,.111,ja);for(let e of[.012,.677])a(0,e,o*.476,.959,.086,.058,ja),a(.474*o,e,0,.053,.086,.9,ja);e.beam(t-.388*o*i,n+.112*i,t+.388*o*i,n+.682*i,r+o*.478*i,.085*i,ja)}}function za(e,t){function n(t,n){let r=(r,i)=>Zr(e,t,1.806+n*r,n*i);return[r(-.652,-1),...Array.from({length:11},(e,t)=>{let n=t*Math.PI/10;return r(Math.sin(n),-Math.cos(n))}),r(-.652,1)]}for(let e=0;e<4;e++){let i=(e-1.5)*.871;if(o(t,[n(i-.044,.935),n(i+.044,.935)],e%3?Aa:ja,{open:!0}),e===3)break;let a=[n(i,.92),n(i+.435,.872),n(i+.871,.92)];o(t,a,Pa,{open:!0});for(let e=1;e<a.length;e++){let n=a[e-1],i=a[e];for(let e=1;e<n.length;e++)s(t,n[e-1],i[e-1],i[e],n[e],r.canvas[0])}}for(let t of Oa){e.box(0,1.197,t*.921,2.714,.077,.081,ja,!1);for(let n of[-1.244,0,1.244])e.box(n,.99,t*.867,.091,.386,.095,Ma,!1)}e.box(0,1.9,.952,.969,.061,.066,Na,!1),e.banner(0,1.892,.966,.837,Fa)}function Ba(e,t,n){let[i,a,o]=r.slate;e.box(-.262,.768,-.183,1.922,1.802,1.053,i,!1),e.box(-.262,2.467,-.183,2.069,.145,1.164,o,!1),e.box(-.262,2.61,-.183,1.317,.339,.893,a,!1),e.box(-.262,2.913,-.183,.627,1.31,.632,i,!1);for(let t of[2.878,3.87,4.172])e.box(-.262,t,-.183,.769,.133,.766,t>3.9?o:Ma,!1);for(let t of Oa)for(let n=0;n<3;n++)e.box(-.262+t*.784,1.084+n*.211,.391,.307,.2,.321,n%2?a:o,!1);let s=1.711;for(let r=0;r<11;r++){let i=(r+.5)*Math.PI/11;t.prim(p.box,...Zr(e,-.262+.773*Math.cos(i),s+.773*Math.sin(i),.383),.321,.213,.375,r===5?ja:r%2?a:o,0,n,i)}let c=(t,n,r)=>Zr(e,t-.262,n,.351+r);for(let e=0;e<12;e++){let n=e=>c(.654*Math.cos(e*Math.PI/12),s+.654*Math.sin(e*Math.PI/12),0);l(t,c(0,s,0),n(e),n(e+1),0xf25714)}e.box(-.262,1.138,.346,1.291,.584,.014,0xff660b,!1),e.box(-.262,1.156,.564,1.661,.134,.531,Ma,!1);for(let e=-2;e<=2;e++){let r=1.998-.15*Math.abs(e);t.prim(p.cone,...c(e*.185,r-.332,.097),.367,.732,.133,Ia,0,n,.36*Math.cos(e*2)),t.prim(p.ico,...c(e*.209,1.395,.264),.32,.317,.279,e%2?Ma:i,0,e)}e.box(.968,.844,.009,.523,.651,1.309,ka,!1),e.box(.968,1.486,.009,.653,.091,1.421,ja,!1),e.box(.937,1.576,.19,.32,.242,.35,Ma,!1),e.box(.936,1.819,.19,.754,.169,.464,i,!1)}function Va(e,t,n,r){let i=e.frame(t,n,r),a=e.acc(t,n);for(let e of Oa){i.box(.047,.651,e*.77,2.844,.218,.116,Aa,!1);for(let t=0;t<3;t++)i.box(.033,.796+t*.146,e*.773,2.714,.124,.084,t%2?0x9f5429:ja,!1);let t=e*.97;i.box(t,.554,0,.151,.146,2.086,ka,!1),i.box(e*1.339,.781,0,.087,.437,1.477,Aa,!1);for(let n of Oa){i.box(e*1.24,.612,n*.79,.132,.711,.139,ka,!1);let o=.989*n,c=(e,n,r)=>Zr(i,t+n*Math.sin(e),.581+n*Math.cos(e),o+r);for(let e=0;e<14;e++){let t=e*Math.PI/7,n=(e+1)*Math.PI/7;for(let e of Oa){let r=e>0?n:t,i=e>0?t:n;s(a,c(r,.437,e*.071),c(r,.57,e*.071),c(i,.57,e*.071),c(i,.437,e*.071),Aa)}s(a,c(t,.57,-.071),c(t,.57,.071),c(n,.57,.071),c(n,.57,-.071),Ma),s(a,c(t,.437,.071),c(t,.437,-.071),c(n,.437,-.071),c(n,.437,.071),ka)}for(let e=0;e<5;e++){let n=e*Math.PI/5,r=.466*Math.sin(n),a=.466*Math.cos(n);i.beam(t-r,.581-a,t+r,.581+a,o,.067,ja)}a.prim(p.cyl,...Zr(i,t,.581,o),.285,.278,.285,ka,Math.PI/2,r),a.prim(p.cyl,...Zr(i,t,.581,o+n*.138),.161,.057,.161,Na,Math.PI/2,r)}}if(i.box(0,.565,0,2.68,.197,1.444,ka,!1),e.col.addBox(t,n,1.415,1.01,r,i.y0,i.y0+1.28,1),t>0){for(let e=0;e<3;e++)La(i,a,(e-1)*.827,.767,.192,.987);Ra(i,.488,.763,-.406,.639),za(i,a)}else Ba(i,a,r)}function Ha(e){let t=Ve(e),n=e===`tailor`?-1:1;return{x:t.x+n*Ue.stalls,z:t.z+2.392,yaw:t.yaw}}function Ua(e,t){Va(e,10.28,14.21,.396),Va(e,-11.706,11.576,-.212),Da(e,t),ma(e,t);let n=e.frame(-6.379,22.12,-.252);for(let e=-1;e<=1;e++)n.box(e*1.269,0,0,.185,.828,.154,Aa,!1),n.box(e*1.269,.769,0,.202,.08,.189,ja,!1),n.cyl(e*1.269,.476,.115,.037,.062,Ma,!1);n.box(0,.415,0,3.236,.19,.216,Aa,!0,1),n.box(0,.58,.103,3.236,.028,.062,ja,!1);for(let e=-1;e<=1;e++)n.box(0,.838,e*.206,3.237,.108,.196,e===0?Aa:ja,!1);n.box(.347,.946,0,.586,.028,.645,Fa,!1),n.banner(.347,.963,.33,.591,Fa);for(let e of[-.781,-.336,.663,1.246])n.cyl(e,.948,.056,.098,.225,Ma,!1),n.cyl(e,1.144,.056,.102,.029,Na,!1),n.box(e+.111,.988,.056,.046,.149,.052,Na,!1);n.box(-1.21,.948,0,.318,.065,.321,ka,!1),n.box(-1.21,1.013,0,.232,.321,.236,Ia,!1);for(let e of Oa)for(let t of Oa)n.box(-1.21+e*.119,1.013,t*.119,.035,.329,.037,Ma,!1);n.box(-1.21,1.332,0,.325,.063,.325,Ma,!1),n.cyl(-1.21,1.395,0,.061,.077,Na,!1);let r=e.frame(8.053,21.23,-.265);La(r,e.acc(8,21),-.624,0,0,1.173),Ra(r,.393,0,0,1.14),Ra(r,.483,.904,0,.741),r.banner(.307,.989,.626,.639,Fa),e.col.addBox(8.053,21.23,.977,.532,-.265,r.y0,r.y0+1.036,1)}var Wa=[-1,1],Ga=0xf9b949,Ka=0xbd742e,qa=8395812,Ja=0xaa1d20,Ya=7749928,Xa=0xb47640,Za=4401698;function Qa(e,t,n,r,i){for(let a of Wa){let o=(n,i,o,s,c,u,d=r,f=.014)=>{let p=((o-n)*(u-i)-(c-n)*(s-i))*a>0,m=t(a*o,s,f),h=t(a*c,u,f);l(e,t(a*n,i,f),p?h:m,p?m:h,d)};if(o(0,.445,.317,.445,0,.917),o(.31,.244,.309,.5,.043,.447),o(.195,.516,.046,.585,.112,.631,n,.021),o(0,.225,.122,.282,0,.282),o(0,.225,.147,.178,.122,.282),o(0,.125,.077,.231,0,.264),o(0,.306,.112,.306,.111,.327),o(0,.306,0,.327,.111,.327),i)for(let e=0;e<7;e++){let t=e/7,n=.008+.387*t,r=1.105-.113*t-.255*t*t;o(n,r,n+.042,r-.057-.036*t,n+.016-.013*t,r-.089-.037*t),o(n,r,n+.076,r-.039-.066*t,n+.115-.035*t,r-.009-.05*t)}}}function $a(e,t,n,r,i,a,c,l){let d=-c*.083,f=e.frame(i,a,d),m=e.acc(i,a),h=(e,t,n)=>{let[r,i]=f.w(e*l,n*l);return[r,f.y0+t*l,i]},g=(e,t)=>{let n=e*.79;return[[n,e],[e,n],[e,-n],[n,-e],[-n,-e],[-e,-n],[-e,n],[-n,e]].map(([e,n])=>h(e,t,n))};o(m,[g(.546,-.04),g(.546,.15),g(.478,.235),g(.453,.244),g(.37,.735),g(.409,.758),g(.399,.838),g(.353,.893),g(.277,.896),g(.25,1.027),g(.2,1.07)],(e,t)=>t.y>.35?0xd5b7a6:(e.y-f.y0)/l<.21?8744808:9995646,{capEnd:!0}),f.box(0,.261*l,.423*l,.398*l,.46*l,.047*l,6903382,!1),Qa(m,(e,t,n)=>h(e*.445,.706-.445*t,.449+n),6903382,0xeab257,!1),e.col.addBox(i,a,.44*l,.44*l,d,f.y0,f.y0+l*1.07,0);let _=l===1,v=_?4.989:4.857,y=_?1.49:1.196,b=y*.77;f.box(0,.928*l,0,.255*l,4.101*l,.244*l,Ya,!0,1),f.box(0,1.05*l,0,.364*l,(v-.702)*l,.343*l,Ya,!1),f.box(0,(v+.261)*l,0,.483*l,.105*l,.477*l,Ga,!1),m.prim(p.cone4,...h(0,v+.464,0),.685*l,.203*l,.685*l,Za,0,d+Math.PI/4),f.box(0,(v-.109)*l,.248*l,b*2*l,.218*l,.205*l,Za,!1);for(let e of Wa){f.box(.147*e*l,1.071*l,.173*l,.027*l,(v-.823)*l,.015*l,Xa,!1),m.prim(p.cyl,...h(e*b,v,.248),.269*l,.116*l,.269*l,Ga,0,d,Math.PI/2),m.prim(p.cone,...h(e*(b+.103),v,.248),.229*l,.139*l,.229*l,Ka,0,d,-e*Math.PI/2),f.box(e*y*.431*l,(v-.17)*l,.258*l,.146*l,.32*l,.266*l,Ga,!1);for(let t of[-.1,.092])m.prim(p.ico,...h(e*y*.431,v+t,.399),.06*l,.06*l,.042*l,Za);f.box(e*y*.235*l,(v-.116)*l,.248*l,.049*l,.232*l,.227*l,3748153,!1)}for(let e of[1.052,1.856,v-2.429]){f.box(0,e*l,0,.429*l,.156*l,.419*l,Ka,!1),f.box(0,(e+.128)*l,0,.434*l,.032*l,.426*l,Ga,!1);for(let t of[-.143,0,.143])m.prim(p.ico,...h(t,e+.074,.219),.051*l,.051*l,.038*l,Za)}let x=c*(b-.166);f.box(x*l,(v-.14)*l,.248*l,.069*l,.264*l,.241*l,3748153,!1),f.hang?.(x*l,(v-.119)*l,.248*l,.743*l);let S=(e,t,n=0)=>h(y*e,v-.109-t*y,.255+Math.abs(e)*.123+n),C=t.vertexCount;for(let e of Wa){((e,n)=>s(t,S(e,0),S(e,1.391-Math.abs(e)*.661),S(n,1.391-Math.abs(n)*.661),S(n,0),Ga))(Math.min(0,e*.501),Math.max(0,e*.501));let n=Math.min(0,e*.473),r=Math.max(0,e*.473);s(t,S(n,.009,.006),S(n,1.325-Math.abs(n)*.647,.006),S(r,1.325-Math.abs(r)*.647,.006),S(r,.009,.006),e===1?Ja:qa),s(t,S(n,.009,-.006),S(n,1.325-Math.abs(n)*.647,-.006),S(r,1.325-Math.abs(r)*.647,-.006),S(r,.009,-.006),e===1?qa:Ja),s(t,S(e*.501,0),S(e*.501,1.06),S(e*.501,1.06,-.018),S(e*.501,0,-.018),Ka);let i=Math.min(0,e*.474),a=Math.max(0,e*.474),o=(e,t)=>S(e,1.346-Math.abs(e)*.655+t,.01);s(t,o(i,0),o(i,.019),o(a,.019),o(a,0),qa);let c=(t,n)=>S(e*t,n,-.01);s(t,c(.379,1.107),c(.366,1.262),c(.46,1.25),c(.433,1.1),Ga),s(t,c(.374,1.111),c(.374,1.151),c(.442,1.151),c(.442,1.111),Ka)}Qa(t,S,qa,Ga,l>.74),Qa(t,(e,t,n)=>S(-e,t,-n),qa,Ga,!1);for(let e=C;e<t.vertexCount;e++)n.push(Math.max(0,f.y0+(v-.109)*l-t.pos[e*3+1])*.062),u&&r.push(i,f.y0+v*l,a)}function eo(e){let t=[],n=[];function r(r,i,a,o,s,c=0){let l=Math.cos(c),u=Math.sin(c),d=e.frame(r,i,0).y0+.008;function f(e,s,c){let f=Math.cos(e*Math.PI/8)*a*s,p=Math.sin(e*Math.PI/8)*o*s;t.push(r+l*f+u*p,d,i-u*f+l*p),n.push(.044,.018,.025,c)}for(let e=0;e<16;e++)f(e,0,s),f(e+1,.487,s*.77),f(e,.487,s*.77),f(e,.487,s*.77),f(e+1,.487,s*.77),f(e,1,0),f(e,1,0),f(e+1,.487,s*.77),f(e+1,1,0)}for(let e of Wa)r(e*5.63,11.02,1.09,1.06,.67),r(e*3.2,27.21,.96,.78,.73),r(e*4.3,26.14,.89,.84,.73),r(e*5.1,26,2.43,2.641,.32),r(e*5.4,22.22,2.25,1.89,.26),r(e*5.6,12.18,1.89,2.73,.26);r(-4.37,24.775,1.212,1.176,.77),r(5.23,24.875,1.212,1.176,.77),r(-6.379,22.12,2.218,.517,.46,-.252),r(8.05,21.23,1.482,.91,.53,-.265);for(let[t,n,i]of[[10.28,14.21,.396],[-11.706,11.576,-.212]]){r(t,n,2.436,1.732,.52,i);let a=e.frame(t,n,i);for(let e of Wa)for(let t of Wa)r(...a.w(e*.97,t*.99),.547,.343,.65,i)}for(let e of[`tailor`,`market`]){let{x:t,z:n,yaw:i}=Ha(e);r(t,n,2.856,1.61,.61,i)}let i=new ce;i.setAttribute(`position`,new N(t,3)),i.setAttribute(`color`,new N(n,4));let a=new je({vertexColors:!0,transparent:!0,depthWrite:!1}),o=new he(i,a);o.name=`Avenue · contact shade`,o.userData.inkContact=`baked`,e.world.scenery.add(o)}function to(e,t){let r=new h,a=[],o=[];$a(e,r,a,o,-4.37,24.775,-1,1),$a(e,r,a,o,5.23,24.875,1,1);for(let t of Wa)$a(e,r,a,o,t*5.63,11.02,t,.898);let s=r.build();u&&s.setAttribute(`hoist`,new N(o,3)),s.setAttribute(`drape`,new N(a,1));let c=new ke({side:2,vertexColors:!0,flatShading:!0}),l=M(xe.mul(2.21).add(ye.z.mul(.272)).add(ye.x.mul(.069))),d=ge(`drape`,`float`).mul(i.wind.clamp(.6,1.35)).mul(i.windOn),f=ye.add(fe(l.mul(.39),l.mul(.109),l.mul(.44)).mul(d));c.positionNode=u?n(f,ge(`drape`,`float`).mul(1.46)):f;let p=new he(s,c);p.name=`Gold thread · processional banners`,p.castShadow=p.receiveShadow=!0,e.world.scenery.add(p),Je(e),qe(e),Ua(e,t),eo(e)}var no=[-1,1],ro=7563383,io=9799574,ao=0xc8b3a9,oo=5852764,so=4469820,co=0xa36a3a,lo=0xf3b545,uo=0xffe3b4,fo=new oe(2.12,.84,.14);function po(e,t,n,r,i){let s=-i*.27,u=Math.cos(s),d=Math.sin(s),f=(e,i,a)=>[t+u*e+d*a,n+i,r-d*e+u*a],m=(t,n,r,i=8)=>{let a=n.map(([e,n,r,a,o])=>c(t,[e,n,r],a,o,i).map(e=>f(...e)));o(e,a,r,{capEnd:!0,capStart:!0})},h=0xddb587,g=0xfce0b4,_=0xffedc5,v=5718085;m(`y`,[[0,.04,-.26,.77,.78],[0,.48,-.32,.88,.83],[0,1.24,-.23,.77,.78],[0,2.22,.08,.76,.75],[0,2.76,.22,.68,.62],[0,3.45,.21,.46,.52]],h,10),m(`y`,[[0,1.47,.55,.06,.09],[0,2.37,.44,.69,.65],[0,2.81,.32,.78,.63],[0,3.28,.28,.49,.49]],g);for(let e of no)m(`y`,[[.612*e,.058,-.45,.384,.608],[.752*e,.63,-.426,.437,.671],[.786*e,1.229,-.377,.357,.572],[.643*e,1.735,-.279,.144,.278]],h),m(`y`,[[.39*e,.09,.677,.218,.241],[.378*e,.456,.615,.146,.175],[.416*e,1.33,.438,.224,.232],[.511*e,2.038,.264,.285,.391],[.45*e,2.364,.168,.19,.206]],g),m(`y`,[[.409*e,0,.83,.269,.433],[.409*e,.181,.828,.274,.39],[.407*e,.286,.726,.204,.31]],_);m(`y`,[[0,2.99,.428,.373,.453],[0,3.23,.397,.749,.663],[0,3.549,.294,.882,.734],[0,3.851,.231,.678,.638],[0,4.046,.166,.383,.337]],g,10);for(let t of no){m(`y`,[[.475*t,3.691,.191,.371,.309],[.674*t,4.034,.145,.274,.211],[.985*t,4.71,.207,.033,.032]],_,6);let n=f(.387*t,3.823,.487),r=f(.802*t,3.906,.392),i=f(.909*t,4.482,.267);l(e,n,t>0?r:i,t>0?i:r,0xc88558),a(e,f(.21*t,3.127,.73),f(.482*t,3.568,.821),f(1.028*t,3.377,.277),.246,uo),e.prim(p.ico,...f(.415*t,3.575,.942),.276,.193,.129,v,0,s+t*.46,t*.36),e.prim(p.ico,...f(.435*t,3.71,.868),.47,.114,.194,_,0,s+t*.45,t*.36)}m(`z`,[[0,3.302,.757,.641,.316],[0,3.282,1.153,.367,.209],[0,3.32,1.414,.169,.105]],_),e.prim(p.ico,...f(0,3.368,1.426),.374,.252,.218,v,0,s);let y=[[.42,.62,-.87,.24],[.98,.437,-.59,.35],[1.18,.421,-.064,.41],[1.132,.39,.462,.341],[.961,.462,.925,.241],[.909,.677,1.188,.025]].map(([e,t,n,r])=>c(`z`,[i*e,t,n],r,r,7).map(e=>f(...e)));o(e,y.slice(0,4),h),o(e,y.slice(3),uo,{capEnd:!0})}function mo(e){let t=-16.68,n=11.732,r=19.618,i=Math.acos(.82/5.085),a=(e,r,a,o)=>[e*((5.085+a)*Math.cos(r*i/8)-.82),n+(5.085+a)*Math.sin(r*i/8),t+o];for(let n of no){for(let o=0;o<8;o++){let c=(e,t)=>a(n,e,0,t),l=(e,n)=>[c(e,n)[0],r,t+n],u=n>0?o:o+1,d=n>0?o+1:o;s(e,c(u,0),l(u,0),l(d,0),c(d,0),ro),s(e,c(d,-2.93),l(d,-2.93),l(u,-2.93),c(u,-2.93),io),s(e,c(u,0),c(d,0),c(d,-2.93),c(u,-2.93),oo);let f=a(n,o+.019,0,.49),p=a(n,o+.981,0,.49),m=(e,t,r)=>{let[o,s,c]=a(n,e,t,r);return[o-n*t*Math.cos(i)*e/8,s,c]};for(let[t,r,i,a]of[[0,.206,.49,0xd49243],[.212,.899,.39,o%2?0xbba79b:0xac9997],[.918,1.099,.443,ao]]){let o=u+n*.019,c=d-n*.019;s(e,m(o,t,i),m(o,r,i),m(c,r,i),m(c,t,i),a),s(e,m(o,r,i),m(o,r,0),m(c,r,0),m(c,r,i),ro)}s(e,n>0?f:p,n>0?p:f,c(d,0),c(u,0),co)}let o=n*7.032;e.box(o,15.626,-18.145,5.54,7.998,2.93,ro);for(let t=0;t<9;t++){let r=t%2==0?3:4;for(let i=0;i<r;i++){let a=4.28+5.5*(i+.5)/r;e.box(n*a,12.14+t*.88,-16.648,5.5/r-.031,.846,.185,[9536915,8945292,9142417,8617098][Math.floor(S(i,t,n)*4)])}}for(let t of[12.05,17.78,19.39])e.box(o,t,-16.568,5.638,.182,.41,io);for(let[t,i,a]of[[4.49,.49,7.72],[9.417,.674,8.67]]){let o=r-a;e.box(t*n,a+o*.5,-17.126,i,o,1.337,ro);for(let r=0;r<9;r++)e.box(t*n,a+o*(r+.5)/9,-16.403,i+.094,o/9-.034,.363,r%2?io:0xab9a95);for(let r of[a+.29,11.411999999999999,18.116,19.04])e.box(t*n,r,-16.557,i+.366,.274,1.013,ao)}let c=6.031*n,l=-12.401;for(let[t,n,r,i]of[[8.43,2.837,.444,ro],[8.773,2.79,.234,ao],[9.68,2.372,1.68,io],[10.366,2.61,.257,ro],[10.553,2.954,.214,ao],[10.749,3.078,.197,uo]])e.box(c,t,l,n,r,n,i);e.box(c,8.061,-13.543,2.395,.39,.487,ro);for(let t of no)e.box(c+t*.859,8.246,-13.018,.488,.234,1.414,ao,-.107);e.box(c,9.682,-11.193999999999999,1.7,1.14,.102,oo),e.box(c,9.682,-11.134,.742,.742,.069,co,0,0,.785),e.box(c,9.682,-11.086,.483,.483,.069,lo,0,0,.785),po(e,c,10.845,l,n);let u=4.41*n;e.box(u,11.36,-16.05,.19,1.167,.279,so),e.prim(p.cyl,u,11.87,-15.967,.62,.157,.62,co).prim(p.ico,u,12.31,-15.967,.58,.88,.58,fo).prim(p.cone4,u,12.87,-15.967,.95,.628,.95,so,0,.785)}e.box(0,19.647,-18.099,20.137,.32,3.381,ao),e.box(0,19.916999999999998,-18.173,20.657,.259,3.646,io);for(let t=-6;t<=6;t++){let n=t*1.582;e.box(n,20.534,-16.741,.94,1.01,.779,ro),e.box(n,21.092,-16.741,1.046,.138,.877,ao),e.box(n,18.941,-16.511,.43,.889,.442,io,.229)}e.box(0,17.213,-16.206,1.096,1.129,.316,lo,0,0,.785);for(let t=-5;t<=5;t++){let r=t*.707,i=n+Math.sqrt(5.085**2-(Math.abs(r)+.82)**2)-13.47;e.box(r,13.47+i/2,-18.226,.197,i+.118,.23,so),e.prim(p.cone4,r,13.278,-18.226,.268,.439,.283,co,Math.PI,.785)}for(let t of[13.64,14.56,15.48]){let r=(Math.sqrt(5.085**2-(t-n)**2)-.82)*2;e.box(0,t,-18.082,r+.164,.197,.18,so);for(let n=-2;n<=2;n++)Math.abs(n*1.414)<r*.5&&e.box(n*1.414,t,-17.97,.114,.114,.104,lo)}e.box(0,18.633,-21.137999999999998,15.5,2.567,3.081,ro)}var ho=[-1,1],go=0xa299a2,Y=0xe1c8aa,X=7694969,_o=4734026,vo=7750449,yo=4401460,bo=0xab6222,Z=0xffb639,xo=0xffd269,So=0xa4171c,Co=6426142,wo=0xa43329,To=4929344,Eo=new oe(3.35,1.23,.145),Do=new oe(1.88,.817,.167),Oo=new oe(1.495,.487,.105),ko=new ne(1,1).toNonIndexed(),Ao=7.75;function jo(e,t,n,r,i,a,o,c,u=!1){let d=(e,o,s)=>{let c=e*Math.PI/13;return[t+(i+o)*Math.cos(c),n+(a+o)*Math.sin(c),r+s]};for(let i=0;i<13;i++){let a=i===6?o*1.46:o,f=i===6?xo:m(Y,i%2?.927:.85),p=d(i,0,0),h=d(i+1,0,0),g=d(i,a,0),_=d(i+1,a,0);s(e,p,g,_,h,f),s(e,p,h,d(i+1,0,-c),d(i,0,-c),X),s(e,_,g,d(i,a,-c),d(i+1,a,-c),f),u&&l(e,[t,n,r-.04],d(i,0,-.04),d(i+1,0,-.04),0xffb43b)}}function Mo(e,t,n,r,i,a,o=0){let s=Math.cos(o),c=Math.sin(o),u=(i,a,l,u,d,f,m,h=0)=>{let g=n>12&&f<.125,_=g?l+f*.5:l;e.prim(g?ko:p.box,t+i*s+_*c,n+a,r-i*c+_*s,u,d,g?1:f,m,0,o,h)},d=i*.5,f=Math.min(d*1.45,a*.36),m=a-f;u(0,m*.48,.018,i*1.25,m*1.08,.123,_o);let h=S(Math.round(t*10),Math.round(r*10),Math.floor(n))>.42?Do:Oo;u(0,m*.5,.083,i,m,.096,h);for(let e of ho)u(e*d*.5,m+f*.5,.12,.096,Math.hypot(d,f)+.066,.122,X,Math.atan2(e*d,f)),u(e*d*1.14,m*.5,.107,i*.129,m+.087,.167,X);let g=(e,i,a)=>[t+e*s+a*c,n+i,r-e*c+a*s],_=g(-d,m,.11),v=g(d,m,.11),y=g(0,a,.11);l(e,_,v,y,0xffab39),u(0,m*.46,.157,i*1.24,.107,.082,yo),u(0,m,.157,i*1.24,.129,.081,yo),u(0,a*.48,.158,i*.099,a,.086,yo),u(0,-.043,.135,i*1.612,.162,.338,Y)}function No(e,t,n,r,i,a,o){let c=[[1,0],[.766,.139],[.578,.331],[.382,.562],[.219,.786],[.076,.981]],l=(e,o,s)=>[t+Math.sin(e)*i*o,n+a*s,r+Math.cos(e)*i*o];for(let t=0;t<8;t++){let n=(t-.5)*Math.PI/4,r=(t+.5)*Math.PI/4;for(let u=1;u<c.length;u++){let[d,f]=c[u-1],[p,h]=c[u];s(e,l(n,d,f),l(r,d,f),l(r,p,h),l(n,p,h),m(o,.79+.051*u+t%2*.093)),s(e,l(n,d*1.015,f),l(r,d*1.015,f),l(r,d*1.015,f+.012),l(n,d*1.015,f+.012),u===1?xo:m(o,.72));let g=l(n,(d+p)/2,(f+h)/2);e.box(...g,.073,.088,Math.hypot((d-p)*i,(h-f)*a)+.03,u===1?Z:m(o,1.31),Math.atan2((h-f)*a,(d-p)*i),n)}}e.prim(p.cyl,t,n-.142,r,2*i,.261,2*i,yo,0,Math.PI/8),e.prim(p.cyl,t,n-.026,r,2*i+.018,.131,2*i+.018,Z,0,Math.PI/8),e.prim(p.cyl,t,n+a-.013,r,.24,.381,.24,bo),e.prim(p.ico,t,n+a+.224,r,.392,.572,.392,xo),e.prim(p.cone,t,n+a+.625,r,.217,.615,.217,Z)}function Po(e,t,n,r,i,a=!1){let o=e.acc(t,r);o.prim(p.cyl,t,n+i*.713,r,.097,1.926*i,.094,Z),o.prim(p.ico,t,n+i*1.66,r,.163,.282,.163,xo);let s=Mi(a?Z:So,t+r,!0);s.position.set(t,n+1.222*i,r),s.scale.set(1.48*i,.85*i,i),e.world.scenery.add(s)}function Fo(e,t,n,r,i,a,o,s=0,c=wo,l=0){let u=a+l,d=e.acc(t,n),f=u-i*1.24,m=(e,r,i,a)=>d.prim(p.cyl,t,e,n,r*2,i,r*2,a,0,Math.PI/8);m((r+u)/2,i,u-r,go),m(r+.38,i+.148,.778,X),m(f-.44,i+.119,.248,X),m(f-.183,i+.237,.217,Y),m(u-.379,i+.071,.115,Z);for(let e=0;e<8;e++){let a=e*Math.PI/4,o=Math.cos(a),s=Math.sin(a);Mo(d,t+s*.924*i,f+.18,n+o*.924*i,i*.33,i*.827,a),f-r>5.55&&e%2==0&&Mo(d,t+s*.924*i,f-i*1.26,n+o*.924*i,i*.259,i*.714,a),d.box(t+s*(i+.025),f-.621,n+o*(i+.025),.35,.707,.41,Y,0,a)}l>0&&(m(a-.171,i+.082,.322,X),m(a+.052,i+.174,.134,Y)),r<8&&e.col.addCyl(t,n,i*.96,r,a,0),No(d,t,u,n,i*1.299,o,c),s&&Po(e,t,u+o,n,Math.abs(s),s<0)}var Io=class{sheet=new h;sway=[];anchors=[];banner(e,t,n,r,i,a,o=!1){let c=this.sheet,d=e.acc(t,r);d.box(t,n,r,i*1.19,.144,.153,bo);for(let e of ho)d.prim(p.ico,t+e*.592*i,n,r,.291,.287,.31,Z),d.box(t+e*.457*i,n,r-.217,.139,.241,.611,xo);let f=c.vertexCount,h=(e,o,s=0)=>[t+e*i,n-o*a,r+i*(.014*Math.cos(12.566*e)+.012*Math.sin(o*7.15+6*e)*o+s)],g=e=>o?.796+.384*Math.abs(e):1-.339*Math.abs(e);for(let e=0;e<12;e++){let t=e/12-.5,n=t+1/12;for(let r=0;r<7;r++){let i=r/7,a=(r+1)/7;s(c,h(t,i*g(t)),h(t,a*g(t)),h(n,a*g(n)),h(n,i*g(n)),m(So,.87+Math.cos(e*1.017)*.092+r*.016))}s(c,h(t,g(t)-.024,.004),h(t,g(t),.004),h(n,g(n),.004),h(n,g(n)-.024,.004),xo)}for(let e of ho){for(let t=0;t<7;t++){let n=t/7,r=(t+1)/7;s(c,h(e*.462,n*g(.462),.005),h(e*.462,r*g(.462),.005),h(e*.499,r*g(.5),.005),h(e*.499,n*g(.5),.005),Z)}let t=(t,n,r=.038)=>h(e*t,n,r);l(c,t(0,.127),t(.109,.201),t(0,.212),xo),l(c,t(.217,.146),t(.173,.207),t(.029,.208),Z),s(c,t(0,.191),t(0,.239),t(.179,.233),t(.193,.191),xo),l(c,t(0,.369),t(.341,.31),t(0,.626),xo),l(c,t(.341,.31),t(.274,.466),t(.127,.427),xo),l(c,t(0,.626),t(.274,.466),t(.054,.402),xo),l(c,t(.224,.419,.083),t(.024,.46,.083),t(.087,.503,.083),Co);for(let e=0;e<7;e++){let n=(e+1)*.188,r=Math.sin(n)*.357,i=.733-(1-Math.cos(n))*.223,a=(e,a)=>t(r+e*Math.cos(n)-a*Math.sin(n),i-(e*Math.sin(n)+a*Math.cos(n))*.561,.043);l(c,a(-.058,-.006),a(.037,.077),a(.003,-.006),Z),l(c,a(-.052,0),a(.049,-.071),a(.013,.003),xo)}}for(let e=f;e<c.vertexCount;e++)this.sway.push((n-c.pos[e*3+1])/a*Math.min(i*.058,.274)),u&&this.anchors.push(t,n,r)}finish(e){let t=this.sheet.build(),r=ge(`sway`,`float`);u&&t.setAttribute(`hoist`,new N(this.anchors,3)),t.setAttribute(`sway`,new N(this.sway,1));let a=new ke({side:2,flatShading:!0,vertexColors:!0}),o=ye.y.mul(1.12).add(ye.x.mul(.47)).add(xe.mul(2.414)),s=ye.add(fe(0,0,M(o).mul(r).mul(i.windOn)));a.positionNode=u?n(s,r):s;let c=new he(t,a);c.name=`The Golden Crown · embroidered standards`,c.castShadow=c.receiveShadow=!0,e.world.scenery.add(c)}};function Lo(e,t,n,r,i){let a=e.acc(t,r),o=(e,o,s,c)=>a.prim(p.cyl,t,n+e*i,r,i*o,s*i,i*o,c,0,Math.PI/8);o(.07,1.06,.142,bo),o(.25,.48,.317,To),a.prim(p.cone,t,n+.41*i,r,1.59*i,.87*i,1.59*i,_o,Math.PI),o(.791,1.59,.104,Z),o(.893,1.228,.144,Eo);for(let e=0;e<8;e++){let o=e*Math.PI/4;a.prim(p.ico,t+.48*i*Math.sin(o),n+i*.957,r+.48*i*Math.cos(o),.321*i,.297*i,.286*i,e%2?Eo:bo)}e.world.pendants.push({x:t,y:n+i*.933+.31,z:r,fire:!0})}function Ro(e,t){let{world:n}=e,r=e.acc(0,-15);for(let e=0;e<20;e++){let t=4+.1875*(e+1),i=-10-(e+.5)*.375;n.box(0,t-.263,i,8.56,.263,.375,0,e%2?go:0xd1b28d,!0),r.box(0,t-.036,i+.169,8.571,.083,.082,Y),r.box(0,t-.092,i+.024,2.34,.229,.392,e%2?So:9966628);for(let n of ho)r.box(n*1.114,t-.081,i+.025,.068,.222,.401,Z),r.box(n*4.398,t-.142,i,.548,.685,.395,X),r.box(n*4.398,t+.183,i,.594,.109,.429,Y),e%4==3&&(r.prim(p.cyl,4.41*n,t+.676,i,.132,.932,.132,bo),r.prim(p.ico,4.41*n,t+1.134,i,.298,.327,.287,xo),r.box(n*4.404,t+.308,i,.358,.132,.338,vo))}n.box(0,4,-27.45,19.5,3.75,19.9,0,X,!0);for(let e=0;e<23;e++){let t=-17.925-e*.864;for(let n=-7;n<=7;n++)r.box(n*1.29,7.701,t,1.269,.119,.841,m(go,.903+.194*S(n,e,89)))}r.box(0,7.773,-21.854,2.357,.026,8.667,So);for(let i of ho){r.box(4.41*i,7.447,-14.301,.113,.12,7.037,Z,.464),r.box(1.115*i,7.788,-21.856,.077,.008,8.679,xo);for(let e=0;e<10;e++){let t=4.375+e*.375,a=-10.375-e*.75;n.box(i*4.405,4,a,.573,t-3.7,.751,0,X,!0),r.box(i*4.404,t+.287,a,.611,.126,.792,Y)}for(let[a,o,s,c]of[[4.613,-10.429,2.049,.935],[8.056,-13.904,4.782,1.315]]){let l=i*a;n.box(l,4,o,1.462,s,1.546,0,go,!0),r.box(l,4.249,o,1.753,.513,1.748,X),r.box(l,4+s-.157,o,1.81,.351,1.85,Y),r.box(l,4+s-.473,o,1.716,.083,1.771,Z),Lo(e,l,4+s,o,c),s>3&&t.banner(e,l,7.456,o+.955,1.325,2.534,!1)}n.box(7.161*i,4,-15.675,5.178,3.759,3.734,0,X,!0),n.box(7.161*i,4,-12.618,5.178,2.042,2.393,0,X,!0),n.box(7.161*i,4,-10.916,5.178,.981,1.026,0,X,!0);for(let[e,t,n]of[[-13.738,7.81,4],[-11.37,6.041,3],[-10.321,4.98,2]]){for(let a=0;a<n;a++)for(let n=0;n<5;n++){let o=i*(5.113+n*1.018);r.box(o,t-.282-a*.544,e,.989,.529,.18,m(go,.81+.217*S(n,a,311)))}r.box(7.17*i,t,e,5.343,.173,.572,Y)}r.box(i*7.173,7.824,-15.667,5.192,.156,3.877,go);for(let e=0;e<4;e++){let t=-13.964-e*.891;r.box(9.472*i,8.197,t,.556,.817,.803,X),r.box(9.472*i,8.649,t,.646,.158,.889,Y)}for(let t=0;t<10;t++){let n=i*(5.078+t*.466);for(let[r,i]of[[5.02,-10.827],[6.093,-12.624]]){let a=S(t,i,n);e.plant(`bush`,n,r-.116,i,.592+a*.367,.84,.636*t,1.17,1.241,.831),e.plant(`flower`,n,r+.168,i+.257,.749,.923,t,1.871,.873,.487)}}e.plant(`fir`,6.351*i,4.89,-10.78,.294,1.087,i,1.258,1.228,.821);for(let e of[5.46,6.695]){let t=e*i;r.box(t,8.089,-13.981,1.164,.544,.586,X),r.box(t,8.399,-13.981,1.258,.162,.67,Y)}n.box(9.431*i,7.75,-27.48,.54,1.1,19.97,0,X,!0),r.box(9.431*i,8.839,-27.48,.793,.172,19.98,Y);for(let e=0;e<7;e++){let t=-18.294-e*2.819;r.box(i*9.426,8.997,t,.743,.717,1.074,go),r.box(i*9.426,9.357,t,.849,.17,1.18,Y)}}}function zo(e,t){let{world:n,acc:r}=e,i=r(0,-22),a=-21.874;jo(i,0,10.542,a,2.115,1.992,.399,.794,!0),jo(i,0,10.542,-22.006,2.514,2.491,.224,.667),e.col.addBox(0,-22.188,2.161,.366,0,10.494,13.263,0);for(let e=-10;e<=10;e++){let t=e*.193,n=1.935*Math.sqrt(1-(t/2.053)**2);i.box(t,10.542+n*.5,-21.897,.181,n,.026,Do)}for(let e=-3;e<=3;e++){let t=Math.PI*e/8;i.box(.981*Math.sin(t),10.543+.919*Math.cos(t),-21.799999999999997,.052,1.919,.044,bo,0,0,-t)}for(let e of ho){n.box(2.326*e,Ao,-22.261,.421,2.816,.821,0,Y,!0),n.box(2.395*e,Ao,-23.331999999999997,.29,2.761,2.438,0,yo,!0,1);for(let t=0;t<6;t++)i.box(2.235*e,9.165,-22.424-.341*t,.059,2.721,.321,t%2?vo:9720368);for(let t of[8.18,9.59,10.18])i.box(2.196*e,t,-23.351,.087,.137,2.357,Z);for(let t of[2.813,4.575]){i.box(e*t,10.384,-22.227,.463,5.32,.554,Y);for(let n of[7.92,10.664,12.634])i.box(e*t,n,-22.205,.652,.293,.759,m(X,1.24))}i.box(3.59*e,9.83,-22.191,.242,1.779,.447,bo),i.box(3.59*e,10.013,-21.947,.413,.56,.46,Do),i.prim(p.cone4,e*3.59,10.511,-21.947,.89,.473,.833,bo,0,Math.PI/4),i.box(e*1.417,11.221,-21.862,.064,2.024,.079,bo,0,0,e*.767),i.box(e*.388,11.368,-21.86,.091,2.314,.087,bo,0,0,-e*.858),i.box(e*2.813,14.394,-21.988,6.044,.38,.913,Y,0,0,-e*.504),i.box(e*2.813,14.145,-21.584,6.044,.102,.152,xo,0,0,-e*.504),i.box(e*4.896,13.4,-21.773999999999997,1.05,.907,.98,go),i.prim(p.cone,e*4.88,14.097,-21.784,.544,.888,.535,Z),n.box(e*5.09,Ao,-22.657,5.55,5.517,.772,0,go,!0)}i.box(0,10.544,-21.823,4.21,.138,.084,bo),i.prim(p.cyl,0,10.641,-21.764,.563,.127,.563,Z,Math.PI/2),i.box(0,11.557,-21.86,.133,2.11,.092,Z),i.box(0,13.449,-21.948,10.881,.587,1.132,X),i.prim(p.prism,0,14.765,-22.215999999999998,8.396,2.145,.91,yo),i.prim(p.cyl,0,14.677,-21.676,1.542,.433,1.542,Z,Math.PI/2),i.prim(p.cyl,0,14.677,-21.633,1.324,.467,1.324,Co,Math.PI/2),l(i,[-.537,15.02,-21.366999999999997],[0,14.247,-21.366999999999997],[.537,15.02,-21.366999999999997],xo),l(i,[-.261,15.057,-21.357],[0,14.906,-21.357],[.261,15.057,-21.357],Co);for(let e of ho){let t=(t,n)=>[e*t,14.929-n,-21.355999999999998];l(i,t(.207,.147),t(e===1?.043:.108,e===1?.194:.291),t(e===1?.108:.043,e===1?.291:.194),Co)}t(e.frame(0,a,0),`Golden Crown`,0,5.598000000000001,.547,5.422)}function Bo(e){let t=-28.408,n=(e,n,r)=>[Math.sin(e*Math.PI/4)*n,r,t+Math.cos(e*Math.PI/4)*n],r=[[5.45,27.061],[5.45,27.356],[5.563,27.431],[5.63,27.612],[4.617,27.96],[3.794,28.631]];for(let i=0;i<8;i++){let a=i*Math.PI/4,o=Math.cos(a),c=Math.sin(a);for(let t=0;t<r.length-1;t++){let[a,o]=r[t],[c,l]=r[t+1];s(e,n(i-.5,a,o),n(i+.5,a,o),n(i+.5,c,l),n(i-.5,c,l),[yo,bo,xo,0xae3436,0xbc3e35][t])}s(e,n(i-.5,5.45,27.061),n(i-.5,3.685,27.061),n(i+.5,3.685,27.061),n(i+.5,5.45,27.061),yo);let l=(n,r,i,s,l,u,d,f=0)=>e.box(n*o+c*i,r,t-n*c+o*i,s,l,u,d,0,a,f);for(let e of ho)l(e*1.36,30.922,3.696,.228,4.496,.349,yo),l(e*1.358,32.636,3.781,.424,.403,.428,Z),l(e*.614,31.684,3.886,.246,1.621,.328,Y,e*.816),l(e*.899,30.108,3.883,.288,2.626,.375,Y),l(e*.967,32.572,3.904,.217,1.277,.288,vo,-e*.936),l(e*1.251,28.855,3.824,.562,.241,.519,xo);l(0,30.195,3.868,1.407,2.304,.162,Eo),l(0,30.126,3.974,.107,2.337,.084,bo),l(0,30.455,3.981,1.403,.127,.094,bo),l(0,29.011,3.947,2.347,.203,.524,xo),l(0,31.842,3.971,.48,.48,.157,Z,.785),l(0,32.978,3.762,3.229,.267,.512,yo)}}function Vo(e,t){let n=11.261*t;e.box(n,19.141,-28.235,8.224,1.502,6.357,X),e.box(n,19.867,-28.355,8.477,.454,6.609,Y),e.box(n,22.062,-28.335,8.044,4.116,6.281,0xe4bb89),e.prim(p.prism,n,25.752,-28.384,7.338,3.488,8.952,0xb43832,0,Math.PI/2),e.box(n,27.533,-28.384,9.174,.238,.233,Z);for(let t=0;t<4;t++){let r=(t-1.5)*1.936;Mo(e,n+r,20.656,-25.124000000000002,1.058,2.707);for(let t of ho)e.box(n+r+t*.675,23.438,-25.049000000000003,.129,1.104,.219,vo,0,0,-t*.613),e.box(n+r+t*.618,19.329,-25.254,.281,1.119,.866,Y,.455)}for(let t=-2;t<=2;t++)e.box(n+t*1.936,22.032,-25.092000000000002,.173,4.138,.337,yo);for(let t=0;t<4;t++){let r=(t+.5)/4;e.box(n,27.514-3.488*r,-28.374000000000002+r*3.71,9.083,.117,1.358,t%2?0xb9362e:0xc74034,.702)}for(let[t,r,i]of[[20.091,.977,yo],[20.283,.857,Z],[23.945,1.078,yo],[24.093,1.114,xo]])e.box(n,t,-25.693+r,9.064,.197,.473,i);for(let t of[-3,0,3]){e.box(n+t,20.531,-24.794,2.262,.411,.875,vo);for(let r=-2;r<=2;r++)e.prim(p.ico,n+t+r*.432,20.883+.101*Math.cos(r),-24.645000000000003,.843,.729,.799,r%2?7378230:9546808)}}function Ho(e,t,n){let{world:r,acc:i}=e,a=i(0,-27);zo(e,t),r.box(0,13.073,-27.812,15.48,1.061,11.433,0,X,!0),r.box(0,Ao,-33.23,15.48,6.5,.45,0,go,!0);for(let t of ho){r.box(7.49*t,Ao,-27.881,.479,6.074,11.371,0,go,!0);for(let e of[-24.122,-27.621,-31.688]){let n=6.544*t;a.box(n,10.429,e,.51,5.352,.569,vo),a.box(5.691*t,12.06,e,.296,2.553,.372,vo,0,0,-t*.785),a.box(n,10.459,e,.672,.158,.712,Z),a.box(n,8.168,e,.847,.933,.881,X),Mo(a,t*7.173,8.742,e+1.32,1.34,3.487,-t*Math.PI/2),t===1&&a.box(0,12.849,e,14.398,.408,.543,vo)}r.box(t*5.29,Ao,-28.82,.76,.596,6.134,0,vo,!0,1),a.box(t*5.29,8.346,-28.82,.814,.118,6.233,So);for(let e of[1.627,5.364])Mo(a,t*e,8.417,-32.93,1.117,3.68,0);let i=3.646*t;r.box(i,Ao,-32.527,1.797,2.968,.724,0,yo,!0,1);for(let e=0;e<4;e++){a.box(i,7.909+e*.651,-32.112,1.954,.118,.352,vo);for(let n=-4;n<=4;n++){let r=.298+.176*S(n,e,t),o=i+n*.182;a.box(o,7.982+e*.651+r*.5,-32.069,.157,r,.289,[To,So,vo,2250072][(n+e+4)%4]),a.box(o,8.055+e*.651,-31.917,.159,.021,.027,Z)}}n.banner(e,t*3.623,12.559,-31.865,1.512,1.87)}for(let e of ho){a.box(.67*e,9.41,-32.83,1.32,3.32,.22,yo);for(let t of[8.18,9.28,10.59])a.box(.67*e,t,-32.67,1.29,.112,.14,Z);a.prim(p.ico,.24*e,9.42,-32.54,.23,.23,.23,xo)}jo(a,0,10.86,-32.62,1.29,.69,.19,.22,!0),t(e.frame(0,-32.3,0),`Inner Keep`,0,4.614,0,4.014),r.box(0,13.566,-28.077,14.026,5.568,9.68,0,go,!1),a.prim(p.prism,0,20.617,-28.087,15.881,3.641,10.642,wo),r.box(0,14.19,-26.879,6.404,11.412,7.42,0,X,!1);for(let t of ho){a.box(t*3.024,19.664,-23.132,.554,11.842,.872,Y);for(let e of[17.983,21.111,24.086])a.box(t*3.042,e,-23.107,.662,.233,1.041,go);a.box(t*4.973,20.087,-22.717,6.516,.337,.723,Y,0,0,-t*.431),a.box(t*5.046,19.936,-22.364,6.7,.077,.104,Z,0,0,-t*.431),Fo(e,t*7.428,-21.467,7.75,1.62,16.202,3.942,0,wo,9.556),n.banner(e,t*8.39,19.48,-15.814,2.041,5.765),Fo(e,t*7.787,-30.698,7.75,2.42,t===1?22.371:23.194,4.106,t===1?0:-.893,9971509,6.334),Fo(e,t*5.012,-35.37,4,1.653,26.391,t===1?5.968:5.532,t===1?-.581:0,To)}Fo(e,0,-28.408,14.031,3.922,33.416,5.855,1.687,wo),Bo(a),mo(e.acc(0,-16));let o=e.acc(0,-19);o.box(0,21.986,-20.241,4.928,4.258,7.684,go),o.box(0,24.053,-20.235,5.163,.316,7.876,Y),o.box(0,24.362,-20.235,5.456,.342,8.022,X),n.banner(e,0,24.23,-15.806,4.62,8.12);for(let e of ho){Vo(a,e);let t=4.462*e,n=-20.823;o.box(t,22.007,n,4.28,4.213,5.963,0xcba77c),o.prim(p.prism,t,25.407,n,4.28,2.735,5.966,0xcba77c),o.prim(p.prism,t,25.743,-21.073,5.063,3.262,6.289,wo);for(let e of ho){let n=-e*.881;o.box(t+e*1.407,25.762,-17.548000000000002,4.536,.378,.635,0xb93631,0,0,n),o.box(t+e*1.407,25.563,-17.237000000000002,4.587,.163,.194,Z,0,0,n),o.box(t+e*1.868,23.873,-17.436,.514,.296,.662,vo),o.box(t+e*1.868,23.674,-17.378,.365,.182,.56,xo),o.box(t+e*1.277,22.302,-17.542,.149,2.601,.202,yo),o.box(t+e*.615,22.491,-17.629,.111,2.05,.137,vo),o.box(t+e*1.52,22.393,-17.637,.166,1.979,.254,vo,0,0,-e*.399),o.box(t+e*1.937,22.182,-17.833,.284,4.481,.351,yo),o.box(t+e*1.332,25.58,-17.749000000000002,4.29,.276,.455,yo,0,0,-e*.896),o.box(t+e*1.325,21.796,-17.767,.24,2.069,.224,vo,0,0,-e*.697),o.box(t+e*1.325,24.634,-17.748,2.033,.21,.272,vo,0,0,-e*.609)}o.box(t,27.374,-17.702,.326,.737,1.047,yo),o.prim(p.ico,t,27.696,-17.178,.544,.605,.374,Z),o.box(t,25.402,-17.505,.851,.851,.224,Z,0,0,.785),o.box(t,25.402,-17.379,.574,.574,.196,Co,0,0,.785),o.box(t,25.402,-17.252,.31,.31,.158,Eo,0,0,.785),o.box(t,21.247,-16.944,3.604,.321,1.98,vo),o.box(t,21.464,-16.148,3.716,.127,.445,xo);for(let e=-4;e<=4;e++)o.prim(p.ico,t+.372*e,21.629+.097*Math.cos(e),-16.252000000000002,.682,.627,.697,e%2?0x9eac3a:7115310);for(let e of[21.06,24.009])o.box(t,e,-17.804000000000002,4.733,.242,.383,yo);o.box(t,25.38,-17.817,.237,2.77,.326,yo),Mo(o,t,21.35,-17.804000000000002,1.347,2.438);let r=e*6.112;Mo(o,r,15.109,-16.503,1.168,2.365),jo(o,r,16.665,-16.209,.85,.975,.218,.275);for(let e of ho)o.box(r+e*.908,15.883,-16.34,.224,1.716,.259,Y);o.box(r,15.083,-16.23,2.378,.24,.694,Y)}}function Uo(e,t,n){let{world:r}=e,i=e.acc(t*18,-34),a=t*15.814,o=-35.238;r.box(a,4,o,13.874,8.061,6.884,0,X,!0),r.box(a,11.923,o,14.293,.536,7.651,0,Y,!1),r.box(a,12.363,o,13.442,4.251,6.577,0,go,!1),i.prim(p.prism,a,17.791,o,8.046,2.572,14.192,t===1?wo:Co,0,Math.PI/2),i.box(a,19.078,o,14.527,.182,.25,Z),i.box(a,16.562,-31.214,14.655,.238,.347,yo);for(let e=0;e<8;e++){let n=t*(10.267+e*1.572);e%3==1&&Mo(i,n,13.139,-31.948999999999998,1.29,2.994),Mo(i,n,13.139,-38.53,.837,2.769,Math.PI),i.box(n,12.748,-31.622999999999998,1.603,.377,.269,X),i.box(n,12.153,-31.348,1.611,.127,.145,Z);let r=n+t*.774;i.box(r,14.399,-31.849,.246,4.16,.281,X),i.box(r,12.682,-31.479,.25,1.341,.36,Y),i.box(r,13.262,-31.457,.318,.133,.413,Z),i.box(r,16.037,-31.675,.576,.926,.502,X,.244),i.box(r,17.093,-31.25,1.002,1.077,.784,go),i.box(r,17.674,-31.25,1.096,.154,.904,Y)}for(let e=0;e<4;e++){let n=t*(11.031+3.294*e);jo(i,n,9.294,-31.458,1.225,1.514,.254,.31);for(let e of ho)i.box(n+1.321*e,6.661,-31.581,.239,5.398,.259,go),i.box(n+1.321*e,9.174,-31.581,.388,.248,.372,Y);Mo(i,n,8.141,-31.707,.466,1.739),Mo(i,n,8.051,-38.694,.529,1.84,Math.PI),i.box(n+t*1.436,7.932,-38.736,.512,8.191,.462,go),i.box(n,5.309,-31.725,2.232,.288,.299,go)}let c=t*14.653;i.box(c,19.35,-34.927,11.628,5.747,5.101,go),i.prim(p.prism,c,23.96,-34.927,6.362,3.632,11.953,wo,0,Math.PI/2),i.box(c,25.799,-34.927,12.077,.238,.318,Z),i.box(c,22.174,-31.806,12.179,.269,.294,yo),i.box(c,18.229,-32.128,12.034,.279,.558,Y);for(let e=0;e<5;e++){let n=t*(9.976+2.306*e);e!==2&&Mo(i,n,18.661,-32.367,1.053,2.977),i.box(n+t*1.154,20.048,-32.296,.265,4.12,.342,yo);for(let e of ho)i.box(n+t*1.154+e*.372,21.443,-32.219,.155,1.538,.196,vo,0,0,-e*.608)}Fo(e,t*12.253,-36.951,4,1.985,t===1?21.61:22.568,4.242,t===1?.63:0,wo,6.948),Fo(e,t*15.081,-31.498,16.238,2.081,24.539,4.217,0,0xac3131),Fo(e,t*20.239,-31.498,4,1.971,15.961,3.436,.678,wo,4.685),n.banner(e,20.239*t,13.314,-29.336,1.769,4.737);let l=t===1?22.227:20.011,u=25.073*t,d=t===1?-38.66:-36.73;r.box(u,4,d,6.426,l-4,8.622,0,go,!0);for(let e of[7.051,11.185,l-5.572,l-.358])i.box(u,e,d,6.664,.34,8.837,X),i.box(u,e+.203,d,6.759,.138,8.956,Y);for(let e of ho)i.box(u+e*2.851,l*.5+2,d+4.396,.628,l-4,.61,X),Mo(i,u+e*1.291,l-4.838,d+4.374,1.372,3.959),Mo(i,u+e*1.291,l-4.838,d-4.375,1.372,3.959,Math.PI);for(let e=-2;e<=2;e++)i.box(u+e*1.427,l+.284,d+4.11,.86,.877,.974,Y);Fo(e,u-1.8*t,d+1.462,l-.385,2.083,l+2.917,4.126,t===1?-.975:.674,wo),n.banner(e,u,l-5.431,d+4.612,2.721,5.357,!0);let f=d-2.083,m=t===1?16.657:15.264;for(let e=0;e<3;e++){let n=t*(31.392+e*5.814),a=m-5;r.box(n,m-2.018,f,5.833,2.018,3.614,0,X,!0);for(let e of ho)r.box(n+e*2.621,3.711,f,.638,m-5.548,3.647,0,go,!0),i.box(n+e*2.618,a-.193,f,.801,.39,3.831,Y),i.box(n+e*2.621,5.846,f,.766,4.337,3.793,X);jo(i,n,a,f+1.91,2.274,2.989,.312,3.717);for(let e=0;e<12;e++){let t=(e,t,r)=>[n+2.492*Math.cos(e*Math.PI/12),t?m-1.931:a+3.129*Math.sin(e*Math.PI/12),f+r*1.788];s(i,t(e,!1,1),t(e,!0,1),t(e+1,!0,1),t(e+1,!1,1),X),s(i,t(e,!1,-1),t(e+1,!1,-1),t(e+1,!0,-1),t(e,!0,-1),X)}i.box(n,m-.617,f,5.846,.208,3.964,Y);for(let e of[-1,0,1])i.box(n+1.933*e,m+.286,f+1.581,1.074,.798,.571,go)}Fo(e,46.541*t,f,3.895,2.121,m+3.733,3.471,.758,wo,7.362)}function Wo(e,t){let n=new Io;Ro(e,n),Ho(e,t,n);for(let t of ho)Uo(e,t,n);for(let[t,n,r]of[[-48,42,16],[-62,20,12]]){let i=e.acc(0,t);e.world.box(0,3,t,n,21,r,0,X,!0);for(let e of[7.6,13.1,18.6,23.84])if(i.box(0,e,t,n+.28,.21,r+.28,Y),!(e>23))for(let a of ho){for(let o=2;o<r;o+=4)Mo(i,a*(n/2+.02),e+.97,t-r/2+o,1.37,3.05,a*Math.PI/2);for(let o=2;o<n/2;o+=4)(n===20||o>10)&&Mo(i,a*o,e+.97,t-r/2-.03,1.45,3.15,Math.PI)}for(let e of ho)for(let a of ho){let o=e*(n/2-.54),s=t+a*(r/2-.54);i.box(o,13.6,s,1.55,20.7,1.55,go);for(let e of[7.6,13.1,18.6,23.77])i.box(o,e,s,1.78,.33,1.78,Y)}e.paths.push([0,t,n/2,r/2])}e.world.box(0,4,-36.75,6,10,6.5,0,X,!0),n.finish(e),e.paths.push([0,-25,10,15])}var Go=9653546,Ko=4793628,qo=0xffbc4c,Jo=0xffedbb,Yo=1459254,Xo=[-1,1],Zo=[{id:`thornback`,u:-1.81},{id:`frostfang`,u:0},{id:`stonemaw`,u:1.81}],Qo=-6.38;var lodgeInstance;function getLodgeArt(){return lodgeInstance??=(function(__three,__live){var V5Lodge=(function(e,t,n){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var r=Object.create,i=Object.defineProperty,a=Object.getOwnPropertyDescriptor,o=Object.getOwnPropertyNames,s=Object.getPrototypeOf,c=Object.prototype.hasOwnProperty,l=(e,t,n,r)=>{if(t&&typeof t==`object`||typeof t==`function`)for(let s of o(t))!c.call(e,s)&&s!==n&&(r=a(t,s),i(e,s,{get:r&&r.get&&!r.configurable?r.get:()=>t[s],enumerable:!r||r.enumerable}));return e};t=((e,t,n)=>(n=e==null?{}:r(s(e)),l(i(n,`default`,{value:e,enumerable:!0}),e)))(t,1);var u={level:0},d=new t.Vector3,f=new t.Vector3,p=new t.Vector3,m=new t.Vector3,h=new t.Vector3,g=new t.Color,_=new t.Vector3,v=new t.Vector3;function y(e,t,n,r,i,a=1){if(d.set(...t),f.set(...n),p.set(...r),_.subVectors(f,d),v.subVectors(p,d),m.crossVectors(_,v),m.lengthSq()<1e-14)return;m.normalize(),h.copy(d).add(f).add(p).multiplyScalar(1/3),g.set(typeof i==`number`?i:i(h,m));let o=g.r*a,s=g.g*a,c=g.b*a;for(let t of[d,f,p])e.pos.push(t.x,t.y,t.z),e.nor.push(m.x,m.y,m.z),e.col.push(o,s,c)}function b(e,t,n,r,i,a){(t[0]-r[0])**2+(t[1]-r[1])**2+(t[2]-r[2])**2<=(n[0]-i[0])**2+(n[1]-i[1])**2+(n[2]-i[2])**2?(y(e,t,n,r,a),y(e,t,r,i,a)):(y(e,t,n,i,a),y(e,n,r,i,a))}function x(e,t,n,r={}){let i=t[0].length,a=e=>{let t=0,n=0,r=0;for(let i of e)t+=i[0],n+=i[1],r+=i[2];return[t/e.length,n/e.length,r/e.length]},o=!1;{let e=t[0],n=t[1],r=a(e);d.set(...e[0]),f.set(...e[1%i]),p.set(...n[0]),_.subVectors(f,d),v.subVectors(p,d),m.crossVectors(_,v),h.set(...r),h.subVectors(d,h),o=m.dot(h)<0}let s=r.open?i-1:i;for(let r=0;r<t.length-1;r++){let a=t[r],c=t[r+1];for(let t=0;t<s;t++){let r=(t+1)%i;o?b(e,a[r],a[t],c[t],c[r],n):b(e,a[t],a[r],c[r],c[t],n)}}let c=(t,r,s)=>{if(!r)return;let c=r===!0?a(t):r;for(let r=0;r<i;r++){let a=(r+1)%i;o===s?y(e,c,t[a],t[r],n):y(e,c,t[r],t[a],n)}};c(t[0],r.capStart,!1),c(t[t.length-1],r.capEnd,!0)}function S(e,t,n,r,i,a={}){let o=[];u.level>0&&i>4&&(i=Math.max(4,Math.ceil(i/2)));for(let s=0;s<i;s++){let c=s/i*Math.PI*2+(a.rot??0),l=a.shape?a.shape(s,c):1;a.jitter&&(l*=1+(w(s+(a.seed??0)*31)-.5)*2*a.jitter);let u=Math.sin(c)*n*l,d=Math.cos(c),f=d*(d<0&&a.below!==void 0?a.below:r)*l,p=a.lift?a.lift(s,c):0;e===`z`?o.push([t[0]+u,t[1]+f,t[2]+p]):e===`y`?o.push([t[0]+u,t[1]+p,t[2]-f]):o.push([t[0]+p,t[1]+f,t[2]+u])}return o}function C(e,n,r){let i=new t.Matrix3().getNormalMatrix(r),a=r.determinant()<0;for(let t=n;t<e.pos.length/3;t++)d.set(e.pos[t*3],e.pos[t*3+1],e.pos[t*3+2]).applyMatrix4(r),m.set(e.nor[t*3],e.nor[t*3+1],e.nor[t*3+2]).applyMatrix3(i).normalize(),e.pos[t*3]=d.x,e.pos[t*3+1]=d.y,e.pos[t*3+2]=d.z,e.nor[t*3]=m.x,e.nor[t*3+1]=m.y,e.nor[t*3+2]=m.z;if(a)for(let t=n;t<e.pos.length/3;t+=3)for(let n of[e.pos,e.nor,e.col])for(let e=0;e<3;e++){let r=n[(t+1)*3+e];n[(t+1)*3+e]=n[(t+2)*3+e],n[(t+2)*3+e]=r}}function w(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}var T=(e,t,n)=>{let r=(e>>16&255)+((t>>16&255)-(e>>16&255))*n,i=(e>>8&255)+((t>>8&255)-(e>>8&255))*n,a=(e&255)+((t&255)-(e&255))*n;return Math.round(r)<<16|Math.round(i)<<8|Math.round(a)},ee=(e,t)=>t<=1?T(0,e,t):T(e,0xffffff,Math.min(1,t-1)),E=0xffedc6,te=2235171,D=6380899,ne=3684166,re=0xb7764a,O=0xe5f4ff,ie=[-1,1];function ae(e,t,n){x(e,t.map(([e,t,n,r,i],a)=>S(`z`,[0,t,e],n,r,12,{below:i,jitter:.046,seed:a})),n,{capStart:!0,capEnd:!0})}function k(e,n,r,i,a,o=!1,s=1){let c=new t.Vector3(...n),l=new t.Vector3(...r),u=l.clone().sub(c).normalize(),d=new t.Vector3(Math.abs(u.x)>.8?0:1,0,+(Math.abs(u.x)>.8)).cross(u).normalize(),f=new t.Vector3().crossVectors(d,u),p=(e,t)=>Array.from({length:5},(n,r)=>{let i=r*1.256637+.42;return c.clone().lerp(l,e).addScaledVector(d,Math.sin(i)*t*s).addScaledVector(f,Math.cos(i)*t).toArray()}),m=e.vertexCount;if(x(e,[p(0,i*.88),p(o?.62:.34,i*(o?.84:.71))],(e,t)=>ee(a,1+(t.y*.16-t.z*.08+t.x*.05)+(o?t.dot(u)>.42?.62:t.x*.22:0)),{capStart:!0,capEnd:r}),o)for(let t=m*3;t<e.col.length;t++)e.col[t]*=1.48}function A(e,t,n,r,i,a,o,s,c=1){let l=w(c)*.51,u=(e,s,u)=>S(`y`,[t,n+e*a,r],i*s,o*s,6,{rot:l+u*.15,jitter:.21,seed:c+u,lift:e=>a*.26*(w(e+c)-.5)});x(e,[u(-.9,.61,1),u(-.26,1,2),u(.59,.93,3),u(.91,.61,4)],(e,t)=>ee(s,1+t.y*.16+t.x*.04+(w(Math.floor(e.z*9))-.5)*.19),{capStart:!0,capEnd:[t+.18*i,n+a,r]})}function oe(e,t){let r=t===`frostfang`,i=t===`stonemaw`,a=r?0x9aafd2:9260850,o=r?4740212:4794154;i?(A(e,0,.28,0,1.52,1.26,1.22,ne),A(e,0,.36,-.61,1.18,.79,.81,D,6),A(e,0,.12,-1.21,.61,.52,.57,9205603),A(e,0,-.52,-.99,1.17,.99,.51,te)):(ae(e,[[1.19,0,1.28,1.18,1.19],[.1,.14,1.51,1.29,1.1],[-.74,.12,1.29,1.07,.92],[-1.21,.08,.82,.59,.65],[-1.46,-.09,.58,.35,.36]],(e,t)=>t.y<-.32?o:a),r?(ae(e,[[-.61,-.07,.82,.54,.48],[-1.37,-.07,.59,.31,.29],[-2.09,-.11,.49,.27,.24],[-2.4,-.07,.31,.19,.21]],(e,t)=>t.y<.35?O:0xa7bada),A(e,0,-.01,-2.35,.48,.25,.32,1778742)):(ae(e,[[-.79,-.13,.76,.58,.58],[-1.54,-.24,.76,.54,.49],[-1.98,-.21,.73,.45,.45]],0xb46a4b),ae(e,[[-1.85,-.24,.75,.5,.5],[-2.13,-.27,.83,.45,.44],[-2.23,-.29,.67,.37,.36]],(e,t)=>t.y>.35?0xe39176:0xc27061)),e.prim(n.UNIT.ico1,0,-.51,-.89,1.52,1,1.15,te));for(let t of ie){if(i)A(e,t*1.1,-.1,-.62,.57,.91,.71,7891302,t+2),k(e,[t*1.22,.14,-.8],[t*1.28,-1.18,-1.19],.57,D);else{let i=r?2.64:1.66,a=r?1.55:1.96;k(e,[t*.85,.84,.16],[t*a,i,.46],.72,o,!1,.58),k(e,[t*.88,.84,-.03],[t*a*.97,i-.17,.17],.54,r?0xa5c9ef:0x995348,!1,.56),k(e,[t*.91,.84,-.14],[t*a*.96,i-.31,.1],.34,r?3685726:5645345,!1,.57);for(let n=0;n<4;n++){let i=.58-.41*n,a=w(71+n);k(e,[t*.96,i,-.69],[t*(2.05-n*.11),i+(r?.24-a*.63:-.12-a*.72),1.1-n*.16],.63,r?n%2?O:0xb8cbe4:n%2?7422764:5781291),k(e,[t*.97,i,-.71],[t*(1.7-a*.38),i-.51-a*.69,.39-a*.52],.47,r?O:0xa05e3f)}if(!r){e.prim(n.UNIT.ico1,t*.33,-.29,-2.23,.39,.33,.12,4333088,.22,0,-t*.52);let r=(e,n,r,i,a)=>Array.from({length:8},(o,s)=>{let c=s*Math.PI/4,l=i*Math.cos(c);return[t*(e-l*Math.sin(a)),n+l*Math.cos(a),r+i*Math.sin(c)]});x(e,[r(.64,-.56,-1.28,.46,-.21),r(1.28,-.71,-1.5,.41,0),r(1.85,-.56,-1.65,.36,.53),r(2.17,-.02,-1.73,.31,1.32),r(2.14,.68,-1.81,.18,1.85)],(e,t)=>e.y<-.42?0xe5c283:E,{capEnd:[t*1.79,1.37,-1.76]})}}e.prim(n.UNIT.ico1,t*.79,.27,-1.19,.91,.46,.49,te,0,-t*.43,t*.41),k(e,[t*.32,.31,-1.25],[t*1.7,.99,-.88],.36,i?0x998472:r?O:re),k(e,[t*.49,.01,-1.19],[t*1.46,.34,-1.08],.17,i?D:r?O:re);let a=i?0xfada7f:E;for(let n=0;n<3;n++){let o=t*(i?.87-n*.25:r?.49-n*.02:.57-n*.07),s=i?-1.41-.11*n:r?-1.74+.31*n:-1.64+.25*n,c=i?-.04:r?-.22:-.4;k(e,[o,c,s],[o*.89,c-(n===0?.81:.47),s+.02],n===0?.22:.14,a)}}}function j(e,t,n=0){let r=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,0x55fdc781);return r=Math.imul(r^r>>>13,0x4bf19f61),r^=r>>>16,(r>>>0)/4294967296}var se=new Map;function ce(e,n){let r=e&3,i=r+4*n,a=se.get(i);if(a)return a;let o=[],s=(e,t,r)=>o.push(...e,...n>0?t:r,...n>0?r:t),c=(e,t,n,r)=>{s(e,t,n),s(n,r,e)},l=.5-r*.013,u=.5-r*.028,d=[-.5*n,.31,-.5],f=[-.5*n,.29,.5],p=[n*(l-.063),.48,.493],m=[n*(l-.042),.45,-.496],h=[n*l,.11,u],g=[n*.5,.18,-.487],_=[n*(l-.024),-.489,u],v=[n*.47,-.43,-.478],y=[n*(.031-r*.019),.581+r*.019,.029*r];s(d,f,y),s(f,p,y),s(p,m,y),s(m,d,y);let b=[n*(l-.045-r*.014),.073,.146-r*.095];s(m,p,b),s(p,h,b),s(m,b,g),s(g,b,v),s(b,h,_),s(b,_,v);let x=[-.5*n,-.27,.5],S=[-.5*n,-.27,-.5];c(f,x,_,p),s(p,_,h),c(d,m,v,S),s(m,g,v);let C=new t.BufferGeometry;return C.setAttribute(`position`,new t.Float32BufferAttribute(o,3)),C.computeVertexNormals(),se.set(i,C),C}var le=8410421,ue=4796709,M=0xb78b49,N=0xe4b661,{ink:de,iron:fe,lit:pe}=n.ironwildPalette,me=2581315,he=0xead5af,P=Math.PI,F=[-1,1],ge=n.UNIT.box.clone(),I=[2311474,3630660,4421973,5538904,4815185],_e=e=>6.895-.887*e+.039*e*e+.219*(e/4.25)**8,L=[0,.54,1.08,1.62,2.16,2.7,3.24,3.87,4.496,5.026],R=L.map(_e);function ve(e){let r=(0,n.architectureKit)(()=>e),{b:i}=r,a=(0,n.artisanKit)(e,r);function o(...t){let n=e.vertexCount;a.stone(...t);let[r,i,o,s,c,l,u]=t;for(let t=n*3;t<e.pos.length;t+=3){let n=(e.pos[t+1]-i)/c,a=(e.pos[t]-r)/s;e.pos[t]+=s*n*.093*Math.sin(u+o),e.pos[t+2]+=l*a*.082*Math.cos(r+u);let d=.035+(.39*e.col[t]+.51*e.col[t+1]+.1*e.col[t+2])*(1.06+.093*Math.sin(u+r)),f=Math.abs(r)>2.57&&e.pos[t+1]<.22&&Math.sin(e.pos[t]*9+o)>0;e.col[t]=d*(f?.71:1.28),e.col[t+1]=d*(f?.96:1.19),e.col[t+2]=d*(f?.37:.96)}}let s=(e,t,r,a,o,s,c,l=0,u=n.finish.timber)=>i(e,t,r,a,o,s,c,l,ge,0,u),c=(e,t,r,a=.103)=>i(e,t,r,a,.096,a,N,0,n.UNIT.cone4,P/2,n.finish.brass),l=(e,t,n,r,i,a,o)=>s((e+n)/2,(t+r)/2,i,Math.hypot(n-e,r-t),a,a,o,Math.atan2(r-t,n-e)),u=(n,r,i,a,o=0)=>C(e,n,new t.Matrix4().makeRotationY(o).setPosition(r,i,a));function d(t,r){e instanceof n.Architecture&&e.tierSince(t,r)}function f(r,a,o,u=1){let d=e.vertexCount;i(0,0,0,.353,.398,.353,pe),i(0,-.311,0,.176,.146,.176,M,0,n.UNIT.cone4,P),c(0,0,.204,.065);for(let e of F){s(0,e*.226,0,.459,.077,.459,fe),s(0,e*.189,0,.412,.041,.412,N);for(let t of F)s(.177*e,0,t*.177,.04,.425,.04,M);l(-.162,.174*e,.162,-.174*e,.183,.022,M)}(0,n.turned)(e,`y`,0,.254,0,[[0,.353],[.125,.092],[.234,.052]],4,M,P/4),C(e,d,new t.Matrix4().makeScale(u,u,u).setPosition(r,a,o))}function p(){for(let e of F){s(e*3.15,2.124,-5.225,.278,4.256,8.362,8409140,0,n.finish.planks),s(e*3.15,2.123,-1.016,.491,4.246,.563,ue);for(let t=0;t<L.length-1;t++){let r=L[t+1]-L[t],i=e*Math.atan2(R[t+1]-R[t],r);s(e*(L[t]+r/2),(R[t]+R[t+1])/2,-4.966,r/Math.cos(i)+.111,.368,10.46,me,i,n.finish.roof)}}s(0,2.135,-9.29,6.47,4.29,.26,7948336,0,n.finish.planks);for(let e of[-.688,-9.336]){let r=new t.Shape;r.moveTo(-3.24,3.91),r.lineTo(3.24,3.91);for(let e=6;e>=-6;e--)r.lineTo(e*.54,R[Math.abs(e)]);r.closePath();let a=new t.ExtrudeGeometry(r,{depth:.29,bevelEnabled:!1});i(0,0,e,1,1,1,2442546,0,a,0,n.finish.planks)}s(0,3.926,-.467,6.55,.455,.571,ue),s(-2.294,6.19,-7.33,.796,2.244,.845,7826535,0,n.finish.stone),i(0,5.591,.14,1.794,.255,1.794,me,0,n.UNIT.cyl,P/2,n.finish.plain)}function m(){for(let t of F){for(let r=0;r<L.length-1;r++){let a=L[r+1]-L[r],o=t*(L[r]+a/2),l=(R[r]+R[r+1])/2,u=t*Math.atan2(R[r+1]-R[r],a),f=a/Math.cos(u);s(o,l+.193,-4.966,f+.132,.219,10.56,I[1+r%3],u,n.finish.roof);for(let a of[.229,-10.178]){let d=e.vertexCount;i(o,l-.071,a,f+.136,.548,.64,le,u,(0,n.hewn)(0,r,!1,!0));for(let n=d*3;n<e.pos.length;n+=3){let r=Math.min(5.1,Math.abs(e.pos[n])),i=_e(r)-l-(r-Math.abs(o))*Math.tan(t*u);e.pos[n+1]+=i,e.nor[n+1]>.18&&(e.col[n]+=.042)}s(o,l+.224,a,f+.172,.161,.611,I[2+r%3],u,n.finish.roof),(r===8||r===4)&&(i(o,l-.05,a,.422,.612,.721,M,u,(0,n.hewn)(0,2,!0,!0)),c(o,l-.05,a+.389,.159))}let p=e.vertexCount;for(let s=0;s<9+r%2;s++){let c=Math.max(0,s-r%2*.5),d=Math.min(9,s+1-r%2*.5),p=j(r,s,t*37),m=e.vertexCount;i(o,l+.392+.087*p,.494-(c+d)*.594,f+.242+p*.069,.306+p*.057,(d-c)*1.188-.011,I[1+Math.floor(p*3.99)],u-t*(.123+p*.066),s===0?(0,n.shingle)(r%4,t):ce(r+s,t),.055*(p-.5),n.finish.roof);for(let n=m*3;n<e.pos.length;n+=3){let r=(t*e.pos[n]-Math.abs(o))/a,i=r<-.26?.71:r>.31?1.56:1.19;e.col[n]*=i,e.col[n+1]=e.col[n+1]*i+.028,e.col[n+2]=e.col[n+2]*i+.016}}d(p,2)}for(let e=0;e<10;e++)i(t*3.858,3.799,-.372-e*.989,1.569,.347,.268,ue,-t*.25,(0,n.hewn)(0,e,!1,!0))}for(let e=0;e<12;e++)i(0,7.215,.062-e*.872,.741,.483,.965,e%2?I[2]:I[1],0,ge,.072,n.finish.roof);for(let e of F){l(0,6.691,e*2.71,4.559,.145,.126,0xb8783c);for(let t=0;t<3;t++){let n=.76+t*.817;c(e*n,6.49-.764*n,.324,.083)}}i(0,7.266,.427,.614,1.038,.601,N,0,n.UNIT.ico);for(let e=0;e<5;e++)o(-2.294,5.86+e*.332,-7.33,.871,.358,.924,e);o(-2.294,7.462,-7.33,1.056,.234,1.093,7),s(-2.294,7.635,-7.33,.601,.217,.673,fe)}function h(){let r=5.651;for(let r of F){let a=n=>{let i=new t.CatmullRomCurve3(n.map(([e,n,r])=>new t.Vector3(e,n,r))),a=n.length===3?4:10;x(e,Array.from({length:a+1},(e,t)=>{let n=t/a,{x:o,y:s,z:c}=i.getPoint(n),l=i.getTangent(n),u=Math.atan2(r*l.x,l.y),d=s+r*.046*Math.sin(o*3)+.04*(r-1)*n;return S(`y`,[0,0,0],c,c*.86,6).map(([e,,t])=>[r*o+e*Math.cos(u),d-e*Math.sin(u),.424+.112*Math.sin(o*3.5)+t])}),(e,t)=>Math.abs(e.x)<1.09?0xb18350:t.y>.29?0xffebbc:t.y<-.48?0xc8965d:0xf0cf97,{capEnd:!0})};i(r*1.126,5.375,.264,.163,.423,.423,M,r*.382,(0,n.hewn)(0,1,!0,!0)),c(r*1.125,5.375,.504,.113),a([[.566,5.128,.267],[1.237,5.382,.206],[1.791,5.595,.168],[2.262,6.026,.12],[2.411,6.497,.088],[2.258+r*.118,6.873,.009]]),a([[1.223,5.362,.154],[1.424,5.84,.088],[1.361+r*.067,6.234,.014]]),a([[1.406,5.811,.081],[1.611,6.071,.046],[1.643,6.29+r*.104,.008]]),a([[1.788,5.61,.124],[2.329,5.764,.088],[2.834+r*.063,5.96,.012]]),a([[2.385,6.32,.098],[2.622,6.493,.054],[2.796,6.69,.009]])}(0,n.turned)(e,`z`,0,r,.401,[[-.284,.946],[-.106,1.044],[.038,1.049],[.126,.982],[.127,.871]],16,M),(0,n.turned)(e,`z`,0,r,.53,[[0,.978],[.073,.944],[.074,.829]],16,N),(0,n.turned)(e,`z`,0,r,.607,[[0,.862],[.039,.813]],16,me);for(let e=0;e<12;e++)c(.939*Math.sin(e*P/6),r+.939*Math.cos(e*P/6),.637,.124);let a=(t,n,r,i,a)=>{let o=(e,o)=>S(`z`,[0,0,0],r*o*.5,i*o*.5,r>.5?16:10).map(([o,s])=>{let c=r>.5?.038*Math.cos(12*o)*Math.abs(s)/i:0;return[t+o*Math.cos(a)-s*Math.sin(a),n+s*Math.cos(a)+o*Math.sin(a)+c,e]});x(e,[o(.634,.92),o(.728,1),o(.821,.83),o(.858,.55)],(e,t)=>t.y<-.46?0xc39460:t.y>.24?0xffebbd:he,{capEnd:!0})};a(0,5.374,.911,.611,0);for(let e of F)a(.194*e,5.948,.254,.43,-e*.092),a(.469*e,5.746,.232,.364,e*.337)}function g(t){let r=-.227,a=3.383;s(t,a,r,1.012,.071,.078,M);for(let o of F){c(t+o*.466,a,r,.128);let s=(e,n)=>[t+o*e,a-n,r+.071*Math.sin(e*10)],l=(t,n,r,i,a)=>o===1?b(e,t,i,r,n,a):b(e,t,n,r,i,a);l(s(0,0),s(.322,0),s(.322,.85),s(0,1.141),me),l(s(.322,0),s(.362,0),s(.362,.857),s(.322,.85),N),l(s(0,1.141),s(.322,.85),s(.362,.857),s(0,1.209),N),i(t+o*.143,2.934,-.098,.099,.224,.056,N,o*-.536,n.UNIT.ico)}for(let e of[.351,.607])i(t,a-e,-.10900000000000001,.112,.226,.062,N,0,n.UNIT.ico)}return{a:e,shell:p,roof:m,seal:h,bar:s,b:i,kit:r,line:l,pin:c,stone:o,tier:d,turn:u,lamp:f,pennant:g}}var{heart:z,oak:B,gold:ye,brass:V,iron:be,ink:xe}=n.ironwildPalette,H=1328436,U=0xffd78a,W=0xa42d23,G=[-1,1],K=Math.PI;function Se({a:e,kit:t,bar:r,b:i,line:a,lamp:o,pin:s,stone:c}){function l(t,l){for(let e of G){i(t+e*1.022,1.106,l,.229,2.212,.269,B,0,(0,n.hewn)(1,e,!1,!0)),c(t+e*1.022,.213,l,.311,.467,.336,3+e),r(t+e*1.022,.773,l,.218,.164,.254,V),i(t,2.313,l+e*.261,2.513,.126,.719,z,0,n.UNIT.box,e*.528);for(let r=0;r<7;r++)i(t+(r-3)*.357,2.44+.028*j(r,e,7),l+e*.263,.354,.158,.762,r%2?H:3494972,0,n.UNIT.box,e*.528,n.finish.roof)}r(t,1.425,l,2.056,1.271,.138,7356967,0,n.finish.planks);for(let e of[.846,2.042])i(t,e,l+.076,2.324,.193,.241,B,0,(0,n.hewn)(0,3,!1,!0));for(let[o,c]of n.BEAST_IDS.entries()){let u=t+(o-1)*.619,d=(e,t,n=0)=>[u+e+.045*(o-1)*(t-1.46),t,l+.151+n],f=d(-.262,1.109),p=d(.262,1.091);b(e,f,p,d(.249,1.851),d(-.247,1.87),o===1?0xffe9ba:U),b(e,f,d(-.21,1.024,.058),d(.194,1.026,.067),p,0xe7aa5f);for(let e of G)s(t+e*1.013,1.044+o*.393,l+.176,.073);s(u,1.809,l+.181,.076),i(u+.15,1.152,l+.184,.101,.103,.04,W,0,n.UNIT.ico);for(let e=0;e<3;e++)r(u-.045,1.149+e*.045,l+.166,.268-.039*e,.012,.018,z);let m=c===`frostfang`?3765411:z;for(let e of G)c===`thornback`&&a(u+e*.096,1.506,u+e*.21,1.714,l+.175,.049,m),c===`frostfang`&&i(u+e*.103,1.461,l+.174,.123,.316,.047,m,K+e*.151,n.UNIT.cone),c===`stonemaw`&&i(u+e*.107,1.503,l+.162,.149,.317,.04,m,-e*.317,n.UNIT.ico);i(u,1.543,l+.177,.277,.214,.067,m,0,n.UNIT.ico)}r(t-1.15,2.083,l+.134,.483,.083,.182,z),o(t-1.281,1.75,l+.159,.688)}function u(){let e=-2.348,t=-3.766;r(e,.544,t,.946,.921,2.425,z),i(e,1.039,t,1.116,.149,2.567,B,0,(0,n.hewn)(2,5));for(let a of G){r(-1.8379999999999999,.53,t+a*.591,.121,.662,1.031,B);for(let e=0;e<3;e++)i(-1.7559999999999998,.318+e*.221,t+a*.591,.082,.071,.111,ye,0,n.UNIT.ico);r(e+a*.399,.531,-2.552,.117,1,.104,V)}r(e,.823,-2.518,.494,.596,.048,H,0,n.finish.cloth),r(e,.538,-2.491,.512,.046,.042,ye);let a=(r,a,o,s,c,l)=>i(e+r,1.319-a*.357+l,t+a,o,.022,s,c,0,n.UNIT.box,.343,n.finish.plain);a(0,0,.929,1.319,z,0),a(0,0,.848,1.232,U,.021);for(let e=0;e<9;e++){let t=.232+.067*Math.sin(e*1.44),n=-.399+e*.093;a(t,n,.156,.094,7966816,.037),a(t-.067,n,.037,.089,5871522,.045),e%2==0&&a(t+.041,n,.062,.061,4415044,.05)}for(let e=0;e<12;e++){let t=-.463+e*.083;a(.162*Math.sin(e*.71),t,.054,.039,e===11?W:9584938,.042),a(-.261+.043*Math.sin(e),t,.095+.081*Math.sin(e),.069,0xaf9852,.039)}for(let r of[-.57,.56])i(e,1.414-r*.357,t+r,.133,.927,.133,U,K/2,n.UNIT.cyl),i(e,1.414-r*.357,t+r,.143,.147,.143,W,K/2,n.UNIT.cyl);for(let e=0;e<3;e++)r(-2.538,1.153+e*.101,-4.702,.425,.084,.378,e%2?W:H);i(-2.131,1.221,-4.683,.164,.218,.164,xe,0,n.UNIT.cyl),i(-2.0919999999999996,1.487,-4.683,.122,.548,.062,U,-.34,n.UNIT.ico),i(-2.146,1.139,-2.825,.288,.063,.288,V,0,n.UNIT.cyl),i(-2.146,1.179,-2.825,.225,.028,.225,U,0,n.UNIT.cyl),i(-2.146,1.203,-2.825,.043,.021,.19,W,0,n.UNIT.ico),o(-2.644,1.367,-2.817,.657)}function d(){r(2.681,.33,-4.077,.651,.551,3.161,z);for(let e of[.126,.614])i(2.681,e,-4.077,.719,.124,3.256,B,0,(0,n.hewn)(2,4,!1,!0));for(let e=0;e<3;e++){let t=-2.888-e*.509,n=.801+e*.077,i=.106+e*.038;for(let e of G)a(2.467,1.539,2.467-i,1.539+e*n*.55,t,.082,B),a(2.467-i,1.539+e*n*.55,2.477,1.539+e*n*.779,t,.071,0xad632f),a(2.477,1.539+e*n*.779,2.683,1.539+e*n,t,.048,V),a(2.683,1.539+e*n,2.625,1.539+e*n*1.08,t,.058,V);r(2.66,1.539,t,.013,n*2,.014,U),r(2.466,1.539,t,.102,.263,.106,e===1?H:U)}for(let e of[.761,1.255])r(2.547,e,-3.391,.255,.087,1.584,V);(0,n.turned)(e,`y`,2.59,1.004,-4.45,[[-.388,.154],[-.268,.196],[.29,.221],[.378,.242]],8,H);for(let e of[.723,1.367])i(2.59,e,-4.45,.45,.081,.45,V,0,n.UNIT.cyl);for(let e=-2;e<=2;e++){let t=2.59+.063*e,a=-4.47+e%2*.061;r(t,1.491,a,.026,.944,.026,B,-e*.093),i(t+.043*e,1.942,a,.088,.211,.079,U,-.093*e,n.UNIT.ico)}for(let e of[-4.918,-5.251])r(2.611,1.716,e,.064,2.377,.067,B),i(2.611,2.963,e,.197,.553,.207,0xa6aaae,0,n.UNIT.ico);for(let e of[-3.2,-4.24])r(2.265,.346,e,.239,.411,.571,6303774,0,n.finish.leather),r(2.116,.433,e,.081,.184,.59,B),i(2.061,.356,e,.044,.09,.092,ye,0,n.UNIT.ico);for(let e=0;e<2;e++)for(let t=0;t<10;t++){let n=t*K/5;r(2.371+.19*Math.cos(n),.699+e*.047,-5.137+.19*Math.sin(n),.137,.047,.057,0xc69858)}}function f(){let o=-2.524,c=-2.153;(0,n.turned)(e,`y`,o,.081,c,[[0,.247,.161],[.102,.318,.227],[.556,.291,.201],[.681,.227,.145]],8,5398843,K/8),i(o,.539,-2.016,.532,.313,.187,8471076,0,(0,n.hewn)(0,3,!1,!0),0,n.finish.leather),i(o,.819,c,.251,.794,.254,0xaf7743,K/2,n.UNIT.cyl);for(let e of G)r(o+e*.168,.407,-1.94,.061,.595,.061,z),s(o+e*.168,.479,-1.908,.08),i(o+e*.201,.819,c,.268,.067,.266,z,K/2,n.UNIT.cyl);(0,n.supplyKit)(e,t).sack(-4.516,.028,-1.029),i(-4.864,.309,-2.205,.798,.601,.593,z,0,(0,n.hewn)(0,1,!1,!0)),i(-4.864,.648,-2.205,.842,.227,.642,B,0,(0,n.hewn)(0,3,!1,!0));for(let e of G)r(-4.864+e*.286,.411,-1.897,.07,.673,.075,V);r(-4.864,.546,-1.856,.134,.199,.077,ye);for(let e of G)for(let t=0;t<3;t++){let n=e*(2.76+.043*t);a(n,.032,n+e*(.103*t-.084),.244+t%2*.093,-.158,.026,6651444)}[[-2.66,-1.57,-.72,.31,1.49,2.624],[-2.51,-1.83,-.98,-.02,.73,1.72,2.49],[-2.172,-1.31,-.37,.72,1.578,2.236]].forEach((t,n)=>{for(let r=1;r<t.length;r++){let i=(t[r]+t[r-1])*.5,a=.025+.512*n,o=(t[r]-t[r-1])*.492,s=.245+.031*j(r,n,94),c=[[-.96,-.69],[-.59,-.96],[.77,-1],[.98,-.46],[.96,.77],[.44,.96],[-.72,.99],[-1,.52]],l=(e,t)=>c.map(([c,l],u)=>[i+c*o*t+.042*(j(u,r,n)-.5),e,a+s*l*t+.039*Math.sin(u+n+r)]),u=.051-.008*n+.009*j(r,4,n),d=[9864823,0xa29786,8812911,0xafa08b][(r+n*2)%4];if(x(e,[l(-.06,1),l(u-.032,.998),l(u,.871)],(e,t)=>t.y>.91?d:t.y>.22?0xb9a68d:6443845,{capEnd:!0}),Math.abs(i)>1.56)for(let n of G){let i=t[r-1];y(e,[i-.031,.037,a],[i+.032,.036,a],[i+.08*n,.15+.041*n,a+.029],6715958)}}})}function p(){for(let t of G)for(let r=0;r<5;r++){let a=t*(2.86+.257*r),o=-.188+.184*Math.sin(r*3+t);i(a,.036,o,.549,.185,.372,r%2?5596211:7042623,0,n.UNIT.ico,0,n.finish.leaf);for(let t=0;t<4;t++){let n=r+t*2.4,i=Math.cos(n),s=Math.sin(n),c=(e,n)=>[a+.36*e*i-n*s,.068+(.36+.061*t)*e*(1.7-e),o+.33*e*s+n*i];for(let n of G)for(let r of[.14,.37,.6])y(e,c(r,0),c(r+.21,n*.082),c(r+.38,0),t%2?7441718:4218409)}}for(let e=0;e<3;e++)for(let t=0;t<3-e;t++){let r=-3.739-e*.163-t*.317;i(r,.19+.292*e,-2.961,.331,1.794,.331,z,0,n.UNIT.cyl,K/2),i(r,.19+.292*e,-2.055,.261,.02,.261,0xc2824d,0,n.UNIT.cyl,K/2)}i(-4.584,.292,-2.575,.621,.566,.621,B,0,n.UNIT.cyl),i(-4.584,.589,-2.575,.571,.039,.571,0xd89961,0,n.UNIT.cyl);for(let t of[-5.169,-3.581,3.593,3.967,-2.801,2.823]){let a=Math.abs(t)<3?-.38:-.682;for(let n=0;n<7;n++){let r=n*2.399,i=.238+.226*j(n,27,77),o=.168+.312*j(n,24,9),s=(e,n)=>[t+i*e*Math.cos(r)-n*Math.sin(r),.052+o*(1.91*e-e*e*1.21),a+i*e*Math.sin(r)+n*Math.cos(r)],c=n%2?5403945:8558901;for(let t of G){let n=s(.514,.053*t);y(e,s(0,0),n,s(.669,0),c),y(e,s(.669,0),n,s(1,0),c),y(e,s(.669,0),n,s(.652,.099*t),c)}}if(Math.abs(t)<3)continue;let o=t>0?-1.307:-.992;c(t,.138,o,.639,.385,.552,Math.round(9*t));for(let e=0;e<6;e++){let a=j(e,13,Math.round(t*10)),s=t+.521*(a-.5);if(i(s,.268,o+.221,.119,.591,.111,e%2?7508536:4420144,e-3.2,n.UNIT.ico,0,n.finish.leaf),e%3==0){r(s,.392,o+.288,.021,.731,.018,7508536);for(let e=0;e<5;e++)i(s,.48+.07*e+a*.137,o+.293,.154-e*.02,.143,.124,e%2?0x9d73df:9002702,0,n.UNIT.ico,0,n.finish.plain)}}}}return{desk:u,board:l,rack:d,woods:p,expedition:f}}var{heart:q,brass:J,iron:Ce}=n.ironwildPalette,Y=7950388,X=4271393,Z=0xffbc4c,we=0xffedbb,Te=1459254,Q=[-1,1],Ee=[{id:`thornback`,u:-1.81},{id:`frostfang`,u:0},{id:`stonemaw`,u:1.81}],$=-6.38;return e.lodgeArt=ve,e.huntingLodge=function(e,r,i){let a=(0,n.site)(`lodge`),o=(t,i,o,s,c,l=0)=>e.col.addBox(...r.w(t,i),o/2,s/2,a.yaw,r.y0+l,r.y0+c,n.MAT_WOOD);e.paths.push([...r.w(0,-5.29),4.54,3.46]),o(0,-9.29,6.33,.26,4.14),o(0,-5.29,7.86,9.856,7.29,4.13);for(let e of Q)o(3.15*e,-5.29,.27,8,4.14),o(3.11*e,-.988,.651,.686,4.14);o(-2.36,-3.78,.97,2.4,.934,.064),o(2.57,-4.077,.874,3.164,.688),o(-4.39,-1.36,2.064,.309,2.126),o(-4.139,-2.959,1.364,1.762,.893);for(let{u:e}of Ee)o(e,$,1.21,.91,1.14,.07);if(!n.GeoAcc.geometryEnabled)return;let s=e.miniature?e.acc(a.x,a.z):new LodgeSix.LodgeHall,c=s.vertexCount,l=ve(s),{shell:u,roof:d,seal:f,pennant:p,turn:m,bar:h,b:g,stone:_,line:v,pin:y,lamp:b,tier:w}=l,T=Se(l);u();for(let{u:e}of Ee)h(e,.705,$,1.057,1.289,.816,X);w(c,0);let ee=s.vertexCount-c,E=s.vertexCount,te=E;f();let D=s.vertexCount;m(E,0,.025,.34);for(let e of Q){let t=s.vertexCount;g(e*3.121,2.19,-.883,.714,4.194,.813,Y,0,(0,n.hewn)(1,e+3));for(let n=t*3;n<s.pos.length;n+=3){let t=s.pos[n+1]/4.28;s.pos[n]+=(s.pos[n]-e*3.121)*(.173-.237*t)+e*.035*Math.sin(t*5),s.pos[n+2]+=.05*Math.sin(t*3.6)}let r=(t,n,r,i)=>S(`y`,[e*(3.18+i),t,-.879],n,r,9,{rot:.23,jitter:.083,seed:16+e,lift:n=>t<0||t>.9?0:.083*Math.sin(n*3+e)});x(s,[r(-.06,.661,.613,.04),r(.215,.744,.684,.02),r(.59,.687,.645,-.03),r(.794,.607,.571,-.015),r(.963,.493,.462,-.052)],(e,t)=>e.y<.23?6709836:t.y>.41?0xb9a590:t.z>.43?9734008:7696232,{capEnd:!0}),g(e*3.121,1.028,-.886,.819,.217,.94,J,0,(0,n.hewn)(1,3,!0,!0)),g(e*3.121,3.816,-.886,.827,.345,.947,J,0,(0,n.hewn)(1,4,!0,!0));for(let t of[1.028,3.816])y(e*3.121,t,-.382,.157);for(let[t,r,i,a]of[[3.09,2.563,2.678,3.219],[2.678,3.219,2.103,3.684],[2.103,3.684,1.438,3.896]])g(e*(t+i)/2,(r+a)/2,-.805,Math.hypot(t-i,a-r)+.147,.434,.528,Y,-e*Math.atan2(a-r,t-i),(0,n.hewn)(0,Math.floor(t*7)));v(2.448*e,4.213,.144*e,6.253,-.327,.222,Y),v(2.916*e,4.053,0,6.653,-.306,.194,q),h(e*3.153,3.987,-5.168,.445,.458,8.857,q),h(e*3.153,.47,-5.168,.416,.638,8.773,q);for(let t=0;t<5;t++)h(e*3.153,2.079,-1.337-t*1.99,.499,4.143,.252,q)}g(0,4.233,-.065,5.286,1.087,.574,q,0,(0,n.hewn)(0,5)),h(0,5.756,-.128,.331,2.032,.309,Y),w(E,0),i(r,a.name,0,4.212,.239,4.397),d(),E=s.vertexCount;for(let e of Q){for(let t of[-.935,-5.293,-9.11])g(e*3.767,3.381,t,1.598,.334,.395,Y,e*.764,(0,n.hewn)(0,2,!1,!0)),h(e*3.932,3.856,t,1.437,.197,.366,X);h(e*4.238,3.83,-5.185,.289,.283,9.738,X),v(e*1.18,3.891,e*2.014,4.976,-.198,.178,Y)}for(let e of Q){g(0,4.224+e*.507,.244,5.061,.18,.342,Y,0,(0,n.hewn)(0,e+2)),g(e*2.417,4.224,.238,.269,1.066,.307,J,0,(0,n.hewn)(1,1,!0,!0));for(let t of[3.877,4.576])y(e*2.417,t,.437,.175);p(e*3.122);for(let n=0;n<4;n++){let r=-2.306-n*1.992;g(e*3.319,2.26,r,.08,1.49,1.22,new t.Color(1.32,.649,.163)),_(e*3.169,.39,r,.879,.864,2.035,n+e)}for(let t of[1.187,3.25])h(3.069*e,t,-5.227,.503,.218,8.016,Y);for(let t of[-1.617,-4.857,-8.76])v(e*3.104,3.846,0,6.597,t,.239,q),v(e*3.096,2.83,e*2.014,4.058,t,.189,Y);for(let t of[.134,1.031,1.824,2.604])h(t*e,2.512,-9.476,.18,4.951-t*.491,.194,q);h(e*3.115,2.139,-9.298,.419,4.269,.455,Y);for(let t of[-1.582,-5.265,-8.694])e===1&&h(0,4.025,t,6.296,.231,.284,q),h(e*2.187,3.716,t,.059,.697,.061,Ce),b(e*2.187,3.159,t,.826)}b(0,3.444,-.413,.821);for(let e of[-2.187,2.187])r.hang?.(e,4,-4.89,1.2);for(let e of[-1.582,-5.265,-8.694])h(0,4.17,e,6.46,.159,.407,Y);for(let e=0;e<21;e++)h(0,.03,-.923-e*.408,6.292,.061,.406,e%2?Y:9986109,0,n.finish.planks);h(0,.068,-3.396,2.65,.024,5.43,1386275);for(let e of Q)h(e*.599,.079,-3.396,1.201,.024,5.39,2253381,0,n.finish.cloth),h(e*1.239,.079,-3.396,.128,.024,5.39,1523249,0,n.finish.cloth);for(let e of Q){for(let t of[1.177,1.266])h(e*t,.096,-3.396,t>1.2?.046:.022,.009,5.379,Z);for(let t of[-.783,-5.863])h(e*.592,.098,t,1.196,.008,.033,Z);for(let t=0;t<3;t++)_(e*(.48+t*.946),-.046,-.482,.948,.171,.436,t);h(e*2.527,2.125,-9.088,.254,4.211,.224,q),v(e*2.473,3.341,e*1.729,4.178,-9.061,.167,Y)}T.board(-4.39,-1.36),w(E,1),E=s.vertexCount;for(let{u:e,id:a}of Ee){g(e,.634,$,1.18,1.093,.929,X,0,(0,n.hewn)(1,Math.round(e*4))),h(e,.642,-5.917,1.054,.863,.049,Te);for(let t of[.193,1.141]){g(e,t,$,1.254,.181,1.019,Y,0,(0,n.hewn)(0,4,!1,!0)),h(e,t+.086,$,1.259,.038,1.026,J);for(let n of Q)y(e+n*.558,t,-5.836)}for(let t of Q)h(e+t*.568,.653,-5.9319999999999995,.086,.778,.129,J);for(let t of Q)v(e+t*.476,.412,e+t*.345,.963,-5.899,.053,Y);g(e,1.281,$,1.038,.111,.832,Te,0,n.UNIT.cyl),g(e,1.324,$,.91,.029,.759,new t.Color(1.21,.587,.122),0,n.UNIT.cyl),i(r,n.BEASTS[a].name,e,.76,-5.87,.89)}for(let e of[-1.389,-4.959]){for(let t of Q)g(.147*t,.105,e,.087,.013,.261,Z,0,n.UNIT.ico,0,n.finish.brass),g(.069*t,.105,e-.131,.084,.013,.173,Z,0,n.UNIT.ico,0,n.finish.brass);g(0,.105,e+.101,.267,.014,.223,Z,0,n.UNIT.ico,0,n.finish.brass)}h(0,5.719,-8.541,3.023,.186,.212,q),h(0,6.077,-8.533,.218,1.127,.219,Y);let ne=s.vertexCount;(0,n.pennon)(s,l.kit,0,3.949,0,1.556),C(s,ne,new t.Matrix4().makeScale(1,1,.174).setPosition(0,0,-9.131));for(let e of Q){h(e*2.179,2.636,-9.061,1.012,2.991,.127,Te,0,n.finish.planks);for(let t of[1.21,4.106])h(e*2.179,t,-8.943,1.093,.143,.172,Y);for(let t of[1.624,2.721])h(e*t,2.636,-8.928,.104,3.069,.177,Y);for(let t of Q)v(e*2.174,2.237,e*2.174+t*.312,2.939,-8.927,.066,J)}for(let e of Q){v(0,6.445,e*2.795,4.113,-8.987,.226,q);for(let t=0;t<2;t++)h(e*(.871+t*.819),2.031,-9.133,.138,4.123,.069,X);h(e*1.402,1.119,-9.119,2.789,.153,.132,q)}T.expedition(),T.desk(),T.rack(),T.woods();for(let e of Q)for(let r=0;r<4;r++){let i=-2.306-r*1.992;for(let t of Q)h(e*3.389,2.26,i+t*.67,.321,1.858,.155,q),g(e*3.424,2.26+t*.822,i,.456,.174,1.699,Y,0,(0,n.hewn)(2,r,!1,!0));h(e*3.405,2.26,i,.105,1.54,.067,q),h(e*3.405,2.437,i,.132,.081,1.27,q),g(e*2.993,2.219,i,.069,1.271,.968,new t.Color(1.21,.531,.108));for(let t of[1.54,2.216,2.893])h(e*2.928,t,i,.101,.092,1.093,q);for(let t of[-.508,0,.508])h(e*2.928,2.218,i+t,.097,1.392,.079,q)}if(w(E,2),s instanceof n.Architecture){s.occlude(!0);for(let e=0;e<s.pos.length;e+=3){let t=s.pos[e],n=s.pos[e+1],r=s.pos[e+2],i=(e,i,a)=>Math.max(0,1-((t-e)**2+(n-i)**2+(r-a)**2)*.47)**2,a=.43*i(1.55,1.41,-1.6)+.55*i(-2.48,1.43,-2.98)+.62*i(-5.43,1.7,-1.08)+.208*i(Math.round(t/1.81)*1.81,1.46,-6.02)+.25*i(0,3.51,-.129),o=(.62+.38*Math.min(1,Math.max(0,n)*3))*(s.nor[e+1]<-.4?.69:1),c=s.col[e],l=s.col[e+1],u=s.col[e+2];if(e>=te*3&&e<D*3&&u>.086&&c>u&&l>u){let t=.126+.116*Math.max(0,s.nor[e+1]);s.col[e]=c*1.26+t,s.col[e+1]=l*1.09+t*.712,s.col[e+2]=u*.87+t*.376;continue}let d=c>l*1.48&&l>u*1.24&&c<.82;s.col[e]=c*o*(d?.81:1)+a*.262+.006,s.col[e+1]=l*o+a*.154+.007,s.col[e+2]=u*o+a*.062+.01}s.shadeLodge(te,D,-6.38)}const lodgeOrigin=a;if(m(c,a.x,r.y0,a.z,a.yaw),s instanceof n.Architecture){let t=s.mesh(),n=t.geometry;LodgeSix.lodgeWash(t,lodgeOrigin,r.y0);t.name=`Ironwild Lodge`;let i=0;t.onBeforeShadow=()=>{i=n.drawRange.count,n.setDrawRange(0,Math.min(i,n.userData.ranges[0]))},t.onAfterShadow=()=>n.setDrawRange(0,i),n.userData.skyline=ee,n.userData.detailScale=.55,n.userData.lowDetailScale=.41,e.world.scenery.add(t),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(n);let[a,o]=r.w(-2.294,-7.33);e.world.smokers.push({x:a,y:r.y0+7.784,z:o,kind:`chimney`})}},e.showSpecimens=function(e,r,i){let{x:a,z:o,yaw:s}=(0,n.site)(`lodge`),c=Math.cos(s),l=Math.sin(s);for(let{id:u,u:d}of Ee){if(!i.includes(u))continue;let f=(e,t,n=0)=>[a+(d+e)*c+($+n)*l,r+1.344+t,o-(d+e)*l+($+n)*c];e.prim(n.UNIT.cyl,...f(0,.045),.842,.09,.842,Z),e.prim(n.UNIT.cyl,...f(0,.093),.733,.049,.733,X);for(let t of Q)e.prim(n.UNIT.ico,...f(.297*t,.162,.123),.093,.226,.121,Z,0,s,-t*.237);if(u===`thornback`){e.prim(n.UNIT.ico,...f(0,.546),.809,.741,.632,9983787,0,s);let t=(e,t,n)=>S(`y`,f(0,e,n),t,t*.76,8);x(e,[t(.268,.164,.266),t(.37,.244,.288),t(.511,.208,.232),t(.616,.172,.166)],(e,t)=>t.y>.31?we:0xc99559,{capStart:!0,capEnd:!0});for(let t of Q){let r=(e,n,r)=>S(`y`,f(.139*t,e,r),n,n,6);x(e,[r(.335,.051,.393),r(.222,.037,.411),r(.163,.006,.378)],we,{capEnd:!0});for(let r=0;r<3;r++)e.prim(n.UNIT.ico,...f(.228*t,.782,.14-.166*r),.149,.414-.048*r,.194,r%2?0xb67131:7619368,-.4,s,-t*.416)}for(let t=0;t<3;t++){e.prim(n.UNIT.ico,...f(0,.781-t*.051,.231-t*.216),.463,.371,.286,0x9e5f2e,.338,s);for(let r of Q)e.prim(n.UNIT.ico,...f(.293*r,.633-t*.068,.18-t*.187),.397,.392,.299,t%2?7684646:0xb37338,.14,s,r*.537)}for(let t of Q)e.prim(n.UNIT.ico,...f(.189*t,.561,.306),.162,.114,.127,3611938,0,s,.29*t),e.prim(n.UNIT.ico,...f(.088*t,.369,.456),.068,.103,.057,5714729,0,s);for(let t of Q){let r=(e,n,r)=>S(`y`,f(t*e,n),r,r,8);x(e,[r(.252,.388,.133),r(.467,.431,.129),r(.596,.614,.085),r(.59,.826,.037)],(e,t)=>t.y>0?we:0xe0b980,{capEnd:f(t*.501,.993)}),e.prim(n.UNIT.cyl,...f(t*.235,.189),.322,.118,.322,X,0,s,-.58*t)}}else if(u===`frostfang`){e.prim(n.UNIT.ico,...f(0,.627),1.123,.349,.514,0xc9ecff,0,s),e.prim(n.UNIT.cyl,...f(0,.308,-.144),.112,.417,.117,J,0,s);for(let t=-3;t<=3;t++){let r=Math.abs(t);e.prim(n.UNIT.ico,...f(.136*t,.699-.02*r,.187),.19,.169,.162,r%2?0xb5ebff:0xf0fbff,0,s,-.172*t)}for(let t of Q){let r=(e,n,r,i)=>S(`y`,f(t*e,n,i),r,r,7);x(e,[r(.336,.708,.15,.052),r(.434,.531,.126,.117),r(.431,.287,.081,.165),r(.332,.176,.034,.204)],(e,t)=>t.z>.34?6605292:0xd9faff,{capEnd:f(.218*t,.117,.236)});for(let r=0;r<3;r++)e.prim(n.UNIT.ico,...f(t*(.067+.123*r),.572,.196),.133,.279,.161,9096942,0,s,.155*t)}for(let t=-2;t<=2;t++){let n=.642-.152*Math.abs(t),r=t?.111:.154,i=(e,r)=>S(`y`,f(t*(.09+.102*e),.531+n*e,t%2?.021:-.061),r,r,6);x(e,[i(0,r*.76),i(.68,r),i(.985,.012)],(e,n)=>n.y>.28?0xc6f9ff:t%2?4691162:4508655,{capEnd:!0})}}else{let r=e.vertexCount;oe(e,u);for(let t=r*3;t<e.col.length;t+=3)e.col[t]+=.067,e.col[t+1]+=.049,e.col[t+2]+=.033;for(let t of Q)e.prim(n.UNIT.ico,t*.79,.235,-1.389,.56,.18,.12,3612180,0,-t*.43,t*.45),e.prim(n.UNIT.ico,t*.72,.219,-1.451,.24,.124,.084,0xffbd48),e.prim(n.UNIT.ico,t*.72,1.366,-.32,.61,1.29,.53,0xcb852c,0,0,-t*.46);C(e,r,new t.Matrix4().makeRotationY(s+Math.PI).scale(new t.Vector3(.321,.342,.317)).setPosition(...f(0,.474)))}}},e})({},__three,__live);;return V5Lodge})(LodgeThree,{MAT_WOOD:1,BEAST_IDS:["thornback","frostfang","stonemaw"],Architecture:z,finish:R,UNIT:p,GeoAcc:h,ironwildPalette:Xt,architectureKit:Zt,site:Ve,BEASTS:Ye,turned:I,hewn:F,pennon:an,artisanKit:An,shingle:Sn,supplyKit:er})}function $o(e,t,n){return getLodgeArt().huntingLodge(e,t,n)}function es(e,t,n){return getLodgeArt().showSpecimens(e,t,n)}function unusedPreviousSpecimens(e,t,n){let{x:r,z:i,yaw:a}=Ve(`lodge`),s=Math.cos(a),l=Math.sin(a);for(let{id:u,u:d}of Zo){if(!n.includes(u))continue;let f=(e,n,a=0)=>[r+(d+e)*s+(Qo+a)*l,t+1.344+n,i-(d+e)*l+(Qo+a)*s];if(e.prim(p.cyl,...f(0,.045),.842,.09,.842,qo),u===`thornback`)for(let t of Xo){let n=(e,n,r)=>c(`y`,f(t*e,n),r,r,8);o(e,[n(.14,.06,.133),n(.31,.26,.13),n(.39,.58,.083),n(.32,.82,.037)],(e,t)=>t.y>0?Jo:0xe0b980,{capEnd:f(t*.206,1.016)}),e.prim(p.cyl,...f(t*.235,.18),.322,.118,.322,Ko,0,a,-.58*t)}else if(u===`frostfang`)for(let t=-2;t<=2;t++){let n=1.06-.264*Math.abs(t),r=t?.115:.19,i=(e,r)=>c(`y`,f(t*(.09+.102*e),.085+n*e,t%2?.112:0),r,r,6);o(e,[i(0,r*.76),i(.68,r),i(.985,.012)],(e,n)=>n.y>.28?0xc6f9ff:t%2?4691162:4508655,{capEnd:!0})}else{e.prim(p.ico,...f(0,.38),1.014,.8,.791,6641235);for(let t of Xo)e.prim(p.ico,...f(.28*t,.48),.46,.81,.526,9732202,0,a,-t*.47);e.prim(p.ico,...f(0,.726,.096),.55,.946,.49,new oe(2.4,.82,.084),0,a,.2),e.prim(p.ico,...f(.11,.392,.316),.251,.421,.266,0xffb62c,0,a,-.33)}}}var ts={x:36.2,z:-24.5,floor:.34,rail:8.13},ns={x:43.35,z:ts.z,floor:.16,travel:3.2},rs=8733739,is=0xbe7640,as=5253409,os=3487036,ss=0xb56b30,cs=0xf5bb53,ls=3561833,us=0x9b2425,ds=8417636,fs=0xffdb8f,ps=new oe(2.9,1.37,.18),ms=[-1,1];function hs(e,t){let{x:n,z:r}=ts,i=e.frame(n,r,0),a=e.acc(n,r),o=i.y0;e.paths.push([39.5,-24,7.2,8]);let s=(e,t,i,s)=>{for(let c=0;c<12;c++){let l=c*Math.PI/6;a.box(n+e+Math.cos(l)*s,o+t+Math.sin(l)*s,r+i,s*.38,s*.26,s*.32,ss,0,0,l)}for(let[c,l,u]of[[2,.32,ss],[1.56,.36,os],[.76,.45,cs],[.35,.52,as]])a.prim(p.cyl16,n+e,o+t,r+i,c*s,l*s,c*s,u,Math.PI/2);for(let c=0;c<3;c++)a.box(n+e,o+t,r+i,s*1.64,s*.14,s*.4,ss,0,0,c*Math.PI/3)};i.box(0,-.27,0,7.6,.39,6.66,ds,!1);for(let[e,t,i,s]of[[2.87,.12,.08,os],[2.84,.2,.04,ss],[2.77,.24,.08,os],[2.42,.32,.02,ds]])a.prim(p.cyl16,n,o+t+i/2,r,2*e,i,2*e,s);for(let e=0;e<32;e++){let t=e*Math.PI/16;a.box(n+Math.sin(t)*2.58,o+.323,r+Math.cos(t)*2.58,.1,.02,e%4?.13:.27,e%4?ss:fs,0,t)}e.col.addBox(n,r,3.6,3.12,0,o,o+7.65,2),i.box(0,0,-3.33,7.61,8.63,.3,as,!0,1);for(let e=-8;e<=8;e++)i.box(e*.41,.1,-3.155,.379,8.54,.09,e%3?rs:7420457,!1);i.box(0,.2,-2.97,4.1,2,.48,ds,!1),i.box(0,.56,-2.69,3.55,1.23,.19,os,!1);for(let e=-6;e<=6;e++)i.box(e*.246,.73,-2.59,.137,.89,.092,ps,!1);i.cyl(-2.52,0,-3.88,.57,10.68,os,!0);for(let e of[8.4,9,10.35])i.cyl(-2.52,e,-3.88,.67,.18,ss,!1);e.world.smokers.push({x:n-2.52,y:o+10.74,z:r-3.88,kind:`chimney`});for(let e of ms){let t=e*3.62;for(let e of[-3.25,3.06]){i.box(t,0,e,.41,8.93,.51,rs,!0,1),i.box(t,-.12,e,.66,.91,.78,ds,!1);for(let n of[.72,2.75,6.11,8.45])i.box(t,n,e,.511,.282,.609,os,!1),i.box(t,n+.049,e,.526,.061,.625,ss,!1),i.box(t,n+.146,e+.303,.094,.09,.052,cs,!1);i.beam(t,6.45,t*.53,8.29,e,.234,is),i.beam(t,8.74,0,10.37,e+.41,.283,as)}i.box(t,8.15,0,.61,.59,7.61,as,!1),i.box(t,1.15,0,.24,.31,6.12,rs,!1),i.box(t,0,0,.29,.77,6.22,ds,!1);for(let e=0;e<7;e++)i.box(t,.71,-2.83+e*.946,.284,.59,.172,os,!1);i.banner(t,6.55,3.49,1.08,us),i.hang?.(t*.813,8.42,3.03,1.95),i.hang?.(t*.814,5.44,-2,1.28),s(t*.86,8.67,3.532,.512),s(t*.65,5.95,-2.958,.955),i.beam(e*4.04,8.81,0,10.63,3.94,.135,cs)}i.box(0,8.33,3.15,7.6,.51,.58,as,!1),i.box(0,8.01,0,7.72,.43,.35,os,!1),i.box(0,ts.rail,0,7.91,.098,.56,ss,!1),i.box(0,8.59,0,8.08,.15,7.72,rs,!1);for(let e of[-2.54,-1.35,1.35,2.54])i.box(0,8.47,e,7.37,.19,.16,as,!1);for(let e of[-3.26,3.26])i.box(e,8.26,0,.24,.25,.8,ss,!1);i.prism(0,8.74,0,8.18,1.77,7.78,ls),i.box(0,10.44,0,.22,.22,8.13,ss,!1),t(i,Ve(`mechs`).name,0,8.78,3.97,4.93);for(let e of ms)i.box(e*2.32,.61,3.34,2.58,.126,.14,is,!1),i.box(e*2.32,.2,3.34,2.58,.12,.12,as,!1),i.box(e*1.03,0,3.34,.172,.81,.168,os,!1),i.box(e*1.03,.79,3.34,.201,.061,.194,ss,!1);i.box(-2.23,.01,4,1.44,.92,.64,as,!0,1),i.box(-2.23,.93,4,1.6,.105,.72,is,!1);for(let e=-1;e<=1;e++){let t=-2.23+.205*e;i.box(t,1.04,4,.114,.045,.41,os,!1),i.cyl(t,1.08,4+e*.143,.027,.137,ss,!1),i.cyl(t,1.22,4+e*.143,.051,.078,e?ls:us,!1)}Le(i,-2.82,1.1,3.94,.83),t(i,`Assembly`,0,.535,3.4,1.84),i.box(0,.02,3.36,1.68,.58,.13,as,!1);let c=e.frame(ns.x,ns.z,0);c.box(0,-.12,0,5.9,.22,12.8,ds,!1),e.col.addBox(ns.x,ns.z,2.94,6.34,0,o,o+5.79,2);for(let e=-6;e<=6;e++){c.box(0,.1,e*.96,5.38,.06,.939,e%2?6575958:7430496,!1);for(let t of ms)c.box(t*1.8,.16,e*.96,.55,.016,.08,fs,!1),c.box(t*2.25,.164,e*.96,.222,.017,.55,os,!1)}for(let e of ms){c.box(e*1.29,.164,0,.075,.018,12.39,cs,!1),c.box(e*2.79,.58,0,.138,.13,12.62,is,!1),c.box(e*2.79,.2,0,.127,.129,12.62,os,!1),c.box(0,.5,e*6.26,5.55,.12,.15,as,!1);for(let t=-3;t<=3;t++){let n=e*2.79,r=t*2.073;c.box(n,0,r,.223,.77,.233,as,!1),c.box(n,.69,r,.252,.124,.25,ss,!1),Math.abs(t)===3&&(c.cyl(n,.81,r,.098,1.369,os,!1),c.box(n-e*.21,2.15,r,.702,.127,.136,is,!1),c.cyl(n-e*.432,1.502,r,.062,.624,os,!1),c.cyl(n-e*.432,1.57,r,.226,.054,ss,!1),a.prim(p.cone,ns.x+n-e*.432,o+1.764,ns.z+r,.429,.366,.429,cs),Le(c,n,2.26,r,.81))}}t(c,`Stride trials`,0,.56,6.41,2.62)}function gs(e,t,n,r,i){return i.map(([i,a,o],s)=>{let c=e===`fish`?1.73:e===`herb`?1.65:2.1;return{source:e,name:t,directions:n,verb:r,x:i,z:a,yaw:o,key:e+(s+1),cx:i-c*Math.sin(o),cz:a-c*Math.cos(o),deck:e===`fish`?2.15:void 0}})}var _s=Math.PI/2,vs=[...gs(`wood`,`Mill Grove`,`Through the west gate, south of the training grounds`,`Cut timber`,[[-36,7,_s],[-36,13,_s]]),...gs(`ore`,`Copper Cut`,`Between the infirmary and the west wall`,`Mine ore`,[[-25,-16,_s],[-25,-23,_s]]),...gs(`herb`,`Sorrel’s Garden`,`West of the main avenue, near the tailor`,`Pick herbs`,[[-6.4,14.3,_s],[-10.9,16,0]]),...gs(`fish`,`East Bridge`,`Follow the north road past the motor pool`,`Haul fish trap`,[[112.9,-40,0],[122.2,-40,Math.PI]]),...gs(`scrap`,`Breaker’s Yard`,`Beyond the east gate, beside the motor pool`,`Salvage parts`,[[36.5,-6,_s],[36.5,4.5,_s]])],ys=e=>vs.find(t=>t.key===e);function bs(e,t){let n,r=2.78**2;for(let i of vs){let a=(e-i.cx)**2+(t-i.cz)**2;a<r&&(n=i,r=a)}return n}var{cos:xs,sin:Ss}=Math,Cs=e=>S(e,13,46);function ws(e=!1){let t=new ue,n=new Xe,r=new h;r.prim(p.cyl16,0,.092,0,2.36,.22,2.36,5649958),r.prim(p.cyl16,0,.108,0,2.54,.191,2.54,4468793);let i=e=>(e+.18*Cs(e%11))*w/11;for(let e=0;e<11;e++){let t=L(e).attributes.position,a=.38+Cs(e+10)*.058;for(let r=0;r<t.count;r++){let o=t.getX(r)+.5,s=t.getY(r)+.5,c=t.getZ(r),l=i(e)+(i(e+1)-i(e))*(.012+o*.976),u=1.194+.36*c;n.index.push(n.vertex([u*Ss(l),s*a-.045,u*xs(l)],e%3?0xab8e7f:0xbba18e,.42+.71*s,.54+o*.41,.54+.25*s+.078*c))}let o=i(e)+.16;for(let t=0;t<3;t++){let n=o+t*.061;r.prim(p.ico,1.36*Ss(n),.04+Cs(t+e)*.061,1.36*xs(n),.14,.124,.06,e%3?6582320:7496274,0,n,.41)}}let a=g.clone(),o=Se(new Oe().load(kt),Ne()).g.sub(.487).mul(2.26).add(1.064).clamp(.53,1.69);a.colorNode=g.colorNode.mul(o),t.add(new he(n.build(),a),new he(r.build(),g));let s=new Xe;function c(e,t,n,r,i,a,o,c,l=!1){let u=[];for(let d of[0,.54,1]){let f=[-1,0,1].map(u=>{let f=a*u*(d===0?.1:d===1?l?.57:.055:1),p=t+d*o+(1-u*u)*a*.38+i*(l?-.16:.22)*Ss(d*Math.PI);return s.vertex([e+i*d*xs(r)-f*Ss(r),p,n+i*d*Ss(r)+f*xs(r)],c,.42+.77*d+.12*u,0,0,(l?.007:.046)*d,(l?.05:.29)*d)});u.length&&s.join(u,f,!1),u=f}}let l=e?18:34;for(let e=0;e<l;e++){let t=e*w/l,n=.77+.23*Cs(e),r=n*xs(t),i=n*Ss(t),a=.33+.11*Cs(e+45);for(let n=0;n<6;n++)c(r,.214,i,t+n*2.4,.21+.12*Cs(n+e),n===5?.026:.105,a-.25+Cs(e+n)*.12,[5210159,8823606,3106607][n%3]);if(e%4==0)for(let e=0;e<5;e++)c((1+e*.082)*xs(t),.438-e*e*.011,(1+e*.082)*Ss(t),t+(-1)**e*.81,.19,.076,-.077,7508530);if(e%3==0)continue;let o=a+.125,u=[];for(let e of[.2,o+.018]){let t=[0,1,2].map(t=>s.vertex([r+.012*xs(t*w/3),e,i-.012*Ss(t*w/3)],6193196,.85,0,0));u.length&&s.join(u,t),u=t}for(let n=0;n<5;n++)c(r,o,i,t+n*w/5,.112,.062,.043,e%2?0xffecc1:0xff8290,!0);for(let e=0;e<3;e++)c(r,o+.015,i,e*w/3,.042,.033,.026,0xffae24,!0)}return t.add(new he(s.build(),_)),t.children.forEach(e=>e.receiveShadow=!0),t}function Ts(e){let{x:t,z:n}=Ve(e);return[t,n]}var Es={...Ge,id:`warcamp`,name:`The Warcamp`,size:400,description:`Golden Crown headquarters in the high valley.`,biome:`Woodland settlement`,terrain:{...Ge.terrain,base:1.8,amp:12,border:96,peakLine:41,river:{x:116,a1:6,f1:Math.PI/40,a2:3,f2:Math.PI/80,p2:Math.PI/2,ford:65},hills:[{x:-74,z:-112,h:31,r:39},{x:74,z:-148,h:52,r:43},{x:-132,z:91,h:25,r:39},{x:5,z:89,h:9,r:26}]},hq:[{x:-248,z:0},{x:248,z:0}],koth:0,objectives:[{id:`A`,name:`Footbridge`,x:116,z:-40,r:7,site:`bridge`}],modes:[],fields:[],props:[],trenches:[],vehicles:[],roads:[[[-45,137],[-12,97],[5,64],[0,43],[0,23],[0,0],Ts(`command`)],[[-72,10],[-51,5],[-34,1],[-14,1],[-12.4,4.4],[-8,5.3],[-3.6,4.4],[0,1],[31,1],Ts(`motor`)],[Ts(`barracks`),[-12,7.6],[0,7.4],[12,7.6],Ts(`tavern`)],[Ts(`armory`),[-15,-8],[0,-7],[15,-8],Ts(`hall`)],[Ts(`tailor`),[0,18],Ts(`market`)],[[-15,-8],[-15,-14],Ts(`infirmary`)],[[15,-8],[15,-14],[15,-18],Ts(`workshop`)],[[15,-18],Ts(`lodge`)],[Ts(`training`),[-42,3],[-41,14],[-34,22],[-34,41],[-49,67],[-95,83],[-131,72]],[[-41.3,11],Ts(`gym`)],[[-34,22],[-39,26],[-47,33],[-61,33],[-61,28]],[[-111,-107],[-85,-78],[-36,-58],[-31.5,-39],[-32,-32],[-32,-10],[-32,-4],[-34,1]],[[-28,1],[-28,-13.5],[-25,-15],[-25,-24]],[[31,1],[32,-13],[31.3,-19],[31.3,-31],[32,-37.4],[49,-37.4],[52,-41],[87,-40],[109,-40],[135,-40],[147,-69]],[[32,-13],Ts(`mechs`),Ts(`motor`)],[[87,-40],[95,-5],[93,29],[86,38],[78,38.6],[65,45],[26,43],[0,43]]],palette:{grassA:7965256,grassB:0xaabd62,dirt:0xc59b6d,dirtDark:9728082,rockHi:0xcab598},paint:[{x:0,z:0,r:16,key:`village`},{x:0,z:-20,r:11,key:`hq`},{x:-42,z:-20,r:16,key:`farm`},{x:63,z:0,r:34,key:`hq`}],vegetation:{...Ge.vegetation,forest:.449,hay:!1,lone:.042},lighting:{sun:0xfff5e7,sky:0xfffbef,fog:.9,exposure:1.045}},{primary:Ds,primaryD:Os}=E.nwc,Q=8669490,ks=0xab693d,$=4860966,As=0xf2b044,js=0xffdc9f,Ms=3364965,Ns=3301464,Ps=3818050,Fs=0x9d8971,Is=new oe(2.8,1.52,.39),Ls=[-1,1];function Rs(e){let t=[];return{inscribe:(e,n,r,i,a,o,mount)=>{let s=o*.19;if(!mount&&n!==Ve("lodge").name){e.box(r,i-s/2,a,o+.14,s+.14,.16,$,!1);for(let t of Ls)e.box(r,i+t*(s*.5+.015)-.023,a+.08,o+.18,.046,.07,As,!1),e.box(r+t*o*.39,i,a,.051,s*.91,.046,Ps,!1);}let c=(t,n)=>{let[c,l]=e.w(r+t*o,a+.089);return[c,e.y0+i+n*s,l]};t.push({text:n,mount,corners:[c(-.5,-.5),c(.5,-.5),c(.5,.5),c(-.5,.5)]})},finish:()=>{if(typeof document>`u`)return;let n=document.createElement(`canvas`);n.width=1024,n.height=2**Math.ceil(Math.log2(Math.ceil(t.length/2)*128));let r=n.getContext(`2d`);if(!r)return;r.fillStyle=`#291f1c`,r.fillRect(0,0,n.width,n.height),r.textAlign=`center`,r.textBaseline=`middle`;let i=[],a=[];t.forEach(({text:e,corners:t,mount},o)=>{let s=o%2*512,c=Math.floor(o/2)*128,l=e.toUpperCase();r.font=`bold `+Math.min(65,Math.floor(785/l.length))+`px Georgia, serif`,mount?(()=>{const ctx=r,x=s,y=c,legend=l;if(legend==="TRAINING GROUNDS"){
        const face=ctx.createLinearGradient(0,y,0,y+128);
        face.addColorStop(0,'#27181d');face.addColorStop(.4,'#653b29');face.addColorStop(1,'#2a1c23');
        ctx.fillStyle=face;ctx.fillRect(x,y,512,128);
        for(let j=0;j<49;j++){
          const u=x+((j*107)%427),v=y+16+(j*19)%96;
          ctx.fillStyle=j%2?'#d19a563b':'#1b0c1580';
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+39,v+2);ctx.lineTo(u+78,v-1);
          ctx.lineTo(u+48,v+5);ctx.fill();
        }
        ctx.font='bold 57px Georgia, serif';
        ctx.fillStyle='#1a0e18';ctx.fillText(legend,x+258,y+71,477);
        ctx.strokeStyle='#28191a';ctx.lineWidth=4;ctx.strokeText(legend,x+256,y+66,477);
      }else if(mount==='crown'){
        const wood=ctx.createLinearGradient(0,y+15,0,y+113);
        for(const [t,color] of [[0,'#28151a'],[.12,'#865232'],[.2,'#42201c'],[.78,'#5a3023'],[.9,'#28181c'],[1,'#b17b43']])wood.addColorStop(t,color);
        ctx.fillStyle=wood;ctx.fillRect(x,y,512,128);
        for(let i=0;i<17;i++){
          const u=x+6+i*113%367,v=y+24+i*29%77;
          ctx.fillStyle=i%3?'#2411168c':'#d38a4e70';
          ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+47,v-3);
          ctx.lineTo(u+128,v+1);ctx.lineTo(u+42,v+2);ctx.fill();
        }
        ctx.font='bold 64px Georgia, serif';
        ctx.fillStyle='#1f1013';ctx.fillText(legend,x+259,y+71,462);
        ctx.strokeStyle='#261116';ctx.lineWidth=5;ctx.strokeText(legend,x+256,y+66,462);
        ctx.fillStyle='#ffd688';ctx.fillText(legend,x+256,y+66,462);
        ctx.fillStyle='#ffefc9';ctx.fillText(legend,x+256,y+64,462);
      }else if(mount==='foundry'){
        const face=ctx.createLinearGradient(0,y,0,y+128);
        face.addColorStop(0,'#231a20');face.addColorStop(.46,'#482620');face.addColorStop(1,'#2b191a');
        ctx.fillStyle=face;ctx.fillRect(x,y,512,128);
        ctx.fillStyle='#19121b';ctx.fillText(legend,x+258,y+70,477);
        ctx.strokeStyle='#201319';ctx.lineWidth=3;ctx.strokeText(legend,x+256,y+66,477);
      }})():l===Ve("lodge").name.toUpperCase()?(()=>{const wood=r.createLinearGradient(0,c,0,c+128);
        wood.addColorStop(0,'#41251a');wood.addColorStop(.34,'#754424');
        wood.addColorStop(.71,'#63371f');wood.addColorStop(1,'#402117');
        r.fillStyle=wood;r.fillRect(s,c,512,128);
        for(let i=0;i<9;i++){
          const u=s+12+(i*151)%393,v=c+22+10*i;
          r.fillStyle=i%2?'#351d1655':'#df9f543f';
          r.beginPath();r.moveTo(u,v);r.lineTo(u+53,v-2);
          r.lineTo(u+104,v+1);r.lineTo(u+47,v+.6);r.fill();
        }
        r.fillStyle='#31160e';r.fillText(l,s+258,c+70,477);
        r.strokeStyle='#442115';r.lineWidth=3;r.strokeText(l,s+256,c+66,477);
})():l===`THE COPPER ACORN`&&(r.fillStyle=`#23141c`,r.fillRect(s,c,512,128),r.fillStyle=`#92532b`,r.fillText(l,s+257,c+70,477),r.strokeStyle=`#603025`,r.lineWidth=2,r.strokeText(l,s+256,c+67,477),r.fillStyle=`#fff2cc`,r.fillText(l,s+256,c+65,477),r.lineWidth=1),r.fillStyle=`#ffebba`,mount!=="crown"&&r.fillText(l,s+256,c+66,477),r.strokeStyle=`#bf8944`,r.lineWidth=3,!mount&&l!==Ve("lodge").name.toUpperCase()&&r.strokeRect(s+8,c+21,496,86);for(let e of[0,1,2,0,2,3])i.push(...t[e]),a.push((s+(e===1||e===2?510:2))/n.width,1-(c+(e<2?113:15))/n.height)});let o=new le(n);o.colorSpace=j,o.anisotropy=4;let s=new je({map:o});s.addEventListener(`dispose`,()=>o.dispose());let c=new ce;c.setAttribute(`position`,new N(i,3)),c.setAttribute(`uv`,new N(a,2));let l=new he(c,s);l.name=`Warcamp • cedar shop signs`,e.scenery.add(l)}}}function zs(e,t,n,r,i){let a=Mi(Ds,t+r,!0);a.position.set(t,n,r),a.scale.setScalar(i),e.world.scenery.add(a)}function Bs(e,t){let n=Ve(`command`),r=n.x,i=n.z-3.35,a=e.acc(r,i),o=e.frame(r,i,0);o.box(0,.063,0,3.76,.87,2.17,Q,!0,1),o.box(0,.872,0,3.91,.17,2.29,$,!1),o.box(0,1.042,0,3.73,.015,2.13,608615,!1);for(let e of Ls){for(let t=-4;t<=4;t++)o.box(t*.391,.144,e*1.084,.365,.69,.038,m(Q,.927+S(t,e,32)*.132),!1);o.box(0,.183,e*1.11,3.612,.084,.061,$,!1),o.box(0,.773,e*1.11,3.612,.084,.061,As,!1)}for(let e of Ls){o.box(e*1.877,1.025,0,.079,.081,2.3,As,!1),o.box(0,1.025,e*1.099,3.759,.081,.08,As,!1);for(let t of Ls)o.box(e*1.765,.066,t*1.008,.21,.901,.24,$,!1),Le(o,e*1.758,1.086,t*.98,.68)}let c=e=>(e-83.6)*.021,u=e=>(e-58.81)*.017,d=o.y0+1.058;for(let e of rt){let t=e.shore.map(([e,t])=>new ve(c(e),u(t))),n=d+.022+e.height*.009,f=t.map(e=>[r+e.x,n,i+e.y]);for(let[n,r,i]of A.triangulateShape(t,[]))l(a,f[n],f[i],f[r],e.tone[n%e.tone.length]);for(let n=0;n<f.length;n++){let r=f[n],i=f[(n+1)%f.length],o=[r[0],d-.007,r[2]],c=[i[0],d-.007,i[2]];A.isClockWise(t)?s(a,r,i,c,o,e.rock):s(a,i,r,o,c,e.rock)}let m=c(e.site[0]),h=u(e.site[1]);a.prim(p.cyl6,r+m,n+.026,i+h,.066,.055,.066,As),a.prim(p.cone4,r+m,n+.08,i+h,.09,.06,.09,Ds),e.id===`valen`&&(o.cyl(m,1.09,h,.016,.31,$,!1),o.box(m+.067,1.34,h,.14,.084,.014,Ds,!1),o.cyl(m,1.395,h,.028,.035,As,!1))}for(let[e,t,n]of Ze)a.prim(p.ico,r+c(e),d,i+u(t),n*.033,.037,n*.026,9022821);for(let[e,t]of[[51,23],[57,21],[62,18],[67,20],[87,62],[92,61],[98,64],[103,66],[132,18],[136,21],[131,47],[137,51]]){let n=r+c(e),o=i+u(t);a.prim(p.cone4,n,d+.098,o,.158,.185,.137,Ms,0,.41),a.prim(p.cone4,n,d+.163,o,.054,.063,.048,t>40?As:0xfff5dd,0,.41)}}function Vs(e,t,n,r){e.box(t,0,n,.234,3.38,.227,Q,!0,1),e.box(t,-.11,n,.39,.65,.39,Fs,!1),e.box(t+r*.32,3.146,n,1.24,.148,.19,$,!1),e.beam(t,2.62,t+r*.52,3.14,n,.109,ks),e.hang?.(t+r*.735,3.146,n,.61);for(let r of[.54,2.58,3.31])e.box(t,r,n,.28,.107,.28,As,!1)}function Hs(e,t){let{world:n,frame:r,acc:i}=e,a=Ve(`fire`).x,o=r(a,0,0),c=i(a,0);ze(c,a,o.y0+.08,0),o.cyl(0,0,0,.89,.217,5058082,!0),o.cyl(0,0,0,.43,.53,7351059,!0),n.pendants.push({x:a,y:o.y0+.72,z:0,fire:!0});for(let e=0;e<8;e++){let t=1.565+e*.402,n=16+4*e,r=Math.PI*2/n,i=(e,t)=>[a+t*Math.sin(e),o.y0+.024,t*Math.cos(e)];for(let a=0;a<n;a++){let n=(a+e*.5)*r,o=n+r-.023/t,l=m(e===6?8676176:0xb8a791,.881+.217*S(a,e,11));s(c,i(n,t),i(n,t+.379),i(o,t+.379),i(o,t),l)}}for(let e=0;e<52;e++){let t=e*Math.PI/26,n=Math.cos(t),r=Math.sin(t);for(let i of[1.36,5,5.44])c.box(a+i*r,o.y0+.013,i*n,i*.116,.058,.393,e%13==0?As:m(Fs,.869+S(e,2,3)*.345),0,t);e%13==0&&c.box(a+5.21*r,o.y0+.038,5.21*n,.46,.059,.46,0xffcb63,0,t+.785)}for(let e of Ls){for(let t of Ls){let n=r(a+e*2.69,t*2.69,e*t*.785);n.box(0,.398,0,2.26,.112,.51,ks,!0,1);for(let e of Ls)n.box(.842*e,0,0,.212,.42,.372,$,!1)}for(let t of[-9.5,9.5])Vs(r(0,0,0),e*10.22,t,-e)}let l=Ve(`board`),u=r(l.x,l.z-Ue.board,l.yaw);for(let e of Ls)u.box(e*1.48,0,0,.216,2.837,.213,Q,!0,1);u.box(0,.627,0,3.05,1.817,.149,$,!0,1),u.prism(0,2.81,0,1.15,.45,3.947,Ds,Math.PI/2),t(u,l.name,0,2.566,.101,2.86);for(let e=-2;e<=2;e++){let t=e*.544,n=1.045+S(e,2,24)*.219;u.box(t,n,.087,.472,.842,.037,e%2?js:0xffefc7,!1),u.cyl(t,n+.737,.13,.032,.056,Ds,!1);for(let r=0;r<6;r++)u.box(t,n+.128+r*.071,.108,.308*S(e,r,91)+.072,.021,.014,Q,!1)}}function Us(e,t,n,r,i,a,o=4.8){let s=e.frame(t.x,t.z,t.yaw),c=e.acc(t.x,t.z),l=-Ue.lodge,[u,d]=s.w(0,l),f=Math.abs(Math.sin(t.yaw)),h=Math.abs(Math.cos(t.yaw));e.paths.push([u,d,(o+.31)*h+4.54*f,(o+.31)*f+4.54*h]);let g=(e,t,n,r,i,a,o)=>s.box(e,t,n,r,i,a,o,!1),_=t.id===`lodge`?9921351:t.id===`hall`?0xc7b894:t.id===`workshop`?0xc08450:js;s.box(0,-.217,l,o*2+.44,.259,8.4,Fs,!1);for(let e=0;e<19;e++)g(0,.04,l+(e-9)*.438,o*2,.02,.42,e%2==0?ks:9590329);s.box(0,0,l-4,2*o,i,.26,_,!0);for(let e of Ls){let t=e*o;s.box(t,0,l,.27,i,8,_,!0);let n=o-2.59;s.box(e*(o-n/2),0,-1.22,n,i,.29,_,!0);for(let n of[t,2.58*e]){s.box(n,0,-1.08,.31,i+.19,.362,$,!1),g(n,0,-1.08,.51,.637,.48,Fs);for(let e of[.739,2.372,i-.16])g(n,e,-1.08,.36,.146,.421,As);s.beam(n,i-1.3,n-e*.99,i,-.989,.164,Q)}let r=e*(o+2.63)*.5;for(let e of[.332,1.223,2.53])g(r,e,-1.05,n,.16,.19,Q);g(r,1.295,-1.03,n*.72,1.13,.151,$),g(r,1.361,-.97,n*.57,.987,.097,Is),g(r,1.303,-.8999999999999999,.092,1.189,.092,Q),g(r,1.831,-.8999999999999999,n*.689,.086,.083,Q);for(let n=0;n<4;n++){let r=l-3+n*2;g(t,0,r,.407,i,.21,$),g(t*.965,.32,r,.174,.292,1.984,Q),g(t*1.035,2.16,r,.238,1.394,.961,Q),g(t*1.046,2.31,r,.181,1.081,.725,Is),g(t*1.06,2.21,r,.122,1.262,.076,$),g(t*1.06,2.8,r,.122,.081,.894,$),s.beam(t,i-1.54,t-e*1.568,i,r,.193,Q)}g(t,i-.374,l,.57,.483,9.802,$),s.hang?.(e*2.275,i-.202,-1.01,i-2.616);for(let t of[-.582,l-4.867])s.beam(e*(o+.844),i-.102,0,i+a+.07,t,.298,$),s.beam(e*(o+.865),i+.13,0,i+a+.294,t,.092,As),s.beam(o*.656*e,i,e*.12,i+a*.819,t-.04,.149,Q),g(e*o*.45,i,t-.05,.159,a*.52,.137,Q)}if(g(0,i-.289,-1.079,o*2+.877,.336,.524,$),g(0,i-.107,l-3,o*2,.138,.234,$),s.prism(0,i-.01,l,o*2+1.56,a,9.858,r),D(c,(e,t,n)=>Ws(s,e,t,n),o+.78,i-.01,a,l-4.928,l+4.928,r,Math.round(u+d*29)),e.col.addBox(...s.w(0,l),o+.78,4.928,t.yaw,s.y0+i-.01,s.y0+i+a,1),t.id===`barracks`||t.id===`tavern`){let n=t.id===`tavern`?1:-1;for(let c of[-3.17,-6.167]){let l=e.frame(...s.w(n*(o-.994),c),t.yaw+n*Math.PI/2),u=i+a*.237;l.box(0,u,-.741,1.347,1.081,1.719,js,!1),l.box(0,u+.192,.148,1.151,.827,.14,$,!1),l.box(0,u+.253,.233,.921,.697,.052,Is,!1),l.box(0,u+.191,.277,.095,.845,.072,Q,!1),l.box(0,u+.532,.279,.983,.085,.069,Q,!1),l.box(0,u+.117,.216,1.531,.108,.236,Q,!1),l.prism(0,u+1.018,-.887,1.796,.782,2.477,m(r,.819));for(let e of Ls)l.beam(e*.896,u+1.013,0,u+1.78,.387,.114,ks),l.box(.592*e,u+.094,.177,.083,1.001,.116,$,!1)}}return g(0,i+a-.081,l,.234,.236,10.226,Q),g(0,i,-.622,.171,a,.156,$),g(0,i+a-.263,-.6599999999999999,.177,.911,.188,Q),c.prim(p.ico,...Ws(s,0,i+a+.62,-.6599999999999999),.38,.727,.38,As),n(s,t.name,0,i-.324,-.647,4.449),t.id!==`lodge`&&s.banner(0,i+a*.78,-.08499999999999996,Math.min(1.74,a*.523),Ds),s.banner(0,i-.62,l-3.61,1.94,Ds),s.hang?.(0,i-.08,l-3,.84),s}function Ws(e,t,n,r){let[i,a]=e.w(t,r);return[i,e.y0+n,a]}function Gs(e,t){let[n,r]=t.w(0,0),i=e.acc(n,r);t.box(0,0,0,2.569,.73,.87,Q,!0,1),t.box(0,.73,0,2.781,.11,1.136,ks,!1);for(let e of Ls){t.box(0,.412,e*.983,2.56,.103,.421,Q,!0,1);for(let n of Ls){t.box(e*.889,0,n*.984,.183,.437,.312,$,!1);let r=e*(n===1?.886:.517);t.cyl(r,.84,n*.336,.096,.197,0xb66a37,!1),t.cyl(r,1.012,n*.336,.102,.032,js,!1)}t.cyl(e*.65,.842,0,.224,.038,js,!1),i.prim(p.ico,...Ws(t,e*.659,.949,0),.328,.194,.28,e===1?0xc03927:As)}Le(t,0,.851,0,.85)}function Ks(e,t){let{frame:n}=e;(acornHall??=(function(__three,__live){var Hall=(function(e,t,n){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});var r=Object.create,i=Object.defineProperty,a=Object.getOwnPropertyDescriptor,o=Object.getOwnPropertyNames,s=Object.getPrototypeOf,c=Object.prototype.hasOwnProperty,l=(e,t,n,r)=>{if(t&&typeof t==`object`||typeof t==`function`)for(let s of o(t))!c.call(e,s)&&s!==n&&(r=a(t,s),i(e,s,{get:r&&r.get&&!r.configurable?r.get:()=>t[s],enumerable:!r||r.enumerable}));return e};t=((e,t,n)=>(n=e==null?{}:r(s(e)),l(i(n,`default`,{value:e,enumerable:!0}),e)))(t,1);var u=1e3,d=1001,f=1002,p=1003,m=1006,h=1008,g=1009,_=1014,v=1015,y=1023,b=1026,x=2300,S=2301,C=2302,w=2303,T=2400,E=2401,D=2402,O=`srgb`,ee=`srgb-linear`,k=`linear`,te=`srgb`,ne=35044,re=2e3,ie={TEXTURE_COMPARE:`depthTextureCompare`};function ae(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function oe(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}var se={};function ce(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function le(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function A(...e){e=le(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function j(...e){e=le(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function ue(...e){let t=e.join(` `);t in se||(se[t]=!0,A(...e))}var de=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},fe=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`);function pe(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(fe[e&255]+fe[e>>8&255]+fe[e>>16&255]+fe[e>>24&255]+`-`+fe[t&255]+fe[t>>8&255]+`-`+fe[t>>16&15|64]+fe[t>>24&255]+`-`+fe[n&63|128]+fe[n>>8&255]+`-`+fe[n>>16&255]+fe[n>>24&255]+fe[r&255]+fe[r>>8&255]+fe[r>>16&255]+fe[r>>24&255]).toLowerCase()}function M(e,t,n){return Math.max(t,Math.min(n,e))}function me(e,t){return(e%t+t)%t}function he(e,t,n){return(1-n)*e+n*t}function ge(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function _e(e,t){if(t.constructor===Float32Array)return e;let n=ge(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function ve(e,t){if(t.constructor===Float32Array)return e;let n=ge(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var ye=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=M(this.x,e.x,t.x),this.y=M(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=M(this.x,e,t),this.y=M(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(M(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(M(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},N=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:A(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(M(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},P=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(xe.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(xe.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=M(this.x,e.x,t.x),this.y=M(this.y,e.y,t.y),this.z=M(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=M(this.x,e,t),this.y=M(this.y,e,t),this.z=M(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(M(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return be.copy(this).projectOnVector(e),this.sub(be)}reflect(e){return this.sub(be.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(M(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},be=new P,xe=new N,Se=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return ue(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Ce.makeScale(e,t)),this}rotate(e){return ue(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Ce.makeRotation(-e)),this}translate(e,t){return ue(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Ce.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Ce=new Se,we=new Se().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Te=new Se().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ee(){let e={enabled:!0,workingColorSpace:ee,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=De(e.r),e.g=De(e.g),e.b=De(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Oe(e.r),e.g=Oe(e.g),e.b=Oe(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?k:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[ee]:{primaries:t,whitePoint:r,transfer:k,toXYZ:we,fromXYZ:Te,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:O},outputColorSpaceConfig:{drawingBufferColorSpace:O}},[O]:{primaries:t,whitePoint:r,transfer:te,toXYZ:we,fromXYZ:Te,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:O}}}),e}var F=Ee();function De(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Oe(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var ke,Ae=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ke===void 0&&(ke=oe(`canvas`)),ke.width=e.width,ke.height=e.height;let t=ke.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=ke}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=oe(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=De(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(De(t[e]/255)*255):t[e]=De(t[e]);return{data:t,width:e.width,height:e.height}}return A(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},je=0,Me=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:je++}),this.uuid=pe(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(Ne(r[t].image)):e.push(Ne(r[t]))}else e=Ne(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function Ne(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Ae.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(A(`Texture: Unable to serialize Texture.`),{})}var Pe=0,Fe=new P,Ie=class e extends de{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=d,i=d,a=m,o=h,s=y,c=g,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pe++}),this.uuid=pe(),this.name=``,this.source=new Me(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new ye(0,0),this.repeat=new ye(1,1),this.center=new ye(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Se,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Fe).x}get height(){return this.source.getSize(Fe).y}get depth(){return this.source.getSize(Fe).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){A(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?A(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case u:e.x-=Math.floor(e.x);break;case d:e.x=e.x<0?0:1;break;case f:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case u:e.y-=Math.floor(e.y);break;case d:e.y=e.y<0?0:1;break;case f:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Ie.DEFAULT_IMAGE=null,Ie.DEFAULT_MAPPING=300,Ie.DEFAULT_ANISOTROPY=1;var Le=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,r=.707106781,i=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(n=.707106781,r=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=M(this.x,e.x,t.x),this.y=M(this.y,e.y,t.y),this.z=M(this.z,e.z,t.z),this.w=M(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=M(this.x,e,t),this.y=M(this.y,e,t),this.z=M(this.z,e,t),this.w=M(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(M(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Re=class extends de{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:m,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Le(0,0,e,t),this.scissorTest=!1,this.viewport=new Le(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new Ie({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:m,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Me(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},ze=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/Be.setFromMatrixColumn(e,0).length(),i=1/Be.setFromMatrixColumn(e,1).length(),a=1/Be.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(He,e,Ue)}lookAt(e,t,n){let r=this.elements;return Ke.subVectors(e,t),Ke.lengthSq()===0&&(Ke.z=1),Ke.normalize(),We.crossVectors(n,Ke),We.lengthSq()===0&&(Math.abs(n.z)===1?Ke.x+=1e-4:Ke.z+=1e-4,Ke.normalize(),We.crossVectors(n,Ke)),We.normalize(),Ge.crossVectors(Ke,We),r[0]=We.x,r[4]=Ge.x,r[8]=Ke.x,r[1]=We.y,r[5]=Ge.y,r[9]=Ke.y,r[2]=We.z,r[6]=Ge.z,r[10]=Ke.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],ee=r[2],k=r[6],te=r[10],ne=r[14],re=r[3],ie=r[7],ae=r[11],oe=r[15];return i[0]=a*x+o*T+s*ee+c*re,i[4]=a*S+o*E+s*k+c*ie,i[8]=a*C+o*D+s*te+c*ae,i[12]=a*w+o*O+s*ne+c*oe,i[1]=l*x+u*T+d*ee+f*re,i[5]=l*S+u*E+d*k+f*ie,i[9]=l*C+u*D+d*te+f*ae,i[13]=l*w+u*O+d*ne+f*oe,i[2]=p*x+m*T+h*ee+g*re,i[6]=p*S+m*E+h*k+g*ie,i[10]=p*C+m*D+h*te+g*ae,i[14]=p*w+m*O+h*ne+g*oe,i[3]=_*x+v*T+y*ee+b*re,i[7]=_*S+v*E+y*k+b*ie,i[11]=_*C+v*D+y*te+b*ae,i[15]=_*w+v*O+y*ne+b*oe,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,ee=_*O-v*D+y*E+b*T-x*w+S*C;if(ee===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let k=1/ee;return e[0]=(o*O-s*D+c*E)*k,e[1]=(r*D-n*O-i*E)*k,e[2]=(m*S-h*x+g*b)*k,e[3]=(d*x-u*S-f*b)*k,e[4]=(s*T-a*O-c*w)*k,e[5]=(t*O-r*T+i*w)*k,e[6]=(h*y-p*S-g*v)*k,e[7]=(l*S-d*y+f*v)*k,e[8]=(a*D-o*T+c*C)*k,e[9]=(n*T-t*D-i*C)*k,e[10]=(p*x-m*y+g*_)*k,e[11]=(u*y-l*x-f*_)*k,e[12]=(o*w-a*E-s*C)*k,e[13]=(t*E-n*w+r*C)*k,e[14]=(m*v-p*b-h*_)*k,e[15]=(l*b-u*v+d*_)*k,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=Be.set(r[0],r[1],r[2]).length(),o=Be.set(r[4],r[5],r[6]).length(),s=Be.set(r[8],r[9],r[10]).length();i<0&&(a=-a),Ve.copy(this);let c=1/a,l=1/o,u=1/s;return Ve.elements[0]*=c,Ve.elements[1]*=c,Ve.elements[2]*=c,Ve.elements[4]*=l,Ve.elements[5]*=l,Ve.elements[6]*=l,Ve.elements[8]*=u,Ve.elements[9]*=u,Ve.elements[10]*=u,t.setFromRotationMatrix(Ve),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=re,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=re,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Be=new P,Ve=new ze,He=new P(0,0,0),Ue=new P(1,1,1),We=new P,Ge=new P,Ke=new P,qe=new ze,Je=new N,Ye=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(M(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-M(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(M(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-M(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(M(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-M(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:A(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return qe.makeRotationFromQuaternion(e),this.setFromRotationMatrix(qe,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Je.setFromEuler(this),this.setFromQuaternion(Je,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ye.DEFAULT_ORDER=`XYZ`;var Xe=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},Ze=0,Qe=new P,$e=new N,et=new ze,tt=new P,nt=new P,rt=new P,it=new N,at=new P(1,0,0),ot=new P(0,1,0),st=new P(0,0,1),ct={type:`added`},lt={type:`removed`},ut={type:`childadded`,child:null},dt={type:`childremoved`,child:null},ft=class e extends de{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Ze++}),this.uuid=pe(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new P,n=new Ye,r=new N,i=new P(1,1,1);function a(){r.setFromEuler(n,!1)}function o(){n.setFromQuaternion(r,void 0,!1)}n._onChange(a),r._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new ze},normalMatrix:{value:new Se}}),this.matrix=new ze,this.matrixWorld=new ze,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Xe,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return $e.setFromAxisAngle(e,t),this.quaternion.multiply($e),this}rotateOnWorldAxis(e,t){return $e.setFromAxisAngle(e,t),this.quaternion.premultiply($e),this}rotateX(e){return this.rotateOnAxis(at,e)}rotateY(e){return this.rotateOnAxis(ot,e)}rotateZ(e){return this.rotateOnAxis(st,e)}translateOnAxis(e,t){return Qe.copy(e).applyQuaternion(this.quaternion),this.position.add(Qe.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(at,e)}translateY(e){return this.translateOnAxis(ot,e)}translateZ(e){return this.translateOnAxis(st,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(et.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?tt.copy(e):tt.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),nt.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?et.lookAt(nt,tt,this.up):et.lookAt(tt,nt,this.up),this.quaternion.setFromRotationMatrix(et),r&&(et.extractRotation(r.matrixWorld),$e.setFromRotationMatrix(et),this.quaternion.premultiply($e.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(j(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ct),ut.child=e,this.dispatchEvent(ut),ut.child=null):j(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(lt),dt.child=e,this.dispatchEvent(dt),dt.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),et.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),et.multiply(e.parent.matrixWorld)),e.applyMatrix4(et),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ct),ut.child=e,this.dispatchEvent(ut),ut.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(nt,e,rt),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(nt,it,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};ft.DEFAULT_UP=new P(0,1,0),ft.DEFAULT_MATRIX_AUTO_UPDATE=!0,ft.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var pt={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},mt={h:0,s:0,l:0},ht={h:0,s:0,l:0};function gt(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var _t=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=O){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,F.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=F.workingColorSpace){return this.r=e,this.g=t,this.b=n,F.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=F.workingColorSpace){if(e=me(e,1),t=M(t,0,1),n=M(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=gt(i,r,e+1/3),this.g=gt(i,r,e),this.b=gt(i,r,e-1/3)}return F.colorSpaceToWorking(this,r),this}setStyle(e,t=O){function n(t){t!==void 0&&parseFloat(t)<1&&A(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:A(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);A(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=O){let n=pt[e.toLowerCase()];return n===void 0?A(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=De(e.r),this.g=De(e.g),this.b=De(e.b),this}copyLinearToSRGB(e){return this.r=Oe(e.r),this.g=Oe(e.g),this.b=Oe(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=O){return F.workingToColorSpace(vt.copy(this),e),Math.round(M(vt.r*255,0,255))*65536+Math.round(M(vt.g*255,0,255))*256+Math.round(M(vt.b*255,0,255))}getHexString(e=O){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=F.workingColorSpace){F.workingToColorSpace(vt.copy(this),t);let n=vt.r,r=vt.g,i=vt.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)s=0,c=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=F.workingColorSpace){return F.workingToColorSpace(vt.copy(this),t),e.r=vt.r,e.g=vt.g,e.b=vt.b,e}getStyle(e=O){F.workingToColorSpace(vt.copy(this),e);let t=vt.r,n=vt.g,r=vt.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(mt),this.setHSL(mt.h+e,mt.s+t,mt.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(mt),e.getHSL(ht);let n=he(mt.h,ht.h,t),r=he(mt.s,ht.s,t),i=he(mt.l,ht.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},vt=new _t;_t.NAMES=pt;var yt=class{constructor(e=new P(1/0,1/0,1/0),t=new P(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(xt.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(xt.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=xt.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,xt):xt.fromBufferAttribute(r,t),xt.applyMatrix4(e.matrixWorld),this.expandByPoint(xt);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),St.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),St.copy(e.boundingBox)),St.applyMatrix4(e.matrixWorld),this.union(St)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,xt),xt.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(kt),At.subVectors(this.max,kt),Ct.subVectors(e.a,kt),wt.subVectors(e.b,kt),Tt.subVectors(e.c,kt),Et.subVectors(wt,Ct),Dt.subVectors(Tt,wt),Ot.subVectors(Ct,Tt);let t=[0,-Et.z,Et.y,0,-Dt.z,Dt.y,0,-Ot.z,Ot.y,Et.z,0,-Et.x,Dt.z,0,-Dt.x,Ot.z,0,-Ot.x,-Et.y,Et.x,0,-Dt.y,Dt.x,0,-Ot.y,Ot.x,0];return!Nt(t,Ct,wt,Tt,At)||(t=[1,0,0,0,1,0,0,0,1],!Nt(t,Ct,wt,Tt,At))?!1:(jt.crossVectors(Et,Dt),t=[jt.x,jt.y,jt.z],Nt(t,Ct,wt,Tt,At))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,xt).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(xt).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(bt[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),bt[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),bt[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),bt[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),bt[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),bt[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),bt[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),bt[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(bt)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},bt=[new P,new P,new P,new P,new P,new P,new P,new P],xt=new P,St=new yt,Ct=new P,wt=new P,Tt=new P,Et=new P,Dt=new P,Ot=new P,kt=new P,At=new P,jt=new P,Mt=new P;function Nt(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){Mt.fromArray(e,a);let o=i.x*Math.abs(Mt.x)+i.y*Math.abs(Mt.y)+i.z*Math.abs(Mt.z),s=t.dot(Mt),c=n.dot(Mt),l=r.dot(Mt);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var I=new P,Pt=new ye,Ft=0,It=class extends de{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ft++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=ne,this.updateRanges=[],this.gpuType=v,this.version=0,this._normalizationScale=e===void 0?void 0:ge(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Pt.fromBufferAttribute(this,t),Pt.applyMatrix3(e),this.setXY(t,Pt.x,Pt.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)I.fromBufferAttribute(this,t),I.applyMatrix3(e),this.setXYZ(t,I.x,I.y,I.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)I.fromBufferAttribute(this,t),I.applyMatrix4(e),this.setXYZ(t,I.x,I.y,I.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)I.fromBufferAttribute(this,t),I.applyNormalMatrix(e),this.setXYZ(t,I.x,I.y,I.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)I.fromBufferAttribute(this,t),I.transformDirection(e),this.setXYZ(t,I.x,I.y,I.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?_e(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ve(e,this.array):Math.round(e*t)}},Lt=new yt,Rt=new P,zt=new P,Bt=class{constructor(e=new P,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Lt.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Rt.subVectors(e,this.center);let t=Rt.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(Rt,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(zt.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Rt.copy(e.center).add(zt)),this.expandByPoint(Rt.copy(e.center).sub(zt))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Vt=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=ne,this.updateRanges=[],this.version=0,this.uuid=pe()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Ht(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Ht(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function Ht(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=pe()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}var Ut=new P,Wt=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:ge(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix4(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.applyNormalMatrix(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ut.fromBufferAttribute(this,t),Ut.transformDirection(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){ce(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new It(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){ce(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?_e(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ve(e,this.data.array):Math.round(e*t)}},Gt=new P,Kt=new P,qt=new Se,Jt=class{constructor(e=new P(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=Gt.subVectors(n,t).cross(Kt.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(Gt),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||qt.getNormalMatrix(e),r=this.coplanarPoint(Gt).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Yt=class extends Ie{constructor(e,t){super({width:e,height:t}),this.isFramebufferTexture=!0,this.magFilter=p,this.minFilter=p,this.generateMipmaps=!1,this.needsUpdate=!0}copy(e){return super.copy(e),this.source=new Me(Object.assign({},e.image)),this}},Xt=class extends Ie{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Zt=class extends Ie{constructor(e,t,n=_,r,i,a,o=p,s=p,c,l=b,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Me(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}};function Qt(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function $t(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var en=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],i=t[n-1],i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},tn=class extends en{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:T,endingEnd:T}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case E:i=e,o=2*t-n;break;case D:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case E:a=e,s=2*n-t;break;case D:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},nn=class extends en{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},rn=class extends en{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},an=class extends en{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=cn(n,t,g,y,r);i[p]=on(x,o,_,b,m)}return i}};function on(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function sn(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function cn(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=on(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=sn(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var ln=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=Qt(t,this.TimeBufferType),this.values=Qt(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Qt(e.times,Array),values:Qt(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),$t(e.settings)&&(n.settings={inTangents:Qt(e.settings.inTangents,Array),outTangents:Qt(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new rn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new nn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new tn(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new an(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case x:t=this.InterpolantFactoryMethodDiscrete;break;case S:t=this.InterpolantFactoryMethodLinear;break;case C:t=this.InterpolantFactoryMethodSmooth;break;case w:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return A(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return x;case this.InterpolantFactoryMethodLinear:return S;case this.InterpolantFactoryMethodSmooth:return C;case this.InterpolantFactoryMethodBezier:return w}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;$t(this.settings)&&(un(this.settings.inTangents,e),un(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;$t(this.settings)&&(dn(this.settings.inTangents,e),dn(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(j(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(j(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){j(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){j(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ae(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){j(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===C,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,$t(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function un(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function dn(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}ln.prototype.ValueTypeName=``,ln.prototype.TimeBufferType=Float32Array,ln.prototype.ValueBufferType=Float32Array,ln.prototype.DefaultInterpolation=S;var fn=class extends ln{constructor(e,t,n){super(e,t,n)}};fn.prototype.ValueTypeName=`bool`,fn.prototype.ValueBufferType=Array,fn.prototype.DefaultInterpolation=x,fn.prototype.InterpolantFactoryMethodLinear=void 0,fn.prototype.InterpolantFactoryMethodSmooth=void 0;var pn=class extends ln{constructor(e,t,n,r){super(e,t,n,r)}};pn.prototype.ValueTypeName=`color`;var mn=class extends ln{constructor(e,t,n,r){super(e,t,n,r)}};mn.prototype.ValueTypeName=`number`;var hn=class extends en{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)N.slerpFlat(i,0,a,c-o,a,c,s);return i}},gn=class extends ln{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new hn(this.times,this.values,this.getValueSize(),e)}};gn.prototype.ValueTypeName=`quaternion`,gn.prototype.InterpolantFactoryMethodSmooth=void 0;var _n=class extends ln{constructor(e,t,n){super(e,t,n)}};_n.prototype.ValueTypeName=`string`,_n.prototype.ValueBufferType=Array,_n.prototype.DefaultInterpolation=x,_n.prototype.InterpolantFactoryMethodLinear=void 0,_n.prototype.InterpolantFactoryMethodSmooth=void 0;var vn=class extends ln{constructor(e,t,n,r){super(e,t,n,r)}};vn.prototype.ValueTypeName=`vector`;var yn=`\\[\\]\\.:\\/`,bn=RegExp(`[\\[\\]\\.:\\/]`,`g`),xn=`[^\\[\\]\\.:\\/]`,Sn=`[^`+yn.replace(`\\.`,``)+`]`,Cn=`((?:WC+[\\/:])*)`.replace(`WC`,xn),wn=`(WCOD+)?`.replace(`WCOD`,Sn),Tn=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,xn),En=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,xn),Dn=RegExp(`^`+Cn+wn+Tn+En+`$`),On=[`material`,`materials`,`bones`,`map`],kn=class{constructor(e,t,n){let r=n||L.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},L=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(bn,``)}static parseTrackName(e){let t=Dn.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);On.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){A(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){j(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){j(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){j(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){j(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){j(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){j(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){j(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){j(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){j(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){j(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};L.Composite=kn,L.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},L.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},L.prototype.GetterByBindingType=[L.prototype._getValue_direct,L.prototype._getValue_array,L.prototype._getValue_arrayElement,L.prototype._getValue_toArray],L.prototype.SetterByBindingTypeAndVersioning=[[L.prototype._setValue_direct,L.prototype._setValue_direct_setNeedsUpdate,L.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[L.prototype._setValue_array,L.prototype._setValue_array_setNeedsUpdate,L.prototype._setValue_array_setMatrixWorldNeedsUpdate],[L.prototype._setValue_arrayElement,L.prototype._setValue_arrayElement_setNeedsUpdate,L.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[L.prototype._setValue_fromArray,L.prototype._setValue_fromArray_setNeedsUpdate,L.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var An=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?A(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);var jn={VERTEX:`vertex`,FRAGMENT:`fragment`},R={NONE:`none`,FRAME:`frame`,RENDER:`render`,OBJECT:`object`},Mn=[`x`,`y`,`z`,`w`],Nn=[/^StackTrace\.js$/,/^TSLCore\.js$/,/^.*Node\.js$/,/^three\.webgpu.*\.js$/];function Pn(e){let t=/(?:at\s+(.+?)\s+\()?(?:(.+?)@)?([^@\s()]+):(\d+):(\d+)/;return e.split(`
`).map(e=>{let n=e.match(t);if(!n)return null;let r=n[1]||n[2]||``,i=n[3].split(`?`)[0],a=parseInt(n[4],10),o=parseInt(n[5],10);return{fn:r,file:i.split(`/`).pop(),line:a,column:o}}).filter(e=>e&&!Nn.some(t=>t.test(e.file)))}var Fn=class{constructor(e=null){this.isStackTrace=!0,this.stack=Pn(e||Error().stack)}getLocation(){if(this.stack.length===0)return`[Unknown location]`;let e=this.stack[0],t=e.fn;return`${t?`"${t}()" at `:``}"${e.file}:${e.line}"`}getError(e){return this.stack.length===0?e:`${e}\n${this.stack.map(e=>{let t=`${e.file}:${e.line}:${e.column}`;return e.fn?`    at ${e.fn} (${t})`:`    at ${t}`}).join(`
`)}`}};function In(e,t=0){let n=0xdeadbeef^t,r=0x41c6ce57^t;if(Array.isArray(e))for(let t=0,i;t<e.length;t++)i=e[t],n=Math.imul(n^i,0x9e3779b1),r=Math.imul(r^i,0x5f356495);else for(let t=0,i;t<e.length;t++)i=e.charCodeAt(t),n=Math.imul(n^i,0x9e3779b1),r=Math.imul(r^i,0x5f356495);return n=Math.imul(n^n>>>16,0x85ebca6b),n^=Math.imul(r^r>>>13,0xc2b2ae35),r=Math.imul(r^r>>>16,0x85ebca6b),r^=Math.imul(n^n>>>13,0xc2b2ae35),4294967296*(2097151&r)+(n>>>0)}var Ln=e=>In(e),Rn=e=>In(e),zn=(...e)=>In(e),Bn=new Map([[1,`float`],[2,`vec2`],[3,`vec3`],[4,`vec4`],[9,`mat3`],[16,`mat4`]]);function Vn(e){return Bn.get(e)}function Hn(e){if(e==null)return null;let t=typeof e;return e.isNode===!0?`node`:t===`number`?`float`:t===`boolean`?`bool`:t===`string`?`string`:t===`function`?`shader`:e.isVector2===!0?`vec2`:e.isVector3===!0?`vec3`:e.isVector4===!0?`vec4`:e.isMatrix2===!0?`mat2`:e.isMatrix3===!0?`mat3`:e.isMatrix4===!0?`mat4`:e.isColor===!0?`color`:e instanceof ArrayBuffer?`ArrayBuffer`:null}function Un(e){if(e.isDepthTexture===!0)return`float`;let t=e.format,n;n=t===1028||t===1029||t===1026||t===1027||t===1021?1:t===1030||t===1031?2:t===1022||t===1032?3:4;let r;if(r=e.type===1014?`uint`:e.type===1013?`int`:`float`,n===1)return r;let i=Vn(n);return r!==`float`&&(i=r[0]+i),i}function Wn(e,...t){let n=e?e.slice(-4):void 0;return t.length===1&&(n===`vec2`?t=[t[0],t[0]]:n===`vec3`?t=[t[0],t[0],t[0]]:n===`vec4`&&(t=[t[0],t[0],t[0],t[0]])),e===`color`?new _t(...t):n===`vec2`?new ye(...t):n===`vec3`?new P(...t):n===`vec4`?new Le(...t):n===`mat2`?new An(...t):n===`mat3`?new Se(...t):n===`mat4`?new ze(...t):e===`bool`?t[0]||!1:e===`float`||e===`int`||e===`uint`?t[0]||0:e===`string`?t[0]||``:e===`ArrayBuffer`?qn(t[0]):null}function Gn(e){let t=``,n=new Uint8Array(e);for(let e=0;e<n.length;e++)t+=String.fromCharCode(n[e]);return btoa(t)}function Kn(e,t){let n={...e,...t};return e.overrideNodes!==void 0&&t.overrideNodes!==void 0&&e.overrideNodes!==t.overrideNodes&&(n.overrideNodes=new Map([...e.overrideNodes,...t.overrideNodes])),n}function qn(e){return Uint8Array.from(atob(e),e=>e.charCodeAt(0)).buffer}function Jn(e){return e[0]!==void 0&&e[0]!==null&&(e[0].isNode||Object.getPrototypeOf(e[0])!==Object.prototype)}var Yn={analyze:`setup`,generate:`analyze`},Xn=0,z=class e extends de{static get type(){return`Node`}constructor(t=null){super(),this.nodeType=t,this.updateType=R.NONE,this.updateBeforeType=R.NONE,this.updateAfterType=R.NONE,this.version=0,this.name=``,this.global=!1,this.parents=!1,this.assignable=!1,this.isNode=!0,this._inspectorNode=null,this._cacheKey=null,this._uuid=null,this._cacheKeyVersion=0,this.id=Xn++,this.stackTrace=null,e.captureStackTrace===!0&&(this.stackTrace=new Fn)}isCacheable(){return!0}toAssignable(){return this.assignable=!0,this.toStack()}isAssignable(e){return e.getDataFromNode(this).forceDeclaration!==!0&&this.assignable}isAssign(e){return e.getDataFromNode(this).assign}_updateAssignable(e,t,n=this){let r=e.context.nodeLoop;if(t.stack===void 0&&e.buildStage===`setup`)t.stack=e.declareBeforeBlock(this);else if(this.assignable===!0&&r&&e.buildStage===`analyze`&&n.isCacheable(e)===!1&&e.isDeterministic(n)===!1){let n=e.activeStacks.indexOf(t.stack),i=e.activeStacks.indexOf(e.getDataFromNode(r).stack);n!==-1&&i>=n&&(t.forceDeclaration=!0)}}_declaresAssignable(){return!0}_declareVariable(e,t,n,r,i){let a=e.getVarFromNode(this,null,n,void 0,r,!0,i),o=e.getPropertyName(a),s=r?e.generateLetStatement(a.type,o,a.count):e.generateVarStatement(a.type,o,a.count);return e.addLineFlowCode(`${s} = ${t}`,this),o}_isVariable(e,t){return(t.assign===!0||t.forceDeclaration===!0)&&this.getNodeType(e)!==`void`}_buildVariable(e,t,n){let r=this.getNodeType(e),i=e.getVectorType(r);if(t.propertyName===void 0){let n=this.generate.length<2?e.format(this.generate(e)||``,r,i):this.generate(e,i)||``;t.propertyName=this._declareVariable(e,n,i,!1,`variable`)}return e.format(t.propertyName,i,n)}_isFunctionScope(){return!1}_checkFlowBlock(e,t){if(t.flowBlock!==void 0){let{guard:n,parent:r}=t.flowBlock,i=n!==void 0&&this._isFunctionScope(),a=e.flowBlock;for(;a!==null&&a!==t.flowBlock&&!(i&&a.guard===n&&a.parent===r);)a=a.parent;a===null&&(t.flowBlock=void 0,t.propertyName=void 0,t.snippet=void 0,t.generated=void 0)}}_setFlowBlock(e,t,n,r){let i=this.isGlobal(e)===!1||e.flow.code.length!==r;n===!1&&(t.propertyName!==void 0||t.snippet!==void 0)&&i&&e.flowBlock!==null&&(t.flowBlock=e.flowBlock)}set needsUpdate(e){e===!0&&this.version++}get uuid(){return this._uuid===null&&(this._uuid=pe()),this._uuid}get type(){return this.constructor.type}onUpdate(e,t){return this.updateType=t,this.update=e.bind(this),this}onFrameUpdate(e){return this.onUpdate(e,R.FRAME)}onRenderUpdate(e){return this.onUpdate(e,R.RENDER)}onObjectUpdate(e){return this.onUpdate(e,R.OBJECT)}onReference(e){return this.updateReference=e.bind(this),this}updateReference(){return this}isGlobal(){return this.global}getChildren(){let e=this._getChildren(),t=[];for(let n=0;n<e.length;n++)t.push(e[n].childNode);return t}dispose(){this.dispatchEvent({type:`dispose`})}traverse(e){e(this);for(let t of this.getChildren())t.traverse(e)}_getChildren(e=new Set){let t=[];e.add(this);let n=Object.getOwnPropertyNames(this);for(let r=0;r<n.length;r++){let i=n[r];if(i.charCodeAt(0)===95)continue;let a=this[i];if(!(a===null||typeof a!=`object`&&typeof a!=`function`||e.has(a))){if(Array.isArray(a)===!0)for(let e=0;e<a.length;e++){let n=a[e];n&&n.isNode===!0&&t.push({property:i,index:e,childNode:n})}else if(a&&a.isNode===!0)t.push({property:i,childNode:a});else if(a&&Object.getPrototypeOf(a)===Object.prototype)for(let e in a){if(e.startsWith(`_`)===!0)continue;let n=a[e];n&&n.isNode===!0&&t.push({property:i,index:e,childNode:n})}}}return t}getCacheKey(e=!1,t=null){if(e||=this.version!==this._cacheKeyVersion,e===!0||this._cacheKey===null){t===null&&(t=new Set);let n=[];for(let{property:r,childNode:i}of this._getChildren(t))n.push(Ln(r.slice(0,-4)),i.getCacheKey(e,t));this._cacheKey=zn(Rn(n),this.customCacheKey()),this._cacheKeyVersion=this.version}return this._cacheKey}customCacheKey(){return this.id}getScope(){return this}getHash(){return String(this.id)}getUpdateType(){return this.updateType}getUpdateBeforeType(){return this.updateBeforeType}getUpdateAfterType(){return this.updateAfterType}getElementType(e){let t=this.getNodeType(e);return e.getElementType(t)}getMemberType(){return`void`}getNodeType(e,t=null){let n=e.getDataFromNode(this),r;return t===null?(r=n.type,r===void 0&&(r=this.generateNodeType(e),n.type=r)):(n.typeFromOutput=n.typeFromOutput||{},r=n.typeFromOutput[t],r===void 0&&(r=this.generateNodeType(e,t),n.typeFromOutput[t]=r)),r}generateNodeType(e,t=null){let n=e.getNodeProperties(this);return n.outputNode?n.outputNode.getNodeType(e,t):this.nodeType}getShared(e){let t=this.getHash(e),n=e.getNodeFromHash(t),r=null;if(n&&n!==this)r=n;else if(e.context.overrideNodes){let t=e.context.overrideNodes.get(this);if(t){let n=e.getDataFromNode(this),i=n.overrides||=new Map;i.has(t)===!1?(i.set(t,null),r=t(e).overrideNode(this,null),i.set(t,r)):r=i.get(t)}}return r||this}getArrayCount(){return null}setup(e){let t=e.getNodeProperties(this),n=0;for(let e of this.getChildren())t[`node`+n++]=e;return t.outputNode||null}analyze(e,t=null){let n=e.increaseUsage(this);if(this.parents===!0){let n=e.getDataFromNode(this,`any`);n.stages=n.stages||{},n.stages[e.shaderStage]=n.stages[e.shaderStage]||[],n.stages[e.shaderStage].push(t)}if(n===1){let t=e.getNodeProperties(this);for(let n of Object.values(t))n&&n.isNode===!0&&n.build(e,this)}}generate(e,t){let{outputNode:n}=e.getNodeProperties(this);if(n&&n.isNode===!0)return n.build(e,t)}updateBefore(){A(`Abstract function.`)}updateAfter(){A(`Abstract function.`)}update(){A(`Abstract function.`)}_setupInspector(e){this._inspectorNode!==null&&e.buildStage===`setup`&&e.addNode(this._inspectorNode)}build(e,t=null){this._setupInspector(e);let n=this.getShared(e);if(this!==n)return n.build(e,t);let r=e.getDataFromNode(this);this.assignable===!0&&this._declaresAssignable()&&this._updateAssignable(e,r),r.buildStages=r.buildStages||{setup:!1,analyze:!1,generate:!1},r.buildStages[e.buildStage]=!0;let i=Yn[e.buildStage];if(i&&r.buildStages[i]!==!0){let t=e.getBuildStage();e.setBuildStage(i),this.build(e),e.setBuildStage(t)}e.addChain(this);let a=null,o=e.getBuildStage();if(o===`setup`){e.addNode(this),this.updateReference(e);let t=e.getNodeProperties(this);if(t.initialized!==!0){t.initialized=!0,t.outputNode=this.setup(e)||t.outputNode||null;for(let n of Object.values(t))if(n&&n.isNode===!0){if(n.parents===!0){let t=e.getNodeProperties(n);t.parents=t.parents||[],t.parents.push(this)}n.build(e)}e.addSequentialNode(this)}a=t.outputNode}else if(o===`analyze`)this.analyze(e,t);else if(o===`generate`){this._checkFlowBlock(e,r);let n=r.propertyName!==void 0||r.snippet!==void 0,i=e.flow.code.length,o=this.isCacheable(e)&&e.isReference(t)===!1,s=o?e.getVectorType(this.getNodeType(e,t)):null,c=o&&s!==`void`&&t!==`void`&&r.usageCount>1,l=c?s:t;if(this.assignable===!0&&this._declaresAssignable()&&this._isVariable(e,r))a=this._buildVariable(e,r,t);else if(o&&r.propertyName!==void 0)a=e.format(r.propertyName,s,t);else{if(this.generate.length<2){let t=this.getNodeType(e);a=r.snippet,a===void 0&&(r.generated===void 0?(r.generated=!0,a=this.generate(e)||``,r.snippet=a):(A(`Node: Recursion detected.`,this),a=`/* Recursion detected. */`)),a=e.format(a,t,l)}else a=this.generate(e,l)||``;if(a===``&&l!==null&&l!==`void`&&l!==`OutputType`&&(j(`TSL: Invalid generated code, expected a "${l}".`),a=e.generateConst(l)),c){let n=this._declareVariable(e,a,s,r.assign!==!0,`cacheVariable`);r.snippet=a,r.propertyName=n,a=e.format(n,s,t)}}this._setFlowBlock(e,r,n,i)}return e.removeChain(this),a}getSerializeChildren(){return this._getChildren()}serialize(e){let t=this.getSerializeChildren(),n={};for(let{property:r,index:i,childNode:a}of t)i===void 0?n[r]=a.toJSON(e.meta).uuid:(n[r]===void 0&&(n[r]=Number.isInteger(i)?[]:{}),n[r][i]=a.toJSON(e.meta).uuid);Object.keys(n).length>0&&(e.inputNodes=n)}deserialize(e){if(e.inputNodes!==void 0){let t=e.meta.nodes;for(let n in e.inputNodes)if(Array.isArray(e.inputNodes[n])){let r=[];for(let i of e.inputNodes[n])r.push(t[i]);this[n]=r}else if(typeof e.inputNodes[n]==`object`){let r={};for(let i in e.inputNodes[n])r[i]=t[e.inputNodes[n][i]];this[n]=r}else{let r=e.inputNodes[n];this[n]=t[r]}}}toJSON(e){let{uuid:t,type:n}=this,r=e===void 0||typeof e==`string`;r&&(e={textures:{},images:{},nodes:{}});let i=e.nodes[t];i===void 0&&(i={uuid:t,type:n,meta:e,metadata:{version:4.7,type:`Node`,generator:`Node.toJSON`}},r!==!0&&(e.nodes[i.uuid]=i),this.serialize(i),delete i.meta);function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(r){let t=a(e.textures),n=a(e.images),r=a(e.nodes);t.length>0&&(i.textures=t),n.length>0&&(i.images=n),r.length>0&&(i.nodes=r)}return i}};z.captureStackTrace=!1;var Zn=class extends z{static get type(){return`ArrayElementNode`}constructor(e,t){super(),this.node=e,this.indexNode=t,this.isArrayElementNode=!0}isCacheable(){return!1}getScope(){return this.node.getScope()}generateNodeType(e){return this.node.getElementType(e)}getMemberType(e,t){return this.node.getMemberType(e,t)}generate(e){let t=this.indexNode.getNodeType(e);return`${this.node.build(e)}[ ${this.indexNode.build(e,!e.isVector(t)&&e.isInteger(t)?t:`uint`)} ]`}},Qn=class extends z{static get type(){return`ConvertNode`}constructor(e,t){super(),this.node=e,this.convertTo=t}generateNodeType(e){let t=this.node.getNodeType(e),n=null;for(let r of this.convertTo.split(`|`))(n===null||e.getTypeLength(t)===e.getTypeLength(r))&&(n=r);return n}serialize(e){super.serialize(e),e.convertTo=this.convertTo}deserialize(e){super.deserialize(e),this.convertTo=e.convertTo}generate(e,t){let n=this.node,r=this.getNodeType(e),i=n.build(e,r);return e.format(i,r,t)}},$n=class extends z{static get type(){return`JoinNode`}constructor(e=[],t=null){super(t),this.nodes=e}generateNodeType(e){return this.nodeType===null?e.getTypeFromLength(this.nodes.reduce((t,n)=>t+e.getTypeLength(n.getNodeType(e)),0)):e.getVectorType(this.nodeType)}generate(e,t){let n=this.getNodeType(e),r=e.getTypeLength(n),i=this.nodes,a=e.getComponentType(n),o=[],s=0;for(let t of i){if(s>=r){j(`TSL: Length of parameters exceeds maximum length of function '${n}()' type.`,this.stackTrace);break}let i=t.getNodeType(e),c=e.getTypeLength(i),l;if(s+c>r&&(j(`TSL: Length of '${n}()' data exceeds maximum length of output type.`,this.stackTrace),c=r-s,i=e.getTypeFromLength(c)),s+=c,l=t.build(e,i),e.getComponentType(i)!==a){let t=e.getTypeFromLength(c,a);l=e.format(l,i,t)}o.push(l)}let c=`${e.getType(n)}( ${o.join(`, `)} )`;return e.format(c,n,t)}},er=Mn.join(``),tr=class extends z{static get type(){return`SplitNode`}constructor(e,t=`x`){super(),this.node=e,this.components=t,this.isSplitNode=!0}isCacheable(){return!1}getVectorLength(){let e=this.components.length;for(let t of this.components)e=Math.max(Mn.indexOf(t)+1,e);return e}getComponentType(e){return e.getComponentType(this.node.getNodeType(e))}generateNodeType(e){return e.getTypeFromLength(this.components.length,this.getComponentType(e))}getScope(){return this.node.getScope()}generate(e,t){let n=this.node,r=e.getTypeLength(n.getNodeType(e)),i=null;if(r>1){let a=null;this.getVectorLength()>=r&&(a=e.getTypeFromLength(this.getVectorLength(),this.getComponentType(e)));let o=n.build(e,a);i=this.components.length===r&&this.components===er.slice(0,this.components.length)?e.format(o,a,t):e.format(`${o}.${this.components}`,this.getNodeType(e),t)}else i=n.build(e,t);return i}serialize(e){super.serialize(e),e.components=this.components}deserialize(e){super.deserialize(e),this.components=e.components}},nr=class extends z{static get type(){return`SetNode`}constructor(e,t,n){super(),this.sourceNode=e,this.components=t,this.targetNode=n}generateNodeType(e){return this.sourceNode.getNodeType(e)}generate(e){let{sourceNode:t,components:n,targetNode:r}=this,i=this.getNodeType(e),a=e.getComponentType(r.getNodeType(e)),o=e.getTypeFromLength(n.length,a),s=r.build(e,o),c=t.build(e,i),l=e.getTypeLength(i),u=[];for(let e=0;e<l;e++){let t=Mn[e];t===n[0]?(u.push(s),e+=n.length-1):u.push(c+`.`+t)}return`${e.getType(i)}( ${u.join(`, `)} )`}},rr=class extends z{static get type(){return`FlipNode`}constructor(e,t){super(),this.sourceNode=e,this.components=t}generateNodeType(e){return this.sourceNode.getNodeType(e)}generate(e){let{components:t,sourceNode:n}=this,r=this.getNodeType(e),i=n.build(e),a=e.getVarFromNode(this),o=e.getPropertyName(a);e.addLineFlowCode(o+` = `+i,this);let s=e.getTypeLength(r),c=[],l=0;for(let e=0;e<s;e++){let n=Mn[e];n===t[l]?(c.push(`1.0 - `+(o+`.`)+n),l++):c.push(o+`.`+n)}return`${e.getType(r)}( ${c.join(`, `)} )`}},ir=class extends z{static get type(){return`InputNode`}constructor(e,t=null){super(t),this.isInputNode=!0,this.value=e,this.precision=null}isCacheable(){return!1}generateNodeType(){return this.nodeType===null?Hn(this.value):this.nodeType}getInputType(e){return this.getNodeType(e)}setPrecision(e){return this.precision=e,this}serialize(e){super.serialize(e),e.value=this.value,this.value&&this.value.toArray&&(e.value=this.value.toArray()),e.valueType=Hn(this.value),e.nodeType=this.nodeType,e.valueType===`ArrayBuffer`&&(e.value=Gn(e.value)),e.precision=this.precision}deserialize(e){super.deserialize(e),this.nodeType=e.nodeType,this.value=Array.isArray(e.value)?Wn(e.valueType,...e.value):e.value,this.precision=e.precision||null,this.value&&this.value.fromArray&&(this.value=this.value.fromArray(e.value))}generate(){A(`Abstract function.`)}},ar=/float|u?int/,or=class extends ir{static get type(){return`ConstNode`}constructor(e,t=null){super(e,t),this.isConstNode=!0,this.isWeak=!1}generateConst(e){return e.generateConst(this.getNodeType(e),this.value)}generate(e,t){let n=this.getNodeType(e);if(ar.test(n)&&ar.test(t)){let r=this.value;return n===`int`?r=Math.trunc(r):n===`uint`&&(r=r>=0?Math.trunc(r):0),e.generateConst(t,r)}return e.format(this.generateConst(e),n,t)}serialize(e){super.serialize(e),e.isWeak=this.isWeak}deserialize(e){super.deserialize(e),this.isWeak=e.isWeak===!0}},sr=class extends z{static get type(){return`MemberNode`}constructor(e,t){super(),this.structNode=e,this.property=t,this.isMemberNode=!0}isCacheable(){return!1}getScope(){return this.structNode.getScope()}hasMember(e){return this.structNode.isMemberNode&&this.structNode.hasMember(e)===!1?!1:this.structNode.getMemberType(e,this.property)!==`void`}generateNodeType(e){return this.hasMember(e)===!1?`float`:this.structNode.getMemberType(e,this.property)}getMemberType(e,t){if(this.hasMember(e)===!1)return`float`;let n=this.getNodeType(e);return e.getStructTypeNode(n).getMemberType(e,t)}generate(e){if(this.hasMember(e)===!1){A(`TSL: Member "${this.property}" does not exist in struct.`,this.stackTrace);let t=this.getNodeType(e);return e.generateConst(t)}return this.structNode.build(e)+`.`+this.property}},cr=null,lr=new WeakMap,ur=new Map;function B(e,t){if(ur.has(e))A(`TSL: Redefinition of method chaining '${e}'.`);else{if(typeof t!=`function`)throw Error(`THREE.TSL: Node element ${e} is not a function`);ur.set(e,t),e!==`assign`&&(z.prototype[e]=function(...e){return this.isStackNode?this.addToStack(t(...e)):t(this,...e)},z.prototype[e+`Assign`]=function(...e){return this.isStackNode?this.assign(e[0],t(...e)):this.assign(t(this,...e))})}}var dr=e=>e.replace(/r|s/g,`x`).replace(/g|t/g,`y`).replace(/b|p/g,`z`).replace(/a|q/g,`w`),fr=e=>dr(e).split(``).sort().join(``);z.prototype.assign=function(...e){if(this.isStackNode!==!0)return cr===null?j(`TSL: No stack defined for assign operation. Make sure the assign is inside a Fn().`,new Fn):cr.assign(this,...e),this;{let t=ur.get(`assign`);return this.addToStack(t(...e))}},z.prototype.get=function(e){return new sr(this,e)};var pr={},mr=new WeakMap;function hr(e){let t=mr.get(e);return t===void 0&&(t={},mr.set(e,t)),t}function gr(e,t,n){pr[e]=pr[t]=pr[n]={get(){let t=hr(this),n=t[e];return n===void 0&&(n=new tr(this,e),t[e]=n),n},set(t){this[e].assign(H(t))}};let r=e.toUpperCase(),i=t.toUpperCase(),a=n.toUpperCase();z.prototype[`set`+r]=z.prototype[`set`+i]=z.prototype[`set`+a]=function(t){let n=fr(e);return new nr(this,n,H(t))},z.prototype[`flip`+r]=z.prototype[`flip`+i]=z.prototype[`flip`+a]=function(){let t=fr(e);return new rr(this,t)}}var _r=[`x`,`y`,`z`,`w`],vr=[`r`,`g`,`b`,`a`],yr=[`s`,`t`,`p`,`q`];for(let e=0;e<4;e++){let t=_r[e],n=vr[e],r=yr[e];gr(t,n,r);for(let i=0;i<4;i++){t=_r[e]+_r[i],n=vr[e]+vr[i],r=yr[e]+yr[i],gr(t,n,r);for(let a=0;a<4;a++){t=_r[e]+_r[i]+_r[a],n=vr[e]+vr[i]+vr[a],r=yr[e]+yr[i]+yr[a],gr(t,n,r);for(let o=0;o<4;o++)t=_r[e]+_r[i]+_r[a]+_r[o],n=vr[e]+vr[i]+vr[a]+vr[o],r=yr[e]+yr[i]+yr[a]+yr[o],gr(t,n,r)}}}for(let e=0;e<32;e++)pr[e]={get(){let t=hr(this),n=t[e];return n===void 0&&(n=new Zn(this,new or(e,`uint`)),t[e]=n),n},set(t){this[e].assign(H(t))}};Object.defineProperties(z.prototype,pr);var br=function(e,t=null){let n=Hn(e);return n===`node`?e:t===null&&(n===`float`||n===`boolean`)||n&&n!==`shader`&&n!==`string`?zr(e,t):n===`shader`?e.isFn?e:W(e):e},xr=function(e,t=null){for(let n in e)e[n]=H(e[n],t);return e},Sr=function(e,t=null){let n=e.length;for(let r=0;r<n;r++)e[r]=H(e[r],t);return e},Cr=function(e,t=null,n=null,r=null){function i(e){return r!==null&&(Object.assign(e,r),r.assignable===!0&&(e=e.toAssignable())),e}let a,o=t,s,c;function l(t){let n;return n=o?/[a-z]/i.test(o)?o+`()`:o:e.type,s!==void 0&&t.length<s?(j(`TSL: "${n}" parameter length is less than minimum required.`,new Fn),t.concat(Array(s-t.length).fill(0))):c!==void 0&&t.length>c?(j(`TSL: "${n}" parameter length exceeds limit.`,new Fn),t.slice(0,c)):t}return t===null?a=(...t)=>i(new e(...Wr(l(t)))):n===null?a=(...n)=>i(new e(t,...Wr(l(n)))):(n=H(n),a=(...r)=>i(new e(t,...Wr(l(r)),n))),a.setParameterLength=(...e)=>(e.length===1?s=c=e[0]:e.length===2&&([s,c]=e),a),a.setName=e=>(o=e,a),a},wr=function(e,...t){return new e(...Wr(t))},Tr=class extends z{constructor(e,t){super(),this.shaderNode=e,this.rawInputs=t,this.isShaderCallNodeInternal=!0}isCacheable(e){return this.getOutputNode(e).nodes.length===0}generateNodeType(e){return this.shaderNode.nodeType||this.getOutputNode(e).getNodeType(e)}getElementType(e){return this.getOutputNode(e).getElementType(e)}getMemberType(e,t){return this.getOutputNode(e).getMemberType(e,t)}call(e){let{shaderNode:t,rawInputs:n}=this,r=e.getNodeProperties(t),i=e.getClosestSubBuild(t.subBuilds)||``,a=i||`default`;if(r[a])return r[a];let o=e.subBuildFn,s=e.fnCall;e.subBuildFn=i,e.fnCall=this;let c=null,l=t.layout?e._getLayoutInputs(t,n):null;if(l!==null){let n=t.layout.inputs;if(Jn(l)){let t=l;for(let r=0;r<n.length;r++){let n=t[r];n&&n.isNode&&n.build(e)}}else{let t=l[0];for(let r of n){let n=t[r.name];n&&n.isNode&&n.build(e)}}let r=e.buildFunctionNode(t);e.addInclude(r);let i=Er(l);c=r.call(i)}else{let r=lr.get(e);r===void 0&&(r=new Proxy(e,{get:(e,t,n)=>Symbol.iterator===t?function*(){yield}:Reflect.get(e,t,n)}),lr.set(e,r));let i=n?Dr(n):null,a=Array.isArray(n)?n.length>0:n!==null,o=t.jsFunc;c=H(a||o.length>1?o(i,r):o(r))}return e.subBuildFn=o,e.fnCall=s,t.once&&(r[a]=c),c}setupOutput(e){return e.addStack(),e.stack.outputNode=this.call(e),e.removeStack()}getOutputNode(e){let t=e.getNodeProperties(this),n=e.getSubBuildOutput(this);return t[n]=t[n]||this.setupOutput(e),t[n].subBuild=e.getClosestSubBuild(this),t[n]}generate(e,t){return this.getOutputNode(e).build(e,t)||``}build(e,t=null){this._setupInspector(e);let n=this.getShared(e);if(this!==n)return n.build(e,t);let r=null,i=e.getBuildStage(),a=e.getNodeProperties(this),o=this.assignable===!0?e.getDataFromNode(this):null;o!==null&&this._updateAssignable(e,o);let s=e.getSubBuildOutput(this),c=this.getOutputNode(e),l=e.fnCall;if(e.fnCall=this,i===`setup`){let t=e.getSubBuildProperty(`initialized`,this);if(a[t]!==!0&&(a[t]=!0,a[s]=this.getOutputNode(e),a[s].build(e),this.shaderNode.subBuilds))for(let t of e.chaining){let n=e.getDataFromNode(t,`any`);n.subBuilds=n.subBuilds||new Set;for(let e of this.shaderNode.subBuilds)n.subBuilds.add(e)}r=a[s]}else if(i===`analyze`)(o===null||this._isVariable(e,o)===!1||e.increaseUsage(this)===1)&&c.build(e,t);else if(i===`generate`){if(o!==null&&this._isVariable(e,o)){this._checkFlowBlock(e,o);let n=o.propertyName!==void 0,i=e.flow.code.length;r=this._buildVariable(e,o,t),this._setFlowBlock(e,o,n,i)}else r=c.build(e,t)||``}return e.fnCall=l,r}};function Er(e){return Ur(e),Jn(e)?[...e]:e[0]}function Dr(e){let t=0;return Ur(e),new Proxy(e,{get:(n,r,i)=>{let a;if(r===`length`)return a=e.length;if(Symbol.iterator===r)a=function*(){for(let t of e)yield t};else{if(e.length>0){if(Object.getPrototypeOf(e[0])===Object.prototype){let n=e[0];a=n[r]===void 0?n[t++]:Reflect.get(n,r,i)}else e[0]instanceof z&&(a=e[r]===void 0?e[t++]:Reflect.get(e,r,i))}else a=Reflect.get(n,r,i);a=H(a)}return a}})}var Or=class extends z{constructor(e,t){super(t),this.jsFunc=e,this.layout=null,this.global=!0,this.once=!1}isCacheable(){return!1}setLayout(e){return this.layout=e,this}getLayout(){return this.layout}call(e=null){return new Tr(this,e)}setup(){return this.call()}},kr=[!1,!0],Ar=[0,1,2,3],jr=[-1,-2],Mr=[.5,1.5,1/3,1e-6,1e6,Math.PI,Math.PI*2,1/Math.PI,2/Math.PI,1/(Math.PI*2),Math.PI/2],Nr=new Map;for(let e of kr)Nr.set(e,new or(e));var Pr=new Map;for(let e of Ar)Pr.set(e,new or(e,`uint`));var Fr=new Map;for(let e of Pr.keys())Fr.set(e,new or(e,`int`));for(let e of jr)Fr.set(e,new or(e,`int`));var Ir=new Map;for(let e of Fr.keys())Ir.set(e,new or(e));for(let e of Mr)Ir.set(e,new or(e));for(let e of Mr)Ir.set(-e,new or(-e));var Lr={bool:Nr,uint:Pr,ints:Fr,float:Ir},Rr=new Map(Nr),zr=(e,t)=>{if(Rr.has(e))return Rr.get(e);if(e.isNode===!0)return e;{let n=new or(e,t);return n.isWeak=!t&&typeof e==`number`,n}};for(let e of Ir.keys())Rr.set(e,zr(e));var V=function(e,t=null){return(...n)=>{for(let t of n)if(t===void 0)return j(`TSL: Invalid parameter for the type "${e}".`,new Fn),new or(0,e);if((n.length===0||![`bool`,`float`,`int`,`uint`].includes(e)&&n.every(e=>{let t=typeof e;return t!==`object`&&t!==`function`}))&&(n=[Wn(e,...n)]),n.length===1&&t!==null&&t.has(n[0])){let e=t.get(n[0]);return new or(e.value,e.nodeType).toAssignable()}if(n.length===1){let t=n[0],r=zr(t,e);return r.nodeType===e?r===t?new Qn(r,e).toAssignable():Rr.get(t)===r?new or(r.value,r.nodeType).toAssignable():r.toAssignable():new Qn(r,e).toAssignable()}return new $n(n.map(e=>zr(e)),e).toAssignable()}};function Br(e){return e&&e.isNode&&e.traverse(t=>{t.isConstNode&&(e=t.value)}),!!e}var Vr=e=>e==null?null:e.nodeType||e.convertTo||(typeof e==`string`?e:null);function Hr(e,t){return new Or(e,t)}var H=(e,t=null)=>br(e,t),Ur=(e,t=null)=>new xr(e,t),Wr=(e,t=null)=>new Sr(e,t),Gr=(e,t=null,n=null,r=null)=>new Cr(e,t,n,r),Kr=(e,...t)=>new wr(e,...t),U=(e,t=null,n=null,r={})=>new Cr(e,t,n,{...r,assignable:!0}),qr=0,Jr=class extends z{constructor(e,t=null){super();let n=null;t!==null&&(typeof t==`object`?n=t.return:(typeof t==`string`?n=t:j(`TSL: Invalid layout type.`,new Fn),t=null)),this.shaderNode=new Hr(e,n),t!==null&&this.setLayout(t),this.isFn=!0}isCacheable(){return!1}setLayout(e){let t=this.shaderNode.nodeType;if(typeof e.inputs!=`object`){let n={name:`fn`+qr++,type:t,inputs:[]};for(let t in e)t!==`return`&&n.inputs.push({name:t,type:e[t]});e=n}return this.shaderNode.setLayout(e),this}generateNodeType(e){return this.shaderNode.getNodeType(e)||`float`}call(...e){let t=this.shaderNode.call(e);return this.shaderNode.nodeType===`void`?t.toStack():t.toAssignable()}once(e=null){return this.shaderNode.once=!0,this.shaderNode.subBuilds=e,this}generate(e){let t=this.getNodeType(e);return j(`TSL: "Fn()" was declared but not invoked. Try calling it like "Fn()( ...params )".`,this.stackTrace),e.generateConst(t)}};function W(e,t=null){let n=new Jr(e,t);return new Proxy(()=>{},{apply(e,t,r){return n.call(...r)},get(e,t,r){return Reflect.get(n,t,r)},set(e,t,r,i){return Reflect.set(n,t,r,i)}})}function Yr(e){return e}B(`toStack`,Yr);var Xr=new V(`color`),G=new V(`float`,Lr.float),Zr=new V(`int`,Lr.ints),Qr=new V(`uint`,Lr.uint),$r=new V(`bool`,Lr.bool),ei=new V(`vec2`),ti=new V(`ivec2`),ni=new V(`uvec2`),ri=new V(`bvec2`),ii=new V(`vec3`),ai=new V(`ivec3`),oi=new V(`uvec3`),si=new V(`bvec3`),ci=new V(`vec4`),li=new V(`ivec4`),ui=new V(`uvec4`),di=new V(`bvec4`),fi=new V(`mat2`),pi=new V(`mat3`),mi=new V(`mat4`);B(`toColor`,Xr),B(`toFloat`,G),B(`toInt`,Zr),B(`toUint`,Qr),B(`toBool`,$r),B(`toVec2`,ei),B(`toIVec2`,ti),B(`toUVec2`,ni),B(`toBVec2`,ri),B(`toVec3`,ii),B(`toIVec3`,ai),B(`toUVec3`,oi),B(`toBVec3`,si),B(`toVec4`,ci),B(`toIVec4`,li),B(`toUVec4`,ui),B(`toBVec4`,di),B(`toMat2`,fi),B(`toMat3`,pi),B(`toMat4`,mi),B(`element`,Gr(Zn).setParameterLength(2)),B(`convert`,(e,t)=>new Qn(H(e),t)),B(`assign`,Gr(class extends z{static get type(){return`AssignNode`}constructor(e,t){super(),this.targetNode=e,this.sourceNode=t,this.isAssignNode=!0}isCacheable(){return!1}generateNodeType(e,t){return t===`void`?`void`:this.targetNode.getNodeType(e)}needsSplitAssign(e){let{targetNode:t}=this;if(e.isAvailable(`swizzleAssign`)===!1&&t.isSplitNode&&t.components.length>1){let n=e.getTypeLength(t.node.getNodeType(e));return Mn.join(``).slice(0,n)!==t.components}return!1}setup(e){let{targetNode:t,sourceNode:n}=this,r=t.getScope(),i=e.getDataFromNode(r);i.assign=!0;let a=e.getNodeProperties(this);a.sourceNode=n,a.targetNode=t.context({assign:!0})}generate(e,t){let{targetNode:n,sourceNode:r}=e.getNodeProperties(this),i=this.needsSplitAssign(e),a=n.build(e),o=n.getNodeType(e),s=r.build(e,o),c=r.getNodeType(e),l=e.getDataFromNode(this),u;if(l.propertyName!==void 0)t!==`void`&&(u=a);else if(i){let r=e.getVarFromNode(this,null,o),i=e.getPropertyName(r);e.addLineFlowCode(`${i} = ${s}`,this);let c=n.node,l=c.node.context({assign:!0}).build(e);for(let t=0;t<c.components.length;t++){let n=c.components[t];e.addLineFlowCode(`${l}.${n} = ${i}[ ${t} ]`,this)}t!==`void`&&(u=a)}else u=`${a} = ${s}`,(t===`void`||c===`void`)&&(e.addLineFlowCode(u,this),t!==`void`&&(u=a));return l.propertyName=a,e.format(u,o,t)}}).setParameterLength(2));var hi=class extends z{static get type(){return`ArrayNode`}constructor(e,t,n=null){super(e),this.count=t,this.values=n,this.isArrayNode=!0}getArrayCount(){return this.count}generateNodeType(e){return this.nodeType===null?this.values[0].getNodeType(e):this.nodeType}getElementType(e){return this.getNodeType(e)}getMemberType(e,t){return this.nodeType===null?this.values[0].getMemberType(e,t):super.getMemberType(e,t)}generate(e){let t=this.getNodeType(e);return e.generateArray(t,this.count,this.values)}},gi=(...e)=>{let t;if(e.length===1){let n=e[0].map(e=>H(e));t=new hi(null,n.length,n)}else t=new hi(e[0],e[1]);return t};B(`toArray`,(e,t)=>gi(Array(t).fill(e)));var _i=class extends z{static get type(){return`UniformGroupNode`}constructor(e,t=!1,n=1,r=null){super(`string`),this.name=e,this.shared=t,this.order=n,this.updateType=r,this.isUniformGroup=!0}isCacheable(){return!1}update(){this.needsUpdate=!0}serialize(e){super.serialize(e),e.name=this.name,e.version=this.version,e.shared=this.shared}deserialize(e){super.deserialize(e),this.name=e.name,this.version=e.version,this.shared=e.shared}},vi=(e,t=1,n=null)=>new _i(e,!1,t,n),yi=(e,t=0,n=null)=>new _i(e,!0,t,n);R.FRAME;var bi=yi(`render`,0,R.RENDER),xi=vi(`object`,1,R.OBJECT),Si=class extends ir{static get type(){return`UniformNode`}constructor(e,t=null){super(e,t),this.isUniformNode=!0,this.name=``,this.groupNode=xi}setName(e){return this.name=e,this}label(e){return A(`TSL: "label()" has been deprecated. Use "setName()" instead.`,new Fn),this.setName(e)}setGroup(e){return this.groupNode=e,this}getGroup(){return this.groupNode}getUniformHash(e){return this.getHash(e)}getSharedNode(e){let t=this.getUniformHash(e),n=e.getNodeFromHash(t);return n===void 0&&(e.setHashNode(this,t),n=this),n}onUpdate(e,t){return e=e.bind(this),super.onUpdate(t=>{let n=e(t,this);n!==void 0&&(this.value=n)},t)}getInputType(e){let t=super.getInputType(e);return t===`bool`&&(t=`uint`),t}generate(e,t){let n=this.getNodeType(e),r=this.getSharedNode(e),i=r.getInputType(e),a=e.getUniformFromNode(r,i,e.shaderStage,this.name||e.context.nodeName),o=e.getPropertyName(a);e.context.nodeName!==void 0&&delete e.context.nodeName;let s=o;if(n===`bool`){let t=e.getDataFromNode(this),r=t.propertyName;if(r===void 0){let a=e.getVarFromNode(this,null,`bool`);r=e.getPropertyName(a),t.propertyName=r,s=e.format(o,i,n),e.addLineFlowCode(`${r} = ${s}`,this)}s=r}return e.format(s,n,t)}},K=(e,t)=>{let n=Vr(t||e);if(n===e&&(e=Wn(n)),e&&e.isNode===!0){let t=e.value;e.traverse(e=>{e.isConstNode===!0&&(t=e.value)}),e=t}return new Si(e,n)},Ci=class extends z{static get type(){return`PropertyNode`}constructor(e,t=null,n=!1,r=null){super(e),this.name=t,this.varying=n,this.placeholderNode=H(r),this.isPropertyNode=!0,this.global=!0}isCacheable(){return!1}getNodeType(e){let t=super.getNodeType(e);return t===`output`?e.getOutputType():t}customCacheKey(){return Ln(this.type+`:`+(this.name||``)+`:`+(this.varying?`1`:`0`))}getHash(e){return this.name||super.getHash(e)}generate(e){let t;if(this.varying===!0)t=e.getVaryingFromNode(this,this.name),t.needsInterpolation=!0;else if(t=e.getVarFromNode(this,this.name),this.placeholderNode!==null&&e.hasWriteUsage(this)===!1){let n=this.placeholderNode.build(e,this.getNodeType(e));e.addLineFlowCode(`${e.getPropertyName(t)} = ${n}`,this)}return e.getPropertyName(t)}},wi=(e,t,n=null)=>new Ci(e,t,!1,n),Ti=Kr(Ci,`vec4`,`DiffuseColor`),Ei=class extends z{static get type(){return`FunctionCallNode`}constructor(e=null,t={}){super(),this.functionNode=e,this.parameters=t}setParameters(e){return this.parameters=e,this}getParameters(){return this.parameters}generateNodeType(e){return this.functionNode.getNodeType(e)}getMemberType(e,t){return this.functionNode.getMemberType(e,t)}generate(e){let t=[],n=this.functionNode,r=n.getInputs(e),i=this.parameters,a=(t,n)=>{let r=n.type;return r===`pointer`?`&`+t.build(e):t.build(e,r)};if(Array.isArray(i)){if(i.length>r.length)j(`TSL: The number of provided parameters exceeds the expected number of inputs in 'Fn()'.`),i.length=r.length;else if(i.length<r.length)for(j(`TSL: The number of provided parameters is less than the expected number of inputs in 'Fn()'.`);i.length<r.length;)i.push(G(0));for(let e=0;e<i.length;e++)t.push(a(i[e],r[e]))}else for(let e of r){let n=i[e.name];n===void 0?(j(`TSL: Input '${e.name}' not found in \'Fn()\'.`),t.push(a(G(0),e))):t.push(a(n,e))}return`${n.build(e,`property`)}( ${t.join(`, `)} )`}};B(`call`,(e,...t)=>(t=t.length>1||t[0]&&t[0].isNode===!0?Wr(t):Ur(t[0]),new Ei(H(e),t)));var Di={"==":`equal`,"!=":`notEqual`,"<":`lessThan`,">":`greaterThan`,"<=":`lessThanEqual`,">=":`greaterThanEqual`,"%":`mod`},q=class e extends z{static get type(){return`OperatorNode`}constructor(t,n,r,...i){if(super(),i.length>0){let a=new e(t,n,r);for(let n=0;n<i.length-1;n++)a=new e(t,a,i[n]);n=a,r=i[i.length-1]}this.op=t,this.aNode=n,this.bNode=r,this.isOperatorNode=!0}getOperatorMethod(e,t){return e.getMethod(Di[this.op],t)}generateNodeType(e,t=null){let n=this.op,r=this.aNode,i=this.bNode,a=r.getNodeType(e),o=i?i.getNodeType(e):null;if(a===`void`||o===`void`)return t||`void`;if(n===`~`||n===`&`||n===`|`||n===`^`||n===`>>`||n===`<<`)return e.getIntegerType(a);if(n===`&&`||n===`||`||n===`^^`)return`bool`;if(n===`!`){let t=e.getTypeLength(a);return t>1?`bvec${t}`:`bool`}if(n===`==`||n===`!=`||n===`<`||n===`>`||n===`<=`||n===`>=`){let t=Math.max(e.getTypeLength(a),e.getTypeLength(o));return t>1?`bvec${t}`:`bool`}if(o===null)return a;{if(e.isMatrix(a)){if(e.isScalar(o))return a;if(e.isVector(o))return e.getVectorFromMatrix(a);if(e.isMatrix(o))return a}else if(e.isMatrix(o)){if(e.isScalar(a))return o;if(e.isVector(a))return e.getVectorFromMatrix(o)}let t=e.getTypeLength(o)>e.getTypeLength(a)?o:a,n=e.getPromotedComponentType(r,i);return e.changeComponentType(t,n)}}generate(e,t){let n=this.op,{aNode:r,bNode:i}=this,a=this.getNodeType(e,t),o=null,s=null;if(a!==`void`){if(o=r.getNodeType(e),s=i?i.getNodeType(e):null,n===`<`||n===`>`||n===`<=`||n===`>=`||n===`==`||n===`!=`){let t=Math.max(e.getTypeLength(o),e.getTypeLength(s));o=s=e.getTypeFromLength(t,e.getPromotedComponentType(r,i))}else n===`>>`||n===`<<`?(o=a,s=e.changeComponentType(s,`uint`)):e.isMatrix(o)?e.isScalar(s)?s=`float`:e.isVector(s)?s=e.getVectorFromMatrix(o):e.isMatrix(s)||(o=s=a):o=e.isMatrix(s)?e.isScalar(o)?`float`:e.isVector(o)?e.getVectorFromMatrix(s):s=a:s=a}else o=s=a;let c=r.build(e,o),l=i?i.build(e,s):null,u=e.getFunctionOperator(n);if(t!==`void`){let r=e.renderer.coordinateSystem===re;if(n===`==`||n===`!=`||n===`<`||n===`>`||n===`<=`||n===`>=`)return r&&e.isVector(o)?e.format(`${this.getOperatorMethod(e,t)}( ${c}, ${l} )`,a,t):e.format(`( ${c} ${n} ${l} )`,a,t);if(n===`%`)return e.isInteger(s)?e.format(`( ${c} % ${l} )`,a,t):e.format(`${this.getOperatorMethod(e,a)}( ${c}, ${l} )`,a,t);if(n===`!`)return r&&e.isVector(o)?e.format(`not( ${c} )`,t):e.format(`( ${n} ${c} )`,o,t);if(n===`~`)return e.format(`( ${n} ${c} )`,o,t);if(u)return e.format(`${u}( ${c}, ${l} )`,a,t);if(e.isMatrix(o)&&e.isScalar(s))return e.format(`( ${l} ${n} ${c} )`,a,t);if(e.isScalar(o)&&e.isMatrix(s))return e.format(`${c} ${n} ${l}`,a,t);{let i=`( ${c} ${n} ${l} )`;return!r&&a===`bool`&&e.isVector(o)&&e.isVector(s)&&(i=`all${i}`),e.format(i,a,t)}}if(o!==`void`)return u?e.format(`${u}( ${c}, ${l} )`,a,t):e.isMatrix(o)&&e.isScalar(s)?e.format(`${l} ${n} ${c}`,a,t):e.format(`${c} ${n} ${l}`,a,t)}serialize(e){super.serialize(e),e.op=this.op}deserialize(e){super.deserialize(e),this.op=e.op}},Oi=U(q,`+`).setParameterLength(2,1/0).setName(`add`),ki=U(q,`-`).setParameterLength(2,1/0).setName(`sub`),Ai=U(q,`*`).setParameterLength(2,1/0).setName(`mul`),ji=U(q,`/`).setParameterLength(2,1/0).setName(`div`),Mi=U(q,`%`).setParameterLength(2).setName(`mod`),Ni=U(q,`==`).setParameterLength(2).setName(`equal`),Pi=U(q,`!=`).setParameterLength(2).setName(`notEqual`),Fi=U(q,`<`).setParameterLength(2).setName(`lessThan`),Ii=U(q,`>`).setParameterLength(2).setName(`greaterThan`),Li=U(q,`<=`).setParameterLength(2).setName(`lessThanEqual`),Ri=U(q,`>=`).setParameterLength(2).setName(`greaterThanEqual`),zi=U(q,`&&`).setParameterLength(2,1/0).setName(`and`),Bi=U(q,`||`).setParameterLength(2,1/0).setName(`or`),Vi=U(q,`!`).setParameterLength(1).setName(`not`),Hi=U(q,`^^`).setParameterLength(2).setName(`xor`),Ui=U(q,`&`).setParameterLength(2).setName(`bitAnd`),Wi=U(q,`~`).setParameterLength(1).setName(`bitNot`),Gi=U(q,`|`).setParameterLength(2).setName(`bitOr`),Ki=U(q,`^`).setParameterLength(2).setName(`bitXor`),qi=U(q,`<<`).setParameterLength(2).setName(`shiftLeft`),Ji=U(q,`>>`).setParameterLength(2).setName(`shiftRight`),Yi=W(([e])=>(e.addAssign(1),e)),Xi=W(([e])=>(e.subAssign(1),e)),Zi=W(([e])=>{let t=Zr(e).toConst();return e.addAssign(1),t}),Qi=W(([e])=>{let t=Zr(e).toConst();return e.subAssign(1),t});B(`add`,Oi),B(`sub`,ki),B(`mul`,Ai),B(`div`,ji),B(`mod`,Mi),B(`equal`,Ni),B(`notEqual`,Pi),B(`lessThan`,Fi),B(`greaterThan`,Ii),B(`lessThanEqual`,Li),B(`greaterThanEqual`,Ri),B(`and`,zi),B(`or`,Bi),B(`not`,Vi),B(`xor`,Hi),B(`bitAnd`,Ui),B(`bitNot`,Wi),B(`bitOr`,Gi),B(`bitXor`,Ki),B(`shiftLeft`,qi),B(`shiftRight`,Ji),B(`incrementBefore`,Yi),B(`decrementBefore`,Xi),B(`increment`,Zi),B(`decrement`,Qi);var J=class e extends z{static get type(){return`MathNode`}constructor(t,n,r=null,i=null){if(super(),(t===e.MAX||t===e.MIN)&&arguments.length>3){let a=new e(t,n,r);for(let n=3;n<arguments.length-1;n++)a=new e(t,a,arguments[n]);n=a,r=arguments[arguments.length-1],i=null}this.method=t,this.aNode=n,this.bNode=r,this.cNode=i,this.isMathNode=!0}getInputType(e){let t=this.aNode.getNodeType(e),n=this.bNode?this.bNode.getNodeType(e):null,r=this.cNode?this.cNode.getNodeType(e):null,i=e.isMatrix(t)?0:e.getTypeLength(t),a=e.isMatrix(n)?0:e.getTypeLength(n),o=e.isMatrix(r)?0:e.getTypeLength(r),s;if(s=i>a&&i>o?t:a>o?n:o>i?r:t,e.isMatrix(s))return s;let c=$i.has(this.method)?`float`:e.getPromotedComponentType(this.aNode,this.bNode,this.cNode);return e.changeComponentType(s,c)}generateNodeType(t){let n=this.method;return n===e.LENGTH||n===e.DISTANCE||n===e.DOT||n===e.DETERMINANT?`float`:n===e.CROSS?`vec3`:n===e.ALL||n===e.ANY?`bool`:n===e.EQUALS?t.changeComponentType(this.aNode.getNodeType(t),`bool`):this.getInputType(t)}setup(t){let{aNode:n,bNode:r,method:i}=this,a=null;if(i===e.ONE_MINUS)a=ki(1,n);else if(i===e.RECIPROCAL)a=ji(G(1),n);else if(i===e.DIFFERENCE)a=Da(ki(n,r));else if(i===e.TRANSFORM_DIRECTION){let e,i;t.isMatrix(n.getNodeType(t))?(e=n,i=r):(e=r,i=n),a=pa(Ai(e,ci(ii(i),0)).xyz)}return a===null?super.setup(t):a}generate(t,n){if(t.getNodeProperties(this).outputNode)return super.generate(t,n);let r=this.method,i=this.getNodeType(t),a=this.getInputType(t),o=this.aNode,s=this.bNode,c=this.cNode,l=t.renderer.coordinateSystem;if(r===e.NEGATE)return t.format(`( - `+o.build(t,a)+` )`,i,n);{let u=[];return r===e.CROSS?u.push(o.build(t,i),s.build(t,i)):l===2e3&&r===e.STEP?u.push(o.build(t,t.getTypeLength(o.getNodeType(t))===1?`float`:a),s.build(t,a)):l===2e3&&(r===e.MIN||r===e.MAX)?u.push(o.build(t,a),s.build(t,t.getTypeLength(s.getNodeType(t))===1?t.getComponentType(a):a)):r===e.REFRACT?u.push(o.build(t,a),s.build(t,a),c.build(t,`float`)):r===e.MIX?u.push(o.build(t,a),s.build(t,a),c.build(t,t.getTypeLength(c.getNodeType(t))===1?`float`:a)):(l===2001&&r===e.ATAN&&s!==null&&(r=`atan2`),t.shaderStage!==`fragment`&&(r===e.DFDX||r===e.DFDY)&&(j(`TSL: '${r}' is not supported in the ${t.shaderStage} stage.`,this.stackTrace),r=`/*`+r+`*/`),u.push(o.build(t,a)),s!==null&&u.push(s.build(t,a)),c!==null&&u.push(c.build(t,a))),t.format(`${t.getMethod(r,i)}( ${u.join(`, `)} )`,i,n)}}serialize(e){super.serialize(e),e.method=this.method}deserialize(e){super.deserialize(e),this.method=e.method}};J.ALL=`all`,J.ANY=`any`,J.RADIANS=`radians`,J.DEGREES=`degrees`,J.EXP=`exp`,J.EXP2=`exp2`,J.LOG=`log`,J.LOG2=`log2`,J.SQRT=`sqrt`,J.INVERSE_SQRT=`inversesqrt`,J.FLOOR=`floor`,J.CEIL=`ceil`,J.NORMALIZE=`normalize`,J.FRACT=`fract`,J.SIN=`sin`,J.SINH=`sinh`,J.COS=`cos`,J.COSH=`cosh`,J.TAN=`tan`,J.TANH=`tanh`,J.ASIN=`asin`,J.ASINH=`asinh`,J.ACOS=`acos`,J.ACOSH=`acosh`,J.ATAN=`atan`,J.ATANH=`atanh`,J.ABS=`abs`,J.SIGN=`sign`,J.LENGTH=`length`,J.NEGATE=`negate`,J.ONE_MINUS=`oneMinus`,J.DFDX=`dFdx`,J.DFDY=`dFdy`,J.ROUND=`round`,J.RECIPROCAL=`reciprocal`,J.TRUNC=`trunc`,J.FWIDTH=`fwidth`,J.TRANSPOSE=`transpose`,J.DETERMINANT=`determinant`,J.INVERSE=`inverse`,J.EQUALS=`equals`,J.MIN=`min`,J.MAX=`max`,J.STEP=`step`,J.REFLECT=`reflect`,J.DISTANCE=`distance`,J.DIFFERENCE=`difference`,J.DOT=`dot`,J.CROSS=`cross`,J.POW=`pow`,J.TRANSFORM_DIRECTION=`transformDirection`,J.MIX=`mix`,J.CLAMP=`clamp`,J.REFRACT=`refract`,J.SMOOTHSTEP=`smoothstep`,J.FACEFORWARD=`faceforward`;var $i=new Set([J.RADIANS,J.DEGREES,J.EXP,J.EXP2,J.LOG,J.LOG2,J.SQRT,J.INVERSE_SQRT,J.FLOOR,J.CEIL,J.NORMALIZE,J.FRACT,J.SIN,J.SINH,J.COS,J.COSH,J.TAN,J.TANH,J.ASIN,J.ASINH,J.ACOS,J.ACOSH,J.ATAN,J.ATANH,J.LENGTH,J.DFDX,J.DFDY,J.ROUND,J.TRUNC,J.FWIDTH,J.RECIPROCAL,J.STEP,J.REFLECT,J.DISTANCE,J.DOT,J.CROSS,J.POW,J.MIX,J.REFRACT,J.SMOOTHSTEP,J.FACEFORWARD]),ea=G(Math.PI),ta=U(J,J.ALL).setParameterLength(1),na=U(J,J.ANY).setParameterLength(1),ra=U(J,J.RADIANS).setParameterLength(1),ia=U(J,J.DEGREES).setParameterLength(1),aa=U(J,J.EXP).setParameterLength(1),oa=U(J,J.EXP2).setParameterLength(1),sa=U(J,J.LOG).setParameterLength(1),ca=U(J,J.LOG2).setParameterLength(1),la=U(J,J.SQRT).setParameterLength(1),ua=U(J,J.INVERSE_SQRT).setParameterLength(1),da=U(J,J.FLOOR).setParameterLength(1),fa=U(J,J.CEIL).setParameterLength(1),pa=U(J,J.NORMALIZE).setParameterLength(1),ma=U(J,J.FRACT).setParameterLength(1),ha=U(J,J.SIN).setParameterLength(1),ga=U(J,J.SINH).setParameterLength(1),_a=U(J,J.COS).setParameterLength(1),va=U(J,J.COSH).setParameterLength(1),ya=U(J,J.TAN).setParameterLength(1),ba=U(J,J.TANH).setParameterLength(1),xa=U(J,J.ASIN).setParameterLength(1),Sa=U(J,J.ASINH).setParameterLength(1),Ca=U(J,J.ACOS).setParameterLength(1),wa=U(J,J.ACOSH).setParameterLength(1),Ta=U(J,J.ATAN).setParameterLength(1,2),Ea=U(J,J.ATANH).setParameterLength(1),Da=U(J,J.ABS).setParameterLength(1),Oa=U(J,J.SIGN).setParameterLength(1),ka=U(J,J.LENGTH).setParameterLength(1),Aa=U(J,J.NEGATE).setParameterLength(1),ja=U(J,J.ONE_MINUS).setParameterLength(1),Ma=U(J,J.DFDX).setParameterLength(1),Na=U(J,J.DFDY).setParameterLength(1),Pa=U(J,J.ROUND).setParameterLength(1),Fa=U(J,J.RECIPROCAL).setParameterLength(1),Ia=U(J,J.TRUNC).setParameterLength(1),La=U(J,J.FWIDTH).setParameterLength(1),Ra=U(J,J.TRANSPOSE).setParameterLength(1),za=U(J,J.DETERMINANT).setParameterLength(1),Ba=U(J,J.INVERSE).setParameterLength(1),Va=U(J,J.MIN).setParameterLength(2,1/0),Ha=U(J,J.MAX).setParameterLength(2,1/0),Ua=U(J,J.STEP).setParameterLength(2),Wa=U(J,J.REFLECT).setParameterLength(2),Ga=U(J,J.DISTANCE).setParameterLength(2),Ka=U(J,J.DIFFERENCE).setParameterLength(2),qa=U(J,J.DOT).setParameterLength(2),Ja=U(J,J.CROSS).setParameterLength(2),Ya=U(J,J.POW).setParameterLength(2),Xa=e=>Ai(e,e),Za=e=>Ai(e,e,e),Qa=e=>Ai(e,e,e,e),$a=U(J,J.TRANSFORM_DIRECTION).setParameterLength(2),eo=(e,t)=>pa(Ai(t,ci(ii(e),0)).xyz),to=(e,t)=>pa(ci(ii(e),0).mul(t).xyz),no=e=>Ai(Oa(e),Ya(Da(e),1/3)),ro=e=>qa(e,e),io=U(J,J.MIX).setParameterLength(3),ao=(e,t=0,n=1)=>new J(J.CLAMP,H(e),H(t),H(n)),oo=e=>ao(e),so=U(J,J.REFRACT).setParameterLength(3),co=U(J,J.SMOOTHSTEP).setParameterLength(3),lo=U(J,J.FACEFORWARD).setParameterLength(3),uo=W(([e])=>ma(ha(Mi(qa(e.xy,ei(12.9898,78.233)),ea)).mul(43758.5453)),{uv:`vec2`,return:`float`});B(`all`,ta),B(`any`,na),B(`radians`,ra),B(`degrees`,ia),B(`exp`,aa),B(`exp2`,oa),B(`log`,sa),B(`log2`,ca),B(`sqrt`,la),B(`inverseSqrt`,ua),B(`floor`,da),B(`ceil`,fa),B(`normalize`,pa),B(`fract`,ma),B(`sin`,ha),B(`sinh`,ga),B(`cos`,_a),B(`cosh`,va),B(`tan`,ya),B(`tanh`,ba),B(`asin`,xa),B(`asinh`,Sa),B(`acos`,Ca),B(`acosh`,wa),B(`atan`,Ta),B(`atanh`,Ea),B(`abs`,Da),B(`sign`,Oa),B(`length`,ka),B(`lengthSq`,ro),B(`negate`,Aa),B(`oneMinus`,ja),B(`dFdx`,Ma),B(`dFdy`,Na),B(`round`,Pa),B(`reciprocal`,Fa),B(`trunc`,Ia),B(`fwidth`,La),B(`min`,Va),B(`max`,Ha),B(`step`,(e,t)=>Ua(t,e)),B(`reflect`,Wa),B(`distance`,Ga),B(`dot`,qa),B(`cross`,Ja),B(`pow`,Ya),B(`pow2`,Xa),B(`pow3`,Za),B(`pow4`,Qa),B(`transformDirection`,$a),B(`transformNormalByViewMatrix`,eo),B(`transformNormalByInverseViewMatrix`,to),B(`mix`,(e,t,n)=>io(t,n,e)),B(`clamp`,ao),B(`refract`,so),B(`smoothstep`,(e,t,n)=>co(t,n,e)),B(`faceForward`,lo),B(`difference`,Ka),B(`saturate`,oo),B(`cbrt`,no),B(`transpose`,Ra),B(`determinant`,za),B(`inverse`,Ba),B(`rand`,uo);var fo=class extends Error{constructor(e,t=null){super(e),this.name=`NodeError`,this.stackTrace=t}},po=Gr(class extends z{static get type(){return`ConditionalNode`}constructor(e,t,n=null){super(),this.condNode=e,this.ifNode=t,this.elseNode=n}isCacheable(){return!1}generateNodeType(e){let{condNode:t,ifNode:n,elseNode:r}=e.getNodeProperties(this);if(n===void 0)return e.flowBuildStage(this,`setup`),this.getNodeType(e);let i=n.getNodeType(e);if(r!==null){let t=r.getNodeType(e);e.getTypeLength(t)>e.getTypeLength(i)&&(i=t)}let a=e.getTypeLength(t.getNodeType(e));return a>1&&!e.isReference(i)&&(e.getTypeLength(i)===1||e.isVector(e.getVectorType(i)))&&(i=e.getTypeFromLength(Math.max(a,e.getTypeLength(i)),e.getComponentType(i))),i}setup(e){let{condNode:t,ifNode:n,elseNode:r}=this,i=e.getNodeProperties(this);i.condNode=t,i.ifNode=n,i.elseNode=r}generate(e,t){let n=this.getNodeType(e),r=e.getDataFromNode(this);if(r.propertyName!==void 0)return e.format(r.propertyName,n,t);let{condNode:i,ifNode:a,elseNode:o}=e.getNodeProperties(this),s=e.currentFunctionNode,c=t!==`void`,l=c?wi(n).build(e):``;r.propertyName=l;let u=i.getNodeType(e);if(e.getTypeLength(u)>1){let r=e.getVectorType(n);if(e.isReference(n)||!e.isVector(r))throw new fo(`TSL: select() with a vector condition ("${u}") requires scalar or vector values, received "${n}".`,this.stackTrace);let s;s=o===null?e.generateConst(n):o.build(e,n);let d=e.changeComponentType(n,`bool`),f=i.build(e,d),p=a.build(e,n),m=e.getVectorSelect(f,p,s,n);return c?(e.addFlowCode(`\n${e.tab}${l} = ${m};\n\n`),e.format(l,n,t)):``}let d=i.build(e,`bool`);if(e.context.uniformFlow&&o!==null){let r=a.build(e,n),i=o.build(e,n),s=e.getTernary(d,r,i);return e.format(s,n,t)}e.addFlowCode(`\n${e.tab}if ( ${d} ) {\n\n`).addFlowTab();let f=e.getDataFromNode(i),p=f.propertyName===d&&f.assign!==!0?d:void 0,m=e.flowBlock;e.flowBlock={parent:m,guard:p};let h=a.build(e,n);if(e.flowBlock=m,h&&(c?h=l+` = `+h+`;`:(h=`return `+h+`;`,s===null&&(A(`TSL: Return statement used in an inline 'Fn()'. Define a layout struct to allow return values.`,this.stackTrace),h=`// `+h))),e.removeFlowTab().addFlowCode(e.tab+`	`+h+`

`+e.tab+`}`),o!==null){e.addFlowCode(` else {

`).addFlowTab(),e.flowBlock={parent:m,guard:p===void 0?void 0:`!`+p};let t=o.build(e,n);e.flowBlock=m,t&&(c?t=l+` = `+t+`;`:(t=`return `+t+`;`,s===null&&(A(`TSL: Return statement used in an inline 'Fn()'. Define a layout struct to allow return values.`,this.stackTrace),t=`// `+t))),e.removeFlowTab().addFlowCode(e.tab+`	`+t+`

`+e.tab+`}

`)}else e.addFlowCode(`

`);return e.format(l,n,t)}}).setParameterLength(2,3);B(`select`,po);var mo=class extends z{static get type(){return`ContextNode`}constructor(e=null,t={}){super(),this.isContextNode=!0,this.node=e,this.value=t}isCacheable(){return!1}getScope(){return this.node.getScope()}generateNodeType(e){return this.node.getNodeType(e)}getFlowContextData(){let e={};return this.traverse(t=>{t.isContextNode===!0&&(e=Kn(e,t.value))}),e}getMemberType(e,t){return this.node.getMemberType(e,t)}analyze(e){if(e.increaseUsage(this)===1){let t=e.addContext(this.value);this.node.build(e,this),e.setContext(t)}}setup(e){let t=e.addContext(this.value);this.node.build(e),e.setContext(t)}generate(e,t){let n=e.addContext(this.value),r=this.node.build(e,t);return e.setContext(n),r}},ho=(e=null,t={})=>{let n=e;return(n===null||n.isNode!==!0)&&(t=n||t,n=null),new mo(n,t)},go=e=>ho(e,{uniformFlow:!0}),_o=(e,t)=>ho(e,{nodeName:t});function vo(e,t,n=null){return ho(n,{getShadow:({light:n,shadowColorNode:r})=>t===n?r.mul(e):r})}function yo(e,t=null){return ho(t,{getAO:(t,{material:n})=>n.transparent===!0?t:t===null?e:t.mul(e)})}function bo(e,t,n=null){let r=e.max(.001);return ho(n,{getAO:(e,{material:t})=>t.transparent===!0?e:e===null?r:e.mul(r),getGI:(e,{material:n})=>{if(n.transparent===!0)return e;let i=t.div(r);return e===null?i:e.add(i)}})}function xo(e,t){return A(`TSL: "label()" has been deprecated. Use "setName()" instead.`),_o(e,t)}B(`context`,ho),B(`label`,xo),B(`uniformFlow`,go),B(`setName`,_o),B(`builtinShadowContext`,(e,t,n)=>vo(t,n,e)),B(`builtinAOContext`,(e,t)=>yo(t,e)),B(`builtinGIContext`,(e,t,n)=>bo(t,n,e));var So=Gr(class extends z{static get type(){return`VarNode`}constructor(e,t=null,n=!1){super(),this.node=e,this.name=t,this.global=!0,this.isVarNode=!0,this.readOnly=n,this.parents=!0,this.assignable=!1}isCacheable(){return!1}setAssignable(e){return this.assignable=e,this}getAssignable(){return this.assignable}getMemberType(e,t){return this.node.getMemberType(e,t)}getElementType(e){return this.node.getElementType(e)}generateNodeType(e){return this.node.getNodeType(e)}getArrayCount(e){return this.node.getArrayCount(e)}_declaresAssignable(){return!1}_isFunctionScope(){return this.readOnly===!1&&this.assignable===!1}build(e,t=null){this._setupInspector(e);let n=this.getShared(e);if(this!==n)return n.build(e,t);let r=e.getDataFromNode(this);return this._updateAssignable(e,r,this.node),this.assignable&&r.forceDeclaration!==!0&&r.assign!==!0?this.node.build(e,t):super.build(e,t)}generate(e){let{node:t,name:n,readOnly:r}=this,i=this.getNodeType(e);if(i==`void`)return this.isAssignable(e)!==!0&&j(`TSL: ".toVar()" can not be used with void type.`,this.stackTrace),t.build(e);let a=e.getVectorType(i),o=t.build(e,a),s=e.getVarFromNode(this,n,a,void 0,r,this.assignable),c=e.getPropertyName(s),l=c;if(s.readOnly){let n=t.getArrayCount(e);l=e.isDeterministic(t)?e.generateConstStatement(s.type,c,n):e.generateLetStatement(s.type,c,n)}else s.local&&(l=e.generateVarStatement(s.type,c,s.count));return e.addLineFlowCode(`${l} = ${o}`,this),c}});B(`toVar`,(e,t=null)=>So(e,t).toStack()),B(`toConst`,(e,t=null)=>So(e,t,!0).toStack());var Co=class extends z{static get type(){return`SubBuild`}constructor(e,t,n=null){super(n),this.node=e,this.name=t,this.isSubBuildNode=!0}isCacheable(){return!1}generateNodeType(e){if(this.nodeType!==null)return this.nodeType;e.addSubBuild(this.name);let t=this.node.getNodeType(e);return e.removeSubBuild(),t}build(e,...t){this._setupInspector(e),e.addSubBuild(this.name);let n=this.node.build(e,...t);return e.removeSubBuild(),n}},wo=(e,t,n=null)=>new Co(H(e),t,n),To=Gr(class extends z{static get type(){return`VaryingNode`}constructor(e,t=null){super(),this.node=wo(e,`VERTEX`),this.name=t,this.isVaryingNode=!0,this.interpolationType=null,this.interpolationSampling=null,this.global=!0}isCacheable(){return!1}setInterpolation(e,t=null){return this.interpolationType=e,this.interpolationSampling=t,this}getHash(e){return this.name||super.getHash(e)}generateNodeType(e){return this.node.getNodeType(e)}setupVarying(e){let t=e.getNodeProperties(this),n=t.varying;if(n===void 0){let r=this.name,i=this.getNodeType(e),a=this.interpolationType,o=this.interpolationSampling;t.varying=n=e.getVaryingFromNode(this,r,i,a,o),t.node=wo(this.node,`VERTEX`)}return n.needsInterpolation||(n.needsInterpolation=e.shaderStage===`fragment`),n}setup(e){if(e.context.inlineVaryings===!0&&e.shaderStage===`fragment`){let t=this.node;for(;t.isSubBuildNode===!0;)t=t.node;if(t.isIndexNode!==!0&&(t.isAttributeNode!==!0||t.getContextAttribute(e)))return this.node}this.setupVarying(e),e.flowNodeFromShaderStage(jn.VERTEX,this.node)}analyze(e){if(e.getNodeProperties(this).outputNode)return super.analyze(e);this.setupVarying(e),e.flowNodeFromShaderStage(jn.VERTEX,this.node)}generate(e){let{outputNode:t}=e.getNodeProperties(this);if(t)return t.build(e,this.getNodeType(e));let n=e.getSubBuildProperty(`property`,e.currentStack),r=e.getNodeProperties(this),i=this.setupVarying(e),a=e.shaderStage===jn.VERTEX?e.flowBlock:null;if(r[n]!==a){let t=this.getNodeType(e),o=e.getPropertyName(i,jn.VERTEX);if(e.shaderStage===jn.VERTEX){let n=r.node.build(e,t);e.addLineFlowCode(`${o} = ${n}`,this)}else e.flowNodeFromShaderStage(jn.VERTEX,r.node,t,o);r[n]=a}return e.getPropertyName(i)}}).setParameterLength(1,2);B(`toVarying`,To),B(`toVertexStage`,e=>To(e));var Eo=W(([e])=>io(e.mul(.9478672986).add(.0521327014).pow(2.4),e.mul(.0773993808),e.lessThanEqual(.04045)),{color:`vec3`,return:`vec3`}),Do=W(([e])=>io(e.pow(.41666).mul(1.055).sub(.055),e.mul(12.92),e.lessThanEqual(.0031308)),{color:`vec3`,return:`vec3`}),Oo=`WorkingColorSpace`,ko=`OutputColorSpace`,Ao=class extends z{static get type(){return`ColorSpaceNode`}constructor(e,t,n){super(`vec4`),this.colorNode=e,this.source=t,this.target=n}resolveColorSpace(e,t){return t===Oo?F.workingColorSpace:t===ko?e.context.outputColorSpace||e.renderer.outputColorSpace:t}setup(e){let{colorNode:t}=this,n=this.resolveColorSpace(e,this.source),r=this.resolveColorSpace(e,this.target),i=t;return F.enabled===!1||n===r||!n||!r||(F.getTransfer(n)===`srgb`&&(i=ci(Eo(i.rgb),i.a)),F.getPrimaries(n)!==F.getPrimaries(r)&&(i=ci(pi(F._getMatrix(new Se,n,r)).mul(i.rgb),i.a)),F.getTransfer(r)===`srgb`&&(i=ci(Do(i.rgb),i.a))),i}},jo=(e,t)=>new Ao(H(e),Oo,t),Mo=(e,t)=>new Ao(H(e),t,Oo);B(`workingToColorSpace`,jo),B(`colorSpaceToWorking`,Mo);var No=class extends Zn{static get type(){return`ReferenceElementNode`}constructor(e,t){super(e,t),this.referenceNode=e,this.isReferenceElementNode=!0}generateNodeType(){return this.referenceNode.uniformType}generate(e){let t=super.generate(e),n=this.referenceNode.getNodeType(e),r=this.getNodeType(e);return e.format(t,n,r)}},Po=class extends z{static get type(){return`ReferenceBaseNode`}constructor(e,t,n=null,r=null){super(),this.property=e,this.uniformType=t,this.object=n,this.count=r,this.properties=e.split(`.`),this.reference=n,this.node=null,this.group=null,this.updateType=R.OBJECT}isCacheable(){return!1}setGroup(e){return this.group=e,this}element(e){return new No(this,H(e))}setNodeType(e){let t=K(null,e);this.group!==null&&t.setGroup(this.group),this.node=t}generateNodeType(e){return this.node===null&&(this.updateReference(e),this.updateValue()),this.node.getNodeType(e)}getValueFromReference(e=this.reference){let{properties:t}=this,n=e[t[0]];for(let e=1;e<t.length;e++)n=n[t[e]];return n}updateReference(e){return this.reference=this.object===null?e.object:this.object,this.reference}setup(){return this.updateValue(),this.node}update(){this.updateValue()}updateValue(){this.node===null&&this.setNodeType(this.uniformType);let e=this.getValueFromReference();Array.isArray(e)?this.node.array=e:this.node.value=e}},Fo=class extends Po{static get type(){return`RendererReferenceNode`}constructor(e,t,n=null){super(e,t,n),this.renderer=n,this.setGroup(bi)}updateReference(e){return this.reference=this.renderer===null?e.renderer:this.renderer,this.reference}},Io=(e,t,n=null)=>new Fo(e,t,n),Lo=class extends z{static get type(){return`ToneMappingNode`}constructor(e,t=zo,n=null){super(`vec3`),this._toneMapping=e,this.exposureNode=t,this.colorNode=n}customCacheKey(){return zn(this._toneMapping)}setToneMapping(e){return this._toneMapping=e,this}getToneMapping(){return this._toneMapping}setup(e){let t=this.colorNode||e.context.color,n=this._toneMapping;if(n===0)return t;let r=null,i=e.renderer.library.getToneMappingFunction(n);return i===null?(j(`ToneMappingNode: Unsupported Tone Mapping configuration.`,n),r=t):r=ci(i(t.rgb,this.exposureNode),t.a),r}},Ro=(e,t,n)=>new Lo(e,H(t),H(n)),zo=Io(`toneMappingExposure`,`float`);B(`toneMapping`,(e,t,n)=>Ro(t,n,e));var Bo=new WeakMap;function Vo(e,t){let n=Bo.get(e);return n===void 0&&(n=new Vt(e,t),Bo.set(e,n)),n}var Ho=class extends ir{static get type(){return`BufferAttributeNode`}constructor(e,t=null,n=0,r=0){super(e,t),this.isBufferNode=!0,this.bufferType=t,this.bufferStride=n,this.bufferOffset=r,this.usage=ne,this.instanced=!1,this.attribute=null,this.global=!0,e&&e.isBufferAttribute===!0&&e.itemSize<=4?(this.attribute=e,this.usage=e.usage,this.instanced=e.isInstancedBufferAttribute):e&&e.isInterleavedBufferAttribute===!0&&(this.attribute=e,this.usage=e.data.usage)}getHash(e){let t;if(this.bufferStride===0&&this.bufferOffset===0){let n=e.globalCache.getData(this.value);n===void 0&&(n={node:this},e.globalCache.setData(this.value,n)),t=n.node.id}else t=this.id;return String(t)}generateNodeType(e){return this.bufferType===null&&(this.bufferType=e.getTypeFromAttribute(this.attribute)),this.bufferType}setup(e){if(this.attribute!==null)return;let t=this.getNodeType(e),n=e.getTypeLength(t),r=this.value,i=this.bufferStride||n,a=this.bufferOffset,o;o=r.isInterleavedBuffer===!0?r:r.isBufferAttribute===!0?Vo(r.array,i):Vo(r,i);let s=new Wt(o,n,a);o.setUsage(this.usage),this.attribute=s,this.attribute.isInstancedBufferAttribute=this.instanced}generate(e){let t=this.getNodeType(e),n=e.context.nodeName;n!==void 0&&delete e.context.nodeName;let r=e.getBufferAttributeFromNode(this,t,n),i=e.getPropertyName(r),a=null;if(e.shaderStage===`vertex`||e.shaderStage===`compute`)this.name=i,a=i;else{let r;n&&(r=n+`Varying`),a=To(this,r).build(e,t)}return a}getInputType(){return`bufferAttribute`}setUsage(e){return this.usage=e,this.attribute&&this.attribute.isBufferAttribute===!0&&(this.attribute.usage=e),this}setInstanced(e){return this.instanced=e,this}getObjectAttribute(){return this.attribute}};function Uo(e,t=null,n=0,r=0,i=ne,a=!1){return t===`mat3`||t===null&&e.itemSize===9?pi(new Ho(e,`vec3`,9,0).setUsage(i).setInstanced(a),new Ho(e,`vec3`,9,3).setUsage(i).setInstanced(a),new Ho(e,`vec3`,9,6).setUsage(i).setInstanced(a)):t===`mat4`||t===null&&e.itemSize===16?mi(new Ho(e,`vec4`,16,0).setUsage(i).setInstanced(a),new Ho(e,`vec4`,16,4).setUsage(i).setInstanced(a),new Ho(e,`vec4`,16,8).setUsage(i).setInstanced(a),new Ho(e,`vec4`,16,12).setUsage(i).setInstanced(a)):new Ho(e,t,n,r).setUsage(i)}var Wo=(e,t=null,n=0,r=0)=>Uo(e,t,n,r);B(`toAttribute`,e=>Wo(e.value,e.bufferType));var Go=class e extends z{static get type(){return`IndexNode`}constructor(e){super(`uint`),this.scope=e,this.isIndexNode=!0}isCacheable(){return!1}generate(t){let n=this.getNodeType(t),r=this.scope,i;if(r===e.VERTEX)i=t.getVertexIndex();else if(r===e.INSTANCE)i=t.getInstanceIndex();else if(r===e.DRAW)i=t.getDrawIndex();else if(r===e.INVOCATION_LOCAL)i=t.getInvocationLocalIndex();else if(r===e.INVOCATION_SUBGROUP)i=t.getInvocationSubgroupIndex();else if(r===e.SUBGROUP)i=t.getSubgroupIndex();else throw Error(`THREE.IndexNode: Unknown scope: `+r);return t.shaderStage===`vertex`||t.shaderStage===`compute`?i:To(this).build(t,n)}};Go.VERTEX=`vertex`,Go.INSTANCE=`instance`,Go.SUBGROUP=`subgroup`,Go.INVOCATION_LOCAL=`invocationLocal`,Go.INVOCATION_SUBGROUP=`invocationSubgroup`,Go.DRAW=`draw`;var Ko=Kr(Go,Go.VERTEX),qo=Kr(Go,Go.INSTANCE);Go.SUBGROUP,Go.INVOCATION_SUBGROUP,Go.INVOCATION_LOCAL,Go.DRAW;var Jo=class extends z{static get type(){return`ComputeNode`}constructor(e,t){super(`void`),this.isComputeNode=!0,this.computeNode=e,this.workgroupSize=t,this.count=null,this.dispatchSize=null,this.version=1,this.name=``,this.onInitFunction=null,this.countNode=null,this.updateBeforeType=R.FRAME}isCacheable(){return!1}setName(e){return this.name=e,this}label(e){return A(`TSL: "label()" has been deprecated. Use "setName()" instead.`,new Fn),this.setName(e)}onInit(e){return this.onInitFunction=e,this}getUpdateBeforeType(e){return e.compute===this?R.NONE:this.updateBeforeType}updateBefore({renderer:e}){e.compute(this)}setup(e){this.count!==null&&this.countNode===null&&(this.countNode=K(this.count,`uint`).onObjectUpdate(()=>this.count));let t=this.computeNode.build(e);if(t){let n=e.getNodeProperties(this);n.outputComputeNode=t.outputNode,t.outputNode=null}return t}generate(e,t){let{shaderStage:n}=e;if(n===`compute`){let t=this.computeNode.build(e,`void`);if(t!==``&&e.addLineFlowCode(t,this),this.count!==null&&e.allowEarlyReturns===!0){let t=this.countNode.build(e,`uint`),n=qo.build(e,`uint`);e.flow.code=`${e.tab}if ( ${n} >= ${t} ) { return; }\n\n${e.flow.code}`}}else{let n=e.getNodeProperties(this).outputComputeNode;if(n)return n.build(e,t)}}},Yo=(e,t=[64])=>{(t.length===0||t.length>3)&&j(`TSL: compute() workgroupSize must have 1, 2, or 3 elements`,new Fn);for(let e=0;e<t.length;e++){let n=t[e];(typeof n!=`number`||n<=0||!Number.isInteger(n))&&j(`TSL: compute() workgroupSize element at index [ ${e} ] must be a positive integer`,new Fn)}for(;t.length<3;)t.push(1);return new Jo(H(e),t)};B(`compute`,(e,t,n)=>{let r=Yo(e,n);return typeof t==`number`?r.count=t:r.dispatchSize=t,r}),B(`computeKernel`,Yo);var Xo=class extends z{static get type(){return`IsolateNode`}constructor(e,t=!0){super(),this.node=e,this.parent=t,this.isIsolateNode=!0}isCacheable(){return!1}generateNodeType(e){let t=e.getCache(),n=e.getCacheFromNode(this,this.parent);e.setCache(n);let r=this.node.getNodeType(e);return e.setCache(t),r}build(e,...t){this._setupInspector(e);let n=e.getCache(),r=e.getCacheFromNode(this,this.parent);e.setCache(r);let i=this.node.build(e,...t);return e.setCache(n),i}setParent(e){return this.parent=e,this}getParent(){return this.parent}},Zo=e=>new Xo(H(e));function Qo(e,t=!0){return A(`TSL: "cache()" has been deprecated. Use "isolate()" instead.`),Zo(e).setParent(t)}B(`cache`,Qo),B(`isolate`,Zo),B(`bypass`,Gr(class extends z{static get type(){return`BypassNode`}constructor(e,t){super(),this.isBypassNode=!0,this.outputNode=e,this.callNode=t}isCacheable(){return!1}generateNodeType(e){return this.outputNode.getNodeType(e)}generate(e){let t=this.callNode.build(e,`void`);return t!==``&&e.addLineFlowCode(t,this),this.outputNode.build(e)}}).setParameterLength(2));var $o=W(([e,t,n,r=G(0),i=G(1),a=$r(!1)])=>{let o=e.sub(t).div(n.sub(t));return Br(a)&&(o=o.clamp()),o.mul(i.sub(r)).add(r)});function es(e,t,n,r=G(0),i=G(1)){return $o(e,t,n,r,i,!0)}B(`remap`,$o),B(`remapClamp`,es);var ts=Gr(class extends z{static get type(){return`ExpressionNode`}constructor(e=``,t=`void`){super(t),this.snippet=e}isCacheable(){return!1}generate(e,t){let n=this.getNodeType(e),r=this.snippet;if(n===`void`)e.addLineFlowCode(r,this);else return e.format(r,n,t)}}).setParameterLength(1,2);B(`discard`,e=>(e?po(e,ts(`discard`)):ts(`discard`)).toStack());var ns=W(([e])=>ci(e.rgb.mul(e.a),e.a),{color:`vec4`,return:`vec4`}),rs=W(([e])=>e.a.equal(0).select(ci(0),ci(e.rgb.div(e.a),e.a)),{color:`vec4`,return:`vec4`}),is=class extends z{static get type(){return`RenderOutputNode`}constructor(e,t,n){super(`vec4`),this.colorNode=e,this._toneMapping=t,this.outputColorSpace=n,this.premultipliedAlpha=!0,this.isRenderOutputNode=!0}setToneMapping(e){return this._toneMapping=e,this}getToneMapping(){return this._toneMapping}setup({context:e}){let t=this.colorNode||e.color;t=ci(t.rgb,t.a.clamp(0,1)),this.premultipliedAlpha===!0&&(t=rs(t));let n=(this._toneMapping===null?e.toneMapping:this._toneMapping)||0,r=(this.outputColorSpace===null?e.outputColorSpace:this.outputColorSpace)||``;return n!==0&&(t=t.toneMapping(n)),r!==``&&r!==F.workingColorSpace&&(t=t.workingToColorSpace(r)),this.premultipliedAlpha===!0&&(t=ns(t)),t}};B(`renderOutput`,(e,t=null,n=null)=>new is(H(e),t,n));var as=class extends z{static get type(){return`DebugNode`}constructor(e,t=null){super(),this.node=e,this.callback=t}generateNodeType(e){return this.node.getNodeType(e)}setup(e){return this.node.build(e)}analyze(e){return this.node.build(e)}generate(e){let t=this.callback,n=this.node.build(e);if(t!==null)t(e,n);else{let t=`--- TSL debug - `+e.shaderStage+` shader ---`,r=`-`.repeat(t.length),i=``;i+=`// #`+t+`#
`,i+=e.flow.code.replace(/^\t/gm,``)+`
`,i+=`/* ... */ `+n+` /* ... */
`,i+=`// #`+r+`#
`,ce(i)}return n}};B(`debug`,(e,t=null)=>new as(H(e),t).toStack());var os=class extends de{constructor(){super(),this._renderer=null,this.currentFrame=null,this.isRunning=!1,this.enabled=!0}get nodeFrame(){return this._renderer._nodes.nodeFrame}setRenderer(e){return this._renderer=e,this}getRenderer(){return this._renderer}begin(){this.isRunning=!0}finish(){this.isRunning=!1}inspect(){}computeAsync(){}beginCompute(){}finishCompute(){}beginRender(){}finishRender(){}copyTextureToTexture(){}copyFramebufferToTexture(){}dispose(){this.isRunning===!0&&this.finish(),this.dispatchEvent({type:`dispose`})}},ss=class extends z{static get type(){return`InspectorNode`}constructor(e,t=``,n=null){super(),this.node=e,this.name=t,this.callback=n,this.updateType=R.FRAME,this.isInspectorNode=!0}getName(){return this.name||this.node.name}update(e){let{renderer:t}=e;t.backend.isWebGPUBackend!==!0&&t.inspector.constructor!==os&&ue(`TSL: ".toInspector()" is only available with WebGPU.`),t.inspector.inspect(this)}generateNodeType(e){return this.node.getNodeType(e)}};function cs(e,t=``,n=null){return e=H(e),e._inspectorNode=new ss(e,t,n),e}B(`toInspector`,cs);var ls=class extends z{static get type(){return`AttributeNode`}constructor(e,t=null){super(t),this.global=!0,this._attributeName=e}isCacheable(){return!1}getHash(e){return this.getAttributeName(e)}getContextAttribute(e){let t=e.context.getAttribute;return t?t(this.getAttributeName(e),e):null}getShared(e){return this.getContextAttribute(e)||super.getShared(e)}generateNodeType(e){let t=this.getContextAttribute(e);if(t)return t.getNodeType(e);let n=this.nodeType;if(n===null){let t=this.getAttributeName(e);if(e.hasGeometryAttribute(t)){let r=e.geometry.getAttribute(t);n=e.getTypeFromAttribute(r)}else n=`float`}return n}setAttributeName(e){return this._attributeName=e,this}getAttributeName(){return this._attributeName}generate(e){let t=this.getAttributeName(e),n=this.getNodeType(e);if(e.hasGeometryAttribute(t)===!0){let r=e.geometry.getAttribute(t),i=e.getTypeFromAttribute(r),a=e.getAttribute(t,i);return e.shaderStage===`vertex`?e.format(a.name,i,n):To(this).build(e,n)}return A(`AttributeNode: Vertex attribute "${t}" not found on geometry.`),e.generateConst(n)}serialize(e){super.serialize(e),e.global=this.global,e._attributeName=this._attributeName}deserialize(e){super.deserialize(e),this.global=e.global,this._attributeName=e._attributeName}},us=(e,t=null)=>new ls(e,t),ds=class extends mo{static get type(){return`OverrideContextNode`}constructor(e,t=null,n=null){let r={overrideNodes:e};n===`fragment`&&(r.inlineVaryings=!0),super(t,r),this.isOverrideContextNode=!0}};function fs(e,t=null,n=null){if(t&&t.isNode){let e=t;t=()=>e}return new ds(new Map([[e,t]]),n)}B(`overrideNode`,(e,t,n)=>fs(t,n,e));function ps(e,t=null,n=null){let r=new Map;for(let[t,i]of e){let e=null;i!==null&&(e=typeof i==`function`?i:()=>i,n!==null&&(e=ms(t,e,n))),r.set(t,e)}return new ds(r,t,n)}B(`overrideNodes`,(e,t,n)=>ps(t,e,n));function ms(e,t,n){return r=>r.shaderStage===n?t(r):e}var hs=class{constructor(e=1){this.blending=e,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.premultiplyAlpha=!1}copy(e){return this.blending=e.blending,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.premultiplyAlpha=e.premultiplyAlpha,this}clone(){return new this.constructor().copy(this)}};new hs(0),new hs(6);var gs=class extends z{static get type(){return`LoopNode`}constructor(e=[]){super(`void`),this.params=e}isCacheable(){return!1}getVarName(e){return String.fromCharCode(105+e)}getProperties(e){let t=e.getNodeProperties(this);if(t.stackNode!==void 0)return t;let n={},r=this._getInternalParams();for(let e=0,t=r.length-1;e<t;e++){let t=r[e],i=t.isNode!==!0&&t.name||this.getVarName(e);n[i]=ts(i,t.isNode!==!0&&t.type||`int`)}let i=e.addStack();t.returnsNode=r[r.length-1](n).context({nodeLoop:this,nodeBlock:e.createBlock()}),t.stackNode=i;let a=r[0];return a.isNode!==!0&&typeof a.update==`function`&&(t.updateNode=W(a.update)(n).context({nodeLoop:this})),e.removeStack(),t}_getInternalParams(){let e=this.params;return typeof e[0]==`function`?[$r(!0),e[0]]:e}setup(e){this.getProperties(e)}generate(e){let t=this.getProperties(e),n=this._getInternalParams(),r=t.stackNode;for(let r=0,i=n.length-1;r<i;r++){let i=n[r],a=!1,o=null,s=null,c=null,l=null,u=null,d=null;i.isNode?i.getNodeType(e)===`bool`?(a=!0,l=`bool`,s=i.build(e,l)):(l=`int`,c=this.getVarName(r),o=`0`,s=i.build(e,l),u=`<`):(l=i.type||`int`,c=i.name||this.getVarName(r),o=i.start,s=i.end,u=i.condition,d=i.update,typeof o==`number`?o=e.generateConst(l,o):o&&o.isNode&&(o=o.build(e,l)),typeof s==`number`?s=e.generateConst(l,s):s&&s.isNode&&(s=s.build(e,l)),o!==void 0&&s===void 0?(o+=` - 1`,s=`0`,u=`>=`):s!==void 0&&o===void 0&&(o=`0`,u=`<`),u===void 0&&(u=Number(o)>Number(s)?`>=`:`<`));let f;if(a)f=`while ( ${s} )`;else{let n={start:o,end:s},r=n.start,i=n.end,a,p=()=>u.includes(`<`)?`+=`:`-=`;if(d!=null)switch(typeof d){case`function`:a=e.flowStagesNode(t.updateNode,`void`).code.replace(/\t|;/g,``);break;case`number`:a=c+` `+p()+` `+e.generateConst(l,d);break;case`string`:a=c+` `+d;break;default:d.isNode?a=c+` `+p()+` `+d.build(e):(j(`TSL: 'Loop( { update: ... } )' is not a function, string or number.`,this.stackTrace),a=`break /* invalid update */`)}else d=l===`int`||l===`uint`?u.includes(`<`)?`++`:`--`:p()+` 1.`,a=c+` `+d;f=`for ( ${e.getVar(l,c)+` = `+r}; ${c+` `+u+` `+i}; ${a} )`}e.addFlowCode((r===0?`
`:``)+e.tab+f+` {

`).addFlowTab()}let i=e.flowBlock;e.flowBlock={parent:i};let a=r.build(e,`void`);t.returnsNode.build(e,`void`),e.flowBlock=i,e.removeFlowTab().addFlowCode(`
`+e.tab+a);for(let t=0,r=n.length-1;t<r;t++)e.addFlowCode((t===0?``:e.tab)+`}

`).removeFlowTab();e.addFlowTab()}},_s=(...e)=>new gs(Wr(e,`int`)).toStack(),vs=new Bt,ys=class e extends z{static get type(){return`Object3DNode`}constructor(e,t=null){super(),this.scope=e,this.object3d=t,this.updateType=R.OBJECT,this.uniformNode=new Si(null)}isCacheable(){return!1}generateNodeType(){let t=this.scope;if(t===e.WORLD_MATRIX)return`mat4`;if(t===e.POSITION||t===e.VIEW_POSITION||t===e.DIRECTION||t===e.SCALE)return`vec3`;if(t===e.RADIUS)return`float`}update(t){let n=this.object3d,r=this.uniformNode,i=this.scope;if(i===e.WORLD_MATRIX)r.value=n.matrixWorld;else if(i===e.POSITION)r.value=r.value||new P,r.value.setFromMatrixPosition(n.matrixWorld);else if(i===e.SCALE)r.value=r.value||new P,r.value.setFromMatrixScale(n.matrixWorld);else if(i===e.DIRECTION)r.value=r.value||new P,n.getWorldDirection(r.value);else if(i===e.VIEW_POSITION){let e=t.camera;r.value=r.value||new P,r.value.setFromMatrixPosition(n.matrixWorld),r.value.applyMatrix4(e.matrixWorldInverse)}else if(i===e.RADIUS){let e=t.object.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),vs.copy(e.boundingSphere).applyMatrix4(n.matrixWorld),r.value=vs.radius}}generate(t){let n=this.scope;return n===e.WORLD_MATRIX?this.uniformNode.nodeType=`mat4`:n===e.POSITION||n===e.VIEW_POSITION||n===e.DIRECTION||n===e.SCALE?this.uniformNode.nodeType=`vec3`:n===e.RADIUS&&(this.uniformNode.nodeType=`float`),this.uniformNode.build(t)}serialize(e){super.serialize(e),e.scope=this.scope}deserialize(e){super.deserialize(e),this.scope=e.scope}};ys.WORLD_MATRIX=`worldMatrix`,ys.POSITION=`position`,ys.SCALE=`scale`,ys.VIEW_POSITION=`viewPosition`,ys.DIRECTION=`direction`,ys.RADIUS=`radius`;var bs=Gr(class extends z{constructor(e){super(`float`),this.name=e,this.isBuiltinNode=!0}isCacheable(){return!1}generate(){return this.name}}).setParameterLength(1),xs=class extends Si{static get type(){return`BufferNode`}constructor(e,t,n=0){super(e,t),this.isBufferNode=!0,this.bufferType=t,this.bufferCount=n,this.updateRanges=[]}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}getElementType(e){return this.getNodeType(e)}getInputType(){return`buffer`}},Ss=(e,t,n)=>new xs(e,t,n),Cs=class extends Zn{static get type(){return`UniformArrayElementNode`}constructor(e,t){super(e,t),this.isArrayBufferElementNode=!0}generate(e){let t=super.generate(e),n=this.getNodeType(e),r=this.node.getPaddedType(e);return e.format(t,r,n)}},ws=class extends xs{static get type(){return`UniformArrayNode`}constructor(e,t=null){super(null),this.array=e,this.elementType=t===null?Hn(e[0]):t,this.updateType=R.RENDER,this.isArrayBufferNode=!0}generateNodeType(e){return this.getPaddedType(e)}getElementType(){return this.elementType}getPaddedType(e){let t=this.elementType,n=`vec4`;return t===`mat2`?n=e.renderer.backend.isWebGLBackend===!0?`vec4`:`mat2`:/mat/.test(t)===!0?n=`mat4`:t.charAt(0)===`i`?n=`ivec4`:t.charAt(0)===`u`&&(n=`uvec4`),n}update(){this.updateBuffer()}onUpdate(e,t){return e=e.bind(this),super.onUpdate((t,n)=>{e(t,n),this.updateBuffer()},t)}updateBuffer(){let{array:e,value:t}=this,n=this.elementType;if(n===`float`||n===`int`||n===`uint`)for(let n=0;n<e.length;n++){let r=n*4;t[r]=e[n]}else if(n===`color`)for(let n=0;n<e.length;n++){let r=n*4,i=e[n];t[r]=i.r,t[r+1]=i.g,t[r+2]=i.b||0}else if(n===`mat2`)for(let n=0;n<e.length;n++){let r=n*4,i=e[n];t[r]=i.elements[0],t[r+1]=i.elements[1],t[r+2]=i.elements[2],t[r+3]=i.elements[3]}else if(n===`mat3`)for(let n=0;n<e.length;n++){let r=n*16,i=e[n];t[r]=i.elements[0],t[r+1]=i.elements[1],t[r+2]=i.elements[2],t[r+4]=i.elements[3],t[r+5]=i.elements[4],t[r+6]=i.elements[5],t[r+8]=i.elements[6],t[r+9]=i.elements[7],t[r+10]=i.elements[8],t[r+15]=1}else if(n===`mat4`)for(let n=0;n<e.length;n++){let r=n*16,i=e[n];for(let e=0;e<i.elements.length;e++)t[r+e]=i.elements[e]}else for(let n=0;n<e.length;n++){let r=n*4,i=e[n];t[r]=i.x,t[r+1]=i.y,t[r+2]=i.z||0,t[r+3]=i.w||0}}setup(e){let t=this.array.length,n=this.elementType,r=Float32Array,i=this.getPaddedType(e),a=e.getTypeLength(i);return n.charAt(0)===`i`&&(r=Int32Array),n.charAt(0)===`u`&&(r=Uint32Array),this.value=new r(t*a),this.bufferCount=t,this.bufferType=i,this.updateBuffer(),super.setup(e)}element(e){return new Cs(this,H(e))}},Ts=(e,t)=>new ws(e,t),Es,Ds,Os=class e extends z{static get type(){return`ScreenNode`}constructor(e){super(),this.scope=e,this.isViewportNode=!0}isCacheable(){return!1}generateNodeType(){return this.scope===e.VIEWPORT?`vec4`:`vec2`}update({renderer:t}){let n=t.getRenderTarget();this.scope===e.VIEWPORT?n===null?(t.getViewport(Ds),Ds.multiplyScalar(t.getPixelRatio())):Ds.copy(n.viewport):n===null?t.getDrawingBufferSize(Es):(Es.width=n.width,Es.height=n.height)}setup(){let t=this.scope,n=null;n=t===e.SIZE?K(Es||=new ye).setGroup(bi):t===e.VIEWPORT?K(Ds||=new Le).setGroup(bi):ei(js.div(As));let r=R.NONE;return(this.scope===e.SIZE||this.scope===e.VIEWPORT)&&(r=R.RENDER),this.updateType=r,n}generate(t){if(this.scope===e.COORDINATE){let e=t.getFragCoord();if(t.isFlipY()){let n=t.getNodeProperties(As).outputNode.build(t);e=`${t.getType(`vec2`)}( ${e}.x, ${n}.y - ${e}.y )`}return e}return super.generate(t)}};Os.COORDINATE=`coordinate`,Os.VIEWPORT=`viewport`,Os.SIZE=`size`,Os.UV=`uv`;var ks=Kr(Os,Os.UV),As=Kr(Os,Os.SIZE),js=Kr(Os,Os.COORDINATE),Ms=Kr(Os,Os.VIEWPORT);Ms.zw,Ms.xy;var Ns=new WeakMap;function Ps(e,t,n,r){let i=Ns.get(e);i===void 0&&(i=new Map,Ns.set(e,i));let a=n+`:`+t.cameras.length,o=i.get(a);return o===void 0&&(o=r(t),i.set(a,o)),o}var Fs=null,Is=null,Ls=null,Rs=K(0,`uint`).setName(`u_cameraIndex`).setGroup(yi(`cameraIndex`)).toVarying(`v_cameraIndex`),zs=K(`float`).setName(`cameraNear`).setGroup(bi).onRenderUpdate(({camera:e})=>e.near),Bs=K(`float`).setName(`cameraFar`).setGroup(bi).onRenderUpdate(({camera:e})=>e.far),Vs=W(({camera:e,renderer:t})=>{let n;return e.isArrayCamera&&e.cameras.length>0?n=Ps(t,e,`cameraProjectionMatricesInverse`,e=>Ts(e.cameras.map(e=>e.projectionMatrixInverse)).setGroup(bi).setName(`cameraProjectionMatricesInverse`).onRenderUpdate(({camera:e},t)=>{for(let n=0;n<e.cameras.length;n++)t.array[n]=e.cameras[n].projectionMatrixInverse})).element(e.isMultiViewCamera?bs(`gl_ViewID_OVR`):Rs):(Fs===null&&(Fs=K(e.projectionMatrixInverse).setName(`cameraProjectionMatrixInverse`).setGroup(bi).onRenderUpdate(({camera:e})=>e.projectionMatrixInverse)),n=Fs),n}).once()(),Hs=W(({camera:e,renderer:t})=>{let n;return e.isArrayCamera&&e.cameras.length>0?n=Ps(t,e,`cameraViewMatrices`,e=>Ts(e.cameras.map(e=>e.matrixWorldInverse)).setGroup(bi).setName(`cameraViewMatrices`).onRenderUpdate(({camera:e},t)=>{for(let n=0;n<e.cameras.length;n++)t.array[n]=e.cameras[n].matrixWorldInverse})).element(e.isMultiViewCamera?bs(`gl_ViewID_OVR`):Rs):(Is===null&&(Is=K(e.matrixWorldInverse).setName(`cameraViewMatrix`).setGroup(bi).onRenderUpdate(({camera:e})=>e.matrixWorldInverse)),n=Is),n}).once()(),Us=W(({camera:e,renderer:t})=>{let n;return e.isArrayCamera&&e.cameras.length>0?n=Ps(t,e,`cameraWorldMatrices`,e=>Ts(e.cameras.map(e=>e.matrixWorld)).setGroup(bi).setName(`cameraWorldMatrices`).onRenderUpdate(({camera:e},t)=>{for(let n=0;n<e.cameras.length;n++)t.array[n]=e.cameras[n].matrixWorld})).element(e.isMultiViewCamera?bs(`gl_ViewID_OVR`):Rs):(Ls===null&&(Ls=K(e.matrixWorld).setName(`cameraWorldMatrix`).setGroup(bi).onRenderUpdate(({camera:e})=>e.matrixWorld)),n=Ls),n}).once()(),Ws=class extends ys{static get type(){return`ModelNode`}constructor(e){super(e)}update(e){this.object3d=e.object,super.update(e)}};Ws.DIRECTION;var Gs=Kr(Ws,Ws.WORLD_MATRIX);Ws.POSITION,Ws.SCALE,Ws.VIEW_POSITION,Ws.RADIUS;var Ks=K(new Se).onObjectUpdate(({object:e},t)=>t.value.getNormalMatrix(e.matrixWorld)),qs=W(e=>e.context.modelViewMatrix||Js).once()().toVar(`modelViewMatrix`),Js=Hs.mul(Gs),Ys=W(e=>e.shaderStage===`fragment`?e.context.clipSpace.toVarying(`v_clipSpace`):(ue("TSL: `clipSpace` is only available in fragment stage."),ci())).once()(),Xs=W(e=>{if(e.shaderStage===`fragment`&&e.material.vertexNode){let e=Vs.mul(Ys);return e.xyz.div(e.w).toVar(`positionView`)}return e.context.setupPositionView().toVarying(`v_positionView`)},`vec3`).once([`POSITION`,`VERTEX`])(),Zs=W(e=>{let t;return t=e.camera.isOrthographicCamera?ii(0,0,1):Xs.negate().toVarying(`v_positionViewDirection`).normalize(),t.toVar(`positionViewDirection`)},`vec3`).once([`POSITION`])(),Qs=(e=0)=>us(`uv`+(e>0?e:``),`vec2`),$s=G(Kr(class extends z{static get type(){return`FrontFacingNode`}constructor(){super(`bool`),this.isFrontFacingNode=!0}isCacheable(){return!1}generate(e){if(e.shaderStage!==`fragment`)return`true`;let{material:t}=e;return t.side===1?`false`:e.getFrontFacing()}})).mul(2).sub(1),ec=W(([e],{material:t})=>{let n=t.side;return n===1?e=e.mul(-1):n===2&&(e=e.mul($s)),e}),tc=us(`normal`,`vec3`),nc=W(e=>e.geometry.hasAttribute(`normal`)===!1?(A(`TSL: Vertex attribute "normal" not found on geometry.`),ii(0,1,0)):tc,`vec3`).once()().toVar(`normalLocal`),rc=Xs.dFdx().cross(Xs.dFdy()).normalize().toVar(`normalFlat`),ic=W(e=>e.isFlatShading()?rc:oc(nc).toVarying(`v_normalViewGeometry`).normalize(),`vec3`).once()().toVar(`normalViewGeometry`),ac=W(e=>{let t;return e.subBuildFn===`NORMAL`||e.subBuildFn===`VERTEX`?(t=ic,e.isFlatShading()!==!0&&(t=ec(t))):t=e.context.setupNormal().context({getUV:null,getTextureLevel:null}),t},`vec3`).once([`NORMAL`,`VERTEX`])().toVar(`normalView`);B(`transformNormal`,W(([e,t=Gs])=>pi(t).inverse().transpose().mul(e).normalize()));var oc=W(([e],t)=>{let n=t.context.modelNormalViewMatrix;return n?e.transformNormalByViewMatrix(n):Ks.mul(e).transformNormalByViewMatrix(Hs)}),sc=Gr(class extends Si{static get type(){return`MaxMipLevelNode`}constructor(e){super(0),this._textureNode=e,this.updateType=R.FRAME}get textureNode(){return this._textureNode}get texture(){return this._textureNode.value}update(){let e=this.texture,t=e.images,n=t&&t.length>0?t[0]&&t[0].image||t[0]:e.image;if(n&&n.width!==void 0){let{width:e,height:t}=n;this.value=Math.log2(Math.max(e,t))}}}).setParameterLength(1),cc=e=>ii(e,la(oo(G(1).sub(qa(e,e))))),lc=Gr(class extends z{static get type(){return`TextureSizeNode`}constructor(e,t=null){super(`uvec2`),this.isTextureSizeNode=!0,this.textureNode=e,this.levelNode=t}isCacheable(){return!1}generate(e){let t=this.textureNode.build(e,`property`),n=this.levelNode===null?`0`:this.levelNode.build(e,`int`),r=e.generateTextureSize(this.textureNode.value,t,n);return e.format(r,this.getNodeType(e))}}).setParameterLength(1,2),uc=new Ie,dc=class extends Si{static get type(){return`TextureNode`}constructor(e=uc,t=null,n=null,r=null){super(e),this.isTextureNode=!0,this.uvNode=t,this.levelNode=n,this.biasNode=r,this.compareNode=null,this.depthNode=null,this.gradNode=null,this.gatherNode=null,this.offsetNode=null,this.sampler=!0,this.updateMatrix=!1,this.referenceNode=null,this._mergeable=!0,this._value=e,this._matrixUniform=null,this._flipYUniform=null,this._samplerComparison=!1,this.setUpdateMatrix(t===null)}set mergeable(e){this.referenceNode?this.referenceNode.mergeable=e:this._mergeable=e}get mergeable(){return this.referenceNode?this.referenceNode.mergeable:this._mergeable}set value(e){this.referenceNode?this.referenceNode.value=e:this._value=e}get value(){return this.referenceNode?this.referenceNode.value:this._value}getUniformHash(e){return this.referenceNode&&!this.referenceNode.mergeable?this.referenceNode.getHash(e):this._mergeable?this.value.uuid:this.getHash(e)}customCacheKey(){let{type:e,minFilter:t,magFilter:n}=this.value;return zn(this.id,e,t,n)}generateNodeType(){return this.gatherNode===null?Un(this.value):`vec4`}getInputType(){return`texture`}getDefaultUV(){return Qs(this.value.channel)}updateReference(){return this.value}getTransformedUV(e){return this._getMatrixUniform().mul(ii(e,1)).xy}_getTransformedGradient(e){return this._getMatrixUniform().mul(ii(e,0)).xy}_getMatrixUniform(){let e=this.getBase();return e._matrixUniform===null&&(e._matrixUniform=K(e.value.matrix).onObjectUpdate(()=>{let t=e.value;return t.matrixAutoUpdate===!0&&t.updateMatrix(),t.matrix})),e._matrixUniform}setUpdateMatrix(e){return this.updateMatrix=e,this}setupUV(e,t){if(e.isFlipY()){let e=this.getBase();e._flipYUniform===null&&(e._flipYUniform=K(!1).onObjectUpdate(()=>{let t=e.value;return t.image instanceof ImageBitmap&&t.flipY===!0||t.isRenderTargetTexture===!0||t.isFramebufferTexture===!0||t.isDepthTexture===!0})),t=t.toVar(),t=this.sampler?e._flipYUniform.select(t.flipY(),t):e._flipYUniform.select(t.setY(Zr(lc(this,this.levelNode).y).sub(Zr(t.y)).sub(1)),t)}return t}setup(e){let t=e.getNodeProperties(this);t.referenceNode=this.referenceNode;let n=this.value;if(!n||n.isTexture!==!0)throw new fo("THREE.TSL: `texture( value )` function expects a valid instance of THREE.Texture().",this.stackTrace);let r=W(()=>{let t=this.uvNode;return(t===null||e.context.forceUVContext===!0)&&e.context.getUV&&(t=e.context.getUV(this,e)),t||=this.getDefaultUV(),this.updateMatrix===!0&&(t=this.getTransformedUV(t)),t=this.setupUV(e,t)})(),i=this.levelNode;i===null&&e.context.getTextureLevel&&(i=e.context.getTextureLevel(this));let a=null,o=null;if(this.compareNode!==null){if(e.renderer.hasCompatibility(ie.TEXTURE_COMPARE))a=this.compareNode;else{let e=n.compareFunction;e===null||e===513||e===515||e===516||e===518?o=this.compareNode:(a=this.compareNode,ue(`TSL: Only "LessCompare", "LessEqualCompare", "GreaterCompare" and "GreaterEqualCompare" are supported for depth texture comparison fallback.`))}}let s=this.gradNode;if(s===null&&this.uvNode===null&&i===null&&this.biasNode===null&&this.sampler===!0&&e.context.getTextureGradient){let t=e.context.getTextureGradient(this,e);t&&(s=this.updateMatrix===!0?t.map(e=>this._getTransformedGradient(e)):t)}t.uvNode=r,t.levelNode=i,t.biasNode=this.biasNode,t.compareNode=a,t.compareStepNode=o,t.gradNode=s,t.gatherNode=this.gatherNode,t.depthNode=this.depthNode,t.offsetNode=this.offsetNode}generateUV(e,t){return t.build(e,this.sampler===!0?`vec2`:`ivec2`)}generateOffset(e,t){return t.build(e,`ivec2`)}generateSnippet(e,t,n,r,i,a,o,s,c,l,u){let d=this.value;return i?e.generateTextureBias(d,t,n,i,a,l):s?e.generateTextureGrad(d,t,n,s,a,l):c?o?e.generateTextureGatherCompare(d,t,n,o,a,l,u):e.generateTextureGather(d,t,n,c,a,l,u):o?e.generateTextureCompare(d,t,n,o,a,l):this.sampler===!1?e.generateTextureLoad(d,t,n,r,a,l):r?e.generateTextureLevel(d,t,n,r,a,l):e.generateTexture(d,t,n,a,l)}generate(e,t){let n=this.value,r=e.getNodeProperties(this),i=super.generate(e,`property`);if((t===`samplerComparison`||r.compareNode!==null)&&(this.getSharedNode(e)._samplerComparison=!0),/^sampler/.test(t))return i+`_sampler`;if(e.isReference(t))return i;{let a=e.getDataFromNode(this),o=this.getNodeType(e),s=a.propertyName;if(s===void 0){let{uvNode:t,levelNode:c,biasNode:l,compareNode:u,compareStepNode:d,depthNode:f,gradNode:p,gatherNode:m,offsetNode:h}=r,g=this.generateUV(e,t),_=c?c.build(e,`float`):null,v=l?l.build(e,`float`):null,y=f?f.build(e,`int`):null,b=u?u.build(e,`float`):null,x=d?d.build(e,`float`):null,S=p?[p[0].build(e,`vec2`),p[1].build(e,`vec2`)]:null,C=m?m.build(e,`int`):null,w=h?this.generateOffset(e,h):null,T=this.getBase()._flipYUniform,E=T?T.build(e,`bool`):null,D=y;D===null&&n.isArrayTexture&&this.isTexture3DNode!==!0&&(D=`0`);let O=e.getVarFromNode(this);s=e.getPropertyName(O);let ee=this.generateSnippet(e,i,g,_,v,D,b,S,C,w,E),k;if(k=n.isDepthTexture===!0&&C===null?`float`:n.type===1014?`uvec4`:n.type===1013?`ivec4`:`vec4`,ee=e.format(ee,k,o),x!==null){let t=n.compareFunction;ee=t===516||t===518?Ua(ts(ee,o),ts(x,`float`)).build(e,o):Ua(ts(x,`float`),ts(ee,o)).build(e,o)}e.addLineFlowCode(`${s} = ${ee}`,this),a.snippet=ee,a.propertyName=s}let c=s;return e.needsToWorkingColorSpace(n)&&(c=Mo(ts(c,o),n.colorSpace).setup(e).build(e,o)),e.format(c,o,t)}}setSampler(e){return this.sampler=e,this}getSampler(){return this.sampler}sample(e){let t=this.clone();return t.uvNode=H(e),t.referenceNode=this.getBase(),t}load(e){return this.sample(e).setSampler(!1)}blur(e){let t=this.clone();t.biasNode=H(e).mul(sc(t)),t.referenceNode=this.getBase();let n=t.value;return t.generateMipmaps===!1&&(n&&n.generateMipmaps===!1||n.minFilter===1003||n.magFilter===1003)&&(A(`TSL: texture().blur() requires mipmaps and sampling. Use .generateMipmaps=true and .minFilter/.magFilter=THREE.LinearFilter in the Texture.`),t.biasNode=null),t}level(e){let t=this.clone();return t.levelNode=H(e),t.referenceNode=this.getBase(),t}size(e){return lc(this,e)}bias(e){let t=this.clone();return t.biasNode=H(e),t.referenceNode=this.getBase(),t}getBase(){return this.referenceNode?this.referenceNode.getBase():this}compare(e){let t=this.clone();return t.compareNode=H(e),t.referenceNode=this.getBase(),t}grad(e,t){let n=this.clone();return n.gradNode=[H(e),H(t)],n.referenceNode=this.getBase(),n}gather(e=0){let t=this.clone();return t.gatherNode=H(e),t.referenceNode=this.getBase(),t}isSampleCompare(){return this.compareNode!==null||this._samplerComparison===!0}depth(e){let t=this.clone();return t.depthNode=H(e),t.referenceNode=this.getBase(),t}offset(e){let t=this.clone();return t.offsetNode=H(e),t.referenceNode=this.getBase(),t}serialize(e){super.serialize(e),e.value=this.value.toJSON(e.meta).uuid,e.sampler=this.sampler,e.updateMatrix=this.updateMatrix}deserialize(e){super.deserialize(e),this.value=e.meta.textures[e.value],this.sampler=e.sampler,this.updateMatrix=e.updateMatrix}clone(){let e=new this.constructor(this.value,this.uvNode,this.levelNode,this.biasNode);return e.sampler=this.sampler,e.depthNode=this.depthNode,e.compareNode=this.compareNode,e.gradNode=this.gradNode,e.gatherNode=this.gatherNode,e.offsetNode=this.offsetNode,e}},fc=Gr(dc).setParameterLength(1,4).setName(`texture`),pc=(e=uc,t=null,n=null,r=null)=>{let i;return e&&e.isTextureNode===!0?(i=e.clone(),i.referenceNode=e.getBase(),t!==null&&(i.uvNode=H(t)),n!==null&&(i.levelNode=H(n)),r!==null&&(i.biasNode=H(r))):i=fc(e,t,n,r),i},mc=new ye,hc=class extends dc{static get type(){return`ViewportTextureNode`}constructor(e=ks,t=null,n=null){let r=null;n===null?(r=new Yt,r.minFilter=h,n=r):r=n,super(n,e,t),this.generateMipmaps=!1,this.defaultFramebuffer=r,this.isOutputTextureNode=!0,this.updateBeforeType=R.RENDER,this._cacheTextures=new WeakMap}getTextureForReference(e=null){let t,n;if(this.referenceNode?(t=this.referenceNode.defaultFramebuffer,n=this.referenceNode._cacheTextures):(t=this.defaultFramebuffer,n=this._cacheTextures),e===null)return t;if(n.has(e)===!1){let r=t.clone();n.set(e,r)}return n.get(e)}updateReference(e){let t=e.renderer,n=t.getRenderTarget(),r=t.getCanvasTarget(),i=n||r;return this.value=this.getTextureForReference(i),this.value}updateBefore(e){let t=e.renderer,n=t.getRenderTarget(),r=t.getCanvasTarget(),i=n||r;i===null?t.getDrawingBufferSize(mc):i.getDrawingBufferSize?i.getDrawingBufferSize(mc):mc.set(i.width,i.height);let a=this.getTextureForReference(i);(a.image.width!==mc.width||a.image.height!==mc.height)&&(a.image.width=mc.width,a.image.height=mc.height,a.needsUpdate=!0);let o=a.generateMipmaps;a.generateMipmaps=this.generateMipmaps,t.copyFramebufferToTexture(a),a.generateMipmaps=o}clone(){let e=new this.constructor(this.uvNode,this.levelNode,this.value);return e.generateMipmaps=this.generateMipmaps,e}},gc=null,_c=Gr(class extends hc{static get type(){return`ViewportDepthTextureNode`}constructor(e=ks,t=null,n=null){n===null&&(gc===null&&(gc=new Zt),n=gc),super(e,t,n)}}).setParameterLength(0,3),vc=class e extends z{static get type(){return`ViewportDepthNode`}constructor(e,t=null){super(`float`),this.scope=e,this.valueNode=t,this.isViewportDepthNode=!0}isCacheable(){return!1}generate(t){let{scope:n}=this;return n===e.DEPTH_BASE?t.getFragDepth():super.generate(t)}setup({camera:t}){let{scope:n}=this,r=this.valueNode,i=null;return n===e.DEPTH_BASE?r!==null&&(i=Sc().assign(r)):n===e.DEPTH?i=t.isOrthographicCamera===!0?yc(Xs.z,zs,Bs):bc(Xs.z,zs,Bs):n===e.LINEAR_DEPTH&&(i=r===null?yc(Xs.z,zs,Bs):t.isOrthographicCamera===!0?r:yc(xc(r,zs,Bs),zs,Bs)),i}};vc.DEPTH_BASE=`depthBase`,vc.DEPTH=`depth`,vc.LINEAR_DEPTH=`linearDepth`;var yc=(e,t,n)=>e.add(t).div(t.sub(n)),bc=(e,t,n)=>t.add(e).mul(n).div(n.sub(t).mul(e)),xc=W(([e,t,n],r)=>r.renderer.reversedDepthBuffer===!0?t.mul(n).div(t.sub(n).mul(e).sub(t)):t.mul(n).div(n.sub(t).mul(e).sub(n))),Sc=Gr(vc,vc.DEPTH_BASE),Cc=Kr(vc,vc.DEPTH);_c(),Cc.assign=e=>Sc(e),new Jt,new P,new P,new P,new ze,new P(0,0,-1),new Le,new P,new P,new Le,new ye;var wc=new Re;ks.flipX(),wc.depthTexture=new Zt(1,1);var Tc=K(0).onReference(({material:e})=>e).onObjectUpdate(({material:e})=>e.refractionRatio),Ec=Zs.negate().reflect(ac),Dc=Zs.negate().refract(ac,Tc),Oc=Ec.transformDirection(Us).toVar(`reflectVector`),kc=Dc.transformDirection(Us).toVar(`refractVector`),Ac=new Xt,jc=Gr(class extends dc{static get type(){return`CubeTextureNode`}constructor(e,t=null,n=null,r=null){super(e,t,n,r),this.isCubeTextureNode=!0}getInputType(){return this.value.isDepthTexture===!0?`cubeDepthTexture`:`cubeTexture`}getDefaultUV(){let e=this.value;return e.mapping===301?Oc:e.mapping===302?kc:(j(`CubeTextureNode: Mapping "%s" not supported.`,e.mapping),ii(0,0,0))}setUpdateMatrix(){}setupUV(e,t){let n=this.value;return(e.renderer.coordinateSystem===2001||!n.isRenderTargetTexture&&!n.isDepthTexture)&&(t=ii(t.x.negate(),t.yz)),t}generateUV(e,t){return t.build(e,this.sampler===!0?`vec3`:`ivec3`)}}).setParameterLength(1,4).setName(`cubeTexture`),Mc=(e=Ac,t=null,n=null,r=null)=>{let i;return e&&e.isCubeTextureNode===!0?(i=e.clone(),i.referenceNode=e,t!==null&&(i.uvNode=H(t)),n!==null&&(i.levelNode=H(n)),r!==null&&(i.biasNode=H(r))):i=jc(e,t,n,r),i},Nc=class extends z{static get type(){return`ReferenceNode`}constructor(e,t,n=null,r=null){super(),this.property=e,this.uniformType=t,this.object=n,this.count=r,this.properties=e.split(`.`),this.reference=n,this.node=null,this.group=null,this.name=null,this.updateType=R.OBJECT}isCacheable(){return!1}element(e){return new No(this,H(e))}setGroup(e){return this.group=e,this}setName(e){return this.name=e,this}label(e){return A(`TSL: "label()" has been deprecated. Use "setName()" instead.`),this.setName(e)}setNodeType(e){let t=null;this.count===null?Array.isArray(this.getValueFromReference())?(t=Ts(null,e),t.updateType=R.OBJECT):t=e===`texture`?pc(null):e===`cubeTexture`?Mc(null):K(null,e):t=Ss(null,e,this.count),this.group!==null&&t.setGroup(this.group),this.name!==null&&t.setName(this.name),this.node=t}generateNodeType(e){return this.node===null&&(this.updateReference(e),this.updateValue()),this.node.getNodeType(e)}getValueFromReference(e=this.reference){let{properties:t}=this,n=e[t[0]];for(let e=1;e<t.length;e++)n=n[t[e]];return n}updateReference(e){return this.reference=this.object===null?e.object:this.object,this.reference}setup(){return this.updateValue(),this.node}update(){this.updateValue()}updateValue(){this.node===null&&this.setNodeType(this.uniformType);let e=this.getValueFromReference();Array.isArray(e)?this.node.array=e:this.node.value=e}},Pc=class extends Nc{static get type(){return`MaterialReferenceNode`}constructor(e,t,n=null){super(e,t,n),this.material=n,this.isMaterialReferenceNode=!0}updateReference(e){return this.reference=this.material===null?e.material:this.material,this.reference}},Fc=(e,t,n=null)=>new Pc(e,t,n),Ic=Qs(),Lc=Xs.dFdx(),Rc=Xs.dFdy(),zc=Ic.dFdx(),Bc=Ic.dFdy(),Vc=ac,Hc=Rc.cross(Vc),Uc=Vc.cross(Lc),Wc=Hc.mul(zc.x).add(Uc.mul(Bc.x)),Gc=Hc.mul(zc.y).add(Uc.mul(Bc.y)),Kc=Wc.dot(Wc).max(Gc.dot(Gc)),qc=Kc.equal(0).select(0,Kc.inverseSqrt()),Jc=Wc.mul(qc).toVar(`tangentViewFrame`),Yc=Gc.mul(qc).toVar(`bitangentViewFrame`),Xc=us(`tangent`,`vec4`),Zc=Xc.xyz.toVar(`tangentLocal`),Qc=W(e=>{let t;return t=e.subBuildFn===`VERTEX`||e.geometry.hasAttribute(`tangent`)?qs.mul(ci(Zc,0)).xyz.toVarying(`v_tangentView`).normalize():Jc,e.isFlatShading()!==!0&&(t=ec(t)),t},`vec3`).once([`NORMAL`,`VERTEX`])().toVar(`tangentView`),$c=W(([e,t],n)=>{let r=e.mul(Xc.w).xyz;return n.subBuildFn===`NORMAL`&&n.isFlatShading()!==!0&&(r=r.toVarying(t)),r}).once([`NORMAL`]),el=pi(Qc,W(e=>{let t;return t=e.subBuildFn===`VERTEX`||e.geometry.hasAttribute(`tangent`)?$c(ac.cross(Qc),`v_bitangentView`).normalize():Yc,e.isFlatShading()!==!0&&(t=ec(t)),t},`vec3`).once([`NORMAL`,`VERTEX`])().toVar(`bitangentView`),ac).toVar(`TBNViewMatrix`),tl=Gr(class extends z{static get type(){return`NormalMapNode`}constructor(e,t=null){super(`vec3`),this.node=e,this.scaleNode=t,this.normalMapType=0,this.unpackNormalMode=``}setup(e){let{normalMapType:t,scaleNode:n,unpackNormalMode:r}=this,i=this.node.mul(2).sub(1);if(t===0?r===`rg`?i=cc(i.xy):r===`ga`?i=cc(i.yw):r!==``&&j(`THREE.NodeMaterial: Unexpected unpack normal mode: ${r}`):r!==``&&j(`THREE.NodeMaterial: Normal map type '${t}' is not compatible with unpack normal mode '${r}'`),n!==null){let t=n;e.isFlatShading()===!0&&(t=ec(t)),i=ii(i.xy.mul(t),i.z)}let a=null;return t===1?a=oc(i):t===0?a=el.mul(i).normalize():(j(`NodeMaterial: Unsupported normal map type: ${t}`),a=ac),a}}).setParameterLength(1,2),nl=W(({textureNode:e,bumpScale:t})=>{let n=t=>e.isolate().context({getUV:e=>t(e.uvNode||Qs()),forceUVContext:!0}),r=G(n(e=>e));return ei(G(n(e=>e.add(e.dFdx()))).sub(r),G(n(e=>e.add(e.dFdy()))).sub(r)).mul(t)}),rl=W(e=>{let{surf_pos:t,surf_norm:n,dHdxy:r}=e,i=t.dFdx().normalize(),a=t.dFdy().normalize(),o=n,s=a.cross(o),c=o.cross(i),l=i.dot(s).mul($s),u=l.sign().mul(r.x.mul(s).add(r.y.mul(c)));return l.abs().mul(n).sub(u).normalize()}),il=Gr(class extends z{static get type(){return`BumpMapNode`}constructor(e,t=null,n=ac){super(`vec3`),this.textureNode=e,this.scaleNode=t,this.normalNode=n}setup(e){if(e.material.wireframe===!0)return this.normalNode;let t=this.scaleNode===null?1:this.scaleNode,n=nl({textureNode:this.textureNode,bumpScale:t});return rl({surf_pos:Xs,surf_norm:this.normalNode,dHdxy:n})}}).setParameterLength(1,3),al=new Map,Y=class e extends z{static get type(){return`MaterialNode`}constructor(e){super(),this.scope=e}isCacheable(){return!1}getCache(e,t){let n=al.get(e);return n===void 0&&(n=Fc(e,t),al.set(e,n)),n}getFloat(e){return this.getCache(e,`float`)}getColor(e){return this.getCache(e,`color`)}getTexture(e){return this.getCache(e===`map`?`map`:e+`Map`,`texture`)}setup(t){let n=t.context.material,r=this.scope,i=null;if(r===e.COLOR){let e=n.color===void 0?ii():this.getColor(r);i=n.map&&n.map.isTexture===!0?e.mul(this.getTexture(`map`)):e}else if(r===e.OPACITY){let e=this.getFloat(r);i=n.alphaMap&&n.alphaMap.isTexture===!0?e.mul(this.getTexture(`alpha`)):e}else if(r===e.SPECULAR_STRENGTH)i=n.specularMap&&n.specularMap.isTexture===!0?this.getTexture(`specular`).r:G(1);else if(r===e.SPECULAR_INTENSITY){let e=this.getFloat(r);i=n.specularIntensityMap&&n.specularIntensityMap.isTexture===!0?e.mul(this.getTexture(r).a):e}else if(r===e.SPECULAR_COLOR){let e=this.getColor(r);i=n.specularColorMap&&n.specularColorMap.isTexture===!0?e.mul(this.getTexture(r).rgb):e}else if(r===e.ROUGHNESS){let e=this.getFloat(r);i=n.roughnessMap&&n.roughnessMap.isTexture===!0?e.mul(this.getTexture(r).g):e}else if(r===e.DIFFUSE_ROUGHNESS){let e=this.getFloat(r);i=n.diffuseRoughnessMap&&n.diffuseRoughnessMap.isTexture===!0?e.mul(this.getTexture(r).r):e}else if(r===e.METALNESS){let e=this.getFloat(r);i=n.metalnessMap&&n.metalnessMap.isTexture===!0?e.mul(this.getTexture(r).b):e}else if(r===e.EMISSIVE){let e=this.getFloat(`emissiveIntensity`),t=this.getColor(r).mul(e);i=n.emissiveMap&&n.emissiveMap.isTexture===!0?t.mul(this.getTexture(r)):t}else if(r===e.NORMAL)n.normalMap?(i=tl(this.getTexture(`normal`),this.getCache(`normalScale`,`vec2`)),i.normalMapType=n.normalMapType,(n.normalMap.format==1030||n.normalMap.format==36285||n.normalMap.format==37490)&&(i.unpackNormalMode=`rg`)):i=n.bumpMap?il(this.getTexture(`bump`).r,this.getFloat(`bumpScale`)):ac;else if(r===e.CLEARCOAT){let e=this.getFloat(r);i=n.clearcoatMap&&n.clearcoatMap.isTexture===!0?e.mul(this.getTexture(r).r):e}else if(r===e.CLEARCOAT_ROUGHNESS){let e=this.getFloat(r);i=n.clearcoatRoughnessMap&&n.clearcoatRoughnessMap.isTexture===!0?e.mul(this.getTexture(r).g):e}else if(r===e.CLEARCOAT_NORMAL)i=n.clearcoatNormalMap?tl(this.getTexture(r),this.getCache(r+`Scale`,`vec2`)):ac;else if(r===e.SHEEN){let e=this.getColor(`sheenColor`).mul(this.getFloat(`sheen`));i=n.sheenColorMap&&n.sheenColorMap.isTexture===!0?e.mul(this.getTexture(`sheenColor`).rgb):e}else if(r===e.SHEEN_ROUGHNESS){let e=this.getFloat(r);i=n.sheenRoughnessMap&&n.sheenRoughnessMap.isTexture===!0?e.mul(this.getTexture(r).a):e,i=i.clamp(1e-4,1)}else if(r===e.ANISOTROPY){if(n.anisotropyMap&&n.anisotropyMap.isTexture===!0){let e=this.getTexture(r);i=fi(ol.x,ol.y,ol.y.negate(),ol.x).mul(e.rg.mul(2).sub(ei(1)).normalize().mul(e.b))}else i=ol}else if(r===e.IRIDESCENCE_THICKNESS){let e=this.getFloat(`iridescenceThicknessMaximum`);if(n.iridescenceThicknessMap){let t=this.getFloat(`iridescenceThicknessMinimum`);i=e.sub(t).mul(this.getTexture(r).g).add(t)}else i=e}else if(r===e.TRANSMISSION){let e=this.getFloat(r);i=n.transmissionMap?e.mul(this.getTexture(r).r):e}else if(r===e.THICKNESS){let e=this.getFloat(r);i=n.thicknessMap?e.mul(this.getTexture(r).g):e}else if(r===e.IOR)i=this.getFloat(r);else if(r===e.LIGHT_MAP)i=n.lightMap?this.getTexture(r).rgb.mul(this.getFloat(`lightMapIntensity`)):ii(0);else if(r===e.AO)i=n.aoMap?this.getTexture(r).r.sub(1).mul(this.getFloat(`aoMapIntensity`)).add(1):G(1);else if(r===e.LINE_DASH_OFFSET)i=n.dashOffset?this.getFloat(r):G(0);else{let e=this.getNodeType(t);i=this.getCache(r,e)}return i}};Y.ALPHA_TEST=`alphaTest`,Y.COLOR=`color`,Y.OPACITY=`opacity`,Y.SHININESS=`shininess`,Y.SPECULAR=`specular`,Y.SPECULAR_STRENGTH=`specularStrength`,Y.SPECULAR_INTENSITY=`specularIntensity`,Y.SPECULAR_COLOR=`specularColor`,Y.REFLECTIVITY=`reflectivity`,Y.ROUGHNESS=`roughness`,Y.DIFFUSE_ROUGHNESS=`diffuseRoughness`,Y.METALNESS=`metalness`,Y.NORMAL=`normal`,Y.CLEARCOAT=`clearcoat`,Y.CLEARCOAT_ROUGHNESS=`clearcoatRoughness`,Y.CLEARCOAT_NORMAL=`clearcoatNormal`,Y.EMISSIVE=`emissive`,Y.ROTATION=`rotation`,Y.SHEEN=`sheen`,Y.SHEEN_ROUGHNESS=`sheenRoughness`,Y.ANISOTROPY=`anisotropy`,Y.IRIDESCENCE=`iridescence`,Y.IRIDESCENCE_IOR=`iridescenceIOR`,Y.IRIDESCENCE_THICKNESS=`iridescenceThickness`,Y.IOR=`ior`,Y.TRANSMISSION=`transmission`,Y.THICKNESS=`thickness`,Y.ATTENUATION_DISTANCE=`attenuationDistance`,Y.ATTENUATION_COLOR=`attenuationColor`,Y.LINE_SCALE=`scale`,Y.LINE_DASH_SIZE=`dashSize`,Y.LINE_GAP_SIZE=`gapSize`,Y.LINE_WIDTH=`linewidth`,Y.LINE_DASH_OFFSET=`dashOffset`,Y.POINT_SIZE=`size`,Y.DISPERSION=`dispersion`,Y.RETROREFLECTIVITY=`retroreflectivity`,Y.LIGHT_MAP=`light`,Y.AO=`ao`,Y.ALPHA_TEST,Y.COLOR,Y.SHININESS,Y.EMISSIVE,Y.OPACITY,Y.SPECULAR,Y.SPECULAR_INTENSITY,Y.SPECULAR_COLOR,Y.SPECULAR_STRENGTH,Y.REFLECTIVITY,Y.ROUGHNESS,Y.DIFFUSE_ROUGHNESS,Y.METALNESS,Y.NORMAL,Y.CLEARCOAT,Y.CLEARCOAT_ROUGHNESS,Y.CLEARCOAT_NORMAL,Y.ROTATION,Y.SHEEN,Y.SHEEN_ROUGHNESS,Y.ANISOTROPY,Y.IRIDESCENCE,Y.IRIDESCENCE_IOR,Y.IRIDESCENCE_THICKNESS,Y.TRANSMISSION,Y.THICKNESS,Y.IOR,Y.ATTENUATION_DISTANCE,Y.ATTENUATION_COLOR,Y.LINE_SCALE,Y.LINE_DASH_SIZE,Y.LINE_GAP_SIZE,Y.LINE_WIDTH,Y.LINE_DASH_OFFSET,Y.POINT_SIZE,Y.DISPERSION,Y.RETROREFLECTIVITY,Y.LIGHT_MAP,Y.AO;var ol=K(new ye).onReference(function(e){return e.material}).onRenderUpdate(function({material:e}){this.value.set(e.anisotropy*Math.cos(e.anisotropyRotation),e.anisotropy*Math.sin(e.anisotropyRotation))}),sl=class e extends z{static get type(){return`EventNode`}constructor(t,n){super(`void`),this.eventType=t,this.callback=n,t===e.OBJECT?this.updateType=R.OBJECT:t===e.MATERIAL?this.updateType=R.RENDER:t===e.FRAME?this.updateType=R.FRAME:t===e.AFTER_OBJECT?this.updateAfterType=R.OBJECT:t===e.BEFORE_OBJECT?this.updateBeforeType=R.OBJECT:t===e.BEFORE_MATERIAL?this.updateBeforeType=R.RENDER:t===e.BEFORE_FRAME&&(this.updateBeforeType=R.FRAME)}isCacheable(){return!1}setup(t){let{eventType:n,callback:r}=this;if(n===e.BEFORE_RENDER_PIPELINE){let e=t.context.onBeforePipelineCallbacks;e&&e.push(r)}else if(n===e.AFTER_RENDER_PIPELINE){let e=t.context.onAfterPipelineCallbacks;e&&e.push(r)}return super.setup(t)}update(e){this.callback(e)}updateBefore(e){this.callback(e)}updateAfter(e){this.callback(e)}};sl.OBJECT=`object`,sl.MATERIAL=`material`,sl.FRAME=`frame`,sl.AFTER_OBJECT=`afterObject`,sl.BEFORE_OBJECT=`beforeObject`,sl.BEFORE_MATERIAL=`beforeMaterial`,sl.BEFORE_FRAME=`beforeFrame`,sl.BEFORE_RENDER_PIPELINE=`beforeRenderPipeline`,sl.AFTER_RENDER_PIPELINE=`afterRenderPipeline`;var cl=class e extends z{static get type(){return`ClippingNode`}constructor(t=e.DEFAULT){super(),this.scope=t}isCacheable(){return!1}setup(t){super.setup(t);let{intersectionPlanes:n,unionPlanes:r}=t.clippingContext;return this.hardwareClipping=t.hardwareClipping,this.position=t.camera.isArrayCamera===!0?Us.mul(ci(Xs,1)).xyz:Xs,this.scope===e.ALPHA_TO_COVERAGE?this.setupAlphaToCoverage(n,r):this.scope===e.HARDWARE?this.setupHardwareClipping(r,t):this.setupDefault(n,r)}setupAlphaToCoverage(e,t){return W(()=>{let n=G().toVar(`distanceToPlane`),r=G().toVar(`distanceToGradient`),i=G(1).toVar(`clipOpacity`),a=t.length;if(this.hardwareClipping===!1&&a>0){let e=Ts(t).setGroup(bi);_s(a,({i:t})=>{let a=e.element(t);n.assign(this.position.dot(a.xyz).negate().add(a.w)),r.assign(n.fwidth().div(2)),i.mulAssign(co(r.negate(),r,n))})}let o=e.length;if(o>0){let t=Ts(e).setGroup(bi),a=G(1).toVar(`intersectionClipOpacity`);_s(o,({i:e})=>{let i=t.element(e);n.assign(this.position.dot(i.xyz).negate().add(i.w)),r.assign(n.fwidth().div(2)),a.mulAssign(co(r.negate(),r,n).oneMinus())}),i.mulAssign(a.oneMinus())}Ti.a.mulAssign(i),Ti.a.equal(0).discard()})()}setupDefault(e,t){return W(()=>{let n=t.length;if(this.hardwareClipping===!1&&n>0){let e=Ts(t).setGroup(bi);_s(n,({i:t})=>{let n=e.element(t);this.position.dot(n.xyz).greaterThan(n.w).discard()})}let r=e.length;if(r>0){let t=Ts(e).setGroup(bi),n=$r(!0).toVar(`clipped`);_s(r,({i:e})=>{let r=t.element(e);n.assign(this.position.dot(r.xyz).greaterThan(r.w).and(n))}),n.discard()}})()}setupHardwareClipping(e,t){let n=e.length;return t.enableHardwareClipping(n),W(()=>{let r=Ts(e).setGroup(bi),i=bs(t.getClipDistance());_s(n,({i:e})=>{let t=r.element(e),n=this.position.dot(t.xyz).sub(t.w).negate();i.element(e).assign(n)})})()}};cl.ALPHA_TO_COVERAGE=`alphaToCoverage`,cl.DEFAULT=`default`,cl.HARDWARE=`hardware`,gi([-1,-1,3]).element(Ko),gi([3,-1,-1]).element(Ko),ii(1.6605,-.1246,-.0182),ii(-.5876,1.1329,-.1006),ii(-.0728,-.0083,1.1187),ii(.6274,.0691,.0164),ii(.3293,.9195,.088),ii(.0433,.0113,.8956),wi(`vec3`,`totalDiffuse`),wi(`vec3`,`totalSpecular`),wi(`vec3`,`outgoingLight`),new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var ll=typeof window<`u`&&typeof document<`u`,ul=e=>e.startsWith(`ink-v7`),dl={direction:[.8,.2],baseStrength:.35,gustStrength:.65,gustIntervalMin:6,gustIntervalMax:18,turbulence:.18,spatialVariation:.35,grassInfluence:1,flowerInfluence:.85,bushInfluence:.55,branchInfluence:.3,canopyInfluence:.2,bannerInfluence:.9,capeInfluence:.65};new class{eye=K(new t.Vector3);enabled=K(0);animate=K(0);clock=K(0);breeze=K(0);pulse=K(0);aa=K(0);range=K(85);trees=K(1);grass=K(1);banners=K(1);contact=K(1);rim=K(1);detail=K(0);ao=K(1);aim=0;particles=0;secondary=0;cape=0;activity=0;fadeRange=K(0);proximity=0;low=!1;next=7;index=0;weather=1;current;configure(e,t,n,r,i){let a=ul(e),o=a&&e!==`ink-v7-polish`&&!r,s=this.low=n===`low`,c=s||i||e===`ink-v7-mobile`,l=!c&&(n===`ultra`||n===`max`);this.enabled.value=Number(a),this.animate.value=Number(o),this.current=o?t:void 0,this.aa.value=a?t.aa:0,this.range.value=Math.min(t.range,s?22:c?48:l?140:90),this.grass.value=t.grass,this.trees.value=t.trees*(s?.24:1),this.banners.value=t.banners,this.contact.value=a?Math.min(t.contact,c?1:1.5):1,this.rim.value=a?s?0:Math.min(t.rim,c?.76:2):1,this.detail.value=a?Math.min(t.detail,s?.24:c?.6:2):0,this.ao.value=a?t.ao:1,this.particles=o?Math.min(t.particles,s?.16:c?.42:l?1.5:1):0,this.secondary=o?t.character:0,this.cape=o?t.cape*dl.capeInfluence*(s?.6:1):0,this.activity=o?t.activity*(s?.25:c?.6:1):0,this.fadeRange.value=this.proximity=a?t.proximity:0,this.update(0,this.weather)}update(e,t){let n=this.current;if(!n){this.breeze.value=this.pulse.value=0;return}let r=this.clock.value+=e,i=dl;if(this.weather+=(t-this.weather)*(1-Math.exp(-e*.9)),r>this.next+2.4){let e=.5+.5*Math.sin(++this.index*17.813);this.next+=i.gustIntervalMin+e*(i.gustIntervalMax-i.gustIntervalMin)}let a=Math.min(1,Math.abs(r-this.next)/2.4),o=Math.min(2,this.weather*n.wind);this.breeze.value=o*i.baseStrength,this.pulse.value=o*n.gust*i.gustStrength*(.5+.5*Math.cos(a*Math.PI))}windAt(e,t){let n=e*.31+t*.14-this.clock.value*1.45;return this.breeze.value*(1+.42*Math.sin(n))+this.pulse.value*(.75+.25*Math.cos(n))}};var fl=new WeakMap;function pl(e,t,n,r,i){if(!ll||t===e.vertexCount)return;let a=fl.get(e);a||fl.set(e,a=[]);let o=1+Math.abs(Math.round(e.pos[t*3]+.45*e.pos[t*3+2]));for(let s=t;s<e.vertexCount;s++){let t=e.pos[3*s+1]-r;a[s]=n===`stone`?5+i+Math.max(-.11,Math.min(.025,t*3)):n===`tree`?2+Math.max(0,t-2.35)*i:n===`flower`?Math.min(.24,Math.max(0,t)*i):Math.max(-.27,Math.min(0,t)*i)-o}}function ml(e,n,r){let i=e.map(([e,n])=>new t.Vector2(e,n));t.ShapeUtils.isClockWise(i)&&i.reverse();let a=n.map(([e,t])=>i.map(({x:n,y:r})=>[n*t,r*t,e])),o=[],s=a[0],c=a[a.length-1];for(let[e,n,a]of t.ShapeUtils.triangulateShape(i,[]))o.push(...s[a],...s[n],...s[e]),r||o.push(...c[e],...c[n],...c[a]);for(let e=0;e<i.length;e++){let t=(e+1)%i.length;for(let n=1;n<a.length;n++){let r=a[n-1],i=a[n];o.push(...r[e],...r[t],...i[e],...i[e],...r[t],...i[t])}r&&o.push(...c[e],...c[t],...r)}let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(o,3)),l.computeVertexNormals(),l}var hl=[[-.5,.94],[.19,1],[.5,.83]],gl=ml([[0,.5],[.47,.022],[.323,-.067],[.188,-.43],[0,-.5],[-.21,-.42],[-.346,-.062],[-.475,.015]],[[-.5,.73],[-.08,1]],[0,.014,.5]),_l=ml([[-.49,.17],[-.301,.47],[.293,.47],[.49,.17],[.372,-.302],[0,-.5],[-.372,-.302]],hl),vl=ml([[-.49,.347],[-.294,.5],[.32,.5],[.493,.321],[.436,-.29],[.268,-.5],[-.32,-.5],[-.489,-.35]],hl),yl=ml([[-.5,.272],[-.351,.5],[.347,.5],[.5,.325],[.416,.07],[.492,-.27],[.343,-.5],[-.356,-.5],[-.5,-.32],[-.426,.02]],hl),bl=ml([[0,.5],[.493,.237],[.352,-.396],[.47,-.5],[-.47,-.5],[-.352,-.396],[-.493,.237]],[[-.5,.89],[0,1]],[0,-.26,.5]),xl=ml([[-.5,.44],[-.325,.29],[0,.12],[.311,.29],[.5,.44],[.435,-.213],[.16,-.287],[0,-.483],[-.162,-.285],[-.44,-.216]],hl),Sl=ml([[-.49,.49],[.5,.49],[.5,.147],[.302,.126],[.071,-.026],[-.16,-.342],[-.18,-.493],[-.465,-.493]],hl),Cl=[[[-.5,.5],[.49,.5],[.5,-.346],[.38,-.49],[.225,-.443],[.152,-.32],[.092,-.472],[-.34,-.489],[-.482,-.392]],[[-.49,.5],[.48,.5],[.486,-.42],[.32,-.463],[-.12,-.499],[-.24,-.405],[-.36,-.47],[-.498,-.35]],[[-.5,.5],[.5,.5],[.5,-.301],[.342,-.475],[-.284,-.46],[-.5,-.246]]].map(e=>ml(e,[[-.5,.98],[.237,1],[.5,.91]]).rotateX(-Math.PI/2)),wl=ml([[-.49,.492],[.497,.492],[.477,.249],[.324,.173],[.223,.019],[.203,-.138],[.275,-.234],[.449,-.311],[.478,-.496],[-.473,-.496],[-.437,-.31],[-.286,-.228],[-.197,-.116],[-.252,.103],[-.439,.226]],[[-.5,.856],[-.347,1],[.315,1],[.5,.847]]),Tl=ml([[0,.321],[.34,.5],[.495,.304],[.434,-.093],[.29,-.31],[0,-.498],[-.29,-.31],[-.434,-.093],[-.495,.304],[-.34,.5]],[[-.5,.887],[.066,1]],[0,.033,.5]),El=ml([[0,.48],[.387,.34],[.499,.096],[.436,-.401],[.188,-.496],[.229,-.024],[0,-.118],[-.229,-.024],[-.188,-.496],[-.436,-.401],[-.499,.096],[-.387,.34]],hl),Dl=Sl.clone().scale(-1,1,1),Ol=Dl.getAttribute(`position`);for(let e=0;e<Ol.count;e+=3){let n=new t.Vector3().fromBufferAttribute(Ol,e);Ol.setXYZ(e,Ol.getX(e+1),Ol.getY(e+1),Ol.getZ(e+1)),Ol.setXYZ(e+1,n.x,n.y,n.z)}Dl.computeVertexNormals();var kl={anvil:wl,cuirass:Tl,visor:El,oppositeShoe:Dl,crown:gl,socket:_l,buckle:vl,escutcheon:yl,blade:bl,guard:xl,shoe:Sl,shakes:Cl};function Al(e,t,n=0){let r=Math.imul(e,374761393)^Math.imul(t,668265263)^Math.imul(n,0x55fdc781);return r=Math.imul(r^r>>>13,0x4bf19f61),r^=r>>>16,(r>>>0)/4294967296}var jl={level:0},Ml=new t.Vector3,Nl=new t.Vector3,Pl=new t.Vector3,Fl=new t.Vector3,Il=new t.Vector3,Ll=new t.Color,Rl=new t.Vector3,zl=new t.Vector3;function Bl(e,t,n,r,i,a=1){if(Ml.set(...t),Nl.set(...n),Pl.set(...r),Rl.subVectors(Nl,Ml),zl.subVectors(Pl,Ml),Fl.crossVectors(Rl,zl),Fl.lengthSq()<1e-14)return;Fl.normalize(),Il.copy(Ml).add(Nl).add(Pl).multiplyScalar(1/3),Ll.set(typeof i==`number`?i:i(Il,Fl));let o=Ll.r*a,s=Ll.g*a,c=Ll.b*a;for(let t of[Ml,Nl,Pl])e.pos.push(t.x,t.y,t.z),e.nor.push(Fl.x,Fl.y,Fl.z),e.col.push(o,s,c)}function Vl(e,t,n,r,i,a){(t[0]-r[0])**2+(t[1]-r[1])**2+(t[2]-r[2])**2<=(n[0]-i[0])**2+(n[1]-i[1])**2+(n[2]-i[2])**2?(Bl(e,t,n,r,a),Bl(e,t,r,i,a)):(Bl(e,t,n,i,a),Bl(e,n,r,i,a))}function Hl(e,t,n,r={}){let i=t[0].length,a=e=>{let t=0,n=0,r=0;for(let i of e)t+=i[0],n+=i[1],r+=i[2];return[t/e.length,n/e.length,r/e.length]},o=!1;{let e=t[0],n=t[1],r=a(e);Ml.set(...e[0]),Nl.set(...e[1%i]),Pl.set(...n[0]),Rl.subVectors(Nl,Ml),zl.subVectors(Pl,Ml),Fl.crossVectors(Rl,zl),Il.set(...r),Il.subVectors(Ml,Il),o=Fl.dot(Il)<0}let s=r.open?i-1:i;for(let r=0;r<t.length-1;r++){let a=t[r],c=t[r+1];for(let t=0;t<s;t++){let r=(t+1)%i;o?Vl(e,a[r],a[t],c[t],c[r],n):Vl(e,a[t],a[r],c[r],c[t],n)}}let c=(t,r,s)=>{if(!r)return;let c=r===!0?a(t):r;for(let r=0;r<i;r++){let a=(r+1)%i;o===s?Bl(e,c,t[a],t[r],n):Bl(e,c,t[r],t[a],n)}};c(t[0],r.capStart,!1),c(t[t.length-1],r.capEnd,!0)}function Ul(e,t,n,r,i,a={}){let o=[];jl.level>0&&i>4&&(i=Math.max(4,Math.ceil(i/2)));for(let s=0;s<i;s++){let c=s/i*Math.PI*2+(a.rot??0),l=a.shape?a.shape(s,c):1;a.jitter&&(l*=1+(Gl(s+(a.seed??0)*31)-.5)*2*a.jitter);let u=Math.sin(c)*n*l,d=Math.cos(c),f=d*(d<0&&a.below!==void 0?a.below:r)*l,p=a.lift?a.lift(s,c):0;e===`z`?o.push([t[0]+u,t[1]+f,t[2]+p]):e===`y`?o.push([t[0]+u,t[1]+p,t[2]-f]):o.push([t[0]+p,t[1]+f,t[2]+u])}return o}function Wl(e,n,r){let i=new t.Matrix3().getNormalMatrix(r),a=r.determinant()<0;for(let t=n;t<e.pos.length/3;t++)Ml.set(e.pos[t*3],e.pos[t*3+1],e.pos[t*3+2]).applyMatrix4(r),Fl.set(e.nor[t*3],e.nor[t*3+1],e.nor[t*3+2]).applyMatrix3(i).normalize(),e.pos[t*3]=Ml.x,e.pos[t*3+1]=Ml.y,e.pos[t*3+2]=Ml.z,e.nor[t*3]=Fl.x,e.nor[t*3+1]=Fl.y,e.nor[t*3+2]=Fl.z;if(a)for(let t=n;t<e.pos.length/3;t+=3)for(let n of[e.pos,e.nor,e.col])for(let e=0;e<3;e++){let r=n[(t+1)*3+e];n[(t+1)*3+e]=n[(t+2)*3+e],n[(t+2)*3+e]=r}}function Gl(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}var Kl=(e,t,n)=>{let r=(e>>16&255)+((t>>16&255)-(e>>16&255))*n,i=(e>>8&255)+((t>>8&255)-(e>>8&255))*n,a=(e&255)+((t&255)-(e&255))*n;return Math.round(r)<<16|Math.round(i)<<8|Math.round(a)},ql=(e,t)=>t<=1?Kl(0,e,t):Kl(e,0xffffff,Math.min(1,t-1)),Jl={massMultiplier:1.57,bevelWidth:.192,crossSectionVariation:.083,taperAmount:.105,cornerChipSize:.154,structuralDepth:1.44,bow:.057},Yl=new Map;function X(e,n,r=!1,i=!1){let a=r?0:n&7,o=e+`:`+a+`:`+r+`:`+i,s=Yl.get(o);if(s)return s;let c=e=>Al(a,e,761),l=[],u=Jl,d=(i?[-.5,.5]:r?[-.5,-.31,.31,.5]:[-.5,-.425,-.206+c(1)*.355,.338+c(9)*.078,.5]).map((t,n)=>{let o=Math.abs(t)===.5,s=.5-(i?0:r?o?.066:0:o?u.taperAmount*.47:c(n)*.027),l=r?0:u.bow*(1-4*t*t)*(a%2?1:-1),d=[];for(let i=0;i<4;i++){let o=i<2?1:-1,f=i===1||i===2?1:-1,p=s+(!r&&n===1?.042:0)-(r?0:c(8*i+n)*u.crossSectionVariation*.52),m=s-(r?0:n===2?.052:.012)-(r?0:c(40+8*i+n)*u.crossSectionVariation*.5),h=!r&&n===1&&i===a%4?u.cornerChipSize:0,g=r?.128:u.bevelWidth*(.68+.4*c(i+22))+h,_=(n,r)=>{let i=l+o*n,a=f*r;return e===0?[t,i,a]:e===1?[a,t,i]:[i,a,t]},v=[_(p,m-g),_(p-g*.89,m)];d.push(...i%2?v:v.reverse())}return d});for(let e=1;e<d.length;e++){let t=d[e-1],n=d[e];for(let e=0;e<8;e++){let r=(e+1)%8;l.push(...t[e],...t[r],...n[e],...n[e],...t[r],...n[r])}}let f=d[0],p=d[d.length-1];for(let e=1;e<7;e++)l.push(...f[0],...f[e+1],...f[e],...p[0],...p[e],...p[e+1]);let m=new t.BufferGeometry;return m.setAttribute(`position`,new t.Float32BufferAttribute(l,3)),m.computeVertexNormals(),Yl.set(o,m),m}function Xl(e,t,n,r,i,a,o,s,c=0){Hl(e,a.map(([e,a,s=a])=>Ul(t,[n+(t===`x`?e:0),r+(t===`y`?e:0),i+(t===`z`?e:0)],a,s,o,{rot:c})),s,{capStart:!0,capEnd:!0})}var Zl={nwc:{name:`The Golden Crown`,primary:0x9c2a22,primaryL:0xb8372c,primaryD:7216151,trim:0xd9a531,trimD:0xa87a22},mdp:{name:`The Blackthorn Order`,primary:5911152,primaryL:7225480,primaryD:3940432,trim:0xc4c8cc,trimD:9343896},aurora:{name:`The Frostborn`,primary:8366284,primaryL:0x9cc0de,primaryD:5666970,trim:9081496,trimD:6186604},karst:{name:`The Sunstone League`,primary:0xc98a2e,primaryL:0xdca043,primaryD:0x9a6620,trim:0xa8743e,trimD:8016426},tidewater:{name:`The Tidewatch Alliance`,primary:2062968,primaryL:2790802,primaryD:1398356,trim:0xd0a646,trimD:0x9c7a2e},ironwood:{name:`The Ironwood Pact`,primary:6056494,primaryL:7372858,primaryD:4213280,trim:8159622,trimD:5527644}};Zl.nwc,new t.Color,new t.Color,typeof location>`u`||new URLSearchParams(location.search).has(`classic`);var Ql=8740932,$l=5521461,eu=3418665,tu=2104870,nu=4802129,ru=0xa4a3a4,iu=0xad7436,au=0xe1a14b,ou=Zl.nwc.primary,su=new t.Color(1.82,.32,.036),cu=new t.Color(1.732,.975,.238),lu=[-1,1],uu=Math.PI,du={oak:Ql,heart:$l,dark:eu,ink:tu,iron:nu,steel:ru,brass:iu,gold:au,red:ou,hot:su,lit:cu};function fu(e){function r(e){return typeof e==`number`?e===nu||e===tu?n.finish.iron:e===iu||e===au?n.finish.brass:e===ru?n.finish.steel:e===ou||e===0x992128?n.finish.cloth:e===7493186||e===6509129?n.finish.plaster:e===6635574||e===5715500?n.finish.planks:e===5254439?n.finish.leather:n.finish.timber:n.finish.plain}let i=(t,i,a,o,s,c,l,u=0,d=n.UNIT.box,f=0,p=r(l),m)=>{let h=e();d===n.UNIT.box&&Math.max(o,s,c)>1.32&&Math.min(o,s,c)>.18&&p===n.finish.timber&&(d=X(o>=s&&o>=c?0:s>=c?1:2,Math.round(t*13+i*17+a*29))),h instanceof n.Architecture?h.part(d,t,i,a,o,s,c,l,f,u,p,m):h.prim(d,t,i,a,o,s,c,l,f,0,u)};function a(e,t,r,a,o,s,c){let l=Al(c,156,17);i(e,t,r,a,o,s,[9735047,7959674,9472390,7104625][Math.floor(l*4)],(l-.5)*.038,(0,n.cutBlock)(c),0,n.finish.stone)}let o=(e,t,n,r,a,o,s)=>i((e+n)/2,(t+r)/2,a,Math.hypot(n-e,r-t),o,o,s,Math.atan2(r-t,n-e)),s=(e,t,r,a,o,s)=>i(e,t,r,a,o,a,s,0,a<.115?n.UNIT.ico:a>.86?n.UNIT.cyl16:n.UNIT.cyl,uu/2);function c(e,t,n,r,a,o){let c=r*1.27,l=a*1.22,u=o+(o>.9?.17:o*.55);i(e,t,n,c,l,u,nu,0,X(1,0,!0,c<.56)),i(e,t,n+u*.475,c*.81,l*.7,.053,tu);for(let r of lu)i(e,t+r*l*.416,n,c*.96,l*.13,u*.97,ru),s(e+r*c*.31,t,n+u*.5+.022,.113,.097,au)}function l(e,t,n,r,a,o){let s=a>r,c=a>3.9||r>9?Jl.massMultiplier:1.36;i(e,t,n,s?r*c:r,s?a:a*c,o*(o>1?1:Jl.structuralDepth),Ql,0,X(+!!s,Math.round(e*14+t*5+n*19)))}function u(t,r,a){let o=e(),c=o.col.length;Xl(o,`y`,t,r,a,[[-.22,.104],[-.132,.176],[.155,.192],[.224,.145]],6,0xffcc66,uu/6);for(let e=c;e<o.col.length;e+=3)o.col[e]=1.683,o.col[e+1]=.786,o.col[e+2]=.157;for(let e=0;e<6;e++){let n=e*uu/3+uu/6;i(t+.184*Math.sin(n),r,a-.184*Math.cos(n),.038,.45,.038,nu)}for(let e of lu)i(t,r+e*.243,a,.424,.086,.424,nu,0,n.UNIT.cyl),i(t,r+e*.201,a,.395,.038,.395,iu,0,n.UNIT.cyl);Xl(e(),`y`,t,r,a,[[.255,.26],[.304,.247],[.363,.144],[.449,.074]],6,iu,uu/6),Xl(e(),`y`,t,r,a,[[-.375,.053],[-.305,.139],[-.278,.217]],6,nu),i(t,r-.34,a,.167,.164,.167,iu,0,n.UNIT.ico),i(t,r+.49,a,.082,.137,.08,nu),i(t,r+.544,a-.163,.087,.082,.394,nu),s(t,r+.544,a-.333,.183,.092,iu)}function d(e,n,r=!0,a=!1){i(0,0,0,e+.224,n+.25,.226,eu);let c=e>1?2:1;for(let r=0;r<c;r++){let o=((r+.5)/c-.5)*e;i(o,0,.127,e/c-.027,n,.067,a?r?8554657:7830935:r?new t.Color(1.806,.974,.273):cu),i(o,n*.332,.171,e/c-.02,n*.272,.022,a?5462393:new t.Color(1.588,.707,.124))}for(let t of lu)if(i(t*(e+.126)/2,0,.131,.161,n+.297,.271,$l,0,X(1,t)),i(0,t*(n+.151)/2,.104,e+.446,.192,.448,Ql,0,X(0,t+3)),s(t*(e+.113)/2,-n/2,.285,.082,.064,au),r){let r=e/Math.max(1,Math.round(e/.62));for(let i=-4;i<=4;i++){let a=i*r,s=Math.max(-e/2,-n/2-a),c=Math.min(e/2,n/2-a);c-s>.02&&o(s,t*(s+a),c,t*(c+a),.191,.032,eu)}}i(0,n*.192,.225,e,.064,.081,$l),(c>1||!r)&&i(0,0,.222,.064,n,.079,$l)}function f(e,n,r){i(e,n,r,.99,1.12,.19,eu),i(e,n,r+.072,.81,.93,.08,cu),i(e,n+.389,r+.146,.813,.142,.02,new t.Color(1.45,.647,.095)),i(e,n-.405,r+.146,.817,.102,.02,new t.Color(1.68,.752,.108)),i(e,n,r+.16,.076,1,.08,$l),i(e,n+.1,r+.16,.86,.074,.08,$l);for(let t of lu)i(e+t*.427,n,r+.168,.051,.971,.056,iu);for(let t of lu){i(e+t*.565,n,r+.163,.255,1.12,.374,Ql,0,X(1,t+4));for(let a of lu)i(e+t*.565,n+a*.33,r+.19,.2,.062,.06,nu);i(e,n+t*.57,r+.09,1.46,.195,.55,t<0?Ql:nu)}}function p(e,t,r,a,o,c,l=0,u=!1){let d=!!u,f=u===`awning`,p=u===`cross`||u===`store`,m=u===`store`||u===`dormer`,h=m?[3159123,4210788,3684695,3552603,4802406]:f?[9839667,8463410,0xb6373b,7480631,9972026]:d?[2510940,3303287,3695225,2377561,4552067]:[3754331,4675432,5333363,3687770,5662073],g=a-o,_=(a+o)/2,v=Math.atan(r),y=e/c,b=Math.ceil(g/.76),x=g/b;for(let S of lu){let C=-S*v;i(S*e/2,t-e*r/2,_,e/Math.cos(C),.36,g,3425885,C,n.UNIT.box,0,n.finish.roof,0);for(let e=0;e<c;e++){let o=e%2*.5;for(let s=0;s<b+o;s++){let u=Al(e+23,s+11,c+S+l),f=(e+.51)*y,p=t=>Math.max(0,Math.min(b,t-o+.083*(Al(t,e,12)-.5))),m=p(s)*x,g=p(s+1)*x;i(S*f,t-f*r+.263+u*.092,a-(m+g)*.5+(s===0?u*.183:0),y/Math.cos(C)+.127+u*.084,.147+u*.06,g-m-.008,h[Math.floor(u*4.99)],C-S*(.086+u*.104),(0,n.cutBlock)(e*17+s+l,!0),(u-.5)*.078,d?n.finish.roof:n.finish.slate,1)}}for(let n of e<4&&!p?[a]:[a,o]){i(S*e/2,t-e*r/2,n,e/Math.cos(C)+.36,.685,.46,eu,C),i(S*e/2,t-e*r/2+.064,n+.09,e/Math.cos(C)+.36,.544,.592,Ql,C,X(0,l+S)),i(S*e/2,t-e*r/2+.32,n+.091,e/Math.cos(C)+.295,.081,.61,au,C);for(let a of m?[.95]:f?[.94]:d?[.56,.958]:[.16,.72,.97]){i(S*e*a,t-e*a*r+.05,n+.135,.577,.896,.874,d||a===.72?iu:nu,C,kl.buckle);for(let i of lu){let o=e*a+i*.108;s(S*o,t-o*r+.05,n+.586,.137,.149,d?nu:au)}}}for(let e=0;e<c;e++){let o=Al(e,S,54),s=(e+.505)*y;i(S*s,t-s*r+.392+.053*o,a+.14+o*.046,y/Math.cos(C)+.067,.121+o*.054,.62+o*.095,m?4014180:f?0xa12e39:d?3565434:4674930,C-S*(.064+.105*o),kl.shakes[(e+l+(S+1))%3],.117+.069*o,d?n.finish.roof:n.finish.slate,1)}if(i(S*e,t-e*r-.09,_,.38,.43,g,$l),e>5){let s=t-e*r,c=e+.328;i(S*(e-.19),s-.216,_,1.248,.164,g+.23,eu,-S*.195);for(let t=0;t<b;t++){let r=Al(t,S,18);i(S*(e-.19),s-.076+r*.051,a-(t+.5)*x,1.23+r*.079,.172,x+.025,d?h[t%5]:t%3?4609652:3491426,-S*.168,(0,n.cutBlock)(t,!0),0,d?n.finish.roof:n.finish.slate,1)}i(S*c,s-.395,_,.24,.286,g+.21,$l,0,X(2,S));for(let t of[a+.115,o-.115])i(S*(e-.164),s-.161,t,1.392,.391,.35,Ql,-S*.173,X(0,S)),i(S*c,s-.266,t,.316,.482,.449,iu,-S*.173,X(0,0,!0))}for(let n=0;n<b;n++){let o=e-.31;u===`cross`&&S<0&&Math.abs(a-(n+.5)*x)<3.06||i(S*o,t-o*r-.398,a-(n+.5)*x,1.16,.315,.338,$l,C)}}i(0,t+.17,_,.58,.591,g+.61,$l);for(let e=0;e<=b;e+=2)i(0,t+.19,a-e*x,.693,.703,.226,iu);d&&e<4&&u!==`gable`||(i(0,t+.604,a+.232,.993,1.259,.891,au,0,kl.crown),i(0,t+.098,a+.324,.86,.78,.478,tu,0,kl.socket),i(0,t+.088,a+.451,.717,.667,.363,iu,0,kl.socket),s(0,t+.07,a+.655,.171,.168,nu))}function m(e,t,r,o,s){for(let a=0;a<11;a++){let c=(a+.5)*uu/11;i(e+o*Math.cos(c),t+o*Math.sin(c),r,o*.278,a===5?.528:.395,s,a%2?8680823:6642023,c-uu/2,(0,n.cutBlock)(31+a),0,n.finish.stone)}for(let n of lu)for(let i=0;i<3;i++)a(e+n*o,t-.145-i*.283,r,.306,.281,s,9+i)}function h(t,r,a,o,c,l=!1){i(t,r,a,o,.213,.45,Ql,0,X(0,c));for(let e of lu)i(t+e*o*.398,r-.068,a,.12,.326,.487,iu);let u=e().vertexCount;for(let e=0;e<c;e++){let u=Al(e,c,t>0?15:21),d=t+o*((e+.5)/c-.5),f=r+.167+.221*u+.052*Math.sin(7*e);i(d,r+.163,a+.172,.371,.317,.36,4478248,0,n.UNIT.ico,0,n.finish.plain,1);for(let r=0;r<6;r++){let o=Al(e,r,t>0?c:c+1),s=r<2?-.326*o:.066;i(d+.167*Math.sin(4*r),f+s-.095,a+.159+o*.103,.205,.279+.244*o,.139,[4480540,8032549,2835227][r%3],o*2-1,n.UNIT.ico,0,n.finish.plain,1)}for(let t=0;t<5;t++){let r=t*1.257;i(d+.083*Math.sin(r),f+.079*Math.cos(r),a+.29+.042*u,.189,.176,.162,[0xffb2bf,0xe76691,0xffdec2,0xf480ab][e%4],r,n.UNIT.ico,0,n.finish.plain,t<2?1:2)}if(s(d,f,a+.354,.089,.069,0xffda81),l&&e%3==1)for(let t=0;t<4+Math.round(u*3);t++){let o=Math.sin(t*.93+e);i(d+.087*o,r+.172-.106*t,a+.301,.042,.187,.04,4610336,o*.58,n.UNIT.box,0,n.finish.plain,2),i(d+.087*o+.066*(t%2?1:-1),r+.112-.106*t,a+.327,.16,.224,.076,t%2?8230437:4945957,t%2?.88:-.93,n.UNIT.ico,0,n.finish.plain,1)}}l&&pl(e(),u,`flower`,r-.65,.051)}return{casement:d,garden:h,b:i,rod:o,disc:s,strap:c,beam:l,stone:a,windowBay:f,roof:p,arch:m,hangingLamp:u}}var{oak:pu,red:mu,gold:hu,brass:gu,heart:_u}=du,vu=Math.PI;function yu(e,{b:r},i,a,o,s){let c=new n.GeoAcc;(0,n.standard)(c,0,0,0,0,1,mu),r(i,a,o,.09,1.26*s,.09,_u,vu/2,n.UNIT.cyl,0);for(let e of[-1,1])for(let t of[.22,.49,.61])r(i+e*t*s,a,o,.088,.147,.151,hu);let l=e.vertexCount,u=new t.Color;function d(e,t,n){let r=[];return e.forEach((i,a)=>{let o=e[(a+1)%e.length],s=e=>n*(e[0]-t)>=0;if(s(i)&&r.push(i),s(i)!==s(o)){let e=(t-i[0])/(o[0]-i[0]);r.push([t,i[1]+e*(o[1]-i[1]),i[2]+e*(o[2]-i[2])])}}),r}for(let t=n.UNIT.box.getAttribute(`position`).count*3;t<c.pos.length;t+=9){let n=[t,t+3,t+6].map(e=>c.pos.slice(e,e+3)),r=u.fromArray(c.col,t).getHex();for(let t=-5;t<5;t++){let c=d(d(n,t*.107,1),(t+1)*.107,-1).map(([e,t,n])=>[i+s*e,a+s*t,o+s*(n*1.45+.043*Math.sin(16*e)+.018*Math.cos(29*e))]);for(let n=2;n<c.length;n++)Bl(e,c[0],c[n-1],c[n],r,.93+.19*Math.sin(t*1.61))}}pl(e,l,`cloth`,a,.062/s),e instanceof n.Architecture&&e.banner(l,i,a,s)}function bu(e,{b:t,disc:r,rod:i},a=11,o=0xb22038){let s=5.368/a;for(let e of[-1,1]){let a=e*2.61;t(a,3.07,.06,.156,.18,2.07,pu),t(a,2.76,-.04,.139,.156,1.96,_u,0,n.UNIT.box,-.353),t(a,3.05,1.04,.274,.295,.28,gu),r(a,3.06,1.191,.108,.087,hu),i(a,3.04,a+e*.33,3.43,-.66,.138,pu)}t(0,3.04,.91,5.43,.143,.139,_u);let c=e.vertexCount;for(let t=0;t<a;t++){let n=t%2?0xffdfab:o,r=(e,n,r=0)=>{let i=Math.sin(vu*e),o=Math.min(n,1),c=Math.max(0,n-1);return[(t+e-a*.5)*s,3.63-.55*o-.121*Math.sin(vu*o)-.037*i*o-c*(.232+.129*i),-.56+1.61*o+.052*i*o+.034*Math.sin(c*vu)+r]};for(let t=0;t<6;t++){let i=t/6,a=(t+1)/6;for(let[o,s]of[[0,.23],[.23,.58],[.58,.89],[.89,1],[1,1.12],[1.12,1.88],[1.88,2]])Vl(e,r(i,o),r(i,s),r(a,s),r(a,o),ql(s===2?hu:n,(.91+.135*Math.sin(t*.95))*(o>=1?.81:o<.2?.72:1)));Vl(e,r(i,1.797,.005),r(i,1.823,.005),r(a-.048,1.823,.005),r(a-.048,1.797,.005),hu)}}pl(e,c,`cloth`,3.63,.071),e instanceof n.Architecture&&e.banner(c,0,3.63,5)}var{oak:xu,heart:Su,dark:Cu,ink:wu,iron:Tu,steel:Eu,brass:Du,gold:Ou,red:ku}=du,Au=[-1,1],ju=Math.PI;function Mu(e,t){let{b:r,disc:i,rod:a,strap:o}=t;function s(t,o,s){r(t,o+.332,s,1.01,.612,.778,Su),r(t,o+.675,s,1.056,.209,.858,xu,0,X(0,2));for(let e of Au)r(t+e*.383,o+.38,s,.132,.828,.932,Tu,0,X(1,2,!0,!0)),r(t,o+.37+e*.292,s+.391,1.08,.134,.108,xu),a(t+e*.345,o+.133,t,o+.421,s+.411,.099,xu),i(t+e*.383,o+.674,s+.469,.089,.052,Ou);r(t,o+.581,s+.449,.185,.218,.097,Du),(0,n.standard)(e,t,o+.62,s+.48,0,.32,ku)}function c(t,r,a){let o=(e,n)=>[[0,.535],[.408,.37],[.46,.058],[.327,-.272],[0,-.566],[-.327,-.272],[-.46,.058],[-.408,.37]].map(([i,o])=>[t+i*n,r+o*n,a+e]);Hl(e,[o(-.09,.92),o(-.026,1),o(.046,.984)],Tu,{capStart:!0}),Hl(e,[o(.046,.984),o(.101,.925),o(.112,.806)],Ou),Hl(e,[o(.112,.806),o(.12,.65)],ku,{capEnd:!0});for(let[e,t,n]of o(.119,.891))i(e,t,n,.061,.057,Eu);(0,n.standard)(e,t,r+.32,a+.129,0,.46,ku)}function l(t,i,a,o){let s=(e,n)=>Ul(`y`,[t,.043+o*e,i],a*n,a*n,12);Hl(e,[[0,.78],[.092,.853],[.344,.978],[.557,1],[.81,.938],[1,.807]].map(([e,t])=>s(e,t)),(e,t)=>t.x>.44?8933431:Su,{capEnd:!0});for(let[n,r]of[[.075,.858],[.455,1],[.895,.91]])Xl(e,`y`,t,.043+o*n,i,[[-.05,a*r],[-.032,a*r+.026],[.03,a*r+.026],[.049,a*r]],12,Tu);for(let n=0;n<12;n++){let r=n*ju/6,s=(e,n)=>[-.255,-.205,.205,.255].map((s,c)=>{let l=a*n+(c===1||c===2?.027:0);return[t+Math.sin(r+s)*l,.043+o*e,i+Math.cos(r+s)*l]});for(let[t,r,i,a]of[[.117,.417,.877,.997],[.494,.851,1,.927]]){let o=s(t,i),c=s(r,a);for(let t=0;t<3;t++){let r=t===1?n%3?xu:0x996444:Su;Bl(e,o[t],o[t+1],c[t],r),Bl(e,c[t],o[t+1],c[t+1],r)}}}r(t,.055+o,i,1.55*a,.024,1.55*a,Su,0,n.UNIT.cyl)}function u(t,i,s){r(t,1.52,i,.114,1.56,.118,Su);let c=(e,n,r)=>Ul(`y`,[t,e,i],n,r,10);Hl(e,[c(1.29,.191,.149),c(1.562,.239,.193),c(1.809,.333,.238),c(1.986,.248,.195),c(2.02,.159,.149)],s,{capEnd:!0}),r(t,1.815,i+.177,.598,.484,.289,s,0,kl.cuirass,0,n.finish.steel),r(t,1.756,i+.317,.143,.155,.057,Ou,0,kl.socket),r(t,1.527,i,.493,.066,.427,Cu,0,n.UNIT.cyl),o(t,1.528,i+.218,.115,.095,.041);for(let o of Au){Xl(e,`y`,t+o*.354,1.842,i,[[-.033,.227,.28],[.07,.25,.315],[.185,.207,.257],[.257,.093,.141]],8,s),a(t,1.717,t+o*.244,1.901,i+.202,.079,Du);for(let e=0;e<2;e++)r(t+o*(.363+e*.016),1.855-e*.081,i,.397-e*.053,.118,.527-e*.031,e?Tu:Du,o*.29,n.UNIT.cyl);r(t+o*.326,1.699,i,.192,.33,.232,Tu,o*.143,n.UNIT.cyl),r(t+o*.357,1.513,i,.221,.221,.249,s,-o*.172,n.UNIT.ico),r(t+o*.133,1.135,i,.214,.398,.27,Tu,0,n.UNIT.cyl6),r(t+o*.133,.995,i+.049,.233,.152,.373,Cu),a(t,1.63,t+o*.256,1.78,i+.21,.044,Du)}for(let e=0;e<3;e++)r(t,1.26+e*.113,i,.565-e*.035,.148,.46,e?Tu:Du,0,n.UNIT.cyl);Hl(e,[c(2.046,.187,.179),c(2.331,.222,.206),c(2.437,.156,.156),c(2.5,.048,.049)],s,{capEnd:!0}),r(t,2.331,i,.466,.04,.439,Du,0,n.UNIT.cyl),r(t,2.227,i+.185,.347,.09,.075,wu),r(t,2.222,i+.172,.423,.326,.159,s,0,kl.visor,0,n.finish.steel),r(t,2.191,i+.259,.058,.201,.052,Du,0,kl.blade)}return{crate:s,shield:c,barrel:l,armor:u}}var Nu=new Map;function Pu(e,n,r=1){let i=Nu.get(e);if(i)return i;let a=[],o=n.map(([e,t,n,i,a])=>[[t-i,n],[-t+i,n],[-t,n-i],[-t,-n+i],[-t+i,-n],[t-i,-n],[t,-n+i],[t,n-i]].map(([t,n])=>r===1?[t+a,e,-n]:r===2?[t+a,n,e]:[e,t+a,n]));for(let e=1;e<o.length;e++)for(let t=0;t<8;t++){let n=o[e-1],r=o[e],i=(t+1)%8;a.push(...n[t],...n[i],...r[t],...r[t],...n[i],...r[i])}let s=o[0],c=o[o.length-1];for(let e=1;e<7;e++)a.push(...s[0],...s[e+1],...s[e],...c[0],...c[e],...c[e+1]);let l=new t.BufferGeometry;return l.setAttribute(`position`,new t.Float32BufferAttribute(a,3)),l.computeVertexNormals(),Nu.set(e,l),l}var Fu=[[.462,.493,.061,0],[.476,.489,.134,-.043],[.451,.5,.073,.203],[.36,.489,.19,.08],[.471,.41,.178,-.065],[.37,.5,.13,.126]];function Iu(e,t=1){let[n,r,i,a]=Fu[e],o=[[-.5,.337,n,.11,0],[.394,.491,r,i,0],[.5,.327,r-.041,i,a]];if(t<0){o.reverse();for(let e of o)e[0]*=-1}return Pu(`tile`+e+`:`+t,o,e===3?2:0)}var Lu=()=>Pu(`tenon`,[[-.5,.48,.49,.084,0],[-.349,.5,.5,.07,0],[-.31,.434,.443,.058,0],[.29,.462,.46,.072,-.012],[.39,.5,.5,.074,0],[.5,.466,.462,.09,0]]),Ru=()=>Pu(`shoe`,[[-.5,.444,.433,.09,0],[-.359,.5,.5,.11,0],[.406,.5,.5,.116,0],[.5,.4,.422,.073,0]],2),{heart:zu,iron:Bu,brass:Vu,gold:Hu,oak:Uu}=du;function Wu(e,t){let{b:r,disc:i,rod:a}=t,o=Mu(e,t);function s(t,i,a,o,s,c,l){let u=Math.abs(l)%4,d=Pu(`pier`+u,[[-.5,.427,.444,.097,0],[-.34,.495,.49,.063+.018*u,-.009],[.32,.48,.501,.131-.022*u,.011],[.5,.409,.421,.078,.029-u*.021]]),f=e.vertexCount;r(t,i,a,o,s*.975,c,[9668253,0xb29c99,7563651,0xa997a4][u],(u-1.47)*.023,d,0,n.finish.stone);for(let t=3*f;t<e.pos.length;t+=3){let n=e.nor[t+1],r=n<-.16?.245:n>.24?1.31:.746+.54*(e.pos[t+1]-i)/s;if(n>.24){let r=n<.98?.081:.026;e.col[t]+=r,e.col[t+1]+=r*.78,e.col[t+2]+=r*.49}e.col[t]*=r,e.col[t+1]*=r,e.col[t+2]*=r*1.097}}function c(){t.hangingLamp(0,0,0),Xl(e,`y`,0,0,0,[[.235,.26],[.27,.252],[.349,.109],[.382,.081]],6,zu),Xl(e,`y`,0,0,0,[[-.36,.026],[-.289,.126],[-.254,.226]],6,Vu);for(let e of[-1,1])a(e*.114,.192,-e*.114,-.19,.176,.019,Vu);i(0,0,.19,.065,.042,Hu)}function l(t,n,a,s){o.barrel(t,n,a,s);for(let[e,o]of[[.455,1],[.895,.91]])r(t,.043+e*s,n+a*o,.177,.179,.081,Vu,0,Ru()),i(t,.043+e*s,n+a*o+.058,.079,.064,Bu);Xl(e,`y`,t,s+.052,n,[[-.026,a*.796],[.023,a*.829],[.048,a*.72]],12,Uu),i(t+.18,s*.718,n+a*.921,.107,.099,zu)}function u(e,t,a,o,s,c=!1){r(e,t,a,o,.251,.48,zu,0,X(0,3)),r(e,t+.098,a+.211,o+.058,.057,.123,Vu);let l=Pu(`blade`,[[-.5,.017,.019,.01,0],[.091,.494,.44,.156,.014],[.5,.143,.17,.076,-.042]]);for(let c=0;c<s;c++){let u=e+o*((c+.5)/s-.5),d=t+[.313,.421,.36,.457,.302][c];for(let e=0;e<4;e++)r(u+.097*(e-1.5),d-.134,a+.26,.213,.41,.123,[3428640,7901479,2180127,5733157][e],e*1.74,l,0,n.finish.leaf);for(let e=0;e<2;e++){let t=u+.103*e,o=d-.112*e,s=a+.35+.044*e;for(let i=0;i<5;i++){let a=1.257*i+c;r(t-.078*Math.sin(a),o+.078*Math.cos(a),s,.114,.164,.086,[0xff90a8,0xffdbb1,0xe94b85][(c+e)%3],a,n.UNIT.ico,.39,n.finish.plain)}i(t,o,s+.056,.076,.061,Hu)}}if(c)for(let i=0;i<7;i++){let o=e+Math.sign(e)*(.49+.093*Math.sin(.91*i));r(o,t-.121*i,a+.37,.192,.324,.124,i%2?4155179:7967528,Math.PI+.72*(i%2?1:-1),l,0,n.finish.leaf)}}function d(){bu(e,{...t,b:(...e)=>{e[3]>5&&(e[1]-=.137,e[2]-=.128),r(...e)}},11,0x9b142b)}return{stone:s,lantern:c,barrel:l,garden:u,valance:d}}var{heart:Gu,iron:Ku,brass:qu,gold:Ju}=du,Yu=[6427949,7674678,4461100,7410481,8658738],Xu=e=>7.953-1.012*e+.059*e*e+.228*Math.max(0,e-4.86)**2,Zu=-2.82;function Qu(e){return .907+.29*Math.min(1,Math.max(0,1-e/Zu))}function $u(e){let n=Qu(e?-1.204/(1-.691/Zu):-9.29),r=new t.Shape,i=5.11;r.moveTo(-.5,-.5),r.lineTo(.5,-.5);let a=Math.ceil(i/n/.74);for(let e=a;e>=-a;e--){let t=Math.min(Math.abs(e)*.74,i/n);r.lineTo(Math.sign(e)*t*n/(2*i),(Xu(t)-4.02)/4-.5)}return r.closePath(),new t.ExtrudeGeometry(r,{depth:1,bevelEnabled:!1}).translate(0,0,-.5)}function ed({b:e,disc:t,rod:r},i){let a=.084,o=-10.073;for(let s of[-1,1]){for(let r=0;r<8;r++){let c=r*.74,l=c+.37,u=(Xu(c)+Xu(c+.74))/2,d=s*Math.atan2(Xu(c+.74)-Xu(c),.74),f=.74/Math.cos(d);for(let[t,i]of[[-10.111,-2.802],[-2.8379999999999996,.125]])e(s*l,u,(t+i)/2,f+.052,.355,i-t,3543334,d,n.UNIT.box,0,n.finish.roof,0),e(s*l,u+.152,(t+i)/2,f+.073,.142,i-t,Yu[r%5],d+s*.079,n.UNIT.box,0,n.finish.roof,0);for(let t=0;t<11+r%2;t++){let i=Al(r+9,s*t,56),o=Math.max(0,t-r%2*.5),c=Math.min(11,t+1-r%2*.5);e(l*s,u+.322+.039*i,a-(o+c)*.462,f+.239,.274+.047*i,(c-o)*.924-.041,Yu[Math.floor(i*4.99)],d+s*(.084+i*.039),Iu(r===7?2:t===0?4:(r+t)%2,s),.03*(i-.5),n.finish.roof,1)}for(let t of[a,o])e(l*s,u-.122,t,f+.054,.624,.598,4531750,d,X(0,r,!1,t===o),0,n.finish.timber,0),e(l*s,u-.264,t+.271,f+.05,.236,.245,Gu,d,n.UNIT.box,0,n.finish.timber,0),e(l*s,u+.296,t+.103,f+.193,.365,.871,Yu[(r+2)%5],d+.071*s,Iu(r===7?2:5,s),0,n.finish.roof,0),i?i(l*s,u+.401,t+.55,f-.049,d+.071*s):e(l*s,u+.401,t+.55,f-.049,.052,.064,0xd95c56,d+.071*s,n.UNIT.box,0,n.finish.roof,1);(r===3||r===7)&&(e(s*l,u-.023,.441,.714,.907,.858,qu,d,Ru(),0,n.finish.brass,0),t(l*s,u,.931,.218,.128,Ku))}e(5.41*s,3.756,-5,.355,.392,10.182,Gu);for(let t=0;t<10;t++)e(5.232*s,3.846,-.375-t*1.019,1.053,.253,.224,Gu,-.32*s);r(0,7.521,2.421*s,5.456,-.694,.256,Gu),r(2.39*s,5.268,5.298*s,3.866,-.694,.274,Gu)}for(let t=0;t<12;t++)e(0,8.169,.07-t*.874,.769,.527,1.064,t%3?7675703:qu,0,Iu(3),.112,t%3?n.finish.roof:n.finish.brass,0);e(0,8.118,.433,.858,.876,.839,Ju,0,kl.crown,0,n.finish.brass,0),e(0,7.82,.554,.661,.724,.512,qu,0,kl.socket)}function td({b:e}){for(let t of[-1,1]){e(1.396*t,-.664,0,3.182,.369,9.287,4727601,-.44*t,n.UNIT.box,0,n.finish.roof,0);for(let r=0;r<4;r++)for(let i=0;i<10;i++)e((r+.51)*.706*t,.147-.33*r,4.221-i*.938,1.008,.286,.902,Yu[(i+r)%5],-.342*t,Iu(r===3?2:i===0?4:(i+r)%2,t),0,n.finish.roof,1);e(2.809*t,-1.436,0,.403,.389,9.608,Gu);for(let r of[-1,1])e(1.394*t,-.65,r*4.711,3.279,.412,.345,7741234,-.44*t,X(0,3),0,n.finish.roof,0),e(2.735*t,-1.281,r*4.712,.417,.501,.459,qu,-.44*t,kl.socket)}e(0,.193,0,.549,.432,9.756,qu);for(let t of[-1,1])e(0,.273,4.593*t,.617,.566,.377,qu,0,Ru(),0,n.finish.brass,0),e(0,.597,4.593*t,.41,.243,.361,Ju,0,kl.socket,0,n.finish.brass,0)}var nd=Math.PI/2,rd=-nd,id=-8,ad=9,od={lodge:5.29,stalls:3.962,board:2.53,tent:6.9};function sd(e,t,n,r,i,a,o){return{id:e,name:t,x:n,z:r,yaw:i,host:a,line:o}}var cd=[sd(`command`,`Grand War Table`,0,-26,0,`Marshal Rowan`,`The valley is quiet. Choose where we march next.`),sd(`armory`,`Armory`,-17,id,nd,`Burr the smith`,`Choose a kit, browse the arsenal or try your primary at the range.`),sd(`training`,`Training Grounds`,-42,-7,0,`Captain Briar`,`Every round here is practice. Your supplies are safe.`),sd(`barracks`,`Barracks`,-17,ad,nd,`Sergeant Hazel`,`Eight companions. Who will lead you into the field?`),sd(`tailor`,`Tailor`,-13,19,nd,`Needle`,`I have colours for every season.`),sd(`motor`,`Motor Pool`,43,-7,rd,`Cog`,`The course is yours. Bring it back in one piece.`),sd(`tavern`,`The Copper Acorn`,17,ad,rd,`Pip`,`Cards on the felt, paws off the chandelier. That goes double for the pianist.`),sd(`hall`,`Hall of Champions`,17,id,rd,`Archivist Elm`,`Every medal in this hall has a story.`),sd(`market`,`Quartermaster`,13,19,rd,`Fern`,`Check your stores before you set out.`),sd(`board`,`Mission Board`,6,6,0,`Duty officer`,`Choose a task to carry with you.`),sd(`infirmary`,`Infirmary`,-14,-19,0,`Sage`,`Meet your fellow medics and learn field care.`),sd(`workshop`,`Engineers’ Yard`,14,-21,0,`Ash`,`We keep the roads open. Try a workshop lesson.`),sd(`fire`,`Hearth Plaza`,-8,2,0,`Campfire`,`Gather round the embers.`),sd(`gate`,`Crown Gate`,4,24,Math.PI,`Lieutenant Reed`,`Welcome to the Golden Crown. Let me show you around.`),sd(`lodge`,`Huntsmaster’s Lodge`,19,-18,rd,`Warden Lark`,`Bring back a specimen from each hunt. I’ll put the first of each kind on display.`),sd(`mechs`,`Mech Foundry`,39,-15,0,`Master Copper`,`We fit the joints on the hoist, then run each frame across the brass plates.`),sd(`gym`,`Gilded Gains Gym`,-43,11,nd,`Terry`,`Anaflow runs the class. I count the reps and catch the occasional sequin.`)],ld=e=>cd.find(t=>t.id===e),{oak:ud,heart:dd,dark:fd,brass:pd,gold:md,iron:hd,steel:gd,red:_d}=du,vd=[-1,1],yd=Math.PI,bd=5254439,xd=0xd8ae73;function Sd(e,r){let{b:i,disc:a,rod:o}=r;function s(t,n,r,i,a,o,s=1){let c=Array.from({length:12},(e,o)=>{let c=o*yd/6;return Ul(`x`,[0,0,0],a,a,5).map(([,e,a])=>[t+Math.sin(c)*(i+e),n+Math.cos(c)*(i+e)*s,r+a])});Hl(e,[...c,c[0]],o)}function c(r,o,c,l=!1){let u=o+.058;i(r,u,c,1.25,.112,.763,fd);for(let n of vd){i(r+n*.558,o+.285,c,.107,.491,.742,dd);for(let e=0;e<3;e++)i(r,o+.151+e*.147,c+n*.345,1.208,.142,.086,e===1?dd:ud);for(let e of vd){i(r+e*.539,o+.285,c+n*.359,.164,.526,.119,pd,0,X(1,e,!0,!0));for(let t of[.143,.437])a(r+e*.54,o+t,c+n*.423,.055,.039,hd)}i(r,o+.501,c+n*.368,1.297,.086,.107,hd),i(r+n*.396,o+.515,c-.423,.196,.093,.115,pd);let l=e.vertexCount;s(0,0,0,.131,.026,pd,.598),Wl(e,l,new t.Matrix4().makeRotationY(n*yd/2).setPosition(r+n*.633,o+.262,c))}let d=e.vertexCount,f=(e,t)=>Array.from({length:9},(n,r)=>{let i=r*yd/8;return[e,.229*t*Math.sin(i),.396+.404*t*Math.cos(i)]});Hl(e,[f(-.629,.907),f(-.561,1),f(.561,1),f(.629,.907)],8470318,{capStart:!0,capEnd:!0});for(let t of vd)for(let n of[.328,.561])Hl(e,[f(t*n-.053,1.036),f(t*n+.053,1.036)],n>.5?md:hd);if(i(0,.022,.783,1.277,.068,.075,pd),Wl(e,d,new t.Matrix4().makeRotationX(l?-1.203:0).setPosition(r,o+.523,c-.396)),i(r,o+.385,c+.431,.237,.231,.063,pd,0,X(1,0,!0,!0)),a(r,o+.398,c+.481,.126,.057,hd),i(r,o+.362,c+.511,.035,.068,.015,fd),(0,n.standard)(e,r-.314,o+.45,c+.416,0,.21,_d),l)for(let e=-1;e<=1;e++)i(r+e*.306,o+.42,c,.292,.221,.537,e?3493217:_d,0,(0,n.cutBlock)(4+e),0,n.finish.cloth)}function l(t,r,o){let s=e.vertexCount;Hl(e,[[0,.178],[.082,.258],[.243,.279],[.419,.204],[.492,.069],[.577,.145]].map(([e,n],i)=>Ul(`y`,[t+.032*Math.sin(i*1.5),r+e,o],n,n*.822,9,{rot:.117*i})),xd,{capStart:!0,capEnd:!0}),e instanceof n.Architecture&&e.weave(s,t,r),i(t-.013,r+.491,o,.207,.059,.191,bd,.086,n.UNIT.cyl),a(t+.03,r+.458,o+.106,.071,.081,pd)}function u(t,r,a,o){Xl(e,`x`,t,r+.159,a,[[-.421,.129],[-.358,.173],[-.173,.152],[0,.176],[.192,.154],[.357,.17],[.428,.12]],10,o);for(let e of vd)i(t+e*.218,r+.16,a,.331,.073,.323,bd,yd/2,n.UNIT.cyl),i(t+e*.218,r+.161,a+.167,.072,.074,.028,pd)}function d(e,t,r){i(e,t+.321,r,.648,.613,.391,4674883,0,(0,n.cutBlock)(7),0,n.finish.cloth),i(e,t+.481,r+.175,.609,.23,.119,bd,0,(0,n.cutBlock)(6));for(let a of vd)i(e+a*.153,t+.209,r+.216,.259,.246,.164,8933945,0,(0,n.cutBlock)(9),0,n.finish.leather),i(e+a*.161,t+.394,r+.263,.062,.353,.046,bd),i(e+a*.161,t+.354,r+.297,.094,.059,.032,pd),i(e+a*.339,t+.24,r,.137,.328,.261,bd,0,(0,n.cutBlock)(5));u(e,t+.609,r,7484483)}function f(e,t,n){for(let r=0;r<4;r++)s(e+r*.023,t+.014*Math.sin(r),n+.019*r,.152+.011*r,.022,r%2?0xce873e:0xe1a353,1.52);i(e,t+.238,n+.035,.109,.182,.147,bd),o(e+.128,t+.172,e+.227,t-.283,n+.042,.037,xd)}function p(t,r,a){Xl(e,`y`,t,r,a,[[0,.093],[.04,.147],[.201,.162],[.274,.072],[.337,.057]],9,4485486),i(t,r+.154,a,.331,.062,.331,bd,0,n.UNIT.cyl),i(t,r+.355,a,.143,.075,.143,pd,0,n.UNIT.cyl)}function m(e,t,n){for(let r of vd){i(e+r*.171,t+.042,n,.353,.049,.448,bd,r*.147),i(e+r*.171,t+.077,n,.324,.047,.417,0xffdda1,r*.147);for(let a=0;a<5;a++)i(e+r*.167,t+.106,n+.061*a-.129,a===4?.117:.233,.012,.013,dd,r*.147)}i(e,t+.104,n+.118,.027,.021,.311,_d)}function h(e,t,r){for(let a=0;a<3;a++){let o=t+.079+(a===2?.134:0),s=r+(a===2?0:a*.169-.084);i(e,o,s,.161,.704,.161,0xffdda1,yd/2,n.UNIT.cyl),i(e-.075,o,s,.17,.056,.17,_d,yd/2,n.UNIT.cyl);for(let t of vd)i(e+t*.353,o,s,.085,.01,.085,9524520,yd/2,n.UNIT.cyl)}}function g(e,t,n){let r=n?3.18:3.434;i(e,.479,t,r,.834,1.075,dd);for(let n=0;n<9;n++)i(e+(n-4)*r/9,.463,t+.549,r/9-.009,.694,.093,n%2?ud:7423286);for(let s of vd){i(e,.471+s*.352,t+.606,r+.074,.133,.124,dd,0,X(0,s));for(let o of vd){let c=e+o*(r/2-.063);i(c,.452,t+s*.531,.192,.961,.224,ud,0,X(1,o));for(let e of[.101,.853])i(c,e,t+s*.546,.258,.171,.259,n?pd:hd,0,X(1,0,!0,!0)),a(c,e,t+s*.695,.081,.068,md)}if(n)o(e+s*.256,.167,e+s*1.422,.784,t+.648,.128,ud);else for(let n of[.319,.627]){let r=e+s*.743;i(r,n,t+.612,1.211,.257,.059,fd),i(r,n,t+.654,1.136,.217,.041,ud),a(r,n,t+.701,.09,.056,pd)}}for(let n=-1;n<=1;n++)i(e,.941,t+n*.426,r+.112,.14,.434,ud,0,X(0,n));i(e,.866,t+.658,r,.111,.088,n?pd:hd);for(let n of vd)i(e+n*1.097,.862,t+.711,.079,.094,.031,gd)}return{chest:c,sack:l,bedroll:u,pack:d,rope:f,flask:p,ledger:m,scrolls:h,counter:g}}var{oak:Cd,heart:wd,brass:Td,gold:Ed,iron:Dd,dark:Od,lit:kd}=du,Ad=[-1,1],jd=0xc5642d,Md=3304544,Nd=Math.PI,Pd={cards:{id:`ironwild.social.cards.v1`,felt:1206113},dice:{id:`ironwild.social.dice.v1`,felt:9577536},upright:{id:`ironwild.social.upright.v1`,width:2.02,depth:.55,height:1.74}};function Fd(e,t){let{b:r,rod:i,disc:a}=t;function o(t,n,r,i,a,o=1){let s=Array.from({length:12},(e,a)=>{let s=a*Nd/6;return Ul(`x`,[0,0,0],i*.17,i*.17,5).map(([,e,a])=>[t+(i+e)*Math.cos(s),n+(i+e)*o*Math.sin(s),r+a])});Hl(e,[...s,s[0]],a)}function s(t){for(let n of[!0,!1]){let r=(e,r,i)=>[t*(.305+e*(n?.737:1.014)-r*(n?.86:.55)),-.583+e*(n?.912:.537)+r*(n?.563:1),i+(n?-.084:0)+.118*Math.sin(e*Nd)];if(Hl(e,[0,.091,.19,.253,.303,.414,.488,.544,.663,.736,.789,.88,.937,1].map((e,t)=>{let i=[.009,.148,.157,.058,.265,.284,.067,.271,.279,.065,.178,.165,.118,.006][t]*(n?.73:1);return[r(e,-i,.016),r(e,0,.111),r(e,i,.022),r(e,0,-.055)]}),(e,t)=>t.y>.25?0xc8af36:t.z>.19?n?3232794:7962391:2111513,{capStart:!0,capEnd:!0}),!n){i(t*.34,-.562,t*1.231,-.087,.172,.034,4799258);for(let e of[.27,.531,.739])for(let t of Ad){let[n,a]=r(e,0,0),[o,s]=r(e+.113,t*.135,0);i(n,a,o,s,.154,.023,6047771)}}}}function c(){let t=(t,n,r=16)=>{let i=e.pos.length;Xl(e,`y`,0,0,0,t,r,n);for(let t=i;t<e.pos.length;t+=3){let n=Math.hypot(e.pos[t],e.pos[t+2])||1,r=e.pos[t]/n,i=e.pos[t+1],a=e.pos[t+2]/n,o=Math.max(0,a*.93-r*.366)**28,s=Math.abs(r)**6,c=(.336+.41*a+.226*r)*(i<.14?.435+Math.min(.73,1.62*(.14-i)):1);e.col[t]=e.col[t]*c+.935*o+.307*s,e.col[t+1]=e.col[t+1]*c+.388*o+.134*s,e.col[t+2]=e.col[t+2]*c+.131*o+.098*s}};t([[-.739,.006],[-.632,.089],[-.536,.223],[-.391,.358],[-.189,.441],[.011,.467],[.139,.446]],0xef7728),t([[-.632,.094],[-.538,.231],[-.498,.265]],0xffae46),t([[.047,.479],[.106,.564],[.16,.571],[.198,.546]],5842207),t([[.103,.571],[.124,.584],[.149,.576]],0xf2a243),t([[.151,.561],[.253,.542],[.446,.438],[.581,.237],[.633,.085]],5841946);for(let t=0;t<2;t++){let n=t?8:10;for(let r=0;r<n;r++){let i=(r+t*.5)*2*Nd/n,a=(e,t,n)=>[e*Math.cos(i)+n*Math.sin(i),t,n*Math.cos(i)-e*Math.sin(i)],o=(e,t,n)=>[a(-e,t,n),a(0,t+.007,n+.052),a(e,t,n),a(0,t,n-.064)],s=t?[o(.013,.331,.58),o(.192,.506,.441),o(.092,.599,.215),o(.016,.639,.064)]:[o(.012,.159,.611),o(.166,.321,.562),o(.116,.421,.456),o(.015,.508,.354)],c=s[0];s.splice(1,0,c.map(([e,t,n],r)=>[e*1.036,t+.031,n*1.036])),Hl(e,s,(e,t)=>t.y<-.21?3806241:e.y<c[0][1]+.037?0xffc45b:t.x<-.37?0xe99839:t.z>.71?0xc95623:8794138,{capEnd:!0,capStart:!0})}}t([[.576,.162],[.628,.139],[.656,.099]],Md,9),Hl(e,[[0,.596,.098],[.131,.711,.096],[.146,.826,.091],[.063,.944,.11],[-.061,.984,.097],[-.154,.917,.066],[-.152,.857,.037]].map(([e,t,n])=>Ul(`y`,[e,t,.045],n,n,8)),(e,t)=>t.x<-.26?0xffad53:0x9f4423,{capEnd:!0})}function l(t,i,a,s=!1){Xl(e,`y`,t,i,a,s?[[0,.086],[.043,.106],[.134,.118],[.221,.094]]:[[0,.121],[.032,.128],[.174,.093],[.221,.104]],9,s?Cd:jd);for(let e of[.039,.199])r(t,i+e,a,s?.222:e<.1?.263:.21,.028,s?.222:e<.1?.263:.21,s?Dd:Ed,0,n.UNIT.cyl);o(t+.119,i+.117,a,s?.062:.076,s?wd:Td,s?1.27:1.05),r(t,i+.219,a,.182,.021,.182,0xffde96,0,n.UNIT.cyl)}function u(t,i,a,s,c=!1){let l=c?.145:.079;Xl(e,`y`,t,i,a,[[0,l*.78],[.046,l],[.228,l],[.31,.041],[.401,.043],[.41,.059],[.444,.058]],8,s),r(t,i+.455,a,.078,.046,.078,Cd,0,n.UNIT.cyl),r(t,i+.132,a,2.026*l,.071,2.026*l,c?Td:0xe4be75,0,n.UNIT.cyl),c&&o(t+.131,i+.215,a,.073,s,1.57)}function d(t,i,a,s){if(s===Td){Xl(e,`y`,t,i,a,[[0,.302,.174],[.028,.351,.207],[.068,.367,.22],[.073,.345,.203],[.038,.311,.181]],12,s);for(let e of Ad)o(t+e*.342,i+.091,a,.059,s,.76);for(let e of Ad)r(t+.112*e,i+.112,a,.198,.135,.157,e>0?0xa74325:0xe29b43,.21*e,n.UNIT.ico)}else{Xl(e,`y`,t,i,a,[[0,.202],[.034,.261],[.074,.291],[.085,.267],[.053,.233]],12,s);for(let e of Ad)r(t+.089*e,i+.105,a,.163,.119,.279,e>0?0xd68232:0xb32f34,.29*e,n.UNIT.ico)}}function f(t,i,a,s=!1){Xl(e,`y`,t,i,a,[[0,.235],[.084,.26],[.29,.303]],10,Cd);for(let e of[.08,.263])r(t,i+e,a,.521+e*.42,.041,.521+e*.42,wd,0,n.UNIT.cyl);for(let e=0;e<6;e++){let o=e*Nd/3;r(t+.151*Math.sin(o),i+(s?.43:.307),a+.149*Math.cos(o),.16,s?.589:.157,.159,s?8734759:e%2?0xa52437:0xdd9330,.31*Math.sin(o),s?n.UNIT.cyl6:n.UNIT.ico,.25*Math.cos(o))}s||o(t,i+.288,a,.264,wd)}function p(t,i,a){let s=e.vertexCount;Xl(e,`y`,t,i,a,[[0,.137],[.073,.209],[.179,.224],[.268,.17],[.295,.211]],10,Dd),e instanceof n.Architecture&&e.paint(s,10,(e,n)=>[(e-t)/.45,(n-i-.15)/.3]);for(let e of Ad)o(t+e*.219,i+.203,a,.059,Td);r(t,i+.303,a,.379,.024,.379,jd,0,n.UNIT.cyl)}function m(t,i,a){Xl(e,`y`,t,i,a,[[0,.112],[.036,.124],[.074,.044],[.155,.041],[.18,.083]],8,Td),r(t,i+.24,a,.091,.149,.091,0xffdf99,0,n.UNIT.cyl),r(t,i+.374,a,.068,.144,.077,kd,.09,n.UNIT.ico)}function h(e,t,a){i(e,t,e+.281,t,a,.031,Cd),r(e+.321,t,a,.123,.045,.082,Cd,0,n.UNIT.ico)}function g(e=!1){if(e){for(let e of Ad){r(e*1.068,.396,0,.18,.681,.864,wd),r(0,.475,.983*e,2.563,.134,.439,Cd);for(let t of Ad)r(e*.963,.224,.983*t,.183,.392,.31,wd)}r(0,.79,0,2.764,.115,1.105,Cd)}else{for(let e of Ad){r(e*1.29,.773,0,.128,.163,1.136,wd,0,X(2,4,!0,!0)),r(e*1.091,.379,0,.137,.456,.854,Cd,0,X(1,6));for(let t of Ad)r(e*1.111,.637,t*.468,.121,.213,.117,Td)}for(let e of Ad){for(let t of Ad)r(.984*e,.391,.367*t,.164,.716,.163,wd,-e*.076,X(1,4)),r(.963*e,.224,.983*t,.183,.392,.31,wd,0,X(1,1)),r(.963*e,.074,.983*t,.221,.089,.336,Dd);r(0,.475,.983*e,2.563,.134,.439,Cd,0,X(0,2)),r(0,.617,.43*e,2.53,.199,.139,wd);for(let t of Ad)a(t*1.032,.637,e*.517,.086,.043,Td)}for(let e=-1;e<=1;e++)r(0,.79,e*.37,2.764,.115,.365,Cd,0,X(0,e+4));r(0,.281,0,2.019,.131,.145,wd)}}function _(e,t,i,a,o,s){r(e,t,i,a,o,a,s,0,n.UNIT.cyl)}function v(e){let t=e===`cards`;if(r(0,.857,0,1.56,.018,.95,Td),r(0,.87,0,1.514,.012,.908,Pd[e].felt,0,n.UNIT.box,0,n.finish.cloth),t){r(0,.878,0,.014,.004,.89,Td);for(let e of[-1,1]){for(let t=0;t<(e===1?5:2);t++){let i=e*(.14+t*.12);r(i,.882,0,.106,.009,.168,0xffeac1),r(i,.889,0,.04,.005,.04,t%2?Dd:0xb21c34,0,n.UNIT.box,0)}for(let t=0;t<4;t++)_(e*.46,.89+t*.022,.259,.081,.021,t%2?Td:Dd)}}else for(let e of[-1,1]){let t=e*.24;r(t,.95,0,.144,.144,.144,0xffe5b4);for(let e of[-1,1])for(let n of[-1,1])_(t+e*.039,1.024,n*.039,.023,.006,Dd);e>0&&_(t,1.024,0,.023,.006,Dd)}}return{gameMat:v,acorn:c,leaf:s,hoop:o,mug:l,bottle:u,dish:d,pot:p,basket:f,candle:m,spoon:h,table:g}}var{oak:Id,heart:Z,iron:Ld,brass:Q,gold:Rd,red:zd,dark:Bd,lit:Vd}=du,$=[-1,1],Hd=Math.PI;return e.buildAcorn=function(e,r){let i=ld(`tavern`),a=e.frame(i.x,i.z,i.yaw),o=-od.lodge,s=4.95,c=3.817,l=-1.228,u=1.19,d=3.087,f=-6.957,p=e=>({x:e*2.813,z:e<0?-4.009:-3.745});e.paths.push([...a.w(0,o),4.54,5.220000000000001],[...a.w(0,1.5),2.91,5.325]);let m=(t,r,o,s,c,l,u=n.MAT_STONE)=>e.col.addBox(...a.w(t,o),s/2,l/2,i.yaw,a.y0+r,a.y0+r+c,u);m(0,0,o-4,s*2,4.15,.26),m(0,4.14,o,11.16,3.86,9.856,n.MAT_WOOD);let{depth:h,height:g,width:_}=Pd.upright;m(4.54,0,-1.43,h,g,_,n.MAT_WOOD),m(3.54,0,-1.43,.5,.61,.95,n.MAT_WOOD),m(d,0,f,2.216,2.233,1.628),m(d,2.233,f,1.247,7.22,1.253),m(l,.06,-6.928,3.738*u,.996,.77,n.MAT_WOOD);for(let t of $){m(t*c,0,.917,.799,3.66,.798,n.MAT_WOOD),m(t*4.719,0,.022,.744,4.11,1.368),m(t*s,0,-.871,.27,4.14,.508,n.MAT_WOOD),e.col.addCyl(...a.w(t*4.64,1.27),.445,a.y0,a.y0+1.142,n.MAT_WOOD),m(t*s,0,o,.27,4.15,8),m(t*4.439,0,-1.22,1.138,4.15,.29);let r=p(t),[i,l]=a.w(r.x,r.z);e.col.addBox(i,l,1.2845,.435,0,a.y0,a.y0+.73,n.MAT_WOOD);for(let t of $)e.col.addBox(i,l+t*.983,1.28,.2105,0,a.y0+.412,a.y0+.515,n.MAT_WOOD)}e.col.addCyl(...a.w(-4.218,-7.807),.481,a.y0,a.y0+1.287,n.MAT_WOOD),m(4.4,0,3.04,1.74,.573,.517,n.MAT_WOOD);let[v,y]=a.w(d,f);if(e.world.smokers.push({x:v,y:a.y0+9.614,z:y,kind:`chimney`}),!n.GeoAcc.geometryEnabled)return;let b=e.miniature?e.acc(i.x,i.z):new AcornSix.AcornHall(!0),x=b.vertexCount,S=[],C=(e,t)=>{b instanceof n.Architecture&&b.tierSince(e,t)},w=fu(()=>b),{b:T,rod:E,disc:D,beam:O,casement:ee,hangingLamp:k,arch:te}=w,{stone:ne,barrel:re,garden:ie,valance:ae,lantern:oe}=Wu(b,w),{crate:se,shield:ce}=Mu(b,w),{chest:le,sack:A}=Sd(b,w),{acorn:j,leaf:ue,hoop:de,mug:fe,bottle:pe,dish:M,pot:me,basket:he,candle:ge,spoon:_e,table:ve,gameMat:ye}=Fd(b,w);function N(e,n,r,i,a=0,o=1,s=o,c=o){Wl(b,e,new t.Matrix4().makeRotationY(a).scale(new t.Vector3(o,s,c)).setPosition(n,r,i))}function P(e,t,n,r){let i=b.vertexCount;j(),N(i,e,t,n,0,r)}function be(t,n,r,i=!1){let[o,s]=a.w(t,r);e.world.pendants.push({x:o,y:a.y0+n,z:s,fire:i})}let xe=(e,t,r,i,a,o)=>T(e,t,r,i,a,o,0xd59c71,0,n.UNIT.box,0,n.finish.plaster);r(a,`The Copper Acorn`,0,4.085,.853,5.462);for(let e=-9;e<=9;e++)T(0,.017,o+e*.434,10.01,.083,.428,e%2?Id:6635574);xe(0,2.07,o-4,10.02,4.14,.26);for(let e of[-.513,o-4]){T(0,6.02,e,10.22,4,.315,0xc8875f,0,$u(e>-1),0,n.finish.plaster,0),T(0,4.119,e,e>-1?12.49:10.27,.674,.951,Z);for(let t of $)e>-1&&E(t*5.272,4.098,0,7.743,e+.194,.191,Z),O(t*1.42,5.394,e,.334,2.773,.578),E(t*1.392,6.257,t*3.477,4.139,e,.237,Z)}let Se=b.vertexCount,Ce=typeof navigator<`u`&&navigator.maxTouchPoints>0,we=[];ed(w,e.miniature||Ce?void 0:(e,n,r,o,s)=>{let c=Math.min(1,Math.max(0,1-r/Zu)),l=Qu(r),[u,d]=a.w(e*l,r+c*.691);we.push(new t.Matrix4().makeRotationY(i.yaw).scale(new t.Vector3(l,1,1)).multiply(new t.Matrix4().makeRotationZ(s)).scale(new t.Vector3(o,.052,.064)).setPosition(u,a.y0+n,d))});for(let e=3*Se;e<b.pos.length;e+=3){let t=b.pos[e+2],n=Math.max(0,Math.min(1,1-t/Zu)),r=b.pos[e],i=Qu(t);b.pos[e]*=i,b.pos[e+2]+=n*.691;let a=b.nor[e]/i,o=b.nor[e+1],s=n>0&&n<1?(b.nor[e+2]-a*r*.29/-Zu)/(1-.691/Zu):b.nor[e+2],c=Math.hypot(a,o,s)||1;b.nor[e]=a/c,b.nor[e+1]=o/c,b.nor[e+2]=s/c}let Te=b.vertexCount;td(w),N(Te,0,7.663,-4.681,Hd/2,1.105,1,1.17);for(let e of $){let t=b.vertexCount;for(let e of $)T(e*2.678,4.49,-1.633,.16,1.96,3.15,Z,0,n.UNIT.box,0,n.finish.plain,0);T(0,6.11,-1.596,5.656,1.418,3.44,0xbe895c,0,n.UNIT.prism,0,n.finish.plaster,0),T(0,4.246,-.388,5.522,2.414,1.031,0xd59c71,0,n.UNIT.box,0,n.finish.plaster,0);for(let e of[-1,1]){T(e*1.319,4.929,0,.195,1.903,.329,Z);let t=b.vertexCount;ee(.829,.951,!1),N(t,e*1.171,4.879,.145)}N(t,e*5.259,.844,-4.681,e*Hd/2,1.105,1,1)}for(let e of $){let t=e*s;T(t,2.065,-4.6,.27,4.13,8.98,0xd59c71,0,n.UNIT.box,0,n.finish.plaster,0),T(t,2.07,-4.73,.192,4.14,9.244,0xb47951,0,n.UNIT.box,0,n.finish.plain,0),T(t,4.052,-6.054,.316,.338,6.696,Z,0,n.UNIT.box,0,n.finish.plain,0),T(t,4.18,-1.543,.345,.568,2.852,Z,0,n.UNIT.box,-.164,n.finish.plain,0),T(t,3.813,-.736,.414,.209,1.36,Z,0,n.UNIT.box,0,n.finish.plain,0),xe(e*4.439,2.072,-1.22,1.138,4.144,.29),E(e*(e<0?4.854:5.744),.799,e*5.114,3.958,-.016,.544,Z);for(let t=0;t<3;t++)ne(e*(e<0?4.806:5.57-.121*t),.232+t*.456,-.018,1.223-.138*t,.479,1.297,t+7);E(e*4.79,2.592,e*6.377,3.882,-.061,.354,Z);for(let n=0;n<5;n++){let r=-1.29-n*2;O(t,2.028,r,.456,4.13,.273);for(let e=0;e<2;e++)ne(t,.199+e*.391,r,.65,.419,.571,n+e);if(n!==4){for(let n of $){let i=b.vertexCount;ee(1.035,1.218,!1),N(i,t+e*n*.162,2.069,r-1,n*e*Hd/2),C(i,2)}ne(t,.369,r-1,.422,.715,1.582,n),E(e*4.65,2.937,e*3.579,4.058,r,.183,Z)}}for(let e of[.842,3.813])T(t,e,o,.414,.21,8.375,Z);let r=b.vertexCount;for(let t of[c,4.958]){let n=t===c?.907:.108;T(e*t,2.364,n,.695,3.789,.759,4727076,0,Lu());for(let r of[1.34,3.411])T(e*t,r,n,.708,.103,.763,Id),D(e*t,r,n+.396,.111,.076,Z);for(let r=0;r<2;r++)ne(e*t,.278+r*.517,n,1.174-r*.139,.546,1.227-r*.11,r+2+ +(e>0));for(let r of[1.087,4.014]){T(e*t,r,n,.883,r>2?.709:.207,.94,r>2?Ld:Q,0,Ru());for(let i of $)D(e*t+i*.214,r,n+.493,.15,.117,Rd),r>2&&T(e*t,r+i*.295,n+.465,.773,.052,.056,Q)}T(e*t,3.999,-.565,.496,.507,3.302,Z),E(e*t,2.711,e*(t-1.041),3.846,n,.33,Z),T(t*e,3.699,n,.846,.097,.902,Q)}C(r,0);for(let[t,n,r,i,a]of[[2.132,5.253,-.178,1.144,1.139],[3.49,2.073,-9.465,1.411,1.391]]){let o=b.vertexCount;ee(i,a,!1),N(o,e*t,n,r,r<-9?Hd:0),C(o,+(r<-9));let s=b.vertexCount;ie(e*t,n-a/2-.103,r+(r<-9?-.18:.548),i+.288,5,t===2.132),C(s,r<-9?2:1)}for(let t=0;t<5;t++)ne(e*(.478+t*.961),.321,-9.382,.958,.689,.521,t+3);O(e*2.133,2.041,-9.299,.208,4.061,.519);let i=b.vertexCount;oe(),N(i,e*4.849,2.687,1.145,0,1.436),C(i,0),be(e*4.849,2.687,1.145),E(e*4.849,2.997,e*4.849,3.703,1.145,.063,Ld)}let Ee=b.vertexCount;T(0,5.541,-.852,2.147,.284,2.147,Bd,0,n.UNIT.cyl,Hd/2);for(let e=0;e<12;e++){let t=(e+.5)*Hd/6;T(1.019*Math.sin(t),5.548+1.019*Math.cos(t),-.551,.559,.193,.311,e%3?9650983:Q,-t,Ru(),0,e%3?n.finish.copper:n.finish.brass,0)}for(let e of $)T(1.379*e,5.178,-.617,.293,2.014,.439,4399650),T(1.379*e,6.086,-.591,.38,.311,.512,Q,0,kl.socket),E(.005,4.467,.611*e,4.842,-.318,.148,Q);let F=b.vertexCount;for(let e of $)ue(e);N(F,0,5.429,-.198,0,1.104),de(0,5.548,-.336,.947,6890771),P(0,5.511,.035,1.29);for(let e of $)D(e*1.019,5.55,-.366,.109,.127,Q),D(e*1.019,5.55,-.292,.052,.064,Ld);N(Ee,0,.28,.625,0,1.075,1,1.12);let De=b.vertexCount;T(0,3.847,-.117,5.249,1.028,.546,Bd,0,X(0,7)),C(Ee,0);let Oe=b.vertexCount;for(let e of $){T(0,3.847+e*.436,.301,4.965,.093,.122,Q),T(e*2.454,3.847,.309,.124,.843,.131,Q);for(let t of $)T(e*2.389,3.847+t*.347,.339,.274,.274,.154,Q,.785,kl.socket),D(e*2.389,3.847+t*.347,.454,.105,.089,Ld)}C(Oe,0),N(De,0,.238,.66,0,1.137,1,1);let ke=b.vertexCount;ae();for(let e=ke*3;e<b.pos.length;e+=3){let t=b.pos[e],n=Math.min(1,Math.max(0,(b.pos[e+2]+.56)/1.61));b.pos[e+1]-=Math.max(0,3.04-b.pos[e+1])*n*.481+n*(.103*(1-t*t/7.25)+.019*Math.sin(6*t)),b.pos[e+2]+=.034*Math.sin(t*4.8)*n}N(ke,0,.094,.243,0,1.541,.986,1.857);const copperHem=b.vertexCount;if(b instanceof AcornSix.AcornHall)b.dressCanvas(ke);b instanceof n.Architecture&&b.paint(ke,8,(e,t)=>[e/8.45,(t-3.08)/1.43]),C(ke,0);for(let e of $)T(4.076*e,3.097,1.911,.32,.375,.661,Q,0,kl.socket),E(3.787*e,3.018,3.258*e,3.315,.964,.183,Z);let Ae=b.vertexCount;T(6.03,3.564,-.911,2.079,.214,.273,Z,-.036),E(5.07,2.616,6.1,3.534,-.936,.166,Id);for(let e of $){for(let t=0;t<3;t++)de(6.804+e*.359,3.421-t*.115,-.911,.078,Ld);T(6.804,2.537+e*.563,-.908,1.117,.091,.244,Q),T(6.804+e*.555,2.537,-.908,.09,1.119,.249,Q)}T(6.804,2.537,-.918,1.128,1.128,.204,Bd);let je=b.vertexCount;P(6.804,2.498,-.75,.624),N(Ae,-.405,-.137,1.923),C(Ae,0),C(je,1);let Me=b.vertexCount;for(let e=0;e<21;e++){let t=e<5?1.849:e<8?1.531:1.097;for(let n of $)ne(-3.22+n*t*.25,.201+.399*e,-7.94,t*.498,.412,1.175,e+n)}for(let e of[7.892,8.491])ne(-3.22,e,-7.94,1.391,.231,1.422,17);T(-3.22,8.339,-7.94,1.284,.137,1.283,Q);let Ne=b.vertexCount;for(let e of $)ne(-3.22+e*.827,.433,-7.141,.357,.746,.492,5+e),T(-3.22+e*.776,1.761,-7.094,.241,.323,.552,Ld,0,Ru());ne(-3.22,1.661,-7.013,.372,.419,.381,3),te(-3.22,.902,-7.114,.778,.543),T(-3.22,.701,-7.313,1.284,1.198,.059,Bd),D(-3.22,1.01,-7.32,1.264,.051,Bd),ne(-3.22,.125,-7.049,2.077,.204,.849,7),T(-3.22,1.959,-7.131,2.043,.198,.577,Id,0,X(0,3));let Pe=b.vertexCount;P(-3.22,2.312,-7.106,.472);let Fe=b.vertexCount;for(let e=-2;e<=2;e++){T(-3.22+e*.133,.298,-6.991,.134,.144,.493,Z,e*.128,n.UNIT.cyl,Hd/2);let t=.267+.326*Al(e,4,6);T(-3.22+e*.118,.358+t*.47,-7.022,.231,t,.274,du.hot,e*.104,n.UNIT.cone4),T(-3.22+e*.113,.391+t*.21,-6.908,.134,t*.61,.129,Vd,-e*.12,n.UNIT.ico)}C(Ne,0),C(Pe,1),C(Fe,0),be(d,.77,-5.834,!0),he(-4.269,.074,-6.841,!0),me(-3.838,2.064,-7.132),N(Me,6.7417,0,.9830000000000005,0,1.135,1.102,1);let Ie=b.vertexCount;T(3.267,2.176,-9.042,1.984,1.409,.188,Z);for(let e of $)T(3.267,2.176+e*.684,-8.926,2.121,.103,.117,Id),T(3.267+e*.953,2.176,-8.926,.118,1.32,.117,Id);for(let e=0;e<4;e++){let t=2.642+e%2*.562,r=1.903+Math.floor(e/2)*.566;T(t,r,-8.919,.458,.485,.023,e===1?0xddac72:0xffdda6,(e-2)*.045,n.UNIT.box,0,n.finish.plain),D(t,r+.175,-8.889,.053,.035,Q);for(let n=0;n<4;n++){let i=t-.139+.032*Math.sin(n+e),a=r+.087-n*.066;E(i,a,i+.192+.081*Al(e,n,5),a+.021*Math.sin(e-n),-8.898,.012,Z)}D(t+.147,r-.147,-8.881,.074,.025,zd)}ce(3.824,2.202,-8.821),N(Ie,-4.27,0,-8.15,-Hd/2),C(Ie,2);for(let e of[-3.29,-5.29,-7.29]){T(0,4.191,e,9.57,.214,.197,Z);for(let t of $)E(0,5.464,t*1.461,4.229,e,.14,Id);T(0,5.772,e,.203,3.27,.215,Z)}let Le=b.vertexCount;T(0,.566,-7.14,3.723,1.008,.744,Z);for(let e=-7;e<=7;e++)T(e*.242,.565,-6.741,.229,.866,.071,Id,0,X(1,e));for(let e of[.174,.996])T(0,e,-6.677,3.748,.129,.143,Z);for(let e=-1;e<=1;e++)T(e*1.192,.566,-6.673,.926,.559,.068,Z,0,X(0,e+2)),T(e*1.192,.566,-6.628,.817,.456,.048,8864553,0,X(0,e+4)),D(e*1.192,.659,-6.569,.108,.071,Q),de(e*1.192,.568,-6.512,.101,Ld),T(0,1.116,-7.14+e*.299,3.921,.146,.296,Id,0,X(0,6+e));C(Le,0);for(let t of $){for(let e of[.617,1.812]){T(t*e,.616,-6.626,.154,1.087,.153,Z);for(let n of[.163,1.014])T(t*e,n,-6.624,.191,.143,.19,Q),D(t*e,n,-6.501,.061,.052,Ld)}let n=b.vertexCount;k(t*1.581,1.551,-7.147),C(n,1);let r=b.vertexCount;O(t*1.806,1.519,-8.965,.142,2.906,.318);for(let n of[.861,1.554,2.239]){T(t*1.164,n,-8.882,1.285,.127,.528,Id);for(let r=0;r<4;r++){let i=Math.floor(Al(r,Math.round(n*100),t)*4);if(i===2&&r===3)continue;let a=t*(.715+r*.291),o=n+.067,s=.792+i*.138,c=[2385238,0xb95e26,5585239,3372407][i];e.miniature?pe(a,o,-8.882,c):S.push({x:a,y:o,scale:s,tint:c})}}C(r,0)}let Re=b.vertexCount;yu(b,w,0,3.466,-8.907,1.857),C(Re,0);let ze=b.vertexCount;pe(1.164,1.191,-7.016,2582878),fe(-1.096,1.191,-6.953),ge(-.689,1.191,-6.947),M(.668,1.19,-7.046,Q),_e(-.151,1.219,-6.951),C(ze,2),N(Le,l,0,.21199999999999974,0,u,1,1),re(-4.218,-7.807,.481,1.287),le(1.528,.069,-8.258);for(let e of $){let t=p(e),r=b.vertexCount;ve(Ce);for(let e of $)T(0,.571,.981*e,2.337,.097,.381,7742519,0,X(0,9),0,n.finish.leather),T(0,.566,1.172*e,2.181,.023,.024,Q);C(r,0);let i=b.vertexCount;ye(e<0?`cards`:`dice`),M(1.14,.854,.038,Id),fe(-.844,.854,.229,!0),fe(.862,.854,-.281),ge(-1.16,.854,0),C(i,2),N(r,t.x,.035,t.z,Hd/2);let a=b.vertexCount;for(let e=0;e<8;e++){let r=e*Hd/4,i=t.x+.474*Math.sin(r),a=t.z+.474*Math.cos(r),o=b.vertexCount;if(T(0,0,0,.412,.092,.089,Ld),N(o,i,2.671,a,r),e%2)continue;T(i,2.713,a,.151,.183,.142,Q,0,n.UNIT.cyl),T(i,2.874,a,.097,.196,.093,Vd,0,n.UNIT.ico);let s=b.vertexCount;E(0,3.373,.473,2.711,0,.039,Ld),N(s,t.x,0,t.z,r-Hd/2)}k(t.x,2.638,t.z),C(a,1),T(t.x,3.513,t.z,.038,1.336,.04,Ld),be(t.x,2.638,t.z),T(e*4.813,2.638,t.z,.15,1.521,.661,Z);let o=b.vertexCount;yu(b,w,0,0,0,1.561),N(o,e*4.737,3.394,t.z,-e*Hd/2),C(o,2);let s=b.vertexCount;re(e*4.64,1.27,.489,1.168),C(s,1);for(let t=0;t<8;t++)T(e*(4.902+.784*Al(t,e,4)),.153,-.851+.489*Math.sin(t),.199,.386+.301*Al(t,e,2),.214,t%2?5735719:9016627,.496*Math.cos(t),n.UNIT.cone4);for(let t=0;t<3;t++)ne(e*(.423+t*.853),-.039,-.931,.847,.213,.659,t+4);T(1.113*e,.075,-2.93,.061,.012,7.118,Rd)}T(0,.062,-2.93,2.376,.019,7.125,7606573,0,n.UNIT.box,0,n.finish.cloth);for(let e of $){T(e*1.021,.076,-2.93,.018,.009,6.874,Q);for(let t of[.427,-6.351])T(e*1.016,.084,t,.169,.012,.169,Q,0,n.UNIT.cyl,0,n.finish.brass),T(e*1.016,.093,t,.092,.01,.092,zd,0,n.UNIT.cyl)}for(let e of[-6.456,.539])T(0,.076,e,2.239,.014,.067,Rd);for(let e of $)T(4.4+.634*e,.263,3.04,.214,.497,.485,Z),T(4.4,.519,3.04+.123*e,1.74,.128,.239,Id,0,X(0,e+1));P(-4.64,.613,1.743,.321),A(-5.062,.027,1.935),se(5.61,.021,1.234);for(let e of $){T(5.61+e*.317,.404,1.632,.094,.752,.086,Ld);for(let t of[.124,.708])D(5.61+e*.317,t,1.689,.079,.042,Q)}he(5.61,.788,1.234);for(let e=-5;e<=5;e++)for(let t=0;t<8;t++){let r=Al(e,t,13);T(e*.893+t%2*.324,-.026,-.318+t*.572,.876,.087+r*.012,.553,r>.64?9464933:r>.34?7957115:7431281,(r-.5)*.016,t<2?(0,n.cutBlock)(e+5*t,!1,!0):n.UNIT.box,0,n.finish.stone,0)}let Be=b.vertexCount;T(4.319,1.613,-.312,.856,1.043,.115,Z,0,X(1,9)),T(4.319,1.613,-.231,.751,.907,.067,2307122,0,n.UNIT.box,0,n.finish.plain);for(let e=0;e<4;e++){let t=1.863-e*.164;for(let n=0;n<3;n++)E(4.057+.112*n,t,4.145+.112*n,t+.033*Math.sin(e+n),-.182,.018,0xe8d398);D(4.565,t,-.176,.053,.036,Rd)}N(Be,.599,.131,1.084);for(let e=0;e<6;e++){let t=-2.421-e%3*.265,r=.174+.238*Math.floor(e/3);T(-4.31,r,t,.243,.86,.239,Z,Hd/2,n.UNIT.cyl),T(-4.752,r,t,.188,.019,.185,Id,Hd/2,n.UNIT.cyl)}pe(-4.64,1.18,1.27,4354665,!0),ie(-3.424,4.102,1.063,1.137,4,!0);for(let e=0;e<10;e++){let t=-3.47+Math.sin(e*.48)*.21,r=4.353-e*.117;for(let i of $)T(t+.079*i,r+.047*i,1.466,.186,.312,.116,e%3?5730600:9474870,.671*i,n.UNIT.ico)}C(Be,1);for(let e=x*3;e<b.pos.length;e+=3){let t=Math.abs(b.pos[e]),n=b.pos[e+1],r=b.pos[e+2];if(e>=ke*3&&e<copperHem*3&&b instanceof AcornSix.AcornHall){
 const fold=.82+.23*Math.max(0,b.nor[e+1])+.11*Math.max(0,b.nor[e+2]);
 const shade=fold*(.89+.12*Math.min(1,Math.max(0,(r+.25)/1.6)))*(1+.046*Math.cos(t*5.13));
 b.col[e]*=1.118*shade;b.col[e+1]*=1.103*shade;b.col[e+2]*=1.139*shade;continue}
 if(e>=ke*3&&e<Ae*3){b.col[e]*=1.178,b.col[e+1]*=1.043,b.col[e+2]*=1.16;continue}let i=r>-.35&&r<.153&&t>1.49&&t<2.81&&n>4.58&&n<5.921;if(b.col[e]>1.24)r<-1.5&&n>1.53&&(b.col[e]*=.837,b.col[e+1]*=.693,b.col[e+2]*=.798),i&&(b.col[e]*=.747,b.col[e+1]*=.489,b.col[e+2]*=.254);else{if(r<-1.62&&n<4.139){let i=(e,t)=>Math.max(0,1-Math.abs(e)/t),a=i(b.pos[e]-d,2.5)*i(r-f-.88,2.683)*i(n-.884,2.6),o=i(t-2.813,1.737)*i(r-p(Math.sign(b.pos[e])).z,1.98)*i(n-1.49,2.38),s=.342+.616*a+.266*o+.167*i(n-1.21,.475)*i(r+7.16,.974);b.col[e]*=s+.207*a,b.col[e+1]*=s*.867,b.col[e+2]*=s*1.217}if(r>-1.82&&n>.83&&(t>2.475||n>4.296)&&!(t<1.522&&r>-.576)){let t=n>6.26?.946:n>4.35?.641:.486;b.col[e]*=t,b.col[e+1]*=t*.78,b.col[e+2]*=t*.934}}}const acornOrigin=i;if(b instanceof AcornSix.AcornHall&&b.shadeHall(l,-6.928,c,d,f),N(x,i.x,a.y0,i.z,i.yaw),b instanceof n.Architecture){let r=b.mesh();AcornSix.acornWash(r,acornOrigin,a.y0);r.name=`Ironwild Acorn`,r.geometry.userData.detailScale=.09,r.geometry.userData.lowDetailScale=.054;let i=new n.GeoAcc;Fd(i,fu(()=>i)).bottle(0,0,0,0xc2c1be);for(let e=0;e<i.col.length;e+=3){let t=.48+.67*Math.max(0,i.nor[e+2])**5+.23*Math.max(0,i.nor[e+1]);for(let n=0;n<3;n++)i.col[e+n]*=t}let o=new t.MeshBasicMaterial({vertexColors:!0}),s=new t.InstancedMesh(i.build(),o,S.length);s.geometry.addEventListener(`dispose`,()=>s.dispose()),s.name=`Acorn cellar bottles`;for(let[e,n]of S.entries()){let[r,i]=a.w(l+n.x*u,-8.669999999999998);s.setMatrixAt(e,new t.Matrix4().makeScale(1,n.scale,1).setPosition(r,a.y0+n.y,i)),s.setColorAt(e,new t.Color(n.tint).multiplyScalar(1.467))}if(r.add(s),we.length){let e=new t.InstancedMesh(new t.BoxGeometry,new t.MeshBasicMaterial({color:0xb34e4d}),we.length);e.name=`Acorn verge battens`,we.forEach((t,n)=>e.setMatrixAt(n,t)),e.geometry.addEventListener(`dispose`,()=>e.dispose()),r.add(e)}e.world.scenery.add(r),`districts`in e.world&&Array.isArray(e.world.districts)&&e.world.districts.push(r.geometry)}},e})({},__three,__live);;return Hall})({Matrix3:Acorn3.hn,Matrix4:Acorn3.gn,Vector3:Acorn3.tr,Vector2:Acorn3.er,Color:Acorn3.Lt,BufferGeometry:Acorn3.Nt,Float32BufferAttribute:Acorn3.qt,ExtrudeGeometry:Acorn3.Kt,Shape:Acorn3.zn,ShapeUtils:Acorn3.Bn,InstancedMesh:Acorn3.in,BoxGeometry:Acorn3.jt,MeshBasicMaterial:Acorn3.vn},{Architecture:z,finish:R,UNIT:p,GeoAcc:h,cutBlock:L,standard:Re,MAT_STONE:0,MAT_WOOD:1})).buildAcorn(e,t),Gs(e,n(23.5,18,Math.PI/2)),Gr(e,t),Fr(e,t),ji(e,t),$o(e,n(Ve(`lodge`).x,Ve(`lodge`).z,Ve(`lodge`).yaw),t)}function qs(e,t){let{world:n,frame:r,acc:i}=e,a=Ve(`gym`),o=r(a.x,a.z,a.yaw),s=(t,n,r,i,s)=>e.col.addBox(...o.w(t,n),r,i,a.yaw,o.y0,o.y0+s,1);s(0,-3,4.5,3,.13),s(0,-4.1,4.5,1.9,3.5),s(0,-1.59,1.02,.7,2.45);for(let e of Ls)s(e*3.19,-1.55,1.01,.86,2.45);t(o,a.name,0,3.19,-5.38,3.74),e.paths.push([...o.w(0,-3),3.5,5]);let l=Ve(`infirmary`);YardBuild(e,t);e.miniature?(n.tent(l.x,l.z-Ue.tent,l.yaw,js,`medic`,Ds),Be(r(l.x-3.74,l.z-2.48,0),i(l.x,l.z)),t(r(l.x,l.z,0),l.name,0,2.811,-2.84,2.472)):WardBuild(e,t);const academyWorld=e;for(let e of[`training`,`motor`]){if(e===`training`&&!academyWorld.miniature&&h.geometryEnabled){AcademyBuild(academyWorld,t);continue}let n=Ve(e),i=r(n.x,n.z,n.yaw);for(let e of Ls)i.box(e*4.1,0,-1,.34,4.962,.36,Q,!0),i.box(e*4.1,4.7,-1,.47,.279,.533,As,!1),i.beam(e*4.1,2.678,e*2.624,4.122,-1,.231,ks),i.hang?.(e*3.896,3.494,-.774,1.012);i.box(0,4.004,-1,9.789,.279,.529,$,!1),t(i,n.name,0,4.12,-.575,5.481)}e.col.addBox(-42,-33.7,8,.155,0,4,8,1);if(e.miniature){let d=r(38,13,Math.PI),f=5.24;for(let e of Ls){d.box(e*6.83,0,0,.3,f,10,Q,!0);for(let t=-2;t<=2;t++)d.box(e*6.83,0,t*2.41,.512,5.412,.29,$,!1);d.box(e*2.799,0,4.96,.382,5.412,.381,$,!0),d.hang?.(e*4.427,5.14,4.831,1.017),Ie(r(...d.w(e*4.217,-3.671),Math.PI),Ns)}d.box(0,0,-4.87,13.8,f,.344,ks,!0),d.box(0,-.17,0,14,.222,10.6,Fs,!1),d.box(0,4.97,4.93,14.64,.314,.613,ks,!1),d.prism(0,f,0,14.49,2.44,11.26,Ms),t(d,`Motor Pool`,0,5.33,5.782,3.32),e.paths.push([38,13,7,5])}else MotorBuild(e,t)}function Js(e,t,n,r,i){let a=e.frame(t,n,r),o=e.acc(t,n),s=Math.ceil(i/.487);a.box(0,0,0,i,2.28,.393,$,!0,1);for(let e=0;e<s;e++){let c=((e+.5)/s-.5)*i,l=2.62+S(e,t,n)*.327,u=m(Q,.849+S(e,n,t)*.316);a.box(c,0,0,i/s-.018,l,.46,u,!1),o.prim(p.cone4,...Ws(a,c,l+.318,0),.662,.651,.632,u,0,r+Math.PI/4)}for(let e of Ls)for(let t of[.73,2.04])a.box(0,t,e*.247,i,.173,.142,$,!1)}function Ys(e,t){let{x:n,z:r,yaw:i}=He,a=e.frame(n,r,i);for(let t of Ls){let n=6.87*t;Js(e,t*20.664,32,0,23),a.box(t*9.063,0,2.72,.475,4.77,2.298,Q,!0,1),Js(e,t*30,-18,Math.PI/2,30),Js(e,t*30,16,Math.PI/2,24);{let n=27*t,r=e.frame(n,32,Math.PI);Fe(r,e.acc(n,32),Math.PI,Ds,!1),r.box(0,0,0,4,9.81,4,$,!0,1),zs(e,n,r.y0+16.89,32,.817)}a.box(n,0,0,4.75,8.114,4.198,Q,!0,1);for(let e=-3;e<=3;e++)a.box(n+e*.649,0,0,.587,8.03,4.255,e%2?ks:Q,!1);for(let e of[.32,2.73,5.117,7.929])a.box(n,e,0,5.14,.288,4.626,$,!1);a.prism(n,8.154,0,5.39,2.513,5.39,Os),D(e.acc(n,r),(e,t,r)=>Ws(a,n+e,t,r),2.695,8.154,2.513,-2.693,2.693,Os,t*41),a.box(n,10.61,0,.178,2.402,.192,$,!1),zs(e,n,a.y0+12.33,r,.95);for(let e of Ls){let r=e*2.446;a.box(t*4.524,0,r,.527,8.772,.534,$,!0,1),a.beam(t*4.551,3.66,t*2.164,6.005,r,.472,Q),a.banner(n,7.95,r,3.96,Ds),Le(a,t*4.547,2.1,e*2.928,1.861),a.box(t*4.534,2.061,e*2.67,.483,.123,.871,Q,!1),a.box(t*4.551,3.281,r,.611,.267,.613,As,!1)}}a.box(0,5.9,0,10.15,1.151,5.189,$,!0,1),a.prism(0,7.01,0,5.657,1.531,10,Ds,Math.PI/2),D(e.acc(n,r),(e,t,n)=>Ws(a,n,t,-e),2.8285,7.01,1.531,-4.996,4.996,Ds,234),t(a,`Crown Gate`,0,6.383,2.655,5.41),t(e.frame(0,r,0),`The Warcamp`,0,6.383,2.655,5.41)}function Xs(e){let{x:t,z:n}=Es.objectives[0],r=e.frame(t,n,0),i=2.15-r.y0,a=e.acc(t,n);r.box(0,i-.32,0,34,.32,4.32,$,!0,1);for(let e=-37;e<=37;e++){let t=e*34/75;r.box(t,i,0,34/75-.016,.043,4.133,m(ks,.83+.29*S(e,1,76)),!1)}for(let e of Ls){r.box(0,i-1.06,e*1.74,34,.839,.343,$,!1),r.box(0,i+.924,e*2.073,34,.169,.182,Q,!0,1),r.box(0,i+.57,e*2.073,34,.192,.183,ks,!1);for(let t=-4;t<=4;t++){let n=t*4.112;if(r.box(n,i-4,e*2.073,.34,5.227,.339,$,!0,1),r.box(n,i+1.181,e*2.073,.44,.11,.439,As,!1),t%2==0&&Le(r,n,i+1.3,e*2.073,1.214),t<4)for(let t of Ls)r.beam(n+2.056+t*1.879,i-.863,n+2.056-t*1.879,i-2.82,e*2.081,.216,ks)}for(let t of Ls){let n=t*10.29;a.prim(p.cyl,...Ws(r,n,i-.832,e*1.58),.35,5.311,.35,Q)}}}function Zs(e){let{plant:n,frame:r,acc:i,world:a}=e;r(0,0,0);function o(t,r,o,s,c=!1){let l=e.frame(t,r,0).y0;if(o===`fir`&&c&&t>0&&a.veg&&typeof document<`u`&&h.geometryEnabled&&!new URLSearchParams(location.search).has(`legacyFir`)){n(`crownpine`,t,l+.155,r,s,1.09,S(t,r,89)*6.28,.988,1.039,.976),e.col.addCyl(t,r,.277*s,l-.03,l+3.922*s,1);let i=ws(navigator.maxTouchPoints>0);i.position.set(t,l,r),a.scenery.add(i);return}if(n(o,t,l-.061,r,s,1.09,S(t,r,89)*6.28,.988,1.039,.976),o!==`bush`&&e.col.addCyl(t,r,.277*s,l-.03,l+3.922*s,1),!c)return;let u=i(t,r);u.prim(p.cyl16,t,l+.09,r,2.497,.213,2.497,7688250);for(let e=0;e<16;e++){let i=e*Math.PI/8,a=Math.cos(i),o=Math.sin(i);u.box(t+1.238*o,l+.131,r+1.238*a,.482,.281,.274,e%2==0?Fs:0xb9a47d,0,i);let s=.61+S(t,e,r)*.416,c=t+s*o,d=r+s*a;e%2==0&&n(`fern`,c,l+.177,d,.788,.693,i,.966,1.36,.88),n(`flower`,c,l+.178,d,1.061,.96,i,2.29,e%2?.65:1.614,.381)}}for(let n of Ls){if(n===1){o(12.74,15.47,`bush`,1.02,!0);let n=e.frame(12.74,15.47,0),r=i(12.74,15.47),a=r.vertexCount;e.world.campWoodland&&!e.miniature&&h.geometryEnabled?e.plant("lilac",12.74,n.y0,15.47,.81,1,-.6,1,1,1):(Ke(r,12.74,n.y0,15.47,.81,-.6,`lilac`),y(r,a,`tree`,n.y0,.127*t.branchInfluence)),e.col.addCyl(12.74,15.47,.3,n.y0,n.y0+3.9,1)}o(n*12.483,-11.426,`fir`,n===1?.785:.481,!0),n<0?o(-20.57,-17.684,`pine`,1.057):o(24.5,-25,`pine`,1.057),o(n*12.47,28.485,`pine`,1.411),o(n*23.9,26.337,`wisteria`,1.303)}for(let e of[-55,-64,-73,-83,36,44,52,64,74,83])for(let t of Ls)t===1&&e<=-55&&e>=-73||o(e,t*(35.628+S(e,t,72)*.938),`fir`,1.042+S(e,t,3)*.804);let s=r(-63,-18,.825);if(!e.miniature){MillLive.millFooting(e.col,e.world.nav,-63,s.y0,-18,.825,s.y0-.42,s.y0+8.968,2);MillLive.installMill(e.world.scenery,e.world.districts,-63,s.y0,-18,.825,7.886,3.862);}else{s.cyl(0,0,0,2.33,8.968,js,!0),oi(s,i(-63,-18),.825),a.scenery.add(ai(...Ws(s,0,7.886,3.862),.825,!1))}}function Qs(e){let{inscribe:t,finish:n}=Rs(e.world);Wo(e,t),Bs(e,t),Hs(e,t),Ks(e,t),qs(e,t),e.miniature?hs(e,t):FoundryBuild(e,t),e.miniature?Ys(e,t):IronwildRC(e,t),Zs(e),to(e,t),n()}function $s(e){let{world:t,paths:n}=e;Qs(e),Xs(e);for(let t of vs){if(t.deck!==void 0)continue;let r=e.frame(t.cx,t.cz,0).y0;t.source!==`herb`&&e.col.addCyl(t.cx,t.cz,.79,r-.08,r+(t.source===`wood`?3.45:1.14),1),n.push([t.cx,t.cz,1.33,1.33])}n.push([0,0,9,10],[0,-21,9,6],[65,0,19,32],[-42,-20,10,16]),n.push([-62,23,13,11.5]),t.radioTower(82,43)}export{P as C,Qe as D,at as E,it as O,I as S,rt as T,oi as _,ys as a,Zr as b,ns as c,Ki as d,Mi as f,si as g,ci as h,vs as i,Ze as k,es as l,ai as m,Qs as n,bs as o,li as p,$s as r,ts as s,Es as t,Wi as u,$r as v,ot as w,F as x,Qr as y};
export const MillLive=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;class Architecture extends z{indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}const { sin, cos, PI, hypot } = Math, sides = [
    -1,
    1
];
const edge = 0xffcf73;
function rim(a, x, y, z, r, bore, h, c, k, n = 20) {
    const path = [
        [
            bore,
            -h / 2
        ],
        [
            r,
            -h / 2
        ],
        [
            r,
            h / 2 - k
        ],
        [
            r - k,
            h / 2
        ],
        [
            bore + k,
            h / 2
        ],
        [
            bore,
            h / 2 - k
        ]
    ];
    const point = (i, j)=>{
        const [u, v] = path[j % path.length], t = i * pi * 2 / n;
        return [
            x + u * Math.cos(t),
            y + u * Math.sin(t),
            z + v
        ];
    };
    for(let i = 0; i < n; i++)for(let j = 0; j < path.length; j++)quad(a, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1), j === 2 || j === 4 ? edge : j === 5 ? iron : c);
}
const { dark, heart, oak, iron, brass, gold } = ironwildPalette;
function turn(a, first, t, vertical) {
    const c = cos(t), s = sin(t), axis = vertical ? 2 : 1;
    for (const v of [
        a.pos,
        a.nor
    ])for(let i = first * 3; i < v.length; i += 3){
        const x = v[i], z = v[i + axis];
        v[i] = x * c + z * s;
        v[i + axis] = z * c - x * s;
    }
}
const millBindings={...acornBindings,Architecture,finish};
var MillSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=millBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}let b={...h,timber:{...h.timber,tint:[.89,.81,.83]},brass:{...h.brass,tint:[1.08,.98,.86]},plaster:{...h.plaster,tint:[1.04,.98,.88]}},x={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.brass]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.MillFrame=class extends t{part(...e){let t=this.vertexCount,n=x[e[10]];super.part(...e),n&&v(this,t,n,b)}},e.finishRange=v,e.ironwildBrushV1=h,e.millWash=function(e,t){if(typeof document>`u`)return;let n=e.material,r=n.clone(),l=y(),u=s(),d=a(.48,.52,u.x).oneMinus().mul(a(.48,.52,u.y)),f=o(l,u.mul(c(2,2))).r.sub(.5).mul(d).mul(b.timber.grain);r.colorNode=n.colorNode.mul(f.add(1)),r.roughnessNode=i(n.roughnessNode,b.timber.roughness,d.mul(.68)),r.name=`Windmill - chestnut wash`,e.material=t.material=r;let p=2;for(let{geometry:n}of[e,t]){let e=()=>{n.removeEventListener(`dispose`,e),--p||(l.dispose(),r.dispose())};n.addEventListener(`dispose`,e)}},e.shadeFlax=function(e,t){v(e,t,`canvas`,b);for(let n=t*3;n<e.pos.length;n+=3){let t=(e.pos[n]-1.56)/5.14,r=Math.abs(e.pos[n+1])/(.24+1.18*t+.1*Math.sin(Math.PI*t)),i=g(r-1,.49),a=g(e.pos[n+2]-.08,.11),o=1.06-.34*i-.14*a-.22*g(t,.32);e.col[n]*=o,e.col[n+1]*=o,e.col[n+2]*=o*(1+.15*i)}},e.shadeMill=function(e){for(let t=0;t<e.pos.length;t+=3){if(e.col[t]>=1.18)continue;let n=e.pos[t],r=e.pos[t+1],i=e.pos[t+2],a=e.nor[t+1],o=g(i-3,.81),s=g(Math.abs(n)-.94,.34)*o,c=g(Math.hypot(n,Math.max(0,r-1.65))-.99,.34)*o,l=g(n+4.28,1.81)*g(i-.35,2.02),u=g(n-4.52,1.58)*g(i-1.48,1.17),d=Math.max(g(r-3.75,.62),g(r-6.06,.51),g(r-7.64,.61)),f=Math.max(g(r-4.52,.29),g(r-6.66,.24)),p=.42*d+.29*f+.31*c+.33*l*g(r-2.26,.65),m=.32*s*g(r-.88,.31)+.38*u*g(r-.58,.22)+.34*l*g(r-.72,.18)+.29*g(r-.13,.26),h=_(b,p,m,a),v=g(Math.hypot(n-1.36,r-1.94,i-2.81),1.65),y=.22*l+.17*u+.13*o*g(r-1.4,1.72);e.col[t]*=h*(1+y+.58*v),e.col[t+1]*=h*(1+.78*y+.29*v),e.col[t+2]*=h*(1+.51*y+.08*v)}},e.shadeTile=function(e,t,n,r){for(let i=t*3;i<e.pos.length;i+=3){let t=(Math.hypot(e.pos[i],e.pos[i+2])-r-.1)/(n-r),a=.69+.52*Math.min(1,Math.max(0,t))+.12*Math.max(0,e.nor[i+1]);e.col[i]*=a*1.09,e.col[i+1]*=a*.96,e.col[i+2]*=a*.94}},e})({});
function flaxRotor() {
    const a = new MillSix.MillFrame(true), { b, disc } = architectureKit(()=>a);
    for(let blade = 0; blade < 4; blade++){
        const first = a.vertexCount;
        const beam = (x, y, u, v, z, h, d, c)=>b((x + u) / 2, (y + v) / 2, z, hypot(u - x, v - y) + .035, h, d, c, Math.atan2(v - y, u - x), h < .12 ? UNIT.box : hewn(0, blade + Math.round(x * 4), false, h < .25));
        beam(.25, 0, 2.22, 0, 0, .42, .41, heart);
        const point = (u, v)=>[
                1.56 + u * 5.14 - .34 * v * v * u * u,
                v * (.24 + 1.18 * u + .1 * sin(PI * u)),
                .018 + (1 - v * v) * (.14 + .062 * sin(PI * u * 4))
            ];
        const rows = [
            0,
            .25,
            .5,
            .71,
            .84,
            1
        ];
        for(let j = 1; j < rows.length; j++){
            const l = rows[j - 1], r = rows[j];
            for(let i = 0; i < 6; i++){
                const v = i / 3 - 1, w = (i + 1) / 3 - 1, start = a.vertexCount;
                const p = point(l, v), q = point(r, v), m = point(r, w), n = point(l, w);
                const c = j === 4 ? 0x9e2938 : i === 0 || i === 5 ? 0xe4bd8a : 0xffedc6;
                quad(a, p, q, m, n, c);
                quad(a, n, m, q, p, c);
                MillSix.shadeFlax(a,start);a.paint(start, finish.cloth, (x, y)=>[
                        (x - 4) / 6,
                        y / 3
                    ]);
            }
            for (const s of sides){
                const [x, y] = point(l, s), [u, v] = point(r, s);
                beam(x, y, u, v, 0, .19, .245, oak);
            }
        }
        for(let i = -3; i < 3; i++){
            const [x, y] = point(1, i / 3), [X, Y] = point(1, (i + 1) / 3);
            beam(x, y, X, Y, .103, .205, .25, oak);
        }
        for (const u of [
            0,
            .25,
            .5
        ]){
            for (const s of sides){
                const [x, y] = point(u, s);
                beam(x, y, point(u, 0)[0], 0, -.103, .103, .16, heart);
            }
        }
        a.tierSince(first, 0);
        const detail = a.vertexCount;
        for (const u of [
            0,
            .25,
            .5,
            1
        ])for (const s of sides){
            const [x, y] = point(u, s);
            b(x, y, 0, .285, .283, .31, u === 1 ? gold : brass, s * .2, hewn(0, 3, true, true));
            disc(x, y, .17, .094, .082, iron);
            if (u !== 1) for (const off of [
                -.174,
                .174
            ])b(x + off, y + s * .23 * off, 0, .047, .238, .286, 0xffd08b, s * .22);
        }
        const stitching = a.vertexCount;
        for (const u of [
            .25,
            .5,
            .84
        ]){
            for(let i = -3; i < 3; i++){
                const [x, y, z] = point(u, i / 3), [X, Y, Z] = point(u, (i + 1) / 3);
                beam(x, y, X, Y, (z + Z) / 2, .024, .033, 0xba8456);
            }
        }
        a.tierSince(detail, 1);
        a.tierSince(stitching, 2);
        const collars = a.vertexCount;
        for (const x of [
            .92,
            1.37
        ])b(x, 0, 0, .134, .496, .47, brass, 0, hewn(1, 2, true));
        a.tierSince(collars, 0);
        turn(a, first, blade * PI / 2, false);
    }
    const hub = a.vertexCount;
    turned(a, 'z', 0, 0, 0, [
        [
            -.48,
            .37
        ],
        [
            -.3,
            .76
        ],
        [
            .26,
            .84
        ],
        [
            .36,
            .75
        ]
    ], 16, iron);
    for (const [z, r, c] of [
        [
            .37,
            .655,
            brass
        ],
        [
            .45,
            .53,
            heart
        ],
        [
            .53,
            .38,
            gold
        ],
        [
            .61,
            .236,
            iron
        ],
        [
            .68,
            .13,
            brass
        ]
    ])disc(0, 0, z, 2 * r, .139, c);
    rim(a, 0, 0, .345, .838, .757, .105, brass, .022, 16);
    a.tierSince(hub, 0);
    for(let i = 0; i < 12; i++){
        const t = i * PI / 6;
        disc(.698 * cos(t), .698 * sin(t), .377, .095, .098, gold);
        disc(.462 * cos(t), .462 * sin(t), .524, .071, .062, brass);
    }
    a.indirect((x, y)=>.085 + .08 * Math.min(1, hypot(x, y) / 3));
    const mesh = a.mesh();
    mesh.name = 'Flax sails';
    mesh.userData.spinSpeed = .264;
    return mesh;
}
function canopy(a) {
    const profile = [
        [
            3.96,
            8.37
        ],
        [
            3.22,
            8.51
        ],
        [
            2.64,
            8.89
        ],
        [
            2.12,
            9.41
        ],
        [
            1.63,
            10.03
        ],
        [
            1.15,
            10.69
        ],
        [
            .69,
            11.23
        ],
        [
            .33,
            11.63
        ],
        [
            .08,
            11.94
        ]
    ];
    const rise = (r, t)=>.285 * (r / 4) ** 2 * cos(6 * t);
    const start = a.vertexCount;
    loft(a, profile.map(([r, y])=>ring('y', [
            0,
            y,
            0
        ], r, r, 24, {
            lift: (_, t)=>rise(r, t)
        })), 0x68213a, {
        capStart: true
    });
    const fascia = [
        [
            2.24,
            7.83
        ],
        [
            2.86,
            7.94
        ],
        [
            3.74,
            8.04
        ],
        [
            3.93,
            8.16
        ],
        [
            3.96,
            8.39
        ]
    ];
    loft(a, fascia.map(([r, y])=>ring('y', [
            0,
            y,
            0
        ], r, r, 24, {
            lift: (_, t)=>rise(r, t)
        })), heart);
    loft(a, [
        [
            3.9,
            8.13
        ],
        [
            3.99,
            8.18
        ],
        [
            3.99,
            8.27
        ]
    ].map(([r, y])=>ring('y', [
            0,
            y,
            0
        ], r, r, 24, {
            lift: (_, t)=>rise(r, t)
        })), oak);
    turned(a, 'y', 0, 0, 0, [
        [
            11.42,
            .4
        ],
        [
            11.56,
            .42
        ],
        [
            11.8,
            .155
        ],
        [
            11.99,
            .28
        ],
        [
            12.18,
            .18
        ],
        [
            12.58,
            .014
        ]
    ], 10, gold);
    a.tierSince(start, 0);
    const { b } = architectureKit(()=>a);
    for(let i = 0; i < 12; i++){
        const first = a.vertexCount, t = (i + .5) * PI / 6;
        b(0, 7.89 + rise(3, t), 2.89, .318, .294, 1.47, oak, 0, hewn(2, i), -.162);
        b(0, 7.698, 2.48, .326, .754, .378, heart, 0, hewn(1, i), .68);
        turn(a, first, t, true);
    }
    const tiles = a.vertexCount;
    for(let j = 0; j < profile.length - 1; j++){
        const [r, y] = profile[j], [R, Y] = profile[j + 1], count = 30 - 3 * j;
        for(let i = 0; i < count; i++){
            const t = (i + j * .5) * 2 * PI / count, k = hash2(i, j, 39), first = a.vertexCount;
            const edge = (rad, h, d)=>[
                    -1,
                    0,
                    1
                ].map((v)=>{
                    const angle = t + v * PI / count * 1.023, rr = rad + .09 + .06 * k - .043 * v * v;
                    return [
                        rr * sin(angle),
                        h + d + rise(rad, angle) - .072 * v * v,
                        rr * cos(angle)
                    ];
                });
            const lip = edge(r, y, .185 + k * .088), bottom = edge(r, y, .009 + k * .072), top = edge(R, Y, .077);
            for(let m = 0; m < 2; m++){
                quad(a, lip[m], lip[m + 1], top[m + 1], top[m], [
                    0x92253c,
                    0x762037,
                    0x9e3043,
                    0x832238
                ][Math.floor(k * 4)]);
                quad(a, bottom[m], bottom[m + 1], lip[m + 1], lip[m], 0x641d30);
            }
            MillSix.shadeTile(a,first,r,R);a.paint(first, finish.plaster, (x, h, z)=>[
                    (x * cos(t) - z * sin(t)) * count / (7 * r),
                    h - y - .32
                ]);
        }
    }
    a.tierSince(tiles, 1);
    for(let i = start * 3; i < a.pos.length; i += 3){
        const d = a.pos[i + 2] - 2.42;
        if (d <= 0) continue;
        a.pos[i + 2] = 2.42 + d / (1 + .76 * d);
        a.nor[i + 2] *= (1 + .76 * d) ** 2;
        const len = hypot(a.nor[i], a.nor[i + 1], a.nor[i + 2]);
        for(let j = 0; j < 3; j++)a.nor[i + j] /= len;
    }
}
function tower(a, height, depth, base) {
    const { b, casement, disc, arch, hangingLamp } = architectureKit(()=>a);
    const start = a.vertexCount;
    const wall = [
        [
            base,
            3.45
        ],
        [
            1,
            3.29
        ],
        [
            3.75,
            2.59
        ],
        [
            4.16,
            2.55
        ],
        [
            6.31,
            2.32
        ],
        [
            8.3,
            2.13
        ]
    ];
    loft(a, wall.map(([y, r])=>ring('y', [
            0,
            y,
            0
        ], r, r, 16, {
            rot: PI / 16,
            jitter: .014,
            seed: 24
        })), 0xffdda4);
    MillSix.finishRange(a,start,'plaster',MillSix.ironwildBrushV1);a.paint(start, finish.plaster, (x, y, z)=>[
            (x + z) / 7,
            (y - 4) / 10
        ]);
    for (const [y, r] of [
        [
            1,
            3.39
        ],
        [
            4,
            2.88
        ],
        [
            6.26,
            2.68
        ],
        [
            7.92,
            2.47
        ]
    ])turned(a, 'y', 0, 0, 0, [
        [
            y - .32,
            r - .22
        ],
        [
            y - .21,
            r
        ],
        [
            y + .16,
            r
        ],
        [
            y + .25,
            r - .094
        ]
    ], 16, heart, PI / 16);
    a.tierSince(start, 0);
    for(let i = 0; i < 8; i++){
        const t = i * PI / 4, frame = a.vertexCount;
        b(0, 2.46, 3.04, .48, 3.68, .51, oak, 0, hewn(1, i), -.25);
        b(0, 1.22, 3.39, .596, .374, .58, heart, 0, hewn(0, i), -.21);
        b(0, 1.26, 3.65, .523, .132, .099, brass, 0, hewn(0, i, true, true), -.21);
        b(0, 6.01, 2.455, .412, 4.36, .44, heart, 0, hewn(1, i), -.102);
        for (const [y, r] of [
            [
                4,
                2.88
            ],
            [
                6.27,
                2.68
            ],
            [
                7.92,
                2.47
            ]
        ]){
            b(0, y - .24, r - .15, .563, .89, .549, oak, 0, hewn(1, i), .25);
            b(0, y, r, .587, .436, .174, brass, 0, hewn(0, i, true));
            disc(0, y, r + .117, .16, .135, iron);
        }
        turn(a, frame, t + PI / 8, true);
        for (const [y, r] of [
            [
                5.13,
                2.407
            ],
            [
                7.09,
                2.2
            ]
        ]){
            if (y > 6 && i === 0) continue;
            const backing = a.vertexCount;
            b(0, y, r - .056, .868, y > 6 ? .88 : 1.153, .124, 0xbe7735, 0, UNIT.box, 0, finish.plain, 0);
            turn(a, backing, t, true);
            const win = a.vertexCount;
            casement(.895, y > 6 ? .71 : 1.046, false);
            for(let j = win * 3; j < a.pos.length; j += 3){
                a.pos[j + 1] += y;
                a.pos[j + 2] += r;
                if (a.col[j] > 1.2) {
                    a.col[j] *= .72;
                    a.col[j + 1] *= .59;
                    a.col[j + 2] *= .48;
                }
            }
            a.tierSince(win, 1);
            turn(a, win, t, true);
        }
    }
    for(let row = 0; row < 3; row++)for(let j = 0; j < 16; j++){
        const t = (j + row % 2 * .46) * PI / 8;
        if (cos(t) > .95) continue;
        const k = hash2(j, row, 89), first = a.vertexCount;
        b(0, row === 0 ? base / 2 + .13 : .02 + .48 * row, 3.36 - row * .099, 1.394, row === 0 ? .56 - base : .54, .65 + k * .16, [
            0x928586,
            0xa6988a,
            0x786e71,
            0xb19c8d
        ][Math.floor(k * 4)], .07 * (k - .5), cutBlock(j + 17 * row), 0, finish.stone, 0);
        turn(a, first, t, true);
    }
    for(let i = start * 3; i < a.pos.length; i += 3){
        const d = a.pos[i + 2] - 2.69;
        if (d > 0) {
            a.pos[i + 2] = 2.69 + d * .38;
            a.nor[i + 2] /= .38;
            const len = hypot(a.nor[i], a.nor[i + 1], a.nor[i + 2]);
            for(let j = 0; j < 3; j++)a.nor[i + j] /= len;
        }
    }
    const axle = a.vertexCount;
    turned(a, 'z', 0, height, 0, [
        [
            1.42,
            .48
        ],
        [
            2.59,
            .465
        ],
        [
            2.67,
            .305
        ],
        [
            depth,
            .305
        ]
    ], 12, iron);
    a.tierSince(axle, 0);
    const door = a.vertexCount;
    const outline = (z)=>{
        const points = [
            [
                -.965,
                -.12,
                z
            ],
            [
                .965,
                -.12,
                z
            ]
        ];
        for(let j = 0; j <= 16; j++){
            const t = j * PI / 16;
            points.push([
                .965 * cos(t),
                1.65 + .965 * sin(t),
                z
            ]);
        }
        return points;
    };
    loft(a, [
        outline(2.03),
        outline(2.492)
    ], 0x49261d, {
        capStart: true,
        capEnd: true
    });
    for(let i = -3; i <= 3; i++){
        const h = 1.68 + Math.sqrt(.72 - (i * .245) ** 2);
        b(i * .222, h / 2, 2.476, .224, h, .163, i % 2 ? 0x96502b : 0xb06a38, 0, hewn(1, i));
    }
    arch(0, 1.65, 2.48, .955, .54);
    for (const s of sides){
        for(let j = 0; j < 2; j++)b(s * .951, .214 + .413 * j, 2.48, .482, .462, .57, 0x91827b, 0, cutBlock(j), 0, finish.stone);
        for (const h of [
            .424,
            1.72
        ]){
            b(s * .5, h, 2.586, .652, .13, .076, iron);
            disc(s * .315, h, 2.628, .067, .062, gold);
        }
        disc(s * .181, 1, 2.61, .182, .148, brass);
    }
    b(0, .04, 2.704, 2.11, .24, .624, 0xa79588, 0, cutBlock(21), 0, finish.stone);
    a.tierSince(door, 0);
    hangingLamp(1.361, 1.94, 2.344);
    for(let i = door * 3; i < a.pos.length; i += 3)a.pos[i + 2] += .47;
    canopy(a);
    const attic = a.vertexCount;
    casement(.657, .679, false);
    for(let j = attic * 3; j < a.pos.length; j += 3){
        a.pos[j + 1] += 9.65;
        a.pos[j + 2] += 2.326;
    }
    b(0, 9.528, 1.97, 1.132, 1.198, .855, heart);
    for (const s of sides){
        b(s * .352, 10.192, 2.058, .98, .208, 1.34, 0x842037, -s * .551, UNIT.box, 0, finish.plain);
        b(s * .352, 10.145, 2.686, .98, .135, .146, oak, -s * .551);
    }
    a.tierSince(attic, 1);
}
const cartPose = {
    x: 4.52,
    z: 1.48,
    angle: PI / 2
};
const storeOffset = -1.02, storePosts = [
    -4.22,
    -2.19
], storeRows = [
    -.64,
    1.286
];
const storePitch = Math.atan(.193);
const storeRoofY = (x)=>2.49 + (x + 3) * Math.tan(storePitch);
const barrelPose = [
    -3.21,
    2.49,
    .421,
    1.17
];
const cratePose = [
    2.83,
    0,
    2.645
];
const looseSack = [
    -2.3,
    .02,
    3.017,
    1
];
function yardCollision(col, nav, x, y, z, yaw) {
    const point = (u, d)=>[
            x + u * cos(yaw) + d * sin(yaw),
            z + d * cos(yaw) - u * sin(yaw)
        ];
    const [bx, bz, r, h] = barrelPose, [cx, , cz] = cratePose, [sx, sy, sz] = looseSack;
    col.addCyl(...point(bx, bz), r + .025, y - .12, y + h + .04, MAT_WOOD);
    col.addBox(...point(cx, cz), .54, .47, yaw, y - .12, y + .8, MAT_WOOD);
    col.addCyl(...point(sx + .035, sz), .43, y - .12, y + sy + .8, MAT_SAND);
    const center = storeOffset - 3.205;
    col.addBox(...point(center, .25), 1.12, .89, yaw, y - .12, y + .83, MAT_SAND);
    col.addCyl(...point(storeOffset - 3.475, .758), .43, y + .706, y + 1.53, MAT_SAND);
    for (const u of storePosts)for (const d of storeRows)col.addBox(...point(u + storeOffset, d), .1, .1, yaw, y - .12, y + storeRoofY(u) - .06, MAT_WOOD);
    for (const side of sides){
        const u = -3.268 + side * .698;
        col.addBox(...point(u + storeOffset, .29), .7, 1.285, yaw, y + storeRoofY(u) - .2, y + storeRoofY(u) + .2, MAT_WOOD);
    }
    const { x: u, z: d, angle } = cartPose;
    const cart = (along)=>point(u + along * sin(angle), d + along * cos(angle));
    col.addBox(...cart(0), .75, .72, yaw + angle, y - .12, y + 1.06, MAT_WOOD);
    col.addBox(...cart(1.31), .48, .61, yaw + angle, y + .41, y + .56, MAT_WOOD);
    col.addBox(...cart(-.075), .43, .635, yaw + angle, y + 1.06, y + 1.4, MAT_SAND);
    nav?.blockRect(...point(center, .323), 1.12, 1.063, yaw, false);
    nav?.blockRect(...cart(.6), .75, 1.32, yaw + angle, false);
}
function millFooting(col, nav, x, y, z, yaw, base, top, material) {
    col.addCyl(x, z, 3.13, base, y + 3.95, MAT_STONE);
    col.addCyl(x, z, 2.4, y + 3.95, top, material);
    const face = (angle, r, halfWidth)=>{
        const mid = r - .68;
        col.addBox(x + mid * sin(angle), z + mid * cos(angle), halfWidth, .68, angle, base, y + 1.55, MAT_STONE);
    };
    for(let j = 2; j <= 14; j++)face(yaw + j * PI / 8, 3.79, .76);
    face(yaw, 3.23, 2.17);
    nav?.blockRect(x, z, 3.15, 3.15, 0);
    yardCollision(col, nav, x, y, z, yaw);
}
function installMill(scene, districts, x, y, z, yaw, height, depth, base = -.42) {
    if (!GeoAcc.geometryEnabled) return;
    const a = new MillSix.MillFrame(true);
    tower(a, height, depth, base);
    yard(a);
    a.indirect((u, h, v)=>.09 + .28 * Math.max(0, 1 - hypot(u - 1.36, h - 1.94, v - 2.81)));
    for(let i = 0; i < a.pos.length; i += 3){
        const h = a.pos[i + 1], shade = (.64 + .36 * Math.min(1, Math.max(0, h) * 3)) * (a.nor[i + 1] < -.4 ? .65 : 1) * (h < 8.6 && h > 7.65 ? .78 : 1);
        if (a.col[i] < 1.18) for(let j = 0; j < 3; j++)a.col[i + j] *= shade;
    }
    MillSix.shadeMill(a);turn(a, 0, yaw, true);
    const body = a.mesh(), rotor = flaxRotor();
    MillSix.millWash(body,rotor);body.name = 'Ironwild windmill';
    body.geometry.translate(x, y, z);
    rotor.position.set(x + sin(yaw) * depth, y + height, z + cos(yaw) * depth);
    rotor.rotation.set(0, yaw, .483, 'YXZ');
    Object.assign(body.geometry.userData, {
        detailScale: .62,
        lowDetailScale: .38
    });
    districts.push(body.geometry);
    rotor.onBeforeRender = ()=>{
        const level = body.geometry.userData.detailLevel ?? 2;
        rotor.geometry.setDrawRange(0, rotor.geometry.userData.ranges[level]);
    };
    for (const m of [
        body,
        rotor
    ]){
        let count = 0;
        const g = m.geometry;
        m.onBeforeShadow = ()=>{
            count = g.drawRange.count;
            g.setDrawRange(0, g.userData.ranges[0]);
        };
        m.onAfterShadow = ()=>g.setDrawRange(0, count);
        scene.add(m);
    }
}
function yard(a) {
    const kit = architectureKit(()=>a), { b } = kit, { barrel, crate } = furnishings(a, kit);
    const start = a.vertexCount;
    barrel(...barrelPose);
    crate(...cratePose);
    for(let j = 0; j < 4; j++)b((j % 2 - .5) * .82, .014, 3.78 + Math.floor(j / 2) * .62, .846, .128, .609, 0x998880, j * .015, cutBlock(j, true, true), 0, finish.stone);
    const sack = (x, y, z, k)=>{
        const n = a.vertexCount;
        loft(a, [
            [
                0,
                .298
            ],
            [
                .12,
                .402
            ],
            [
                .43,
                .438
            ],
            [
                .655,
                .333
            ],
            [
                .737,
                .09
            ],
            [
                .825,
                .154
            ]
        ].map(([h, r])=>ring('y', [
                x + h * .087,
                y + h,
                z
            ], r, r * .765, 10, {
                jitter: .07,
                seed: k,
                lift: (_, t)=>.036 * sin(t * 3)
            })), k % 2 ? 0xf6ddad : 0xdbc095, {
            capEnd: true
        });
        a.paint(n, finish.plaster, (u, h)=>[
                u - x,
                h - y - .4
            ]);
        b(x + .06, y + .728, z, .253, .081, .22, heart, 0, UNIT.cyl);
        for (const side of sides)for(let i = 0; i < 3; i++)b(x + side * .064 + .028, y + .252 + i * .099, z + .314, .05, .14, .055, 0x882738, -side * .71, UNIT.ico);
    };
    const store = a.vertexCount;
    for (const x of storePosts){
        const roof = storeRoofY(x), top = roof - .06, bottom = -.15;
        b(x, roof - .16, .29, .29, .23, 2.49, heart, 0, hewn(2, 3));
        for (const d of storeRows){
            b(x, (top + bottom) / 2, d, .212, top - bottom, .212, oak, 0, hewn(1, 2));
            b(x, roof - .29, d, .276, .155, .276, heart, 0, hewn(1, 4));
            const dx = x < -3 ? .49 : -.49, dy = storeRoofY(x + dx) - roof + .59;
            b(x + dx / 2, roof - .74 + dy / 2, d, Math.hypot(dx, dy) + .12, .138, .16, oak, Math.atan2(dy, dx), hewn(0, 1));
        }
    }
    for (const d of storeRows)b(-3.268, storeRoofY(-3.268) - .15, d, 2.83, .23, .235, oak, storePitch, hewn(0, 3));
    for(let j = 0; j < 6; j++){
        const x = -4.418 + j * .46;
        b(x, storeRoofY(x), .29, .486, .144, 2.57, j % 2 ? 0x912139 : 0x7a2130, storePitch, UNIT.box, 0, finish.plaster);
    }
    b(-3.268, storeRoofY(-3.268) - .12, 1.49, 2.87, .185, .195, oak, storePitch);
    for(let j = 0; j < 3; j++)sack(-3.91 + j * .78, .016, .766, j);
    sack(-3.51, .706, .758, 4);
    for(let i = store * 3; i < a.pos.length; i += 3)a.pos[i] += storeOffset;
    sack(...looseSack);
    const cart = a.vertexCount;
    for (const s of sides){
        b(s * .424, .482, .49, .105, .109, 2.86, oak);
        for(let j = 0; j < 3; j++){
            b(s * .522, .633 + j * .171, 0, .086, .147, 1.42, oak);
            b(0, .633 + j * .171, s * .66, 1, .147, .085, oak);
        }
        const wheel = a.vertexCount;
        rim(a, 0, .497, .651 * s, .497, .384, .131, heart, .018, 12);
        for(let j = 0; j < 4; j++)b(0, .497, .651 * s, .831, .079, .071, oak, j * PI / 4);
        kit.disc(0, .497, .651 * s, .248, .256, iron);
        turn(a, wheel, PI / 2, true);
    }
    turned(a, 'x', 0, .497, 0, [
        [
            -.75,
            .078
        ],
        [
            .75,
            .078
        ]
    ], 8, iron);
    b(0, .511, 0, 1.09, .113, 1.45, heart);
    sack(0, .579, .222, 2);
    sack(0, .579, -.372, 3);
    turn(a, cart, cartPose.angle, true);
    for(let j = cart * 3; j < a.pos.length; j += 3){
        a.pos[j] += cartPose.x;
        a.pos[j + 2] += cartPose.z;
    }
    a.tierSince(start, 1);
    const plants = a.vertexCount;
    for (const s of sides){
        for(let i = 0; i < 20; i++){
            const k = hash2(i, s, 76), x = s * (s > 0 ? 3.33 + k * .57 : 4.65 + k * .79), z = 2.23 + hash2(i, s, 7) * .51;
            const h = .82 + .58 * hash2(i, s, 33), lean = (k - .5) * .43;
            b(x, h / 2, z, .032, h, .031, 0xc29937, -lean);
            b(x + lean * h * .51, h, z, .094, .372, .099, 0xffc14a, -lean, UNIT.ico);
        }
        for(let j = 0; j < (s > 0 ? 4 : 7); j++){
            const x = s * (1.66 + j * .394), z = 3.48 - .52 * hash2(s, j, 18);
            b(x, .032, z, .533, .327, .465, j % 2 ? 0x687341 : 0x767069, 0, UNIT.ico);
            for(let i = 0; i < 7; i++){
                const t = i * 2.4, h = .36 + .23 * hash2(i, j, 95);
                const stem = a.vertexCount;
                loft(a, [
                    [
                        0,
                        0,
                        .024
                    ],
                    [
                        .166,
                        h * .73,
                        .075
                    ],
                    [
                        .346,
                        h,
                        .004
                    ]
                ].map(([u, y, r])=>ring('y', [
                        x + u * sin(t),
                        y,
                        z + u * cos(t)
                    ], r, r * .56, 4)), i % 2 ? 0x86ac38 : 0x517d33);
                a.paint(stem, finish.plaster, (u, y)=>[
                        u - x,
                        y
                    ]);
            }
            if (j % 3 !== 1) for(let i = 0; i < 4; i++)b(x + i * .026, .346 + i * .091, z, .15 - i * .019, .14, .146, i % 2 ? 0xc780ff : 0x8841be, 0, UNIT.ico);
        }
    }
    a.tierSince(plants, 2);
}
;return {millFooting,installMill}})();

const WardBuild=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;class Architecture extends z{indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}const Color=oe,site=Ve,BUILDING_OFFSET=Ue,streetTags=v,markStreet=y;const {medicalKit,medicalPalette}=(()=>{






const medicalPalette={green:0x365f42,ivory:0xf1e4cc,canvas:0xe9d7b2,oak:0x70432d,shadow:0x392529,gold:0xd6ab58,brass:0xbc904b,iron:0x523929,olive:0x737b4b};
const {green,ivory,oak,shadow}=medicalPalette;
const {gold,brass,iron,olive}=medicalPalette;
const sides=[-1,1],{sin,cos,PI}=Math;

// All dimensions are local metres. Furniture can be built into any artisan district.
function medicalKit(a             ){
  const kit=architectureKit(()=>a),{b}=kit;
  function block(x       ,y       ,z       ,w       ,h       ,d       ,c       ,r=0){
    const axis=w>=h&&w>=d?0:h>=d?1:2;
    const metal=c===gold||c===brass||c===iron;
    const first=a.vertexCount;
    const board=w>2.25&&h<.16&&d>.28;
    b(x,y,z,w,h,d,c,r,hewn(axis,Math.round(x*21+y*37+z*13),metal,Math.min(w,h,d)<.119||Math.max(w,h,d)<.425),
      0,metal||board||c===olive||c===green||c===ivory?finish.plain:finish.timber);
    // Paint a broad light plane across the chamfer and leave the joint cool.
    for(let i=first*3;i<a.pos.length;i+=3){
      const light=1+.24*a.nor[i+1]-.095*a.nor[i];
      const stain=board?1.34+.14*sin(a.pos[i]*3+z)+.11*cos(a.pos[i+2]*13):1;
      for(let j=0;j<3;j++)a.col[i+j]*=light*(metal?1.21:c===olive?1.46:c===ivory?1:stain*[.78,.91,1][j]);
    }
  }
  function cross(x       ,y       ,z       ,w       ,c=ivory){
    b(x,y,z,w*.34,w,.028,c,0,UNIT.box,0,finish.plain);
    b(x,y,z+.002,w,w*.34,.028,c,0,UNIT.box,0,finish.plain);
  }
  function bolt(x       ,y       ,z       ,d=.064){
    b(x,y,z,d,d,d*.72,gold,0,UNIT.ico,0,finish.plain);
  }
  // A two-sided woven panel. Separate rows allow hems to follow the cut precisely.
  function cloth(n       ,m       ,point                        ,c       ,both=true){
    const start=a.vertexCount;
    let row=Array.from({length:n+1},(_,i)=>point(i/n,0));
    for(let j=1;j<=m;j++){
      const next=row.map((_,i)=>point(i/n,j/m));
      for(let i=0;i<n;i++){
        quad(a,row[i],next[i],next[i+1],row[i+1],c);
        if(both)quad(a,row[i+1],next[i+1],next[i],row[i],c);
      }
      row=next;
    }
    a.paint(start,8,(x,y,z)=>[.46*sin(x*1.7+z),.46*cos(y*1.6+z)]);
  }
  // Rounded folds use shared normals across the two triangles of each cell.
  // Tint is baked per sample, independent of the atlas and scene exposure.
  function weave(n       ,m       ,point                        ,c       ,
                 tint                            ){
    const rows=Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>point(i/n,j/m)));
    const attrs=new Map             ();
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const l=rows[j][Math.max(0,i-1)],r=rows[j][Math.min(n,i+1)];
      const t=rows[Math.max(j-1,0)][i],b=rows[Math.min(j+1,m)][i];
      const x=r[0]-l[0],y=r[1]-l[1],z=r[2]-l[2],u=b[0]-t[0],v=b[1]-t[1],w=b[2]-t[2];
      const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x,len=Math.hypot(nx,ny,nz)||1;
      attrs.set(rows[j][i],[nx/len,ny/len,nz/len,tint(i/n,j/m)]);
    }
    const dye=new Color(c);
    function vertex(p   ,side       ){
      const [x,y,z,k]=attrs.get(p) ;
      a.pos.push(...p);a.nor.push(side*x,side*y,side*z);
      a.col.push(dye.r*k,dye.g*k,dye.b*(.14+.86*k));
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const l=rows[j][i],r=rows[j][i+1],b=rows[j+1][i],d=rows[j+1][i+1];
      for(const v of [l,b,d,l,d,r])vertex(v,1);
      for(const v of [l,r,d,l,d,b])vertex(v,-1);
    }
  }

  function lantern(x       ,y       ,z       ,k=1){
    const housing=(rows           ,color       )=>turned(a,'y',x,y,z,rows.map(([h,r])=>[h*k,r*k]),8,color,PI/8);
    housing([[-.216,.164],[-.16,.191],[.155,.19],[.201,.16]],0xffcf74);
    housing([[-.316,.074],[-.26,.157],[-.247,.243],[-.192,.247],[-.173,.202]],iron);
    housing([[.17,.206],[.198,.257],[.233,.257],[.254,.213],[.35,.104],[.38,.079]],iron);
    for(const t of sides){
      housing([[.196*t,.245],[.212*t,.252]],brass);
      for(const u of sides)block(x+t*.144*k,y,z+u*.144*k,.05*k,.408*k,.052*k,iron);
      block(x,y,z+.184*k,.021*k,.445*k,.023*k,brass,t*.638);
    }
    housing([[.358,.071],[.412,.074],[.438,.039],[.553,.039]],brass);
    bolt(x,y+.417*k,z+.036*k,.072*k);
  }
  function linen(x       ,y       ,z       ,w       ,h       ,d       ,c=ivory){
    const first=a.vertexCount;
    const power=(t       )=>Math.sign(t)*Math.pow(Math.abs(t),.39);
    loft(a,[[0,.82],[.21,.99],[.55,1],[.88,.93],[1,.7]].map(([v,k])=>
      Array.from({length:16},(_,i)   =>{
        const t=PI*i/8;
        return [x+w*.5*k*power(sin(t)),y+h*(v+.038*sin(3*t+x)),z+d*.5*k*power(cos(t))];
      })),c,{capStart:true,capEnd:[x,y+h*.966,z]});
    a.paint(first,8,(u,_,v)=>[(u-x)/w,(v-z)/d]);
  }
  function cot(x       ,z       ){
    for(const s of sides){
      block(x+s*.38,.399,z,.155,.245,2.34,oak);
      block(x,.42,z+s*1.12,.92,.267,.158,oak);
      for(const t of sides){
        const u=x+s*.378,v=z+t*1.1;
        block(u,.317,v,.183,.61,.183,shadow);
        block(u,.523,v,.194,.113,.196,brass);
        bolt(u,.408,v+t*.1);
      }
    }
    block(x,.681,z-1.12,.89,.421,.144,oak);
    linen(x,.414,z,.908,.277,2.28);
    linen(x,.675,z-.839,.791,.224,.531);
    const blanket=(u       ,v       )   =>{
      const t=2*u-1;
      return [x+.485*t,.781-.286*Math.pow(t,16)-.012*v+.015*sin(18*u+v*6)+.012*cos(19*v+u*3),z-.55+v*1.63+.029*sin(6*u)];
    };
    weave(20,12,blanket,green,(u,v)=>.89+.12*cos(18*u+v*6)-.23*Math.pow(2*u-1,8));
    linen(x,.67,z-.608,.884,.112,.158);
    cloth(20,2,(u,v)=>{const [p,q,r]=blanket(u,1);return [p,q-.165*v,r+.021*sin(PI*v)]},green);
    cloth(20,2,(u,v)=>{const [p,q,r]=blanket(u,v*.09);return [p,q+.022,r]},0x597653);
    cloth(20,1,(u,v)=>{const [p,q,r]=blanket(u,.068+v*.015);return [p,q+.026,r]},0xd3aa5a);
  }
  function chest(x       ,y       ,z       ,w       ,h       ,d       ){
    const face=z+d*.5;
    block(x,y+h*.435,z,w,.821*h,d*.928,shadow);
    block(x,y+h*.455,z,w*.965,h*.635,d*1.048,olive);
    // Front inset holds a continuous painted field inside the stiles.
    b(x,y+h*.454,face+.021,w*.789,h*.573,.021,olive,0,UNIT.box,0,finish.plain);
    block(x,y+h*.118,z,w*1.02,h*.151,d*1.05,oak);
    block(x,y+h*.874,z,w*1.052,h*.214,d*1.094,oak);
    block(x,y+h*.981,z,w*.928,h*.061,d*.896,olive);
    cross(x,y+h*.478,face+.044,.489*h);
    for(const s of sides){
      const u=x+s*w*.429;
      block(u,y+h*.461,z,.086*w,h*.719,d*1.073,iron);
      block(u,y+h*.897,z,.1*w,h*.208,d*1.112,brass);
      block(u,y+h*.76,z-d*.547,w*.154,h*.376,.049,iron);
      block(x+s*w*.557,y+h*.57,z,.046,.061,d*.47,iron);
      for(const t of sides){
        block(x+s*w*.518,y+h*.57,z+t*d*.208,w*.113,.063,.054,brass);
        for(const v of [.129,.823]){
          block(u,y+h*v,z+t*d*.546,w*.174,h*.197,.043,brass);
          block(x+s*w*.503,y+h*v,z+t*d*.463,.047,h*.192,d*.161,brass);
          bolt(u,y+h*v,z+t*(d*.546+.025),w*.046);
        }
      }
    }
  }
  function bottle(x       ,y       ,z       ,k       ,c       ){
    const shape=(rows           ,color       )=>turned(a,'y',x,y,z,rows.map(([v,r])=>[v*k,r*k]),8,color);
    shape([[0,.06],[.024,.077],[.163,.073],[.198,.04],[.245,.035]],c);
    shape([[.057,.078],[.133,.077]],0xdab575);
    shape([[.237,.047],[.259,.047],[.261,.036],[.284,.035]],brass);
    b(x-.029*k,y+.161*k,z+.069*k,.014*k,.047*k,.008*k,ivory);
  }
  function bandages(x       ,y       ,z       ){
    for(const [dx,h] of [[-.078,.075],[.078,.075],[0,.205]]){
      turned(a,'z',x+dx,y+h,z,[[-.155,.066],[-.14,.076],[.141,.076],[.155,.067]],10,ivory);
      turned(a,'z',x+dx,y+h,z,[[.154,.043],[.161,.035]],9,0xab855d);
      turned(a,'z',x+dx,y+h,z,[[.161,.023],[.164,.021]],8,ivory);
      turned(a,'z',x+dx,y+h,z,[[-.035,.078],[.005,.078]],10,green);
    }
  }
  function cabinet(){
    for(const s of sides){
      block(s*1.029,.452,-2.88,.198,.827,.773,shadow);
      for(const t of sides)block(-1.79+s*.293,1.04,-1.85+t*1.16,.124,2.09,.14,oak);
    }
    block(0,.828,-2.88,2.37,.184,.892,oak);
    block(0,.172,-2.88,2.19,.107,.77,oak);
    block(0,.45,-3.18,2.1,.76,.11,shadow);
    block(0,.681,-2.834,2.12,.107,.731,shadow);
    for(const s of sides){
      block(.468*s,.547,-2.463,.894,.203,.099,oak);
      block(.468*s,.547,-2.406,.751,.132,.038,shadow);
      bolt(.468*s,.547,-2.378,.086);
    }
    chest(-.481,.23,-2.85,.751,.202,.56);
    for(let j=0;j<3;j++){
      block(-1.79,.739+j*.51,-1.85,.736,.116,2.51,oak);
      linen(.52,.23+.072*j,-2.82,.75,.074,.49);
    }
  }
  function supplies(){
    for(let i=0;i<4;i++)bottle(-.926+.21*i,.92,-2.88,1.23-i*.067,i%2?green:0x85432a);
    for(let j=0;j<3;j++){
      for(let i=0;i<4;i++)bottle(-1.61,.798+.51*j,-2.76+i*.242,.87+.2*((i+j)%3),[green,0x844221,0x387671][(i+j)%3]);
      if(j>0)linen(-1.78,.798+.51*j,-1.365,.49,.137,.397);
      bandages(-1.77,.798+.51*j,-.942);
    }
    bandages(.846,.92,-2.85);
    block(.086,.942,-2.774,.478,.038,.533,shadow);
    b(.086,.966,-2.774,.431,.01,.49,ivory);
    b(.086,.979,-2.973,.171,.023,.077,brass);
    for(let i=0;i<6;i++)b(.08,.974,-2.88+i*.046,.29-.033*(i%3),.005,.01,iron);
    turned(a,'y',.521,.92,-2.839,[[0,.1],[.041,.115],[.121,.167],[.138,.17],[.14,.15],[.069,.106]],12,ivory);
    turned(a,'y',.521,1.015,-2.839,[[0,.124],[.003,.126]],12,0x659894);
  }
  return {...kit,weave,lantern,block,cross,bolt,cloth,linen,cot,chest,bottle,bandages,cabinet,supplies};
}
;return {medicalKit,medicalPalette}})();

// Roof and upgrade curbs use the same grid, including the sag between rafters.
function pavilionRoof(side       ,u       ,v       )   {
  const {sin,PI}=Math;
  return [side*2.88*u,4.21-1.68*u-.101*sin(PI*u)
    -.062*sin(PI*v*4)**2*(.32+sin(PI*u))+.016*sin(21*u+v*3),3.9-7.8*v];
}











const {green,ivory,canvas,oak,shadow}=medicalPalette;
const {gold,brass,iron}=medicalPalette;
const {sin,cos,PI,abs}=Math,sides=[-1,1];

let MedicFinish;function infirmary(w         ,sign         ){
  const p=site('infirmary'),z=p.z-BUILDING_OFFSET.tent,f=w.frame(p.x,z,0);
  // Match CampDetails contact boxes. Keep WorldBuilder's grass, roof and nav mask.
  const solid=(x       ,y       ,d       ,l       ,h       ,r       ,mat=MAT_WOOD)=>
    w.col.addBox(...f.w(x,d),l/2,r/2,0,f.y0+y,f.y0+y+h,mat);
  solid(0,-.36,-3.435,4.4,2.68,.126,MAT_SAND);
  for(const s of sides){
    solid(2.2*s,-.31,0,.089,2.63,6.96,MAT_SAND);
    solid(1.62*s,-.31,3.446,1.16,2.63,.107,MAT_SAND);
  }
  for(let i=0;i<2;i++)solid(2.04+.171*i,-.03+i*.58,3.947,.941,.584,.788);
  // Carry the contact surface out to the trim and the swept cloth. Keep
  // the original doorway width and the interior wall faces unchanged.
  solid(-3.74,-.15,4.47,1.34,3.36,.56,MAT_SAND);
  solid(-2.159,-.08,3.963,1.04,1.29,.94);
  solid(2.12,-.08,3.98,1.2,1.29,1);
  solid(0,-.15,-3.53,4.54,2.62,.2,MAT_SAND);
  for(const s of sides){
    // The brass feet on the exterior uprights reach x = ±2.4975.
    solid(s*2.35,-.15,-.19,.3,2.58,6.9,MAT_SAND);
    solid(s*1.714,-.12,3.606,1.348,2.64,.91,MAT_SAND);
    for(const d of [-3.91,3.91])solid(s*3.065,-.15,d,.65,2.65,.23);
  }
  solid(-1.789,.02,-1.85,.696,.72,2.48);
  solid(1.789,.026,-1.24,.818,.48,2.35);
  solid(0,.04,-2.88,2.31,.82,.84);
  // Keep streamed meadow blades and planted clumps outside the canvas.
  w.paths.push([p.x,z,3.04,4.03]);
  w.world.tent(p.x,z,0,canvas,'medic',undefined,true);
  // Keep atlas lettering only. The mortised frame replaces the default backing.
  sign({...f,box(){}},p.name,0,2.979,4.02,2.38);
  if(!GeoAcc.geometryEnabled)return;
  if(!MedicFinish){const medicBindings={...acornBindings,Architecture,finish,medicalPalette};
var MedicSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{medicalPalette:t,Architecture:n,finish:r,attribute:i,mix:a,smoothstep:o,texture:s,uv:c,vec2:l,vec3:u,DataTexture:d,RedFormat:f,LinearFilter:p,LinearMipmapLinearFilter:m,RepeatWrapping:h}=medicBindings,g={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},_=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function v(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function y(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function b(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*_(l,1.23),s+=.24*_(l-.39,.1)-.46*_(l-.295,.095)-.59*_(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*_(u,.04)*_(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*_(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new d(e,256,128,f);return n.wrapS=n.wrapT=h,n.magFilter=p,n.minFilter=m,n.generateMipmaps=!0,n.needsUpdate=!0,n}let x={...g,canvas:{...g.canvas,tint:[1.015,.97,.9]},brass:{...g.brass,tint:[1.05,.96,.86]}},{gold:S,brass:C,iron:w}=t;return e.Pavilion=class extends n{part(...e){let t=this.vertexCount,n=e[7],i=e[10];super.part(...e);let a=n===S||n===C||i===r.brass?`brass`:n===w||i===r.iron?`iron`:i===r.timber||i===r.end||i===r.planks?`timber`:i===r.cloth?`canvas`:void 0;a&&y(this,t,a,x)}fabric(e){y(this,e,`canvas`,x);for(let t=e*3;t<this.pos.length;t+=3){let e=Math.abs(this.pos[t]),n=this.pos[t+1],r=this.pos[t+2],i=_(n-4.21+.583*e,.36),a=_(r-Math.round(r/1.95)*1.95,.57),o=Math.abs(this.nor[t])*_(r-3.8,.8)*_(n-1.3,1.6),s=1-i*(.22*a+.17*_(e-2.62,.32))-.23*o;this.col[t]*=s,this.col[t+1]*=s,this.col[t+2]*=s}}shade(e,t,n,r){let i=_(r-4,.86),a=i*_(Math.abs(t)-2.13,.87),o=_(t+1.79,.71)*_(r+1.85,2.12),s=Math.max(_(n-.797,.17),_(n-1.307,.17),_(n-1.817,.17)),c=_(t,1.53)*_(r+2.88,.87),l=_(t-1.74,.67)*_(r+1.24,2),u=.37*o*s+.38*c*_(n-.92,.18)+.32*l*_(n-.48,.18)+.4*a*_(n-.565,.15)+.39*(o+l+c+a)*_(n-.08,.22),d=i*(.36*_(n-2.65,.4)*_(t,2.21)+.24*_(Math.abs(t)-1.1,.32))+.29*_(Math.abs(t)-2.16,.54)*_(n-2.42,.47),f=v(x,d,u,this.nor[e+1]),p=.28*a*_(n-1,.89)+.27*c*_(n-1.41,1.14)+.22*o+.14*l;this.col[e]*=f*(1+p),this.col[e+1]*=f*(1+.83*p),this.col[e+2]*=f*(1+.58*p)}},e.pavilionWash=function(e){if(typeof document>`u`)return;let t=e.material,n=t.clone(),r=b(),i=c(),u=o(.48,.52,i.x).oneMinus().mul(o(.48,.52,i.y)),d=s(r,i.mul(l(2,2))).r.sub(.5).mul(u).mul(x.timber.grain);n.colorNode=t.colorNode.mul(d.add(1)),n.roughnessNode=a(t.roughnessNode,x.timber.roughness,u.mul(.68)),n.name=`Infirmary - chestnut wash`,e.material=n,e.geometry.addEventListener(`dispose`,()=>{r.dispose(),n.dispose()})},e})({});
MedicFinish=MedicSix}
const a=new MedicFinish.Pavilion(true),k=medicalKit(a);
  const {block,b,bolt,cross}=k;
  const cloth=(...args)=>{const first=a.vertexCount;k.cloth(...args);a.fabric(first)};
  const weave=(...args)=>{const first=a.vertexCount;k.weave(...args);a.fabric(first)};

  const beam=(x       ,y       ,u       ,v       ,d       ,h       ,depth       ,c       )=>
    block((x+u)/2,(y+v)/2,d,Math.hypot(u-x,v-y),h,depth,c,Math.atan2(v-y,u-x));
  const wind=(first       ,base       ,scale       )=>markStreet(a,first,'cloth',base,scale);
  // Deep mortised lintel behind the sign atlas.
  block(0,2.979,3.958,2.706,.636,.211,oak);
  block(0,2.979,4.044,2.487,.521,.112,shadow);
  for(const t of sides){
    block(0,2.979+t*.244,4.117,2.428,.042,.056,brass);
    block(t*1.234,2.979,4.107,.092,.544,.094,brass);
    block(t*.954,3.193,3.903,.144,.429,.141,shadow);
  }
  const peak=4.21,rise=1.68;
  for(const s of sides){
    const roof=(u       ,v       )=>pavilionRoof(s,u,v);
    cloth(12,20,roof,canvas);
    for(const d of [.025,.25,.5,.75,.975]){
      cloth(10,2,(u,v)=>{const [x,y,z]=roof(u,d+(v-.5)*.009);return [x,y+.013+.021*sin(PI*v),z]},0xb99265);
    }
    for(const y of [.28,2.24])block(2.381*s,y,-.228,.106,.121,6.451,green);
    for(const d of [-3.38,0,2.96]){
      block(2.379*s,1.231,d,.176,2.678,.194,oak);
      for(const y of [.21,2.31])block(2.394*s,y,d,.207,.15,.234,brass);
    }
    cloth(2,20,(u,v)=>{const [x,y,d]=roof(.91+.09*u,v);return [x,y+.021,d]},green);
    cloth(1,20,(u,v)=>{const [x,y,d]=roof(.908+.012*u,v);return [x,y+.031,d]},gold);
    cloth(24,4,(u,v)=>[s*(2.226+.021*sin(31*u+v)+.029*sin(PI*v)),2.8-2.94*v,3.184-6.644*u],0xb79a78);
    block(2.084*s,2.512,-.146,.221,.226,6.613,oak);
    for(const t of sides){
      const d=t*3.89,post=t>0?2.96:-3.391;
      beam(0,peak,s*2.916,2.505,d,.289,.341,oak);
      beam(0,peak+.135,s*2.916,2.64,d,.052,.357,brass);
      beam(0,peak-.171,s*2.78,2.437,d,.132,.293,green);
      block(s*2.15,1.23,post,.344,2.79,.372,oak);
      for(const y of [.204,2.32])block(s*2.15,y,post,.394,.204,.417,brass);
      block(2.15*s,2.16,post,.407,.292,.418,shadow);
      block(2.15*s,.348,post,.393,.37,.412,oak);
      beam(2.15*s,1.81,1.583*s,2.466,post,.201,.22,oak);
      block(2.905*s,2.536,d,.124,.243,.295,shadow,-s*.53);
      for(const u of [.602,.954]){
        const x=2.88*u*s,y=peak-rise*u;
        block(x,y,d,.242,.401,.424,brass,-s*.53);
        bolt(x,y,d+t*.222,.099);
      }
    }
  }
  for(const t of sides){
    cloth(16,3,(u,v)=>[(u-.5)*5.61,2.39+(1-v)*(1.82-3.34*abs(u-.5)),t*(3.79+.022*sin(22*u)*v)],canvas);
    block(0,2.467,3.282*t,4.55,.198,.24,shadow);
    turned(a,'y',0,peak,t*3.91,[[-.13,.106],[.091,.151],[.26,.014]],6,gold);
  }
  cloth(16,4,(u,v)=>[4.41*(u-.5),2.56-2.68*v,-3.436+.036*sin(33*u+v)],0xbda581);
  // The escutcheon sits proud of the gable and clears the whole lettering strip.
  const outline=[[-.468,.246],[0,.478],[.468,.246],[.468,-.104],[.393,-.262],[.25,-.351],[0,-.461],[-.25,-.351],[-.393,-.262],[-.468,-.104]];
  block(0,3.719,3.998,.336,1.129,.253,shadow);
  for(const [d,r,c] of [[4.108,1.176,shadow],[4.185,1.123,brass],[4.222,1.048,gold],[4.237,.979,green]]){
    loft(a,[[d-.132,r*.93],[d-.048,r],[d-.012,r*.99],[d,r*.964]].map(([z,k])=>
      outline.map(([x,y])   =>[x*k,3.765+y*k,z])),c,{capStart:true,capEnd:true});
  }
  block(0,3.793,4.276,.159,.46,.081,ivory);
  block(0,3.793,4.286,.455,.153,.081,ivory);
  // Two swept branches, with a central rib on each lanceolate leaf.
  for(const s of sides){
    const branch=(t       )=>[s*.389*sin(t),3.364+.49*(1-cos(t))];
    for(let i=0;i<8;i++){
      const t=.045+i*.18,[x,y]=branch(t),[u,v]=branch(t+.18);
      beam(x,y,u,v,4.267,.012,.013,brass);
      for(const side of sides){
        const angle=t+.56*side,dx=s*cos(angle),dy=sin(angle),length=.146-.004*i;
        if(i===7&&side===1)continue;
        const leaf=(f       ,w       ,h       )   =>[x+dx*f*length-dy*w,y+dy*f*length+dx*w,4.269+h];
        loft(a,[[.01,.002],[.44,.026],[.76,.018],[1,.001]].map(([f,w])=>
          [leaf(f,-w,.005),leaf(f,0,w),leaf(f,w,.005),leaf(f,0,-.003)]),side===1?brass:gold);
      }
    }
    block(s*1.258,2.98,4.12,.118,.559,.113,oak);
    for(const t of sides){
      block(s*1.218,2.979+t*.225,4.161,.203,.152,.077,iron);
      block(s*1.164,2.979+t*.185,4.201,.154,.047,.038,brass,s*t*.76);
      bolt(s*1.252,2.979+t*.241,4.21);
    }
    block(-3.74+s*.546,1.49,4.42,.158,3.34,.161,oak);
    for(const y of [.133,2.962,3.139])block(-3.74+s*.546,y,4.42,.206,.183,.205,brass);
    turned(a,'y',-3.74+s*.546,3.21,4.42,[[-.04,.114],[.033,.142],[.084,.133],[.21,.017]],5,gold);
  }
  block(-3.74,2.969,4.42,1.371,.159,.173,shadow);
  let start=a.vertexCount;
  const flag=(u       ,v       )   =>[-3.74+.876*(u-.5),2.955-v*(1.52+.29*(1-abs(2*u-1)))-.061*sin(PI*u)*(1-v),
    4.45+.053*sin(10*u+v)+.061*v];
  weave(20,9,flag,canvas,(u,v)=>.83+.13*sin(10*u+v)-.22*(1-v)**6);
  weave(20,2,(u,v)=>{const [x,y,d]=flag(u,.886+.114*v);return [x,y,d+.012]},green,(_,v)=>1-.3*v);
  cloth(20,1,(u,v)=>{const [x,y,d]=flag(u,1);return [x,y,d+.012-.052*v]},green);
  // Sew the emblem onto the sagging cloth instead of floating a flat
  // cross in front of the deepest fold. Split at the junctions.
  for(const [left,right,top,bottom] of [[.391,.609,.299,.51],[.16,.84,.51,.697],[.391,.609,.697,.898]]){
    weave(right-left>.3?18:6,4,(u,v)=>{
      const q=left+(right-left)*u;
      const drop=(top+(bottom-top)*v-.061*sin(PI*q))/(1.52+.29*(1-abs(2*q-1))-.061*sin(PI*q));
      const [x,y,d]=flag(q,drop);
      return [x,y,d+.013];
    },green,()=>1);
  }
  wind(start,2.95,.029);
  // Pin the two selvages. The maximum wind shader offset is just over
  // five times the packed weight. Preserve clearance to the right post.
  const tags=streetTags.get(a);
  if(tags)for(let i=start;i<a.vertexCount;i++){
    const u=(a.pos[i*3]+3.74)/.438;
    const panel=Math.trunc(tags[i]);
    tags[i]=panel+(tags[i]-panel)*Math.max(0,1-u*u)*.57;
  }
  start=a.vertexCount;
  const sag=(u       )=>abs(sin(PI*8*u))**.89;
  const awning=(u       ,v       )   =>{
    const wave=sag(u),pull=sin(PI*v*.76);
    return [(u-.5)*5.71,2.628+.077*cos(PI*2*(u-.5))-v*(.249+.104*wave+.019*sin(23*u)),
      3.938+.189*v+pull*(.074+.064*wave)];
  };
  weave(64,6,awning,green,(u,v)=>.6+.37*sin(PI*v)+.24*sag(u)-.094*cos(33*u));
  weave(64,2,(u,v)=>{const [x,y,d]=awning(u,1);return [x,y+.01-.054*v,d+.01+.017*sin(PI*v)]},gold,(_,v)=>1-.42*v);
  cloth(64,1,(u,v)=>{const [x,y,d]=awning(u,1);return [x,y-.044,d+.01-.085*v]},brass);
  for(let j=0;j<=8;j++){
    const [x,y,d]=awning(j/8,.594);
    block(x,y,d+.009,.026,.111,.027,brass);
    bolt(x,y-.033,d+.024,.043);
  }
  wind(start,2.712,.035);
  for(const s of sides){
    start=a.vertexCount;
    // Flare outwards around a fixed 2.08 m clear passage.
    const wave=(u       ,v       )=>sin(PI*(5.6*u+.21*v+s*.064+.115*sin(PI*u)));
    const gather=(v       )=>Math.exp(-((v-.563)**2)*24);
    const drape=(u       ,v       )   =>{
      const g=gather(v),r=wave(u,v),width=1.379-.148*v-.771*g;
      const inner=1.043+.041*v+.335*g;
      // Pull the skirt behind the rear hinges. Keep the inner hem flowing
      // towards the player, with a smooth transition under the band.
      const x=inner+u*width;
      const skirt=Math.min(1,Math.max(0,(v-.344)*5.9));
      const tuck=Math.min(1,Math.max(0,(x-1.168)*4.41))*skirt;
      const front=3.647+(.163-.114*g)*r+.111*sin(v*PI*2)+.047*cos(5*u)+.071*(1-v)**3;
      return [s*x,2.52-2.403*v+(.024*r+.009*sin(9*u))*v,
        front*(1-tuck)+(3.354+.064*r)*tuck];
    };
    const shade=(u       ,v       )=>.93+.229*wave(u,v)-.162*gather(v)-.237*(1-v)**7;
    weave(28,18,drape,canvas,shade);
    weave(28,3,(u,v)=>{const [x,y,d]=drape(u,.919+.081*v);return [x,y,d+.014+.014*sin(PI*v)]},
      0xe1c79f,(u,v)=>shade(u,.919+.081*v));
    cloth(28,1,(u,v)=>{const [x,y,d]=drape(u,1);return [x,y,d+.014-.062*v]},0xae895e);
    for(const edge of [0,1])cloth(1,18,(u,v)=>{const [x,y,d]=drape(edge,v);return [x,y,d-.057*u]},0xbca17b);
    wind(start,2.52,.003);
    loft(a,[[.999,.978],[1.027,1.01],[1.195,1],[1.229,.959]].map(([y,r])=>
      Array.from({length:16},(_,j)   =>{
        const t=j*PI/8;
        return [s*(1.674+.352*r*cos(t)),y+.046*cos(t),3.382+.167*r*sin(t)];
      })),green,{capStart:true,capEnd:true});
    cross(1.674*s,1.117,3.562,.158);
  }
  // Reinforced lower hem and cross on the outward-facing back panel.
  block(0,.23,-3.526,4.26,.244,.092,green);
  block(0,2.352,-3.546,4.26,.16,.117,oak);
  for(const s of sides)block(s*1.262,1.29,-3.52,.106,2.23,.107,oak);
  cross(0,1.346,-3.511,.91,green);
  a.tierSince(0,0);
  const skyline=a.vertexCount;
  for(const s of sides){
    for(const d of [-3.391,0,2.96]){
      // The centre rafter bears on the outside post, clear of the cot.
      if(d===0)block(s*2.22,2.464,0,.384,.133,.163,oak);
      beam(0,3.949,2.72*s,2.316,d,.139,.15,shadow);
      if(d===0)beam(2.272*s,1.873,1.32*s,2.446,d,.142,.162,oak);
    }
    block(s*2.161,.084,-.151,.158,.266,6.441,shadow);
    for(const d of [3.91,-3.91]){
      const x=s*3.29;
      beam(2.767*s,2.474,x,.406,d,.04,.039,0xc89b5a);
      block(x,.165,d,.143,.544,.142,oak);
      block(x,.349,d,.175,.137,.176,brass);
      for(let j=0;j<3;j++)block(x,.429+j*.034,d,.172,.035,.17,0xd1a962);
    }
    k.lantern(s*1.576,1.957,4.236);
    block(s*1.576,2.501,4.218,.067,.048,.106,iron);
    // Lash the folded wall and carry the truss right to its socket.
    block(s*1.366,2.419,-.151,.143,.163,6.589,oak);
    block(s*1.966,2.473,-3.22,.206,.229,.211,brass);
  }
  block(0,4.032,0,.188,.152,7.89,oak);
  // A level subfloor closes the spaces under the irregular plank bevels.
  b(0,-.106,0,4.427,.283,7.105,shadow,0,UNIT.box,0,finish.plain);
  let edge=-3.49;
  for(let j=0;j<14;j++){
    const width=.5+.033*cos(j*PI);
    block(0,.012,edge+width/2,4.41,.129,width-.006,[oak,0x865337,0x855034][j%3]);
    edge+=width;
  }
  b(0,-.056,4.107,2.363,.154,1.267,shadow,0,UNIT.box,0,finish.plain);
  for(let j=0;j<3;j++)block(0,.009-.012*j,3.708+j*.411,2.383,.147,.417,0x915c38);
  for(const s of sides)bolt(s*1.054,.031,4.733,.046);
  block(0,.084,.48,1.815,.043,4.832,shadow);
  const rug=(u       ,v       )   =>[(u-.5)*(1.788+.014*cos(14*v)),.113+.004*sin(19*v+u),.48+(v-.5)*4.78+.009*sin(14*u)];
  weave(8,12,rug,green,(u,v)=>.77+.129*cos(7*u)+.088*sin(v*8));
  for(const s of sides){
    block(.833*s,.122,.48,.039,.009,4.649,gold);
    block(0,.122,.48+2.298*s,1.7,.009,.046,gold);
    for(const t of sides)block(.76*s,.126,.48+2.221*t,.179,.011,.133,brass);
  }
  for(const [x,y,d] of [[.799,.126,.248],[.253,.129,.799]])
    b(0,y,.48,x,.006,d,ivory,0,UNIT.box,0,finish.plain);
  k.chest(2.04,0,3.947,.941,.555,.788);
  k.chest(2.211,.572,4.012,.882,.549,.738);
  k.chest(-2.159,0,3.958,.901,.57,.743);
  a.tierSince(skyline,0);
  start=a.vertexCount;
  k.cot(1.74,-1.24);
  k.cabinet();
  k.chest(-2.32,.585,3.951,.48,.288,.392);
  k.bandages(-2.31,.892,3.964);
  for(const s of sides){
    k.lantern(s*.916,2.072,-2.744,.76);
    block(s*.916,2.513,-3.224,.106,.124,.107,oak);
    block(s*.916,2.49,-3.059,.121,.127,.739,oak);
    for(const d of [-1.94,1.94]){
      beam(2.776*s,2.465,3.29*s,.33,d,.031,.031,0xc89b5a);
      block(3.29*s,.106,d,.118,.497,.122,oak);
      block(3.29*s,.302,d,.141,.082,.147,brass);
    }
    for(let j=0;j<4;j++){
      const x=s*(2.58+j*.315),d=4.394+.218*sin(9*j);
      b(x,.015,d,.544,.203,.443,0x746562,j*.14,cutBlock(j),0,finish.stone);
    }
  }
  // A short apron of nearly flush, staggered paving stones.
  for(let row=0;row<2;row++)for(let j=0;j<7;j++){
    const x=(j-3)*.734+.168*row;
    b(x,-.054+.004*cos(j),5.14+row*.46,.723,.143,.445,0x907666,.012*sin(j),cutBlock(17+j+row*7,false,true),0,finish.stone);
  }
  a.tierSince(start,1);
  start=a.vertexCount;
  k.supplies();
  // Portable water jug, linen hamper and a pair of prepared instruments.
  turned(a,'y',.501,.92,-3.164,[[0,.078],[.13,.112],[.199,.102],[.223,.057],[.29,.053],[.313,.072]],10,0x638379);
  for(const t of sides)block(.251+t*.032,.982,-2.717,.016,.015,.213,iron);
  turned(a,'y',-1.78,.798,-1.365,[[0,.174],[.136,.223],[.164,.226],[.18,.192]],10,0x986638);
  k.linen(-1.776,.958,-1.365,.354,.089,.315);
  for(let i=0;i<4;i++)k.linen(-1.778,1.445+i*.074,-1.365,.451,.076,.377,ivory);
  for(let j=0;j<9;j++){
    const x=2.79*(j/4-1);
    beam(x*.08,4.033,x,2.593,3.84,.021,.029,0xc19866);
  }

  const herbs=a.vertexCount;
  for(const s of sides)for(let j=0;j<9;j++){
    const x=s*(2.65+.194*j),d=4.46+.37*sin(4*j);
    for(let i=0;i<5;i++)b(x+.096*sin(i*5),.11,d+.112*cos(i*5),.082,.25+.112*sin(i),.064,
      i%2?0x65792c:0x425928,(i-2)*.45,UNIT.ico,.4*cos(i),finish.leaf);
    if(j%2===0){
      const h=.28+.144*cos(3*j);
      b(x,h*.5,d,.016,h,.018,green);
      for(let i=0;i<5;i++)b(x+.035*sin(i*2.51),h+.04*i,d+.033*cos(i*2.51),.074,.096,.071,
        j%3?0x9964bc:ivory,i,UNIT.ico,0,finish.plain);
    }
  }
  markStreet(a,herbs,'flower',0,.29);
  a.tierSince(start,2);
  const pool=(x       ,y       ,z       )=>Math.max(0,1-(x*x+y*y+z*z)*.446)**2;
  const fall=(v       ,r       )=>Math.max(0,1-abs(v)/r);
  const light=(x       ,y       ,d       )=>pool(abs(x)-1.58,y-1.96,d-4)+pool(abs(x)-.92,y-2.072,d+2.74);
  a.indirect((x,y,d)=>.118+.411*light(x,y,d)+.13*fall(d+1,3.9)*fall(y-1.41,1.91));
  for(let i=0;i<a.pos.length;i+=3){
    const x=abs(a.pos[i]),y=a.pos[i+1],d=a.pos[i+2],lamp=light(x,y,d);
    const under=fall(y-2.385,.425)*fall(d-3.574,.652);
    const corner=fall(x-2.19,.61)*fall(d+3.35,1.26);
    const base=fall(y,.36)*(.14+.29*fall(x-1.905,.871));
    const shelf=fall(x-1.8,.51)*fall(d+1.87,1.89)*fall(y-1,.97);
    const ao=(1-base)*(1-.39*under)*(1-.44*corner)*(1-.23*shelf)*(a.nor[i+1]<-.48?.685:1);
    const sky=fall(y-3.416,1.252)*Math.max(0,a.nor[i+1]);
    const warm=fall(d+2.78,2.36)*fall(y-1.6,1.92);
    const transmission=fall(d-3.66,.32)*fall(x-1.6,1.08)*fall(y-1.32,1.58);
    for(let j=0;j<3;j++)a.col[i+j]*=ao*([1,.99,.997][j]+lamp*[.47,.196,.029][j]+
      (warm+transmission)*[.37,.151,.006][j]+sky*.082);
    a.shade(i,a.pos[i],y,d);a.pos[i]+=p.x;a.pos[i+1]+=f.y0;a.pos[i+2]+=z;
  }
  const mesh=a.mesh(),g=mesh.geometry;
  MedicFinish.pavilionWash(mesh);mesh.name='Infirmary';
  Object.assign(g.userData,{skyline,detailScale:.42,lowDetailScale:.26});
  let count=0;
  mesh.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,Math.min(count,g.userData.ranges[0]))};
  mesh.onAfterShadow=()=>g.setDrawRange(0,count);
  w.world.scenery.add(mesh);
  if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
}
;return infirmary})();

const AcademyBuild=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;class Architecture extends z{indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}const Color=oe,site=Ve,BUILDING_OFFSET=Ue,streetTags=v,markStreet=y;const tri=l,lodgeArt=a=>getLodgeArt().lodgeArt(a),artisanKit=An,ceremony=bi,pennon=an;const {academyPreview,pathDepth,trenchDepth,laneFloor,towers,towerZ,deckHeight}=(()=>{const academyPreview = true;
function trenchDepth(x, z) {
    return z === -22.5 && (x === -52.5 || x === -50) ? 1.08 : 0;
}
const towers = [
    -48.69,
    -35.31
];
const towerZ = -31.64, deckHeight = 8.92;
function pathDepth(x, z) {
    if (x !== -42.5 && x !== -40) return 0;
    if (z === -2.5) return x === -42.5 ? .155 : .043;
    if (z === -5) return x === -42.5 ? .102 : .072;
    if (z === -7.5) return x === -42.5 ? .067 : .024;
    if (z === -10) return x === -42.5 ? .116 : .057;
    return 0;
}
function laneFloor(x, z) {
    const x0 = 2.5 * Math.floor((x - 42) / 2.5), z0 = 2.5 * Math.floor(z / 2.5);
    const u = (x - 42 - x0) / 2.5, v = (z - z0) / 2.5;
    const left = pathDepth(x0, z0), right = pathDepth(x0 + 2.5, z0);
    const back = pathDepth(x0, z0 + 2.5), far = pathDepth(x0 + 2.5, z0 + 2.5);
    return -(u + v <= 1 ? left + (right - left) * u + (back - left) * v : far + (back - far) * (1 - u) + (right - far) * (1 - v));
}
;return {academyPreview,pathDepth,trenchDepth,laneFloor,towers,towerZ,deckHeight}})();
const {approachGround}=(()=>{const noise = (i, j)=>hash2(i, j, 818);
const basinX = -.5, basinZ = -2.5;
function paving() {
    const cells = [];
    let edge = 1.38;
    for(let i = 0; edge > -12.34; i++){
        const h = .627 + .4 * noise(i, 41), z = edge - h / 2;
        const half = 2.57 + .49 * noise(i, 14) + .21 * Math.cos(z * .93);
        const count = i % 3 === 0 ? 5 : 4;
        const boundaries = Array.from({
            length: count + 1
        }, (_, j)=>half * (2 * j / count - 1) + (j && j < count ? .54 * (noise(i, j) - .5) : 0));
        for(let j = 0; j < count; j++){
            const x = (boundaries[j] + boundaries[j + 1]) * .5, w = boundaries[j + 1] - boundaries[j];
            if ((j === 0 || j === count - 1) && noise(i, 42 + j) < .27) continue;
            if (Math.abs(x - basinX) < w * .5 + .38 && Math.abs(z - basinZ) < h * .5 + .23) continue;
            cells.push({
                x,
                z,
                w: w - .027,
                h: h - .033,
                seed: 19 * i + j
            });
        }
        edge -= h;
    }
    return cells;
}
function approachGround(a, art) {
    const { b } = art;
    const bed = a.vertexCount;
    for(let i = 0; i < 23; i++)for(let j = 0; j < 42; j++){
        const X = (i - 12) / 3.2 - .5, Z = -12.5 + j / 3.2;
        const half = 3.07 + .16 * Math.cos(Z * 1.73) + .19 * Math.cos(Z * .62);
        if (Math.abs(X + .156) > half + noise(i, j) * .43) continue;
        const point = (u, v)=>{
            const x = X + u / 3.2, z = Z + v / 3.2;
            return [
                x,
                laneFloor(x, z) + .005,
                z
            ];
        };
        const p = point(0, 0), q = point(1, 0), r = point(1, 1), s = point(0, 1);
        const damp = 1 - Math.min(1, Math.hypot(X + .5, Z + 2.5) * .66);
        const value = (.79 + noise(i, j) * .18) * (1 - .38 * damp);
        const tone = Math.abs(X) > 2.54 ? 0x966739 : 0x815539;
        tri(a, p, s, q, tone, value);
        tri(a, q, s, r, tone, value);
    }
    a.paint(bed, 3, (x, _, z)=>[
            x / 8,
            z / 14 + .39
        ]);
    const cells = paving();
    for (const { x, z, w, h, seed } of cells){
        const n = a.vertexCount;
        const crown = .035 + .014 * noise(seed, 44);
        const face = [
            [
                -.5,
                -.32
            ],
            [
                -.394,
                -.5
            ],
            [
                .382,
                -.5
            ],
            [
                .493,
                -.37
            ],
            [
                .5,
                .302
            ],
            [
                .38,
                .5
            ],
            [
                -.321,
                .5
            ],
            [
                -.5,
                .31
            ]
        ];
        const ring = (scale, y)=>face.map(([u, t], i)=>{
                const X = x + w * (u * scale + .034 * (noise(seed, i) - .5)), Z = z + h * (t * scale + .022 * (noise(i, seed) - .5));
                return [
                    X,
                    laneFloor(X, Z) + y + .009 * (noise(seed, i + 22) - .5),
                    Z
                ];
            });
        const top = ring(.89, crown), lip = ring(.966, crown - .023), foot = ring(.966, -.049);
        const tone = [
            0x986744,
            0x845339,
            0x896055,
            0x97694f,
            0x6c4943,
            0xb07a4b,
            0xa47860
        ][seed % 7];
        const centre = [
            x,
            laneFloor(x, z) + crown + .009,
            z
        ];
        for(let i = 0; i < 8; i++){
            const j = (i + 1) % 8;
            tri(a, centre, top[j], top[i], tone, .91 + .105 * noise(seed, i));
            quad(a, top[i], top[j], lip[j], lip[i], i < 4 ? 0xd1a776 : 0x765349);
            quad(a, lip[i], lip[j], foot[j], foot[i], 0x563d35);
        }
        a.paint(n, 3, (u, _, v)=>[
                (u - x) / w * (seed % 2 ? 1 : -1),
                (v - z) / h
            ]);
        for(let j = 0; j < 6; j++){
            const i = (seed + j * 3) % 8, p = top[i], q = top[(i + 1) % 8];
            const point = (s, t)=>[
                    0,
                    1,
                    2
                ].map((k)=>centre[k] * (1 - s) + s * (p[k] * (1 - t) + q[k] * t) + (k === 1 ? .002 : 0));
            const v = .39 + noise(seed, j) * .48;
            tri(a, point(v, .12), point(v, .94), point(v + .046, .75), j % 2 ? 0x80584c : 0xce9e6e);
            if (!j && seed % 3 === 1) {
                tri(a, point(.39, .49), point(.98, .47), point(.99, .56), 0x513c39);
                tri(a, point(.71, .5), point(.74, .52), point(.54, .86), 0x513c39);
            }
        }
    }
    const rim = [], mud = [], outer = [];
    for(let i = 0; i < 27; i++){
        const t = 2 * Math.PI * i / 27, r = .86 + .14 * noise(i, 90);
        const dx = .611 * r * Math.cos(t), dz = .346 * r * Math.sin(t);
        rim.push([
            basinX + dx,
            -.116,
            basinZ + dz
        ]);
        const u = basinX + dx * 1.12, v = basinZ + dz * 1.12;
        mud.push([
            u,
            Math.max(-.113, laneFloor(u, v) + .008),
            v
        ]);
        const x = basinX + dx * 1.28, z = basinZ + dz * 1.28;
        outer.push([
            x,
            laneFloor(x, z) + .007,
            z
        ]);
    }
    for(let i = 0; i < rim.length; i++){
        const k = (i + 1) % rim.length, p = rim[i], q = rim[k];
        tri(a, [
            basinX,
            -.116,
            basinZ
        ], q, p, i < 12 ? 0x465673 : 0x7093b7);
        quad(a, p, q, mud[k], mud[i], 0x593c33);
        quad(a, mud[i], mud[k], outer[k], outer[i], 0x735341);
    }
    for(let j = 0; j < 8; j++){
        const x = basinX - .24 + noise(j, 9) * .27, z = basinZ - .142 + .035 * j;
        const w = .09 + .22 * noise(j, 65);
        tri(a, [
            x,
            -.114,
            z
        ], [
            x + w * .38,
            -.114,
            z + .016
        ], [
            x + w,
            -.114,
            z
        ], j % 2 ? 0xe7dac3 : 0x9daecd);
    }
    for(let i = 0; i < 382; i++){
        const s = i % 2 ? 1 : -1, z = .8 - noise(i, 31) * 20.6;
        const x = s * (z > -10 ? 2.68 + noise(i, 7) * 2.53 : 5.51 + noise(i, 8) * 1.22);
        if (z < -5.83 && z > -9.15 && Math.abs(x) > 3.11) continue;
        if (z < -10 && (s < 0 || Math.abs(z + 15) < 2.08 || Math.abs(z + 13) < .73)) continue;
        if (cells.some((c)=>Math.abs(c.x - x) < c.w * .5 + .23 && Math.abs(c.z - z) < c.h * .5 + .14)) continue;
        const k = .49 + noise(i, 6) * .73;
        const f = laneFloor(x, z);
        b(x, f + .008, z, k * .796, .079, .513, 0x919046, 0, UNIT.ico, 0, finish.leaf);
        for(let j = 0; j < 7; j++){
            const u = x + (noise(i, j) - .5) * .412, v = z + (noise(i, j + 21) - .5) * .234;
            const dx = (noise(i, j + 49) - .5) * .44, h = k * (.091 + noise(i, j + 16) * .207);
            const tip = [
                u + dx,
                f + h,
                v - .103
            ], base = [
                u,
                f + .029,
                v
            ];
            const edge = [
                u - .041,
                f,
                v
            ], right = [
                u + .048,
                f,
                v
            ];
            tri(a, edge, base, tip, 0x65902a);
            tri(a, base, right, tip, j % 2 ? 0xafb73a : 0x879632);
            if (i % 6 === 0 && j % 2 === 0) {
                b(u + dx, f + h, v - .103, .079, .123, .079, j === 2 ? 0xdabaff : 0x764abb, j, UNIT.ico);
                b(u + dx, f + h + .055, v - .103, .064, .071, .071, 0xd1b1fe, -j, UNIT.ico);
            }
        }
    }
    for(let i = 0; i < 126; i++){
        const x = (noise(i, 1) - .5) * 11, z = -12.84 - noise(i, 21) * 18;
        if (x < -4.25 && z < -20 && z > -25) continue;
        if (Math.abs(Math.abs(x) - 2) < .41 || Math.abs(z + 20.71) < .34 || Math.abs(z + 30) < .39) continue;
        b(x, -.004, z, .35 + noise(i, 4) * 1.81, .033, .27 + noise(i, 3) * .73, [
            0xb78a5e,
            0xbc9165,
            0x926944,
            0xd1aa75
        ][i % 4], 0, UNIT.ico, 0, finish.stone);
    }
}
;return {approachGround}})();
const {gateCarving}=(()=>{const { iron, ink, brass, gold } = ironwildPalette;
const pi = Math.PI;
const rand = (i, j)=>hash2(i, j, 417);
function gateCarving(a, art) {
    const { b, kit, turn, stone } = art;
    const { disc, rod } = kit;
    const { laurel } = ceremony(a, kit);
    function stock(x, y, z, width, length, depth, r, seed) {
        const first = a.vertexCount;
        const profile = [
            [
                -.5,
                .31
            ],
            [
                -.36,
                .5
            ],
            [
                .32,
                .5
            ],
            [
                .5,
                .34
            ],
            [
                .5,
                -.32
            ],
            [
                .35,
                -.5
            ],
            [
                -.36,
                -.5
            ],
            [
                -.5,
                -.38
            ]
        ];
        const stations = [
            0,
            .056,
            .192,
            .37,
            .53,
            .568,
            .72,
            .913,
            1
        ];
        const points = stations.map((t, j)=>profile.map(([u, v], k)=>[
                    width * (u + .045 * (rand(seed + j, k) - .5) + (j === 5 && k === 2 ? -.139 : 0)),
                    length * (t - .5),
                    depth * (v + .04 * (rand(seed + k, j) - .5) - (j === 5 && k === 2 ? .088 : 0))
                ]));
        const tones = [
            0xb07343,
            0x794125,
            0xa76131,
            0x573225,
            0x794226,
            0x4a2d23,
            0x663721,
            0x4b291c
        ];
        for(let j = 1; j < points.length; j++)for(let i = 0; i < 8; i++){
            const u = points[j - 1], v = points[j], k = (i + 1) % 8;
            quad(a, u[i], u[k], v[k], v[i], tones[i]);
        }
        for(let i = 0; i < 8; i++){
            const k = (i + 1) % 8;
            tri(a, [
                0,
                -length / 2,
                0
            ], points[0][k], points[0][i], 0x49291c);
            tri(a, [
                0,
                length / 2,
                0
            ], points[8][i], points[8][k], 0xb57746);
        }
        a.paint(first, 0, (u, v)=>[
                v / length,
                u / width
            ]);
        for(let i = 0; i < 31; i++){
            const u = rand(seed, i) * .56 - .295, t = rand(seed + 17, i) * .95 - .49;
            const len = Math.min(.49 - t, .062 + rand(i, seed + 9) * .35);
            const w = (i % 5 === 0 ? .032 : .015) * width;
            const at = (k, d)=>[
                    (u + .012 * Math.sin(k * 6 + i) + .028 * k) * width + d,
                    (t + len * k) * length,
                    depth * .524
                ];
            for(let j = 0; j < 5; j++){
                const l = j / 5, h = l + .2;
                quad(a, at(l, 0), at(l, w * Math.sin(pi * l)), at(h, w * Math.sin(pi * h)), at(h, 0), i % 3 ? 0x46251c : 0xc88049);
            }
        }
        for (const side of [
            -1,
            1
        ]){
            const point = (u, v, d = 0)=>[
                    side * width * u,
                    length * v,
                    depth * (.528 + d)
                ];
            const line = [
                [
                    .321,
                    -.29
                ],
                [
                    .22,
                    -.232
                ],
                [
                    .231,
                    -.206
                ],
                [
                    .128,
                    -.14
                ],
                [
                    .147,
                    -.114
                ],
                [
                    .078,
                    -.032
                ]
            ];
            for(let i = 1; i < line.length; i++){
                const [u, v] = line[i - 1], [m, n] = line[i];
                const size = .034 - i * .005;
                for (const edge of [
                    -1,
                    1
                ]){
                    const p = point(u, v), q = point(m, n), r = point(m + size * edge, n), s = point(u + size * edge, v);
                    if (edge * side === 1) quad(a, s, r, q, p, 0x321f1a);
                    else quad(a, p, q, r, s, 0xb7713c);
                }
            }
        }
        for(let i = first * 3; i < a.pos.length; i += 3)for (const data of [
            a.pos,
            a.nor
        ]){
            const u = data[i], v = data[i + 1];
            data[i] = u * Math.cos(r) - v * Math.sin(r);
            data[i + 1] = u * Math.sin(r) + v * Math.cos(r);
        }
        turn(first, x, y, z);
    }
    function arms(x, y, z, k) {
        laurel(x, y - .23 * k, z, .44 * k);
        for (const s of [
            -1,
            1
        ]){
            const point = (v, u)=>[
                    x + (s * v + u) * k,
                    y + (v - s * u) * k,
                    z + .067 + s * .012
                ];
            for(let i = 0; i < 12; i++){
                const v = -.108 + i * .04, t = v + .04;
                const width = (u)=>.027 + .007 * Math.sin(u * 7) + .005 * Math.cos(u * 15);
                quad(a, point(v, -width(v)), point(v, 0), point(t, 0), point(t, -width(t)), 0xffdb75);
                quad(a, point(v, 0), point(v, width(v)), point(t, width(t)), point(t, 0), 0xd48a32);
            }
            tri(a, point(.372, -.04), point(.372, .04), point(.441, 0), 0xffdf89);
            rod(x - s * .233 * k, y - .233 * k, x - s * .093 * k, y - .093 * k, z + .04, .051 * k, brass);
            rod(x - s * .23 * k, y - .034 * k, x - s * .04 * k, y - .224 * k, z + .081, .044 * k, gold);
            disc(x - s * .246 * k, y - .246 * k, z + .065, .084 * k, .072, gold);
        }
    }
    function crest() {
        b(0, 5.897, -7.384, 1.09, .71, .451, iron);
        const shape = [
            [
                -.84,
                .41
            ],
            [
                -.39,
                .49
            ],
            [
                0,
                .68
            ],
            [
                .39,
                .49
            ],
            [
                .84,
                .41
            ],
            [
                .72,
                -.21
            ],
            [
                .53,
                -.46
            ],
            [
                0,
                -.81
            ],
            [
                -.53,
                -.46
            ],
            [
                -.72,
                -.21
            ]
        ];
        const edge = shape.map(([u, v])=>[
                u,
                6.07 + v,
                -7.19
            ]);
        for(let i = 0; i < edge.length; i++){
            const u = edge[i], v = edge[(i + 1) % edge.length];
            quad(a, u, v, [
                v[0],
                v[1],
                -7.404
            ], [
                u[0],
                u[1],
                -7.404
            ], iron);
            tri(a, [
                0,
                6.07,
                -7.404
            ], [
                u[0],
                u[1],
                -7.404
            ], [
                v[0],
                v[1],
                -7.404
            ], 0x643824);
        }
        for (const [j, c] of [
            ink,
            brass,
            0x391a21,
            0x781526
        ].entries()){
            const k = 1 - j * .053;
            const face = shape.map(([u, v])=>[
                    k * u,
                    6.07 + k * v,
                    -7.19 + j * .048
                ]);
            for(let i = 0; i < face.length; i++)tri(a, [
                0,
                6.07,
                -7.14 + j * .048
            ], face[(i + 1) % face.length], face[i], c);
        }
        arms(0, 6.037, -6.932, 1.28);
        for (const s of [
            -1,
            1
        ])for (const [u, v] of [
            [
                .732,
                .326
            ],
            [
                .591,
                -.242
            ],
            [
                .294,
                .466
            ]
        ]){
            disc(u * s, 6.07 + v, -6.992, .068, .073, brass);
        }
    }
    function standard(s) {
        const x = s * 5.54;
        b(x, 4.65, -6.86, .105, 2.16, .105, iron, pi / 2, UNIT.cyl);
        for (const t of [
            -1,
            1
        ]){
            disc(x + t * .99, 4.65, -6.77, .155, .14, brass);
            b(x + t * .65, 4.59, -6.85, .18, .26, .22, brass);
        }
        for (const t of [
            -1,
            1
        ]){
            b(x + t * .59, 4.69, -7.092, .106, .129, .654, iron);
            b(x + t * .59, 4.69, -6.806, .156, .22, .125, brass);
            disc(x + t * .59, 4.69, -6.724, .093, .072, ink);
        }
        const n = a.vertexCount;
        const cols = [
            -.5,
            -.46,
            -.38,
            -.31,
            -.18,
            -.08,
            0,
            .09,
            .19,
            .27,
            .39,
            .46,
            .5
        ];
        const rows = [
            0,
            .14,
            .43,
            .68,
            .84,
            .91,
            .96,
            1
        ];
        const p = (i, j)=>{
            const u = cols[i], v = rows[j];
            const torn = v === 1 && i % 5 === 3 ? .145 : 0;
            return [
                x + 1.71 * u + s * .073 * v * v,
                4.625 - v * (2.932 - .96 * Math.abs(u) * v) + torn,
                -6.85 + (.034 + .131 * Math.abs(u)) * Math.sin(21 * u + .62 * v) + .024 * Math.cos(12 * u + v) + .102 * v
            ];
        };
        for(let i = 0; i < 12; i++)for(let j = 0; j < 7; j++){
            const color = i === 0 || i === 11 || j === 6 ? 0xe8ac52 : [
                0x641328,
                0x83172a,
                0x991c2e,
                0x65122a,
                0x530f21
            ][(i + 2) % 5];
            quad(a, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), color);
        }
        a.paint(n, 8, (u, v)=>[
                (u - x) / 1.9,
                (v - 3.1) / 3.24
            ]);
        const embroidery = a.vertexCount;
        arms(x, 3.36, -6.552, 1.44);
        for(let i = embroidery * 3; i < a.pos.length; i += 3){
            const X = a.pos[i], Y = a.pos[i + 1];
            for(let j = n * 3; j < embroidery * 3; j += 9){
                const U = a.pos[j], V = a.pos[j + 1], dx = a.pos[j + 3] - U, dy = a.pos[j + 4] - V;
                const ex = a.pos[j + 6] - U, ey = a.pos[j + 7] - V, det = dx * ey - dy * ex;
                if (Math.abs(det) < 1e-7) continue;
                const u = ((X - U) * ey - (Y - V) * ex) / det, v = (dx * (Y - V) - dy * (X - U)) / det;
                if (u < -.001 || v < -.001 || u + v > 1.001) continue;
                a.pos[i + 2] = a.pos[j + 2] * (1 - u - v) + u * a.pos[j + 5] + v * a.pos[j + 8] + .073 + .28 * (a.pos[i + 2] + 6.552);
                break;
            }
        }
        markStreet(a, n, 'cloth', 4.65, .044);
    }
    function tail(s) {
        const n = a.vertexCount;
        const p = (i, t)=>{
            const u = i / 16;
            return [
                s * (4.1 + 2.57 * u),
                7.38 + .123 * Math.sin(7 * u) - .224 * u + t * (.76 - .69 * u),
                -8 + .227 * Math.sin(10 * u)
            ];
        };
        for(let j = 0; j < 16; j++)for (const t of [
            -.5,
            0
        ]){
            const l = p(j, t), h = p(j + 1, t), u = p(j + 1, t + .5), v = p(j, t + .5);
            quad(a, l, h, u, v, t ? 0x8a1824 : 0xad2032);
            quad(a, v, u, h, l, 0x791225);
        }
        a.paint(n, 8, (u, v)=>[
                (s * u - 5.37) / 2.57,
                (v - 7.29) / 1.02
            ]);
        markStreet(a, n, 'cloth', 7.78, .216);
    }
    function bastion(s) {
        const x = 4.64 * s;
        stock(x, 3.56, -8, 1.05, 4.94, 1.08, 0, 31 + s);
        stock(s * 3.78, 3.58, -7.93, .5, 2.58, .62, s * .79, 24 + s);
        for (const t of [
            -1,
            1
        ]){
            rod(x, 2.91, x + t * .366, 3.31, -7.457, .069, brass);
            rod(x, 3.189, x + t * .366, 3.59, -7.448, .043, brass);
        }
        disc(x, 3.722, -7.409, .265, .138, iron);
        disc(x, 3.722, -7.327, .149, .061, brass);
        for (const h of [
            1.59,
            4.72,
            5.59
        ]){
            b(x, h, -8, 1.22, .382, 1.28, iron);
            for (const t of [
                -1,
                1
            ]){
                b(x, h + t * .177, -8, 1.24, .057, 1.295, brass);
                disc(x + t * .389, h, -7.321, .189, .144, ink);
                disc(x + t * .389, h, -7.236, .126, .066, brass);
            }
        }
        for(let j = 0; j < 4; j++){
            const bed = .203 + .392 * j;
            stone(x, bed, -8, 1.421 - .068 * j, .399, 1.506 - .052 * j, 23 * j + s);
            const u = 3.94 * s, v = .156 + j * .29;
            stone(u, v, -6.644, 1.256 - .067 * j, .311, 1.123, j + 43 * s);
            const front = -6.072;
            for(let k = 0; k < 6; k++){
                const left = u + rand(j + 31, k) * .69 - .417, mid = v + .185 * (rand(k, j + 6) - .5);
                tri(a, [
                    left,
                    mid,
                    front
                ], [
                    left + .105,
                    mid + .012,
                    front
                ], [
                    left + .021,
                    mid + .041,
                    front
                ], k % 2 ? 0x988375 : 0x645455);
            }
            const y = v - .129;
            quad(a, [
                u - .35,
                y,
                front
            ], [
                u - .214,
                y + .086,
                front
            ], [
                u - .193,
                y + .077,
                front
            ], [
                u - .318,
                y,
                front
            ], 0x40353a);
            tri(a, [
                u - .219,
                y + .07,
                front
            ], [
                u - .21,
                y + .083,
                front
            ], [
                u - .257,
                y + .231,
                front
            ], 0x4c3d39);
            tri(a, [
                u - .203,
                y + .082,
                front
            ], [
                u - .124,
                y + .146,
                front
            ], [
                u - .187,
                y + .08,
                front
            ], 0x503c33);
        }
        stone(x, 5.92, -8, 1.453, .223, 1.471, 41 + s);
        stone(x, 6.31, -8, 1.394, .646, 1.41, 61 + s);
        for(let j = 0; j < 15; j++){
            const u = x + (rand(j, s) - .5) * 1.38, v = rand(j + 7, s) * 1.167;
            b(u, v, -7.287, .122, .11, .089, 0x536329, j, UNIT.ico);
        }
        for (const y of [
            1.59,
            4.72,
            5.59
        ])for (const t of [
            -1,
            1
        ]){
            disc(x + .39 * t, y, -8.686, .191, .157, ink);
            disc(x + .39 * t, y, -8.762, .131, .082, brass);
        }
        standard(s);
        tail(s);
    }
    return {
        stock,
        bastion,
        crest
    };
}
;return {gateCarving}})();
const {academy}=(()=>{const { iron, ink, steel, gold, brass, heart, hot, lit } = ironwildPalette;
const oak = 0x975837, wine = 0x992128, pi = Math.PI, sides = [
    -1,
    1
];
function academy(w, sign) {
    const f = {
        ...w.frame(-42, -7, 0),
        y0: 4
    };
    w.paths.push([
        -52,
        -20,
        4.5,
        12.5
    ]);
    function solid(x, z, l, d, h, y = 0, material = MAT_WOOD) {
        w.col.addBox(x - 42, z, l / 2, d / 2, 0, f.y0 + y, f.y0 + y + h, material);
    }
    const a = new Architecture(true), art = lodgeArt(a), { kit, b, turn, tier, lamp } = art;
    const carving = gateCarving(a, art);
    const { stone, rod, disc, strap } = kit, { laurel } = ceremony(a, kit);
    const { garden, barrel } = artisanKit(a, kit), { crate } = furnishings(a, kit);
    const cut = (x, y, z, l, h, d, c = oak, r = 0)=>b(x, y, z, l, h, d, c, r);
    function blade(x, y, z, r, k) {
        const n = a.vertexCount;
        b(0, .25 * k, 0, .103 * k, .77 * k, .079 * k, steel);
        b(0, .69 * k, 0, .145 * k, .19 * k, .106 * k, steel, 0, UNIT.cone4);
        cut(0, -.27 * k, 0, .074 * k, .32 * k, .078 * k, heart);
        cut(0, -.117 * k, 0, .41 * k, .065 * k, .11 * k, gold);
        disc(0, -.43 * k, 0, .125 * k, .092 * k, brass);
        for(let i = n * 3; i < a.pos.length; i += 3)for (const data of [
            a.pos,
            a.nor
        ]){
            const u = data[i], v = data[i + 1];
            data[i] = u * Math.cos(r) - v * Math.sin(r);
            data[i + 1] = u * Math.sin(r) + v * Math.cos(r);
        }
        turn(n, x, y, z);
    }
    function shield(x, y, z, k) {
        for (const [i, c] of [
            ink,
            gold,
            wine
        ].entries()){
            const d = (1 - i * .092) * k;
            disc(x, y, z + i * .061, d, .15, c);
            cut(x, y - .22 * d, z + i * .061, .66 * d, .66 * d, .134, c, .785);
        }
        laurel(x, y - .22 * k, z + .216, k * .37);
        for (const s of sides)blade(x, y - .02 * k, z + .25, s * .78, k * .55);
    }
    function tower(x, z) {
        solid(x, z, 3.56, 3.52, .36, 4.56);
        for (const s of sides){
            if (x * s > 0) solid(x + s * 1.48, z, .17, 3.06, .92, 4.92);
            solid(x, z + s * 1.48, 3.18, .17, .92, 4.92);
            cut(x + s * .42, 2.54, z + 1.78, .13, 5.08, .15);
            for (const t of sides)solid(x + s * 1.22, z + t * 1.22, .31, .31, 7.89);
        }
        for(let i = 0; i < 16; i++)cut(x, .23 + i * .303, z + 1.79, .92, .095, .126, brass);
        solid(x, z + 1.78, .94, .15, 5.0);
        solid(x, z, 3.6, 3.98, .25, 7.5);
        for (const s of sides)for (const t of sides){
            cut(x + s * 1.22, 3.91, z + t * 1.22, .31, 7.89, .31, heart);
            strap(x + s * 1.22, 4.54, z + t * 1.22, .34, .33, .34);
            rod(x + s * 1.2, 3.30, x + s * .19, 4.75, z + t * 1.22, .25, oak);
        }
        cut(x, 4.74, z, 3.56, .36, 3.52);
        for (const s of sides){
            cut(x, 5.76, z + s * 1.48, 3.34, .18, .2);
            if (x * s > 0) cut(x + s * 1.48, 5.76, z, .2, .18, 3.1);
            cut(x + s * .93, 8.06, z, 2.21, .19, 4.07, wine, -s * .42);
            cut(x + s * .93, 8.06, z + 2.05, 2.54, .157, .135, brass, -s * .42);
            cut(x + s * 1.91, 7.56, z, .19, .28, 4.22, heart);
        }
        cut(x, 8.54, z, .23, .24, 4.28);
        cut(x, 9.12, z, .09, 1.4, .09, iron);
        cut(x + .58, 9.58, z, 1.2, .41, .06, wine, .09);
        pennon(a, kit, x, 5.86, z - 1.36, 1.42);
    }
    function swag(x, end, y, drop) {
        const n = a.vertexCount;
        const p = (u, v)=>{
            const sag = Math.sin(pi * u);
            return [
                x + (end - x) * u,
                y - sag * (drop + .22 * v) - .083 * v,
                -7.32 + .084 * sag + .061 * Math.sin(5 * v)
            ];
        };
        for(let j = 0; j < 14; j++)for(let k = 0; k < 5; k++){
            const u = j / 14, v = k * .2, t = (j + 1) / 14;
            quad(a, p(u, v), p(u, v + .2), p(t, v + .2), p(t, v), [
                0x591221,
                0x861829,
                0xa42634,
                0x781128,
                0xaf7635
            ][k]);
        }
        markStreet(a, n, 'cloth', y, .038);
    }
    swag(-1.61, 1.61, 4.32, .38);
    for (const s of sides){
        swag(s < 0 ? -4 : 1.61, s < 0 ? -1.61 : 4, 4.45, .49);
        disc(1.61 * s, 4.234, -7.14, .22, .19, brass);
    }
    solid(0, -8, 13, .8, 1, 4.34);
    carving.stock(0, 4.8, -8, .81, 13.42, .867, -pi / 2, 73);
    cut(0, 5.14, -8, 13.2, .19, .87);
    for (const s of sides){
        const u = s * 3.78;
        cut(u, 4.833, -7.472, .548, .61, .164, iron);
        for (const t of [
            -1,
            1
        ]){
            disc(u + t * .158, 4.81, -7.35, .127, .119, brass);
            disc(u + t * .158, 4.81, -7.278, .071, .057, ink);
        }
        cut(s * 3.04, 4.86, -8.49, .195, .948, .183, iron);
        for (const h of [
            4.589,
            5.08
        ])disc(s * 3.04, h, -8.602, .125, .09, gold);
    }
    for (const h of [
        4.637,
        4.939
    ])cut(0, h, -8.451, 5.88, .262, .147, heart);
    for (const s of sides){
        const x = s * 4.64;
        solid(x, -8, 1.52, 1.6, 6);
        solid(s * 5.97, -8, 1.13, 1.3, 5.8);
        solid(s * 3.94, -6.644, 1.236, 1.105, 2.43);
        for(let i = 0; i < 9; i++)stone(s * 5.97, .32 + i * .66, -8, 1.31, .67, 1.49, i + 10 * s);
        carving.bastion(s);
        cut(s * 4.11, 6.36, -8, .106, 2.58, .11, iron);
        b(s * 4.11, 7.78, -8, .215, .41, .215, gold, 0, UNIT.cone);
        for(let j = 0; j < 6; j++){
            b(s * 3.42, 4.412 - j * .092, -7.38, j % 2 ? .056 : .111, .149, .068, iron, 0, UNIT.ico);
        }
        lamp(s * 3.42, 3.41, -7.38, 1.36);
        for (const t of [
            -1,
            1
        ]){
            cut(s * 3.42 + t * .237, 3.41, -7.106, .048, .621, .063, iron);
            cut(s * 3.42, 3.41 + t * .307, -7.11, .611, .071, .103, iron);
        }
        for (const t of [
            -1,
            1
        ])rod(s * 3.42, 4.09, s * 3.42 + t * .292, 3.83, -7.35, .047, iron);
        const bowlX = 3.94 * s, bowlZ = -6.644;
        turned(a, 'y', bowlX, 1.181, bowlZ, [
            [
                0,
                .402
            ],
            [
                .071,
                .414
            ],
            [
                .119,
                .351
            ],
            [
                .186,
                .237
            ],
            [
                .324,
                .197
            ],
            [
                .392,
                .355
            ],
            [
                .481,
                .402
            ],
            [
                .711,
                .588
            ],
            [
                .762,
                .59
            ]
        ], 10, 0x382d32);
        for (const [y, k] of [
            [
                1.31,
                .363
            ],
            [
                1.516,
                .304
            ],
            [
                1.905,
                .609
            ]
        ])turned(a, 'y', bowlX, y, bowlZ, [
            [
                -.028,
                k
            ],
            [
                .038,
                k
            ],
            [
                .055,
                k * .955
            ]
        ], 10, brass);
        for(let j = 0; j < 10; j++){
            const t = (j + .5) * pi / 5, u = Math.sin(t), v = Math.cos(t);
            b(bowlX + u * .51, 1.824, bowlZ + v * .51, .094, .32, .107, iron, -u * .44, UNIT.box, v * .44);
            b(bowlX + u * .577, 1.915, bowlZ + v * .577, .099, .1, .102, gold, 0, UNIT.ico);
            const h = .335 + .207 * Math.cos(j * 1.92);
            b(bowlX + u * .281, 1.986 + h * .28, bowlZ + v * .281, .255, h, .249, hot, -u * .32, UNIT.ico);
            b(bowlX + u * .246, 1.974 + h * .267, bowlZ + v * .246, .178, h * .89, .193, lit, -u * .39, UNIT.cone);
        }
        b(bowlX, 2.197, bowlZ, .402, .829, .381, lit, .153, UNIT.ico);
        w.world.pendants.push({
            x: -42 + bowlX,
            y: f.y0 + 2.212,
            z: bowlZ,
            fire: true
        });
        rod(0, 5.89, s * 3.31, 5.14, -7.44, .29, heart);
        rod(0, 6.02, s * 3.31, 5.29, -7.42, .077, gold);
    }
    for (const s of sides){
        const n = a.vertexCount;
        for(let j = 0; j < 6; j++){
            const x = .46 + j * .477;
            const y = 5.798 - j * .11;
            cut(s * x, y, -7.49, .509, .35, .247, j % 2 ? 0x583425 : 0x663325);
        }
        a.paint(n, 0, (x, y)=>[
                s * x / 3.6 - .5,
                y - 5.52
            ]);
        cut(s * 3.436, 4.806, -7.28, .327, 1.415, .249, iron, -s * .14);
        for (const k of [
            -1,
            1
        ]){
            cut(s * (3.385 + .071 * k), 4.79 + k * .571, -7.032, .281, .215, .131, brass, -s * .127);
            disc(s * (3.385 + .071 * k), 4.79 + k * .571, -6.94, .112, .108, ink);
        }
    }
    cut(0, 4.79, -7.43, 6.86, 1.27, .39, heart);
    for (const s of sides){
        for(let j = 0; j < 4; j++)stone(s * 5.72, .177 + j * .358, -6.823, 1.58 - .058 * j, .363, .814, j * 23 + s);
        solid(s * 5.72, -6.823, 1.55, .815, 1.442, 0, MAT_STONE);
    }
    for (const s of sides){
        cut(0, 4.79 + s * .583, -7.19, 6.97, .112, .14, brass);
        cut(s * 3.36, 4.79, -7.15, .22, 1.35, .2, brass, -s * .15);
    }
    sign(f, 'Training Grounds', 0, 4.79, -.249, 6.1, 'foundry');
    carving.crest();
    
    for (const s of sides){
        cut(s * 2.23, 3.31, -33.2, .43, 6.77, .44);
        strap(s * 2.23, 6.3, -33.2, .49, .34, .46);
        tower(towers[s > 0 ? 1 : 0] + 42, towerZ);
    }
    for(let j = 0; j < 24; j++)cut((j - 11.5) * .431, 4.8, towerZ, .424, .24, 1.79, j % 3 ? oak : heart);
    solid(0, towerZ, 10.34, 1.79, .24, 4.68);
    for (const s of sides){
        cut(0, 4.677, towerZ + s * .72, 10.49, .199, .202, heart);
        cut(0, 5.725, towerZ + s * .832, 10.51, .136, .124, oak);
        solid(0, towerZ + s * .832, 10.49, .132, .89, 4.92);
        for(let i = -3; i <= 3; i++){
            cut(i * 1.56, 5.241, towerZ + s * .832, .144, 1.24, .148, heart);
            cut(i * 1.56, 5.827, towerZ + s * .832, .185, .092, .19, brass);
        }
        pennon(a, kit, s * 3.55, 5.71, towerZ + .961, 1.082);
    }
    pennon(a, kit, 0, 6.71, -33.01, 3.22);
    
    solid(-14.2, -20.25, .4, 23, 2.5);
    
    for(let j = 0; j < 7; j++)stone(-13 + j * 1.48, .35, -32, 1.5, .89, .85, j);
    solid(-10, -32, 7, .86, .8);
    for (const x of [
        -12.14,
        -7.42
    ]){
        cut(x, .325, -24.55, .17, 1.55, .19, heart);
        solid(x, -24.55, .18, .23, 1.1);
    }
    cut(-9.78, .51, -24.55, 4.99, .12, .21, iron);
    solid(-9.78, -24.55, 4.99, .2, .56);
    solid(-10, -14, .5, .5, 1.8);
    const cx = -9.9;
    b(cx, .005, -14, 7.49, .28, 7.49, 0x766459, 0, UNIT.cyl16, 0, finish.stone);
    b(cx, .151, -14, 6.65, .05, 6.65, 0xaa7650, 0, UNIT.cyl16);
    solid(cx, -14, 5.5, 5.5, .175, 0, MAT_STONE);
    for(let j = 0; j < 24; j++){
        const n = a.vertexCount;
        stone(0, .13, 3.46, .901, .21, .52, j);
        cut(0, .19, 2.46, .654, .02, .086, 0xe7bd80);
        turn(n, cx, 0, -14, j * pi / 12);
    }
    for (const x of [
        -13,
        -7
    ]){
        cut(x, 1.52, -18.6, .22, 3.12, .24);
        solid(x, -18.6, .25, .25, 3);
    }
    cut(-10, 3, -18.6, 6.44, .31, .34, heart);
    for (const x of [
        -12,
        -8
    ]){
        cut(x, 2.46, -18.6, .057, .87, .057, iron);
        b(x, 1.34, -18.6, .65, 1.57, .65, 0x502d27, 0, UNIT.cyl);
        for (const y of [
            .62,
            1.97
        ])b(x, y, -18.6, .693, .123, .693, brass, 0, UNIT.cyl);
        solid(x, -18.6, .64, .64, 2.12);
    }
    for (const z of [
        -22,
        -28
    ]){
        const x = z === -22 ? -11.91 : -8.98;
        for (const s of sides)cut(x + s * 1.29, .59, z, .2, 1.4, .32, heart);
        for(let j = 0; j < 4; j++)cut(x, .141 + j * .263, z, 2.71, .254, .19);
        for(let j = 0; j < 5; j++)b(x - 1.19 + j * .61, 1.14, z, .88, .44, .71, 0xad9568, .08 * Math.sin(j), UNIT.ico1);
        if (z === -22) {
            for (const side of sides)cut(x + side * 1.29, -.51, z, .21, 1.32, .34, heart);
            for(let j = 0; j < 4; j++)cut(x, -.128 - j * .262, z, 2.74, .27, .202, heart);
        }
        solid(x, z, 2.94, .48, z === -22 ? 2.51 : 1.32, z === -22 ? -1.19 : 0);
    }
    for(let j = 0; j < 6; j++){
        stone(-12, .1 + j * .098, -25 - j * .48, 2.39, .22 + j * .196, .52, j);
        if (!j) stone(-12, -.34, -25, 2.39, .72, .489, 22);
        solid(-12, -25 - j * .48, 2.4, .48, .21 + j * .196, 0, MAT_STONE);
    }
    cut(-12, .55, -29, 2.5, 1.15, 2.9, heart);
    solid(-12, -29, 2.5, 2.9, 1.13);
    for (const x of [
        -13,
        -11
    ]){
        cut(x, 2.47, -29, .29, 2.81, .32);
        solid(x, -29, .3, .32, 3.87);
    }
    cut(-12, 3.81, -29, 2.66, .35, .4);
    for (const s of sides){
        for (const [y, h] of [
            [
                1.63,
                1.03
            ],
            [
                3.54,
                .71
            ]
        ]){
            cut(-12 + 1.17 * s, y, -29, .18, h, 3.12, heart);
            solid(-12 + 1.17 * s, -29, .18, 3.12, h, y - h / 2);
        }
        cut(-12 + s * .868, 2.49, -27.58, .63, 2.71, .19);
        solid(-12 + s * .868, -27.58, .63, .19, 2.71, 1.13);
        cut(-12 + s * 1.15, 2.48, -30.41, .24, 2.7, .26, iron);
    }
    cut(-12, 2.5, -30.48, 2.52, 2.72, .16, heart);
    solid(-12, -30.48, 2.52, .16, 2.72, 1.13);
    cut(-12, 4, -29, 3.09, .22, 3.68, wine);
    solid(-12, -29, 3.09, 3.68, .22, 3.89);
    lamp(-12, 3.36, -30.08, .89);
    for (const s of sides){
        cut(-9.25, -.39, -22.5 + s * 1.61, 3.27, .58, .145, heart);
        solid(-9.25, -22.5 + s * 1.61, 3.27, .145, .58, -.68);
        for(let j = 0; j < 5; j++)cut(-10.76 + .75 * j, -.41, -22.5 + s * 1.5, .107, .83, .13);
    }
    for(let i = 0; i < 9; i++)cut(-10.48 + i * .306, -.989, -22.5, .291, .114, .677, i % 2 ? oak : heart);
    solid(-9.25, -22.5, 2.75, .67, .12, -1.049);
    for (const s of sides)for(let j = 0; j < 4; j++){
        cut(-9.25, -.139 - j * .231, -22.5 + s * 1.45, 3.53, .227, .1, j % 2 ? heart : oak);
    }
    cut(-9.78, -.39, -24.55, 4.99, .87, .191, heart);
    tier(0, 0);
    const skyline = a.vertexCount;
    function dummy(x, z) {
        cut(x, 1.06, z, .18, 2.11, .17);
        cut(x, .21, z, 1.18, .22, .72, heart);
        cut(x, 1.56, z, 2.11, .15, .15);
        for (const s of sides){
            rod(x + s * .44, .24, x, .81, z, .12, oak);
            b(x + s * .41, 1.6, z, .46, .43, .51, iron, 0, UNIT.dome);
            b(x + s * .41, 1.61, z, .49, .09, .54, brass, 0, UNIT.cyl);
        }
        b(x, 1.35, z, .81, .96, .61, iron, 0, UNIT.ico1);
        b(x, 1.77, z, .52, .14, .53, wine, 0, UNIT.cyl);
        b(x, 2, z, .42, .44, .42, heart, 0, UNIT.cyl);
        b(x, 2.08, z, .56, .56, .56, iron, 0, UNIT.dome);
        b(x, 2.09, z, .59, .07, .59, brass, 0, UNIT.cyl);
        disc(x, 1.39, z + .296, .43, .062, wine);
        disc(x, 1.39, z + .34, .2, .04, gold);
        solid(x, z, .78, .64, 2.17);
    }
    dummy(-11.89, -14);
    dummy(-8.24, -15);
    dummy(6.89, -23);
    dummy(-9, -30);
    for (const s of sides){
        for (const z of [
            -13,
            -20.71,
            -30
        ]){
            const x = s * (z === -30 ? 4.8 : z === -13 && s < 0 ? 5.46 : 6.91);
            for(let j = 0; j < 3; j++)stone(x, .15 + j * .29, z, .82, .31, .84, j);
            cut(x, .95, z, .98, .14, .97, heart);
            solid(x, z, .87, .85, 1);
            sign(f, Math.round(-7 - z) + ' M', x, .68, z + 7.35, .84, 'foundry');
            for(let j = 0; j < 12; j++)if (.48 + j * .5 < Math.abs(x) - .67) cut(s * (.48 + j * .5), .034, z, .36, .022, .089, 0xe2bf88);
        }
        for(let i = 0; i < 16; i++)cut(s * 2, .031, -13.54 - i * 1.06, .061, .021, .55, 0xe2bf88);
        const u = s * 7.96;
        for (const t of sides){
            cut(u + t * 1.33, 1.54, -7, .18, 3.21, .21);
            cut(u + t * 1.33, 1.96, -9, .18, 4.01, .21);
            rod(u + t * 1.33, 2.33, u + t * .63, 3.11, -7, .17, oak);
        }
        for(let i = 0; i < 9; i++){
            const v = u - 1.36 + i * .34;
            b(v, 3.54, -8, .35, .107, 2.99, i % 2 ? wine : 0x801c2e, 0, UNIT.box, .39, finish.cloth);
            b(v, 2.93, -6.63, .35, .29, .09, wine);
            b(v, 2.763, -6.63, .46, .22, .128, brass, 0, UNIT.cone4, pi);
        }
        cut(u, 2.92, -6.79, 3.21, .18, .21);
        solid(u, -7.68, 3.01, 2.55, 3.46);
        cut(u, .89, -7, 2.6, .19, .86);
        for (const t of sides)cut(u + t, .46, -7, .22, .91, .62, heart);
        for (const t of sides)cut(u + t * 1.068, 1.317, -7, .139, .685, .161, heart);
        cut(u, 1.501, -7.138, 2.126, .129, .149, heart);
        cut(u, 1.501, -6.863, 2.126, .129, .149, oak);
        for(let j = -2; j <= 2; j++)blade(u + j * .359, 1.591, -7, -.13, 1.265);
        barrel(u + s * .881, -5.757, .46, 1.28);
        crate(u - s * .254, 0, -5.819);
        shield(u - s * .478, .709, -5.254, 1.029);
        solid(u, -5.707, 2.59, 1.109, 1.17);
        garden(s * 5.57, .078, -6.089, 1.424, 5);
        if (s > 0) for (const z of [
            -10.21,
            -18.49,
            -25.72
        ])garden(6.82, .078, z, 1, 4);
    }
    approachGround(a, art);
    for(let i = 0; i < 2; i++){
        cut(-10, .49 + i * .29, -10 + i * .58, 4.42, .17, .52);
        for (const s of sides)cut(-10 + s * 1.91, .27 + i * .15, -10 + i * .58, .24, .54 + i * .3, .44, heart);
    }
    solid(-10, -9.71, 4.73, 1.12, .82);
    const desk = 6.82;
    cut(desk, .96, -14.85, 2.08, .17, .94);
    solid(desk, -14.85, 2, .84, 1);
    for (const s of sides){
        cut(desk + s * .8, .48, -14.85, .21, .93, .64, heart);
        b(desk + s * .35, 1.115, -14.81, .126, .72, .126, 0xf7dfa3, 0, UNIT.cyl, pi / 2);
    }
    cut(desk, 1.057, -14.81, .74, .023, .69, 0xe7c594);
    cut(desk + .62, 1.092, -14.66, .54, .057, .073, heart, .08);
    cut(desk + .84, 1.155, -14.66, .15, .24, .14, iron);
    for(let j = 0; j < 4; j++)b(desk - .69, 1.058 + .051 * j, -14.83, .43, .05, .43, 0xb78451, 0, UNIT.cyl16);
    barrel(desk + .45, -16.16, .451, 1.11);
    solid(desk + .45, -16.16, .85, .86, 1.11);
    crate(5.97, 0, -16.14);
    cut(-9.93, 1.65, -18.78, 2.48, 1.27, .19, heart);
    cut(-9.93, 1.65, -18.661, 2.29, 1.13, .079, 0x283737);
    solid(-9.93, -18.78, 2.46, .21, 2.32);
    for (const s of sides)cut(-9.93 + s * .98, .62, -18.78, .15, 1.23, .19, oak);
    sign(f, 'Company scores', -9.93, 1.992, -11.69, 1.88, 'foundry');
    for(let j = 0; j < 3; j++){
        const h = 1.724 - j * .214;
        cut(-10.79, h, -18.6, .12, .12, .023, gold, .785);
        for(let k = 0; k < 12 - j * 3; k++)cut(-10.56 + k * .131, h, -18.598, .024, .142, .023, 0xd8caa1, k % 5 === 4 ? 1.23 : .13);
    }
    for(let j = 0; j < 17; j++){
        const x = 2.11 + .64 * Math.sin(j * 35), z = -8.5 + .51 * Math.cos(j * 47);
        b(x, laneFloor(x, z) + .069, z, .038, .113, .038, brass, 0, UNIT.cyl6, pi / 2);
    }
    tier(skyline, 1);
    const detail = a.vertexCount;
    for(let i = 0; i < 158; i++){
        const z = -2 - i * .19, x = (i % 2 ? 1 : -1) * (3.5 + 2.74 * Math.sin(i * 17) ** 2);
        if (z > -6 || z < -12.5 && !(x < -4.5 && z > -25 && z < -20)) b(x, laneFloor(x, z) + .019, z, .119, .073, .098, 0x8a745e, i, UNIT.ico);
    }
    tier(detail, 2);
    a.occlude(true);
    a.indirect((x, y, z)=>.154 + .17 * Math.max(0, 1 - Math.abs(z + 8) * .32));
    for(let i = 0; i < a.pos.length; i += 3){
        const x = Math.abs(a.pos[i]), y = a.pos[i + 1], z = a.pos[i + 2];
        const fire = Math.max(0, 1 - ((x - 3.94) ** 2 + (y - 2.21) ** 2 + (z + 6.644) ** 2) * .255);
        const lantern = Math.max(0, 1 - ((x - 3.42) ** 2 + (y - 3.41) ** 2 + (z + 7.38) ** 2) * .61);
        const glow = .73 * fire * fire + .39 * lantern * lantern;
        const warmGround = Math.max(0, 1 - ((x - 3.96) ** 2 + (z + 6.38) ** 2) * .127) * Math.max(0, 1 - Math.abs(y) * 3);
        const sky = Math.max(0, a.nor[i + 1]) * .025;
        const seat = Math.max(0, 1 - Math.abs(y) * 1.95) * Math.max(0, 1 - ((x - 4.56) ** 2 + (z + 7.5) ** 2) * .18);
        const verge = y < .38 && z > -12.7 && x > 2.69 && a.col[i + 1] > a.col[i] * 1.025;
        if (verge) {
            a.col[i] += .069;
            a.col[i + 1] += .098;
            a.col[i + 2] += .01;
        }
        const shade = (.79 + .21 * Math.min(1, Math.max(0, y) * 3)) * (a.nor[i + 1] < -.4 ? .58 : 1) * (1 - .48 * seat);
        const earth = y < .105 && z > -12.4 && x < 3.7 && !verge;
        const variation = earth ? .91 + .13 * Math.sin(x * 2 + z * .61) + .076 * Math.cos(z * 1.37 + x) : 1;
        if (earth) {
            a.col[i] = a.col[i] * variation + .017;
            a.col[i + 1] = a.col[i + 1] * variation + .016;
            a.col[i + 2] = a.col[i + 2] * variation + .024;
        }
        a.col[i] = a.col[i] * shade + .58 * glow + .197 * warmGround + sky + .009;
        a.col[i + 1] = a.col[i + 1] * shade + .18 * glow + .067 * warmGround + sky + .006;
        a.col[i + 2] = a.col[i + 2] * shade + .032 * glow + sky * 1.36 + .008;
    }
    turn(0, -42, f.y0, 0);
    const mesh = a.mesh(), g = mesh.geometry;
    var AcademySix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=acornBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}return e.academyWash=function(e,t){let n=e.geometry,l=n.getAttribute(`position`),u=n.getAttribute(`normal`),d=n.getAttribute(`color`),f=n.getAttribute(`workshopLight`),p=n.getAttribute(`trimUV`);for(let e=0;e<l.count;e++){let n=l.getX(e)+42,r=Math.abs(n),i=l.getY(e)-t,a=l.getZ(e);if(i<.11||d.getX(e)>1.21)continue;let o=g(a+8,1.96),s=o*g(r-4.64,.97),c=g(r-3.94,.97)*g(a+6.644,.93),m=g(r-6.69,2.6)*g(a+31.64,2.66),v=g(a+31.64,1.5)*g(r,7.3),y=g(n+10,3.89)*g(a+18.6,.63),b=o*g(r,4.22)*g(i-4.29,.37),x=Math.max(g(i-1.42,.23),g(i-4.49,.26),g(i-5.36,.28)),S=.4*s*x+.43*c*g(i-1.14,.19)+(.34*m+.39*y+.28*s)*g(i-.12,.37),C=.34*b+.32*v*g(i-4.59,.39)+m*(.37*g(i-7.36,.47)+.25*g(i-4.42,.32))+.36*y*g(i-2.86,.27),w=u.getY(e),T=_(h,C,S,w),E=g(r-3.94,1.78)*g(a+6.644,1.77)*g(i-2.2,1.87),D=g(r-3.42,1.59)*g(a+7.38,1.49)*g(i-3.41,1.63),O=g(n+12,2.12)*g(a+30.08,1.84)*g(i-3.36,2.14);f.setX(e,f.getX(e)+.36*E+.42*D+.45*O);let k=Math.floor(p.getX(e)*4)+4*(2-Math.floor(p.getY(e)*3)),A=k===0||k===1,j=k===3,M=k===4||k===6;if(!A&&!j&&!M)continue;let N=A?h.timber.tint:j?h.masonry.tint:M&&k===4?h.brass.tint:h.iron.tint,P=Math.max(0,.74*w+.39*u.getZ(e)-.43*u.getX(e)),F=T*(M?.91+.42*P:.98+.14*P),I=.29*E+.18*D;d.setXYZ(e,d.getX(e)*F*(N[0]+I),d.getY(e)*F*(N[1]+.56*I),d.getZ(e)*F*(N[2]+.18*I))}if(typeof document>`u`)return;let m=e.material,y=m.clone(),b=v(),x=r(`trimUV`,`vec2`),S=a(.48,.52,x.x).oneMinus().mul(a(.65,.68,x.y)),C=i(x.mul(c(4,3)),s().mul(2),a(.001,.015,s().x)),w=o(b,C).r.sub(.5).mul(S).mul(h.timber.grain);y.colorNode=m.colorNode.mul(w.add(1)),y.roughnessNode=i(m.roughnessNode,h.timber.roughness,S.mul(.68)),y.name=`Training Grounds - chestnut wash`,e.material=y,n.addEventListener(`dispose`,()=>{b.dispose(),y.dispose()})},e})({});
AcademySix.academyWash(mesh,f.y0);mesh.name = 'Ironwild Academy';
    g.userData.skyline = skyline;
    g.userData.detailScale = .44;
    g.userData.lowDetailScale = .31;
    let count = 0;
    mesh.onBeforeShadow = ()=>{
        count = g.drawRange.count;
        g.setDrawRange(0, Math.min(count, skyline));
    };
    mesh.onAfterShadow = ()=>g.setDrawRange(0, count);
    w.world.scenery.add(mesh);
    if ('districts' in w.world && Array.isArray(w.world.districts)) w.world.districts.push(g);
}
;return {academy}})();
return academy})();
const YardBuild=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;class Architecture extends z{indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}const Color=oe,site=Ve,BUILDING_OFFSET=Ue,streetTags=v,markStreet=y;const tri=l,lodgeArt=a=>getLodgeArt().lodgeArt(a),artisanKit=An,ceremony=bi,pennon=an,shingle=Sn,T=LodgeThree,LOOK=i,{BufferGeometry,Float32BufferAttribute}=T;


// Exposed faces of a split cedar shake. The lapped root and underside sit
// against the deck. Staggered lips break the edge without one mesh per tile.
const cuts=new Map                       ();
function shake(seed       ,side       ){
  const i=seed&3,key=i+4*side;
  const old=cuts.get(key);
  if(old)return old;
  const p         =[];
  const tri=(a   ,b   ,c   )=>p.push(...a,...side>0?b:c,...side>0?c:b);
  const quad=(a   ,b   ,c   ,d   )=>{tri(a,b,c);tri(c,d,a)};
  const x=.5-i*.013,tip=.5-i*.028;
  const A   =[-.5*side,.31,-.5],B   =[-.5*side,.29,.5];
  const C   =[side*(x-.063),.48,.493],D   =[side*(x-.042),.45,-.496];
  const E   =[side*x,.11,tip],F   =[side*.5,.18,-.487];
  const G   =[side*(x-.024),-.489,tip],H   =[side*.47,-.43,-.478];
  // A bowed crown and broken lip keep a broad highlight across the grain.
  const ridge   =[side*(.031-i*.019),.581+i*.019,.029*i];
  tri(A,B,ridge);tri(B,C,ridge);tri(C,D,ridge);tri(D,A,ridge);
  const nick   =[side*(x-.045-i*.014),.073,.146-i*.095];
  tri(D,C,nick);tri(C,E,nick);tri(D,nick,F);
  tri(F,nick,H);tri(nick,E,G);tri(nick,G,H);
  const I   =[-.5*side,-.27,.5],J   =[-.5*side,-.27,-.5];
  quad(B,I,G,C);tri(C,G,E);quad(A,D,H,J);tri(D,F,H);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.computeVertexNormals();cuts.set(key,g);return g;
}
;const {gear,rim,machineShop,rotors}=(()=>{






                                     
const brass=0xd19446,edge=0xffcf73,steel=0x647083,iron=0x323041,copper=0xb15b36,pi=Math.PI;
const sides=[-1,1];
                
                                                                            
                                                                                  
                                  
 

// Revolve a chamfered section around Z. Open bore, dark inner wall and a cut lip.
function rim(a       ,x       ,y       ,z       ,r       ,bore       ,h       ,c       ,k       ,n=20){
  const path=[[bore,-h/2],[r,-h/2],[r,h/2-k],[r-k,h/2],[bore+k,h/2],[bore,h/2-k]];
  const point=(i       ,j       )   =>{
    const [u,v]=path[j%path.length],t=i*pi*2/n;
    return [x+u*Math.cos(t),y+u*Math.sin(t),z+v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<path.length;j++)
    quad(a,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),j===2||j===4?edge:j===5?iron:c);
}

function gear(art    ,g     ){
  const {a,b,bar,kit:{disc},tier}=art;
  const {radius:r,bore,teeth,thickness:d,hub,hubDepth}=g;
  const pitch=2*pi*r/teeth,root=r-pitch*.49;
  const radial=(t       ,u       )=>[Math.cos(t)*u,Math.sin(t)*u]         ;
  let n=a.vertexCount;
  for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    b(...radial(t,bore*.52),0,bore*1.07,g.spokeWidth,d*.7,copper,t,hewn(0,i,true,true),0,finish.copper);
  }
  disc(0,0,0,hub*2,hubDepth,iron);
  disc(0,0,hubDepth*.45,hub*1.72,d*.56,brass);
  disc(0,0,hubDepth*.65,hub*.95,d*.6,steel);
  rim(a,0,0,0,root,bore,d,brass,g.bevel,teeth*2);
  tier(n,0);n=a.vertexCount;
  for(let i=0;i<teeth;i++){
    const t=i*2*pi/teeth;
    // A wide buried root tapers to leave running clearance at the pitch circle.
    const first=a.vertexCount;
    bar(...radial(t,r-pitch*.29),0,pitch*.58,g.toothWidth*pitch,d*.92,(i+g.seed)%5?brass:0xc28442,t,finish.brass);
    for(let j=first*3;j<a.pos.length;j+=3){
      const c=Math.cos(t),s=Math.sin(t),u=a.pos[j]*c+a.pos[j+1]*s,v=a.pos[j+1]*c-a.pos[j]*s;
      if(u>r-.1*pitch){a.pos[j]+=s*v*.31;a.pos[j+1]-=c*v*.31}
    }
  }
  tier(n,1);n=a.vertexCount;
  if(g.reinforced)for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    bar(...radial(t,bore*.65),d*.35,bore*.72,g.spokeWidth*.32,d*.16,brass,t,finish.brass);
    disc(...radial(t,(root+bore)/2),d*.51,pitch*.185,d*.147,iron);
  }
  tier(n,2);
}

const train=[[1.84,16],[2.86,8]]         ;
function transmission(art    ){
  const {bar,b,kit:{disc}}=art;
  for(const [x,count] of train){
    bar(x,1.56,-7.35,.254,.93,.34,iron);
    for(const s of sides)bar(x+s*.162,1.43,-7.37,.123,.79,.28,steel,s*.47);
    b(x,1.19,-7.35,.74,.16,.6,copper,0,hewn(0,2,true,true));
    disc(x,1.99,-7.26,count*.026,.43,brass);
    disc(x,1.99,-7,.143,.6,steel);
  }
}

// Common pitch radius per tooth and counter-rotation keep both shafts in phase.
function rotors(){
  // Sample one clock and one distance for both shafts to prevent phase drift
  // when the camera crosses a quality threshold between their centers.
  let level=2;
  return train.map(([x,count],i)=>{
    const a=new Architecture(),art=lodgeArt(a);
    gear(art,{radius:.0425*count+.062,bore:i?.2:.472,teeth:count,thickness:.14,
      spokes:i?4:6,hub:i?.103:.17,hubDepth:.25,bevel:.014,toothWidth:.495,
      spokeWidth:i?.064:.095,seed:i,reinforced:true});
    if(i){
      const n=a.vertexCount;
      art.bar(.107,0,.243,.32,.076,.064,steel);
      art.kit.disc(.236,0,.344,.083,.214,copper);
      art.tier(n,1);
    }
    a.occlude(true);
    a.indirect((_x,y,z)=>.45+.29*Math.max(0,y+.24)+.38*z);
    const mesh=a.mesh(),g=mesh.geometry;
    mesh.name='Yard shaft '+count;
    mesh.castShadow=false;
    mesh.position.set(x,1.99,-6.77);
    mesh.rotation.z=i?pi/8:0;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      mesh.getWorldPosition(center);
      center.x+=2.35-x;
      const distance=camera.position.distanceToSquared(center);
      const low=!LOOK.cloudsOn.value;
      level=distance>(level===0?361:441)?0:low||distance>(level===2?100:81)?1:2;
      g.setDrawRange(0,distance>1024?0:g.userData.ranges[level]);
      if(!low&&level){
        mesh.rotation.z=(i?pi/8:0)+(i?-2:1)*Number(document.timeline.currentTime??performance.now())*.00032;
        mesh.updateMatrixWorld(true);
      }
    };
    const center=mesh.position.clone();
    return mesh;
  });
}


function machineShop(art    ){
  const {a,b,bar,line,pin,turn,kit:{disc}}=art;
  const oak=0x935334,heart=0x512c23;
  function bench(x       ,z       ){
    bar(x,.613,z,1.98,.87,1.43,heart);
    for(const s of sides){
      b(x,1.098,z+s*.432,2.32,.179,.88,s>0?oak:0x75422d,0,hewn(0,s+2));
      for(const t of sides){
        b(x+s*.962,.56,z+t*.71,.241,1.12,.23,oak,0,hewn(1,2,false,true));
        b(x+s*.962,1.065,z+t*.777,.242,.217,.246,iron,0,hewn(1,0,true,true));
        if(t>0)pin(x+s*.96,1.063,z+.908);
      }
      for(let j=0;j<3;j++){
        const y=.31+j*.27;
        bar(x+s*.422,y,z+.717,.788,.232,.119,j%2?0x804033:0x9b5830);
        bar(x+s*.422,y,z+.805,.26,.051,.084,brass,0,finish.brass);
      }
    }
  }

  // Ink geometry sits on the same inclined plane as the timber and rollers.
  function drawing(x       ,y       ,z       ,angle       ,blue        ){
    const n=a.vertexCount,ink=blue?0xffe9b7:0x753b27;
    bar(0,0,0,1.46,1.32,.122,heart);
    bar(0,0,.065,1.32,1.17,.018,blue?0x224c86:0xf2cb84,0,finish.cloth);
    for(const s of sides){
      bar(s*.711,0,.051,.094,1.36,.123,oak);
      b(0,s*.584,.129,.129,1.551,.129,blue?oak:0xf6d79d,pi/2,UNIT.cyl);
      for(const t of sides)b(.677*t,s*.584,.129,.158,.093,.158,brass,pi/2,UNIT.cyl,0,finish.brass);
      bar(.594*s,0,.081,.012,1,.006,ink);
      bar(0,.49*s,.081,1.2,.012,.006,ink);
    }
    const stroke=(u       ,v       ,U       ,V       )=>line(u,v,U,V,.084,.012,ink);
    for(const r of [.079,.254,.319]){
      for(let j=0;j<24;j++){
        const t=j*pi/12,q=t+pi/12;
        stroke(-.083+r*Math.cos(t),r*Math.sin(t),-.083+r*Math.cos(q),r*Math.sin(q));
        if(r>.3&&j%2===0)bar(-.083+.358*Math.cos(t),.358*Math.sin(t),.084,.078,.045,.01,ink,t);
      }
    }
    stroke(-.541,0,.356,0);stroke(-.083,-.443,-.083,.443);
    for(let j=0;j<9;j++)bar(.452,.368-j*.084,.086,j%3?.092:.188,.016,.009,ink);
    for(const s of sides)stroke(-.467,.4*s,.302,.4*s);
    if(!blue){
      bar(.442,-.091,.145,.105,.943,.043,brass,-.184,finish.brass);
      for(let i=0;i<10;i++)bar(.414+.014*i,-.094+.074*i,.172,.048,.012,.012,iron,-.184);
      for(const s of sides)line(-.403,.161,-.396+.129*s,-.296,.168,.035,steel);
      disc(-.403,.161,.184,.105,.063,brass);
    }
    for(let i=n*3;i<a.pos.length;i+=3){
      for(const v of [a.pos,a.nor]){
        const h=v[i+1],d=v[i+2];
        v[i+1]=h*Math.cos(angle)-d*Math.sin(angle);
        v[i+2]=h*Math.sin(angle)+d*Math.cos(angle);
      }
    }
    turn(n,x,y,z);
  }

  function hoist(){
    const z=-4.88;
    b(0,3.422,z,8.04,.314,.366,oak,0,hewn(0,3));
    for(const s of sides){
      b(s*3.438,2.97,z,1.478,.202,.256,heart,s*.72,hewn(0,2,false,true));
      for(const x of [.75,3.67]){
        bar(s*x,3.418,z,.163,.38,.423,iron,0,finish.iron);
        pin(s*x,3.412,z+.228);
      }
    }
    for(const x of [.607,1.114]){
      bar(x,3.22,z,.128,.65,.434,steel,0,finish.iron);
      disc(x,2.998,z+.143,.431,.195,iron);
      rim(a,x,2.998,z+.262,.221,.129,.075,brass,.016,12);
      disc(x,2.998,z+.292,.112,.101,edge);
    }
    b(.86,2.998,z,.269,.55,.269,copper,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++)b(.69+i*.066,2.998,z,.285,.035,.285,brass,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++){
      const n=a.vertexCount;
      rim(a,0,0,0,.063,.036,.029,steel,.004,8);
      turn(n,.861,2.866-.081*i,z+.119,i%2?1.16:0);
    }
    disc(.86,2.398,z+.119,.156,.142,brass);
    let u=.86,v=2.35;
    for(let i=0;i<=10;i++){
      const t=pi*.5+i*.154*pi,X=.86+.123*Math.cos(t),Y=2.192+.123*Math.sin(t);
      line(u,v,X,Y,z+.119,.101-i*.007,brass);u=X;v=Y;
    }
  }
  function station(){
    for(const s of sides)bench(s*2.173,-7.172);
    transmission(art);
    drawing(-2.054,1.632,-6.971,-.887,false);
    for(const s of sides)bar(-2.054+s*.543,1.49,-7.385,.094,.69,.112,heart);
    const x=-2.997;
    bar(x,1.565,-7.136,.093,.761,.12,brass);
    disc(x,1.951,-7.136,.265,.231,copper);
    for(const yaw of [0,1.145,-1.14]){
      const n=a.vertexCount;
      rim(a,0,0,0,.385,.346,.033,brass,.007,16);
      turn(n,x,1.951,-7.136,yaw);
    }
    pin(x,2.35,-7.136);
  }
  function cabinets(){
    // Raised tool boards on the back of the paired storage cases.
    for(const s of sides){
      const n=a.vertexCount;
      for(const t of sides){
        bar(.583*t,.459,.4,1.094,.673,.113,0x305550);
        bar(.583*t,.477,.479,.226,.136,.064,brass);
        bar(1.093*t,1,-.305,.134,2,.177,oak);
        for(const u of sides)bar(.576*t+.398*u,.439,.471,.074,.799,.047,iron);
      }
      for(let j=0;j<3;j++)bar(0,1.243+j*.287,-.337,2.187,.279,.083,j%2?heart:oak);
      bar(0,1.475,-.239,2.26,.067,.141,brass);
      for(let j=0;j<6;j++){
        const u=-.88+j*.346;
        bar(u,1.416,-.141,.064,.49+.07*(j%3),.066,oak,.08*j-.23);
        if(j%2)bar(u,1.684,-.14,.267,.108,.109,steel);
        else for(const t of sides)bar(u+t*.065,1.677,-.14,.084,.196,.067,steel,-t*.431);
      }
      for(const t of sides){
        b(.184*t,1.112,.272,.139,.314,.212,iron,0,hewn(1,2,true,true));
        bar(.163*t,1.279,.272,.144,.053,.278,steel);
      }
      b(0,1.078,.272,.071,.763,.071,brass,pi/2,UNIT.cyl);
      bar(.378,1.078,.272,.048,.378,.046,steel);
      for(let j=0;j<3;j++)b(-.658,1.023+.12*j,.104,.135,.523,.135,j%2?brass:steel,pi/2,UNIT.cyl);
      turn(n,2.21*s,0,-4.37,-s*pi/2);
    }
  }
  return {station,drawing,hoist,cabinets,bench};
}



;return {gear,rim,machineShop,rotors}})();















const oak=0x94502a,heart=0x52281e,iron=0x403647,brass=0xdd9232,gold=0xffbe50;
const red=0xa12329,pi=Math.PI,sides=[-1,1],slate=[0x373653,0x49415b,0x503944,0x393148,0x574a61];

let YardFinish;function engineersYard(w         ,sign         ){
  const p=site('workshop'),f=w.frame(p.x,p.z,p.yaw);
  const solid=(x       ,z       ,l       ,d       ,h       ,y=0,mat=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,p.yaw,f.y0+y,f.y0+y+h,mat);
  w.paths.push([...f.w(0,-5.29),4.34,4.54]);
  solid(0,-9.29,8.06,.26,3.64);
  solid(0,-5.29,9.62,9.856,1.93,3.63,MAT_WOOD);
  for(const s of sides){
    solid(s*4.03,-5.29,.27,8,3.64);
    solid(s*3.31,-1.22,1.44,.29,3.64);
    solid(s*2.173,-7.172,2.17,1.648,.99,.066);
    const store=w.frame(...f.w(s*2.21,-4.37),-s*pi/2);
    for(const t of sides)w.col.addBox(...store.w(t*.614,0),.589,.417,-s*pi/2,store.y0-.128,store.y0+.761,MAT_WOOD);
    f.hang?.(s*2.275,3.438,-1.01,1.024);
  }
  f.hang?.(0,3.56,-8.29,.84);
  if(!GeoAcc.geometryEnabled)return;
  if(!YardFinish){const yardBindings={...acornBindings,Architecture};
var YardSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=yardBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}let b={...h,timber:{...h.timber,tint:[.79,.82,.89]},slate:{...h.slate,tint:[.76,.94,1.12]},masonry:{...h.masonry,tint:[1.03,1.02,1.06]},plaster:{...h.plaster,tint:[1.06,1.04,.98]},brass:{...h.brass,tint:[1.03,.95,.84]}},x={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.YardHall=class extends t{part(...e){let t=this.vertexCount,n=x[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.2)&&(v(this,t,n,b),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=n.getX(e-t)*r,a=.96-.27*g(i+.45,.38)+.17*g(i-.4,.16);for(let t=0;t<3;t++)this.col[3*e+t]*=a}}}shadeYard(){for(let e=0;e<this.pos.length;e+=3){if(this.col[e]>1.2)continue;let t=Math.abs(this.pos[e]),n=this.pos[e+1],r=this.pos[e+2],i=this.nor[e+1],a=g(r+1.04,.78),o=a*Math.max(g(t-2.578,.54),g(t-4.041,.56)),s=a*g(t-3.31,.91)*g(n-1.07,.26),c=g(r+.93,.88)*g(n-5.72+.507*t,.46),l=g(t-2.21,.81)*g(r+4.37,1.72),u=g(t-2.173,1.45)*g(r+7.172,1.21),d=g(t-2.43,1.93)*g(r+8.63,.81),f=Math.max(g(n-.425,.16),g(n-1.29,.19),g(n-2.105,.17),g(n-2.89,.19)),p=.38*o*g(n-.73,.21)+.36*l*g(n-.79,.18)+.39*u*g(n-.94,.18)+.34*d*f+(.29*o+.33*l+.33*u)*g(n-.08,.24),m=.42*c+.33*s+.39*o*g(n-3.36,.36)+.27*g(t-4.06,.64)*g(n-3.45,.48),h=_(b,m,p,i),v=.32*u*g(n-1.41,1.19)+.31*d+.24*l*g(n-1,.94);this.col[e]*=h*(1+v),this.col[e+1]*=h*(1+.86*v),this.col[e+2]*=h*(1+.58*v)}}},e.falloff=g,e.yardWash=function(e){if(typeof document>`u`)return;let t=e.material,n=t.clone(),r=y(),l=s(),u=a(.48,.52,l.x).oneMinus().mul(a(.48,.52,l.y)),d=o(r,l.mul(c(2,2))).r.sub(.5).mul(u).mul(b.timber.grain);n.colorNode=t.colorNode.mul(d.add(1)),n.roughnessNode=i(t.roughnessNode,b.timber.roughness,u.mul(.68)),n.name=`Engineers Yard - chestnut wash`,e.material=n,e.geometry.addEventListener(`dispose`,()=>{r.dispose(),n.dispose()})},e})({});
YardFinish=YardSix}
const a=w.miniature?w.acc(p.x,p.z):new YardFinish.YardHall(),start=a.vertexCount;
  const art=lodgeArt(a),{bar,b,tier,turn,kit,pin,stone}=art;
  const {barrel,garden}=artisanKit(a,kit),{crate}=furnishings(a,kit);
  const {station,drawing,hoist,cabinets}=machineShop(art);
  const {laurel}=ceremony(a,kit);
  const beam=(x       ,y       ,z       ,l       ,h       ,d       ,r=0,color=oak)=>
    b(x,y,z,l,h,d,color,r,hewn(h>l?1:0,Math.round(x*5+y*4),false,true));
  const plate=(x       ,y       ,z       ,l       ,h       ,d       ,c=brass)=>
    b(x,y,z,l,h,d,c,0,hewn(0,1,true,true),0,c===iron?finish.iron:finish.brass);
  const glow=new T.Color(1.51,.561,.092);
  const peak=5.955,pitch=.507,angle=Math.atan(pitch),slope=Math.hypot(1,pitch);
  bar(0,-.095,-5.29,8.36,.26,8.42,0x725864,0,finish.stone);
  bar(0,1.885,-9.29,8.22,3.87,.28,heart);
  for(const s of sides){
    bar(s*4.03,1.922,-5.29,.27,3.938,8.29,0x995032,0,finish.planks);
    bar(s*3.31,1.926,-1.22,1.44,3.88,.29,0xc37436,0,finish.planks);
    bar(s*2.39,peak-2.39*pitch,-5.29,4.91*slope,.263,9.788,heart,-s*angle);
    for(const x of [2.578,4.041])beam(s*x,2.142,-1.047,.44,3.455,.475,0,0x693721);
    bar(3.31*s,1.794,-1.015,1.04,1.255,.132,0xffbc42);
    if(s>0)for(const z of [-1.22,-9.29]){
      for(const t of sides)tri(a,[-4.24*t,3.58,z+t*.135],[4.24*t,3.58,z+t*.135],[0,peak,z+t*.135],red);
      beam(0,3.643,z,8.783,.394,.469,0,heart);
    }
    bar(s*2.173,.55,-7.172,1.94,.995,1.37,heart);
    bar(s*2.173,1.035,-7.172,2.13,.161,1.533,oak);
    if(s>0)for(const u of [1.84,2.86])bar(u,1.5,-7.323,.208,.967,.229,iron);
    for(const x of [2.578,4.041])bar(s*x,.305,-1.046,.559,.622,.588,0x897171,0,finish.stone);
  }
  tier(start,0);
  const skyline=a.vertexCount-start;
  bar(0,peak+.166,-5.25,.363,.311,10.177,iron);
  loft(a,[ring('y',[0,6.091,-.302],.159,.159,5),ring('y',[0,6.371,-.302],.274,.235,5)],
    (_,normal)=>normal.y>0?gold:brass,{capEnd:[0,6.796,-.302],capStart:true});
  plate(0,6.094,-.251,.311,.242,.431);
  beam(0,3.511,-.785,5.146,.906,.349,0,heart);
  sign(f,p.name,0,3.528,-.541,4.448);
  pennon(a,kit,0,5.563,-.247,1.116);
  for(const s of sides){
    for(const y of [1.161,2.456])beam(3.31*s,y,-.95,1.128,.117,.237);
    b(s*3.31,1.823,-.927,1.014,1.186,.054,glow);
    bar(s*3.31,1.824,-.869,.084,1.246,.087,heart);
    bar(s*3.31,1.832,-.869,1.022,.088,.088,heart);
    beam(1.51*s,4.347,-1.026,.172,1.489,.212,0,heart);
    beam(1.865*s,4.203,-1.022,1.217,.169,.196,s*.901,heart);
    bar(s*2.41,peak-1.149,-.392,5.474,.102,.147,brass,-s*angle,finish.brass);
    bar(s*2.21,.46,-4.37,.825,.876,2.332,heart);
  }
  tier(start+skyline,0);
  let n=a.vertexCount;
  for(const s of sides){
    const r=-s*angle;
    for(const z of [-.484,-10.091]){
      beam(2.403*s,peak-1.311,z,5.493,.338,.422,r,heart);
      beam(2.403*s,peak-1.219,z+.134,5.462,.233,.254,r,oak);
      bar(2.403*s,peak-1.103,z+.197,5.477,.06,.158,brass,r,finish.brass);
    }
    for(const x of [2.578,4.041]){
      stone(x*s,.147,-1.032,.738,.441,.821,x>3?1:2);
      stone(x*s,.536,-1.032,.678,.372,.726,x>3?2:3);
      for(const y of [.782,2.542,3.497])plate(x*s,y,-1.047,.52,.175,.556);
      beam(s*(x-.446),3.133,-1.015,1.358,.198,.249,s*.814);
    }
    beam(s*4.11,3.614,-5.292,.293,.278,9.51,0,heart);
    for(let i=0;i<5;i++){
      const z=-1.349-i*1.969;
      bar(s*4.035,1.937,z,.461,3.87,.205,heart);
      bar(s*4.023,.269,z,.568,.57,.457,0x857277,0,finish.stone);
      bar(s*4.065,3.34,z,.49,.167,.24,brass,0,finish.brass);
      if(i<4){
        b(s*4.19,2.061,z-.988,.071,1.268,1.094,glow);
        for(const u of [-.58,0,.58])bar(s*4.231,2.061,z-.988+u,.11,1.39,.088,heart);
        for(const u of [-.66,0,.66])bar(s*4.231,2.061+u,z-.988,.126,.097,1.317,heart);
      }
    }
    for(let j=0;j<6;j++){
      const x=.424+.803*j;
      b(x*s,peak-x*pitch+.196,-.326,1.063,.213,.789,slate[j%5],r-s*.117,shingle(j%4,s),0,finish.roof);
      bar(x*s,peak-x*pitch+.287,-.004,1.026,.073,.091,brass,r-s*.117,finish.brass);
    }
    // Back wall truss and continuous roof ledgers tie both end frames together.
    beam(s*2.305,4.256,-9.485,2.582,.197,.169,-s*.507,heart);
    beam(s*1.29,4.518,-9.473,.241,1.618,.202,0,heart);
    for(const z of [-2.82,-4.88,-7.38]){
      beam(s*2,4.721,z,4.535,.213,.247,r,0x723926);
      beam(s*3.34,3.366,z,1.584,.171,.192,s*.792);
    }
    for(const x of [1.06,2.03,3.114])bar(s*x,1.988,-9.282,.204,3.989,.438,oak);
  }
  for(const s of sides){
    plate(s*2.264,3.522,-.522,.14,.822,.177);
    for(const y of [3.119,3.931])plate(s*2.264,y,-.427,.29,.219,.156);
  }
  pennon(a,kit,0,3.62,-8.961,1.276);
  for(let j=0;j<19;j++)bar(0,.041,-5.29+(j-9)*.438,8.048,.039,.428,j%2?oak:0xaa6238);
  bar(0,.069,-4.63,2.17,.014,6.412,0x942032,0,finish.cloth);
  for(const s of sides){
    bar(.972*s,.079,-4.63,.042,.006,6.391,gold,0,finish.cloth);
    bar(0,.079,-4.63+3.117*s,1.99,.006,.047,gold,0,finish.cloth);
  }
  const cog=a.vertexCount;
  rim(a,0,0,0,.336,.182,.009,gold,.002,16);
  for(let i=0;i<10;i++)bar(.357*Math.cos(i*pi/5),.357*Math.sin(i*pi/5),0,.132,.121,.009,gold,i*pi/5);
  for(let i=cog*3;i<a.pos.length;i+=3){
    for(const v of [a.pos,a.nor]){const h=v[i+1];v[i+1]=v[i+2];v[i+2]=-h}
  }
  turn(cog,0,.086,-2.923);
  station();hoist();
  for(const s of sides){
    b(s*2.21,.893,-4.37,.947,.148,2.441,oak,0,hewn(2,1));
  }
  drawing(-3.489,1.118,-.254,-.242,true);
  for(const s of sides){
    beam(-3.489+.59*s,.668,-.319,.11,1.347,.146,.102*s);
    b(-3.489+.59*s,.646,-.689,.118,1.387,.129,heart,0,UNIT.box,.443);
  }
  barrel(3.38,-.544,.371,1.033);
  crate(4.129,0,-.264);crate(4.216,.784,-.393);
  tier(n,1);n=a.vertexCount;
  cabinets();
  // Spare stock above the benches, below the swing of the hoist.
  for(const s of sides){
    bar(2.414*s,1.231,-8.758,2.64,2.32,.613,heart);
    for(const y of [.5,1.372,2.181,2.973]){
      beam(s*2.431,y,-8.677,2.749,.139,.816,0,oak);
      for(const u of [1.23,3.59])plate(s*u,y,-8.256,.129,.147,.089);
    }
    for(const u of [1.23,3.59])beam(s*u,1.521,-8.683,.126,3.061,.637);
    for(let j=0;j<5;j++){
      const x=s*(1.593+.422*j);
      bar(x,1.754,-8.501,.393,.6,.488,j%2?oak:0x315057);
      bar(x,1.805,-8.24,.158,.059,.026,gold);
      for(let k=0;k<=j%3;k++)b(x,2.347+k*.184,-8.527,.187,.452,.187,j%2?0xb05a32:0x777381,0,UNIT.cyl,pi/2,finish.copper);
    }
    beam(2.29*s,2.033,-9.508,3.494,.188,.189,s*.794);
    if(s>0)for(const y of [.58,3.28])beam(0,y,-9.484,8.07,.176,.163,0,heart);
  }
  laurel(0,4.305,-.108,.397);
  for(const s of sides){
    for(const x of [2.578,4.041])for(const y of [.782,2.542,3.497])
      for(const t of sides)pin(s*x+.151*t,y,-.746,.069);
    for(const y of [3.119,3.931])pin(s*2.264,y,-.321);
    for(let j=0;j<6;j++){
      const x=.438+j*.786;
      bar(s*x,peak-x*pitch+.241,.109,1.011,.069,.085,gold,-s*(angle+.098),finish.brass);
    }
    plate(s*4.694,3.589,-.247,.368,.344,.584);
    pin(s*4.697,3.585,.069);
    for(let j=0;j<6;j++)for(let i=1;i<=9;i++){
      const x=.424+.803*j,k=Math.sin(i*3.65+j*7.31+s);
      b(x*s,peak-x*pitch+.188+.023*k,-.447-i*1.018,1.064,.177,1.075,
        slate[(j*3+i+(s+1))%5],-s*(angle+.113+.024*k),shake(i+j,s),.024*k,finish.roof);
    }
    for(let j=0;j<7;j++){
      const z=-.864-j*1.432;
      bar(s*4.449,3.521,z,.865,.153,.154,oak,-s*angle);
      plate(s*4.684,3.598,z,.313,.084,.184);
    }
    for(let j=0;j<4;j++)stone(s*4.039,.199,-2.303-j*1.969,.46,.457,1.853,j);
    for(let j=0;j<5;j++)stone(s*(.478+j*.936),.171,-9.31,.942,.454,.398,j);
    garden(s*3.954,.073,-.754,.581,4);
    for(let j=0;j<3;j++)stone(s*(.475+j*.909),-.048,-.884,.937,.174,.581,j);
  }
  for(let j=0;j<17;j++)bar((j-8)*.465,1.89,-9.112,.452,3.672,.109,j%2?0x693722:0x80442d);
  for(let i=0;i<7;i++)plate(0,6.153,-.939-i*1.376,.44,.131,1.323,i%2?iron:0x564052);
  const spare=a.vertexCount;
  gear(art,{radius:.462,bore:.29,teeth:12,spokes:5,thickness:.119,hub:.092,hubDepth:.156,
    bevel:.015,toothWidth:.53,spokeWidth:.074,seed:3,reinforced:true});
  turn(spare,-2.865,.448,.149,-.263);
  for(let i=0;i<4;i++){
    const start=a.vertexCount;
    rim(a,0,0,0,.244,.175,.068,0xd89950,.009,12);
    for(let j=start*3;j<a.pos.length;j+=3)for(const v of [a.pos,a.nor]){
      const h=v[j+1];v[j+1]=v[j+2];v[j+2]=-h;
    }
    turn(start,3.38,1.102+i*.064,-.544);
  }
  tier(n,2);
  if(a instanceof Architecture){
    a.occlude(true);
    a.indirect((x,y,z)=>{
      const interior=Math.min(1,Math.max(0,-z-1));
      const desk=Math.max(0,1-Math.abs(z+6.94)*.61);
      const {falloff}=YardFinish;const entrance=falloff(Math.abs(x)-2.275,1.63)*falloff(z+.987,1.67)*falloff(y-2.41,1.69);
      const rear=falloff(x,2.91)*falloff(z+8.29,1.76)*falloff(y-2.71,1.91);
      return .41*entrance+.39*rear+.145+.23*interior+.26*desk+.19*Math.max(0,1-Math.abs(y-3.51))+.18*Math.max(0,y-5);
    });
    for(let i=0;i<a.pos.length;i+=3){
      const x=Math.abs(a.pos[i]),y=a.pos[i+1],z=a.pos[i+2];
      const pool=(u       ,v       ,d       )=>Math.max(0,1-((x-u)**2+(y-v)**2+(z-d)**2)*.437)**2;
      const k=(.67+.33*Math.min(1,Math.max(0,y)*3))*(a.nor[i+1]<-.45?.636:1);
      const light=.58*pool(2.275,2.41,-.987)+.37*pool(0,2.71,-8.29)+.283*pool(2.05,1.891,-6.8);
      a.col[i]=a.col[i]*k+light*.32+.009;
      a.col[i+1]=a.col[i+1]*k+light*.132+.005;
      a.col[i+2]=a.col[i+2]*k+light*.039+.008;
    }
  }
  if(a instanceof YardFinish.YardHall)a.shadeYard();turn(start,p.x,f.y0,p.z,p.yaw);
  if(a instanceof Architecture){
    const mesh=a.mesh(),g=mesh.geometry;
    YardFinish.yardWash(mesh);mesh.name='Ironwild Engineers Yard';
    let count=0;
    mesh.onBeforeShadow=()=>{count=g.drawRange.count;g.setDrawRange(0,Math.min(count,skyline))};
    mesh.onAfterShadow=()=>g.setDrawRange(0,count);
    g.userData.skyline=skyline;
    g.userData.detailScale=.39;
    g.userData.lowDetailScale=.216;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
    for(const wheel of rotors()){
      wheel.position.applyAxisAngle(new T.Vector3(0,1,0),p.yaw).add(new T.Vector3(p.x,f.y0,p.z));
      wheel.rotation.y=p.yaw;
      w.world.scenery.add(wheel);
    }
  }
}

;return engineersYard})();

const IronwildRC=(()=>{
const T={...LodgeThree,CanvasTexture:le,BufferAttribute:se,Group:ue,Mesh:he,MeshLambertNodeMaterial:ke,DoubleSide:2,InstancedMesh:Ce,LOD:Acorn3.an};
const GeoAcc=h,UNIT=p,quad=s,tri=l,hash2=S,flowingFlag=Mi,CROWN_GATE=He,MAT_WOOD=1;
const attribute=ge,diffuseColor=Acorn3.k,positionLocal=Acorn3.tt,sin=M,time=xe,vec3=fe;
const mix = (a, b, t)=>{
    const r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t, bl = (a & 255) + ((b & 255) - (a & 255)) * t;
    return Math.round(r) << 16 | Math.round(g) << 8 | Math.round(bl);
};
const shade = (c, k)=>k <= 1 ? mix(0, c, k) : mix(c, 0xffffff, Math.min(1, k - 1));
const socket = {
    pitch: 3,
    base: 0,
    rail: [
        .93,
        3.56
    ],
    outward: '+Z',
    span: '+X',
    unit: 'metre'
};
const defensiveTiers = [
    {
        tier: 1,
        label: 'Timber Palisade',
        socket,
        kit: 'timber'
    },
    {
        tier: 2,
        label: 'Reinforced Timber',
        socket,
        kit: null
    },
    {
        tier: 3,
        label: 'Stone Bastion',
        socket,
        kit: null
    },
    {
        tier: 4,
        label: 'Royal Citadel',
        socket,
        kit: null
    }
];
const finishes = {
    timber: 0x86583c,
    weathered: 0x513831,
    oak: 0x9e6944,
    axe: 0xe5c892,
    logs: [
        0x775e44,
        0x806747,
        0x71593f,
        0x876c49,
        0x736046,
        0x806446,
        0x856a47,
        0x765c43
    ],
    iron: 0x676155,
    brass: 0xb58650,
    stone: 0x917966,
    cloth: 0x923744,
    trim: 0xffbc41,
    shingles: [
        0x803146,
        0xa53846,
        0xa34451,
        0x923043,
        0x994047
    ],
    window: [
        1.53,
        .688,
        .127
    ],
    lantern: [
        2.01,
        .94,
        .16
    ],
    bounce: [
        .205,
        .236,
        .242
    ]
};
function integrated() {
    if (true) return true;
    if (!false || typeof location === 'undefined') return false;
    const q = new URLSearchParams(location.search);
    return q.has('fort') && q.has('perimeter');
}
var Surface = /*#__PURE__*/ function(Surface) {
    Surface[Surface["Plain"] = 0] = "Plain";
    Surface[Surface["Iron"] = 1] = "Iron";
    Surface[Surface["Brass"] = 2] = "Brass";
    Surface[Surface["Stone"] = 3] = "Stone";
    Surface[Surface["Tile"] = 4] = "Tile";
    Surface[Surface["Cloth"] = 5] = "Cloth";
    Surface[Surface["End"] = 6] = "End";
    Surface[Surface["Axe"] = 7] = "Axe";
    Surface[Surface["Timber"] = 8] = "Timber";
    return Surface;
}(Surface || {});
const swatches = [
    0x726e67,
    0x6286ae,
    0xffc446,
    0xb3a6d7,
    0xcf555a,
    0x59b39e,
    0xca8846,
    0xe1b98a,
    0x985233
];
function paintedSheet(trial = 'carved') {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const g = canvas.getContext('2d');
    const path = (color, d)=>{
        g.fillStyle = color;
        g.fill(new Path2D(d));
    };
    function wash(stops) {
        const grad = g.createLinearGradient(0, 0, 0, 128);
        stops.forEach((s, i)=>grad.addColorStop(i / (stops.length - 1), s));
        g.fillStyle = grad;
        g.fillRect(0, 0, 1024, 128);
    }
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1024, 1024);
    const palettes = [
        [
            '#fff',
            '#fff'
        ],
        [
            '#fff2cb',
            '#b6afa0',
            '#746d68',
            '#b4ac9f',
            '#514942'
        ],
        [
            '#fff6b8',
            '#c57b42',
            '#ffde82',
            '#ad7541',
            '#6b4e39'
        ],
        [
            '#eef2fa',
            '#b4bece',
            '#b0a9a6',
            '#79706e'
        ],
        [
            '#492f43',
            '#907180',
            '#cab1a4',
            '#e0a68b',
            '#deada2'
        ],
        [
            '#c3a5ad',
            '#fae5db',
            '#cfb3b9',
            '#e5bdb0'
        ],
        [
            '#c78756',
            '#e4b783',
            '#a8755e'
        ],
        [
            '#fff1bf',
            '#e9b477',
            '#b87049'
        ]
    ];
    for(let kind = 1; kind < 8; kind++){
        g.save();
        g.translate(kind * 128, 0);
        g.beginPath();
        g.rect(0, 0, 128, 128);
        g.clip();
        wash(palettes[kind]);
        const random = (i, k)=>hash2(i, k, 79 + kind);
        for(let i = 0; i < 42; i++){
            const x = random(i, 1) * 156 - 28, y = random(i, 2) * 127;
            const w = 6 + random(i, 3) * 32, h = (kind === 3 ? 17 : 6) * random(i, 4);
            path(i % 3 ? '#49384a30' : '#ffedc848', `M${x} ${y}l${w * .31} ${-h} ${w * .69} ${h * .6} -${w * .75} ${h}Z`);
        }
        if (kind === 1 || kind === 2) {
            path('#ffefc598', 'M7 8L108 6 99 11 21 13 14 29Z M117 14L122 60 115 46Z');
            path('#36353970', 'M54 63Q69 35 83 63Q86 90 61 88Z');
            if (kind === 2) path('#567b6180', 'M0 92L37 107 27 121 0 128Z M76 19L111 12 85 25Z');
        }
        if (kind === 4 || kind === 7) {
            for(let i = 0; i < 15; i++){
                const x = 123 * random(i, 8);
                path(i % 2 ? '#572e305c' : '#f4c2ab60', `M${x} 127l${random(i, 9) * 13 - 5} -${12 + random(i, 10) * 65} 4 44Z`);
            }
            path('#f7ceaf83', 'M5 115L39 119 63 114 82 119 123 111 127 126 0 127Z');
        }
        if (kind === 5) {
            for(let y = 0; y < 127; y += 7){
                g.fillStyle = '#fff3c090';
                for (const x of [
                    5,
                    121
                ])g.fillRect(x, y, 1.5, 4);
            }
            for(let i = 0; i < 128; i += 4){
                g.fillStyle = '#642f403b';
                g.fillRect(i, 0, 1, 128);
                g.fillStyle = '#fff1c233';
                g.fillRect(0, i, 128, 1);
            }
        }
        if (kind === 6) {
            for(let j = 1; j <= 6; j++){
                g.strokeStyle = '#582e297c';
                g.lineWidth = 2.7;
                g.beginPath();
                g.ellipse(61, 67, j * 11, j * 9.3, .24, .18 * j, 5.75 + .18 * j);
                g.stroke();
            }
            path('#3f2631cd', 'M12 24L50 62 38 44 41 41 24 20Z M110 110L74 82 114 103Z');
        }
        g.restore();
    }
    for(let row = 1; row <= 7; row++){
        const R = (i, k)=>hash2(i, k, 33 + row);
        g.save();
        g.translate(0, row * 128);
        g.beginPath();
        g.rect(0, 0, 1024, 128);
        g.clip();
        const carved = trial === 'carved';
        if (carved) wash([
            '#b88b72',
            '#c38d69',
            '#996853',
            '#865848'
        ]);
        else wash([
            '#ffebad',
            '#fac782',
            '#9a5938',
            '#d7965c',
            '#774233',
            '#bd7749',
            '#493440'
        ]);
        for(let i = 0; i < (carved ? 31 : 23); i++){
            const x = R(i, 1) * 1210 - 190, y = 9 + R(i, 2) * 111, w = 71 + R(i, 3) * 423;
            const bend = R(i, 4) * 27 - 13, h = 4 + R(i, 6) * 14;
            g.save();
            g.translate(x, y);
            g.scale(w / 240, h / 12);
            if (carved) {
                g.globalAlpha = .68;
                g.scale(.72, 1.87);
                g.rotate((R(i, 19) - .5) * .19);
            }
            path([
                '#43232acc',
                '#ffe096e3',
                '#68392ba0',
                '#f9bd78ce'
            ][i % 4], `M0 0Q78 ${bend} 131 0L176 -2 240 2Q170 3 99 7L84 4Z`);
            if (i % 3 === 0) path('#ffdda5a6', 'M12 1L84 4 98 7 161 5 89 10Z');
            g.restore();
        }
        for(let i = 0; i < 2; i++){
            g.save();
            g.translate(118 + i * 473 + R(i, 11) * 302, 36 + R(i, 12) * 57);
            if (carved) g.globalAlpha = .78;
            g.scale(.69 + R(i, 13) * .7, .62 + R(i, 15) * .59);
            path('#6e373bbb', 'M-183 10Q-89 6 -44 -15Q-6 -32 41 -5L149 4 71 4Q31 2 5 11Q-22 19 -63 10Z');
            path('#f7bd78', 'M-111 3Q-56 2 -25 -14Q-8 -24 38 -3Q17 -5 7 3Q-16 13 -42 4Z');
            path('#4c2931', 'M-44 0Q-11 -23 15 -5L0 2 -10 0 -17 4Z');
            path('#ffd38c', 'M-85 13Q-17 26 42 5Q16 24 -36 22Z');
            g.restore();
        }
        const y = 19 + R(row, 17) * 85;
        if (row % 2) {
            g.save();
            g.translate(242 + R(row, 71) * 436, 36 + R(row, 13) * 52);
            path('#ffda8d', 'M-116 9L-36 -1 9 4 101 -10 28 8 -31 3Z');
            path('#3e2023', 'M-139 9L-30 -7 17 1 116 -12 97 -6 11 5 -23 0 -61 4Z M-8 1L17 14 65 16 24 11Z');
            g.restore();
        }
        g.save();
        g.translate(0, y);
        path('#ffdc9299', 'M0 12L97 3 136 6 269 -8 119 10Z');
        path('#39242c', 'M0 -6L78 0 136 -1 241 -8 129 5 102 3 51 9 29 6 0 13Z M85 1L102 -12 154 -19 111 -10 97 2Z');
        g.restore();
        for(let i = 0; i < (carved ? 6 : 13); i++){
            const x = R(i, 23) * 1024;
            path('#ffe697cc', `M${x} 6l${20 + R(i, 22) * 97} 3 -36 2 -13 6 -12 -6Z`);
        }
        g.restore();
    }
    if (trial !== 'original') {
        const pixels = g.getImageData(0, 128, 1024, 896), p = pixels.data;
        for(let i = 0; i < p.length; i += 4){
            p[i] = 62 + p[i] * .65;
            p[i + 1] = 41 + p[i + 1] * .65;
            p[i + 2] = 31 + p[i + 2] * .65;
        }
        g.putImageData(pixels, 0, 128);
    }
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    map.anisotropy = 4;
    return map;
}
function occlusion(g) {
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    const out = new Float32Array(p.length / 3);
    const box = g.boundingBox, step = 6;
    const min = box.min;
    const W = Math.ceil((box.max.x - min.x) * step) + 16, H = Math.ceil((box.max.y - min.y) * step) + 16;
    const grid = new Uint8Array(W * H * (Math.ceil((box.max.z - min.z) * step) + 16));
    const index = (x, y, z)=>Math.round((x - min.x) * step) + 7 + W * (Math.round((y - min.y) * step) + 7 + H * (Math.round((z - min.z) * step) + 7));
    for(let i = 0; i < p.length; i += 9){
        const x = p[i], y = p[i + 1], z = p[i + 2], a = p[i + 3] - x, b = p[i + 4] - y, c = p[i + 5] - z, d = p[i + 6] - x, e = p[i + 7] - y, f = p[i + 8] - z;
        const m = Math.ceil(Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d), Math.abs(e), Math.abs(f)) * step * 1.3) || 1;
        for(let u = 0; u <= m; u++)for(let v = 0; v <= m - u; v++)grid[index(x + (a * u + d * v) / m, y + (b * u + e * v) / m, z + (c * u + f * v) / m)] = 1;
    }
    for(let i = 0; i < p.length; i += 3){
        const x = p[i], y = p[i + 1], z = p[i + 2], nx = n[i] * .237, ny = n[i + 1] * .237, nz = n[i + 2] * .237;
        const side = (s)=>{
            const k = index(x + s * nx, y + s * ny, z + s * nz);
            return grid[k] * 2 + grid[k - 2] + grid[k + 2] + grid[k - W * 2] + grid[k + W * 2] + grid[k - W * H * 2] + grid[k + W * H * 2];
        };
        out[i / 3] = Math.max(.51, 1 - Math.min(side(1), side(-1)) * .076 - Math.max(0, .45 - y) * .47);
    }
    return out;
}
class Finish {
    a;
    kinds = [];
    coords = [];
    constructor(a){
        this.a = a;
    }
    cover(start, kind, uv) {
        for(let i = start; i < this.a.vertexCount; i++){
            this.kinds[i] = kind;
            if (!uv) continue;
            const [u, v] = uv(this.a.pos[i * 3], this.a.pos[i * 3 + 1], this.a.pos[i * 3 + 2], i);
            this.coords[2 * i] = u;
            this.coords[2 * i + 1] = v;
        }
    }
    apply(g, grain, mode, near, debug = false) {
        const count = g.attributes.position.count;
        const uv = new Float32Array(count * 2).fill(.015625);
        const color = g.attributes.color.array, n = g.attributes.normal.array, p = g.attributes.position.array;
        const ao = mode === 'C' && near ? occlusion(g) : null;
        const ids = debug ? new Float32Array(count * 3) : null;
        const clamp = (v)=>Math.max(0, Math.min(1, v));
        const frac = (v)=>v - Math.floor(v);
        const palette = swatches.map((k)=>new T.Color(k));
        for(let i = 0; i < count; i++){
            const j = 3 * i, k = 2 * i;
            const kind = this.kinds[i] ?? (grain[k + 1] > .125 ? 8 : grain[k + 1] !== undefined ? 5 : 0);
            if (ids) palette[kind].toArray(ids, j);
            const up = n[j + 1], side = Math.abs(n[j]), light = Math.abs(up * .84 + n[j] * .45 + n[j + 2] * .29);
            let r = 1, b = 1, h = 1;
            if (mode !== 'A' && kind !== 0) {
                if (kind === 8 || kind === 7 && grain[k + 1] > .125) {
                    uv[k] = grain[k];
                    uv[k + 1] = grain[k + 1];
                } else {
                    const u = this.coords[k] ?? (kind === 5 ? grain[k] : undefined) ?? frac(p[j] * .31 + p[j + 2] * .17);
                    const v = this.coords[k + 1] ?? (kind === 5 && grain[k + 1] !== undefined ? grain[k + 1] * 8 : undefined) ?? frac(-p[j + 1] * .4);
                    uv[k] = (kind + .052 + .896 * clamp(u)) / 8;
                    uv[k + 1] = (.052 + .896 * clamp(v)) / 8;
                }
            }
            const texture = mode !== 'A', sculpt = mode !== 'B';
            switch(kind){
                case 8:
                    if (texture) {
                        r = 1.48;
                        h = 1.77;
                        b = 1.88;
                    }
                    if (sculpt) {
                        const wear = Math.pow(light, 3);
                        r *= .92 + .53 * wear;
                        h *= .92 + .42 * wear;
                        b *= 1 + .23 * wear;
                    }
                    break;
                case 1:
                    r = 1.1;
                    h = .99;
                    b = .81;
                    if (texture) {
                        r *= 1.26;
                        h *= 1.34;
                        b *= 1.4;
                    }
                    if (sculpt) {
                        const glint = Math.pow(light, 6) * .82;
                        r += glint;
                        h += glint;
                        b += glint;
                    }
                    break;
                case 2:
                    r = .91;
                    h = texture ? 1.18 : 1;
                    b = texture ? 1.49 : 1;
                    if (sculpt) {
                        r += .37 * light;
                        h += .25 * light;
                        b += .3 * side;
                    }
                    break;
                case 4:
                    r = 1.065;
                    h = 1.18;
                    b = 1.21;
                    break;
                case 7:
                    r = 1.19;
                    h = 1.4;
                    b = 1.48;
                    break;
                case 5:
                    r = .96;
                    h = 1.26;
                    b = 1.2;
                    break;
                case 3:
                    r = 1.09;
                    h = 1.19;
                    b = 1.36;
                    break;
            }
            const q = ao?.[i] ?? 1;
            color[j] *= r * q;
            color[j + 1] *= h * q;
            color[j + 2] *= b * (.12 + .88 * q);
        }
        g.setAttribute('uv', new T.BufferAttribute(uv, 2));
        return {
            ao,
            ids
        };
    }
}
function paintTimber(g, glass, kinds) {
    const { normal: n, color, uv } = g.attributes;
    for(let i = 0; i < color.count; i++){
        const x = n.getX(i), y = n.getY(i), z = n.getZ(i);
        const kind = kinds[i] === 7 ? 7 : uv.getY(i) > .125 ? 8 : Math.floor(uv.getX(i) * 8);
        const key = Math.max(0, .52 * x + .76 * y + .39 * z);
        const edge = Math.sin(Math.PI * Math.min(1, Math.abs(y)) ** .82) ** 2;
        const sweep = key * key * (3 - 2 * key);
        const shade = 1 - sweep;
        let gain = .92 + .21 * sweep;
        let gold = 0, cool = 0;
        switch(kind){
            case 1:
                gain *= .84;
                cool = .12 * sweep + .16 * edge;
                break;
            case 2:
                gain *= .98;
                gold = .28 * sweep + .21 * edge;
                break;
            case 3:
                cool = .018 * sweep;
                break;
            case 4:
                gain *= y < -.08 ? .68 : 1.04;
                gold = .038 * edge;
                break;
            case 5:
                gain *= .93;
                break;
            case 8:
                gain *= 1.055;
                gold = .087 * edge * (.25 + sweep);
                break;
        }
        const a = 3 * i, v = color.array;
        v[a] = v[a] * gain + (gold + cool * .58);
        v[a + 1] = v[a + 1] * gain + (gold * .52 + cool * .81);
        v[a + 2] = v[a + 2] * gain * (1 + .12 * shade) + (gold * .20 + cool);
        if (glass[i] > 0) glass[i] *= .79 + .29 * key;
    }
}
function sampleBay(variant, near = true, seed = 183) {
    const c = new Carver(near, seed), a = c.a;
    for(let i = 0; i < 4; i++){
        const r = (k)=>c.rand(i + 19, k);
        const x = (i - 1.5) * .75, h = 4.19 + r(1) * .36, rotation = .29 * (r(2) - .5);
        const reach = .62 + .48 * r(3), radius = .447 + .061 * r(4), width = .367 + .017 * r(5);
        const peak = [
            x + .33 * (r(6) - .5),
            h + reach,
            .29 * (r(7) - .5)
        ];
        const row = 1 + Math.floor(7 * r(8)), reverse = r(9) > .5;
        const bark = finishes.logs[Math.floor(r(10) * finishes.logs.length)];
        const cleave = Math.floor(10 * r(11));
        const grain = (u, y, z)=>{
            const along = .052 + .88 * (y + .24) / (peak[1] + .24);
            return [
                reverse ? 1 - along : along,
                (row + .5 + .67 * (u - x) + .29 * z) / 8
            ];
        };
        function ring(t) {
            return Array.from({
                length: 10
            }, (_, j)=>{
                const angle = Math.PI * (j + .5) / 5 + rotation;
                const rad = .943 + .074 * r(20 + j) + .025 * r(50 + j * 5 + t);
                const u = width * Math.cos(angle) * rad, z = radius * Math.sin(angle) * rad;
                const shoulder = h + .22 * Math.sin(angle + rotation * 16) + .17 * (r(90 + j) - .5);
                const slice = .38 + .32 * r(110 + j);
                const k = t === 4 ? j === cleave ? .13 : 1 - slice + .13 * (r(130 + j) - .5) : 1;
                const y = [
                    -.23,
                    .54,
                    2.44,
                    shoulder,
                    shoulder + (peak[1] - shoulder) * slice
                ][t];
                return [
                    Math.max(-1.5, Math.min(1.5, x + u * k + (peak[0] - x) * (1 - k))),
                    y,
                    z * k + peak[2] * (1 - k)
                ];
            });
        }
        const rings = [
            0,
            1,
            2,
            3,
            4
        ].map(ring);
        for(let j = 0; j < 10; j++){
            const next = (j + 1) % 10, start = a.vertexCount;
            for(let t = 0; t < 3; t += near ? 1 : 3){
                const l = rings[t], u = rings[near ? t + 1 : 3];
                quad(a, l[j], u[j], u[next], l[next], shade(bark, .91 + .15 * r(150 + j)));
            }
            c.paint(start, grain);
            const cut = a.vertexCount, b = rings[3], d = rings[4];
            const exposed = shade(finishes.axe, .86 + .17 * r(170 + j));
            tri(a, b[j], d[j], b[next], j === cleave ? bark : shade(exposed, .77));
            tri(a, d[j], d[next], b[next], shade(exposed, .94));
            tri(a, d[j], peak, d[next], exposed);
            c.finish.cover(cut, 7);
            c.paint(cut, grain);
            for(let v = start; v < a.vertexCount; v++){
                const y = a.pos[3 * v + 1];
                const foot = Math.max(0, 1 - Math.max(0, y) / .58);
                const lift = v < cut ? 1 : .63 + .37 * Math.min(1, Math.max(0, (y - h + .15) / reach));
                for(let k = 0; k < 3; k++)a.col[v * 3 + k] *= lift * (1 - foot * (k === 1 ? .42 : .56));
            }
            if (near && j === cleave) {
                const mid = (q, dy)=>b[j].map((p, k)=>p + (b[next][k] - p) * q + (k === 1 ? dy : .009 * (k === 0 ? p - x : p)));
                tri(a, mid(.35, 0), mid(.53, 0), mid(.64, -.19 - .46 * r(12)), 0x382a29);
            }
        }
    }
    for (const side of [
        -1,
        1
    ])c.face(side === 1 ? 0 : Math.PI, 0, 0, ()=>{
        for (const y of socket.rail){
            c.beam(-1.5, y, 1.5, y, .539, .485, .361, 0x836846);
            const end = side * 1.32;
            c.plate(end, y, .757, .35, .454);
            if (near) c.bolt(-side * 1.12, y, .72, .056);
        }
        if (side < 0 || variant === 1) c.beam(-1.14, 1.14, 1.14, 3.34, .528, .326, .316, 0x735e43);
        if (side > 0 && variant === 2) for (const s of [
            -1,
            1
        ]){
            c.beam(s * 1.18, 1.13, s * .08, 3.39, .529, .31, .32);
            if (near) c.bolt(s * 1.04, 1.41, .704);
        }
    });
    return c;
}
const quarter = Math.PI / 2;
function timberDistrict(w, mesh) {
    const root = w.world.scenery;
    const cache = new Map();
    const height = (x, z)=>w.frame(x, z, 0).y0;
    function source(near, variant) {
        const id = variant + '/' + near;
        if (!cache.has(id)) cache.set(id, mesh(sampleBay(0, near, 183 + variant * 71)));
        return cache.get(id);
    }
    function line({ x, z, yaw, length, height: scale = 1, depth = 1, name = 'wall' }) {
        const f = w.frame(x, z, yaw), count = Math.max(1, Math.round(length / socket.pitch)), step = length / count;
        const ends = Array.from({
            length: count + 1
        }, (_, i)=>height(...f.w(i * step - length / 2, 0)) - f.y0);
        const lod = new T.LOD();
        lod.name = 'Ironwild ' + name;
        lod.position.set(x, f.y0, z);
        lod.rotation.y = yaw;
        const slots = [
            [],
            []
        ];
        for(let i = 0; i < count; i++){
            const swap = hash2(i >> 1, x, z) > .5 ? 1 : 0;
            slots[i & 1 ^ swap].push(i);
            if (hash2(i, x + 12, z) < .45) {
                const [px, pz] = f.w((i + .5) * step - length / 2, (i % 2 ? 1 : -1) * .49 * depth);
                const h = height(px, pz);
                w.acc(px, pz).prim(UNIT.cyl, px, h - .036, pz, 1.31, .093, .53, i % 3 ? 0x543e33 : 0x53543b, 0, yaw + .08);
            }
        }
        lod.userData.survey = {
            length,
            count,
            ends,
            scale,
            depth,
            slots
        };
        for (const near of [
            true,
            false
        ]){
            const group = new T.Group();
            for(let v = 0; v < 2; v++){
                if (!slots[v].length) continue;
                const src = source(near, v);
                const m = new T.InstancedMesh(src.geometry, src.material, slots[v].length);
                m.castShadow = near;
                m.receiveShadow = true;
                for (const [index, i] of slots[v].entries()){
                    const t = new T.Matrix4().makeScale(step / socket.pitch, scale, depth * (.97 + .055 * hash2(i, x + 1, z)));
                    t.elements[1] = (ends[i + 1] - ends[i]) / socket.pitch;
                    t.setPosition((i + .5) * step - length / 2, (ends[i] + ends[i + 1]) / 2, 0);
                    m.setMatrixAt(index, t);
                    m.setColorAt(index, new T.Color().setScalar(.86 + .22 * hash2(i, x, z)));
                }
                group.add(m);
            }
            lod.addLevel(group, near ? 0 : navigator.maxTouchPoints ? 28 : 42, .09);
        }
        lod.addLevel(new T.Group(), 155, .05);
        root.add(lod);
    }
    function fixture(name, x, z, yaw, draw) {
        const lod = new T.LOD();
        lod.name = 'Ironwild ' + name;
        lod.position.set(x, height(x, z), z);
        lod.rotation.y = yaw;
        for (const near of [
            true,
            false
        ]){
            const c = new Carver(near, 211);
            draw(c);
            lod.addLevel(mesh(c), near ? 0 : 34, .08);
        }
        lod.addLevel(new T.Group(), 132);
        root.add(lod);
    }
    function portal(s) {
        const x = s * 30;
        fixture('side gate', x, .5, s * quarter, (c)=>{
            for (const t of [
                -1,
                1
            ]){
                c.pillar(t * 3.97);
                c.beam(t * 3.96, 3.27, t * 2.47, 4.58, 0, .38, .52, finishes.oak);
                for (const side of [
                    0,
                    Math.PI
                ])c.face(side, 0, 0, ()=>{
                    c.plate(t * 3.97, 4.65, .51, .69, .61);
                    if (c.near) c.banner(t * 4.91, 4.02, .98, 1.12);
                });
            }
            c.beam(-4.57, 4.62, 4.57, 4.62, 0, .68, .84, finishes.oak);
            c.beam(-4.71, 5.04, 4.71, 5.04, 0, .19, .94, finishes.weathered);
            for (const side of [
                0,
                Math.PI
            ])c.face(side, 0, 0, ()=>c.banner(0, 5.54, .57, 1.39, true));
        });
        for(let i = -4; i <= 4; i++)for(let j = -1; j <= 1; j++){
            const a = x + i * .74, b = .5 + j * .58 + i % 2 * .08;
            w.acc(a, b).prim(UNIT.cyl, a, height(a, b) - .044, b, .78, .108, .61, 0x977d6c, 0, .31 + hash2(i, j, s) * .2);
        }
    }
    function install() {
        for (const s of [
            -1,
            1
        ]){
            line({
                x: s * 30,
                z: 30,
                yaw: s * quarter,
                length: 4,
                name: 'corner'
            });
            const foot = height(s * 30, 30);
            w.col.addBox(s * 30, 30, 2, .1965, quarter, foot, foot + 2.28, MAT_WOOD);
            line({
                x: s * 9.063,
                z: 32.73,
                yaw: s * quarter,
                length: 2.298,
                depth: .63,
                name: 'return'
            });
            portal(s);
            fixture('watch deck', s * 27, 32, Math.PI, (c)=>{
                c.face(0, 0, 2.74, ()=>c.platform());
                for (const t of [
                    -1,
                    1
                ]){
                    c.beam(t * 1.61, 1.22, t * .67, 3.02, 2.76, .23, .27);
                    c.plate(t * 1.61, 3, 2.92, .45, .38);
                    c.beam(t * 1.62, 3, t * 1.62, 4.2, 4.28, .24, .25);
                }
                c.beam(-1.88, 4.22, 1.88, 4.22, 4.28, .19, .245);
            });
        }
        line({
            x: -42,
            z: -33.7,
            yaw: Math.PI,
            length: 16.5,
            depth: .52,
            name: 'Academy curtain'
        });
        line({
            x: -56.2,
            z: -20.25,
            yaw: -quarter,
            length: 23,
            height: .53,
            depth: .53,
            name: 'Academy annex'
        });
        fixture('Academy gallery', -42, -31.64, 0, (c)=>{
            for (const s of [
                -1,
                1
            ]){
                for (const t of [
                    -1,
                    1
                ]){
                    const x = s * 6.69 + t * 1.22;
                    c.beam(x, .04, x, 7.55, 1.22, .36, .36);
                    c.plate(x, 4.54, 1.45, .43, .39);
                }
                c.beam(s * 4.93, 4.7, 0, 4.7, .86, .24, .24, finishes.oak);
                c.beam(s * 4.93, 5.72, 0, 5.72, .86, .16, .17, finishes.oak);
            }
        });
    }
    return {
        line,
        install
    };
}
const tiers = {
    timber: {
        wall: 'palisade',
        gate: 'crown',
        cloth: finishes.cloth,
        trim: finishes.trim
    },
    reinforced: {
        wall: 'braced',
        gate: 'reinforced'
    },
    bastion: {
        wall: 'masonry',
        gate: 'bastion'
    },
    citadel: {
        wall: 'royal',
        gate: 'citadel'
    }
};
const sides = [
    -1,
    1
], { timber: wood, oak, weathered: recess, iron, brass } = finishes;
const pi = Math.PI;
class Carver {
    near;
    seed;
    colors;
    a = new GeoAcc();
    finish = new Finish(this.a);
    wind = [];
    uv = [];
    paint(start, sample) {
        for(let i = start; i < this.a.vertexCount; i++){
            const [u, v] = sample(this.a.pos[i * 3], this.a.pos[i * 3 + 1], this.a.pos[i * 3 + 2]);
            this.uv[i * 2] = u;
            this.uv[i * 2 + 1] = v;
        }
    }
    constructor(near = true, seed = 17, colors = tiers.timber){
        this.near = near;
        this.seed = seed;
        this.colors = colors;
    }
    rand(i, k = 0) {
        return hash2(i, k, this.seed);
    }
    face(angle, x, z, draw) {
        const a = this.a, start = a.pos.length, c = Math.cos(angle), s = Math.sin(angle);
        draw();
        for (const p of [
            a.pos,
            a.nor
        ])for(let i = start; i < p.length; i += 3){
            const u = p[i], v = p[i + 2];
            p[i] = c * u + s * v + (p === a.pos ? x : 0);
            p[i + 2] = c * v - s * u + (p === a.pos ? z : 0);
        }
    }
    bolt(x, y, z, r = .087) {
        if (!this.near) return;
        const start = this.a.vertexCount;
        const vertex = (j, k, d)=>[
                x + Math.cos(j * pi / 3) * k * r,
                y + Math.sin(j * pi / 3) * k * r,
                z + d * r
            ];
        for(let j = 0; j < 6; j++){
            const a = vertex(j, 1.08, -.11), b = vertex(j + 1, 1.08, -.11);
            const c = vertex(j, .73, .54), d = vertex(j + 1, .73, .54);
            quad(this.a, a, b, d, c, j < 3 ? 0xb89a71 : 0x53493d);
            tri(this.a, c, d, [
                x,
                y,
                z + r * .69
            ], j === 1 ? 0xffdb8a : 0xc59854);
        }
        this.finish.cover(start, 2, (u, v)=>[
                .5 + (u - x) / (2.2 * r),
                .5 - (v - y) / (2.2 * r)
            ]);
    }
    beam(x, y, u, v, z, w, d, col = wood, taper = 1, grain = true) {
        const first = this.a.vertexCount;
        const len = Math.hypot(u - x, v - y), c = (u - x) / len, s = (v - y) / len;
        const key = Math.floor((x * 71 + y * 17 + z * 9) * 10);
        const hewn = this.near && grain && len > 1.17 && w > .28;
        if (hewn) {
            col = shade(col, .961 + .121 * this.rand(key, 91));
            taper *= .946 + .089 * this.rand(key, 12);
        }
        const hero = hewn && len > 2.8 && w > .65 && z > 2 && this.rand(key, 83) > .32;
        const split = hewn && len > 2.2 && this.rand(key, 7) > .35;
        const crook = hewn ? (this.rand(key, 3) - .5) * .188 : 0;
        const P = (t, b, h)=>{
            const offset = w * (b * (1 + t * (taper - 1)) + crook * (1 - Math.abs(2 * t - 1)));
            return [
                x + (u - x) * t - s * offset,
                y + (v - y) * t + c * offset,
                z + h * d
            ];
        };
        const rim = this.near ? [
            [
                -.5,
                -.3
            ],
            [
                -.31,
                -.5
            ],
            [
                .33,
                -.5
            ],
            [
                .5,
                -.3
            ],
            [
                .5,
                .28
            ],
            [
                .31,
                .5
            ],
            [
                -.31,
                .5
            ],
            [
                -.5,
                .29
            ]
        ] : [
            [
                -.5,
                -.5
            ],
            [
                .5,
                -.5
            ],
            [
                .5,
                .5
            ],
            [
                -.5,
                .5
            ]
        ];
        const ring = (t)=>rim.map(([b, h], i)=>{
                const chip = hewn ? this.rand(key + i, t * 10) : 0;
                if (hewn && (i === 4 || i === 7)) h -= .214 * chip;
                if (hewn && (i === 5 || i === 6)) b *= .655 + .48 * chip;
                if (hero && t === .23 && i === 6) b = -.14;
                if (hero && t === .23 && i === 7) h = .093;
                if (t === .695 && i === 5) b = .119;
                if (t === .695 && i === 4) h = .058;
                return P(t, b, h);
            });
        const steps = hero ? [
            0,
            .19,
            .23,
            .249,
            .5,
            1
        ] : hewn && len > 3 && w > .45 && this.rand(key, 63) > .48 ? [
            0,
            .5,
            .67,
            .695,
            .746,
            1
        ] : hewn ? [
            0,
            .5,
            1
        ] : [
            0,
            1
        ], rings = steps.map(ring);
        for(let k = 1; k < rings.length; k++){
            const a = rings[k - 1], b = rings[k];
            for(let i = 0; i < a.length; i++){
                const j = (i + 1) % a.length;
                if (split && i === 5 && k === 1) {
                    const p = P(0, .095, .5), q = P(0, -.014, .5), r = P(hero ? .16 : .34, .116, .5), root = P(.03, .04, .21);
                    quad(this.a, a[i], p, r, b[i], col);
                    quad(this.a, q, a[j], b[j], r, col);
                    tri(this.a, r, b[j], b[i], col);
                    tri(this.a, p, root, r, recess);
                    tri(this.a, root, q, r, shade(col, .54));
                } else quad(this.a, a[i], a[j], b[j], b[i], shade(col, this.near ? [
                    .73,
                    .76,
                    .85,
                    .94,
                    1.13,
                    1,
                    .82,
                    .73
                ][i] : 1));
            }
        }
        const caps = this.a.vertexCount;
        for (const t of [
            0,
            1
        ]){
            const a = rings[t * (rings.length - 1)];
            for(let i = 2; i < a.length; i++)tri(this.a, a[0], a[i], a[i - 1], shade(col, .86));
            if (hewn && w > .49 && len > 2) for (const radius of [
                .16,
                .27
            ]){
                const end = (i, r)=>P(t + (t ? 1 : -1) * .002 / len, r * Math.cos(i * pi / 4) + .031, r * Math.sin(i * pi / 4) * .88 + .017 * this.rand(key, i));
                for(let j = 0; j < 7; j++)quad(this.a, end(j, radius), end(j + 1, radius), end(j + 1, radius + .03), end(j, radius + .03), shade(col, .62));
            }
        }
        if (col === iron || col === brass) {
            this.finish.cover(first, col === iron ? 1 : 2, (a, b)=>[
                    ((a - x) * c + (b - y) * s) / len,
                    .5 - ((b - y) * c - (a - x) * s) / w
                ]);
            return;
        }
        if (!this.near || !grain) return;
        this.finish.cover(caps, 6, (a, b, h)=>[
                .5 + ((b - y) * c - (a - x) * s) / w,
                .5 + (h - z) / d
            ]);
        const row = 1 + Math.floor(this.rand(key, 21) * 7);
        this.paint(first, (px, py, pz)=>{
            const t = ((px - x) * c + (py - y) * s) / len;
            const q = ((py - y) * c - (px - x) * s) / w + .056 * (pz - z) / d;
            return [
                .013 + .974 * t,
                (row + .5 - Math.max(-.44, Math.min(.44, q))) / 8
            ];
        });
        if (len > 2.3) {
            const t = .32 + this.rand(key, 14) * .18;
            tri(this.a, P(t, .17, .505), P(t + .078, .185, .505), P(t + .039, .117, .505), shade(col, .61));
            tri(this.a, P(t, .17, .505), P(t + .078, .185, .505), P(t + .032, .198, .505), shade(col, 1.22));
        }
    }
    plate(x, y, z, w = .73, h = .68) {
        if (!this.near) {
            this.a.box(x, y, z, w, h, .268, iron);
            return;
        }
        const start = this.a.vertexCount;
        const rim = [
            [
                -.5,
                -.33
            ],
            [
                -.37,
                -.49
            ],
            [
                .34,
                -.5
            ],
            [
                .5,
                -.35
            ],
            [
                .49,
                .32
            ],
            [
                .37,
                .5
            ],
            [
                -.32,
                .47
            ],
            [
                -.5,
                .36
            ]
        ];
        const ring = (k, d)=>rim.map(([u, v])=>[
                    x + w * u * k,
                    y + h * v * k,
                    z + d
                ]);
        const a = ring(1, -.21), b = ring(1, .087), c = ring(.81, .147);
        for(let i = 0; i < 8; i++){
            const j = (i + 1) % 8;
            quad(this.a, a[i], a[j], b[j], b[i], 0x484337);
            quad(this.a, b[i], b[j], c[j], c[i], i >= 3 && i <= 5 ? 0x968568 : 0x776958);
            tri(this.a, c[i], c[j], [
                x,
                y,
                z + .167
            ], shade(iron, .94 + .013 * i));
        }
        this.finish.cover(start, 1, (a, b)=>[
                .5 + (a - x) / w,
                .5 - (b - y) / h
            ]);
        this.bolt(x, y, z + .178, Math.min(w, h) * .201);
        if (w > .7) for (const s of sides)this.bolt(x + s * w * .32, y + s * h * .29, z + .152, .039);
    }
    banner(x, y, z, w, shield = false) {
        const { cloth, trim } = this.colors;
        const start = this.a.vertexCount;
        const fabric = [];
        const P = (u, v, l = 0)=>{
            const drape = (1 - 4 * u * u) * (.122 + .044 * Math.cos(4 * v));
            const pleat = (.061 + .032 * v) * Math.cos(u * 11 + v * .91) + .021 * Math.sin(u * 19 - v) + .035 * Math.sin(6 * v + u * u * 8);
            return [
                x + w * u,
                y - w * (v + (shield ? 0 : drape)),
                z + w * (shield ? .092 - .31 * u * u : pleat + .043 * v) + l
            ];
        };
        if (shield) {
            const path = [
                [
                    0,
                    0
                ],
                [
                    .135,
                    .12
                ],
                [
                    .35,
                    .197
                ],
                [
                    .51,
                    .158
                ],
                [
                    .469,
                    .323
                ],
                [
                    .435,
                    .64
                ],
                [
                    .32,
                    .805
                ],
                [
                    0,
                    1.02
                ]
            ];
            const loop = path.concat(path.slice(1, -1).reverse().map(([u, v])=>[
                    -u,
                    v
                ]));
            const band = (k, l)=>loop.map(([u, v], i)=>P(k * u, .51 + (v - .51) * k, l + .032 * (this.rand(i, 42) - .5)));
            const rings = [
                band(1, -.344),
                band(1, .048),
                band(.952, .131),
                band(.838, .139),
                band(.8, 0)
            ];
            for(let i = 0; i < loop.length; i++){
                const j = (i + 1) % loop.length;
                for(let r = 0; r < 4; r++){
                    const a = rings[r], b = rings[r + 1], rimStart = this.a.vertexCount;
                    quad(this.a, a[i], a[j], b[j], b[i], [
                        0x73422d,
                        0xedb654,
                        shade(brass, .94 + .088 * this.rand(i, 7)),
                        0xffcf77
                    ][r]);
                    this.finish.cover(rimStart, 2, (px, py)=>[
                            .5 + (px - x) / w,
                            (y - py) / w
                        ]);
                }
                tri(this.a, rings[4][i], rings[4][j], P(0, .51), shade(cloth, .77 + .16 * (i % 3)));
                tri(this.a, rings[0][i], rings[0][j], P(0, .51, -.36), wood);
                if (i % 2 || i === 0) this.bolt(...band(.895, .151)[i], i === 0 ? .089 : .057);
            }
            for (const s of sides){
                this.beam(x + s * .56, y - 2.24, x + s * .56, y - .84, z - .398, .31, .38, recess);
                this.plate(x + s * 1.155, y - 1.16, z - .23, .68, .46);
            }
        } else {
            const edge = (u)=>1.61 - .82 * Math.abs(u) + .008 * Math.sin(u * 41);
            const columns = [
                -.5,
                -.464,
                ...Array.from({
                    length: 15
                }, (_, i)=>(i - 7) / 16),
                .464,
                .5
            ];
            for(let i = 0; i < columns.length - 1; i++){
                const u = columns[i], b = columns[i + 1];
                for(let j = 0; j < 5; j++){
                    const L = (a, k)=>P(a, k * edge(a) / 5);
                    const a = L(u, j), c = L(b, j + 1), left = L(u, j + 1), right = L(b, j);
                    const color = i === 0 || i === columns.length - 2 ? trim : shade(cloth, .918 + .096 * Math.cos(u * 14 + j * .35));
                    tri(this.a, a, left, c, color);
                    tri(this.a, a, c, right, color);
                    if (j < 4 && Math.abs(u) < .45) fabric.push([
                        a,
                        left,
                        c
                    ], [
                        a,
                        c,
                        right
                    ]);
                }
                quad(this.a, P(u, edge(u)), P(b, edge(b)), P(b, edge(b), -.055), P(u, edge(u), -.055), 0x813225);
                quad(this.a, P(u, edge(u), .013), P(b, edge(b), .013), P(b, edge(b) - .051, .013), P(u, edge(u) - .051, .013), trim);
            }
            if (this.near) this.paint(start, (px, py)=>[
                    .52 + .89 * (px - x) / w,
                    .013 + .054 * (y - py) / w
                ]);
            this.beam(x - w * .62, y, x + w * .62, y, z + .041, .147, .17, iron);
            this.a.prim(UNIT.cyl, x, y, z + .04, .228, .121, .228, brass, 0, 0, pi / 2);
            this.beam(x, y, x, y - .31, z + .108, .104, .086, brass);
            for (const s of sides){
                const u = .5 * s;
                for(let j = 0; j < 5; j++){
                    const a = j * edge(u) / 5, d = (j + 1) * edge(u) / 5;
                    quad(this.a, P(u, a), P(u, d), P(u, d, -.05), P(u, a, -.05), brass);
                    if (this.near) {
                        const stitch = (t, b)=>{
                            const p = P(.464 * s, edge(.464 * s) * j / 5), q = P(.464 * s, edge(.464 * s) * (j + 1) / 5);
                            return [
                                p[0] + s * b,
                                p[1] + t * (q[1] - p[1]),
                                p[2] + t * (q[2] - p[2]) + .018
                            ];
                        };
                        for(let k = 0; k < 3; k++)quad(this.a, stitch(k / 3, 0), stitch(k / 3 + .176, 0), stitch(k / 3 + .176, .014), stitch(k / 3, .014), 0xe6a138);
                    }
                }
                this.a.prim(UNIT.cyl, x + s * w * .55, y, z - .115, .18, .62, .18, brass, pi / 2);
                for (const u of [
                    .27,
                    .405
                ]){
                    this.a.prim(UNIT.cyl, x + s * w * u, y, z + .04, .29, .187, .29, u > .3 ? trim : cloth, 0, 0, pi / 2);
                    this.beam(x + s * w * u, y + .01, x + s * w * u, y - .382, z + .082, .174, .097, u > .3 ? brass : cloth);
                }
            }
        }
        const k = shield ? .72 : 1, cy = shield ? .49 : .69;
        const mark = (a, b, c, color, eye = false)=>{
            if (shield) {
                tri(this.a, a, b, c, color);
                if (!eye) for (const [p, q] of [
                    [
                        a,
                        b
                    ],
                    [
                        b,
                        c
                    ],
                    [
                        c,
                        a
                    ]
                ]){
                    quad(this.a, p, q, [
                        q[0],
                        q[1],
                        z
                    ], [
                        p[0],
                        p[1],
                        z
                    ], 0xad6a2a);
                }
                return;
            }
            const min = Math.min(a[0], b[0], c[0]), max = Math.max(a[0], b[0], c[0]);
            for (const face of fabric){
                if (face.every((p)=>p[0] < min) || face.every((p)=>p[0] > max)) continue;
                let polygon = [
                    a,
                    b,
                    c
                ];
                const cross = (p, q, r)=>(q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
                for(let i = 0; i < 3 && polygon.length; i++){
                    const p = face[i], q = face[(i + 1) % 3], next = [];
                    for(let j = 0; j < polygon.length; j++){
                        const u = polygon[j], v = polygon[(j + 1) % polygon.length], du = cross(p, q, u), dv = cross(p, q, v);
                        if (du >= 0) next.push(u);
                        if (du >= 0 !== dv >= 0) {
                            const t = du / (du - dv);
                            next.push([
                                u[0] + (v[0] - u[0]) * t,
                                u[1] + (v[1] - u[1]) * t,
                                0
                            ]);
                        }
                    }
                    polygon = next;
                }
                const [p, q, r] = face, area = cross(p, q, r);
                const fitted = polygon.map((v)=>[
                        v[0],
                        v[1],
                        (p[2] * cross(q, r, v) + q[2] * cross(r, p, v) + r[2] * cross(p, q, v)) / area + (eye ? .017 : .009)
                    ]);
                for(let i = 2; i < fitted.length; i++)tri(this.a, fitted[0], fitted[i - 1], fitted[i], color);
            }
        };
        const F = (a, b)=>P(a * k, cy + b * k, w * (shield ? .059 : .053));
        for (const s of sides){
            const nose = F(0, .282), ear = F(.355 * s, -.178), brow = F(0, -.022), center = F(0, .056);
            center[2] += shield ? .142 : .066;
            mark(nose, ear, center, s === 1 ? trim : 0xe89630);
            mark(ear, brow, center, 0xffda65);
            const eye = (u, v)=>{
                const a = u / .355, b = (v + .178 * a - .056 * (1 - a)) / .226;
                return [
                    0,
                    1,
                    2
                ].map((i)=>a * ear[i] + b * nose[i] + (1 - a - b) * center[i] + (i === 2 ? .009 : 0));
            };
            mark(eye(.06, .037), eye(.18, -.031), eye(.081, .088), 0x902b24, true);
            mark(F(0, -.075), F(.124 * s, -.075), F(.18 * s, -.234), trim);
            mark(F(0, -.075), F(.18 * s, -.234), F(0, -.151), trim);
            for(let j = 0; j < 8; j++){
                const t = j * .168 + .05, u = .36 * Math.sin(t) * s, v = .064 + .35 * Math.cos(t);
                const a = F(u, v), tip = F(u + .015 * s, v - .093);
                mark(a, F(u - .016 * s, v - .058), tip, trim);
                mark(a, tip, F(u + .027 * s, v - .05), 0xf6a734);
                mark(a, F(u + .093 * s, v - .045), F(u + .064 * s, v - .008), trim);
            }
        }
        mark(F(-.08, -.13), F(0, -.308), F(.08, -.13), trim);
        if (!shield) for(let i = start; i < this.a.vertexCount; i++)this.wind[i] = Math.max(0, y - this.a.pos[i * 3 + 1]) * .019;
    }
    lamp(x, y, z) {
        this.a.prim(UNIT.cyl6, x, y, z, .59, .76, .59, new T.Color(...finishes.lantern));
        for (const s of sides){
            this.a.prim(UNIT.cyl6, x, y + s * .38, z, .76, .106, .76, brass);
            this.beam(x + s * .29, y - .37, x - s * .29, y + .37, z + .273, .045, .065, iron);
            this.beam(x + s * .27, y - .38, x + s * .27, y + .38, z, .07, .11, iron);
        }
        this.a.prim(UNIT.cyl, x, y - .5, z, .38, .19, .38, iron);
        this.a.prim(UNIT.cone, x, y + .57, z, .86, .35, .86, iron);
        this.a.prim(UNIT.cyl, x, y + .79, z, .144, .38, .144, brass);
    }
    roof() {
        for(let side = 0; side < 4; side++)this.face(side * pi / 2, 0, 0, ()=>{
            const point = (u, t, h = 0)=>{
                const r = 3.11 - 2.87 * t;
                return [
                    u * r,
                    10.33 + .71 * t + 2.44 * t * t + .32 * u ** 4 * (1 - t) + h,
                    r
                ];
            };
            const rows = this.near ? 6 : 3;
            for(let i = 0; i < rows; i++){
                const n = this.near ? 13 - i * 2 : 2;
                for(let j = 0; j < n; j++){
                    const seed = i * 37 + j + side * 113, t = i / rows, b = (i + 1) / rows;
                    const seam = (k)=>2 * k / n - 1 + (k === 0 || k === n || !this.near ? 0 : (this.rand(seed - j + k, 19) - .5) * .47 / n);
                    const u = seam(j), v = seam(j + 1);
                    const l = t - (this.near ? .029 + .033 * this.rand(seed) : 0);
                    const color = finishes.shingles[Math.floor(this.rand(seed, 2) * 5)];
                    if (!this.near) {
                        quad(this.a, point(u, l), point(v, l), point(v, b), point(u, b), color);
                        continue;
                    }
                    const start = this.a.vertexCount;
                    const cut = (.046 + .11 * this.rand(seed, 12)) * (v - u), m = (u + v) / 2, tilt = .04 * (this.rand(seed, 8) - .5);
                    const lip = [
                        point(u, l + .042, .134),
                        point(u + cut, l, .135),
                        point(m, l - .009, .184),
                        point(v - cut, l + tilt, .148),
                        point(v, l + .037, .13)
                    ];
                    const back = [
                        point(u, b, .029),
                        point(m, b, .056),
                        point(v, b, .029)
                    ];
                    tri(this.a, lip[0], lip[1], back[0], color);
                    quad(this.a, lip[1], lip[2], back[1], back[0], color);
                    quad(this.a, lip[2], lip[3], back[2], back[1], shade(color, .93));
                    tri(this.a, lip[3], lip[4], back[2], color);
                    const drop = ([x, y, z], h)=>[
                            x,
                            y - h,
                            z
                        ];
                    for(let k = 0; k < 4; k++){
                        const a = lip[k], b = lip[k + 1];
                        quad(this.a, a, b, drop(b, .029), drop(a, .029), shade(color, 1.14));
                        quad(this.a, drop(a, .029), drop(b, .029), drop(b, .215), drop(a, .215), 0x552336);
                    }
                    for (const j of [
                        0,
                        2
                    ])quad(this.a, lip[j * 2], back[j], drop(back[j], .084), drop(lip[j * 2], .194), 0x642535);
                    this.finish.cover(start, 4, (px, py, pz)=>[
                            (px / pz - u) / (v - u),
                            (b - (3.11 - pz) / 2.87) / (b - l)
                        ]);
                }
            }
            this.beam(-2.2, 10.21, 2.2, 10.21, 3, .33, .36, wood);
            for (const s of sides){
                this.beam(2 * s, 10.21, 3.14 * s, 10.52, 3, .38, .34, oak);
                this.plate(2.19 * s, 10.3, 3.18, .28, .39);
            }
            for(let j = -2; j <= 2; j++)this.face(pi / 2, j, 2.44, ()=>{
                this.beam(-.99, 10.19, .73, 10.063, 0, .398, .326, oak, .74);
                this.beam(-.51, 9.64, .37, 10.046, 0, .294, .264, wood, .68);
                if (this.near) {
                    this.face(-pi / 2, .744, 0, ()=>{
                        this.beam(-.138, 10.066, .138, 10.066, 0, .224, .057, 0xc4854f);
                        this.bolt(0, 10.068, .03, .061);
                    });
                }
            });
        });
        for(let i = 0; i < 4; i++)this.face(pi / 4 + i * pi / 2, 0, 0, ()=>{
            const shoe = this.a.vertexCount;
            const path = [
                [
                    3.86,
                    10.43,
                    .27
                ],
                [
                    4.14,
                    10.49,
                    .274
                ],
                [
                    4.37,
                    10.62,
                    .243
                ],
                [
                    4.52,
                    10.83,
                    .208
                ],
                [
                    4.57,
                    11.069,
                    .144
                ]
            ];
            const sections = path.map(([u, y, r], i)=>{
                const a = i * .357;
                return Array.from({
                    length: 8
                }, (_, j)=>{
                    const b = (j + .5) * pi / 4, d = r * Math.cos(b);
                    return [
                        u - d * Math.sin(a),
                        y + d * Math.cos(a),
                        r * Math.sin(b)
                    ];
                });
            });
            for(let i = 1; i < sections.length; i++)for(let j = 0; j < 8; j++){
                const a = sections[i - 1], b = sections[i], k = (j + 1) % 8;
                quad(this.a, a[j], a[k], b[k], b[j], j === 1 || j === 6 ? 0xe7ac50 : shade(brass, .86 + i * .041));
                if (i === 4) tri(this.a, b[j], b[k], [
                    4.57,
                    11.14,
                    0
                ], 0xffcb68);
            }
            this.finish.cover(shoe, 2, (x, y)=>[
                    (x - 3.7) / 1.1,
                    (11.25 - y) / 1.06
                ]);
            for(let j = 0; j < 4; j++){
                const H = (t)=>10.74 + .39 * t + 2.44 * t * t;
                this.beam(4.42 - j * 1.02, H(j / 4), 4.42 - (j + 1) * 1.02, H((j + 1) / 4), 0, .27, .366, j % 2 ? 0x933b38 : 0x883036);
            }
        });
        const finial = this.a.vertexCount;
        this.a.prim(UNIT.cone, 0, 13.84, 0, 1.18, .81, 1.18, brass);
        this.a.prim(UNIT.cyl, 0, 13.62, 0, .84, .36, .84, brass);
        this.finish.cover(finial, 2, (x, y)=>[
                .5 + x * .8,
                (14.29 - y) / .98
            ]);
        this.a.prim(UNIT.cyl, 0, 14.30, 0, .182, 1.28, .182, iron);
        for (const y of [
            13.94,
            14.88
        ])this.a.prim(UNIT.cyl, 0, y, 0, .33, .12, .33, brass);
        this.a.prim(UNIT.ico, 0, 15.03, 0, .34, .4, .34, this.colors.trim);
    }
    footing(x, z) {
        if (!this.near) {
            this.a.prim(UNIT.cyl, x, .47, z, 1.52, 1.24, 1.58, 0x978271, 0, pi / 8);
            return;
        }
        const block = (u, y, d, w, h, depth, col)=>{
            const start = this.a.vertexCount;
            const id = Math.round(u * 151 + y * 53 + d * 103);
            const outline = [
                [
                    -.5,
                    -.38
                ],
                [
                    -.39,
                    -.5
                ],
                [
                    .41,
                    -.5
                ],
                [
                    .5,
                    -.39
                ],
                [
                    .5,
                    .424
                ],
                [
                    .456,
                    .51
                ],
                [
                    -.43,
                    .5
                ],
                [
                    -.5,
                    .413
                ]
            ];
            const ring = (v, k)=>outline.map(([a, b], i)=>{
                    const nick = this.rand(id + i, 4);
                    return [
                        u + (a * k + .077 * (nick - .5)) * w,
                        y + h * v + .059 * (this.rand(id, i) - .5),
                        d + (b * k + .061 * (this.rand(i, id) - .5)) * depth
                    ];
                });
            const A = ring(.01, .939), B = ring(.113, 1), C = ring(.83, .995), D = ring(.998, .887);
            const chip = 5 + (id & 1);
            C[chip][1] -= .106;
            D[chip][2] -= .128;
            if (y < 0) tri(this.a, B[6], [
                u,
                y + .32,
                d + depth * .526
            ], B[5], 0x696b42);
            for(let j = 0; j < 8; j++){
                const k = (j + 1) % 8;
                quad(this.a, A[j], B[j], B[k], A[k], shade(col, .67));
                quad(this.a, B[j], C[j], C[k], B[k], shade(col, .9 + .15 * this.rand(j, id)));
                quad(this.a, C[j], D[j], D[k], C[k], shade(col, 1.07 + .091 * this.rand(id, j)));
                tri(this.a, D[j], D[k], [
                    u,
                    y + h,
                    d
                ], col);
            }
            this.finish.cover(start, 3, (x, v, z)=>[
                    .5 + .81 * (x - u) / w + .16 * (z - d) / depth,
                    1 - (v - y) / h
                ]);
        };
        this.a.box(x, .485, z, 1.211, 1.111, 1.384, 0x806d57);
        for(let i = 0; i < 2; i++){
            const w = i ? 1.34 : 1.49, h = i ? .575 : .68, y = i ? .532 : -.151;
            const cut = (i ? .26 : -.23) * Math.sign(x);
            for (const s of sides){
                const width = w / 2 - s * cut;
                block(x + s * (w - width) / 2, y, z, width - .004, h, 1.58 - i * .1, shade(i ? 0xab947d : 0x917966, .93 + .104 * this.rand(i, s)));
            }
        }
        for(let j = 0; j < 7; j++){
            const dx = .67 * (this.rand(j, 3) * 2 - 1), r = .089 + .203 * this.rand(j, 6);
            this.a.prim(UNIT.ico, x + dx, .057, z + .82, r, .154, r * .87, j % 2 ? 0x82715b : 0x736e3b, 0, j);
            if (j < 3) this.a.prim(UNIT.ico, x + dx * .718, 1.106, z + .557, r * 1.14, .13, .216, 0x879938, 0, j);
            if (j < 4) this.a.prim(UNIT.ico, x + dx * .58, .541, z + .746, r, .092, .119, 0x85983e, 0, .3);
        }
    }
    tower() {
        for(let i = 0; i < 4; i++)this.face(i * pi / 2, 0, 0, ()=>{
            for(let j = -3; j <= 3; j++){
                this.beam(j * .644, -.28, j * .596, 7.96, 2.05, .664, .38, shade(wood, .68 + .35 * this.rand(j, i)), .93);
            }
            for (const s of sides){
                this.beam(s * 1.87, .51, -s * 1.82, 4.85, 2.32 + s * .07, .55, .31, oak);
                this.beam(s * 2.19, -.23, s * 1.92, 8.39, 2.31, .939, .806, oak, .83);
                this.beam(s * 1.57, 7.6, s * 1.57, 10.23, 1.96, .51, .55, oak);
                this.beam(s * 1.57, 8.98, s * .54, 10.13, 2.07, .36, .38, wood);
                this.beam(s * 1.55, 9.16, s * 2.53, 10.15, 1.89, .36, .34, oak);
                this.beam(s * 1.81, 7.89, s * 1.81, 10.21, 1.83, .45, .28, recess);
            }
            for (const h of [
                .49,
                2.69,
                7.58
            ]){
                this.beam(-2.52, h, 2.52, h, 2.42, h > 7 ? .79 : .49, .52, h === .49 ? recess : oak);
                if (h > 1) for (const s of sides){
                    const x = s * (2.2 - .034 * h);
                    this.plate(x, h, 2.782, .88, h > 7 ? .85 : .61);
                    this.face(pi / 2 * s, x + s * .377, 2.592, ()=>this.beam(-.248, h, .34, h, 0, .446, .118, iron, 1, false));
                }
            }
            this.beam(-2.28, 8.23, 2.28, 8.23, 1.84, .58, .33, wood);
            this.beam(-2.48, 9.94, 2.48, 9.94, 2, .41, .45, recess);
            this.a.box(0, 9.15, 1.39, 1.78, 1.31, .12, new T.Color(...finishes.window));
            for (const s of sides){
                this.beam(s * .96, 9.26, s * .48, 9.82, 1.934, .225, .36, oak);
                this.beam(.87 * s, 8.46, .87 * s, 9.8, 1.71, .245, .71, wood);
                for (const j of [
                    -.45,
                    0,
                    .45
                ])this.beam(j - .5 * s, 8.5, j + .5 * s, 9.77, 1.63, .067, .076, wood);
            }
            this.beam(-1.11, 8.5, 1.11, 8.5, 1.94, .25, .63, oak);
            if (i % 2 === 0) for (const s of sides)this.footing(2.22 * s, 2.24);
            if (i % 2 === 0) this.banner(0, 7.14, 2.915, 2.46);
        });
        for (const h of [
            7.8,
            9.98
        ])this.a.box(0, h, 0, 5, .31, 5, recess);
        this.roof();
    }
    pillar(x, y = 0) {
        this.a.prim(UNIT.cyl, x, y + .16, 0, 1, .56, 1, 0x75605a);
        for (const s of sides)this.face(s === 1 ? 0 : pi, x, 0, ()=>{
            this.beam(0, y + .31, 0, y + 4.74, .3, .73, .62, oak, .88);
            for (const h of [
                1,
                3.77
            ])this.plate(0, y + h, .651, .79, .53);
            if (this.near) for(let i = 0; i < 3; i++)this.a.prim(UNIT.cyl, 0, y + 4.19 + i * .083, .33, .87, .072, .87, 0xc58a53);
        });
    }
    wall(len, rise = 0, damage = 0, flag = false) {
        const n = Math.round(len / .86), w = len / n;
        for(let i = 0; i < n; i++){
            const t = (i + .5) / n, x = (t - .5) * len, y = rise * t;
            const hit = Math.abs(t - .5) < .19;
            if (damage === 2 && hit) continue;
            const variant = Math.floor(this.rand(i, 112) * 6);
            const h = y + 4.17 + this.rand(i) * .49 - (damage && hit ? 1.31 : 0);
            const col = shade(wood, .79 + this.rand(i, 3) * .29);
            const count = this.near ? 8 : 6, lean = .104 * (this.rand(i, 2) - .5);
            const ring = (v)=>Array.from({
                    length: count
                }, (_, j)=>{
                    const a = (j + .5) * 2 * pi / count + lean;
                    const r = .984 + .056 * this.rand(variant, j);
                    return [
                        x + Math.cos(a) * w * (this.near ? .555 : .601) * r,
                        v,
                        Math.sin(a) * (.455 + .057 * this.rand(i, 7)) * r + lean * (v - y) * .37
                    ];
                });
            const A = ring(y - .45), B = ring(h), C = ring(y + .614);
            const peak = [
                x + .285 * (this.rand(i) - .5),
                h + .81 + .238 * this.rand(i, 1),
                lean * 1.97
            ];
            const D = B.map(([px, py, pz], j)=>{
                const k = .19 + .32 * this.rand(variant, j + 2);
                B[j][1] += .478 * this.rand(i + 73, j) - .134;
                return [
                    peak[0] + (px - peak[0]) * k,
                    py + .51 + .194 * this.rand(variant, j),
                    peak[2] + (pz - peak[2]) * k
                ];
            });
            for(let j = 0; j < count; j++){
                const k = (j + 1) % count;
                if (this.near) quad(this.a, A[j], C[j], C[k], A[k], shade(col, .68));
                const start = this.a.vertexCount;
                quad(this.a, this.near ? C[j] : A[j], B[j], B[k], this.near ? C[k] : A[k], shade(col, .9 + .148 * this.rand(i, j)));
                if (this.near) this.paint(start, (px, py, pz)=>[
                        this.rand(i, 51) > .5 ? .038 + .15 * (py - y) + this.rand(i, 37) * .219 : .969 - .158 * (py - y) - this.rand(i, 55) * .19,
                        (1 + (variant + i) % 7 + .5 + ((px - x) * .42 + pz * .43)) / 8
                    ]);
                const axe = this.a.vertexCount;
                const cut = shade(0xdca765, .78 + .315 * this.rand(j, variant));
                if (this.near) {
                    const lip = B[j].map((n, l)=>(n + B[k][l]) * .5);
                    lip[1] -= .082 + .244 * this.rand(j, i);
                    lip[0] += (lip[0] - x) * .032;
                    lip[2] *= 1.036;
                    tri(this.a, B[j], lip, B[k], shade(cut, .84));
                    tri(this.a, B[j], D[j], B[k], shade(cut, .924));
                    tri(this.a, D[j], D[k], B[k], cut);
                }
                tri(this.a, this.near ? D[j] : B[j], peak, this.near ? D[k] : B[k], shade(cut, 1.067));
                this.finish.cover(axe, 7, (px, py, pz)=>[
                        .5 + (px - x) * .69 + pz * .24,
                        (peak[1] - py) / 1.22
                    ]);
            }
        }
        for (const s of sides)this.face(s === 1 ? 0 : pi, 0, 0, ()=>{
            const H = (x)=>rise * (.5 + s * x / len);
            for (const h of [
                1,
                3.77
            ]){
                const half = len / 2;
                const rail = (a, b)=>this.beam(a, H(a) + h, b, H(b) + h, .494, .525, .344, oak, .965);
                if (damage) {
                    rail(-half, -len * .2);
                    rail(len * .2, half);
                } else rail(-half, half);
                for (const x of [
                    -half + .64,
                    half - .64
                ])this.plate(x, H(x) + h, .71, .556, .569);
            }
            if (!damage && s < 0) this.beam(-len * .42, H(-len * .42) + 1, len * .42, H(len * .42) + 3.77, .503, .426, .293, wood);
            if (flag && !damage) this.banner(0, 3.6 + rise / 2, .85, 1.45);
        });
    }
    platform() {
        for (const s of sides){
            this.beam(s * 1.62, 0, s * 1.62, 4.23, 0, .36, .4);
            this.beam(s * 1.62, 1.36, 0, 3.03, 0, .32, .31, oak);
        }
        for(let j = 0; j < 5; j++)this.beam(-2, 3, 2, 3, j * .41, .19, .43, oak);
        this.beam(-1.95, 4.21, 1.95, 4.21, 0, .24, .26);
    }
    leaf(width = 4.23, height = 5.86) {
        const n = Math.ceil(width / .52);
        for(let j = 0; j < n; j++)this.beam((j + .5) * width / n, .04, (j + .5) * width / n, height, 0, width / n, .28, shade(wood, .71 + .28 * this.rand(j)));
        for (const s of sides)this.face(s === 1 ? 0 : pi, s === 1 ? 0 : width, 0, ()=>{
            for (const y of [
                .45,
                height * .46,
                height - .47
            ]){
                this.beam(0, y, width, y, .18, .32, .19, iron);
                for(let j = 0; j < n; j++)this.bolt((j + .5) * width / n, y, .298);
                this.a.prim(UNIT.cyl, s === 1 ? 0 : width, y, 0, .46, .59, .46, brass);
            }
            this.plate(s === 1 ? width - .21 : .21, height * .46, .33, .41, .63);
            this.beam(.12, .52, width - .12, height - .51, .17, .25, .18, oak);
        });
    }
    arch() {
        for(let j = 0; j < 8; j++){
            const first = this.a.pos.length;
            this.beam(-4.65, 0, 4.65, 0, 0, .637, .663, shade(wood, .84 + .135 * this.rand(j)), 1);
            for (const p of [
                this.a.pos,
                this.a.nor
            ])for(let i = first; i < p.length; i += 3){
                const h = p[i + 1];
                p[i + 1] = (p === this.a.pos ? 6.238 : 0) - p[i + 2];
                p[i + 2] = (p === this.a.pos ? (j - 3.5) * .63 : 0) + h;
            }
        }
        for (const s of sides)this.face(s === 1 ? 0 : pi, 0, 0, ()=>{
            for(let i = 0; i < 3; i++)this.beam(-4.93, 6.28 + i * .65, 4.93, 6.28 + i * .65, 2.49, .7, .592, i === 1 ? recess : oak);
            for (const t of sides){
                for (const [a, b, c, d] of [
                    [
                        4.55,
                        3.81,
                        3.93,
                        5.07
                    ],
                    [
                        3.93,
                        5.07,
                        2.68,
                        6.23
                    ],
                    [
                        2.68,
                        6.23,
                        1.64,
                        6.48
                    ]
                ])this.beam(t * a, b, t * c, d, 2.21, .712, .637, wood);
                this.beam(t * 4.49, 4.41, t * 2.38, 6.53, 2.53, .672, .54, oak, .74);
                for (const h of [
                    4.88,
                    5.71
                ])this.bolt(t * (8.9 - h), h, 2.811, .104);
                this.beam(t * 4.84, 4.62, t * 3.37, 4.62, 2.74, .29, .398, oak);
                this.plate(t * 4.73, 4.62, 2.92, .61, .48);
                this.lamp(t * 3.69, 3.65, 2.77);
                for (const x of [
                    1.84,
                    4.03
                ])this.plate(t * x, 7.51, 2.84, .48, .85);
                const folds = this.a.vertexCount;
                for(let i = 0; i < 16; i++){
                    const P = (j, k)=>{
                        const u = j / 16, r = Math.sin(u * pi);
                        return [
                            t * (1.332 + u * 2.808),
                            7.71 - .493 * r - k * (.152 + .728 * r),
                            3.119 + .18 * r + .128 * r * Math.sin(k * 10 + u * 2)
                        ];
                    };
                    for(let j = 0; j < 7; j++)quad(this.a, P(i, j / 7), P(i + 1, j / 7), P(i + 1, (j + 1) / 7), P(i, (j + 1) / 7), shade(this.colors.cloth, [
                        1.079,
                        .992,
                        .77,
                        1.045,
                        .94,
                        .85,
                        .78
                    ][j]));
                }
                this.finish.cover(folds, 5, (x, y)=>[
                        (Math.abs(x) - 1.33) / 2.81,
                        (7.72 - y) / 1.44
                    ]);
                this.a.prim(UNIT.cyl, t * 4.14, 7.6, 2.87, .27, .47, .27, brass, pi / 2);
                this.bolt(t * 4.14, 7.6, 3.16, .15);
                this.a.prim(UNIT.cyl, t * 1.35, 7.64, 2.98, .256, .41, .256, brass, pi / 2);
                this.bolt(t * 1.35, 7.64, 3.2, .136);
            }
            this.beam(0, 7.41, 0, 9.43, 2.758, .54, .72, recess);
            for (const s of sides)this.beam(s * .98, 7.65, 0, 9.28, 2.767, .26, .416, oak);
            for (const t of sides){
                this.beam(-2.24, 6.46 + t * .443, 2.24, 6.46 + t * .443, 2.944, .196, .297, oak);
                this.beam(t * 2.175, 6.001, t * 2.175, 6.917, 2.949, .232, .314, oak);
                for (const r of sides){
                    const inset = this.a.vertexCount;
                    const corner = (a, b, z)=>[
                            t * (2.26 - a),
                            6.46 + r * (.524 - b),
                            z
                        ];
                    const outline = [
                        [
                            0,
                            0
                        ],
                        [
                            .436,
                            0
                        ],
                        [
                            .353,
                            .154
                        ],
                        [
                            .106,
                            .364
                        ],
                        [
                            0,
                            .379
                        ]
                    ];
                    for(let j = 1; j < 4; j++)tri(this.a, corner(0, 0, 3.124), corner(outline[j][0], outline[j][1], 3.124), corner(outline[j + 1][0], outline[j + 1][1], 3.124), brass);
                    this.finish.cover(inset, 2, (x, y)=>[
                            (2.26 - t * x) / .45,
                            (.524 - r * (y - 6.46)) / .38
                        ]);
                    this.bolt(t * 2.117, 6.46 + r * .373, 3.134, .082);
                }
            }
            this.banner(0, 10.01, 3.19, 2.935, true);
        });
    }
}
const modules = {
    short: (c)=>c.wall(3),
    medium: (c)=>c.wall(6),
    long: (c)=>c.wall(9),
    inside: (c)=>corner(c, pi / 2),
    outside: (c)=>corner(c, -pi / 2),
    angled: (c)=>corner(c, pi / 4),
    support: (c)=>c.pillar(0),
    slope: (c)=>c.wall(6, 1.8),
    damaged: (c)=>c.wall(6, 0, 1),
    broken: (c)=>c.wall(6, 0, 2),
    platform: (c)=>c.platform(),
    wicket: (c)=>minor(c, 2, 3),
    military: (c)=>minor(c, 5, 4.5),
    tower: (c)=>c.tower(),
    banner: (c)=>c.banner(0, 4, 0, 2),
    lantern: (c)=>c.lamp(0, 2, 0),
    crown: (c)=>{
        c.arch();
        for (const s of sides)c.face(0, s * 6.87, 0, ()=>c.tower());
    }
};
function corner(c, yaw) {
    c.pillar(0);
    c.face(0, -2.35, 0, ()=>c.wall(4));
    c.face(yaw, 0, 0, ()=>c.face(0, 2.35, 0, ()=>c.wall(4)));
}
function minor(c, width, h) {
    for (const s of sides)c.pillar(s * (width / 2 + .35));
    c.beam(-width / 2 - .77, h, width / 2 + .77, h, 0, .48, .84);
    c.face(0, -width / 2, 0, ()=>c.leaf(width, h - .26));
}
function stores(c) {
    const a = c.a;
    for (const [x, h, z] of [
        [
            -.83,
            1.59,
            0
        ],
        [
            .14,
            1.08,
            .29
        ]
    ]){
        for(let j = 0; j < 12; j++)c.face(j * pi / 6, x, z, ()=>{
            const stave = shade(oak, .814 + .31 * c.rand(j));
            c.face(pi / 2, 0, 0, ()=>{
                c.beam(.272 * h, .024, .319 * h, h * .5, 0, .112, h * .175, stave);
                c.beam(.319 * h, h * .5, .272 * h, h, 0, .112, h * .175, stave);
            });
            if (j % 2 === 0) c.bolt(0, h * .74, .351 * h, .036);
        });
        const hoops = a.vertexCount;
        for (const t of [
            .14,
            .74,
            .951
        ])a.prim(UNIT.cyl16, x, h * t, z, h * (t > .9 ? .655 : .713), .102, h * .72, iron);
        c.finish.cover(hoops, 1);
        a.prim(UNIT.cyl16, x, h - .046, z, .613 * h, .094, .613 * h, wood);
        for(let i = -1; i <= 1; i++)c.beam(x - h * .22, h + .005, x + h * .22, h + .005, z + i * h * .13, .021, h * .119, oak);
    }
    const sack = a.vertexCount;
    a.prim(UNIT.ico1, 1.18, .464, .316, 1.13, 1.14, .946, 0xc59765, .22, .19, .21);
    for (const s of sides){
        a.prim(UNIT.ico, 1.18 + s * .353, .167, .33, .511, .445, .63, 0xb78751, .1, s, .61);
        a.prim(UNIT.ico, 1.22 + s * .129, 1.051, .316, .254, .331, .259, 0xc99960, 0, 0, -s * .68);
    }
    c.finish.cover(sack, 5, (x, y)=>[
            x - .65,
            1 - y * .76
        ]);
    a.prim(UNIT.cyl, 1.22, .937, .316, .29, .133, .28, wood);
    for(let j = 0; j < 4; j++)c.beam(.46, .142 + j * .25, 1.72, .142 + j * .25, -.551, .245, .69, wood);
    for (const s of sides)c.beam(1.09 + s * .54, 0, 1.09 + s * .54, 1.072, -.16, .144, .16, oak);
    c.beam(.55, .11, 1.63, .97, -.095, .145, .114, oak);
}
function guardRack(c) {
    const a = c.a;
    for (const s of sides)c.beam(.91 * s, .01, .77 * s, 1.72, 0, .19, .54, wood);
    for (const y of [
        .38,
        1.42
    ])c.beam(-1.08, y, 1.08, y, .14, .21, .26, oak);
    for (const s of sides)for (const h of [
        .38,
        1.42
    ])c.bolt(s * .83, h, .29, .081);
    for(let j = -1; j <= 1; j++){
        const x = .44 * j, h = 2.57 + .27 * c.rand(j);
        c.beam(x, .02, x - .18, h, 0, .092, .094, oak);
        for(let k = 0; k < 3; k++)a.prim(UNIT.cyl, x - .116, 1.58 + k * .053, 0, .141, .049, .141, k === 1 ? brass : iron);
        a.prim(UNIT.cone, x - .18, h + .17, 0, .22, .55, .22, 0xb9bbc6);
        a.prim(UNIT.cyl, x - .18, h - .05, 0, .155, .19, .155, brass);
    }
    const rim = a.vertexCount;
    a.prim(UNIT.cyl16, .81, .83, .49, 1.62, .18, 1.62, brass, pi / 2 - .16);
    c.finish.cover(rim, 2);
    a.prim(UNIT.cyl16, .81, .85, .588, 1.466, .12, 1.466, c.colors.cloth, pi / 2 - .16);
    for(let j = 0; j < 12; j++){
        const edge = (i, r)=>[
                .81 + r * Math.cos(i * pi / 6),
                .85 + r * Math.sin(i * pi / 6),
                .66 - .162 * r * Math.sin(i * pi / 6)
            ];
        quad(a, edge(j, .231), edge(j, .723), edge(j + .981, .723), edge(j + .981, .231), shade(0x943739, .857 + .223 * c.rand(j)));
    }
    a.prim(UNIT.cyl, .81, .86, .664, .663, .113, .663, iron, pi / 2 - .16);
    a.prim(UNIT.ico1, .81, .86, .677, .54, .54, .32, brass);
    for(let j = 0; j < 12; j++)c.bolt(.81 + .64 * Math.cos(j * pi / 6), .85 + .64 * Math.sin(j * pi / 6), .65 - .105 * Math.sin(j * pi / 6), .044);
}
function timberMaterials() {
    const mat = new T.MeshLambertNodeMaterial({
        map: paintedSheet(),
        vertexColors: true,
        side: T.DoubleSide
    });
    const pigment = diffuseColor.rgb.min(1);
    mat.emissiveNode = attribute('glassLight', 'float').mul(vec3(.73, .361, .039)).add(pigment.mul(vec3(...finishes.bounce))).add(attribute('shelter', 'float').mul(pigment.mul(.257).add(vec3(.029, .018, .013))));
    mat.positionNode = positionLocal.add(vec3(0, 0, sin(time.mul(2.1).add(positionLocal.x.mul(2.8)).add(positionLocal.y)).mul(attribute('flutter', 'float'))));
    const mesh = (c)=>{
        const g = c.a.build();
        const glass = new Float32Array(c.a.vertexCount);
        for(let i = 0; i < glass.length; i++)glass[i] = Math.max(0, c.a.col[3 * i] - 1);
        g.setAttribute('glassLight', new T.BufferAttribute(glass, 1));
        c.finish.apply(g, c.uv, 'C', c.near);
        if (true) paintTimber(g, glass, c.finish.kinds);
        const shelter = new Float32Array(c.a.vertexCount);
        for(let i = 0; i < shelter.length; i++){
            const h = c.a.pos[i * 3 + 1], depth = Math.abs(c.a.pos[i * 3 + 2]);
            if (h > 5.86 && h < 6.603 && depth < 2.56) shelter[i] = .69;
            else if (h > 9.49 && h < 10.59) shelter[i] = .51;
        }
        g.setAttribute('shelter', new T.BufferAttribute(shelter, 1));
        const flutter = new Float32Array(c.a.vertexCount);
        c.wind.forEach((v, i)=>flutter[i] = v);
        g.setAttribute('flutter', new T.BufferAttribute(flutter, 1));
        const m = new T.Mesh(g, mat);
        m.receiveShadow = true;
        m.castShadow = c.near;
        return m;
    };
    return {
        mat,
        mesh
    };
}
function timberGate(w, sign) {
    const { z } = CROWN_GATE, root = w.world.scenery;
    const { mat, mesh } = timberMaterials();
    const mobile = navigator.maxTouchPoints > 0;
    const district = integrated() ? timberDistrict(w, mesh) : null;
    function bay(name, x, d, yaw, draw, scale = 1) {
        const lod = new T.LOD();
        lod.name = 'Ironwild ' + name;
        lod.position.set(x, w.frame(x, d, yaw).y0, d);
        lod.rotation.y = yaw;
        lod.scale.setScalar(scale);
        for (const near of [
            true,
            false
        ]){
            const c = new Carver(near, Math.round(x * 7 + d * 29));
            draw(c);
            lod.addLevel(c.a.vertexCount ? mesh(c) : new T.Group(), near ? 0 : mobile ? 28 : 45, .09);
        }
        lod.addLevel(new T.Group(), 155, .05);
        root.add(lod);
    }
    function run(x, d, yaw, len, n) {
        const f = w.frame(x, d, yaw), step = len / n;
        w.col.addBox(x, d, len / 2, .1965, yaw, f.y0, f.y0 + 2.28, MAT_WOOD);
        const ground = (u)=>w.frame(...f.w(u, 0), 0).y0 - f.y0;
        if (district) district.line({
            x,
            z: d,
            yaw: yaw * Math.sign(x),
            length: len
        });
        else if (Array.from({
            length: n + 1
        }, (_, i)=>ground(i * step - len / 2)).every((h)=>Math.abs(h) < .01)) {
            const lod = new T.LOD();
            lod.name = 'Ironwild wall';
            lod.position.set(x, f.y0, d);
            lod.rotation.y = yaw;
            for (const near of [
                true,
                false
            ]){
                const group = new T.Group();
                for(let variant = 0; variant < 2; variant++){
                    const c = new Carver(near, Math.round(x * 53 + d * 13) + variant);
                    c.wall(step, 0, 0, variant === 0);
                    const m = new T.InstancedMesh(mesh(c).geometry, mat, Math.ceil((n - variant) / 2));
                    m.castShadow = near;
                    m.receiveShadow = true;
                    for(let i = variant; i < n; i += 2){
                        const transform = new T.Matrix4().makeScale(1, .987 + .028 * c.rand(i), 1);
                        transform.setPosition((i + .5) * step - len / 2, 0, 0);
                        m.setMatrixAt(i >> 1, transform);
                        m.setColorAt(i >> 1, new T.Color().setScalar(.83 + .23 * c.rand(i, 4)));
                    }
                    group.add(m);
                }
                const c = new Carver(near);
                for(let i = 1; i < n; i++)c.pillar(i * step - len / 2);
                group.add(mesh(c));
                lod.addLevel(group, near ? 0 : mobile ? 28 : 45, .09);
            }
            lod.addLevel(new T.Group(), 155, .05);
            root.add(lod);
        } else bay('wall', x, d, yaw, (c)=>{
            for(let i = 0; i < n; i++){
                const u = i * step - len / 2, h = ground(u);
                c.face(0, u + step / 2, 0, ()=>{
                    const start = c.a.pos.length;
                    c.wall(step, ground(u + step) - h, 0, i % 3 === 0);
                    for(let j = start + 1; j < c.a.pos.length; j += 3)c.a.pos[j] += h;
                });
                if (i) c.pillar(u, h);
            }
        });
        for(let i = 0; i < len; i++){
            if (district && hash2(i, x, d) < .56) continue;
            const [px, pz] = f.w(i - len / 2 + .5, (i % 2 ? 1 : -1) * (.71 + .4 * hash2(i, x, d))), y = w.frame(px, pz, 0).y0;
            w.plant(i % 4 ? 'fern' : 'flower', px, y, pz, .7, .76, i, 1, i % 4 ? 1 : .51, i % 4 ? 1 : 1.73);
            w.acc(px, pz).prim(UNIT.ico, px, y, pz, .48, .31, .41, 0x73664c, 0, i);
        }
    }
    for(let i = 0; i < 19; i++)for(let j = -3; j <= 3; j++){
        const x = j * .748 + (i % 2 - .5) * .312 + (Math.abs(j) === 3 ? .17 * (hash2(i, j, 8) - .5) : 0), d = z - 2 + i * .56, h = w.frame(x, d, 0).y0;
        const slope = (w.frame(x, d + .28, 0).y0 - w.frame(x, d - .28, 0).y0) / .56;
        w.acc(x, d).prim(UNIT.cyl, x, h - .049, d, .831, .134, .614, shade(0xad8977, .72 + .36 * hash2(i, j, 11)), -Math.atan(slope), pi / 8 + .094 * (hash2(i, j, 14) - .5));
    }
    district?.install();
    bay('lintel', 0, z, 0, (c)=>c.arch());
    const y = w.frame(0, z, 0).y0;
    w.col.addBox(0, z, 5.075, 2.5945, pi, y + 5.9, y + 7.051, MAT_WOOD);
    for (const s of sides){
        sign(w.frame(0, z, s === 1 ? 0 : pi), 'Crown Gate', 0, 6.46, 2.986, 4.15, 'crown');
        run(s * 20.664, 32, 0, 23, 4);
        run(s * 30, -18, pi / 2, 30, 5);
        run(s * 30, 16, pi / 2, 24, 4);
        if (!district) bay('return', s * 9.063, z - 2.72, pi / 2, (c)=>c.wall(2.298));
        w.col.addBox(s * 9.063, z - 2.72, .2375, 1.149, pi, y, y + 4.77, MAT_WOOD);
        for (const outer of [
            false,
            true
        ]){
            const x = s * (outer ? 27 : 6.87), d = outer ? 32 : z, h = w.frame(x, d, 0).y0, k = outer ? .84 : 1;
            bay('tower', x, d, 0, (c)=>c.tower(), k);
            w.col.addBox(x, d, outer ? 2 : 2.375, outer ? 2 : 2.099, outer ? pi : 0, h, h + (outer ? 9.81 : 8.114), MAT_WOOD);
            const flag = flowingFlag(tiers.timber.cloth, x, true);
            flag.position.set(x, h + 14.40 * k, d);
            flag.scale.setScalar(k * 1.38);
            root.add(flag);
        }
        for (const t of sides){
            w.col.addBox(s * 4.524, z + t * 2.446, .2635, .267, pi, y, y + 8.772, MAT_WOOD);
            w.world.pendants.push({
                x: s * 3.69,
                y: y + 3.65,
                z: z + t * 2.77,
                fire: false
            });
        }
        for(let j = 0; j < 56; j++){
            const edge = j < 22;
            const x = s * (edge ? 2.72 + .44 * hash2(j, s, 91) : 4.27 + 5.14 * hash2(j, s, 97));
            const d = edge ? z - 1.6 + .45 * j : z + 3.23 + hash2(j, s, 7) * 1.51;
            const h = w.frame(x, d, 0).y0, r = .067 + hash2(j, s, 4) * (edge ? .132 : .317);
            const a = w.acc(x, d);
            a.prim(UNIT.ico, x, h - .013, d, r, r * .503, r * 1.14, j % 2 ? 0x987860 : 0x79695b, .15, j);
            if (!edge || j % 4 === 0) w.plant(j % 3 ? 'fern' : 'flower', x + .137 * s, h, d + .081, .44, .483, j, 1, 1, .83);
        }
        for (const dx of [
            4.7,
            6.7,
            8.98
        ]){
            const x = s * dx, d = z + (dx === 6.7 ? 3.72 : 2.72), a = w.acc(x, d);
            a.prim(UNIT.cyl, x, w.frame(x, d, 0).y0 - .045, d, dx === 6.7 ? 3.26 : 2.17, .112, 1.73, 0x75503c, 0, s * .21);
            a.prim(UNIT.cyl, x, w.frame(x, d, 0).y0 - .029, d, dx === 6.7 ? 2.71 : 1.76, .094, 1.35, 0x503736, 0, -s * .11);
        }
        bay('supplies', s * 7, z - 3.46, pi, (c)=>{
            if (c.near) stores(c);
        });
        bay('outfit', s * 6.68, z + 3.46, 0, (c)=>{
            if (c.near) (s < 0 ? stores : guardRack)(c);
        });
        for(let j = 0; j < 27; j++){
            const x = s * (4.57 + hash2(j, s, 4) * 5.6), d = z + 4.26 + hash2(j, s, 9) * 1.09, h = w.frame(x, d, 0).y0;
            w.plant(j % 3 ? 'flower' : 'fern', x, h, d, .64, .68, j, 1.3, .63, 1.74);
            if (j % 4 === 0) w.acc(x, d).prim(UNIT.ico1, x, h, d, .38, .242, .32, 0x776252);
        }
        const c = new Carver();
        c.leaf();
        const door = mesh(c);
        door.name = 'Crown leaf ' + s;
        door.position.set(s * 4.23, y, z - 2.12);
        door.rotation.y = -pi / 2;
        door.userData.hinge = s;
        root.add(door);
    }
}

return timberGate})();

import {An as motorWind} from "./Geo-Da-_XqHe-6060213467b2c3-skyd-b57dbe7bb17b22.js";
let motorMat,motorTrim;
function MotorMotion(){
 const w=motorWind,p=Acorn3.tt,a=ge('streetDetail','float').negate().max(0),o=M(w.clock.mul(2.25).add(a.floor().mul(.437))).mul(.61).add(.58);
 const fade=De(w.range.mul(.56),w.range,p.sub(w.eye).length()).oneMinus();
 return p.add(fe(.64,.16,.52).mul(a.fract().mul(w.banners).mul(w.breeze.add(w.pulse)).mul(o)).mul(fade.mul(w.animate)))
}
function MotorPaint(t){let n=motorMat;if(n)return n;let r=Mt??=new Oe().load(kt);r.name=`Ironwild - timber, quarry, iron and wool`,r.anisotropy=4;let a=Se(r,Ne()),o=De(14,48,ee(de,we)).oneMinus(),s=g.clone();motorMat=s,s.positionNode=MotorMotion(),s.receivedShadowNode=(e=>e.mul(e).mul(.81).add(e.mul(.19)));let c=t&&navigator.maxTouchPoints>0,l=motorTrim;l.name=`Ironwild - carved oak / brass / iron / slate`,l.colorSpace=j,l.anisotropy=c?1:4;let u=ge(`trimUV`,`vec2`),d=Se(l,u).rgb,f=De(.001,.014,u.y).mul(o).mul(i.snow.oneMinus()),p=Ne().mul(2),m=p.fract().sub(.5).abs(),h=p.fwidth().max(1e-4),_=De(.026,.098,h.x.max(h.y)).oneMinus().mul(o),v=m.sub(.414).negate().div(h),y=v.x.min(v.y),b=De(.05,1.03,y).oneMinus().mul(_),x=De(.06,1.04,y).mul(De(1.16,2.85,y).oneMinus()).mul(_),S=De(.006,.019,Ne().x),face=_e(Acorn3.Ct(ge("workshopLight","float"),De(-.23,.19,Te(ie,i.sunDir)).mul(.58).add(De(.49,.82,Te(ie,i.sunDir)).mul(.42)),De(.488,.512,Ne().x),De(.488,.512,Ne().y))),C=face.z,w=face.w,T=w.oneMinus().mul(C.oneMinus()).mul(S),E=w.mul(C),D=w.oneMinus().mul(C),O=w.mul(C.oneMinus()),k=pe(a.g,a.r,O.add(D)),A=O.mul(.635).add(E.mul(.487)).add(T.mul(.291)).add(D.mul(.625)),te=k.sub(A).mul(2.26).add(1.064).clamp(.53,1.69),ne=pe(1,te,o.mul(S)),re=g.colorNode.mul(ne),ae=pe(fe(.99,.59,.27),fe(.7,.83,1),E.add(T)),oe=Te(d,fe(.31,.56,.13)),se=pe(d,fe(oe),.28).mul(fe(.87,1.02,.87)),ce=u.x.lessThan(.25).and(u.y.lessThan(.333)).select(re.mul(oe.mul(.7).add(.66)),d.mul(.61).add(re.mul(.48))),le=(t?pe(re,ce,f.mul(.61)):pe(re,se.mul(.83).add(re.mul(.36)),f.mul(.62))).mul(b.mul(-.48).mul(S).add(1)).add(ae.mul(x.mul(S).mul(T.mul(.094).add(.057)))),ue=Te(ie,i.sunDir),me=face.y,he=pe(fe(.962,.948,1.074),fe(1.22,1.11,.97),me),ve=At.mul(i.sunVis).mul(o);s.colorNode=le.mul(pe(fe(1),he,ve));let ye=face.x,M=g.emissiveNode,be=le.max(t?.023:.047).mul(fe(.82,.71,.67)).mul(ye),xe=ie.y.mul(.54).add(.49).max(.085),Ce=le.mul(xe).mul(O.mul(.38).add(T.mul(.29)).add(E.mul(.092))).mul(ve).mul(fe(1.16,.94,.73)),Ee=ae.mul(De(.54,.84,ue)).mul(ve).mul(T.mul(.062).add(O.mul(.042)));return s.emissiveNode=M.mul(At.mul(-.29).add(1)).add(be.mul(At)).add(Ee).add(Ce),s.roughnessNode=pe(g.roughnessNode,O.mul(.73).add(E.mul(.88)).add(T.mul(.439)).add(D.mul(.964)),S.mul(.82)),s.metalnessNode=T.mul(.34),s}
const MotorBuild=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;class Architecture extends z{occlude(quarters                                     =false){
    const fall=(d       ,r       )=>Math.max(0,1-Math.abs(d)/r);
    for(let i=0;i<this.pos.length;i+=3){

      const x=Math.abs(this.pos[i]),y=this.pos[i+1],z=this.pos[i+2];
      if(quarters==='garage'){
        const bay=fall(z,6)*fall(y-3,4),wall=fall(z+4.6,2.3);
        const lamp=fall(x-4.55,2.7)*(fall(z-4.82,2.6)*fall(y-4,2.7)+wall*fall(y-2,2.9));
        const seat=fall(y,.32)*Math.max(fall(x-6.6,1),fall(x-3,1)*fall(z-5,1),fall(z+4.6,1));
        const shade=(1-.43*seat)*(1-.28*fall(y-5,1)*fall(x-6,1.8));
        this.bounce.push(this.col[i]>1.24?1.24:.12+.31*bay+.25*wall+.57*lamp+.28*fall(y-5.6,1.4));
        if(this.col[i]<=1.24)for(let j=0;j<3;j++)this.col[i+j]*=shade*(1+lamp*[.61,.24,.03][j]);
        continue;
      }
      }}mesh(){const m=super.mesh();m.material=MotorPaint(false);return m}indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}const Color=oe,site=Ve,BUILDING_OFFSET=Ue,streetTags=v,markStreet=y;const tri=l,lodgeArt=a=>getLodgeArt().lodgeArt(a),artisanKit=An,ceremony=bi,pennon=an,shingle=Sn,T={...LodgeThree,BufferAttribute:se,PerspectiveCamera:Acorn3.wn},LOOK=i,{BufferGeometry,Float32BufferAttribute}=T;


const standard=Re;const {gear,rim,machineShop}=(()=>{






                                     
const brass=0xd19446,edge=0xffcf73,steel=0x647083,iron=0x323041,copper=0xb15b36,pi=Math.PI;
const sides=[-1,1];
                
                                                                            
                                                                                  
                                  
 

// Revolve a chamfered section around Z. Open bore, dark inner wall and a cut lip.
function rim(a       ,x       ,y       ,z       ,r       ,bore       ,h       ,c       ,k       ,n=20){
  const path=[[bore,-h/2],[r,-h/2],[r,h/2-k],[r-k,h/2],[bore+k,h/2],[bore,h/2-k]];
  const point=(i       ,j       )   =>{
    const [u,v]=path[j%path.length],t=i*pi*2/n;
    return [x+u*Math.cos(t),y+u*Math.sin(t),z+v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<path.length;j++)
    quad(a,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),j===2||j===4?edge:j===5?iron:c);
}

function gear(art    ,g     ){
  const {a,b,bar,kit:{disc},tier}=art;
  const {radius:r,bore,teeth,thickness:d,hub,hubDepth}=g;
  const pitch=2*pi*r/teeth,root=r-pitch*.49;
  const radial=(t       ,u       )=>[Math.cos(t)*u,Math.sin(t)*u]         ;
  let n=a.vertexCount;
  for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    b(...radial(t,bore*.52),0,bore*1.07,g.spokeWidth,d*.7,copper,t,hewn(0,i,true,true),0,finish.copper);
  }
  disc(0,0,0,hub*2,hubDepth,iron);
  disc(0,0,hubDepth*.45,hub*1.72,d*.56,brass);
  disc(0,0,hubDepth*.65,hub*.95,d*.6,steel);
  rim(a,0,0,0,root,bore,d,brass,g.bevel,teeth*2);
  tier(n,0);n=a.vertexCount;
  for(let i=0;i<teeth;i++){
    const t=i*2*pi/teeth;
    // A wide buried root tapers to leave running clearance at the pitch circle.
    const first=a.vertexCount;
    bar(...radial(t,r-pitch*.29),0,pitch*.58,g.toothWidth*pitch,d*.92,(i+g.seed)%5?brass:0xc28442,t,finish.brass);
    for(let j=first*3;j<a.pos.length;j+=3){
      const c=Math.cos(t),s=Math.sin(t),u=a.pos[j]*c+a.pos[j+1]*s,v=a.pos[j+1]*c-a.pos[j]*s;
      if(u>r-.1*pitch){a.pos[j]+=s*v*.31;a.pos[j+1]-=c*v*.31}
    }
  }
  tier(n,1);n=a.vertexCount;
  if(g.reinforced)for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    bar(...radial(t,bore*.65),d*.35,bore*.72,g.spokeWidth*.32,d*.16,brass,t,finish.brass);
    disc(...radial(t,(root+bore)/2),d*.51,pitch*.185,d*.147,iron);
  }
  tier(n,2);
}

const train=[[1.84,16],[2.86,8]]         ;
function transmission(art    ){
  const {bar,b,kit:{disc}}=art;
  for(const [x,count] of train){
    bar(x,1.56,-7.35,.254,.93,.34,iron);
    for(const s of sides)bar(x+s*.162,1.43,-7.37,.123,.79,.28,steel,s*.47);
    b(x,1.19,-7.35,.74,.16,.6,copper,0,hewn(0,2,true,true));
    disc(x,1.99,-7.26,count*.026,.43,brass);
    disc(x,1.99,-7,.143,.6,steel);
  }
}

// Common pitch radius per tooth and counter-rotation keep both shafts in phase.
function rotors(){
  // Sample one clock and one distance for both shafts to prevent phase drift
  // when the camera crosses a quality threshold between their centers.
  let level=2;
  return train.map(([x,count],i)=>{
    const a=new Architecture(),art=lodgeArt(a);
    gear(art,{radius:.0425*count+.062,bore:i?.2:.472,teeth:count,thickness:.14,
      spokes:i?4:6,hub:i?.103:.17,hubDepth:.25,bevel:.014,toothWidth:.495,
      spokeWidth:i?.064:.095,seed:i,reinforced:true});
    if(i){
      const n=a.vertexCount;
      art.bar(.107,0,.243,.32,.076,.064,steel);
      art.kit.disc(.236,0,.344,.083,.214,copper);
      art.tier(n,1);
    }
    a.occlude(true);
    a.indirect((_x,y,z)=>.45+.29*Math.max(0,y+.24)+.38*z);
    const mesh=a.mesh(),g=mesh.geometry;
    mesh.name='Yard shaft '+count;
    mesh.castShadow=false;
    mesh.position.set(x,1.99,-6.77);
    mesh.rotation.z=i?pi/8:0;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      mesh.getWorldPosition(center);
      center.x+=2.35-x;
      const distance=camera.position.distanceToSquared(center);
      const low=!LOOK.cloudsOn.value;
      level=distance>(level===0?361:441)?0:low||distance>(level===2?100:81)?1:2;
      g.setDrawRange(0,distance>1024?0:g.userData.ranges[level]);
      if(!low&&level){
        mesh.rotation.z=(i?pi/8:0)+(i?-2:1)*Number(document.timeline.currentTime??performance.now())*.00032;
        mesh.updateMatrixWorld(true);
      }
    };
    const center=mesh.position.clone();
    return mesh;
  });
}


function machineShop(art    ){
  const {a,b,bar,line,pin,turn,kit:{disc}}=art;
  const oak=0x935334,heart=0x512c23;
  function bench(x       ,z       ){
    bar(x,.613,z,1.98,.87,1.43,heart);
    for(const s of sides){
      b(x,1.098,z+s*.432,2.32,.179,.88,s>0?oak:0x75422d,0,hewn(0,s+2));
      for(const t of sides){
        b(x+s*.962,.56,z+t*.71,.241,1.12,.23,oak,0,hewn(1,2,false,true));
        b(x+s*.962,1.065,z+t*.777,.242,.217,.246,iron,0,hewn(1,0,true,true));
        if(t>0)pin(x+s*.96,1.063,z+.908);
      }
      for(let j=0;j<3;j++){
        const y=.31+j*.27;
        bar(x+s*.422,y,z+.717,.788,.232,.119,j%2?0x804033:0x9b5830);
        bar(x+s*.422,y,z+.805,.26,.051,.084,brass,0,finish.brass);
      }
    }
  }

  // Ink geometry sits on the same inclined plane as the timber and rollers.
  function drawing(x       ,y       ,z       ,angle       ,blue        ){
    const n=a.vertexCount,ink=blue?0xffe9b7:0x753b27;
    bar(0,0,0,1.46,1.32,.122,heart);
    bar(0,0,.065,1.32,1.17,.018,blue?0x224c86:0xf2cb84,0,finish.cloth);
    for(const s of sides){
      bar(s*.711,0,.051,.094,1.36,.123,oak);
      b(0,s*.584,.129,.129,1.551,.129,blue?oak:0xf6d79d,pi/2,UNIT.cyl);
      for(const t of sides)b(.677*t,s*.584,.129,.158,.093,.158,brass,pi/2,UNIT.cyl,0,finish.brass);
      bar(.594*s,0,.081,.012,1,.006,ink);
      bar(0,.49*s,.081,1.2,.012,.006,ink);
    }
    const stroke=(u       ,v       ,U       ,V       )=>line(u,v,U,V,.084,.012,ink);
    for(const r of [.079,.254,.319]){
      for(let j=0;j<24;j++){
        const t=j*pi/12,q=t+pi/12;
        stroke(-.083+r*Math.cos(t),r*Math.sin(t),-.083+r*Math.cos(q),r*Math.sin(q));
        if(r>.3&&j%2===0)bar(-.083+.358*Math.cos(t),.358*Math.sin(t),.084,.078,.045,.01,ink,t);
      }
    }
    stroke(-.541,0,.356,0);stroke(-.083,-.443,-.083,.443);
    for(let j=0;j<9;j++)bar(.452,.368-j*.084,.086,j%3?.092:.188,.016,.009,ink);
    for(const s of sides)stroke(-.467,.4*s,.302,.4*s);
    if(!blue){
      bar(.442,-.091,.145,.105,.943,.043,brass,-.184,finish.brass);
      for(let i=0;i<10;i++)bar(.414+.014*i,-.094+.074*i,.172,.048,.012,.012,iron,-.184);
      for(const s of sides)line(-.403,.161,-.396+.129*s,-.296,.168,.035,steel);
      disc(-.403,.161,.184,.105,.063,brass);
    }
    for(let i=n*3;i<a.pos.length;i+=3){
      for(const v of [a.pos,a.nor]){
        const h=v[i+1],d=v[i+2];
        v[i+1]=h*Math.cos(angle)-d*Math.sin(angle);
        v[i+2]=h*Math.sin(angle)+d*Math.cos(angle);
      }
    }
    turn(n,x,y,z);
  }

  function hoist(){
    const z=-4.88;
    b(0,3.422,z,8.04,.314,.366,oak,0,hewn(0,3));
    for(const s of sides){
      b(s*3.438,2.97,z,1.478,.202,.256,heart,s*.72,hewn(0,2,false,true));
      for(const x of [.75,3.67]){
        bar(s*x,3.418,z,.163,.38,.423,iron,0,finish.iron);
        pin(s*x,3.412,z+.228);
      }
    }
    for(const x of [.607,1.114]){
      bar(x,3.22,z,.128,.65,.434,steel,0,finish.iron);
      disc(x,2.998,z+.143,.431,.195,iron);
      rim(a,x,2.998,z+.262,.221,.129,.075,brass,.016,12);
      disc(x,2.998,z+.292,.112,.101,edge);
    }
    b(.86,2.998,z,.269,.55,.269,copper,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++)b(.69+i*.066,2.998,z,.285,.035,.285,brass,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++){
      const n=a.vertexCount;
      rim(a,0,0,0,.063,.036,.029,steel,.004,8);
      turn(n,.861,2.866-.081*i,z+.119,i%2?1.16:0);
    }
    disc(.86,2.398,z+.119,.156,.142,brass);
    let u=.86,v=2.35;
    for(let i=0;i<=10;i++){
      const t=pi*.5+i*.154*pi,X=.86+.123*Math.cos(t),Y=2.192+.123*Math.sin(t);
      line(u,v,X,Y,z+.119,.101-i*.007,brass);u=X;v=Y;
    }
  }
  function station(){
    for(const s of sides)bench(s*2.173,-7.172);
    transmission(art);
    drawing(-2.054,1.632,-6.971,-.887,false);
    for(const s of sides)bar(-2.054+s*.543,1.49,-7.385,.094,.69,.112,heart);
    const x=-2.997;
    bar(x,1.565,-7.136,.093,.761,.12,brass);
    disc(x,1.951,-7.136,.265,.231,copper);
    for(const yaw of [0,1.145,-1.14]){
      const n=a.vertexCount;
      rim(a,0,0,0,.385,.346,.033,brass,.007,16);
      turn(n,x,1.951,-7.136,yaw);
    }
    pin(x,2.35,-7.136);
  }
  function cabinets(){
    // Raised tool boards on the back of the paired storage cases.
    for(const s of sides){
      const n=a.vertexCount;
      for(const t of sides){
        bar(.583*t,.459,.4,1.094,.673,.113,0x305550);
        bar(.583*t,.477,.479,.226,.136,.064,brass);
        bar(1.093*t,1,-.305,.134,2,.177,oak);
        for(const u of sides)bar(.576*t+.398*u,.439,.471,.074,.799,.047,iron);
      }
      for(let j=0;j<3;j++)bar(0,1.243+j*.287,-.337,2.187,.279,.083,j%2?heart:oak);
      bar(0,1.475,-.239,2.26,.067,.141,brass);
      for(let j=0;j<6;j++){
        const u=-.88+j*.346;
        bar(u,1.416,-.141,.064,.49+.07*(j%3),.066,oak,.08*j-.23);
        if(j%2)bar(u,1.684,-.14,.267,.108,.109,steel);
        else for(const t of sides)bar(u+t*.065,1.677,-.14,.084,.196,.067,steel,-t*.431);
      }
      for(const t of sides){
        b(.184*t,1.112,.272,.139,.314,.212,iron,0,hewn(1,2,true,true));
        bar(.163*t,1.279,.272,.144,.053,.278,steel);
      }
      b(0,1.078,.272,.071,.763,.071,brass,pi/2,UNIT.cyl);
      bar(.378,1.078,.272,.048,.378,.046,steel);
      for(let j=0;j<3;j++)b(-.658,1.023+.12*j,.104,.135,.523,.135,j%2?brass:steel,pi/2,UNIT.cyl);
      turn(n,2.21*s,0,-4.37,-s*pi/2);
    }
  }
  return {station,drawing,hoist,cabinets,bench};
}



;return {gear,rim,machineShop}})();const {motorTools}=(()=>{







const {iron,brass,steel,gold,ink}=ironwildPalette;
const oak=0x874326,olive=0x61663b,cream=0xffda83,sides=[-1,1],pi=Math.PI;

// Assemblies use local +Z as the service face. No separate scene nodes.
function motorTools(art                            ){
  const {a,b,bar,line,kit,turn,tier,pin,lamp}=art,{disc}=kit;
  function cog(x       ,y       ,z       ,r       ,teeth       ){
    const n=a.vertexCount;
    gear(art,{radius:r,bore:r*.48,thickness:r*.25,teeth,spokes:6,hub:r*.24,hubDepth:r*.48,
      bevel:r*.035,toothWidth:.55,spokeWidth:r*.146,seed:3,reinforced:r>.5});
    turn(n,x,y,z);
  }
  function truck(x       ,y       ,z       ,k       ){
    const plate=(u       ,v       ,w       ,h       ,c=cream,d=0)=>
      bar(x+u*k,y+v*k,z+d*k,w*k,h*k,.047*k,c,0,finish.brass);
    plate(0,-.048,1.065,.19);
    plate(-.202,.122,.345,.341);
    plate(-.209,.17,.224,.142,0x47272a,.024);
    plate(.279,.086,.49,.159);
    for(const s of sides){
      disc(x+s*.341*k,y-.146*k,z+.041*k,.289*k,.074*k,ink);
      disc(x+s*.341*k,y-.146*k,z+.085*k,.196*k,.052*k,cream);
      disc(x+s*.341*k,y-.146*k,z+.117*k,.074*k,.035*k,iron);
    }
  }
  function plans(){
    const n=a.vertexCount;
    bar(0,1.95,0,2.46,1.67,.17,0x193958,0,finish.plain);
    for(const s of sides){
      b(s*1.23,1.427,0,.163,2.91,.246,oak,0,hewn(1,s));
      b(0,1.95+s*.837,0,2.76,.174,.264,oak,0,hewn(0,s));
      b(s*1.08,.662,-.35,.128,1.54,.165,oak,0,hewn(1,s),.53);
      for(const t of sides)pin(s*1.22,1.95+t*.831,.136,.124);
      bar(0,1.95+s*.697,.098,2.142,.019,.015,cream);
      bar(s*1.07,1.95,.098,.019,1.4,.015,cream);
      b(s*.708,1.237,.238,.143,.773,.143,0xe4bd7c,pi/2,UNIT.cyl);
    }
    // Truck side elevation: stepped hood, glazed cab, open bed and chassis.
    const path=[[-.9,-.12],[-.9,.085],[-.68,.105],[-.58,.39],[-.24,.39],[-.24,.025],[.89,.025],[.89,-.12],[-.9,-.12]];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i];
      line(x,y+1.96,u,v+1.96,.127,.024,cream);
    }
    for(const x of [-.61,-.324])line(x,2.08,x,2.277,.127,.017,cream);
    for(const y of [2.08,2.277])line(-.61,y,-.324,y,.127,.017,cream);
    for(const x of [-.61,.55]){
      rim(a,x,1.786,.141,.174,.148,.023,cream,.004,16);
      disc(x,1.786,.146,.078,.029,cream);
      line(x,1.38,x,1.598,.122,.016,cream);
    }
    line(-.88,1.463,.88,1.463,.126,.018,cream);
    for(let i=0;i<7;i++)line(-.154+i*.16,1.994,-.154+i*.16,1.885,.123,.015,cream);
    bar(0,1.109,.175,2.62,.103,.42,brass);
    line(.25,2.434,.881,2.434,.112,.043,gold);
    line(.881,2.434,.881,2.167,.112,.043,gold);
    turn(n,5.84,0,1.46,-.72);
    tier(n,1);
  }
  function wheel(x       ,y       ,z       ){
    disc(x,y,z,.979,.324,ink);
    for(let j=0;j<16;j++){
      const t=j*pi/8;
      bar(x+.477*Math.cos(t),y+.477*Math.sin(t),z,.094,.151,.359,0x353441,t,finish.iron);
    }
    disc(x,y,z+.167,.637,.079,olive);
    rim(a,x,y,z+.224,.293,.208,.067,steel,.012,12);
    disc(x,y,z+.264,.226,.128,iron);
  }
  function workshop(){
    const {bench}=machineShop(art),{crate}=furnishings(a,kit);
    bench(-4.27,-3.73);
    // Retaining cleats secure rows of spare parts above the left service area.
    for(const y of [1.35,2.21,3.04]){
      const first=a.vertexCount;
      b(0,y,0,2.84,.149,.614,oak,0,hewn(0,Math.round(y*5)));
      for(const s of sides)b(s*1.18,y-.212,0,.102,.46,.464,iron);
      for(let j=-2;j<=2;j++){
        const x=j*.506;
        b(x,y+.332,.015,.449,.473,.459,j%2?olive:0x723724,0,hewn(1,j,true));
        bar(x,y+.416,.262,.46,.067,.055,iron);
        pin(x,y+.364,.284,.077);
      }
      turn(first,-6.32,0,-2.955,pi/2);
      tier(first,2);
    }
    for(const s of sides)crate(4.217+s*.61,.065,-3.67);
    plans();
    let n=a.vertexCount;
    // Wall tool rail and screw vise with sliding jaw.
    b(-4.36,2.16,-4.38,3.5,.23,.219,oak);
    for(let j=0;j<5;j++){
      const x=-5.83+j*.384;
      b(x,1.924,-4.209,.079,.59,.092,j%2?steel:oak,.075*j,hewn(1,j));
      if(j%2)rim(a,x,2.203,-4.2,.119,.064,.09,steel,.009,8);
      else b(x,2.182,-4.209,.309,.158,.16,iron,0,hewn(0,j,true));
    }
    b(-3.72,1.263,-3.1,.579,.156,.475,iron);
    for(const s of sides)b(-3.72+s*.187,1.405,-3.1,.162,.309,.435,steel,0,hewn(1,1,true));
    b(-3.62,1.314,-3.1,.091,.998,.091,brass,pi/2,UNIT.cyl);
    bar(-3.17,1.314,-3.1,.054,.438,.054,iron);
    // Brass priming pump on a transport can, beside two reserve cans.
    for(let i=0;i<3;i++){
      const x=-5.06+i*.33;
      b(x,1.442,-3.54,.306,.489,.233,i===1?0x963224:olive,0,hewn(1,i,true));
      b(x,1.716,-3.54,.124,.101,.124,brass,0,UNIT.cyl);
      if(i===0){
        b(x,1.859,-3.54,.071,.29,.071,steel,0,UNIT.cyl);
        b(x+.087,2.014,-3.54,.396,.067,.069,iron,.18);
      }
    }
    lamp(-5.27,1.525,-3.11,.87);
    tier(n,2);
    // Service trolley with a screw jack and twin trestles.
    n=a.vertexCount;
    for(const y of [.292,.828])b(-5.75,y,2.14,1.38,.16,.87,0x933425,0,hewn(0,2,true));
    for(const s of sides){
      const x=-5.75+s*.554;
      for(const t of sides){
        disc(x,.159,2.14+t*.33,.25,.132,ink);
        bar(x,.652,2.14+t*.33,.095,.919,.095,iron);
        line(x+t*.162,.91,x,1.26,2.13,.087,steel);
      }
      bar(x,1.255,2.13,.22,.08,.198,brass);
    }
    b(-5.75,1.18,2.13,.332,.49,.332,iron,0,UNIT.cyl);
    b(-5.75,1.534,2.13,.147,.271,.147,steel,0,UNIT.cyl);
    b(-5.75,1.688,2.13,.284,.09,.284,brass,0,UNIT.cyl);
    line(-5.75,1.08,-5.38,1.768,2.28,.067,iron);
    tier(n,2);
    n=a.vertexCount;
    for(const s of sides){
      b(s*.62,.848,0,.137,1.71,.315,oak);
      wheel(s*.558,1.023,.233);
    }
    for(const y of [.422,1.616])b(0,y,0,2.5,.171,.389,iron);
    turn(n,-6.29,0,-.37,pi/2);
    tier(n,1);
    // Coupled pinion and main wheel held by the two bearing pedestals.
    n=a.vertexCount;
    b(5.04,.19,4.18,2.46,.274,1.1,oak);
    b(5.04,.374,4.18,2.28,.166,1.03,iron);
    b(5.04,.846,3.984,1.97,.82,.54,olive,0,hewn(0,3,true));
    for(const [x,y,r,t] of [[4.61,1.168,.712,14],[5.553,.89,.403,8]]){
      b(x,.753,4.118,.435,.765,.583,steel,0,hewn(1,3,true));
      disc(x,y,4.257,.426,.843,iron);
      cog(x,y,4.57,r,t);
      disc(x,y,4.797,.189,.183,steel);
    }
    tier(n,1);
    cog(4.624,2.111,-4.267,.719,14);
    cog(-2.264,2.634,-4.372,.592,12);
  }
  return {cog,truck,workshop};
}
;return {motorTools}})();// Generated by tools/motor-bake.mjs. One nibble per source triangle.
// Bits: all angles, approach, service bay, rear. Rebuild after mesh edits.
const signatures=[-30664251,-1465264137,1419544964,-1983268170,1355286542,1572197739,834804702,1850544602,1942606497,-95672347,-1684287600,119857555,-2075143601,789154369,-2116867324,454973826,1284825383,-861128429,-967914977,1070409533,-1611911248,296471637,2062381340,-2115757082,-763306351,-737207699,52442533,17404903,-2063807212,1787215156,-418581511,-381808920,1162691399,-1060254045,-601082292,-155278602,-9230259,-547278890,1433160653,-1651271530,1840958377,-1524963819,-1045919612,-112373017,-376521,-1024385471,892764532,-838245893,877176082,-1808691736,-432407778,1555404699,-792267016,1874381307,180328656,-241949037,-70358868,-1893250509,-606381759,2043007291,-573156760,-1764633892,-1658752762,1839778471,-565571412,-85284131,-1104586610,1938216815,-1613444371,-1106269665,54101799,1484726699,227012788,-396240083,695478966,888897974,706732107,737807604,-934161165,-377430867,1436209190,-643448974,-1551886282,-1645105079,1316476986,-722669786,-2043375466,-729496497,-22647954,1921871240,-1369070535,-316776999,762975816,415306988,-864022943,1984713220,-562581714,2136740473,-612421597,-932259525,-944111140,-750692915,1312370895,73148184,-827198138,1550282024,-139887981,374103690,-1374193870,-1762083625,-209972748,-1529851321,1729288404,-1875604414,409267719,-460024930,1170951972,542086912,-1669243899,782603041,-300985093,1946308979,-2001231012,864073310,-833622998,619964236,77023244,879372162,-1352275634,-108681272,1741826625,-2002603790,1056738525,-1936222138,-224304708,-468052802,-1361555214,2047976132,-1797554244,-416768366,-1405991202,-369547008,1269682419,1471265743,563879489,-277044288,766883061,-2132508941,1815158569,-709118776,-1097675759,-565542781,-1987636945,132010990,334889647,-1059171142,-1374771976,-2110632552,1444736619,295291148,3668962,1127522704,-1182195186,1427001838,-1504596678,-816022093,-1334573122,-2133710532,220949236,-516381163,780397429,1623688856,-682167205,1712683202,2027371027,-192734826,-759639006,943565696,-677032371,-1667279942,1770041867,-2053983619,1230504320,-1730330056,1874523572,-1277894287,-1596982420,-2146533597,1406909584,-1492345809,912990680,-1859208053,-1917717645,-1987035037,-1669111933,-745055947,-645523408,-1277499904,-1750793965,1206879323,-556878435,-1131081264,-223157240,-441927954,-515343969,526727651,-435408512,2086986641,521389051,-681075809,-897041201,529668406,-1085347199,-444605134,379504771,363497605,-1933233509,2091812748,-1234744446,-2052966171,1661896998,430663807,-1822734290,631499916,429373046,-2006808647,-787100103,177302470,-1046214623,-1533354622,-1887229363,-942179297,-493933253,-25671497,1708946650,-853592589,1988013189,-142202842,677565897,-974765677,-473246849,-1034513768,-1289758736,-485156847,-995587958,-1180782698,1923995035,-205751662,1505052024,-1952032711,1539187436,-1873604015,1146260949,-905378979,1498744680,1112445173,-2089968742,1091745523,1482147945,976711524,1551111267,1244236303,-1484227486,248888887,390844982,-1524766135,-553062517,-994239354,1127694933,1821247307,541219250,1668679939,2031891083,-985839156,376683671,918858533,-1442240916,1647167515,-1433975078,354293463,673563630,-1445122958,1858254709,-1221440996,744985913,33287075,1142234249,-1123657234,2039128255,-1783261135,-1799309430,1195413456,34430676,6715813,-655243987,-290860207,-1886768672,-723530916,1024134479,1428251585,-194951841,611602807,301847947,1645102400,2083188559,-826825124,-2051620569,388111182,814289041,-733280170,1960196071,-836211503,1270405079,-762230222,-913492795,-1816902390,-2044621902,1649299717,-66328388,-1969570912,1186109476,1414772787,1059883087,342233808,1310366877,1385786415,733642108,406721355,-415123476,1982009148,-267229090,-129286091,1206733670,1922060585,-827747504,-312644635,296025565,-603499026,256026842,2034941938,1460943117,-1480838070,1177854034,-2034764861,2010160136,32312015,588223692,1786161869,-723552081,885353646,764376968,1090603439,-2125156458,-1582643405,970245256,-208873205,1550586306,-1657192931,640942413,1806509575,-2017328583,2066005835,-1996619367,771897529,135427767,631303720,83489125,-122145877,-321947920,-558694275,-23794569,-899738450,792811476,-310791772,1199274979,-489838590,595313601,-61617826,710127036,1748246704,-771903244,1572061063,224641945,271605317,-1697238991,475815724,-1886930843,1068466367,-894172102,2110530800,-350270870,580586484,-435423950,208322027,-623406085,1321127295,239471504,290071809,-1797542802,1352662254,-1377629045,1011335923,180371181,-1138056160,-1624485093,1191472495,-308012428,1386076376,-129210095,634585580,-1047907573,1003293648,-239229133,326684581,-339538502,-2057986051,-1972277750,1106567758,-128865080,-75732108,217943612,-371970228,1484003863,1581359087,-1802101004,102405238,1953093774,1770830541,-957525733,870651416,-1466468460,1989689090,-1042242214,1802473952,536779515,-642571404,-109713524,1238469247,-970482520,1066922283,1599535679,-507556661,1257062888,-1607217132,1829206441,-60116782,8516979,-687436704,-463046892,318106543,2081245036,212085678,1524719154,1933587151,-1263055677,2077147890,-556180112,203300366,-1216191952,-1744614647,-1321212566,28191341,-1963315270,1077230084,-207100643,1903088866,-49476532,60477596,369308412,-1163541150,580665561,-1239114172,496633074,-562445970,-1575348562,-1484639011,492455925,-144288672,1269407455,-880437800,2035939767,-103453801,594878285,-1737338982,1523029315,73958705,719266513,-1844184310,-1490602024,-1967040785,1039181945,1699475653,-112996049,-1303223781,-413308337,1219317350,46993639,953367801,-1631495178,-1621353544,1402038819,1785257269,2078386573,-1328676423,-1265389069,-859791605,419471222,-2081420981,1238007099,2989906,1575785595,1589117507,-1477784636,743875998,-1619770286,-1823405465,-2027410683,1575652888,-379765171,705790373,568304240,-2120031998,-2074007542,-119628301,1031922754,-652923420,-131656243,1642538572,-1926348105,-2074275253,-1966398291,1556363719,1632304786,1329040511,858387769,776591883,-2079213546,579706313,56297310,1232678798,-2038267405,676793499,1017778235,443540064,-1318949787,-227605770,-2046367267,1699753997,-1371409695,891668626,1519424628,1397223485,-2043454632,-1794714611,1043792122,-869302487,1932038805,1144093006,962306816,1954649646,-785850536,1293682075,-736844845,-121168057,335717878,-158890704,702062792,-1914736152,195356353,-1120637524,1659743798,-1820211267,974221607,-1489685058,494419557,866121638,-729210009,-274584032,382162567,-758209365,-387039188,31464548,-71245296,1346508866,-779861007,964790079,1535753409,1697951370,-472057796,299085646,-722513317,-2079631688,-678361707,-1728174787,-322567638,1126283084,-921081223,-1243367105,916446687,77812945,1199655778,2056591162,2038134295,-522947131,-2128668964,976652566,-1527897584,431074789,1525575927,-1847864702,-1070958403,1289495906,1208956708,-1490233831];
const visibility=
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'+
  'ffffffffffffffffffff5d11110d0099553133777750d115d5111117777777dd5511007777777555551000000055555530303030353501113377777700055511'+
  '337777775555d51133777777555d55100000000505553030303035050033117f77dd9991111555dfdd9999111115dddddd9999111155dddddd9999115555dddd'+
  'dd99909090919191991155551110999999115555dddd999999115555dddd999991115555dddd9999109090051511519911dd559955511919119955555555dd91'+
  '11135555dddddd11111155ddd5dddd11113355dd0005050093901100bb000000ffffffbb993399990077335700930700ffdddd999111ffffffff55111111ffff'+
  'ffffdd111111ffffffffdd151111ffff97979797979711dd11d00190551100000005555555111157777777555511117777777755d511337777755d5d03030303'+
  '030305100000000555550111337777775555111133777777551101113377777700000303030303003300117777dd99115555dddddd9999915555dddddd999911'+
  '1155dddddd9999191111dddddd9909090909999911115555ddd0900011115555dddddd9900115555dddd999999115555d1d0900001011950d0909955115d5599'+
  'dd9911119911555555111111dd55555555111111dddddddd573311115555d5dd9300000000000000001100bbffffffbb993399009177773307000093ff911199'+
  'ddddffffff11111155ffffffff111111ddffffffff111113ddffffff979797979797dddddd11ddddddddddddff11fddddddddd55771177dddddd5555771175d5'+
  '55559091939090905555dddddd999999d0d9d9d9d100dd55dddddd99ddddd9d9d9d9d9d9dd55dddddd99ddddd9d9d9d9d9d9dd55dddddd99ddddd9d9d9d9d9d9'+
  'dd5555999999ddddd9d9d9d9d9d9dddddd5500999999999999999999dddddd55dddddd9999999999999999990055dddddd99000099999999dddddd55dddddd99'+
  'd9dd9ddd9d99dddddddd5599dddd99dddddddddd009999009999990055559990ddd5dddd99dddddd9dd9009999009999990055559090dddddddd99dddddd9d99'+
  '00999900999999000555d0909ddddddd99dddddd9d9d00999900999999000dd5d0909dd5dddd99dddddd9999009999009999990005d5d09095d5dddddd55dddd'+
  'dd990d0d59d99999dd99dddd559999dddddddddddddd00999999999999005555ddd5ddd59999ddddddddd9d9009999999999990055559dddddd599dddddddddd'+
  'd9d9009999009999990055559dddddd599dddddddddd9999009999009999990055559dd5ddd599ddddddddddd9990099990099999900555595d5dd95dddddd55'+
  'dddddd99dddddddd9999dddddddd5599dddddddddd99dddd00999900999999005550ddd5d990dddddddddd99999900999900999999005550dddd9090dddddddd'+
  'dd999999009999009999990055509ddd9090dddddddddd99999900999900999999005d509dd5d090dddddddddd99999900999900999999005d5595d5d090dddd'+
  'dd55dddddd99d090d595999999dddddd5599dddddd99dddddddd00999900999999005555ddd599d5dddddd9999dddd9d00999999999999005555ddd59ddddddd'+
  'dd99dddd999d00999900999999005555ddd59ddddddddd99dddd999900999900999999005555ddd59dd5dddddd99dddddd9900999900999999005555dd9595d5'+
  '11117777ffffdd991d1d1d1d5d0d11115777ffffdd99d1d1d1d1d1d011117777ffffdd00111111110000dd115777ffffdddd0d0d0d0f0d0ddd115777ffffdddd'+
  'd0d0d0d0d0d0dd917777ffffdddd111111110100dd115777ffffffdd050505050505dd117777ffffffddd050705050d0dd11007777ffdddd111111101000dd11'+
  '557777ffffdd050505050505dd11557777ffffdd505050505050dd11777777ffdddd111111011101dd111555055dd5dddd11115555dddddddd11555555dddddd'+
  'dd11555555dddddd151515151515dd11555555dddddddd11555555dddddddd11555555dddddddd111150555ddddd515151515151dd11555777ffffdddd115557'+
  '77ffffdddd11557777ffffdddd11555577ffffdd1111111111117777ffffdd99ddff0909090909099999991177ffffdd9999bb3377ffffddddddbbffffffffdd'+
  'dfdfdfdfdf9fd999bb3377ffffffddddbbff77ffffffddffffffffffffff0f0f0f0f0f0fdd11bb1157ffffffdd99bb3777ffffffddffffffffffffff0f0f0f0f'+
  '0f0fdd99bb1157f7ffffdd9dbb7777ffffffffffff7777ffffff0f0f0f0f0f0fd51133337777ffffdd99bb337777ffffffffbb777777ffff5f5f7f7f3f0fff77'+
  'f7ffdd99ddff09090909090999ddffff7533bb99ddddffff7777bb99ddddffffffffffff0f0f0f0f0f0fddffffff77119b99ddffffff7733bb99ddffffffffff'+
  'bbdd5f5f5f5f5f5fddffffff7733bb99ddffffff7737bbddddfffffff7f7ffff0f0f0f0f0f0fddffffff77119b11ddffffff7733bb99ffffffff7777ffff0f0f'+
  '0f0f0f0f5dffff7777333b995dffff777733bbddffffff777777ffff0f0f0f0f0f0fdd117777777710dd111111111111bbbbff007799ffff55007799ffffff77'+
  '77ffdd9dffffff7755ddddddffffff775555dd99ffffff77ffffdd997f7f7f7f7f7dffffff77777755ddffffff77775555ddffffff77ff5555ddffffff77ffff'+
  'dddddfffffffffffddff7777ffffdd99000000000000ddff777777ffdd99000000000000ddff777777ffdd99000000000000dddfff7777ff9d99000000000000'+
  'ddff777777ffff99050505050505dd7f777777ffdd99000000000000ffff77ffffffffff77777777999999997577757577777777777777770000000077577777'+
  '7777777777777777000000009977777777ff9977777777ff9977777777ff9977777777ff9977777777dd9977777777ff9977777777ff9977777777ff99ff7777'+
  '777f99ff7777f7d599ff777777ff99ff777777ff99f7777777ff99777777777f9977777777fd99ff777777ff99ff777777ff99ff777777ff99ff777777dd99ff'+
  '7f7777fd99ff777777ff99ff777777ff99ff777777ff99ff777777fd99ff777777ff99ff777777ff9977777777ff9977777777ffdd77777777ffdd9900000000'+
  '0000dd777777ffffdd99000000000000dd777777ffffdf99000000000000ddff77777757dd99000000000000ddffff777777dd99000000000000dffff7777777'+
  'dd99000000000000ffffffff777777ff7777777799999999f7ffff77777575757777777700000000ffffffff77777777777777770000000099ffff77777799ff'+
  'ff7777ff99ffff7777ff99fff777777f99ff777777ff9977777777ff9977777777ff9977777777ff9977777777ff9977777777ff9977777777ff9977777777ff'+
  '9977777777ff9977777777ff9977777777ff99ff777777ff99ff777777ff99fff77777ff99ffff7777ff99ffff77777f99ffff77777799ffff77777799ffff77'+
  '777799ffff777777ddffff7777770099000000000000d57f7777ffffdd999999999999995555511111100100100155d5d5500100100155155155555550010010'+
  '01551551d5dddd5001001011551551ddddddd551551001551551dddddd5001551011551551ddddddd555551001551551dddddd5005551001551551ddddddd555'+
  '551001551551ddddddd0050111115515d1ddddddd995991001551dd1dddddd9005011111551dd1dddddd9115591001551dd1ddddd91005551551551dd1dd0009'+
  '9995111009551dd1dd555555511110010010005555dd55515511115515515555555555551551551551d5ddddd5555511515515515ddddd5d55551551551551dd'+
  'ddddd555551151551551dddddd1555d51151551551ddddddddd5dd1551551551dddddd55d55d1551551551ddddddd5555515515515d1ddddddddd5dd15515515'+
  'd1ddddddd995dd1551551dd1dddddd9dd5dd1551551dd1dddddd1d95dd1551551dd1ddd5999195dd1d51551dd1dd9d999991111551551550dd555d5551551001'+
  '551001dd55d5555555115175155155555dd55555115155155155ddddd5555515515515515ddddd9555551151551551dddddd5555d51551551550dddddddd55dd'+
  '1551551551dddddd5dd5dd1551551551dddddd95555d15515515d1ddddddddd5dd1551551dd1ddddddd9d5dd1551551551dddddd9995dd1551551dd1dddddd1d'+
  '95dd1551551dd1dddddd1995dd1d51551551dd99999991dd9559551dd0dd55ddd55155100100100055d5dd5555551551551551ddd55555555515515515515555'+
  '5d555155155155155155dddd15d15515515515515dddddd555551551551551ddddddd551d51551551551d5d5ddddd5dd1551551551dddddd5dd5551551551551'+
  'ddddddd5d5dd1551551551ddddddddd5dd15515515d1dddddd1dd5dd15515515d1dddddd1dd5dd1d51551551dddddd1dd5dd15515515d1ddd5011555dd1d5155'+
  '1dd1dd999999919d1559551550dd555d555157133130100155d5d55555d51551551551555555555155155155155155555d15555515515515515555dddd55dd15'+
  '5155155155d5ddd5d5d51551551550d5dddd5d55dd15515515505d55dd5dd5dd15515515d1d5ddddd55555155155155155dddd1dd5dd1551551dd0d5dddd1dd5'+
  'dd1551551550dddddd9dd5dd1d51551551dddddd9dd5dd1d59551551dddddd1dd5dd1d51551dd1dd99999991dd1dd1dd1dd1dd555555515510313010005555dd'+
  '5551551571551551555555155155155155155155555555555515515515515d555d55555515515515515500550d51dd15515515515500050551dd155150000000'+
  'ddddd555dd1551501000dd55551555551551551551dd005d1dd1dd15515515515500000dd0dd155050000000dddd9dd1dd1551001000dddddd9dd5dd1551551d'+
  'd9dddddd1dd5dd1dd1551dd1dd9ddd9dd5dd1dd1551d515599999d91dd1d595515505055dd55515d103130100155d5d51551d5155155155155555dd551551551'+
  '5515515dddd55551551551551551dd5555555555155155155155ddddd00555155155155155ddddd0050010015515515dddddd555dd1005551551dddddd955555'+
  '1551551551dddddd900555155155155155dddd9005001001551551dddddd9dd5dd1001551dd9dddddd1dd1dd1dd1551551dd55dd9dd5dd1dd155155155009999'+
  '91dd1d51dd155055ddd555515110313000000555dd5551d51555551551d5555d555155155155155155ddddddd1dd15515515515dddddd555551551551551dd55'+
  'ddd5d5551551551551d5ddddddd1dd155555155555dddd9dd5dd1551551551dddddd9dd5dd1551551551ddddddddd5dd1d51551551ddddddddd5dd155155155d'+
  '5ddddd1dd5dd1d51551551ddd5dd9dd5dd1d5155155155dddd1dd5dd1d5155155155dddd1555dd1d5155155155000999919915515515505055dd5551d5100533'+
  '1001115555555155155155111111555dd5515515515511115555dd5dd5dd15515511111555ddd555dd155155155155dddd9d55dd155555111d11dddd1dd5dd15'+
  '5955155111dddd9dd5dd1d5155155111ddddddd5dd1d5155155111dddd5dd5dd155155111d11dddd1dd5dd1d515515511111dd9dd5dd1d515515511199dd1dd5'+
  'dd1d515515111199dd1dd5dd1d515515591100999dd5dd1551551551115353505053537777777050005500550011337777577753535353535377777777777777'+
  '7755771133333377775303535353537f7fffff777777775777113311331377959595959595ddddddddddddd99d99559911ddd5dddd959595959595dddddddddd'+
  'dddddddddd9911995599dd959095959595dd00dd00d9009ddddddd99119911991151000001000000000000000055550110737300017301717777773300000000'+
  '00000000001115557777737373737373777777337777773377333733dd5577515373737377777733773337335d5d577373737373737373773377337777777777'+
  '77773377335555777773737373737377337733777777337733773355d57711537373737733773377333733555513137373737373737377337733777377777733'+
  '7733333355557733f30073737373000000000003773377337737d5550011111110010510010030011b111515d1dd155101111111111515d1dd15511111115511'+
  '15555555155101111115111515d5dd155101111111111515d5dd155555111111115515d5dd155101111111111dddd5dd155155111113119d1dd5dd1551111111'+
  '11195d9dd5dd1d59553131bb111dddd5dd1dd951111111111d1dd5dd1d511111111111151dd5dd1dd15511111111199d95dd1d595511111101999001dd1dd955'+
  '11111b9111333377ffffd9011333777777770000000077777770000000007777777750b535b737b7379911333377ffffd99111337777ff77511133737777f777'+
  '7590b737b7b73799913377ffffd99999111100dddddd9999110000dddddd999910000000999d99bdbdbdbdbdbd99113377ffffdd9999111115ddffdd99999911'+
  'dddddfdd9999b9bdbdbd9dbbff00000000ffff77000500dddd00777700d7000000bbff115d5d00ffdf77015500dddddd373300d7105050bbff11dddd00ffdd77'+
  '115500dddddd577700d7105050bbff11dddd00ffdd77111555dddd5d5777555710d505bbff100d5500ffdd77005500dddd5d577700d701d000bbff11dddd00ff'+
  'dd77015555dddddd577755d7005550bbff11dddd00ffdd77115555dddddd777755d7015555bbff11555000ffdd77111101dddd00777755d7010500bbff11dddd'+
  '00ffdd77115555dddddd777755d7115555ddbb11ff77ddddbb00ff77ddddbb11ff77dd55bb11ff77dd55bb11ff779900bb91ff77990055555155100500100000'+
  '115555555555555511111511555555555555551011110155555555555555111111555555555555555510015511dddd555555555511115155dd5dd5dd15555510'+
  '015511dd9dd5dd55555511115555dd5dd5dd55555510015500ddddd5dd555d5510111199dd9dd5dd1d5d5510011100dd1dd5dd1d555510111100dd9dd5dd155d'+
  '5510015500dd1dd5dd1d5d5515515599999001dddd5d5590091d5555555555155150100105555555555515555511155555555555551555551555555555555555'+
  '15555511555555555555555555553115555555555555155555115555d5dd5dd5d51555551155dd55ddddd5dd15555515515d55dd5dd5dd1555551551d5d5dddd'+
  'd5dd555555155d55d5ddddd5dd5d55551555dd99ddddd5dd1555551555dd99dd9dd5dd5d5d55155ddd99dd1dd5dd155d551555dd91991dd5dd1dd5551551dd99'+
  '999991dd1d5d55155d99555555515510015510015555555555551555551551555555555555155555155555555555555515555515555555555555551555551115'+
  '5555dd55555515515515555d5dddddd5551555551551dddddd55d5551555551551ddd5ddddd5dd155555155555ddddddd5dd1d515515555d99ddddd5dd155555'+
  '1555dd99dd9dd5dd1d5555155ddd9ddd1dd5dd1d5d55155ddddddd1dd5dd1dd1551551dd99999995dd9ddd559d5d5d5555555155100100103177555555575515'+
  '55551571575555555555155555155555555555555515555515555555551555551551551555555555555555155555155155555d55515515555515515ddddd5d55'+
  '5d1555551551ddddddddd5dd1555551551d5ddddddd5dd155555155555ddddddd5dd1555551555dddddd9dd5dd1555551551dddddd1dd5dd1dd5551551dddddd'+
  '9dd5dd1d55551559dddd999d95dd9dd9559ddddd999999919d1d595595595d555555515515515313015755555551551551551555555555555555155155155555'+
  '5555155555155155155555555555555515515515515555ddddd15515515515515555dd5dd5d5155155155155ddddd555dd15515515555d5dddd5555515515515'+
  '5555dddd9dd5dd1551551555dddddd9dd5d5155955155ddddddd9dd5dd1d59551551dddddd1dd5dd1d51551555dddddd1dd5dd1d51551ddddd99999001dd9dd9'+
  'd59ddddd555555535515515733337755555551551551551551555555555155155155155555555555555515515515515555555555551551551551555d50000155'+
  '1551551551dd55001000001000051550dd55ddddd5dd1001051551dd55551555dd155555155555d5501001551551551551ddddd01000001000001551dddddd9d'+
  'd1dd1001051551dddddd9dd5dd1551551dd5dddddd1dd5dd1d51551dd1dddddd1dd5551dd1551dd1dd99999001051559551559dd555555515510015515717755'+
  '551553551551573551575555d5515515515515515555dd55d1dd155155155155555555555d15515515515500ddddd55515515515515500ddddd5dd1551551000'+
  '0055ddddd5dd1555551555dd55dd1dd5dd15515515515500dd1dd5dd15515515515500dd9dd5dd155155100000dddd9dd5dd1551551005dddddd9dd5dd1d5155'+
  '1dd1dddddd1dd5551551551dd1dd99999005551551dd1dd1dd555d55515510010010115755dd5551dd1555551551575d5555515515515515715555ddddd55d15'+
  '51551551dd55dd5dd5dd155155155155d5ddd5d55d15515515515dd5ddddd5551551551551ddd5dd9dd5dd1551551551dddddd9dd5dd1551551551dddddd5dd5'+
  'dd1551551551ddddddddd5dd1551551dd1dddddd1dd5dd1551551dd1dddddd1dd5551551551dd1dddddd1dd5551551551dd1dd15dd1dd5551551551dd1dd9999'+
  '90010015515515519955d5555111100100101155555555515515115515515555dd555111111155155155dddd5555111111551551ddddddd5555515515515515d'+
  '55ddddd51111515515d1d5dddd1dd5551151551551dddddd9dd5551551551551ddddddddd5111151551551dddddd5dd5111551551dd1dddddd1dd5111551551d'+
  'd1dddddd99d5111151551dd1dddddd9995111551551dd1dddddd9995551551551dd1dd99999001111551551551dd505053535053550077007777777757771130'+
  '110055005353535353537777777777777777137711337777777753031353535377777ffffff73377113311337777d777959595959595dddddddddddddddddddd'+
  '99119955dddd959595959595dddddddd99dd995599119911dddddddd959095959595d900dd00dd00991199119911dddddddd5100000151010000000000000000'+
  '00005500555500000331737300003733777777755555111173737373737373333377777777333377337777770055557733737373737373773377737733773377'+
  '77777755553333737373737733773377777701555577337373737373737377337733777777777733773375005555773373737373737377337733773300007733'+
  '71335555733353737373773377337733000155557733d37300007300537733773300000000000000000000d55577335501011111100103300055dd5151111111'+
  '111330515dd55151111111111515d1dd5511511111111111155155555151111111111115515ddd515111111111551551dddd015111111111551551dddd51d111'+
  '1111111515d1dddd9111111111111515d1ddddd1d111111111511551ddddd9d1155111111135d0dddd119111111111111dd0dddd019111111111551dd1dddd11'+
  '9111111111151dd1dd00999001111111151dd0dd0000007777775555000000777777500001313377777777009911333377ff5fdd0b037b7b7b530133377777ff'+
  '77751111337777fff5519911333377ffffdd3b7b7b7b7b73999000000099dd99991000000999999999110000dddddd9999193337ffff9d99dbdbdbdbdbd99999'+
  '11dddddfdd9999111155ddffdd9999113337dfffdd99999bdbdbdbd9505500bbff00ffff771150005d00dd7700770000d700dddd00bbff11fffd77115500dddd'+
  'dd3300335050d710ddd500bbff11ffdd77115500dddddd770077d050d710dddd00bbff11ffdd77115155dddddd775577d5055710d55500bbff11ffdd77105500'+
  'dddddd770077d050d701dddd00bbff11ffdd77115550dddddd7755775550d700dddd00bbff11ffdd77115555dddddd7755775555d701000000bbff11ffdd7711'+
  '1111dd00dd7700770000d701dddd00bbff11ffdd77115551dddddd7755775550d701bbdd11ff77ddbb5d01ff77ddbbdd11ff77ddbb5511ff77ddbb0511ff7799'+
  '9b0099ff579917003175007750000011551055555511311100110051d75557555557555555115575d5555557755555535553dd555555555555dd55115d11dddd'+
  '5555555555515551dd5519d555d555555511dd51ddddd555555555515555dfdd5dd5dd55dddd5511dd77ddddd5555555d557d557dddd11dd75dddddd11dd55dd'+
  'dddd11dd5599d55555777733000003551777ff3ff700000003000000000000000000000000000000030003030300000000000000000033000000009900000055'+
  '55dd99990000005555dd9999995ddddd55dddd0d0d0d0d0d0d9999d555555509999999dd5555555d999999dddddddddd990d0d0d0d0d0d999995555555d99999'+
  '99dd555555dd9ddddddddddddddddd0d0d0d0d0d0d9999995555555d9999999d555555dd99dddddddddddddddd0d0d0d0d0d0d99999d555555dd9999dddd5555'+
  '55d99ddddddddddddddddd0d0d0d0d0d0d99999d55555509999999dd555555dd99ddddddddddd5dd990d0d0d0d0d0d99999d55555559999999dd5d5555dd99dd'+
  'dddddddddddddd0d0d0d0d0d0d9999905555555d999999dd5d5555dd999999dddddddddddd0d0d0d0d0d0d9999d55555000000999ddd5d5500000099ddddddd5'+
  'dddd990d0d0d0d0d0ddd55dddddd99dddddddddddddddddd55dddd9999dddddddddddddddddd55dddddd999999dddddddddddddd55dddddd99dddddddddddddd'+
  'ddddddddbb77775ddd959797171715dd7777bbddddddddd7d5d7d5d5d5ddddddbb777755dd919393919110dd55dddddd9999ddddddddddddd9dd55dddddd99dd'+
  'ddd9ddddddddd9dd55dddddd99dddddddddddddddddd55dd999999dddddddddddddd9ddd7777bbdddddddd597979797950ddddddbb777755dd5d5d7d7d5d5d55'+
  '7777bbdddddddd0d1d1d1d0d05dd5f777777777fffddffff777777fffffdf7ff777777f7ff050007070000ddd577777777ff7fddffff777777ffffffffff7777'+
  '777fff5f5f57777775777777ffffddffff07777f7f0f0f777777ffdddd7f777373f373f373dd9911337777f7ffddddbb337777ffffddddbb337777ffff003033'+
  '330000dd99bb337777ffffddddbb337777ffffddd511777777fff7505555757070337777ffffddddbb7f7f7f7fffff337777ffddddddbbf373f3f3f0f07777ff'+
  'ffdd9999bbfdfdfdddfdfd7777ffffddddddbbfdfdfffdfdf57577ffffffddddbbf5fdfffdfdfd77777fffffddddb9f5f7f7f7f7d5555555ffffdddd915050f5'+
  '75f5d57f11f7ff77dd37dd3773dd77ff777fd777b3777f77dd7733777f77ddddddddddd5d555ddd55dddddddd5ddddddddd555555ddd5555d5dddddd77fd7777'+
  'df77fff777ff77337f7777dd7777777777dd77777777777777777777777777777777777777777777777777777777770077ddddddff7700011111100557f77077'+
  '337773505077777171717171715533333377fff7d5777777777777777700007755ff77000077ddf77f000077770000ff77ff7777ddf777f70077dd5d77000077'+
  'dd777700007755000077777700ff77007f77dd7f77007f77ddff55000077ddff77000077dd000077777700f777f7ddf77777dd77777777ff7700007799d77d00'+
  '0077770055ff77ffff7799f757df007799dd5555007799775755007755000077777755fff700ff7799ff5750ff779977dd55007799ff77000077550000777777'+
  '55ffffffddff77ffddfffd75d5ff777777ddddddff050d0d0f0f05dff511df75dddddd001111ddd5dddddd000011555500dddd000111555555d5d5d5d5d5d5d5'+
  '5d111111dddddddddd111111dd55005555111111551155d5d5d5d5d5d5dddd111119ddd9dddddd111111fffd9d55d5111111775555d5d5d5d5d7d5ffff11ff77'+
  'ddddd50011115dd5d5dddd00001155d500d555000111515555d5d5d555d555dd55111111ddd5dd5555111111ddd5005d5511111155555555555555d5d5555511'+
  '1111ddd55555d5111111ffff015d55111113777555555557d7d757dd777f7777777757ddffff777777ffffdfffff77777777ff050007070000ddd57f77777777'+
  'ffddffff777777ffffffffff7777777fff5f5f77777775777777ffffddffff0f777f7f0f0f77777777ffddddff7373f373f3f39577777777333b99dd75777777'+
  '33bbdddd5577777773fddd000007070000dd7777777733bb99dd7777777777bbddd55577777777b9dd505575753535777733bbddddf7ff7f7fffffff7f777733'+
  'bbdddddffff3f3f3f3f3f3ff7757bb999999fffdfdfdfdfdfdff7777bbddddddfffdfdfdffffffff7777bbddddfffffdf5fffdffff7f7777bbddddfffff7f5f5'+
  'f5f7f7000000bbddddffff0050d0d5f5f511f7ffff77dd77fff77ffd77f7777fd73377f77777dd7777777777dddddddddd555555ddd5555d5ddddddddddddddd'+
  '5d5ddddd55dddddddd5d77dd7377dd77ff377fd3bb77777f77dd317777ff77dd77777777777777777777777777777777777777777777777777777777770077dd'+
  'ddddff77000557f770011111107773777777555077717171717171551133337777775577777777777777f7000077d577ff000077ddf77f00007777000077ffff'+
  'f777dd77fff70077dd55f7000077dd77ff000077dd00007777770077ff00ff77dd77ff00ff77dd77dd000077dd7777000077550000777777007777f7dd7777ff'+
  'dd777f777755ff00007799577d00005777550075ff7fff779075ff75007790dd775500779977ff500077dd000077557755ffff00ff7799577f55ff779955d555'+
  '007799557755007755000077777750ffffffddff77ffddfffdd5f57777ffffdddddd770d0d0f0d0f0df5df11fd77dddddd111000dddddd5555110011dddd0005'+
  '51111111ddd555d591d5d5d5d5dddd111101dddddd55dd111111ddd5005555311111555555d5d5d5d5d5d5dddd911111dddddddfff111111dddd905577111111'+
  'd5d555d7d7d5d5d5d5f7ff11ff77dddddd1110005dddd55d55110010dddd005551111111555555d551d555d5d5dddd1111115555dd5df7111111ddd500557711'+
  '1111555555d557d7d5d5555ddd111111555555ffff1111115dd5005777311111555577d7d7d7575757000099000dd000d5fff55fff55fff550001100111155dd'+
  'f55fffd5fff5577f55fff1100111111000ddddf5557f55fff55fff55fff11005110011005dddfddfffddfff55f7f55fff51000110011005dddfddfffddfff557'+
  '7f5577f00000110010005dddf5dfff55fff5577f5577f005551111110055fff55fff55fff557ff5577f0000011009900999999999055fff5577f557ff55dff55'+
  'ffddddf57f7ffffffff77fff55ddfffffff77fffffffffdfddffffffffff7fff7fffdfddfffffff77f77f7ffffffddfffffff7ff77f77ffffffff7fffff77f77'+
  'f77fff55ff55fff57fff77fff7777f3377f7777f77ff999999909999999dfff55fff55fff5577fddff55ddfffffff77ffffffff7ddddfffffff7ff7fff7fffdf'+
  'ddfffffff7ff77ff7fffffddff7ffff77f77f77fffdfdffffffff77777f77fff7ffffffffff7ff77f77fff557f55f7f55ff777fff3777f3377f7777f77ff9990'+
  '999909999955fff55fff55fff55fff55ffffddfddfffffff7fffffffddddfffffff77f7fffffffffddf7ffffff7f77f7ffffffddfffffff77f77f77ffffffff7'+
  'fffff77f77f77fff7fffff7ffff77f77f7ffff557f55fff55fff77fff377ff3377f7777f77ff999999990999909dfff55fff55fff55fffd9ffffddfdfffff77f'+
  '77f77fff77557557ffffff77f7ffffffddfffffff77ff7f7ffffffddfffffff77f7ff77ffff7ddfffffff77f77f77fff7ffffffffff77f77f77fff557755fff5'+
  '577f77fff777773377f7777f7fff9999999909999005fff55fff55fff55fff55ffddddfddfffffff77ffffffffddfffffff77ffff77ffff7ddfffffff77f77f7'+
  '7fff77ddfffffff77f77f7fffffffdfffffff77f77f77fff7ffffffffff77f77f77fff557f557ff557ff77fff7777f3377f7777f75ff99909999099999d5ddf5'+
  '557f55fff55fffddffddddf00fffffffffffffffffddfdffffffff7fff7fffffddfffffff77f77ff7fffffddfdffffffff77f7fffffffffffffff77f77ffffff'+
  'fffffffffff77f77f77fff57f7557ff5577f77fff7777f3377f7777f37ff9999990900000955ddf55d5f55fff5507f55ff00ddfddfffffffffffffffffddfddf'+
  'ffffffffffffffffddfddffff7ff77f77fffffddffff7ff77f77f77ffffffffffffff55f57f77fffddddd5dd7777777777fff755f7557ff557777777f7777f33'+
  '77f7777f77ff990099000000001100f5500f55fff55fffddfdddddddddf1111f1111f1000f55fff55fff55ff5dffddddf1100f1101f1000f55f7fd5fff5dffdd'+
  'ffddddf1100f1100f5100f55f7f55fff5dffddff5dddf5555f1100f0000f557ff5577fddff55ff5dddf1100f1111f0005f5557f555df55ff5ddd55ddd1100d11'+
  '007000075577755777557fff7fff0077ddff77ff0077dd77ffff00775d777fff00775577f7ff00775df7f7ff0077ddffffff00775d7fffff00775d7ff7ff0077'+
  '55ffffff0077d5ff77ff0077dd7fffff0077d5f7ffff0077dd77ffff0077ddff77ff0077d5f777ff007755f777ff0077d5ffffff00775dfff7ff0077d5ff7fff'+
  '0077d57f7fff007755fff7ff0077dd77ffff0077dd7fffff00775d777777ffdd99dd77000000000000777777ffddddddfd070705050505777777007755777777'+
  '557755777777757755777777fddd99ddff0505050d0d0d7777ffffdddd5577070500000000777777007755777777557755777777777755ffffdd0077ddffffff'+
  '77777755ddffffff77000000ddffffff70000000dddfffff75075555ddfffffffffdfdff777f5fddddffff0f0f0f0f0f0ffdffff0077ddff7777ffddddffff0f'+
  '0f0f0f0f0fddffff7777dd557777557750000000000000000000777777777777777777ffffdd0077ddffffff77777555ddffffff77005555ddffffff70005555'+
  'ddddffff77055555ddf5fdfdfdf57577777755ddddffff07070f0f0f0fdd777f0077d57f77fd5dddddffff0f0f0f0f0f0fdd77ff7577d5557777557755000000'+
  '0000000000007777777777777777770000000077ddfff7777755ddddffff77777777ddddffff77777755ddddfffff7777755ddddff0f0f0f0f0f0fddffff77f7'+
  'fd5ddddd5577777777d5dddd557777777755ddd5555555757555d5f5f5f5f5f5f5ff77777775ddddddff77777777ddddffff77777775ddddff5777775555ddd5'+
  '005757555555555555000077ff0000005577777700777775557755ffffffddd5d57777fffffdff77777777000000000000000055555555115555555555555511'+
  '5555555555555511555555050505050505ddffff7fffffddddddffff777755ddddddffff777755ddddd5d5757555555555f1f5f5f5f5f0003131119191101100'+
  '00000000000000575511115555555f550505005155d5551515959595150000000055550000505077777700555555005500fffff75500007777fff7ffff775555'+
  '77755575777700777577777700755577777700755577777700557577777700775577777700557777777700557577777700507577777700757777777700570577'+
  '77770077007777770000777777775700777777775700777777777500777777775700757777777700777777777700777777777700557777777700757777777700'+
  '75777777770077777777770055777777770077777777770077777777770077777777770077777777577777775557500557557777557577770000777777775500'+
  '77777777770077777777750077777777750077777777770077777777770075777777770077777777770075777777770055777777770055777777770075777777'+
  '77005777777777007777777777007777777777007777777775777777557700050755777755777777007755777777007500777577005500777777005500775777'+
  '0055007777770055007755770055007755770055007757770055ffffff7700777777777700777777777700770057dd55d5000000ff1057117755ff775d000055'+
  '5555d5d5ddddddddf57577777777777550ffffffffffffffff1111111100001111dd77df75ff11dd77dfddff11dd7777ddff11ff5777ddff11ff5777ddff11ff'+
  '5d77ddff0077dd77d5ff00775d77ffff00775d77ffff11775d5d7fff1177dd5d77ff11775f5d77ff11775f5d77ff11dd7fdd77ff11dd77dd77ff11dd77dd77ff'+
  '11ddddddfdff777777ffffffff0000000000ddddff777700ddffff777700ffffffff7700ffffffffd50077ffffffdd00777ffffddd007777ffffdd007777ffff'+
  'dd0077ffffffff0055ffffffff00ddffffff7700ddddffff77ddddddffff777777ffffffff00000000770057dd00d5000000ff005f1177ddff77dd0055000055'+
  'd5d5ddddddddd5d577777777777555ffffffffffffffff1111100000001111dd77df55ff11dd77dfddff11dd7777ddff00dd7777ddff00ff5757ddff00ff5d77'+
  'ddff00775d77ddff00775d77ddff00775d57ffff11775d55f7ff1177dd5d77ff1177df5d77ff11775f5d77ff00dd5fdd77ff11dd77dd77ff11dd77dd77ff11d5'+
  'ddddddff777777ffffffff0000000000dddfffff7700ddffff777700ffffffff7700ffffffff550077ffffdfdd0077ffffdddd007777ffffdd0077ffffffdd00'+
  '77ffffffff0055ffffffff00ddffffff7700ddddff7f77ddddddfdff777777ffffffff000000007777ffdd55fd770077ffd5ff190000ffffff070f050f7777ff'+
  'dd75ff7757f7ffffff115515ffffff577f57f7ffff7777777775ddd5557777770055ddd5007777770055ddf7777777770055ddf1f1f1f1f1f1ff75ff1155ff57'+
  '5577ffff7fdddf5577777757775077dfff77777777ddddddff77777755ddddddff77777777ddddf7f7f7f7f7f577777777550000077777777700000077777777'+
  '700000007750505050505077777fffffff77777777777700dddd00577f77777777005d0000000000007ff777777777f75d0000000000005ff777777777ffdd05'+
  '05050505055577777777ffd7dd000000000000577777777777775500000000000077777777777777550000000000007777777777777777777777770000000077'+
  '77777777777777777777770000000000000000000000000000000000000000dd7777777777dd77777777ffdd7777777777dd77777777f7dd7777777777ddf777'+
  '777777ddff77777777ddf777777777ddf777777777dd7777777775ddf777777777dd7f77777777ddf777777777dd7777777777dd7777777777ddff777777775d'+
  '77777777775577777777775577777777775577777777775577777777775577777777775577777777775557777777775577777777775577777777775577777777'+
  '775d777777777777007f7777dd7700ff7777dd7f00ff7777ddff55ff7777ddff00ffff77ddff55ffff77ddff05f7ff77ddf70077ff77dd7f0077ff77dd770077'+
  'ff77dd77007777775577007777775577007777775577007777775577005777770077777773770000050077770077777700777777737700000500777700777777'+
  '00777777707700000700777300577777007777777077000057007777005777770077777775770000070077770077777700777777737700000500777777777777'+
  '77777777777777000000007777777755005557777777770000557777777775000055775757575757577577777777777777777777770000000000000000000000'+
  '00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'+
  '00000000000000000000000000000000000000000000000000000000005575777577777773577777770000000000055005550000000555557577777700557777'+
  '7777005577777770005577777777005d757777700055777777770055777777700055777777770055777777700055777777770055757777700055577777770055'+
  '55777770005555777777005577777770005555777770007700777777557700ff7777d577007f7777dd00007777775d0000777777557700777777557700777777'+
  '55770077777755777777777777777777777777055555555500ffff7799f500ffdd7799fd00ff5d7799ff00df577799dd00dd5500997f00ff5d7799770077ff77'+
  '99f755ffff7799ff55ffff7799ff55fdff7799ff55ddff7799dd5555ff7799dd5555ff77995555ffff7799ff00ffff7799ff00ffff7799ff0077ff7799770077'+
  'ff77997700ffff7799f700ff7f7799ff00ff777799ff00ff777799ff00ff777799ff00ff777799ff00ffff7799ff00ffff779900000000000000000000000000'+
  '00000077733011337777773333333300000000777777773177777733333333000000007777773331737777333333330000000077777777113377773333333300'+
  '00000077777733113337773333333300000000d500000000d5d5dd5555555500000000dd90000000dddddd5555555500000000dddddddd1155555d5555555500'+
  '000000ddd5dd000055555555555555000000000000dddd0000000000555500000000000000000011111100110111110000000000000000000000000000000000'+
  '00000077777731113133773333333300000000777777317377777733333333000000007777771333777777333333330000000077733311777777773333333300'+
  '00000077733311337777773333333300000000ddd5d500000000d55555555500000000dddddd00000099dd5555555500000000d5555511d1dddddd5555555500'+
  '0000005555551111ddd5dd555555550000000000000000ddd9000000055500000000001111111100000000111110110000000011131111111131101111111100'+
  '00000077777777777777777777777755555555777777777777777777777777555555550000000055000000000050000000000077770000000033777700007700'+
  '000000ffff7f7f33333bff77777777dddddddd77775555ffffff777777777f77777777ddddd5dd77775555777777777777777777777777555555557777777777'+
  '777777777777775555555500000055000000000055000000000000773300000000777777000077000000007777777777ffffff77777777d55ddddd77775555ff'+
  'bb33337fff7fff77777777dddddddd77775555303777113355777773375577777377513300133751777033770300307713335573557337507777737753333013'+
  '33557775737553003377333355331573375077777377533331133750773033350300707733335533157337517777737753333013335377303377530030773333'+
  '55331173375077777377533730173307373033330311307733331133113337517777337713333033331333303331130303117733553775173757777773775733'+
  '10333300777773705100033377335533503737557777737757333533375077753375510003037733553310333755777773775733303333013735737051003733'+
  '77335533103337557777737757333333335077373370510003337733553310333751777773775777373333003733333001110333773351331133331177777377'+
  '5333333333003335733013dd00555555dddddddd007755555ddddddd00775555dddddddd007555555ddddd555555555555ddffff7777ffffdd070f5f5f5f5fff'+
  'f7007777dd77770000fff7007777dd77770000ddffff7777ffffddf0f0f0f5f5f5fff7007777dd77770000ffff007777dd777700007fff00ff77ddfff7775555'+
  'ffffff77777777dd055ddd0577777777770557777777770055777777775555777777775577777777775dff777777775df7777777775d7f777777775dff777777'+
  '555dff777777555d7f7777777755f777777777777777775770055775577f7f00ff77ddffffff555777f7ff77777777ddd550dd5d777777777755777777777755'+
  '5577777777005577777777557777777777057777777777057f7777777755f777777777d5ff777777555dff77777755ddff777777775577777777777777777757'+
  '700577755777775555ddffff7700000550000005d0000055555dffd500000005500055575000035555ddf77700000055d00055d75077735555ddff7777000557'+
  '7557555f7777775555ddff7777775557770005d77505775555ddff77505755577500005750000055555dffd50000555750000055505d75777777775500577777'+
  'f7550037777777557777777777d577777777555577757703505577777775555d7f77777777555dd57777777d555575575555777777555557777777575d777777'+
  '77555557777777555557d77577500055dd757777775df777775777555577777777d55575777075d57777777777dd77777777555d77777553055577777777555d'+
  '7f7777777f5ddd5577777775d5557557575577777775555777777775dd77777777555557777777555557fd7557505555dd5d7777775d77777777775575777777'+
  '77dd7575777575557777777777d57777777757557777750505557777777755dd777777777755d55577777755555775575557777777575577777777575d000000'+
  '0000000000000000000000000000000000000000007fff7f77f77ff77777777777ddddddddff00ff7577dd7777ff5577dd77577f7777dd77577fff77dd7f5777'+
  'f777dd777fff7f77dd777f7f7f77dd5777777777dd7f5777f777dd575777f777dd5757f77f77dd77ff7f77df7357f775f7775d77775770077775d777d77777df'+
  '70057775f777f77777d7700577757777f77777577775777753777777705777550775d777775777577777f7757777ff7777df735d7775f7777577775f70077770'+
  'f7777777775770057775d7775f77775730057775d777ff7773df735d7775f7775577735f700577705f77577777df70057775df777777775770057775d777f77f'+
  '735f730d7730f77750377357700577505f77577773577005777077777f77775f70057777d7777777735777357771557777777057775557705777773777577777'+
  'f7757777770773077305073077000007000570057700577753377307700577705777577777577005777557000000000033003030000000000000000000000000'+
  '00000000000000000007700700070000000007000000000033000030000000000000000000000000000000000000000000000000000000000000000000000000'+
  '00000000000000000000000000000000000000000000000000000000000003000000000000000000000000000000000000000000000000000000000000000000'+
  '003300333300330003310033001330000000030000000000300000000000000000000000000000000077ffd55555555000fffff7ff0000000077ff0000550000'+
  '77fff777ff000000007700005500007777fff777ff00000000000075555555777777777777000000007777777777730577775777777777777005777557775777'+
  '77777005777557775777775570007777577777777777777577775577777770577755077557777737775777777775577777777777730077755777577777577005'+
  '77305777777777577005777557777777777570007777577777777777730037755777777777577005777557775777775770007775577757777750700037755777'+
  '77777777330037755777777777577007777057775777777770003775577757777750500037755377777777777775777753777777755777500775577777577757'+
  '77303775577777777007330037750777577777577005777557775777775170003775037007777750000007750370000073000300077000777777000500000000'+
  '05000000000000000000000000000000000000000000000000003300000000000000000000000000000000000000000000000000000000000000000000000000'+
  '00000000000000000000000000000000000000000000000000000000000000003300003000000000000000000000000000000000000000000000000000000000'+
  '0000000300073003330133300700000000000000000000000000000000000000003311333301100013300300555dd55dfdff77ffffffff000000007700005500'+
  '00ff77ffffffff000000007777000050000077ffffffff0000000077775d555d7f0000ffffffff00000000555555dddd99dd5550505d5d5d5d77777777500055'+
  '5557577757775777770000775577557700775577777700775577777700555555dddd99dddd55055f0fdf5f7777ffffd50055775f5f7f5f7f5f77770000777777'+
  '55770077777755770077777777770077ffffff7f755555fdfffffff7775599ddffffff77775599ddffffffffffdd99797979797979dd770055ff9999770075ff'+
  '99fffffddd11115577ffffffdd111177777fffffdd551157777f7f7f7d7d50dd77ff77ff55dd770000ffffdfd511111177fffffddd99991177ffffffdddd9155'+
  '777f7f7f5f7f5fdd77ff77ff005d77550077ffdfd5111100777fffdddd11191177ffffffdd1199ff777f7f7f777f7fdd77ff77ff555df7000077ffdfdd991111'+
  '77fffffddddd911177ffffffdd911177777f7f7f775f57dd77ffffff555df70000ffffdddd99111177ffffdd9999991177ffffd9999099f777ffffff573f7799'+
  '77ffffff90ddf7555577f7fffff7777715fdffffffffff7719ddffffffffffff99dddfffffffdddd99797979797979dd770057ff11997700ddff99ffffffdd11'+
  '117777ffffdddd111177777fffffdd551157777f7f7f7d7d70dd77ffffff50dd770000ffffdfdd11113177ffffdddd11111177ffffffdd551155777fffffffff'+
  '57dd77ffffff55dd7f0000ffffdfdd99115177ffffdddd99911177ffffffdd551157777fffffffdfd7dd77ffffff05dd770000ffffdddd11115577ffffdddd9d'+
  '995177ffffdddddd995777ffffff7fffffdd77ffffff50ddff0000ffffff9999991177ffffdd9999991177ffffdddd9099ff777f7f7f7f7f5f9977ffffff99dd'+
  'f7000077ffffffffff775577ffffffffffff11ddffffffffffff99ddffffffffffff99797979797979dd775575ff11997755ddff99ffffffdd51157777fffffd'+
  'dd15117777fffffddddd117777ffffffffffffdd77ffffff55ddff0000ffffffdd11117177fffffddd15111577ffffffdddd115777ffffffffffffdd77ffffff'+
  '55ddff5555ffffffdd51111177ffffdddddd990077ffffdfdddd117777ffff7fffffffdd77ffffff55ddff0000ffffffdd55111177f7ffdddddd995577ffffdd'+
  'dddd115777ff7fff7f7f5fdd77ffffff55dd770000ffffff9999991177ffffdd9999995577ffffdfdddd115777ffffffffffff9977ffffffd5ddff5555000777'+
  '75770077777755570005550577005577777700777777757700055505777577775577000007775577007777777577500555505750557777770077777775770005'+
  '550577557777557700ddff7777ffffdd99ddff7777ffffdd99ddff7777ffffdd99ddff7777ffffdd991f1f9f9f9f1f7777ffffdddddd557777ffffdd99dd5577'+
  '77ffffdd99dd550000000000000000d0d0d0d0d0d055ffff77ffff550055ffff77ffff500055ffff77ffff55055fdfdfdfdf575777ffffdddddd557777ffffdd'+
  '99dd557777ffffdd99dd577777777f05000005d5d5dfdddfdd09fff777775799ffff77777799fd7f77777799dd7777777700557777777709df7777775509fff7'+
  '77775500ffff7777555777ffffdd9999557777fffffd99dd77777777ffdd99dd550000000000000000d0d0d0d0d0d055fff777f7df555555ffff77ffffdd0055'+
  'ffff77ffffdd55575f5f5f5f5777777fffdd9dd9d57777ffffddd9ddff7777f7ffdd99ddfd007777f755505500d0d5ddd7f5d009fff777775799fff777777799'+
  'ff7777777709ff7777777709fd7777777599dd777777f599ffff7777f509ff77777757777777775ddddddd77777777dd99ddfd77777777dd99ddff0000000000'+
  '000000f0d0f0f0f0d055ff7f77ffffdd5555ffff77ffffdd0055fff777ffffdd555777f777f757ffffff7777dd00000000000000007777777fffddddff7777ff'+
  'ffffddddff0f0f0f0f0f0f00000000000000007777ffffffddddfff777ffffffddddff0f0f0f0f0f0f77ffdddddd55777757777755ffffffffffffff0077dd77'+
  '7777ffdddddd77777777ffdddddd55777777ffdddddddd0f0f0f0f0f0d77ffffdddddd5577ffffdfd700000000ffffffdddddd77775000000500000000ff57ff'+
  'ff77dd7777777fdddddd77777777ffdddddd75777777ffddddddff0f0f0f5f5f0f777fffddd55d7777fff7ff7700000000777777ffdddddd77777777ffdddddd'+
  '77777777ffddddddff0f0f0f5f5f5f77ffffdddddd7777ffffffff00000000f755000077dd5770000077770000ff55ff7777dd7755ff0077dd5d55000055dd77'+
  '5500007755000075777700ff77007777ddff550077775d775500007755ff55000077d5000077557700ffffffddff7755dd7777ffffffff777777005dddffff7f'+
  '777700ddddffffff77777755dd0f0f0f0f0f0fffffff777777ddddffffff7777ffddddffff7f77777757dd171f1f1f1f1fffffff550d05000077777777dddddd'+
  'ddff11ff0077dd001555ff77dd7f7777557555000077777777ddddddddff11ff0077dd007f55ff77ddff11ffff77dd777fff555555575577777777ddddddddff'+
  '77ff0077dd00557fff77dd77ffff705577755577777777dd55555dff77770077dd007777ff77ddff77ff7777dd777fffdddddd7777fffffff7333373337777ff'+
  'dddddd777700000000000000007777ffdddd5d7777ffffffff777777777f557fff77dd5500575577007777777577500555505755007755770077777750575005'+
  '55005770007775770077777755570000055007750057757700777777557750005500577500557777007777775557500555557755005577770077777755775000'+
  '55555775005577770077777755570000070557750055777700777777555700005505575500577777007777775057000005005755005777770077777755570005'+
  '5505775500577777007777775057500005557755007777770077777755775000555057';
const {garageRanges}=(()=>{


// A camera anywhere within a box is behind a triangle iff even the corner
// furthest along its normal lies behind it. Keep the entire cloth assembly:
// the animated outline can extend past the rest plane.
const views=[
  {x:38,y:6.8,z:-16,hx:4.5,hy:2.8,hz:18}, // apron, looking into the bay
  {x:38,y:6.4,z:10,hx:5.9,hy:2.39,hz:3.1}, // below the trusses
  {x:38,y:6.49,z:41,hx:6.86,hy:2.48,hz:22}, // behind the rear wall
];

function garageRanges(mesh       ,skyline       ){
  const g=mesh.geometry,p=g.attributes.position,motion=g.attributes.streetDetail;
  const full=g.index ,ranges         =g.userData.ranges;
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  // Bucket near faces before distant ones within each LOD. Stable buckets
  // preserve painter order at joints, with no per-frame sorting or uploads.
  const lists=views.map(()=>({buckets:Array.from({length:28},()=>[]            ),
    indices:[]            ,counts:[]            ,end:0}));
  const aboveDeck=(v          )=>Math.abs(v.x-38)<7.39&&v.z>7.46&&v.z<18.54&&
    v.y>11.62-.315*Math.abs(v.x-38);
  const levels         =[],canonical         =[];
  const remap=new Int32Array(p.count).fill(-1);
  let live=0;
  // Bevel diagonals may differ between JS engines. Keep each affected
  // 64-triangle block in full and reject the entire bake on layout drift.
  const valid=signatures.map((expected,block)=>{
    let hash=2166136261;
    for(let k=block*192;k<Math.min(full.count,block*192+192);k++){
      const j=full.getX(k)*3;
      for(let n=j;n<j+3;n++)hash=Math.imul(hash^Math.round(p.array[n]*1000),16777619);
    }
    return hash===expected;
  });
  const baked=g.userData.baked=visibility.length*3===full.count&&valid.filter(v=>!v).length<=12;
  const map=(id       )=>remap[id]<0?(remap[id]=live++):remap[id];
  let i=0;
  for(const end of [skyline,...ranges]){
    for(;i<end;i+=3){
      const x=full.getX(i),y=full.getX(i+1),z=full.getX(i+2);
      const cloth=motion.getX(x)||motion.getX(y)||motion.getX(z);
      a.fromBufferAttribute(p,x);b.fromBufferAttribute(p,y);c.fromBufferAttribute(p,z);
      // Animated cloth can reveal the surfaces immediately behind it.
      const banner=Math.abs(a.x-38)>5.3&&a.z<8.2&&a.y<9.5;
      const mask=!baked||!valid[i/192|0]||cloth||banner?15:parseInt(visibility[i/3],16);
      if(!mask)continue;
      const u=map(x),v=map(y),w=map(z);
      canonical.push(u,v,w);
      const rear=Math.min(a.z,b.z,c.z)>18.05;
      const room=Math.max(a.z,b.z,c.z)<17.68;
      const within=Math.max(Math.abs(a.x-38),Math.abs(b.x-38),Math.abs(c.x-38))<6.86&&
        Math.max(a.y,b.y,c.y)<9.27&&Math.min(a.y,b.y,c.y)>4;
      const overhead=aboveDeck(a)&&aboveDeck(b)&&aboveDeck(c)&&
        (Math.min(a.x,b.x,c.x)>=38||Math.max(a.x,b.x,c.x)<=38);
      const bucket=Math.min(27,Math.max(0,Math.floor((a.z+b.z+c.z)*(2/3)-11)));
      const normal=b.sub(a).cross(c.sub(a));
      const d=normal.dot(a);
      for(let j=0;j<views.length;j++){
        if(!(mask&(2<<j)))continue;
        if(!cloth){
          const eye=views[j];
          if(normal.x*eye.x+normal.y*eye.y+normal.z*eye.z+Math.abs(normal.x)*eye.hx+Math.abs(normal.y)*eye.hy+
            Math.abs(normal.z)*eye.hz<d-1e-6)continue;
          // The opaque back wall spans x ±6.9, height 0..5.3, z 17.698..18.042.
          if(within&&eye.y+eye.hy<9.29&&(j===2?room:rear))continue;
          // From beneath the eaves, a ray to either roof half must cross
          // the continuous deck. Keep all overhangs beyond its footprint.
          if(j===1&&overhead&&a.z>8.6&&p.getZ(y)>8.6&&p.getZ(z)>8.6)continue;
        }
        lists[j].buckets[j===2?27-bucket:bucket].push(u,v,w);
      }
    }
    levels.push(canonical.length);
    for(const list of lists){
      for(const bucket of list.buckets){
        for(const id of bucket)list.indices.push(id);
        bucket.length=0;
      }
      list.counts.push(list.indices.length);
    }
  }
  g.userData.ranges=levels.slice(1);
  let length=canonical.length;
  for(const list of lists){list.end=length;length+=list.indices.length}
  const index=live>65535?new Uint32Array(length):new Uint16Array(length);
  index.set(canonical);
  // The structural tier contains the walls behind the fixtures. Submit
  // the fixtures first so early depth rejection skips covered wall pixels.
  // Each regional LOD is a suffix, keeping a single copy of each triangle.
  for(const list of lists){
    let dst=list.end;
    for(let k=list.counts.length-1;k>=0;k--){
      const from=k?list.counts[k-1]:0;
      for(let n=from;n<list.counts[k];n++)index[dst++]=list.indices[n];
    }
    list.end=dst;
    list.indices.length=0;
  }
  g.setIndex(new T.BufferAttribute(index,1));
  // Compact every stream in first-use order. Keep HDR paint at full precision.
  for(const [name,attr] of Object.entries(g.attributes)){
    const normal=name==='normal',paint=name==='color'&&attr.array.every(x=>x>=0&&x<=1);
    const size=normal||paint?4:attr.itemSize;
    const data=normal?new Int16Array(live*4):paint?new Uint16Array(live*4):attr.array.slice(0,live*size);
    for(let k=0;k<p.count;k++){
      const dest=remap[k];
      if(dest<0)continue;
      for(let j=0;j<attr.itemSize;j++){
        const value=attr.array[k*attr.itemSize+j];
        data[dest*size+j]=normal?Math.round(value*32767):paint?Math.round(value*65535):value;
      }
      if(paint)data[dest*4+3]=65535;
    }
    g.setAttribute(name,new T.BufferAttribute(data,size,normal||paint||attr.normalized));
  }
  g.setDrawRange(0,canonical.length);
  g.userData.skyline=skyline;
  // Preserve the district's canonical LOD outside each draw, including for
  // shadow cascades, editor inspection, ray tests and secondary cameras.
  // The first shadow receiver can trigger a nested shadow draw after its
  // color range is selected. Restore that exact slice before shading resumes.
  let saved=0,shadow=false,shadowStart=0,shadowCount=0;
  mesh.onBeforeShadow=()=>{
    shadow=true;shadowStart=g.drawRange.start;shadowCount=g.drawRange.count;
    g.setDrawRange(0,skyline);
  };
  mesh.onAfterShadow=()=>{g.setDrawRange(shadowStart,shadowCount);shadow=false};
  mesh.onBeforeRender=(_r,_s,camera)=>{
    if(shadow)return;
    saved=g.drawRange.count;
    if(!(camera instanceof T.PerspectiveCamera))return;
    const level=levels.indexOf(saved);
    if(level<0)return;
    const e=camera.matrixWorld.elements;
    for(let j=0;j<views.length;j++){
      const eye=views[j];
      if(Math.abs(eye.x-e[12])<=eye.hx&&Math.abs(eye.y-e[13])<=eye.hy&&Math.abs(eye.z-e[14])<=eye.hz){
        const count=lists[j].counts[level];
        g.setDrawRange(lists[j].end-count,count);
        break;
      }
    }
  };
  mesh.onAfterRender=()=>{if(!shadow)g.setDrawRange(0,saved)};
}
;return {garageRanges}})();













const oak=0x884427,heart=0x572821,red=0xad232a,blue=0x30465f;
const {iron,gold,brass}=ironwildPalette,sides=[-1,1],pi=Math.PI;

// The lower vertical course is completely embedded in the mortar bed on
// internal slabs. Keep the top bevels and all exposed perimeter blocks.
const pavers=new WeakMap                                   ();
function garagePaver(tile                 ){
  const found=pavers.get(tile);
  if(found)return found;
  const g=new T.BufferGeometry(),p=tile.attributes.position;
  const positions         =[];
  for(let i=0;i<p.count;i+=3){
    if(Math.max(p.getY(i),p.getY(i+1),p.getY(i+2))<.33)continue;
    for(let j=i;j<i+3;j++)positions.push(p.getX(j),p.getY(j),p.getZ(j));
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  pavers.set(tile,g);
  return g;
}

let GarageFinish;function motorGarage(w         ,sign         ){
  const f=w.frame(38,13,pi);
  w.paths.push([38,13,7,5]);
  const solid=(x       ,z       ,l       ,d       ,h       ,y=0,mat=MAT_STONE)=>
    w.col.addBox(...f.w(x,z),l/2,d/2,pi,f.y0+y,f.y0+y+h,mat);
  for(const s of sides){
    solid(s*6.83,0,.3,10,5.24);
    solid(s*2.799,4.96,.382,.381,5.412);
    for(const t of sides)solid(s*4.217+t*.614,-3.671,1.178,.834,.889,-.128,MAT_WOOD);
  }
  solid(0,-4.87,13.8,.344,5.24);
  if(!GeoAcc.geometryEnabled)return;
  sign(f,'MOTOR POOL',0,5.53,6.39,5.04);
  if(!GarageFinish){const garageBindings={...acornBindings,Architecture};
var GarageSix=(function(e){Object.defineProperty(e,Symbol.toStringTag,{value:`Module`});let{Architecture:t,finish:n,attribute:r,mix:i,smoothstep:a,texture:o,uv:s,vec2:c,vec3:l,DataTexture:u,RedFormat:d,LinearFilter:f,LinearMipmapLinearFilter:p,RepeatWrapping:m}=garageBindings,h={timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},slate:{tint:[.89,.925,.91],roughness:.66,grain:0},plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},brass:{tint:[.83,.785,.796],roughness:.46,grain:0},iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},ao:{strength:.74,floor:.48,bounce:.08},contact:{strength:.82,radius:.29}},g=(e,t)=>{let n=Math.max(0,1-Math.abs(e)/t);return n*n*(3-2*n)};function _(e,t,n,r){let{ao:i}=e;return Math.max(i.floor,1-i.strength*t-e.contact.strength*n)+i.bounce*Math.max(0,r)}function v(e,t,n,r){let{tint:i}=r[n];for(let r=t*3;r<e.pos.length;r+=3){let t=e.nor[r],a=e.nor[r+1],o=e.nor[r+2],s=Math.max(0,.74*a-.43*t+.39*o),c=n===`brass`||n===`iron`?.76+.59*s+.17*Math.abs(t*a):.944+.15*s;for(let t=0;t<3;t++)e.col[r+t]*=i[t]*c}}function y(){let e=/* @__PURE__ */ new Uint8Array(32768),t=Math.PI*2;for(let n=0;n<128;n++)for(let r=0;r<256;r++){let i=r/256,a=n/128,o=a+.012*Math.sin(t*(i+a))+.007*Math.sin(t*(2*i-a)),s=0;for(let[e,t,n]of[[.27,.34,1],[.774,.738,.73]]){let r=(i-e)*7/n,c=(a-t)*4/n,l=Math.hypot(r,c);o+=.084*c*g(l,1.23),s+=.24*g(l-.39,.1)-.46*g(l-.295,.095)-.59*g(l,.176);let u=c+.032*Math.sin(17*r)+.055*r;s-=.54*g(u,.04)*g(r-.48,.84)}let c=Math.sin(t*(o*7+.057*Math.sin(t*(3*i+a))));s+=.125*c+.09*Math.sin(t*(o*13+i))-.215*g(c+.82,.145),e[r+n*256]=Math.max(0,Math.min(255,Math.round(128+s*133)))}let n=new u(e,256,128,d);return n.wrapS=n.wrapT=m,n.magFilter=f,n.minFilter=p,n.generateMipmaps=!0,n.needsUpdate=!0,n}let b={...h,timber:{...h.timber,tint:[.78,.82,.91]},slate:{...h.slate,tint:[.82,.95,1.09]},masonry:{...h.masonry,tint:[1.03,1.02,1.06]},plaster:{...h.plaster,tint:[1.06,1.04,.98]},brass:{...h.brass,tint:[1.03,.95,.84]}},x={[n.timber]:`timber`,[n.planks]:`timber`,[n.end]:`timber`,[n.stone]:`masonry`,[n.slate]:`slate`,[n.roof]:`slate`,[n.brass]:`brass`,[n.copper]:`brass`,[n.iron]:`iron`,[n.steel]:`iron`,[n.cloth]:`canvas`,[n.plaster]:`plaster`};return e.MotorHall=class extends t{part(...e){let t=this.vertexCount,n=x[e[10]];if(super.part(...e),!n)return;let r=e[7];if(!(typeof r!=`number`&&r.r>1.2)&&(v(this,t,n,b),n===`slate`)){let n=e[0].getAttribute(`position`),r=e[9]<0?1:-1;if(n.count!==this.vertexCount-t)return;for(let e=t;e<this.vertexCount;e++){let i=n.getX(e-t)*r,a=.96-.27*g(i+.45,.38)+.17*g(i-.4,.16);for(let t=0;t<3;t++)this.col[3*e+t]*=a}}}shadeGarage(){this.occlude(`garage`);for(let e=0;e<this.pos.length;e+=3){if(this.col[e]>1.2)continue;let t=this.pos[e],n=Math.abs(t),r=this.pos[e+1],i=this.pos[e+2],a=this.nor[e+1],o=Math.max(g(n-2.96,.68),g(n-6.73,.95))*g(i-4.96,.96),s=g(n-3.77,1.36)*g(i-4.96,.69)*g(r-4.86,.56),c=g(i-5.09,.8)*g(r-7.48+.315*n,.59),l=g(t+4.27,1.99)*g(i+3.73,1.18),u=g(t-4.22,1.79)*g(i+3.67,1.17),d=g(t-5.04,1.67)*g(i-4.18,.97),f=o*(.38*g(r-.95,.22)+.29*g(r-.12,.27))+(.35*l+.32*u+.28*d)*g(r-.12,.24)+.34*l*g(r-1.04,.19)+.29*d*g(r-.32,.17),p=.39*c+.33*s+.38*o*g(r-4.69,.38)+.26*g(i+4.62,.71)*g(r-4.97,.54),m=_(b,p,f,a),h=.36*l*g(r-1.59,1.48)+.24*u+.31*d*g(r-1.22,1.29);this.col[e]*=m*(1+h),this.col[e+1]*=m*(1+.83*h),this.col[e+2]*=m*(1+.54*h)}}},e.garageWash=function(e,t){let n=e.geometry,r=n.getAttribute(`position`),l=n.getAttribute(`workshopLight`);for(let e=0;e<r.count;e++){let n=Math.abs(38-r.getX(e)),i=13-r.getZ(e),a=r.getY(e)-t,o=g(n-4.59,2.21)*g(i-4.92,2.05)*g(a-4.03,2.57),s=g(n-4.45,2.17)*g(i+4.03,2.09)*g(a-2.83,2.39);l.setX(e,l.getX(e)+.33*o+.37*s)}if(typeof document>`u`)return;let u=e.material,d=u.clone(),f=y(),p=s(),m=a(.48,.52,p.x).oneMinus().mul(a(.48,.52,p.y)),h=o(f,p.mul(c(2,2))).r.sub(.5).mul(m).mul(b.timber.grain);d.colorNode=u.colorNode.mul(h.add(1)),d.roughnessNode=i(u.roughnessNode,b.timber.roughness,m.mul(.68)),d.name=`Motor Pool - chestnut wash`,e.material=d,e.geometry.addEventListener(`dispose`,()=>{f.dispose(),d.dispose()})},e})({});
GarageFinish=GarageSix}
const a=w.miniature?w.acc(38,13):new GarageFinish.MotorHall(),start=a.vertexCount;
  const art=lodgeArt(a),{b,bar,turn,tier,stone,lamp,kit,pin}=art;
  const {disc,roof}=kit;
  const {cog,truck,workshop}=motorTools(art);
  const beam=(x       ,y       ,z       ,l       ,h       ,d       ,r=0,c=oak)=>
    b(x,y,z,l,h,d,c,r,hewn(l>h&&l>d?0:h>d?1:2,Math.round(x*7+z*3),false,z<4.4||Math.min(l,h,d)<.18));
  const collar=(x       ,y       ,z       ,d       ,c=iron)=>
    b(x,y,z,d,.22,d,c,0,hewn(1,0,true,true),0,finish.iron);

  bar(0,2.65,-4.87,13.8,5.3,.344,0xac7146,0,finish.planks);
  for(const z of [-4.87,5.04]){
    b(0,6.44,z,14.4,2.53,.37,heart,0,UNIT.prism,0,finish.planks);
    beam(0,5.22,z,14.68,.56,.65);
  }
  for(const s of sides){
    bar(s*6.83,2.61,0,.3,5.22,10,0x894128,0,finish.planks);
    beam(s*6.74,5.06,0,.6,.56,11.4);
    for(const u of [2.96,6.73]){
      beam(s*u,2.91,4.96,u>4?.84:.61,4.86,.68,0,0x77341f);
      bar(s*u,.45,4.96,u>4?1.22:.71,.9,.87,0x55505a);
    }
    for(const z of [-4.8,-2.42,0,2.42])beam(s*6.76,2.63,z,.53,5.32,.56);
    beam(s*3.77,4.3,4.96,2.19,.36,.42,s*.8);
    beam(s*5.92,4.3,4.96,2.19,.36,.42,-s*.8);
    beam(s*2.11,4.47,4.96,1.99,.37,.43,-s*.76);
  }
  beam(0,5.46,5.92,5.73,1.23,.78,0,heart);
  bar(0,6.85,5.99,2.46,2.12,.73,red,0,finish.planks);
  for(const s of sides)beam(s*.68,7.85,6.09,1.62,.24,.71,-s*.39,brass);
  // Underside remains in the skyline and structural shadow pass.
  for(const s of sides)bar(s*3.73,6.297,0,7.84,.183,11.22,0x583321,-s*.305,finish.planks);
  cog(0,6.94,6.55,.91,12);
  rim(a,0,6.94,6.795,.699,.558,.176,brass,.035,24);
  disc(0,6.94,6.8,1.133,.21,0x392024);
  truck(0,6.91,6.94,.89);
  tier(start,0);
  const skyline=a.vertexCount-start;
  const secondary=a.vertexCount;
  for(const y of [.42,3.88])beam(0,y,-4.55,13.43,.31,.24,0,heart);
  tier(secondary,1);
  roof(7.46,7.62,.315,5.67,-5.55,9,17);
  // Back elevation faces the return lane. Pair louvred air intakes above
  // a boarded central panel with the same braced bays as the service face.
  for(let j=-4;j<=4;j++)stone(j*1.5,.34,-5.025,1.53,.72,.52,j+8);
  for(let j=-2;j<=2;j++)beam(j*3.26,2.85,-5.068,.365,4.65,.32,0,heart);
  for(const y of [.78,3.02,4.77])beam(0,y,-5.14,13.73,.282,.29);
  for(const s of sides){
    for(const x of [1.63,4.89]){
      beam(s*x,1.889,-5.135,3.495,.239,.255,s*(x>3?.624:-.624),heart);
      bar(s*x,3.912,-5.076,2.709,1.422,.16,0x241f29,0,finish.iron);
      for(let j=0;j<5;j++)b(s*x,3.373+j*.262,-5.238,2.716,.146,.31,blue,0,UNIT.box,.337,finish.iron);
      for(const t of sides)beam(s*x+t*1.343,3.91,-5.25,.132,1.47,.244,0,brass);
    }
    for(let j=-1;j<=1;j++){
      const n=a.vertexCount;
      beam(0,2.62,0,4.79,.234,.211,j===0?-.99:.99,heart);
      turn(n,s*7.006,0,j*2.41,s*pi/2);
    }
  }
  for(const z of [-4.42,-2.32,0,2.32,4.63]){
    for(const s of sides)beam(s*3.39,6.17,z,7.33,.36,.32,-s*.305,heart);
    beam(0,5.18,z,13.54,.38,.36);
  }
  for(const s of sides){
    beam(s*3.08,2.6,-4.54,.41,5.2,.35);

    for(const u of [2.96,6.73]){
      const x=s*u,d=u>4?1.39:.79;
      for(let j=0;j<2;j++)stone(x,.24+j*.465,4.96,d,.48,1.06,j+Math.round(u*10));
      collar(x,1,4.96,d*.99,brass);
      collar(x,4.8,4.96,u>4?.98:.78);
      for(const y of [1.01,4.8])disc(x,y,5.477,.119,.107,gold);
    }
    for(let j=-2;j<=2;j++){
      const z=j*2.34;
      stone(s*6.82,.31,z,.79,.64,2.35,j+5);
      collar(s*6.76,4.64,z,.656);
    }
    const n=a.vertexCount;
    standard(a,s*6.73,4.18,5.52,0,1.59,ironwildPalette.red);
    for(let i=n*3;i<a.pos.length;i+=3){
      const u=a.pos[i]-s*6.73;
      a.pos[i+2]+=.11*Math.abs(u);
      a.pos[i+1]=4.18+(a.pos[i+1]-4.18)*1.29;
    }
    if(a instanceof Architecture)a.banner(n,s*6.73,4.18,1.59);
    b(s*6.73,4.18,5.604,.134,1.97,.134,gold,pi/2,UNIT.cyl);
    for(const t of sides){
      disc(s*6.73+t*.87,4.18,5.52,.227,.36,brass);
      pin(s*2.61,5.53+t*.44,6.51,.146);
    }
    beam(s*1.19,6.91,6.39,.104,1.92,.13,0,gold);
    beam(0,5.53+s*.56,6.435,5.58,.135,.181,0,gold);
    const lights=a.vertexCount;
    b(s*4.59,4.61,4.92,.079,.8,.079,iron);
    lamp(s*4.59,4.03,4.92,1.57);
    lamp(s*4.45,2.83,-4.03,1.13);
    beam(s*4.45,3.47,-4.03,.085,1.13,.085);
    tier(lights,1);
    for(const z of [-2,1]){
      const x=s*4.65;
      bar(x,6.349,z,.92,.78,1.37,iron,0,finish.iron);
      for(let j=0;j<3;j++)b(x,6.52+j*.14,z,1.06,.103,1.51,blue,-s*.11,hewn(2,j,true));
    }
  }
  ceremony(a,kit).laurel(0,6.105,6.65,.906);
  let n=a.vertexCount;
  machineShop(art).hoist();
  turn(n,0,2.03,5.07);
  tier(n,2);
  // Load-bearing rail continues out to the walls above the hook.
  beam(0,5.44,.19,13.55,.32,.42,0,iron);
  bar(0,-.09,0,14,.224,10.56,0x55474a,0,finish.stone);
  for(let i=-4;i<=4;i++)for(let j=-3;j<=4;j++){
    if(j===4&&Math.abs(i)>3)continue;
    const k=(i+5)*13+j;
    const tile=cutBlock(k,false,true);
    b(i*1.55,j===4?-.051:-.034,j*1.49,1.555,.168,1.488,
      [0x98847b,0xac9789,0x897e7c,0x978982][k%4],0,j===4||Math.abs(i)===4||j===-3?tile:garagePaver(tile),0,finish.stone,1);
  }

  for(const s of sides){
    const markings=a.vertexCount;
    for(let j=-2;j<=3;j++){
      bar(s*1.66,.058,j*1.49,.089,.011,1.18,0xd8aa54);
      bar(s*1.01,.059,j*1.49,.316,.009,1.44,0x706362);
    }
    tier(markings,1);
    const plants=a.vertexCount;
    for(let j=0;j<9;j++){
      const x=s*(5.54+j*.205),z=5.7+.25*Math.sin(j*25);
      b(x,.066,z,.32,.18,.36,j%2?0x667130:0x778538,0,UNIT.ico);
      for(let k=-1;k<=1;k++)b(x+k*.064,.154,z,.047,.357,.068,0x869937,-k*.56,UNIT.ico);
      if(j%3===0)for(let k=-1;k<=1;k++)b(x+k*.054,.32,z,.1,.069,.113,0xb78af4,k*.5,UNIT.ico);
    }
    for(let j=0;j<4;j++)b(s*(4+j*.16),.057,-2.58+.12*Math.sin(j),.43,.007,.22,0x57494b,0,UNIT.cyl);
    tier(plants,2);
  }
  workshop();
  if(a instanceof GarageFinish.MotorHall)a.shadeGarage();
  turn(start,38,f.y0,13,pi);
  if(a instanceof Architecture){
    const mesh=a.mesh(true),g=mesh.geometry;
    GarageFinish.garageWash(mesh,f.y0);mesh.name='Motor Pool';
    // Write opaque depth before shading the district behind the bay.
    mesh.renderOrder=-1;
    garageRanges(mesh,skyline);g.userData.motorGarage=true;
    g.userData.detailScale=.68;
    g.userData.lowDetailScale=.46;
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(g);
  }
}
;return motorGarage})();
export function goldenFoxMaterials(){
 const T=Acorn3;
 class Architecture extends z{indirect(profile){for(let i=0;i<this.pos.length;i+=3)this.bounce[i/3]=profile(this.pos[i],this.pos[i+1],this.pos[i+2])}}
 return {...LodgeThree,GeoAcc:h,UNIT:p,Architecture,finish:R,cutBlock:L,architectureKit:Zt,ironwildPalette:Xt,hewn:F,turned:I,markStreet:y,texture:Se,positionLocal:T.tt,vec2:(a,b)=>fe(a,b,0).xy,mix:pe,DataTexture:T.Vt,RedFormat:T.Mn,LinearFilter:T.dn,LinearMipmapLinearFilter:T.fn,RepeatWrapping:T.Pn}
}

const FoundryBuild=(()=>{const MAT_STONE=0,MAT_WOOD=1,MAT_SAND=3;const GeoAcc=h,UNIT=p,loft=o,ring=c,quad=s,finish=R,cutBlock=L,architectureKit=Zt,ironwildPalette=Xt,hewn=F,turned=I,furnishings=vn,hash2=S;const Color=oe,site=Ve,BUILDING_OFFSET=Ue,streetTags=v,markStreet=y;const tri=l,lodgeArt=a=>getLodgeArt().lodgeArt(a),artisanKit=An,ceremony=bi,pennon=an,shingle=Sn,T={...LodgeThree,...acornBindings,TextureLoader:Oe,SRGBColorSpace:j,Euler:(new Acorn3._n()).rotation.constructor},LOOK=i,{BufferGeometry,Float32BufferAttribute}=T;



const MAT_METAL=2,transformSince=f,castGear=undefined,dressedBlockGeometry=O,inkTone=0x201e26;
const {mix,smoothstep,texture,uv,vec2,vec3,attribute}=acornBindings;
const worldMat=g,normalWorld=ie,varying=_e,dot=Te,distance=ee,cameraPosition=de,positionWorld=we,ironwildLight=At,streetMotion=MotorMotion,atlasURL=kt,trimURL=Et;
let forgeMaterial;
function illustrated(artisan        ,garage=false,forge=false){
  const cached=forge?forgeMaterial:garage?garageMaterial:artisan?artisanMaterial:shared;
  if(cached)return cached;
  const atlas=Mt??=new T.TextureLoader().load(atlasURL);
  atlas.name='Ironwild - timber, quarry, iron and wool';
  atlas.anisotropy=4;
  const pigment=texture(atlas,uv());
  const near=smoothstep(14,48,distance(cameraPosition,positionWorld)).oneMinus();
  const m=worldMat.clone();
  if(forge)forgeMaterial=m;else if(garage)garageMaterial=m;else if(artisan)artisanMaterial=m;else shared=m;
  // Foundry motion tags are confined to the pennons. Keep their flutter and
  // distance fade, skipping the unused plant wind field in both render passes.
  m.positionNode=streetMotion(garage||forge);
  // Receiver-local contrast on the live sun shadow (including moving casters).
  // Three passes the attenuation node at runtime despite the zero-arg typings.
  m.receivedShadowNode=((visibility               )=>visibility.mul(visibility)
    .mul(.81).add(visibility.mul(.19)))                                          ;
  const compact=artisan&&navigator.maxTouchPoints>0;
  const trim=artisan?new T.TextureLoader().load(compact?travelURL:artisanURL):(motorTrim??=new T.TextureLoader().load(trimURL));
  trim.name='Ironwild - carved oak / brass / iron / slate';
  trim.colorSpace=T.SRGBColorSpace;
  trim.anisotropy=compact?1:4;
  const trimUV=attribute('trimUV','vec2');
  const brush=texture(trim,trimUV).rgb;
  const amount=smoothstep(.001,.014,trimUV.y).mul(near).mul(LOOK.snow.oneMinus());
  // Use the painted face's own UV border as a pen path. Pixel derivatives
  // keep the nib narrow, and suppress strokes on small or edge-on faces.
  const sheet=uv().mul(2),coord=sheet.fract().sub(.5).abs();
  const grad=sheet.fwidth().max(.0001);
  const coverage=smoothstep(.026,.098,grad.x.max(grad.y)).oneMinus().mul(near);
  const rim=coord.sub(.414).negate().div(grad);
  const edge=rim.x.min(rim.y);
  const ink=smoothstep(.05,1.03,edge).oneMinus().mul(coverage);
  const wear=smoothstep(.06,1.04,edge).mul(smoothstep(1.16,2.85,edge).oneMinus()).mul(coverage);
  // The artist sheet is sampled inside each swatch. The origin is reserved
  // for unpainted embroidery, glass, fire and loose sculpted geometry.
  const sun=dot(normalWorld,LOOK.sunDir);
  const sunBand=smoothstep(-.23,.19,sun).mul(.58).add(smoothstep(.49,.82,sun).mul(.42));
  // Reuse the bounce varying. The WebGPU pipeline has no spare slots.
  // Inset swatches keep the two quadrant masks constant across each face.
  const light=attribute('workshopLight','float');
  const r=smoothstep(.488,.512,uv().x),u=smoothstep(.488,.512,uv().y);
  const face=garage?varying(vec4(light,sunBand,r,u)):null;
  const band=face?face.y:sunBand;
  const bounce=face?face.x:varying(light);
  const right=face?face.z:r,upper=face?face.w:u;
  const mapped=smoothstep(.006,.019,uv().x);
  const metal=upper.oneMinus().mul(right.oneMinus()).mul(mapped);
  const stone=upper.mul(right),cloth=upper.oneMinus().mul(right),wood=upper.mul(right.oneMinus());
  const channel=mix(pigment.g,pigment.r,wood.add(cloth));
  const center=wood.mul(.635).add(stone.mul(.487)).add(metal.mul(.291)).add(cloth.mul(.625));
  const wash=channel.sub(center).mul(forge?1.17:2.26).add(1.064).clamp(.53,1.69);
  const painted=mix(1,wash,near.mul(mapped));
  const base=(worldMat.colorNode                  ).mul(painted);
  const glint=mix(vec3(.99,.59,.27),vec3(.7,.83,1),stone.add(metal));
  const value=dot(brush,vec3(.31,.56,.13));
  const pigmentTrim=mix(brush,vec3(value),.28).mul(vec3(.87,1.02,.87));
  // Neutral weave modulates dye instead of bleaching the red stripes.
  const dyed=trimUV.x.lessThan(.25).and(trimUV.y.lessThan(.333)).select(
    base.mul(value.mul(.7).add(.66)),brush.mul(.61).add(base.mul(.48)));
  // Use the trim sheet for luminance only on the industrial palette. Its
  // copper-coloured grain otherwise repaints even neutral iron and steel.
  const enamel=forge?base.mul(mix(1,value.mul(.92).add(.74),amount)):artisan?mix(base,dyed,amount.mul(.61)):mix(base,pigmentTrim.mul(.83).add(base.mul(.36)),amount.mul(.62));
  const color=enamel.mul(ink.mul(-.48).mul(mapped).add(1))
    .add(glint.mul(wear.mul(mapped).mul(metal.mul(forge?.031:.094).add(forge?.026:.057))));
  const tint=forge?mix(vec3(.874,.954,.975),vec3(1.058,1.054,.978),band):mix(vec3(.962,.948,1.074),vec3(1.22,1.11,.97),band);
  const strength=ironwildLight.mul(LOOK.sunVis).mul(near);
  m.colorNode=color.mul(mix(vec3(1),tint,strength));
  const ambient=(worldMat.emissiveNode                  );
  const lift=color.max(artisan?.023:.047).mul(vec3(.82,.71,.67)).mul(bounce);
  // Keep the front truss readable against a backlit sky. The cut upper
  // edges pick up more reflected skylight than the underside.
  const sky=normalWorld.y.mul(.54).add(.49).max(.085);
  const reflected=color.mul(sky).mul(wood.mul(.38).add(metal.mul(.29)).add(stone.mul(.092)))
    .mul(strength).mul(vec3(1.16,.94,.73));
  const sheen=glint.mul(smoothstep(.54,.84,sun)).mul(strength).mul(metal.mul(.062).add(wood.mul(.042)));
  if(forge){
    // Shared atlases and existing UV masks. No extra surface samples.
    const coolEdge=vec3(.56,.74,.88).mul(sky.mul(.016).add(.009)).mul(metal);
    m.emissiveNode=ambient.mul(.71).add(lift.mul(ironwildLight)).add(sheen.mul(.31))
      .add(reflected.mul(.61)).add(coolEdge.mul(LOOK.sunVis));
    m.roughnessNode=mix(.89,.742,metal);
    m.metalnessNode=metal.mul(.123);
    return m;
  }
  m.emissiveNode=ambient.mul(ironwildLight.mul(-.29).add(1)).add(lift.mul(ironwildLight)).add(sheen).add(reflected);
  m.roughnessNode=mix(worldMat.roughnessNode                   ,
    wood.mul(.73).add(stone.mul(.88)).add(metal.mul(.439)).add(cloth.mul(.964)),mapped.mul(.82));
  m.metalnessNode=metal.mul(.34);
  return m;
}

// Normalized templates keep the same cut across a course, with independent
// bevel depth and damaged corners. Faces split at hard normals, like GeoAcc.

class Architecture extends z{forge=true;  part(geo                 ,x       ,y       ,z       ,l       ,h       ,d       ,c      ,
       rx       ,rz       ,style       ,level        ){
    this.gaps();
    const dims=[l,h,d],wide=Math.max(...dims),thin=Math.min(...dims);
    const breadth=l+h+d-wide-thin;
    const band=level??(wide<.47||breadth<.097?2:wide<1.68||breadth<.235?1:0);
    const shape=geo===UNIT.box && thin>.115 && breadth>.203 && wide>.41 && (z>-.95||wide>1.55) && style!==finish.roof && style!==finish.plain
      ?dressedBlockGeometry:geo;
    if(this.forge&&typeof c==='number'){
      // Atlas addressing is separate from the alloy tint. Preserve paint,
      // paper, heraldry and the ink recesses at their authored colours.
      if(style===finish.iron&&c!==inkTone)c=0x414849;
      else if(style===finish.steel){
        if(c===0xa4a3a4)c=0x798790;
        else if(c===inkTone)c=0x252c31;
        else if(c===0x414849||c===0x4a5157)c=c===0x414849?0x41494d:0x4b545a;
        else if(c===0x373442||c===0x494653)c=0x394348;
        else c=c===0x595465?0x565e62:0x495258;
      }else if(style===finish.brass)c=c===0xe1a14b?0xc5a169:c===0xb4a379?0xb1a178:0x9b774a;
      else if(style===finish.copper)c=0x886245;
      else if(style===finish.timber||style===finish.planks){
        if(c===0x856044||c===0x71392b||c===0x60392b)c=0x805637;
        else if(c===0x544035||c===0x4a2b27||c===0x4d2c24)c=0x59402c;
      }
    }
    GeoAcc.prototype.prim.call(this,shape,x,y,z,l,h,d,c,rx,0,rz,.18);
    const pos=shape.attributes.position,n=shape.attributes.normal;
    const major=dims.indexOf(wide);
    const seed=hash2(Math.round(71*x+33*z),Math.round(y*53),149);
    for(let i=0;i<pos.count;i++){
      const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
      const axis=nx>ny&&nx>nz?0:ny>nz?1:2;
      let u=(axis+1)%3,v=(axis+2)%3;
      if(dims[v]>dims[u])[u,v]=[v,u];
      const metal=style===finish.copper||style===finish.iron||style===finish.steel||style===finish.brass;
      const stone=style===finish.stone||style===finish.slate||style===finish.roof||style===finish.plaster;
      const cloth=style===finish.cloth;
      // Inset each quadrant for filtering. Vary the crop on long timber so
      // the single knot does not stamp the same location across the facade.
      let pu=pos.getComponent(i,u),pv=pos.getComponent(i,v);
      if(cloth && u===1)[pu,pv]=[pv,pu];
      if(style===finish.timber && (seed<.48||major===axis))pu=pu*.69-.121;
      if(style===finish.plain)this.tex.push(0,0);
      else this.tex.push((stone||cloth?.75:.25)+pu*.411*(seed<.5?-1:1),
        (metal||cloth?.25:.75)+pv*.411*(seed<.31?-1:1));
      // Keep each strip inside its painted borders. Front bevels use the
      // same projection as the face, so the grain crosses the chamfer.
      const timber=style===finish.timber && wide>1.12 && major!==2 && (breadth>.18||l>2);
      const trimBand=style===finish.slate?3:style===finish.brass?1:style===finish.iron&&c!==inkTone?2:timber?0:-1;
      const visible=trimBand===3?ny>.27||nz>.54:nz>.33;
      if(this.artisan){
        // Row order matches tools/ironwild-paint.mjs. Keep glass and freehand accents unpainted.
        const cell=[c===0x856044?1:0,0,1,6,4,6,3,3,7,9,8,2,-1,5,10,11][style];
        if(cell<0||wide<.165)this.trim.push(0,0);
        else this.swatch(this.cursor,cell,pu,pv);
      }else if(trimBand>=0 && visible && z>-2.8 && wide>.23 && breadth>.067){
        const along=major===1&&timber?1:0;
        const a=pos.getComponent(i,along),b=pos.getComponent(i,trimBand===3&&ny>nz?2:1-along);
        const extent=timber?.84:trimBand===3?.26:.47;
        const center=.5+(seed-.5)*(.94-extent);
        this.trim.push(center+Math.max(-.5,Math.min(.5,a))*extent*(seed>.51?1:-1),
          (.5+3-trimBand+Math.max(-.5,Math.min(.5,b))*.926)/4);
      }else this.trim.push(0,0);
      const edge=Math.max(nx,ny,nz)<.998;
      const wood=style===finish.timber||style===finish.planks;
      let k=style===finish.plain?1:(.88+seed*.25)*(edge?1.51:1);
      if(this.forge){
        // One value ramp per cut face. Avoid a bright diagonal wherever
        // two normals happen to fall on opposite sides of the edge test.
        const bevel=1-Math.max(nx,ny,nz);
        k=(.94+seed*.115)*(1+Math.min(1,bevel*6)*(metal?.31:.185));
        if(style===finish.roof){
          const run=pos.getX(i)*(rz<0?1:-1);
          k*=ny>.56?(run<-.26?.48:run>.33?1.18:.92):.55;
        }
      }
      if(this.artisan&&style===finish.roof){
        // The uphill end tucks under its neighbour. Keep the tail rim warm
        // and the exposed end grain dark even outside the sun shadow cascade.
        const run=pos.getX(i)*(rz<0?1:-1);
        k*=ny>.57?(run<-.27?.34:run>.35?1.32:.92):ny<.27?.36:.59;
      }
      // Split the local color ramps into a warm sun side and cool ink side.
      const light=pos.getY(i)+.5;
      if(wood&&!this.forge){
        this.col[3*this.cursor]*=.94+.3*light;
        this.col[3*this.cursor+1]*=1.07+.41*light;
        this.col[3*this.cursor+2]*=1.32-.25*light;
      }
      for(let j=0;j<3;j++)this.col[3*this.cursor+j]*=k;
      this.bands[band].push(this.cursor++);
    }
  }
  occlude(quarters                                     =false){
    const fall=(d       ,r       )=>Math.max(0,1-Math.abs(d)/r);
    for(let i=0;i<this.pos.length;i+=3){

      const x=Math.abs(this.pos[i]),y=this.pos[i+1],z=this.pos[i+2];
      if(quarters==='garage'){
        const bay=fall(z,6)*fall(y-3,4),wall=fall(z+4.6,2.3);
        const lamp=fall(x-4.55,2.7)*(fall(z-4.82,2.6)*fall(y-4,2.7)+wall*fall(y-2,2.9));
        const seat=fall(y,.32)*Math.max(fall(x-6.6,1),fall(x-3,1)*fall(z-5,1),fall(z+4.6,1));
        const shade=(1-.43*seat)*(1-.28*fall(y-5,1)*fall(x-6,1.8));
        this.bounce.push(this.col[i]>1.24?1.24:.12+.31*bay+.25*wall+.57*lamp+.28*fall(y-5.6,1.4));
        if(this.col[i]<=1.24)for(let j=0;j<3;j++)this.col[i+j]*=shade*(1+lamp*[.61,.24,.03][j]);
        continue;
      }
      if(quarters==='foundry'&&this.forge){
        const rear=fall(z+2.68,1.265),plinth=fall(x-3.62,1.18)*fall(Math.abs(z)-3.28,1.24);
        const wall=rear*fall(y-4.88,4.421),vent=fall(z+2.18,1.334)*fall(y-1.25,1.536)*fall(x,2.94);
        const eave=fall(y-8.05,1.25)*fall(z-3.71,1.462);
        const collar=fall(y-1.113,.37)+fall(y-2.812,.49)+fall(y-5.869,.54)+fall(y-7.027,.469);
        const lamp=fall(x-2.78,1.672)*fall(y-5.38,1.676)*fall(z-2.93,1.561);
        const work=fall(this.pos[i]+2.863,1.36)*fall(y-1.53,1.238)*fall(z-4,1.14);
        const pool=fall(x-7.15,3.32)*fall(Math.abs(z)-6.19,1.172);
        const radial=Math.hypot(x,z),ground=fall(y,.42);
        const under=ground*(.43*fall(radial-2.851,.418)+.29*fall(Math.abs(x-7.15)-2.74,.482));
        const surface=this.tex[i/3*2],v=this.tex[i/3*2+1],mapped=surface>.01;
        const steel=mapped&&surface<.5&&v<.5,slate=mapped&&surface>.5&&v>.5&&y>8.5;
        const lantern=fall(Math.abs(this.pos[i]-7.15)-2.79,.882)*fall(y-2.742,1.074)*fall(Math.abs(z)-6.219,.898);
        const warm=vent*.32+lamp*.343+work*.338+pool*.079+lantern*.35;
        const lit=this.col[i]>1.24;
        this.bounce.push(lit?0:.147+.136*rear+.114*plinth+.065*eave+warm);
        if(!lit){
          const rim=ground*fall(radial-2.46,.179),socket=ground*fall(Math.abs(this.pos[i]-7.15)-2.245,.249);
          const shade=(1-.225*rim)*(1-.233*socket)*(1-.39*wall)*(1-.321*eave)*(1-.42*collar*plinth)*(1-under)*(1-.195*ground);
          const yellow=this.col[i]>this.col[i+1]*1.5&&this.col[i+1]>this.col[i+2]*1.6;
          const accent=yellow?(wall>.17?.605:.96):1;
          this.col[i]*=shade*accent*(steel&&!yellow?.919:.982)+warm;
          this.col[i+1]*=shade*(slate?.991:yellow?.903:1.006)+.394*warm;
          this.col[i+2]*=shade*(slate?.814:steel?.96:.918)+.046*warm;
        }
        continue;
      }
      if(quarters==='foundry'){
        const back=fall(z+2.72,1.76),hearth=back*fall(y-1.25,2.52)*fall(x,3.42);
        const socket=fall(x-3.62,.91)*fall(Math.abs(z)-3.12,.88);
        const eave=fall(y-8.48,.86)*fall(Math.abs(z)-3.17,1.36);
        this.bounce.push(this.col[i]>1.24?0:.112+.29*back+.42*hearth+.159*socket);
        if(this.col[i]<=1.24){
          const shade=(1-.32*fall(y,.3))*(1-.26*eave)*(1-.29*socket*fall(y-1.12,.38));
          for(let j=0;j<3;j++)this.col[i+j]*=shade;
        }
        continue;
      }
      const room=Math.min(1,Math.max(0,-z+.33))*Math.min(1,Math.max(0,z+9.55))
        *Math.min(1,Math.max(0,(4.94-x)*3))*Math.min(1,Math.max(0,(3.83-y)*5));
      const lantern=fall(x-1.37,2.1)*fall(z+4.34,quarters?6:3.8)*fall(y-2.89,2.22);
      const fire=quarters?0:fall(this.pos[i]+(this.artisan?-3.087:3.28),2.3)*fall(z+6.59,2.55);
      const crest=this.artisan&&z>-.75&&y>4.52&&y<7.19&&x<2.89;
      const cutStone=this.artisan&&y<1.186&&x>3.15&&z>-.74;
      const spill=cutStone?.066+.141*Math.max(0,this.nor[i+1]):crest?(x<1.71?.663:.516):this.artisan&&z>0&&y>2.25&&y<3.77?.426:this.artisan&&z>.21&&y>=3.77?.157:0;
      this.bounce.push(spill+(this.col[i]>1.24?0:room*((this.artisan?.287:.334)+.43*fall(y-3.37,1.13)+.18*lantern+.17*fire)));
      if(this.col[i]>1.24)continue;
      const floor=fall(y,.51),sides=fall(x-4.62,.63),rear=fall(z+9.12,.68);
      const overhead=fall(y-3.58,.68)*Math.min(1,Math.max(0,1-z));
      const joint=fall(x-2.71,.41)*fall(z,.65)*fall(y-3.26,.48);
      const sill=fall(y-4.99,.21)*fall(x-1.77,.5)*fall(z-.51,.24);
      const eaves=fall(y-(quarters?7.06-x*.54:this.artisan?7.91-1.012*x+.059*x*x:7.24-x*.772),.59)*fall(z-.55,1.21);
      const reveal=fall(y-3.41,.67)*fall(z+.21,1.39);
      const footing=fall(y,.27)*fall(x-(this.artisan?3.817:2.77),.86)*fall(z-(this.artisan?.91:.36),1.06);
      const k=(1-(this.artisan?.69:.39)*eaves)*(1-.23*reveal)*(1-.39*footing)*(1-floor*(.22+.18*Math.max(sides,rear)))*(1-.19*overhead)*
        (1-.25*joint)*(1-.16*rear)*(1-.32*sill)*(1-.25*sides*rear);
      // Local contact shadows under bunk frames and the canvas. Preserve
      // glass and keep the center aisle open to the light from the street.
      const beds=fall(x-3.42,1.65)*Math.max(fall(z+3.12,1.05),fall(z+5.56,1.05));
      const shade=quarters==='atelier'?
        (1-.34*room)*(1-.42*fall(y-3.495,.94)*fall(z+2.276,2.6))*
        (1-.38*fall(y-6.58,.648)*fall(z+2.87,1.358))*(1-.28*fall(y-.207,.391))*
        (1-.24*fall(x-3.36,1.67)*fall(z+1.769,1.413)):quarters?(1-.39*beds)*(1-.32*room)*(1-.33*fall(z+.64,.65)*fall(y-2.96,1.29))
        *(1-.24*fall(y-.32,.35))*(1-.25*fall(x-3.661,1.443)*fall(z+.58,.846)):1;
      this.col[i]*=k*shade;this.col[i+1]*=k*shade;this.col[i+2]*=k*shade;
    }
  }

mesh(){const m=super.mesh();m.material=illustrated(false,false,true);return m}}
const {tenon,ferrule}=(()=>{







// Convex eight-sided sections. A station specifies height, half-width,
// half-depth, corner cut and lateral offset. Coordinates are in unit space.
                                                  
const cache=new Map                         ();
function chisel(key       ,stations          ,axis=1){
  const old=cache.get(key);
  if(old)return old;
  const points         =[];
  const rings=stations.map(([t,w,d,c,shift])=>
    [[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c],[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c]]
      .map(([u,v])=>axis===1?[u+shift,t,-v]:axis===2?[u+shift,v,t]:[t,u+shift,v]));
  for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){
    const a=rings[j-1],b=rings[j],k=(i+1)%8;
    points.push(...a[i],...a[k],...b[i],...b[i],...a[k],...b[k]);
  }
  const a=rings[0],b=rings[rings.length-1];
  for(let i=1;i<7;i++)points.push(...a[0],...a[i+1],...a[i],...b[0],...b[i],...b[i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();cache.set(key,g);return g;
}

// Neck, lip, notch, tail kick. Two field cuts, bell eave, ridge,
// clipped corner and pierced-looking flared verge shoe.
const cuts=[[.462,.493,.061,0],[.476,.489,.134,-.043],[.451,.5,.073,.203],
  [.36,.489,.19,.08],[.471,.41,.178,-.065],[.37,.5,.13,.126]];
function shingle(id       ,side=1){
  const [neck,lip,notch,kick]=cuts[id];
  const sections          =[[-.5,.337,neck,.11,0],[.394,.491,lip,notch,0],[.5,.327,lip-.041,notch,kick]];
  if(side<0){sections.reverse();for(const p of sections)p[0]*=-1;}
  return chisel('tile'+id+':'+side,sections,id===3?2:0);
}
const tenon=()=>chisel('tenon',[[-.5,.48,.49,.084,0],[-.349,.5,.5,.07,0],
  [-.31,.434,.443,.058,0],[.29,.462,.46,.072,-.012],[.39,.5,.5,.074,0],[.5,.466,.462,.09,0]]);
const ferrule=()=>chisel('shoe',[[-.5,.444,.433,.09,0],[-.359,.5,.5,.11,0],[.406,.5,.5,.116,0],[.5,.4,.422,.073,0]],2);
const {heart,iron,brass,gold,oak}=ironwildPalette;
function artisanKit(a       ,kit                                   ){
  const {b,disc,rod}=kit;
  const props=furnishings(a,kit);
  function stone(x       ,y       ,z       ,l       ,h       ,d       ,seed       ){
    const i=Math.abs(seed)%4;
    const shape=chisel('pier'+i,[[-.5,.427,.444,.097,0],[-.34,.495,.49,.063+.018*i,-.009],
      [.32,.48,.501,.131-.022*i,.011],[.5,.409,.421,.078,.029-i*.021]]);
    const start=a.vertexCount;
    b(x,y,z,l,h*.975,d,[0x93869d,0xb29c99,0x736983,0xa997a4][i],(i-1.47)*.023,shape,0,finish.stone);
    for(let k=3*start;k<a.pos.length;k+=3){
      const top=a.nor[k+1];
      const f=top<-.16?.245:top>.24?1.31:.746+.54*(a.pos[k+1]-y)/h;
      if(top>.24){
        // Light catches the broken shoulder, falling off toward mortar.
        const edge=top<.98?.081:.026;
        a.col[k]+=edge;a.col[k+1]+=edge*.78;a.col[k+2]+=edge*.49;
      }
      a.col[k]*=f;a.col[k+1]*=f;a.col[k+2]*=f*1.097;
    }
  }
  function lantern(){
    kit.hangingLamp(0,0,0);
    turned(a,'y',0,0,0,[[.235,.26],[.27,.252],[.349,.109],[.382,.081]],6,heart);
    turned(a,'y',0,0,0,[[-.36,.026],[-.289,.126],[-.254,.226]],6,brass);
    for(const s of [-1,1])rod(s*.114,.192,-s*.114,-.19,.176,.019,brass);
    disc(0,0,.19,.065,.042,gold);
  }
  function barrel(x       ,z       ,r       ,h       ){
    props.barrel(x,z,r,h);
    for(const [y,w] of [[.455,1],[.895,.91]]){
      b(x,.043+y*h,z+r*w,.177,.179,.081,brass,0,ferrule());
      disc(x,.043+y*h,z+r*w+.058,.079,.064,iron);
    }
    turned(a,'y',x,h+.052,z,[[-.026,r*.796],[.023,r*.829],[.048,r*.72]],12,oak);
    disc(x+.18,h*.718,z+r*.921,.107,.099,heart);
  }
  function garden(x       ,y       ,z       ,w       ,count       ,trailing=false){
    b(x,y,z,w,.251,.48,heart,0,hewn(0,3));
    b(x,y+.098,z+.211,w+.058,.057,.123,brass);
    const blade=chisel('blade',[[-.5,.017,.019,.01,0],[.091,.494,.44,.156,.014],[.5,.143,.17,.076,-.042]]);
    for(let j=0;j<count;j++){
      const u=x+w*((j+.5)/count-.5),v=y+[.313,.421,.36,.457,.302][j];
      for(let k=0;k<4;k++)b(u+.097*(k-1.5),v-.134,z+.26,.213,.41,.123,
        [0x345120,0x789127,0x21441f,0x577b25][k],k*1.74,blade,0,finish.leaf);
      for(let n=0;n<2;n++){
        const xx=u+.103*n,yy=v-.112*n,zz=z+.35+.044*n;
        for(let t=0;t<5;t++){
          const angle=1.257*t+j;
          b(xx-.078*Math.sin(angle),yy+.078*Math.cos(angle),zz,.114,.164,.086,
            [0xff90a8,0xffdbb1,0xe94b85][(j+n)%3],angle,UNIT.ico,.39,finish.plain);
        }
        disc(xx,yy,zz+.056,.076,.061,gold);
      }
    }
    if(trailing)for(let j=0;j<7;j++){
      const u=x+Math.sign(x)*(.49+.093*Math.sin(.91*j));
      b(u,y-.121*j,z+.37,.192,.324,.124,j%2?0x3f672b:0x799328,Math.PI+.72*(j%2?1:-1),blade,0,finish.leaf);
    }
  }
  function valance(){
    // Hide the rail behind the cloth even at the deepest point of its sag.
    const fittings={...kit,b:(...args                     )=>{
      if(args[3]>5){args[1]-=.137;args[2]-=.128;}
      b(...args);
    }};
    canopy(a,fittings,11,0x9b142b);
  }
  return {stone,lantern,barrel,garden,valance};
}
;return {tenon,ferrule}})();const {shake}=(()=>{


// Exposed faces of a split cedar shake. The lapped root and underside sit
// against the deck. Staggered lips break the edge without one mesh per tile.
const cuts=new Map                       ();
function shake(seed       ,side       ){
  const i=seed&3,key=i+4*side;
  const old=cuts.get(key);
  if(old)return old;
  const p         =[];
  const tri=(a   ,b   ,c   )=>p.push(...a,...side>0?b:c,...side>0?c:b);
  const quad=(a   ,b   ,c   ,d   )=>{tri(a,b,c);tri(c,d,a)};
  const x=.5-i*.013,tip=.5-i*.028;
  const A   =[-.5*side,.31,-.5],B   =[-.5*side,.29,.5];
  const C   =[side*(x-.063),.48,.493],D   =[side*(x-.042),.45,-.496];
  const E   =[side*x,.11,tip],F   =[side*.5,.18,-.487];
  const G   =[side*(x-.024),-.489,tip],H   =[side*.47,-.43,-.478];
  // A bowed crown and broken lip keep a broad highlight across the grain.
  const ridge   =[side*(.031-i*.019),.581+i*.019,.029*i];
  tri(A,B,ridge);tri(B,C,ridge);tri(C,D,ridge);tri(D,A,ridge);
  const nick   =[side*(x-.045-i*.014),.073,.146-i*.095];
  tri(D,C,nick);tri(C,E,nick);tri(D,nick,F);
  tri(F,nick,H);tri(nick,E,G);tri(nick,G,H);
  const I   =[-.5*side,-.27,.5],J   =[-.5*side,-.27,-.5];
  quad(B,I,G,C);tri(C,G,E);quad(A,D,H,J);tri(D,F,H);
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(p,3));
  g.computeVertexNormals();cuts.set(key,g);return g;
}
;return {shake}})();const {gear}=(()=>{






                                     
const brass=0xd19446,edge=0xffcf73,steel=0x647083,iron=0x323041,copper=0xb15b36,pi=Math.PI;
const sides=[-1,1];
                
                                                                            
                                                                                  
                                  
 

// Revolve a chamfered section around Z. Open bore, dark inner wall and a cut lip.
function rim(a       ,x       ,y       ,z       ,r       ,bore       ,h       ,c       ,k       ,n=20){
  const path=[[bore,-h/2],[r,-h/2],[r,h/2-k],[r-k,h/2],[bore+k,h/2],[bore,h/2-k]];
  const point=(i       ,j       )   =>{
    const [u,v]=path[j%path.length],t=i*pi*2/n;
    return [x+u*Math.cos(t),y+u*Math.sin(t),z+v];
  };
  for(let i=0;i<n;i++)for(let j=0;j<path.length;j++)
    quad(a,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),j===2||j===4?edge:j===5?iron:c);
}

function gear(art    ,g     ){
  const {a,b,bar,kit:{disc},tier}=art;
  const {radius:r,bore,teeth,thickness:d,hub,hubDepth}=g;
  const pitch=2*pi*r/teeth,root=r-pitch*.49;
  const radial=(t       ,u       )=>[Math.cos(t)*u,Math.sin(t)*u]         ;
  let n=a.vertexCount;
  for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    b(...radial(t,bore*.52),0,bore*1.07,g.spokeWidth,d*.7,copper,t,hewn(0,i,true,true),0,finish.copper);
  }
  disc(0,0,0,hub*2,hubDepth,iron);
  disc(0,0,hubDepth*.45,hub*1.72,d*.56,brass);
  disc(0,0,hubDepth*.65,hub*.95,d*.6,steel);
  rim(a,0,0,0,root,bore,d,brass,g.bevel,teeth*2);
  tier(n,0);n=a.vertexCount;
  for(let i=0;i<teeth;i++){
    const t=i*2*pi/teeth;
    // A wide buried root tapers to leave running clearance at the pitch circle.
    const first=a.vertexCount;
    bar(...radial(t,r-pitch*.29),0,pitch*.58,g.toothWidth*pitch,d*.92,(i+g.seed)%5?brass:0xc28442,t,finish.brass);
    for(let j=first*3;j<a.pos.length;j+=3){
      const c=Math.cos(t),s=Math.sin(t),u=a.pos[j]*c+a.pos[j+1]*s,v=a.pos[j+1]*c-a.pos[j]*s;
      if(u>r-.1*pitch){a.pos[j]+=s*v*.31;a.pos[j+1]-=c*v*.31}
    }
  }
  tier(n,1);n=a.vertexCount;
  if(g.reinforced)for(let i=0;i<g.spokes;i++){
    const t=i*2*pi/g.spokes;
    bar(...radial(t,bore*.65),d*.35,bore*.72,g.spokeWidth*.32,d*.16,brass,t,finish.brass);
    disc(...radial(t,(root+bore)/2),d*.51,pitch*.185,d*.147,iron);
  }
  tier(n,2);
}

const train=[[1.84,16],[2.86,8]]         ;
function transmission(art    ){
  const {bar,b,kit:{disc}}=art;
  for(const [x,count] of train){
    bar(x,1.56,-7.35,.254,.93,.34,iron);
    for(const s of sides)bar(x+s*.162,1.43,-7.37,.123,.79,.28,steel,s*.47);
    b(x,1.19,-7.35,.74,.16,.6,copper,0,hewn(0,2,true,true));
    disc(x,1.99,-7.26,count*.026,.43,brass);
    disc(x,1.99,-7,.143,.6,steel);
  }
}

// Common pitch radius per tooth and counter-rotation keep both shafts in phase.
function rotors(){
  // Sample one clock and one distance for both shafts to prevent phase drift
  // when the camera crosses a quality threshold between their centers.
  let level=2;
  return train.map(([x,count],i)=>{
    const a=new Architecture(),art=lodgeArt(a);
    gear(art,{radius:.0425*count+.062,bore:i?.2:.472,teeth:count,thickness:.14,
      spokes:i?4:6,hub:i?.103:.17,hubDepth:.25,bevel:.014,toothWidth:.495,
      spokeWidth:i?.064:.095,seed:i,reinforced:true});
    if(i){
      const n=a.vertexCount;
      art.bar(.107,0,.243,.32,.076,.064,steel);
      art.kit.disc(.236,0,.344,.083,.214,copper);
      art.tier(n,1);
    }
    a.occlude(true);
    a.indirect((_x,y,z)=>.45+.29*Math.max(0,y+.24)+.38*z);
    const mesh=a.mesh(),g=mesh.geometry;
    mesh.name='Yard shaft '+count;
    mesh.castShadow=false;
    mesh.position.set(x,1.99,-6.77);
    mesh.rotation.z=i?pi/8:0;
    mesh.onBeforeRender=(_r,_s,camera)=>{
      mesh.getWorldPosition(center);
      center.x+=2.35-x;
      const distance=camera.position.distanceToSquared(center);
      const low=!LOOK.cloudsOn.value;
      level=distance>(level===0?361:441)?0:low||distance>(level===2?100:81)?1:2;
      g.setDrawRange(0,distance>1024?0:g.userData.ranges[level]);
      if(!low&&level){
        mesh.rotation.z=(i?pi/8:0)+(i?-2:1)*Number(document.timeline.currentTime??performance.now())*.00032;
        mesh.updateMatrixWorld(true);
      }
    };
    const center=mesh.position.clone();
    return mesh;
  });
}


function machineShop(art    ){
  const {a,b,bar,line,pin,turn,kit:{disc}}=art;
  const oak=0x935334,heart=0x512c23;
  function bench(x       ,z       ){
    bar(x,.613,z,1.98,.87,1.43,heart);
    for(const s of sides){
      b(x,1.098,z+s*.432,2.32,.179,.88,s>0?oak:0x75422d,0,hewn(0,s+2));
      for(const t of sides){
        b(x+s*.962,.56,z+t*.71,.241,1.12,.23,oak,0,hewn(1,2,false,true));
        b(x+s*.962,1.065,z+t*.777,.242,.217,.246,iron,0,hewn(1,0,true,true));
        if(t>0)pin(x+s*.96,1.063,z+.908);
      }
      for(let j=0;j<3;j++){
        const y=.31+j*.27;
        bar(x+s*.422,y,z+.717,.788,.232,.119,j%2?0x804033:0x9b5830);
        bar(x+s*.422,y,z+.805,.26,.051,.084,brass,0,finish.brass);
      }
    }
  }

  // Ink geometry sits on the same inclined plane as the timber and rollers.
  function drawing(x       ,y       ,z       ,angle       ,blue        ){
    const n=a.vertexCount,ink=blue?0xffe9b7:0x753b27;
    bar(0,0,0,1.46,1.32,.122,heart);
    bar(0,0,.065,1.32,1.17,.018,blue?0x224c86:0xf2cb84,0,finish.cloth);
    for(const s of sides){
      bar(s*.711,0,.051,.094,1.36,.123,oak);
      b(0,s*.584,.129,.129,1.551,.129,blue?oak:0xf6d79d,pi/2,UNIT.cyl);
      for(const t of sides)b(.677*t,s*.584,.129,.158,.093,.158,brass,pi/2,UNIT.cyl,0,finish.brass);
      bar(.594*s,0,.081,.012,1,.006,ink);
      bar(0,.49*s,.081,1.2,.012,.006,ink);
    }
    const stroke=(u       ,v       ,U       ,V       )=>line(u,v,U,V,.084,.012,ink);
    for(const r of [.079,.254,.319]){
      for(let j=0;j<24;j++){
        const t=j*pi/12,q=t+pi/12;
        stroke(-.083+r*Math.cos(t),r*Math.sin(t),-.083+r*Math.cos(q),r*Math.sin(q));
        if(r>.3&&j%2===0)bar(-.083+.358*Math.cos(t),.358*Math.sin(t),.084,.078,.045,.01,ink,t);
      }
    }
    stroke(-.541,0,.356,0);stroke(-.083,-.443,-.083,.443);
    for(let j=0;j<9;j++)bar(.452,.368-j*.084,.086,j%3?.092:.188,.016,.009,ink);
    for(const s of sides)stroke(-.467,.4*s,.302,.4*s);
    if(!blue){
      bar(.442,-.091,.145,.105,.943,.043,brass,-.184,finish.brass);
      for(let i=0;i<10;i++)bar(.414+.014*i,-.094+.074*i,.172,.048,.012,.012,iron,-.184);
      for(const s of sides)line(-.403,.161,-.396+.129*s,-.296,.168,.035,steel);
      disc(-.403,.161,.184,.105,.063,brass);
    }
    for(let i=n*3;i<a.pos.length;i+=3){
      for(const v of [a.pos,a.nor]){
        const h=v[i+1],d=v[i+2];
        v[i+1]=h*Math.cos(angle)-d*Math.sin(angle);
        v[i+2]=h*Math.sin(angle)+d*Math.cos(angle);
      }
    }
    turn(n,x,y,z);
  }

  function hoist(){
    const z=-4.88;
    b(0,3.422,z,8.04,.314,.366,oak,0,hewn(0,3));
    for(const s of sides){
      b(s*3.438,2.97,z,1.478,.202,.256,heart,s*.72,hewn(0,2,false,true));
      for(const x of [.75,3.67]){
        bar(s*x,3.418,z,.163,.38,.423,iron,0,finish.iron);
        pin(s*x,3.412,z+.228);
      }
    }
    for(const x of [.607,1.114]){
      bar(x,3.22,z,.128,.65,.434,steel,0,finish.iron);
      disc(x,2.998,z+.143,.431,.195,iron);
      rim(a,x,2.998,z+.262,.221,.129,.075,brass,.016,12);
      disc(x,2.998,z+.292,.112,.101,edge);
    }
    b(.86,2.998,z,.269,.55,.269,copper,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++)b(.69+i*.066,2.998,z,.285,.035,.285,brass,pi/2,UNIT.cyl);
    for(let i=0;i<6;i++){
      const n=a.vertexCount;
      rim(a,0,0,0,.063,.036,.029,steel,.004,8);
      turn(n,.861,2.866-.081*i,z+.119,i%2?1.16:0);
    }
    disc(.86,2.398,z+.119,.156,.142,brass);
    let u=.86,v=2.35;
    for(let i=0;i<=10;i++){
      const t=pi*.5+i*.154*pi,X=.86+.123*Math.cos(t),Y=2.192+.123*Math.sin(t);
      line(u,v,X,Y,z+.119,.101-i*.007,brass);u=X;v=Y;
    }
  }
  function station(){
    for(const s of sides)bench(s*2.173,-7.172);
    transmission(art);
    drawing(-2.054,1.632,-6.971,-.887,false);
    for(const s of sides)bar(-2.054+s*.543,1.49,-7.385,.094,.69,.112,heart);
    const x=-2.997;
    bar(x,1.565,-7.136,.093,.761,.12,brass);
    disc(x,1.951,-7.136,.265,.231,copper);
    for(const yaw of [0,1.145,-1.14]){
      const n=a.vertexCount;
      rim(a,0,0,0,.385,.346,.033,brass,.007,16);
      turn(n,x,1.951,-7.136,yaw);
    }
    pin(x,2.35,-7.136);
  }
  function cabinets(){
    // Raised tool boards on the back of the paired storage cases.
    for(const s of sides){
      const n=a.vertexCount;
      for(const t of sides){
        bar(.583*t,.459,.4,1.094,.673,.113,0x305550);
        bar(.583*t,.477,.479,.226,.136,.064,brass);
        bar(1.093*t,1,-.305,.134,2,.177,oak);
        for(const u of sides)bar(.576*t+.398*u,.439,.471,.074,.799,.047,iron);
      }
      for(let j=0;j<3;j++)bar(0,1.243+j*.287,-.337,2.187,.279,.083,j%2?heart:oak);
      bar(0,1.475,-.239,2.26,.067,.141,brass);
      for(let j=0;j<6;j++){
        const u=-.88+j*.346;
        bar(u,1.416,-.141,.064,.49+.07*(j%3),.066,oak,.08*j-.23);
        if(j%2)bar(u,1.684,-.14,.267,.108,.109,steel);
        else for(const t of sides)bar(u+t*.065,1.677,-.14,.084,.196,.067,steel,-t*.431);
      }
      for(const t of sides){
        b(.184*t,1.112,.272,.139,.314,.212,iron,0,hewn(1,2,true,true));
        bar(.163*t,1.279,.272,.144,.053,.278,steel);
      }
      b(0,1.078,.272,.071,.763,.071,brass,pi/2,UNIT.cyl);
      bar(.378,1.078,.272,.048,.378,.046,steel);
      for(let j=0;j<3;j++)b(-.658,1.023+.12*j,.104,.135,.523,.135,j%2?brass:steel,pi/2,UNIT.cyl);
      turn(n,2.21*s,0,-4.37,-s*pi/2);
    }
  }
  return {station,drawing,hoist,cabinets,bench};
}



;return {gear}})();const gearFromKit=gear;const {machineryV1}=(()=>{








const {iron,brass,steel}=ironwildPalette;
const sectors=new Map                         ();
// One casting in the XZ plane. Keep the tread flat and cut back both rims
// and the ends of the plate. Unit bounds keep the atlas projection local.
function casting(inner       ,outer       ,n       ){
  const key=[inner,outer,n].join('/');
  const cached=sectors.get(key);
  if(cached)return cached;
  const angle=Math.PI/n, span=2*outer*Math.sin(angle),depth=outer-inner*Math.cos(angle);
  const points         =[];
  function ring(y       ,cut       ){
    const q=angle*(.982-cut),r=inner+cut*depth,R=outer-cut*depth;
    return [[-q,R],[q,R],[q,r],[-q,r]].map(([t,d])=>
      [Math.sin(t)*d/span,y,(Math.cos(t)*d-outer)/depth+.5]);
  }
  const low=ring(-.5,0),mid=ring(.24,0),top=ring(.5,.067);
  function face(a         ,b         ,c         ,d         ){points.push(...a,...b,...c,...a,...c,...d)}
  face(top[0],top[1],top[2],top[3]);
  face(low[3],low[2],low[1],low[0]);
  for(const [a,b] of [[low,mid],[mid,top]])for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(a[i],a[j],b[j],b[i]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.computeVertexNormals();sectors.set(key,g);return g;
}

function machineryV1(a       ){
  const kit=architectureKit(()=>a),{b}=kit,art=lodgeArt(a);
  function race(inner       ,outer       ,n       ,y       ,h       ,colors         ,band=1){
    const angle=Math.PI/n,depth=outer-inner*Math.cos(angle);
    for(let i=0;i<n;i++){
      const start=a.vertexCount;
      b(0,y,outer-depth/2,2*outer*Math.sin(angle),h,depth,colors[i%colors.length],0,
        casting(inner,outer,n),0,finish.steel,band);
      transformSince(a,start,new T.Matrix4().makeRotationY(2*i*angle));
    }
  }
  // Equal radius per tooth across both shafts. Offset the pinion by half a tooth.
  function gear(x       ,y       ,z       ,r       ,n       ,phase=0){
    const start=a.vertexCount;
    gearFromKit(art,{radius:r+.084,bore:r*.653,teeth:n,thickness:.208,spokes:n/2,
      hub:r*.258,hubDepth:.326,bevel:.023,toothWidth:.48,spokeWidth:r*.144,seed:n,reinforced:true});
    transformSince(a,start,new T.Matrix4().makeRotationZ(phase).setPosition(x,y,z));
    turned(a,'z',x,y,z,[[-.47,.39*r],[-.19,.39*r],[-.146,.31*r],[-.08,.31*r]],12,iron);
  }
  function ram(x       ,y       ,z       ,h       ){
    for(const [t,len,d,c] of [[.5,1,.19,steel],[.28,.56,.35,iron],[.08,.09,.43,brass],[.55,.07,.4,brass],[.95,.1,.36,iron]])
      b(x,y+h*t,z,d,len*h,d,c,0,UNIT.cyl,0,finish.steel,1);
  }
  return {...kit,race,gear,ram};
}
;return {machineryV1}})();const {forgeV3}=(()=>{









const {iron,ink,brass,steel}=ironwildPalette;
const timber=0x60392b,edge=0x997044,copper=0x985437,pi=Math.PI,sides=[-1,1];
// Orthographic support polygons from the Siege MechView in the seated pose.
// Each outline follows one actual carriage, shoulder, gauntlet or leg mesh.
const siege=[
  [[117,390],[112,496],[75,545],[20,560],[-75,545],[-112,496],[-117,384],[-104,310],[-52,236],[-26,234],[52,236],[104,310]],
  [[197,481],[197,555],[181,569],[162,579],[108,569],[93,555],[92,408],[119,318],[171,318]],
  [[184,248],[179,346],[114,350],[105,295],[108,208],[122,190],[167,190]],
  [[-92,403],[-93,555],[-108,569],[-127,579],[-181,569],[-197,555],[-171,318],[-119,318]],
  [[-95,308],[-95,351],[-115,363],[-145,368],[-195,351],[-195,294],[-145,276],[-95,294]],
  [[113,230],[102,268],[93,274],[-49,282],[-93,274],[-102,268],[-113,230],[-108,220],[-74,211],[108,220]],
  [[131,173],[129,251],[115,274],[53,274],[39,251],[37,207],[37,173],[54,144],[84,132],[114,144],[131,173]],
  [[131,65],[118,170],[53,174],[37,71],[37,35],[54,31],[127,32]],
  [[147,5],[135,55],[60,59],[42,55],[32,42],[24,26],[24,5],[41,0],[147,5]],
  [[-37,170],[-50,270],[-115,273],[-131,177],[-114,139],[-80,129],[-54,139]],
  [[-37,65],[-50,163],[-115,167],[-131,71],[-131,29],[-114,25],[-41,26]],
  [[-24,5],[-32,42],[-42,55],[-56,59],[-135,55],[-147,26],[-147,5],[-135,0],[-24,5]]];

// Only the crown and bevel are exposed above the continuous joint bed.
// Eight-sided split plans share eight cached variants, 22 triangles each.
const paving=new Map                         ();
function flagstone(id       ){
  const old=paving.get(id);
  if(old)return old;
  const cut=.043+.015*(id%6);
  const plan=[[.5-cut,.5],[.5,.42],[.5,-.381],[.401,-.5],[-.433,-.5],[-.5,-.5+cut],[-.5,.431],[-.419,.5]];
  // A single planar face has one normal across its entire triangle fan.
  // Confine chips and width variations to the bevel rather than the crown.
  const top=plan.map(([x,z],j)=>[x*(j===id?.911:.965),.48,z*(j===(id+3)%8?.87:.948)]);
  const skirt=plan.map(([x,z])=>[x,.282,z]);
  const data         =[];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    data.push(...skirt[i],...skirt[j],...top[j],...skirt[i],...top[j],...top[i]);
    if(i>0&&i<7)data.push(...top[0],...top[i],...top[j]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  g.computeVertexNormals();
  paving.set(id,g);return g;
}

function forgeV3(a       ){
  const kit=machineryV1(a),{b,rod,disc,gear}=kit;
  const tier=(from       ,l      )=>{if(a instanceof Architecture)a.tierSince(from,l)};
  const move=(from       ,x       ,y       ,z       ,rx=0,ry=0)=>
    transformSince(a,from,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z));

  // The split timbers swell around the mortises. Keep the shaft asymmetric,
  // but use the same flat seats for the load shoes on both sides.
  function plinth(x       ,z       ,id       ){
    b(x,.472,z,1.319,1.477,1.349,id%2?0x878380:0x807e77,0,hewn(1,0,true),0,finish.stone,0);
  }
  function pier(x       ,z       ){
    const n=a.vertexCount;
    b(x,4.55,z,1.06,8.6,1.18,timber,0,hewn(1,x+z>0?4:7));
    for(let i=n*3;i<a.pos.length;i+=3){
      const h=a.pos[i+1],bulge=1+.17*Math.max(0,1-Math.abs(h-1.21)/1.9)+.12*Math.max(0,h-7.1);
      a.pos[i]=x+(a.pos[i]-x)*bulge;
    }
    b(x,7.83,z,1.46,1.18,1.43,0x4a2b27,0,hewn(1,3));
    b(x,1.16,z,1.35,.32,1.38,iron,0,hewn(1,0,true));
    b(x,7.29,z,1.31,.5,1.41,iron,0,hewn(1,0,true));
  }

  // Hip the front courses towards the viewer. Apply the same deformation
  // and inverse transpose to the underlay, split slate, ridge and rafters.
  function roof(detail        ){
    const first=a.vertexCount;
    for(const s of sides){
      if(!detail){
        for(const [v,d] of [[-1.36,5.96],[2.16,1.08],[3.24,1.08],[4.32,1.08]]){
          b(2.42*s,10.19,v,5.46,.362,d,0x193341,-s*.422,UNIT.box,0,finish.roof);
          b(4.77*s,9.05,v,.49,.72,d,0x4d2c24,0,hewn(2,2));
        }
        for(const v of [-4.22,4.77])b(2.43*s,10.13,v,5.59,.737,.68,timber,-s*.422,hewn(0,3));
      }else{
        for(let i=0;i<6;i++){
          const d=.437+i*.835;
          // Shared course boundaries vary by row without exposing the deck.
          const seam=(j       )=>-4.454+j*1.049+(j===0||j===9?0:.143*Math.sin(j*2.67+i*4.1));
          for(let j=0;j<9;j++){
            const v=(seam(j)+seam(j+1))*.5;
            const k=Math.sin(5.17*j+3.12*i+.4*s);
            b(s*d,11.69-d*.449+.032*k,v,1.21+.084*k,.383+.044*k,seam(j+1)-seam(j)+.062,
              [0x28505d,0x335c65,0x254653,0x34525d][(i*11+j*3+i*j)%4],-s*(.542+.021*k),
              j===8||i===5?shingle((i+j)%2,s):shake(i+j,s),.021*k,finish.roof,1);
          }
        }
        for(const v of [-3.67,-1.84,0,1.61,3.52])
          b(s*2.46,9.92,v,5.42,.359,.32,timber,-s*.422,hewn(0,4,true,true));
        for(const d of [3.55,4.74]){
          const h=11.22-d*.449;
          b(d*s,h,4.79,.62,.89,.858,iron,-s*.422,hewn(0,2,true));
          b(d*s,h,5.206,.44,.65,.119,brass,-s*.422,ferrule());
          disc(d*s,h,5.284,.205,.146,steel);
        }
        b(2.43*s,9.912,5.051,5.38,.092,.089,edge,-s*.422,UNIT.box,0,finish.brass);
      }
    }
    if(detail)for(let i=0;i<11;i++)b(0,11.68,-4.05+i*.886,.82,.66,1.015,i%5?iron:brass,0,shingle(3));
    for(let i=first*3;i<a.pos.length;i+=3){
      const x=a.pos[i],v=Math.max(0,a.pos[i+2]-1.62);
      const lift=.661*(1-Math.abs(x)/5);
      a.pos[i+1]+=lift*(1-v/3.42);
      const slope=.432-.071*Math.abs(x);
      a.pos[i+1]-=v*slope;
      const nx=a.nor[i]+(.132*(1-v/3.42)-.071*v)*Math.sign(x)*a.nor[i+1],ny=a.nor[i+1],nz=a.nor[i+2]+(v>0?slope+lift/3.42:0)*ny;
      const len=Math.hypot(nx,ny,nz)||1;
      a.nor[i]=nx/len;a.nor[i+1]=ny/len;a.nor[i+2]=nz/len;
    }
  }

  // Sweep an octagonal section along a bent pipe or a tapered lifting hook.
  function sweep(path           ,z       ,c       ,n=8){
    const sections=path.map(([x,y,r],i)=>{
      const p=path[Math.max(i-1,0)],q=path[Math.min(i+1,path.length-1)];
      const t=Math.atan2(q[1]-p[1],q[0]-p[0]);
      return Array.from({length:n},(_,j)   =>{
        const angle=2*pi*(j+.5)/n,u=r*Math.cos(angle);
        return [x-Math.sin(t)*u,y+Math.cos(t)*u,z+r*Math.sin(angle)];
      });
    });
    loft(a,sections,c,{capStart:true,capEnd:true});
  }

  function drive(){
    // A single gear train on a recessed bed, with the return header on the right.
    b(0,4.98,-2.954,6.97,5.76,.276,0x392c2b,0,ferrule(),0,finish.planks);
    for(const s of sides){
      b(s*3.04,4.76,-2.817,.49,6.11,.444,timber,0,hewn(1,6));
      b(s*2.2,1.468,-2.73,.38,2.47,.538,iron,0,hewn(1,0,true));
      for(const h of [.59,2.188])disc(s*2.2,h,-2.425,.199,.117,brass);
    }
    b(-1.137,5.43,-2.732,3.555,3.64,.356,iron,0,ferrule());
    disc(-1.32,5.548,-2.55,3.021,.14,ink);
    gear(-1.32,5.548,-2.28,1.32,16);
    gear(.66,5.548,-2.28,.66,8,pi/8);
    for(const x of [-1.32,.66]){
      disc(x,5.548,-2.051,.431,.207,iron);
      disc(x,5.548,-1.943,.234,.091,edge);
    }
    b(.68,5.48,-2.688,1.788,2.41,.43,iron,0,ferrule());
    b(-1.35,3.345,-2.715,2.47,1.15,.458,iron,0,ferrule());
    for(let i=0;i<4;i++)b(-1.35,3.061+.19*i,-2.455,1.92,.094,.148,ink);
    kit.ram(2.622,.33,-2.447,3.285);
    sweep([[2.67,6.61,.228],[2.13,6.61,.228],[1.86,6.51,.228],[1.697,6.283,.228],
      [1.67,6,.228],[1.67,3.97,.228],[1.593,3.66,.228],[1.355,3.493,.228],
      [.654,3.493,.228],[.4,3.391,.228],[.306,3.165,.228],[.306,2.167,.228]],-2.414,0x526061,10);
    for(const [x,h,r] of [[1.67,5.947,0],[1.67,4.13,0],[.306,2.707,0],[1.056,3.493,pi/2],[2.297,6.61,pi/2]]){
      b(x,h,-2.414,.612,.244,.612,brass,r,UNIT.cyl);
      b(x,h,-2.414,.626,.086,.626,iron,r,UNIT.cyl);
    }
    sweep([[2.623,3.32,.135],[2.623,5.167,.135],[2.55,5.387,.135],[2.351,5.453,.135],[1.682,5.453,.135]],-2.418,copper);
    b(2.77,6.61,-2.671,.52,.79,.742,iron,0,ferrule());
    b(0,1.29,-2.763,4.33,2.108,.668,0x514958,0,ferrule(),0,finish.iron);
    b(0,1.279,-2.431,3.923,1.62,.305,ink,0,ferrule());
    b(0,1.274,-2.276,3.62,1.126,.064,new T.Color(1.91,.491,.049),0,UNIT.box,0,finish.plain,0);
    for(let j=-7;j<=7;j++)b(j*.242,1.274,-2.219,.119,1.278,.177,iron,0,hewn(1,0,true,true),0,finish.iron,0);
    for(const h of [.59,1.977])b(0,h,-2.254,3.962,.174,.224,0x885132,0,hewn(0,0,true,true),0,finish.copper);
  }

  function serviceHoist(){
    // Parked on the front header, forward of the travelling rig.
    const from=a.vertexCount;
    b(0,7.342,2.387,6.842,.626,.547,iron,0,hewn(0,4,true));
    b(0,7.1,2.4,6.84,.123,.643,brass);
    const x=1.675;
    for(const s of sides){
      b(x+.48*s,7.263,2.748,.234,.998,.608,iron,0,hewn(1,0,true));
      disc(x+.48*s,7.49,3.043,.206,.108,brass);
    }
    turned(a,'x',x,7.162,2.696,[[-.74,.16],[-.59,.16],[-.53,.335],[.53,.335],[.59,.16],[.74,.16]],10,copper);
    turned(a,'z',x,7.142,2.99,[[-.206,.413],[-.146,.53],[.126,.53],[.172,.449]],10,0x394245);
    disc(x,7.142,3.157,.79,.19,0x806443);
    disc(x,7.142,3.257,.537,.067,ink);
    disc(x,7.142,3.316,.286,.139,edge);
    for(const s of sides)for(let j=0;j<9;j++){
      const u=x+s*.304,h=6.803-j*.216;
      if(j%2)b(u,h,2.974,.069,.332,.135,steel,0,UNIT.cyl6);
      else{
        const loop=Array.from({length:9},(_,i)=>[u+.082*Math.cos(i*pi/4),h+.154*Math.sin(i*pi/4),.045]);
        sweep(loop,2.974,0x566064,4);
      }
    }
    b(x,4.872,2.974,.831,.53,.41,iron,0,ferrule());
    disc(x,4.885,3.175,.429,.153,brass);
    disc(x,4.885,3.278,.202,.09,ink);
    sweep([[x,4.72,.139],[x,4.504,.139],[x-.264,4.224,.134],[x-.302,4.023,.123],
      [x-.18,3.815,.112],[x+.059,3.765,.098],[x+.27,3.904,.083],[x+.313,4.159,.028]],2.974,0x596465);
    // The extended Siege gauntlets sweep forward to z=2.381.
    move(from,0,0,.62);
    tier(from,1);
  }

  function plans(){
    const n=a.vertexCount;
    b(0,0,0,1.704,1.89,.174,timber,0,ferrule());
    b(0,0,.095,1.423,1.608,.029,0x193b65,0,UNIT.box,0,finish.plain);
    for(const s of sides){
      b(.769*s,0,.071,.186,1.856,.199,timber,0,hewn(1,3));
      b(0,.852*s,.071,1.685,.149,.203,timber,0,hewn(0,1));
      for(const t of sides){
        b(.751*s,.816*t,.147,.275,.258,.122,brass,0,ferrule());
        disc(.751*s,.816*t,.217,.088,.058,iron);
      }
      b(s*.574,-.31,-.191,.114,1.487,.142,iron,0,hewn(1,0,true,true),.212);
      b(s*.572,0,.116,.009,1.482,.007,0x9cbdcf);
    }
    for(const outline of siege)outline.forEach(([x,y],i)=>{
      const [u,v]=outline[(i+1)%outline.length];
      rod(x*.00227,y*.00227-.649,u*.00227,v*.00227-.649,.122,.012,0xffefbf);
    });
    for(let i=0;i<11;i++)b(.577,.637-i*.127,.121,i%5?.062:.152,.013,.008,0xa2d6ed);
    for(const h of [-.688,.722])b(0,h,.121,1.252,.011,.008,0xd7e5ea);
    b(0,-.968,.108,1.792,.136,.49,timber,0,hewn(0,7));
    for(const t of [-1,1])b(t*.617,-.88,.269,.122,.69,.122,0xe2ca9a,pi/2,UNIT.cyl);
    b(.48,-.458,.184,.071,.777,.061,brass,-.307,UNIT.box,0,finish.brass);
    move(n,-3.646,2.382,4.118,-.174,.135);
    tier(n,2);
  }

  function yard(lane       ){
    // Bed every course in a continuous dark mortar field. Top edges reach
    // their full width above ground so paving joints stay narrow.
    const n=a.vertexCount;
    for(let row=0;row<5;row++){
      let x=-4.354;
      const end=row<2?4.211:lane+2.981,v=3.971+row*1.217;
      b((x+end)/2,-.06,v,end-x,.144,1.231,0x463e42,0,UNIT.box,0,finish.plain);
      for(let i=0;x<end-.015;i++){
        const step=1.745+.374*Math.sin(4.22*i+row*2.45);
        const d=x+step+.698>end?end-x:step;
        b(x+d*.5,-.05,v,d-.009,.201,1.208,[0x737574,0x89847b,0x797e80,0x817f79][(row*3+i)%4],
          0,flagstone((row*3+i)%8),0,finish.stone);
        if((row*3+i)%7===2){
          // Two tapered mineral strokes on the common flat crown.
          const h=.0477,edge=x+d*.476;
          tri(a,[edge,h,v-.458],[edge+.022,h,v-.458],[edge-.113,h,v-.236],0x625c56);
          tri(a,[edge-.108,h,v-.254],[edge-.034,h,v-.117],[edge-.123,h,v-.239],0x625c56);
        }
        x+=d;
      }
    }
    tier(n,0);
    for(const [x,z] of [[-4.19,3.68],[3.946,3.801],[4.137,6.711],[10.014,6.645],[-3.832,5.313]]){
      kit.stone(x,.085,z,.37,.272,.302,5);
      if(x<0||x>9){
        // Folded leaflets follow a bowed stem outside the working surfaces.
        for(const t of sides)for(let k=1;k<6;k++){
          const f=k/6,u=x+.42*t*f,h=.098+.31*f*(2-f);
          const v=z+.19*f,w=.13*(1-f*.66);
          for(const side of sides){
            const tip   =[u+t*.104,h+.033,v+side*w];
            const root   =[u,h,v],next   =[u+.086*t,h+.056*(1-f),v+.032];
            tri(a,root,t===side?tip:next,t===side?next:tip,k%2?0x60833c:0x456637);
          }
        }
      }
      for(let j=0;j<4;j++){
        const w=.105+.052*j,t=(j%2?1:-1);
        b(x+t*w,.153,z+.076*j,.067,.369,.08,0x4e6639,t*-.941,UNIT.cone4,0,finish.leaf);
        if(j===3&&x<0)b(x+t*.367,.274,z+.226,.078,.109,.083,0x8761a8,0,UNIT.ico,0,finish.plain);
      }
      b(x-.076,.094,z,.414,.107,.339,0x4b5834,0,UNIT.ico,0,finish.leaf);
      for(let j=0;j<7;j++){
        const h=.183+.117*Math.cos(2*j);
        b(x+.067*(j-3),.074+h*.41,z+.13*Math.sin(j),.078,h,.085,j%2?0x698038:0x465632,(3-j)*.253,UNIT.cone4,0,finish.leaf);
      }
    }
  }
  // Crown and mask use the same half-silhouette as the camp standards.
  function stamp(x       ,h       ,z       ,size       ){
    const first=a.vertexCount;
    for(const t of sides){
      const pt=(u       ,v       )   =>[x+u*t*size,h,z+(v-.532)*size];
      for(const [u,v,j,k,l,m] of [[0,.469,.344,.469,0,.96],[.337,.243,.27,.558,.042,.49],
        [0,.104,.095,.237,0,.237],[0,.24,.189,.157,.122,.263],[0,.232,0,.267,.137,.261],
        [0,.295,.106,.295,.086,.331],[0,.295,0,.33,.086,.331],[.211,.547,.059,.599,.115,.646]]){
        const eye=v===.547;
        const p=pt(u,v),q=pt(j,k),r=pt(l,m);
        if(eye)p[1]=q[1]=r[1]=h+.001;
        const reverse=t*((j-u)*(m-v)-(k-v)*(l-u))>0;
        tri(a,p,reverse?r:q,reverse?q:r,eye?ink:0xbb8344);
      }
    }
    tier(first,1);
  }

  return {...kit,stamp,plinth,pier,foundryRoof:roof,drive,serviceHoist,plans,yard};
}
;return {forgeV3}})();const {industrialLantern}=(()=>{





const glass=new Color(2.034,.897,.189);
const {brass}=ironwildPalette;
const iron=0x343e41;
// An eight-sided folded frame around a square glass core. One stationary
// fixture in the caller's batch, including its post socket and retaining pins.
function industrialLantern(a       ,x       ,h       ,z       ,s=1){
  const {b,disc}=architectureKit(()=>a);
  const base=a.vertexCount;
  function section(y       ,w       ,cut       ){
    const d=w-cut;
    return [[w,d],[d,w],[-d,w],[-w,d],[-w,-d],[-d,-w],[d,-w],[w,-d]]
      .map(([u,v])   =>[x+u*s,h+y*s,z+v*s]);
  }
  const cast=(color       ,profile           )=>loft(a,profile.map(([y,w,c])=>section(y,w,c)),
    color,{capStart:true,capEnd:true});
  cast(iron,[[-.052,.174,.039],[.046,.227,.058],[.091,.283,.073],[.162,.283,.073],[.203,.231,.051]]);
  b(x,h+.415*s,z,.35*s,.46*s,.35*s,glass,0,UNIT.box,0,finish.plain);
  for(const t of [-1,1])for(const u of [-1,1]){
    b(x+.185*t*s,h+.406*s,z+.185*u*s,.071*s,.501*s,.071*s,iron,0,UNIT.box,0,finish.iron);
  }
  cast(iron,[[.61,.236,.06],[.665,.31,.07],[.721,.31,.07],[.814,.199,.06],[.838,.16,.051]]);
  if(a instanceof Architecture)a.tierSince(base,0);
  const trim=a.vertexCount;
  cast(brass,[[.708,.313,.071],[.742,.302,.071],[.768,.259,.063]]);
  cast(0x906135,[[.835,.137,.034],[.899,.123,.029],[.944,.056,.021]]);
  for(const t of [-1,1])disc(x+t*.145*s,h+.126*s,z+.284*s,.051*s,.039*s,brass);
  if(a instanceof Architecture)a.tierSince(trim,1);
}
;return {industrialLantern}})();const {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion}=(()=>{


/** Opt-in, linear-light finishes. Existing district materials never read this table. */
const ironwildBrushV1={
  timber:{tint:[.78,.846,.955],roughness:.79,grain:.78},
  masonry:{tint:[.97,1.03,1.12],roughness:.93,grain:0},
  slate:{tint:[.89,.925,.91],roughness:.66,grain:0},
  plaster:{tint:[1.025,.994,.909],roughness:.965,grain:0},
  brass:{tint:[.83,.785,.796],roughness:.46,grain:0},
  iron:{tint:[.89,.98,1.09],roughness:.59,grain:0},
  canvas:{tint:[.99,.977,.953],roughness:.98,grain:0},
  ao:{strength:.74,floor:.48,bounce:.08},
  contact:{strength:.82,radius:.29}
}         ;

                                                                         
                                    
                                           
                                                                                             
   
const falloff=(distance       ,radius       )=>{
  const t=Math.max(0,1-Math.abs(distance)/radius);
  return t*t*(3-2*t);
};
function occlusion(settings              ,cavity       ,contact       ,up       ){
  const {ao}=settings;
  return Math.max(ao.floor,1-ao.strength*cavity-settings.contact.strength*contact)+ao.bounce*Math.max(0,up);
}

/** Tint in construction space. Keep hard plane breaks and roll light across bevels. */
function finishRange(a       ,start       ,finish               ,settings              ){
  const {tint}=settings[finish];
  for(let i=start*3;i<a.pos.length;i+=3){
    const nx=a.nor[i],ny=a.nor[i+1],nz=a.nor[i+2];
    const sun=Math.max(0,.74*ny-.43*nx+.39*nz);
    const metal=finish==='brass'||finish==='iron';
    const gain=metal?.76+.59*sun+.17*Math.abs(nx*ny):.944+.15*sun;
    for(let k=0;k<3;k++)a.col[i+k]*=tint[k]*gain;
  }
}

// A single repeating value study. Long strokes part around two knots.
// Red-only mip levels keep the grain quiet on distant silhouettes.
function chestnutWashV1(){
  const w=256,h=128,data=new Uint8Array(w*h);
  const tau=Math.PI*2;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h;
    let line=v+.012*Math.sin(tau*(u+v))+.007*Math.sin(tau*(2*u-v));
    let wash=0;
    for(const [x,y,size] of [[.27,.34,1],[.774,.738,.73]]){
      const a=(u-x)*7/size,b=(v-y)*4/size,r=Math.hypot(a,b);
      line+=.084*b*falloff(r,1.23);
      wash+=.24*falloff(r-.39,.1)-.46*falloff(r-.295,.095)-.59*falloff(r,.176);
      const split=b+.032*Math.sin(17*a)+.055*a;
      wash-=.54*falloff(split,.04)*falloff(a-.48,.84);
    }
    const sweep=Math.sin(tau*(line*7+.057*Math.sin(tau*(3*u+v))));
    wash+=.125*sweep+.09*Math.sin(tau*(line*13+u))-.215*falloff(sweep+.82,.145);
    data[i+j*w]=Math.max(0,Math.min(255,Math.round(128+wash*133)));
  }
  const map=new T.DataTexture(data,w,h,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Average only coincident faces within a shallow crease. Never soften a
// square joint, a separate beam or the side return of a shingle.
function dressNormals(a       ,start       ,threshold=.925){
  const groups=new Map                 ();
  for(let i=start*3;i<a.pos.length;i+=3){
    const key=a.pos[i]+','+a.pos[i+1]+','+a.pos[i+2];
    let group=groups.get(key);
    if(!group)groups.set(key,group=[]);
    group.push(i);
  }
  const n=a.nor;
  for(const group of groups.values()){
    if(group.length<2)continue;
    const normals=group.map(i=>{
      let x=0,y=0,z=0;
      for(const j of group)if(n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]>threshold){
        x+=n[j];y+=n[j+1];z+=n[j+2];
      }
      const len=Math.hypot(x,y,z)||1;
      return [x/len,y/len,z/len];
    });
    group.forEach((i,k)=>{[n[i],n[i+1],n[i+2]]=normals[k]});
  }
}
;return {chestnutWashV1,dressNormals,falloff,finishRange,ironwildBrushV1,occlusion}})();const {FoundryHall,foundryWash}=(()=>{




const brush              ={
  ...ironwildBrushV1,
  timber:{...ironwildBrushV1.timber,tint:[.88,.81,.79]},
  slate:{...ironwildBrushV1.slate,tint:[.79,.99,1.13]},
  masonry:{...ironwildBrushV1.masonry,tint:[1.03,1.02,1.06]},
  plaster:{...ironwildBrushV1.plaster,tint:[1.06,1.04,.98]},
  brass:{...ironwildBrushV1.brass,tint:[1.03,.95,.84]},
};
const finishes                              ={
  [finish.timber]:'timber',[finish.planks]:'timber',[finish.end]:'timber',
  [finish.stone]:'masonry',[finish.slate]:'slate',[finish.roof]:'slate',
  [finish.brass]:'brass',[finish.copper]:'brass',[finish.iron]:'iron',
  [finish.steel]:'iron',[finish.cloth]:'canvas',[finish.plaster]:'plaster'
};

class FoundryHall extends Architecture {
           part(...args                                 ){
    const start=this.vertexCount,material=finishes[args[10]];
    super.part(...args);
    if(!material)return;
    const paint=args[7];
    if(typeof paint!=='number'&&paint.r>1.2)return;
    if(material==='slate'||material==='timber'&&Math.max(args[4],args[5],args[6])>2)
      dressNormals(this,start,.966);
    finishRange(this,start,material,brush);

  }


  // Keep the original forge bevels, vent glow and roof lip ramp.
  shadeBay(lane       ){
    this.occlude('foundry');
    for(let k=0;k<this.pos.length;k+=3){
      if(this.col[k]>1.2)continue;
      const u=this.pos[k],x=Math.abs(u),y=this.pos[k+1],z=this.pos[k+2],up=this.nor[k+1];
      const pier=falloff(x-3.62,1.08)*falloff(Math.abs(z)-3.28,1.17);
      const beam=falloff(x-3.62,.89)*falloff(y-7.78,.44);
      const fascia=falloff(z-4.92,.82)*falloff(y-8.92,.41)*falloff(x,3.44);
      const desk=falloff(u+2.23,1.27)*falloff(z-4,.87);
      const track=Math.abs(u-lane);
      const post=falloff(track-2.79,.54)*falloff(Math.abs(z)-6.219,.64);
      const rim=falloff(Math.hypot(u,z)-2.37,.21)*falloff(y-.21,.17);
      const contact=.32*rim+.36*desk*falloff(y-.91,.17)+
        .35*post*falloff(y-.83,.26)+.34*pier*falloff(y-1.16,.23);
      const cavity=.34*beam+.33*fascia+.28*pier*falloff(y-5.91,.31)+
        .27*falloff(track-2.79,.39)*falloff(y-.55,.21)*falloff(z,8.1);
      const shade=occlusion(brush,cavity,contact,up);
      const light=.39*desk*falloff(y-1.28,.79)+.31*post*falloff(y-2.12,.84)+
        .28*falloff(x,2.63)*falloff(z+2.23,1.41)*falloff(y-1.24,1.36);
      this.col[k]*=shade*(1+light);
      this.col[k+1]*=shade*(1+.68*light);
      this.col[k+2]*=shade*(1+.33*light);
    }
  }
}

function foundryWash(mesh       ,origin                    ,floor       ,trackX       ){
  const geo=mesh.geometry,pos=geo.getAttribute('position'),bounce=geo.getAttribute('workshopLight');
  for(let i=0;i<pos.count;i++){
    const x=Math.abs(pos.getX(i)-origin.x),z=pos.getZ(i)-origin.z,y=pos.getY(i)-floor;
    const track=Math.abs(pos.getX(i)-trackX);
    const lantern=falloff(track-2.79,1.36)*falloff(Math.abs(z)-6.219,1.51)*falloff(y-2.424,1.89);
    const bay=falloff(x-2.78,1.89)*falloff(z-2.93,2.12)*falloff(y-5.38,2.16);
    const vent=falloff(x,2.83)*falloff(z+2.24,1.92)*falloff(y-1.27,1.54);
    bounce.setX(i,bounce.getX(i)+.35*lantern+.37*bay+.36*vent);
  }
  if(typeof document==='undefined')return;
  const shared=mesh.material                              ;
  const mat=shared.clone(),wash=chestnutWashV1();
  const coord=uv(),wood=smoothstep(.48,.52,coord.x).oneMinus().mul(smoothstep(.48,.52,coord.y));
  const knots=texture(wash,coord.mul(vec2(2,2))).r.sub(.5).mul(wood).mul(brush.timber.grain);
  mat.colorNode=(shared.colorNode                  ).mul(knots.add(1));
  mat.roughnessNode=mix(shared.roughnessNode                   ,brush.timber.roughness,wood.mul(.68));
  mat.name='Mech Foundry - chestnut wash';
  mesh.material=mat;
  mesh.geometry.addEventListener('dispose',()=>{wash.dispose();mat.dispose()});
}
;return {FoundryHall,foundryWash}})();
















// Keep the west footpath to the river and the driving course at x=47 clear.
const BAY = { x:36.2, z:-24.5, floor:.34, rail:8.13 };
const TRACK = { x:43.35, z:BAY.z, floor:.16, travel:3.2 };
const {oak,heart,iron,ink,steel,brass,gold,red}=ironwildPalette;
const sides=[-1,1],pi=Math.PI;
const amber=new T.Color(2.1,.67,.092);

function foundry(w         ,sign         ){
  const {x,z}=BAY,f=w.frame(x,z,0),y=f.y0,g=w.frame(TRACK.x,TRACK.z,0),lane=TRACK.x-x;
  const a=w.miniature?w.acc(x,z):new FoundryHall(false,true),start=a.vertexCount;
  const kit=forgeV3(a),{b,disc,rod,stone,gear,race}=kit;
  w.paths.push([39.5,-24,7.2,8]);
  // Original proxies and sign anchors remain independent of the castings.
  w.col.addBox(x,z,3.6,3.12,0,y,y+7.65,MAT_METAL);
  f.box(0,0,-3.33,7.61,8.63,.3,heart,true,MAT_WOOD);
  f.cyl(-2.52,0,-3.88,.57,10.68,iron,true);
  w.world.smokers.push({x:x-2.52,y:y+10.74,z:z-3.88,kind:'chimney'});
  for(const s of sides)for(const v of [-3.25,3.06])f.box(s*3.62,0,v,.41,8.93,.51,heart,true,MAT_WOOD);
  f.box(-2.23,.01,4,1.44,.92,.64,heart,true,MAT_WOOD);
  w.col.addBox(TRACK.x,TRACK.z,2.94,6.34,0,y,y+5.79,MAT_METAL);
  // Request the existing lettering atlas without its generic rectangular panel.
  sign(f,site('mechs').name,0,8.346,5.116,4.758,'foundry');
  sign(f,'Assembly',0,.535,3.4,1.84);
  sign(g,'Stride trials',0,.56,6.41,2.62);

  // Continuous cores support the shorter detail ranges.
  b(0,-.147,0,7.6,.344,6.66,0x544e54,0,UNIT.box,0,finish.stone);
  b(0,.128,0,5.74,.241,5.74,ink,0,UNIT.cyl16,0,finish.iron);
  b(lane,-.107,0,5.9,.361,12.8,ink);
  b(0,4.34,-3.14,7.45,8.62,.14,0x654036);
  b(0,8.338,3.352,8.77,1.217,1.287,heart,0,hewn(0,5));
  b(0,8.346,4.336,5.98,1.524,1.123,0x542c22,0,hewn(0,6));
  b(0,8.346,4.992,5.247,1.213,.39,0x321f23,0,ferrule(),0,finish.planks);
  b(0,8.171,0,7.89,.646,.578,iron,0,hewn(0,0,true));
  b(0,8.676,0,8.972,.384,8.62,heart);
  kit.foundryRoof(false);
  for(const s of sides){
    const u=3.62*s;
    for(const v of [-3.25,3.297]){
      kit.pier(u,v);
      kit.plinth(u,v,s+(v>0?5:2));
      rod(u,5.963,u*.388,8.292,v,.659,0x71392b);
    }
    b(u,8.288,0,1.128,.973,9.244,heart,0,hewn(2,7));
    b(u,.4,0,.45,.81,6.24,iron);
    b(lane+2.79*s,.079,0,.326,.53,12.8,iron,0,hewn(2,0,true));
    b(lane+2.79*s,.678,0,.212,.248,12.62,iron,0,hewn(2,0,true));
    // Keep the separately batched lanterns supported at skyline range.
    for(const t of sides){
      b(lane+s*2.79,.403,t*6.219,.31,.86,.343,heart,0,hewn(1,0,true,true));
      b(lane+s*2.79,1.548,t*6.219,.309,1.524,.377,iron,0,hewn(1,2));
    }
  }
  const skyline=a.vertexCount-start;
  if(a instanceof Architecture)a.tierSince(start,0);

  // Apron blocks, layered slew bearing and replaceable radial shoes.
  for(let i=-3;i<=3;i++)stone(i*1.07,-.129,3.14,1.065,.387,.46,i+9);
  race(2.37,2.869,16,.125,.198,[0x32303a,iron],0);
  race(2.416,2.87,16,.221,.178,[0x373442,0x494653],0);
  race(2.204,2.378,32,.265,.096,[0x95623c,0x563e31],1);
  race(.636,2.177,12,.283,.114,[0x4d4d58,0x595465,0x564f5c],0);
  b(0,.294,0,1.226,.092,1.226,iron,0,UNIT.cyl16,0,finish.steel,0);
  for(let i=0;i<16;i++){
    const k=a.vertexCount;
    if(i%2===0){
      b(0,.215,2.564,.419,.25,.583,iron,0,ferrule(),0,finish.iron,1);
      b(0,.336,2.066,.095,.008,.184,gold);
      b(0,.142,2.807,.354,.226,.117,iron,0,ferrule());
    }
    for(const t of sides)b(t*.297,.32,2.614,.141,.04,.141,0x99805d,0,UNIT.cyl6,0,finish.brass,2);
    transformSince(a,k,new T.Matrix4().makeRotationY(i*pi/8));
  }
  kit.stamp(0,.341,0,1.07);
  kit.stamp(lane,.164,5.504,1.086);
  kit.foundryRoof(true);

  // Spandrels, rail stops, roof courses and folded camp standards.
  for(const h of [8.4,9,10.35,10.62])b(-2.52,h,-3.88,1.33,.18,1.33,brass,0,UNIT.cyl);
  for(const s of sides){
    const u=s*3.62;
    for(const v of [-3.25,3.297]){
      for(const h of [1.45,3.16,6.22,8.159]){
        b(u,h,v,1.262,.631,1.328,iron,0,hewn(1,0,true));
        b(u,h-.217,v,1.284,.071,1.337,0x806344,0,UNIT.box,0,finish.brass);
        for(const t of sides)disc(u+t*.309,h+.041,v+.679,.194,.112,brass);
      }
      b(u*.682,7.147,v+.299,2.949,.331,.165,iron,s*-.81,hewn(0,0,true));
    }
    b(s*3.709,8.38,4.12,1.225,1.002,1.133,0x62372a,0,hewn(2,5));
    b(s*3.709,8.38,4.698,1.022,.866,.204,iron,0,ferrule());
    for(const t of sides)disc(s*3.709+t*.253,8.38,4.82,.216,.151,brass);
    b(s*2.588,8.346,5.042,.366,1.448,.354,iron,0,ferrule());
    for(const h of [7.818,8.874]){
      b(s*2.555,h,5.207,.419,.382,.179,brass,0,ferrule());
      disc(s*2.555,h,5.318,.157,.097,ink);
    }
    b(0,8.346+s*.529,5.13,5.016,.095,.138,brass,0,hewn(0,0,true,true));
    b(u,1.28,0,.25,.29,6.21,oak);
    for(let i=-3;i<=3;i++)b(u,.93,i*.914,.29,.66,.21,iron);
    pennon(a,kit,u,6.481,4.136,1.507);
    f.hang?.(u*.771,7.114,2.933,1.73);
    f.hang?.(u*.814,5.44,-2,1.28);
    b(s*3.26,8.16,0,.32,.53,.83,brass,0,ferrule());
    b(s*2.32,.68,3.34,2.58,.16,.16,oak);
    b(s*2.32,.252,3.34,2.58,.13,.13,heart);
    b(s*1.03,.425,3.34,.211,.85,.213,iron,0,tenon());
    b(s*1.03,.811,3.34,.237,.091,.24,brass);
  }
  disc(0,9.669,4.963,1.876,.587,ink);
  gear(0,9.669,5.221,.843,12);
  turned(a,'z',0,9.669,5.446,[[-.171,.284],[-.047,.296],[.008,.241],[.039,.166],[.139,.132]],8,0x95653a);
  b(0,BAY.rail,0,7.91,.098,.611,brass);
  kit.drive();
  kit.serviceHoist();

  // Treadle chest and angled instrument bank.
  const desk=-2.23;
  b(desk,.55,4,1.59,1.02,.76,oak,0,tenon());
  b(desk,1.046,4,1.813,.231,.926,iron,0,ferrule());
  for(const s of sides){
    b(desk+s*.702,.53,4,.214,1.097,.864,iron,0,ferrule());
    for(const h of [.18,.88])disc(desk+s*.702,h,4.426,.088,.06,gold);
  }
  for(const h of [.33,.712]){
    b(desk,h,4.39,1.12,.35,.091,heart);
    b(desk,h,4.454,.41,.062,.083,brass);
  }
  b(desk+.13,1.373,3.759,1.298,.558,.361,iron,0,ferrule(),-.21);
  for(let j=-1;j<=1;j++){
    const u=desk+.13+.389*j;
    disc(u,1.412,3.928,.332,.122,brass);
    disc(u,1.412,3.998,.253,.04,0xffda92);
    rod(u,1.411,u+.066*j,1.493,4.023,.029,ink);
    b(u,1.171,4.204,.207,.081,.406,ink);
    b(u,1.26,4.216,.051,.251,.053,steel,0,UNIT.cyl,.42*j);
    b(u,1.395,4.216+.052*j,.116,.139,.114,j?red:gold,0,tenon(),.42*j);
    b(u+.135,1.154,4.31,.065,.06,.065,amber,0,UNIT.ico);
  }
  b(desk+.12,1.149,4.132,1.342,.067,.519,0x342833,0,ferrule(),0,finish.iron);
  for(const t of sides){
    const u=desk+.128+t*.584;
    b(u,1.213,4.184,.143,.104,.143,brass,0,UNIT.cyl);
    b(u,1.284,4.184,.108,.073,.108,steel,0,UNIT.cyl6);
  }
  industrialLantern(a,-2.869,1.141,3.978,.636);

  // Pin the service drawing to the left pier. Stock stays inside the
  // existing blocked footprint, clear of the operator and the western path.
  const details=a.vertexCount;
  kit.plans();
  furnishings(a,kit).crate(-3.24,.12,2.233);
  turned(a,'z',-3.239,1.049,2.207,[[-.43,.14],[-.357,.19],[-.27,.107],[.29,.107],[.363,.17],[.427,.14]],8,steel);
  for(const v of [1.96,2.427])b(-3.24,.972,v,.52,.14,.102,brass);
  if(a instanceof Architecture)a.tierSince(details,2);
  kit.yard(lane);
  b(lane,.049,6.772,3.544,.104,.869,iron,0,ferrule(),.136);
  for(const t of sides){
    b(lane,.061-.051*t,6.772+t*.383,3.644,.094,.14,brass,0,hewn(0,0,true,true),.163);
    b(lane+1.54*t,.101,6.772,.129,.013,.751,brass,0,UNIT.box,.136);
  }

  // Thirteen pressure plates. Leave the live light strips above their sockets.
  for(let i=-6;i<=6;i++){
    const v=i*.96;
    b(lane,.102,v,2.482,.116,.923,i%2?0x414849:0x4a5157,0,UNIT.box,0,finish.steel,1);
    b(lane,.088,v,5.38,.136,.94,i%2?0x414849:0x4a5157,0,hewn(1,0,true,true),0,finish.steel,0);
    for(const s of sides){
      b(lane+s*1.8,.16,v,.55,.016,.08,0xb4a379,0,UNIT.box,0,finish.brass,1);
      b(lane+s*2.25,.164,v,.246,.017,.581,ink,0,UNIT.box,0,finish.iron,1);
      for(const t of sides)b(lane+s*2.521,.164,v+t*.321,.092,.023,.092,steel,0,UNIT.cyl6);
    }
  }
  for(const s of sides){
    b(lane+s*1.29,.164,0,.075,.018,12.39,gold,0,UNIT.box,0,finish.brass,0);
    b(lane,.57,s*6.26,5.55,.213,.187,iron);
    b(lane,.135,s*6.312,5.61,.095,.174,brass,0,UNIT.box,0,finish.brass,1);
    const u=2.79*s;
    for(let j=-3;j<=3;j++){
      const v=j*2.073,corner=Math.abs(j)===3;
      if(!corner)b(lane+u,.403,v,.31,.86,.343,heart,0,hewn(1,0,true,true),0,finish.timber,0);
      for(const h of [.226,.743])b(lane+u,h,v,.32,.191,.394,corner?brass:iron,0,hewn(1,0,true,true));
      if(!corner)continue;
      b(lane+u-s*.21,2.15,v,.762,.157,.181,oak);
      b(lane+u,1.006,v,.321,.459,.401,iron,0,hewn(1,0,true));
      b(lane+u,1.196,v,.334,.091,.418,brass);
      disc(lane+u,1.008,v+.213,.136,.097,steel);
      turned(a,'y',lane+u-s*.432,1.56,v,[[0,.228],[.08,.236],[.21,.15],[.39,.083],[.59,.073]],10,brass);
      b(lane+u,2.26,v,.418,.179,.423,brass,0,ferrule());
      b(lane+u,2.369,v,.514,.146,.529,iron,0,hewn(1,0,true));
      industrialLantern(a,lane+u,2.424,v);
    }
  }
  if(a instanceof FoundryHall)a.shadeBay(lane);
  transformSince(a,start,new T.Matrix4().makeTranslation(x,y,z));
  if(a instanceof Architecture){
    const mesh=a.mesh();
    foundryWash(mesh,BAY,y,TRACK.x);
    mesh.name='Ironwild Foundry';
    // Like the Motor Pool, write the opaque bay depth ahead of the town
    // behind it. Keep the existing detail ranges and shadow pass.
    mesh.renderOrder=-1;
    mesh.geometry.userData.skyline=skyline;
    // Account for the longer apron bounding box. Preserve the medium tier
    // at the same low-quality approach as the previous footprint.
    mesh.geometry.userData.lowDetailScale=.23;
    // The shadow pass uses the same buffer up to the structural tier.
    // Restore the camera's range even when a distant skyline is active.
    const geometry=mesh.geometry;
    let visibleCount=0;
    mesh.onBeforeShadow=()=>{
      visibleCount=geometry.drawRange.count;
      geometry.setDrawRange(0,Math.min(visibleCount,geometry.userData.ranges[0]));
    };
    mesh.onAfterShadow=()=>geometry.setDrawRange(0,visibleCount);
    w.world.scenery.add(mesh);
    if('districts' in w.world&&Array.isArray(w.world.districts))w.world.districts.push(mesh.geometry);
  }
}
;return foundry})();