declare module "@neondatabase/neon-js/auth/next/server" {
  // Type shim for untyped third-party module — `any` is intentional here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const createNeonAuth: (...args: any[]) => any;
}
