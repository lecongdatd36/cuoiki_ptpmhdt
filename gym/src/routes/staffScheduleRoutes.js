const router = require("express").Router();
const controller = require("../controllers/staffScheduleController");
const { auth } = require("../middleware/auth");

router.get("/", auth(["ADMIN", "STAFF"]), controller.list);
router.post("/", auth(["ADMIN"]), controller.create);
router.put("/:id", auth(["ADMIN"]), controller.update);
router.delete("/:id", auth(["ADMIN"]), controller.remove);

module.exports = router;