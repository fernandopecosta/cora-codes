import type { ImgHTMLAttributes, SVGProps } from "react";

import coraIconUrl from "~/assets/cora-icon.webp";

export type CoraEmblemProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src">;

export function CoraEmblem({ alt = "", ...props }: CoraEmblemProps) {
  return <img {...props} alt={alt} decoding="async" draggable={false} src={coraIconUrl} />;
}

export function CoraWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} fill="none" viewBox="0 0 114 32" xmlns="http://www.w3.org/2000/svg">
      <image height="29" href={coraIconUrl} width="29" x="1.5" y="1.5" />
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.85">
        <path d="M50.86 9.64A9 9 0 1 0 50.86 22.36" />
        <circle cx="64.5" cy="16" r="9" />
        <path d="M79.5 25V7H86.2A4.8 4.8 0 0 1 86.2 16.6H79.5M85.2 16.6L91.5 25" />
        <path d="M96.5 25L103.5 7L110.5 25M98.8 19.6H108.2" />
      </g>
    </svg>
  );
}
