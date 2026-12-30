const User = require("../../models/userSchema");
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");

// Fetch and render customer data
const customerInfo = async (req, res) => {
    try {
        let search = req.query.search || "";
        let page = parseInt(req.query.page) || 1;
        const limit = 10;

        const userData = await User.find({
            isAdmin: false,
            $or: [
                { name: { $regex: RegExp.escape(search), $options: "i" } },
                { email: { $regex: RegExp.escape(search), $options: "i" } }
            ]
        })
            .sort({createdon:-1})
            .limit(limit)
            .skip((page - 1) * limit)
            .exec();

        const count = await User.countDocuments({
            isAdmin: false,
            $or: [
                { name: { $regex: RegExp.escape(search), $options: "i" } },
                { email: { $regex: RegExp.escape(search), $options: "i" } }
            ]
        });

        res.page("customers", {
            data: userData,
            currentPage: page,
            totalPages: Math.ceil(count / limit),
            search: search
        });
    } catch (error) {
        console.error('Request failed');
        res.redirect("/admin/pageError");
    }
};

// Block a customer
const customerBlocked = async (req, res) => {
    try {
        let id = req.body.id;
        await User.updateOne({ _id: id, isAdmin:false }, { $set: { isBlocked: true } });
        res.json({ success: true });
    } catch (error) {
        console.error('Request failed');
        res.json({ success: false, message: MESSAGES.ERROR_BLOCKING_USER });
    }
};

const customerunBlocked = async (req, res) => {
    try {
        let id = req.body.id;
        await User.updateOne({ _id: id, isAdmin:false }, { $set: { isBlocked: false } });
        res.json({ success: true });
    } catch (error) {
        console.error('Request failed');
        res.json({ success: false, message: MESSAGES.ERROR_UNBLOCKING_USER });
    }
};



module.exports = {
    customerInfo,
    customerBlocked,
    customerunBlocked
};
