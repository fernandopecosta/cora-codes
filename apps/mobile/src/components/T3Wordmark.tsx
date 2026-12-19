import type { ColorValue } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedCircle = withUniwind(Circle);

const RIBBON_UPPER_PATH =
  "M27.5 64.5C21.2 52.5 22.8 33.8 34.4 22.6C45.8 11.6 64.2 12.6 74.6 24.4C78.8 29.2 78.6 36.6 73.6 40.4C68.6 44.2 62.6 41.2 58.6 36.2C54.2 30.8 49.4 25.4 43.2 28.4C36.6 31.6 32.8 41.8 29.8 52.4C28.8 56.2 28.1 60.4 27.5 64.5Z";

const RIBBON_LOWER_PATH =
  "M27.5 35.5C21.2 47.5 22.8 66.2 34.4 77.4C45.8 88.4 64.2 87.4 74.6 75.6C78.8 70.8 78.6 63.4 73.6 59.6C68.6 55.8 62.6 58.8 58.6 63.8C54.2 69.2 49.4 74.6 43.2 71.6C36.6 68.4 32.8 58.2 29.8 47.6C28.8 43.8 28.1 39.6 27.5 35.5Z";

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 104 / 24;
  return (
    <Svg
      accessibilityLabel="Cora"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="10 4 104 24"
    >
      <G transform="translate(10 4) scale(0.24)">
        <ThemedPath
          d={RIBBON_LOWER_PATH}
          color={props.color}
          colorClassName={props.colorClassName}
          fill="currentColor"
          fillOpacity={0.58}
        />
        <ThemedPath
          d={RIBBON_UPPER_PATH}
          color={props.color}
          colorClassName={props.colorClassName}
          fill="currentColor"
          fillOpacity={0.92}
        />
      </G>
      <ThemedPath
        d="M50.86 9.64A9 9 0 1 0 50.86 22.36"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.9}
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
        strokeWidth={2.9}
      />
      <ThemedPath
        d="M79.5 25V7H86.2A4.8 4.8 0 0 1 86.2 16.6H79.5M85.2 16.6L91.5 25"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.9}
      />
      <ThemedPath
        d="M96.5 25L103.5 7L110.5 25M98.8 19.6H108.2"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2.9}
      />
    </Svg>
  );
}
