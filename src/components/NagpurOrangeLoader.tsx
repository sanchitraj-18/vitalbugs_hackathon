import React from 'react';
import { useParkwise } from '../context/ParkwiseContext';
import { t } from '../i18n/translations';

interface Props {
  visible: boolean;
}

export function NagpurOrangeLoader({ visible }: Props) {
  const { language, reducedMotion } = useParkwise();

  return (
    <div
      aria-live="polite"
      aria-busy={visible}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FFF9F4] transition-all duration-300 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex flex-col items-center">
        <div className={reducedMotion ? '' : 'animate-orange-bounce'}>
          <svg
            width="104"
            height="104"
            viewBox="0 0 120 120"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="PARKWISE Nagpur Orange mascot"
          >
            {/* Stem */}
            <path
              d="M60 28 C60 20, 62 15, 66 12"
              stroke="#6B4423"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Small green Nagpur leaf */}
            <path
              d="M62 24 C74 10, 92 14, 90 27 C80 31, 68 29, 62 24 Z"
              fill="#2E8B57"
              stroke="#1F633D"
              strokeWidth="2"
            />
            <path
              d="M65 23 C74 20, 81 21, 86 24"
              stroke="#86EFAC"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Orange fruit body */}
            <circle cx="60" cy="68" r="38" fill="url(#nagpurOrangeGrad)" stroke="#C95712" strokeWidth="2.5" />
            {/* Highlight */}
            <ellipse cx="45" cy="52" rx="11" ry="7" transform="rotate(-25 45 52)" fill="#FFF1E5" fillOpacity="0.45" />
            {/* Subtle citrus dimples */}
            <circle cx="38" cy="76" r="1.4" fill="#C95712" fillOpacity="0.35" />
            <circle cx="43" cy="84" r="1.2" fill="#C95712" fillOpacity="0.35" />
            <circle cx="82" cy="73" r="1.4" fill="#C95712" fillOpacity="0.35" />
            <circle cx="77" cy="83" r="1.2" fill="#C95712" fillOpacity="0.35" />
            {/* Cute friendly face */}
            <circle cx="48" cy="66" r="3.4" fill="#242424" />
            <circle cx="72" cy="66" r="3.4" fill="#242424" />
            <circle cx="49" cy="65" r="1.1" fill="#FFFFFF" />
            <circle cx="73" cy="65" r="1.1" fill="#FFFFFF" />
            <path
              d="M52 76 C56 81, 64 81, 68 76"
              stroke="#242424"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Rosy cheeks */}
            <ellipse cx="41" cy="73" rx="4" ry="2.4" fill="#C95712" fillOpacity="0.28" />
            <ellipse cx="79" cy="73" rx="4" ry="2.4" fill="#C95712" fillOpacity="0.28" />
            <defs>
              <radialGradient id="nagpurOrangeGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(48 52) rotate(55) scale(56)">
                <stop stopColor="#FF9E44" />
                <stop offset="0.6" stopColor="#F47A20" />
                <stop offset="1" stopColor="#D65D10" />
              </radialGradient>
            </defs>
          </svg>
        </div>
        <div
          className={`w-16 h-2.5 rounded-full bg-[#C95712]/20 mt-1 ${
            reducedMotion ? '' : 'animate-orange-shadow'
          }`}
        />
        <p className="mt-5 font-display text-lg text-[#242424] tracking-tight">
          {t(language, 'loadingText')}
        </p>
        <p className="mt-1 text-xs text-stone-500">
          Nagpur Side-Lane Parking Discovery
        </p>
      </div>
    </div>
  );
}
