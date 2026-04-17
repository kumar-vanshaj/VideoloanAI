const socket = io("http://localhost:5000");

let localStream;
let peerConnection;
let pendingCandidates = [];

const servers = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

async function startCall() {
  console.log("Starting Call...");

  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    console.log(" Got local media stream");

    document.getElementById("localVideo").srcObject = localStream;

    peerConnection = createPeerConnection();

    localStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, localStream);
    });

    console.log(" Creating offer...");

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    console.log(" Sending offer");

    socket.emit("offer", offer);

  } catch (err) {
    console.error(" Error in startCall:", err);
  }
}

function createPeerConnection() {
  console.log("🟡 Creating PeerConnection");

  const pc = new RTCPeerConnection(servers);

  pc.ontrack = (event) => {
    console.log("📥 Remote stream received", event.streams);
    document.getElementById("remoteVideo").srcObject = event.streams[0];
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      console.log(" Sending ICE candidate");
      socket.emit("ice-candidate", event.candidate);
    }
  };

  pc.onconnectionstatechange = () => {
    console.log("Connection state:", pc.connectionState);
  };

  return pc;
}

socket.on("offer", async (offer) => {
  console.log(" OFFER received");

  peerConnection = createPeerConnection();

  localStream = await navigator.mediaDevices.getUserMedia({
    video: true,
    audio: true
  });

  console.log(" Got local stream (answer side)");

  document.getElementById("localVideo").srcObject = localStream;

  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  await peerConnection.setRemoteDescription(offer);
  console.log(" Remote description set (offer)");

  // 🔥 FLUSH ICE
  console.log(" Flushing ICE queue:", pendingCandidates.length);
  for (let c of pendingCandidates) {
    await peerConnection.addIceCandidate(c);
  }
  pendingCandidates = [];

  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);

  console.log(" Sending answer");

  socket.emit("answer", answer);
});

socket.on("answer", async (answer) => {
  console.log(" ANSWER received");

  await peerConnection.setRemoteDescription(answer);
  console.log(" Remote description set (answer)");

  console.log(" Flushing ICE queue:", pendingCandidates.length);
  for (let c of pendingCandidates) {
    await peerConnection.addIceCandidate(c);
  }
  pendingCandidates = [];
});

socket.on("ice-candidate", async (candidate) => {
  console.log(" ICE received");

  if (peerConnection && peerConnection.remoteDescription) {
    console.log("Adding ICE immediately");
    await peerConnection.addIceCandidate(candidate);
  } else {
    console.log(" Storing ICE for later");
    pendingCandidates.push(candidate);
  }
});

function endCall() {
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
  }

  if (peerConnection) {
    peerConnection.close();
  }

  document.getElementById("localVideo").srcObject = null;
  document.getElementById("remoteVideo").srcObject = null;

  console.log(" Call ended");
}