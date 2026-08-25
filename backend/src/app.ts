import cors from "cors";
import express from "express";
import { config } from "./config";
import { apiRouter } from "./routes";

export const app = express();

app.use(cors({ origin: config.frontendOrigin }));
app.use(express.json());

app.use("/api", apiRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});
