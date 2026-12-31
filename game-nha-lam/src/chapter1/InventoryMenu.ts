import type Phaser from 'phaser'
import { FOOD_HP_RESTORE, GAME_HEIGHT, GAME_WIDTH, PLAYER_MAX_INVENTORY_KG } from '../config'

type MenuItem = { id: number; label: string; weight: number }

export class InventoryMenu {
  private container?: Phaser.GameObjects.Container

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onItemClick: (id: number, button: number) => void,
  ) {}

  show(weight: number, items: MenuItem[]): void {
    this.close()
    const left = GAME_WIDTH / 2 - 300
    const top = GAME_HEIGHT / 2 - 170
    const children: Phaser.GameObjects.GameObject[] = [
      this.scene.add.rectangle(left, top, 600, 340, 0x171b20, 0.96).setOrigin(0),
      this.scene.add.text(left + 24, top + 18, `Túi đồ: ${weight.toFixed(1)} / ${PLAYER_MAX_INVENTORY_KG} kg`, {
        fontFamily: 'monospace', fontSize: '22px', color: '#ffffff',
      }),
      this.scene.add.text(left + 24, top + 52, `Chuột trái: vứt | Chuột phải vào dưa: ăn (+${FOOD_HP_RESTORE} HP)`, {
        fontFamily: 'monospace', fontSize: '16px', color: '#d0d5da',
      }),
    ]
    items.forEach((item, index) => {
      const row = this.scene.add
        .text(left + 24, top + 92 + index * 30, `${item.label} — ${item.weight} kg`, {
          fontFamily: 'monospace', fontSize: '18px', color: '#f5f2e9',
        })
        .setInteractive({ useHandCursor: true }).setScrollFactor(0)
      row.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.onItemClick(item.id, pointer.button)
      })
      children.push(row)
    })
    this.container = this.scene.add.container(0, 0, children).setScrollFactor(0).setDepth(15)
  }

  close(): void {
    this.container?.destroy()
    this.container = undefined
  }
}
