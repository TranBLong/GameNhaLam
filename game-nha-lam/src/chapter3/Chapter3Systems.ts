import type Phaser from 'phaser'
import type { ChapterRunState } from '../ChapterRunState'
import { FlashlightSystem } from '../chapter1/FlashlightSystem'
import { GunSystem } from '../chapter1/GunSystem'
import { InventorySystem } from '../chapter1/InventorySystem'
import type { WorldItemState } from '../chapter1/InventoryItems'
import { MonsterSystem } from '../chapter1/MonsterSystem'
import { PhoneSystem } from '../chapter1/PhoneSystem'
import { PlayerControls } from '../chapter1/PlayerControls'
import { VehicleSystem } from '../chapter1/VehicleSystem'
import { FOOD_HP_RESTORE } from '../config'
import { BeastBoss } from './BeastBoss'

export type Chapter3Systems = {
  controls: PlayerControls
  phone: PhoneSystem
  gun: GunSystem
  inventory: InventorySystem
  monsters: MonsterSystem
  vehicle: VehicleSystem
  flashlight: FlashlightSystem
  boss?: BeastBoss
}

export function createChapter3Systems(
  scene: Phaser.Scene,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  state?: ChapterRunState,
  worldItems?: WorldItemState[],
  bossDefeated = false,
): Chapter3Systems {
  const controls = new PlayerControls(scene, player)
  let inventory: InventorySystem | undefined
  const phone = new PhoneSystem(scene, player, () => inventory?.isOpen ?? false, state?.phone)
  const monsters = new MonsterSystem(scene, player, phone, false, [])
  const gun = new GunSystem(
    scene,
    player,
    () => inventory?.consumeAmmoMagazine() ?? false,
    () => (inventory?.isOpen ?? false) || monsters.isPlayerStunned,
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
    undefined,
    worldItems,
  )
  inventory = inventorySystem
  const vehicle = new VehicleSystem(
    scene,
    player,
    () => inventory?.hasFuelCan ?? false,
    () => inventory?.consumeFuelCan() ?? false,
    state?.vehicle,
  )
  const boss = bossDefeated
    ? undefined
    : new BeastBoss(scene, player, phone, (duration) => monsters.applyStun(duration))
  return {
    controls,
    phone,
    gun,
    inventory: inventorySystem,
    monsters,
    vehicle,
    flashlight: new FlashlightSystem(scene, player),
    boss,
  }
}
