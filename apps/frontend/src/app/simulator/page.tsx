'use client'

/**
 * Simulator Page - Main Interactive Interface
 * 
 * Combines all components into a cohesive retro programming environment
 */

import { SimulatorProvider } from '@/contexts/SimulatorProvider'
import { CRTDisplay } from '@/components/crt/CRTDisplay'
import { RegisterView } from '@/components/debug/RegisterView'
import { MemoryView } from '@/components/debug/MemoryView'
import { StackView } from '@/components/debug/StackView'
import { ControlPanel } from '@/components/controls/ControlPanel'

export default function SimulatorPage() {
  return (
    <SimulatorProvider refreshRate={60}>
      <div className="min-h-screen bg-gradient-to-br from-crt-black via-gray-900 to-crt-black p-4">
        {/* Header */}
        <div className="max-w-[1920px] mx-auto mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-retro-green font-mono mb-1 animate-flicker">
                CoderColossusussy
              </h1>
              <p className="text-retro-amber text-sm font-mono">
                8-Bit Computer Simulator v1.0
              </p>
            </div>
            <div className="text-right">
              <div className="text-gray-400 text-xs font-mono">
                Session: {new Date().toLocaleTimeString()}
              </div>
              <div className="text-gray-500 text-xs font-mono">
                Local Mode
              </div>
            </div>
          </div>
        </div>

        {/* Main Layout */}
        <div className="max-w-[1920px] mx-auto grid grid-cols-12 gap-4">
          {/* Left Column: CRT Display + Control Panel */}
          <div className="col-span-12 lg:col-span-7 space-y-4">
            <CRTDisplay 
              width={320}
              height={240}
              scale={2}
              scanlineIntensity={0.15}
              glowIntensity={0.25}
              curvature={0.01}
              phosphorColor="#00FF00"
            />
            
            <ControlPanel />
          </div>

          {/* Right Column: Debug Panels */}
          <div className="col-span-12 lg:col-span-5 space-y-4">
            <RegisterView />
            
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <StackView />
              <MemoryView bytesPerRow={16} rowsToShow={12} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-[1920px] mx-auto mt-6">
          <div className="border-t border-retro-green/20 pt-4 flex justify-between text-xs text-gray-600 font-mono">
            <div>
              <a href="/" className="text-retro-green hover:text-retro-amber transition-colors">
                ← Back to Home
              </a>
            </div>
            <div className="flex gap-4">
              <a href="/docs/cpu-architecture" className="hover:text-retro-green transition-colors">
                CPU Docs
              </a>
              <a href="/docs/assembly-language" className="hover:text-retro-green transition-colors">
                Assembly Guide
              </a>
              <a href="/docs/api" className="hover:text-retro-green transition-colors">
                API Reference
              </a>
            </div>
          </div>
        </div>

        {/* CRT Scanline Effect Overlay */}
        <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-transparent via-[#00ff0008] to-transparent animate-scanline opacity-20" />
      </div>
    </SimulatorProvider>
  )
}
