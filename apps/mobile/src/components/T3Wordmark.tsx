import type { ColorValue } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedCircle = withUniwind(Circle);

export function T3Wordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 76 / 24;
  return (
    <Svg
      accessibilityLabel="Cora"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="38 4 76 24"
    >
      <ThemedPath
        d="M50.86 9.64A9 9 0 1 0 50.86 22.36"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3.2}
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
        strokeWidth={3.2}
      />
      <ThemedPath
        d="M79.5 25V7H86.2A4.8 4.8 0 0 1 86.2 16.6H79.5M85.2 16.6L91.5 25"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3.2}
      />
      <ThemedPath
        d="M96.5 25L103.5 7L110.5 25M98.8 19.6H108.2"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3.2}
      />
    </Svg>
  );
}
