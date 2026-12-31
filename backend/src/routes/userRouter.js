const express = require("express");
const router = express.Router();
const passport = require("passport")
const userController = require("../controllers/user/userController")
const productController = require("../controllers/user/productController")
const profileController = require("../controllers/user/profileController")
const cartController = require("../controllers/user/cartController")
const checkOutController = require("../controllers/user/checkoutcontroller")
const orderController = require("../controllers/user/orderController")
const whishListController = require("../controllers/user/wishListController")
const couponController = require("../controllers/user/couponController")
const walletController = require("../controllers/user/walletController")
const referralController = require("../controllers/user/referralController")
const { userAuth, cartCount } = require("../middlewares/auth")

router.get("/pageNotFound", userController.pageNotFound)
// home page
router.get("/", userController.loadHomepage)

//shopping page
router.get("/shoppingPage", userAuth, userController.shoppingPage)
router.get("/filter", userAuth, userController.filterProduct)
router.get("/filterPrice", userAuth, userController.filterByPrice)
router.get("/search", userAuth, userController.SearchProducts)
router.post("/search", userAuth, userController.SearchProducts)

//sort by alphabetic order
router.get("/filterByName", userAuth, userController.filterByName)

// Refreshing a verification page must not issue another email or grant.
function step(field,purpose,view,restart) {
 return (req,res)=>{
 const state=req.session[field]
 if(state?.purpose!==purpose||state.expires<=Date.now())return res.redirect(restart)
 return res.page(view)
 }
}
router.get('/forgotPassword',step('challenge','reset','forgotPass-otpVerify','/forgot-password'))
router.get('/verify-pass-otp',userAuth,step('challenge','change','verify-pass-otp','/changePassword'))
router.get('/updatePassword',userAuth,step('grant','change','new-password','/changePassword'))

//signup
router.get("/signup", userController.loadSignup)
router.post("/signup", userController.signup)

router.post("/verify-otp", userController.verifyOtp)
router.post("/resend-otp", userController.resendOtp)

// passport route
router.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));
router.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/signup" }),
  (req, res) => {
    if (req.user) {
      const {id,name,email}=req.user
      req.session.user = {_id:id,name,email};
      res.redirect("/");
    } else {
      res.redirect("/signup");
    }
  }
);


//login
router.get("/login", userController.loadLogin)
router.post("/login", userController.login)
router.post("/logout", userController.logout)

// forget password
router.get("/forgot-password", profileController.forgetPassPage)
router.post("/forgotPassword", profileController.forgotPassEmailVerify)
router.post("/forgotPassword-otpVerify", profileController.forgotPasswordOTPverify)
router.get("/reset-password", profileController.resetPasswordPage)
router.post("/resend-forgot-otp", profileController.forgotPassResendOtp)
router.post("/reset-password", profileController.resetPassword)

// Product details
router.get("/productDetails", productController.productDetails)

// Profile management
router.get("/userProfile", userAuth, profileController.profile);
router.get("/userProfile/orders", userAuth, profileController.orders);
router.get("/userProfile/addresses", userAuth, profileController.addresses);
router.get("/userProfile/referrals", userAuth, profileController.referrals);
router.post("/profileUpdate", userAuth, profileController.profileUpdate)


// change password
router.get("/changePassword", userAuth, profileController.changePassword)
router.post("/changePassword", userAuth, profileController.changePasswordVerify)
router.post("/verify-pass-otp", userAuth, profileController.verifyPassOtp)
router.post("/updatePassword", userAuth, profileController.updatePassword)

// Address management
router.get("/addAddress", userAuth, profileController.addressPage)
router.post("/addAddress", userAuth, profileController.addAddress)
router.get("/editAddress", userAuth, profileController.editAddress)
router.post("/editAddress", userAuth, profileController.updateAddress)
router.delete("/deleteAddress", userAuth, profileController.deleteAddress)

// cart management
router.get("/cart", userAuth, cartController.cartPage)
router.post("/addToCart", userAuth, cartController.addToCart)
router.delete("/removeFromCart", userAuth, cartController.removeProduct)
router.post("/updateCartQuantity", userAuth, cartController.updateCartQuantity)

//checkout management
router.get("/checkOut", userAuth, checkOutController.checkOutPage)
router.post("/placeOrder", userAuth, checkOutController.placeOrder)
router.post("/placeOrderRazorPay", userAuth, checkOutController.razorPayOrder)
router.post("/verifyRazorPayOrder", userAuth, checkOutController.verifyRazorPayOrder)
router.post("/placeOrderWallet", userAuth, checkOutController.placeOrderWallet)
router.get("/orderSuccess", userAuth, orderController.orderSuccess)
router.get("/oderFailure", userAuth, orderController.orderFailure)

// order management
router.get("/orderDetails/:orderId", userAuth, orderController.orderDetails)
router.post("/orderCancel/:orderId", userAuth, orderController.orderCancel)
router.post("/ReturnOrder/:orderId", userAuth, orderController.ReturnOrder)

//wishlist management
router.get("/Wishlist", userAuth, whishListController.wishListPage)
router.post("/addToWishlist", userAuth, whishListController.addToWishList)
router.delete("/removeFromWishList", userAuth, whishListController.removeFromWishList)

//coupon management
router.get("/userProfile/coupons", userAuth, couponController.myCoupons)
router.post("/verifyCoupon", userAuth, couponController.verifyCoupon)

//wallet
router.get("/wallet", userAuth, walletController.walletPage)
router.post("/addMoneyToWallet", userAuth, walletController.AddMoneyToWallet)

// Refferal code
router.post("/GenerateReferral", userAuth, referralController.GenerateReferral)

//contact page
router.get("/contactPage", userAuth, profileController.contactPage)

module.exports = router;