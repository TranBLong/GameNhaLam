import type Phaser from 'phaser'
import type { ChapterRunState } from '../ChapterRunState'
import { FlashlightSystem } from '../chapter1/FlashlightSystem'
import { GunSystem } from '../chapter1/GunSystem'
import { InventorySystem } from '../chapter1/InventorySystem'
import { MonsterSystem } from '../chapter1/MonsterSystem'
import { PhoneSystem } from '../chapter1/PhoneSystem'
import { PlayerControls } from '../chapter1/PlayerControls'
import {
  CHAPTER5_GUN_FIRE_INTERVAL_SECONDS,
  CHAPTER5_PLAYER_SPEED_MULTIPLIER,
  CHAPTER5_VISION_MULTIPLIER,
  FOOD_HP_RESTORE,
} from '../config'
import { Chapter5Horde } from './Chapter5Horde'

export type Chapter5Systems = {
  controls: PlayerControls
  phone: PhoneSystem
  gun: GunSystem
  inventory: InventorySystem
  monsters: MonsterSystem
  horde: Chapter5Horde
  flashlight: FlashlightSystem
}

export function createChapter5Systems(
  scene: Phaser.Scene,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  state: ChapterRunState,
  onRetry: () => void,
  isChapterEnding: () => boolean,
): Chapter5Systems {
  const controls = new PlayerControls(scene, player, CHAPTER5_PLAYER_SPEED_MULTIPLIER)
  let inventory: InventorySystem | undefined
  const phone = new PhoneSystem(
    scene,
    player,
    () => isChapterEnding() || (inventory?.isOpen ?? false),
    state.phone,
    true,
    onRetry,
  )
  const monsters = new MonsterSystem(scene, player, phone, false, [])
  const gun = new GunSystem(
    scene,
    player,
    () => inventory?.consumeAmmoMagazine() ?? false,
    () => isChapterEnding() || (inventory?.isOpen ?? false) || monsters.isPlayerStunned,
    () => phone.isGameOver,
    state.gun,
    CHAPTER5_GUN_FIRE_INTERVAL_SECONDS,
  )
  inventory = new InventorySystem(
    scene,
    player,
    () => phone.heal(FOOD_HP_RESTORE),
    () => gun.pickup(),
    () => gun.drop(),
    state.inventory,
  )
  const horde = new Chapter5Horde(scene, player, phone, monsters)
  return {
    controls,
    phone,
    gun,
    inventory,
    monsters,
    horde,
    flashlight: new FlashlightSystem(scene, player, CHAPTER5_VISION_MULTIPLIER),
  }
}
