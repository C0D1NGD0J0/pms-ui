"use client";

export default function OfflinePage() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "2rem",
        textAlign: "center",
        fontFamily: "Roboto, sans-serif",
      }}
    >
      <i
        className="bx bx-wifi-off"
        style={{ fontSize: "4rem", color: "#7d8da1", marginBottom: "1rem" }}
      />
      <h1
        style={{ fontSize: "1.5rem", color: "#124e66", margin: "0 0 0.5rem" }}
      >
        You&apos;re Offline
      </h1>
      <p style={{ fontSize: "1rem", color: "#7d8da1", maxWidth: "30rem" }}>
        It looks like you&apos;ve lost your internet connection. Your data is
        safe — check your connection and try again.
      </p>
      <button
        onClick={() => window.location.reload()}
        style={{
          marginTop: "1.5rem",
          padding: "0.75rem 2rem",
          background: "#124e66",
          color: "#fff",
          border: "none",
          borderRadius: "999px",
          fontSize: "1rem",
          cursor: "pointer",
        }}
      >
        Try Again
      </button>
    </div>
  );
}
