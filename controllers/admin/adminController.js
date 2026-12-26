const User = require("../../models/userSchema");
const mongoose = require("mongoose");
const Order = require("../../models/orderSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");
const bcrypt = require("bcrypt");
//const { default: items } = require("razorpay/dist/types/items");


const pageError = async (req, res) => {
    try {
        res.render("admin-error")
    } catch (error) {
        console.error("Error in loading 404");

    }
}

const loadLogin = async (req, res) => {
    if (req.session.admin) {
        return res.redirect("/admin")
    }
    res.render("admin-login", { message: null })
}

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const admin = await User.findOne({ email, isAdmin: true, isBlocked:false });

        if (admin) {
            const passwordMatch = await bcrypt.compare(password, admin.password);

            if (passwordMatch) {
                await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()))
                req.session.admin = admin.id;
                return res.status(STATUS_CODE.OK).json({ success: true, message: MESSAGES.LOGIN_SUCCESS });
            } else {
                return res.status(STATUS_CODE.BAD_REQUEST).json({ success: false, message: MESSAGES.INCORRECT_PASSWORD });
            }
        } else {
            return res.status(STATUS_CODE.BAD_REQUEST).json({ success: false, message: MESSAGES.ADMIN_ACCOUNT_NOT_FOUND });
        }
    } catch (error) {
        console.log("Login error", error);
        return res.status(500).json({ success: false, message: "Server error, please try again later." });
    }
};


const dashBoard = async (req, res) => {
    try {

        // Best selling product order
        const product = await Order.aggregate([
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.productId",
                    totalOrder: { $sum: "$items.quantity" },
                },
            },
            {
                $lookup: {
                    from: "products",
                    localField: "_id",
                    foreignField: "_id",
                    as: "productDetails",
                },
            },
            { $unwind: "$productDetails" },
            {
                $project: {
                    _id: 1,
                    productName: "$productDetails.productName",
                    totalOrder: 1,
                    productImage: { $arrayElemAt: ["$productDetails.productImage", 0] },
                },
            },
            { $sort: { totalOrder: -1 } },
            { $limit: 10 },
        ]);


        // Best selling category order
        const category = await Order.aggregate([
            { $unwind: "$items" },
            {
                $lookup: {
                    from: "products",
                    localField: "items.productId",
                    foreignField: "_id",
                    as: "productDetails",
                },
            },
            { $unwind: "$productDetails" },
            {
                $group: {
                    _id: "$productDetails.category",
                    totalOrder: { $sum: "$items.quantity" },
                },
            },
            {
                $lookup: {
                    from: "categories",
                    localField: "_id",
                    foreignField: "_id",
                    as: "categoryDetails",
                },
            },
            { $unwind: "$categoryDetails" },
            {
                $project: {
                    categoryName: "$categoryDetails.name",
                    totalOrder: 1,
                },
            },
            { $sort: { totalOrder: -1 } },
            { $limit: 10 }, // Limit to top 10 categories
        ]);


        // chart data for product
        const productData = product.map((item) => ({
            productName: item.productName,
            totalOrder: item.totalOrder,
        }));


        // chart data for category
        const categoryData = category.map((cat) => ({
            categoryName: cat.categoryName,
            totalOrder: cat.totalOrder,
        }));


        //console.log("pr",categoryData)

        res.render("adminDashboard", { product, category, productData, categoryData })
    } catch (error) {
        console.error("Error in Loading Admin Dashboard", error);
    }
}

const loadDashboard = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10;
        const skip = (page - 1) * limit

        const orders = await Order.find().sort({ createdAt: -1 })
        const order = await Order.find().sort({ createdAt: -1 }).populate("userId", "name email").skip(skip).limit(limit).exec();

        const totalSale = orders.reduce((sum, order) => sum + order.total, 0)
        const saleCount = await Order.countDocuments()
        const couponDiscount = orders.reduce((sum, order) => sum + order.couponDiscount, 0)
        const overallDiscount = orders.reduce((sum, order) => sum + order.productOfferTotal, 0)

        const totalOrder = await Order.countDocuments()
        const totalPages = totalOrder / limit

        console.log("sale", order);

        res.render("dashboard", {
            order,
            totalSale,
            saleCount,
            couponDiscount,
            overallDiscount,
            totalPages: totalPages,
            currentPage: page
        })
    } catch (error) {
        console.error("Error in loading dashboard", error);
        res.redirect("/admin/pageError")
    }
}

const logout = async (req, res) => {
    try {
        req.session.destroy(err => {
            if (err) {
                console.log("Error destroying session");
                return res.redirect("/pageerror")
            }
            res.redirect("/admin/login")
        })
    } catch (error) {
        console.log("unexpected error during Admin logout", error);
        res.redirect("/pageerror")
    }
}


const filterData = async (req, res) => {
    try {
        const { filterValue } = req.query;
        console.log("Query Filter Value:", filterValue);

        const today = new Date();
        let dayStart, dayEnd;

        // Determine date range based on filter value
        if (filterValue === "daily") {
            dayStart = new Date(today.setHours(0, 0, 0, 0));
            dayEnd = new Date(today.setHours(23, 59, 59, 999));
        } else if (filterValue === "weekly") {
            const firstDayOfWeek = today.getDate() - today.getDay();
            dayStart = new Date(today.setDate(firstDayOfWeek));
            dayStart.setHours(0, 0, 0, 0);
            dayEnd = new Date(today.setDate(firstDayOfWeek + 6));
            dayEnd.setHours(23, 59, 59, 999);
        } else if (filterValue === "monthly") {
            dayStart = new Date(today.getFullYear(), today.getMonth(), 1);
            dayEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59, 999);
        } else if (filterValue === "yearly") {
            dayStart = new Date(today.getFullYear(), 0, 1);
            dayEnd = new Date(today.getFullYear(), 11, 31, 23, 59, 59, 999);
        } else {
            dayStart = new Date(0);
            dayEnd = new Date();
        }

        console.log("Date Range:", { dayStart, dayEnd });

        // Aggregation for top products
        const products = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: dayStart, $lte: dayEnd }
                }
            },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.productId",
                    totalOrder: { $sum: "$items.quantity" }
                }
            },
            {
                $lookup: {
                    from: "products",
                    localField: "_id",
                    foreignField: "_id",
                    as: "productDetails"
                }
            },
            { $unwind: "$productDetails" },
            {
                $project: {
                    productName: "$productDetails.productName",
                    totalOrder: 1,
                    productImage: { $arrayElemAt: ["$productDetails.productImage", 0] }
                }
            },
            { $sort: { totalOrder: -1 } }
        ]);

        // Aggregation for top categories
        const categories = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: dayStart, $lte: dayEnd }
                }
            },
            { $unwind: "$items" },
            {
                $lookup: {
                    from: "products",
                    localField: "items.productId",
                    foreignField: "_id",
                    as: "productDetails"
                }
            },
            { $unwind: { path: "$productDetails", preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: "$productDetails.category",
                    totalOrder: { $sum: "$items.quantity" }
                }
            },
            {
                $lookup: {
                    from: "categories",
                    localField: "_id",
                    foreignField: "_id",
                    as: "categoryDetails"
                }
            },
            { $unwind: "$categoryDetails" },
            {
                $project: {
                    categoryName: "$categoryDetails.name",
                    totalOrder: 1
                }
            },
            { $sort: { totalOrder: -1 } }
        ]);

        // Preparing chart data
        const productData = products.map(product => ({
            productName: product.productName,
            totalOrder: product.totalOrder
        }));

        const categoryData = categories.map(category => ({
            categoryName: category.categoryName,
            totalOrder: category.totalOrder
        }));

        res.status(200).json({ products, categories, productData, categoryData });
    } catch (error) {
        console.error("Error in filtering data:", error);
        res.status(500).json({ message: "Internal Server Error." });
    }
};









module.exports = {
    loadLogin,
    login,
    loadDashboard,
    pageError,
    logout,
    dashBoard,
    filterData
}