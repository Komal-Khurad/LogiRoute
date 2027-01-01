import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Fuel, Navigation, PackageCheck, Sparkles } from 'lucide-react';

// The van starts just in front of the warehouse and stops at the customer's
// drop-off point, offset from the building so it never drives into it.
const START_X = 205;
const START_Y = 220;
const VAN_END_X = 300;
const VAN_END_Y = 143;
// Keep the drop ring clearly visible on the ground in front of the customer house.
const DROP_X = 355;
const DROP_Y = 132;
const CYCLE_DURATION = 6.4;

// All finite delivery animations share this exact repeat schedule.
// Framer Motion restarts the keyframes itself; no React timer/remount is needed.
const cycleTransition = {
  duration: CYCLE_DURATION,
  repeat: Infinity,
  repeatDelay: 0,
  repeatType: 'loop' as const,
  ease: 'easeInOut' as const,
};

export const AuthDeliveryScene: React.FC = () => {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 7, y: nx * 7 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      role="img"
      aria-label="Animated delivery scene showing a van travelling from the warehouse to the customer, dropping a parcel, and confirming delivery."
      style={{ perspective: '1100px', minHeight: '300px', width: '100%' }}
      className="relative mx-auto my-2 flex h-[300px] w-full max-w-[540px] items-center justify-center select-none lg:h-[325px]"
    >
      {/* Floating telemetry */}
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ backgroundColor: 'rgba(255,255,255,0.96)', color: '#022C22' }}
        className="absolute top-1 left-1 z-20 flex items-center gap-2 rounded-full border border-emerald-400/30 px-3.5 py-1.5 text-xs font-bold shadow-lg"
      >
        <Fuel className="h-3.5 w-3.5 text-orange-500" />
        <span>Route Optimized · -24% Fuel</span>
      </motion.div>

      <motion.div
        animate={{ y: [0, 5, 0] }}
        transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        style={{ backgroundColor: 'rgba(255,255,255,0.96)', color: '#022C22' }}
        className="absolute top-6 right-1 z-20 flex items-center gap-1.5 rounded-full border border-emerald-400/30 px-3.5 py-1.5 text-xs font-bold shadow-lg"
      >
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        <span>Live OTP Verified</span>
      </motion.div>

      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
        style={{ backgroundColor: 'rgba(255,251,235,0.96)', color: '#451A03' }}
        className="absolute bottom-1 left-4 z-20 flex items-center gap-1.5 rounded-full border border-amber-300/40 px-3.5 py-1.5 text-xs font-bold shadow-lg"
      >
        <Navigation className="h-3.5 w-3.5 text-orange-600" />
        <span>2dsphere Geofence</span>
      </motion.div>

      {/* Interactive isometric stage */}
      <motion.div
        animate={{ rotateX: tilt.x, rotateY: tilt.y }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d' }}
        className="flex h-full w-full items-center justify-center"
      >
        <svg
          viewBox="0 0 560 330"
          role="presentation"
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          className="drop-shadow-2xl"
        >
          <defs>
            <linearGradient id="isoDeckGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#065F46" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id="parcelTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
            <radialGradient id="headlightCone" cx="0%" cy="50%" r="100%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </radialGradient>
            <filter id="deliveryGlow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* All delivery elements share one restart boundary. */}
          <g>
          {/* Raised isometric platform */}
          <polygon points="60,165 280,275 280,291 60,181" fill="#022C22" />
          <polygon points="500,165 280,275 280,291 500,181" fill="#064E3B" />
          <polygon
            points="280,55 500,165 280,275 60,165"
            fill="url(#isoDeckGrad)"
            stroke="#34D399"
            strokeWidth="2"
          />

          {/* Subtle platform grid */}
          <g stroke="#10B981" strokeOpacity="0.28" strokeWidth="1">
            <line x1="115" y1="137.5" x2="335" y2="247.5" />
            <line x1="170" y1="110" x2="390" y2="220" />
            <line x1="225" y1="82.5" x2="445" y2="192.5" />
            <line x1="445" y1="137.5" x2="225" y2="247.5" />
            <line x1="390" y1="110" x2="170" y2="220" />
            <line x1="335" y1="82.5" x2="115" y2="192.5" />
          </g>

          {/* Warehouse hub */}
          <g transform="translate(145, 212)">
            <ellipse cx="0" cy="14" rx="34" ry="16" fill="#022C22" opacity="0.45" />
            <polygon points="-28,0 0,14 0,-18 -28,-32" fill="#E7E5E4" />
            <polygon points="0,14 28,0 28,-32 0,-18" fill="#FFFFFF" />
            <polygon points="7,10 21,3 21,-13 7,-6" fill="#F97316" />
            <polygon points="-28,-32 0,-46 28,-32 0,-18" fill="#F59E0B" />
            <polygon points="-18,-32 0,-41 18,-32 0,-23" fill="#FBBF24" />
            <text x="0" y="32" textAnchor="middle" fill="#ECFDF5" fontSize="9.5" fontWeight="800" letterSpacing="1">
              WAREHOUSE HUB
            </text>
          </g>

          {/* Customer destination */}
          <g transform="translate(395, 88)">
            <ellipse cx="0" cy="13" rx="30" ry="14" fill="#022C22" opacity="0.45" />
            <polygon points="-24,0 0,12 0,-16 -24,-28" fill="#F5F5F4" />
            <polygon points="-16,4 -8,8 -8,-6 -16,-10" fill="#059669" />
            <polygon points="0,12 24,0 24,-28 0,-16" fill="#FFFFFF" />
            <polygon points="-26,-28 0,-41 26,-28 0,-15" fill="#F97316" />
            <polygon points="-16,-28 0,-36 16,-28 0,-20" fill="#FB923C" />
            <text x="0" y="29" textAnchor="middle" fill="#ECFDF5" fontSize="9.5" fontWeight="800" letterSpacing="1">
              CUSTOMER
            </text>
          </g>

          {/* Drop-off ring: intensifies as the van arrives */}
          <g transform={`translate(${DROP_X}, ${DROP_Y})`}>
            <motion.ellipse
              cx="0"
              cy="0"
              rx="22"
              ry="11"
              fill="#F97316"
              fillOpacity="0.18"
              stroke="#FDBA74"
              strokeWidth="2"
              animate={{
                scale: [0.9, 1.12, 0.9],
                opacity: [0.45, 1, 0.45],
                stroke: ['#F97316', '#FDE68A', '#F97316'],
              }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.ellipse
              cx="0"
              cy="0"
              rx="10"
              ry="5"
              fill="#F97316"
              animate={{ scale: [0.9, 1.2, 0.9], opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <circle cx="0" cy="0" r="2.5" fill="#FFFFFF" />
          </g>

          {/* Native SVG SMIL drives the van position reliably inside the SVG.
              Spawns smoothly at warehouse (0 -> 0.08), drives to customer (0.08 -> 0.60),
              parks during delivery & celebration (0.60 -> 0.90), and cleanly shrinks/vanishes
              in place at the customer curb (0.90 -> 0.97) before restarting at 1.0. */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values={`${START_X} ${START_Y}; ${START_X} ${START_Y}; ${VAN_END_X} ${VAN_END_Y}; ${VAN_END_X} ${VAN_END_Y}; ${VAN_END_X} ${VAN_END_Y}`}
              keyTimes="0;0.10;0.60;0.92;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="spline"
              keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0 0 1 1; 0 0 1 1"
              repeatCount="indefinite"
            />
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="0;1;1;1;0"
              keyTimes="0;0.08;0.60;0.90;0.97"
              dur={`${CYCLE_DURATION}s`}
              calcMode="spline"
              keySplines="0.42 0 0.58 1; 0 0 1 1; 0 0 1 1; 0.42 0 0.58 1"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0;1;1;1;0"
              keyTimes="0;0.08;0.60;0.90;0.97"
              dur={`${CYCLE_DURATION}s`}
              calcMode="linear"
              repeatCount="indefinite"
            />
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 -1.2; 0 0"
                dur="0.32s"
                repeatCount="indefinite"
              />
              <ellipse cx="0" cy="13" rx="34" ry="15" fill="#022C22" opacity="0.45" />
              <polygon points="-30,2 -6,14 -6,-11 -30,-23" fill="#E7E5E4" />
              <polygon points="-6,14 14,4 14,-21 -6,-11" fill="#F5F5F4" />
              <polygon points="-6,6 14,-4 14,-9 -6,1" fill="#F97316" />
              <polygon points="-30,-23 -10,-33 14,-21 -6,-11" fill="#FFFFFF" />
              <circle cx="-25" cy="1" r="2.2" fill="#EF4444" />
              <circle cx="-11" cy="8" r="2.2" fill="#EF4444" />
              <polygon points="14,4 30,-4 30,-18 14,-10" fill="#EA580C" />
              <polygon points="14,-10 28,-17 22,-25 8,-18" fill="#1E293B" />
              <polygon points="16,-12 23,-15.5 20,-20 13,-16.5" fill="#BAE6FD" opacity="0.5" />
              <polygon points="8,-18 22,-25 14,-29 0,-22" fill="#F97316" />
              <polygon points="24,-7 35,-12.5 28,-17 17,-11.5" fill="#FB923C" />
              <circle cx="32" cy="-9" r="2.6" fill="#FEF08A" />
              <circle cx="25" cy="-5.5" r="2.6" fill="#FEF08A" />
              <polygon points="32,-9 56,-21 48,-26 25,-5.5" fill="url(#headlightCone)" />
              <g transform="translate(-16, 10)">
                <ellipse cx="0" cy="0" rx="5.5" ry="7" fill="#18181B" />
                <g>
                  <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.7s" repeatCount="indefinite" />
                  <circle cx="0" cy="0" r="2.8" fill="#D6D3D1" />
                  <line x1="-2.5" y1="0" x2="2.5" y2="0" stroke="#57534E" strokeWidth="1" />
                </g>
              </g>
              <g transform="translate(18, -7)">
                <ellipse cx="0" cy="0" rx="5.5" ry="7" fill="#18181B" />
                <g>
                  <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.7s" repeatCount="indefinite" />
                  <circle cx="0" cy="0" r="2.8" fill="#D6D3D1" />
                  <line x1="-2.5" y1="0" x2="2.5" y2="0" stroke="#57534E" strokeWidth="1" />
                </g>
              </g>
            </g>
          </g>

          {/* 3D Kraft Parcel Box (0.62 -> 0.88): Pops upward out of drop-off ring */}
          <g opacity="0">
            <animateTransform
              attributeName="transform"
              type="translate"
              values={`${DROP_X} ${DROP_Y}; ${DROP_X} ${DROP_Y}; ${DROP_X} ${DROP_Y - 32}; ${DROP_X} ${DROP_Y}; ${DROP_X} ${DROP_Y}; ${DROP_X} ${DROP_Y}`}
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="spline"
              keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0 0 1 1; 0 0 1 1"
              repeatCount="indefinite"
            />
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="0;0;1.15;1;0;0"
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="spline"
              keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0 0 1 1; 0 0 1 1"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0;0;1;1;0;0"
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="linear"
              repeatCount="indefinite"
            />
            <g>
              <ellipse cx="0" cy="8" rx="13" ry="5" fill="#022C22" opacity="0.3" />
              <polygon points="-11,-12 0,-18 11,-12 0,-6" fill="url(#parcelTop)" />
              <polygon points="-11,-12 0,-6 0,6 -11,0" fill="#D97706" />
              <polygon points="11,-12 0,-6 0,6 11,0" fill="#B45309" />
              <path d="M-2 -17 L-2 -7 L2 -5 L2 -16" fill="#FDE68A" opacity="0.9" />
            </g>
          </g>

          {/* Celebration Sparkles & ✓ DELIVERED Pill (0.68 -> 0.90): Burst outward and pop up above the parcel */}
          <g opacity="0">
            <animateTransform
              attributeName="transform"
              type="translate"
              values={`${DROP_X} ${DROP_Y - 58}; ${DROP_X} ${DROP_Y - 58}; ${DROP_X} ${DROP_Y - 58}; ${DROP_X} ${DROP_Y - 58}; ${DROP_X} ${DROP_Y - 58}; ${DROP_X} ${DROP_Y - 58}`}
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="linear"
              repeatCount="indefinite"
            />
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="0;0;1;1;0;0"
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="spline"
              keySplines="0.42 0 0.58 1; 0.42 0 0.58 1; 0.42 0 0.58 1; 0 0 1 1; 0 0 1 1"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              values="0;0;1;1;0;0"
              keyTimes="0;0.62;0.68;0.84;0.90;1"
              dur={`${CYCLE_DURATION}s`}
              calcMode="linear"
              repeatCount="indefinite"
            />
            <g>
              {/* Celebration sparkles */}
              <g transform="translate(0, 15)">
                {[
                  { x: -34, y: -13, color: '#FBBF24' },
                  { x: 34, y: -12, color: '#34D399' },
                  { x: -27, y: 15, color: '#FB923C' },
                  { x: 28, y: 16, color: '#A7F3D0' },
                  { x: 0, y: -25, color: '#FDE68A' },
                  { x: 0, y: 23, color: '#FDBA74' },
                ].map((spark, index) => (
                  <motion.circle
                    key={index}
                    cx={spark.x}
                    cy={spark.y}
                    r="3"
                    fill={spark.color}
                    animate={{ y: [0, index % 2 === 0 ? -5 : 5, 0], scale: [0.7, 1.25, 0.7] }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut', delay: index * 0.08 }}
                  />
                ))}
              </g>

              {/* ✓ DELIVERED Badge Pill */}
              <g transform="translate(0, -3)">
                <rect
                  x="-51"
                  y="-13"
                  width="102"
                  height="26"
                  rx="13"
                  fill="#064E3B"
                  stroke="#6EE7B7"
                  strokeWidth="1.5"
                  filter="url(#deliveryGlow)"
                />
                <circle cx="-37" cy="0" r="7" fill="#10B981" />
                <path d="M-40 0 L-37 3 L-33 -3" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                <text
                  x="5"
                  y="3.5"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="10"
                  fontWeight="900"
                  letterSpacing="0.65"
                >
                  ✓ DELIVERED
                </text>
              </g>
            </g>
          </g>
          </g>

        </svg>
      </motion.div>

      {/* Accessible visual cue outside the SVG */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, y: 8, scale: 0.85 }}
        animate={{ opacity: [0, 0, 1, 1, 0], y: [8, 8, 0, 0, 8], scale: [0.85, 0.85, 1.04, 1, 0.85] }}
        transition={{ ...cycleTransition, times: [0, 0.8, 0.88, 0.94, 1], ease: 'backOut' }}
        className="pointer-events-none absolute bottom-8 right-2 z-20 flex items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-950/95 px-3 py-1.5 text-[10px] font-extrabold tracking-wider text-emerald-50 shadow-[0_0_22px_rgba(16,185,129,0.35)]"
      >
        <PackageCheck className="h-3.5 w-3.5 text-emerald-300" />
        <span>DELIVERY COMPLETE</span>
        <Sparkles className="h-3 w-3 text-amber-300" />
      </motion.div>
    </div>
  );
};

export default AuthDeliveryScene;
