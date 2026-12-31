import Phaser from 'phaser'
import {
  CHAPTER1_AMMO_MAGAZINES,
  CHAPTER1_FOOD_ITEMS,
  CHAPTER1_FUEL_CANS,
  FOOD_HP_RESTORE,
  ITEM_WEIGHTS_KG,
  MAP_WIDTH,
  PLAYER_MAX_INVENTORY_KG,
  ROAD_HEIGHT,
  ROAD_Y,
} from '../config'
import { createWorldItem, ITEM_LABELS } from './InventoryItems'
import type { Item, ItemKind, WorldItem } from './InventoryItems'
import { InventoryMenu } from './InventoryMenu'

export class InventorySystem {
  private readonly worldItems: WorldItem[] = []
  private readonly items: Item[] = []
  private nextId = 0
  private readonly menu: InventoryMenu
  private message = 'Nhấn I mở túi'
  isOpen = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly onEatFood: () => void,
    private readonly onGunPickup: () => void,
    private readonly onGunDrop: () => void,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.keyI = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I)
    this.menu = new InventoryMenu(scene, (id, button) => this.handleItemClick(id, button))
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
      this.worldItems.push(createWorldItem(this.scene, { id: this.nextId++, kind }, x, y))
    })
  }

  placeGunNearPlayer(): void {
    // TODO: specify Glock's chapter location in SPEC.md.
    this.worldItems.push(createWorldItem(
      this.scene,
      { id: this.nextId++, kind: 'gun' },
      this.player.x + this.player.displayWidth / 2,
      this.player.y,
    ))
  }

  update(canPickUp = true): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyI)) {
      this.toggle()
    }
    if (canPickUp && !this.isOpen && Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.pickupNearest()
    }
  }

  close(): void { this.isOpen = false; this.menu.close() }

  private get weight(): number {
    return this.items.reduce((total, item) => total + ITEM_WEIGHTS_KG[item.kind], 0)
  }

  private toggle(): void {
    this.isOpen = !this.isOpen
    if (this.isOpen) {
      this.drawMenu()
    } else {
      this.menu.close()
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
    if (nearest.kind === 'gun') {
      this.onGunPickup()
    }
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

  get hasFuelCan(): boolean { return this.items.some((item) => item.kind === 'fuel') }
  consumeFuelCan(): boolean { return this.consumeItem('fuel') }
  consumeAmmoMagazine(): boolean { return this.consumeItem('ammo') }

  private consumeItem(kind: 'fuel' | 'ammo'): boolean {
    const item = this.items.find((candidate) => candidate.kind === kind)
    if (!item) return false
    this.items.splice(this.items.indexOf(item), 1)
    this.message = `Đã dùng ${ITEM_LABELS[kind]}`
    if (this.isOpen) this.drawMenu()
    return true
  }

  private drawMenu(): void {
    this.menu.show(
      this.weight,
      this.items.map((item) => ({
        id: item.id,
        label: ITEM_LABELS[item.kind],
        weight: ITEM_WEIGHTS_KG[item.kind],
      })),
    )
  }

  private handleItemClick(id: number, button: number): void {
    const item = this.items.find((candidate) => candidate.id === id)
    if (!item) {
      return
    }
    if (button === 2 && item.kind === 'food') {
      this.consumeFood(item)
    } else if (button === 0) {
      this.dropItem(item)
    }
  }

  private consumeFood(item: Item): void {
    this.items.splice(this.items.indexOf(item), 1)
    this.onEatFood()
    this.message = `Đã ăn dưa hấu: +${FOOD_HP_RESTORE} HP`
    this.drawMenu()
  }

  private dropItem(item: Item): void {
    this.items.splice(this.items.indexOf(item), 1)
    if (item.kind === 'gun') {
      this.onGunDrop()
    }
    const x = Phaser.Math.Clamp(
      this.player.x + this.player.displayWidth,
      this.player.displayWidth,
      MAP_WIDTH - this.player.displayWidth,
    )
    this.worldItems.push(createWorldItem(this.scene, item, x, this.player.y))
    this.message = `Đã vứt ${ITEM_LABELS[item.kind]}`
    this.drawMenu()
  }
}
