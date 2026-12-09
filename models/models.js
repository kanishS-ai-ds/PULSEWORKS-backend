import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        minlength: 3,
        trim: true
    },
    age: {
        type: Number,
        required: true,
        min: 1,
        max: 120
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        unique: true
    },
    passwordHash: {
        type: String,
        select: false
    },
    role: {
        type: String,
        required: true,
        default: "student",
        enum: ["student", "faculty"],
        lowercase: true,
        trim: true
    },
    imageUrl: {
        type: String,
        default: ""
    },
    imagePublicId: {
        type: String,
        default: ""
    }
}, { timestamps: true });

userSchema.set("toJSON", {
    transform(_document, returnedObject) {
        delete returnedObject.passwordHash;
        delete returnedObject.__v;
        return returnedObject;
    }
});

const User = mongoose.model("User", userSchema);

export default User;

