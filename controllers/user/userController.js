const codes = require("../../helpers/otp")
const User = require("../../models/userSchema");
const Category = require("../../models/categorySchema");
const Product = require("../../models/productSchema");
const Wishlist = require("../../models/wishListSchema");
const Wallet = require("../../models/walletSchema");
const Cart = require("../../models/cartSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");
const dotenv = require("dotenv")
dotenv.config();
const nodemailer = require("nodemailer");
const bcrypt = require("bcrypt");
const { search } = require("../../routes/userRouter");

const pageNotFound = async (req, res) => {
    try {
        res.page("page-404");
    } catch (error) {
        res.redirect("/pageNotFound", error);
    }
}

const loadHomepage = async (req, res) => {
    try {
        const user = req.session.user;
        const categories = await Category.find({ isListed: true });

        const productData = await Product.find({
            isBlocked: false,
            category: { $in: categories.map(category => category._id) },
        })
            .populate("category", "name categoryOffer") // Populate category offer
            .sort({ createdOn: -1 }).limit(20)


        // dynamically showing product is alraedy in wishlist
        let wishList = [];
        let userWishList = 0;
        if (user) {
            userWishList = await Wishlist.findOne({ userId: user._id }).populate("products")
            if (userWishList) {
                wishList = userWishList.products.map(item => item.productId._id.toString())
            }
        }


        res.page("home", { user, products: productData, category: categories, wishList: wishList });
    } catch (error) {
        console.error("Home page not found", error);
        res.status(500).send("Server error");
    }
};



const loadSignup = async (req, res) => {
    try {
        return res.page("signup")
    } catch (error) {
        res.status(500).send("Server Error.");
    }
}



async function sendVerificationEmail(email, otp) {
    try {
        const transporter = nodemailer.createTransport({
            service: "gmail",
            port: 587,
            secure: false,
            requireTLS: true,
            auth: {
                user: process.env.NODEMAILER_EMAIL,
                pass: process.env.NODEMAILER_PASSWORD
            }
        })

        const info = await transporter.sendMail({
            from: process.env.NODEMAILER_EMAIL,
            to: email,
            subject: "verify your account",
            text: `Your OTP is : ${otp}`,
            html: `<b> Your OTP : ${otp} </b>`
        })
        return info.accepted.length > 0
    } catch (error) {
        console.error("Error Sending Email",error);
        return false
    }
}

const signup = async (req, res) => {
    try {
        const { name, phone, email, password, cPassword, referalCode } = req.body;

        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || typeof name!=='string' || !name.trim() || !/^\d{10}$/.test(phone)) return res.page('signup',{message:'Check your name, email and ten-digit phone number'})
        if (!codes.validPassword(password)) return res.page('signup',{message:'Use at least eight characters with a letter and number, up to 72 bytes'})
        if (password !== cPassword) {
            return res.page("signup", { message: "Password do not match" })
        }

        const findUser = await User.findOne({ email });
        if (findUser) {
            return res.page("signup", { message: "User with this email is already exist" })
        }

        const otp = codes.issue(req.session, 'signup', email);
        delete req.session.referalCode

        const emailSend = await sendVerificationEmail(email, otp);
        if (!emailSend) {
            return res.page('signup',{message:'Could not send email. Please try again.'})
        }

        if (referalCode) {
            const existReferral = await User.findOne({ referralCode: referalCode })
            if (!existReferral) {
                return res.page("signup", { message: "Invalid Referral code...!" })
            }
            req.session.referalCode = referalCode ? referalCode : null

        }

        req.session.userData = { name, phone, email, hash: await securePassword(password) };

        res.page("verify-otp");

    } catch (error) {
        console.error("Signup error", error);
        res.redirect("/pageNotFound")
    }
}

const securePassword = async (password) => {
    try {
        const passwordHash = await bcrypt.hash(password, 10)

        return passwordHash
    } catch (error) {

    }
}

const verifyOtp = async (req, res) => {
    try {
        const { otp } = req.body;


        if (req.session.userData?.email === req.session.challenge?.email && codes.verify(req.session, 'signup', otp)) {
            const user = req.session.userData

            const passwordHash = user.hash;
            delete req.session.userData;

            const saveUserData = new User({
                name: user.name,
                email: user.email,
                phone: user.phone,
                password: passwordHash,
                refferedCode: req.session.referalCode ? req.session.referalCode : null,
            })

            await saveUserData.save();

            // adding referal point to the refered user
            if (req.session.referalCode) {
                const referralUser = await User.findOne({ referralCode: req.session.referalCode })

                if (referralUser) {
                    referralUser.referralPoint += 1000;
                    await referralUser.save()

                    const refUserWallet = await Wallet.findOne({ userId:referralUser._id })
                    if (refUserWallet) {
                        refUserWallet.balance += 1000;
                        await refUserWallet.save()
                    }
                }
            }


            res.json({ success: true, redirectUrl: "/login" })
        }
        else {
            res.status(STATUS_CODE.BAD_REQUEST).json({ success: false, message: MESSAGES.INVALID_OTP })
        }

    } catch (error) {

        console.error("Error Verifying Otp", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.SERVER_ERROR })

    }
}

const resendOtp = async (req, res) => {
    try {
        const { email, purpose } = req.session.challenge || {};
        if (!email) {
            return res.status(STATUS_CODE.BAD_REQUEST).json({ success: false, message: MESSAGES.EMAIL_NOT_IN_SESSION })
        }
        const otp = codes.issue(req.session, purpose, email);


        const emailSend = await sendVerificationEmail(email, otp)
        if (emailSend) {
            res.status(STATUS_CODE.OK).json({ success: true, message: MESSAGES.OTP_RESEND_SUCCESSFUL })
        } else {
            res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.ERROR_SENDING_OTP })
        }
    } catch (error) {
        console.error("Error resending OTP", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).send({ success: false, message: MESSAGES.SERVER_ERROR })
    }
}

const loadLogin = async (req, res) => {
    try {
        if (!req.session.user) {
            return res.page("login")
        } else {
            res.redirect("/")
        }
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}

const login = async (req, res) => {
    try {
        const { email, password } = req.body

        const findUser = await User.findOne({ isAdmin: 0, email });
        if (!findUser) {
            return res.page("login", { message: "User not found" })
        }
        if (findUser.isBlocked) {
            return res.page("login", { message: "User is blocked by admin" })
        }

        const passwordMatch = findUser.password && await bcrypt.compare(password, findUser.password);
        if (!passwordMatch) {
            return res.page("login", { message: "Incorrect password" });
        }

        const returnTo = req.session.returnTo || '/'
        await new Promise((resolve,reject)=>req.session.regenerate(err=>err?reject(err):resolve()))
        const wishlist = await Wishlist.findOne({ userId: findUser._id }).populate({
            path: "products.productId",
            populate: { path: "category", select: "isListed" },
          });
          
          // Check if the wishlist exists
          const wishListCount = wishlist
            ? (req.session.wishListCount = wishlist.products.filter((item) => {
                const product = item.productId;
                const category = product?.category;
          
                // Exclude blocked products or products in blocked categories
                return product && !product.isBlocked && category && category.isListed;
              }).length)
            : 0;
          
          req.session.wishListCount = wishListCount;
          
        // dynamically showing the cartcount
        const cart = await Cart.findOne({ userId: findUser._id })
        if (cart) {
            req.session.cartCount = cart.items.length;
        }
        else {
            req.session.cartCount = 0;
        }

        req.session.user = { _id: findUser._id, name: findUser.name, email: findUser.email }

        // creating a wallet for user
        let wallet = await Wallet.findOne({ userId: req.session.user._id })
        if (!wallet) {
            wallet = new Wallet({
                userId: req.session.user._id,
                balance: 0,
            })

            await wallet.save()
        }
        
        delete req.session.returnTo;
        return res.redirect(returnTo)
    } catch (error) {
        console.error("Login error", error);
        res.page("login", { message: "Login failed, please try again later" })
    }
}


const logout = async (req, res) => {
    try {
        req.session.destroy((err) => {
            if (err) {
                return res.redirect("/pageNotFound");
            }
            return res.redirect("/login")
        })
    } catch (error) {
        res.redirect("/pageNotFound")
    }
}


const shoppingPage = async (req, res) => {
    try {
        const user = req.session.user;
        const userData = await User.findOne({ _id: user });
        const categories = await Category.find({ isListed: true });
        const categoryId = categories.map((category) => category._id.toString());

        delete req.session.filterProduct
        const page = parseInt(req.query.page) || 1;
        const limit = 12;
        const skip = (page - 1) * limit;
        const products = await Product.find(
            { isBlocked: false, category: { $in: categoryId } }
        ).populate("category", "name categoryOffer").sort({ createdOn: -1 }).skip(skip).limit(limit);

        const totalProducts = await Product.countDocuments({
            isBlocked: false,
            category: { $in: categoryId },
        });

        const totalPages = Math.ceil(totalProducts / limit);
        const categoryWithId = categories.map(category => ({ _id: category._id, name: category.name }))

        // limited edition product
        const limitedEdition = await Product.findById({_id:"6790862368da509cc45c7ad6"}).populate("category")
        const limitedEditionAvailable = limitedEdition && !limitedEdition.isBlocked && 
        limitedEdition.category && limitedEdition.category.isListed 
       

        res.page("shopping-page", {
            user: userData,
            products: products,
            category: categoryWithId,
            totalProducts: totalProducts,
            currentPage: page,
            totalPages: totalPages,
            selectedCategory: null,
            selectedOrder : null,
            minPrice:null,
            maxPrice:null,
            search:null,
            limitedEdition:limitedEdition,
            LEavailability:limitedEditionAvailable
        })
    } catch (error) {
        console.error("Error in shopping page", error);
        res.redirect("/pageNotFound")
    }
}

const filterProduct = async (req, res) => {
    try {
        const user = req.session.user;
        const category = req.query.category;
        const allCategories = await Category.find({ isListed: true });
        const categoryId = allCategories.map(category => category._id.toString());

        // Using ternary operator to filter
        const findCategory = category ? await Category.findOne({ _id: category }) : null;

        const query = {
            isBlocked: false,
        };

        query.category = {$in:categoryId};
        if (findCategory) {
            query.category = findCategory.isListed ? findCategory._id : {$in:[]};
        }

        let findProduct = await Product.find(query)
            .populate("category", "name categoryOffer")
            .lean();

        // Sort the products by creation date
        findProduct.sort((a, b) => new Date(b.createdOn) - new Date(a.createdOn));

        // Calculate the final price for each product based on offers
        findProduct = findProduct.map((product) => {
            const productOffer = product.offer || 0;
            const categoryOffer = product.category?.categoryOffer || 0;
            const bestOffer = Math.max(productOffer, categoryOffer);
            const salePrice = product.salePrice;

            product.finalPrice =
                bestOffer > 0 ? Math.floor(salePrice - (salePrice * bestOffer) / 100) : salePrice;

            return product;
        });

        // Pagination 
        const itemPerPage = 10;
        const currentPage = parseInt(req.query.page) || 1;
        const startIndex = (currentPage - 1) * itemPerPage;
        const endIndex = startIndex + itemPerPage;
        const totalPages = Math.ceil(findProduct.length / itemPerPage);
        const currentProduct = findProduct.slice(startIndex, endIndex);

        let userData = null;
        if (user) {
            userData = await User.findOne({ _id: user });
            if (userData) {
                const searchEntry = {
                    category: findCategory ? findCategory._id : null,
                    searchedOn: new Date(),
                };
                userData.searchHistory.push(searchEntry);
                await userData.save();
            }
        }

        req.session.filterProduct = currentProduct;

        res.page("shopping-page", {
            user: userData,
            products: currentProduct,
            category: allCategories,
            totalPages,
            currentPage,
            selectedCategory: category || null,
            selectedOrder:null,
            minPrice:null,
            maxPrice:null,
            search:null,
            limitedEdition:null,
            LEavailability:null
        });
    } catch (error) {
        res.redirect("/pageNotFound");
        console.error("Error in category functioning", error);
    }
};



const filterByPrice = async (req, res) => {
    try {
        const user = req.session.user;
        const userData = await User.findOne({ _id: user });
        const categories = await Category.find({ isListed: true }).lean();
        const categoryListed = categories.map(category => category._id);

        // Get the min and max price from the query params or set defaults
        let minPrice = parseFloat(req.query.gt) || 0;
        let maxPrice = parseFloat(req.query.lt) || Number.MAX_SAFE_INTEGER;
        let sortOption = req.query.sort || null;
        let itemPerPage = 12;
        let currentPage = parseInt(req.query.page) || 1;

        // Find products and calculate final price with the offer amount
        let findProducts = await Product.find({
            isBlocked: false,
            category: { $in: categoryListed }
        })
        .populate("category", "categoryOffer")  // Get the category offer
        .lean();

        // Calculate the final price for each product based on product and category offers
        findProducts = findProducts.map((product) => {
            const productOffer = product.offer || 0;
            const categoryOffer = product.category?.categoryOffer || 0;
            const bestOffer = Math.max(productOffer, categoryOffer);
            const salePrice = product.salePrice;

            // Calculate the final price after applying the best offer
            product.finalPrice = bestOffer > 0 
                ? Math.floor(salePrice - (salePrice * bestOffer) / 100)
                : salePrice;

            return product;
        });

        // Filter products based on the final price within the range
        findProducts = findProducts.filter(product => 
            product.finalPrice >= minPrice && product.finalPrice <= maxPrice
        );

        // Sort the products based on the final price
        if (sortOption === "lowToHigh") {
            findProducts.sort((a, b) => a.finalPrice - b.finalPrice);
        } else if (sortOption === "highToLow") {
            findProducts.sort((a, b) => b.finalPrice - a.finalPrice);
        }

        // Pagination
        const totalProducts = findProducts.length;
        const totalPages = Math.ceil(totalProducts / itemPerPage);
        const startIndex = (currentPage - 1) * itemPerPage;
        const endIndex = startIndex + itemPerPage;
        const currentProduct = findProducts.slice(startIndex, endIndex);

        // Save search history if the user is logged in
        if (userData) {
            const searchEntry = {
                category: null,
                searchedOn: new Date(),
            };
            userData.searchHistory.push(searchEntry);
            await userData.save();
        }

        req.session.filterProduct = currentProduct;

        res.page("shopping-page", {
            user: userData,
            products: currentProduct,
            category: categories,
            totalPages,
            currentPage,
            selectedCategory: null,
            selectedOrder: sortOption,
            minPrice,
            maxPrice,
            search:null,
            limitedEdition:null,
            LEavailability:null
        });
    } catch (error) {
        console.error("Error in filterByPrice:", error);
        res.redirect("/pageNotFound");
    }
};



const SearchProducts = async (req, res) => {
    try {
        const user = req.session.user;
        const userData = await User.findOne({ _id: user });
        const search = String(req.body?.query ?? req.query.query ?? '').slice(0,100);

        const categories = await Category.find({ isListed: true });
        const categoryId = categories.map(category => category._id.toString());

        let searchResult = [];
        if (req.session.filterProduct && req.session.filterProduct.length > 0) {

            const scoped = await Product.find({_id:{$in:req.session.filterProduct.map(x=>x._id)},isBlocked:false,category:{$in:categoryId}}).populate("category","categoryOffer name").lean()
            searchResult = scoped.filter(product =>
                product.productName.toLowerCase().includes(search.toLowerCase())
            );
        } else {
            searchResult = await Product.find({
                productName: { $regex: RegExp.escape(search), $options: "i" },
                isBlocked: false,
                category: { $in: categoryId }
            })
            .populate("category", "categoryOffer")  // Populate category offer
            .lean(); // Make sure to use .lean() to get plain JavaScript objects
        }


        // Calculate final price for each product based on offer
        searchResult = searchResult.map((product) => {
            const productOffer = product.offer || 0;
            const categoryOffer = product.category?.categoryOffer || 0;
            const bestOffer = Math.max(productOffer, categoryOffer);
            const salePrice = product.salePrice;

            // Calculate the final price
            product.finalPrice = bestOffer > 0 
                ? Math.floor(salePrice - (salePrice * bestOffer) / 100) 
                : salePrice;

            return product;
        });

        // Sort the products by creation date
        searchResult.sort((a, b) => new Date(b.createdOn) - new Date(a.createdOn));

        // Pagination
        let itemPerPage = 10;
        let currentPage = parseInt(req.query.page) || 1;
        let startIndex = (currentPage - 1) * itemPerPage;
        let endIndex = startIndex + itemPerPage;
        let totalPages = Math.ceil(searchResult.length / itemPerPage);

        const currentProduct = searchResult.slice(startIndex, endIndex);

        res.page("shopping-page", {
            user: userData,
            products: currentProduct,
            category: categories,
            totalPages,
            currentPage,
            count: searchResult.length,
            selectedCategory: null,
            selectedOrder:null,
            minPrice:null,
            maxPrice:null,
            search:search,
            limitedEdition:null,
            LEavailability:null
        });
    } catch (error) {
        console.error("Error in search product", error);
        res.redirect("/pageNotFound");
    }
};



const filterByName = async (req, res) => {
    try {
        const user = req.session.user;
        const Order = req.query.sort;

        const currentPage = parseInt(req.query.page) || 1;
        const itemPerPage = 12;

        const userData = await User.findById(user._id);

        const categories = await Category.find({ isListed: true });
        const categoryListed = categories.map(category => category._id);

        let products;
        if (Order === "aA-zZ") {
            products = await Product.find({ isBlocked: false, category: { $in: categoryListed } })
                                    .collation({ locale: 'en' })
                                    .sort({ productName: 1 })
                                    .populate('category', 'categoryOffer')
                                    .skip((currentPage - 1) * itemPerPage).limit(itemPerPage) 
        } else if (Order === "zZ-aA") {
            products = await Product.find({ isBlocked: false, category: { $in: categoryListed } })
                                    .collation({ locale: 'en' })
                                    .sort({ productName: -1 })
                                    .populate('category', 'categoryOffer')
                                    .skip((currentPage - 1) * itemPerPage).limit(itemPerPage)
        } else if (Order === "featured") {
            products = await Product.find({ isBlocked: false, category: { $in: categoryListed } })
                                    .sort({createdOn: -1})
                                    .populate('category', 'categoryOffer')
                                    .skip((currentPage - 1) * itemPerPage).limit(itemPerPage)
        } else {
            products = await Product.find({ isBlocked: false, category: { $in: categoryListed } })
                                    .sort({createdOn: -1})
                                    .populate('category', 'categoryOffer')
                                    .skip((currentPage - 1) * itemPerPage).limit(itemPerPage)
        }

        // Calculate final price for each product based on offers
        products = products.map((product) => {
            const productOffer = product.offer || 0;
            const categoryOffer = product.category?.categoryOffer || 0;
            const bestOffer = Math.max(productOffer, categoryOffer);
            const salePrice = product.salePrice;

            // Calculate the final price
            product.finalPrice = bestOffer > 0 
                ? Math.floor(salePrice - (salePrice * bestOffer) / 100) 
                : salePrice;

            return product;
        });

        // Pagination logic
        //const itemPerPage = 12;
        //const currentPages = parseInt(req.query.page) || 1;
        const totalProducts = await Product.countDocuments({ isBlocked: false, category:{$in:categoryListed} });
        const totalPages = Math.ceil(totalProducts / itemPerPage);

        res.page("shopping-page", {
            user: userData,
            products,
            category: categories,
            totalPages,
            currentPage: currentPage,
            selectedCategory: null,
            selectedOrder : Order, // for pagination 
            minPrice:null,
            maxPrice:null,
            search:null,
            limitedEdition:null,
            LEavailability:null
        });

    } catch (error) {
        console.error("Error in product filtering by alphabetic order", error);
        res.redirect("/pageNotFound");
    }
};



module.exports = {
    loadHomepage,
    pageNotFound,
    loadSignup,
    signup,
    verifyOtp,
    resendOtp,
    loadLogin,
    login,
    logout,
    shoppingPage,
    filterProduct,
    filterByPrice,
    SearchProducts,
    filterByName
}