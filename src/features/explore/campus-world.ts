import * as THREE from "three";

export type Barrier = { x: number; z: number; halfX: number; halfZ: number };

type Shape = { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string; rotation?: number };

const colors = {
  wall: "#e7a04a", trim: "#f5cb83", glass: "#267888", roof: "#366b68",
  road: "#875c4c", paving: "#c9936a", grass: "#829243", trunk: "#795333",
};

// Static scenery is batched into a few instanced meshes to keep draw calls low.
export function createCampus(scene: THREE.Scene): Barrier[] {
  const boxes: Shape[] = [];
  const trunks: Shape[] = [];
  const leaves: Shape[] = [];
  const heads: Shape[] = [];
  const canopies: Shape[] = [];
  const barriers: Barrier[] = [];
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: string, rotation = 0) =>
    boxes.push({ x, y, z, sx, sy, sz, color, rotation });

  box(0, -0.35, 0, 420, 0.6, 420, colors.grass);
  box(0, 0, 0, 16, 0.08, 370, colors.road);
  for (const z of [-65, 40]) box(0, 0.01, z, 310, 0.08, 11, colors.road);
  for (const side of [-1, 1]) {
    box(side * 9.6, 0.08, 0, 3.2, 0.16, 370, colors.paving);
    box(side * 11.3, 0.18, 0, 0.35, 0.32, 370, colors.trim);
    for (let z = -180; z < 180; z += 7) {
      box(side * 11.3, 0.35, z, 0.38, 0.08, 3.5, "#6b554b");
    }
  }
  for (let z = -180; z < 180; z += 9) box(0, 0.06, z, 0.22, 0.025, 4, "#eac697");

  function building(x: number, z: number, width: number, depth: number, height: number, accent: string) {
    box(x + 1.1, 0.01, z + 1.1, width + 3, 0.03, depth + 3, "#777b40");
    box(x, height / 2, z, width, height, depth, colors.wall);
    box(x, height + 0.2, z, width + 1, 0.6, depth + 1, colors.roof);
    box(x, 0.45, z, width + 0.5, 0.9, depth + 0.5, "#aa6943");
    for (let floor = 1; floor < height / 3.5; floor++) {
      const y = floor * 3.5;
      box(x, y - 1.2, z, width + 0.2, 0.25, depth + 0.2, colors.trim);
      for (let dx = -width / 2 + 2; dx < width / 2 - 1; dx += 3.2) {
        for (const face of [-1, 1]) {
          box(x + dx, y, z + face * (depth / 2 + 0.035), 2.05, 1.8, 0.09, accent);
          box(x + dx, y, z + face * (depth / 2 + 0.09), 0.12, 1.8, 0.08, colors.trim);
        }
      }
      for (let dz = -depth / 2 + 2; dz < depth / 2 - 1; dz += 3.2) {
        for (const face of [-1, 1]) box(x + face * (width / 2 + 0.035), y, z + dz, 0.09, 1.8, 2.05, accent);
      }
    }
    barriers.push({ x, z, halfX: width / 2 + 0.5, halfZ: depth / 2 + 0.5 });
  }

  // Senate building and the academic blocks along the central avenue.
  building(0, -151, 62, 22, 20, colors.glass);
  box(0, 15, -138, 12, 30, 3, colors.trim);
  box(0, 16, -136.3, 6.5, 19, 0.3, colors.glass);
  box(0, 30, -138, 13, 1, 4, colors.roof);
  for (const side of [-1, 1]) {
    for (const z of [-112, -35, 67, 132]) {
      building(side * (z === 67 ? 48 : 43), z, 22, z === 67 ? 32 : 25, z === -35 ? 19 : 13, colors.glass);
      box(side * 26, 0.08, z, 14, 0.12, 3, colors.paving);
    }
  }
  // Entrance columns and canopy.
  for (const x of [-12, 12]) {
    box(x, 5, 164, 3, 10, 4, colors.wall);
    box(x, 10.2, 164, 3.8, 0.6, 4.8, colors.trim);
    barriers.push({ x, z: 164, halfX: 1.8, halfZ: 2.3 });
  }
  box(0, 10, 164, 26, 1.2, 4, colors.trim);
  // An arch and small market stalls give the avenue a recognizable scale.
  for (const x of [-12.5, 12.5]) {
    box(x, 4.8, 24, 2.2, 9.6, 3, colors.wall);
    box(x, 9.7, 24, 3, 0.6, 3.6, colors.trim);
    barriers.push({ x, z: 24, halfX: 1.3, halfZ: 1.7 });
  }
  box(0, 9.1, 24, 26, 1.5, 2.5, colors.wall);
  box(0, 10, 24, 27, 0.4, 3, colors.roof);

  let seed = 351;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function tree(x: number, z: number, palm: boolean) {
    const height = palm ? 6 + random() * 3 : 3.5 + random() * 2;
    trunks.push({ x, y: height / 2, z, sx: palm ? 0.32 : 0.45, sy: height, sz: palm ? 0.32 : 0.45, color: colors.trunk });
    if (palm) {
      for (let i = 0; i < 7; i++) {
        const angle = i * Math.PI * 2 / 7;
        leaves.push({ x: x + Math.cos(angle) * 1.4, y: height, z: z + Math.sin(angle) * 1.4,
          sx: 2.3, sy: 0.42, sz: 0.7, color: "#65853c", rotation: -angle });
      }
    } else {
      for (let i = 0; i < 3; i++) leaves.push({ x: x + (random() - 0.5) * 2, y: height + random(), z: z + (random() - 0.5) * 2,
        sx: 2 + random(), sy: 1.7 + random(), sz: 2 + random(), color: i === 0 ? "#698a3c" : "#849c47" });
    }
  }
  for (const side of [-1, 1]) {
    for (let z = -137; z < 158; z += 12) {
      if (Math.abs(z + 65) < 9 || Math.abs(z - 40) < 9) continue;
      tree(side * (15 + random() * 2), z, true);
    }
    for (let z = -140; z < 150; z += 13) {
      tree(side * (73 + random() * 15), z, random() > 0.5);
    }
    for (let z = -140; z < 150; z += 18) {
      const x = side * 10.5;
      box(x, 2.6, z, 0.16, 5.2, 0.16, "#42534a");
      box(x - side * 0.55, 5.15, z, 1.3, 0.18, 0.5, "#f3c878");
    }
    for (const z of [95, 3, -91]) {
      const x = side * 12.8;
      box(x, 0.85, z, 1.4, 1.3, 2.3, "#9c6140");
      box(x, 1.55, z, 1.7, 0.2, 2.6, "#d59b53");
      box(x, 2.1, z, 0.1, 3.8, 0.1, "#604734");
      canopies.push({ x, y: 3.9, z, sx: 2, sy: 0.7, sz: 2, color: side > 0 ? "#d76a42" : "#eab94d" });
    }
    for (let z = -125; z < 145; z += 14) {
      const x = side * (9 + random() * 1.3);
      const outfit = ["#df8540", "#377e79", "#e1b558", "#9a554a"][Math.floor(random() * 4)];
      heads.push({ x, y: 1.65, z, sx: 0.19, sy: 0.23, sz: 0.19, color: "#75452f" });
      box(x, 1.14, z, 0.46, 0.64, 0.28, outfit);
      box(x - 0.12, 0.5, z, 0.17, 0.7, 0.2, "#48503b");
      box(x + 0.12, 0.5, z, 0.17, 0.7, 0.2, "#48503b");
    }
  }

  function batch(shapes: Shape[], geometry: THREE.BufferGeometry) {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ flatShading: true }), shapes.length);
    const dummy = new THREE.Object3D();
    shapes.forEach((shape, index) => {
      dummy.position.set(shape.x, shape.y, shape.z);
      dummy.scale.set(shape.sx, shape.sy, shape.sz);
      dummy.rotation.set(0, shape.rotation ?? 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(shape.color));
    });
    scene.add(mesh);
  }
  batch(boxes, new THREE.BoxGeometry(1, 1, 1));
  batch(trunks, new THREE.CylinderGeometry(1, 1.2, 1, 7));
  batch(leaves, new THREE.IcosahedronGeometry(1, 1));
  batch(heads, new THREE.SphereGeometry(1, 8, 6));
  batch(canopies, new THREE.ConeGeometry(1, 1, 10));

  function sign(text: string, x: number, y: number, z: number, width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#246663"; context.fillRect(0, 0, 512, 128);
    context.fillStyle = "#f6cf83"; context.font = "bold 48px Arial";
    context.textAlign = "center"; context.textBaseline = "middle";
    context.fillText(text, 256, 64, 480);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
    mesh.position.set(x, y, z); scene.add(mesh);
  }
  sign("FUTO", 0, 9.2, 25.3, 5, 1.2);
  sign("SENATE BUILDING", 0, 27, -136.0, 11, 2.7);
  return barriers;
}

export function createAvatar(): THREE.Group {
  const avatar = new THREE.Group();
  function part(geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number, scale?: [number, number, number]) {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color, flatShading: true }));
    mesh.position.set(x, y, z);
    if (scale) mesh.scale.set(...scale);
    avatar.add(mesh);
    return mesh;
  }
  const sphere = new THREE.SphereGeometry(1, 12, 9);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const skin = "#75452f";
  part(sphere, skin, 0, 1.72, 0, [0.22, 0.27, 0.22]);
  part(sphere, "#292018", 0, 1.88, 0.025, [0.23, 0.17, 0.23]);
  part(cube, "#df8430", 0, 1.25, 0, [0.55, 0.62, 0.32]);
  part(cube, "#285f60", 0, 1.25, 0.17, [0.08, 0.55, 0.02]);
  part(sphere, "#384e39", 0, 1.24, 0.26, [0.24, 0.34, 0.16]);
  for (const side of [-1, 1]) {
    part(cube, "#d77a29", side * 0.34, 1.42, 0, [0.18, 0.25, 0.3]);
    part(cube, skin, side * 0.35, 1.17, 0, [0.13, 0.32, 0.14]);
    part(cube, "#48503b", side * 0.14, 0.66, 0, [0.22, 0.62, 0.23]);
    part(cube, "#3d3028", side * 0.14, 0.15, -0.055, [0.23, 0.18, 0.37]);
  }
  return avatar;
}
