const User = require("../models/user-model");
const Car = require("../models/car-model");
const deleteUploadedFile = require("../utils/delete-uploaded-file");

const addFavorite = async (req, res) => {
  try {
    const { carId } = req.body;

    if (!carId) {
      return res.status(400).json({
        status: "fail",
        message: "carId is required",
        data: null,
      });
    }

    const car = await Car.findById(carId);

    if (!car) {
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    const alreadyFavorite = user.favoriteCars.some(
      (id) => id.toString() === carId.toString()
    );

    if (!alreadyFavorite) {
      user.favoriteCars.push(carId);
      await user.save();

      car.inquiries += 1;
      await car.save();
    }

    res.status(200).json({
      status: "success",
      message: "Car added to favorites",
      data: user.favoriteCars,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getFavorites = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate("favoriteCars");

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Favorite cars retrieved successfully",
      data: user.favoriteCars,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const removeFavorite = async (req, res) => {
  try {
    const { carId } = req.params;

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    const wasFavorite = user.favoriteCars.some(
      (id) => id.toString() === carId.toString()
    );

    if (wasFavorite) {
      user.favoriteCars = user.favoriteCars.filter(
        (id) => id.toString() !== carId.toString()
      );
      await user.save();

      const car = await Car.findById(carId);
      if (car) {
        car.inquiries = Math.max(0, car.inquiries - 1);
        await car.save();
      }
    }

    res.status(200).json({
      status: "success",
      message: "Car removed from favorites",
      data: user.favoriteCars,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Profile retrieved successfully",
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const updateMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      if (req.file) deleteUploadedFile("users", req.file.filename);
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    const { firstName, lastName, phone } = req.body;
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;

    if (req.file) {
      if (user.imageUrl && user.imageUrl !== "default-user.webp") {
        deleteUploadedFile("users", user.imageUrl);
      }
      user.imageUrl = req.file.filename;
    }

    await user.save();

    res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    if (req.file) deleteUploadedFile("users", req.file.filename);
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort("-createdAt");

    res.status(200).json({
      status: "success",
      message: "Users retrieved successfully",
      data: users,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.userId) {
      return res.status(400).json({
        status: "fail",
        message: "You cannot delete your own account",
        data: null,
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "User deleted successfully",
      data: null,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
  getMe,
  updateMe,
  getAllUsers,
  deleteUser,
};
