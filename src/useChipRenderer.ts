/**
 * Silicon City - Canvas Rendering Hook
 * HTML5 Canvas 2D API for rendering floorplans with multiple visualization modes
 */

import { useEffect, useCallback } from 'react';
import { PlacedBlock, SimulationMetrics } from './types';

interface UseChipRendererProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  placedBlocks: PlacedBlock[];
  viewMode: 'routing' | 'thermal' | 'power';
  gridDimensions: { rows: number; cols: number };
  metrics: SimulationMetrics;
  selectedBlockId?: string;
}

export function useChipRenderer({
  canvasRef,
  placedBlocks,
  viewMode,
  gridDimensions,
  metrics,
  selectedBlockId,
}: UseChipRendererProps) {
  const cellSize = 40; // pixels per grid cell

  const getBlockColor = useCallback((type: string): string => {
    const colors: Record<string, string> = {
      COMPUTE: '#10b981', // Emerald
      MEMORY: '#f59e0b', // Amber
      CONTROL: '#06b6d4', // Cyan
      IO_PAD: '#a78bfa', // Violet
    };
    return colors[type] || '#64748b';
  }, []);

  const drawGrid = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= gridDimensions.cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, gridDimensions.rows * cellSize);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y <= gridDimensions.rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(gridDimensions.cols * cellSize, y * cellSize);
      ctx.stroke();
    }
  }, [gridDimensions]);

  const drawBlock = useCallback(
    (ctx: CanvasRenderingContext2D, block: PlacedBlock, isSelected: boolean) => {
      const x = block.x * cellSize;
      const y = block.y * cellSize;
      const w = block.width * cellSize;
      const h = block.height * cellSize;
      const color = getBlockColor(block.type);

      // Outer glow
      if (isSelected) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 20;
      } else {
        ctx.shadowColor = 'transparent';
      }

      // Main block
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

      // Border with glow
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isSelected ? '#fff' : color;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

      // Label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = block.type.substring(0, 3);
      ctx.fillText(label, x + w / 2, y + h / 2 - 6);

      // Stats
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '10px monospace';
      ctx.fillText(`P:${block.powerConsumption}W`, x + w / 2, y + h / 2 + 6);
    },
    [getBlockColor]
  );

  const drawRouting = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const processedConnections = new Set<string>();

      for (const block of placedBlocks) {
        for (const connectedId of block.connections) {
          const key = [block.id, connectedId].sort().join('-');
          if (processedConnections.has(key)) continue;
          processedConnections.add(key);

          const connectedBlock = placedBlocks.find((b) => b.id === connectedId);
          if (!connectedBlock) continue;

          const x1 = (block.x + block.width / 2) * cellSize;
          const y1 = (block.y + block.height / 2) * cellSize;
          const x2 = (connectedBlock.x + connectedBlock.width / 2) * cellSize;
          const y2 = (connectedBlock.y + connectedBlock.height / 2) * cellSize;

          const dist = Math.abs(x1 - x2) + Math.abs(y1 - y2);
          const congestion = Math.min(dist / 500, 1); // Normalize by typical distance

          // Color code: green = short, red = long
          const hue = (1 - congestion) * 120; // 120 (green) to 0 (red)
          const saturation = 100;
          const lightness = 50;
          ctx.strokeStyle = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
          ctx.lineWidth = 2;

          // Angular path (manhattan-style)
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
    },
    [placedBlocks]
  );

  const drawThermal = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { rows, cols } = gridDimensions;
      const heatMatrix: number[][] = Array(rows)
        .fill(0)
        .map(() => Array(cols).fill(0));

      // Map block heat to grid
      for (const block of placedBlocks) {
        for (let dy = 0; dy < block.height; dy++) {
          for (let dx = 0; dx < block.width; dx++) {
            const gx = Math.floor(block.x + dx);
            const gy = Math.floor(block.y + dy);
            if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
              heatMatrix[gy][gx] = Math.max(
                heatMatrix[gy][gx],
                block.heatGeneration
              );
            }
          }
        }
      }

      // Draw heatmap with radial gradients
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const heat = heatMatrix[y][x];
          if (heat === 0) continue;

          const heatNorm = Math.min(heat / 10, 1);
          const hue = (1 - heatNorm) * 240; // Blue (240) to Red (0)

          // Create radial gradient
          const centerX = (x + 0.5) * cellSize;
          const centerY = (y + 0.5) * cellSize;
          const gradient = ctx.createRadialGradient(
            centerX,
            centerY,
            0,
            centerX,
            centerY,
            cellSize / 2
          );

          gradient.addColorStop(0, `hsl(${hue}, 100%, 60%)`);
          gradient.addColorStop(1, `hsl(${hue}, 100%, 20%)`);

          ctx.globalAlpha = 0.6;
          ctx.fillStyle = gradient;
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }

      ctx.globalAlpha = 1;
    },
    [gridDimensions, placedBlocks]
  );

  const drawPower = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const { rows, cols } = gridDimensions;
      const voltageMatrix: number[][] = Array(rows)
        .fill(0)
        .map(() => Array(cols).fill(100));

      // Reduce voltage based on distance from IO pads
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let minDist = Math.min(x, y, cols - x - 1, rows - y - 1);

          for (const ioPad of placedBlocks) {
            if (ioPad.type === 'IO_PAD') {
              const dx = Math.abs(x - (ioPad.x + ioPad.width / 2));
              const dy = Math.abs(y - (ioPad.y + ioPad.height / 2));
              minDist = Math.min(minDist, dx + dy);
            }
          }

          const dropPercent = Math.min((minDist * 10) / 100, 100);
          voltageMatrix[y][x] = 100 - dropPercent;
        }
      }

      // Draw voltage heatmap (purple to blue, good to bad)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const voltage = voltageMatrix[y][x];
          const hue = 270 + voltage * 0.9; // Purple (270) to blue-ish

          ctx.globalAlpha = 0.5;
          ctx.fillStyle = `hsl(${hue}, 100%, ${40 + voltage * 0.2}%)`;
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }

      ctx.globalAlpha = 1;
    },
    [gridDimensions, placedBlocks]
  );

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear
    drawGrid(ctx);

    // Draw overlay based on view mode
    if (viewMode === 'routing') {
      drawRouting(ctx);
    } else if (viewMode === 'thermal') {
      drawThermal(ctx);
    } else if (viewMode === 'power') {
      drawPower(ctx);
    }

    // Draw blocks
    for (const block of placedBlocks) {
      drawBlock(ctx, block, block.id === selectedBlockId);
    }

    // Reset shadow
    ctx.shadowColor = 'transparent';
  }, [
    canvasRef,
    placedBlocks,
    viewMode,
    selectedBlockId,
    drawGrid,
    drawBlock,
    drawRouting,
    drawThermal,
    drawPower,
  ]);

  useEffect(() => {
    render();
  }, [render]);
}
