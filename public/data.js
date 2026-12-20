/* Guerra de Reinos — datos del juego (compartido por motor y cliente) */
(function (root) {
var D = {};
D.N = 128;              // tamaño del mapa en casillas
D.TICK = 0.1;           // segundos por paso de simulación
D.START = { gold: 500, wood: 150 };
D.FOODMAX = 100;
D.MAXSEL = 24;
D.COLORS = [0xd8322b, 0x2f6fe0, 0x1fb5a8, 0x8a3fd1, 0xe8c51f, 0xe8781f, 0x3fa83a, 0xe56fb7];
D.CSS = ['#d8322b', '#2f6fe0', '#1fb5a8', '#8a3fd1', '#e8c51f', '#e8781f', '#3fa83a', '#e56fb7'];
D.COLNAMES = ['Rojo', 'Azul', 'Turquesa', 'Morado', 'Amarillo', 'Naranja', 'Verde', 'Rosa'];

D.RACES = {
  h: { name: 'Humanos', worker: 'hpe', hall: 'hth', farm: 'hfa', bar: 'hba', smith: 'hbs', altar: 'hal', air: 'hav', tower: 'hto', shop: 'hmk',
       work: 'hwk', siege: 'hca', heroes: ['hpa', 'hso', 'hrg'], support: 'hpr', elite: 'hmg', builds: ['hth', 'hfa', 'hba', 'hbs', 'hal', 'hav', 'hto', 'hmk', 'hwk'], melee: 'hft', ranged: 'hcb', cav: 'hkn', flyer: 'hea' },
  o: { name: 'Orcos', worker: 'ope', hall: 'oth', farm: 'ofa', bar: 'oba', smith: 'obs', altar: 'oal', air: 'oav', tower: 'oto', shop: 'omk',
       work: 'owk', siege: 'oca', heroes: ['obm', 'osh', 'obr'], support: 'opr', elite: 'obk', builds: ['oth', 'ofa', 'oba', 'obs', 'oal', 'oav', 'oto', 'omk', 'owk'], melee: 'ogr', ranged: 'osp', cav: 'owr', flyer: 'ovr' }
};

/* k: unit | hero | sum (invocación) | bld | mine
   dmg [min,max], rng alcance, cd enfriamiento, spd velocidad (casillas/s), r radio, sz tamaño edificio (casillas)
   cls: melee | ranged | worker ; proj: tipo de proyectil ; air: vuela ; hitAir/hitGnd: puede atacar */
var U = D.U = {};
function unit(key, o) { o.key = key; U[key] = o; }

// ---------- HUMANOS ----------
unit('hpe', { k: 'unit', race: 'h', name: 'Campesino', hp: 220, arm: 0, dmg: [5, 6], rng: 0.5, cd: 2, spd: 2.8, r: 0.38, food: 1, g: 75, w: 0, t: 15, cls: 'worker', sight: 0, hk: 'C', desc: 'Recolecta oro y madera y construye edificios.' });
unit('hft', { k: 'unit', race: 'h', name: 'Soldado', hp: 420, arm: 2, dmg: [12, 14], rng: 0.6, cd: 1.35, spd: 2.8, r: 0.42, food: 2, g: 135, w: 0, t: 18, cls: 'melee', sight: 7, hk: 'S', desc: 'Infantería con espada y escudo. Solo ataca por tierra.' });
unit('hcb', { k: 'unit', race: 'h', name: 'Ballestero', hp: 310, arm: 0, dmg: [17, 21], rng: 5.5, cd: 1.5, spd: 2.8, r: 0.4, food: 2, g: 140, w: 20, t: 20, cls: 'ranged', proj: 'bolt', sight: 8, hitAir: 1, hk: 'B', desc: 'Dispara a distancia. Ataca unidades terrestres y voladoras.' });
unit('hkn', { k: 'unit', race: 'h', name: 'Caballero', hp: 800, arm: 5, dmg: [26, 32], rng: 0.7, cd: 1.4, spd: 3.6, r: 0.55, food: 4, g: 245, w: 60, t: 30, cls: 'melee', sight: 7, req: ['hbs'], tier: 2, hk: 'K', desc: 'Caballería pesada y resistente. Requiere Herrería.' });
unit('hea', { k: 'unit', race: 'h', name: 'Jinete de águila', hp: 500, arm: 1, dmg: [20, 24], rng: 4, cd: 1.6, spd: 3.8, r: 0.6, food: 4, g: 280, w: 70, t: 35, cls: 'ranged', proj: 'hammer', sight: 8, air: 1, hitAir: 1, hk: 'J', desc: 'Unidad voladora. Lanza martillos a tierra y aire.' });
unit('hpa', { k: 'hero', race: 'h', name: 'Paladín', hp: 650, hpL: 100, mp: 255, mpL: 15, arm: 4, dmg: [24, 34], dmgL: 3, rng: 0.7, cd: 1.8, spd: 3.1, r: 0.5, food: 5, g: 425, w: 100, t: 45, cls: 'melee', sight: 8, ab: ['holy', 'prot', 'shield'], hk: 'P', desc: 'Héroe guerrero sagrado. Cura y protege a sus aliados.' });
unit('hso', { k: 'hero', race: 'h', name: 'Hechicera', hp: 450, hpL: 70, mp: 400, mpL: 30, arm: 1, dmg: [20, 28], dmgL: 2.5, rng: 5.5, cd: 1.7, spd: 3.1, r: 0.45, food: 5, g: 425, w: 100, t: 45, cls: 'ranged', proj: 'magic', sight: 9, hitAir: 1, ab: ['fire', 'clarity', 'elem'], hk: 'H', desc: 'Heroína maga. Lanza fuego e invoca un elemental de agua.' });
unit('hca', { k: 'unit', race: 'h', name: 'Catapulta', hp: 350, arm: 0, dmg: [55, 65], rng: 9, cd: 3.5, spd: 2.2, r: 0.7, food: 3, g: 230, w: 120, t: 35, cls: 'ranged', proj: 'rock', pspd: 8, splash: 1.8, siege: 1, sight: 8, hk: 'C', desc: 'Máquina de asedio de largo alcance. Arrasa edificios y golpea en área. No ataca voladores.' });
unit('hpr', { k: 'unit', race: 'h', name: 'Sacerdote', hp: 300, arm: 0, dmg: [8, 10], rng: 5, cd: 1.8, spd: 2.8, r: 0.4, food: 2, g: 120, w: 30, t: 22, cls: 'ranged', proj: 'magic', sight: 8, hitAir: 1, support: 1, req: ['hbs'], hk: 'I', desc: 'Cura automáticamente a los aliados heridos cercanos. Requiere Herrería.' });
unit('hmg', { k: 'unit', race: 'h', name: 'Mago de batalla', hp: 340, arm: 0, dmg: [26, 32], rng: 6, cd: 2.0, spd: 2.8, r: 0.42, food: 3, g: 190, w: 60, t: 30, cls: 'ranged', proj: 'magic', splash: 1.6, sight: 8, hitAir: 1, req: ['hal'], tier: 2, hk: 'Z', desc: 'Hechicero que lanza bolas de energía con daño en área. Requiere Altar de héroes.' });
unit('hrg', { k: 'hero', race: 'h', name: 'Montaraz', hp: 480, hpL: 75, mp: 300, mpL: 22, arm: 1, dmg: [24, 32], dmgL: 3, rng: 7, cd: 1.5, spd: 3.2, r: 0.45, food: 5, g: 425, w: 100, t: 45, cls: 'ranged', proj: 'bolt', sight: 9, hitAir: 1, tier: 2, ab: ['frost', 'evade', 'volley'], hk: 'G', desc: 'Héroe arquero. Ralentiza enemigos, esquiva golpes y lanza salvas de flechas. Requiere nivel 2 del edificio principal.' });
unit('swe', { k: 'sum', race: 'h', name: 'Elemental de agua', hp: 525, arm: 1, dmg: [20, 24], rng: 4.5, cd: 1.5, spd: 2.8, r: 0.5, food: 0, cls: 'ranged', proj: 'water', sight: 8, hitAir: 1, life: 60 });

// ---------- ORCOS ----------
unit('ope', { k: 'unit', race: 'o', name: 'Peón', hp: 250, arm: 0, dmg: [6, 7], rng: 0.5, cd: 2, spd: 2.8, r: 0.38, food: 1, g: 75, w: 0, t: 15, cls: 'worker', sight: 0, hk: 'P', desc: 'Recolecta oro y madera y construye edificios.' });
unit('ogr', { k: 'unit', race: 'o', name: 'Guerrero orco', hp: 600, arm: 1, dmg: [17, 21], rng: 0.6, cd: 1.6, spd: 2.8, r: 0.48, food: 3, g: 200, w: 0, t: 24, cls: 'melee', sight: 7, hk: 'G', desc: 'Infantería brutal con hacha. Solo ataca por tierra.' });
unit('osp', { k: 'unit', race: 'o', name: 'Lancero', hp: 380, arm: 0, dmg: [21, 25], rng: 5, cd: 1.9, spd: 2.9, r: 0.42, food: 2, g: 140, w: 20, t: 20, cls: 'ranged', proj: 'spear', sight: 8, hitAir: 1, hk: 'L', desc: 'Lanza jabalinas a tierra y aire.' });
unit('owr', { k: 'unit', race: 'o', name: 'Jinete de lobo', hp: 650, arm: 2, dmg: [22, 28], rng: 0.7, cd: 1.5, spd: 4.0, r: 0.55, food: 3, g: 180, w: 40, t: 26, cls: 'melee', sight: 7, req: ['obs'], tier: 2, vsB: 1.5, hk: 'W', desc: 'Caballería rápida, +50% de daño a edificios. Requiere Forja.' });
unit('ovr', { k: 'unit', race: 'o', name: 'Jinete de buitre', hp: 520, arm: 0, dmg: [22, 28], rng: 4, cd: 1.8, spd: 3.8, r: 0.6, food: 4, g: 260, w: 60, t: 35, cls: 'ranged', proj: 'axe', sight: 8, air: 1, hitAir: 1, hk: 'V', desc: 'Unidad voladora. Lanza hachas a tierra y aire.' });
unit('obm', { k: 'hero', race: 'o', name: 'Maestro de hachas', hp: 600, hpL: 90, mp: 220, mpL: 15, arm: 3, dmg: [26, 36], dmgL: 3, rng: 0.7, cd: 1.5, spd: 3.3, r: 0.5, food: 5, g: 425, w: 100, t: 45, cls: 'melee', sight: 8, ab: ['whirl', 'warcry', 'crit'], hk: 'M', desc: 'Héroe guerrero veloz. Gira su hacha y da golpes críticos.' });
unit('osh', { k: 'hero', race: 'o', name: 'Chamán', hp: 450, hpL: 70, mp: 400, mpL: 30, arm: 1, dmg: [20, 28], dmgL: 2.5, rng: 5.5, cd: 1.7, spd: 3.1, r: 0.45, food: 5, g: 425, w: 100, t: 45, cls: 'ranged', proj: 'magic', sight: 9, hitAir: 1, ab: ['chain', 'wolves', 'aheal'], hk: 'C', desc: 'Héroe místico. Rayos encadenados, lobos y curación.' });
unit('oca', { k: 'unit', race: 'o', name: 'Lanzarrocas', hp: 380, arm: 0, dmg: [58, 68], rng: 9, cd: 3.6, spd: 2.2, r: 0.7, food: 3, g: 220, w: 130, t: 35, cls: 'ranged', proj: 'rock', pspd: 8, splash: 1.8, siege: 1, sight: 8, hk: 'C', desc: 'Catapulta orca que lanza peñascos. Arrasa edificios y golpea en área. No ataca voladores.' });
unit('opr', { k: 'unit', race: 'o', name: 'Curandero', hp: 320, arm: 0, dmg: [9, 11], rng: 5, cd: 1.8, spd: 2.8, r: 0.4, food: 2, g: 120, w: 30, t: 22, cls: 'ranged', proj: 'magic', sight: 8, hitAir: 1, support: 1, req: ['obs'], hk: 'D', desc: 'Cura automáticamente a los aliados heridos cercanos. Requiere Forja.' });
unit('obk', { k: 'unit', race: 'o', name: 'Berserker', hp: 560, arm: 1, dmg: [20, 26], rng: 0.6, cd: 1.3, spd: 3.2, r: 0.48, food: 3, g: 190, w: 30, t: 26, cls: 'melee', sight: 7, rage: 1, req: ['obs'], tier: 2, hk: 'Z', desc: 'Guerrero furioso: cuanta menos vida tiene, más daño hace. Requiere Forja.' });
unit('obr', { k: 'hero', race: 'o', name: 'Brujo', hp: 450, hpL: 70, mp: 380, mpL: 28, arm: 1, dmg: [20, 28], dmgL: 2.5, rng: 5.5, cd: 1.7, spd: 3.1, r: 0.45, food: 5, g: 425, w: 100, t: 45, cls: 'ranged', proj: 'magic', sight: 9, hitAir: 1, tier: 2, ab: ['curse', 'drain', 'quake'], hk: 'W', desc: 'Héroe oscuro. Maldice enemigos, roba vida y provoca terremotos. Requiere nivel 2 del edificio principal.' });
unit('swo', { k: 'sum', race: 'o', name: 'Lobo espiritual', hp: 300, arm: 1, dmg: [13, 16], rng: 0.6, cd: 1.3, spd: 3.8, r: 0.42, food: 0, cls: 'melee', sight: 7, life: 50 });

// ---------- MONSTRUOS NEUTRALES (dueño 9; no se mueven, defienden su campamento) ----------
unit('nbd', { k: 'unit', race: 'n', name: 'Bandido', hp: 270, arm: 0, dmg: [14, 18], rng: 5, cd: 1.6, spd: 3.0, r: 0.4, food: 0, cls: 'ranged', proj: 'bolt', sight: 8, hitAir: 1, bg: 18, xp: 30, desc: 'Ladrón armado con ballesta.' });
unit('nsp', { k: 'unit', race: 'n', name: 'Araña gigante', hp: 330, arm: 0, dmg: [14, 18], rng: 0.6, cd: 1.3, spd: 3.6, r: 0.5, food: 0, cls: 'melee', sight: 7, bg: 15, xp: 28, desc: 'Cazadora rápida de patas largas.' });
unit('nog', { k: 'unit', race: 'n', name: 'Ogro', hp: 780, arm: 1, dmg: [30, 38], rng: 0.8, cd: 1.9, spd: 2.7, r: 0.7, food: 0, cls: 'melee', sight: 7, bg: 40, xp: 70, desc: 'Bruto enorme con una maza.' });
unit('ngo', { k: 'unit', race: 'n', name: 'Gólem de roca', hp: 1200, arm: 3, dmg: [34, 42], rng: 0.8, cd: 2.2, spd: 2.4, r: 0.8, food: 0, cls: 'melee', sight: 6, bg: 70, xp: 120, desc: 'Guardián de piedra casi indestructible.' });

// ---------- EDIFICIOS ----------
function bld(key, o) { o.k = 'bld'; o.key = key; o.r = o.sz / 2; o.arm = o.arm == null ? 5 : o.arm; U[key] = o; }
bld('hth', { race: 'h', name: 'Ayuntamiento', sz: 4, hp: 1500, g: 385, w: 205, t: 90, food: 12, drop: 1, main: 1, t3: { dmg: [26, 34], rng: 8, cd: 1.3, proj: 'bolt', hitAir: 1, sight: 8 }, trains: ['hpe'], hk: 'A', desc: 'Edificio principal. Entrena campesinos y recibe recursos.' });
bld('hfa', { race: 'h', name: 'Granja', sz: 2, hp: 500, g: 80, w: 20, t: 25, food: 6, hk: 'G', desc: 'Da +6 de comida.' });
bld('hba', { race: 'h', name: 'Cuartel', sz: 3, hp: 1200, g: 160, w: 60, t: 45, trains: ['hft', 'hcb', 'hkn', 'hpr', 'hmg'], hk: 'C', desc: 'Entrena soldados, ballesteros, caballeros, sacerdotes y magos de batalla.' });
bld('hbs', { race: 'h', name: 'Herrería', sz: 3, hp: 1000, g: 140, w: 60, t: 40, res: ['melee', 'ranged', 'armor'], hk: 'H', desc: 'Investiga mejoras de armas y armaduras.' });
bld('hal', { race: 'h', name: 'Altar de héroes', sz: 3, hp: 900, g: 180, w: 50, t: 40, trains: ['hpa', 'hso', 'hrg'], altar: 1, hk: 'L', desc: 'Invoca y revive héroes.' });
bld('hav', { race: 'h', name: 'Aguilera', sz: 3, hp: 1000, g: 150, w: 140, t: 45, trains: ['hea'], req: ['hbs'], tier: 2, hk: 'E', desc: 'Entrena jinetes de águila. Requiere Herrería.' });
bld('hto', { race: 'h', name: 'Torre de guardia', sz: 2, hp: 550, g: 150, w: 80, t: 35, dmg: [20, 24], rng: 7, cd: 1.0, proj: 'bolt', hitAir: 1, sight: 7, hk: 'T', desc: 'Defensa que ataca a tierra y aire.' });
bld('hmk', { race: 'h', name: 'Mercado', sz: 3, hp: 900, g: 130, w: 30, t: 35, shop: 1, hk: 'M', desc: 'Vende equipamiento a los héroes cercanos.' });
bld('hwk', { race: 'h', name: 'Taller de asedio', sz: 3, hp: 1000, g: 170, w: 100, t: 45, trains: ['hca'], req: ['hbs'], tier: 2, hk: 'W', desc: 'Construye catapultas. Requiere Herrería.' });
bld('oth', { race: 'o', name: 'Fortaleza', sz: 4, hp: 1500, g: 385, w: 185, t: 90, food: 12, drop: 1, main: 1, t3: { dmg: [26, 34], rng: 8, cd: 1.3, proj: 'spear', hitAir: 1, sight: 8 }, trains: ['ope'], hk: 'F', desc: 'Edificio principal. Entrena peones y recibe recursos.' });
bld('ofa', { race: 'o', name: 'Madriguera', sz: 2, hp: 600, g: 80, w: 20, t: 25, food: 6, hk: 'M', desc: 'Da +6 de comida.' });
bld('oba', { race: 'o', name: 'Campamento de guerra', sz: 3, hp: 1200, g: 160, w: 60, t: 45, trains: ['ogr', 'osp', 'owr', 'opr', 'obk'], hk: 'C', desc: 'Entrena guerreros, lanceros, jinetes de lobo, curanderos y berserkers.' });
bld('obs', { race: 'o', name: 'Forja de guerra', sz: 3, hp: 1000, g: 140, w: 60, t: 40, res: ['melee', 'ranged', 'armor'], hk: 'G', desc: 'Investiga mejoras de armas y armaduras.' });
bld('oal', { race: 'o', name: 'Altar de héroes', sz: 3, hp: 900, g: 180, w: 50, t: 40, trains: ['obm', 'osh', 'obr'], altar: 1, hk: 'L', desc: 'Invoca y revive héroes.' });
bld('oav', { race: 'o', name: 'Nido de buitres', sz: 3, hp: 1000, g: 150, w: 140, t: 45, trains: ['ovr'], req: ['obs'], tier: 2, hk: 'N', desc: 'Entrena jinetes de buitre. Requiere Forja.' });
bld('oto', { race: 'o', name: 'Torre de vigía orca', sz: 2, hp: 550, g: 150, w: 80, t: 35, dmg: [20, 24], rng: 7, cd: 1.0, proj: 'spear', hitAir: 1, sight: 7, hk: 'T', desc: 'Defensa que ataca a tierra y aire.' });
bld('omk', { race: 'o', name: 'Bazar', sz: 3, hp: 900, g: 130, w: 30, t: 35, shop: 1, hk: 'B', desc: 'Vende equipamiento a los héroes cercanos.' });
bld('owk', { race: 'o', name: 'Taller de asedio orco', sz: 3, hp: 1000, g: 170, w: 100, t: 45, trains: ['oca'], req: ['obs'], tier: 2, hk: 'W', desc: 'Construye lanzarrocas. Requiere Forja.' });
bld('nsh', { race: 'n', name: 'Tienda del mercader', sz: 3, hp: 3000, g: 0, w: 0, t: 1, shop: 1, neutral: 1, desc: 'Vende objetos a los héroes de cualquier jugador. Las existencias son limitadas y se reponen con el tiempo.' });
U.mine = { k: 'mine', key: 'mine', name: 'Mina de oro', sz: 3, r: 1.5, hp: 12500, arm: 0 };

/* ---------- tipos de ataque y de armadura (multiplican el daño; los hechizos los ignoran) ---------- */
D.ATKN = { normal: 'Normal', pierce: 'Perforante', siege: 'Asedio', magic: 'Mágico', hero: 'Héroe' };
D.ARMN = { light: 'Ligera', medium: 'Media', heavy: 'Pesada', fort: 'Fortificada', hero: 'Héroe', unarm: 'Sin armadura' };
D.DMG = {
  normal: { light: 1.0, medium: 1.0, heavy: 1.0, fort: 0.7, hero: 1.0, unarm: 1.25 },
  pierce: { light: 1.25, medium: 1.0, heavy: 0.7, fort: 0.35, hero: 0.8, unarm: 1.25 },
  siege:  { light: 0.7, medium: 0.8, heavy: 0.9, fort: 1.6, hero: 0.5, unarm: 0.9 },
  magic:  { light: 1.0, medium: 0.9, heavy: 1.3, fort: 0.5, hero: 0.75, unarm: 1.1 },
  hero:   { light: 1.0, medium: 1.0, heavy: 1.0, fort: 0.6, hero: 1.0, unarm: 1.0 }
};
var TY = { hpe: ['normal', 'unarm'], hft: ['normal', 'medium'], hcb: ['pierce', 'light'], hkn: ['normal', 'heavy'], hea: ['normal', 'medium'], hpa: ['hero', 'hero'], hso: ['magic', 'hero'], swe: ['magic', 'light'], hpr: ['magic', 'light'], hmg: ['magic', 'light'], hrg: ['hero', 'hero'], hca: ['siege', 'medium'],
  ope: ['normal', 'unarm'], ogr: ['normal', 'medium'], osp: ['pierce', 'light'], owr: ['normal', 'medium'], ovr: ['normal', 'medium'], obm: ['hero', 'hero'], osh: ['magic', 'hero'], swo: ['normal', 'light'], opr: ['magic', 'light'], obk: ['normal', 'medium'], obr: ['magic', 'hero'], oca: ['siege', 'medium'] };
Object.keys(U).forEach(function (k) { var d = U[k], t = TY[k]; if (t) { d.atk = t[0]; d.at = t[1]; } else { d.at = 'fort'; if (d.dmg) d.atk = 'pierce'; } });
/* ---------- niveles del edificio principal ---------- */
D.TIERUP = [[320, 150, 55], [450, 250, 75]];          // oro, madera, tiempo para pasar al nivel 2 y al 3
D.TIERHP = [500, 700];                               // vida extra por nivel
D.TIERFOOD = 4;                                       // comida extra por nivel
D.TIERN = { h: ['Ayuntamiento', 'Fortaleza real', 'Castillo'], o: ['Fortaleza', 'Ciudadela', 'Ciudadela de guerra'] };
D.TIERDESC = ['', 'Desbloquea caballería, voladoras y el taller de asedio. +500 de vida, +1 de armadura y +4 de comida.', 'El edificio principal dispara a los enemigos. +700 de vida, +1 de armadura y +4 de comida.'];
/* ---------- campamentos neutrales (nivel 1 a 3) ---------- */
D.CAMPS = { 1: ['nsp', 'nsp', 'nbd'], 2: ['nog', 'nbd', 'nbd', 'nsp'], 3: ['ngo', 'nog', 'nbd', 'nbd'] };
D.CAMPLOOT = { 1: ['pot', 'mpot'], 2: ['claws', 'ring', 'boots'], 3: ['amulet', 'claws', 'ring', 'boots'] };
D.SHOPSTOCK = 3; D.SHOPREST = 45;                    // existencias por objeto y segundos por reposición
D.TYPES = Object.keys(U);           // índice de tipo para la red
D.TIDX = {}; D.TYPES.forEach(function (k, i) { D.TIDX[k] = i; });

/* ---------- habilidades de héroes (Q nivel 1, W nivel 3, E nivel 5) ---------- */
D.AB = {
  holy:    { name: 'Luz sagrada', hk: 'Q', lv: 1, mana: 65, cd: 6, rng: 7, tgt: 'ally', desc: 'Cura a una unidad aliada (200 + 40 por nivel).' },
  prot:    { name: 'Aura de protección', hk: 'W', lv: 3, passive: 1, desc: 'Los aliados cercanos ganan +3 de armadura.' },
  shield:  { name: 'Escudo divino', hk: 'E', lv: 5, mana: 50, cd: 40, tgt: 'none', desc: 'El Paladín es invulnerable durante 8 segundos.' },
  fire:    { name: 'Lluvia de fuego', hk: 'Q', lv: 1, mana: 90, cd: 10, rng: 9, rad: 3, tgt: 'point', desc: 'Tres oleadas de fuego en un área (40 + 8 por nivel cada una).' },
  clarity: { name: 'Aura de claridad', hk: 'W', lv: 3, passive: 1, desc: 'Los aliados cercanos recuperan maná más rápido.' },
  elem:    { name: 'Elemental de agua', hk: 'E', lv: 5, mana: 125, cd: 25, tgt: 'none', desc: 'Invoca un elemental de agua durante 60 segundos.' },
  whirl:   { name: 'Torbellino', hk: 'Q', lv: 1, mana: 80, cd: 12, rad: 3.2, tgt: 'none', desc: 'Daña a los enemigos terrestres cercanos (80 + 15 por nivel).' },
  warcry:  { name: 'Grito de guerra', hk: 'W', lv: 3, passive: 1, desc: 'Los aliados cercanos hacen +15% de daño.' },
  crit:    { name: 'Golpe crítico', hk: 'E', lv: 5, passive: 1, desc: '20% de probabilidad de hacer daño ×2,5.' },
  chain:   { name: 'Rayo encadenado', hk: 'Q', lv: 1, mana: 100, cd: 9, rng: 8, tgt: 'enemy', desc: 'Rayo que salta a 3 enemigos más (100 + 20 por nivel).' },
  wolves:  { name: 'Lobos espirituales', hk: 'W', lv: 3, mana: 75, cd: 30, tgt: 'none', desc: 'Invoca 2 lobos durante 50 segundos.' },
  frost:   { name: 'Flecha helada', hk: 'Q', lv: 1, mana: 70, cd: 8, rng: 8, tgt: 'enemy', desc: 'Daña (60 + 15 por nivel) y ralentiza al objetivo un 50% durante 5 segundos.' },
  evade:   { name: 'Evasión', hk: 'W', lv: 3, passive: 1, desc: '20% de probabilidad de esquivar los ataques físicos.' },
  volley:  { name: 'Salva de flechas', hk: 'E', lv: 5, mana: 150, cd: 45, rng: 9, tgt: 'none', desc: 'Dispara a 6 enemigos cercanos (120 + 20 por nivel cada uno).' },
  curse:   { name: 'Maldición', hk: 'Q', lv: 1, mana: 60, cd: 10, rng: 7, tgt: 'enemy', desc: 'El objetivo recibe 30% más de daño durante 12 segundos.' },
  drain:   { name: 'Drenar vida', hk: 'W', lv: 3, passive: 1, desc: 'Recupera el 20% del daño que hace como vida.' },
  quake:   { name: 'Terremoto', hk: 'E', lv: 5, mana: 175, cd: 50, rng: 9, rad: 5, tgt: 'point', desc: 'Cuatro sacudidas en un área (60 + 10 por nivel cada una) que aturden a los enemigos terrestres.' },
  aheal:   { name: 'Curación ancestral', hk: 'E', lv: 5, mana: 120, cd: 20, rad: 6, tgt: 'none', desc: 'Cura a los aliados cercanos (150 + 20 por nivel).' }
};
D.XPLV = [0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400];  // xp para nivel 1..10
D.HEROMAX = 10;

/* ---------- mejoras de herrería / forja ---------- */
D.UP = {
  melee:  { name: 'Armas cuerpo a cuerpo', hk: 'Z', desc: '+2 de daño a unidades cuerpo a cuerpo por nivel.' },
  ranged: { name: 'Armas a distancia', hk: 'X', desc: '+2 de daño a unidades a distancia y voladoras por nivel.' },
  armor:  { name: 'Armadura', hk: 'V', desc: '+2 de armadura a todas las unidades por nivel.' }
};
D.UPCOST = [[100, 50, 35], [175, 175, 45], [250, 300, 55]];  // oro, madera, tiempo por nivel 1..3

/* ---------- objetos (equipamiento) ---------- */
D.IT = {
  pot:    { name: 'Poción de vida', g: 150, use: 'hp', v: 400, hk: 'Q', desc: 'Recupera 400 de vida. Se consume.' },
  mpot:   { name: 'Poción de maná', g: 120, use: 'mp', v: 150, hk: 'W', desc: 'Recupera 150 de maná. Se consume.' },
  claws:  { name: 'Garras de ataque', g: 300, dmg: 6, hk: 'E', desc: '+6 de daño.' },
  ring:   { name: 'Anillo de protección', g: 250, arm: 3, hk: 'R', desc: '+3 de armadura.' },
  boots:  { name: 'Botas de velocidad', g: 250, spd: 0.6, hk: 'A', desc: '+20% de velocidad de movimiento.' },
  amulet: { name: 'Amuleto de vida', g: 350, hp: 150, hk: 'S', desc: '+150 de vida máxima.' }
};
D.ITKEYS = Object.keys(D.IT);
D.SHOPRANGE = 9;
D.AI = {
  e: { name: 'Fácil',   every: 2.0, workers: 9,  first: 20, grow: 6, upgrades: 0, bars: 1, reserve: 0.6, siege: 0, tier: 1, expand: 0 },
  n: { name: 'Normal',  every: 1.0, workers: 12, first: 24, grow: 6, upgrades: 1, bars: 1, reserve: 0.3, siege: 2, tier: 2, expand: 1 },
  d: { name: 'Difícil', every: 0.6, workers: 14, first: 26, grow: 8, upgrades: 1, bars: 2, reserve: 0.1, siege: 4, tier: 3, expand: 1 }
};

/* ---------- mapas (se dibuja la mitad del equipo 1 y se refleja para el equipo 2) ---------- */
D.MAPS = [
  { id: 0, name: 'Valle del Bosque', theme: 'forest', seed: 1234567,
    desc: 'Bosques antiguos, caminos de piedra y un lago central con dos pasos. Equipo 1 al oeste, equipo 2 al este.',
    starts: [{ x: 18, z: 60, md: [-1, 0] }, { x: 18, z: 96, md: [-1, 0] }, { x: 18, z: 26, md: [-1, 0] }, { x: 46, z: 112, md: [0, 1] }],
    exp: [{ x: 64, z: 26 }, { x: 40, z: 74 }],
    water: [{ x: 64, z: 64, r: 8.5 }, { x: 38, z: 32, r: 3.2 }],
    rocks: [{ x: 50, z: 46, r: 2.6 }, { x: 34, z: 86, r: 2.4 }, { x: 54, z: 76, r: 2.0 }, { x: 14, z: 12, r: 2.8 }],
    forests: [
      { x: 42, z: 40, r: 5.5 }, { x: 38, z: 100, r: 4.5 }, { x: 56, z: 86, r: 4.5 },
      { x: 50, z: 14, r: 5.2 }, { x: 80, z: 36, r: 4.5 }, { x: 30, z: 8, r: 4.5 },
      { x: 26, z: 44, r: 3.2 }, { x: 48, z: 58, r: 2.8 }, { x: 76, z: 14, r: 3.6 }
    ],
    camps: [{ x: 32, z: 50, lv: 1 }, { x: 64, z: 94, lv: 2 }, { x: 52, z: 8, lv: 3 }],
    shops: [{ x: 64, z: 44 }],
    roads: [
      [[18, 26], [34, 24], [52, 28], [64, 26]],
      [[18, 60], [34, 58], [48, 50], [64, 44]],
      [[18, 96], [32, 82], [40, 74]],
      [[46, 112], [50, 96], [64, 86], [64, 76]],
      [[64, 26], [64, 44], [52, 56], [40, 74]]
    ],
    lines: [] },
  { id: 1, name: 'Tundra Helada', theme: 'snow', seed: 7654321,
    desc: 'Un río glaciar serpenteante con tres puentes de madera y piedra. Equipo 1 al norte, equipo 2 al sur.',
    starts: [{ x: 60, z: 18, md: [0, -1] }, { x: 96, z: 18, md: [0, -1] }, { x: 26, z: 18, md: [0, -1] }, { x: 16, z: 48, md: [-1, 0] }],
    exp: [{ x: 42, z: 46 }, { x: 98, z: 44 }],
    water: [{ x: 46, z: 26, r: 2.5 }],
    rocks: [{ x: 78, z: 40, r: 2.7 }, { x: 30, z: 34, r: 2.5 }, { x: 108, z: 30, r: 2.6 }, { x: 44, z: 54, r: 2.1 }],
    forests: [
      { x: 78, z: 22, r: 4.5 }, { x: 44, z: 18, r: 3.6 }, { x: 116, z: 40, r: 4.8 },
      { x: 58, z: 48, r: 3.4 }, { x: 28, z: 50, r: 3.2 }, { x: 88, z: 48, r: 3.2 },
      { x: 12, z: 20, r: 4.2 }
    ],
    river: { z0: 61, z1: 66, waveAmp: 2.4, waveFreq: 0.055, bridges: true, gaps: [[13, 21], [59, 68], [106, 114]] },
    camps: [{ x: 60, z: 36, lv: 1 }, { x: 14, z: 34, lv: 2 }, { x: 112, z: 10, lv: 3 }],
    shops: [{ x: 64, z: 40 }],
    roads: [
      [[26, 18], [17, 32], [16, 48], [17, 63]],
      [[60, 18], [64, 30], [64, 40], [64, 63]],
      [[96, 18], [106, 32], [110, 48], [110, 63]],
      [[42, 46], [52, 40], [64, 40], [82, 44], [98, 44]]
    ],
    lines: [] },
  { id: 2, name: 'Dunas Rojas', theme: 'desert', seed: 2468135,
    desc: 'Cañón rojizo con cresta diagonal, tres desfiladeros y oasis de palmeras. Equipo 1 al noroeste, equipo 2 al sureste.',
    starts: [{ x: 20, z: 28, md: [-1, 0] }, { x: 54, z: 16, md: [0, -1] }, { x: 16, z: 62, md: [-1, 0] }, { x: 88, z: 16, md: [0, -1] }],
    exp: [{ x: 44, z: 50 }, { x: 70, z: 34 }],
    water: [{ x: 34, z: 42, r: 3.6 }, { x: 68, z: 16, r: 2.6 }],
    rocks: [{ x: 36, z: 78, r: 3.2 }, { x: 102, z: 34, r: 3.4 }, { x: 22, z: 86, r: 2.5 }, { x: 78, z: 26, r: 2.1 }],
    forests: [
      { x: 30, z: 10, r: 3.6 }, { x: 8, z: 86, r: 4.5 }, { x: 110, z: 12, r: 3.8 },
      { x: 60, z: 46, r: 3.2 }, { x: 38, z: 42, r: 2.2 }, { x: 10, z: 40, r: 3.0 }
    ],
    ridge: { gaps: [[41, 51], [59, 68], [76, 86]] },
    camps: [{ x: 28, z: 52, lv: 1 }, { x: 60, z: 30, lv: 2 }, { x: 100, z: 8, lv: 3 }],
    shops: [{ x: 54, z: 56 }],
    roads: [
      [[20, 28], [32, 30], [44, 50], [46, 81]],
      [[54, 16], [62, 32], [70, 34], [64, 63]],
      [[16, 62], [30, 62], [44, 50], [54, 56], [64, 63]],
      [[88, 16], [84, 30], [81, 46]]
    ],
    lines: [] },
  { id: 3, name: 'Bosque del Crepúsculo', theme: 'highland', seed: 9081723,
    desc: 'Tierras altas otoñales bañadas por luz dorada, lagos gemelos y tres puentes sobre el canal. Equipo 1 al norte, equipo 2 al sur.',
    starts: [{ x: 32, z: 18, md: [0, -1] }, { x: 64, z: 18, md: [0, -1] }, { x: 96, z: 18, md: [0, -1] }, { x: 20, z: 42, md: [-1, 0] }],
    exp: [{ x: 36, z: 46 }, { x: 92, z: 44 }],
    water: [{ x: 42, z: 64, r: 6.5 }, { x: 86, z: 64, r: 6.5 }],
    rocks: [{ x: 64, z: 48, r: 2.3 }, { x: 18, z: 26, r: 2.4 }, { x: 112, z: 28, r: 2.8 }],
    forests: [
      { x: 48, z: 24, r: 4.0 }, { x: 80, z: 24, r: 4.0 }, { x: 110, z: 44, r: 4.4 },
      { x: 16, z: 54, r: 3.4 }, { x: 52, z: 40, r: 3.2 }, { x: 76, z: 40, r: 3.2 }
    ],
    river: { z0: 62, z1: 65, waveAmp: 1.5, waveFreq: 0.08, bridges: true, gaps: [[20, 29], [59, 68], [98, 107]] },
    camps: [{ x: 48, z: 46, lv: 1 }, { x: 108, z: 12, lv: 2 }, { x: 82, z: 10, lv: 3 }],
    shops: [{ x: 64, z: 36 }],
    roads: [
      [[32, 18], [26, 34], [24, 63]],
      [[64, 18], [64, 36], [64, 63]],
      [[96, 18], [102, 34], [102, 63]],
      [[20, 42], [36, 46], [64, 36], [92, 44], [102, 44]]
    ],
    lines: [] },
  { id: 4, name: 'Garganta de Basalto', theme: 'volcanic', seed: 5511993,
    desc: 'Desfiladero de obsidiana y magma apagado con caldera central y rutas gemelas de flanqueo. Equipo 1 al oeste, equipo 2 al este.',
    starts: [{ x: 18, z: 28, md: [-1, 0] }, { x: 18, z: 62, md: [-1, 0] }, { x: 18, z: 96, md: [-1, 0] }, { x: 44, z: 112, md: [0, 1] }],
    exp: [{ x: 42, z: 38 }, { x: 64, z: 22 }],
    water: [{ x: 64, z: 64, r: 9.0 }],
    rocks: [
      { x: 46, z: 54, r: 3.4 }, { x: 46, z: 74, r: 3.4 }, { x: 64, z: 38, r: 2.8 },
      { x: 34, z: 16, r: 2.6 }, { x: 28, z: 112, r: 3.2 }
    ],
    forests: [
      { x: 36, z: 46, r: 3.2 }, { x: 36, z: 82, r: 3.2 }, { x: 54, z: 12, r: 4.0 },
      { x: 78, z: 16, r: 3.6 }, { x: 60, z: 108, r: 3.8 }
    ],
    camps: [{ x: 32, z: 62, lv: 1 }, { x: 64, z: 86, lv: 2 }, { x: 48, z: 10, lv: 3 }],
    shops: [{ x: 64, z: 48 }],
    roads: [
      [[18, 28], [42, 38], [64, 22]],
      [[18, 62], [32, 62], [42, 38], [64, 48]],
      [[18, 96], [38, 92], [44, 112]],
      [[44, 112], [64, 96], [64, 82]],
      [[64, 22], [64, 48]]
    ],
    lines: [] },
  { id: 5, name: 'Ciudadela Real', theme: 'forest', seed: 8824197,
    desc: 'Una gran ciudad amurallada con catedral, fortaleza, academia, mercado, plaza con fuente y calles de casas. Cuatro puertas monumentales abren el paso al corazón del castillo.',
    starts: [{ x: 18, z: 64, md: [-1, 0] }, { x: 20, z: 24, md: [-1, 0] }, { x: 20, z: 104, md: [-1, 0] }, { x: 50, z: 114, md: [0, 1] }],
    exp: [{ x: 64, z: 20 }, { x: 38, z: 22 }],
    water: [{ x: 28, z: 42, r: 2.8 }],
    rocks: [{ x: 32, z: 14, r: 2.4 }, { x: 14, z: 42, r: 2.2 }, { x: 28, z: 86, r: 2.3 }],
    forests: [
      { x: 12, z: 12, r: 4.5 }, { x: 26, z: 8, r: 4.0 }, { x: 10, z: 82, r: 4.2 },
      { x: 30, z: 114, r: 4.5 }, { x: 12, z: 116, r: 4.2 }, { x: 76, z: 12, r: 4.0 },
      { x: 46, z: 12, r: 3.8 }
    ],
    camps: [{ x: 32, z: 48, lv: 1 }, { x: 32, z: 80, lv: 2 }, { x: 56, z: 10, lv: 3 }],
    shops: [{ x: 64, z: 32 }],
    roads: [
      [[18, 64], [32, 64], [42, 64]],
      [[20, 24], [32, 34], [32, 48], [32, 64]],
      [[20, 104], [32, 94], [32, 80], [32, 64]],
      [[50, 114], [58, 100], [64, 92], [64, 86]],
      [[64, 20], [64, 32], [64, 42]]
    ],
    lines: [] }
];

root.D = D;
})(typeof window !== 'undefined' ? window : globalThis);
