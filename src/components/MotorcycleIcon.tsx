import React from 'react';

interface MotorcycleIconProps {
  className?: string;
}

/** Lightweight decorative motorcycle icon for courier-delivery actions. */
export const MotorcycleIcon: React.FC<MotorcycleIconProps> = ({ className }) => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="5.5" cy="17.5" r="3" />
    <circle cx="18.5" cy="17.5" r="3" />
    <path d="M8.5 17.5h3.2l-3.1-6h5.1l4.8 6M8.6 11.5h5.1l2.1-3h3.1M16.8 8.5l1.2 3M6.7 14.5l2-3M11.7 17.5l-1.3-3.2" />
    <path d="M12.1 8.5h2.1M17.9 11.5h1.7" />
  </svg>
);
