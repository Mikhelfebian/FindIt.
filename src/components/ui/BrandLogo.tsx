import React from 'react';
import finditLogo from '../../assets/findit.png';

interface BrandLogoProps {
  sizeClass?: string;
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  sizeClass = 'w-10 h-10',
  className = '',
  alt = 'Logo FindIT',
}) => {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-white p-0.5 shrink-0 overflow-hidden select-none ${sizeClass} ${className}`}
    >
      <img
        src={finditLogo}
        alt={alt}
        className="w-full h-full object-contain scale-110"
        decoding="async"
      />
    </span>
  );
};
