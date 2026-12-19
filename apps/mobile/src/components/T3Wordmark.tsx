import type { ColorValue } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedCircle = withUniwind(Circle);
const ThemedEllipse = withUniwind(Ellipse);
const ThemedRect = withUniwind(Rect);

const PETAL_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270] as const;

const PIXEL_SQUARES = [
  { x: 74.07, y: 24.05, size: 9.95 },
  { x: 99.14, y: 19.03, size: 4.88 },
  { x: 89.04, y: 34.03, size: 12.49 },
  { x: 106.63, y: 46.51, size: 4.89 },
  { x: 76.57, y: 46.42, size: 9.75 },
] as const;

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 114 / 32;
  return (
    <Svg
      accessibilityLabel="Cora"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="0 0 114 32"
    >
      <G transform="translate(-1.5 -1.5) scale(0.2734375)">
        {PETAL_ANGLES.map((angle) => (
          <ThemedEllipse
            key={angle}
            cx={89.01}
            cy={64}
            rx={22.74}
            ry={7.49}
            rotation={angle}
            originX={64}
            originY={64}
            color={props.color}
            colorClassName={props.colorClassName}
            fill="currentColor"
          />
        ))}
        {PIXEL_SQUARES.map((square) => (
          <ThemedRect
            key={`${square.x}-${square.y}`}
            x={square.x}
            y={square.y}
            width={square.size}
            height={square.size}
            color={props.color}
            colorClassName={props.colorClassName}
            fill="currentColor"
          />
        ))}
      </G>
      <ThemedPath
        d="M50.86 9.64A9 9 0 1 0 50.86 22.36"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.85}
      />
      <ThemedCircle
        cx={64.5}
        cy={16}
        r={9}
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.85}
      />
      <ThemedPath
        d="M79.5 25V7H86.2A4.8 4.8 0 0 1 86.2 16.6H79.5M85.2 16.6L91.5 25"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.85}
      />
      <ThemedPath
        d="M96.5 25L103.5 7L110.5 25M98.8 19.6H108.2"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.85}
      />
    </Svg>
  );
}
