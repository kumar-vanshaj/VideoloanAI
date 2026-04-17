const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const uploadRoute = require("./routes/upload");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  socket.on("offer", (data) => socket.broadcast.emit("offer", data));
  socket.on("answer", (data) => socket.broadcast.emit("answer", data));
  socket.on("ice-candidate", (data) => socket.broadcast.emit("ice-candidate", data));
});

app.use("/", uploadRoute);

server.listen(5000, () => console.log("Server running on 5000"));
