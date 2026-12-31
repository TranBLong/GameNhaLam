import Phaser from 'phaser'
import { createPixelArtTextures } from './PixelArtFactory'

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot')
  }

  create(): void {
    createPixelArtTextures(this)
    this.createTexture('road-marker', 12, 12, 0xf4d35e)
    this.scene.start('MainMenu')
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
