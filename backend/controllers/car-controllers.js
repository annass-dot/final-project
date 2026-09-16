const Car = require("../models/car-model");
const deleteUploadedFile = require("../utils/delete-uploaded-file");

const ENUM_FIELDS = ["category", "condition", "fuelType", "transmission"];

const lowercaseEnumFields = (data) => {
  ENUM_FIELDS.forEach((field) => {
    if (data[field]) {
      data[field] = data[field].toLowerCase();
    }
  });
  return data;
};

const deleteImages = (filenames = []) => {
  filenames.forEach((filename) => deleteUploadedFile("cars", filename));
};

const queriesIntoMongoDBOperators = (reqQuery) => {
  const queryObj = { ...reqQuery };
  const excludedFields = ["page", "sort", "limit", "fields"];
  excludedFields.forEach((field) => delete queryObj[field]);

  const mongoQuery = {};

  for (const key in queryObj) {
    const value = queryObj[key];

    if (value && typeof value === "object") {
      mongoQuery[key] = {};
      for (const op in value) {
        const mongoOperator = `$${op}`;
        let opValue = value[op];

        if (op === "in") {
          opValue = opValue.split(",");
        } else if (!isNaN(opValue) && opValue !== "") {
          opValue = Number(opValue);
        }

        mongoQuery[key][mongoOperator] = opValue;
      }
    } else {
      mongoQuery[key] = { $regex: value, $options: "i" };
    }
  }

  return mongoQuery;
};

const getAllCars = async (req, res) => {
  try {
    const mongoQuery = queriesIntoMongoDBOperators(req.query);

    let query = Car.find(mongoQuery).populate("owner", "firstName lastName");

    if (req.query.sort) {
      const sortBy = req.query.sort.split(",").join(" ");
      query = query.sort(sortBy);
    } else {
      query = query.sort("-createdAt");
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    query = query.skip(skip).limit(limit);

    const [cars, total] = await Promise.all([
      query,
      Car.countDocuments(mongoQuery),
    ]);

    res.status(200).json({
      status: "success",
      message: "Cars retrieved successfully",
      data: {
        cars,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getMyCars = async (req, res) => {
  try {
    const cars = await Car.find({ owner: req.userId }).sort("-createdAt");

    res.status(200).json({
      status: "success",
      message: "Your cars retrieved successfully",
      data: cars,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getCarById = async (req, res) => {
  try {
    const car = await Car.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    ).populate("owner", "firstName lastName phone email imageUrl");

    if (!car) {
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Car retrieved successfully",
      data: car,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const createCar = async (req, res) => {
  try {
    const carData = lowercaseEnumFields({ ...req.body });

    delete carData.status;
    delete carData.owner;
    delete carData.views;
    delete carData.inquiries;

    carData.owner = req.userId;
    carData.status = req.userRole === "admin" ? "active" : "pending";

    if (req.files && req.files.length) {
      carData.images = req.files.map((file) => file.filename);
    }

    const newCar = await Car.create(carData);

    res.status(201).json({
      status: "success",
      message: "Car created successfully",
      data: newCar,
    });
  } catch (error) {
    if (req.files && req.files.length) {
      deleteImages(req.files.map((file) => file.filename));
    }
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const updateCar = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      if (req.files && req.files.length) {
        deleteImages(req.files.map((file) => file.filename));
      }
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    const isOwner = car.owner.toString() === req.userId;
    const isAdmin = req.userRole === "admin";

    if (!isOwner && !isAdmin) {
      if (req.files && req.files.length) {
        deleteImages(req.files.map((file) => file.filename));
      }
      return res.status(403).json({
        status: "fail",
        message: "You do not have permission to edit this car",
        data: null,
      });
    }

    const updates = lowercaseEnumFields({ ...req.body });
    delete updates.status;
    delete updates.owner;
    delete updates.views;
    delete updates.inquiries;

    if (req.files && req.files.length) {
      deleteImages(car.images);
      updates.images = req.files.map((file) => file.filename);
    }

    Object.assign(car, updates);
    await car.save();

    res.status(200).json({
      status: "success",
      message: "Car updated successfully",
      data: car,
    });
  } catch (error) {
    if (req.files && req.files.length) {
      deleteImages(req.files.map((file) => file.filename));
    }
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const updateCarStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["pending", "active", "sold", "rejected"];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        status: "fail",
        message: "A valid status is required",
        data: null,
      });
    }

    const car = await Car.findById(req.params.id);

    if (!car) {
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    const isOwner = car.owner.toString() === req.userId;
    const isAdmin = req.userRole === "admin";

    if (isAdmin) {
      car.status = status;
    } else if (isOwner && car.status === "active" && status === "sold") {
      car.status = "sold";
    } else {
      return res.status(403).json({
        status: "fail",
        message: "You do not have permission to make this status change",
        data: null,
      });
    }

    await car.save();

    res.status(200).json({
      status: "success",
      message: "Car status updated successfully",
      data: car,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const deleteCar = async (req, res) => {
  try {
    const car = await Car.findById(req.params.id);

    if (!car) {
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    const isOwner = car.owner.toString() === req.userId;
    const isAdmin = req.userRole === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        status: "fail",
        message: "You do not have permission to delete this car",
        data: null,
      });
    }

    deleteImages(car.images);

    await Car.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: "success",
      message: "Car deleted successfully",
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
  getAllCars,
  getMyCars,
  getCarById,
  createCar,
  updateCar,
  updateCarStatus,
  deleteCar,
};
