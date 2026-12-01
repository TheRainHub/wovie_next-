"use client";

import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";

interface AuthInputProps {
  label: string;
  icon: ReactNode;
  type?: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
  autoComplete?: string;
  placeholder?: string;
  autoFocus?: boolean;
  error?: string;
  /** Show a tick when the value passes the client-side check. */
  isValid?: boolean;
}

export default function AuthInput({
  label,
  icon,
  type = "text",
  name,
  value,
  onChange,
  required,
  disabled,
  minLength,
  autoComplete,
  placeholder,
  autoFocus,
  error,
  isValid,
}: AuthInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const showValid = isValid && value.length > 0 && !error;

  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-white/70 mb-1.5">
        {label}
      </label>

      <div
        className={`flex items-center gap-2 rounded-lg border bg-white/[0.03] px-3 transition-colors focus-within:border-white/50 ${
          error ? "border-red-400" : "border-white/15"
        }`}
      >
        <span className="text-white/35 flex-shrink-0">{icon}</span>
        <input
          id={name}
          name={name}
          type={isPassword && showPassword ? "text" : type}
          value={value}
          onChange={onChange}
          required={required}
          disabled={disabled}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className="w-full min-w-0 bg-transparent text-white outline-none py-2.5 text-sm placeholder:text-white/30 disabled:opacity-40"
        />
        {showValid && <Check size={16} strokeWidth={2.5} className="text-emerald-400 flex-shrink-0" aria-label="Looks good" />}
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(v => !v)}
            aria-pressed={showPassword}
            className="text-xs font-medium text-white/50 hover:text-white flex-shrink-0 py-1"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error && (
        <p id={`${name}-error`} className="text-red-400 text-xs mt-1.5">
          {error}
        </p>
      )}
    </div>
  );
}
