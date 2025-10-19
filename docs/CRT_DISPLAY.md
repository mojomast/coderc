# CRT Display Technical Reference

## Overview

The **CRTDisplay** component emulates a vintage CRT (Cathode Ray Tube) monitor for the CoderColossusussy 8-bit computer. It renders a 320×240 pixel display with authentic retro visual effects including scanlines, phosphor glow, and screen curvature.

## Architecture

### Memory-Mapped Display

The display reads from a dedicated memory region:

- **Start Address:** `0xFF00`
- **End Address:** `0xFFFF`
- **Size:** 256 bytes (0x0100)
- **Format:** Bit-mapped (1 bit per pixel)

### Pixel Mapping

Each byte in display memory represents 8 horizontal pixels:

```
Byte:     0b11010011
Pixels:   ██  ██  ██
Bit 7→0:  [MSB → LSB]
```

**Resolution Calculation:**
- 320 × 240 = 76,800 pixels
- 76,800 ÷ 8 = 9,600 bytes required
- Current limitation: Only first 256 bytes mapped (0xFF00-0xFFFF)
- Visible area: ~640 pixels (80 bytes × 8 bits)

### Rendering Pipeline

```
Memory Read (0xFF00-0xFFFF)
    ↓
Bit Extraction (8 pixels per byte)
    ↓
Canvas ImageData Creation
    ↓
Base Pixel Rendering (RGB values)
    ↓
Phosphor Glow Effect (adjacent pixels)
    ↓
Scanline Overlay
    ↓
Vignette Effect
    ↓
Final Composite (60 FPS)
```

## Component API

### Props

```typescript
interface CRTDisplayProps {
  width?: number              // Display width in pixels (default: 320)
  height?: number             // Display height in pixels (default: 240)
  scale?: number              // Scaling factor for canvas (default: 2)
  scanlineIntensity?: number  // 0-1, darkness of scanlines (default: 0.2)
  glowIntensity?: number      // 0-1, phosphor glow strength (default: 0.3)
  curvature?: number          // 0-1, screen curvature amount (default: 0.02)
  phosphorColor?: string      // CSS hex color (default: '#00FF00')
}
```

### Usage Example

```tsx
<CRTDisplay 
  width={320}
  height={240}
  scale={2}
  scanlineIntensity={0.15}
  glowIntensity={0.25}
  curvature={0.01}
  phosphorColor="#00FF00"
/>
```

## Visual Effects

### 1. Scanline Effect

Horizontal dark lines across the display simulating CRT electron beam scanning.

**Implementation:**
- Rendered as semi-transparent black rectangles every 2 pixels
- Controlled by `scanlineIntensity` prop
- Performance: O(height) drawing operations

### 2. Phosphor Glow

Light bloom around active pixels mimicking phosphor persistence.

**Implementation:**
- 8-directional glow spread (adjacent + diagonal)
- Intensity controlled by `glowIntensity` prop
- Applied during pixel rendering phase
- Performance: O(pixels × 8 neighbors)

### 3. Screen Curvature

Subtle barrel distortion replicating CRT glass curvature.

**Implementation:**
- CSS `perspective` transform
- Minimal performance impact
- Controlled by `curvature` prop

### 4. Vignette

Darkening at screen edges.

**Implementation:**
- Radial gradient overlay
- Rendered once per frame
- Fixed opacity at 0.3

## Performance Optimization

### Frame Rate Management

- **Target:** 60 FPS
- **Method:** `requestAnimationFrame()` loop
- **Sync:** Updates tied to SimulatorProvider refresh rate

### Memory Efficiency

```typescript
// Efficient memory read (single operation)
const displayMemory = getMemoryRange(DISPLAY_START, DISPLAY_SIZE)

// Reused ImageData buffer
const imageData = ctx.createImageData(width * scale, height * scale)
```

### Rendering Strategies

| Strategy | Used | Reason |
|----------|------|--------|
| Double Buffering | ❌ | Not needed with Canvas 2D |
| OffscreenCanvas | ❌ | Future enhancement for Web Workers |
| ImageData Direct Write | ✅ | Fastest pixel manipulation |
| Layer Compositing | ✅ | Separates effects from base render |

## Integration with Simulator

### Data Flow

```
Simulator Memory Bus
    ↓
SimulatorProvider (React Context)
    ↓
getMemoryRange(0xFF00, 256)
    ↓
CRTDisplay Component
    ↓
Canvas Rendering
```

### State Synchronization

The display reads memory on every animation frame but only re-renders if:
1. Memory in the display region has changed
2. The canvas is visible (automatic browser optimization)

## Example Programs

### Drawing a Pixel

```asm
; Set pixel at position 0
LD A, 0b10000000   ; MSB = leftmost pixel
ST 0xFF00, A       ; Write to display memory
HALT
```

### Drawing a Line

```asm
; Draw horizontal line (first 8 pixels)
LD A, 0xFF         ; All bits set
ST 0xFF00, A
HALT
```

### Pattern Animation

```asm
start:
    LD A, 0b10101010   ; Checkerboard pattern
    ST 0xFF00, A
    
loop:
    ; Rotate pattern
    SHL A
    ST 0xFF00, A
    JMP loop
```

## Known Limitations

1. **Display Memory Size**
   - Only 256 bytes mapped (2,048 pixels)
   - Full 320×240 would require 9,600 bytes
   - **Future:** Extend I/O region or use paging

2. **Color Depth**
   - Monochrome only (1 bit per pixel)
   - **Future:** Support indexed color modes

3. **Refresh Rate**
   - Tied to main loop (60 FPS max)
   - **Future:** Implement vsync control

4. **Performance**
   - Glow effect is O(n²) complexity
   - **Future:** Pre-compute glow patterns or use GPU shaders

## Browser Compatibility

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| Canvas 2D | ✅ | ✅ | ✅ | ✅ |
| ImageData | ✅ | ✅ | ✅ | ✅ |
| requestAnimationFrame | ✅ | ✅ | ✅ | ✅ |
| CSS perspective | ✅ | ✅ | ✅ | ✅ |
| Pixel-perfect scaling | ⚠️ | ✅ | ⚠️ | ⚠️ |

**Note:** Use `image-rendering: pixelated` for crisp pixel scaling.

## Future Enhancements

### Phase 1
- [ ] Extend display memory to 2KB (16,384 pixels)
- [ ] Add color palette support (4-color mode)
- [ ] Implement sprite layer

### Phase 2
- [ ] Hardware-accelerated shaders (WebGL)
- [ ] CRT shader effects (bloom, chromatic aberration)
- [ ] Screenshot/recording capabilities

### Phase 3
- [ ] Multiple display modes (text, graphics, mixed)
- [ ] Scrolling and viewport control
- [ ] Layer compositing for parallax

## References

- [HTML Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [ImageData Interface](https://developer.mozilla.org/en-US/docs/Web/API/ImageData)
- [Memory-Mapped I/O](https://en.wikipedia.org/wiki/Memory-mapped_I/O)
- [CRT Simulation Techniques](https://www.shadertoy.com/view/XsjSzR)

---

**Last Updated:** October 16, 2025  
**Version:** 1.0.0  
**Author:** CoderColossusussy Development Team
