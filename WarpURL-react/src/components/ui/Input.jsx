import { useState } from "react";
import { AlertCircle } from "lucide-react";

export default function Input({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  icon: Icon,
  className = "",
  autoComplete,
  ...props
}) {
  const [showPass, setShowPass] = useState(false);
  const inputType = type === "password" ? (showPass ? "text" : "password") : type;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && <label className="label-xs">{label}</label>}

      <div className={`input-wrap ${error ? "err" : ""}`}>
        {Icon && (
          <span className="text-ink-400 flex items-center shrink-0">
            <Icon size={15} />
          </span>
        )}
        <input
          type={inputType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="input-field"
          {...props}
        />
        {type === "password" && (
          <button
            type="button"
            onClick={() => setShowPass((v) => !v)}
            className="shrink-0 text-ink-500 hover:text-ink-900 transition-colors text-xs font-medium px-1"
          >
            {showPass ? "Hide" : "Show"}
          </button>
        )}
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-[#B91C1C] text-xs font-medium mt-0.5">
          <AlertCircle size={12} className="shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
