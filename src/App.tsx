/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Sparkles, RefreshCw, MousePointer2, Info } from 'lucide-react';

// --- Constants & Types ---

const HEART_POINTS_COUNT = 2000;
const BURST_FORCE = 12;
const RETURN_FORCE = 0.04;
const FRICTION = 0.96;
const ROTATION_SPEED = 0.005;
const TEXT_ORBIT_RADIUS = 100;
const DAVID_GRAVITY = 0.2;
const DAVID_SPRING = 0.05;
const DAVID_FRICTION = 0.9;

interface Point3D {
  x: number;
  y: number;
  z: number;
}

class David {
  x: number = 0;
  y: number = 0;
  z: number = 0;
  vx: number = 0;
  vy: number = 0;
  vz: number = 0;
  rotation: number = 0;
  
  constructor(x: number, y: number, z: number) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  update(centerX: number, centerY: number, scale: number, mouseX: number | null, mouseY: number | null) {
    // Target position: Mouse or Center
    const tx = mouseX !== null ? mouseX : centerX;
    const ty = mouseY !== null ? mouseY : centerY;
    const tz = 0;

    // Physics: Spring towards target
    const dx = tx - this.x;
    const dy = ty - this.y;
    const dz = tz - this.z;

    this.vx += dx * DAVID_SPRING;
    this.vy += dy * DAVID_SPRING;
    this.vz += dz * DAVID_SPRING;

    // Gravity
    this.vy += DAVID_GRAVITY * scale;

    // Friction
    this.vx *= DAVID_FRICTION;
    this.vy *= DAVID_FRICTION;
    this.vz *= DAVID_FRICTION;

    this.x += this.vx;
    this.y += this.vy;
    this.z += this.vz;

    // Rotation based on velocity
    this.rotation = this.vx * 0.05;
  }

  draw(ctx: CanvasRenderingContext2D, scale: number) {
    const perspective = 800;
    const pScale = perspective / (perspective - this.z);
    const s = scale * pScale * 0.8;
    
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    
    // Depth-based styling
    const opacity = Math.max(0.4, (this.z + 200) / 400 + 0.5);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3 * pScale;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'rgba(0, 150, 255, 0.8)';

    // Draw David (Stylized Stick Figure)
    // Head
    ctx.beginPath();
    ctx.arc(0, -s * 1.5, s * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    // Body
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(0, s);
    ctx.stroke();

    // Arms
    const armWiggle = Math.sin(Date.now() * 0.01) * 0.2;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(-s * 0.8, s * (0.2 + armWiggle));
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.8, s * (0.2 - armWiggle));
    ctx.stroke();

    // Legs
    const legWiggle = Math.cos(Date.now() * 0.01) * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, s);
    ctx.lineTo(-s * 0.5, s * (2 + legWiggle));
    ctx.moveTo(0, s);
    ctx.lineTo(s * 0.5, s * (2 - legWiggle));
    ctx.stroke();

    // Name Tag
    ctx.font = `bold ${14 * pScale}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00d4ff';
    ctx.fillText("DAVID", 0, -s * 2.5);

    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

class Particle {
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  baseSize: number;
  color: string;
  opacity: number;

  constructor(x: number, y: number, z: number, targetX: number, targetY: number, targetZ: number, color: string) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.targetX = targetX;
    this.targetY = targetY;
    this.targetZ = targetZ;
    this.vx = (Math.random() - 0.5) * 2;
    this.vy = (Math.random() - 0.5) * 2;
    this.vz = (Math.random() - 0.5) * 2;
    this.baseSize = Math.random() * 1.5 + 1;
    this.size = this.baseSize;
    this.color = color;
    this.opacity = Math.random() * 0.5 + 0.5;
  }

  update(mouseX: number | null, mouseY: number | null, rotation: { x: number; y: number }, centerX: number, centerY: number) {
    // 3D Rotation of target points
    const cosY = Math.cos(rotation.y);
    const sinY = Math.sin(rotation.y);
    const cosX = Math.cos(rotation.x);
    const sinX = Math.sin(rotation.x);

    // Rotate target coordinates
    let tx = this.targetX;
    let ty = this.targetY;
    let tz = this.targetZ;

    // Y-axis rotation
    const x1 = tx * cosY - tz * sinY;
    const z1 = tx * sinY + tz * cosY;
    
    // X-axis rotation
    const y2 = ty * cosX - z1 * sinX;
    const z2 = ty * sinX + z1 * cosX;

    const finalTargetX = centerX + x1;
    const finalTargetY = centerY + y2;
    const finalTargetZ = z2;

    // Return to target position
    const dx = finalTargetX - this.x;
    const dy = finalTargetY - this.y;
    const dz = finalTargetZ - this.z;
    
    this.vx += dx * RETURN_FORCE;
    this.vy += dy * RETURN_FORCE;
    this.vz += dz * RETURN_FORCE;

    // Mouse interaction (projected to 2D for interaction)
    if (mouseX !== null && mouseY !== null) {
      const mdx = this.x - mouseX;
      const mdy = this.y - mouseY;
      const dist = Math.sqrt(mdx * mdx + mdy * mdy);
      if (dist < 120) {
        const force = (120 - dist) / 120;
        this.vx += (mdx / dist) * force * 3;
        this.vy += (mdy / dist) * force * 3;
      }
    }

    this.vx *= FRICTION;
    this.vy *= FRICTION;
    this.vz *= FRICTION;

    this.x += this.vx;
    this.y += this.vy;
    this.z += this.vz;

    // Perspective scaling
    const perspective = 800;
    const scale = perspective / (perspective - this.z);
    this.size = this.baseSize * scale;
  }

  burst() {
    const angle1 = Math.random() * Math.PI * 2;
    const angle2 = Math.random() * Math.PI * 2;
    const force = Math.random() * BURST_FORCE;
    this.vx += Math.cos(angle1) * Math.sin(angle2) * force;
    this.vy += Math.sin(angle1) * Math.sin(angle2) * force;
    this.vz += Math.cos(angle2) * force;
  }

  draw(ctx: CanvasRenderingContext2D) {
    // Depth-based opacity and color brightness
    const brightness = Math.max(0.3, (this.z + 200) / 400 + 0.5);
    ctx.beginPath();
    ctx.arc(this.x, this.y, Math.max(0.1, this.size), 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = Math.min(1, this.opacity * brightness);
    ctx.fill();
  }
}

// --- Main Component ---

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const davidRef = useRef<David | null>(null);
  const rotationRef = useRef({ x: 0, y: 0 });
  const [isBursting, setIsBursting] = useState(false);
  const [colorTheme, setColorTheme] = useState<'pink' | 'red' | 'purple' | 'gold'>('pink');
  const [showInfo, setShowInfo] = useState(false);
  const mousePos = useRef<{ x: number; y: number } | null>(null);

  const getHeartPoint3D = (t: number, p: number, scale: number): Point3D => {
    // 3D Parametric Heart
    // t: [0, PI], p: [0, 2*PI]
    const x = 16 * Math.pow(Math.sin(t), 3) * Math.cos(p);
    const z = 16 * Math.pow(Math.sin(t), 3) * Math.sin(p);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    
    // Add some "shell" thickness variation
    const thickness = (Math.random() * 0.1); // Concentrated on surface
    return { 
      x: x * scale * (1 + thickness), 
      y: y * scale * (1 + thickness), 
      z: z * scale * (1 + thickness) 
    };
  };

  const initParticles = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const scale = Math.min(width, height) / 45;

    const colors = {
      pink: ['#ffb7c5', '#ff69b4', '#ff1493', '#ff8da1'],
      red: ['#ff0000', '#dc143c', '#b22222', '#ff4500'],
      purple: ['#e0b0ff', '#9370db', '#8a2be2', '#4b0082'],
      gold: ['#ffd700', '#daa520', '#ff8c00', '#f4a460'],
    };

    const currentColors = colors[colorTheme];
    const newParticles: Particle[] = [];

    for (let i = 0; i < HEART_POINTS_COUNT; i++) {
      // Use spherical distribution for better surface coverage
      const t = Math.acos(1 - 2 * Math.random()); // Latitude
      const p = Math.random() * Math.PI * 2; // Longitude
      
      const point = getHeartPoint3D(t, p, scale);
      const color = currentColors[Math.floor(Math.random() * currentColors.length)];
      
      const startX = Math.random() * width;
      const startY = Math.random() * height;
      const startZ = (Math.random() - 0.5) * 500;
      
      newParticles.push(new Particle(
        startX, 
        startY, 
        startZ,
        point.x, 
        point.y, 
        point.z,
        color
      ));
    }

    particlesRef.current = newParticles;

    // Initialize David
    davidRef.current = new David(width / 2, height / 2, 0);
  }, [colorTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initParticles();
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Update rotation
      rotationRef.current.y += ROTATION_SPEED;
      
      // Background glow
      const gradient = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) / 2
      );
      gradient.addColorStop(0, '#0f0514');
      gradient.addColorStop(1, '#000000');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const scale = Math.min(canvas.width, canvas.height) / 45;

      // Update David
      if (davidRef.current) {
        davidRef.current.update(
          centerX, 
          centerY, 
          scale, 
          mousePos.current?.x ?? null, 
          mousePos.current?.y ?? null
        );
      }

      // Combine and sort by Z for correct depth rendering
      const allRenderables: (Particle | David)[] = [
        ...particlesRef.current,
      ];
      if (davidRef.current) allRenderables.push(davidRef.current);
      
      allRenderables.sort((a, b) => a.z - b.z);

      allRenderables.forEach(obj => {
        if (obj instanceof Particle) {
          obj.update(
            mousePos.current?.x ?? null, 
            mousePos.current?.y ?? null, 
            rotationRef.current,
            centerX,
            centerY
          );
          obj.draw(ctx);
        } else if (obj instanceof David) {
          obj.draw(ctx, scale);
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [initParticles]);

  const triggerBurst = () => {
    setIsBursting(true);
    particlesRef.current.forEach(p => p.burst());
    setTimeout(() => setIsBursting(false), 1000);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    mousePos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseLeave = () => {
    mousePos.current = null;
  };

  return (
    <div 
      className="relative w-full h-screen overflow-hidden bg-black font-sans selection:bg-pink-500/30"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block cursor-none"
      />

      {/* Custom Cursor */}
      <motion.div
        className="fixed top-0 left-0 w-8 h-8 pointer-events-none z-50 mix-blend-screen"
        animate={{
          x: mousePos.current?.x ? mousePos.current.x - 16 : -100,
          y: mousePos.current?.y ? mousePos.current.y - 16 : -100,
        }}
        transition={{ type: 'spring', damping: 20, stiffness: 250, mass: 0.5 }}
      >
        <div className="w-full h-full rounded-full bg-white/20 blur-sm border border-white/40" />
      </motion.div>

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 md:p-12">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-start"
        >
          <div>
            <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tighter flex items-center gap-4">
              <Heart className="w-10 h-10 md:w-14 md:h-14 text-pink-500 fill-pink-500/20 animate-pulse" />
              Particle Heart
            </h1>
            <p className="text-white/40 mt-2 font-mono text-sm uppercase tracking-widest">
              Interactive Generative Art
            </p>
          </div>
          
          <button 
            onClick={() => setShowInfo(!showInfo)}
            className="pointer-events-auto p-3 rounded-full bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
          >
            <Info className="w-6 h-6" />
          </button>
        </motion.div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row justify-between items-end gap-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col gap-4 pointer-events-auto"
          >
            <div className="flex gap-2 p-1 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md">
              {(['pink', 'red', 'purple', 'gold'] as const).map((theme) => (
                <button
                  key={theme}
                  onClick={() => setColorTheme(theme)}
                  className={`w-10 h-10 rounded-xl transition-all ${
                    colorTheme === theme 
                      ? 'scale-110 ring-2 ring-white shadow-lg' 
                      : 'opacity-50 hover:opacity-100'
                  }`}
                  style={{ 
                    backgroundColor: 
                      theme === 'pink' ? '#ff69b4' : 
                      theme === 'red' ? '#ff0000' : 
                      theme === 'purple' ? '#9370db' : '#ffd700' 
                  }}
                />
              ))}
            </div>
            <p className="text-white/30 text-[10px] uppercase tracking-widest ml-1">Select Palette</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-4 pointer-events-auto"
          >
            <button
              onClick={triggerBurst}
              disabled={isBursting}
              className="group relative px-8 py-4 bg-white text-black font-bold rounded-2xl overflow-hidden transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="relative z-10 flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                BURST HEART
              </div>
              <motion.div 
                className="absolute inset-0 bg-pink-500"
                initial={{ x: '-100%' }}
                whileHover={{ x: '0%' }}
                transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              />
            </button>

            <button
              onClick={initParticles}
              className="p-4 bg-white/5 border border-white/10 text-white rounded-2xl hover:bg-white/10 transition-all active:rotate-180 duration-500"
            >
              <RefreshCw className="w-6 h-6" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* Info Modal */}
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl pointer-events-auto"
            onClick={() => setShowInfo(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="max-w-md w-full bg-white/5 border border-white/10 p-8 rounded-[32px] space-y-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 text-pink-500">
                <div className="p-3 bg-pink-500/10 rounded-2xl">
                  <MousePointer2 className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold text-white">Interactions</h2>
              </div>
              
              <ul className="space-y-4 text-white/60">
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                  <p><span className="text-white font-medium">Hover</span> to influence the particles with your cursor.</p>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                  <p><span className="text-white font-medium">Burst</span> to scatter the heart across the screen.</p>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 shrink-0" />
                  <p><span className="text-white font-medium">Palette</span> to change the emotional tone of the heart.</p>
                </li>
              </ul>

              <button
                onClick={() => setShowInfo(false)}
                className="w-full py-4 bg-white text-black font-bold rounded-2xl hover:bg-pink-500 hover:text-white transition-all"
              >
                GOT IT
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=JetBrains+Mono&display=swap');
        
        body {
          margin: 0;
          background: black;
          font-family: 'Inter', sans-serif;
        }

        canvas {
          touch-action: none;
        }
      `}} />
    </div>
  );
}
