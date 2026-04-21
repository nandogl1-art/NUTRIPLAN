import React from 'react';

export const WatermelonIcon = ({ className = "h-10 w-10" }: { className?: string }) => (
  <svg 
    viewBox="0 0 100 100" 
    className={className}
    fill="none" 
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Black rounded square background */}
    <rect width="90" height="90" x="5" y="5" rx="28" fill="#0D0D0D" />
    
    {/* Swoosh line */}
    <path 
      d="M72 38 C 90 48, 85 85, 45 80" 
      stroke="#65C419" 
      strokeWidth="2" 
      strokeLinecap="round" 
      fill="none" 
      opacity="0.8"
    />

    {/* Leaves */}
    <g transform="translate(50, 42)">
      <path 
        d="M0 0 C -5 -15, -20 -15, -20 -5 C -20 5, 0 5, 0 0 Z" 
        fill="#65C419" 
        transform="rotate(65)"
      />
      <path 
        d="M0 0 C 5 -20, 25 -20, 25 -5 C 25 5, 0 5, 0 0 Z" 
        fill="#65C419" 
        transform="rotate(-15)"
      />
    </g>

    {/* Watermelon Slice Group */}
    <g transform="translate(50, 42)">
      {/* Outer Rind (Dark Green) */}
      <path d="M-28 0 A 28 28 0 0 0 28 0 L -28 0 Z" fill="#4B9312" />
      {/* Rind Detail (Light Green) */}
      <path d="M-26.5 0 A 26.5 26.5 0 0 0 26.5 0 L -26.5 0 Z" fill="#65C419" />
      {/* White layer */}
      <path d="M-24.5 0 A 24.5 24.5 0 0 0 24.5 0 L -24.5 0 Z" fill="#F0F0F0" fillOpacity="0.3" />
      {/* Pulp (Red) */}
      <path d="M-22 0 A 22 22 0 0 0 22 0 L -22 0 Z" fill="#E62E3D" />

      {/* Seeds - arrange in semi-circle arc */}
      <path d="M-12 6 Q-12 8 -11 8 Q-10 8 -10 6 Z" fill="black" />
      <path d="M-6 10 Q-6 12 -5 12 Q-4 12 -4 10 Z" fill="black" />
      <path d="M0 12 Q0 14 1 14 Q2 14 2 12 Z" fill="black" />
      <path d="M6 10 Q6 12 7 12 Q8 12 8 10 Z" fill="black" />
      <path d="M12 6 Q12 8 13 8 Q14 8 14 6 Z" fill="black" />
    </g>
  </svg>
);

export const NutriPlanLogo = () => (
  <div className="flex items-center gap-3">
    <WatermelonIcon className="h-12 w-12" />
    <div className="flex items-baseline font-black text-2xl tracking-tighter">
      <span className="text-white">nutr</span>
      <span className="relative inline-block text-white">
        i
        <div className="absolute -top-1.5 left-0.5 h-2 w-1.5 bg-[#65C419] rounded-[100%_0%_100%_0%] rotate-[15deg]"></div>
      </span>
      <span className="text-[#65C419]">plan</span>
    </div>
  </div>
);
