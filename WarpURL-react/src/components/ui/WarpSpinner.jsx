export default function WarpSpinner({ size = 24, light = false, className = "" }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-2 animate-spin ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: light ? "rgba(255,255,255,0.3)" : "#EAE5DC",
        borderTopColor: light ? "#FFFFFF" : "#D95D39",
      }}
    />
  );
}
