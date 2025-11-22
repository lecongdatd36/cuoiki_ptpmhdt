const jwt = require("jsonwebtoken");

exports.auth = (roles = []) => {
    return (req, res, next) => {
        const header = req.headers.authorization;

        console.log('=== AUTH MIDDLEWARE ===');
        console.log('Path:', req.path);
        console.log('Method:', req.method);
        console.log('Authorization header:', header);
        console.log('Required roles:', roles);

        if (!header) {
            console.log('No authorization header');
            return res.status(401).json({ message: "Thiếu token" });
        }

        try {
            const token = header.split(" ")[1];
            console.log('Token:', token);
            
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            console.log('Decoded user:', decoded);

            if (roles.length > 0 && !roles.includes(decoded.role)) {
                console.log('User role', decoded.role, 'not in required roles', roles);
                return res.status(403).json({ message: "Không có quyền" });
            }

            req.user = decoded;
            console.log('Auth successful for user:', decoded.email);
            next();

        } catch (err) {
            console.log('Token verification failed:', err.message);
            return res.status(401).json({ message: "Token không hợp lệ" });
        }
    };
};
