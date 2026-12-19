// The production Cora Codes mark, shown wherever GitHub or other integrations refer to the app.
import { CoraEmblem } from "./CoraWordmark";

export function T3AppIcon(props: { readonly className?: string }) {
  return <CoraEmblem aria-hidden className={props.className} />;
}
