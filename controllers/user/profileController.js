const codes = require("../../helpers/otp")
const User = require("../../models/userSchema");
const Address = require("../../models/addressSchema");
const Order = require("../../models/orderSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");
const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
const bcrypt = require("bcrypt");
const session = require("express-session")
dotenv.config()


const profile = async (req, res) => {
    try {
        const userId = req.session.user
        const page = parseInt(req.query.page) || 1;
        const limit = 5;
        const skip = (page - 1) * limit

        const userData = await User.findById(userId)
        const addressData = await Address.findOne({ userId: userId })

        const orderData = await Order.find({ userId: userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).exec()
        const totalOrders = await Order.countDocuments({ userId: userId })
        const totaLPages = Math.ceil(totalOrders / limit)



        res.page("profile", {
            user: userId,
            userData,
            userAddress: addressData,
            orders: orderData,
            totalPages: totaLPages,
            currentPage: page
        })
    } catch (error) {
        console.error("Error in fetching user profile", error);
        res.redirect("/pageNotFound")
    }
}



async function sendVerificationEmail(email, otp) {
    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            port: 587,
            secure: false,
            requireTLS: true,
            auth: {
                user: process.env.NODEMAILER_EMAIL,
                pass: process.env.NODEMAILER_PASSWORD
            }
        })

        const options = {
            from: process.env.NODEMAILER_EMAIL,
            to: email,
            subject: "OTP for password rest",
            text: `Your OTP is :${otp}`,
            html: `<b> Your OTP : ${otp} </b>`,
        }

        const info = await transporter.sendMail(options);
        return true;

    } catch (error) {
        console.error("Error in sending Email", error);
        return false;
    }
}

// forget password page
const forgetPassPage = async (req, res) => {
    try {
        res.page("forget-pass-emailVerify")
    } catch (error) {
        res.redirect("/login")
    }
}

const forgotPassEmailVerify = async (req, res) => {
    try {
        const { email } = req.body;
        const findUser = await User.findOne({ email: email });

        if (findUser) {
            const otp = codes.issue(req.session, 'reset', email);
            const sendMail = await sendVerificationEmail(email, otp)

            if (sendMail) {

                req.session.email = email;

                res.page("forgotPass-otpVerify");

            } else {
                res.json({ success: false, message: "Failed to send OTP, Please try again!" })
            }
        } else {
            res.page("forget-pass-emailVerify", { message: "Entered Email not exist" })
        }
    } catch (error) {
        res.redirect("/login")
    }
}


const forgotPasswordOTPverify = async (req, res) => {
    try {
        const enteredOtp = req.body.otp;


        if (codes.verify(req.session, 'reset', enteredOtp)) {
            res.json({ success: true, redirectUrl: "/reset-password" })
        } else {
            res.json({ success: false, message: MESSAGES.OTP_NOT_MATCHING })
        }
    } catch (error) {
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.ERROR_RESENDING_OTP })
    }
}


const resetPasswordPage = async (req, res) => {
    try {
        res.page("reset-password")
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}

const forgotPassResendOtp = async (req, res) => {
    try {
        const { email, purpose } = req.session.challenge || {}
        if (!email || purpose !== 'reset') return res.sendStatus(400)
        const otp = codes.issue(req.session, purpose, email)

        const sendMail = await sendVerificationEmail(email, otp)
        if (sendMail) {
            res.status(STATUS_CODE.OK).json({ success: true, message: MESSAGES.OTP_RESEND_SUCCESS })
        } else {
            res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.ERROR_RESENDING_OTP_ALT })
        }
    } catch (error) {
        console.error("Error Re sending OTP", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.INTERNAL_SERVER_ERROR })
    }
}

const securePassword = async (newPass) => {
    try {
        const passwordHash = await bcrypt.hash(newPass, 10);
        return passwordHash
    } catch (error) {

    }
}

const resetPassword = async (req, res) => {
    try {
        const { newPass, confirmPass } = req.body;
        

        if (!codes.validPassword(newPass)) return res.sendStatus(400)
        if (newPass === confirmPass) {
            const email = codes.consume(req.session, 'reset')
            if (!email) return res.sendStatus(403)
            const passwordHash = await securePassword(newPass);

            await User.updateOne(
                { email: email },
                { $set: { password: passwordHash } }
            )
            res.redirect("/login")
        } else {
            res.page("reset-password", { message: "Password do not match" })
        }
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}


const changePassword = async (req, res) => {
    try {
        res.page("change-password")
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}

const changePasswordVerify = async (req, res) => {
    try {
        const { email } = req.body;
        const userId = req.session.user;
        const curentUser = await User.findById(userId);

        if (email === curentUser.email) {
            const otp = codes.issue(req.session, 'change', email)
            const sendMail = await sendVerificationEmail(email, otp)


            if (sendMail) {

                req.session.userData = req.body;
                req.session.email = email

                res.page("verify-pass-otp")
            } else {
                res.json("Eroor in password change")
            }
        } else {
            res.page("change-password", { message: "The entered email doesn't match your current email." })
        }

    } catch (error) {
        res.redirect("/pageNotFound")
    }
}

const verifyPassOtp = async (req, res) => {
    try {
        const enteredOtp = req.body.otp;
        

        if (codes.verify(req.session, 'change', enteredOtp)) {
            req.session.userData = req.body.userData;

            res.page("new-password", { userData: req.session.userData })
        }
        else {
            res.page("verify-pass-otp", { userData: req.session.userData, message: "Entered otp is not matching" })
        }
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}


const updatePassword = async (req, res) => {
    try {
        const { newPass, confirmPass } = req.body;
        

        if (!codes.validPassword(newPass)) return res.sendStatus(400)
        if (newPass === confirmPass) {
            const email = codes.consume(req.session, 'change')
            if (!email || email !== req.user.email) return res.sendStatus(403)
            const passwordHash = await securePassword(newPass);

            await User.updateOne(
                { email: email },
                { $set: { password: passwordHash } }
            )
            res.redirect("/userProfile")
        } else {
            res.page("new-password", { message: "Password do not match" })
        }
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}


const addressPage = async (req, res) => {
    try {
        const user = req.session.user;
        const { redirectTo } = req.query || 'userProfile';
        res.page("add-address", { user: user, redirectTo: redirectTo });
    } catch (error) {
        res.redirect("/pageNotFound");
    }
};


const addAddress = async (req, res) => {
    if (!['Home','Office'].includes(req.body.addressType) || !/^\d{6}$/.test(req.body.pincode) || !['phone','altPhone'].every(k=>/^\d{10}$/.test(req.body[k])) || !['name','city','landMark','state'].every(k=>req.body[k]?.trim())) return res.sendStatus(400)
    try {
        const {
            addressType,
            name,
            city,
            landMark,
            state,
            pincode,
            phone,
            altPhone,
            redirectTo
        } = req.body;

        const userId = req.session.user;
        const userData = await User.findOne({ _id: userId });
        const userAddress = await Address.findOne({ userId: userData._id });

        if (!userAddress) {
            const newAddress = new Address({
                userId: userData._id,
                address: [{ addressType, name, city, landMark, state, pincode, phone, altPhone }]
            });

            await newAddress.save();
        } else {
            userAddress.address.push({ addressType, name, city, landMark, state, pincode, phone, altPhone });
            await userAddress.save();
        }

        // Redirecting to checkout and user profile
        if (redirectTo === 'checkout') {
            return res.redirect('/checkout');
        } else {
            return res.redirect('/userProfile');
        }
    } catch (error) {
        console.error("Error adding address:", error);
        res.redirect("/pageNotFound");
    }
};



const editAddress = async (req, res) => {
    try {
        const addressId = req.query.id;
        const user = req.session.user;
        const userAddress = await Address.findOne({ userId: req.user._id, "address._id": addressId });

        const currentAddress = userAddress?.address.find(address => address._id.toString() === addressId);

        if (!currentAddress) {
            return res.status(STATUS_CODE.NOT_FOUND).send(MESSAGES.ADDRESS_NOT_FOUND)
        }

        res.page("edit-address", { address: currentAddress, user: user })



    } catch (error) {
        console.error("Error in editing address", error);
        res.redirect("/pageNotFound")

    }
}

const updateAddress = async (req, res) => {
    if (!['Home','Office'].includes(req.body.addressType) || !/^\d{6}$/.test(req.body.pincode) || !['phone','altPhone'].every(k=>/^\d{10}$/.test(req.body[k])) || !['name','city','landMark','state'].every(k=>req.body[k]?.trim())) return res.sendStatus(400)
    try {
        const data = req.body;
        const addressId = req.query.id;
        const user = req.session.user;

        const findAddress = await Address.findOne({ userId: req.user._id, "address._id": addressId });

        if (!findAddress) {
            return res.redirect("/pageNotFound")
        }
        await Address.updateOne(
            { userId: req.user._id, "address._id": addressId },
            {
                $set: {
                    "address.$": {
                        _id: addressId,
                        addressType: data.addressType,
                        name: data.name,
                        city: data.city,
                        landMark: data.landMark,
                        state: data.state,
                        pincode: data.pincode,
                        phone: data.phone,
                        altPhone: data.altPhone
                    }
                }
            }
        )

        res.redirect("/userProfile")
    } catch (error) {
        console.error(("Error in updating Address", error));
        res.redirect("/pageNotFound")
    }
}

const deleteAddress = async (req, res) => {
    try {
        const addressId = req.query.id
        const findAddress = await Address.findOne({ userId: req.user._id, "address._id": addressId });

        if (!findAddress) {
            return res.status(STATUS_CODE.NOT_FOUND).json({
                success: false,
                message: MESSAGES.ADDRESS_NOT_FOUND_ALT
            });
        }

        await Address.updateOne({ userId: req.user._id, "address._id": addressId },
            { $pull: { address: { _id: addressId } } }
        )
        res.status(STATUS_CODE.OK).json({ success: true });
    } catch (error) {
        console.error("Error in delete address", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: MESSAGES.SERVER_ERROR
        });
    }
}

const profileUpdate = async (req, res) => {
    try {
        const { name, phone } = req.body;
        const userId = req.session.user;


        if (!name?.trim() || !/^\d{10}$/.test(phone)) return res.sendStatus(400)
        await User.findByIdAndUpdate(userId, { name, phone });
        req.session.user.name = name
        res.redirect("/userProfile")
    } catch (error) {
        console.error("Error in profile update");
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).send(MESSAGES.ERROR_SOMETHING_WENT_WRONG)
    }
}


const contactPage = async (req, res) => {
    try {
        const user = req.session.user
        res.page("contact", { user })
    } catch (error) {
        console.error("Error in loading contact page", error)
        res.redirect("/pageNotFound")
    }
}


const aboutUs = async (req, res) => {
    try {
        const user = req.session.user
        res.page("about", { user })
    } catch (error) {
        console.error("Error in showing about page", error);
        res.redirect("/pageNotFound")
    }
}


module.exports = {
    profile,
    changePassword,
    changePasswordVerify,
    verifyPassOtp,
    updatePassword,
    forgetPassPage,
    forgotPassEmailVerify,
    forgotPasswordOTPverify,
    resetPasswordPage,
    forgotPassResendOtp,
    resetPassword,
    addressPage,
    addAddress,
    editAddress,
    updateAddress,
    deleteAddress,
    profileUpdate,
    contactPage,
    aboutUs
}