/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gamepad2, 
  Trophy, 
  RotateCcw, 
  Play, 
  Pause, 
  ChevronLeft, 
  Brain, 
  Zap,
  Grid3X3,
  Ghost
} from 'lucide-react';

// --- Types ---
type GameType = 'SNAKE' | 'MEMORY' | 'REACTION' | 'WHACK' | 'PUZZLE2048' | 'FLAPPY' | 'NONE' | 'LEADERBOARD';

interface ScoreEntry {
  playerName: string;
  score: number;
  createdAt: string;
  isBot?: number;
}

const submitScore = async (game: string, playerName: string, score: number, isBot: boolean = false) => {
  if (!isBot && !playerName.trim()) return;
  try {
    await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game, playerName: isBot ? 'ROBOT MASTER' : playerName, score, isBot }),
    });
  } catch (err) {
    console.error('Failed to submit score:', err);
  }
};

// --- Bot Speed Control Component ---
const BotSpeedControl = ({ speed, setSpeed, isAutoPlay }: { speed: number, setSpeed: (s: number) => void, isAutoPlay: boolean }) => {
  if (!isAutoPlay) return null;
  return (
    <div className="flex items-center gap-3 bg-zinc-900/50 px-3 py-1.5 rounded-full border border-zinc-800">
      <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Speed</span>
      <input 
        type="range" 
        min="1" 
        max="10" 
        step="1"
        value={speed} 
        onChange={(e) => setSpeed(parseInt(e.target.value))}
        className="w-20 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
      />
      <span className="text-[10px] font-mono font-bold text-emerald-500 w-6">{speed}x</span>
    </div>
  );
};

// --- Game Wrapper Component ---
const GameWrapper = ({ children, onBack, score, title, icon: Icon, botSpeed, setBotSpeed, isAutoPlay, setIsAutoPlay, colorClass = "emerald" }: any) => {
  return (
    <div className="flex flex-col items-center gap-8 py-8 px-4 max-w-4xl mx-auto relative z-10">
      <div className="flex flex-col md:flex-row justify-between w-full items-center gap-6 bg-zinc-900/80 backdrop-blur-xl p-6 rounded-[2rem] border border-white/5 shadow-2xl">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack} 
            className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-700 transition-all"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 bg-${colorClass}-500/20 rounded-xl flex items-center justify-center`}>
              <Icon size={20} className={`text-${colorClass}-500`} />
            </div>
            <h2 className="text-xl font-black tracking-tight uppercase">{title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
            <button 
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className={`px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest transition-all ${isAutoPlay ? `bg-${colorClass}-500 text-black shadow-[0_0_15px_rgba(16,185,129,0.3)]` : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'}`}
            >
              {isAutoPlay ? 'BOT ACTIVE' : 'MANUAL MODE'}
            </button>
          </div>
          <div className="h-8 w-[1px] bg-white/5 hidden md:block" />
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Current Score</span>
            <div className={`text-2xl font-black font-mono text-${colorClass}-500`}>{score} <span className="text-xs opacity-50">PTS</span></div>
          </div>
        </div>
      </div>

      <div className="relative group">
        <div className={`absolute -inset-4 bg-${colorClass}-500/10 blur-2xl rounded-[3rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700`} />
        <div className="relative">
          {children}
        </div>
      </div>
    </div>
  );
};

// --- 2048 Puzzle Component ---
const Puzzle2048 = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const [grid, setGrid] = useState<number[][]>(Array(4).fill(0).map(() => Array(4).fill(0)));
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);

  const initGame = useCallback(() => {
    let newGrid = Array(4).fill(0).map(() => Array(4).fill(0));
    newGrid = addRandomTile(addRandomTile(newGrid));
    setGrid(newGrid);
    setScore(0);
    setGameOver(false);
  }, []);

  const addRandomTile = (currentGrid: number[][]) => {
    const emptyCells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (currentGrid[r][c] === 0) emptyCells.push({ r, c });
      }
    }
    if (emptyCells.length === 0) return currentGrid;
    const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const newGrid = currentGrid.map(row => [...row]);
    newGrid[r][c] = Math.random() < 0.9 ? 2 : 4;
    return newGrid;
  };

  const move = useCallback((direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
    if (gameOver) return;

    let newGrid = grid.map(row => [...row]);
    let moved = false;
    let newScore = score;

    const rotate = (g: number[][]) => {
      const res = Array(4).fill(0).map(() => Array(4).fill(0));
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          res[c][3 - r] = g[r][c];
        }
      }
      return res;
    };

    let rotations = 0;
    if (direction === 'UP') rotations = 1;
    else if (direction === 'RIGHT') rotations = 2;
    else if (direction === 'DOWN') rotations = 3;

    for (let i = 0; i < rotations; i++) newGrid = rotate(newGrid);

    // Slide and merge left
    for (let r = 0; r < 4; r++) {
      let row = newGrid[r].filter(v => v !== 0);
      for (let i = 0; i < row.length - 1; i++) {
        if (row[i] === row[i + 1]) {
          row[i] *= 2;
          newScore += row[i];
          row.splice(i + 1, 1);
          moved = true;
        }
      }
      while (row.length < 4) row.push(0);
      if (JSON.stringify(newGrid[r]) !== JSON.stringify(row)) moved = true;
      newGrid[r] = row;
    }

    for (let i = 0; i < (4 - rotations) % 4; i++) newGrid = rotate(newGrid);

    if (moved) {
      const finalGrid = addRandomTile(newGrid);
      setGrid(finalGrid);
      setScore(newScore);

      // Check game over
      let canMove = false;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (finalGrid[r][c] === 0) canMove = true;
          if (r < 3 && finalGrid[r][c] === finalGrid[r + 1][c]) canMove = true;
          if (c < 3 && finalGrid[r][c] === finalGrid[r][c + 1]) canMove = true;
        }
      }
      if (!canMove) {
        setGameOver(true);
        submitScore('PUZZLE2048', playerName, newScore, isAutoPlay);
      }
    }
  }, [grid, score, gameOver, playerName]);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAutoPlay) return;
      if (e.key === 'ArrowUp') move('UP');
      if (e.key === 'ArrowDown') move('DOWN');
      if (e.key === 'ArrowLeft') move('LEFT');
      if (e.key === 'ArrowRight') move('RIGHT');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move, isAutoPlay]);

  useEffect(() => {
    if (isAutoPlay && !gameOver) {
      const timer = setTimeout(() => {
        // Top-tier strategy: Priority Down > Right > Left > Up
        // We simulate each move and pick the first one that changes the grid
        const directions: ('UP' | 'DOWN' | 'LEFT' | 'RIGHT')[] = ['DOWN', 'RIGHT', 'LEFT', 'UP'];
        
        const simulateMove = (dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
          let newGrid = JSON.parse(JSON.stringify(grid));
          let moved = false;

          const rotate = (g: number[][]) => {
            const res = Array(4).fill(0).map(() => Array(4).fill(0));
            for (let r = 0; r < 4; r++) {
              for (let c = 0; c < 4; c++) {
                res[c][3 - r] = g[r][c];
              }
            }
            return res;
          };

          let rotations = 0;
          if (dir === 'UP') rotations = 1;
          else if (dir === 'RIGHT') rotations = 2;
          else if (dir === 'DOWN') rotations = 3;

          for (let i = 0; i < rotations; i++) newGrid = rotate(newGrid);

          for (let r = 0; r < 4; r++) {
            let row = newGrid[r].filter((v: number) => v !== 0);
            for (let i = 0; i < row.length - 1; i++) {
              if (row[i] === row[i + 1]) {
                row[i] *= 2;
                row.splice(i + 1, 1);
                moved = true;
              }
            }
            while (row.length < 4) row.push(0);
            if (JSON.stringify(newGrid[r]) !== JSON.stringify(row)) moved = true;
          }
          return moved;
        };

        for (const d of directions) {
          if (simulateMove(d)) {
            move(d);
            return;
          }
        }
      }, 200 / botSpeed);
      return () => clearTimeout(timer);
    }
  }, [isAutoPlay, gameOver, move, botSpeed, grid]);

  const getTileColor = (val: number) => {
    const colors: Record<number, string> = {
      2: 'bg-zinc-200 text-zinc-800',
      4: 'bg-zinc-300 text-zinc-800',
      8: 'bg-orange-200 text-zinc-800',
      16: 'bg-orange-300 text-white',
      32: 'bg-orange-400 text-white',
      64: 'bg-orange-500 text-white',
      128: 'bg-yellow-200 text-zinc-800',
      256: 'bg-yellow-300 text-zinc-800',
      512: 'bg-yellow-400 text-white',
      1024: 'bg-yellow-500 text-white',
      2048: 'bg-yellow-600 text-white',
    };
    return colors[val] || 'bg-zinc-800 text-white';
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[400px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-4">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
          <div className="text-xl font-mono">SCORE: {score} pts</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 bg-zinc-800 p-3 rounded-xl shadow-2xl w-full max-w-[400px] aspect-square relative">
        {grid.flat().map((val, i) => (
          <motion.div
            key={`${i}-${val}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`flex items-center justify-center text-2xl font-bold rounded-lg ${getTileColor(val)}`}
          >
            {val !== 0 ? val : ''}
          </motion.div>
        ))}

        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center gap-4 z-10"
            >
              <h2 className="text-4xl font-bold text-white">GAME OVER</h2>
              <p className="text-xl">Final Score: {score} pts</p>
              <button 
                onClick={initGame}
                className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-3 rounded-full font-bold transition-all"
              >
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <p className="text-zinc-500 text-sm">Use Arrow Keys to slide tiles. Combine them to reach 2048!</p>
    </div>
  );
};

// --- Flappy Bird Clone Component ---
const FlappyGame = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const CANVAS_WIDTH = 400;
  const CANVAS_HEIGHT = 500;
  const BIRD_SIZE = 30;
  const GRAVITY = 0.6;
  const JUMP = -8;
  const PIPE_WIDTH = 60;
  const PIPE_GAP = 160;

  const [birdY, setBirdY] = useState(CANVAS_HEIGHT / 2);
  const [velocity, setVelocity] = useState(0);
  const [pipes, setPipes] = useState<{ x: number, top: number }[]>([]);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);
  const gameLoopRef = useRef<number | null>(null);

  const initGame = useCallback(() => {
    setBirdY(CANVAS_HEIGHT / 2);
    setVelocity(0);
    setPipes([]);
    setScore(0);
    setGameOver(false);
    setIsStarted(false);
  }, []);

  const jump = useCallback(() => {
    if (gameOver) return;
    if (!isStarted) setIsStarted(true);
    setVelocity(JUMP);
  }, [gameOver, isStarted]);

  const update = useCallback(() => {
    if (!isStarted || gameOver) return;

    setBirdY(y => {
      const newY = y + velocity;
      if (newY < 0 || newY > CANVAS_HEIGHT - BIRD_SIZE) {
        setGameOver(true);
        submitScore('FLAPPY', playerName, score, isAutoPlay);
        return y;
      }
      return newY;
    });
    setVelocity(v => v + GRAVITY);

    setPipes(prevPipes => {
      let nextPipes = prevPipes.map(p => ({ ...p, x: p.x - 3 }));
      
      // Add new pipe
      if (nextPipes.length === 0 || nextPipes[nextPipes.length - 1].x < CANVAS_WIDTH - 200) {
        nextPipes.push({
          x: CANVAS_WIDTH,
          top: Math.random() * (CANVAS_HEIGHT - PIPE_GAP - 100) + 50
        });
      }

      // Remove old pipe
      if (nextPipes[0].x < -PIPE_WIDTH) {
        nextPipes.shift();
        setScore(s => s + 1);
      }

      // Collision detection
      const birdRect = { x: 50, y: birdY, w: BIRD_SIZE, h: BIRD_SIZE };
      for (const p of nextPipes) {
        if (
          birdRect.x < p.x + PIPE_WIDTH &&
          birdRect.x + birdRect.w > p.x &&
          (birdRect.y < p.top || birdRect.y + birdRect.h > p.top + PIPE_GAP)
        ) {
          setGameOver(true);
          submitScore('FLAPPY', playerName, score, isAutoPlay);
        }
      }

      return nextPipes;
    });

    // Auto-play logic
    if (isAutoPlay) {
      const nextPipe = pipes.find(p => p.x + PIPE_WIDTH > 50);
      if (nextPipe) {
        const targetY = nextPipe.top + PIPE_GAP / 2 - BIRD_SIZE / 2;
        if (birdY > targetY + 20) jump();
      } else if (birdY > CANVAS_HEIGHT / 2) {
        jump();
      }
    }
  }, [isStarted, gameOver, velocity, birdY, pipes, isAutoPlay, jump, playerName, score]);

  useEffect(() => {
    if (isAutoPlay && !isStarted && !gameOver) {
      jump();
    }
  }, [isAutoPlay, isStarted, gameOver, jump]);

  useEffect(() => {
    if (isStarted && !gameOver) {
      gameLoopRef.current = window.setInterval(update, 20 / botSpeed);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isStarted, gameOver, update, botSpeed]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp') jump();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump]);

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[400px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-4">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-sky-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
          <div className="text-xl font-mono">SCORE: {score} pts</div>
        </div>
      </div>

      <div 
        onClick={jump}
        className="relative bg-sky-400 border-4 border-zinc-800 rounded-lg overflow-hidden shadow-2xl cursor-pointer" 
        style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      >
        {/* Bird */}
        <motion.div 
          animate={{ rotate: velocity * 3 }}
          className="absolute bg-yellow-400 rounded-lg z-10 border-2 border-black"
          style={{ 
            width: BIRD_SIZE, 
            height: BIRD_SIZE, 
            left: 50, 
            top: birdY 
          }}
        >
          <div className="absolute top-1 right-1 w-2 h-2 bg-black rounded-full" />
          <div className="absolute bottom-1 right-0 w-4 h-2 bg-orange-500 rounded-sm" />
        </motion.div>

        {/* Pipes */}
        {pipes.map((p, i) => (
          <React.Fragment key={i}>
            <div 
              className="absolute bg-emerald-500 border-x-4 border-black"
              style={{ width: PIPE_WIDTH, height: p.top, left: p.x, top: 0 }}
            />
            <div 
              className="absolute bg-emerald-500 border-x-4 border-black"
              style={{ width: PIPE_WIDTH, height: CANVAS_HEIGHT - p.top - PIPE_GAP, left: p.x, top: p.top + PIPE_GAP }}
            />
          </React.Fragment>
        ))}

        {/* Overlays */}
        <AnimatePresence>
          {!isStarted && !gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-4 z-20"
            >
              <Play size={64} fill="white" className="animate-bounce" />
              <p className="text-2xl font-bold text-white">CLICK OR SPACE TO JUMP</p>
            </motion.div>
          )}

          {gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 z-20"
            >
              <h2 className="text-4xl font-bold text-rose-500">GAME OVER</h2>
              <p className="text-xl text-white">Final Score: {score} pts</p>
              <button 
                onClick={initGame}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-full flex items-center gap-2 transition-all"
              >
                <RotateCcw size={20} /> Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// --- Leaderboard Component ---
const Leaderboard = ({ onBack }: { onBack: () => void }) => {
  const [game, setGame] = useState<Exclude<GameType, 'NONE' | 'LEADERBOARD'>>('SNAKE');
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchScores = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/leaderboard/${game}`);
        const data = await res.json();
        setScores(data);
      } catch (err) {
        console.error('Failed to fetch scores:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchScores();
  }, [game]);

  return (
    <div className="flex flex-col items-center gap-6 p-4 max-w-2xl mx-auto w-full">
      <div className="flex justify-between w-full items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <h2 className="text-3xl font-bold flex items-center gap-2">
          <Trophy className="text-yellow-500" /> HALL OF FAME
        </h2>
      </div>

      <div className="flex gap-2 w-full overflow-x-auto pb-2">
        {['SNAKE', 'MEMORY', 'REACTION', 'WHACK', 'PUZZLE2048', 'FLAPPY'].map((g) => (
          <button
            key={g}
            onClick={() => setGame(g as any)}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap ${game === g ? 'bg-emerald-500 text-black' : 'bg-zinc-900 text-zinc-400 border border-zinc-800'}`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="w-full bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-zinc-500 animate-pulse">Loading scores...</div>
        ) : scores.length === 0 ? (
          <div className="p-12 text-center text-zinc-500">No scores yet. Be the first!</div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-widest">
                <th className="px-6 py-4 font-medium">Rank</th>
                <th className="px-6 py-4 font-medium">Player</th>
                <th className="px-6 py-4 font-medium text-right">Score</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((s, i) => (
                <tr key={i} className={`border-b border-zinc-800/50 hover:bg-white/5 transition-colors ${s.isBot ? 'bg-emerald-500/5' : ''}`}>
                  <td className="px-6 py-4 font-mono text-zinc-500">#{i + 1}</td>
                  <td className="px-6 py-4 font-bold flex items-center gap-2">
                    {s.playerName}
                    {s.isBot === 1 && <span className="text-[10px] bg-emerald-500 text-black px-1.5 py-0.5 rounded font-black uppercase">Bot</span>}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-emerald-500">
                    {game === 'REACTION' ? `${5000 - s.score}ms` : 
                     game === 'MEMORY' ? `${1000 - s.score} moves` : 
                     `${s.score} pts`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

// --- Snake Game Component ---
const SnakeGame = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const CANVAS_SIZE = 400;
  const GRID_SIZE = 20;
  const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
  const INITIAL_DIRECTION = { x: 0, y: -1 };

  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);
  const gameLoopRef = useRef<number | null>(null);

  const generateFood = useCallback(() => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
        y: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
      };
      // Check if food is on snake
      const onSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, [snake]);

  const moveSnake = useCallback(() => {
    if (gameOver || isPaused) return;

    let nextDirection = direction;

    if (isAutoPlay) {
      const head = snake[0];
      const gridWidth = CANVAS_SIZE / GRID_SIZE;
      const gridHeight = CANVAS_SIZE / GRID_SIZE;

      const isSafe = (x: number, y: number, currentSnake: {x: number, y: number}[]) => {
        if (x < 0 || x >= gridWidth || y < 0 || y >= gridHeight) return false;
        // The tail will move unless we eat, so the very last segment is technically safe
        // but to be safe we treat it as unsafe if it's not the tail.
        return !currentSnake.some((segment, index) => {
          if (index === currentSnake.length - 1) return false;
          return segment.x === x && segment.y === y;
        });
      };

      // BFS to find shortest path to food
      const queue: {x: number, y: number, firstMove: {x: number, y: number}}[] = [
        { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
      ].filter(m => {
        if (m.x === -direction.x && m.y === -direction.y) return false;
        return isSafe(head.x + m.x, head.y + m.y, snake);
      }).map(m => ({ x: head.x + m.x, y: head.y + m.y, firstMove: m }));

      const visited = new Set([`${head.x},${head.y}`]);
      queue.forEach(m => visited.add(`${m.x},${m.y}`));

      let foundMove: {x: number, y: number} | null = null;
      let qIdx = 0;
      while (qIdx < queue.length) {
        const { x, y, firstMove } = queue[qIdx++];
        if (x === food.x && y === food.y) {
          foundMove = firstMove;
          break;
        }

        const neighbors = [{ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }];
        for (const n of neighbors) {
          if (isSafe(n.x, n.y, snake) && !visited.has(`${n.x},${n.y}`)) {
            visited.add(`${n.x},${n.y}`);
            queue.push({ ...n, firstMove });
          }
        }
      }

      if (foundMove) {
        nextDirection = foundMove;
      } else {
        // No path to food, try to follow tail or just stay alive
        const possibleMoves = [
          { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }
        ].filter(m => {
          if (m.x === -direction.x && m.y === -direction.y) return false;
          return isSafe(head.x + m.x, head.y + m.y, snake);
        });

        if (possibleMoves.length > 0) {
          const tail = snake[snake.length - 1];
          nextDirection = possibleMoves.reduce((prev, curr) => {
            const prevDist = Math.abs(head.x + prev.x - tail.x) + Math.abs(head.y + prev.y - tail.y);
            const currDist = Math.abs(head.x + curr.x - tail.x) + Math.abs(head.y + curr.y - tail.y);
            return currDist > prevDist ? curr : prev;
          });
        }
      }
      setDirection(nextDirection);
    }

    setSnake(prevSnake => {
      const head = { ...prevSnake[0] };
      head.x += nextDirection.x;
      head.y += nextDirection.y;

      // Wall collision
      if (head.x < 0 || head.x >= CANVAS_SIZE / GRID_SIZE || head.y < 0 || head.y >= CANVAS_SIZE / GRID_SIZE) {
        setGameOver(true);
        submitScore('SNAKE', playerName, score, isAutoPlay);
        return prevSnake;
      }

      // Self collision
      if (prevSnake.some((segment, index) => {
        if (index === prevSnake.length - 1) return false; // Tail will move
        return segment.x === head.x && segment.y === head.y;
      })) {
        setGameOver(true);
        submitScore('SNAKE', playerName, score, isAutoPlay);
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];

      // Food collision
      if (head.x === food.x && head.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood());
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [direction, food, gameOver, isPaused, generateFood, isAutoPlay, playerName, score, snake]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
        case ' ': setIsPaused(p => !p); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    if (isAutoPlay && isPaused && !gameOver) {
      setIsPaused(false);
    }
  }, [isAutoPlay, isPaused, gameOver]);

  useEffect(() => {
    if (!isPaused && !gameOver) {
      gameLoopRef.current = window.setInterval(moveSnake, 150 / botSpeed);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [isPaused, gameOver, moveSnake, botSpeed]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setGameOver(false);
    setScore(0);
    setIsPaused(false);
    setFood(generateFood());
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[400px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-4">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
          <div className="text-xl font-mono">SCORE: {score} pts</div>
          <Trophy className="text-yellow-500" size={24} />
        </div>
      </div>

      <div className="relative bg-zinc-900 border-4 border-zinc-800 rounded-lg overflow-hidden shadow-2xl" 
           style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
        {/* Grid Background */}
        <div className="absolute inset-0 opacity-10" 
             style={{ 
               backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
               backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`
             }} 
        />
        
        {/* Snake */}
        {snake.map((segment, i) => (
          <div 
            key={i}
            className={`absolute rounded-sm ${i === 0 ? 'bg-emerald-400 z-10' : 'bg-emerald-600'}`}
            style={{ 
              width: GRID_SIZE - 2, 
              height: GRID_SIZE - 2, 
              left: segment.x * GRID_SIZE + 1, 
              top: segment.y * GRID_SIZE + 1 
            }}
          />
        ))}

        {/* Food */}
        <div 
          className="absolute bg-rose-500 rounded-full animate-pulse"
          style={{ 
            width: GRID_SIZE - 4, 
            height: GRID_SIZE - 4, 
            left: food.x * GRID_SIZE + 2, 
            top: food.y * GRID_SIZE + 2 
          }}
        />

        {/* Overlays */}
        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-4 z-20"
            >
              <h2 className="text-4xl font-bold text-rose-500">GAME OVER</h2>
              <p className="text-xl">Final Score: {score} pts</p>
              <button 
                onClick={resetGame}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-2 rounded-full flex items-center gap-2 transition-all"
              >
                <RotateCcw size={20} /> Try Again
              </button>
            </motion.div>
          )}

          {isPaused && !gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/40 flex items-center justify-center z-20"
            >
              <button 
                onClick={() => setIsPaused(false)}
                className="bg-white/20 hover:bg-white/30 backdrop-blur-md p-6 rounded-full transition-all"
              >
                <Play size={48} fill="white" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full max-w-[300px]">
        <div />
        <button onClick={() => direction.y === 0 && setDirection({ x: 0, y: -1 })} className="p-4 bg-zinc-800 rounded-lg hover:bg-zinc-700 active:scale-95 transition-all flex justify-center"><Play className="-rotate-90" /></button>
        <div />
        <button onClick={() => direction.x === 0 && setDirection({ x: -1, y: 0 })} className="p-4 bg-zinc-800 rounded-lg hover:bg-zinc-700 active:scale-95 transition-all flex justify-center"><Play className="rotate-180" /></button>
        <button onClick={() => direction.y === 0 && setDirection({ x: 0, y: 1 })} className="p-4 bg-zinc-800 rounded-lg hover:bg-zinc-700 active:scale-95 transition-all flex justify-center"><Play className="rotate-90" /></button>
        <button onClick={() => direction.x === 0 && setDirection({ x: 1, y: 0 })} className="p-4 bg-zinc-800 rounded-lg hover:bg-zinc-700 active:scale-95 transition-all flex justify-center"><Play /></button>
      </div>
      
      <p className="text-zinc-500 text-sm">Use Arrow Keys or On-screen controls to move. Space to Pause.</p>
    </div>
  );
};

// --- Memory Match Component ---
const MemoryGame = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const ICONS = [Brain, Zap, Ghost, Gamepad2, Trophy, Grid3X3, RotateCcw, Play];
  const [cards, setCards] = useState<{ id: number, iconIdx: number, isFlipped: boolean, isMatched: boolean }[]>([]);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);
  const [memory, setMemory] = useState<Record<number, number[]>>({}); // iconIdx -> cardId[]

  const initGame = useCallback(() => {
    const deck = [...ICONS, ...ICONS]
      .sort(() => Math.random() - 0.5)
      .map((iconIdx, i) => ({
        id: i,
        iconIdx: ICONS.indexOf(iconIdx),
        isFlipped: false,
        isMatched: false
      }));
    setCards(deck);
    setFlipped([]);
    setMoves(0);
    setIsWon(false);
    setMemory({});
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    if (isAutoPlay && !isWon) {
      const timer = setTimeout(() => {
        if (flipped.length === 0) {
          const unflipped = cards.filter(c => !c.isFlipped && !c.isMatched);
          if (unflipped.length === 0) return;

          // 1. Check if we have a known pair in memory
          for (const [iconIdxStr, indices] of Object.entries(memory) as [string, number[]][]) {
            if (indices.length === 2) {
              const [i1, i2] = indices;
              if (!cards[i1].isMatched && !cards[i2].isMatched) {
                handleCardClick(i1);
                return;
              }
            }
          }

          // 2. Pick a random card we HAVEN'T seen if possible
          const unseen = unflipped.filter(c => {
            const seen = memory[c.iconIdx] || [];
            return !seen.includes(c.id);
          });
          const target = unseen.length > 0 ? unseen[Math.floor(Math.random() * unseen.length)] : unflipped[Math.floor(Math.random() * unflipped.length)];
          handleCardClick(target.id);

        } else if (flipped.length === 1) {
          const firstCardId = flipped[0];
          const firstCardIcon = cards[firstCardId].iconIdx;
          
          // Check if we know where the other one is
          const knownIndices = memory[firstCardIcon] || [];
          const otherId = knownIndices.find(id => id !== firstCardId);
          
          if (otherId !== undefined && !cards[otherId].isMatched) {
            handleCardClick(otherId);
          } else {
            // Pick random unflipped
            const unflipped = cards.filter(c => !c.isFlipped && !c.isMatched);
            if (unflipped.length > 0) {
              handleCardClick(unflipped[Math.floor(Math.random() * unflipped.length)].id);
            }
          }
        }
      }, 600 / botSpeed);
      return () => clearTimeout(timer);
    }
  }, [isAutoPlay, flipped, cards, isWon, memory, botSpeed]);

  const handleCardClick = (id: number) => {
    if (flipped.length === 2 || cards[id].isFlipped || cards[id].isMatched) return;

    // Add to memory
    setMemory(prev => {
      const iconIdx = cards[id].iconIdx;
      const existing = prev[iconIdx] || [];
      if (existing.includes(id)) return prev;
      return { ...prev, [iconIdx]: [...existing, id] };
    });

    const newFlipped = [...flipped, id];
    setFlipped(newFlipped);

    const newCards = [...cards];
    newCards[id].isFlipped = true;
    setCards(newCards);

    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      const [first, second] = newFlipped;
      if (cards[first].iconIdx === cards[second].iconIdx) {
        setTimeout(() => {
          setCards(prev => {
            const updated = [...prev];
            updated[first].isMatched = true;
            updated[second].isMatched = true;
            if (updated.every(c => c.isMatched)) {
              setIsWon(true);
              const finalMoves = moves + 1;
              submitScore('MEMORY', playerName, Math.max(0, 1000 - finalMoves), isAutoPlay);
            }
            return updated;
          });
          setFlipped([]);
        }, 500 / botSpeed);
      } else {
        setTimeout(() => {
          setCards(prev => {
            const updated = [...prev];
            updated[first].isFlipped = false;
            updated[second].isFlipped = false;
            return updated;
          });
          setFlipped([]);
        }, 1000 / botSpeed);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[500px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-4">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
          <div className="text-xl font-mono">MOVES: {moves}</div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 w-full max-w-[500px]">
        {cards.map((card) => {
          const Icon = ICONS[card.iconIdx];
          return (
            <motion.div
              key={card.id}
              onClick={() => handleCardClick(card.id)}
              className={`aspect-square rounded-xl cursor-pointer flex items-center justify-center text-3xl transition-all duration-300 transform-gpu preserve-3d
                ${card.isFlipped || card.isMatched ? 'bg-indigo-500 text-white rotate-y-180' : 'bg-zinc-800 hover:bg-zinc-700'}`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {(card.isFlipped || card.isMatched) ? <Icon size={32} /> : <div className="w-4 h-4 rounded-full bg-zinc-600" />}
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {isWon && (
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center gap-6 z-50"
          >
            <Trophy className="text-yellow-500" size={80} />
            <h2 className="text-5xl font-bold text-white">YOU WIN!</h2>
            <p className="text-2xl text-zinc-300">Completed in {moves} moves</p>
            <button 
              onClick={initGame}
              className="bg-indigo-500 hover:bg-indigo-600 text-white px-8 py-3 rounded-full text-xl font-semibold transition-all"
            >
              Play Again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Reaction Test Component ---
const ReactionGame = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const [state, setState] = useState<'IDLE' | 'WAITING' | 'READY' | 'RESULT'>('IDLE');
  const [startTime, setStartTime] = useState(0);
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (isAutoPlay && state === 'IDLE') {
      startTest();
    }
    if (isAutoPlay && state === 'READY') {
      const delay = (Math.floor(Math.random() * 10) + 10) / botSpeed;
      const timer = setTimeout(() => handleClick(), delay);
      return () => clearTimeout(timer);
    }
    if (isAutoPlay && state === 'RESULT') {
      const timer = setTimeout(() => reset(), 2000 / botSpeed);
      return () => clearTimeout(timer);
    }
  }, [isAutoPlay, state, botSpeed]);

  const startTest = () => {
    setState('WAITING');
    const delay = (Math.floor(Math.random() * 3000) + 2000) / botSpeed;
    timeoutRef.current = window.setTimeout(() => {
      setState('READY');
      setStartTime(Date.now());
    }, delay);
  };

  const handleClick = () => {
    if (state === 'WAITING') {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setState('RESULT');
      setReactionTime(-1); // Too early
    } else if (state === 'READY') {
      const time = Date.now() - startTime;
      setReactionTime(time);
      setState('RESULT');
      // Lower time is better, use 5000 - time as score
      submitScore('REACTION', playerName, Math.max(0, 5000 - time), isAutoPlay);
    }
  };

  const reset = () => {
    setState('IDLE');
    setReactionTime(null);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[500px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex items-center gap-4">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
        </div>
      </div>

      <div 
        onClick={state === 'IDLE' || state === 'RESULT' ? undefined : handleClick}
        className={`w-full max-w-[500px] aspect-video rounded-3xl flex flex-col items-center justify-center cursor-pointer transition-colors duration-200 shadow-2xl
          ${state === 'IDLE' ? 'bg-zinc-900' : ''}
          ${state === 'WAITING' ? 'bg-rose-500' : ''}
          ${state === 'READY' ? 'bg-emerald-500' : ''}
          ${state === 'RESULT' ? 'bg-zinc-800' : ''}
        `}
      >
        {state === 'IDLE' && (
          <div className="text-center p-8" onClick={startTest}>
            <Zap size={64} className="mx-auto mb-4 text-emerald-500" />
            <h2 className="text-3xl font-bold mb-2">Reaction Test</h2>
            <p className="text-zinc-400">Click anywhere to start. Wait for green, then click as fast as you can!</p>
          </div>
        )}

        {state === 'WAITING' && (
          <h2 className="text-4xl font-black text-white animate-pulse">WAIT FOR GREEN...</h2>
        )}

        {state === 'READY' && (
          <h2 className="text-6xl font-black text-black">CLICK NOW!</h2>
        )}

        {state === 'RESULT' && (
          <div className="text-center">
            {reactionTime === -1 ? (
              <>
                <h2 className="text-4xl font-bold text-rose-500 mb-2">TOO EARLY!</h2>
                <p className="text-zinc-400 mb-6">You clicked before it turned green.</p>
              </>
            ) : (
              <>
                <h2 className="text-6xl font-black text-white mb-2">{reactionTime}ms</h2>
                <p className="text-zinc-400 mb-6">Your reaction time</p>
              </>
            )}
            <button 
              onClick={reset}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-full font-bold transition-all"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Whack-a-Mole Component ---
const WhackAMoleGame = ({ onBack, playerName }: { onBack: () => void, playerName: string }) => {
  const [score, setScore] = useState(0);
  const [activeMole, setActiveMole] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameState, setGameState] = useState<'IDLE' | 'PLAYING' | 'FINISHED'>('IDLE');
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [botSpeed, setBotSpeed] = useState(1);

  useEffect(() => {
    if (isAutoPlay && activeMole !== null && gameState === 'PLAYING') {
      const timer = setTimeout(() => whack(activeMole), 50 / botSpeed);
      return () => clearTimeout(timer);
    }
    if (isAutoPlay && gameState === 'IDLE') {
      startGame();
    }
  }, [isAutoPlay, activeMole, gameState, botSpeed]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      const timer = window.setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) {
            setGameState('FINISHED');
            setActiveMole(null);
            submitScore('WHACK', playerName, score, isAutoPlay);
            return 0;
          }
          return t - 1;
        });
      }, 1000 / botSpeed);

      const moleTimer = window.setInterval(() => {
        setActiveMole(Math.floor(Math.random() * 9));
      }, 800 / botSpeed);

      return () => {
        clearInterval(timer);
        clearInterval(moleTimer);
      };
    }
  }, [gameState, botSpeed, playerName, score, isAutoPlay]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setGameState('PLAYING');
  };

  const whack = (idx: number) => {
    if (idx === activeMole) {
      setScore(s => s + 1);
      setActiveMole(null);
      // Immediately spawn another to feel responsive
      setActiveMole(Math.floor(Math.random() * 9));
    }
  };

  useEffect(() => {
    return () => {
      // Cleanup handled by useEffect intervals
    };
  }, []);

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      <div className="flex justify-between w-full max-w-[500px] items-center">
        <button onClick={onBack} className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors">
          <ChevronLeft size={20} /> Back
        </button>
        <div className="flex gap-6 font-mono text-xl items-center">
          <BotSpeedControl speed={botSpeed} setSpeed={setBotSpeed} isAutoPlay={isAutoPlay} />
          <button 
            onClick={() => setIsAutoPlay(!isAutoPlay)}
            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${isAutoPlay ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isAutoPlay ? 'BOT: ON' : 'BOT: OFF'}
          </button>
          <div className="text-emerald-500">SCORE: {score} pts</div>
          <div className="text-rose-500">TIME: {timeLeft}s</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 w-full max-w-[500px] bg-zinc-900 p-6 rounded-3xl border-4 border-zinc-800 shadow-2xl relative">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="aspect-square bg-zinc-950 rounded-full border-b-4 border-zinc-800 relative overflow-hidden">
            <AnimatePresence>
              {activeMole === i && (
                <motion.div
                  initial={{ y: 100 }}
                  animate={{ y: 0 }}
                  exit={{ y: 100 }}
                  onClick={() => whack(i)}
                  className="absolute inset-0 flex items-center justify-center cursor-pointer"
                >
                  <div className="w-4/5 h-4/5 bg-amber-700 rounded-t-full relative">
                    <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-black rounded-full" />
                    <div className="absolute top-1/4 right-1/4 w-2 h-2 bg-black rounded-full" />
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 w-3 h-2 bg-rose-400 rounded-full" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}

        <AnimatePresence>
          {gameState !== 'PLAYING' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center gap-4 z-10"
            >
              {gameState === 'IDLE' ? (
                <>
                  <Ghost size={64} className="text-emerald-500" />
                  <h2 className="text-3xl font-bold">Whack-a-Mole</h2>
                  <button onClick={startGame} className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-full font-bold transition-all">Start Game</button>
                </>
              ) : (
                <>
                  <Trophy size={64} className="text-yellow-500" />
                  <h2 className="text-4xl font-bold">Time's Up!</h2>
                  <p className="text-2xl">Final Score: {score} pts</p>
                  <button onClick={startGame} className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-full font-bold transition-all">Play Again</button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// --- Main App Component ---
export default function App() {
  const [activeGame, setActiveGame] = useState<GameType>('NONE');
  const [playerName, setPlayerName] = useState(() => localStorage.getItem('pixel_arcade_player') || '');

  useEffect(() => {
    localStorage.setItem('pixel_arcade_player', playerName);
  }, [playerName]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-emerald-500/30 relative overflow-hidden">
      {/* Background Effects */}
      <div className="fixed inset-0 grid-bg pointer-events-none z-0" />
      <div className="scanlines z-50" />
      <div className="vignette z-40" />
      
      {/* Floating Orbs for depth */}
      <div className="fixed top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none z-0" />

      {/* Header */}
      <header className="p-6 border-b border-white/5 flex justify-between items-center max-w-7xl mx-auto w-full relative z-10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <Gamepad2 size={24} className="text-black" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">PIXEL ARCADE</h1>
        </div>
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
          <span onClick={() => setActiveGame('NONE')} className="hover:text-white cursor-pointer transition-colors">GAMES</span>
          <span onClick={() => setActiveGame('LEADERBOARD')} className="hover:text-white cursor-pointer transition-colors">LEADERBOARD</span>
          <span className="hover:text-white cursor-pointer transition-colors">ABOUT</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {activeGame === 'NONE' ? (
            <motion.div 
              key="hub"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col gap-8"
            >
              {/* Player Setup */}
              <div className="game-card flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-emerald-500/20 rounded-2xl flex items-center justify-center text-2xl font-black text-emerald-400 border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                    {playerName ? playerName[0].toUpperCase() : '?'}
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em] mb-1">Authenticated User</h4>
                    <input 
                      type="text" 
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Enter your name..."
                      className="bg-transparent text-2xl font-black focus:outline-none border-b-2 border-transparent focus:border-emerald-500 transition-all placeholder:text-zinc-800"
                    />
                  </div>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => setActiveGame('LEADERBOARD')}
                    className="game-button game-button-secondary"
                  >
                    <Trophy size={18} className="text-yellow-500" /> Hall of Fame
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
                {/* 2048 Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('PUZZLE2048')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-orange-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-orange-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(249,115,22,0.2)]">
                    <Grid3X3 size={28} className="text-orange-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">2048 Puzzle</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">Slide tiles and combine numbers to reach the legendary 2048!</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Hard</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-orange-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Flappy Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('FLAPPY')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-sky-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-sky-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(14,165,233,0.2)]">
                    <Zap size={28} className="text-sky-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">Flappy Pixel</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">Fly through the pipes. One wrong move and it's game over!</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Extreme</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-sky-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Hero Card */}
                <div className="md:col-span-2 bg-gradient-to-br from-emerald-500 via-emerald-400 to-teal-500 rounded-[2rem] p-10 flex flex-col justify-between min-h-[340px] relative overflow-hidden group shadow-[0_20px_50px_rgba(16,185,129,0.2)]">
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10" />
                  <div className="relative z-10">
                    <h2 className="text-6xl font-black text-black leading-[0.9] mb-6 tracking-tighter italic">LEVEL UP<br />YOUR SKILLS</h2>
                    <p className="text-emerald-950 font-bold max-w-sm text-lg leading-snug">Challenge yourself with our collection of retro-inspired mini-games. No downloads, just pure arcade adrenaline.</p>
                  </div>
                  <div className="relative z-10 flex gap-4">
                    <button 
                      onClick={() => setActiveGame('SNAKE')}
                      className="bg-black text-white px-8 py-4 rounded-2xl font-black hover:scale-105 transition-all flex items-center gap-3 shadow-2xl hover:shadow-black/40"
                    >
                      ENTER ARENA <Play size={20} fill="white" />
                    </button>
                  </div>
                  <Gamepad2 size={240} className="absolute -right-12 -bottom-12 text-black/10 rotate-12 group-hover:rotate-0 transition-transform duration-1000" />
                </div>

                {/* Snake Game Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('SNAKE')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-emerald-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                    <Play size={28} className="text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">Retro Snake</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">The classic game of hunger and growth. Don't hit the walls!</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Easy</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-emerald-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Memory Game Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('MEMORY')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-indigo-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(99,102,241,0.2)]">
                    <Brain size={28} className="text-indigo-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">Memory Match</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">Test your focus and memory. Find all matching pairs to win.</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Medium</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-indigo-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Reaction Game Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('REACTION')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-rose-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-rose-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(244,63,94,0.2)]">
                    <Zap size={28} className="text-rose-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">Reaction Test</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">How fast are your reflexes? Click when the screen turns green.</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Extreme</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-rose-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Whack Game Card */}
                <motion.div 
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGame('WHACK')}
                  className="game-card group"
                >
                  <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-amber-500/20 transition-all duration-500 group-hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                    <Ghost size={28} className="text-amber-500" />
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">Whack-a-Mole</h3>
                  <p className="text-zinc-500 text-sm leading-relaxed mb-8">Classic arcade fun. Whack as many moles as you can in 30s!</p>
                  <div className="flex items-center justify-between pt-4 border-t border-white/5">
                    <span className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Difficulty: Medium</span>
                    <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center group-hover:bg-amber-500 transition-colors">
                      <ChevronLeft className="rotate-180 text-zinc-500 group-hover:text-black transition-colors" size={16} />
                    </div>
                  </div>
                </motion.div>

                {/* Coming Soon Card */}
                <div className="game-card bg-zinc-900/20 border-dashed border-zinc-800 flex flex-col items-center justify-center text-center opacity-40 grayscale">
                  <div className="w-14 h-14 bg-zinc-800 rounded-2xl flex items-center justify-center mb-4">
                    <Gamepad2 size={28} className="text-zinc-600" />
                  </div>
                  <h3 className="text-xl font-black text-zinc-500 tracking-tight">MORE GAMES</h3>
                  <p className="text-zinc-700 text-xs font-bold uppercase tracking-widest">Under Construction</p>
                </div>
              </div>
            </div>
          </motion.div>
          ) : (
            <motion.div 
              key="game"
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full"
            >
              {activeGame === 'SNAKE' && <SnakeGame onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'MEMORY' && <MemoryGame onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'REACTION' && <ReactionGame onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'WHACK' && <WhackAMoleGame onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'PUZZLE2048' && <Puzzle2048 onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'FLAPPY' && <FlappyGame onBack={() => setActiveGame('NONE')} playerName={playerName || 'Anonymous'} />}
              {activeGame === 'LEADERBOARD' && <Leaderboard onBack={() => setActiveGame('NONE')} />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-20 p-12 border-t border-zinc-900 text-center">
        <p className="text-zinc-600 text-sm">© 2026 Pixel Arcade Hub. Built with React & Tailwind.</p>
      </footer>
    </div>
  );
}
