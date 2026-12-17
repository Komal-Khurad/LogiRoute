import { motion } from 'framer-motion';

export function LogiRouteLogo() {
  return (
    <svg
      className="brand-logo"
      viewBox="0 0 230 58"
      role="img"
      aria-label="LogiRoute"
    >
      <path
        d="M29 4c-12.1 0-22 9.6-22 21.5C7 41 29 54 29 54s22-13 22-28.5C51 13.6 41.1 4 29 4Z"
        fill="#064E3B"
      />
      <path
        d="M29 14a10 10 0 0 0-10 10c0 3.8 2.1 7.1 5.2 8.8v6.8h9.6v-6.8A10 10 0 0 0 29 14Z"
        fill="#FAF8F5"
      />
      <circle cx="29" cy="24" r="3.1" fill="#F97316" />
      <path
        d="M29 40.5c5.8 0 10.5 2 10.5 4.5S34.8 49.5 29 49.5 18.5 47.5 18.5 45"
        fill="none"
        stroke="#F59E0B"
        strokeLinecap="round"
        strokeWidth="2"
      />
      <text
        x="62"
        y="38"
        fill="#064E3B"
        fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize="27"
        fontWeight="750"
        letterSpacing="-1.4"
      >
        LogiRoute
      </text>
      <circle cx="207" cy="34" r="3" fill="#F97316" />
    </svg>
  );
}

export function IsometricRouteGraphic() {
  return (
    <motion.div
      className="isometric-graphic"
      animate={{ y: [0, -7, 0] }}
      transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 360 245" fill="none">
        <defs>
          <linearGradient id="warehouse-roof" x1="120" y1="39" x2="263" y2="104">
            <stop stopColor="#10B981" />
            <stop offset="1" stopColor="#047857" />
          </linearGradient>
          <linearGradient id="warehouse-side" x1="227" y1="103" x2="281" y2="184">
            <stop stopColor="#E4D9C9" />
            <stop offset="1" stopColor="#C9BCA8" />
          </linearGradient>
          <linearGradient id="warehouse-front" x1="91" y1="100" x2="165" y2="194">
            <stop stopColor="#F4EBDD" />
            <stop offset="1" stopColor="#E4D7C5" />
          </linearGradient>
          <filter id="warehouse-shadow" x="30" y="24" width="302" height="213">
            <feGaussianBlur stdDeviation="10" />
          </filter>
        </defs>
        <ellipse
          cx="181"
          cy="202"
          rx="126"
          ry="21"
          fill="#064E3B"
          opacity=".14"
          filter="url(#warehouse-shadow)"
        />
        <path d="m75 102 104-60 111 62-104 61L75 102Z" fill="url(#warehouse-roof)" />
        <path d="M75 102v73l111 61v-71L75 102Z" fill="url(#warehouse-front)" />
        <path d="m186 165 104-61v72l-104 60v-71Z" fill="url(#warehouse-side)" />
        <path d="m101 87 79-46 84 47-79 47-84-48Z" fill="#F4EBDD" />
        <path d="m108 85 71-41 70 40-72 42-69-41Z" fill="#064E3B" opacity=".92" />
        <path d="m186 165 104-61v15l-104 61v-15Z" fill="#B5A791" opacity=".55" />
        <path d="M75 102v14l111 62v-13L75 102Z" fill="#D6C8B5" />
        <path d="m121 130 34 19v41l-34-19v-41Z" fill="#8D7055" />
        <path d="m160 152 15 9v43l-15-9v-43Z" fill="#FAF8F5" />
        <path d="m198 136 17-10v36l-17 10v-36Z" fill="#FAF8F5" opacity=".78" />
        <path d="m224 121 17-10v36l-17 10v-36Z" fill="#FAF8F5" opacity=".78" />
        <path
          d="M49 185c22-21 45-22 63-8 18 14 29 16 48 4 18-11 38-25 56-9"
          stroke="#F97316"
          strokeDasharray="5 7"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <circle cx="49" cy="185" r="8" fill="#F97316" />
        <circle cx="216" cy="172" r="10" fill="#FAF8F5" stroke="#F97316" strokeWidth="4" />
        <circle cx="216" cy="172" r="3" fill="#F97316" />
        <path d="m70 67 5-9 5 9-5 9-5-9Z" fill="#F59E0B" opacity=".9" />
        <circle cx="294" cy="68" r="5" fill="#F97316" opacity=".75" />
        <circle cx="311" cy="85" r="3" fill="#F59E0B" />
      </svg>
    </motion.div>
  );
}
