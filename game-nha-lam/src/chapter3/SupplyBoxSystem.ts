import Phaser from 'phaser'
import type { InventorySystem } from '../chapter1/InventorySystem'
import type { ItemKind } from '../chapter1/InventoryItems'
import { CHAPTER3_SUPPLY_BOX_XS, ROAD_Y } from '../config'

type SupplyBox = {
  x: number
  body: Phaser.GameObjects.Rectangle
  label: Phaser.GameObjects.Text
  opened: boolean
}

export class SupplyBoxSystem {
  private readonly keyE: Phaser.Input.Keyboard.Key
  private readonly boxes: SupplyBox[]
  private wasEPressed = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly inventory: InventorySystem,
    openedState: boolean[] = [],
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.boxes = CHAPTER3_SUPPLY_BOX_XS.map((x, index) => {
      const body = scene.add.rectangle(
        x,
        ROAD_Y,
        player.displayWidth * 2,
        player.displayHeight,
        openedState[index] ? 0x594b3b : 0x9a7045,
      ).setDepth(2)
      const label = scene.add.text(x, ROAD_Y + player.displayHeight, 'Hộp tiếp tế', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#171b20',
        padding: { x: 3, y: 1 },
      }).setOrigin(0.5).setDepth(2)
      return { x, body, label, opened: openedState[index] ?? false }
    })
  }

  get state(): boolean[] {
    return this.boxes.map((box) => box.opened)
  }

  get status(): string {
    const nearby = this.findNearby()
    return nearby && !nearby.opened ? 'Nhấn E mở hộp tiếp tế' : ''
  }

  update(canInteract: boolean): boolean {
    const pressed = this.keyE.isDown
    const justPressed = pressed && !this.wasEPressed
    this.wasEPressed = pressed
    if (!canInteract || !justPressed) return false
    const box = this.findNearby()
    if (!box || box.opened) return false
    box.opened = true
    box.body.setFillStyle(0x594b3b)
    box.label.setText('Hộp đã mở')
    const content: ItemKind = this.boxes.indexOf(box) === 0 ? 'battery' : 'ammo'
    this.inventory.addWorldItem(content, box.x, box.body.y)
    return true
  }

  private findNearby(): SupplyBox | undefined {
    const bounds = this.player.getBounds()
    return this.boxes.find((box) =>
      Phaser.Geom.Intersects.RectangleToRectangle(bounds, box.body.getBounds()),
    )
  }
}
