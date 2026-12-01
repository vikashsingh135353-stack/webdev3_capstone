// three.js is large, so each view is loaded only when a page needs it.
import { Component, Suspense, lazy } from 'react';

const views = {
  constellation: lazy(() => import('./TagConstellation.jsx')),
  skyline: lazy(() => import('./TagSkyline.jsx')),
  lanterns: lazy(() => import('./WaitingLanterns.jsx')),
};

// A failed 3D view should never take the rest of the page with it.
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p className="stage__message">The 3D view could not load.</p> : this.props.children;
  }
}

export default function Scene({ view, ...props }) {
  const View = views[view];
  return (
    <SceneBoundary>
      <Suspense fallback={<p className="stage__message">Drawing the 3D view</p>}>
        <View {...props} />
      </Suspense>
    </SceneBoundary>
  );
}
