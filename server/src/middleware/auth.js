import { runWithDbRole } from "../db.js";

export function authenticate(req, res, next) {
    if (!req.session?.user) {
        return res.status(401).json({
            error: "Oturum açmanız gerekiyor."
        });
    }

    try {
        return runWithDbRole(
            req.session.user.duty,
            next
        );
    }
    catch (err) {
        console.error(err);

        return res.status(403).json({
            error: "Geçersiz kullanıcı rolü."
        });
    }
}