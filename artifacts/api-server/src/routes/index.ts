import { Router, type IRouter } from "express";
import healthRouter from "./health";
import servicesRouter from "./services";
import logsRouter from "./logs";
import statsRouter from "./stats";
import demoRouter from "./demo";

const router: IRouter = Router();

router.use(healthRouter);
router.use(demoRouter);
router.use(servicesRouter);
router.use(logsRouter);
router.use(statsRouter);

export default router;
