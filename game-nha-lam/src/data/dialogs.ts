import {
  CAR_REFUEL_HOLD_SECONDS,
  MONSTER_STUN_ESCAPE_SPAM_COUNT,
  SPRINT_COOLDOWN_SECONDS,
  SPRINT_MAX_SECONDS,
} from '../config'

export type DialogEntry = {
  title: string
  instruction: string
  dialogue: string
}

export const tutorialDialogs: DialogEntry[] = [
  { title: 'E — xuống xe', instruction: 'Khi đang trong xe, nhấn E để xuống xe.', dialogue: '' },
  { title: 'WASD — di chuyển', instruction: 'Dùng W, A, S, D để di chuyển nhân vật.', dialogue: '' },
  {
    title: 'Shift — chạy',
    instruction: `Giữ Shift để chạy tối đa ${SPRINT_MAX_SECONDS} giây; sau đó nghỉ ${SPRINT_COOLDOWN_SECONDS} giây.`,
    dialogue: '',
  },
  { title: 'F — đèn pin', instruction: 'Nhấn F để bật hoặc tắt đèn pin.', dialogue: '' },
  { title: 'E — nhặt đồ', instruction: 'Đứng gần vật phẩm rồi nhấn E để nhặt.', dialogue: '' },
  { title: 'I — túi đồ', instruction: 'Nhấn I để mở hoặc đóng túi đồ.', dialogue: '' },
  { title: 'Q — lướt', instruction: 'Nhấn Q để lướt theo hướng di chuyển gần nhất.', dialogue: '' },
  {
    title: 'Space — thoát choáng',
    instruction: `Khi bị choáng, nhấn nhanh Space ${MONSTER_STUN_ESCAPE_SPAM_COUNT} lần để thoát sớm.`,
    dialogue: '',
  },
  { title: 'Chuột phải — nhạc', instruction: 'Nhấn chuột phải để bật hoặc tắt nhạc.', dialogue: '' },
  { title: 'Chuột trái — bắn', instruction: 'Ngắm bằng con trỏ rồi nhấn chuột trái để bắn.', dialogue: '' },
  { title: 'R — nạp đạn', instruction: 'Nhấn R để nạp đạn khi có đạn dự trữ.', dialogue: '' },
  {
    title: 'Xe',
    instruction: `Đứng cạnh xe nhấn E để lên hoặc xuống; giữ E ${CAR_REFUEL_HOLD_SECONDS} giây để đổ xăng. Lái bằng WASD trên đường.`,
    dialogue: '',
  },
]
