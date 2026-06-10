require("dotenv").config();  // Load environment variables from .env file

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");


// GOOGLE AUTH
const passport = require("passport");
const GoogleStrategy =
    require("passport-google-oauth20").Strategy;

// =========================
// OTP FUNCTION
// =========================

function generateOTP() {
    return Math.floor(
        100000 + Math.random() * 900000
    ).toString();
}

const User = require("./models/users");
const Auth = require("./models/auth");

const app = express();

app.set("view engine", "ejs");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Public Folder Access
app.use(express.static("public"));

// Session
app.use(
    session({
        secret: "crudsecret",
        resave: false,            // Don't save session if unmodified  
        saveUninitialized: false // Don't create session until something stored
    })
);

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
    done(null, user.email);
});

passport.deserializeUser(async (email, done) => {

    const user =
        await Auth.findOne({ email });

    done(null, user);

});

// =========================
// MULTER CONFIGURATION
// =========================

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, "public/images");
    },

    filename: (req, file, cb) => {
        cb(
            null,
            Date.now() + // Unique Filename
            path.extname(file.originalname)
        );
    }

});

const upload = multer({
    storage: storage
});

// =========================
// DATABASE CONNECTION
// =========================

mongoose
    .connect(
        "mongodb://127.0.0.1:27017/crudDB"
    )
    .then(() => {
        console.log("MongoDB Connected");
    })
    .catch((err) => {
        console.log(err);
    });

console.log("ID =", process.env.GOOGLE_CLIENT_ID);
console.log("SECRET =", process.env.GOOGLE_CLIENT_SECRET);

// =========================.
// GOOGLE STRATEGY
// =========================.

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: "http://localhost:3000/auth/google/callback"
        },

        async (
            accessToken,
            refreshToken,
            profile,
            done
        ) => {

            const email =
                profile.emails[0].value;

            let user =
                await Auth.findOne({
                    email
                });

            if (!user) {

                user =
                    await Auth.create({

                        email,

                        password: "google-login",

                        photo:
                            profile.photos[0].value

                    });

            }

            return done(null, user);

        }
    )
);

// =========================
// LOGIN MIDDLEWARE
// =========================

function isLoggedIn(req, res, next) {

    if (req.session.user) {
        next();
    } else {
        res.redirect("/login");
    }

}

// =========================
// REGISTER
// =========================

app.get("/register", (req, res) => {

    res.render("register");

});

app.post("/register", async (req, res) => {

    console.log(req.body);

    const { email, password } = req.body;

    // Email Validation
    const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        return res.send("Invalid Email");
    }

    const userExists =
        await Auth.findOne({
            email
        });

    if (userExists) {
        return res.send(
            "User already exists"
        );
    }

    const hash =
        await bcrypt.hash(password, 10);

    await Auth.create({
        email,

        password: hash,

        // Default Profile Photo
        photo: "/images/default.png"

    });

    res.redirect("/login");
});

// =========================
// LOGIN
// =========================

app.get("/login", (req, res) => {

    res.render("login");

});

app.post("/login", async (req, res) => {

    const { email, password } = req.body;

    const user =
        await Auth.findOne({
            email
        });

    if (!user) {
        return res.send(
            "User not found"
        );
    }

    const match =
        await bcrypt.compare(
            password,
            user.password
        );

    if (!match) {
        return res.send(
            "Wrong Password"
        );
    }

    const otp = generateOTP();

    await Auth.findOneAndUpdate(
        { email },
        {
            otp,
            otpExpiry:
                Date.now() + 30 * 1000
        }
    );

    console.log("================================");
    console.log("EMAIL:", email);
    console.log("OTP:", otp);
    console.log("================================");

    req.session.pendingUser = email;
    
    res.redirect("/verify-otp");

});

// =========================
// LOGOUT
// =========================

app.get("/logout", (req, res) => {

    req.session.destroy(() => {

        res.redirect("/login");

    });

});


// =========================
// GOOGLE LOGIN
// =========================

app.get(
    "/auth/google",
    passport.authenticate(
        "google",
        {
        scope: ["profile", "email"],
        prompt: "select_account"
        }
    )
);

app.get(
    "/auth/google/callback",

    passport.authenticate(
        "google",
        {
            failureRedirect: "/login"
        }
    ),

    async (req, res) => {

        const otp = generateOTP();

        await Auth.findOneAndUpdate(
            {
                email: req.user.email
            },
            {
                otp,
                otpExpiry:
                    Date.now() + 30 * 1000
            }
        );

        console.log("================================");
        console.log("EMAIL:", req.user.email);
        console.log("OTP:", otp);
        console.log("================================");

        req.session.pendingUser =
        req.user.email;
        
        res.redirect("/verify-otp");

    }
);

// =========================
// OTP PAGE
// =========================

app.get("/verify-otp", (req, res) => {

    if (!req.session.pendingUser) {
        return res.redirect("/login");
    }

    res.render("otp");
});

// =========================
// OTP VERIFY
// =========================

app.post("/verify-otp", async (req, res) => {

    const { otp } = req.body;

    const email =
        req.session.pendingUser;

    const user =
        await Auth.findOne({
            email
        });

    if (!user) {
        return res.send("User Not Found");
    }

    if (user.otp !== otp) {
        return res.send("Invalid OTP");
    }

    if (user.otpExpiry < Date.now()) {
        return res.send("OTP Expired");
    }

    user.otp = null;
    user.otpExpiry = null;

    await user.save();

    req.session.user = email;

    delete req.session.pendingUser;

    res.redirect("/");
});

// RESAND OTP
app.get("/resend-otp", async (req, res) => {

    const email =
        req.session.pendingUser;

    if (!email) {
        return res.redirect("/login");
    }

    const otp =
        generateOTP();

    await Auth.findOneAndUpdate(
        { email },
        {
            otp,
            otpExpiry:
                Date.now() +
                30 * 1000
        }
    );

    console.log("================================");
    console.log("RESEND OTP");
    console.log("EMAIL:", email);
    console.log("OTP:", otp);
    console.log("================================");

    res.redirect("/verify-otp");
});

// =========================
// HOME PAGE
// =========================

app.get(
    "/",
    isLoggedIn,
    async (req, res) => {

        const users =
            await User.find({

                owner:
                    req.session.user

            });

        const authUser =
            await Auth.findOne({

                email:
                    req.session.user

            });

        res.render("index", {

            users,

            email:
                req.session.user,

            photo:
                authUser.photo

        });

    }
);

// =========================
// PROFILE PHOTO UPLOAD
// =========================

app.post(
    "/profile/upload",
    isLoggedIn,
    upload.single("photo"),
    async (req, res) => {

        if (!req.file) {

            return res.redirect("/");

        }

        await Auth.findOneAndUpdate(

            {
                email:
                    req.session.user
            },

            {
                photo:
                    "/images/" +
                    req.file.filename
            }

        );

        res.redirect("/");

    }
);

// =========================
// REMOVE PROFILE PHOTO
// =========================

app.get(
    "/profile/remove",
    isLoggedIn,
    async (req, res) => {

        await Auth.findOneAndUpdate(

            {
                email:
                    req.session.user
            },

            {
                photo:
                    "/images/default.png"
            }

        );

        res.redirect("/");

    }
);

// =========================
// ADD USER
// =========================

app.post(
    "/add",
    isLoggedIn,
    async (req, res) => {

        await User.create({

            owner:
                req.session.user,

            name:
                req.body.name,

            age:
                req.body.age,

            description:
                req.body.description

        });

        res.redirect("/");

    }
);

// =========================
// EDIT PAGE
// =========================

app.get(
    "/edit/:id",
    isLoggedIn,
    async (req, res) => {

        const user =
            await User.findOne({

                _id:
                    req.params.id,

                owner:
                    req.session.user

            });

        if (!user) {

            return res.send(
                "Access Denied"
            );

        }

        res.render(
            "edit",
            { user }
        );

    }
);

// =========================
// UPDATE USER
// =========================

app.post(
    "/update/:id",
    isLoggedIn,
    async (req, res) => {

        await User.findOneAndUpdate(

            {
                _id:
                    req.params.id,

                owner:
                    req.session.user
            },

            {
                name:
                    req.body.name,

                age:
                    req.body.age,

                description:
                    req.body.description
            }

        );

        res.redirect("/");

    }
);

// =========================
// DELETE USER
// =========================

app.get(
    "/delete/:id",
    isLoggedIn,
    async (req, res) => {

        await User.findOneAndDelete({

            _id:
                req.params.id,

            owner:
                req.session.user

        });

        res.redirect("/");

    }
);

// =========================
// SERVER 
// =========================

app.listen(3000, () => {

    console.log(
        "Server running on http://localhost:3000"
    );

});