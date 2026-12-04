import { Router } from "express";
import { authenticate, requireFeature } from "../../../lib/middleware/authenticate";
import { libraryController } from "./library.controller";

const libraryRouter = Router();
libraryRouter.use(authenticate);
libraryRouter.use(requireFeature("library_management"));

libraryRouter.get("/barcodes", (req, res) => libraryController.getBarcodes(req, res));
libraryRouter.post("/barcodes", (req, res) => libraryController.postBarcodes(req, res));

libraryRouter.get("/books", (req, res) => libraryController.listBooks(req, res));
libraryRouter.post("/books", (req, res) => libraryController.createBook(req, res));
libraryRouter.post("/books/bulk-validate", (req, res) =>
  libraryController.bulkValidateBooks(req, res)
);
libraryRouter.post("/books/bulk-commit", (req, res) =>
  libraryController.bulkCommitBooks(req, res)
);
libraryRouter.get("/books/barcode/:barcode", (req, res) =>
  libraryController.getBookByBarcode(req, res)
);
libraryRouter.get("/books/:id", (req, res) => libraryController.getBookById(req, res));
libraryRouter.put("/books/:id", (req, res) => libraryController.updateBook(req, res));
libraryRouter.delete("/books/:id", (req, res) => libraryController.deleteBook(req, res));

libraryRouter.get("/categories", (req, res) => libraryController.listCategories(req, res));
libraryRouter.post("/categories", (req, res) => libraryController.createCategory(req, res));

libraryRouter.get("/stats", (req, res) => libraryController.getStats(req, res));

libraryRouter.get("/users", (req, res) => libraryController.listUsers(req, res));
libraryRouter.get("/users/search", (req, res) => libraryController.searchUsers(req, res));
libraryRouter.get("/users/:id/active-books", (req, res) =>
  libraryController.getUserActiveBooks(req, res)
);
libraryRouter.get("/users/:id/history", (req, res) =>
  libraryController.getUserHistory(req, res)
);

libraryRouter.get("/transactions", (req, res) =>
  libraryController.listTransactions(req, res)
);
libraryRouter.post("/transactions", (req, res) =>
  libraryController.createTransaction(req, res)
);
libraryRouter.get("/transactions/barcode/:barcode", (req, res) =>
  libraryController.getTransactionByBarcode(req, res)
);
libraryRouter.post("/transactions/:id/pay-fine", (req, res) =>
  libraryController.payFine(req, res)
);
libraryRouter.get("/transactions/:id", (req, res) =>
  libraryController.getTransactionById(req, res)
);

libraryRouter.get("/settings", (req, res) => libraryController.getSettings(req, res));
libraryRouter.put("/settings", (req, res) => libraryController.updateSettings(req, res));

export default libraryRouter;
