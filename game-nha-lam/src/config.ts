export const GAME_WIDTH = 1280
export const GAME_HEIGHT = 720
export const PIXELS_PER_METER = 16

export const MAP_WIDTH = 3200
export const MAP_HEIGHT = 1200
export const CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS = 2

// TODO: add the Chapter 1 spawn coordinates to SPEC.md.
export const CHAPTER1_PLAYER_SPAWN_X = 160
export const ROAD_Y = 600
export const ROAD_HEIGHT = 260

export const PLAYER_SPEED_PX_PER_SECOND = 64
export const PLAYER_RUN_SPEED_PX_PER_SECOND = 128
export const MONSTER_WALK_SPEED_PX_PER_SECOND = 32
export const WEAKEST_SPEED_PX_PER_SECOND = 80
export const WEAKEST_SPEED_KM_PER_HOUR = 5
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
export const FLASHLIGHT_RANGE_PX = 240
export const FLASHLIGHT_ANGLE_DEG = 60
export const GLOCK_MAGAZINE_SIZE = 15
export const GLOCK_FIRE_INTERVAL_SECONDS = 0.4
export const GLOCK_RELOAD_SECONDS = 3
export const GLOCK_INITIAL_MAGAZINE = 6
export const GLOCK_INITIAL_RESERVE = 12

export const MONSTER_MAX_HP = 50
// TODO: define monster hitbox size in SPEC.md; shared temporary hitbox.
export const MONSTER_HITBOX_RADIUS_PX = 20
export const MONSTER_DETECTION_RADIUS_PX = 32
export const MONSTER_WAVE_CHANCE_PERCENT = 85
export const MONSTER_CHARGE_CHANCE_PERCENT = 15
export const MONSTER_WAVE_HP_MULTIPLIER = 3
export const MONSTER_WAVE_CHARGE_SECONDS = 3
export const MONSTER_WAVE_RANGE_PX = 160
export const MONSTER_WAVE_RECOVERY_SECONDS = 3
export const MONSTER_STUN_MIN_SECONDS = 1.5
export const MONSTER_STUN_MAX_SECONDS = 2
export const MONSTER_STUN_BRAIN_GAIN_PERCENT = 15
export const MONSTER_STUN_ESCAPE_SPAM_COUNT = 8
export const MONSTER_CHARGE_PREPARE_SECONDS = 1
export const MONSTER_CHARGE_MAX_DISTANCE_PX = 80
export const MONSTER_CHARGE_DAMAGE = 50
export const MONSTER_CHARGE_RECOVERY_SECONDS = 3

export const BOSS_DETECTION_RADIUS_METERS = 20
export const BOSS_DETECTION_RADIUS_PX =
  BOSS_DETECTION_RADIUS_METERS * PIXELS_PER_METER

export const WEAKEST_MAX_HP = 500
export const WEAKEST_WAVE_HP_MULTIPLIER = 1
export const WEAKEST_AGGRO_RADIUS_PX = 480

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

export const CHAPTER2_INITIAL_DISTANCE_KM = 447
export const CHAPTER2_DESTINATION_DISTANCE_KM = 387
export const CHAPTER3_INITIAL_DISTANCE_KM = CHAPTER2_DESTINATION_DISTANCE_KM
export const CHAPTER3_DESTINATION_DISTANCE_KM = 303
export const CHAPTER3_LENGTH_KM =
  CHAPTER3_INITIAL_DISTANCE_KM - CHAPTER3_DESTINATION_DISTANCE_KM
export const CHAPTER2_PLAYER_SPAWN_X = CHAPTER1_PLAYER_SPAWN_X
export const CHAPTER2_FUEL_CANS = 2
export const CHAPTER2_FOOD_ITEMS = 5
export const CHAPTER2_FIRST_HOUSE_FOOD_ITEMS = 1
export const CHAPTER2_AMMO_MAGAZINES = 4
export const CHAPTER2_MONSTER_COUNT = 8
// TODO: replace placeholder landmark positions after the level layout is specified.
export const CHAPTER2_LANDMARK_XS = [400, 760, 1120, 1480, 2520] as const
export const CHAPTER2_LANDMARK_Y = ROAD_Y - ROAD_HEIGHT / 2 - 54
export const CHAPTER2_SAVE_STORAGE_KEY = 'game-nha-lam-chapter2'
export const CHAPTER3_SAVE_STORAGE_KEY = 'game-nha-lam-chapter3'
export const PROGRESSION_STORAGE_KEY = 'game-nha-lam-progression'
export const CHAPTER_ENTRY_STORAGE_KEY = 'game-nha-lam-chapter-entry'
export const CHAPTER3_FUEL_CANS = 1
export const CHAPTER3_FOOD_ITEMS = 4
export const CHAPTER3_AMMO_MAGAZINES = 3
export const CHAPTER3_HOME_X = 2200
export const CHAPTER3_HOME_Y = 300
export const CHAPTER3_HOME_WIDTH = 100
export const CHAPTER3_HOME_HEIGHT = 100
// TODO: exact supply-box positions are not specified; distribute them along the road.
export const CHAPTER3_SUPPLY_BOX_XS = [MAP_WIDTH / 3, (MAP_WIDTH * 2) / 3] as const
// TODO: The battery-pack charge amount is not specified; keep P inactive until defined.
export const CHAPTER3_BACKUP_BATTERY_CHARGE_PERCENT: number | undefined = undefined
export const ARMOR_BOSS_ARMOR = 600
export const ARMOR_BOSS_REGEN_PER_SECOND = 25
export const ARMOR_BOSS_REGEN_WAIT_SECONDS = 5
export const ARMOR_BOSS_MAX_HP = 1500
export const ARMOR_BOSS_CHARGE_PREPARE_SECONDS = 3
export const ARMOR_BOSS_SHOT_INTERVAL_SECONDS = 5
export const ARMOR_BOSS_SHOT_CHANCE_PERCENT = 50
export const ARMOR_BOSS_SHOT_DAMAGE = MONSTER_CHARGE_DAMAGE
export const ARMOR_BOSS_SHOT_RANGE_PX = WEAKEST_AGGRO_RADIUS_PX
export const ARMOR_BOSS_SHOT_TRACE_DURATION_MS = 180
export const ARMOR_BOSS_SPEED_KM_PER_HOUR = 1
export const ARMOR_BOSS_SPEED_PX_PER_SECOND =
  (WEAKEST_SPEED_PX_PER_SECOND / WEAKEST_SPEED_KM_PER_HOUR) *
  ARMOR_BOSS_SPEED_KM_PER_HOUR
export const ARMOR_BOSS_STUN_SECONDS = 3
// TODO: define the Armor hitbox size in SPEC.md; this is temporary art.
export const ARMOR_BOSS_HITBOX_RADIUS_PX = 20
// TODO: define landmark interaction range in SPEC.md.
export const CHAPTER2_INTERACTION_RANGE_PX = PIXELS_PER_METER * 10

export const BEAST_BOSS_MAX_HP = 300
export const BEAST_BOSS_SPEED_KM_PER_HOUR = 12
export const BEAST_BOSS_SPEED_PX_PER_SECOND =
  (WEAKEST_SPEED_PX_PER_SECOND / WEAKEST_SPEED_KM_PER_HOUR) *
  BEAST_BOSS_SPEED_KM_PER_HOUR
export const BEAST_CHARGE_SPEED_KM_PER_HOUR = 100
export const BEAST_CHARGE_SPEED_PX_PER_SECOND =
  (WEAKEST_SPEED_PX_PER_SECOND / WEAKEST_SPEED_KM_PER_HOUR) *
  BEAST_CHARGE_SPEED_KM_PER_HOUR
export const BEAST_CHARGE_DISTANCE_PX = PIXELS_PER_METER * 10
export const BEAST_CHARGE_PREPARE_SECONDS = 1
export const BEAST_CHARGE_RECOVERY_SECONDS = 1
export const BEAST_CHARGE_CHANCE_PERCENT = 90
export const BEAST_WAVE_RANGE_PX = PIXELS_PER_METER * 5
export const BEAST_WAVE_EFFECT_RADIUS_PX = PIXELS_PER_METER
export const BEAST_WAVE_CHARGE_SECONDS = 1
export const BEAST_WAVE_RECOVERY_SECONDS = 1
export const BEAST_WAVE_CHANCE_PERCENT = 10

// TODO: Huge Boss and Zombies Boss have no corresponding scene implementation yet.
