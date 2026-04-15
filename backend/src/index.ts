import { app } from "./app.js";
import { env } from "./config/env.js";
import { initializeAlertsStore } from "./services/admin.service.js";

async function start() {
  try {
    await initializeAlertsStore();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    // eslint-disable-next-line no-console
    console.warn(`Database unavailable, running in mock mode: ${message}`);
  }

  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend running on http://localhost:${env.PORT}`);
  });
}

void start();
