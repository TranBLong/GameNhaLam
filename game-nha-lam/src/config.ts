export const GAME_WIDTH = 1280
export const GAME_HEIGHT = 720
export const PIXELS_PER_METER = 16

export const MAP_WIDTH = 3200
export const MAP_HEIGHT = 1200

export const ROAD_Y = 600
export const ROAD_HEIGHT = 260

export const PLAYER_SPEED_PX_PER_SECOND = 64
export const PLAYER_RUN_SPEED_PX_PER_SECOND = 128
export const MONSTER_WALK_SPEED_PX_PER_SECOND = 32
export const WEAKEST_SPEED_PX_PER_SECOND = 80
export const CAR_SPEED_PX_PER_SECOND = 256

export const PLAYER_MAX_HP = 100
export const PLAYER_MAX_MIND = 100
export const PLAYER_INITIAL_BATTERY = 100
export const PLAYER_MAX_INVENTORY_KG = 15
export const PLAYER_INITIAL_MIND = 0

export const SPRINT_MAX_SECONDS = 5
export const SPRINT_COOLDOWN_SECONDS = 10
export const DASH_DISTANCE_PX = 48
export const DASH_COOLDOWN_SECONDS = 5

export const WALKMAN_BRAIN_DRAIN_PER_SECOND = 1
export const WALKMAN_OFF_BRAIN_RESTORE_PER_SECOND = 2
export const BATTERY_FULL_DURATION_SECONDS = 14400

export const MIND_SCREEN_SHAKE_PERCENT = 50
export const MIND_BLUR_PERCENT = 75
export const MIND_GAME_OVER_PERCENT = 100
export const MIND_CONTROL_DELAY_SECONDS = 0.25
export const MIND_INTERFERENCE_INTERVAL_MS = 850
export const MIND_INTERFERENCE_SHAKE_DURATION_MS = 180
export const MIND_INTERFERENCE_SHAKE_INTENSITY = 0.002

export const GLOCK_DAMAGE = 100
export const GLOCK_RANGE_PX = 800
// TODO: SPEC does not define flashlight range; temporarily use Glock range.
export const FLASHLIGHT_RANGE_PX = GLOCK_RANGE_PX
export const GLOCK_MAGAZINE_SIZE = 15
export const GLOCK_FIRE_INTERVAL_SECONDS = 0.4
export const GLOCK_RELOAD_SECONDS = 3
export const GLOCK_INITIAL_MAGAZINE = 6
export const GLOCK_INITIAL_RESERVE = 12

export const MONSTER_MAX_HP = 50
export const MONSTER_DETECTION_RADIUS_PX = 32
export const MONSTER_WAVE_CHANCE_PERCENT = 85
export const MONSTER_CHARGE_CHANCE_PERCENT = 15
export const MONSTER_WAVE_HP_MULTIPLIER = 3
export const MONSTER_WAVE_CHARGE_SECONDS = 3
export const MONSTER_WAVE_RANGE_PX = 80
export const MONSTER_WAVE_RECOVERY_SECONDS = 3
export const MONSTER_STUN_MIN_SECONDS = 1.5
export const MONSTER_STUN_MAX_SECONDS = 2
export const MONSTER_STUN_BRAIN_GAIN_PERCENT = 15
export const MONSTER_STUN_ESCAPE_SPAM_COUNT = 8
export const MONSTER_CHARGE_PREPARE_SECONDS = 1
export const MONSTER_CHARGE_MAX_DISTANCE_PX = 80
export const MONSTER_CHARGE_DAMAGE = 50
export const MONSTER_CHARGE_RECOVERY_SECONDS = 3

export const WEAKEST_MAX_HP = 500
export const WEAKEST_WAVE_HP_MULTIPLIER = 1

export const ITEM_WEIGHTS_KG = {
  food: 0.5,
  ammo: 0.3,
  fuel: 4,
  battery: 0.5,
  gun: 0.7,
} as const

export const FOOD_HP_RESTORE = 10
export const AMMO_PER_MAGAZINE = 15
export const FUEL_CAN_CAPACITY_LITERS = 5
export const CAR_FUEL_TANK_LITERS = 40
export const CAR_KILOMETERS_PER_LITER = 10
// TODO: SPEC does not define the car charging rate; mirror phone battery drain.
export const CAR_PHONE_CHARGE_PERCENT_PER_SECOND =
  PLAYER_INITIAL_BATTERY / BATTERY_FULL_DURATION_SECONDS
export const CHAPTER1_INITIAL_DISTANCE_KM = 500
export const CHAPTER1_DESTINATION_DISTANCE_KM = 53
export const CHAPTER1_SAVE_STORAGE_KEY = 'game-nha-lam-chapter1'
export const WALK_SPEED_KM_PER_HOUR = 4
export const RUN_SPEED_KM_PER_HOUR = 8
export const CAR_SPEED_KM_PER_HOUR = 80
export const REAL_MINUTES_PER_GAME_HOUR = 10
export const FUEL_DRAIN_PER_1_KM = 0.1
export const GAME_HOUR_SECONDS = REAL_MINUTES_PER_GAME_HOUR * 60

export const CHAPTER1_FUEL_CANS = 2
export const CHAPTER1_FOOD_ITEMS = 3
export const CHAPTER1_AMMO_MAGAZINES = 1
export const CAR_REFUEL_HOLD_SECONDS = 3
