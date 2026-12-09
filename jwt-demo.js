import jwt from "jsonwebtoken"
import { config } from "dotenv"

config()

const user = {
    id: "12345",
    name: "karthik",
    email: "karthik@gmail.com"
}

function jwtDemo() {
    const secret = process.env.JWT_SECRET_KEY || "jwt-demo-secret-change-me"

    const token = jwt.sign(
        {
            id: user.id,
            fullname: user.name,
            email: user.email
        },
        secret,
        {
            expiresIn: "1h"
        }
    )

    console.log("GENERATED JWT:");
    console.log(token);

    const decoded = jwt.verify(
        token,
        secret
    )

    console.log("VERIFIED TOKEN DATA:");
    console.log(decoded);
    console.log("USER ID:", decoded.id);
    console.log("USER NAME:", decoded.fullname);
    console.log("USER EMAIL:", decoded.email);

    try {
        const invalidToken = "231"
        jwt.verify(invalidToken, secret)
    } catch (error) {
        console.log("INVALID TOKEN")
    }
}

jwtDemo()