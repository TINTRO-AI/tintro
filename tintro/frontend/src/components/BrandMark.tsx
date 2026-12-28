import { Sparkles } from 'lucide-react';

interface BrandMarkProps {
  size?: number;
  iconSize?: number;
  borderRadius?: number;
  gradient?: string;
  pulse?: boolean;
}

export function BrandMark({
  size = 36,
  iconSize = 18,
  borderRadius = 11,
  gradient = 'linear-gradient(135deg, #6c8cff, #8f6bff)',
  pulse = false,
}: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        display: 'inline-grid',
        placeItems: 'center',
        borderRadius,
        color: '#ffffff',
        background: gradient,
        flexShrink: 0,
        boxShadow: pulse ? '0 0 0 6px rgba(108, 140, 255, 0.14)' : undefined,
      }}
    >
      <Sparkles size={iconSize} strokeWidth={2.2} />
    </span>
  );
}
