import type { ItemKind, WorldItemState } from '../chapter1/InventoryItems'
import type { Item } from '../chapter1/InventoryItems'
import {
  CHAPTER4_AMMO_MAGAZINES,
  CHAPTER4_BACKUP_BATTERIES,
  CHAPTER4_FOOD_ITEMS,
  CHAPTER4_TRAIN_AMMO_MAGAZINES,
  CHAPTER4_TRAIN_FOOD_ITEMS,
  CHAPTER4_WALK_SEGMENT_LENGTHS_KM,
  CHAPTER4_WRECK_AMMO_MAGAZINES,
  MAP_WIDTH,
  ROAD_Y,
} from '../config'

const HOUSE_POINTS = [
  [{ x: 520, y: 350 }, { x: 1140, y: 820 }, { x: 1960, y: 330 }, { x: 2700, y: 820 }],
  [{ x: 760, y: 820 }, { x: 1450, y: 330 }, { x: 2240, y: 810 }],
  [{ x: 430, y: 800 }, { x: 1020, y: 330 }, { x: 1770, y: 820 }, { x: 2540, y: 340 }],
]

export function createCityItemGroups(carried: Item[]): WorldItemState[][] {
  const ids = { next: carried.reduce((max, item) => Math.max(max, item.id + 1), 0) }
  const groups: WorldItemState[][] = Array.from(
    { length: CHAPTER4_WALK_SEGMENT_LENGTHS_KM.length }, () => [],
  )
  const kinds: ItemKind[] = [
    ...Array.from({ length: CHAPTER4_BACKUP_BATTERIES }, () => 'battery' as const),
    ...Array.from({ length: CHAPTER4_FOOD_ITEMS }, () => 'food' as const),
    ...Array.from({ length: CHAPTER4_AMMO_MAGAZINES }, () => 'ammo' as const),
  ]
  kinds.forEach((kind, index) => {
    const segment = index % groups.length
    const points = HOUSE_POINTS[segment % HOUSE_POINTS.length]
    const point = points[Math.floor(index / groups.length) % points.length]
    const offset = Math.floor(index / (groups.length * points.length)) * 20
    groups[segment].push({
      id: ids.next++,
      kind,
      x: segment % 2 === 0 ? point.x + offset : MAP_WIDTH - point.x - offset,
      y: point.y,
    })
  })
  return groups
}

export function supplyBoxPosition(segment: number): { x: number; y: number } {
  const point = HOUSE_POINTS[segment % HOUSE_POINTS.length][0]
  return { x: segment % 2 === 0 ? point.x : MAP_WIDTH - point.x, y: point.y }
}

export function createTrainItems(carried: Item[]): WorldItemState[] {
  return createItems(
    carried,
    CHAPTER4_TRAIN_AMMO_MAGAZINES,
    CHAPTER4_TRAIN_FOOD_ITEMS,
    (index) => ({ x: 360 + index * 180, y: ROAD_Y - 70 }),
  )
}

export function createWreckItems(carried: Item[]): WorldItemState[] {
  return createItems(
    carried,
    CHAPTER4_WRECK_AMMO_MAGAZINES,
    0,
    (index) => ({ x: MAP_WIDTH / 2 + (index - 2) * 100, y: ROAD_Y + 100 }),
  )
}

function createItems(
  carried: Item[],
  ammoCount: number,
  foodCount: number,
  position: (index: number) => { x: number; y: number },
): WorldItemState[] {
  const kinds: ItemKind[] = [
    ...Array.from({ length: ammoCount }, () => 'ammo' as const),
    ...Array.from({ length: foodCount }, () => 'food' as const),
  ]
  let id = carried.reduce((max, item) => Math.max(max, item.id + 1), 0)
  return kinds.map((kind, index) => ({ id: id++, kind, ...position(index) }))
}
