"use client";
 
import { X } from "lucide-react";
 
interface CloseButtonProps {
  onClose: () => void;
}
 
export default function CloseButton({ onClose }: CloseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClose}
      className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-colors z-20"
      aria-label="Close"
    >
      <X size={16} strokeWidth={2.5} />
    </button>
  );
}
 