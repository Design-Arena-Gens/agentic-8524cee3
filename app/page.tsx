'use client';

import { useState, useRef, useEffect } from 'react';

interface Target {
  id: number;
  x: number;
  y: number;
  size: number;
  active: boolean;
}

interface TouchData {
  x: number;
  y: number;
  timestamp: number;
}

export default function MobileArenaTargeting() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [gameActive, setGameActive] = useState(false);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [touches, setTouches] = useState<TouchData[]>([]);
  const [stats, setStats] = useState({ accuracy: 0, avgTime: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(0);
  const hitTimesRef = useRef<number[]>([]);

  const difficultySettings = {
    easy: { size: 80, spawnRate: 2000, maxTargets: 3 },
    medium: { size: 60, spawnRate: 1500, maxTargets: 5 },
    hard: { size: 40, spawnRate: 1000, maxTargets: 7 },
  };

  useEffect(() => {
    if (!gameActive) return;

    const settings = difficultySettings[difficulty];
    const interval = setInterval(() => {
      if (targets.length < settings.maxTargets) {
        spawnTarget();
      }
    }, settings.spawnRate);

    return () => clearInterval(interval);
  }, [gameActive, targets.length, difficulty]);

  const spawnTarget = () => {
    if (!canvasRef.current) return;

    const settings = difficultySettings[difficulty];
    const rect = canvasRef.current.getBoundingClientRect();
    const padding = settings.size;

    const newTarget: Target = {
      id: Date.now() + Math.random(),
      x: padding + Math.random() * (rect.width - padding * 2),
      y: padding + Math.random() * (rect.height - padding * 2),
      size: settings.size,
      active: true,
    };

    setTargets(prev => [...prev, newTarget]);

    setTimeout(() => {
      setTargets(prev => prev.filter(t => t.id !== newTarget.id));
      if (gameActive) {
        setMisses(m => m + 1);
      }
    }, 3000);
  };

  const handleTargetHit = (targetId: number, x: number, y: number) => {
    setTargets(prev => prev.filter(t => t.id !== targetId));
    setScore(s => s + 1);

    const hitTime = Date.now() - startTimeRef.current;
    hitTimesRef.current.push(hitTime);
    startTimeRef.current = Date.now();

    setTouches(prev => [...prev, { x, y, timestamp: Date.now() }]);
    setTimeout(() => {
      setTouches(prev => prev.filter(t => Date.now() - t.timestamp < 500));
    }, 500);

    updateStats();
  };

  const handleCanvasTouch = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!gameActive) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    let clientX: number, clientY: number;

    if ('touches' in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let hit = false;
    targets.forEach(target => {
      const distance = Math.sqrt(
        Math.pow(x - target.x, 2) + Math.pow(y - target.y, 2)
      );
      if (distance <= target.size / 2) {
        handleTargetHit(target.id, x, y);
        hit = true;
      }
    });

    if (!hit) {
      setMisses(m => m + 1);
      setTouches(prev => [...prev, { x, y, timestamp: Date.now() }]);
      setTimeout(() => {
        setTouches(prev => prev.filter(t => Date.now() - t.timestamp < 500));
      }, 500);
    }
  };

  const updateStats = () => {
    const totalAttempts = score + misses;
    const accuracy = totalAttempts > 0 ? (score / totalAttempts) * 100 : 0;
    const avgTime = hitTimesRef.current.length > 0
      ? hitTimesRef.current.reduce((a, b) => a + b, 0) / hitTimesRef.current.length
      : 0;
    setStats({ accuracy, avgTime });
  };

  const startGame = () => {
    setGameActive(true);
    setScore(0);
    setMisses(0);
    setTargets([]);
    setTouches([]);
    hitTimesRef.current = [];
    startTimeRef.current = Date.now();
    setStats({ accuracy: 0, avgTime: 0 });
    spawnTarget();
  };

  const stopGame = () => {
    setGameActive(false);
    setTargets([]);
    updateStats();
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      touchAction: 'none',
      userSelect: 'none',
    }}>
      {/* Header */}
      <div style={{
        padding: '15px',
        background: 'rgba(0,0,0,0.3)',
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
      }}>
        <div style={{ fontSize: '18px', fontWeight: 'bold' }}>
          🎯 Mobile Arena
        </div>
        <div style={{ display: 'flex', gap: '15px', fontSize: '14px' }}>
          <span>Score: <strong>{score}</strong></span>
          <span>Misses: <strong>{misses}</strong></span>
          <span>Accuracy: <strong>{stats.accuracy.toFixed(1)}%</strong></span>
        </div>
      </div>

      {/* Game Arena */}
      <div
        ref={canvasRef}
        onTouchStart={handleCanvasTouch}
        onMouseDown={handleCanvasTouch}
        style={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          cursor: gameActive ? 'crosshair' : 'default',
        }}
      >
        {/* Targets */}
        {targets.map(target => (
          <div
            key={target.id}
            style={{
              position: 'absolute',
              left: target.x - target.size / 2,
              top: target.y - target.size / 2,
              width: target.size,
              height: target.size,
              borderRadius: '50%',
              background: 'radial-gradient(circle, #ff6b6b 0%, #ee5a6f 100%)',
              border: '3px solid white',
              boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
              animation: 'pulse 0.5s ease-in-out infinite alternate',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: target.size * 0.4,
            }}
          >
            🎯
          </div>
        ))}

        {/* Touch feedback */}
        {touches.map((touch, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: touch.x - 25,
              top: touch.y - 25,
              width: 50,
              height: 50,
              borderRadius: '50%',
              border: '3px solid rgba(255,255,255,0.8)',
              pointerEvents: 'none',
              animation: 'ripple 0.5s ease-out',
            }}
          />
        ))}

        {/* Start/Stop overlay */}
        {!gameActive && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.4)',
            color: 'white',
            gap: '20px',
          }}>
            <h1 style={{ fontSize: '32px', margin: 0 }}>Mobile Arena Targeting</h1>
            <p style={{ fontSize: '16px', textAlign: 'center', maxWidth: '300px', margin: 0 }}>
              Tap the targets as quickly as possible before they disappear!
            </p>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {(['easy', 'medium', 'hard'] as const).map(level => (
                <button
                  key={level}
                  onClick={() => setDifficulty(level)}
                  style={{
                    padding: '10px 20px',
                    fontSize: '16px',
                    borderRadius: '8px',
                    border: difficulty === level ? '3px solid #4CAF50' : '2px solid white',
                    background: difficulty === level ? '#4CAF50' : 'rgba(255,255,255,0.2)',
                    color: 'white',
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {level}
                </button>
              ))}
            </div>

            <button
              onClick={startGame}
              style={{
                padding: '15px 40px',
                fontSize: '20px',
                borderRadius: '12px',
                border: 'none',
                background: '#4CAF50',
                color: 'white',
                cursor: 'pointer',
                fontWeight: 'bold',
                boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
              }}
            >
              Start Game
            </button>

            {stats.accuracy > 0 && (
              <div style={{
                background: 'rgba(0,0,0,0.5)',
                padding: '20px',
                borderRadius: '12px',
                textAlign: 'center',
              }}>
                <h3 style={{ margin: '0 0 10px 0' }}>Last Game Stats</h3>
                <p style={{ margin: '5px 0' }}>Accuracy: {stats.accuracy.toFixed(1)}%</p>
                <p style={{ margin: '5px 0' }}>Avg Response: {stats.avgTime.toFixed(0)}ms</p>
                <p style={{ margin: '5px 0' }}>Score: {score} / {score + misses}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {gameActive && (
        <div style={{
          padding: '15px',
          background: 'rgba(0,0,0,0.3)',
          display: 'flex',
          justifyContent: 'center',
        }}>
          <button
            onClick={stopGame}
            style={{
              padding: '12px 30px',
              fontSize: '16px',
              borderRadius: '8px',
              border: 'none',
              background: '#f44336',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            Stop Game
          </button>
        </div>
      )}

      <style jsx>{`
        @keyframes pulse {
          from { transform: scale(1); }
          to { transform: scale(1.1); }
        }
        @keyframes ripple {
          from {
            transform: scale(0);
            opacity: 1;
          }
          to {
            transform: scale(2);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
