import type Lenis from "lenis";

// The one smooth-scroll instance for the public site, shared by components.
let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};
export const getLenis = () => instance;
