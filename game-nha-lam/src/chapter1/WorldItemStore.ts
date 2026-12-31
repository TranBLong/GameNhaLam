import Phaser from 'phaser'
import { MAP_WIDTH, ROAD_HEIGHT, ROAD_Y } from '../config'
import { createWorldItem } from './InventoryItems'
import type { Item, ItemKind, ItemLabels, WorldItem, WorldItemState } from './InventoryItems'

export class WorldItemStore {
  private readonly items: WorldItem[] = []
  private nextId = 0

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly labels: ItemLabels,
    carriedItems: Item[],
    initialWorldItems: WorldItemState[] = [],
  ) {
    this.nextId = carriedItems.reduce((nextId, item) => Math.max(nextId, item.id + 1), 0)
    initialWorldItems.forEach((item) => this.add(item.kind, item.x, item.y, item.id))
  }

  scatter(fuelCans: number, foodItems: number, ammoMagazines: number): void {
    const kinds: ItemKind[] = [
      ...Array.from({ length: fuelCans }, () => 'fuel' as const),
      ...Array.from({ length: foodItems }, () => 'food' as const),
      ...Array.from({ length: ammoMagazines }, () => 'ammo' as const),
    ]
    kinds.forEach((kind, index) => {
      const x = (MAP_WIDTH * (index + 1)) / (kinds.length + 1)
      const y = kind === 'ammo'
        ? ROAD_Y + ROAD_HEIGHT
        : ROAD_Y + (index % 2 === 0 ? -ROAD_HEIGHT / 3 : ROAD_HEIGHT / 3)
      this.add(kind, x, y)
    })
  }

  add(kind: ItemKind, x: number, y: number, id?: number): WorldItem {
    const itemId = id ?? this.nextId
    this.nextId = Math.max(this.nextId, itemId + 1)
    const item = createWorldItem(this.scene, { id: itemId, kind }, x, y, this.labels)
    this.items.push(item)
    return item
  }

  findNearest(): WorldItem | undefined {
    let nearest: WorldItem | undefined
    let nearestDistance = Number.POSITIVE_INFINITY
    for (const item of this.items) {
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
    return nearest
  }

  remove(item: WorldItem): void {
    this.items.splice(this.items.indexOf(item), 1)
    item.marker.destroy()
    item.visual.destroy()
    item.label.destroy()
  }

  replace(items: WorldItemState[]): void {
    this.items.slice().forEach((item) => this.remove(item))
    items.forEach((item) => this.add(item.kind, item.x, item.y, item.id))
  }

  get state(): WorldItemState[] {
    return this.items.map((item) => ({
      id: item.id,
      kind: item.kind,
      x: item.marker.x,
      y: item.marker.y,
    }))
  }
}
