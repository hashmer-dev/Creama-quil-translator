import React from "react";

export const BackdropCanvas: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#F7F1E8]"
    >
      {/* Layered soft radial gradients */}
      <div
        className="absolute -left-32 -top-36 h-[560px] w-[560px] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(217,155,82,0.28) 0%, rgba(239,228,212,0.18) 55%, transparent 75%)",
        }}
      />
      <div
        className="absolute -right-28 top-12 h-[620px] w-[620px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(200,109,81,0.22) 0%, rgba(239,228,212,0.2) 55%, transparent 75%)",
        }}
      />
      <div
        className="absolute bottom-[-180px] left-1/3 h-[540px] w-[680px] rounded-full opacity-50 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(107,125,92,0.16) 0%, rgba(239,228,212,0.28) 60%, transparent 80%)",
        }}
      />

      {/* Organic tactile clay background blobs */}
      <svg
        className="absolute left-[-60px] top-[120px] h-80 w-80 text-[#EFE4D4]/75"
        viewBox="0 0 200 200"
        fill="currentColor"
      >
        <path d="M44.7,-67.6C58.1,-59.8,69.3,-47.5,76.3,-33.1C83.3,-18.7,86.1,-2.2,82.6,12.8C79.1,27.8,69.3,41.3,57.1,52.4C44.9,63.5,30.4,72.2,14.3,76.4C-1.8,80.6,-19.4,80.3,-35.1,73.7C-50.8,67.1,-64.6,54.2,-72.9,38.7C-81.2,23.2,-84,5.1,-79.9,-11.3C-75.8,-27.7,-64.8,-42.4,-51.4,-50.7C-38,-59,-22.2,-60.9,-6.9,-61.1C8.4,-61.3,31.3,-75.4,44.7,-67.6Z" transform="translate(100 100)" />
      </svg>

      <svg
        className="absolute right-[-80px] bottom-[80px] h-96 w-96 text-[#EFE4D4]/80"
        viewBox="0 0 200 200"
        fill="currentColor"
      >
        <path d="M39.9,-63.7C52.6,-56.3,64.4,-46.9,72.1,-34.6C79.8,-22.3,83.4,-7.1,81.4,7.4C79.4,21.9,71.8,35.7,61.2,47.1C50.6,58.5,37,67.5,22.2,72.3C7.4,77.1,-8.6,77.7,-23.4,73C-38.2,68.3,-51.8,58.3,-62.2,45.6C-72.6,32.9,-79.8,17.5,-80.3,1.8C-80.8,-13.9,-74.6,-29.9,-64.1,-42.2C-53.6,-54.5,-38.8,-63.1,-24.2,-68.7C-9.6,-74.3,4.8,-76.9,18.7,-73.7C32.6,-70.5,27.2,-71.1,39.9,-63.7Z" transform="translate(100 100)" />
      </svg>

      {/* Delicate botanical coffee-leaf & editorial line-art accents */}
      <svg
        className="absolute right-10 top-24 hidden h-44 w-44 text-[#4A2E21]/[0.07] lg:block"
        viewBox="0 0 180 180"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M25 155 C55 120, 95 85, 150 30" />
        <path d="M62 118 C42 105, 42 75, 72 68 C78 92, 74 108, 62 118 Z" />
        <path d="M96 84 C118 96, 144 82, 142 54 C118 52, 102 64, 96 84 Z" />
        <path d="M84 96 C66 80, 68 54, 96 46 C100 68, 96 84, 84 96 Z" />
        <circle cx="136" cy="116" r="10" />
        <path d="M132 107 C137 113, 135 120, 140 125" />
      </svg>

      <svg
        className="absolute left-8 bottom-16 hidden h-40 w-40 text-[#4A2E21]/[0.06] lg:block"
        viewBox="0 0 160 160"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M30 130 Q80 80 132 28" />
        <path d="M132 28 L112 34 L94 64 L126 48 Z" />
        <circle cx="98" cy="54" r="3" fill="currentColor" />
        <path d="M46 114 C28 96, 36 68, 62 70 C64 90, 58 104, 46 114 Z" />
      </svg>
    </div>
  );
};
