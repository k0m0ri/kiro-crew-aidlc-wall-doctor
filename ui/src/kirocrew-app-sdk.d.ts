// Minimal hand-written typings for the parts of the SDK used here.
// @kirocrew/app-sdk is not on npm: the dashboard host provides it at runtime.
// TODO: replace with the host-generated file:
//   curl --fail -o ui/src/kirocrew-app-sdk.d.ts http://localhost:5476/vendor/kirocrew-app-sdk.d.ts
declare module "@kirocrew/app-sdk" {
  /** Permission-scoped client (`permissions.api`); only the methods used here. */
  export interface AppApiClient {
    get<T = unknown>(path: string, init?: RequestInit): Promise<T>;
    post<T = unknown>(
      path: string,
      body?: unknown,
      init?: RequestInit,
    ): Promise<T>;
  }
  export function useAppApi(): AppApiClient;
  /** Subscribe to a Gateway WebSocket event (`permissions.events`). */
  export function useAppEvents(
    event: string,
    cb: (data: unknown) => void,
  ): () => void;
}

declare module "@kirocrew/app-sdk/ui" {
  import type { ReactNode } from "react";
  export function PageHeader(props: {
    title: ReactNode;
    subtitle?: string;
    actions?: ReactNode;
  }): JSX.Element;
  /** `colorClass` is a host utility class (e.g. `text-ok-text`) for the value. */
  export function StatCard(
    props: {
      label: string;
      value?: string | number | null;
      accent?: boolean;
      colorClass?: string;
      title?: string;
      className?: string;
    } & Record<`data-${string}`, string>,
  ): JSX.Element;
  export function Card(props: { children?: ReactNode }): JSX.Element;
  export function CardTitle(props: { children?: ReactNode }): JSX.Element;
  export function Badge(props: { children?: ReactNode }): JSX.Element;
  export function Btn(props: {
    children?: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }): JSX.Element;
}
