/**
 * Silicon City - Type Definitions
 * Comprehensive TypeScript interfaces for the 2D floorplanning puzzle game
 */

// Macro block types in the chip design
export type MacroBlockType = 'COMPUTE' | 'MEMORY' | 'CONTROL' | 'IO_PAD';

// Chip preset configuration
export interface ChipPreset {
  id: string;
  name: string;
  description: string;
  gridDimensions: {
    rows: number;
    cols: number;
  };
  budget: {
    maxPower: number; // Watts
    maxArea: number; // μm²
    targetWireLength: number; // μm
  };
  requiredBlocks: Array<{
    type: MacroBlockType;
    count: number;
  }>;
}

// Individual placed block on the floorplan
export interface PlacedBlock {
  id: string;
  type: MacroBlockType;
  x: number; // Grid column
  y: number; // Grid row
  width: number; // Grid cells
  height: number; // Grid cells
  powerConsumption: number; // Watts
  heatGeneration: number; // Joules/sec
  connections: string[]; // Array of connected block IDs
}

// Simulation metrics output
export interface SimulationMetrics {
  routingCongestionScore: number; // 0-100, lower is better
  thermalPeak: number; // °C
  powerDropMax: number; // Percentage (0-100%)
  overallScore: number; // 0-100, higher is better
}

// Application state
export interface GameState {
  selectedPreset: ChipPreset | null;
  placedBlocks: PlacedBlock[];
  metrics: SimulationMetrics;
  selectedBlockId: string | null;
  viewMode: 'routing' | 'thermal' | 'power';
  isDragging: boolean;
  dragOffset: { x: number; y: number };
}

// Block library entry for UI
export interface BlockLibraryEntry {
  type: MacroBlockType;
  label: string;
  defaultWidth: number;
  defaultHeight: number;
  powerConsumption: number;
  heatGeneration: number;
  description: string;
}
