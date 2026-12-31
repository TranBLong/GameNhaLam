import Phaser from 'phaser'
import { MAP_HEIGHT, MAP_WIDTH, ROAD_Y } from '../config'

type Point = { x: number; y: number }
const HOUSE_LAYOUTS: Point[][] = [
  [{ x: 520, y: 350 }, { x: 1140, y: 820 }, { x: 1960, y: 330 }, { x: 2700, y: 820 }],
  [{ x: 760, y: 820 }, { x: 1450, y: 330 }, { x: 2240, y: 810 }],
  [{ x: 430, y: 800 }, { x: 1020, y: 330 }, { x: 1770, y: 820 }, { x: 2540, y: 340 }],
]
const BARRIERS: Point[][] = [
  [{ x: 820, y: ROAD_Y }, { x: 1580, y: ROAD_Y + 100 }, { x: 2390, y: ROAD_Y - 110 }],
  [{ x: 600, y: ROAD_Y - 100 }, { x: 1250, y: ROAD_Y + 100 }, { x: 2040, y: ROAD_Y }],
  [{ x: 920, y: ROAD_Y + 100 }, { x: 1710, y: ROAD_Y - 100 }, { x: 2600, y: ROAD_Y }],
]

// TODO: SPEC chưa nêu tọa độ công trình và vật cản; các khối này là bố cục tạm.
export class Chapter4Environment {
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = []

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  ) {}

  drawCity(segment: number): void {
    this.clear()
    this.drawRoad()
    const layout = segment % HOUSE_LAYOUTS.length
    HOUSE_LAYOUTS[layout].forEach((point, index) => {
      const mirrored = segment % 2 === 0 ? point : { x: MAP_WIDTH - point.x, y: point.y }
      this.drawHouse(mirrored, index)
    })
    BARRIERS[layout].forEach((point, index) => {
      const mirrored = segment % 2 === 0 ? point : { x: MAP_WIDTH - point.x, y: point.y }
      this.addBlock(mirrored.x, mirrored.y, index % 2 === 0 ? 74 : 112, 42, 0x514c43)
    })
    this.addLabel(MAP_WIDTH - 180, ROAD_Y - 200, `Khu phố ${segment + 1}`)
  }

  drawStation(): void {
    this.clear()
    this.drawRoad()
    this.addBlock(MAP_WIDTH / 2, ROAD_Y - 120, MAP_WIDTH, 12, 0x373832)
    this.addBlock(MAP_WIDTH / 2, ROAD_Y + 120, MAP_WIDTH, 12, 0x373832)
    this.addBlock(90, ROAD_Y, 12, 252, 0x373832)
    this.addBlock(MAP_WIDTH - 90, ROAD_Y, 12, 252, 0x373832)
    this.addBlock(MAP_WIDTH / 2, 500, MAP_WIDTH - 200, 20, 0x55534a, false)
    this.addBlock(MAP_WIDTH / 2, 540, MAP_WIDTH - 200, 20, 0x55534a, false)
    for (let x = 300; x < MAP_WIDTH - 300; x += 460) {
      const uncovered = Math.abs(x - MAP_WIDTH / 2) < 230
      this.addBlock(
        x, ROAD_Y, 430, uncovered ? 12 : 150,
        uncovered ? 0x6a6252 : 0x47564a, false,
      )
      this.addLabel(x, ROAD_Y - 28, uncovered ? 'Toa trống' : 'Toa tàu')
    }
    this.addBlock(260, 260, 380, 45, 0x5d5c52, false)
    this.addLabel(260, 260, 'Nhà ga')
  }

  drawWreck(): void {
    this.clear()
    this.drawRoad()
    this.addBlock(MAP_WIDTH / 2, ROAD_Y, 500, 110, 0x59463d, false)
    this.addLabel(MAP_WIDTH / 2, ROAD_Y - 75, 'Tàu gặp nạn')
  }

  destroy(): void {
    this.clear()
  }

  private drawRoad(): void {
    this.objects.push(this.scene.add.rectangle(
      0, 0, MAP_WIDTH, MAP_HEIGHT, 0x33382f,
    ).setOrigin(0).setDepth(-5))
    this.objects.push(this.scene.add.rectangle(
      0, ROAD_Y - 185, MAP_WIDTH, 370, 0x48453e,
    ).setOrigin(0).setDepth(-4))
    for (let x = 60; x < MAP_WIDTH; x += 140) {
      this.objects.push(this.scene.add.rectangle(x, ROAD_Y, 72, 5, 0xbbb18d).setDepth(-3))
    }
  }

  private drawHouse(point: Point, index: number): void {
    const { x, y } = point
    this.objects.push(this.scene.add.rectangle(x, y, 170, 130, 0x665c50).setDepth(-2))
    this.objects.push(this.scene.add.rectangle(x, y - 62, 174, 14, 0x332f2a).setDepth(-1))
    this.objects.push(this.scene.add.rectangle(x - 58, y + 18, 20, 32, 0x1d2421).setDepth(1))
    this.objects.push(this.scene.add.rectangle(x + 48, y - 12, 30, 22, 0x718b86).setDepth(1))
    this.addBlock(x, y - 62, 174, 12, 0x332f2a)
    this.addBlock(x - 82, y, 12, 130, 0x332f2a)
    this.addBlock(x + 82, y, 12, 130, 0x332f2a)
    this.addBlock(x - 46, y + 62, 78, 12, 0x332f2a)
    this.addBlock(x + 50, y + 62, 66, 12, 0x332f2a)
    this.addLabel(x, y - 16, `Nhà ${index + 1}`)
  }

  private addBlock(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
    collidable = true,
  ): void {
    const block = this.scene.add.rectangle(x, y, width, height, color).setDepth(2)
    this.objects.push(block)
    if (!collidable) return
    this.scene.physics.add.existing(block, true)
    this.colliders.push(this.scene.physics.add.collider(this.player, block))
  }

  private addLabel(x: number, y: number, text: string): void {
    this.objects.push(this.scene.add.text(x, y, text, {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#eee7d8',
      backgroundColor: '#171b20',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setDepth(3))
  }

  private clear(): void {
    this.colliders.forEach((collider) => collider.destroy())
    this.colliders.length = 0
    this.objects.forEach((object) => object.destroy())
    this.objects.length = 0
  }
}
