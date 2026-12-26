export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type WeaponId = 'pistol' | 'shotgun' | 'smg';

export type EnemyArchetype = 'thug' | 'shooter' | 'enforcer';

export type PickupKind = 'cash' | 'medkit' | 'armor' | 'ammo' | 'food';

export type VehicleKind = 'muscle' | 'sedan' | 'suv';

export type DistrictId = 'plaza' | 'bazaar' | 'docks' | 'industrial' | 'safehouse';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  role: string;
  keyHint: string;
  damage: number;
  pellets: number;
  spreadRad: number;
  fireCooldown: number;
  range: number;
  knockback: number;
  hitstop: number;
  ammoPerShot: number;
  infiniteAmmo: boolean;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: {
    id: 'pistol',
    name: '9mm Pistol',
    role: 'Precise Sidearm',
    keyHint: '1',
    damage: 28,
    pellets: 1,
    spreadRad: 0.03,
    fireCooldown: 0.24,
    range: 42,
    knockback: 4.5,
    hitstop: 0.02,
    ammoPerShot: 0,
    infiniteAmmo: true,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Pump Shotgun',
    role: 'Heavy Spread',
    keyHint: '2',
    damage: 18,
    pellets: 5,
    spreadRad: 0.26,
    fireCooldown: 0.68,
    range: 20,
    knockback: 11,
    hitstop: 0.045,
    ammoPerShot: 1,
    infiniteAmmo: false,
  },
  smg: {
    id: 'smg',
    name: 'Street SMG',
    role: 'Rapid Fire',
    keyHint: '3',
    damage: 15,
    pellets: 1,
    spreadRad: 0.09,
    fireCooldown: 0.09,
    range: 34,
    knockback: 2.5,
    hitstop: 0.012,
    ammoPerShot: 1,
    infiniteAmmo: false,
  },
};

export interface RectCollider {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
  kind: 'building' | 'landmark' | 'container' | 'stall' | 'wall';
  color?: string;
}

export interface RoadSegment {
  x: number;
  z: number;
  width: number;
  depth: number;
  axis: 'x' | 'z';
}

export interface TreeSpot {
  x: number;
  z: number;
  scale: number;
  rot: number;
}

export interface LampSpot {
  x: number;
  z: number;
  rotY: number;
}

export interface ContractZone {
  id: string;
  label: string;
  district: DistrictId;
  x: number;
  z: number;
  radius: number;
  rewardCash: number;
  rewardRespect: number;
  heatGain: number;
  guardArchetypes: EnemyArchetype[];
  completed: boolean;
}

export interface VehicleSpawn {
  id: string;
  kind: VehicleKind;
  x: number;
  z: number;
  rotY: number;
  color: string;
}

export interface PickupSpawn {
  kind: PickupKind;
  x: number;
  z: number;
  value: number;
}

export interface WorldLayout {
  islandRadius: number;
  playRadius: number;
  roads: RoadSegment[];
  colliders: RectCollider[];
  trees: TreeSpot[];
  lamps: LampSpot[];
  rocks: TreeSpot[];
  safehouse: { x: number; z: number; radius: number };
  playerSpawn: { x: number; z: number; rotY: number };
  clockTower: { x: number; z: number };
  vehicles: VehicleSpawn[];
  pickups: PickupSpawn[];
  contracts: ContractZone[];
}

export interface VehicleSimState {
  id: string;
  kind: VehicleKind;
  x: number;
  z: number;
  rotY: number;
  speed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  color: string;
}

export interface EnemySimState {
  id: number;
  archetype: EnemyArchetype;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  radius: number;
  state: 'chase' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  attackCooldown: number;
  hitFlash: number;
  koTimer: number;
  hasToken: boolean;
  strafeSign: number;
  aimAngle: number;
  contractId: string | null;
}

export interface PlayerHudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  energy: number;
  maxEnergy: number;
  cash: number;
  respect: number;
  bestRespect: number;
  heat: number;
  kills: number;
  contractsDone: number;
  contractsTotal: number;
  survivalSeconds: number;
  weapon: WeaponId;
  shotgunAmmo: number;
  smgAmmo: number;
  inVehicle: boolean;
  vehicleName: string;
  vehicleHp: number;
  vehicleMaxHp: number;
  speedKmh: number;
  nearVehiclePrompt: boolean;
  nearSafehouse: boolean;
  activeContractLabel: string;
  activeContractProgress: number; // 0..1
  shopOpen: boolean;
  muted: boolean;
  districtName: string;
  timeOfDayLabel: string;
  statusBanner: string;
  lastError: string | null;
}

export interface ShopItem {
  id: 'medkit' | 'armor' | 'food' | 'ammo' | 'repair';
  label: string;
  effect: string;
  cost: number;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'medkit', label: 'Medkit', effect: '+50 HP', cost: 120 },
  { id: 'armor', label: 'Kevlar Vest', effect: '+50 Armor', cost: 160 },
  { id: 'food', label: 'Masala Chai & Meal', effect: '+65 Energy', cost: 60 },
  { id: 'ammo', label: 'Ammo Pack', effect: '+12 Shotgun · +60 SMG', cost: 140 },
  { id: 'repair', label: 'Garage Tune-Up', effect: 'Restore All Nearby Cars', cost: 180 },
];

export interface PersistedRecords {
  bestRespect: number;
  bestSurvivalSeconds: number;
  totalContractsEver: number;
}

export const INITIAL_HUD_SNAPSHOT: PlayerHudSnapshot = {
  phase: 'title',
  hp: 100,
  maxHp: 100,
  armor: 40,
  maxArmor: 100,
  energy: 100,
  maxEnergy: 100,
  cash: 150,
  respect: 0,
  bestRespect: 0,
  heat: 0,
  kills: 0,
  contractsDone: 0,
  contractsTotal: 4,
  survivalSeconds: 0,
  weapon: 'pistol',
  shotgunAmmo: 16,
  smgAmmo: 90,
  inVehicle: false,
  vehicleName: '',
  vehicleHp: 100,
  vehicleMaxHp: 100,
  speedKmh: 0,
  nearVehiclePrompt: false,
  nearSafehouse: false,
  activeContractLabel: '',
  activeContractProgress: 0,
  shopOpen: false,
  muted: false,
  districtName: 'Clock Tower Plaza',
  timeOfDayLabel: 'Dusk',
  statusBanner: '',
  lastError: null,
};
