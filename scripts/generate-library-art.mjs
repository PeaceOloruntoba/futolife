import { writeFileSync } from "node:fs";

let seed = 71;
const random = () => ((seed = seed * 16807 % 2147483647) - 1) / 2147483646;
const colors = ["#a84e31", "#b97842", "#754234", "#b99a63", "#54705b", "#754b38"];
const pick = () => colors[Math.floor(random() * colors.length)];
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
function student(x, y, scale, shirt) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-24 32Q-22 4 0 1Q24 4 29 34Z" fill="${shirt}" stroke="#3d2922" stroke-width="2"/>
    <path d="M-9 3L0 15 10 3" fill="#c58a53"/>
    <ellipse cy="-12" rx="14" ry="19" fill="#925538"/>
    <path d="M-14 -12Q-22 -35 1 -35Q20 -34 15 -14L8 -23 -7 -21Z" fill="#30221d"/>
    <path d="M-18 15L-30 35 -4 39M18 15L30 34 9 39" fill="none" stroke="#925538" stroke-width="8" stroke-linecap="round"/>
  </g>`;
}
function palm(x, y, scale) {
  let leaves = "";
  for (let i=0;i<10;i++) {
    const angle=i*36;
    leaves += `<path d="M0 0Q24 -28 57 -5Q29 -13 0 4Z" transform="rotate(${angle})" fill="${i%2 ? "#577f36" : "#78923a"}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-7 105Q5 48 0 0L8 0Q13 53 2 105Z" fill="#805333"/>${leaves}</g>`;
}
const inside = [
  '<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#704128"/><stop offset="1" stop-color="#291c17"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffbe51" stop-opacity=".7"/><stop offset="1" stop-color="#ff9c23" stop-opacity="0"/></radialGradient></defs>',
  rect(0, 0, 1200, 650, "url(#wall)"),
];
for (let shelf = 0; shelf < 8; shelf++) {
  const x = shelf * 155;
  inside.push(rect(x, 28, 151, 365, "#422719"));
  for (let row = 0; row < 5; row++) {
    const y = 38 + row * 70;
    let cursor = x + 6;
    while (cursor < x + 140) {
      const width = 7 + Math.floor(random() * 9);
      const height = 34 + Math.floor(random() * 24);
      inside.push(rect(cursor, y + 60 - height, width - 2, height, pick()));
      inside.push(rect(cursor + 1, y + 63 - height, width - 4, 2, "#d39b57"));
      cursor += width;
    }
    inside.push(rect(x, y + 60, 151, 8, "#8f512c"));
  }
  inside.push(rect(x, 26, 6, 370, "#986039"));
}
inside.push(rect(0, 396, 1200, 254, "#51301e"));
for (let i = 0; i < 12; i++) {
  const y = 395 + i * 24;
  inside.push(rect(0, y, 1200, 2, "#744328"));
}
for (let row = 0; row < 3; row++) {
  const y = 360 + row * 100;
  for (let col = 0; col < 6; col++) {
    const x = col * 225 - 60 + (row % 2) * 70;
    const scale = .65 + row * .2;
    inside.push(`<g transform="translate(${x} ${y}) scale(${scale})">
      <path d="M-30 12L190 12 212 32 -48 32Z" fill="#8e4b26" stroke="#301b13" stroke-width="3"/>
      <path d="M-48 32H212V42H-48Z" fill="#50291a"/>
      <ellipse cx="70" cy="8" rx="100" ry="46" fill="url(#glow)"/>
      <path d="M70 15V-28M48 16H92" stroke="#c58838" stroke-width="5"/>
      <path d="M39 -26Q70 -57 101 -26L107 -17H33Z" fill="#337d49" stroke="#24482c" stroke-width="3"/>
      <path d="M-14 7L15 0 36 8 7 15Z" fill="#d4a56d"/>
    </g>`);
    inside.push(student(x + 28*scale, y - 9*scale, scale*.8, ["#506754","#b06336","#6e5843","#795d39"][(row+col)%4]));
  }
}
writeFileSync("public/images/library-study.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 650" preserveAspectRatio="xMidYMid slice">${inside.join("")}</svg>`);

const facade = ['<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7596ac"/><stop offset="1" stop-color="#f8aa68"/></linearGradient></defs>', rect(0,0,1200,650,"url(#sky)"), rect(0,440,1200,210,"#b87846")];
facade.push(rect(140,168,920,300,"#b95730"), rect(180,185,840,262,"#d97c38"), rect(125,155,950,20,"#743e2c"));
for (let x = 190; x < 1020; x += 62) {
  facade.push(rect(x,204,43,210,"#4d554d"), rect(x+4,210,35,7,"#a9875a"));
  for (let y=235;y<410;y+=29) facade.push(rect(x,y,43,5,"#9d542e"));
}
facade.push(rect(460,128,280,340,"#d58a43"),rect(487,159,226,280,"#613c2a"));
for (let x=500;x<710;x+=48) facade.push(rect(x,174,24,255,"#ce8648"));
for (let i=0;i<5;i++) facade.push(rect(400-i*22,460+i*13,400+i*44,10,"#b0784c"));
for (let i=0;i<100;i++) {
  const x=random()*1200, y=485+random()*165, r=5+random()*16;
  facade.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${random()>.5?"#67803c":"#899442"}"/>`);
}
for (const [x,y,s] of [[65,310,1.5],[1090,275,1.8],[1160,365,1],[95,430,1]]) facade.push(palm(x,y,s));
for (let i=0;i<18;i++) facade.push(student(40+random()*1120, 480+random()*135, .32+random()*.38, ["#a75230","#447069","#d39948"][i%3]));
writeFileSync("public/images/library-campus.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 650" preserveAspectRatio="xMidYMid slice">${facade.join("")}</svg>`);
