import jwt from "jsonwebtoken";

export const generateTokenAndSetCookie = (userId, res) => {
    const token = jwt.sign({userId}, process.env.JWT_SECRET, {expiresIn: "7d"})

        res.cookie("jwt-netflix", token, {
            maxAge: 7 * 24 * 60 * 60 * 1000, //7days
            httpOnly:true,
            sameSite: "strict",
            secure: process.env.NODE_ENV !== "development"
        })
    
        return token
}