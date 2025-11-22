const express = require("express");
const cors = require("cors");
const path = require("path");
const app = express();
const authRoutes = require("./routes/authRoutes")
const planRoutes = require("./routes/planRoutes");
const memberRoutes = require("./routes/memberRoutes");
const staffRoutes = require("./routes/staffRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const promotionRoutes = require("./routes/promotionRoutes");
const staffScheduleRoutes = require("./routes/staffScheduleRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const checkInRoutes = require("./routes/checkInRoutes");
const statisticsRoutes = require("./routes/statisticsRoutes");
const productRoutes = require("./routes/productRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const workoutScheduleRoutes = require("./routes/workoutScheduleRoutes");
const facilityRoutes = require("./routes/facilityRoutes");
// CORS configuration
const corsOptions = {
    origin: function (origin, callback) {
        // Cho phép tất cả origins trong development
        if (process.env.NODE_ENV === 'development') {
            callback(null, true);
        } else {
            // Trong production, chỉ cho phép origins cụ thể
            const allowedOrigins = ['http://localhost:3000', 'http://localhost:8080'];
            if (!origin || allowedOrigins.indexOf(origin) !== -1) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    console.log(`Headers: ${JSON.stringify(req.headers)}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log(`Body: ${JSON.stringify(req.body)}`);
    }
    next();
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/staff-schedules", staffScheduleRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/check-ins", checkInRoutes);
app.use("/api/statistics", statisticsRoutes);
app.use("/api/products", productRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/workout-schedules", workoutScheduleRoutes);
app.use("/api/facilities", facilityRoutes);
// Serve admin dashboard and all admin pages
app.get(/\/admin(\/.*)?/, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Serve workout schedule page
app.get('/workout-schedule', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/workout-schedule.html'));
});

app.get("/", (req, res) => {
    res.send("Gym Backend Running... Access admin at /admin");
});

module.exports = app;