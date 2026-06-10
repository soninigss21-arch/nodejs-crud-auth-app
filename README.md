# Node.js CRUD Authentication App

A full-stack CRUD application built with Node.js, Express.js, MongoDB, EJS, and Mongoose.

## Features

- User Registration
- User Login
- Password Hashing using Bcrypt
- OTP Verification
- Resend OTP
- Google OAuth Login
- Session Authentication
- Profile Photo Upload
- Profile Photo Removal
- Create User
- Read User
- Update User
- Delete User
- MongoDB Database Integration

## Technologies Used

- Node.js
- Express.js
- MongoDB
- Mongoose
- EJS
- Passport.js
- Google OAuth 2.0
- Express Session
- Multer
- Bcrypt
- Dotenv

## Project Structure

```
project/
│
├── models/
│   ├── auth.js
│   └── users.js
│
├── views/
│   ├── index.ejs
│   ├── edit.ejs
│   ├── login.ejs
│   ├── register.ejs
│   └── otp.ejs
│
├── public/
│   └── images/
│
├── server.js
├── package.json
├── package-lock.json
└── .gitignore
```

## Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/nodejs-crud-auth-app.git
```

Go to project directory:

```bash
cd nodejs-crud-auth-app
```

Install dependencies:

```bash
npm install
```

## Environment Variables

Create a `.env` file in the root directory:

```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

## MongoDB Setup

Make sure MongoDB is running locally.

Default connection:

```javascript
mongodb://127.0.0.1:27017/crudDB
```

## Run Application

```bash
node server.js
```

or

```bash
nodemon server.js
```

Application will run on:

```text
http://localhost:3000
```

## Authentication Flow

1. Register Account
2. Login with Email and Password
3. Receive OTP
4. Verify OTP
5. Access Dashboard
6. Perform CRUD Operations

Users can also login using Google OAuth.

## CRUD Operations

- Create User
- View Users
- Update User
- Delete User

## Future Improvements

- Email-based OTP delivery using Nodemailer
- Password Reset
- JWT Authentication
- User Roles and Permissions
- Cloud Image Storage
- Responsive UI

## Author

Soni Nigss

## License

This project is licensed under the MIT License.