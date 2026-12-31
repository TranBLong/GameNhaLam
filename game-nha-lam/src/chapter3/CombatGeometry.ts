import Phaser from 'phaser'

export function distanceToSegment(
  x: number,
  y: number,
  start: Phaser.Math.Vector2,
  end: Phaser.Math.Vector2,
): number {
  const segment = end.clone().subtract(start)
  const lengthSq = segment.lengthSq()
  const projection = lengthSq === 0 ? 0 : Phaser.Math.Clamp(
    ((x - start.x) * segment.x + (y - start.y) * segment.y) / lengthSq,
    0,
    1,
  )
  return Phaser.Math.Distance.Between(
    x,
    y,
    start.x + projection * segment.x,
    start.y + projection * segment.y,
  )
}

export function segmentIntersectsCircle(
  x: number,
  y: number,
  radius: number,
  start: Phaser.Math.Vector2,
  end: Phaser.Math.Vector2,
): boolean {
  return distanceToSegment(x, y, start, end) <= radius
}
