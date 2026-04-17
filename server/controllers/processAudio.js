const { exec } = require("child_process");

function getDecision(data) {
  let score = 0;
  let reasons = [];

  if (!data.consent) {
    return {
      decision: "rejected",
      risk: "high",
      score: 0,
      loanAmount: 0,
      interest: 0,
      reasons: ["No consent"]
    };
  }

  score += 30;
  reasons.push("Consent verified");

  if (data.income > 50000) {
    score += 40;
    reasons.push("High income");
  } else if (data.income > 30000) {
    score += 30;
    reasons.push("Moderate income");
  } else if (data.income > 20000) {
    score += 10;
    reasons.push("Low income");
  } else {
    return {
      decision: "rejected",
      risk: "high",
      score: 0,
      loanAmount: 0,
      interest: 0,
      reasons: ["Income too low"]
    };
  }

  if (data.job === "engineer" || data.job === "teacher") {
    score += 20;
    reasons.push("Stable profession");
  }

  let decision = "approved";
  let risk = score > 70 ? "low" : "medium";
  let loanAmount = score > 70 ? 200000 : 150000;
  let interest = score > 70 ? 10 : 12;

  return {
    decision,
    risk,
    score,
    loanAmount,
    interest,
    reasons
  };
}

function verifyGeo(geo) {
  let result = {
    status: "verified",
    risk: "low",
    reasons: []
  };

  if (geo.gps && geo.gps.lat) {
    if (
      geo.gps.lat >= 6 && geo.gps.lat <= 37 &&
      geo.gps.lon >= 68 && geo.gps.lon <= 97
    ) {
      result.reasons.push("GPS within India");
    } else {
      result.status = "suspicious";
      result.risk = "medium";
      result.reasons.push("GPS outside India");
    }
  } else {
    result.status = "missing";
    result.risk = "medium";
    result.reasons.push("GPS not available");
  }

  if (geo.ip && geo.ip.country !== "India") {
    result.status = "suspicious";
    result.risk = "high";
    result.reasons.push("IP mismatch");
  } else {
    result.reasons.push("IP within India");
  }

  return result;
}

module.exports = (req, res) => {
  const filePath = req.file.path;

  exec(`python ../ai-service/stt.py ${filePath}`, (err, transcript) => {
    if (err) return res.status(500).send("STT error");

    transcript = transcript.trim();

    exec(`python ../ai-service/extract.py "${transcript}"`, (err2, structured) => {
      if (err2) return res.status(500).send("Extraction error");

      const extractedData = JSON.parse(structured);

      const geo = JSON.parse(req.body.geo || "{}");
      const face = JSON.parse(req.body.face || "{}");

      const geoCheck = verifyGeo(geo);
      const decision = getDecision(extractedData);

      
      if (!decision.reasons) decision.reasons = [];

      
      if (geoCheck.risk === "high") {
        decision.risk = "high";
        decision.reasons.push("Location anomaly detected");
      } else if (geoCheck.risk === "medium") {
        decision.reasons.push("Location partially verified");
      }

      if (face && face.risk === "high") {
        decision.risk = "high";
        decision.reasons.push(face.reason);
      }

      res.json({
        transcript,
        extracted: extractedData,
        decision,
        geo: geoCheck,
        face
      });
    });
  });
};