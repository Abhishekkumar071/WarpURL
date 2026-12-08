import WarpSpinner from "./WarpSpinner";

const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  danger:
    "inline-flex items-center justify-center gap-2 font-sans font-semibold text-white rounded-xl cursor-pointer border-none transition-all duration-150 bg-[#B91C1C] hover:bg-[#991B1B] active:scale-[0.985] disabled:opacity-55 disabled:cursor-not-allowed",
};

const sizes = {
  sm: { padding: "7px 14px", fontSize: "13px" },
  md: { padding: "10px 18px", fontSize: "14px" },
  lg: { padding: "12px 22px", fontSize: "14px" },
};

export default function Button({
  children,
  onClick,
  loading = false,
  disabled = false,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  style = {},
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={(e) => {
        if (loading || disabled) return;
        onClick?.(e);
      }}
      className={`${variants[variant] || variants.primary} ${fullWidth ? "w-full" : ""} ${
        loading ? "opacity-85" : ""
      } ${className}`}
      style={{ ...sizes[size], ...style }}
      {...props}
    >
      {loading && <WarpSpinner size={15} light={variant === "primary" || variant === "danger"} />}
      <span className="inline-flex items-center gap-1.5">{children}</span>
    </button>
  );
}
