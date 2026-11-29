'use client';

import React from 'react';

interface UniversityEmblemProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'color' | 'monochrome' | 'gold';
  className?: string;
  showText?: boolean;
}

export function UniversityEmblem({
  size = 'md',
  variant = 'color',
  className = '',
  showText = true,
}: UniversityEmblemProps) {
  const pixelSizes = {
    sm: 48,
    md: 72,
    lg: 110,
    xl: 140,
  };

  const px = pixelSizes[size];

  return (
    <div className={`flex flex-col items-center justify-center text-center ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-sm select-none"
      >
        <defs>
          <linearGradient id="emblemEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#065f46" />
            <stop offset="50%" stopColor="#047857" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>

          <linearGradient id="emblemGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>

          <linearGradient id="emblemLightGold" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
        </defs>

        {/* Outer Ring with Gold Border */}
        <circle cx="100" cy="100" r="94" stroke="url(#emblemGold)" strokeWidth="4" fill="none" />
        <circle cx="100" cy="100" r="88" stroke="url(#emblemEmerald)" strokeWidth="8" fill="#ffffff" />

        {/* Inner Gold Beaded Accent */}
        <circle cx="100" cy="100" r="82" stroke="url(#emblemGold)" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />

        {/* Inner Emerald Field */}
        <circle cx="100" cy="100" r="68" fill="url(#emblemEmerald)" />

        {/* Oasis & Sun Rays Background */}
        <path
          d="M100 45 L100 55 M75 52 L82 60 M125 52 L118 60 M60 75 L70 79 M140 75 L130 79"
          stroke="url(#emblemGold)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Palm Frond / Oasis Arch (Stylized UAE Heritage Motif) */}
        <path
          d="M100 85 C92 70 80 68 70 74 C80 80 88 84 94 92 Z"
          fill="url(#emblemGold)"
          opacity="0.95"
        />
        <path
          d="M100 85 C108 70 120 68 130 74 C120 80 112 84 106 92 Z"
          fill="url(#emblemGold)"
          opacity="0.95"
        />
        <path
          d="M100 85 C96 66 88 62 82 60 C90 68 96 76 99 88 Z"
          fill="url(#emblemGold)"
        />
        <path
          d="M100 85 C104 66 112 62 118 60 C110 68 104 76 101 88 Z"
          fill="url(#emblemGold)"
        />

        {/* Open Academic Book (Al-Ilm / Scientific Knowledge) */}
        <path
          d="M100 120 C90 112 75 110 60 114 L60 138 C75 134 90 136 100 144 C110 136 125 134 140 138 L140 114 C125 110 110 112 100 120 Z"
          fill="url(#emblemLightGold)"
          stroke="url(#emblemGold)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Book Spine & Ribbons */}
        <line x1="100" y1="120" x2="100" y2="144" stroke="#047857" strokeWidth="2" />
        <path d="M72 122 Q85 120 95 125" stroke="#047857" strokeWidth="1" strokeLinecap="round" />
        <path d="M72 127 Q85 125 95 130" stroke="#047857" strokeWidth="1" strokeLinecap="round" />
        <path d="M128 122 Q115 120 105 125" stroke="#047857" strokeWidth="1" strokeLinecap="round" />
        <path d="M128 127 Q115 125 105 130" stroke="#047857" strokeWidth="1" strokeLinecap="round" />

        {/* 7-Pointed UAE Sovereign Star at Apex */}
        <polygon
          points="100,34 102,40 108,40 103,44 105,50 100,46 95,50 97,44 92,40 98,40"
          fill="url(#emblemGold)"
        />

        {/* Circular Curved Typography Path (SVG Text) */}
        <path id="textPathUpper" d="M 32 100 A 68 68 0 0 1 168 100" fill="none" />
        <path id="textPathLower" d="M 168 100 A 68 68 0 0 1 32 100" fill="none" />

        <text fill="#ffffff" fontSize="9" fontWeight="bold" letterSpacing="1.5">
          <textPath href="#textPathUpper" startOffset="50%" textAnchor="middle">
            AL-WAHA UNIVERSITY
          </textPath>
        </text>

        <text fill="url(#emblemGold)" fontSize="9.5" fontWeight="bold" fontFamily="sans-serif">
          <textPath href="#textPathLower" startOffset="50%" textAnchor="middle">
            جامعة الواحة للعلوم
          </textPath>
        </text>
      </svg>

      {showText && (
        <div className="mt-2 space-y-0.5">
          <div className="text-sm font-black tracking-wide text-emerald-950 dark:text-emerald-300 font-serif">
            AL-WAHA UNIVERSITY
          </div>
          <div className="text-xs font-bold text-amber-700 dark:text-amber-400 font-arabic">
            جامعة الواحة للعلوم والتكنولوجيا
          </div>
          <div className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">
            United Arab Emirates • دولة الإمارات العربية المتحدة
          </div>
        </div>
      )}
    </div>
  );
}
