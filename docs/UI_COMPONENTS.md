# UI Components Reference

## Overview

This document provides a comprehensive reference for all React components in the CoderColossusussy visualization layer. These components work together to create an interactive retro programming environment.

---

## Component Hierarchy

```
SimulatorProvider (Context)
└── SimulatorPage
    ├── CRTDisplay
    ├── ControlPanel
    │   └── ProgramLoader (Modal)
    ├── RegisterView
    │   └── FlagIndicator
    ├── MemoryView
    └── StackView
```

---

## Core Components

### SimulatorProvider

**Location:** `/src/contexts/SimulatorProvider.tsx`

React Context provider that manages the simulator instance and provides shared state to all child components.

#### Props

```typescript
interface SimulatorProviderProps {
  children: ReactNode
  refreshRate?: number  // UI update frequency in Hz (default: 60)
}
```

#### Context Value

```typescript
interface SimulatorContextValue {
  simulator: Simulator | null
  cpuState: CPUState | null
  memory: Uint8Array | null
  isRunning: boolean
  isHalted: boolean
  clockSpeed: number
  refreshRate: number
  
  // Control methods
  step: () => void
  run: () => void
  pause: () => void
  reset: () => void
  loadProgram: (program: Uint8Array, startAddress?: number) => void
  setClockSpeed: (speed: number) => void
  
  // State access
  getMemoryByte: (address: number) => number
  getMemoryRange: (start: number, length: number) => Uint8Array
}
```

#### Usage

```tsx
import { SimulatorProvider, useSimulator } from '@/contexts/SimulatorProvider'

function App() {
  return (
    <SimulatorProvider refreshRate={60}>
      <YourComponents />
    </SimulatorProvider>
  )
}

function YourComponent() {
  const { cpuState, step, run, pause } = useSimulator()
  // Use simulator context...
}
```

---

## Display Components

### CRTDisplay

**Location:** `/src/components/crt/CRTDisplay.tsx`

Renders the main CRT monitor display with retro effects.

#### Props

```typescript
interface CRTDisplayProps {
  width?: number              // Display width in pixels (default: 320)
  height?: number             // Display height in pixels (default: 240)
  scale?: number              // Scaling factor (default: 2)
  scanlineIntensity?: number  // 0-1 (default: 0.2)
  glowIntensity?: number      // 0-1 (default: 0.3)
  curvature?: number          // 0-1 (default: 0.02)
  phosphorColor?: string      // CSS color (default: '#00FF00')
}
```

#### Example

```tsx
<CRTDisplay 
  width={320}
  height={240}
  scale={2}
  scanlineIntensity={0.15}
  glowIntensity={0.25}
  phosphorColor="#00FF00"
/>
```

#### Features

- Memory-mapped display (0xFF00-0xFFFF)
- 60 FPS rendering
- Bit-mapped pixel format
- Real-time CRT effects
- Status indicator overlay

---

## Debug Components

### RegisterView

**Location:** `/src/components/debug/RegisterView.tsx`

Displays CPU registers and flags in real-time.

#### Props

None (uses SimulatorProvider context)

#### Example

```tsx
<RegisterView />
```

#### Display Format

- **General Registers (A, B, C, D):** Hex and decimal
- **Special Registers (PC, SP):** 16-bit hex
- **Flags (Z, C, N, O, H):** Visual indicators
- **Cycle Counter:** Formatted with commas

#### Features

- Real-time updates (60 FPS)
- Hover effects on registers
- Color-coded register types
- Visual flag indicators with tooltips

---

### MemoryView

**Location:** `/src/components/debug/MemoryView.tsx`

Hex editor-style memory viewer with navigation.

#### Props

```typescript
interface MemoryViewProps {
  bytesPerRow?: number   // Bytes per line (default: 16)
  rowsToShow?: number    // Visible rows (default: 16)
}
```

#### Example

```tsx
<MemoryView bytesPerRow={16} rowsToShow={16} />
```

#### Features

- Scrollable 64KB memory space
- Hex and ASCII representation
- Address jump functionality
- PC and SP highlighting
- Memory search capability
- Up/Down scroll buttons

#### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Page Up | Scroll up one page |
| Page Down | Scroll down one page |
| Home | Jump to 0x0000 |
| End | Jump to 0xFFFF |

---

### StackView

**Location:** `/src/components/debug/StackView.tsx`

Visualizes the stack memory region.

#### Props

None (uses SimulatorProvider context)

#### Example

```tsx
<StackView />
```

#### Features

- Shows 32 stack entries (0xFFFF downward)
- Current SP position highlighted
- Stack depth indicator
- Usage percentage bar
- Overflow warning (>90%)
- Empty stack entries grayed out

#### Stack Regions

- **0xFFFF:** Stack top
- **SP:** Current stack pointer
- **Below SP:** Active stack data
- **Above SP:** Empty (unused)

---

## Control Components

### ControlPanel

**Location:** `/src/components/controls/ControlPanel.tsx`

Main execution control interface.

#### Props

None (uses SimulatorProvider context)

#### Example

```tsx
<ControlPanel />
```

#### Controls

| Button | Function | Enabled When |
|--------|----------|--------------|
| **RUN** | Start execution | Not halted |
| **PAUSE** | Stop execution | Running |
| **STEP** | Execute one instruction | Not running, not halted |
| **RESET** | Reset CPU and memory | Always |
| **LOAD** | Open program loader | Always |

#### Clock Speed Control

- **Range:** 1 Hz to 1 MHz
- **Slider:** Logarithmic scale
- **Display:** Auto-formatted (Hz, kHz, MHz)

#### Program Loader

Modal dialog for loading assembly programs:

- **Text Editor:** Syntax highlighting
- **Assembler:** Real-time error checking
- **Examples:** Quick load templates
- **Actions:** Assemble & Load, Cancel

---

## Utility Components

### FlagIndicator

**Location:** `/src/components/debug/RegisterView.tsx` (internal)

Visual flag status indicator.

#### Props

```typescript
interface FlagIndicatorProps {
  label: string       // Flag letter (Z, C, N, O, H)
  active: boolean     // Flag state
  tooltip?: string    // Hover text
}
```

#### Appearance

- **Active:** Green background with glow
- **Inactive:** Gray background
- **Hover:** Tooltip with flag name

---

## Layout & Responsive Design

### Desktop (≥1024px)

```
┌─────────────────────────────────────────────────┐
│  Header (Logo, Session Info)                    │
├─────────────────┬───────────────────────────────┤
│                 │                               │
│  CRT Display    │  RegisterView                 │
│                 │                               │
│                 ├───────────┬───────────────────┤
│                 │           │                   │
│  ControlPanel   │ StackView │   MemoryView      │
│                 │           │                   │
└─────────────────┴───────────┴───────────────────┘
```

### Mobile (<1024px)

```
┌────────────────────┐
│  Header            │
├────────────────────┤
│  CRT Display       │
├────────────────────┤
│  ControlPanel      │
├────────────────────┤
│  RegisterView      │
├────────────────────┤
│  StackView         │
├────────────────────┤
│  MemoryView        │
└────────────────────┘
```

---

## Styling & Theming

### Color Palette

```typescript
colors: {
  'retro-green': '#00FF00',    // Primary accent
  'retro-amber': '#FFBF00',    // Secondary accent
  'retro-blue': '#0080FF',     // Tertiary accent
  'crt-black': '#0a0a0a',      // Background
  'crt-glow': '#00ff0088',     // Glow effects
}
```

### Typography

- **Monospace:** CPU data, memory, code
- **Retro Font:** Headers (optional)
- **Sans-serif:** UI labels

### Animations

| Animation | Duration | Usage |
|-----------|----------|-------|
| `flicker` | 0.15s | Headers, power indicators |
| `scanline` | 8s | CRT overlay |
| `crt-pulse` | 2s | Box shadows |
| `transition-colors` | 200ms | Hover states |

---

## Performance Considerations

### Update Frequency

- **CRT Display:** 60 FPS (requestAnimationFrame)
- **CPU State:** 60 Hz (SimulatorProvider)
- **Memory View:** On-demand (scroll/jump)
- **Stack View:** 60 Hz (follows SP)

### Optimization Strategies

1. **Memoization:** Use `useMemo` for expensive computations
2. **Context Splitting:** Separate fast/slow state updates
3. **Lazy Rendering:** Only render visible memory rows
4. **Debouncing:** Throttle slider inputs

### Bundle Size

| Component | Gzipped Size |
|-----------|--------------|
| SimulatorProvider | ~2 KB |
| CRTDisplay | ~4 KB |
| RegisterView | ~2 KB |
| MemoryView | ~3 KB |
| StackView | ~2 KB |
| ControlPanel | ~5 KB |
| **Total** | **~18 KB** |

---

## Accessibility

### Keyboard Navigation

- All controls keyboard-accessible
- Tab order: Controls → Display → Debug panels
- Focus indicators visible

### Screen Readers

- Semantic HTML structure
- ARIA labels on interactive elements
- Status announcements for state changes

### Color Contrast

- WCAG AA compliant (4.5:1 minimum)
- Alternative high-contrast theme available

---

## Testing

### Unit Tests

```bash
npm test
```

Test coverage:
- SimulatorProvider: State management
- Component rendering: Snapshot tests
- User interactions: Click, keyboard, scroll

### Integration Tests

```bash
npm run test:e2e
```

Test scenarios:
- Load and run program
- Step through instructions
- Memory inspection
- State persistence

---

## Troubleshooting

### Display Not Updating

**Problem:** CRT display frozen  
**Solution:**
1. Check SimulatorProvider is wrapping components
2. Verify memory writes to 0xFF00-0xFFFF
3. Check browser console for errors

### Performance Issues

**Problem:** Low FPS or stuttering  
**Solution:**
1. Reduce `glowIntensity` on CRTDisplay
2. Lower `refreshRate` on SimulatorProvider
3. Decrease `clockSpeed` in simulator
4. Close other browser tabs

### Memory View Lag

**Problem:** Scrolling is slow  
**Solution:**
1. Reduce `rowsToShow` prop
2. Use address jump instead of scrolling
3. Check memory size (should be 64KB max)

---

## Future Enhancements

### Planned Features

- [ ] Monaco Editor integration for code editing
- [ ] Breakpoint support in MemoryView
- [ ] Disassembler view showing instructions
- [ ] Performance profiler panel
- [ ] Customizable layout and themes
- [ ] Export/import simulator state
- [ ] Multi-window debugging layout

### Experimental

- [ ] WebGL-accelerated CRT effects
- [ ] Touch gesture controls (mobile)
- [ ] Voice commands for debugging
- [ ] AI assistant integration

---

## API Compatibility

### Simulator Package

Requires `@codercolossusussy/simulator` v1.0.0+

### React Version

Compatible with React 18.x

### Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

---

## References

- [React Context API](https://react.dev/reference/react/useContext)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Next.js App Router](https://nextjs.org/docs/app)

---

**Last Updated:** October 16, 2025  
**Version:** 1.0.0  
**Maintainer:** CoderColossusussy Team
