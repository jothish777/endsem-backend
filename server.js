import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.BACKEND_PORT || 4000;

app.use(cors());
app.use(express.json());

const users = [
  {
    id: 1,
    username: "admin",
    password: "admin123",
    fullName: "Admin User",
    email: "admin@smartcity.local",
    role: "admin",
  },
];

const tokens = new Map();
const issues = [
  {
    id: "#48291",
    type: "Pothole",
    desc: "Large pothole near bus stop, Main Street",
    status: "resolved",
    time: "3 days ago",
    owner: "admin",
  },
];

const createToken = (username) => `token-${username}-${Date.now()}`;

const authenticate = (req) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  const username = tokens.get(token);
  return users.find((user) => user.username === username) || null;
};

app.get("/", (req, res) => {
  return res.json({ message: "Smart City Backend API", version: "1.0", status: "running" });
});

app.get("/api/health", (req, res) => {
  return res.json({ status: "ok" });
});

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  const user = users.find((u) => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  const token = createToken(user.username);
  tokens.set(token, user.username);
  return res.json({ user: { username: user.username, email: user.email, fullName: user.fullName, role: user.role }, token });
});

app.post("/api/auth/register", (req, res) => {
  const { fullName, email, username, password, phone, city } = req.body;

  if (!fullName || !email || !username || !password || !phone || !city) {
    return res.status(400).json({ message: "All registration fields are required" });
  }

  if (users.some((user) => user.username === username)) {
    return res.status(409).json({ message: "Username already exists" });
  }

  const newUser = {
    id: users.length + 1,
    username,
    password,
    fullName,
    email,
    phone,
    city,
    role: "citizen",
  };
  users.push(newUser);

  return res.status(201).json({ user: { username, fullName, email, role: "citizen" }, message: "Registration successful" });
});

app.post("/api/auth/forgot-password", (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }
  if (!users.some((user) => user.email === email)) {
    return res.status(404).json({ message: "Email not found" });
  }
  return res.json({ message: "Password reset link sent to your email" });
});

app.get("/api/issues/my", (req, res) => {
  const user = authenticate(req);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const reports = issues.filter((issue) => issue.owner === user.username).map((issue) => ({
    id: issue.id,
    type: issue.type,
    desc: issue.desc,
    status: issue.status,
    time: issue.time,
  }));

  return res.json({ reports });
});

app.post("/api/issues", (req, res) => {
  const user = authenticate(req);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { type, description, location, citizenName, email } = req.body;
  if (!type || !description || !email) {
    return res.status(400).json({ message: "Type, description, and email are required" });
  }

  const issue = {
    id: `#${Math.floor(10000 + Math.random() * 90000)}`,
    type: type.charAt(0).toUpperCase() + type.slice(1),
    desc: description,
    status: "submitted",
    time: "Just now",
    owner: user.username,
    location: location || "Unknown",
    citizenName: citizenName || user.fullName || user.username,
    email,
  };
  issues.unshift(issue);
  return res.status(201).json({ issue });
});

app.get("/api/admin/stats", (req, res) => {
  const user = authenticate(req);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  return res.json({
    stats: [
      { title: "City Locations", value: "3", subtitle: "Active locations", color: "#2563eb", bg: "rgba(37,99,235,0.1)" },
      { title: "Public Services", value: "6", subtitle: "Total services", color: "#10b981", bg: "rgba(16,185,129,0.1)" },
      { title: "Open Issues", value: "12", subtitle: "Pending resolution", color: "#ef4444", bg: "rgba(239,68,68,0.1)" },
      { title: "New Feedback", value: "8", subtitle: "From citizens", color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
    ],
  });
});

app.listen(PORT, () => {
  console.log(`Backend server running at http://localhost:${PORT}`);
});
