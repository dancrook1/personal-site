import "react";

// Lets style props set CSS custom properties, e.g. style={{ "--tint": "#8fa9d6" }}.
declare module "react" {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
