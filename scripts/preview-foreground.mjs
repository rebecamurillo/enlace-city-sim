import net from "node:net";
import { preview } from "astro";

const previewPort = process.env.PREVIEW_PORT ?? "4321";
const port = Number(previewPort);

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(
    `preview-foreground: PREVIEW_PORT "${previewPort}" is not a valid port.`,
  );
  process.exit(1);
}

await new Promise((resolve) => {
  const probe = net.createServer();
  probe.once("error", () => {
    console.error(
      `preview-foreground: port ${port} is already in use (PREVIEW_PORT); refusing to start.`,
    );
    process.exit(1);
  });
  probe.once("listening", () => {
    probe.close(resolve);
  });
  probe.listen(port, "127.0.0.1");
});

const server = await preview({ server: { host: "127.0.0.1", port } });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
