// 游戏常量
const CANVAS_WIDTH = 500;
const CANVAS_HEIGHT = 500;
const CELL_SIZE = 30;
const TANK_SIZE = 28;
const BULLET_SIZE = 6;
const ENEMY_TANK_SPEED = 1;
const PLAYER_TANK_SPEED = 3;
const BULLET_SPEED = 5;

// 游戏状态
let canvas, ctx;
let playerTank = {
    x: CANVAS_WIDTH / 2 - TANK_SIZE / 2,
    y: CANVAS_HEIGHT - TANK_SIZE - 50, // 调高初始位置，避免与基地重叠
    width: TANK_SIZE,
    height: TANK_SIZE,
    direction: 'up',
    speed: PLAYER_TANK_SPEED,
    bullets: [],
    lives: 3,
    score: 0,
    level: 1,
    isInvincible: false
};

let enemyTanks = [];
let barriers = [];
let gameLoopId;
let lastEnemySpawn = 0;
let keys = {};
let gameOver = false;

// DOM元素
let livesDisplay, scoreDisplay, levelDisplay;

// 初始化游戏
function initGame() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    livesDisplay = document.getElementById('lives');
    scoreDisplay = document.getElementById('score');
    levelDisplay = document.getElementById('level');
    
    // 初始化障碍物
    createBarriers();
    
    // 键盘事件监听
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // 移动设备触摸控制
    setupMobileControls();
    
    // 开始游戏循环
    gameLoopId = requestAnimationFrame(gameLoop);
}

// 创建障碍物
function createBarriers() {
    // 创建固定障碍物
    const barrierPositions = [
        // 顶部防御屏障
        {x: 60, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 90, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 150, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 180, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 300, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 330, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 390, y: 60, width: 30, height: 30, type: 'wall'},
        {x: 420, y: 60, width: 30, height: 30, type: 'wall'},
        
        // 中间障碍物
        {x: 150, y: 180, width: 30, height: 30, type: 'wall'},
        {x: 180, y: 180, width: 30, height: 30, type: 'wall'},
        {x: 300, y: 180, width: 30, height: 30, type: 'wall'},
        {x: 330, y: 180, width: 30, height: 30, type: 'wall'},
        
        // 基地保护
        {x: 210, y: 420, width: 30, height: 30, type: 'wall'},
        {x: 270, y: 420, width: 30, height: 30, type: 'wall'},
        {x: 240, y: 450, width: 30, height: 30, type: 'base'},
        
        // 底部障碍物
        {x: 60, y: 300, width: 30, height: 30, type: 'wall'},
        {x: 90, y: 300, width: 30, height: 30, type: 'wall'},
        {x: 120, y: 300, width: 30, height: 30, type: 'wall'},
        {x: 360, y: 300, width: 30, height: 30, type: 'wall'},
        {x: 390, y: 300, width: 30, height: 30, type: 'wall'},
        {x: 420, y: 300, width: 30, height: 30, type: 'wall'}
    ];
    
    barriers = barrierPositions;
}

// 移动设备控制设置
function setupMobileControls() {
    const upBtn = document.getElementById('up');
    const downBtn = document.getElementById('down');
    const leftBtn = document.getElementById('left');
    const rightBtn = document.getElementById('right');
    const fireBtn = document.getElementById('fire');
    
    // 触摸开始事件
    upBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys['w'] = true; });
    downBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys['s'] = true; });
    leftBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys['a'] = true; });
    rightBtn.addEventListener('touchstart', (e) => { e.preventDefault(); keys['d'] = true; });
    fireBtn.addEventListener('touchstart', (e) => { e.preventDefault(); fireBullet(); });
    
    // 触摸结束事件
    upBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys['w'] = false; });
    downBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys['s'] = false; });
    leftBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys['a'] = false; });
    rightBtn.addEventListener('touchend', (e) => { e.preventDefault(); keys['d'] = false; });
}

// 键盘事件处理
function handleKeyDown(e) {
    // 仅对字母键进行小写转换
    if (/^[a-zA-Z]$/.test(e.key)) {
        keys[e.key.toLowerCase()] = true;
    } else {
        // 其他按键保持原样
        keys[e.key] = true;
    }
    
    if (e.key === ' ') {
        e.preventDefault();
        fireBullet();
    }
    
    // 确保Enter键检测正确工作，支持多种可能的key值
    if (gameOver && (e.key === 'Enter' || e.keyCode === 13)) {
        resetGame();
    }
}

function handleKeyUp(e) {
    keys[e.key.toLowerCase()] = false;
}

// 发射子弹
function fireBullet() {
    // 限制子弹数量
    if (playerTank.bullets.length >= 3) return;
    
    let bulletX, bulletY;
    
    // 根据坦克方向确定子弹初始位置
    switch (playerTank.direction) {
        case 'up':
            bulletX = playerTank.x + playerTank.width / 2 - BULLET_SIZE / 2;
            bulletY = playerTank.y - BULLET_SIZE;
            break;
        case 'down':
            bulletX = playerTank.x + playerTank.width / 2 - BULLET_SIZE / 2;
            bulletY = playerTank.y + playerTank.height;
            break;
        case 'left':
            bulletX = playerTank.x - BULLET_SIZE;
            bulletY = playerTank.y + playerTank.height / 2 - BULLET_SIZE / 2;
            break;
        case 'right':
            bulletX = playerTank.x + playerTank.width;
            bulletY = playerTank.y + playerTank.height / 2 - BULLET_SIZE / 2;
            break;
    }
    
    playerTank.bullets.push({
        x: bulletX,
        y: bulletY,
        width: BULLET_SIZE,
        height: BULLET_SIZE,
        direction: playerTank.direction,
        speed: BULLET_SPEED
    });
}

// 创建敌人坦克
function createEnemyTank() {
    // 随机位置和方向
    const spawnX = Math.random() * (CANVAS_WIDTH - TANK_SIZE);
    const directions = ['up', 'down', 'left', 'right'];
    const randomDirection = directions[Math.floor(Math.random() * directions.length)];
    
    enemyTanks.push({
        x: spawnX,
        y: 20,
        width: TANK_SIZE,
        height: TANK_SIZE,
        direction: randomDirection,
        speed: ENEMY_TANK_SPEED,
        bullets: [],
        lastShot: 0,
        shootInterval: 1000 + Math.random() * 2000 // 1-3秒随机射击间隔
    });
}

// 敌人坦克AI
function updateEnemyTanks(timestamp) {
    // 使用for循环倒序遍历，方便移除超出屏幕的敌人
    for (let i = enemyTanks.length - 1; i >= 0; i--) {
        const tank = enemyTanks[i];
        
        // 随机改变方向
        if (Math.random() < 0.01) {
            const directions = ['up', 'down', 'left', 'right'];
            tank.direction = directions[Math.floor(Math.random() * directions.length)];
        }
        
        // 移动敌人坦克
        moveTank(tank);
        
        // 敌人射击
        if (timestamp - tank.lastShot > tank.shootInterval) {
            enemyShoot(tank);
            tank.lastShot = timestamp;
        }
        
        // 更新敌人子弹
        updateBullets(tank.bullets);
        
        // 移除超出屏幕底部的敌人，避免积累
        if (tank.y > CANVAS_HEIGHT + tank.height) {
            enemyTanks.splice(i, 1);
        }
    }
}

// 敌人射击
function enemyShoot(tank) {
    // 限制敌人子弹数量，避免过多子弹导致性能问题
    if (tank.bullets.length >= 2) return;
    
    let bulletX, bulletY;
    
    switch (tank.direction) {
        case 'up':
            bulletX = tank.x + tank.width / 2 - BULLET_SIZE / 2;
            bulletY = tank.y - BULLET_SIZE;
            break;
        case 'down':
            bulletX = tank.x + tank.width / 2 - BULLET_SIZE / 2;
            bulletY = tank.y + tank.height;
            break;
        case 'left':
            bulletX = tank.x - BULLET_SIZE;
            bulletY = tank.y + tank.height / 2 - BULLET_SIZE / 2;
            break;
        case 'right':
            bulletX = tank.x + tank.width;
            bulletY = tank.y + tank.height / 2 - BULLET_SIZE / 2;
            break;
    }
    
    tank.bullets.push({
        x: bulletX,
        y: bulletY,
        width: BULLET_SIZE,
        height: BULLET_SIZE,
        direction: tank.direction,
        speed: BULLET_SPEED * 0.8 // 敌人子弹稍慢
    });
}

// 移动坦克
function moveTank(tank) {
    let newX = tank.x;
    let newY = tank.y;
    
    switch (tank.direction) {
        case 'up':
            newY -= tank.speed;
            break;
        case 'down':
            newY += tank.speed;
            break;
        case 'left':
            newX -= tank.speed;
            break;
        case 'right':
            newX += tank.speed;
            break;
    }
    
    // 边界检查
    if (newX < 0 || newX + tank.width > CANVAS_WIDTH || 
        newY < 0 || newY + tank.height > CANVAS_HEIGHT) {
        // 只有敌人坦克在碰到边界时随机改变方向
        if (tank !== playerTank) {
            const directions = ['up', 'down', 'left', 'right'];
            tank.direction = directions[Math.floor(Math.random() * directions.length)];
        }
        // 玩家坦克碰到边界时不改变方向，只是不移动
        return;
    }
    
    // 障碍物碰撞检查
    let collision = false;
    for (let barrier of barriers) {
        if (checkCollision({x: newX, y: newY, width: tank.width, height: tank.height}, barrier)) {
            collision = true;
            break;
        }
    }
    
    // 坦克之间的碰撞检查
    if (!collision && tank !== playerTank) {
        if (checkCollision({x: newX, y: newY, width: tank.width, height: tank.height}, playerTank)) {
            collision = true;
        }
        
        for (let otherTank of enemyTanks) {
            if (tank !== otherTank && checkCollision({x: newX, y: newY, width: tank.width, height: tank.height}, otherTank)) {
                collision = true;
                break;
            }
        }
    }
    
    if (!collision) {
        tank.x = newX;
        tank.y = newY;
    } else if (tank !== playerTank) {
        // 只有敌人坦克在碰撞后随机改变方向
        const directions = ['up', 'down', 'left', 'right'];
        tank.direction = directions[Math.floor(Math.random() * directions.length)];
    }
    // 玩家坦克碰撞时保持原方向，不强制改变
}

// 更新玩家坦克
function updatePlayerTank() {
    // 根据按键改变方向
    if (keys['w']) playerTank.direction = 'up';
    if (keys['s']) playerTank.direction = 'down';
    if (keys['a']) playerTank.direction = 'left';
    if (keys['d']) playerTank.direction = 'right';
    
    // 只有在按键按下时才移动坦克
    if (keys['w'] || keys['s'] || keys['a'] || keys['d']) {
        // 临时降低玩家坦克速度，使其更易控制
        const originalSpeed = playerTank.speed;
        playerTank.speed = originalSpeed * 0.7; // 降低30%速度
        
        moveTank(playerTank);
        
        // 恢复原始速度（避免影响其他逻辑）
        playerTank.speed = originalSpeed;
    }
    
    // 更新玩家子弹
    updateBullets(playerTank.bullets);
}

// 更新子弹
function updateBullets(bullets) {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        
        // 移动子弹
        switch (bullet.direction) {
            case 'up':
                bullet.y -= bullet.speed;
                break;
            case 'down':
                bullet.y += bullet.speed;
                break;
            case 'left':
                bullet.x -= bullet.speed;
                break;
            case 'right':
                bullet.x += bullet.speed;
                break;
        }
        
        // 检查子弹是否出界
        if (bullet.x < 0 || bullet.x > CANVAS_WIDTH || 
            bullet.y < 0 || bullet.y > CANVAS_HEIGHT) {
            bullets.splice(i, 1);
            continue;
        }
        
        // 检查子弹与障碍物碰撞
        for (let j = barriers.length - 1; j >= 0; j--) {
            const barrier = barriers[j];
            if (checkCollision(bullet, barrier)) {
                bullets.splice(i, 1);
                
                // 普通墙壁可以被摧毁，基地不能被摧毁
                if (barrier.type === 'wall') {
                    barriers.splice(j, 1);
                }
                // 如果是基地被击中，不结束游戏
                else if (barrier.type === 'base') {
                    // 基地被击中后的效果，可以增加得分或其他反馈
                    playerTank.score += 500;
                    scoreDisplay.textContent = playerTank.score;
                }
                break;
            }
        }
    }
}

// 检测碰撞
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.height &&
           obj1.y + obj1.height > obj2.y;
}

// 检查子弹击中坦克
function checkBulletCollisions() {
    // 玩家子弹击中敌人
    for (let i = playerTank.bullets.length - 1; i >= 0; i--) {
        const bullet = playerTank.bullets[i];
        
        for (let j = enemyTanks.length - 1; j >= 0; j--) {
            const enemy = enemyTanks[j];
            
            if (checkCollision(bullet, enemy)) {
                // 移除子弹和敌人
                playerTank.bullets.splice(i, 1);
                enemyTanks.splice(j, 1);
                
                // 增加分数
                playerTank.score += 100;
                scoreDisplay.textContent = playerTank.score;
                
                break;
            }
        }
    }
    
    // 敌人子弹击中玩家
    for (let enemy of enemyTanks) {
        for (let i = enemy.bullets.length - 1; i >= 0; i--) {
            const bullet = enemy.bullets[i];
            
            if (!playerTank.isInvincible && checkCollision(bullet, playerTank)) {
                // 移除子弹
                enemy.bullets.splice(i, 1);
                
                // 减少生命
                playerTank.lives--;
                livesDisplay.textContent = playerTank.lives;
                
                // 无敌状态
                playerTank.isInvincible = true;
                setTimeout(() => {
                    playerTank.isInvincible = false;
                }, 2000);
                
                // 即使生命值为0，游戏也不结束
                // 可以添加生命值耗尽的视觉反馈或其他效果
                if (playerTank.lives <= 0) {
                    // 生命值耗尽时的视觉反馈
                    // 例如闪烁效果或其他指示
                }
                break;
            }
        }
    }
}

// 检查升级
function checkLevelUp() {
    // 每消灭10个敌人升级
    if (playerTank.score >= playerTank.level * 1000) {
        playerTank.level++;
        levelDisplay.textContent = playerTank.level;
        
        // 增加难度
        ENEMY_TANK_SPEED = 1 + (playerTank.level - 1) * 0.2;
    }
}

// 绘制玩家坦克
function drawPlayerTank() {
    ctx.save();
    
    // 无敌状态闪烁效果
    if (playerTank.isInvincible && Math.floor(Date.now() / 100) % 2 === 0) {
        ctx.globalAlpha = 0.5;
    }
    
    // 设置坦克颜色
    ctx.fillStyle = '#00FF00'; // 玩家坦克为绿色
    
    // 绘制坦克主体
    ctx.fillRect(playerTank.x, playerTank.y, playerTank.width, playerTank.height);
    
    // 绘制坦克炮管
    ctx.fillStyle = '#00FFFF';
    
    switch (playerTank.direction) {
        case 'up':
            ctx.fillRect(playerTank.x + playerTank.width / 2 - 3, playerTank.y - 10, 6, 15);
            break;
        case 'down':
            ctx.fillRect(playerTank.x + playerTank.width / 2 - 3, playerTank.y + playerTank.height - 5, 6, 15);
            break;
        case 'left':
            ctx.fillRect(playerTank.x - 10, playerTank.y + playerTank.height / 2 - 3, 15, 6);
            break;
        case 'right':
            ctx.fillRect(playerTank.x + playerTank.width - 5, playerTank.y + playerTank.height / 2 - 3, 15, 6);
            break;
    }
    
    ctx.restore();
}

// 绘制敌人坦克
function drawEnemyTanks() {
    enemyTanks.forEach(tank => {
        // 设置坦克颜色
        ctx.fillStyle = '#FF0000'; // 敌人坦克为红色
        
        // 绘制坦克主体
        ctx.fillRect(tank.x, tank.y, tank.width, tank.height);
        
        // 绘制坦克炮管
        ctx.fillStyle = '#FFFF00';
        
        switch (tank.direction) {
            case 'up':
                ctx.fillRect(tank.x + tank.width / 2 - 3, tank.y - 10, 6, 15);
                break;
            case 'down':
                ctx.fillRect(tank.x + tank.width / 2 - 3, tank.y + tank.height - 5, 6, 15);
                break;
            case 'left':
                ctx.fillRect(tank.x - 10, tank.y + tank.height / 2 - 3, 15, 6);
                break;
            case 'right':
                ctx.fillRect(tank.x + tank.width - 5, tank.y + tank.height / 2 - 3, 15, 6);
                break;
        }
    });
}

// 绘制子弹
function drawBullets() {
    // 绘制玩家子弹
    ctx.fillStyle = '#FFFFFF';
    playerTank.bullets.forEach(bullet => {
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });
    
    // 绘制敌人子弹
    ctx.fillStyle = '#FF5500';
    enemyTanks.forEach(tank => {
        tank.bullets.forEach(bullet => {
            ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
        });
    });
}

// 绘制障碍物
function drawBarriers() {
    barriers.forEach(barrier => {
        switch (barrier.type) {
            case 'wall':
                ctx.fillStyle = '#888888';
                break;
            case 'base':
                ctx.fillStyle = '#FFD700';
                break;
        }
        ctx.fillRect(barrier.x, barrier.y, barrier.width, barrier.height);
    });
}

// 绘制游戏场景
function drawGame() {
    // 清空画布
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // 绘制网格背景
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1;
    for (let x = 0; x < CANVAS_WIDTH; x += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += CELL_SIZE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
    }
    
    // 绘制游戏元素
    drawBarriers();
    drawPlayerTank();
    drawEnemyTanks();
    drawBullets();
    
    // 绘制游戏结束画面
    if (gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        ctx.fillStyle = '#FF0000';
        ctx.font = '36px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('游戏结束', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '24px Arial';
        ctx.fillText('最终分数: ' + playerTank.score, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 10);
        ctx.font = '18px Arial';
        ctx.fillText('按Enter键重新开始', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
    }
}

// 重置游戏
function resetGame() {
    playerTank = {
        x: CANVAS_WIDTH / 2 - TANK_SIZE / 2,
        y: CANVAS_HEIGHT - TANK_SIZE - 50, // 调高初始位置，避免与基地重叠
        width: TANK_SIZE,
        height: TANK_SIZE,
        direction: 'up',
        speed: PLAYER_TANK_SPEED,
        bullets: [],
        lives: 3,
        score: 0,
        level: 1,
        isInvincible: false
    };
    
    enemyTanks = [];
    barriers = [];
    gameOver = false;
    ENEMY_TANK_SPEED = 1;
    
    livesDisplay.textContent = playerTank.lives;
    scoreDisplay.textContent = playerTank.score;
    levelDisplay.textContent = playerTank.level;
    
    createBarriers();
    
    // 重新开始游戏循环
    cancelAnimationFrame(gameLoopId);
    gameLoopId = requestAnimationFrame(gameLoop);
}

// 游戏主循环
function gameLoop(timestamp) {
    if (!timestamp) timestamp = 0;
    
    if (!gameOver) {
        // 定期生成敌人坦克，但限制最大数量，避免性能问题
        const maxEnemies = Math.min(8, 5 + Math.floor(playerTank.level / 2)); // 最多8个敌人，随关卡缓慢增加
        if (timestamp - lastEnemySpawn > 2000 && enemyTanks.length < maxEnemies) {
            createEnemyTank();
            lastEnemySpawn = timestamp;
        }
        
        // 更新游戏状态
        updatePlayerTank();
        updateEnemyTanks(timestamp);
        checkBulletCollisions();
        checkLevelUp();
    }
    
    // 绘制游戏
    drawGame();
    
    // 继续游戏循环
    if (!gameOver) {
        gameLoopId = requestAnimationFrame(gameLoop);
    }
}

// 启动游戏
window.addEventListener('load', initGame);