import { writeFileSync } from 'node:fs';

// Deterministic, illustrative campus artwork. Coordinates are not geographic.
let seed = 34;
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
const pick = (colors) => colors[Math.floor(random() * colors.length)];
const project = (x, y, z = 0) => [600 + (x - y) * 0.82, 95 + (x + y) * 0.51 - z];
const points = (vertices) => vertices.map(([x, y, z]) => project(x, y, z).map(Math.round).join(',')).join(' ');
const polygon = (vertices, fill, stroke = 'none') => `<polygon points="${points(vertices)}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`;
const ground = (x, y, w, d, color) => polygon([[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]], color);
const parts = [];
function tree(x, y) {
  const [cx, cy] = project(x, y);
  const r = 5 + random() * 7;
  const green = pick(['#567e32','#718d36','#839d38','#426d35','#a2a641','#618b36']);
  return `<ellipse cx="${cx}" cy="${cy}" rx="${r*1.1}" ry="${r*.42}" fill="#53632a" opacity=".45"/><path d="M${cx} ${cy}v-${r}" stroke="#785131" stroke-width="3"/><circle cx="${cx}" cy="${cy-r}" r="${r}" fill="${green}"/><circle cx="${cx-r*.48}" cy="${cy-r*1.3}" r="${r*.55}" fill="#b0b84d" opacity=".52"/><circle cx="${cx+r*.48}" cy="${cy-r*.85}" r="${r*.5}" fill="#395f2d" opacity=".6"/>`;
}
function building(x, y, w, d, h, roof) {
  const wall = pick(['#dc9152','#e4a65d','#ce7748','#e6b36e']);
  let s = ground(x-5,y-5,w+10,d+10,'#c6a16a');
  s += polygon([[x,y,0],[x+w,y,0],[x+w,y,h],[x,y,h]], wall, '#9a613d');
  s += polygon([[x+w,y,0],[x+w,y+d,0],[x+w,y+d,h],[x+w,y,h]], '#a96943', '#895035');
  for (let i=7;i<w-4;i+=10) for (let level=8;level<h-3;level+=10) {
    s += polygon([[x+i,y-.1,level],[x+i+5,y-.1,level],[x+i+5,y-.1,level+5],[x+i,y-.1,level+5]], '#446660');
  }
  s += polygon([[x-2,y-2,h],[x+w+2,y-2,h],[x+w+2,y+d+2,h],[x-2,y+d+2,h]], roof, '#865b3d');
  s += polygon([[x-2,y-2,h],[x+w+2,y-2,h],[x+w*.78,y+d*.5,h+7],[x+w*.22,y+d*.5,h+7]], roof);
  return s;
}
parts.push('<rect width="1200" height="850" fill="#b2ac59"/>');
parts.push(ground(-100,-100,900,900,'#87934b'));
for (let i=0;i<=5;i++) {
  const n=i*130;
  parts.push(ground(n-9,-35,18,720,'#aa7448'),ground(-35,n-9,720,18,'#aa7448'));
  parts.push(ground(n-6,-35,12,720,'#d49a55'),ground(-35,n-6,720,12,'#d49a55'));
}
const objects = [];
for (let row=0;row<5;row++) for (let col=0;col<5;col++) {
  const x=col*130+19, y=row*130+19;
  parts.push(ground(x,y,92,92,pick(['#82934b','#909d4d','#9a9d4b'])));
  if (row===3 && col===1) {
    parts.push(ground(x+5,y+7,80,72,'#bc7549'),ground(x+11,y+13,68,60,'#709747'));
  } else {
    objects.push({depth:x+y+55, svg:building(x+19,y+19,48+random()*17,29+random()*12,23+random()*24,pick(['#477f78','#b7653e','#ce7b42','#557e70']))});
  }
  for (let i=0;i<12;i++) {
    const tx=x+random()*94, ty=y+random()*94;
    if (tx>x+15 && tx<x+86 && ty>y+15 && ty<y+66) continue;
    objects.push({depth:tx+ty,svg:tree(tx,ty)});
  }
}
for (let i=0;i<250;i++) {
  const x=random()*780-65, y=random()*780-65;
  if (x>0 && x<650 && y>0 && y<650) continue;
  objects.push({depth:x+y,svg:tree(x,y)});
}
objects.sort((a,b)=>a.depth-b.depth);
parts.push(...objects.map(o=>o.svg));
writeFileSync('public/images/campus-map.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" preserveAspectRatio="none">${parts.join('')}</svg>`);
