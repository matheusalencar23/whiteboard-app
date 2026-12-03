import { Component, Suspense, type ReactNode } from "react";

interface LazyPartProps {
  children: ReactNode;
  onError: () => void;
}

interface LazyPartState {
  failed: boolean;
}

export class LazyPart extends Component<LazyPartProps, LazyPartState> {
  state: LazyPartState = { failed: false };

  static getDerivedStateFromError(): LazyPartState {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}
