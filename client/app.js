
window.geoData = {
  gps: { lat: 20, lon: 77 },
  ip: { country: "India" }
};

navigator.geolocation.getCurrentPosition(
  (position) => {
    window.geoData.gps = {
      lat: position.coords.latitude,
      lon: position.coords.longitude
    };
    console.log("Geo Data:", window.geoData);
  },
  () => {
    console.log("Using fallback location");
  }
);


window.faceStatus = {
  status: "video_active",
  risk: "low",
  reason: "User present via video session"
};