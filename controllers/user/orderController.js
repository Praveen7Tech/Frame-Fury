const Order = require("../../models/orderSchema")
const Address = require("../../models/addressSchema");
const Product = require("../../models/productSchema");
const Wallet = require("../../models/walletSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");
const { v4: uuidv4 } = require("uuid")

const orderDetails = async (req, res) => {
    try {
        const user = req.session.user
        const orderId = req.params.orderId;
        const order = await Order.findOne({ _id: orderId, userId: req.user._id })
            .populate("items.productId", "productName productImage").exec();


        if (!order) return res.sendStatus(404)
        res.render("order-details", { user, order })
    } catch (error) {
        console.error("Error in showing order details", error);
        res.redirect("/pageNotFound")
    }
}


const {changeStatus} = require('../../services/transitions')
const {action} = require('../../services/payment')
const orderCancel=action(req=>changeStatus({_id:req.params.orderId,userId:req.user._id},'Cancelled',req.body.cancelReason))
const ReturnOrder=action(req=>changeStatus({_id:req.params.orderId,userId:req.user._id},'Returned'))

const orderSuccess = async (req, res) => {
    try {
        const orderId = req.query.orderId
        const user = req.session.user
        console.log("user success", user, orderId)
        res.render("order-success", { user, orderId })
    } catch (error) {
        console.log("Error in showing order success page", error)
    }
}


const orderFailure = async (req, res) => {
    try {
        const user = req.session.user;
        const orderId = req.query.orderId
        res.render("order-failure", { user, orderId })
    } catch (error) {
        console.error("Error in showing order failure page", error)
    }
}



module.exports = {
    orderDetails,
    orderCancel,
    ReturnOrder,
    orderSuccess,
    orderFailure
}