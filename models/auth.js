const mongoose = require("mongoose");

const authSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    photo: {
        type: String,
        default: "/images/default.png"
    },

     otp: {
        type: String,
        default: null
    },

    otpExpiry: {
        type: Date,
        default: null
    }
});

module.exports = mongoose.model("Auth", authSchema);