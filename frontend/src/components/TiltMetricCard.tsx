import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { useRef } from 'react';
import type { MouseEvent } from 'react';

interface TiltMetricCardProps {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  tone: 'emerald' | 'orange' | 'amber' | 'sand';
  trend: number[];
  index: number;
}

export function TiltMetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  trend,
  index,
}: TiltMetricCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5, -5]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 180,
    damping: 22,
  });

  const handlePointerMove = (event: MouseEvent<HTMLDivElement>) => {
    const bounds = cardRef.current?.getBoundingClientRect();
    if (!bounds) return;
    pointerX.set((event.clientX - bounds.left) / bounds.width - 0.5);
    pointerY.set((event.clientY - bounds.top) / bounds.height - 0.5);
  };

  const resetTilt = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const sparklinePoints = trend
    .map((point, pointIndex) => {
      const x = trend.length > 1 ? (pointIndex / (trend.length - 1)) * 100 : 50;
      const y = 31 - (point / 100) * 25;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <motion.div
      ref={cardRef}
      className={`metric-card metric-card--${tone}`}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
      onMouseMove={handlePointerMove}
      onMouseLeave={resetTilt}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: 'easeOut' }}
      whileHover={{ y: -3 }}
    >
      <div className="metric-card__top">
        <span className="metric-card__label">{label}</span>
        <span className="metric-card__icon">
          <Icon size={18} strokeWidth={1.8} />
        </span>
      </div>
      <div className="metric-card__bottom">
        <div>
          <strong className="metric-card__value">{value}</strong>
          <span className="metric-card__detail">{detail}</span>
        </div>
        <svg className="metric-card__sparkline" viewBox="0 0 100 36" aria-hidden="true">
          <polyline points={sparklinePoints} />
        </svg>
      </div>
    </motion.div>
  );
}
