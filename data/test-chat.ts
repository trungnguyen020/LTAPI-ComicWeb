async function test() {
  try {
    const res = await fetch("http://0.0.0.0:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Hello", history: [] })
    });
    console.log("Status:", res.status);
    console.log("Response Text:", await res.text());
  } catch(e) {
    console.error(e);
  }
}
test();