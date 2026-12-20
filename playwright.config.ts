import { defineConfig, devices } from "@playwright/test";

// The dev server must already be running through devport (see AGENTS.md):
//   devport run -n shading-forms -- bunx vite dev --port {port} --strictPort --host 0.0.0.0
// It prints the leased port; pass it in as BASE_URL when running these tests.
export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  // One browser at a time: software-rendered WebGL takes a lot of memory,
  // and several at once crash on a small machine.
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.BASE_URL,
    // Recording a trace for every test holds many WebGL screenshots in
    // memory, which crashes software-rendered Chromium on a small machine.
    trace: "on-first-retry",
    // Headless Chromium has no GPU; SwiftShader gives it WebGL for the drawing.
    launchOptions: {
      args: [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
