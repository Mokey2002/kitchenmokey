import * as THREE from './assets/three.module.js';

const INK = {
  cream: 0xfff1cc, butter: 0xf4c45b, red: 0xd94e38, brick: 0xb84a33,
  forest: 0x2e5840, mint: 0x628756, paleMint: 0x97aa70, charcoal: 0x313633,
  terra: 0xcc754e, oak: 0xd58a4d, darkOak: 0x895439, sugar: 0xfff6e7,
  checker: 0xb95b42, tile: 0xfde5b2, stainless: 0x87988b,
};

const noop = () => {};
const sceneUnavailable = () => ({ available: false, update: noop, destroy: noop });

export function createRestaurantScene(container, { onStation = noop, onOrder = noop } = {}) {
  if (!container) return sceneUnavailable();

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!context) return sceneUnavailable();

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  } catch {
    return sceneUnavailable();
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3d495);
  const camera = new THREE.OrthographicCamera();
  const materials = new Map();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
  const cone = new THREE.CylinderGeometry(.71, 1, 1, 16);

  function material(color) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .78 }));
    }
    return materials.get(color);
  }

  function mesh(parent, geometry, color, size, position, shadows = true) {
    const item = new THREE.Mesh(geometry, material(color));
    item.scale.set(...size);
    item.position.set(...position);
    item.castShadow = shadows;
    item.receiveShadow = shadows;
    parent.add(item);
    return item;
  }

  const block = (parent, color, w, h, d, x, y, z, shadows) =>
    mesh(parent, box, color, [w, h, d], [x, y, z], shadows);
  const ball = (parent, color, x, y, z, rx, ry = rx, rz = rx) =>
    mesh(parent, sphere, color, [rx, ry, rz], [x, y, z]);
  const round = (parent, color, radius, height, x, y, z) =>
    mesh(parent, cylinder, color, [radius, height, radius], [x, y, z]);

  function group(parent, x = 0, y = 0, z = 0) {
    const object = new THREE.Group();
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function beam(parent, color, radius, from, to) {
    const first = new THREE.Vector3(...from);
    const last = new THREE.Vector3(...to);
    const delta = last.clone().sub(first);
    const rod = mesh(parent, cylinder, color, [radius, delta.length(), radius], first.addScaledVector(delta, .5).toArray());
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return rod;
  }

  const sky = new THREE.HemisphereLight(0xffefd2, 0xa9805b, 2.1);
  scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffe5bf, 3.0);
  sun.position.set(-4, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.camera.near = .1;
  sun.shadow.camera.far = 24;
  sun.shadow.normalBias = .028;
  sun.shadow.bias = -.0003;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffdfa0, .6);
  fill.position.set(5, 3, -7);
  scene.add(fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshLambertMaterial({ color: 0xedc982 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.51;
  ground.receiveShadow = true;
  scene.add(ground);

  const restaurant = group(scene);
  block(restaurant, 0xa97143, 10.0, .35, 6.9, 0, -.32, .2);
  block(restaurant, 0xe6ad66, 10.04, .18, 6.94, 0, -.12, .2);
  block(restaurant, INK.darkOak, 8.05, .18, 5.48, -.08, -.02, -.35);

  function checkerboard() {
    const sheet = document.createElement('canvas');
    sheet.width = 624;
    sheet.height = 416;
    const brush = sheet.getContext('2d');
    const tileSize = 52;
    brush.fillStyle = '#654c39';
    brush.fillRect(0, 0, sheet.width, sheet.height);
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 12; col += 1) {
        const shades = (row + col) % 2 ? ['#ae624a', '#b0644a', '#bc6950'] : ['#e5c697', '#f2d7a2', '#ebcd9d'];
        brush.fillStyle = shades[(row * 2 + col) % shades.length];
        brush.fillRect(col * tileSize + 1, row * tileSize + 1, tileSize - 2, tileSize - 2);
      }
    }
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 5.26), new THREE.MeshLambertMaterial({ map: texture }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-.08, .081, -.35);
    floor.receiveShadow = true;
    restaurant.add(floor);
  }
  checkerboard();
  const wallBack = block(restaurant, INK.brick, 8.05, 3.12, .22, -.08, 1.58, -2.98);
  const wallSide = block(restaurant, INK.brick, .22, 3.12, 2.75, -4.0, 1.58, -1.52);
  block(restaurant, INK.forest, 8.19, .18, .34, -.08, 3.17, -2.98);
  block(restaurant, INK.forest, .34, .18, 2.88, -4, 3.17, -1.52);
  block(restaurant, INK.cream, 8.07, .12, .27, -.08, .19, -2.84);
  block(restaurant, INK.cream, .27, .12, 2.78, -3.88, .19, -1.51);
  block(restaurant, INK.cream, .22, 3.1, .23, -3.89, 1.62, -.17);

  function windowFit(x, y, w, h) {
    block(restaurant, INK.forest, w + .12, h + .13, .15, x, y, -2.82);
    block(restaurant, 0xc8d8a5, w, h, .08, x, y, -2.722);
    block(restaurant, 0xeaefb9, w * .94, h * .3, .02, x, y + h * .28, -2.67);
    block(restaurant, INK.forest, .052, h, .06, x, y, -2.65);
    block(restaurant, INK.forest, w, .051, .06, x, y + h * .03, -2.65);
    block(restaurant, INK.cream, w + .24, .105, .30, x, y - h / 2 - .03, -2.7);
  }

  windowFit(-2.86, 1.95, 1.6, 1.08);
  windowFit(2.8, 2.02, 1.46, 1.02);

  function textTexture(label, detail) {
    const surface = document.createElement('canvas');
    surface.width = 768;
    surface.height = 218;
    const ctx = surface.getContext('2d');
    ctx.fillStyle = '#294733';
    ctx.fillRect(0, 0, 768, 218);
    ctx.strokeStyle = '#eac779';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, 740, 190);
    ctx.fillStyle = '#fff1cc';
    ctx.textAlign = 'center';
    ctx.font = '900 81px Georgia, serif';
    ctx.fillText(label, 384, 105);
    ctx.font = 'bold 25px sans-serif';
    ctx.fillStyle = '#eac779';
    ctx.fillText(detail, 384, 157);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const sign = group(restaurant, -.19, 3.08, -2.62);
  const signboard = block(sign, INK.darkOak, 3.15, .92, .22, 0, 0, 0);
  const signface = new THREE.Mesh(new THREE.PlaneGeometry(3.07, .86), new THREE.MeshBasicMaterial({ map: textTexture('MOKEYS', 'RESTAURANT') }));
  signface.position.z = .113;
  sign.add(signface);
  signboard.rotation.z = 0;
  ball(sign, INK.butter, -1.62, 0, .09, .08);
  ball(sign, INK.butter, 1.62, 0, .09, .08);

  const panels = [];
  for (let index = 0; index < 15; index += 1) {
    const x = (index - 7) * .37 - .02;
    const stripe = index % 2 ? INK.cream : INK.red;
    const awning = block(restaurant, stripe, .37, .09, .74, x, 2.58, -2.58);
    awning.rotation.x = .26;
    const skirt = block(restaurant, stripe, .369, .15, .075, x, 2.405, -2.23);
    const hem = ball(restaurant, stripe, x, 2.339, -2.23, .183, .052, .038);
    panels.push({ awning, skirt, hem, stripe });
  }

  function plant(parent, x, y, z, scale = 1, flowers = false) {
    const greenery = group(parent, x, y, z);
    greenery.scale.setScalar(scale);
    mesh(greenery, cone, INK.terra, [.22, .32, .22], [0, .16, 0]).rotation.z = Math.PI;
    round(greenery, INK.darkOak, .20, .065, 0, .325, 0);
    const leaves = [
      [-.04, .59, .04, .15, .29, .12, -.39],
      [-.20, .48, -.03, .15, .20, .13, .67],
      [.17, .48, .03, .14, .22, .10, -.54],
      [.03, .49, -.17, .12, .21, .13, .41],
    ];
    leaves.forEach(([lx, ly, lz, rx, ry, rz, tilt], index) => {
      ball(greenery, index % 2 ? INK.paleMint : INK.mint, lx, ly, lz, rx, ry, rz).rotation.z = tilt;
    });
    if (flowers) {
      ball(greenery, INK.butter, -.19, .66, .06, .084);
      ball(greenery, INK.cream, .05, .77, .08, .089);
      ball(greenery, INK.red, .22, .61, .066, .081);
    }
    return greenery;
  }

  function tree(x, z) {
    const trunk = group(restaurant, x, .09, z);
    beam(trunk, INK.darkOak, .095, [0, 0, 0], [-.13, 1.65, .07]);
    beam(trunk, INK.darkOak, .055, [-.04, .95, .03], [.46, 1.7, -.12]);
    const leaves = [
      [-.25, 1.81, -.09, .47, .68, .46], [.11, 2.12, .13, .46, .57, .45],
      [.44, 1.86, -.10, .43, .52, .40], [-.06, 2.38, -.13, .34, .42, .39],
    ];
    leaves.forEach((data, index) => ball(trunk, [0x6e8754, 0x739453, 0x829a56, 0x9ea660][index], ...data));
    return trunk;
  }

  tree(-4.5, 1.1);
  plant(restaurant, 4.38, -.015, 2.25, .94);
  plant(restaurant, -3.4, .085, -.94, .76);
  plant(restaurant, 3.64, 2.14, -2.48, .45);

  function seat(parent, x, z, rotation = 0, seatColor = INK.red) {
    const chair = group(parent, x, .087, z);
    chair.rotation.y = rotation;
    round(chair, INK.darkOak, .07, .35, 0, .175, 0);
    round(chair, INK.forest, .22, .065, 0, .04, 0);
    round(chair, seatColor, .235, .12, 0, .352, 0);
    block(chair, INK.darkOak, .05, .40, .06, -.16, .52, -.16);
    block(chair, INK.darkOak, .05, .40, .06, .16, .52, -.16);
    block(chair, seatColor, .37, .19, .08, 0, .69, -.16);
  }

  function table(parent, x, z, color = INK.oak, tablecloth = false) {
    const point = group(parent, x, .085, z);
    round(point, INK.forest, .32, .085, 0, .042, 0);
    round(point, INK.darkOak, .095, .61, 0, .345, 0);
    round(point, color, .51, .105, 0, .665, 0);
    if (tablecloth) round(point, INK.cream, .43, .068, 0, .738, 0);
    round(point, INK.cream, .10, .15, .13, .79, -.04);
    beam(point, INK.mint, .019, [.13, .84, -.04], [.13, 1.04, -.04]);
    ball(point, INK.butter, .13, 1.02, -.04, .071);
  }

  table(restaurant, -2.89, .12);
  seat(restaurant, -3.51, .53, -.6);
  seat(restaurant, -2.21, -.14, 1.8);
  const patio = group(restaurant);
  table(patio, -2.0, 2.80, INK.forest);
  seat(patio, -2.62, 2.91, -.5, INK.butter);
  seat(patio, -1.39, 2.98, .6, INK.butter);
  plant(patio, -4.23, .082, 2.63, 1.1, true);
  plant(patio, 4.36, -.015, -.75, 1.12, true);
  const lights = group(restaurant);
  const lightStart = [-4.25, 3.48, .36];
  const lightEnd = [4.21, 3.44, -2.82];
  const lightPositions = Array.from({ length: 13 }, (_, index) => {
    const p = index / 12;
    return lightStart.map((start, axis) => start * (1 - p) + lightEnd[axis] * p - (axis === 1 ? Math.sin(p * Math.PI) * .56 : 0));
  });
  lightPositions.forEach(([x, y, z], index) => {
    if (index > 0) beam(lights, INK.darkOak, .022, lightPositions[index - 1], [x, y, z]);
    if (index > 0 && index < lightPositions.length - 1) {
      round(lights, INK.forest, .031, .08, x, y - .048, z);
      const bulb = ball(lights, INK.butter, x, y - .115, z, .071, .086, .071);
      bulb.material = new THREE.MeshStandardMaterial({ color: 0xffdfa2, emissive: 0xffb648, emissiveIntensity: .86, roughness: .45 });
    }
  });
  beam(lights, INK.forest, .062, [-4.25, 0, .36], lightStart);
  beam(lights, INK.forest, .062, [4.21, 0, -2.82], lightEnd);
  const signature = group(restaurant);
  table(signature, -3.34, -1.48, INK.red, true);
  seat(signature, -2.72, -1.62, 2.3);
  plant(signature, -3.9, .084, 1.72, 1.18, true);
  plant(signature, 4.36, -.012, 1.05, 1.1, true);
  block(signature, INK.butter, 8.22, .06, .35, -.08, 3.27, -2.98);
  block(signature, INK.butter, .36, .06, 2.88, -4, 3.27, -1.52);

  const furniture = group(restaurant);
  block(furniture, INK.forest, 1.07, .75, .64, 3.23, .46, -2.45);
  block(furniture, INK.cream, 1.14, .10, .72, 3.23, .87, -2.45);
  round(furniture, INK.red, .17, .28, 3.05, 1.07, -2.42);
  round(furniture, INK.cream, .16, .05, 3.05, 1.23, -2.42);
  round(furniture, INK.butter, .13, .31, 3.45, 1.08, -2.48);
  block(furniture, INK.darkOak, 1.34, .09, .42, 1.2, 1.87, -2.66);
  for (const [x, color] of [[.75, INK.red], [1.08, INK.butter], [1.4, INK.paleMint], [1.68, INK.cream]]) {
    round(furniture, color, .105, .20, x, 2.01, -2.61);
    round(furniture, INK.darkOak, .109, .046, x, 2.12, -2.61);
  }
  block(furniture, INK.forest, 2.10, .76, .67, -.64, .47, .41);
  block(furniture, INK.oak, 2.23, .13, .78, -.64, .91, .41);
  block(furniture, INK.cream, 1.36, .35, .045, -.64, .45, .777);
  block(furniture, INK.red, 1.23, .25, .04, -.64, .45, .803);
  const sparePlates = group(furniture, -1.18, 1.01, .37);
  round(sparePlates, INK.cream, .21, .061, 0, 0, 0);
  round(sparePlates, INK.sugar, .18, .033, 0, .042, 0);
  round(furniture, INK.darkOak, .135, .06, .12, .999, .36);
  ball(furniture, INK.butter, .12, 1.075, .36, .125, .088, .125);
  round(furniture, INK.cream, .034, .066, .12, 1.157, .36);

  const skinTones = [0xb97349, 0xe3a16f, 0x8a5039, 0xeab687, 0x9d6446];
  const shirts = [0xab533f, 0x59866b, 0xb88b3f, 0x638396, 0xa96866];

  function person(parent, x, z, colorIndex = 0, chef = false) {
    const human = group(parent, x, .086, z);
    const skin = skinTones[colorIndex];
    const shirt = chef ? INK.cream : shirts[colorIndex];
    const hair = [0x533626, 0x533d24, 0x3e2a26, 0xa65a40, 0x452c25][colorIndex];
    const legs = [-.107, .107].map((x) => {
      const leg = group(human, x, .324, 0);
      ball(leg, INK.charcoal, 0, -.228, .055, .112, .061, .156);
      round(leg, chef ? INK.forest : 0x605042, .074, .24, 0, -.099, 0);
      return leg;
    });
    const upper = group(human);
    ball(upper, shirt, 0, .54, 0, .252, .291, .181);
    const arms = [-1, 1].map((side) => {
      const arm = group(upper, side * .2, .688, 0);
      arm.rotation.z = side * .31;
      ball(arm, shirt, 0, -.137, .001, .084, .163, .081);
      ball(arm, skin, 0, -.272, .012, .065);
      return arm;
    });
    if (chef) {
      ball(upper, INK.red, 0, .49, .106, .193, .21, .084);
      ball(upper, INK.butter, 0, .61, .177, .045, .049, .021);
    }
    ball(upper, skin, 0, .959, .018, .244, .235, .21);
    ball(upper, hair, 0, 1.065, -.027, .244, .147, .208);
    ball(upper, skin, -.233, .966, .03, .048, .066, .05);
    ball(upper, skin, .233, .966, .03, .048, .066, .05);
    ball(upper, INK.charcoal, -.084, .98, .208, .024, .033, .018);
    ball(upper, INK.charcoal, .084, .98, .208, .024, .033, .018);
    ball(upper, skin, 0, .933, .223, .040, .039, .036);
    ball(upper, 0x754230, 0, .887, .214, .035, .012, .012);
    if (chef) {
      round(upper, INK.cream, .192, .145, 0, 1.202, 0);
      ball(upper, INK.cream, -.116, 1.344, .004, .131);
      ball(upper, INK.sugar, 0, 1.381, .024, .151);
      ball(upper, INK.cream, .111, 1.336, -.008, .127);
    }
    return { human, upper, legs, arms };
  }

  const chef = person(restaurant, -.74, -.37, 1, true);
  chef.human.scale.setScalar(1.13);
  chef.human.rotation.y = .16;
  const chopper = group(chef.arms[1], .048, -.264, -.061);
  block(chopper, INK.darkOak, .047, .123, .044, 0, 0, 0);
  block(chopper, 0xb9d5cf, .038, .154, .082, 0, -.092, .078).rotation.x = -.31;
  chopper.visible = false;

  const cuttingBoard = group(furniture, -.72, .976, .402);
  block(cuttingBoard, INK.darkOak, 1.31, .052, .54, 0, .026, 0);
  block(cuttingBoard, 0xe1ad67, 1.28, .022, .51, 0, .051, 0);
  block(cuttingBoard, 0xe7ba81, 1.15, .004, .41, 0, .064, 0);
  cuttingBoard.visible = false;

  const ingredientDesigns = {
    bun: ['bun', 0xeeb053],
    beef: ['disc', 0x824831],
    lettuce: ['leaves', 0x6caa4a],
    tomato: ['disc', 0xe2513a],
    cucumber: ['disc', 0x70a760],
    dressing: ['bottle', 0xd29042],
    basil: ['leaves', 0x3e844c],
    cream: ['bottle', 0xffefc7],
    potato: ['cluster', 0xc48f50],
    oil: ['bottle', 0xe6b942],
    salt: ['bottle', 0xe7e2d3],
    batter: ['bowl', 0xf5d593],
    berries: ['cluster', 0xa43962],
    syrup: ['bottle', 0x915138],
    pasta: ['sticks', 0xf4c74e],
    mushroom: ['mushroom', 0xaa7656],
    steak: ['disc', 0xa13d3e],
    'herb-butter': ['cube', 0xf3d065],
  };

  function makeIngredient(id) {
    const item = group(cuttingBoard);
    const [shape, color] = ingredientDesigns[id] ?? ['cube', INK.butter];
    switch (shape) {
      case 'bun':
        round(item, color, .124, .036, 0, .018, 0);
        ball(item, color, 0, .043, 0, .124, .072, .115);
        for (const [x, z] of [[-.05, .044], [.023, .047], [.046, -.031], [-.038, -.035]]) {
          ball(item, INK.cream, x, .103, z, .012, .006, .006);
        }
        break;
      case 'disc':
        round(item, color, .118, .055, 0, .029, 0);
        round(item, id === 'cucumber' ? 0xd7e8a0 : color, .087, .011, 0, .059, 0);
        break;
      case 'leaves':
        for (const [x, angle] of [[-.059, -.53], [0, .17], [.059, .51]]) {
          ball(item, color, x, .042, 0, .054, .025, .102).rotation.y = angle;
        }
        break;
      case 'bottle':
        round(item, color, .062, .124, 0, .063, 0);
        ball(item, color, 0, .12, 0, .062, .052, .062);
        round(item, INK.cream, .033, .045, 0, .166, 0);
        break;
      case 'cluster':
        ball(item, color, -.045, .047, -.02, .057, .047);
        ball(item, color, .041, .044, -.032, .05, .043);
        ball(item, color, .004, .041, .044, .055, .041);
        break;
      case 'bowl':
        mesh(item, cone, INK.mint, [.113, .082, .113], [0, .041, 0]).rotation.z = Math.PI;
        round(item, color, .098, .022, 0, .086, 0);
        break;
      case 'sticks':
        for (let index = 0; index < 4; index += 1) {
          block(item, color, .19, .025, .03, 0, .03 + index * .014, 0).rotation.y = index * .42;
        }
        break;
      case 'mushroom':
        round(item, INK.cream, .038, .104, 0, .052, 0);
        ball(item, color, 0, .105, 0, .107, .057, .099);
        break;
      default:
        block(item, color, .142, .082, .122, 0, .042, 0).rotation.y = .35;
    }
    return item;
  }

  const guestPositions = [
    [-.78, 1.63], [.21, 1.57], [1.23, 1.67], [2.16, 1.67], [3.04, 1.55],
    [-2.62, 2.57], [-1.48, 2.67], [-.35, 2.65], [.88, 2.65],
  ];
  const guests = guestPositions.map(([x, z], index) => {
    const guest = person(restaurant, x, z, index % shirts.length);
    guest.human.rotation.y = .13 + index * .04;
    guest.human.visible = false;
    return guest;
  });
  const waiterBase = new THREE.Vector3(3.65, .086, 2.55);
  const chefCounter = new THREE.Vector3(.12, .086, 1.10);
  const waiter = person(restaurant, waiterBase.x, waiterBase.z, 1);
  waiter.human.scale.setScalar(.92);
  waiter.human.rotation.y = -.58;
  ball(waiter.upper, INK.cream, 0, .51, .113, .172, .189, .078);
  ball(waiter.upper, INK.red, 0, .732, .155, .074, .044, .034);
  const notepad = block(waiter.upper, INK.cream, .143, .174, .035, .248, .496, .106);
  notepad.rotation.z = -.24;

  function burner(parent, x, z) {
    round(parent, INK.charcoal, .172, .032, x, .923, z);
    round(parent, INK.stainless, .118, .032, x, .938, z);
    round(parent, INK.charcoal, .075, .026, x, .956, z);
  }

  const stoves = Array.from({ length: 3 }, (_, index) => {
    const stove = group(restaurant, .8 + index * 1.14, .086, -.92);
    block(stove, INK.forest, 1.04, .785, .89, 0, .451, 0);
    block(stove, INK.cream, 1.08, .11, .91, 0, .866, 0);
    block(stove, INK.cream, 1.045, .10, .08, 0, .76, .448);
    block(stove, INK.charcoal, .73, .36, .073, 0, .418, .458);
    block(stove, INK.stainless, .60, .25, .054, 0, .407, .495);
    block(stove, INK.oak, .51, .042, .076, 0, .603, .515);
    for (const x of [-.32, -.10, .11, .32]) {
      ball(stove, INK.charcoal, x, .77, .494, .037, .036, .020);
    }
    burner(stove, -.245, -.205);
    burner(stove, .245, -.205);
    burner(stove, -.245, .19);
    burner(stove, .245, .19);
    const dish = group(stove, -.20, .97, .14);
    const lid = round(dish, INK.charcoal, .24, .04, 0, .060, 0);
    const skillet = mesh(dish, cone, INK.forest, [.238, .165, .238], [0, .133, 0]);
    skillet.rotation.z = Math.PI;
    round(dish, INK.cream, .177, .036, 0, .224, 0);
    const food = ball(dish, INK.oak, 0, .23, 0, .147, .066, .147);
    const cookingSteam = group(dish, 0, .26, 0);
    const steam = [-.1, .08, -.02].map((x, puff) => {
      const vapor = ball(cookingSteam, INK.sugar, x, .19 + puff * .15, puff * .035, .073);
      vapor.castShadow = false;
      vapor.material = new THREE.MeshStandardMaterial({ color: 0xfff3df, transparent: true, opacity: .5, depthWrite: false });
      return vapor;
    });
    const glint = new THREE.Mesh(new THREE.TorusGeometry(.30, .024, 8, 30), new THREE.MeshBasicMaterial({ color: 0xf6e491 }));
    glint.rotation.x = Math.PI / 2;
    glint.position.y = .98;
    stove.add(glint);
    stove.userData.stationIndex = index;
    return { stove, dish, food, lid, steam, glint, cookingSteam };
  });

  const dishColors = { burger: 0xd38e43, salad: 0x70a24e, soup: 0xd64c34, fries: 0xe8b746, pancakes: 0xb97141, pasta: 0xf1d281, steak: 0x8a4435 };
  let showFloor = true;
  let level = -1;
  let active = false;
  let paused = false;
  let orders = [];
  let statuses = [];
  let prepKey = '';
  let prepElapsed = 0;
  let lastIngredientAt = -Infinity;
  let prepPieces = [];
  const ingredients = new Map();
  let waiterJob = null;
  let waiterArrival = null;
  const seatedOrders = new Map();
  let angle = .69;
  let angleTarget = angle;
  let frameId = 0;
  let lastDraw = 0;
  let width = 0;
  let height = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lookAt = new THREE.Vector3(.02, 1.22, -.02);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let drag = null;

  function setDecor(nextLevel) {
    level = nextLevel;
    patio.visible = level >= 2;
    lights.visible = level >= 3;
    signature.visible = level >= 4;
    const wallColor = [INK.brick, INK.red, 0xc4573f, 0xbf553c, 0xbb593f][level];
    wallBack.material = material(wallColor);
    wallSide.material = material(wallColor);
    panels.forEach(({ awning, skirt, hem, stripe }) => {
      const color = level >= 4 && stripe === INK.red ? INK.forest : level < 1 ? 0xc36b43 : stripe;
      const surface = material(color);
      awning.material = surface;
      skirt.material = surface;
      hem.material = surface;
    });
  }

  function updatePrep(prep) {
    const key = prep ? [prep.recipeId, prep.stationIndex, ...prep.selected].join('/') : '';
    if (prepKey === key) return;
    const wasPreparing = Boolean(prepKey);
    prepKey = key;
    const preparing = Boolean(prep);
    cuttingBoard.visible = preparing;
    sparePlates.visible = !preparing;
    chopper.visible = preparing;
    if (preparing !== wasPreparing) {
      prepElapsed = 0;
      lastIngredientAt = -Infinity;
    }

    const previous = new Map(prepPieces.map((piece) => [piece.id, piece]));
    for (const { item } of prepPieces) item.visible = false;
    prepPieces = (prep?.selected ?? []).map((id, index) => {
      if (!ingredients.has(id)) ingredients.set(id, makeIngredient(id));
      const item = ingredients.get(id);
      const placedAt = previous.get(id)?.placedAt ?? (wasPreparing && !paused ? prepElapsed : prepElapsed - 300);
      if (!previous.has(id)) lastIngredientAt = prepElapsed;
      item.position.set((index % 3 - 1) * .40, .07, index > 2 ? -.137 : .096);
      item.visible = true;
      return { id, item, placedAt };
    });
  }

  function update(state) {
    if (!state) return;
    const nextLevel = THREE.MathUtils.clamp(state.upgrades.decor ?? 0, 0, 4);
    if (level !== nextLevel) setDecor(nextLevel);
    active = state.phase === 'active';
    paused = state.shift?.paused ?? false;
    orders = state.shift?.orders ?? [];
    statuses = state.shift?.stations ?? [];
    updatePrep(state.shift?.prep);
    const people = [...orders, ...(state.shift?.waiting ?? [])];
    const presentIds = new Set(people.map(({ id }) => id));
    for (const id of seatedOrders.keys()) {
      if (!presentIds.has(id)) seatedOrders.delete(id);
    }
    const occupiedSeats = new Set(seatedOrders.values());
    for (const { id } of people) {
      if (seatedOrders.has(id)) continue;
      const opening = guests.findIndex((_, index) => !occupiedSeats.has(index));
      if (opening < 0) break;
      seatedOrders.set(id, opening);
      occupiedSeats.add(opening);
    }
    guests.forEach(({ human }) => {
      human.visible = false;
      human.userData.orderId = undefined;
    });
    for (const [id, index] of seatedOrders) {
      guests[index].human.visible = true;
      guests[index].human.userData.orderId = id;
    }
    const takingOrder = state.shift?.waiter;
    const observedAt = performance.now();
    if (takingOrder?.orderId) {
      if (waiterJob?.id !== takingOrder.orderId) {
        const customer = guests[seatedOrders.get(takingOrder.orderId)]?.human;
        const destination = customer?.position.clone() ?? new THREE.Vector3(3.04, .086, 1.55);
        destination.z += .60;
        waiterJob = { id: takingOrder.orderId, origin: waiter.human.position.clone(), destination };
      }
      waiterJob.remaining = takingOrder.remaining;
      waiterJob.totalTime = takingOrder.totalTime;
      waiterJob.observedAt = observedAt;
      waiterArrival = null;
    } else if (waiterJob) {
      waiterArrival = { origin: waiter.human.position.clone(), startedAt: observedAt };
      waiterJob = null;
    }
    const stationCount = statuses.length || 1 + state.upgrades.stove;
    stoves.forEach(({ stove, dish, food, glint, cookingSteam }, index) => {
      const station = statuses[index];
      const status = station?.status ?? 'empty';
      stove.visible = index < stationCount;
      dish.visible = status !== 'empty' || !active;
      food.material = material(status === 'burned' ? INK.charcoal : dishColors[station?.recipeId] ?? INK.butter);
      glint.visible = status === 'ready';
      cookingSteam.visible = status === 'cooking';
    });
    schedule();
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    if (!width || !height) return;
    const aspect = width / height;
    const frustum = Math.max(8.5, 12.2 / aspect);
    camera.left = -aspect * frustum / 2;
    camera.right = aspect * frustum / 2;
    camera.top = frustum / 2;
    camera.bottom = -frustum / 2;
    camera.near = .1;
    camera.far = 65;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  function schedule() {
    if (!frameId && showFloor && width && height && !document.hidden) {
      frameId = requestAnimationFrame(render);
    }
  }

  const waiterTarget = new THREE.Vector3();
  const walkingDirection = new THREE.Vector3();

  function moveWaiter(time) {
    let walking = false;
    if (waiterJob) {
      const { observedAt, remaining, totalTime, origin, destination } = waiterJob;
      const elapsedSinceUpdate = paused ? 0 : Math.max(0, time - observedAt);
      const progress = THREE.MathUtils.clamp(1 - (remaining - elapsedSinceUpdate) / Math.max(totalTime, 1), 0, 1);
      if (progress < .41) {
        waiterTarget.lerpVectors(origin, destination, THREE.MathUtils.smoothstep(progress, 0, .41));
        walking = true;
      } else if (progress < .57) {
        waiterTarget.copy(destination);
      } else {
        waiterTarget.lerpVectors(destination, chefCounter, THREE.MathUtils.smoothstep(progress, .57, 1));
        walking = true;
      }
    } else if (waiterArrival) {
      const progress = THREE.MathUtils.clamp((time - waiterArrival.startedAt) / 1000, 0, 1);
      waiterTarget.lerpVectors(waiterArrival.origin, waiterBase, THREE.MathUtils.smoothstep(progress, 0, 1));
      walking = progress < 1;
      if (!walking) waiterArrival = null;
    } else {
      waiterTarget.copy(waiterBase);
    }
    walkingDirection.subVectors(waiterTarget, waiter.human.position);
    if (walkingDirection.lengthSq() > .0002) {
      waiter.human.rotation.y = Math.atan2(walkingDirection.x, walkingDirection.z);
    }
    waiter.human.position.copy(waiterTarget);
    waiter.legs.forEach((leg, index) => {
      leg.rotation.x = walking && !reducedMotion.matches ? Math.sin(time / 78 + index * Math.PI) * .33 : 0;
    });
    waiter.upper.position.y = walking && !reducedMotion.matches ? Math.abs(Math.sin(time / 78)) * .035 : 0;
  }

  function animateChef(time, elapsed) {
    const still = reducedMotion.matches;
    const preparing = Boolean(prepKey);
    if (preparing && !paused && !still) prepElapsed += Math.min(elapsed, 65);
    const response = Math.max(.30, 1 - (prepElapsed - lastIngredientAt) / 580);
    const chop = still ? .25 : (.5 + Math.sin(prepElapsed / 82) * .5) * response;

    chef.human.position.z = preparing ? -.19 : -.37;
    chef.human.rotation.y = preparing ? .02 : .16;
    chef.upper.rotation.x = preparing ? .095 + chop * .045 : 0;
    chef.upper.position.y = preparing ? .028 : active && !paused && !still ? Math.sin(time / 286) * .022 : 0;
    const [supportingArm, workingArm] = chef.arms;
    supportingArm.rotation.set(preparing ? -1.83 : 0, 0, preparing ? .13 : -.31);
    workingArm.rotation.set(preparing ? -1.64 - chop * .69 : 0, 0, preparing ? -.07 : .31);
    for (const { item, placedAt } of prepPieces) {
      const landing = still ? 1 : THREE.MathUtils.smoothstep(prepElapsed - placedAt, 0, 300);
      item.position.y = .07 + (1 - landing) * .26;
      item.scale.setScalar(.67 + landing * .33);
    }
  }

  function render(time) {
    frameId = 0;
    if (time - lastDraw < 27 && active && !paused) {
      schedule();
      return;
    }
    const elapsed = time - lastDraw;
    lastDraw = time;
    angle += (angleTarget - angle) * (reducedMotion.matches ? 1 : .19);
    camera.position.set(Math.sin(angle) * 12, 8.0, Math.cos(angle) * 12);
    camera.lookAt(lookAt);
    moveWaiter(time);
    animateChef(time, elapsed);

    if (active && !paused && !reducedMotion.matches) {
      const step = time / 1000;
      guests.forEach(({ upper, human }, index) => {
        if (human.visible) {
          upper.position.y = Math.sin(step * 3.1 + index * 1.58) * .036;
          upper.rotation.z = Math.sin(step * 1.9 + index) * .024;
        }
      });
      stoves.forEach(({ glint, steam, cookingSteam }) => {
        if (glint.visible) glint.scale.setScalar(1 + Math.sin(step * 7) * .083);
        if (cookingSteam.visible) {
          steam.forEach((puff, index) => {
            const progress = (step * .9 + index / 3) % 1;
            puff.position.y = .10 + progress * .56;
            puff.position.x = Math.sin(progress * Math.PI * 2 + index) * .104;
            puff.material.opacity = (1 - progress) * .52;
            puff.scale.setScalar(.055 + progress * .068);
          });
        }
      });
    }
    renderer.render(scene, camera);
    if ((!reducedMotion.matches && active && !paused) || Math.abs(angleTarget - angle) > .002) schedule();
  }

  function targetAt(event) {
    if (!active || paused) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    const clickable = [...stoves.filter(({ stove }) => stove.visible).map(({ stove }) => stove),
      ...guests.filter(({ human }) => human.visible).map(({ human }) => human)];
    const hit = raycaster.intersectObjects(clickable, true)[0];
    let element = hit?.object;
    while (element && !Object.hasOwn(element.userData, 'stationIndex') && !Object.hasOwn(element.userData, 'orderId')) {
      element = element.parent;
    }
    if (!element) return;
    const { stationIndex, orderId } = element.userData;
    if (stationIndex !== undefined && ['ready', 'burned'].includes(statuses[stationIndex]?.status)) onStation(stationIndex);
    if (orderId) onOrder(orderId);
  }

  function beginDrag(event) {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, rotate: angleTarget, moved: false };
    canvas.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    if (drag?.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (Math.abs(distance) > 5 || Math.abs(event.clientY - drag.y) > 5) drag.moved = true;
    if (!drag.moved) return;
    angleTarget = THREE.MathUtils.clamp(drag.rotate - distance * .007, .24, 1.20);
    schedule();
  }

  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.type === 'pointerup' && !drag.moved) targetAt(event);
    drag = null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvas.className = 'restaurant-canvas';
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
  canvas.setAttribute('aria-hidden', 'true');
  container.append(canvas);
  container.dataset.sceneReady = 'true';
  function loseContext(event) {
    event.preventDefault();
    delete container.dataset.sceneReady;
    canvas.style.visibility = 'hidden';
  }
  function restoreContext() {
    container.dataset.sceneReady = 'true';
    canvas.style.visibility = '';
    schedule();
  }
  canvas.addEventListener('pointerdown', beginDrag);
  canvas.addEventListener('pointermove', moveDrag);
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('webglcontextlost', loseContext);
  canvas.addEventListener('webglcontextrestored', restoreContext);
  reducedMotion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    showFloor = entry.isIntersecting;
    if (!showFloor) cancelAnimationFrame(frameId);
    if (!showFloor) frameId = 0;
    schedule();
  });
  intersectionObserver.observe(container);
  resize();

  function destroy() {
    cancelAnimationFrame(frameId);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    reducedMotion.removeEventListener('change', schedule);
    document.removeEventListener('visibilitychange', schedule);
    const geometrySet = new Set();
    const materialSet = new Set();
    scene.traverse((object) => {
      if (!object.isMesh) return;
      geometrySet.add(object.geometry);
      materialSet.add(object.material);
    });
    geometrySet.forEach((shape) => shape.dispose());
    materialSet.forEach((surface) => {
      surface.map?.dispose();
      surface.dispose();
    });
    renderer.dispose();
    canvas.remove();
    delete container.dataset.sceneReady;
  }

  setDecor(0);
  return { available: true, update, destroy };
}
