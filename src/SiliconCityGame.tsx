/**
 * Silicon City - Main Game Component
 * Cyberpunk-themed 2D floorplanning puzzle game dashboard
 */

import React, { useState, useRef, useCallback, useMemo } from 'react';
import { useChipRenderer } from './useChipRenderer';
import { calculateMetrics } from './simulationEngine';
import {
  ChipPreset,
  PlacedBlock,
  MacroBlockType,
  GameState,
  BlockLibraryEntry,
} from './types';

// Predefined chip presets
const CHIP_PRESETS: ChipPreset[] = [
  {
    id: 'starter',
    name: 'Starter Chip',
    description: 'Basic 8x8 learning challenge',
    gridDimensions: { rows: 8, cols: 8 },
    budget: {
      maxPower: 50,
      maxArea: 6400,
      targetWireLength: 1000,
    },
    requiredBlocks: [
      { type: 'COMPUTE', count: 2 },
      { type: 'MEMORY', count: 2 },
      { type: 'CONTROL', count: 1 },
      { type: 'IO_PAD', count: 4 },
    ],
  },
  {
    id: 'intermediate',
    name: 'Intermediate Chip',
    description: 'Advanced 16x16 design',
    gridDimensions: { rows: 16, cols: 16 },
    budget: {
      maxPower: 150,
      maxArea: 25600,
      targetWireLength: 3000,
    },
    requiredBlocks: [
      { type: 'COMPUTE', count: 4 },
      { type: 'MEMORY', count: 4 },
      { type: 'CONTROL', count: 2 },
      { type: 'IO_PAD', count: 8 },
    ],
  },
  {
    id: 'advanced',
    name: 'Advanced Chip',
    description: 'Expert 24x24 design',
    gridDimensions: { rows: 24, cols: 24 },
    budget: {
      maxPower: 300,
      maxArea: 57600,
      targetWireLength: 6000,
    },
    requiredBlocks: [
      { type: 'COMPUTE', count: 8 },
      { type: 'MEMORY', count: 8 },
      { type: 'CONTROL', count: 4 },
      { type: 'IO_PAD', count: 12 },
    ],
  },
];

// Block library definitions
const BLOCK_LIBRARY: Record<MacroBlockType, BlockLibraryEntry> = {
  COMPUTE: {
    type: 'COMPUTE',
    label: 'ALU (Compute)',
    defaultWidth: 2,
    defaultHeight: 2,
    powerConsumption: 10,
    heatGeneration: 2,
    description: 'Arithmetic Logic Unit - CPU core equivalent',
  },
  MEMORY: {
    type: 'MEMORY',
    label: 'SRAM (Memory)',
    defaultWidth: 3,
    defaultHeight: 2,
    powerConsumption: 8,
    heatGeneration: 1,
    description: 'Static RAM - fast on-chip memory',
  },
  CONTROL: {
    type: 'CONTROL',
    label: 'Logic (Control)',
    defaultWidth: 2,
    defaultHeight: 1,
    powerConsumption: 5,
    heatGeneration: 0.5,
    description: 'Control logic and FSM',
  },
  IO_PAD: {
    type: 'IO_PAD',
    label: 'IO Pad (Power)',
    defaultWidth: 1,
    defaultHeight: 1,
    powerConsumption: 0,
    heatGeneration: 0,
    description: 'Power delivery and I/O connection',
  },
};

const SiliconCityGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<GameState>({
    selectedPreset: CHIP_PRESETS[0],
    placedBlocks: [],
    metrics: {
      routingCongestionScore: 0,
      thermalPeak: 25,
      powerDropMax: 0,
      overallScore: 100,
    },
    selectedBlockId: null,
    viewMode: 'routing',
    isDragging: false,
    dragOffset: { x: 0, y: 0 },
  });

  const cellSize = 40; // pixels per grid cell

  // Canvas rendering hook
  useChipRenderer({
    canvasRef,
    placedBlocks: gameState.placedBlocks,
    viewMode: gameState.viewMode,
    gridDimensions: gameState.selectedPreset?.gridDimensions || { rows: 8, cols: 8 },
    metrics: gameState.metrics,
    selectedBlockId: gameState.selectedBlockId,
  });

  // Update metrics whenever blocks change
  useMemo(() => {
    if (!gameState.selectedPreset) return;

    const metrics = calculateMetrics(gameState.placedBlocks, gameState.selectedPreset);
    setGameState((prev) => ({ ...prev, metrics }));
  }, [gameState.placedBlocks, gameState.selectedPreset]);

  // Handle preset change
  const handlePresetChange = useCallback((presetId: string) => {
    const preset = CHIP_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setGameState((prev) => ({
        ...prev,
        selectedPreset: preset,
        placedBlocks: [],
        selectedBlockId: null,
      }));
    }
  }, []);

  // Spawn a new block from library
  const spawnBlock = useCallback((blockType: MacroBlockType) => {
    if (!gameState.selectedPreset) return;

    const libEntry = BLOCK_LIBRARY[blockType];
    const newBlock: PlacedBlock = {
      id: `block-${Date.now()}-${Math.random()}`,
      type: blockType,
      x: Math.random() * (gameState.selectedPreset.gridDimensions.cols - libEntry.defaultWidth),
      y: Math.random() * (gameState.selectedPreset.gridDimensions.rows - libEntry.defaultHeight),
      width: libEntry.defaultWidth,
      height: libEntry.defaultHeight,
      powerConsumption: libEntry.powerConsumption,
      heatGeneration: libEntry.heatGeneration,
      connections: [],
    };

    setGameState((prev) => ({
      ...prev,
      placedBlocks: [...prev.placedBlocks, newBlock],
    }));
  }, [gameState.selectedPreset]);

  // Canvas mouse events for drag-and-drop
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const gridX = x / cellSize;
      const gridY = y / cellSize;

      // Find block under cursor (reverse order to get top block)
      for (let i = gameState.placedBlocks.length - 1; i >= 0; i--) {
        const block = gameState.placedBlocks[i];
        if (
          gridX >= block.x &&
          gridX < block.x + block.width &&
          gridY >= block.y &&
          gridY < block.y + block.height
        ) {
          setGameState((prev) => ({
            ...prev,
            selectedBlockId: block.id,
            isDragging: true,
            dragOffset: {
              x: gridX - block.x,
              y: gridY - block.y,
            },
          }));
          return;
        }
      }

      // No block clicked
      setGameState((prev) => ({ ...prev, selectedBlockId: null }));
    },
    [gameState.placedBlocks]
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!gameState.isDragging || !gameState.selectedBlockId || !canvasRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const gridX = x / cellSize;
      const gridY = y / cellSize;

      setGameState((prev) => ({
        ...prev,
        placedBlocks: prev.placedBlocks.map((block) => {
          if (block.id === prev.selectedBlockId) {
            let newX = gridX - prev.dragOffset.x;
            let newY = gridY - prev.dragOffset.y;

            // Clamp to grid
            if (prev.selectedPreset) {
              newX = Math.max(0, Math.min(newX, prev.selectedPreset.gridDimensions.cols - block.width));
              newY = Math.max(0, Math.min(newY, prev.selectedPreset.gridDimensions.rows - block.height));
            }

            return { ...block, x: newX, y: newY };
          }
          return block;
        }),
      }));
    },
    [gameState.isDragging, gameState.selectedBlockId, gameState.dragOffset]
  );

  const handleCanvasMouseUp = useCallback(() => {
    setGameState((prev) => ({ ...prev, isDragging: false }));
  }, []);

  // Clear all blocks
  const handleClearDie = useCallback(() => {
    setGameState((prev) => ({
      ...prev,
      placedBlocks: [],
      selectedBlockId: null,
    }));
  }, []);

  if (!gameState.selectedPreset) {
    return (
      <div className="flex items-center justify-center w-screen h-screen bg-slate-900">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  const canvasWidth = gameState.selectedPreset.gridDimensions.cols * cellSize;
  const canvasHeight = gameState.selectedPreset.gridDimensions.rows * cellSize;

  return (
    <div className="w-screen h-screen bg-slate-900 text-white font-mono overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 bg-slate-800 border-b border-emerald-500/30">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            SILICON CITY
          </h1>
          <p className="text-xs text-slate-400">2D Floorplanning Puzzle Game</p>
        </div>

        <div className="flex items-center gap-6">
          {/* Preset Selector */}
          <select
            value={gameState.selectedPreset.id}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="px-4 py-2 bg-slate-700 border border-emerald-500/50 rounded text-emerald-400 font-bold focus:outline-none hover:border-emerald-400"
          >
            {CHIP_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>

          {/* Overall Score */}
          <div className="flex flex-col items-end gap-1">
            <span className="text-xs text-slate-400">EFFICIENCY</span>
            <div className="w-48 h-6 bg-slate-700 border border-amber-500/50 rounded overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${gameState.metrics.overallScore}%` }}
              />
              <div className="absolute w-48 h-6 flex items-center justify-center text-xs font-bold text-slate-900">
                {gameState.metrics.overallScore}%
              </div>
            </div>
          </div>

          {/* Clear Button */}
          <button
            onClick={handleClearDie}
            className="px-4 py-2 bg-red-600/20 border border-red-500 rounded text-red-400 font-bold hover:bg-red-600/40 transition-colors"
          >
            CLEAR DIE
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-80px)] gap-4 p-4">
        {/* Left Panel - Library */}
        <div className="w-64 bg-slate-800 border border-cyan-500/30 rounded overflow-y-auto p-4 space-y-2">
          <h2 className="text-lg font-bold text-cyan-400 mb-4">BLOCK LIBRARY</h2>

          {Object.values(BLOCK_LIBRARY).map((entry) => (
            <button
              key={entry.type}
              onClick={() => spawnBlock(entry.type)}
              className="w-full p-3 bg-slate-700 border border-slate-600 rounded hover:border-cyan-400 hover:bg-slate-600 transition-all text-left"
            >
              <div className="font-bold text-cyan-400 text-sm">{entry.label}</div>
              <div className="text-xs text-slate-400 mt-1">{entry.description}</div>
              <div className="text-xs text-emerald-400 mt-2">
                ⚡ {entry.powerConsumption}W | 🔥 {entry.heatGeneration}J/s
              </div>
            </button>
          ))}

          <div className="pt-4 border-t border-slate-700 mt-4">
            <h3 className="text-sm font-bold text-amber-400 mb-2">REQUIREMENTS</h3>
            {gameState.selectedPreset.requiredBlocks.map((req, idx) => (
              <div key={idx} className="text-xs text-slate-400 mb-1">
                {req.count}x {BLOCK_LIBRARY[req.type].label}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-700 mt-4">
            <h3 className="text-sm font-bold text-emerald-400 mb-2">BUDGET</h3>
            <div className="text-xs text-slate-400 space-y-1">
              <div>Max Power: {gameState.selectedPreset.budget.maxPower}W</div>
              <div>Max Area: {gameState.selectedPreset.budget.maxArea}μm²</div>
              <div>Target Wire: {gameState.selectedPreset.budget.targetWireLength}μm</div>
            </div>
          </div>
        </div>

        {/* Center - Canvas */}
        <div className="flex-1 bg-slate-800 border border-emerald-500/30 rounded overflow-hidden flex flex-col">
          <div className="flex-1 flex items-center justify-center overflow-auto">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              className="cursor-move border border-emerald-500/50"
            />
          </div>
        </div>

        {/* Right Panel - Metrics */}
        <div className="w-72 bg-slate-800 border border-violet-500/30 rounded p-4 space-y-4 overflow-y-auto">
          <h2 className="text-lg font-bold text-violet-400">VISUALIZATION</h2>

          {/* View Mode Toggles */}
          <div className="space-y-2">
            {(['routing', 'thermal', 'power'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() =>
                  setGameState((prev) => ({ ...prev, viewMode: mode }))
                }
                className={`w-full py-2 px-3 rounded font-bold text-sm transition-all ${
                  gameState.viewMode === mode
                    ? 'bg-gradient-to-r from-violet-500 to-cyan-500 text-slate-900 border border-violet-300'
                    : 'bg-slate-700 border border-slate-600 text-slate-300 hover:border-violet-400'
                }`}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Health Meters */}
          <div className="space-y-4 pt-6 border-t border-slate-700">
            <h3 className="text-sm font-bold text-slate-300">METRICS</h3>

            {/* Routing Congestion */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-emerald-400 font-bold">ROUTING</span>
                <span className="text-xs text-slate-400">
                  {gameState.metrics.routingCongestionScore.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-4 bg-slate-700 border border-emerald-500/30 rounded overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    gameState.metrics.routingCongestionScore < 50
                      ? 'bg-emerald-500'
                      : gameState.metrics.routingCongestionScore < 80
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${gameState.metrics.routingCongestionScore}%` }}
                />
              </div>
            </div>

            {/* Thermal Peak */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-orange-400 font-bold">THERMAL</span>
                <span className="text-xs text-slate-400">
                  {gameState.metrics.thermalPeak.toFixed(1)}°C
                </span>
              </div>
              <div className="w-full h-4 bg-slate-700 border border-orange-500/30 rounded overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    gameState.metrics.thermalPeak < 70
                      ? 'bg-blue-500'
                      : gameState.metrics.thermalPeak < 90
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{
                    width: `${Math.min(
                      ((gameState.metrics.thermalPeak - 25) / 75) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {/* Power Drop */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-cyan-400 font-bold">POWER DROP</span>
                <span className="text-xs text-slate-400">
                  {gameState.metrics.powerDropMax.toFixed(1)}%
                </span>
              </div>
              <div className="w-full h-4 bg-slate-700 border border-cyan-500/30 rounded overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    gameState.metrics.powerDropMax < 30
                      ? 'bg-cyan-500'
                      : gameState.metrics.powerDropMax < 60
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${gameState.metrics.powerDropMax}%` }}
                />
              </div>
            </div>
          </div>

          {/* Block Count */}
          <div className="pt-6 border-t border-slate-700">
            <h3 className="text-sm font-bold text-slate-300 mb-3">PLACED BLOCKS</h3>
            <div className="text-xs space-y-2 text-slate-400">
              <div>Total: {gameState.placedBlocks.length}</div>
              <div className="text-cyan-400">
                Compute: {gameState.placedBlocks.filter((b) => b.type === 'COMPUTE').length}
              </div>
              <div className="text-amber-400">
                Memory: {gameState.placedBlocks.filter((b) => b.type === 'MEMORY').length}
              </div>
              <div className="text-emerald-400">
                Control: {gameState.placedBlocks.filter((b) => b.type === 'CONTROL').length}
              </div>
              <div className="text-violet-400">
                IO Pads: {gameState.placedBlocks.filter((b) => b.type === 'IO_PAD').length}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SiliconCityGame;
