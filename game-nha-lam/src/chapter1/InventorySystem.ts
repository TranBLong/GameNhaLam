import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import {
  CHAPTER1_AMMO_MAGAZINES,
  CHAPTER1_FOOD_ITEMS,
  CHAPTER1_FUEL_CANS,
  FOOD_HP_RESTORE,
  ITEM_WEIGHTS_KG,
  MAP_WIDTH,
  PLAYER_MAX_INVENTORY_KG,
} from '../config'
import { ITEM_LABELS } from './InventoryItems'
import type { Item, ItemKind, ItemLabels, WorldItem, WorldItemState } from './InventoryItems'
import { InventoryMenu } from './InventoryMenu'
import { WorldItemStore } from './WorldItemStore'

export class InventorySystem {
  private readonly worldItems: WorldItemStore
  private readonly items: Item[] = []
  private readonly menu: InventoryMenu
  private readonly itemLabels: ItemLabels
  private message = 'Nhấn I mở túi'
  isOpen = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly onEatFood: () => void,
    private readonly onGunPickup: () => void,
    private readonly onGunDrop: () => void,
    initialItems: Item[] = [],
    foodLabel = ITEM_LABELS.food,
    initialWorldItems: WorldItemState[] = [],
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.keyI = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I)
    this.items.push(...initialItems.map((item) => ({ ...item })))
    this.itemLabels = { ...ITEM_LABELS, food: foodLabel }
    this.worldItems = new WorldItemStore(
      scene,
      player,
      this.itemLabels,
      this.items,
      initialWorldItems,
    )
    this.menu = new InventoryMenu(scene, (id, button) => this.handleItemClick(id, button))
  }

  private readonly keyE: Phaser.Input.Keyboard.Key
  private readonly keyI: Phaser.Input.Keyboard.Key

  get status(): string {
    return `E nhặt | I túi | ${this.weight.toFixed(1)} / ${PLAYER_MAX_INVENTORY_KG} kg | ${this.message}`
  }

  scatterChapterItems(): void {
    this.scatterItems(CHAPTER1_FUEL_CANS, CHAPTER1_FOOD_ITEMS, CHAPTER1_AMMO_MAGAZINES)
  }

  scatterItems(fuelCans: number, foodItems: number, ammoMagazines: number): void {
    this.worldItems.scatter(fuelCans, foodItems, ammoMagazines)
  }

  addWorldItem(kind: ItemKind, x: number, y: number, id?: number): WorldItem {
    return this.worldItems.add(kind, x, y, id)
  }

  get carriedItems(): Item[] {
    return this.items.map((item) => ({ ...item }))
  }

  get remainingWorldItems(): WorldItemState[] {
    return this.worldItems.state
  }

  restoreWorldItems(items: WorldItemState[]): void {
    this.worldItems.replace(items)
  }

  placeGunNearPlayer(): void {
    // TODO: specify Glock's chapter location in SPEC.md.
    this.worldItems.add(
      'gun',
      this.player.x + this.player.displayWidth / 2,
      this.player.y,
    )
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
      audioManager.playSfx('pickup', 250)
      this.drawMenu()
    } else {
      this.menu.close()
    }
  }

  private pickupNearest(): void {
    const nearest = this.worldItems.findNearest()
    if (!nearest) {
      this.message = 'Không có vật phẩm gần đây'
      return
    }
    if (this.weight + ITEM_WEIGHTS_KG[nearest.kind] > PLAYER_MAX_INVENTORY_KG) {
      this.message = 'Túi đã đầy'
      return
    }
    this.items.push({ id: nearest.id, kind: nearest.kind })
    audioManager.playSfx('pickup', 120)
    if (nearest.kind === 'gun') {
      this.onGunPickup()
    }
    this.removeWorldItem(nearest)
    this.message = `Đã nhặt ${this.itemLabels[nearest.kind]}`
    if (this.isOpen) {
      this.drawMenu()
    }
  }

  private removeWorldItem(item: WorldItem): void {
    this.worldItems.remove(item)
  }

  get hasFuelCan(): boolean { return this.items.some((item) => item.kind === 'fuel') }
  get hasBackupBatteryPack(): boolean { return this.items.some((item) => item.kind === 'battery') }
  consumeFuelCan(): boolean { return this.consumeItem('fuel') }
  consumeAmmoMagazine(): boolean { return this.consumeItem('ammo') }
  consumeBackupBatteryPack(): boolean { return this.consumeItem('battery') }

  private consumeItem(kind: 'fuel' | 'ammo' | 'battery'): boolean {
    const item = this.items.find((candidate) => candidate.kind === kind)
    if (!item) return false
    this.items.splice(this.items.indexOf(item), 1)
    this.message = `Đã dùng ${this.itemLabels[kind]}`
    if (this.isOpen) this.drawMenu()
    return true
  }

  private drawMenu(): void {
    this.menu.show(
      this.weight,
      this.items.map((item) => ({
        id: item.id,
        label: this.itemLabels[item.kind],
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
    audioManager.playSfx('pickup', 250)
    this.onEatFood()
    this.message = `Đã ăn ${this.itemLabels.food}: +${FOOD_HP_RESTORE} HP`
    this.drawMenu()
  }
  private dropItem(item: Item): void {
    this.items.splice(this.items.indexOf(item), 1)
    audioManager.playSfx('pickup', 250)
    if (item.kind === 'gun') {
      this.onGunDrop()
    }
    const x = Phaser.Math.Clamp(
      this.player.x + this.player.displayWidth,
      this.player.displayWidth,
      MAP_WIDTH - this.player.displayWidth,
    )
    this.worldItems.add(item.kind, x, this.player.y, item.id)
    this.message = `Đã vứt ${this.itemLabels[item.kind]}`
    this.drawMenu()
  }
}
