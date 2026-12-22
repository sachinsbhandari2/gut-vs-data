"use client";

export default function Problem() {
  return (
    <div className="jumbo">
      <h2>Can’t load the games</h2>
      <p>The database didn’t answer, so nothing is shown rather than guessing.</p>
      <div className="row lock"><button className="go" onClick={() => window.location.reload()}>Try again</button></div>
    </div>
  );
}
