const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("./models/User");

const SECRET = "mysecret123"; 

const app = express();

// middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// view engine
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

// DB connection
main()
  .then(() => {
    console.log("connection successful");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/authDB");
}


function auth(req, res, next) {
  const token = req.headers.authorization;

  if (!token) {
    return res.status(401).send("Access denied");
  }

  try {
    const data = jwt.verify(token, SECRET);
    req.user = data;
    next();
  } catch {
   return res.status(401).send("Invalid token");
  }
}

function isAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.send("Only admin allowed");
  }
  next();
}

// routes
app.get("/", (req, res) => {
  res.send("working");
});

// show form
app.get("/register", (req, res) => {
  res.render("register");
});

app.post("/register", async (req, res) => {
  try {
    let { name, email, password } = req.body;

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword
    });

    await newUser.save();

    res.send("User registered successfully");

  } catch (err) {
    console.log(err);
    res.send("Error");
  }
});

//login form
app.get("/login", (req, res) => {
  res.render("login");
});

//login logic

app.post("/login", async (req, res) => {
  try {
    let { email, password } = req.body;

    // find user
    const foundUser = await User.findOne({ email });

    if (!foundUser) {
      return res.send("User not found");
    }

    // compare password
    const isMatch = await bcrypt.compare(password, foundUser.password);

    if (!isMatch) {
      return res.send("Wrong password");
    }

     // create token
    const token = jwt.sign(
      { id: foundUser._id, role: foundUser.role },
      SECRET
    );

    res.redirect("/dashboard");

   } catch (err) {
    console.log(err);
    res.send("Error");
  }
});


app.get("/profile", auth, (req, res) => {
  res.send("Welcome user");
});

app.get("/admin", auth, isAdmin, (req, res) => {
  res.send("Welcome admin");
});

app.get("/dashboard", (req, res) => {
  res.render("dashboard");
});

app.get("/logout", (req, res) => {
  res.redirect("/login");
});

// server
app.listen(3000, () => {
  console.log("app listening on port 3000");
});


