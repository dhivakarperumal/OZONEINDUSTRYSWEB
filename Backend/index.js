import "dotenv/config";
import cors from "cors";
import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import categoryRouter from "./src/routers/categoryRouter.js";
import galleryRouter from "./src/routers/galleryRouter.js";
import productRouter from "./src/routers/productRouter.js";
import publicProductRouter from "./src/routers/publicProductRouter.js";
import reviewRouter from "./src/routers/reviewRouter.js";
import adminReviewRouter from "./src/routers/adminReviewRouter.js";
import serviceRouter from "./src/routers/serviceRouter.js";
import publicServiceRouter from "./src/routers/publicServiceRouter.js";
import publicGalleryRouter from "./src/routers/publicGalleryRouter.js";
import publicCategoryRouter from "./src/routers/publicCategoryRouter.js";
import userRouter from "./src/routers/userRouter.js";
import adminUserRouter from "./src/routers/adminUserRouter.js";
import { bannersRouter, videosRouter } from "./src/routers/marketingRouter.js";
import contactRouter from "./src/routers/contactRouter.js";
import adminContactRouter from "./src/routers/adminContactRouter.js";
import customerRouter from "./src/routers/customerRouter.js";
import documentProfileRouter from "./src/routers/documentProfileRouter.js";
import quotationRouter from "./src/routers/quotationRouter.js";
import savedQuotationRouter from "./src/routers/savedQuotationRouter.js";
import receiptRouter from "./src/routers/receiptRouter.js";
import quotationProductsRouter from "./src/routers/quotationProductsRouter.js";
import codeSettingsRouter from "./src/routers/codeSettingsRouter.js";

const app = express();
const port = Number(process.env.PORT) || 5000;
const host = process.env.HOST || "127.0.0.1";
const uploadsDirectory = join(dirname(fileURLToPath(import.meta.url)), "uploads");

app.use(cors({ origin: /^http:\/\/(localhost|127\.0\.0\.1):\d+$/ }));
app.use(express.json({ limit: "64kb" }));
app.use("/uploads", express.static(uploadsDirectory));
app.use("/api/users", userRouter);
app.use("/api/admin/users", adminUserRouter);
app.use("/api/contact", contactRouter);
app.use("/api/admin/contact", adminContactRouter);
app.use("/api/admin/customers", customerRouter);
app.use("/api/admin/document-profile", documentProfileRouter);
app.use("/api/admin/quotations", quotationRouter);
app.use("/api/admin/saved-quotations", savedQuotationRouter);
app.use("/api/admin/receipts", receiptRouter);
app.use("/api/quotationproducts", quotationProductsRouter);
app.use("/api/admin/code-settings", codeSettingsRouter);
app.use("/api/admin/categories", categoryRouter);
app.use("/api/admin/gallery", galleryRouter);
app.use("/api/admin/products", productRouter);
app.use("/api/products", publicProductRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/admin/reviews", adminReviewRouter);
app.use("/api/admin/services", serviceRouter);
app.use("/banners", bannersRouter);
app.use("/videos", videosRouter);
app.use("/api/services", publicServiceRouter);
app.use("/api/gallery", publicGalleryRouter);
app.use("/api/categories", publicCategoryRouter);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ message: "Internal server error." });
});

app.listen(port, host, () => {
  console.log(`Backend listening at http://${host}:${port}`);
});