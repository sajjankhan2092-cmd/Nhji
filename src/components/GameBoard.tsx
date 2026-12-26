import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getSkinById } from '../data/cosmeticsData';
import { BoardState, BoardNodePos, Role, EquippedSkins, LastMoveInfo, GamePhase, Move } from '../types';
import {
  ADJACENCY_LIST,
  calculateNodePositions,
  getValidMoves,
  calculateTacticalRadar,
  isGoatMoveRestrictedByRepetition,
  getGoatMoveRepetitionCount,
} from '../utils/gameLogic';
import { motion, AnimatePresence } from 'motion/react';
import { ParticleCanvas, ParticleEffectTrigger } from './ParticleCanvas';
import { EffectRenderer } from './EffectRenderer';
import { getCuratedThemeByBoardId } from '../data/curatedThemes';
import { TigerEmblem, GoatEmblem } from './ThemePieceEmblem';

interface GameBoardProps {
  boardState: BoardState;
  selectedNode: number | null;
  turn: Role;
  myRole: Role;
  isVsComputer: boolean;
  equipped: EquippedSkins;
  onNodeClick: (id: number) => void;
  lastMove?: LastMoveInfo | null;
  phase?: GamePhase;
  goatsPlaced?: number;
  winnerRole?: Role | null;
  reducedMotion?: boolean;
  goatMovesHistory?: Move[];
  repetitionWarning?: string | null;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  boardState,
  selectedNode,
  turn,
  myRole,
  isVsComputer,
  equipped,
  onNodeClick,
  lastMove,
  phase = 'MOVEMENT',
  winnerRole,
  reducedMotion: propReducedMotion,
  goatMovesHistory,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [nodePositions, setNodePositions] = useState<BoardNodePos[]>([]);
  const [boardSize, setBoardSize] = useState<number>(320);
  const [showTacticalRadar] = useState<boolean>(false);
  const [particleEffects] = useState<ParticleEffectTrigger[]>([]);

  // Reduced motion preference detection
  const [localReducedMotion, setLocalReducedMotion] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('bb_settings_reduced_motion');
      if (saved !== null) return JSON.parse(saved);
      return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleSettingsChange = (e: CustomEvent<{ reducedMotion?: boolean }>) => {
      if (e.detail && typeof e.detail.reducedMotion === 'boolean') {
        setLocalReducedMotion(e.detail.reducedMotion);
      }
    };
    window.addEventListener('bb_settings_changed', handleSettingsChange as EventListener);
    return () => window.removeEventListener('bb_settings_changed', handleSettingsChange as EventListener);
  }, []);

  const isReducedMotion = propReducedMotion ?? localReducedMotion;

  // Responsive board sizing via ResizeObserver
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        setBoardSize(width);
        setNodePositions(calculateNodePositions(width));
      }
    };

    handleResize();
    const observer = new ResizeObserver(() => handleResize());
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const activeTheme = useMemo(
    () => getCuratedThemeByBoardId(equipped.board),
    [equipped.board]
  );

  // Draw rich ornate themed 5x5 board surface, motif, corner crests & sacred lotus nodes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || nodePositions.length === 0) return;

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = Math.round(boardSize * dpr);
    canvas.height = Math.round(boardSize * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, boardSize, boardSize);

    const b = activeTheme.board;
    const cx = boardSize / 2;
    const cy = boardSize / 2;

    // 1. Rich Radial Spotlight Surface
    const grad = ctx.createRadialGradient(cx, cy * 0.88, boardSize * 0.04, cx, cy, boardSize * 0.78);
    grad.addColorStop(0, b.surfaceCenter);
    grad.addColorStop(1, b.surfaceEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, boardSize, boardSize);

    // 2. Theme-Specific Subtle Architectural Watermark Pattern
    ctx.save();
    ctx.strokeStyle = b.patternColor;
    ctx.fillStyle = b.patternColor;
    if (activeTheme.pattern === 'mandala') {
      // Royal concentric compass rings & cardinal ticks
      [0.18, 0.28, 0.38, 0.44].forEach((r, idx) => {
        ctx.lineWidth = idx === 2 ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(cx, cy, boardSize * r, 0, Math.PI * 2);
        ctx.stroke();
      });
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * boardSize * 0.28, cy + Math.sin(ang) * boardSize * 0.28);
        ctx.lineTo(cx + Math.cos(ang) * boardSize * 0.38, cy + Math.sin(ang) * boardSize * 0.38);
        ctx.stroke();
      }
    } else if (activeTheme.pattern === 'jungle') {
      // Temple jade diamond lattice & central sanctuary halo
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, boardSize * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, boardSize * 0.08);
      ctx.lineTo(boardSize * 0.92, cy);
      ctx.lineTo(cx, boardSize * 0.92);
      ctx.lineTo(boardSize * 0.08, cy);
      ctx.closePath();
      ctx.stroke();
      [0.2, 0.8].forEach((fx) => {
        [0.2, 0.8].forEach((fy) => {
          ctx.beginPath();
          ctx.arc(boardSize * fx, boardSize * fy, boardSize * 0.14, 0, Math.PI * 2);
          ctx.stroke();
        });
      });
    } else if (activeTheme.pattern === 'frost') {
      // Crystalline 8-point frost star rays
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * boardSize * 0.44, cy + Math.sin(ang) * boardSize * 0.44);
        ctx.stroke();
      }
      [0.16, 0.31].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, boardSize * r, 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (activeTheme.pattern === 'dragon') {
      // Double imperial lacquer medallions & scale arcs
      ctx.lineWidth = 1.8;
      [0.22, 0.25, 0.40].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, boardSize * r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx, boardSize * 0.06);
      ctx.lineTo(boardSize * 0.94, cy);
      ctx.lineTo(cx, boardSize * 0.94);
      ctx.lineTo(boardSize * 0.06, cy);
      ctx.closePath();
      ctx.stroke();
    } else if (activeTheme.pattern === 'artdeco') {
      // Luxury Art-Deco stepped corner chevrons & sunlit center octagon
      ctx.lineWidth = 1.4;
      [0.06, 0.09].forEach((o) => {
        ctx.strokeRect(boardSize * o, boardSize * o, boardSize * (1 - o * 2), boardSize * (1 - o * 2));
      });
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + Math.PI / 8;
        const px = cx + Math.cos(ang) * boardSize * 0.34;
        const py = cy + Math.sin(ang) * boardSize * 0.34;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();

    // 3. Double Inlaid Hairline Frame
    const inset1 = boardSize * 0.025;
    const inset2 = boardSize * 0.039;
    ctx.strokeStyle = b.innerFrame;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(inset1, inset1, boardSize - inset1 * 2, boardSize - inset1 * 2);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(inset2, inset2, boardSize - inset2 * 2, boardSize - inset2 * 2);

    // 4. Ornate 4 Corner Filigree Brackets
    const cLen = boardSize * 0.072;
    const cPad = boardSize * 0.032;
    const corners = [
      { x: cPad, y: cPad, sx: 1, sy: 1 },
      { x: boardSize - cPad, y: cPad, sx: -1, sy: 1 },
      { x: cPad, y: boardSize - cPad, sx: 1, sy: -1 },
      { x: boardSize - cPad, y: boardSize - cPad, sx: -1, sy: -1 },
    ];
    ctx.save();
    ctx.strokeStyle = b.cornerColor;
    ctx.fillStyle = b.cornerColor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    corners.forEach(({ x, y, sx, sy }) => {
      ctx.beginPath();
      ctx.moveTo(x, y + sy * cLen);
      ctx.lineTo(x, y);
      ctx.lineTo(x + sx * cLen, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + sx * 5.5, y + sy * 5.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 5. Crisp Vector Grid Edges with Subtle Luminous Under-Glow
    const drawnEdges = new Set<string>();
    const edgeCoords: [BoardNodePos, BoardNodePos][] = [];
    for (let u = 0; u < 25; u++) {
      for (const v of ADJACENCY_LIST[u]) {
        const edgeKey = u < v ? `${u}-${v}` : `${v}-${u}`;
        if (!drawnEdges.has(edgeKey)) {
          drawnEdges.add(edgeKey);
          const p1 = nodePositions[u];
          const p2 = nodePositions[v];
          if (p1 && p2) edgeCoords.push([p1, p2]);
        }
      }
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Soft halo pass
    ctx.strokeStyle = b.lineGlow;
    ctx.lineWidth = Math.max(5.5, boardSize * 0.016);
    edgeCoords.forEach(([p1, p2]) => {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    // Crisp primary line pass
    ctx.strokeStyle = b.lineColor;
    ctx.lineWidth = Math.max(2.3, boardSize * 0.0072);
    edgeCoords.forEach(([p1, p2]) => {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });
    ctx.restore();

    // 6. Sacred Lotus Flower Nodes (6, 8, 16, 18)
    const flowerNodes = [6, 8, 16, 18];
    flowerNodes.forEach((nodeId) => {
      const node = nodePositions[nodeId];
      if (!node) return;
      const fRadius = Math.max(14, boardSize * 0.048);

      ctx.save();
      ctx.strokeStyle = b.flowerStroke;
      ctx.lineWidth = 1.45;
      ctx.fillStyle = b.flowerFill;

      for (let p = 0; p < 8; p++) {
        const angle = (p * Math.PI) / 4;
        const petalDist = fRadius * (p % 2 === 0 ? 0.72 : 0.62);
        const px = node.x + Math.cos(angle) * petalDist;
        const py = node.y + Math.sin(angle) * petalDist;

        ctx.beginPath();
        ctx.arc(px, py, fRadius * (p % 2 === 0 ? 0.30 : 0.22), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(node.x, node.y, fRadius * 0.50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 7. Double-Bezel Sculpted Intersection Studs
    nodePositions.forEach((node) => {
      const radius = Math.max(4.4, boardSize * 0.0155);

      ctx.fillStyle = b.dotRim;
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.dotCore;
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius * 0.68, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [boardSize, nodePositions, activeTheme]);

  // Valid move calculations
  const canInteract = !isVsComputer || turn === myRole;
  const currentPhase: GamePhase = (phase || 'MOVEMENT') as GamePhase;
  const validMoves =
    canInteract && selectedNode !== null
      ? getValidMoves(selectedNode, boardState, nodePositions, currentPhase, turn, goatMovesHistory)
      : [];

  const tigerSkin = getSkinById(equipped.tiger);
  const sheepSkin = getSkinById(equipped.sheep);

  const getEmoji = (type: 'tiger' | 'sheep') => {
    const found = type === 'tiger' ? tigerSkin : sheepSkin;
    if (found && found.emoji) return found.emoji;
    return type === 'tiger' ? '🐯' : '🐑';
  };

  const tigerEmoji = getEmoji('tiger');
  const sheepEmoji = getEmoji('sheep');

  const fromPos = lastMove && nodePositions[lastMove.from] ? nodePositions[lastMove.from] : null;
  const toPos = lastMove && nodePositions[lastMove.to] ? nodePositions[lastMove.to] : null;
  const nodeSize = Math.max(36, Math.min(54, boardSize * 0.132));

  // Smooth <=200ms GPU Piece Flight & Goat Placement Settle
  const [activeFlight, setActiveFlight] = useState<{
    timestamp: number;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    toNode: number;
    piece: 'T' | 'G';
    isCapture: boolean;
  } | null>(null);

  const [justPlacedNode, setJustPlacedNode] = useState<{ nodeId: number; timestamp: number } | null>(null);

  const [captureBurst, setCaptureBurst] = useState<{
    timestamp: number;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (!lastMove || isReducedMotion) {
      setActiveFlight(null);
      setJustPlacedNode(null);
      setCaptureBurst(null);
      return;
    }

    const startP = nodePositions[lastMove.from];
    const endP = nodePositions[lastMove.to];
    const isMove = lastMove.from !== lastMove.to && startP && endP;
    const isPlacement = lastMove.from === lastMove.to && lastMove.piece === 'G';
    const isCapture = lastMove.capturedNode !== null && lastMove.capturedNode !== undefined;
    const capP =
      isCapture && lastMove.capturedNode !== undefined && lastMove.capturedNode !== null
        ? nodePositions[lastMove.capturedNode]
        : null;

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (isMove) {
      const durationMs = isCapture ? 200 : 165;
      setActiveFlight({
        timestamp: lastMove.timestamp,
        fromX: startP.x,
        fromY: startP.y,
        toX: endP.x,
        toY: endP.y,
        toNode: lastMove.to,
        piece: lastMove.piece,
        isCapture,
      });
      setJustPlacedNode(null);
      timers.push(
        setTimeout(() => {
          setActiveFlight((prev) => (prev?.timestamp === lastMove.timestamp ? null : prev));
        }, durationMs + 15)
      );
    } else if (isPlacement) {
      setActiveFlight(null);
      setJustPlacedNode({ nodeId: lastMove.to, timestamp: lastMove.timestamp });
      timers.push(
        setTimeout(() => {
          setJustPlacedNode((prev) => (prev?.timestamp === lastMove.timestamp ? null : prev));
        }, 160)
      );
    } else {
      setActiveFlight(null);
      setJustPlacedNode(null);
    }

    if (isCapture && capP) {
      timers.push(
        setTimeout(() => {
          setCaptureBurst({
            timestamp: lastMove.timestamp,
            x: capP.x,
            y: capP.y,
          });
        }, 55)
      );
      timers.push(
        setTimeout(() => {
          setCaptureBurst((prev) => (prev?.timestamp === lastMove.timestamp ? null : prev));
        }, 360)
      );
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [lastMove?.timestamp, isReducedMotion, nodePositions]);

  // Live Tiger Mobility Map
  const tigerMobilityMap = useMemo(() => {
    const map = new Map<number, number>();
    if (nodePositions.length === 0) return map;
    for (let i = 0; i < boardState.length; i++) {
      const stack = boardState[i];
      if (stack && stack[0] === 'T') {
        const moves = getValidMoves(i, boardState, nodePositions, 'MOVEMENT', 'TIGER');
        map.set(i, moves.length);
      }
    }
    return map;
  }, [boardState, nodePositions]);

  // Sculpted Royal Metallic / Jewel Piece Token synced to active theme
  const renderPieceToken = (
    isTigerToken: boolean,
    stackCount: number,
    isFlower: boolean,
    isCapturedHere: boolean
  ) => {
    const pieceTheme = isTigerToken ? activeTheme.tiger : activeTheme.sheep;
    const tokenSize = isTigerToken ? nodeSize : nodeSize * 0.88;
    const emblemSize = Math.round(isTigerToken ? tokenSize * 0.64 : tokenSize * 0.62);

    return (
      <div
        style={{
          width: `${tokenSize}px`,
          height: `${tokenSize}px`,
          background: pieceTheme.bg,
          borderColor: pieceTheme.border,
          boxShadow: `${pieceTheme.shadow}, 0 0 0 2px ${pieceTheme.ring}`,
        }}
        className="relative rounded-full flex items-center justify-center border-2 transition-transform duration-150"
      >
        {/* Sculpted Specular Rim Highlight */}
        <div
          aria-hidden="true"
          className="absolute inset-0.5 rounded-full pointer-events-none"
          style={{
            background:
              'linear-gradient(155deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.0) 46%, rgba(0,0,0,0.16) 100%)',
          }}
        />

        {/* Double Engraved Inner Ring + Custom Crest Emblem */}
        <div
          style={{
            borderColor: pieceTheme.innerBorder,
            backgroundColor: pieceTheme.innerBg,
          }}
          className="absolute inset-[4px] rounded-full border flex items-center justify-center"
        >
          {isTigerToken ? (
            <TigerEmblem
              color={pieceTheme.emblemColor}
              accent={pieceTheme.emblemAccent}
              size={emblemSize}
            />
          ) : (
            <GoatEmblem
              color={pieceTheme.emblemColor}
              accent={pieceTheme.emblemAccent}
              size={emblemSize}
            />
          )}
        </div>

        {/* Theme-Synced Stacked Coin Layers under Multi-Goats */}
        {!isTigerToken && stackCount > 1 && (
          <>
            <div
              style={{
                backgroundColor: activeTheme.sheep.stackBg,
                borderColor: activeTheme.sheep.stackBorder,
              }}
              className="absolute -bottom-1.5 inset-x-1 h-2.5 rounded-full border -z-10"
            />
            {stackCount > 2 && (
              <div
                style={{
                  backgroundColor: activeTheme.sheep.stackBg,
                  borderColor: activeTheme.sheep.stackBorder,
                }}
                className="absolute -bottom-2.5 inset-x-2 h-2 rounded-full border -z-20 opacity-90"
              />
            )}
          </>
        )}

        {/* Crisp Tabular Stack Count Badge */}
        {!isTigerToken && (stackCount > 1 || isFlower) && (
          <div
            style={
              isCapturedHere
                ? undefined
                : isFlower && stackCount === 5
                ? undefined
                : {
                    backgroundColor: activeTheme.sheep.badgeBg,
                    color: activeTheme.sheep.badgeText,
                    borderColor: activeTheme.sheep.badgeBorder,
                  }
            }
            className={`absolute -top-2 -right-2 rounded-full px-1.5 min-w-[21px] h-5 text-[10px] font-mono tabular-nums font-black flex items-center justify-center border shadow-sm z-30 ${
              isCapturedHere
                ? 'bg-emerald-600 text-white border-white'
                : isFlower && stackCount === 5
                ? 'bg-amber-400 text-[#1c1712] border-amber-700'
                : ''
            }`}
          >
            <span>{stackCount}</span>
            {isFlower && <span className="text-[8px] ml-0.5">✦</span>}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col items-center justify-center py-1 select-none">
      {/* Ornate Themed Board Frame */}
      <div className="relative flex justify-center items-center">
        <div
          ref={containerRef}
          style={{
            backgroundColor: activeTheme.board.surfaceEdge,
            borderColor: activeTheme.board.outerBorder,
            boxShadow: activeTheme.board.shadow,
          }}
          className="relative w-[min(88vw,420px)] h-[min(88vw,420px)] rounded-[24px] overflow-hidden border-[4px]"
        >
          {/* Crisp Matte Canvas Grid */}
          <canvas ref={canvasRef} className="absolute inset-0 z-0 w-full h-full pointer-events-none" />

          {/* Lightweight Particle Canvas */}
          <ParticleCanvas effects={particleEffects} />

          {/* Lightweight Vector Effect Renderer (Zero SVG Blurs) */}
          <EffectRenderer
            lastMove={lastMove}
            nodePositions={nodePositions}
            equippedMoveEffect={equipped.move_effect}
            equippedCaptureEffect={equipped.capture_effect}
            equippedVictoryEffect={equipped.victory_effect}
            winnerRole={winnerRole}
            isIWinner={winnerRole === myRole}
            reducedMotion={isReducedMotion}
          />

          {/* Clean Geometric Last-Move Vector Trail (Zero Blur, Instant Clarity) */}
          {(() => {
            if (!lastMove || !fromPos || !toPos) return null;

            const isPlacement = lastMove.from === lastMove.to;
            const isTiger = lastMove.piece === 'T';
            const strokeColor = isTiger
              ? activeTheme.tiger.trailColor
              : activeTheme.sheep.trailColor;

            const dx = toPos.x - fromPos.x;
            const dy = toPos.y - fromPos.y;
            const distance = Math.hypot(dx, dy);
            const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
            const midX = fromPos.x + dx * 0.52;
            const midY = fromPos.y + dy * 0.52;

            return (
              <svg
                key={`last-move-line-${lastMove.timestamp}`}
                className="absolute inset-0 w-full h-full pointer-events-none z-15 overflow-visible"
              >
                {!isPlacement && (
                  <g>
                    <line
                      x1={fromPos.x}
                      y1={fromPos.y}
                      x2={toPos.x}
                      y2={toPos.y}
                      stroke={strokeColor}
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                      opacity={0.78}
                    />
                    {distance > 28 && (
                      <g transform={`translate(${midX}, ${midY}) rotate(${angleDeg})`}>
                        <polygon
                          points="-5,-4.5 5,0 -5,4.5 -2,0"
                          fill={strokeColor}
                          stroke="#fbf7ef"
                          strokeWidth={0.8}
                        />
                      </g>
                    )}
                    <circle
                      cx={fromPos.x}
                      cy={fromPos.y}
                      r={11}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={1.8}
                      strokeDasharray="3 3"
                      opacity={0.75}
                    />
                  </g>
                )}

                {isPlacement && (
                  <circle
                    cx={toPos.x}
                    cy={toPos.y}
                    r={18}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={2}
                    opacity={0.55}
                  />
                )}
              </svg>
            );
          })()}

          {/* Clean Capture Ring & Ghost Dissolve (<=320ms GPU transform + opacity only) */}
          {captureBurst && !isReducedMotion && (
            <div
              key={`cap-burst-${captureBurst.timestamp}`}
              className="absolute inset-0 pointer-events-none z-35"
            >
              <div
                style={{
                  left: `${captureBurst.x}px`,
                  top: `${captureBurst.y}px`,
                  width: `${nodeSize * 1.1}px`,
                  height: `${nodeSize * 1.1}px`,
                }}
                className="absolute rounded-full border-2 border-rose-600 animate-capture-ring"
              />
              <div
                style={{
                  left: `${captureBurst.x}px`,
                  top: `${captureBurst.y}px`,
                  width: `${nodeSize * 0.8}px`,
                  height: `${nodeSize * 0.8}px`,
                }}
                className="absolute rounded-full bg-rose-500/25 border border-rose-600/60 flex items-center justify-center animate-capture-ghost"
              >
                <GoatEmblem
                  color={activeTheme.sheep.emblemColor}
                  accent={activeTheme.sheep.emblemAccent}
                  size={Math.round(nodeSize * 0.48)}
                  className="opacity-85"
                />
              </div>
            </div>
          )}

          {/* Smooth <=200ms GPU Piece Flight Layer */}
          <AnimatePresence>
            {activeFlight && !isReducedMotion && (
              <motion.div
                key={`flight-${activeFlight.timestamp}`}
                initial={{
                  x: activeFlight.fromX,
                  y: activeFlight.fromY,
                  scale: 1.05,
                }}
                animate={
                  activeFlight.isCapture
                    ? {
                        x: [activeFlight.fromX, (activeFlight.fromX + activeFlight.toX) / 2, activeFlight.toX],
                        y: [activeFlight.fromY, (activeFlight.fromY + activeFlight.toY) / 2 - 22, activeFlight.toY],
                        scale: [1.06, 1.18, 1],
                      }
                    : {
                        x: activeFlight.toX,
                        y: activeFlight.toY,
                        scale: [1.05, 1.09, 1],
                      }
                }
                transition={
                  activeFlight.isCapture
                    ? { duration: 0.2, times: [0, 0.48, 1], ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0.165, ease: [0.2, 0.9, 0.3, 1] }
                }
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  marginLeft: `-${(activeFlight.piece === 'T' ? nodeSize : nodeSize * 0.88) / 2}px`,
                  marginTop: `-${(activeFlight.piece === 'T' ? nodeSize : nodeSize * 0.88) / 2}px`,
                }}
                className="pointer-events-none z-40 will-change-transform"
              >
                {renderPieceToken(
                  activeFlight.piece === 'T',
                  boardState[activeFlight.toNode]?.length || 1,
                  [6, 8, 16, 18].includes(activeFlight.toNode),
                  false
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Board Intersections & Tokens */}
          {(() => {
            const tacticalRadar = showTacticalRadar ? calculateTacticalRadar(boardState, nodePositions) : null;
            const isSelectedTiger = selectedNode !== null && boardState[selectedNode]?.[0] === 'T';

            return nodePositions.map((node) => {
              const stack = boardState[node.id];
              const isSelected = selectedNode === node.id;
              const isValidMove = validMoves.includes(node.id);
              const isCaptureDestination =
                isValidMove &&
                isSelectedTiger &&
                selectedNode !== null &&
                !(ADJACENCY_LIST[selectedNode]?.includes(node.id));
              const isTiger = Boolean(stack && stack[0] === 'T');
              const isLastMovedNode = lastMove?.to === node.id;
              const isLandingInFlight = Boolean(activeFlight && activeFlight.toNode === node.id && !isReducedMotion);
              const isJustPlaced = Boolean(
                justPlacedNode && justPlacedNode.nodeId === node.id && !isReducedMotion
              );
              const isThreatenedGoat = tacticalRadar?.threatenedNodes.includes(node.id);
              const tigerMovesLeft = isTiger ? tigerMobilityMap.get(node.id) : undefined;
              const isSealedTrappedTiger = isTiger && tigerMovesLeft === 0;
              const isCorneredTiger = isTiger && tigerMovesLeft === 1;
              const isTrappedTiger = tacticalRadar?.tigerTrapNodes.includes(node.id) || isSealedTrappedTiger;
              const isFlowerNode = [6, 8, 16, 18].includes(node.id);
              const isCapturedNode = lastMove?.capturedNode === node.id;
              const isSelectedGoat = selectedNode !== null && boardState[selectedNode]?.[0] === 'G';
              const goatRepCount = isSelectedGoat
                ? getGoatMoveRepetitionCount(selectedNode, node.id, goatMovesHistory)
                : 0;
              const isRepetitionBlocked =
                isSelectedGoat &&
                (!stack || stack.length === 0) &&
                (ADJACENCY_LIST[selectedNode]?.includes(node.id) || false) &&
                isGoatMoveRestrictedByRepetition(selectedNode, node.id, goatMovesHistory);

              const pieceName =
                stack && stack.length > 0
                  ? isTiger
                    ? `Tiger${isSealedTrappedTiger ? ' (Trapped)' : isCorneredTiger ? ' (1 Move Left)' : ''}`
                    : `Goat${stack.length > 1 || isFlowerNode ? ` (${stack.length} on ${isFlowerNode ? 'Flower' : 'Spot'})` : ''}`
                  : isFlowerNode
                  ? 'Empty Flower'
                  : 'Empty';
              const nodeAriaLabel = `Node ${node.id + 1}, ${pieceName}${
                isCaptureDestination ? ', capture jump destination' : isValidMove ? ', legal move destination' : ''
              }${isSelected ? ', selected' : ''}`;

              return (
                <button
                  type="button"
                  key={node.id}
                  id={`board-node-${node.id}`}
                  onClick={() => onNodeClick(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNodeClick(node.id);
                    }
                  }}
                  aria-label={nodeAriaLabel}
                  aria-pressed={isSelected}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${Math.max(44, nodeSize)}px`,
                    height: `${Math.max(44, nodeSize)}px`,
                    transform: `translate(-50%, -50%) ${
                      isSelected ? 'translateY(-5px) scale(1.09)' : ''
                    }`,
                    transition: 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)',
                    touchAction: 'manipulation',
                  }}
                  className={`absolute z-20 rounded-full flex items-center justify-center cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 p-0 border-0 bg-transparent ${
                    isSelected ? 'z-30' : ''
                  }`}
                >
                  {/* Crisp Selection Halo */}
                  {isSelected && (
                    <div className="absolute -inset-0.5 rounded-full border-2 border-amber-500 bg-amber-400/15 pointer-events-none z-10 shadow-sm" />
                  )}

                  {/* Clean Last-Move Arrival Ring */}
                  {isLastMovedNode && !isSelected && !isLandingInFlight && (
                    <div
                      className={`absolute -inset-1 rounded-full border-2 pointer-events-none z-10 ${
                        isTiger ? 'border-amber-600/80' : 'border-emerald-600/80'
                      }`}
                    />
                  )}

                  {/* Origin Dot */}
                  {lastMove &&
                    lastMove.from === node.id &&
                    lastMove.from !== lastMove.to &&
                    (!stack || stack.length === 0) && (
                      <div className="absolute inset-1.5 rounded-full border border-dashed border-amber-700/60 pointer-events-none z-10 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-amber-600/75" />
                      </div>
                    )}

                  {isThreatenedGoat && (
                    <div className="absolute inset-0 rounded-full border-2 border-rose-600/80 pointer-events-none z-10" />
                  )}

                  {/* Cornered Tiger Ring */}
                  {isCorneredTiger && !isSelected && !isLandingInFlight && (
                    <div
                      className="absolute -inset-1 rounded-full border-2 border-dashed border-amber-600 pointer-events-none z-10"
                      title="Cornered Tiger: Only 1 escape left"
                    />
                  )}

                  {/* Trapped Tiger Indicator */}
                  {isTrappedTiger && !isLandingInFlight && (
                    <>
                      <div className="absolute -inset-1 rounded-full border-2 border-emerald-600 bg-emerald-500/15 pointer-events-none z-10" />
                      {isSealedTrappedTiger && (
                        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-emerald-700 text-[8px] font-black tracking-wider text-white uppercase pointer-events-none z-30 shadow-xs">
                          Trapped
                        </span>
                      )}
                    </>
                  )}

                  {/* Flat Piece Token with GPU Placement Settle */}
                  {stack && stack.length > 0 && (
                    isJustPlaced ? (
                      <motion.div
                        key={`place-${justPlacedNode?.timestamp}`}
                        initial={{ scale: 0.68, opacity: 0.35 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.145, ease: [0.22, 1, 0.36, 1] }}
                      >
                        {renderPieceToken(isTiger, stack.length, isFlowerNode, isCapturedNode)}
                      </motion.div>
                    ) : (
                      <div className={isLandingInFlight ? 'opacity-0' : 'opacity-100'}>
                        {renderPieceToken(isTiger, stack.length, isFlowerNode, isCapturedNode)}
                      </div>
                    )
                  )}

                  {/* Clean Valid Move Targets (No Pulse Strobe) */}
                  {isValidMove &&
                    (isCaptureDestination ? (
                      <div className="absolute -inset-0.5 rounded-full border-2 border-rose-600 bg-rose-500/15 flex items-center justify-center">
                        <div className="w-4 h-4 rounded-full border-2 border-rose-700 bg-white/80 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                        </div>
                        <span className="absolute -top-2.5 px-1 py-0.5 rounded bg-rose-600 text-[7px] font-black text-white tracking-wider uppercase shadow-xs">
                          Hunt
                        </span>
                      </div>
                    ) : (
                      <div className="absolute inset-0.5 rounded-full border-2 border-dashed border-emerald-600 bg-emerald-500/15 flex items-center justify-center transition-transform duration-150 hover:scale-105">
                        {(!stack || stack.length === 0) && (
                          <div className="w-3.5 h-3.5 rounded-full bg-emerald-600 border-2 border-[#fbf7ef] shadow-xs" />
                        )}
                        {goatRepCount === 2 && (
                          <div
                            className="absolute -bottom-2 -right-1 px-1.5 rounded-full bg-[#1c1712] border border-amber-400 text-[8px] font-black text-amber-300 shadow-xs z-30"
                            title="Last repetition allowed before move change is compulsory!"
                          >
                            2/3
                          </div>
                        )}
                      </div>
                    ))}

                  {/* Repetition Blocked */}
                  {isRepetitionBlocked && (
                    <div className="absolute inset-0 rounded-full border-2 border-dashed border-rose-600 bg-rose-500/20 flex items-center justify-center">
                      <div className="px-1.5 py-0.5 rounded-full bg-rose-700 text-[8px] font-black text-white shadow-xs flex items-center gap-0.5 z-30">
                        <span>🚫</span>
                        <span>3/3</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
};
