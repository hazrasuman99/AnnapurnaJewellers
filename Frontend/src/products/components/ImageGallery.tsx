import { useEffect, useRef, useState } from "react";

type ImageGalleryProps = {
  images: string[];
  alt: string;
};

export default function ImageGallery({ images, alt }: ImageGalleryProps) {
  const [activeImage, setActiveImage] = useState(images[0]);
  const touchX = useRef(0);

  // A new product (e.g. opened from "You may also like") brings new images: show its first one.
  const imagesKey = images.join("|");
  useEffect(() => {
    setActiveImage(images[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey]);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Inertia state
  const targetPos = useRef({ x: 50, y: 50 });
  const currentPos = useRef({ x: 50, y: 50 });
  const rafId = useRef<number | null>(null);

  const DAMPING = 0.12; // lower = heavier, luxury feel

  const animate = () => {
    const img = imgRef.current;
    if (!img) return;

    currentPos.current.x +=
      (targetPos.current.x - currentPos.current.x) * DAMPING;
    currentPos.current.y +=
      (targetPos.current.y - currentPos.current.y) * DAMPING;

    img.style.transformOrigin = `${currentPos.current.x}% ${currentPos.current.y}%`;
    img.style.transform = "scale(2)";

    rafId.current = requestAnimationFrame(animate);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();

    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    targetPos.current = {
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    };

    if (!rafId.current) animate();
  };

  const handleMouseLeave = () => {
    const img = imgRef.current;
    if (!img) return;

    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = null;
    }

    img.style.transformOrigin = "center center";
    img.style.transform = "scale(1)";
  };

  return (
    <div className="flex gap-4 select-none">
      {/* Thumbnails */}
      <div className="hidden md:flex flex-col gap-3">
        {images.map((img, idx) => {
          const active = img === activeImage;

          return (
            <button
              key={idx}
              onClick={() => setActiveImage(img)}
              className={`w-16 h-20 overflow-hidden rounded-lg border transition ${
                active
                  ? "border-gray-900"
                  : "border-gray-200 hover:border-gray-400"
              }`}
            >
              <img
                src={img}
                alt={alt}
                draggable={false}
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>

      {/* Main image with inertia zoom */}
      <div
        ref={containerRef}
        className="
          relative flex-1
          aspect-[3/4]
          overflow-hidden
          rounded-2xl
          bg-gray-100
          cursor-zoom-in
        "
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) < 40 || images.length < 2) return;
          const i = images.indexOf(activeImage);
          setActiveImage(images[(i + (dx < 0 ? 1 : -1) + images.length) % images.length]);
        }}
      >
        <img
          ref={imgRef}
          src={activeImage}
          alt={alt}
          draggable={false}
          className="h-full w-full object-cover"
        />

        {/* Hint */}
        <div className="absolute bottom-4 right-4 text-xs text-gray-600 bg-white/80 backdrop-blur px-3 py-1 rounded-full pointer-events-none">
          <span className="hidden md:inline">Hover to zoom</span><span className="md:hidden">{images.length > 1 ? `${images.indexOf(activeImage) + 1} / ${images.length} · swipe` : ""}</span>
        </div>
      </div>
    </div>
  );
}
