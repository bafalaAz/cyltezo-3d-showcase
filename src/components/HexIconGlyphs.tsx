import React from 'react';
import type { ProcessStep } from '../types/process';

/* Precision technical schematic glyphs modeled directly after the physical Cyltezo® backlit hex pods */
export const HexGlyph: React.FC<{ type: ProcessStep['iconType'] }> = ({ type }) => {
  switch (type) {
    case 'dna':
      return (
        <g stroke="#0f172a" strokeWidth="2.1" fill="none" strokeLinecap="round">
          <path d="M-8,-18 C8,-12 8,-2 -8,4 C8,10 8,18 -8,22" />
          <path d="M8,-18 C-8,-12 -8,-2 8,4 C-8,10 -8,18 8,22" stroke="#059669" />
          <line x1="-5" y1="-13" x2="5" y2="-13" strokeWidth="1.4" />
          <line x1="-6" y1="-6" x2="6" y2="-6" strokeWidth="1.4" />
          <line x1="-5" y1="2" x2="5" y2="2" strokeWidth="1.4" />
          <line x1="-6" y1="10" x2="6" y2="10" strokeWidth="1.4" />
          <line x1="-5" y1="17" x2="5" y2="17" strokeWidth="1.4" />
        </g>
      );

    case 'cell':
      return (
        <g>
          <ellipse cx="0" cy="0" rx="20" ry="15" fill="#d1fae5" stroke="#0f172a" strokeWidth="2" />
          <circle cx="2" cy="-1" r="7.5" fill="#0d9488" />
          <circle cx="4" cy="-3" r="2.2" fill="#99f6e4" />
        </g>
      );

    case 'vial':
      return (
        <g stroke="#0f172a" strokeWidth="1.8" fill="none">
          <rect x="-6" y="-17" width="12" height="5" rx="1.5" fill="#334155" />
          <rect x="-5" y="-12" width="10" height="27" rx="3" fill="#e2e8f0" />
          <rect x="-4" y="1" width="8" height="12" rx="1.5" fill="#38bdf8" stroke="none" />
          <line x1="-2" y1="-6" x2="2" y2="-6" strokeWidth="1.2" />
          <line x1="-2" y1="-2" x2="2" y2="-2" strokeWidth="1.2" />
        </g>
      );

    case 'flask':
      return (
        <g stroke="#0f172a" strokeWidth="1.8" fill="none" strokeLinejoin="round">
          <rect x="-6" y="-20" width="12" height="6" rx="1.5" fill="#991b1b" />
          <path d="M-4,-14 L-4,-5 L-15,15 C-16,17 -14,19 -11,19 L11,19 C14,19 16,17 15,15 L4,-5 L4,-14 Z" fill="#f8fafc" />
          <path d="M-11,8 L11,8 L14,16 C14,17 13,18 11,18 L-11,18 C-13,18 -14,17 -14,16 Z" fill="#fca5a5" stroke="none" />
        </g>
      );

    case 'wavebag':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none" strokeLinejoin="round">
          <path d="M-22,6 L22,10 L18,16 L-22,12 Z" fill="#cbd5e1" />
          <path d="M-20,5 Q0,-12 20,-3 L18,8 Q0,4 -18,4 Z" fill="#e0f2fe" />
          <path d="M-14,3 Q-4,-3 4,1 T16,2" stroke="#0284c7" strokeWidth="1.8" />
        </g>
      );

    case 'bioreactor':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none">
          <path d="M-15,-18 L15,-18 L15,10 C15,18 -15,18 -15,10 Z" fill="#ecfdf5" />
          <line x1="0" y1="-22" x2="0" y2="11" strokeWidth="1.9" />
          <rect x="-9" y="-8" width="18" height="3.5" rx="1" fill="#059669" stroke="none" />
          <rect x="-9" y="1" width="18" height="3.5" rx="1" fill="#059669" stroke="none" />
          <line x1="-18" y1="-18" x2="18" y2="-18" strokeWidth="2.2" />
          <circle cx="-6" cy="-12" r="1.4" fill="#0ea5e9" stroke="none" />
          <circle cx="7" cy="-3" r="1.4" fill="#0ea5e9" stroke="none" />
          <circle cx="-5" cy="8" r="1.4" fill="#0ea5e9" stroke="none" />
        </g>
      );

    case 'centrifuge':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none" strokeLinejoin="round">
          <path d="M-19,-14 L1,-14 L4,-4 L-22,-4 Z" fill="#e2e8f0" />
          <rect x="-18" y="-4" width="18" height="17" fill="#f8fafc" />
          <line x1="-13" y1="-4" x2="-13" y2="13" strokeWidth="1.2" />
          <line x1="-9" y1="-4" x2="-9" y2="13" strokeWidth="1.2" />
          <line x1="-5" y1="-4" x2="-5" y2="13" strokeWidth="1.2" />
          <rect x="6" y="-4" width="14" height="14" rx="2" fill="#bae6fd" />
          <path d="M0,4 L6,4" stroke="#0284c7" strokeWidth="2" />
        </g>
      );

    case 'chrom3':
      return (
        <g stroke="#0f172a" strokeWidth="1.5" fill="none">
          <rect x="-14" y="-19" width="28" height="38" rx="3" fill="#f8fafc" />
          <circle cx="-6" cy="-11" r="2.6" fill="#0ea5e9" stroke="none" />
          <circle cx="4" cy="-11" r="2.6" fill="#0ea5e9" stroke="none" />
          <circle cx="-1" cy="-3" r="2.6" fill="#10b981" stroke="none" />
          <circle cx="7" cy="2" r="2.6" fill="#10b981" stroke="none" />
          <circle cx="-6" cy="5" r="2.6" fill="#10b981" stroke="none" />
          <circle cx="2" cy="12" r="2.6" fill="#ef4444" stroke="none" />
          <line x1="-10" y1="-19" x2="10" y2="-19" strokeWidth="2.5" />
          <line x1="-10" y1="19" x2="10" y2="19" strokeWidth="2.5" />
        </g>
      );

    case 'viral':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none">
          <rect x="-21" y="-7" width="42" height="14" rx="5" fill="#f1f5f9" />
          <line x1="-15" y1="-3" x2="15" y2="-3" stroke="#0d9488" strokeWidth="1.5" />
          <line x1="-15" y1="0" x2="15" y2="0" stroke="#0d9488" strokeWidth="1.5" />
          <line x1="-15" y1="3" x2="15" y2="3" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="-23" y="-4" width="4" height="8" rx="1" fill="#334155" />
          <rect x="19" y="-4" width="4" height="8" rx="1" fill="#334155" />
        </g>
      );

    case 'hic':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-11" y="-17" width="22" height="34" rx="3" fill="#ecfdf5" />
          <circle cx="-4" cy="-8" r="2.5" fill="#059669" stroke="none" />
          <circle cx="4" cy="-4" r="2.5" fill="#059669" stroke="none" />
          <circle cx="-3" cy="3" r="2.5" fill="#0284c7" stroke="none" />
          <circle cx="4" cy="9" r="2.5" fill="#059669" stroke="none" />
        </g>
      );

    case 'tff':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-21" y="-12" width="42" height="24" rx="3" fill="#f0f9ff" />
          <line x1="-21" y1="-3" x2="21" y2="-3" stroke="#0284c7" strokeDasharray="3 2" />
          <line x1="-21" y1="4" x2="21" y2="4" stroke="#0284c7" strokeDasharray="3 2" />
          <path d="M-16,-7 L14,-7" stroke="#059669" strokeWidth="2.2" />
          <path d="M-6,1 L-6,9 M6,1 L6,9" stroke="#38bdf8" strokeWidth="1.6" />
        </g>
      );

    case 'finalds':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none">
          <rect x="-12" y="-6" width="24" height="22" rx="4" fill="#e0f2fe" />
          <path d="M-8,-6 C-8,-18 8,-18 8,-6" stroke="#0284c7" strokeWidth="2" />
          <circle cx="0" cy="-16" r="3" fill="#10b981" />
          <rect x="-9" y="2" width="18" height="11" rx="2" fill="#bae6fd" stroke="none" />
        </g>
      );

    case 'pfs':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none">
          <line x1="-8" y1="-19" x2="8" y2="-19" strokeWidth="2.2" />
          <line x1="0" y1="-19" x2="0" y2="-9" />
          <rect x="-5.5" y="-10" width="11" height="21" rx="2" fill="#e0f2fe" />
          <rect x="-4.5" y="-5" width="9" height="4" fill="#64748b" stroke="none" />
          <rect x="-3" y="11" width="6" height="8" rx="1.5" fill="#94a3b8" />
        </g>
      );

    case 'ipc':
      return (
        <g stroke="#0f172a" strokeWidth="1.7" fill="none" strokeLinecap="round">
          <path d="M-21,0 Q-14,-7 -7,0 Q-14,7 -21,0 Z" />
          <circle cx="-14" cy="0" r="2.2" fill="#059669" stroke="none" />
          <path d="M-3,8 L5,8 M1,-7 L1,8 M-4,-5 L6,-5" />
          <rect x="11" y="-9" width="7" height="18" rx="1" fill="#ecfdf5" />
          <line x1="11" y1="-4" x2="15" y2="-4" strokeWidth="1.2" />
          <line x1="11" y1="0" x2="15" y2="0" strokeWidth="1.2" />
          <line x1="11" y1="4" x2="15" y2="4" strokeWidth="1.2" />
        </g>
      );

    case 'inspection':
      return (
        <g stroke="#0f172a" strokeWidth="1.5" fill="none">
          <rect x="-20" y="6" width="40" height="7" rx="2" fill="#334155" />
          {[-14, -7, 0, 7, 14].map((x) => (
            <g key={x}>
              <rect x={x - 2} y="-14" width="4" height="18" rx="1" fill="#e0f2fe" />
              <line x1={x} y1="-17" x2={x} y2="-14" stroke="#059669" />
            </g>
          ))}
        </g>
      );

    case 'lsa':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-6" y="-18" width="12" height="27" rx="3" fill="#f8fafc" />
          <rect x="-4" y="-12" width="8" height="16" rx="1.5" fill="#bae6fd" stroke="none" />
          <path d="M-8,9 L8,9 L10,18 L-10,18 Z" fill="#1e293b" />
        </g>
      );

    case 'core':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-6.5" y="-20" width="13" height="14" rx="2.5" fill="#1e293b" />
          <rect x="-5.5" y="-6" width="11" height="17" rx="2" fill="#e2e8f0" />
          <path d="M-7,11 L7,11 L9,19 L-9,19 Z" fill="#334155" />
        </g>
      );

    case 'shells':
      return (
        <g stroke="#0f172a" strokeWidth="1.5" fill="none">
          <rect x="-17" y="-16" width="6" height="32" rx="3" fill="#65a30d" />
          <rect x="-5" y="-18" width="10" height="36" rx="2.5" fill="#1e293b" />
          <rect x="11" y="-16" width="6" height="32" rx="3" fill="#65a30d" />
        </g>
      );

    case 'label':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-17" y="-11" width="34" height="22" rx="4" fill="#f8fafc" />
          <rect x="-13" y="-6" width="14" height="5" rx="1.5" fill="#65a30d" stroke="none" />
          <line x1="-13" y1="3" x2="12" y2="3" strokeWidth="1.5" />
          <line x1="-13" y1="7" x2="6" y2="7" strokeWidth="1.5" />
          <rect x="5" y="-7" width="8" height="7" fill="#0f172a" stroke="none" />
        </g>
      );

    case 'cutaway':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none" transform="rotate(-26)">
          <rect x="-22" y="-7" width="44" height="14" rx="5" fill="#f8fafc" />
          <rect x="-2" y="-5" width="18" height="10" rx="2" fill="#65a30d" stroke="none" />
          <path d="M-18,-3 L-14,3 L-10,-3 L-6,3 L-2,-3" stroke="#334155" strokeWidth="1.6" />
          <rect x="16" y="-4" width="6" height="8" rx="1.5" fill="#15803d" />
        </g>
      );

    case 'finished':
      return (
        <g stroke="#0f172a" strokeWidth="1.6" fill="none">
          <rect x="-19" y="-13" width="24" height="26" rx="3" fill="#ffffff" />
          <rect x="-16" y="-9" width="18" height="5" rx="1" fill="#0284c7" stroke="none" />
          <rect x="-16" y="-1" width="10" height="3" rx="1" fill="#65a30d" stroke="none" />
          <rect x="9" y="-11" width="10" height="24" rx="3" fill="#ecfdf5" />
          <rect x="12" y="-6" width="4" height="14" rx="1.5" fill="#65a30d" stroke="none" />
        </g>
      );
  }
};
