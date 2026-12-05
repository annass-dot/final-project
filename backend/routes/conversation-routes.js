const express = require("express");
const c = require("../controllers/conversation-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get("/", c.getMyConversations);
router.post("/", v.startConversation, c.startConversation);
router.get("/:id/messages", v.idParam, v.listQuery, c.getMessages);
router.post("/:id/messages", v.message, c.sendMessage);

module.exports = router;
