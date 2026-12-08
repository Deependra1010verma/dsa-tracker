import { Component, type ReactNode } from "react";

export class NarrationBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="status">
        Narration controls could not load. You can keep using the visual lesson.
      </p>
    ) : (
      this.props.children
    );
  }
}
