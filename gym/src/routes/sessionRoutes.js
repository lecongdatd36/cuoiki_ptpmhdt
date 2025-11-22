const router = require("express").Router();
const controller = require("../controllers/sessionController");
const { auth } = require("../middleware/auth");

router.get("/", auth(["ADMIN", "STAFF"]), controller.list);
router.post("/", auth(["ADMIN", "STAFF"]), controller.create);
router.put("/:id", auth(["ADMIN", "STAFF"]), controller.update);
router.delete("/:id", auth(["ADMIN", "STAFF"]), controller.remove);
router.get("/member/:member_id", auth(["ADMIN", "STAFF"]), controller.getByMember);
router.get("/date/:date", auth(["ADMIN", "STAFF"]), controller.getByDate);

module.exports = router;