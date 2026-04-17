let lastDecision = null;
let mediaRecorder;
let chunks = [];

function startRecording() {
  if (!localStream) {
    alert("Start call first!");
    return;
  }

  chunks = [];

  
  document.getElementById("endCallBtn").style.display = "none";
  document.getElementById("downloadBtn").style.display = "none";

  mediaRecorder = new MediaRecorder(localStream);

  mediaRecorder.ondataavailable = (e) => {
    chunks.push(e.data);
  };

  mediaRecorder.start();
  console.log("🎙 Recording started");
}

function stopRecording() {
  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    alert("Recording not started!");
    return;
  }


  document.getElementById("output").innerText = " Processing your request";

  mediaRecorder.stop();

  mediaRecorder.onstop = () => {
    const blob = new Blob(chunks, { type: "audio/wav" });

    const formData = new FormData();
    formData.append("audio", blob, "audio.wav");
    formData.append("geo", JSON.stringify(window.geoData || {}));
    formData.append("face", JSON.stringify(window.faceStatus || {}));

    fetch("http://localhost:5000/upload", {
      method: "POST",
      body: formData
    })
    .then(res => res.json())
    .then(data => {
      console.log("FULL RESPONSE:", data);

      const d = data.decision;
      lastDecision = d;

      document.getElementById("output").innerHTML = `
        <h3>🧾 Loan Summary</h3>

        <p><b>Status:</b> 
          <span style="color:${d.decision === "approved" ? "#22c55e" : "#ef4444"}">
            ${d.decision.toUpperCase()}
          </span>
        </p>

        <p><b>Loan Amount:</b> ₹${d.loanAmount}</p>
        <p><b>Interest:</b> ${d.interest}%</p>
        <p><b>Risk:</b> ${d.risk}</p>

        <hr>

        <p><b> Job:</b> ${data.extracted.job}</p>
        <p><b> Income:</b> ₹${data.extracted.income}</p>

        <hr>

        <p><b> Reasons:</b></p>
        <ul>
          ${d.reasons.map(r => `<li>${r}</li>`).join("")}
        </ul>
      `;

      
      if (d && d.decision === "approved") {
        document.getElementById("endCallBtn").style.display = "inline-block";
        document.getElementById("downloadBtn").style.display = "inline-block";
      }

      if (d?.decision === "approved") {
        speak(`Your loan of ${d.loanAmount} is approved`);
      } else {
        speak("Your loan request is rejected");
      }
    })
    .catch(err => {
      console.error(err);
      speak("Something went wrong");
    });
  };
}

function speak(text) {
  const utterance = new SpeechSynthesisUtterance(text);
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}

function downloadTerms() {
  if (!lastDecision || lastDecision.decision !== "approved") {
    alert("Loan not approved yet!");
    return;
  }

  const emi = Math.round(
    (lastDecision.loanAmount * lastDecision.interest) / 1200
  );

  const content = `
LOAN APPROVAL SUMMARY

Loan Amount: ${lastDecision.loanAmount}
Interest Rate: ${lastDecision.interest}%
Estimated EMI: ${emi}
Tenure: 12 months

Risk Level: ${lastDecision.risk}

Reasons:
${lastDecision.reasons.join(", ")}

Thank you for choosing our service.
`;

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "loan_terms.txt";
  a.click();
}