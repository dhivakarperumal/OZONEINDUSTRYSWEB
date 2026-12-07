import "dotenv/config";
import cors from "cors";
import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import userRouter from "./src/routers/userRouter.js";

const app = express();
const port = Number(process.env.PORT) || 5000;
const host = process.env.HOST || "127.0.0.1";
const uploadsDirectory = join(dirname(fileURLToPath(import.meta.url)), "uploads");

app.use(cors({ origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/ }));
app.use(express.json({ limit: "10kb" }));
app.use("/uploads", express.static(uploadsDirectory));
app.use("/api/users", userRouter);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/videos", (_request, response) => {
  response.json([]);
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error." });
});

app.listen(port, host, () => {
  console.log(`Backend listening at http://${host}:${port}`);
});