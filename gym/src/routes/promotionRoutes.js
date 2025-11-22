const router = require("express").Router();
const controller = require("../controllers/promotionController");
const { auth } = require("../middleware/auth");

router.get("/", auth(["ADMIN", "STAFF"]), controller.list);
router.post("/", auth(["ADMIN"]), controller.create);
router.put("/:id", auth(["ADMIN"]), controller.update);
router.delete("/:id", auth(["ADMIN"]), controller.remove);
router.post("/apply", auth(["ADMIN", "STAFF"]), controller.apply);

module.exports = router;