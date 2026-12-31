import Phaser from 'phaser'
import { MAP_HEIGHT, MAP_WIDTH, ROAD_HEIGHT, ROAD_Y } from './config'

export function drawTemporaryMap(scene: Phaser.Scene): void {
  scene.add.rectangle(MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH, MAP_HEIGHT, 0x263629)
    .setDepth(-2)
  scene.add.rectangle(MAP_WIDTH / 2, ROAD_Y, MAP_WIDTH, ROAD_HEIGHT, 0x3d3d3d)
    .setDepth(-1)
  for (let x = 40; x < MAP_WIDTH; x += 160) {
    scene.add.rectangle(x, ROAD_Y, 72, 6, 0xf4d35e).setDepth(0)
  }
  for (let x = 200; x < MAP_WIDTH; x += 400) {
    scene.add.image(x, ROAD_Y - 160, 'road-marker').setDepth(0)
  }
}
