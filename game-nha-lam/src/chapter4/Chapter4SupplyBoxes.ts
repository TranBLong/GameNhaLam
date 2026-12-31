import Phaser from 'phaser'
import type { Item } from '../chapter1/InventoryItems'
import type { InventorySystem } from '../chapter1/InventorySystem'
import type { WorldItemState } from '../chapter1/InventoryItems'
import {
  CHAPTER4_SUPPLY_BOX_AMMO_MAGAZINES,
  CHAPTER4_SUPPLY_BOX_FOOD_ITEMS,
} from '../config'
import { supplyBoxPosition } from './Chapter4Items'

export class Chapter4SupplyBoxes {
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private readonly box: Phaser.GameObjects.Rectangle
  private readonly label: Phaser.GameObjects.Text
  private readonly position: { x: number; y: number }
  private nextItemId: number

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly inventory: InventorySystem,
    private readonly segment: number,
    private readonly opened: boolean[],
    private readonly keyE: Phaser.Input.Keyboard.Key,
    carried: Item[],
    activeItems: WorldItemState[],
    worldItems: WorldItemState[][],
  ) {
    this.position = supplyBoxPosition(segment)
    this.nextItemId = [
      ...carried.map((item) => item.id),
      ...activeItems.map((item) => item.id),
      ...worldItems.flatMap((items) => items.map((item) => item.id)),
    ].reduce((max, id) => Math.max(max, id + 1), 0)
    this.box = scene.add.rectangle(
      this.position.x, this.position.y, 30, 24, opened[segment] ? 0x514b43 : 0xa1733d,
    ).setDepth(3)
    this.label = scene.add.text(
      this.position.x, this.position.y - 22,
      opened[segment] ? 'Đã mở' : 'Hộp tiếp tế',
      { fontFamily: 'monospace', fontSize: '12px', color: '#ffffff' },
    ).setOrigin(0.5).setDepth(4)
    this.objects.push(this.box, this.label)
  }

  update(): boolean {
    if (this.opened[this.segment] || Phaser.Math.Distance.Between(
      this.player.x, this.player.y, this.position.x, this.position.y,
    ) > this.player.displayWidth / 2 + 12 || !Phaser.Input.Keyboard.JustDown(this.keyE)) {
      return false
    }
    this.opened[this.segment] = true
    this.box.setFillStyle(0x514b43)
    this.label.setText('Đã mở')
    // TODO: SPEC không chỉ rõ hộp nào có đạn hay thức ăn; phân bố xen kẽ tạm thời.
    const items: Array<'ammo' | 'food'> = this.segment % 2 === 0
      ? Array(CHAPTER4_SUPPLY_BOX_AMMO_MAGAZINES).fill('ammo')
      : Array(CHAPTER4_SUPPLY_BOX_FOOD_ITEMS).fill('food')
    items.forEach((kind, index) => {
      this.inventory.addWorldItem(kind, this.position.x + index * 22, this.position.y, this.nextItemId++)
    })
    return true
  }

  destroy(): void {
    this.objects.forEach((object) => object.destroy())
    this.objects.length = 0
  }
}
