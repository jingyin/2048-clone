class Game2048 {
    constructor() {
        this.size = 4;
        this.grid = [];
        this.score = 0;
        this.bestScore = parseInt(localStorage.getItem('bestScore')) || 0;
        this.history = [];
        this.gameOver = false;
        this.won = false;
        this.mode = null; // null, 'swap', or 'delete'
        this.selectedTile = null;

        this.gameContainer = document.getElementById('game-container');
        this.tileContainer = document.getElementById('tile-container');
        this.scoreElement = document.getElementById('score');
        this.bestScoreElement = document.getElementById('best-score');
        this.gameMessage = document.getElementById('game-message');
        this.modeIndicator = document.getElementById('mode-indicator');

        this.cellSize = 100;
        this.cellGap = 12;
        this.padding = 12;

        this.createBackgroundCells();
        this.bindEvents();
        this.init();
    }

    createBackgroundCells() {
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';
                cell.style.left = `${this.padding + c * (this.cellSize + this.cellGap)}px`;
                cell.style.top = `${this.padding + r * (this.cellSize + this.cellGap)}px`;
                this.gameContainer.insertBefore(cell, this.tileContainer);
            }
        }
    }

    init() {
        this.grid = Array(this.size).fill(null).map(() => Array(this.size).fill(0));
        this.score = 0;
        this.history = [];
        this.gameOver = false;
        this.won = false;
        this.mode = null;
        this.selectedTile = null;

        this.addRandomTile();
        this.addRandomTile();
        this.render();
        this.updateScore();
        this.updateUndoButton();
        this.hideMessage();
        this.clearMode();
    }

    bindEvents() {
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        document.getElementById('new-game-btn').addEventListener('click', () => this.init());
        document.getElementById('retry-btn').addEventListener('click', () => this.init());
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('swap-btn').addEventListener('click', () => this.toggleSwapMode());
        document.getElementById('delete-btn').addEventListener('click', () => this.toggleDeleteMode());
        document.getElementById('double-btn').addEventListener('click', () => this.toggleDoubleMode());
        this.tileContainer.addEventListener('click', (e) => this.handleTileClick(e));
    }

    handleKeyPress(e) {
        if (this.gameOver || this.mode) return;

        const keyMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };

        const direction = keyMap[e.key];
        if (direction) {
            e.preventDefault();
            this.move(direction);
        }
    }

    saveState() {
        this.history.push({
            grid: this.grid.map(row => [...row]),
            score: this.score
        });
        this.updateUndoButton();
    }

    undo() {
        if (this.history.length === 0) return;

        const previousState = this.history.pop();
        this.grid = previousState.grid;
        this.score = previousState.score;
        this.gameOver = false;
        this.won = false;

        this.render();
        this.updateScore();
        this.updateUndoButton();
        this.hideMessage();
    }

    updateUndoButton() {
        const undoBtn = document.getElementById('undo-btn');
        undoBtn.disabled = this.history.length === 0;
    }

    toggleSwapMode() {
        if (this.mode === 'swap') {
            this.clearMode();
        } else {
            this.mode = 'swap';
            this.selectedTile = null;
            document.getElementById('swap-btn').classList.add('active');
            document.getElementById('delete-btn').classList.remove('active');
            document.getElementById('double-btn').classList.remove('active');
            this.modeIndicator.textContent = 'SWAP MODE: Click two tiles to swap them';
            this.modeIndicator.className = 'mode-indicator swap-mode';
            this.render();
        }
    }

    toggleDeleteMode() {
        if (this.mode === 'delete') {
            this.clearMode();
        } else {
            this.mode = 'delete';
            this.selectedTile = null;
            document.getElementById('delete-btn').classList.add('active');
            document.getElementById('swap-btn').classList.remove('active');
            document.getElementById('double-btn').classList.remove('active');
            this.modeIndicator.textContent = 'DELETE MODE: Click a tile to remove all matching tiles';
            this.modeIndicator.className = 'mode-indicator delete-mode';
            this.render();
        }
    }

    toggleDoubleMode() {
        if (this.mode === 'double') {
            this.clearMode();
        } else {
            this.mode = 'double';
            this.selectedTile = null;
            document.getElementById('double-btn').classList.add('active');
            document.getElementById('swap-btn').classList.remove('active');
            document.getElementById('delete-btn').classList.remove('active');
            this.modeIndicator.textContent = 'DOUBLE MODE: Click a tile to double its value';
            this.modeIndicator.className = 'mode-indicator double-mode';
            this.render();
        }
    }

    clearMode() {
        this.mode = null;
        this.selectedTile = null;
        document.getElementById('swap-btn').classList.remove('active');
        document.getElementById('delete-btn').classList.remove('active');
        document.getElementById('double-btn').classList.remove('active');
        this.modeIndicator.className = 'mode-indicator';
        this.modeIndicator.textContent = '';
        this.render();
    }

    handleTileClick(e) {
        const tile = e.target.closest('.tile');
        if (!tile || !this.mode) return;

        const row = parseInt(tile.dataset.row);
        const col = parseInt(tile.dataset.col);

        if (this.mode === 'delete') {
            this.deleteTile(row, col);
        } else if (this.mode === 'swap') {
            this.handleSwap(row, col);
        } else if (this.mode === 'double') {
            this.doubleTile(row, col);
        }
    }

    deleteTile(row, col) {
        const value = this.grid[row][col];
        if (value === 0) return;

        this.saveState();

        // Remove all tiles with the same value
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === value) {
                    this.grid[r][c] = 0;
                }
            }
        }

        this.clearMode();
        this.render();
    }

    handleSwap(row, col) {
        if (this.grid[row][col] === 0) return;

        if (this.selectedTile === null) {
            this.selectedTile = { row, col };
            this.render();
        } else {
            if (this.selectedTile.row === row && this.selectedTile.col === col) {
                this.selectedTile = null;
                this.render();
                return;
            }

            this.saveState();
            const temp = this.grid[row][col];
            this.grid[row][col] = this.grid[this.selectedTile.row][this.selectedTile.col];
            this.grid[this.selectedTile.row][this.selectedTile.col] = temp;

            this.clearMode();
            this.render();
        }
    }

    doubleTile(row, col) {
        const value = this.grid[row][col];
        if (value === 0) return;

        this.saveState();
        this.grid[row][col] = value * 2;

        if (this.grid[row][col] === 2048 && !this.won) {
            this.won = true;
            this.showMessage('You Win!', true);
        }

        this.clearMode();
        this.render();
    }

    addRandomTile() {
        const emptyCells = [];
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === 0) {
                    emptyCells.push({ r, c });
                }
            }
        }

        if (emptyCells.length === 0) return false;

        const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        this.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
        return { r, c };
    }

    move(direction) {
        const previousGrid = this.grid.map(row => [...row]);
        let moved = false;
        let mergedPositions = [];

        const vectors = {
            'up': { r: -1, c: 0 },
            'down': { r: 1, c: 0 },
            'left': { r: 0, c: -1 },
            'right': { r: 0, c: 1 }
        };

        const vector = vectors[direction];
        const traversals = this.buildTraversals(vector);

        this.saveState();

        traversals.r.forEach(r => {
            traversals.c.forEach(c => {
                if (this.grid[r][c] !== 0) {
                    const result = this.findFarthestPosition(r, c, vector);
                    const next = result.next;

                    if (next && this.grid[next.r][next.c] === this.grid[r][c] &&
                        !mergedPositions.some(p => p.r === next.r && p.c === next.c)) {
                        // Merge
                        const merged = this.grid[r][c] * 2;
                        this.grid[next.r][next.c] = merged;
                        this.grid[r][c] = 0;
                        this.score += merged;
                        mergedPositions.push({ r: next.r, c: next.c });
                        moved = true;

                        if (merged === 2048 && !this.won) {
                            this.won = true;
                        }
                    } else if (result.farthest.r !== r || result.farthest.c !== c) {
                        // Move
                        this.grid[result.farthest.r][result.farthest.c] = this.grid[r][c];
                        this.grid[r][c] = 0;
                        moved = true;
                    }
                }
            });
        });

        if (moved) {
            const newTile = this.addRandomTile();
            this.render(mergedPositions, newTile);
            this.updateScore();

            if (this.won) {
                this.showMessage('You Win!', true);
            } else if (!this.movesAvailable()) {
                this.gameOver = true;
                this.showMessage('Game Over!', false);
            }
        } else {
            // Restore state if no move was made
            this.history.pop();
            this.updateUndoButton();
        }
    }

    buildTraversals(vector) {
        const traversals = { r: [], c: [] };

        for (let i = 0; i < this.size; i++) {
            traversals.r.push(i);
            traversals.c.push(i);
        }

        if (vector.r === 1) traversals.r.reverse();
        if (vector.c === 1) traversals.c.reverse();

        return traversals;
    }

    findFarthestPosition(r, c, vector) {
        let previous;
        let cell = { r, c };

        do {
            previous = cell;
            cell = { r: previous.r + vector.r, c: previous.c + vector.c };
        } while (this.withinBounds(cell) && this.grid[cell.r][cell.c] === 0);

        return {
            farthest: previous,
            next: this.withinBounds(cell) ? cell : null
        };
    }

    withinBounds(cell) {
        return cell.r >= 0 && cell.r < this.size && cell.c >= 0 && cell.c < this.size;
    }

    movesAvailable() {
        // Check for empty cells
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] === 0) return true;
            }
        }

        // Check for possible merges
        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                const value = this.grid[r][c];
                if (
                    (r < this.size - 1 && this.grid[r + 1][c] === value) ||
                    (c < this.size - 1 && this.grid[r][c + 1] === value)
                ) {
                    return true;
                }
            }
        }

        return false;
    }

    render(mergedPositions = [], newTile = null) {
        this.tileContainer.innerHTML = '';

        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                if (this.grid[r][c] !== 0) {
                    const tile = document.createElement('div');
                    const value = this.grid[r][c];

                    tile.className = 'tile';

                    if (value <= 2048) {
                        tile.classList.add(`tile-${value}`);
                    } else {
                        tile.classList.add('tile-super');
                    }

                    if (newTile && newTile.r === r && newTile.c === c) {
                        tile.classList.add('new');
                    }

                    if (mergedPositions.some(p => p.r === r && p.c === c)) {
                        tile.classList.add('merged');
                    }

                    if (this.selectedTile && this.selectedTile.row === r && this.selectedTile.col === c) {
                        tile.classList.add('selected');
                    }

                    tile.style.left = `${this.padding + c * (this.cellSize + this.cellGap)}px`;
                    tile.style.top = `${this.padding + r * (this.cellSize + this.cellGap)}px`;
                    tile.textContent = value;
                    tile.dataset.row = r;
                    tile.dataset.col = c;
                    tile.dataset.value = value;

                    tile.addEventListener('mouseenter', () => this.handleTileHover(value, tile));
                    tile.addEventListener('mouseleave', () => this.clearHover());

                    this.tileContainer.appendChild(tile);
                }
            }
        }
    }

    handleTileHover(value, tileElement) {
        if (this.mode === 'delete') {
            const tiles = this.tileContainer.querySelectorAll('.tile');
            tiles.forEach(tile => {
                if (parseInt(tile.dataset.value) === value) {
                    tile.classList.add('delete-hover');
                }
            });
        } else if (this.mode === 'double') {
            tileElement.classList.add('double-hover');
        }
    }

    clearHover() {
        const tiles = this.tileContainer.querySelectorAll('.tile');
        tiles.forEach(tile => {
            tile.classList.remove('delete-hover', 'double-hover');
        });
    }

    updateScore() {
        this.scoreElement.textContent = this.score;

        if (this.score > this.bestScore) {
            this.bestScore = this.score;
            localStorage.setItem('bestScore', this.bestScore);
        }

        this.bestScoreElement.textContent = this.bestScore;
    }

    showMessage(message, isWin) {
        this.gameMessage.querySelector('p').textContent = message;
        this.gameMessage.classList.add('active');
        if (isWin) {
            this.gameMessage.classList.add('won');
        } else {
            this.gameMessage.classList.remove('won');
        }
    }

    hideMessage() {
        this.gameMessage.classList.remove('active', 'won');
    }
}

// Start the game
document.addEventListener('DOMContentLoaded', () => {
    new Game2048();
});
