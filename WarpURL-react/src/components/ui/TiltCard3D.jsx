import { useState, useRef } from "react";

/**
 * Tactile 3D perspective card with subtle cursor tilt and warm sunlit sheen.
 */
export default function TiltCard3D({
  children,
  className = "",
  intensity = 6,
  glowColor = "rgba(217, 93, 57, 0.12)",
  style = {},
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState(
    "perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)"
  );
  const [spot, setSpot] = useState({ x: 50, y: 50, visible: false });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = ((0.5 - py) * intensity * 2).toFixed(2);
    const ry = ((px - 0.5) * intensity * 2).toFixed(2);
    setTransform(
      `perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.012,1.012,1.012)`
    );
    setSpot({ x: Math.round(px * 100), y: Math.round(py * 100), visible: true });
  };

  const handleMouseLeave = () => {
    setTransform("perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)");
    setSpot((s) => ({ ...s, visible: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
      style={{ transform, transformStyle: "preserve-3d", ...style }}
    >
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-10"
        style={{
          opacity: spot.visible ? 1 : 0,
          background: `radial-gradient(circle 240px at ${spot.x}% ${spot.y}%, ${glowColor}, transparent 72%)`,
        }}
      />
      {children}
    </div>
  );
}
