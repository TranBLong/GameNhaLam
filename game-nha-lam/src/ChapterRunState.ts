import type { Item } from './chapter1/InventoryItems'
import type { GunState } from './chapter1/GunSystem'
import type { PhoneState } from './chapter1/PhoneSystem'
import type { VehicleState } from './chapter1/VehicleSystem'

export type ChapterRunState = {
  phone: PhoneState
  gun: GunState
  inventory: Item[]
  vehicle: VehicleState
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isChapterRunState(value: unknown): value is ChapterRunState {
  if (!isRecord(value)) return false
  const state = value
  const phone = state.phone
  const gun = state.gun
  const vehicle = state.vehicle
  const items = state.inventory
  return (
    isRecord(phone) &&
    isFiniteNumber(phone.hp) &&
    isFiniteNumber(phone.mind) &&
    isFiniteNumber(phone.battery) &&
    typeof phone.musicEnabled === 'boolean' &&
    isRecord(gun) &&
    typeof gun.hasGun === 'boolean' &&
    typeof gun.initialized === 'boolean' &&
    isFiniteNumber(gun.magazine) &&
    isFiniteNumber(gun.reserve) &&
    Array.isArray(items) &&
    items.every((item: unknown) => {
      if (!isRecord(item)) return false
      const entry = item
      return (
        isFiniteNumber(entry.id) &&
        ['food', 'fuel', 'ammo', 'gun', 'battery'].includes(String(entry.kind))
      )
    }) &&
    isRecord(vehicle) &&
    isFiniteNumber(vehicle.fuelLiters) &&
    typeof vehicle.isInCar === 'boolean' &&
    (vehicle.isBroken === undefined || typeof vehicle.isBroken === 'boolean')
  )
}
