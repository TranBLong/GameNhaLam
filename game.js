// 1. Cấu hình Game
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: "game-container",
  physics: {
    default: "arcade", // Sử dụng hệ thống vật lý Arcade gọn nhẹ
    arcade: {
      gravity: { y: 0 }, // Game Top-down nên không cần trọng lực
      debug: true, // Đổi thành true nếu muốn xem khung va chạm (hitbox)
    },
  },
  scene: {
    preload: preload,
    create: create,
    update: update,
  },
};

const game = new Phaser.Game(config);
let player;
let cursors;
const playerSpeed = 200; // Tốc độ di chuyển của nhân vật

let car; // Đối tượng chiếc xe
let monster; // Đối tượng quái vật mẫu
let monstersGroup; // Nhóm quái vật trên bản đồ
let keyE; // Phím tương tác sửa xe
let isRepairing = false; // Trạng thái đang sửa xe hay không
let repairProgress = 0; // Tiến trình sửa (0 đến 100)
let repairBar; // Thanh đồ họa hiển thị tiến trình sửa

let energyCellsGroup; // Nhóm quản lý các Lõi pin trên bản đồ
let energyBarUI; // Biến vẽ thanh năng lượng lên màn hình
let energyplayerUI; // Biến vẽ thanh năng lượng của player

let groupFood; // Nhóm quản lý các phần thức ăn trên bản đồ
let groupWater; // Nhóm quản lý các phần nước trên bản đồ
let playerEnergy = 100; // Năng lượng của người chơi

let brainSync = 0; // Biến tạm để lưu trạng thái đồng bộ não bộ (sẽ dùng sau này cho tính năng nâng cấp não bộ)
let brainSyncBarUI; // Thanh hiển thị đồng bộ
let keyH; // Phím H để kích hoạt đeo tai nghe
let isWearingHeadphones = false; // Trạng thái đeo tai nghe hay không (sẽ dùng sau này cho tính năng nâng cấp não bộ)
let isGameOver = false; // Trạng thái kết thúc game
let gameOverOverlay;
let gameOverPanel;
let gameOverTitle;
let gameOverMessage;
let replayButton;

// Cấu hình tốc độ trừ năng lượng (Tùy chỉnh theo ý ông)
const energyLossPassive = 0.02; // Mức giảm tự động liên tục mỗi khung hình (kể cả đứng im)
const energyLossActive = 0.08; // Mức giảm thêm khi xe THỰC SỰ di chuyển (nhấn nút chạy)
const playerEnergyLoss = 0.005; // Mức giảm năng lượng của người chơi khi đi bộ (sẽ dùng sau này cho tính năng ăn uống)
const brainSyncLoss = 0.05; // Mức giảm đồng bộ não bộ khi đi bộ (sẽ dùng sau này cho tính năng nâng cấp não bộ)
const brainSyncGain = 0.01; // Mức tăng đồng bộ não bộ (sẽ dùng sau này cho tính năng nâng cấp não bộ)

// Hệ thống thuộc tính của xe theo GDD
let carStats = {
  energy: 50, // Năng lượng xe (%)
  durability: 60, // Độ bền khung xe (%)
  maxStats: 100,
};

let monstersStats = {
  health: 1, // Máu của quái vật (%)
  damage: 50, // Sát thương quái vật gây ra
  speed: 100, // Tốc độ di chuyển của quái vật
  distanceAttack: 50, // Khoảng cách tấn công của quái vật (khoảng cách gần mới tấn công được)
  delayAttack: 1000, // Thời gian giữa các lần tấn công của quái vật (ms)
  holdTimeAttack: 3000, // Thời gian giữ nguyên trạng thái tấn công của quái vật (ms)
};

const CAR_COLLISION_DURABILITY_LOSS = 25; // Phần trăm độ bền mất đi khi xe đâm quái vật


let keyF; // Phím F để Lên/Xuống xe
let inVehicle = false; // Trạng thái: false = đi bộ, true = đang lái xe
const carSpeed = 600; // Tốc độ xe (Nhanh gấp đôi đi bộ)

let keyR; // Phím R để nạp đạn
let keyT; // Phím T để nạp nhiên liệu
let isRefueling = false; // Trạng thái đang nạp nhiên liệu
let refuelProgress = 0; // Tiến trình nạp (0 đến 100)
let refuelBar; // Thanh đồ họa hiển thị tiến trình nạp

let food;
let water;
let keyQ; // Phím Q để ăn uống (tạm thời chưa dùng, sẽ phát triển sau này)

// Giả lập túi đồ (Inventory) của người chơi để test
let playerInventory = {
  energyCells: 3,
  food: 3,
  water: 3, // Khởi tạo người chơi đang cầm 3 Lõi pin
  ammo: 12, // Khởi động người chơi đang cầm 12 viên đạn dự phòng
};

let inventoryContainer; //Khung túi đồ
let isInventoryOpen = false; //Trạng thái đóng/mở túi đồ
let inventoryTexts = {};//Lớp hiển thị số lượng vật phẩm trong túi đồ

let isHurt = false; // Trạng thái bị thương khi chạm quái vật (sẽ dùng sau này để thêm hiệu ứng hoặc logic giảm HP)
let isStunned = false; // Trạng thái bị choáng khi chạm quái vật (sẽ dùng sau này để thêm hiệu ứng hoặc logic choáng)
let stunVignette; // Hiệu ứng tối tầm nhìn khi bị choáng
let keySpace; // Phím Space để kích hoạt kỹ năng đặc biệt (sẽ dùng sau này cho tính năng nâng cấp não bộ)
let stunSpacePressCount = 0; // Đếm số lần bấm Space khi đang choáng
const STUN_SPACE_RECOVER_COUNT = 10; // Bấm Space 10 lần thì tỉnh lại
let stunLastPressTime = 0; // Thời điểm bấm Space gần nhất khi đang choáng
let stunLastDecayTime = 0; // Thời điểm gần nhất thanh choáng bị tụt xuống
const STUN_DECAY_START_DELAY = 100; // Ngừng bấm 1 giây thì thanh bắt đầu tụt
const STUN_DECAY_STEP_MS = 1000; // Cứ mỗi 200ms giảm 1 nấc

// Hệ thống đèn pin & Bóng tối
let shadowTexture;
let shadowImage;
let isFlashlightOn = false;


// Khai báo biến toàn cục (Global) ở đầu file hoặc gắn vào `this` để dùng xuyên suốt
let sfxFootsteps;
let bgmWalkman;

// Kích thước của bản đồ (ví dụ: Map rộng gấp đôi màn hình)
const mapWidth = 1600;
const mapHeight = 1200;
const INTERACT_DISTANCE = 80;
const PICKUP_DISTANCE = 50;
const ITEM_SPAWN_COUNT = 5;
const ITEM_SPAWN_MIN = 200;
const ITEM_SPAWN_MAX = 1000;
const DIAGONAL_SCALE = 0.7071;
const ATTACK_DISTANCE = 500;
const WORLD_RESET_X = 20;
const MONSTER_MIN_SPEED = 45;
const MONSTER_MAX_SPEED = 45;
const MONSTER_DIRECTION_CHANGE_MIN = 800;
const MONSTER_DIRECTION_CHANGE_MAX = 2200;
const MONSTER_PAUSE_MIN = 500;   // Thời gian dừng tối thiểu (ms)
const MONSTER_PAUSE_MAX = 1500;  // Thời gian dừng tối đa (ms)

let monsterAttackSound; // Biến âm thanh tiếng quái vật tấn công
let soundHeart;
let soundTinnitus;

let gameTimeEvent; //Sự kiện đếm thời gian
let gameTimeSeconds = 0; //Tổng thời gian chơi (tính bằng giây)
let timeText; //Text hiển thị trên màn hình

function createSolidTexture(scene, key, color, width, height) {
  const texture = scene.make.graphics({ x: 0, y: 0, add: false });
  texture.fillStyle(color, 1);
  texture.fillRect(0, 0, width, height);
  texture.generateTexture(key, width, height);
  texture.destroy();
}

function createVignetteTexture(scene, key, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  // Tạo hiệu ứng radial gradient: ở tâm trong suốt, viền ngoài tối đen
  const grad = ctx.createRadialGradient(
    width / 2,
    height / 2,
    80, // Bán kính trong suốt hoàn toàn quanh nhân vật
    width / 2,
    height / 2,
    Math.max(width, height) / 1.1 // Bán kính tối dần ra ngoài biên
  );
  grad.addColorStop(0, "rgba(0, 0, 0, 0)");
  grad.addColorStop(0.5, "rgba(0, 0, 0, 0.6)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.95)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  scene.textures.addCanvas(key, canvas);
}

function spawnRandomSprites(scene, group, textureKey, count, config = {}) {
  const {
    minX = ITEM_SPAWN_MIN,
    maxX = ITEM_SPAWN_MAX,
    minY = ITEM_SPAWN_MIN,
    maxY = ITEM_SPAWN_MAX,
    onSpawn,
  } = config;

  for (let i = 0; i < count; i++) {
    const sprite = group.create(
      Phaser.Math.Between(minX, maxX),
      Phaser.Math.Between(minY, maxY),
      textureKey,
    );
    sprite.setOrigin(0.5, 0.5);

    if (onSpawn) {
      onSpawn(sprite);
    }
  }
}

function drawProgressBar(graphics, x, y, value, maxValue, fillColor) {
  graphics.clear();
  graphics.fillStyle(0x333333, 0.8);
  graphics.fillRect(x, y, 204, 24);

  const barWidth = (value / maxValue) * 200;
  if (barWidth > 0) {
    graphics.fillStyle(fillColor, 1);
    graphics.fillRect(x + 2, y + 2, barWidth, 20);
  }
}

function getNearestItem(playerSprite, group, maxDistance) {
  for (const item of group.getChildren()) {
    const distance = Phaser.Math.Distance.Between(
      playerSprite.x,
      playerSprite.y,
      item.x,
      item.y,
    );

    if (distance < maxDistance) {
      return item;
    }
  }

  return null;
}

function getMoveVelocity(keys, speed) {
  const x = keys.left.isDown || keys.arrowLeft.isDown ? -speed : keys.right.isDown || keys.arrowRight.isDown ? speed : 0;
  const y = keys.up.isDown || keys.arrowUp.isDown ? -speed : keys.down.isDown || keys.arrowDown.isDown ? speed : 0;
  return x && y ? { x: x * DIAGONAL_SCALE, y: y * DIAGONAL_SCALE } : { x, y };
}

function tryPickupNearbyItems() {
  return [
    { group: groupFood, collect: collectFood },
    { group: groupWater, collect: collectWater },
    { group: energyCellsGroup, collect: collectEnergyCell },
    { group: groupAmmo, collect: collectAmmo },
  ].some(({ group, collect }) => {
    const item = getNearestItem(player, group, PICKUP_DISTANCE);
    if (item) {
      collect(player, item);
      return true;
    }
    return false;
  });
}

function drawActionProgress(graphics, x, y, progress, color) {
  graphics.clear();
  graphics.fillStyle(0x000000, 0.6);
  graphics.fillRect(x, y, 50, 8);
  graphics.fillStyle(color, 1);
  graphics.fillRect(x, y, (progress / 100) * 50, 8);
  graphics.setVisible(true);
}

function resetRunState() {
  playerEnergy = 100;
  brainSync = 0;
  carStats.energy = 50;
  carStats.durability = 60;
  playerInventory.energyCells = 3;
  playerInventory.food = 3;
  playerInventory.water = 3;
  isRepairing = false;
  repairProgress = 0;
  isRefueling = false;
  refuelProgress = 0;
  isHurt = false;
  isStunned = false;
  stunSpacePressCount = 0;
  stunLastPressTime = 0;
  stunLastDecayTime = 0;
  isWearingHeadphones = false;
  inVehicle = false;
  isGameOver = false;
  currentAmmo = 6;
  isReloading = false;
  lastFiredTime = 0;
  isFlashlightOn = false;
  playerInventory.ammo = 12;
  if (ammoText) {
    ammoText.setText(`Đạn: ${currentAmmo}/${maxAmmo} (${playerInventory.ammo})`);
  }

  if (soundHeart) soundHeart.pause();
  if (soundTinnitus) soundTinnitus.pause();
  if (stunVignette) stunVignette.setVisible(false);

  gameTimeSeconds = 0;
  if (timeText) {
    timeText.text = `Thời gian: ${gameTimeSeconds}s`;
  }
}



function carHitMonster(carSprite, monsterSprite) {
  if (!inVehicle) {
    return;
  }

  if (monsterSprite.walkSound) {
    monsterSprite.walkSound.stop();
    monsterSprite.walkSound.destroy();
  }
  if (monsterSprite.indicator) {
    monsterSprite.indicator.destroy();
  }
  monsterSprite.destroy();
  carStats.durability = Math.max(0, carStats.durability - CAR_COLLISION_DURABILITY_LOSS);
  console.log(`Xe đã đâm chết 1 quái vật! Độ bền xe giảm ${CAR_COLLISION_DURABILITY_LOSS}%. Còn lại: ${carStats.durability}%`);

  this.cameras.main.shake(200, 0.02);
}


function showGameOver(scene, reason) {
  if (isGameOver) {
    return;
  }

  isGameOver = true;
  scene.physics.world.pause();

  if (gameTimeEvent) {
    gameTimeEvent.destroy();
  }

  gameOverOverlay.setVisible(true);
  gameOverPanel.setVisible(true);
  gameOverTitle.setVisible(true);
  gameOverMessage.setText(reason);
  gameOverMessage.setVisible(true);
  replayButton.setVisible(true);
}

function setupRandomMonsterMovement(scene, monster) {
  const speed = Phaser.Math.Between(MONSTER_MIN_SPEED, MONSTER_MAX_SPEED);
  const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);

  monster.setImmovable(false);
  monster.setPushable(true);
  monster.body.setAllowGravity(false);
  monster.setBounce(1, 1);

  monster.randomMoveSpeed = speed;
  monster.moveAngle = angle;
  monster.isPaused = false;

  // Thời gian đổi hướng lớn hơn (đi một hướng chính trong 3 - 6 giây)
  monster.nextDirectionChangeAt = scene.time.now + Phaser.Math.Between(3000, 6000);

  // Nhịp điệu bước chân (ví dụ: đi 400-700ms rồi dừng 300-500ms)
  monster.nextStepToggleAt = scene.time.now + Phaser.Math.Between(10, 10);

  // Ban đầu cho quái vật đi bước đầu tiên
  monster.setVelocity(
    Math.cos(angle) * speed,
    Math.sin(angle) * speed,
  );
}

function updateRandomMonsterMovement(scene, monster) {
  if (!monster.active) {
    return;
  }

  if (monster.isAttacking) {
    monster.setVelocity(0, 0);
    return;
  }

  const now = scene.time.now;

  // 1. Kiểm tra xem đã đến lúc đổi hướng đi hoàn toàn mới chưa
  if (now >= monster.nextDirectionChangeAt) {
    monster.moveAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    monster.randomMoveSpeed = Phaser.Math.Between(MONSTER_MIN_SPEED, MONSTER_MAX_SPEED);
    monster.nextDirectionChangeAt = now + Phaser.Math.Between(4000, 8000);
  }

  // 2. Logic tạo nhịp điệu "bước đi" (đi một tí -> dừng một tí -> đi tiếp cùng hướng)
  if (now >= monster.nextStepToggleAt) {
    if (monster.isPaused) {
      // Hết thời gian dừng, tiếp tục bước đi theo hướng hiện tại
      monster.isPaused = false;
      const speed = monster.randomMoveSpeed;
      monster.setVelocity(
        Math.cos(monster.moveAngle) * speed,
        Math.sin(monster.moveAngle) * speed,
      );
      // Đi trong khoảng 400ms đến 800ms
      monster.nextStepToggleAt = now + Phaser.Math.Between(400, 800);
    } else {
      // Đang đi thì dừng lại nghỉ một nhịp
      monster.isPaused = true;
      monster.setVelocity(0, 0);
      // Dừng trong khoảng 300ms đến 600ms
      monster.nextStepToggleAt = now + Phaser.Math.Between(1500, 1500);
    }
  } else if (monster.isPaused) {
    // Nếu đang trong nhịp dừng, đảm bảo vận tốc bằng 0
    monster.setVelocity(0, 0);
  } else {
    // Nếu đang trong nhịp đi, giữ nguyên vận tốc theo hướng hiện tại
    const speed = monster.randomMoveSpeed;
    monster.setVelocity(
      Math.cos(monster.moveAngle) * speed,
      Math.sin(monster.moveAngle) * speed,
    );
  }
}

function preload() {
  // ... Các dòng load hình ảnh nhân vật, xe, pin cũ của ông ...

  // Load các file âm thanh vào game
  this.load.audio("footstepsSound", "assets/footsteps.wav");
  this.load.audio("walkmanMusic", "assets/walkman_music.mp3");
  this.load.audio("monsterAttackSound", "assets/monster_attack.wav");
  this.load.audio("heartSound", "assets/heart.wav");
  this.load.audio("tinnitusSound", "assets/tinnitus.mp3");
  this.load.audio("gunSound", "assets/GunSound.mp3");
  this.load.audio("gunReload", "assets/GunReload.mp3");
  this.load.audio("flashlightOn", "assets/FlashlightOn.mp3");
  this.load.audio("flashlightOff", "assets/FlashlightOff.mp3");
  this.load.audio("walkSoundMonster", "assets/WalkSoundMonster.mp3");
}

function create() {
  resetRunState();

  // 2. Thiết lập giới hạn vật lý cho Thế giới (World Bounds)
  this.physics.world.setBounds(0, 0, mapWidth, mapHeight);

  // Tạo một nền đơn giản để dễ nhận biết khi nhân vật di chuyển
  let graphics = this.add.graphics();
  graphics.lineStyle(2, 0x333333, 1);
  // Vẽ lưới ô vuông (Grid) nền
  for (let x = 0; x < mapWidth; x += 60) {
    graphics.moveTo(x, 0);
    graphics.lineTo(x, mapHeight);
  }
  for (let y = 0; y < mapHeight; y += 60) {
    graphics.moveTo(0, y);
    graphics.lineTo(mapWidth, y);
  }
  graphics.strokePath();

  // Vẽ đường biên giới hạn bản đồ màu đỏ để dễ quan sát
  graphics.lineStyle(4, 0xff0000, 1);
  graphics.strokeRect(0, 0, mapWidth, mapHeight);

  // 3. Tạo Nhân Vật Khối Hộp (Vẽ một hình vuông 32x32 màu xanh làm sprite tạm thời)
  createSolidTexture(this, "player_block", 0x00aaee, 32, 32);

  // A. Tạo phím E để tương tác
  keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
  keyQ = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
  keyH = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.H);
  keyL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
  keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  // B. Tạo chiếc xe tạm thời bằng khối hình chữ nhật màu cam (Kích thước 48x80)
  createSolidTexture(this, "car_sprite", 0xe67e22, 48, 80);

  // Đặt xe tại tọa độ (600, 500) trên bản đồ
  car = this.physics.add.sprite(600, 500, "car_sprite");
  car.setOrigin(0.5, 0.5); // Đặt tâm xoay vào chính giữa xe
  car.setImmovable(true); // Làm cho xe cố định, nhân vật đâm vào không bị đẩy xe đi

  createSolidTexture(this, "bullet_sprite", 0xfff200, 8, 8);

  // C. Tạo thanh Progress Bar để hiển thị khi sửa xe (Ẩn mặc định)
  repairBar = this.add.graphics();
  repairBar.setVisible(false);
  repairBar.setDepth(100); // Đảm bảo luôn hiện lên trên cùng

  // D. Thiết lập va chạm giữa Nhân vật và Xe (Bỏ comment nếu muốn nhân vật bị cản lại)
  // this.physics.add.collider(player, car);

  // Tạo phím F để tương tác Lên/Xuống xe
  keyF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
  keyP = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);

  // SỬA LẠI: Ban đầu nếu ông đang bật collider chặn xe, hãy tạm thời comment nó lại
  // để tránh lỗi nhân vật bị kẹt khi nhảy vào xe:
  // this.physics.add.collider(player, car);

  // Thêm nhân vật vào Game có kèm Vật lý
  player = this.physics.add.sprite(400, 300, "player_block");

  // Tạo phím R để tương tác nạp pin
  keyR = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  keyT = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.T);

  // Tạo thanh Progress Bar để hiển thị khi nạp nhiên liệu (Ẩn mặc định)
  refuelBar = this.add.graphics();
  refuelBar.setVisible(false);
  refuelBar.setDepth(100);

  // --- HỆ THỐNG UI NĂNG LƯỢNG XE ---
  energyBarUI = this.add.graphics();
  energyBarUI.setScrollFactor(0); // QUAN TRỌNG: Giúp UI đứng im trên màn hình khi camera cuộn
  energyBarUI.setDepth(200); // Đảm bảo luôn nằm trên cùng của mọi layer

  energyplayerUI = this.add.graphics();
  energyplayerUI.setScrollFactor(0);
  energyplayerUI.setDepth(200);

  brainSyncBarUI = this.add.graphics();
  brainSyncBarUI.setScrollFactor(0);
  brainSyncBarUI.setDepth(200);

  drawEnergyPlayer();
  // Gọi hàm vẽ giao diện lần đầu tiên
  drawEnergyBar();
  drawBrainSync();

  // Tạo texture tối tầm nhìn và add vào game
  createVignetteTexture(this, "stun_vignette", 800, 600);
  stunVignette = this.add.image(400, 300, "stun_vignette");
  stunVignette.setScrollFactor(0);
  stunVignette.setDepth(950); // Nằm dưới bảng game over (depth 1000) nhưng trên bóng tối
  stunVignette.setVisible(false);

  // Khởi tạo Canvas Texture cho bóng tối toàn bản đồ
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 800;
  shadowCanvas.height = 600;
  shadowTexture = this.textures.addCanvas("shadow_overlay", shadowCanvas);

  shadowImage = this.add.image(400, 300, "shadow_overlay");
  shadowImage.setScrollFactor(0);
  shadowImage.setDepth(800); // Phía trên game, phía dưới UI và màn hình choáng

  gameOverOverlay = this.add
    .rectangle(400, 300, 800, 600, 0x000000, 0.75)
    .setScrollFactor(0)
    .setDepth(1000)
    .setVisible(false);
  gameOverPanel = this.add
    .rectangle(400, 300, 420, 220, 0x111111, 0.96)
    .setStrokeStyle(2, 0xffffff, 0.4)
    .setScrollFactor(0)
    .setDepth(1001)
    .setVisible(false);
  gameOverTitle = this.add
    .text(400, 250, "GAME OVER", {
      fontFamily: "Arial",
      fontSize: "40px",
      color: "#ffffff",
      fontStyle: "bold",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(1002)
    .setVisible(false);
  gameOverMessage = this.add
    .text(400, 300, "", {
      fontFamily: "Arial",
      fontSize: "20px",
      color: "#f1f1f1",
      align: "center",
      wordWrap: { width: 360 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(1002)
    .setVisible(false);
  replayButton = this.add
    .text(400, 365, "CHƠI LẠI", {
      fontFamily: "Arial",
      fontSize: "24px",
      color: "#ffffff",
      backgroundColor: "#27ae60",
      padding: { left: 18, right: 18, top: 10, bottom: 10 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(1002)
    .setInteractive({ useHandCursor: true })
    .setVisible(false);
  replayButton.on("pointerdown", () => {
    this.scene.restart();
  });

  // Bật tính năng chặn lại khi đâm vào rìa bản đồ
  player.setCollideWorldBounds(true);
  car.setCollideWorldBounds(true);
  // 4. Thiết lập Camera bám theo nhân vật
  this.cameras.main.setBounds(0, 0, mapWidth, mapHeight);
  this.cameras.main.startFollow(player, true, 0.05, 0.05); // Di chuyển camera mượt mà theo nhân vật

  // A. Tạo Texture tạm thời cho Lõi pin (Hình vuông nhỏ màu xanh dương Cyan, kích thước 16x16)
  createSolidTexture(this, "energy_cell_sprite", 0x00d2d3, 16, 16);

  // B. Tạo một Nhóm Vật lý (Physics Group) để chứa tất cả các lõi pin
  energyCellsGroup = this.physics.add.group();

  // C. Rải ngẫu nhiên 5 cục pin trên bản đồ (Ví dụ trong khu vực tọa độ từ 200 đến 1000)
  spawnRandomSprites(this, energyCellsGroup, "energy_cell_sprite", ITEM_SPAWN_COUNT);

  createSolidTexture(this, "food_sprite", 0xf39c12, 16, 16);
  createSolidTexture(this, "water_sprite", 0x3498db, 16, 16);
  createSolidTexture(this, "ammo_item_sprite", 0xd35400, 16, 16); // Sprite hộp đạn màu cam sẫm

  groupFood = this.physics.add.group();
  groupWater = this.physics.add.group();
  groupAmmo = this.physics.add.group();

  spawnRandomSprites(this, groupFood, "food_sprite", ITEM_SPAWN_COUNT);
  spawnRandomSprites(this, groupWater, "water_sprite", ITEM_SPAWN_COUNT);
  spawnRandomSprites(this, groupAmmo, "ammo_item_sprite", ITEM_SPAWN_COUNT);

  monsterAttackSound = this.sound.add("monsterAttackSound", { volume: 1 });

  soundHeart = this.sound.add("heartSound", { loop: true, volume: 1 });
  soundTinnitus = this.sound.add("tinnitusSound", { loop: true, volume: 1 });
  gunSound = this.sound.add("gunSound", { volume: 0.4 });
  flashlightOnSound = this.sound.add("flashlightOn", { volume: 0.6 });
  flashlightOffSound = this.sound.add("flashlightOff", { volume: 0.6 });
  reloadSound = this.sound.add("gunReload", { volume: 0.5 });

  // Vẽ Ammo UI Text
  ammoText = this.add.text(20, 110, `Đạn: ${currentAmmo}/${maxAmmo} (${playerInventory.ammo})`, {
    fontFamily: "Arial",
    fontSize: "18px",
    color: "#ffffff",
    fontStyle: "bold"
  });
  ammoText.setScrollFactor(0);
  ammoText.setDepth(200);

  // Khởi tạo âm thanh bước chân (bật loop để nó lặp đi lặp lại)
  sfxFootsteps = this.sound.add("footstepsSound", { loop: true, volume: 1 });


  // Khởi tạo nhạc Walkman (bật loop)
  bgmWalkman = this.sound.add("walkmanMusic", { loop: true, volume: 1 });

  // Kích hoạt phát ngầm ngay từ đầu (nhưng điều khiển qua volume/pause bằng code ở hàm update)
  sfxFootsteps.play();
  bgmWalkman.play();

  // Ban đầu mặc định chưa bật Walkman thì cho nhạc tắt tiếng đi
  bgmWalkman.pause();

  createSolidTexture(this, "monster_block", 0x8e44ad, 32, 32);

  monstersGroup = this.physics.add.group();
  spawnRandomSprites(this, monstersGroup, "monster_block", ITEM_SPAWN_COUNT, {
    onSpawn: (spawnedMonster) => {
      setupRandomMonsterMovement(this, spawnedMonster);
      spawnedMonster.setCollideWorldBounds(true);
      // Khởi tạo âm thanh bước đi riêng cho từng quái vật
      spawnedMonster.walkSound = this.sound.add("walkSoundMonster", { loop: true, volume: 1 });
      spawnedMonster.walkSound.play();

      // Khởi tạo dấu chỉ hướng quái vật
      spawnedMonster.indicator = this.add.text(0, 0, "-", {
        fontFamily: "Arial",
        fontSize: "36px",
        color: "#ff3333",
        fontStyle: "bold"
      }).setOrigin(0.5).setDepth(900);
      spawnedMonster.indicator.setVisible(false);
    },
  });

  this.physics.add.overlap(player, monstersGroup, touchMonster, null, this);

  bulletsGroup = this.physics.add.group({
    allowGravity: false,
    collideWorldBounds: false,
    maxSize: 20,
  });
  this.physics.add.overlap(bulletsGroup, monstersGroup, bulletHitMonster, null, this);
  this.physics.add.overlap(car, monstersGroup, carHitMonster, null, this);

  this.input.on("pointerdown", (pointer) => {
    if (pointer.button !== 0) {
      return;
    }

    fireBullet(this);
  });

  //Hệ thống đếm thời gian
  //Tạo thời gian ở góc
  timeText = this.add.text(20, 140, "Thời gian: 00:00", {
    fontFamily: "Arial",
    fontSize: "18px",
    color: "#ffffff",
    fontStyle: "bold"
  });
  timeText.setScrollFactor(0); //Giữ cố định góc màn hình
  timeText.setDepth(200); // Đảm bảo chữ hiện trên cùng

  //Chạy liên tục mỗi 1 giây
  gameTimeEvent = this.time.addEvent({
    delay: 1000,
    callback: () => {
      if (!isGameOver) {
        //Cộng thêm số phút dựa trên tốc độ timeScale
        gameTime.minute += timeScale;

        //Xử lý login nhay giờ
        if (gameTime.minute >= 60) {
          let extraHours = Math.floor(gameTime.minute / 60);
          gameTime.hour += extraHours;
          gameTime.minute %= 60;

          hoursAwake += extraHours;
          console.log("Số giờ thức: " + hoursAwake);
        }

        //Xử lý login ngày mới
        if (gameTime.hour >= 24) {
          gameTime.hour = gameTime.hour % 24;
        }

        let strHour = gameTime.hour.toString().padStart(2, '0');
        let strMinute = gameTime.minute.toString().padStart(2, '0');
        timeText.setText(`Thời gian: ${strHour}:${strMinute}`);

        //Gọi hàm kiểm tra ngày đêm
        checkDayNightCycle(this, gameTime.hour);
      }
    },
    loop: true
  });

  //Hiển thị đồng hồ trên góc phải màn hình
  gameTimeText = this.add.text(650, 20, 'Thời gian: 06:00', {
    fontFamily: "Arial",
    fontSize: "18px",
    color: "#ffffff",
    fontStyle: "bold"

  });
  gameTimeText.setScrollFactor(0);// Giữ cố định

  timeTimer = this.time.addEvent({
    delay: 1000,
    callback: updateGameTime,
    loop: true
  });

  // 5. Khởi tạo bộ bắt sự kiện phím WASD
  cursors = this.input.keyboard.addKeys({
    up: Phaser.Input.Keyboard.KeyCodes.W,
    down: Phaser.Input.Keyboard.KeyCodes.S,
    left: Phaser.Input.Keyboard.KeyCodes.A,
    right: Phaser.Input.Keyboard.KeyCodes.D,
    // Thêm các phím mũi tên (Arrow Keys)
    arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
    arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
    arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
    arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,
  });
}

function update() {
  // Tính khoảng cách giữa người và xe
  let distance = Phaser.Math.Distance.Between(player.x, player.y, car.x, car.y);

  // --- HỆ THỐNG KIỂM TRA LÊN / XUỐNG XE (BẤM F) ---
  if (Phaser.Input.Keyboard.JustDown(keyF)) {
    // Chỉ bắt sự kiện 1 lần nhấn, không tính đè phím
    if (!inVehicle && distance < INTERACT_DISTANCE) {
      // LÊN XE
      inVehicle = true;
      player.setVisible(false); // Ẩn nhân vật đi
      player.physicsBodyType = Phaser.Physics.NONE; // Tắt vật lý nhân vật
      this.cameras.main.startFollow(car, true, 0.05, 0.05); // Camera chuyển sang bám theo XE
      console.log("Đã lên xe! Nhấn WASD để lái, F để xuống.");
    } else if (inVehicle) {
      // XUỐNG XE
      inVehicle = false;
      player.setVisible(true); // Hiện lại nhân vật
      player.physicsBodyType = Phaser.Physics.ARCADE;

      // Đặt nhân vật xuất hiện ở bên trái chiếc xe một chút để tránh bị đè tọa độ
      player.setPosition(car.x - 40, car.y);
      this.cameras.main.startFollow(player, true, 0.05, 0.05); // Camera bám theo NGƯỜI

      // Đóng băng vận tốc xe khi xuống
      car.setVelocity(0);
      console.log("Đã xuống xe.");
    }
  }

  if (!inVehicle) {
    player.setVelocity(0);
    playerEnergy = Math.max(0, playerEnergy - playerEnergyLoss);

    if (Phaser.Input.Keyboard.JustDown(keyQ)) {
      if (playerEnergy >= 100) {
        console.log("Năng lượng đã đầy.");
      } else if (playerInventory.food > 0 || playerInventory.water > 0) {
        const source = playerInventory.food > 0 ? "food" : "water";
        playerInventory[source] -= 1;
        playerEnergy = Math.min(100, playerEnergy + 30);
        console.log(
          `Đã dùng 1 ${source === "food" ? "thức ăn" : "nước"}, hồi 30% năng lượng.`,
        );
      } else {
        console.log("Không có thức ăn hoặc nước trong túi.");
      }
      drawEnergyPlayer();
    }

    if (
      distance < INTERACT_DISTANCE &&
      keyT.isDown &&
      playerInventory.energyCells > 0 &&
      carStats.energy < carStats.maxStats
    ) {
      isRefueling = true;
      player.setVelocity(0);
      if (refuelProgress < 100) {
        refuelProgress += 0.8;
        drawActionProgress(refuelBar, player.x - 25, player.y - 42, refuelProgress, 0x00d2d3);
      } else {
        onRefuelComplete();
      }
    } else if (isRefueling) {
      isRefueling = false;
      refuelProgress = 0;
      refuelBar.setVisible(false);
    }

    if (!isInventoryOpen && !isRefueling && distance < INTERACT_DISTANCE && keyE.isDown) {
      isRepairing = true;
      if (repairProgress < 100) {
        repairProgress += 0.5;
        drawActionProgress(repairBar, player.x - 25, player.y - 30, repairProgress, 0x2ecc71);
      } else {
        onRepairComplete();
      }
    } else if (isRepairing) {
      isRepairing = false;
      repairProgress = 0;
      repairBar.setVisible(false);
    }

    if (!isRepairing && !isRefueling && !isSleeping) {
      const currentDynamicSpeed = getPlayerSpeedWithWeight();
      const velocity = getMoveVelocity(cursors, currentDynamicSpeed);
      player.setVelocity(velocity.x, velocity.y);
    }
  }

  if (inVehicle) {
    car.setVelocity(0);
    const vel = getMoveVelocity(cursors, carSpeed);
    if (carStats.energy > 0) {
      carStats.energy -= energyLossPassive;
      if (vel.x || vel.y) {
        carStats.energy -= energyLossActive;
        car.setVelocity(vel.x, vel.y);
        car.angle = Phaser.Math.RadToDeg(Math.atan2(vel.y, vel.x)) + 90;
      }
      carStats.energy = Math.max(0, carStats.energy);
    } else {
      console.log("Xe đã cạn kiệt năng lượng! Hãy xuống xe tìm Lõi pin.");
    }
    player.setPosition(car.x, car.y);
    drawEnergyBar();
  }

  if (isStunned) {
    brainSync = Math.min(100, brainSync + brainSyncGain);
  } else if (isWearingHeadphones) {
    brainSync = Math.max(0, brainSync - brainSyncLoss);
  } else {
    brainSync = Math.min(100, brainSync + brainSyncGain);
  }

  if (!isGameOver && (brainSync >= 100 || playerEnergy <= 0 || carStats.durability <= 0)) {
    const reason =
      brainSync >= 100
        ? "BrainSync đã đạt 100%."
        : playerEnergy <= 0
          ? "Năng lượng nhân vật đã về 0%."
          : "Độ bền của xe đã về 0%.";
    showGameOver(this, reason);
  }


  if (isGameOver) {
    return;
  }

  // --- CƠ CHẾ QUA MÀN GIẢ (RELOAD MAP KHI ĐI SANG RÌA TRÁI) ---
  // Kiểm tra nếu tọa độ X của nhân vật chạm hoặc vượt quá rìa trái (ví dụ: sát mép < 20 pixel)
  if (player.x < WORLD_RESET_X) {
    console.log("Đang chuyển màn... Restarting map!");

    // Dừng toàn bộ âm thanh cũ để scene mới phát lại từ đầu
    this.sound.stopAll();

    // Thực hiện reload lại toàn bộ Scene hiện tại
    this.scene.restart();
  }
  drawEnergyPlayer();
  drawBrainSync();

  // Kiểm tra xem nhân vật CÓ ĐANG DI CHUYỂN hay không (đang bấm các nút di chuyển)
  let isMoving =
    cursors.left.isDown ||
    cursors.right.isDown ||
    cursors.up.isDown ||
    cursors.down.isDown ||
    cursors.arrowLeft.isDown ||
    cursors.arrowRight.isDown ||
    cursors.arrowUp.isDown ||
    cursors.arrowDown.isDown;

  // --- LOGIC ÂM THANH THEO CƠ CHẾ AUDIO MASKING ---
  if (isWearingHeadphones) {
    // TRƯỜNG HỢP 1: ĐANG ĐEO TAI NGHE (BẬT WALKMAN)

    // Nhạc Walkman phải phát
    if (!bgmWalkman.isPlaying) {
      bgmWalkman.resume(); // hoặc .play() nếu trước đó dùng .stop()
    }

    if (isStunned) {
      let recoveryRatio = stunSpacePressCount / STUN_SPACE_RECOVER_COUNT;
      bgmWalkman.setVolume(0.1 + 0.5 * recoveryRatio);
    } else {
      bgmWalkman.setVolume(0.6);
    }

    // Khi đeo tai nghe thì không nghe tiếng bước chân
    sfxFootsteps.pause();
  } else {
    // TRƯỜNG HỢP 2: THÁO TAI NGHE (TẮT WALKMAN)

    // Nhạc Walkman phải dừng lại ngay lập tức
    bgmWalkman.pause();

    // Tiếng bước chân chỉ phát khi nhân vật thực sự đang di chuyển trên mặt đất
    if (isMoving && !inVehicle) {
      if (!sfxFootsteps.isPlaying) {
        sfxFootsteps.resume();
      }
    } else {
      // Đứng yên hoặc đang ngồi trên xe thì không phát tiếng bước chân đi bộ
      sfxFootsteps.pause();
    }
  }
  monstersGroup.getChildren().forEach((monster) => {
    updateRandomMonsterMovement(this, monster);

    let distanceToPlayer = Phaser.Math.Distance.Between(
      player.x,
      player.y,
      monster.x,
      monster.y,
    );

    // Điều chỉnh âm lượng bước chân quái vật theo khoảng cách và trạng thái di chuyển
    if (monster.walkSound) {
      if (monster.isPaused || monster.isAttacking || isGameOver || distanceToPlayer > 500 || isWearingHeadphones) {
        monster.walkSound.setVolume(0);
      } else {
        // Càng gần âm lượng càng to, tối đa là 0.8
        let vol = (1 - (distanceToPlayer / 500)) * 0.8;
        monster.walkSound.setVolume(vol);
      }
    }

    // Cập nhật dấu chỉ hướng quái vật (dấu "-")
    if (monster.indicator) {
      if (isWearingHeadphones || isGameOver || !monster.active) {
        monster.indicator.setVisible(false);
      } else {
        let angle = Phaser.Math.Angle.Between(player.x, player.y, monster.x, monster.y);

        // Chỉ hiện khi quái vật ở cách một khoảng nhất định (tránh chồng chéo lên người chơi)
        if (distanceToPlayer > 80 && distanceToPlayer < 700) {
          monster.indicator.setVisible(true);
          // Đặt dấu "-" chạy quanh người chơi với bán kính 70 pixel chỉ hướng quái vật
          monster.indicator.x = player.x + Math.cos(angle) * 70;
          monster.indicator.y = player.y + Math.sin(angle) * 70;
          monster.indicator.setRotation(angle);
        } else {
          monster.indicator.setVisible(false);
        }
      }
    }

    if (distanceToPlayer > ATTACK_DISTANCE && monster.isSoundPlayed) {
      monsterAttackSound.stop();
      monster.isSoundPlayed = false;
    }
  });

  bulletsGroup.getChildren().forEach((bullet) => {
    if (
      bullet.active &&
      !this.physics.world.bounds.contains(bullet.x, bullet.y)
    ) {
      destroyBullet(bullet);
    }
  });

  if (!inVehicle) {
    if (isStunned || isChestOpen || isInventoryOpen) {
      player.setVelocity(0);
      sfxFootsteps.pause();
    } else if (isWearingHeadphones) {
      sfxFootsteps.pause();
    } else if (!isHurt) {
      cursors.left.isDown || cursors.arrowLeft.isDown ||
        cursors.right.isDown || cursors.arrowRight.isDown ||
        cursors.up.isDown || cursors.arrowUp.isDown ||
        cursors.down.isDown || cursors.arrowDown.isDown
        ? sfxFootsteps.resume()
        : sfxFootsteps.pause();
    } else if (!isStunned) {
      player.setVelocity(0);
      sfxFootsteps.pause();
      brainSync = Math.max(0, brainSync + brainSyncGain); // Khi bị thương, đồng bộ não giảm nhanh hơn
    } else {
      player.setVelocity(0);
      sfxFootsteps.pause();
    }
  }
  if (isStunned && Phaser.Input.Keyboard.JustDown(keySpace)) {
    stunSpacePressCount += 1;
    stunLastPressTime = this.time.now;
    stunLastDecayTime = this.time.now;
    console.log(`Đang choáng: ${stunSpacePressCount}/${STUN_SPACE_RECOVER_COUNT}`);

    if (stunSpacePressCount >= STUN_SPACE_RECOVER_COUNT) {
      isStunned = false;
      isHurt = false;
      stunSpacePressCount = 0;
      stunLastPressTime = 0;
      stunLastDecayTime = 0;
      player.clearTint();
      if (stunVignette) stunVignette.setVisible(false);
      console.log("Đã tỉnh lại sau khi bấm Space 10 lần.");

      if (soundHeart) soundHeart.pause();
      if (soundTinnitus) soundTinnitus.pause();
    }
  }

  if (stunVignette) {
    if (isStunned) {
      stunVignette.setVisible(true);
      let recoveryRatio = stunSpacePressCount / STUN_SPACE_RECOVER_COUNT;
      stunVignette.setAlpha(Math.max(0, 1 - recoveryRatio));
    } else {
      stunVignette.setVisible(false);
    }
  }

  if (isStunned) {
    let recoveryRatio = stunSpacePressCount / STUN_SPACE_RECOVER_COUNT;
    if (soundHeart) {
      if (isWearingHeadphones) {
        soundHeart.setVolume(0);
      } else {
        soundHeart.setVolume(Math.max(0, 1 - recoveryRatio));
      }
      if (!soundHeart.isPlaying) soundHeart.play();
    }
    if (soundTinnitus) {
      if (isWearingHeadphones) {
        soundTinnitus.setVolume(0);
      } else {
        soundTinnitus.setVolume(Math.max(0, 1 - recoveryRatio));
      }
      if (!soundTinnitus.isPlaying) soundTinnitus.play();
    }
  }

  if (isStunned && stunSpacePressCount > 0) {

    const now = this.time.now;
    const idleTime = now - stunLastPressTime;

    if (
      idleTime >= STUN_DECAY_START_DELAY &&
      now - stunLastDecayTime >= STUN_DECAY_STEP_MS
    ) {
      stunSpacePressCount = Math.max(0, stunSpacePressCount - 1);
      stunLastDecayTime = now;
      console.log(`Thanh choáng tụt lại: ${stunSpacePressCount}/${STUN_SPACE_RECOVER_COUNT}`);
    }
  }

  // --- HỆ THỐNG NẠP ĐẠN CHO SÚNG (PHÍM R) ---
  if (Phaser.Input.Keyboard.JustDown(keyR) && !inVehicle && !isStunned && !isReloading && playerInventory.ammo > 0) {
    if (currentAmmo < maxAmmo) {
      isReloading = true;
      console.log("Đang nạp đạn...");
      if (reloadSound && !isWearingHeadphones) {
        reloadSound.play();
      }

      this.time.delayedCall(3500, () => {
        const needed = maxAmmo - currentAmmo;
        const toReload = Math.min(needed, playerInventory.ammo);
        currentAmmo += toReload;
        playerInventory.ammo -= toReload;
        isReloading = false;
        if (ammoText) {
          ammoText.setText(`Đạn: ${currentAmmo}/${maxAmmo} (${playerInventory.ammo})`);
        }
        console.log("Nạp đạn hoàn tất! Đạn dự phòng:", playerInventory.ammo);
      });
    }
  }

  // --- HỆ THỐNG WALKMAN (PHÍM H) ---
  if (Phaser.Input.Keyboard.JustDown(keyH)) {
    if (!isWearingHeadphones && walkmanEnergy > 0) {
      isWearingHeadphones = true;
      console.log("Đã đeo tai nghe!");
    } else if (isWearingHeadphones) {
      isWearingHeadphones = false;
      console.log("Đã tháo tai nghe!");
    } else {
      console.log("Walkman đã hết pin! Hãy thay pin trong túi đồ.");
    }
  }

  // --- HỆ THỐNG ĐÈN PIN (PHÍM P) ---
  if (Phaser.Input.Keyboard.JustDown(keyP)) {
    if (!isFlashlightOn && flashlightEnergy > 0) {
      isFlashlightOn = true;
      if (flashlightOnSound && !isWearingHeadphones) flashlightOnSound.play();
      console.log("Đã bật đèn pin!");
    } else if (isFlashlightOn) {
      isFlashlightOn = false;
      if (flashlightOffSound && !isWearingHeadphones) flashlightOffSound.play();
      console.log("Đã tắt đèn pin!");
    } else {
      console.log("Đèn pin đã hết năng lượng!");
    }
  }

  // --- LOGIC TIÊU HAO NĂNG LƯỢNG THIẾT BỊ ---
  if (isWearingHeadphones) {
    walkmanEnergy -= walkmanDrainRate;
    if (walkmanEnergy <= 0) {
      walkmanEnergy = 0;
      isWearingHeadphones = false; // Ép tháo tai nghe
      bgmWalkman.pause(); // Ép tắt nhạc
      console.log("Walkman cạn năng lượng! Sóng não bắt đầu tăng!");
    }
  }

  if (isFlashlightOn) {
    flashlightEnergy -= flashlightDrainRate;
    if (flashlightEnergy <= 0) {
      flashlightEnergy = 0;
      isFlashlightOn = false; // Ép tắt đèn
      if (flashlightOffSound && !isWearingHeadphones) flashlightOffSound.play();
    }
  }

  // Trong hàm update() của ông:
  if (shadowImage && shadowImage.alpha > 0) {
    updateFlashlightOverlay(this);
  }

  //Kiểm tra E đóng hay mở
  if (Phaser.Input.Keyboard.JustDown(keyE)) {
    if (isInventoryOpen) {
      toggleInventory();
    }
    else if (isChestOpen) {
      // Nếu rương đang mở, bấm E sẽ gọi hàm xử lý đóng rương
      tryOpenNearByChest(this);
    } else {
      // Nếu rương đang đóng, ưu tiên quét nhặt item rơi tự do trước
      const pickedUp = tryPickupNearbyItems();
      if (!pickedUp) {
        // Nếu không nhặt được item rơi nào, tiến hành kiểm tra mở rương gần đó
        const openedChest = tryOpenNearByChest(this);
        if (!openedChest) {
          toggleInventory();
        }
      }
    }
  }
  //Mở túi đồ thì nhân vật đứng yên
  // Nếu túi đồ đang mở, đứng yên và không cho bấm nút di chuyển phía dưới
  if (isInventoryOpen) {
    if (player && player.body) {
      player.body.setVelocity(0, 0);
    }
    return; // Dừng hàm update tại đây
  }

  //Hệ thống đi ngủ phím L
  if (!isSleeping && !inVehicle && distance < INTERACT_DISTANCE && Phaser.Input.Keyboard
    .JustDown(keyL)
  ) {
    console.log("Đang đi ngủ")
    isSleeping = true;
    player.body.setVelocity(0, 0);
    this.cameras.main.fadeOut(1500, 0, 0, 0);
    this.time.delayedCall(1000, () => {
      gameTime.hour += 6;
      if (gameTime.hour >= 24) gameTime.hour = gameTime.hour - 24;
      hoursAwake = 0;
      checkDayNightCycle(this, gameTime.hour);

      //Cập nhật textUI
      let strHour = gameTime.hour.toString().padStart(2, '0');
      let strMinute = gameTime.minute.toString().padStart(2, '0');
      if (timeText) timeText.setText(`${strHour}:${strMinute}`);
      console.log("Bạn đã ngủ 6 tiếng");

      //Sét lại tint screen
      this.cameras.main.fadeIn(1500, 0, 0, 0);
      this.time.delayedCall(1500, () => {
        isSleeping = false;
      });
    });
  }

  updateFlashlightOverlay(this);
}

function onRepairComplete() {
  isRepairing = false;
  repairProgress = 0;
  repairBar.setVisible(false);

  // Logic cộng tài nguyên từ GDD
  // Giả sử kiểm tra trong hành lý người chơi có nguyên liệu hay không rồi mới cộng
  carStats.durability = Math.min(carStats.durability + 25, carStats.maxStats);

  console.log("Sửa xe thành công! Độ bền hiện tại:", carStats.durability + "%");
  // Thêm hiệu ứng âm thanh hoặc màn hình thông báo ở đây nếu cần
}

function drawEnergyBar() {
  drawProgressBar(
    energyBarUI,
    20,
    20,
    carStats.energy,
    carStats.maxStats,
    carStats.energy > 30 ? 0xf1c40f : 0xe74c3c,
  );
}

function drawEnergyPlayer() {
  drawProgressBar(
    energyplayerUI,
    20,
    50,
    playerEnergy,
    100,
    playerEnergy > 30 ? 0x3498db : 0xe74c3c,
  );
}

function onRefuelComplete() {
  isRefueling = false;
  refuelProgress = 0;
  refuelBar.setVisible(false);

  // Trừ 1 Lõi pin trong túi đồ người chơi
  playerInventory.energyCells -= 1;

  // Cộng +40% Năng lượng cho xe theo đúng thông số GDD
  carStats.energy = Math.min(carStats.energy + 40, carStats.maxStats);

  console.log("Nạp nhiên liệu thành công!");
  console.log("Năng lượng xe hiện tại:", Math.round(carStats.energy) + "%");
  console.log("Số Lõi pin còn lại trong túi:", playerInventory.energyCells);

  // Cập nhật lại thanh UI năng lượng ở góc màn hình ngay lập tức
  if (typeof drawEnergyBar === "function") {
    drawEnergyBar();
  }
}
// Hàm xử lý khi Nhân vật đi xuyên qua (nhặt) cục pin
function collectEnergyCell(playerSprite, cellSprite) {
  // 1. Xóa cục pin đó khỏi bản đồ ngay lập tức để không bị nhặt trùng
  cellSprite.destroy();

  // 2. Cộng thêm 1 Lõi pin vào túi đồ (Inventory) đã khai báo ở tính năng trước
  playerInventory.energyCells += 1;

  // 3. Log ra màn hình console để kiểm tra kết quả
  console.log(
    "Đã nhặt 1 Lõi pin! Số pin hiện tại trong túi:",
    playerInventory.energyCells,
  );
}
function collectFood(playerSprite, foodSprite) {
  foodSprite.destroy();
  playerInventory.food += 1;
  console.log(
    "Đã nhặt 1 phần thức ăn! (Tính năng ăn uống sẽ được phát triển sau)",
  );
}

function collectWater(playerSprite, waterSprite) {
  waterSprite.destroy();
  playerInventory.water += 1;
  console.log(
    "Đã nhặt 1 phần nước! (Tính năng ăn uống sẽ được phát triển sau)",
  );
}

function collectAmmo(playerSprite, ammoSprite) {
  ammoSprite.destroy();
  const ammoAdded = 6;
  playerInventory.ammo += ammoAdded;
  if (ammoText) {
    ammoText.setText(`Đạn: ${currentAmmo}/${maxAmmo} (${playerInventory.ammo})`);
  }
  console.log(`Đã nhặt 1 hộp đạn (+${ammoAdded})! Đạn dự phòng: ${playerInventory.ammo}`);
}

function updateFlashlightOverlay(scene) {
  if (!shadowTexture) return;
  const canvas = shadowTexture.getSourceImage();
  const ctx = canvas.getContext("2d");

  // Xoá canvas cũ
  ctx.clearRect(0, 0, 800, 600);

  // Phủ bóng tối đen mờ
  ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
  ctx.fillRect(0, 0, 800, 600);

  const cam = scene.cameras.main;
  const target = inVehicle ? car : player;
  const playerX = target.x - cam.worldView.x; // Tính toán vị trí thực tế của nhân vật trên màn hình
  const playerY = target.y - cam.worldView.y;

  if (isFlashlightOn || inVehicle) {
    let angle = 0;
    let length = 280; // Tầm xa đèn pin
    let coneAngle = 0.45; // Độ rộng góc đèn pin (radians)

    if (inVehicle) {
      // Khi ở trên xe, hướng đèn pin là hướng xe
      angle = Phaser.Math.DegToRad(car.angle - 90);
      length = 400; // Đèn xe chiếu xa hơn
      coneAngle = 0.55; // Đèn xe rộng hơn

      // Tạo một vùng sáng nhỏ xung quanh xe
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(playerX, playerY, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Khi đi bộ, đèn pin hướng theo con trỏ chuột
      const mouseX = scene.input.activePointer.x;
      const mouseY = scene.input.activePointer.y;
      angle = Math.atan2(mouseY - playerY, mouseX - playerX);

      //Tính toán hình phạt do thiếu ngủ
      let fatigueAngleShift = 0;
      if (hoursAwake >= 24) {
        fatigueAngleShift = (hoursAwake - 24) * 15; // Cứ mỗi 1 giờ sau 24 giờ không ngủ thì lệch góc 0.02 radian
      }
      //Áp dụng cho đèn pin
      length = Math.max(50, length - fatigueAngleShift);

      // Tạo một vùng sáng nhỏ xung quanh người chơi
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(playerX, playerY, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Vẽ hình nón ánh sáng cắt vào lớp bóng tối
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";

    // Sử dụng radial gradient để làm cho ánh sáng đèn pin mờ dần ở rìa nón sáng
    const lightGrad = ctx.createRadialGradient(
      playerX,
      playerY,
      20,
      playerX,
      playerY,
      length
    );
    lightGrad.addColorStop(0, "rgba(0, 0, 0, 1.0)");
    lightGrad.addColorStop(0.8, "rgba(0, 0, 0, 0.8)");
    lightGrad.addColorStop(1, "rgba(0, 0, 0, 0.0)");

    ctx.fillStyle = lightGrad;
    ctx.beginPath();
    ctx.moveTo(playerX, playerY);
    ctx.arc(playerX, playerY, length, angle - coneAngle, angle + coneAngle);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // Ngay cả khi tắt đèn pin, vẫn cho một vòng sáng cực nhỏ quanh người chơi để thấy đường di chuyển tối thiểu
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(playerX, playerY, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  shadowTexture.update();
}
function drawBrainSync() {
  drawProgressBar(
    brainSyncBarUI,
    20,
    80,
    brainSync,
    100,
    brainSync > 30 ? 0x9b59b6 : 0xe74c3c,
  );
}
function touchMonster(playerSprite, monster) {
  if (monster.isAttacking) return; // Nếu quái đang trong trạng thái tấn công, không kích hoạt lại
  monster.isAttacking = true; // Đánh dấu quái đang tấn công để tránh kích hoạt lại liên tục
  monster.setVelocity(0, 0); // Đứng yên ngay khi bắt đầu tấn công
  if (monsterAttackSound && !monsterAttackSound.isSoundPlaying) {
    monsterAttackSound.play();
  }
  this.time.delayedCall(5000, () => {
    // Sau 1 giây, reset trạng thái tấn công của quái
    if (!monster.active || !playerSprite.active) {
      monster.isAttacking = false;
      return;
    } // Nếu quái hoặc người chơi đã chết, không cần reset
    let distanceToPlayer = Phaser.Math.Distance.Between(
      playerSprite.x,
      playerSprite.y,
      monster.x,
      monster.y,
    );
    if (distanceToPlayer < ATTACK_DISTANCE) {
      // Nếu quái vẫn còn gần người chơi sau 1 giây, gây sát thương
      if (!inVehicle) {
        // Nếu người chơi đang đi bộ, bị tấn công
        isHurt = true; // Đánh dấu người chơi đang bị thương để có thể thêm hiệu ứng hoặc logic giảm HP sau này
        isStunned = true; // Đánh dấu người chơi đang bị choáng để khóa di chuyển trong thời gian bị tấn công
        stunSpacePressCount = 0;
        stunLastPressTime = 0;
        stunLastDecayTime = 0;
        player.setTint(0xff0000); // Hiệu ứng đỏ khi bị tấn công (có thể thay bằng hiệu ứng khác nếu muốn)
        player.setVelocity(0); // Đóng băng nhân vật khi bị tấn công (có thể thay bằng đẩy lùi hoặc hiệu ứng khác nếu muốn)
        brainSync = Math.min(100, Math.max(0, brainSync + monstersStats.damage)); // Giữ brainSync trong khoảng 0-100 khi bị quái tấn công
        drawBrainSync(); // Cập nhật lại thanh đồng bộ não bộ của người chơi

        if (soundHeart) {
          soundHeart.setVolume(1.0);
          if (!soundHeart.isPlaying) soundHeart.play();
        }
        if (soundTinnitus) {
          soundTinnitus.setVolume(1.0);
          if (!soundTinnitus.isPlaying) soundTinnitus.play();
        }
      } else {
        carStats.durability = Math.max(
          0,
          carStats.durability - monstersStats.damage,
        ); // Giảm 20% độ bền xe khi bị quái tấn công
        drawEnergyBar(); // Cập nhật lại thanh năng lượng của xe
      }
      this.cameras.main.shake(3000, 0.05); // Hiệu ứng rung màn hình khi bị tấn công
      console.log("Quái vật tấn công! Bạn đã thua!");
      // Ở đây có thể thêm logic giảm HP người chơi hoặc kết thúc game
    }
    monster.isAttacking = false; // Reset trạng thái tấn công của quái sau khi đã kiểm tra và gây sát thương nếu cần
    setupRandomMonsterMovement(this, monster); // Cho quái di chuyển lại sau khi tấn công xong
  });
}
function updateGameTime() {
  //Mỗi giây trôi qua tương ứng sô phút trong game
  gameTime.minute += timeScale;
  //Nếu số phút lớn hơn hoặc bằng 60, tăng số giờ và cập nhật số phút còn lại
  if (gameTime.minute >= 60) {
    let extraHours = Math.floor(gameTime.minute / 60);
    gameTime.hour += extraHours;
    gameTime.minute %= 60;
  }
  //Nếu số giờ lớn hơn hoặc bằng 24, cập nhật số giờ còn lại
  if (gameTime.hour >= 24) {
    gameTime.hour = gameTime.hour % 24;
  }
  //Tạo chuỗi giờ và phút dạng HH:mm
  let strHour = gameTime.hour.toString().padStart(2, '0');
  let strMin = gameTime.minute.toString().padStart(2, '0');

  //Cập nhật lên UI
  gameTimeText.setText(` Thời gian: ${strHour}:${strMin}`)
}
function checkDayNightCycle(scene, hour) {
  if (hour >= 18 || hour <= 6) {
    if (!isNight) {
      isNight = true;
      console.log("Hoàng hôn bắt đầu lặn... Bóng tối bắt đầu xâm chiếm");

      // Tween làm mờ dần màn hình (Tăng alpha từ từ lên 1)
      scene.tweens.add({
        targets: shadowImage,
        alpha: 1,
        duration: 2000,
        ease: 'Linear'
      });
    }
  } else {
    if (isNight) {
      isNight = false;
      console.log("Mặt trời đang lên....xua tan bóng tối");

      // Tween làm sáng dần màn hình (Giảm alpha từ 1 về 0)
      scene.tweens.add({
        targets: shadowImage,
        alpha: 0,
        duration: 2000,
        ease: 'Linear'
      });
    }
  }
}
const itemlabels = {
  food: "Đồ ăn",
  water: "Nước uống",
  energyCells: "Pin năng lượng",
  ammo: "Đạn"
};

function tryOpenNearByChest(scene) {
  // Nếu rương đang mở thì nhấn phím E để đóng lại
  if (isChestOpen) {
    closeChestUI();
    return true;
  }

  const nearestChest = getNearestItem(player, chestsGroup, INTERACT_DISTANCE);
  if (!nearestChest) {
    showHint("Không có rương nào ở gần");
    return false;
  }

  // ĐỒNG NHẤT: Sử dụng thuộc tính 'chestItems' (có chữ s) cho rương
  if (!nearestChest.chestItems) {
    // Tạo vật phẩm ngẫu nhiên
    nearestChest.chestItems = generateChestItems();
  }

  isChestOpen = true;
  currentOpenChest = nearestChest;

  // SỬA: Phải truyền biến 'scene' vào đây để hàm dưới có dữ liệu vẽ chữ
  showChestUI(scene);
  return true;
}

function showChestUI(scene) {
  if (chestUIContainer) {
    chestUIContainer.setVisible(true);
  }
  // SỬA: Thêm chữ 's' vào thành chestItemTexts để sửa lỗi crash dòng 1748
  if (chestItemTexts && chestItemTexts.forEach) {
    chestItemTexts.forEach(text => text.destroy());
  }
  chestItemTexts = [];

  // ĐỒNG NHẤT: Check điều kiện mảng chestItems (có s)
  if (!currentOpenChest || !currentOpenChest.chestItems || currentOpenChest.chestItems.length === 0) {
    showHint("Rương rỗng hoặc không tồn tại");
    closeChestUI();
    return;
  }

  // Duyệt qua mảng đồ đang có trong rương để hiển thị thành từng hàng
  currentOpenChest.chestItems.forEach((item, index) => {
    let yOffset = -50 + index * 50; // Khoảng cách dòng hiển thị
    let label = itemlabels[item.type] || item.type;

    // Text hiển thị số lượng vật phẩm và tên
    let itemText = scene.add.text(-150, yOffset, `${label} x${item.quantity}`, {
      fontFamily: "'Courier New',monospace",
      fontSize: '16px',
      fill: '#ffffff',
      fontStyle: 'bold'
    });
    chestUIContainer.add(itemText);
    chestItemTexts.push(itemText);

    // SỬA: Đổi tên biến đồng nhất từ 'takeBt' thành 'takeBtn' (có chữ n)
    let takeBtn = scene.add.text(140, yOffset, "[TAKE]", {
      fontFamily: "'Courier New',monospace",
      fontSize: '16px',
      fill: '#ffffff',
      fontStyle: 'bold',
      padding: { left: 8, right: 8, top: 4, bottom: 4 }
    }).setOrigin(0, 0.5).setScrollFactor(0).setInteractive({ useHandCursor: true });

    // Sự kiện khi người chơi click chuột vào nút [TAKE] cụ thể
    takeBtn.on("pointerdown", () => {
      // Cộng vật phẩm vào kho đồ người chơi dựa vào loại đồ
      if (item.type === "ammo") {
        playerInventory.ammo += item.quantity;
        if (ammoText) {
          ammoText.setText(`Đạn: ${currentAmmo}/${maxAmmo} (${playerInventory.ammo})`);
        }
      } else {
        playerInventory[item.type] += item.quantity;
      }
      console.log(`Đã chọn lấy ${item.quantity} ${label} vào túi đồ.`);

      // Xóa món đồ vừa được lấy ra khỏi danh sách của rương này
      currentOpenChest.chestItems.splice(index, 1);

      // Nếu rương đã hết sạch đồ, hủy thực thể rương trên bản đồ và đóng panel
      if (currentOpenChest.chestItems.length === 0) {
        currentOpenChest.destroy();
        currentOpenChest = null;
        closeChestUI();
        console.log("Rương đã trống và được dọn dẹp khỏi bản đồ.");
      } else {
        // Nếu vẫn còn đồ khác, gọi lại chính nó để vẽ lại danh sách mới cập nhật
        showChestUI(scene);
      }
    });

    chestUIContainer.add(takeBtn);
    chestItemTexts.push(takeBtn);
  });
}

function closeChestUI() {
  isChestOpen = false;
  if (chestUIContainer) {
    chestUIContainer.setVisible(false);
  }
  // Dọn dẹp rác bộ nhớ text động
  if (chestItemTexts && chestItemTexts.forEach) {
    chestItemTexts.forEach(txt => txt.destroy());
  }
  chestItemTexts = [];
}
function toggleInventory() {
  // 1. Sửa lại thống nhất dùng biến isInventoryOpen
  isInventoryOpen = !isInventoryOpen;

  if (isInventoryOpen) {
    // Trước khi mở, quét để đồng bộ số lượng lên UI
    for (let key in inventoryTexts) {
      if (playerInventory[key] != undefined) {
        inventoryTexts[key].setText(playerInventory[key]);
      }
    }
    // Hiện khung túi đồ
    inventoryContainer.setVisible(true);

    // Bắt nhân vật đứng yên khi mở túi
    if (player && player.body) {
      player.body.setVelocity(0, 0);
    }
    console.log("🎒 Đang kiểm tra túi đồ...");
  } else {
    // Ẩn khung túi đồ khi đóng
    inventoryContainer.setVisible(false);
    console.log("🎒 Đã đóng túi đồ.");
  }

  // // Đoạn cuối cùng bên trong block `if (isInventoryOpen)` của ông:
  // let totalWeight = 0;
  // for (let key in playerInventory) {
  //   if (ITEM_WEIGHTS[key]) totalWeight += playerInventory[key] * ITEM_WEIGHTS[key];
  // }
  // // Hiển thị lên UI (lấy 1 chữ số thập phân cho đẹp)
  // if (inventoryTexts["weightDisplay"]) {
  //   inventoryTexts["weightDisplay"].setText(`Trọng lượng: ${totalWeight.toFixed(1)} kg`);
  // }
  // ... đoạn code mở/ẩn container của ông ...

  if (isInventoryOpen) {
    // Gọi hàm cập nhật cân nặng mỗi khi mở túi
    updateWeightUI();
  }
}

function showHint(message) {
  console.log("HINT:", message);
}

//Vứt đồ ra khỏi túi đò
function dropItem(itemKey, scene) {
  //Kiểm tra số lượng đồ
  if (playerInventory[itemKey] && playerInventory[itemKey] > 0) {
    //Giảm số lượng đồ trong túi đồ 
    playerInventory[itemKey]--;

    //Cập nhật hiển thị
    if (inventoryTexts[itemKey]) {
      inventoryTexts[itemKey].setText(playerInventory[itemKey]);
    }
    updateWeightUI();

    //Vị trí rơi tự nhiên
    const dropX = player.x + Phaser.Math.Between(-10, 10);
    const dropY = player.y + Phaser.Math.Between(-10, 10);
    //Sinh ra vật phẩm rớt, có thể nhặt được
    if (itemKey === "energyCells") {
      let cell = energyCellsGroup.create(dropX, dropY, "energy_cell_sprite");
      if (cell) cell.setScale(0.8);
    } else if (itemKey === "food") {
      let food = groupFood.create(dropX, dropY, "food_sprite");
      if (food) food.setScale(0.8);
    } else if (itemKey === "water") {
      let water = groupWater.create(dropX, dropY, "water_sprite");
      if (water) water.setScale(0.8);
    } else if (itemKey === "ammo") {
      let ammo = groupAmmo.create(dropX, dropY, "ammo_item_sprite");
      if (ammo) ammo.setScale(0.8);
    }
    console.log(`Đã vứt 1 ${itemKey} ở vị trí (${dropX}, ${dropY})`);
  }
}
//Cập nhật text cân nặng của túi đồ
function updateWeightUI() {
  let totalWeight = 0;
  for (let key in playerInventory) {
    if (ITEM_WEIGHTS[key] && playerInventory[key]) {
      totalWeight += playerInventory[key] * ITEM_WEIGHTS[key];
    }
  }
  if (inventoryTexts["weightDisplay"]) {
    inventoryTexts["weightDisplay"].setText(`Trọng lượng: ${totalWeight.toFixed(1)} kg`);
  }
}
// Thêm hàm này vào file của bạn
function updateInventoryUI() {
  // Cập nhật số lượng item
  for (let key in inventoryTexts) {
    if (playerInventory[key] != undefined && inventoryTexts[key]) {
      inventoryTexts[key].setText(playerInventory[key]);
    }
  }
  // Cập nhật % pin của thiết bị
  if (walkmanUIText) {
    walkmanUIText.setText(`Walkman: ${Math.round(walkmanEnergy)}% (Click sạc)`);
  }
  if (flashlightUIText) {
    flashlightUIText.setText(`Đèn pin: ${Math.round(flashlightEnergy)}% (Click sạc)`);
  }
  updateWeightUI();
}