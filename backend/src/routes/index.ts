import { Router } from "express";
import { alertsRouter } from "./alerts";
import { companiesRouter } from "./companies";
import { disclosuresRouter } from "./disclosures";
import { settingsRouter } from "./settings";
import { signalsRouter } from "./signals";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => res.json({ status: "ok" }));
apiRouter.use("/signals", signalsRouter);
apiRouter.use("/disclosures", disclosuresRouter);
apiRouter.use("/alerts", alertsRouter);
apiRouter.use("/settings", settingsRouter);
apiRouter.use("/companies", companiesRouter);
