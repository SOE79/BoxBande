import next from "eslint-config-next/core-web-vitals";
const config = [
  ...next,
  { ignores: [".next/**", "next-env.d.ts", "test-results/**", "public/sw.js"] },
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
