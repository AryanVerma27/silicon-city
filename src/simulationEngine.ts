/**
 * Silicon City - Simulation Engine
 * Stateless physics calculations for routing, thermal, and power metrics
 */

import { PlacedBlock, ChipPreset, SimulationMetrics } from './types';

/**
 * Calculate Manhattan distance between two blocks
 */
function manhattanDistance(b1: PlacedBlock, b2: PlacedBlock): number {
  const dx = Math.abs(b1.x + b1.width / 2 - (b2.x + b2.width / 2));
  const dy = Math.abs(b1.y + b1.height / 2 - (b2.y + b2.height / 2));
  return dx + dy;
}

/**
 * Calculate routing congestion score based on total wire length
 */
function calculateRoutingCongestion(
  placedBlocks: PlacedBlock[],
  preset: ChipPreset
): number {
  let totalWireLength = 0;
  const processedConnections = new Set<string>();

  for (const block of placedBlocks) {
    for (const connectedId of block.connections) {
      const key = [block.id, connectedId].sort().join('-');
      if (processedConnections.has(key)) continue;
      processedConnections.add(key);

      const connectedBlock = placedBlocks.find((b) => b.id === connectedId);
      if (connectedBlock) {
        totalWireLength += manhattanDistance(block, connectedBlock);
      }
    }
  }

  // Normalize: target vs. actual
  const targetLength = preset.budget.targetWireLength;
  const ratio = Math.min(totalWireLength / targetLength, 1.5);
  return Math.min(100, ratio * 100);
}

/**
 * Apply 2D Gaussian blur to a heatmap
 */
function applyGaussianBlur(
  matrix: number[][],
  radius: number = 1
): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const blurred = matrix.map((row) => [...row]);
  const kernel = [
    [1, 2, 1],
    [2, 4, 2],
    [1, 2, 1],
  ];
  const sum = 16;

  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      let value = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          value += matrix[y + ky][x + kx] * kernel[ky + 1][kx + 1];
        }
      }
      blurred[y][x] = value / sum;
    }
  }

  return blurred;
}

/**
 * Calculate thermal peak using heat spreading simulation
 */
function calculateThermalPeak(
  placedBlocks: PlacedBlock[],
  preset: ChipPreset
): number {
  const { rows, cols } = preset.gridDimensions;
  const heatMatrix: number[][] = Array(rows)
    .fill(0)
    .map(() => Array(cols).fill(0));

  // Map block heat to grid
  for (const block of placedBlocks) {
    const centerX = Math.floor(block.x + block.width / 2);
    const centerY = Math.floor(block.y + block.height / 2);

    for (let dy = 0; dy < block.height; dy++) {
      for (let dx = 0; dx < block.width; dx++) {
        const gx = Math.floor(block.x + dx);
        const gy = Math.floor(block.y + dy);

        if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) {
          heatMatrix[gy][gx] += block.heatGeneration;
        }
      }
    }
  }

  // Apply Gaussian blur twice for better spreading
  const blurred1 = applyGaussianBlur(heatMatrix, 1);
  const blurred2 = applyGaussianBlur(blurred1, 1);

  // Find peak and convert to temperature (baseline 25°C + scaled heat)
  let maxHeat = 0;
  for (const row of blurred2) {
    maxHeat = Math.max(maxHeat, ...row);
  }

  return 25 + maxHeat * 0.5; // Baseline + scaled heat
}

/**
 * Calculate IR drop (voltage sag) due to distance from power sources
 */
function calculatePowerDrop(placedBlocks: PlacedBlock[], preset: ChipPreset): number {
  const { rows, cols } = preset.gridDimensions;
  let maxDrop = 0;

  for (const block of placedBlocks) {
    if (block.type === 'IO_PAD') continue;

    // Find nearest IO_PAD or grid edge
    let minDistance = Math.min(
      block.x,
      block.y,
      cols - (block.x + block.width),
      rows - (block.y + block.height)
    );

    for (const ioPad of placedBlocks) {
      if (ioPad.type === 'IO_PAD') {
        const dist = manhattanDistance(block, ioPad);
        minDistance = Math.min(minDistance, dist);
      }
    }

    // Voltage sag = distance * power consumption (normalized)
    const voltageSag = (minDistance * block.powerConsumption) / 100;
    maxDrop = Math.max(maxDrop, voltageSag);
  }

  // Normalize to 0-100%
  return Math.min(100, maxDrop * 10);
}

/**
 * Main simulation function: calculates all metrics
 */
export function calculateMetrics(
  placedBlocks: PlacedBlock[],
  preset: ChipPreset
): SimulationMetrics {
  if (placedBlocks.length === 0) {
    return {
      routingCongestionScore: 0,
      thermalPeak: 25,
      powerDropMax: 0,
      overallScore: 100,
    };
  }

  const routingCongestionScore = calculateRoutingCongestion(placedBlocks, preset);
  const thermalPeak = calculateThermalPeak(placedBlocks, preset);
  const powerDropMax = calculatePowerDrop(placedBlocks, preset);

  // Overall score: weighted average (lower is better for all metrics, so we invert)
  const routingScore = Math.max(0, 100 - routingCongestionScore);
  const thermalScore = Math.max(0, 100 - (thermalPeak - 25) * 2); // Normalize temp delta
  const powerScore = Math.max(0, 100 - powerDropMax);

  const overallScore = (routingScore + thermalScore + powerScore) / 3;

  return {
    routingCongestionScore,
    thermalPeak,
    powerDropMax,
    overallScore: Math.round(overallScore),
  };
}
