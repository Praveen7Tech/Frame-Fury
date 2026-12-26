const Order = require("../../models/orderSchema")
const Wallet = require("../../models/walletSchema")
const User = require("../../models/userSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");
const { v4: uuidv4 } = require("uuid")

const walletPage = async (req, res) => {
    try {
        const user = req.session.user;
        const userId = req.session.user._id;

        const wallet = await Wallet.findOne({ userId }).lean()

        if (wallet) {
            wallet.transactions.sort((a, b) => new Date(b.date) - new Date(a.date))
            wallet.onlinePurchase.sort((a, b) => new Date(b.date) - new Date(a.date))
            wallet.refundHistory.sort((a, b) => new Date(b.date) - new Date(a.date))
        }

        const userData = await User.findById(userId)

        res.render("wallet", { user, wallet, userData })
    } catch (error) {
        console.error("Error in loading wallet", error);
        res.redirect("/pageNotFound")
    }
}


const {action, check, create, settle} = require('../../services/payment')
const AddMoneyToWallet = action(async req => {
    const {amount, orderId} = req.body
    check(!req.body.additionalDetail && !req.body.paymentMethod, 'Use Razorpay to add funds')
    if (!orderId) {
        check(Number.isSafeInteger(amount) && amount > 0, 'Enter whole rupees')
        return create(req.user._id, 'wallet', amount)
    }
    return settle(req, ['wallet'], async (payment, session) => {
        const credit = payment.amount / 100
        const wallet = await Wallet.findOneAndUpdate({userId:req.user._id}, {
            $inc:{balance:credit},
            $push:{transactions:{transactionId:payment.paymentId,transactionType:'Razorpay',amount:credit}}
        }, {upsert:true,returnDocument:'after',session})
        return {success:true,balance:wallet.balance}
    })
})
module.exports = {walletPage, AddMoneyToWallet}
