import { Router } from "express";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { checkRole } from "../middleware/rbac.middleware.js";
import { createProductController, deleteProductController, getAllProductsController, getProductByIdController, updateProductController, updateStockController } from "../controllers/productController.js";

const router=Router();

router.get("/",authenticateToken,checkRole("CUSTOMER","ADMIN"),getAllProductsController);
router.get("/:productId",authenticateToken,checkRole("CUSTOMER","ADMIN"),getProductByIdController);

router.post("/",authenticateToken,checkRole("ADMIN"),createProductController);
router.put("/:productId",authenticateToken,checkRole("ADMIN"),updateProductController);
router.delete("/:productId",authenticateToken,checkRole("ADMIN"),deleteProductController);

router.patch("/:productId/stock",authenticateToken,checkRole("ADMIN"),updateStockController);

export default router;