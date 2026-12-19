import { useId, type SVGProps } from "react";

const PETAL_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270] as const;

const PIXEL_SQUARES = [
  { x: 74.07, y: 24.05, size: 9.95 },
  { x: 99.14, y: 19.03, size: 4.88 },
  { x: 89.04, y: 34.03, size: 12.49 },
  { x: 106.63, y: 46.51, size: 4.89 },
  { x: 76.57, y: 46.42, size: 9.75 },
] as const;

const SQUIRCLE_PATH =
  "M64 0.5 C126.74 0.5 127.5 1.26 127.5 64 C127.5 126.74 126.74 127.5 64 127.5 C1.26 127.5 0.5 126.74 0.5 64 C0.5 1.26 1.26 0.5 64 0.5Z";

function CoraFlowerShapes() {
  return (
    <>
      {PETAL_ANGLES.map((angle) => (
        <ellipse
          key={angle}
          cx="89.01"
          cy="64"
          rx="22.74"
          ry="7.49"
          transform={angle === 0 ? undefined : `rotate(${angle} 64 64)`}
        />
      ))}
      {PIXEL_SQUARES.map((square) => (
        <rect
          key={`${square.x}-${square.y}`}
          x={square.x}
          y={square.y}
          width={square.size}
          height={square.size}
        />
      ))}
    </>
  );
}

export type CoraEmblemProps = SVGProps<SVGSVGElement>;

export function CoraEmblem(props: CoraEmblemProps) {
  const id = useId();
  const clipId = `${id}-clip`;
  const nevoaId = `${id}-nevoa`;
  const pessegoId = `${id}-pessego`;

  return (
    <svg {...props} fill="none" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={nevoaId} gradientUnits="userSpaceOnUse" cx="122" cy="6" r="92">
          <stop offset="0%" stopColor="var(--cora-nevoa, #D1DFEB)" stopOpacity="0.94" />
          <stop offset="55%" stopColor="var(--cora-nevoa, #D1DFEB)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--cora-nevoa, #D1DFEB)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={pessegoId} gradientUnits="userSpaceOnUse" cx="6" cy="122" r="95">
          <stop offset="0%" stopColor="var(--cora-pessego, #FFC3A9)" stopOpacity="0.96" />
          <stop offset="55%" stopColor="var(--cora-pessego, #FFC3A9)" stopOpacity="0.36" />
          <stop offset="100%" stopColor="var(--cora-pessego, #FFC3A9)" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipId}>
          <path d={SQUIRCLE_PATH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="128" height="128" fill="var(--cora-linho, #FCF8F3)" />
        <rect width="128" height="128" fill={`url(#${nevoaId})`} />
        <rect width="128" height="128" fill={`url(#${pessegoId})`} />
        <g fill="var(--cora-petroleo, #183C41)">
          <CoraFlowerShapes />
        </g>
      </g>
      <path
        d={SQUIRCLE_PATH}
        stroke="var(--cora-petroleo, #183C41)"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function CoraMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} fill="none" viewBox="12 12 104 104" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor">
        <CoraFlowerShapes />
      </g>
    </svg>
  );
}

export function CoraWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} fill="none" viewBox="0 0 114 32" xmlns="http://www.w3.org/2000/svg">
      <g fill="currentColor" transform="translate(-1.5 -1.5) scale(0.2734375)">
        <CoraFlowerShapes />
      </g>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.85">
        <path d="M50.86 9.64A9 9 0 1 0 50.86 22.36" />
        <circle cx="64.5" cy="16" r="9" />
        <path d="M79.5 25V7H86.2A4.8 4.8 0 0 1 86.2 16.6H79.5M85.2 16.6L91.5 25" />
        <path d="M96.5 25L103.5 7L110.5 25M98.8 19.6H108.2" />
      </g>
    </svg>
  );
}
