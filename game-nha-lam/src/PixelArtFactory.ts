import Phaser from 'phaser'

export function createPixelArtTextures(scene: Phaser.Scene): void {
  createPlayerTextures(scene)
  createMonsterTextures(scene)
  createBossTextures(scene)
  createItemTextures(scene)
  createVehicleTextures(scene)
  createEnvironmentTextures(scene)
}

function box(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  color: number,
): void {
  graphics.fillStyle(color, 1)
  graphics.fillRect(x, y, width, height)
}

function createPlayerTextures(scene: Phaser.Scene): void {
  const keys = ['player', 'player-idle', 'player-walk', 'player-run', 'player-dash', 'player-hit']
  keys.forEach((key, index) => {
    const graphics = scene.add.graphics()
    box(graphics, 11, 4, 10, 8, 0x3b2c2b)
    box(graphics, 13, 2, 6, 3, 0x17191c)
    box(graphics, 10, 12, 12, 15, index === 5 ? 0xa94b45 : 0x4f6570)
    box(graphics, 8, 15, 5, 11, 0xb5a48f)
    box(graphics, 19, 15, 5, 11, 0xb5a48f)
    box(graphics, 12, 27, 3, 13, 0x25272a)
    box(graphics, 17, 27, 3, 13, 0x25272a)
    if (index === 3) {
      box(graphics, 5, 20, 5, 3, 0xb5a48f)
      box(graphics, 22, 20, 5, 3, 0xb5a48f)
    }
    if (index === 4) box(graphics, 2, 18, 28, 4, 0x83968d)
    box(graphics, 10, 12, 12, 3, 0x2d3c43)
    graphics.generateTexture(key, 32, 40)
    graphics.destroy()
  })
}

function createMonsterTextures(scene: Phaser.Scene): void {
  const variants = [
    ['monster', 0x5a2734, 0x8f4a52],
    ['monster-alert', 0x74303a, 0xb35a5e],
    ['weakest', 0x3f1830, 0x9b273d],
  ] as const
  variants.forEach(([key, dark, light]) => {
    const graphics = scene.add.graphics()
    box(graphics, 12, 4, 12, 8, dark)
    box(graphics, 8, 12, 20, 15, light)
    box(graphics, 4, 16, 6, 12, dark)
    box(graphics, 26, 16, 6, 12, dark)
    box(graphics, 9, 27, 6, 9, dark)
    box(graphics, 21, 27, 6, 9, dark)
    box(graphics, 10, 8, 3, 3, 0xe4c1b8)
    box(graphics, 23, 8, 3, 3, 0xe4c1b8)
    graphics.generateTexture(key, 36, 36)
    graphics.destroy()
  })
}

function createBossTextures(scene: Phaser.Scene): void {
  const bosses = [
    ['armor-boss', 0x59676d, 0xa7b1a8],
    ['beast-boss', 0x3d1f2b, 0x9a3d57],
    ['huge-boss', 0x2b1d38, 0x79508d],
    ['obsidian-boss', 0x17171a, 0x57505e],
  ] as const
  bosses.forEach(([key, dark, light]) => {
    const graphics = scene.add.graphics()
    box(graphics, 20, 4, 40, 24, dark)
    box(graphics, 12, 24, 56, 44, light)
    box(graphics, 4, 36, 12, 34, dark)
    box(graphics, 64, 36, 12, 34, dark)
    box(graphics, 20, 68, 16, 20, dark)
    box(graphics, 44, 68, 16, 20, dark)
    box(graphics, 24, 12, 8, 8, 0xe9dfb7)
    box(graphics, 48, 12, 8, 8, 0xe9dfb7)
    graphics.generateTexture(key, 80, 88)
    graphics.destroy()
  })
}

function createItemTextures(scene: Phaser.Scene): void {
  const items = [
    ['item-food', 0x3f7d45, 0x9ab45b],
    ['item-fuel', 0x9b6330, 0xd4a24b],
    ['item-ammo', 0x65707a, 0xc7ced1],
    ['item-gun', 0x34383c, 0x92989a],
    ['item-battery', 0x31556a, 0x78b0b8],
  ] as const
  items.forEach(([key, dark, light]) => {
    const graphics = scene.add.graphics()
    box(graphics, 6, 8, 20, 20, dark)
    box(graphics, 10, 4, 12, 6, light)
    box(graphics, 8, 12, 16, 4, light)
    box(graphics, 12, 18, 8, 6, dark)
    graphics.generateTexture(key, 32, 32)
    graphics.destroy()
  })
}

function createVehicleTextures(scene: Phaser.Scene): void {
  const graphics = scene.add.graphics()
  box(graphics, 4, 14, 56, 22, 0x526a7a)
  box(graphics, 14, 6, 34, 12, 0x354a55)
  box(graphics, 18, 8, 26, 8, 0x91a4a1)
  box(graphics, 8, 34, 10, 6, 0x17191c)
  box(graphics, 46, 34, 10, 6, 0x17191c)
  box(graphics, 2, 18, 6, 14, 0x6f302f)
  graphics.generateTexture('vehicle', 64, 40)
  graphics.destroy()
}

function createEnvironmentTextures(scene: Phaser.Scene): void {
  const textures = [
    ['tree-pine', 0x1d3328, 0x45664d],
    ['tree-dead', 0x3a3028, 0x716150],
  ] as const
  textures.forEach(([key, dark, light], index) => {
    const graphics = scene.add.graphics()
    box(graphics, 23, 30, 10, 38, dark)
    box(graphics, 10, 8, 36, 18, light)
    box(graphics, 4, 26, 48, 18, light)
    if (index === 1) {
      box(graphics, 20, 12, 6, 22, dark)
      box(graphics, 26, 20, 20, 5, dark)
    }
    graphics.generateTexture(key, 56, 68)
    graphics.destroy()
  })
  const rock = scene.add.graphics()
  box(rock, 6, 18, 36, 18, 0x4b4b45)
  box(rock, 12, 10, 24, 24, 0x69685e)
  box(rock, 18, 8, 10, 6, 0x858176)
  rock.generateTexture('rock', 48, 36)
  rock.destroy()
}
