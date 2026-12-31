import Phaser from 'phaser'
import {
  CHAPTER2_INTERACTION_RANGE_PX,
  CHAPTER2_LANDMARK_XS,
  CHAPTER2_LANDMARK_Y,
} from '../config'

type WorldPosition = { x: number; y: number }

const LANDMARKS = [
  { title: 'Nhà ven biển', text: 'Cá khô... Hồi nhỏ ba hay mang về từ chợ biển. Thôi, cứ lấy.' },
  { title: 'Tờ lịch', text: 'Ngày hôm đó. Hình như ai cũng định làm gì đó vào ngày mai.' },
  { title: 'Radio vỡ', text: 'Chắc chúng ghét mọi thứ phát ra tiếng... Mình phải cẩn thận với điện thoại.' },
  { title: 'Ảnh gia đình', text: 'Họ vừa ăn cơm với nhau... Giống nhà mình ngày xưa. Mình xin phép đi tiếp.' },
  { title: 'Loa quân đội', text: 'Âm thanh của chiếc loa này đã làm tinh thể vỡ vụn?' },
] as const

export class Chapter2Environment {
  constructor(scene: Phaser.Scene) {
    CHAPTER2_LANDMARK_XS.forEach((x, index) => {
      const y = CHAPTER2_LANDMARK_Y
      const color = index === 0 ? 0x80683c : 0x51483e
      scene.add.rectangle(x, y, 92, 64, color).setDepth(1)
      scene.add.rectangle(x, y - 34, 100, 8, 0x342f2b).setDepth(1)
      scene.add.circle(x, y, 7, index === 4 ? 0xe7cf7a : 0xb9a77d).setDepth(2)
      scene.add.text(x, y + 44, LANDMARKS[index].title, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#171b20',
        padding: { x: 4, y: 2 },
      }).setOrigin(0.5).setDepth(2)
    })
  }

  getNearbyThought(player: WorldPosition): string {
    const nearest = LANDMARKS
      .map((landmark, index) => ({
        landmark,
        x: CHAPTER2_LANDMARK_XS[index],
        y: CHAPTER2_LANDMARK_Y,
      }))
      .map((entry) => ({
        ...entry,
        distance: Phaser.Math.Distance.Between(player.x, player.y, entry.x, entry.y),
      }))
      .filter((entry) => entry.distance <= CHAPTER2_INTERACTION_RANGE_PX)
      .sort((left, right) => left.distance - right.distance)[0]
    return nearest?.landmark.text ?? ''
  }

}
