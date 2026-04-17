const express = require("express");
const multer = require("multer");
const processAudio = require("../controllers/processAudio");

const router = express.Router();
const upload = multer({
  storage: multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) => {
      cb(null, Date.now() + ".wav");
    }
  })
});

router.post("/upload", upload.single("audio"), processAudio);

module.exports = router;