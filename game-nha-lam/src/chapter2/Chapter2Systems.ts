import Phaser from 'phaser'
import { ArmorBoss } from './ArmorBoss'
import { FlashlightSystem } from '../chapter1/FlashlightSystem'
import { GunSystem } from '../chapter1/GunSystem'
import { InventorySystem } from '../chapter1/InventorySystem'
import type { WorldItemState } from '../chapter1/InventoryItems'
import { MonsterSystem } from '../chapter1/MonsterSystem'
import { PhoneSystem } from '../chapter1/PhoneSystem'
import { PlayerControls } from '../chapter1/PlayerControls'
import { VehicleSystem } from '../chapter1/VehicleSystem'
import type { ChapterRunState } from '../ChapterRunState'
import {
  CHAPTER2_AMMO_MAGAZINES,
  CHAPTER2_FIRST_HOUSE_FOOD_ITEMS,
  CHAPTER2_FOOD_ITEMS,
  CHAPTER2_FUEL_CANS,
  CHAPTER2_LANDMARK_XS,
  CHAPTER2_LANDMARK_Y,
  CHAPTER2_MONSTER_COUNT,
  FOOD_HP_RESTORE,
  MAP_WIDTH,
  ROAD_HEIGHT,
  ROAD_Y,
} from '../config'

export type Chapter2Systems = {
  controls: PlayerControls
  phone: PhoneSystem
  gun: GunSystem
  inventory: InventorySystem
  monsters: MonsterSystem
  vehicle: VehicleSystem
  boss: ArmorBoss
  flashlight: FlashlightSystem
}

export function createChapter2Systems(
  scene: Phaser.Scene,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  state?: ChapterRunState,
  worldItems?: WorldItemState[],
): Chapter2Systems {
  const controls = new PlayerControls(scene, player)
  let inventory: InventorySystem | undefined
  let monsters: MonsterSystem | undefined
  const phone = new PhoneSystem(scene, player, () => inventory?.isOpen ?? false, state?.phone)
  const gun = new GunSystem(
    scene,
    player,
    () => inventory?.consumeAmmoMagazine() ?? false,
    () => (inventory?.isOpen ?? false) || monsters?.isPlayerStunned === true,
    () => phone.isGameOver,
    state?.gun,
  )
  const inventorySystem = new InventorySystem(
    scene,
    player,
    () => phone.heal(FOOD_HP_RESTORE),
    () => gun.pickup(),
    () => gun.drop(),
    state?.inventory,
    'Cá khô',
    worldItems,
  )
  inventory = inventorySystem
  if (!worldItems) {
    inventorySystem.scatterItems(
      CHAPTER2_FUEL_CANS,
      CHAPTER2_FOOD_ITEMS - CHAPTER2_FIRST_HOUSE_FOOD_ITEMS,
      CHAPTER2_AMMO_MAGAZINES,
    )
    inventorySystem.addWorldItem(
      'food',
      CHAPTER2_LANDMARK_XS[0],
      CHAPTER2_LANDMARK_Y,
    )
  }
  const monsterPositions = Array.from({ length: CHAPTER2_MONSTER_COUNT }, (_, index) => ({
    x: (MAP_WIDTH * (index + 1)) / (CHAPTER2_MONSTER_COUNT + 1),
    y: ROAD_Y + (index % 2 === 0 ? -ROAD_HEIGHT / 4 : ROAD_HEIGHT / 4),
  }))
  const monsterSystem = new MonsterSystem(scene, player, phone, false, monsterPositions)
  monsters = monsterSystem
  const vehicle = new VehicleSystem(
    scene,
    player,
    () => inventory?.hasFuelCan ?? false,
    () => inventory?.consumeFuelCan() ?? false,
    state?.vehicle,
  )
  const boss = new ArmorBoss(scene, player, phone, (duration) => monsterSystem.applyStun(duration))
  const flashlight = new FlashlightSystem(scene, player)
  return {
    controls,
    phone,
    gun,
    inventory: inventorySystem,
    monsters: monsterSystem,
    vehicle,
    boss,
    flashlight,
  }
}
