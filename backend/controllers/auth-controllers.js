const User = require("../models/user-model");
const getJwt = require("../utils/get-jwt");
const deleteUploadedFile = require("../utils/delete-uploaded-file");

const signup = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    const userData = {
      firstName,
      lastName,
      email,
      password,
      phone,
      role: "user",
    };

    if (req.file) {
      userData.imageUrl = req.file.filename;
    }

    const newUser = await User.create(userData);

    const token = getJwt(newUser);

    const userResponse = newUser.toObject();
    delete userResponse.password;

    res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: { token, user: userResponse },
    });
  } catch (error) {
    if (req.file) {
      deleteUploadedFile("users", req.file.filename);
    }
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const signin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: "fail",
        message: "Email and password are required",
        data: null,
      });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "Invalid email or password",
        data: null,
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        status: "fail",
        message: "Invalid email or password",
        data: null,
      });
    }

    const token = getJwt(user);

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      status: "success",
      message: "Signed in successfully",
      data: { token, user: userResponse },
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

module.exports = { signup, signin };
