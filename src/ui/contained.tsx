"use client";

import type { ReactNode } from "react";
import { Component } from "react";

interface ContainedProps {
  /** What stands in its place once it could not be drawn. */
  readonly fallback: ReactNode;
  readonly children: ReactNode;
}

interface ContainedState {
  readonly failed: boolean;
}

/**
 * A part of the page drawn on its own, so that when it cannot be the rest of
 * the page goes on without it. Its code may be fetched only once it is first
 * wanted, and not arrive: the connection gone by then, or a newer version of
 * the site put up meanwhile. Uncontained, that took the whole page down, and
 * whatever was being planned on it with it.
 *
 * A class, as only a class can catch what its children throw as they are drawn.
 */
export class Contained extends Component<ContainedProps, ContainedState> {
  override state: ContainedState = { failed: false };

  static getDerivedStateFromError(): ContainedState {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
