import bcrypt from "bcrypt"
const password = "hello@123"

async function passwordDemo() {
    const hashedPassword = await bcrypt.hash(password, 10)
    console.log("Original password:", password);
    console.log("Hashed password:", hashedPassword)

    const isMatch = await bcrypt.compare(password, hashedPassword)
    console.log("Matched password:", isMatch)

    const isWrongMatch = await bcrypt.compare("llsubdifz", hashedPassword)
    console.log("Is wrong password:", isWrongMatch)
}

passwordDemo()