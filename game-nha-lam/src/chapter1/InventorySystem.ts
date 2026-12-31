import Phaser from 'phaser'
import {
  AMMO_PER_MAGAZINE, CHAPTER1_AMMO_MAGAZINES, CHAPTER1_FOOD_ITEMS,
  CHAPTER1_FUEL_CANS, GAME_HEIGHT, GAME_WIDTH, ITEM_WEIGHTS_KG, MAP_WIDTH,
  FOOD_HP_RESTORE, GAME_HEIGHT, GAME_WIDTH, ITEM_WEIGHTS_KG, MAP_WIDTH,
  PLAYER_MAX_INVENTORY_KG, ROAD_HEIGHT, ROAD_Y,
} from '../config'

type ItemKind = 'food' | 'fuel' | 'ammo'
type Item = { id: number; kind: ItemKind }
type WorldItem = Item & {
  marker: Phaser.GameObjects.Arc
  label: Phaser.GameObjects.Text
}

const ITEM_LABELS: Record<ItemKind, string> = {
  food: 'Dưa hấu',
  fuel: 'Can xăng',
  ammo: `Băng đạn x${AMMO_PER_MAGAZINE}`,
}

const ITEM_COLORS: Record<ItemKind, number> = {
  food: 0x4ca64c,
  fuel: 0xc98b38,
  ammo: 0xb9c0c8,
}

export class InventorySystem {
  private readonly worldItems: WorldItem[] = []
  private readonly items: Item[] = []
  private nextId = 0
  private menu?: Phaser.GameObjects.Container
  private message = 'Nhấn I mở túi'
  isOpen = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly onEatFood: () => void,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.keyI = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I)
  }

  private readonly keyE: Phaser.Input.Keyboard.Key
  private readonly keyI: Phaser.Input.Keyboard.Key

  get status(): string {
    return `E nhặt | I túi | ${this.weight.toFixed(1)} / ${PLAYER_MAX_INVENTORY_KG} kg | ${this.message}`
  }

  scatterChapterItems(): void {
    const kinds: ItemKind[] = [
      ...Array.from({ length: CHAPTER1_FUEL_CANS }, () => 'fuel' as const),
      ...Array.from({ length: CHAPTER1_FOOD_ITEMS }, () => 'food' as const),
      ...Array.from({ length: CHAPTER1_AMMO_MAGAZINES }, () => 'ammo' as const),
    ]
    kinds.forEach((kind, index) => {
      const x = (MAP_WIDTH * (index + 1)) / (kinds.length + 1)
      const y =
        kind === 'ammo'
          ? ROAD_Y + ROAD_HEIGHT
          : ROAD_Y + (index % 2 === 0 ? -ROAD_HEIGHT / 3 : ROAD_HEIGHT / 3)
      this.createWorldItem({ id: this.nextId++, kind }, x, y)
    })
  }

  update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
      this.toggle()
    }
    if (!this.isOpen && Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.pickupNearest()
    }
  }

  private get weight(): number {
    return this.items.reduce((total, item) => total + ITEM_WEIGHTS_KG[item.kind], 0)
  }

  private toggle(): void {
    this.isOpen = !this.isOpen
    if (this.isOpen) {
      this.drawMenu()
    } else {
      this.menu?.destroy()
      this.menu = undefined
    }
  }

  private pickupNearest(): void {
    let nearest: WorldItem | undefined
    let nearestDistance = Number.POSITIVE_INFINITY
    for (const item of this.worldItems) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        item.marker.x,
        item.marker.y,
      )
      if (
        distance <= this.player.displayWidth / 2 + item.marker.radius &&
        distance < nearestDistance
      ) {
        nearest = item
        nearestDistance = distance
      }
    }
    if (!nearest) {
      this.message = 'Không có vật phẩm gần đây'
      return
    }
    if (this.weight + ITEM_WEIGHTS_KG[nearest.kind] > PLAYER_MAX_INVENTORY_KG) {
      this.message = 'Túi đã đầy'
      return
    }
    this.items.push({ id: nearest.id, kind: nearest.kind })
    this.removeWorldItem(nearest)
    this.message = `Đã nhặt ${ITEM_LABELS[nearest.kind]}`
    if (this.isOpen) {
      this.drawMenu()
    }
  }

  private removeWorldItem(item: WorldItem): void {
    this.worldItems.splice(this.worldItems.indexOf(item), 1)
    item.marker.destroy()
    item.label.destroy()
  }

  private drawMenu(): void {
    this.menu?.destroy()
    const left = GAME_WIDTH / 2 - 300
    const top = GAME_HEIGHT / 2 - 170
    const children: Phaser.GameObjects.GameObject[] = [
      this.scene.add.rectangle(left, top, 600, 340, 0x171b20, 0.96).setOrigin(0),
      this.scene.add.text(left + 24, top + 18, `Túi đồ: ${this.weight.toFixed(1)} / ${PLAYER_MAX_INVENTORY_KG} kg`, { fontFamily: 'monospace', fontSize: '22px', color: '#ffffff' }),
      this.scene.add.text(left + 24, top + 52, `Chuột trái: vứt | Chuột phải vào dưa: ăn (+${FOOD_HP_RESTORE} HP)`, { fontFamily: 'monospace', fontSize: '16px', color: '#d0d5da' }),
    ]
    this.items.forEach((item, index) => {
      const row = this.scene.add
        .text(left + 24, top + 92 + index * 30, `${ITEM_LABELS[item.kind]} — ${ITEM_WEIGHTS_KG[item.kind]} kg`, {
          fontFamily: 'monospace', fontSize: '18px', color: '#f5f2e9',
        })
        .setInteractive({ useHandCursor: true })
      row.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (pointer.button === 2 && item.kind === 'food') {
          this.consumeFood(item)
        } else if (pointer.button === 0) {
          this.dropItem(item)
        }
      })
      children.push(row)
    })
    this.menu = this.scene.add
      .container(0, 0, children)
      .setScrollFactor(0)
      .setDepth(15)
  }

  private consumeFood(item: Item): void {
    this.items.splice(this.items.indexOf(item), 1)
    this.onEatFood()
    this.message = `Đã ăn dưa hấu: +${FOOD_HP_RESTORE} HP`
    this.drawMenu()
  }

  private dropItem(item: Item): void {
    this.items.splice(this.items.indexOf(item), 1)
    const x = Phaser.Math.Clamp(
      this.player.x + this.player.displayWidth,
      this.player.displayWidth,
      MAP_WIDTH - this.player.displayWidth,
    )
    this.createWorldItem(item, x, this.player.y)
    this.message = `Đã vứt ${ITEM_LABELS[item.kind]}`
    this.drawMenu()
  }

  private createWorldItem(item: Item, x: number, y: number): void {
    const marker = this.scene.add.circle(x, y, 12, ITEM_COLORS[item.kind]).setDepth(2)
    const label = this.scene.add
      .text(x, y + 18, ITEM_LABELS[item.kind], {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#111111',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(2)
    this.worldItems.push({ ...item, marker, label })
  }
}
