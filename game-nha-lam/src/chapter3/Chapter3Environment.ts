import Phaser from 'phaser'
import type { InventorySystem } from '../chapter1/InventorySystem'
import {
  CHAPTER3_AMMO_MAGAZINES,
  CHAPTER3_FOOD_ITEMS,
  CHAPTER3_FUEL_CANS,
  CHAPTER3_HOME_HEIGHT,
  CHAPTER3_HOME_WIDTH,
  CHAPTER3_HOME_X,
  CHAPTER3_HOME_Y,
} from '../config'
import { SupplyBoxSystem } from './SupplyBoxSystem'

const HOME_DIALOGUE =
  'Con xin lỗi... chưa kịp dọn dẹp. Con đã hứa sẽ quay lại, nhưng bây giờ chưa phải lúc.'

export class Chapter3Environment {
  private readonly homeBounds: Phaser.Geom.Rectangle
  private homeVisited: boolean
  private readonly supplyBoxes: SupplyBoxSystem

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    inventory: InventorySystem,
    openedSupplyBoxes: boolean[],
    homeVisited: boolean,
    hasSavedWorldItems: boolean,
    private readonly onHomeVisited: () => void,
  ) {
    this.homeBounds = new Phaser.Geom.Rectangle(
      CHAPTER3_HOME_X - CHAPTER3_HOME_WIDTH / 2,
      CHAPTER3_HOME_Y - CHAPTER3_HOME_HEIGHT / 2,
      CHAPTER3_HOME_WIDTH,
      CHAPTER3_HOME_HEIGHT,
    )
    this.homeVisited = homeVisited
    this.drawHome(scene)
    if (!hasSavedWorldItems) {
      inventory.scatterItems(CHAPTER3_FUEL_CANS, CHAPTER3_FOOD_ITEMS, CHAPTER3_AMMO_MAGAZINES)
    }
    this.supplyBoxes = new SupplyBoxSystem(scene, player, inventory, openedSupplyBoxes)
  }

  get openedSupplyBoxes(): boolean[] {
    return this.supplyBoxes.state
  }

  get isHomeVisited(): boolean {
    return this.homeVisited
  }

  get status(): string {
    return this.supplyBoxes.status
  }

  update(canInteract: boolean): { dialogue?: string; supplyBoxOpened: boolean } {
    let dialogue: string | undefined
    if (
      !this.homeVisited &&
      Phaser.Geom.Intersects.RectangleToRectangle(this.player.getBounds(), this.homeBounds)
    ) {
      this.homeVisited = true
      this.onHomeVisited()
      dialogue = HOME_DIALOGUE
    }
    return { dialogue, supplyBoxOpened: this.supplyBoxes.update(canInteract) }
  }

  private drawHome(scene: Phaser.Scene): void {
    scene.add.rectangle(CHAPTER3_HOME_X, CHAPTER3_HOME_Y,
      CHAPTER3_HOME_WIDTH, CHAPTER3_HOME_HEIGHT, 0x57443c).setDepth(1)
    scene.add.rectangle(CHAPTER3_HOME_X, CHAPTER3_HOME_Y - 58,
      CHAPTER3_HOME_WIDTH + 12, 16, 0x302722).setDepth(2)
    scene.add.rectangle(CHAPTER3_HOME_X - 28, CHAPTER3_HOME_Y - 10,
      18, 26, 0x1a1d1b).setDepth(3)
    scene.add.rectangle(CHAPTER3_HOME_X + 28, CHAPTER3_HOME_Y - 10,
      18, 26, 0x1a1d1b).setDepth(3)
    scene.add.rectangle(
      CHAPTER3_HOME_X,
      CHAPTER3_HOME_Y,
      CHAPTER3_HOME_WIDTH - 16,
      CHAPTER3_HOME_HEIGHT - 20,
      0x090b0d,
    ).setDepth(2)
    scene.add.rectangle(
      CHAPTER3_HOME_X,
      CHAPTER3_HOME_Y + CHAPTER3_HOME_HEIGHT / 2,
      CHAPTER3_HOME_WIDTH,
      8,
      0x302722,
    ).setDepth(3)
    scene.add.rectangle(
      CHAPTER3_HOME_X - CHAPTER3_HOME_WIDTH / 4,
      CHAPTER3_HOME_Y + CHAPTER3_HOME_HEIGHT / 4,
      CHAPTER3_HOME_WIDTH / 3,
      6,
      0x806344,
    ).setAngle(24).setDepth(3)
    scene.add.rectangle(
      CHAPTER3_HOME_X + CHAPTER3_HOME_WIDTH / 4,
      CHAPTER3_HOME_Y + CHAPTER3_HOME_HEIGHT / 4,
      CHAPTER3_HOME_WIDTH / 3,
      6,
      0x806344,
    ).setAngle(-20).setDepth(3)
    scene.add.text(CHAPTER3_HOME_X, CHAPTER3_HOME_Y + CHAPTER3_HOME_HEIGHT / 2 + 12, 'Nhà ba mẹ', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setDepth(3)
  }
}
