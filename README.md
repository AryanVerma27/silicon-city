# Silicon City 🏙️

A **gamified 2D floorplanning puzzle game** built with React, TypeScript, and Tailwind CSS. Design optimal chip layouts by balancing routing congestion, thermal distribution, and power delivery—all in a dark-themed cyberpunk interface.

## 🎮 Game Overview

**Silicon City** teaches VLSI physical design concepts through interactive gameplay. Players drag-and-drop macro blocks (ALU, SRAM, Control Logic, IO Pads) onto a grid-based die, and the physics engine calculates three critical metrics in real-time:

1. **Routing Congestion** - Total wire length between connected blocks (green = good, red = congested)
2. **Thermal Distribution** - Heat spreading via Gaussian blur simulation (blue = cool, red = hot)
3. **Power Delivery** - IR drop based on distance from IO pads (purple = low voltage drop, blue = high)

## 🚀 Features

✅ **Three Difficulty Presets:**
- Starter (8×8 grid) - 2 ALUs, 2 SRAMs, 1 Control, 4 IO Pads
- Intermediate (16×16 grid) - 4 ALUs, 4 SRAMs, 2 Controls, 8 IO Pads  
- Advanced (24×24 grid) - 8 ALUs, 8 SRAMs, 4 Controls, 12 IO Pads

✅ **Four Block Types:**
- **COMPUTE (ALU):** 2×2, 10W, 2 J/s heat
- **MEMORY (SRAM):** 3×2, 8W, 1 J/s heat
- **CONTROL (Logic):** 2×1, 5W, 0.5 J/s heat
- **IO_PAD (Power):** 1×1, 0W, 0 J/s heat

✅ **Real-Time Physics Simulation:**
- Manhattan distance routing calculations
- Gaussian blur thermal spreading
- IR drop voltage sag modeling
- Dynamic efficiency scoring (0-100%)

✅ **Interactive Canvas:**
- Drag-and-drop block placement with grid snapping
- Three visualization modes (routing/thermal/power)
- Color-coded health meters
- Live block position tracking

✅ **Dark Cyberpunk Aesthetics:**
- Slate-900 background with neon accents
- Emerald, Amber, Cyan, Violet color palette
- Glowing block borders and sci-fi fonts
- Tech-forward UI with gradient overlays

## 🛠 Tech Stack

- **Frontend:** React 18.2 with TypeScript
- **Build Tool:** Vite 5.0
- **Styling:** Tailwind CSS 3.3
- **Canvas API:** HTML5 2D Context (native rendering)
- **State Management:** React Hooks (useState, useRef, useCallback, useMemo)

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Setup

```bash
# Clone the repository
git clone https://github.com/AryanVerma27/silicon-city.git
cd silicon-city

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The app will open at `http://localhost:3000` with hot module reloading.

## 📖 How to Play

1. **Select a Difficulty:** Choose Starter, Intermediate, or Advanced from the dropdown
2. **Spawn Blocks:** Click on blocks in the left library panel to add them to the die
3. **Drag & Drop:** Click and drag blocks to reposition them on the grid
4. **Monitor Metrics:** Watch the three health bars update in real-time:
   - Green = Good performance
   - Amber = Warning
   - Red = Critical issues
5. **Optimize Layout:** Achieve the highest efficiency score by minimizing congestion, thermal peaks, and power drop
6. **Clear Die:** Use the "CLEAR DIE" button to reset and try again

## 🎨 Visualization Modes

### Routing Mode
Shows wire connections between blocks as Manhattan-style angular lines:
- **Green lines** = Short, efficient connections
- **Red lines** = Long, congested connections

### Thermal Mode
Displays heat distribution as a blue-to-red radial gradient heatmap:
- **Blue areas** = Cool zones
- **Red areas** = Hot zones (potential hotspots)

### Power Mode
Visualizes voltage drop due to distance from IO pads:
- **Purple areas** = Low voltage drop (good)
- **Blue areas** = High voltage drop (risky)

## 📊 Physics Engine

The `simulationEngine.ts` implements three pure functions:

### Routing Congestion
```typescript
Congestion = (Total Wire Length / Target Wire Length) × 100
```

### Thermal Peak (via Gaussian Blur)
```typescript
1. Map block heat to grid cells
2. Apply 3×3 Gaussian blur kernel twice
3. Find maximum heat value
4. Convert to temperature: 25°C + (heat × 0.5)
```

### IR Drop (Voltage Sag)
```typescript
Power Drop = max(distance_to_IO × power_consumption / 100) × 10
```

### Overall Score
```typescript
Efficiency = (RoutingScore + ThermalScore + PowerScore) / 3
```
where each subscript score = 100 - (metric_value)

## 🏗 Project Structure

```
silicon-city/
├── src/
│   ├── types.ts                 # TypeScript interfaces (ChipPreset, PlacedBlock, SimulationMetrics)
│   ├── simulationEngine.ts      # Physics calculations (routing, thermal, power)
│   ├── useChipRenderer.ts       # Canvas rendering hook with visualization modes
│   ├── SiliconCityGame.tsx      # Main React component (UI + game logic)
│   ├── App.tsx                  # Root component wrapper
│   ├── main.tsx                 # React entry point
│   └── App.css                  # Tailwind imports
├── index.html                   # HTML entry point
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript configuration
├── tailwind.config.js          # Tailwind CSS theme
├── postcss.config.js           # PostCSS for Tailwind
├── package.json                # Dependencies and scripts
└── README.md                   # This file
```

## 🎯 Gameplay Tips

1. **Place IO Pads First:** Surround the die perimeter with IO pads to minimize power drop
2. **Cluster Related Blocks:** Group connected blocks together to reduce wire length
3. **Spread Heat-Intensive Blocks:** Separate high-power blocks to avoid thermal hotspots
4. **Balance Trade-offs:** Optimizing for one metric may worsen another—find the equilibrium
5. **Learn the Budgets:** Each preset has max power, area, and wire length constraints

## 🔧 Development

### Running Type Checks
```bash
npm run lint
```

### Customizing Block Library
Edit `BLOCK_LIBRARY` in `src/SiliconCityGame.tsx` to add new block types or modify properties.

### Tweaking Physics
Adjust constants in `src/simulationEngine.ts`:
- Gaussian blur kernel for thermal spreading
- Manhattan distance normalization factors
- Temperature and voltage scaling coefficients

### Adding New Chip Presets
Modify `CHIP_PRESETS` in `src/SiliconCityGame.tsx` with new grid sizes, budgets, and required blocks.

## 📚 Learning Resources

- **VLSI Physical Design:** Concepts of routing congestion, thermal management, and power delivery
- **React Hooks:** useState, useRef, useCallback, useMemo patterns
- **HTML5 Canvas:** 2D rendering, gradients, and real-time animation
- **TypeScript:** Strict typing for game logic and physics calculations

## 🤝 Contributing

Contributions are welcome! Fork the repo, create a feature branch, and submit a pull request.

## 📄 License

MIT License - See LICENSE file for details.

## 🎓 Credits

Built for hackathon learning and VLSI education. Inspired by chip design optimization challenges and modern puzzle game design.

---

**Ready to optimize your silicon?** Start the game and build your perfect chip layout! 🚀
