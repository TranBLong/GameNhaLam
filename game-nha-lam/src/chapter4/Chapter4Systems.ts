import type Phaser from 'phaser'
import type { ChapterRunState } from '../ChapterRunState'
import { FlashlightSystem } from '../chapter1/FlashlightSystem'
import { GunSystem } from '../chapter1/GunSystem'
import { InventorySystem } from '../chapter1/InventorySystem'
import { MonsterSystem } from '../chapter1/MonsterSystem'
import { PhoneSystem } from '../chapter1/PhoneSystem'
import { PlayerControls } from '../chapter1/PlayerControls'
import type { WorldItemState } from '../chapter1/InventoryItems'
import { FOOD_HP_RESTORE } from '../config'

export type Chapter4Systems = {
  controls: PlayerControls
  phone: PhoneSystem
  gun: GunSystem
  inventory: InventorySystem
  monsters: MonsterSystem
  flashlight: FlashlightSystem
}

export function createChapter4Systems(
  scene: Phaser.Scene,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  state: ChapterRunState,
  worldItems: WorldItemState[],
  onRetry: () => void,
): Chapter4Systems {
  const controls = new PlayerControls(scene, player)
  let inventory: InventorySystem | undefined
  const phone = new PhoneSystem(
    scene,
    player,
    () => inventory?.isOpen ?? false,
    state.phone,
    true,
    onRetry,
  )
  const monsters = new MonsterSystem(scene, player, phone, false, [])
  const gun = new GunSystem(
    scene,
    player,
    () => inventory?.consumeAmmoMagazine() ?? false,
    () => (inventory?.isOpen ?? false) || monsters.isPlayerStunned,
    () => phone.isGameOver,
    state.gun,
  )
  inventory = new InventorySystem(
    scene,
    player,
    () => phone.heal(FOOD_HP_RESTORE),
    () => gun.pickup(),
    () => gun.drop(),
    state.inventory,
    undefined,
    worldItems,
  )
  return {
    controls,
    phone,
    gun,
    inventory,
    monsters,
    flashlight: new FlashlightSystem(scene, player),
  }
}
