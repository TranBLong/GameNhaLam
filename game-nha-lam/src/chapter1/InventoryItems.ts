import type Phaser from 'phaser'
import { AMMO_PER_MAGAZINE } from '../config'

export type ItemKind = 'food' | 'fuel' | 'ammo' | 'gun' | 'battery'
export type Item = { id: number; kind: ItemKind }
export type WorldItemState = Item & { x: number; y: number }
export type WorldItem = Item & {
  marker: Phaser.GameObjects.Arc
  label: Phaser.GameObjects.Text
  visual: Phaser.GameObjects.Image
}

export const ITEM_LABELS: Record<ItemKind, string> = {
  food: 'Dưa hấu',
  fuel: 'Can xăng',
  ammo: `Băng đạn x${AMMO_PER_MAGAZINE}`,
  gun: 'Glock 19',
  battery: 'Pin dự phòng',
}
export type ItemLabels = Record<ItemKind, string>

const ITEM_COLORS: Record<ItemKind, number> = {
  food: 0x4ca64c,
  fuel: 0xc98b38,
  ammo: 0xb9c0c8,
  gun: 0x5c5c5c,
  battery: 0x7bbbd1,
}

export function createWorldItem(
  scene: Phaser.Scene,
  item: Item,
  x: number,
  y: number,
  labels: ItemLabels = ITEM_LABELS,
): WorldItem {
  // TODO: define pickup range in SPEC.md; the temporary marker radius is used for now.
  const textureKeys: Record<ItemKind, string> = {
    food: 'item-food',
    fuel: 'item-fuel',
    ammo: 'item-ammo',
    gun: 'item-gun',
    battery: 'item-battery',
  }
  const marker = scene.add.circle(x, y, 12, ITEM_COLORS[item.kind])
    .setAlpha(0).setDepth(2)
  const visual = scene.add.image(x, y, textureKeys[item.kind])
    .setDepth(2)
    .setScale(item.kind === 'gun' ? 0.75 : 1)
  const label = scene.add
    .text(x, y + 18, labels[item.kind], {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#111111',
      padding: { x: 3, y: 1 },
    })
    .setOrigin(0.5)
    .setDepth(2)
  return { ...item, marker, label, visual }
}
