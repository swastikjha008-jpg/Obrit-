// Adapted from the Orbit variant at https://21st.dev/@theshanelevine/components/loading-state
const order = [0, 1, 2, 5, 8, 7, 6, 3];

export function LoadingState() {
  return (
    <div className="scene-status" role="status">
      <span className="pixel-loader" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} style={{ animationDelay: `${order.indexOf(index) * 110}ms`, animationName: index === 4 ? "none" : undefined }} />
        ))}
      </span>
      Loading galaxy…
    </div>
  );
}
