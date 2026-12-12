/**
 * @file Logo.tsx
 * @description Renders the official Event Spacing brand logo.
 */

import React from "react";
import Link from "next/link";

interface LogoProps {
  className?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}

export const Logo: React.FC<LogoProps> = ({
  className = "",
  size = "md",
}) => {
  const sizeClasses = {
    sm: "h-12 w-auto",
    md: "h-14 sm:h-16 w-auto",
    lg: "h-20 sm:h-24 w-auto",
  };

  return (
    <Link
      href="/"
      className={`inline-block group select-none transition-transform duration-200 hover:scale-105 ${className}`}
      title="Event Spacing - Find, Plan, Book, Celebrate"
    >
      <img
        src="/logo.png"
        alt="Event Spacing"
        className={`${sizeClasses[size]} object-contain`}
      />
    </Link>
  );
};
