// Minimal hand-written typings for the parts of the SDK used here.
// @kirocrew/app-sdk is not on npm: the dashboard host provides it at runtime.
// TODO: replace with the host-generated file:
//   curl --fail -o ui/src/kirocrew-app-sdk.d.ts http://localhost:5476/vendor/kirocrew-app-sdk.d.ts
declare module "@kirocrew/app-sdk/ui" {
  import type { ReactNode } from "react";
  export function PageHeader(props: {
    title: string;
    subtitle?: string;
  }): JSX.Element;
  export function Card(props: { children?: ReactNode }): JSX.Element;
  export function CardTitle(props: { children?: ReactNode }): JSX.Element;
  export function Badge(props: { children?: ReactNode }): JSX.Element;
  export function Btn(props: {
    children?: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }): JSX.Element;
}
