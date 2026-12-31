import Phaser from 'phaser'
import { MAP_HEIGHT, MAP_WIDTH, ROAD_HEIGHT, ROAD_Y } from './config'

export function drawTemporaryMap(scene: Phaser.Scene): void {
  const coastal = scene.scene.key === 'Chapter2'
  scene.add.rectangle(MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH, MAP_HEIGHT,
    coastal ? 0x1f3432 : 0x263629).setDepth(-5)
  scene.add.rectangle(MAP_WIDTH / 2, ROAD_Y, MAP_WIDTH, ROAD_HEIGHT,
    coastal ? 0x3d4a49 : 0x3d3d3d).setDepth(-4)
  scene.add.rectangle(MAP_WIDTH / 2, ROAD_Y - ROAD_HEIGHT / 2 + 16, MAP_WIDTH, 32,
    coastal ? 0x263f3d : 0x313d31).setDepth(-3)
  for (let x = 40; x < MAP_WIDTH; x += 420) {
    const y = ROAD_Y - ROAD_HEIGHT / 2 - 28
    scene.add.image(x, y, 'tree-pine').setDepth(-2).setScale(0.8)
    scene.add.image(x + 90, y + 18, 'tree-dead').setDepth(-2).setScale(0.65)
  }
  for (let x = 250; x < MAP_WIDTH; x += 520) {
    scene.add.image(x, ROAD_Y + ROAD_HEIGHT / 2 - 18, 'rock')
      .setDepth(-2).setScale(0.7)
  }
  for (let x = 40; x < MAP_WIDTH; x += 160) {
    scene.add.rectangle(x, ROAD_Y, 72, 4, coastal ? 0xd1c9a5 : 0xf4d35e).setDepth(-1)
  }
  for (let x = 200; x < MAP_WIDTH; x += 400) {
    scene.add.image(x, ROAD_Y - 160, 'road-marker').setDepth(0)
  }
}
