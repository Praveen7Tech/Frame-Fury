const User = require("../../models/userSchema")

const ReferralPage = async (req, res) => {
    try {
        const users = await User.find({ referralCode: { $exists: true, $ne: null } })

        res.page("referal-page", { users })
    } catch (error) {
        console.error("Error in Loading referal page", error)
        res.redirect("/admin/pageError")
    }
}



module.exports = {
    ReferralPage
}