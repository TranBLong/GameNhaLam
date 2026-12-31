import Phaser from 'phaser'
import { BOSS_DETECTION_RADIUS_PX } from './config'

export function isBossPlayerDetected(
  boss: Phaser.GameObjects.Container,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
): boolean {
  return Phaser.Math.Distance.Between(boss.x, boss.y, player.x, player.y) <=
    BOSS_DETECTION_RADIUS_PX
}
