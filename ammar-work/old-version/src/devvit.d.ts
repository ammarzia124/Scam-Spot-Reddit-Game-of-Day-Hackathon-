// src/devvit.d.ts
// JSX type declarations for Devvit-specific elements (blocks, webview, text, etc.)
// Devvit uses its own JSX factory (Devvit.createElement) not React's.
/* eslint-disable */
declare namespace JSX {
  interface IntrinsicElements {
    // Allow any Devvit block element without strict typing.
    // Devvit's block JSX is not publicly typed in @devvit/public-api 0.15.6.
    [key: string]: any;
  }
}
