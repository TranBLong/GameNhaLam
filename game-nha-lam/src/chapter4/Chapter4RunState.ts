import type { ChapterRunState } from '../ChapterRunState'
import {
  PLAYER_INITIAL_BATTERY,
  PLAYER_INITIAL_MIND,
  PLAYER_MAX_HP,
} from '../config'

export function defaultChapter4State(): ChapterRunState {
  return {
    phone: {
      hp: PLAYER_MAX_HP,
      mind: PLAYER_INITIAL_MIND,
      battery: PLAYER_INITIAL_BATTERY,
      musicEnabled: false,
    },
    gun: { hasGun: false, initialized: false, magazine: 0, reserve: 0 },
    inventory: [],
    vehicle: { fuelLiters: 0, isInCar: false, isBroken: true },
  }
}

export function withoutChapter4Vehicle(state: ChapterRunState): ChapterRunState {
  return { ...state, vehicle: { ...state.vehicle, isInCar: false, isBroken: true } }
}
