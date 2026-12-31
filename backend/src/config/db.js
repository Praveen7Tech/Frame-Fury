const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const connectDB = async (req, res) => {
    try {

        await mongoose.connect(process.env.MONGODB_URI);
        console.log("mongoDB connected");

    } catch (error) {

        console.error("DB connection error");
        process.exit(1);

    }
}


module.exports = connectDB