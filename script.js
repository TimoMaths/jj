const BOARD_SIZE = 15;
let board = [];
let myRole = ''; // 'X' hoặc 'O'
let currentTurn = 'X';
let gameOver = false;
let conn = null;
let lastMoveEl = null;

// Khởi tạo PeerJS
const peer = new Peer();

peer.on('open', (id) => {
    document.getElementById('my-id').innerText = id;
});

// Khi có người khác kết nối vào phòng của mình (Mình là chủ phòng -> X)
peer.on('connection', (connection) => {
    if (conn) {
        connection.close();
        return;
    }
    conn = connection;
    myRole = 'X';
    setupConnection();
});

// Khi mình bấm vào phòng của người khác (Mình là khách -> O)
function joinGame() {
    const peerId = document.getElementById('peer-id-input').value.trim();
    if (!peerId) return alert('Vui lòng nhập mã phòng!');
    
    conn = peer.connect(peerId);
    myRole = 'O';
    setupConnection();
}

function setupConnection() {
    conn.on('open', () => {
        document.getElementById('status').innerText = 'Đã kết nối thành công! Bắt đầu chơi.';
        document.getElementById('lobby').classList.add('hidden');
        document.getElementById('game-area').classList.remove('hidden');
        document.getElementById('player-role').innerText = `Bạn là: ${myRole}`;
        initBoard();
        updateTurnText();
    });

    conn.on('data', (data) => {
        if (data.type === 'move') {
            makeMove(data.r, data.c, data.role, false);
        } else if (data.type === 'reset') {
            initBoard();
        }
    });

    conn.on('close', () => {
        alert('Đối thủ đã thoát khỏi phòng!');
        location.reload();
    });
}

function copyId() {
    const id = document.getElementById('my-id').innerText;
    navigator.clipboard.writeText(id);
    alert('Đã copy mã phòng: ' + id);
}

function initBoard() {
    const boardEl = document.getElementById('board');
    boardEl.innerHTML = '';
    board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(''));
    currentTurn = 'X';
    gameOver = false;
    lastMoveEl = null;

    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.r = r;
            cell.dataset.c = c;
            cell.addEventListener('click', () => onCellClick(r, c));
            boardEl.appendChild(cell);
        }
    }
    updateTurnText();
}

function onCellClick(r, c) {
    if (gameOver || board[r][c] !== '' || currentTurn !== myRole) return;
    makeMove(r, c, myRole, true);
}

function makeMove(r, c, role, sendToPeer) {
    board[r][c] = role;
    const cell = document.querySelector(`.cell[data-r='${r}'][data-c='${c}']`);
    cell.innerText = role;
    cell.classList.add(role);

    if (lastMoveEl) lastMoveEl.classList.remove('last-move');
    cell.classList.add('last-move');
    lastMoveEl = cell;

    if (sendToPeer && conn) {
        conn.send({ type: 'move', r, c, role });
    }

    if (checkWin(r, c, role)) {
        gameOver = true;
        document.getElementById('turn-indicator').innerText = `🎉 ${role === myRole ? 'Bạn thắng!' : 'Đối thủ thắng!'}`;
        return;
    }

    currentTurn = currentTurn === 'X' ? 'O' : 'X';
    updateTurnText();
}

function updateTurnText() {
    if (gameOver) return;
    const text = currentTurn === myRole ? 'Đến lượt BẠN' : 'Đến lượt đối thủ';
    document.getElementById('turn-indicator').innerText = `${text} (${currentTurn})`;
}

function resetGame() {
    initBoard();
    if (conn) {
        conn.send({ type: 'reset' });
    }
}

function checkWin(r, c, role) {
    const directions = [
        [0, 1],   // Ngang
        [1, 0],   // Dọc
        [1, 1],   // Chéo chính
        [1, -1]   // Chéo phụ
    ];

    for (const [dr, dc] of directions) {
        let count = 1;
        // Đếm xuôi
        for (let i = 1; i < 5; i++) {
            const nr = r + dr * i, nc = c + dc * i;
            if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === role) {
                count++;
            } else break;
        }
        // Đếm ngược
        for (let i = 1; i < 5; i++) {
            const nr = r - dr * i, nc = c - dc * i;
            if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] === role) {
                count++;
            } else break;
        }
        if (count >= 5) return true;
    }
    return false;
}
