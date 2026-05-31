// Cấu hình cơ bản cho Game
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    physics: {
        default: 'arcade', // Sử dụng hệ thống vật lý Arcade (nhẹ, phù hợp game 2D)
        arcade: {
            gravity: { y: 0 }, // Game Top-down không cần trọng lực
            debug: true        // Bật debug để nhìn rõ khung va chạm (Hitbox) dạng lưới
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

// Khởi tạo đối tượng Game từ cấu hình trên
const game = new Phaser.Game(config);

let player;
let cursors;
const playerSpeed = 200;

// 1. Hàm tải trước tài nguyên (Hình ảnh, âm thanh...)
function preload() {
    // Vì chưa có ảnh pixel thật, ta sẽ dùng một ảnh tạm từ server Phaser để làm Player
    this.load.image('player_placeholder', 'https://labs.phaser.io/assets/sprites/phaser-dude.png');
}

// 2. Hàm khởi tạo các đối tượng khi vào game
function create() {
    // Thêm dòng chữ thông báo trạng thái
    this.add.text(20, 20, "Bản Thử Nghiệm: Di chuyển Top-down", { fill: '#00ff00', fontSize: '18px' });

    // Tạo Player tại tọa độ (400, 300) và bật tính năng Vật lý (Physics)
    player = this.physics.add.sprite(400, 300, 'player_placeholder');
    
    // Yêu cầu Player không được đi ra ngoài rìa màn hình game
    player.setCollideWorldBounds(true);

    // Khởi tạo công cụ bắt sự kiện từ bàn phím (Các phím mũi tên)
    cursors = this.input.keyboard.createCursorKeys();
}

// 3. Hàm cập nhật logic liên tục (Vòng lặp Game Loop)
function update() {
    // Đặt lại vận tốc bằng 0 ở mỗi khung hình (nếu không bấm gì thì nhân vật đứng yên)
    player.setVelocity(0);

    // Xử lý di chuyển Trục X (Trái / Phải)
    if (cursors.left.isDown) {
        player.setVelocityX(-playerSpeed);
    } else if (cursors.right.isDown) {
        player.setVelocityX(playerSpeed);
    }

    // Xử lý di chuyển Trục Y (Lên / Xuống)
    if (cursors.up.isDown) {
        player.setVelocityY(-playerSpeed);
    } else if (cursors.down.isDown) {
        player.setVelocityY(playerSpeed);
    }

    // Chuẩn hóa vận tốc khi đi chéo (Giúp đi chéo không bị nhanh hơn đi thẳng)
    player.body.velocity.normalize().scale(playerSpeed);
}