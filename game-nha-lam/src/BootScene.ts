import Phaser from 'phaser'
import { Chapter2CheckpointStore } from './chapter2/Chapter2CheckpointStore'

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    this.createTexture('player', 28, 28, 0xe8d7c2)
    this.createTexture('road-marker', 12, 12, 0xf4d35e)
    const checkpoint = new Chapter2CheckpointStore().load()
    this.scene.start(checkpoint ? 'Chapter2' : 'Chapter1', checkpoint ?? undefined)
  }

  private createTexture(
    key: string,
    width: number,
    height: number,
    color: number,
  ): void {
    const graphics = this.add.graphics()
    graphics.fillStyle(color, 1)
    graphics.fillRect(0, 0, width, height)
    graphics.generateTexture(key, width, height)
    graphics.destroy()
  }
}
